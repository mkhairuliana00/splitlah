/**
 * OCR error classification (server scope).
 *
 * Pure helpers that turn Google Vision failures into the shared
 * `OcrErrorResponse` contract: a stable machine-readable code, a safe display
 * message and a `retryable` flag. No React, DOM or Next.js dependencies, so the
 * rules can be asserted directly in focused checks.
 *
 * Precedence (frozen by the R-001 plan):
 * 1. Configuration/authentication reasons are never retryable, even when the
 *    provider wraps them in an HTTP 5xx response.
 * 2. Deterministic 4xx input errors are never retryable.
 * 3. Upstream 429/5xx, transport failures and the equivalent Google RPC
 *    statuses (resource-exhausted, unavailable, deadline-exceeded, internal)
 *    are retryable.
 * 4. Anything else fails visibly instead of masquerading as an empty result.
 */

import type { OcrErrorResponse } from "@/lib/types";

/** A classified OCR failure plus the HTTP status the route should return. */
export type OcrFailure = OcrErrorResponse & {
  /** HTTP status for the route response. */
  httpStatus: number;
  /** Coarse bucket used in structured logs. */
  errorClass: string;
};

/** Signals extracted from a Google Vision error payload. */
export type GoogleErrorSignals = {
  /** Google RPC status string, e.g. `PERMISSION_DENIED`. */
  providerStatus?: string;
  /** Google error detail reason, e.g. `keyInvalid`. */
  reason?: string;
  /** Google error message. Only inspected for known signals, never echoed back. */
  message?: string;
  /** Numeric gRPC status code, used only when the status string is missing. */
  numericCode?: number;
};

/** Google RPC statuses that describe a transient upstream condition. */
const TRANSIENT_PROVIDER_STATUSES = new Set([
  "RESOURCE_EXHAUSTED",
  "UNAVAILABLE",
  "DEADLINE_EXCEEDED",
  "INTERNAL",
  "ABORTED",
]);

/** Google RPC statuses that describe a deterministic upstream rejection. */
const DETERMINISTIC_PROVIDER_STATUSES = new Set([
  "INVALID_ARGUMENT",
  "FAILED_PRECONDITION",
  "NOT_FOUND",
  "ALREADY_EXISTS",
  "OUT_OF_RANGE",
]);

/** Numeric gRPC status codes used by embedded per-image errors. */
const GRPC_STATUS_BY_CODE: Record<number, string> = {
  3: "INVALID_ARGUMENT",
  4: "DEADLINE_EXCEEDED",
  5: "NOT_FOUND",
  6: "ALREADY_EXISTS",
  7: "PERMISSION_DENIED",
  8: "RESOURCE_EXHAUSTED",
  9: "FAILED_PRECONDITION",
  10: "ABORTED",
  13: "INTERNAL",
  14: "UNAVAILABLE",
  16: "UNAUTHENTICATED",
};

/** Safe, user-facing wording for each stable error code. */
const SAFE_MESSAGES: Record<string, string> = {
  MISSING_API_KEY:
    "Cloud OCR is not configured on the server (GOOGLE_VISION_API_KEY is missing).",
  MISSING_IMAGE: "No receipt image was uploaded.",
  INVALID_API_KEY:
    "The server's Google Vision API key was rejected. Check GOOGLE_VISION_API_KEY.",
  API_DISABLED:
    "Google Vision is not enabled for this project. Enable the API in Google Cloud Console.",
  BILLING_DISABLED: "Google Vision billing is not enabled for this project.",
  UNAUTHENTICATED:
    "Google Vision could not authenticate this server's API key. Check GOOGLE_VISION_API_KEY.",
  PERMISSION_DENIED:
    "Google Vision denied access for this API key. Check that the Vision API is enabled and the key may use it.",
  RESOURCE_EXHAUSTED:
    "Google Vision rate limit or quota was reached. Try again shortly.",
  UNAVAILABLE: "Google Vision is temporarily unavailable. Try again.",
  DEADLINE_EXCEEDED: "Google Vision did not respond in time. Try again.",
  INTERNAL: "Google Vision reported an internal error. Try again.",
  HTTP_429: "Google Vision rate limit reached. Try again shortly.",
  NETWORK_ERROR:
    "Could not reach Google Vision. Check the server's network connection.",
  TIMEOUT: "Google Vision did not respond in time. Try again.",
  MALFORMED_RESPONSE: "Google Vision returned an unreadable response.",
  VISION_API_ERROR: "Google Vision returned an error for this image.",
  INTERNAL_ERROR: "Unexpected server error while running cloud OCR.",
};

