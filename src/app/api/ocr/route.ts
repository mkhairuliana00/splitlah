/**
 * API Route: /api/ocr
 *
 * Server-side endpoint that receives a receipt image, sends it to the
 * Google Vision API for DOCUMENT_TEXT_DETECTION, and returns the extracted
 * text together with per-word bounding boxes and the engine that produced
 * them.
 *
 * Contract:
 * - Success returns `OcrResult` ({ text, words, engine }) with
 *   `engine: "google_vision"`.
 * - Every failure returns `OcrErrorResponse` ({ error, errorCode, retryable })
 *   with a non-2xx status.
 * - The route performs exactly one upstream request per incoming request;
 *   retries are the client's responsibility.
 */

import { NextResponse } from "next/server";

import type { OCRWord } from "@/lib/receipt-parser";
import {
  classifyEmbeddedImageFailure,
  classifyInternalFailure,
  classifyMalformedResponse,
  classifyTransportFailure,
  classifyUpstreamHttpFailure,
  missingApiKeyFailure,
  missingImageFailure,
  type GoogleErrorSignals,
  type OcrFailure,
} from "@/lib/ocr-errors";
import type { OcrErrorResponse, OcrResult } from "@/lib/types";

/** Bounded upstream request timeout. The client applies its own timeout. */
const UPSTREAM_TIMEOUT_MS = 15_000;

/** Google Vision endpoint used for document text detection. */
const GOOGLE_VISION_ENDPOINT = "https://vision.googleapis.com/v1/images:annotate";

/** Shape of the Google Vision API JSON response. */
type GoogleVisionResponse = {
  responses?: Array<{
    fullTextAnnotation?: {
      text?: string;
      pages?: Array<{
        blocks?: Array<{
          paragraphs?: Array<{
            words?: Array<{
              symbols?: Array<{ text?: string }>;
              boundingBox?: {
                vertices?: Array<{ x?: number; y?: number }>;
              };
            }>;
          }>;
        }>;
      }>;
    };
    error?: {
      message?: string;
    };
  }>;
};

/**
 * POST handler for OCR requests.
 * Expects multipart/form-data with an `image` field.
 * Returns { text, words, engine } on success and
 * { error, errorCode, retryable } on every failure.
 */
export async function POST(request: Request) {
  const startTime = Date.now();

  try {
    return await handleOcrRequest(request, startTime);
  } catch {
    // Unexpected server-side failure: still answer with the shared contract.
    return failureResponse(classifyInternalFailure(), { startTime });
  }
}

/**
 * Runs one cloud OCR request and returns the structured result or failure.
 */
