/**
 * API Route: /api/ocr
 *
 * Server-side endpoint that receives a receipt image, sends it to the
 * Google Vision API for DOCUMENT_TEXT_DETECTION, and returns the extracted
 * text together with per-word bounding boxes.
 */

import { NextResponse } from "next/server";

import type { OCRWord } from "@/lib/receipt-parser";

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
 * Returns { text: string, words: OCRWord[] } on success.
 */
export async function POST(request: Request) {
  const startTime = Date.now();
  try {
    const apiKey = process.env.GOOGLE_VISION_API_KEY;
    if (!apiKey) {
      logServerOcr({ status: "error", errorCode: "MISSING_API_KEY", errorClass: "ConfigError", latencyMs: Date.now() - startTime });
      return NextResponse.json(
        { error: "Missing GOOGLE_VISION_API_KEY on server." },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      logServerOcr({ status: "error", errorCode: "MISSING_IMAGE", errorClass: "ValidationError", latencyMs: Date.now() - startTime });
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString("base64");

    const visionRes = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(apiKey)}`,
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
      },
    );

    if (!visionRes.ok) {
      const body = await visionRes.text();
      logServerOcr({
        status: "error",
        errorCode: `HTTP_${visionRes.status}`,
        errorClass: "UpstreamHttpError",
        latencyMs: Date.now() - startTime,
      });
      return NextResponse.json(
        { error: `Google Vision request failed (${visionRes.status}): ${body}` },
        { status: 502 },
      );
    }

    const visionJson = (await visionRes.json()) as GoogleVisionResponse;
    const first = visionJson.responses?.[0];

    if (first?.error?.message) {
      logServerOcr({
        status: "error",
        errorCode: "VISION_API_ERROR",
        errorClass: "UpstreamApiError",
        latencyMs: Date.now() - startTime,
      });
      return NextResponse.json(
        { error: `Google Vision error: ${first.error.message}` },
        { status: 502 },
      );
    }

    // Extract the full text and word-level bounding boxes from the Vision response.
    const text = first?.fullTextAnnotation?.text ?? "";
    const words = extractGoogleWords(visionJson);

    logServerOcr({ status: "ok", latencyMs: Date.now() - startTime, wordCount: words.length });
    return NextResponse.json({ text, words });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown OCR server error.";
    const errorClass = error instanceof Error ? error.name : "UnknownError";
    logServerOcr({ status: "error", errorCode: "INTERNAL_ERROR", errorClass, latencyMs: Date.now() - startTime });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function logServerOcr(fields: {
  status: "ok" | "error";
  latencyMs: number;
  wordCount?: number;
  errorCode?: string;
  errorClass?: string;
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