/** The server has no Google Vision API key configured. */
export function missingApiKeyFailure(): OcrFailure {
  return failure("MISSING_API_KEY", false, 500, "ConfigError");
}

/** The request carried no usable image file. */
export function missingImageFailure(): OcrFailure {
  return failure("MISSING_IMAGE", false, 400, "ValidationError");
}

/** The upstream request never completed (network or timeout). */
export function classifyTransportFailure(kind: "network" | "timeout"): OcrFailure {
  return kind === "timeout"
    ? failure("TIMEOUT", true, 504, "UpstreamTimeoutError")
    : failure("NETWORK_ERROR", true, 502, "UpstreamNetworkError");
}

/** The upstream answered, but the payload could not be understood. */
export function classifyMalformedResponse(): OcrFailure {
  return failure("MALFORMED_RESPONSE", true, 502, "UpstreamProtocolError");
}

/** An unexpected server-side failure while handling the request. */
export function classifyInternalFailure(): OcrFailure {
  return failure("INTERNAL_ERROR", true, 500, "InternalError");
}

/**
 * Classifies a Google Vision error returned with a non-2xx HTTP status.
 *
 * @param httpStatus - HTTP status returned by Google Vision.
 * @param signals - Provider status, reason and message extracted from the body.
 */
export function classifyUpstreamHttpFailure(
  httpStatus: number,
  signals: GoogleErrorSignals = {},
): OcrFailure {
  const providerStatus = normalizeProviderStatus(signals);

  // 1. Configuration and authentication reasons win over the HTTP status.
  const configFailure = classifyConfigFailure(providerStatus, signals, httpStatus);
  if (configFailure) return configFailure;

  // 2. Upstream authentication rejections are never retryable.
  if (httpStatus === 401) return failure("HTTP_401", false, 401, "AuthError");
  if (httpStatus === 403) return failure("HTTP_403", false, 403, "AuthError");

  if (DETERMINISTIC_PROVIDER_STATUSES.has(providerStatus)) {
    return failure(providerStatus, false, httpStatus, "UpstreamRequestError");
  }

  // 3. Transient provider statuses are retryable and keep the provider code.
  if (TRANSIENT_PROVIDER_STATUSES.has(providerStatus)) {
    return failure(providerStatus, true, httpStatus, "UpstreamTransientError");
  }

  // 4. Rate limiting is retryable.
  if (httpStatus === 429) return failure("HTTP_429", true, 429, "UpstreamThrottleError");

  // 5. Upstream server errors are retryable.
  if (httpStatus >= 500) {
    return failure(`HTTP_${httpStatus}`, true, httpStatus, "UpstreamServerError");
  }

  // 6. Deterministic request errors are not retryable.
  if (httpStatus >= 400) {
    const code = DETERMINISTIC_PROVIDER_STATUSES.has(providerStatus)
      ? providerStatus
      : `HTTP_${httpStatus}`;
    return failure(code, false, httpStatus, "UpstreamRequestError");
  }

  return failure("INTERNAL_ERROR", true, 502, "UpstreamServerError");
}

/**
 * Classifies a per-image Google Vision error returned inside a HTTP 200 body.
 *
 * @param signals - Provider status, reason and message extracted from the body.
 */
export function classifyEmbeddedImageFailure(
  signals: GoogleErrorSignals = {},
): OcrFailure {
  const providerStatus = normalizeProviderStatus(signals);

  const configFailure = classifyConfigFailure(providerStatus, signals, 502);
  if (configFailure) return configFailure;

  if (TRANSIENT_PROVIDER_STATUSES.has(providerStatus)) {
    return failure(providerStatus, true, 502, "UpstreamTransientError");
  }

  if (DETERMINISTIC_PROVIDER_STATUSES.has(providerStatus)) {
    return failure(providerStatus, false, 502, "UpstreamRequestError");
  }

  return failure("VISION_API_ERROR", false, 502, "UpstreamApiError");
}