async function handleOcrRequest(request: Request, startTime: number) {
  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) {
    return failureResponse(missingApiKeyFailure(), { startTime });
  }

  let file: FormDataEntryValue | null = null;
  try {
    const formData = await request.formData();
    file = formData.get("image");
  } catch {
    // Unreadable multipart body: treat it as a missing image.
    file = null;
  }
  if (!(file instanceof File)) {
    return failureResponse(missingImageFailure(), { startTime });
  }

  const base64Image = Buffer.from(await file.arrayBuffer()).toString("base64");

  let visionRes: Response;
  try {
    visionRes = await fetch(
      `${GOOGLE_VISION_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: [
            {
              image: { content: base64Image },
              features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
            },
          ],
        }),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      },
    );
  } catch (error) {
    const failure = classifyTransportFailure(isTimeoutError(error) ? "timeout" : "network");
    return failureResponse(failure, { startTime });
  }

  if (!visionRes.ok) {
    const signals = await readUpstreamError(visionRes);
    const failure = classifyUpstreamHttpFailure(visionRes.status, signals);
    return failureResponse(failure, { startTime, upstreamStatus: visionRes.status });
  }

  let visionJson: unknown;
  try {
    visionJson = await visionRes.json();
  } catch {
    return failureResponse(classifyMalformedResponse(), { startTime });
  }

  const parsed = parseGoogleResponse(visionJson);
  if (parsed.kind === "error") {
    return failureResponse(parsed.failure, { startTime, upstreamStatus: visionRes.status });
  }

  const words = extractGoogleWords(parsed.payload);
  const result: OcrResult = { text: parsed.text, words, engine: "google_vision" };

  logServerOcr({
    status: "ok",
    latencyMs: Date.now() - startTime,
    wordCount: words.length,
    upstreamStatus: visionRes.status,
  });
  return NextResponse.json(result);
}

/**
 * Detects an aborted or timed-out upstream request.
 */
function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === "TimeoutError" || error.name === "AbortError";
}

/**
 * Reads the classification signals from a failed upstream response.
 *
 * The raw body is never logged or returned; only the provider status, detail
 * reason and message are kept, and the message is only inspected for known
 * configuration signals.
 */
async function readUpstreamError(response: Response): Promise<GoogleErrorSignals> {
  try {
    const body: unknown = await response.json();
    return readGoogleError(body);
  } catch {
    return {};
  }
}

/**
 * Extracts provider signals from a Google error envelope.
 */
function readGoogleError(body: unknown): GoogleErrorSignals {
  if (!body || typeof body !== "object") return {};
  const envelope = body as { error?: unknown };
  if (!envelope.error || typeof envelope.error !== "object") return {};

  const error = envelope.error as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    reason?: unknown;
    details?: unknown;
  };
  const signals: GoogleErrorSignals = {};

  if (typeof error.status === "string" && error.status.trim()) {
    signals.providerStatus = error.status.trim();
  }
  if (typeof error.message === "string") {
    signals.message = error.message;
  }
  // Google uses HTTP status codes in error envelopes and gRPC codes in
  // per-image errors; only the small gRPC range is treated as a status code.
  if (typeof error.code === "number" && error.code > 0 && error.code < 20) {
    signals.numericCode = error.code;
  }

  const reason = readErrorReason(error);
  if (reason) signals.reason = reason;
  return signals;
}

/**
 * Finds the first Google error detail reason in an error envelope.
 */
function readErrorReason(error: { reason?: unknown; details?: unknown }): string | undefined {
  if (typeof error.reason === "string" && error.reason.trim()) {
    return error.reason.trim();
  }
  if (!Array.isArray(error.details)) return undefined;
  for (const detail of error.details) {
    if (!detail || typeof detail !== "object") continue;
    const reason = (detail as { reason?: unknown }).reason;
    if (typeof reason === "string" && reason.trim()) return reason.trim();
  }
  return undefined;
}

/** Parsed Google Vision payload, either a usable result or a classified error. */
type ParsedGoogleResponse =
  | { kind: "ok"; text: string; payload: GoogleVisionResponse }
  | { kind: "error"; failure: OcrFailure };

/**
 * Validates a Google Vision response body.
 *
 * A body without a usable `responses` array is a protocol failure. A response
 * entry without text is a valid OCR result with no detected text.
 */
function parseGoogleResponse(raw: unknown): ParsedGoogleResponse {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { kind: "error", failure: classifyMalformedResponse() };
  }

  const payload = raw as GoogleVisionResponse & { error?: unknown };
  const responses = payload.responses;
  if (!Array.isArray(responses) || responses.length === 0) {
    const envelopeSignals = readGoogleError(payload);
    if (Object.keys(envelopeSignals).length > 0) {
      return { kind: "error", failure: classifyEmbeddedImageFailure(envelopeSignals) };
    }
    return { kind: "error", failure: classifyMalformedResponse() };
  }

  const first = responses[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) {
    return { kind: "error", failure: classifyMalformedResponse() };
  }

  const imageError = (first as { error?: unknown }).error;
  if (imageError !== undefined && (!imageError || typeof imageError !== "object" || Array.isArray(imageError))) {
    return { kind: "error", failure: classifyMalformedResponse() };
  }
  if (imageError && typeof imageError === "object") {
    const signals = readGoogleError({ error: imageError });
    return { kind: "error", failure: classifyEmbeddedImageFailure(signals) };
  }

  const annotation = first.fullTextAnnotation;
  if (annotation !== undefined && (!annotation || typeof annotation !== "object" || Array.isArray(annotation) ||
      (annotation.text !== undefined && typeof annotation.text !== "string"))) {
    return { kind: "error", failure: classifyMalformedResponse() };
  }
  const text = annotation?.text ?? "";
  return { kind: "ok", text, payload };
}

/**
 * Builds the structured error response and logs the failure.
 */
function failureResponse(
  failure: OcrFailure,
  context: { startTime: number; upstreamStatus?: number },
): NextResponse {
  logServerOcr({
    status: "error",
    latencyMs: Date.now() - context.startTime,
    errorCode: failure.errorCode,
    errorClass: failure.errorClass,
    retryable: failure.retryable,
    httpStatus: failure.httpStatus,
    upstreamStatus: context.upstreamStatus,
  });

  const body: OcrErrorResponse = {
    error: failure.error,
    errorCode: failure.errorCode,
    retryable: failure.retryable,
  };
  return NextResponse.json(body, { status: failure.httpStatus });
}

function logServerOcr(fields: {
  status: "ok" | "error";
  latencyMs: number;
  wordCount?: number;
  errorCode?: string;
  errorClass?: string;
  retryable?: boolean;
  httpStatus?: number;
  upstreamStatus?: number;
}) {
  const payload = JSON.stringify({ event: "ocr_request", engine: "google_vision", ...fields });
  if (fields.status === "error") {
    console.error(payload);
  } else {
    console.info(payload);
  }
}

/**
 * Extracts individual words and their bounding boxes from a Google Vision
 * fullTextAnnotation payload.
 *
 * @param payload - Raw Google Vision API response.
 * @returns Array of words with x0/x1/y0/y1 bounding coordinates.
 */
function extractGoogleWords(payload: GoogleVisionResponse): OCRWord[] {
  const words: OCRWord[] = [];
  const pages = payload.responses?.[0]?.fullTextAnnotation?.pages ?? [];

  for (const page of pages) {
    for (const block of page.blocks ?? []) {
      for (const paragraph of block.paragraphs ?? []) {
        for (const word of paragraph.words ?? []) {
          const text = (word.symbols ?? []).map((s) => s.text ?? "").join("").trim();
          if (!text) continue;
          const vertices = word.boundingBox?.vertices ?? [];
          const xs = vertices.map((v) => v.x ?? 0);
          const ys = vertices.map((v) => v.y ?? 0);
          if (xs.length === 0 || ys.length === 0) continue;

          words.push({
            text,
            x0: Math.min(...xs),
            x1: Math.max(...xs),
            y0: Math.min(...ys),
            y1: Math.max(...ys),
          });
        }
      }
    }
  }

  return words;
}
