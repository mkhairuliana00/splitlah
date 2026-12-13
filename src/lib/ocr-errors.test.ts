import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  classifyEmbeddedImageFailure,
  classifyMalformedResponse,
  classifyTransportFailure,
  classifyUpstreamHttpFailure,
  missingApiKeyFailure,
  missingImageFailure,
} from "./ocr-errors.ts";

describe("classifyUpstreamHttpFailure", () => {
  it("honors structured configuration reasons even without provider messages", () => {
    for (const [reason, code] of [
      ["SERVICE_DISABLED", "API_DISABLED"],
      ["API_KEY_INVALID", "INVALID_API_KEY"],
      ["API_KEY_EXPIRED", "INVALID_API_KEY"],
      ["API_KEY_SERVICE_BLOCKED", "PERMISSION_DENIED"],
      ["BILLING_DISABLED", "BILLING_DISABLED"],
    ]) {
      const result = classifyUpstreamHttpFailure(503, { reason });
      assert.equal(result.errorCode, code);
      assert.equal(result.retryable, false);
    }
  });

  it("does not retry a deterministic provider rejection wrapped in 5xx", () => {
    const result = classifyUpstreamHttpFailure(502, { providerStatus: "INVALID_ARGUMENT" });
    assert.equal(result.errorCode, "INVALID_ARGUMENT");
    assert.equal(result.retryable, false);
  });

  it("treats 401 as a non-retryable authentication failure", () => {
    const failure = classifyUpstreamHttpFailure(401);
    assert.equal(failure.errorCode, "HTTP_401");
    assert.equal(failure.retryable, false);
    assert.equal(failure.httpStatus, 401);
  });

  it("treats 403 as a non-retryable authentication failure", () => {
    const failure = classifyUpstreamHttpFailure(403);
    assert.equal(failure.errorCode, "HTTP_403");
    assert.equal(failure.retryable, false);
    assert.equal(failure.httpStatus, 403);
  });

  it("keeps the provider permission code for 403 responses", () => {
    const failure = classifyUpstreamHttpFailure(403, {
      providerStatus: "PERMISSION_DENIED",
      message: "Caller does not have permission",
    });
    assert.equal(failure.errorCode, "PERMISSION_DENIED");
    assert.equal(failure.retryable, false);
  });

  it("keeps configuration failures non-retryable even inside a 5xx response", () => {
    const permission = classifyUpstreamHttpFailure(500, {
      providerStatus: "PERMISSION_DENIED",
      message: "Caller does not have permission",
    });
    assert.equal(permission.errorCode, "PERMISSION_DENIED");
    assert.equal(permission.retryable, false);

    const billing = classifyUpstreamHttpFailure(503, {
      message: "BILLING_DISABLED: billing is not enabled for project 1234",
    });
    assert.equal(billing.errorCode, "BILLING_DISABLED");
    assert.equal(billing.retryable, false);

    const invalidKey = classifyUpstreamHttpFailure(500, {
      reason: "keyInvalid",
      message: "API key not valid. Please pass a valid API key.",
    });
    assert.equal(invalidKey.errorCode, "INVALID_API_KEY");
    assert.equal(invalidKey.retryable, false);
  });

  it("detects a disabled Vision API as a configuration failure", () => {
    const failure = classifyUpstreamHttpFailure(403, {
      message:
        "Cloud Vision API has not been used in project 1234 before or it is disabled. Enable it by visiting https://console.cloud.google.com/",
    });
    assert.equal(failure.errorCode, "API_DISABLED");
    assert.equal(failure.retryable, false);
  });

  it("treats 429 as retryable", () => {
    const failure = classifyUpstreamHttpFailure(429);
    assert.equal(failure.errorCode, "HTTP_429");
    assert.equal(failure.retryable, true);
    assert.equal(failure.httpStatus, 429);
  });

  it("treats 5xx as retryable and keeps the HTTP status", () => {
    const failure = classifyUpstreamHttpFailure(503);
    assert.equal(failure.errorCode, "HTTP_503");
    assert.equal(failure.retryable, true);
    assert.equal(failure.httpStatus, 503);
  });

  it("keeps transient provider statuses from 5xx responses", () => {
    const failure = classifyUpstreamHttpFailure(503, { providerStatus: "UNAVAILABLE" });
    assert.equal(failure.errorCode, "UNAVAILABLE");
    assert.equal(failure.retryable, true);
  });

  it("treats deterministic 4xx responses as non-retryable", () => {
    const failure = classifyUpstreamHttpFailure(400);
    assert.equal(failure.errorCode, "HTTP_400");
    assert.equal(failure.retryable, false);

    const invalidArgument = classifyUpstreamHttpFailure(400, {
      providerStatus: "INVALID_ARGUMENT",
    });
    assert.equal(invalidArgument.errorCode, "INVALID_ARGUMENT");
    assert.equal(invalidArgument.retryable, false);
  });

  it("never exposes the upstream message or body", () => {
    const failure = classifyUpstreamHttpFailure(500, {
      message: "UPSTREAM-SECRET-BODY",
    });
    assert.ok(!failure.error.includes("UPSTREAM-SECRET-BODY"));
  });
});