/**
 * Detects configuration and authentication problems.
 *
 * @param providerStatus - Normalized Google RPC status.
 * @param signals - Raw provider signals.
 * @param httpStatus - Status the route should report for this failure.
 * @returns The classified failure, or null when the signals are not a
 *   configuration or authentication problem.
 */
function classifyConfigFailure(
  providerStatus: string,
  signals: GoogleErrorSignals,
  httpStatus: number,
): OcrFailure | null {
  const reason = (signals.reason ?? "").toUpperCase();
  const message = signals.message ?? "";

  if (hasBillingSignal(message, reason)) {
    return failure("BILLING_DISABLED", false, httpStatus, "ConfigError");
  }
  if (hasInvalidKeySignal(message, reason)) {
    return failure("INVALID_API_KEY", false, httpStatus, "ConfigError");
  }
  if (reason === "SERVICE_DISABLED" || reason === "API_DISABLED" || hasApiDisabledSignal(message)) {
    return failure("API_DISABLED", false, httpStatus, "ConfigError");
  }
  if (providerStatus === "PERMISSION_DENIED" || reason === "PERMISSION_DENIED" ||
      /^API_KEY_.*_BLOCKED$/.test(reason)) {
    return failure("PERMISSION_DENIED", false, httpStatus, "AuthError");
  }
  if (providerStatus === "UNAUTHENTICATED" || reason === "UNAUTHENTICATED") {
    return failure("UNAUTHENTICATED", false, httpStatus, "AuthError");
  }
  return null;
}

/**
 * Normalizes the provider status string, falling back to the numeric gRPC code.
 */
function normalizeProviderStatus(signals: GoogleErrorSignals): string {
  const raw = (signals.providerStatus ?? "").trim().toUpperCase();
  if (raw) return raw;
  if (typeof signals.numericCode === "number") {
    return GRPC_STATUS_BY_CODE[signals.numericCode] ?? "";
  }
  return "";
}

/** Detects the Google billing-disabled condition. */
function hasBillingSignal(message: string, reason: string): boolean {
  const text = `${reason} ${message}`.toLowerCase();
  if (!text.includes("billing")) return false;
  return (
    text.includes("disabled") ||
    text.includes("not enabled") ||
    text.includes("has not been enabled") ||
    text.includes("billing_disabled")
  );
}

/** Detects a rejected or expired API key. */
function hasInvalidKeySignal(message: string, reason: string): boolean {
  const normalizedReason = reason.toUpperCase();
  if (
    normalizedReason === "KEYINVALID" ||
    normalizedReason === "APIKEYINVALID" ||
    normalizedReason === "API_KEY_INVALID" ||
    normalizedReason === "API_KEY_EXPIRED" ||
    normalizedReason === "SYSTEMPARAMETEREXCEPTION"
  ) {
    return true;
  }
  const text = `${reason} ${message}`.toLowerCase();
  return (
    text.includes("api key not valid") ||
    text.includes("invalid api key") ||
    text.includes("api_key_invalid") ||
    text.includes("api key expired") ||
    text.includes("key not valid")
  );
}

/** Detects the "Vision API not enabled for this project" condition. */
function hasApiDisabledSignal(message: string): boolean {
  const text = message.toLowerCase();
  return (
    text.includes("has not been used in project") ||
    text.includes("api is not enabled") ||
    text.includes("enable it by visiting")
  );
}

/** Builds a classified failure with a safe message for the given code. */
function failure(
  errorCode: string,
  retryable: boolean,
  httpStatus: number,
  errorClass: string,
): OcrFailure {
  return {
    error: SAFE_MESSAGES[errorCode] ?? genericMessage(errorCode),
    errorCode,
    retryable,
    httpStatus,
    errorClass,
  };
}

/** Fallback wording for codes without a dedicated message. */
function genericMessage(errorCode: string): string {
  if (errorCode.startsWith("HTTP_")) {
    const status = errorCode.slice("HTTP_".length);
    if (status === "429") return SAFE_MESSAGES.HTTP_429;
    if (Number(status) >= 500) return "Google Vision is temporarily unavailable. Try again.";
    return `Google Vision rejected the request (HTTP ${status}).`;
  }
  return "Cloud OCR failed. Try again.";
}
