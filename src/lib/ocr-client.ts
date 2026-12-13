/**
 * Cloud OCR client.
 *
 * Owns the client-side policy for `POST /api/ocr`:
 * - bounded exponential retries (three attempts in total),
 * - a per-attempt timeout,
 * - error classification, where a structured `retryable: false` always wins
 *   over the transport status,
 * - word sanitization shared with the local engine.
 *
 * The server performs a single upstream request per incoming request, so every
 * retry decision lives in this module.
 */

import type { OCRWord } from "@/lib/receipt-parser";
import type { OcrErrorResponse, OcrResult } from "@/lib/types";

/** Total number of cloud attempts per scan (one attempt plus two retries). */
export const CLOUD_OCR_MAX_ATTEMPTS = 3;

/** Delay before the second and third attempt, in milliseconds. */
export const CLOUD_OCR_RETRY_DELAYS_MS = [500, 1000];

/** Per-attempt client timeout, in milliseconds. */
export const CLOUD_OCR_ATTEMPT_TIMEOUT_MS = 20_000;

/** Endpoint used for cloud OCR. */
export const CLOUD_OCR_ENDPOINT = "/api/ocr";

/** Codes that describe a configuration, credential or permission problem. */
const CLOUD_CONFIGURATION_CODES = new Set([
  "MISSING_API_KEY",
  "INVALID_API_KEY",
  "API_DISABLED",
  "HTTP_401",
  "HTTP_403",
  "UNAUTHENTICATED",
  "PERMISSION_DENIED",
  "BILLING_DISABLED",
]);

/** Codes that stay deterministic regardless of the transport status. */
const DETERMINISTIC_ERROR_CODES = new Set([
  ...CLOUD_CONFIGURATION_CODES,
  "MISSING_IMAGE",
  "INVALID_IMAGE",
  "INVALID_REQUEST",
  "INVALID_ARGUMENT",
]);

/** Transport statuses that are never retried. */
const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 405, 413, 422]);

/** A classified cloud OCR failure. */
export type OcrCloudFailure = {
  /** Safe, actionable message for the user interface. */
  message: string;
  /** Stable machine-readable code. */
  code: string;
  /** Whether another cloud attempt could still succeed. */
  retryable: boolean;
  /** HTTP status of the failing response, when there was one. */
  status?: number;
  /** Short detail about a transport failure, safe to log. */
  detail?: string;
  /** Number of attempts made before the failure was surfaced. */
  attempts: number;
};

/** A failure before the attempt counter is applied. */
type ClassifiedFailure = Omit<OcrCloudFailure, "attempts">;

/** Error thrown for every failed cloud OCR call. */
export class OcrCloudError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly status?: number;
  readonly detail?: string;
  readonly attempts: number;

  constructor(failure: OcrCloudFailure) {
    super(failure.message);
    this.name = "OcrCloudError";
    this.code = failure.code;
    this.retryable = failure.retryable;
    this.status = failure.status;
    this.detail = failure.detail;
    this.attempts = failure.attempts;
  }
}

/** Details about a single cloud attempt, reported for structured logging. */
export type CloudOcrAttemptEvent = {
  attempt: number;
  outcome: "ok" | "error";
  code?: string;
  retryable?: boolean;
  latencyMs: number;
};

/** Injectable dependencies, so the policy can be verified without a network. */
export type CloudOcrOptions = {
  /** Override the fetch implementation. */
  fetchImpl?: typeof fetch;
  /** Override the delay between attempts. */
  sleepImpl?: (ms: number) => Promise<void>;
  /** Override the total attempt count. */
  maxAttempts?: number;
  /** Override the retry delays, in milliseconds. */
  retryDelaysMs?: number[];
  /** Override the per-attempt timeout, in milliseconds. */
  attemptTimeoutMs?: number;
  /** Override the endpoint. */
  endpoint?: string;
  /** Called after every attempt, successful or not. */
  onAttempt?: (event: CloudOcrAttemptEvent) => void;
};

/**
 * Runs the cloud OCR request with the bounded retry policy.
 *
 * @throws OcrCloudError when every attempt failed.
 */
