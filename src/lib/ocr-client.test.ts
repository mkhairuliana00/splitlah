import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  CLOUD_OCR_MAX_ATTEMPTS,
  CLOUD_OCR_RETRY_DELAYS_MS,
  OcrCloudError,
  requestCloudOcr,
  sanitizeWords,
  isCloudConfigurationCode,
} from "./ocr-client.ts";

/** Builds a JSON response for the stubbed fetch. */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A receipt file for the requests under test. */
function receiptFile(): File {
  return new File([new Uint8Array([1, 2, 3])], "receipt.jpg", { type: "image/jpeg" });
}

/** Records the delays the retry policy asked for. */
function sleepRecorder(): { sleep: (ms: number) => Promise<void>; delays: number[] } {
  const delays: number[] = [];
  return {
    delays,
    sleep: async (ms: number) => {
      delays.push(ms);
    },
  };
}

describe("requestCloudOcr", () => {
  it("retries timeouts while reading the response body", async () => {
    let calls = 0;
    const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calls += 1;
      if (calls === 2) return jsonResponse({ text: "recovered", words: [] });
      return {
        ok: true,
        json: () => new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
      } as Response;
    };
    const events: string[] = [];
    const result = await requestCloudOcr(receiptFile(), {
      fetchImpl, attemptTimeoutMs: 20, sleepImpl: async () => {},
      onAttempt: (event) => { if (event.code) events.push(event.code); },
    });
    assert.equal(calls, 2);
    assert.deepEqual(events, ["TIMEOUT"]);
    assert.equal(result.text, "recovered");
  });

  it("recognizes every server configuration code for actionable warnings", () => {
    for (const code of ["INVALID_API_KEY", "API_DISABLED", "HTTP_401", "HTTP_403"]) {
      assert.equal(isCloudConfigurationCode(code), true, code);
    }
  });

  it("returns the cloud result with the google_vision engine", async () => {
    const fetchImpl = async () =>
      jsonResponse({ text: "TOTAL 12.00", words: [{ text: "TOTAL", x0: 1, x1: 2, y0: 3, y1: 4 }] });

    const result = await requestCloudOcr(receiptFile(), { fetchImpl });

    assert.equal(result.engine, "google_vision");
    assert.equal(result.text, "TOTAL 12.00");
    assert.equal(result.words.length, 1);
  });

  it("retries a transient failure and returns the eventual cloud result", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls < 3) {
        return jsonResponse({ error: "Busy", errorCode: "HTTP_503", retryable: true }, 503);
      }
      return jsonResponse({ text: "ok", words: [] });
    };
    const { sleep, delays } = sleepRecorder();

    const result = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: sleep });

    assert.equal(calls, 3);
    assert.deepEqual(delays, [500, 1000]);
    assert.equal(result.text, "ok");
    assert.equal(result.engine, "google_vision");
  });

  it("gives up after three attempts and reports the attempt count", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return jsonResponse({ error: "Busy", errorCode: "HTTP_503", retryable: true }, 503);
    };
    const { sleep, delays } = sleepRecorder();

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: sleep }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, CLOUD_OCR_MAX_ATTEMPTS);
    assert.equal(error.attempts, 3);
    assert.equal(error.code, "HTTP_503");
    assert.equal(error.retryable, true);
    assert.deepEqual(delays, CLOUD_OCR_RETRY_DELAYS_MS);
  });

  it("does not retry a structured non-retryable error, even on HTTP 500", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return jsonResponse(
        {
          error: "Missing GOOGLE_VISION_API_KEY on server.",
          errorCode: "MISSING_API_KEY",
          retryable: false,
        },
        500,
      );
    };
    const { sleep, delays } = sleepRecorder();

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: sleep }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, 1);
    assert.equal(error.code, "MISSING_API_KEY");
    assert.equal(error.retryable, false);
    assert.deepEqual(delays, []);
  });

  it("keeps configuration codes non-retryable even when the server marks them retryable", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return jsonResponse(
        { error: "Billing is disabled.", errorCode: "BILLING_DISABLED", retryable: true },
        500,
      );
    };

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: async () => {} }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, 1);
    assert.equal(error.retryable, false);
    assert.equal(error.code, "BILLING_DISABLED");
  });

  it("does not retry an authentication failure returned as HTTP 401", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return new Response("unauthorized", { status: 401 });
    };

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: async () => {} }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, 1);
    assert.equal(error.retryable, false);
  });

  it("retries a network failure and recovers", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls < 3) throw new TypeError("Failed to fetch");
      return jsonResponse({ text: "recovered", words: [] });
    };
    const { sleep, delays } = sleepRecorder();

    const result = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: sleep });

    assert.equal(calls, 3);
    assert.deepEqual(delays, [500, 1000]);
    assert.equal(result.text, "recovered");
  });

  it("aborts an attempt that exceeds the per-attempt timeout", async () => {
    const fetchImpl = (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });

    const error = await requestCloudOcr(receiptFile(), {
      fetchImpl,
      sleepImpl: async () => {},
      maxAttempts: 1,
      attemptTimeoutMs: 20,
    }).catch((caught: unknown) => caught);

    assert.ok(error instanceof OcrCloudError);
    assert.equal(error.code, "TIMEOUT");
    assert.equal(error.retryable, true);
  });

  it("fails visibly on a malformed response instead of returning empty text", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return jsonResponse({ unexpected: true });
    };

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: async () => {} }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, 1);
    assert.equal(error.code, "MALFORMED_RESPONSE");
    assert.equal(error.retryable, false);
  });

  it("treats a successful response without detected text as a valid result", async () => {
    const fetchImpl = async () => jsonResponse({ text: "", words: [] });

    const result = await requestCloudOcr(receiptFile(), { fetchImpl });

    assert.equal(result.text, "");
    assert.deepEqual(result.words, []);
    assert.equal(result.engine, "google_vision");
  });

  it("applies the same classification to an error embedded in HTTP 200", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return jsonResponse({
        error: "Resource exhausted.",
        errorCode: "RESOURCE_EXHAUSTED",
        retryable: true,
      });
    };
    const { sleep, delays } = sleepRecorder();

    const error = await requestCloudOcr(receiptFile(), { fetchImpl, sleepImpl: sleep }).catch(
      (caught: unknown) => caught,
    );

    assert.ok(error instanceof OcrCloudError);
    assert.equal(calls, 3);
    assert.equal(error.code, "RESOURCE_EXHAUSTED");
    assert.equal(error.retryable, true);
    assert.deepEqual(delays, [500, 1000]);
  });

  it("reports every attempt to the attempt listener", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls === 1) {
        return jsonResponse({ error: "Busy", errorCode: "HTTP_503", retryable: true }, 503);
      }
      return jsonResponse({ text: "ok", words: [] });
    };
    const attempts: Array<{ attempt: number; outcome: string; code?: string }> = [];

    await requestCloudOcr(receiptFile(), {
      fetchImpl,
      sleepImpl: async () => {},
      onAttempt: (event) =>
        attempts.push({ attempt: event.attempt, outcome: event.outcome, code: event.code }),
    });

    assert.equal(attempts.length, 2);
    assert.equal(attempts[0].outcome, "error");
    assert.equal(attempts[0].code, "HTTP_503");
    assert.equal(attempts[1].outcome, "ok");
  });
});

describe("sanitizeWords", () => {
  it("drops words without usable bounding boxes", () => {
    const words = sanitizeWords([
      { text: "keep", x0: 1, x1: 2, y0: 3, y1: 4 },
      { text: "drop-missing-x1", x0: 1, y0: 3, y1: 4 },
      null,
      undefined,
    ]);

    assert.equal(words.length, 1);
    assert.equal(words[0].text, "keep");
  });
});