describe("classifyEmbeddedImageFailure", () => {
  it("treats embedded permission errors as non-retryable", () => {
    const failure = classifyEmbeddedImageFailure({
      providerStatus: "PERMISSION_DENIED",
      message: "Caller does not have permission",
    });
    assert.equal(failure.errorCode, "PERMISSION_DENIED");
    assert.equal(failure.retryable, false);
  });

  it("treats embedded transient statuses as retryable", () => {
    for (const providerStatus of [
      "RESOURCE_EXHAUSTED",
      "UNAVAILABLE",
      "DEADLINE_EXCEEDED",
      "INTERNAL",
    ]) {
      const failure = classifyEmbeddedImageFailure({ providerStatus });
      assert.equal(failure.errorCode, providerStatus);
      assert.equal(failure.retryable, true);
    }
  });

  it("maps numeric gRPC codes when the status string is missing", () => {
    const denied = classifyEmbeddedImageFailure({ numericCode: 7 });
    assert.equal(denied.errorCode, "PERMISSION_DENIED");
    assert.equal(denied.retryable, false);

    const unavailable = classifyEmbeddedImageFailure({ numericCode: 14 });
    assert.equal(unavailable.errorCode, "UNAVAILABLE");
    assert.equal(unavailable.retryable, true);
  });

  it("falls back to a deterministic error for unknown embedded failures", () => {
    const failure = classifyEmbeddedImageFailure({ message: "something went wrong" });
    assert.equal(failure.errorCode, "VISION_API_ERROR");
    assert.equal(failure.retryable, false);
  });

  it("treats embedded billing failures as configuration failures", () => {
    const failure = classifyEmbeddedImageFailure({
      message: "Billing is not enabled for project 1234",
    });
    assert.equal(failure.errorCode, "BILLING_DISABLED");
    assert.equal(failure.retryable, false);
  });
});

describe("local and transport failures", () => {
  it("reports a missing API key as a non-retryable server error", () => {
    const failure = missingApiKeyFailure();
    assert.equal(failure.errorCode, "MISSING_API_KEY");
    assert.equal(failure.retryable, false);
    assert.equal(failure.httpStatus, 500);
  });

  it("reports a missing image as a non-retryable bad request", () => {
    const failure = missingImageFailure();
    assert.equal(failure.errorCode, "MISSING_IMAGE");
    assert.equal(failure.retryable, false);
    assert.equal(failure.httpStatus, 400);
  });

  it("treats timeouts and network failures as retryable", () => {
    const timeout = classifyTransportFailure("timeout");
    assert.equal(timeout.errorCode, "TIMEOUT");
    assert.equal(timeout.retryable, true);
    assert.equal(timeout.httpStatus, 504);

    const network = classifyTransportFailure("network");
    assert.equal(network.errorCode, "NETWORK_ERROR");
    assert.equal(network.retryable, true);
    assert.equal(network.httpStatus, 502);
  });

  it("treats malformed upstream responses as a visible, retryable failure", () => {
    const failure = classifyMalformedResponse();
    assert.equal(failure.errorCode, "MALFORMED_RESPONSE");
    assert.equal(failure.retryable, true);
    assert.equal(failure.httpStatus, 502);
  });
});
