import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Route-level checks for POST /api/ocr.
 *
 * The route module is written for the Next.js runtime, where "next/server" and
 * the "@/..." alias are resolved by the bundler. Plain Node needs a small
 * resolver hook to load the same module for these checks.
 *
 * The upstream Google Vision call is stubbed here: these checks cover the
 * server contract, not the provider. Real provider runs are reported
 * separately as manual evidence.
 */

const projectRoot = path.resolve(import.meta.dirname, "..", "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") {
      return nextResolve("next/server.js", context);
    }
    if (specifier.startsWith("@/")) {
      const base = path.join(projectRoot, "src", specifier.slice(2));
      const target = existsSync(`${base}.ts`) ? `${base}.ts` : path.join(base, "index.ts");
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { POST } = await import("../app/api/ocr/route.ts");

const originalFetch = globalThis.fetch;
const originalKey = process.env.GOOGLE_VISION_API_KEY;
const originalInfo = console.info;
const originalError = console.error;
const logs: string[] = [];

function stubFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
): void {
  globalThis.fetch = (async (input: unknown, init?: RequestInit) =>
    handler(String(input), init)) as typeof fetch;
}

function buildRequest(withImage = true): Request {
  const form = new FormData();
  if (withImage) {
    form.append(
      "image",
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "receipt.png", { type: "image/png" }),
    );
  }
  return new Request("http://localhost/api/ocr", { method: "POST", body: form });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("POST /api/ocr", () => {
  beforeEach(() => {
    logs.length = 0;
    process.env.GOOGLE_VISION_API_KEY = "test-key";
    console.info = (...args: unknown[]) => logs.push(args.map(String).join(" "));
    console.error = (...args: unknown[]) => logs.push(args.map(String).join(" "));
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    console.info = originalInfo;
    console.error = originalError;
    if (originalKey === undefined) {
      delete process.env.GOOGLE_VISION_API_KEY;
    } else {
      process.env.GOOGLE_VISION_API_KEY = originalKey;
    }
  });

  it("returns the OCR result with the google_vision engine", async () => {
    stubFetch(() =>
      jsonResponse({
        responses: [
          {
            fullTextAnnotation: {
              text: "TOTAL RM10.00",
              pages: [
                {
                  blocks: [
                    {
                      paragraphs: [
                        {
                          words: [
                            {
                              symbols: [{ text: "TOTAL" }],
                              boundingBox: { vertices: [{ x: 1, y: 2 }, { x: 3, y: 4 }] },
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          },
        ],
      }),
    );

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.engine, "google_vision");
    assert.equal(body.text, "TOTAL RM10.00");
    assert.equal(body.words.length, 1);
    assert.equal(body.words[0].text, "TOTAL");
    assert.equal(body.words[0].x0, 1);
    assert.equal(body.words[0].y1, 4);
  });

  it("returns a valid result when no text was detected", async () => {
    stubFetch(() => jsonResponse({ responses: [{}] }));

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.engine, "google_vision");
    assert.equal(body.text, "");
    assert.deepEqual(body.words, []);
  });

  it("returns a structured error when the image is missing", async () => {
    const response = await POST(buildRequest(false));
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(body).sort(), ["error", "errorCode", "retryable"]);
    assert.equal(body.errorCode, "MISSING_IMAGE");
    assert.equal(body.retryable, false);
    assert.equal(typeof body.error, "string");
  });

  it("returns a structured error when the API key is missing", async () => {
    delete process.env.GOOGLE_VISION_API_KEY;

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 500);
    assert.equal(body.errorCode, "MISSING_API_KEY");
    assert.equal(body.retryable, false);
  });

  it("classifies an upstream 403 as a non-retryable failure", async () => {
    stubFetch(() =>
      jsonResponse({ error: { code: 403, status: "PERMISSION_DENIED", message: "denied" } }, 403),
    );

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.errorCode, "PERMISSION_DENIED");
    assert.equal(body.retryable, false);
  });

  it("classifies an upstream 429 as retryable", async () => {
    stubFetch(() => jsonResponse({ error: { code: 429, message: "slow down" } }, 429));

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 429);
    assert.equal(body.errorCode, "HTTP_429");
    assert.equal(body.retryable, true);
  });

  it("classifies an upstream 5xx as retryable", async () => {
    stubFetch(() => jsonResponse({ error: { code: 503, message: "unavailable" } }, 503));

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.errorCode, "HTTP_503");
    assert.equal(body.retryable, true);
  });

  it("classifies an embedded provider error inside a HTTP 200 body", async () => {
    stubFetch(() =>
      jsonResponse({
        responses: [{ error: { code: 7, status: "PERMISSION_DENIED", message: "denied" } }],
      }),
    );

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 502);
    assert.equal(body.errorCode, "PERMISSION_DENIED");
    assert.equal(body.retryable, false);
  });

  it("fails visibly on a malformed upstream response", async () => {
    stubFetch(() => jsonResponse({ unexpected: "payload" }));

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 502);
    assert.equal(body.errorCode, "MALFORMED_RESPONSE");
    assert.equal(body.retryable, true);
    assert.notEqual(body.text, "");
  });

  it("rejects malformed response entries rather than fabricating empty text", async () => {
    for (const entry of [[], { error: "unreadable" }, { fullTextAnnotation: { text: 123 } }]) {
      stubFetch(() => jsonResponse({ responses: [entry] }));
      const response = await POST(buildRequest());
      const body = await response.json();
      assert.equal(response.status, 502);
      assert.equal(body.errorCode, "MALFORMED_RESPONSE");
    }
  });

  it("treats a network failure as retryable", async () => {
    stubFetch(() => {
      throw new TypeError("fetch failed");
    });

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 502);
    assert.equal(body.errorCode, "NETWORK_ERROR");
    assert.equal(body.retryable, true);
  });

  it("treats an upstream timeout as retryable", async () => {
    stubFetch(() => {
      const error = new Error("The operation was aborted due to timeout");
      error.name = "TimeoutError";
      throw error;
    });

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 504);
    assert.equal(body.errorCode, "TIMEOUT");
    assert.equal(body.retryable, true);
  });

  it("answers unexpected server-side failures with the structured contract", async () => {
    // A response whose status check throws must not escape as an unstructured
    // framework error page.
    stubFetch(
      () =>
        new Proxy(
          {},
          {
            get(_target, property) {
              if (property === "ok") throw new Error("upstream response is broken");
              return undefined;
            },
          },
        ) as unknown as Response,
    );

    const response = await POST(buildRequest());
    const body = await response.json();

    assert.equal(response.status, 500);
    assert.deepEqual(Object.keys(body).sort(), ["error", "errorCode", "retryable"]);
    assert.equal(body.errorCode, "INTERNAL_ERROR");
    assert.equal(body.retryable, true);
  });

  it("keeps the API key and upstream bodies out of the response and the logs", async () => {
    stubFetch(() =>
      jsonResponse({ error: { code: 500, message: "UPSTREAM-SECRET-BODY" } }, 500),
    );

    const response = await POST(buildRequest());
    const raw = await response.text();

    assert.ok(!raw.includes("UPSTREAM-SECRET-BODY"));
    assert.ok(!raw.includes("test-key"));

    const logged = logs.join("\n");
    assert.ok(logged.includes("ocr_request"));
    assert.ok(logged.includes("HTTP_500"));
    assert.ok(logged.includes('"retryable":true'));
    assert.ok(!logged.includes("UPSTREAM-SECRET-BODY"));
    assert.ok(!logged.includes("test-key"));
  });
});