export async function requestCloudOcr(
  file: File,
  options: CloudOcrOptions = {},
): Promise<OcrResult> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;
  const maxAttempts = Math.max(1, options.maxAttempts ?? CLOUD_OCR_MAX_ATTEMPTS);
  const retryDelaysMs = options.retryDelaysMs ?? CLOUD_OCR_RETRY_DELAYS_MS;
  const attemptTimeoutMs = options.attemptTimeoutMs ?? CLOUD_OCR_ATTEMPT_TIMEOUT_MS;
  const endpoint = options.endpoint ?? CLOUD_OCR_ENDPOINT;

  let lastFailure: OcrCloudFailure | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const startedAt = Date.now();
    let failure: ClassifiedFailure;

    try {
      const result = await attemptCloudOcr(file, { fetchImpl, attemptTimeoutMs, endpoint });
      options.onAttempt?.({
        attempt,
        outcome: "ok",
        latencyMs: Date.now() - startedAt,
      });
      return result;
    } catch (error) {
      failure = toCloudFailure(error);
      options.onAttempt?.({
        attempt,
        outcome: "error",
        code: failure.code,
        retryable: failure.retryable,
        latencyMs: Date.now() - startedAt,
      });
    }

    lastFailure = { ...failure, attempts: attempt };

    if (!failure.retryable) {
      throw new OcrCloudError(lastFailure);
    }
    if (attempt === maxAttempts) {
      throw new OcrCloudError(lastFailure);
    }

    await sleepImpl(retryDelayFor(retryDelaysMs, attempt));
  }

  throw new OcrCloudError(
    lastFailure ?? {
      message: "Cloud OCR failed.",
      code: "INTERNAL_ERROR",
      retryable: false,
      attempts: maxAttempts,
    },
  );
}

/** Returns the delay to wait before the given attempt number. */
function retryDelayFor(retryDelaysMs: number[], attempt: number): number {
  const index = attempt - 1;
  if (index < retryDelaysMs.length) return retryDelaysMs[index];
  return retryDelaysMs[retryDelaysMs.length - 1] ?? 0;
}

/** Waits for the given delay. */
function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Performs a single cloud OCR attempt. */
async function attemptCloudOcr(
  file: File,
  options: { fetchImpl: typeof fetch; attemptTimeoutMs: number; endpoint: string },
): Promise<OcrResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.attemptTimeoutMs);
  // Call fetch unbound: a method call on `options` would give it the wrong
  // `this` and the browser rejects that with an illegal invocation.
  const send = options.fetchImpl;

  try {
    const formData = new FormData();
    formData.append("image", file);

    const response = await send(options.endpoint, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    const body = await readJsonBody(response);
    if (controller.signal.aborted) {
      throw new DOMException("Cloud OCR timed out.", "AbortError");
    }

    if (!response.ok) {
      throw new OcrCloudError({ ...classifyFailure(response.status, body), attempts: 1 });
    }

    return parseOcrSuccess(body);
  } catch (error) {
    if (error instanceof OcrCloudError) throw error;
    throw new OcrCloudError({ ...transportFailure(error, controller.signal.aborted), attempts: 1 });
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Reads the response body as JSON, tolerating a non-JSON body. */
async function readJsonBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    // Body-stream transport failures must reach the retry/timeout classifier.
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

/** Converts a thrown value into a classified failure. */
function toCloudFailure(error: unknown): ClassifiedFailure {
  if (error instanceof OcrCloudError) {
    return {
      message: error.message,
      code: error.code,
      retryable: error.retryable,
      status: error.status,
      detail: error.detail,
    };
  }
  return transportFailure(error, false);
}

/** Classifies a transport level failure (no HTTP response). */
function transportFailure(error: unknown, aborted: boolean): ClassifiedFailure {
  const detail =
    error instanceof Error ? error.message.slice(0, 120) : "Unknown transport error.";
  if (aborted) {
    return {
      message: "Cloud OCR timed out.",
      code: "TIMEOUT",
      retryable: true,
      detail,
    };
  }
  return {
    message: "Cloud OCR could not reach the server.",
    code: "NETWORK_ERROR",
    retryable: true,
    detail,
  };
}

/**
 * Classifies a failed response.
 *
 * A structured error body wins over the transport status, and configuration or
 * authentication codes stay non-retryable even when they arrive with a 5xx.
 */
function classifyFailure(status: number, body: unknown): ClassifiedFailure {
  const structured = readStructuredError(body);

  if (structured) {
    const deterministic =
      DETERMINISTIC_ERROR_CODES.has(structured.errorCode) ||
      NON_RETRYABLE_STATUSES.has(status) ||
      status === 401 ||
      status === 403;

    return {
      message: structured.error,
      code: structured.errorCode,
      retryable: structured.retryable && !deterministic,
      status,
    };
  }

  if (status === 429) {
    return {
      message: "Cloud OCR is rate limited.",
      code: "HTTP_429",
      retryable: true,
      status,
    };
  }
  if (status === 408) {
    return {
      message: "Cloud OCR timed out.",
      code: "TIMEOUT",
      retryable: true,
      status,
    };
  }
  if (status >= 500) {
    return {
      message: `Cloud OCR is unavailable (HTTP ${status}).`,
      code: `HTTP_${status}`,
      retryable: true,
      status,
    };
  }
  return {
    message: `Cloud OCR rejected the request (HTTP ${status}).`,
    code: `HTTP_${status}`,
    retryable: false,
    status,
  };
}

/** Reads a structured error body, if the response carries one. */
function readStructuredError(body: unknown): OcrErrorResponse | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.errorCode !== "string" || record.errorCode.length === 0) return null;
  return {
    error:
      typeof record.error === "string" && record.error.length > 0
        ? record.error
        : "Cloud OCR failed.",
    errorCode: record.errorCode,
    retryable: record.retryable === true,
  };
}

/**
 * Reads a successful OCR payload.
 *
 * A successful response without detected text stays a valid result; an
 * unexpected payload fails visibly instead of pretending to be empty text.
 */
function parseOcrSuccess(body: unknown): OcrResult {
  if (!body || typeof body !== "object") {
    throw malformedResponse();
  }
  const record = body as Record<string, unknown>;

  if (typeof record.errorCode === "string" && record.errorCode.length > 0) {
    throw new OcrCloudError({ ...classifyFailure(200, body), attempts: 1 });
  }
  if (typeof record.text !== "string") {
    throw malformedResponse();
  }
  if (record.words !== undefined && !Array.isArray(record.words)) {
    throw malformedResponse();
  }

  return {
    text: record.text,
    words: sanitizeWords(record.words as Array<Partial<OCRWord> | null | undefined> | undefined),
    engine: "google_vision",
  };
}

/** Builds the error used for an unexpected payload. */
function malformedResponse(): OcrCloudError {
  return new OcrCloudError({
    message: "Cloud OCR returned an unexpected response.",
    code: "MALFORMED_RESPONSE",
    retryable: false,
    attempts: 1,
  });
}

/** Removes words without usable bounding boxes. */
export function sanitizeWords(
  words: Array<Partial<OCRWord> | null | undefined> | undefined,
): OCRWord[] {
  return (words ?? []).reduce<OCRWord[]>((acc, word) => {
    if (!word) return acc;
    const { x0, x1, y0, y1 } = word;
    if (![x0, x1, y0, y1].every((value) => Number.isFinite(value))) return acc;

    acc.push({
      text: typeof word.text === "string" ? word.text : "",
      x0: x0 as number,
      x1: x1 as number,
      y0: y0 as number,
      y1: y1 as number,
    });
    return acc;
  }, []);
}

/** True when the code describes a configuration, credential or permission problem. */
export function isCloudConfigurationCode(code: string): boolean {
  return CLOUD_CONFIGURATION_CODES.has(code);
}

/**
 * Builds the message shown to the user for a failed cloud OCR call.
 *
 * Configuration problems get an actionable hint; other failures keep the
 * server wording, which the server keeps safe to display.
 */
export function describeCloudFailure(failure: OcrCloudFailure): string {
  if (isCloudConfigurationCode(failure.code)) {
    return (
      `Cloud OCR is not configured on the server (${failure.code}). ` +
      "Switch OCR mode to Offline (Tesseract) to keep scanning, " +
      "or ask the developer to check the Google Vision API key, permissions and billing."
    );
  }
  return failure.message;
}
