/**
 * Scan Component
 *
 * Handles receipt image upload, OCR mode selection, and orchestrates both
 * cloud (Google Vision) and local (Tesseract.js) OCR engines with automatic
 * fallback between them.
 */

"use client";

import { useEffect, useState } from "react";

import type { OCRWord } from "@/lib/receipt-parser";

/** Result returned after a successful OCR scan. */
export type ScanResult = {
  text: string;
  words: OCRWord[];
};

/** Props for the Scan component. */
type ScanProps = {
  /** Callback invoked when OCR finishes successfully. */
  onScanComplete: (result: ScanResult) => void;
  /** Callback invoked when the user chooses to start manually without a receipt. */
  onStartManual?: () => void;
  /** Automatically load the first built-in sample receipt on mount. */
  autoLoadSample?: boolean;
};

/** Built-in sample receipts available for quick testing. */
const SAMPLE_RECEIPTS = [
  {
    name: "Café Colombo Receipt",
    src: "/sample-receipts/20260430_211236.jpg",
    filename: "20260430_211236.jpg",
  },
];

export default function Scan({ onScanComplete, onStartManual, autoLoadSample }: ScanProps) {
  /** Currently selected image file. */
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  /** Whether an OCR scan is currently running. */
  const [isScanning, setIsScanning] = useState(false);
  /** Progress percentage (0-100) for local Tesseract OCR. */
  const [scanProgress, setScanProgress] = useState(0);
  /** Error message to display to the user. */
  const [error, setError] = useState("");
  /** Preferred OCR engine: cloud = Google Vision, local = Tesseract.js. */
  const [ocrMode, setOcrMode] = useState<"cloud" | "local">("cloud");
  /** Status text for fallback notifications. */
  const [status, setStatus] = useState("");

  /**
   * Starts the OCR scan using the preferred engine.
   * If the preferred engine fails, automatically falls back to the other engine.
   */
  async function handleScan() {
    if (!uploadedImage) {
      setError("Please upload a receipt image first.");
      return;
    }

    setError("");
    setIsScanning(true);
    setScanProgress(0);
    setStatus("");

    try {
      // Run the preferred OCR engine first.
      const preferredEngine = ocrMode === "cloud" ? "google_vision" : "tesseract";
      const fallbackEngine = ocrMode === "cloud" ? "tesseract" : "google_vision";

      const runPreferred = () =>
        ocrMode === "cloud"
          ? runCloudOcr(uploadedImage)
          : runLocalOcr(uploadedImage, (progress) => setScanProgress(progress));

      const runFallback = () =>
        ocrMode === "cloud"
          ? runLocalOcr(uploadedImage, (progress) => setScanProgress(progress))
          : runCloudOcr(uploadedImage);

      const preferredStart = performance.now();
      try {
        const result = await runPreferred();
        logClientOcr({
          engine: preferredEngine,
          status: "ok",
          fallback: false,
          latencyMs: Math.round(performance.now() - preferredStart),
        });
        onScanComplete(result);
      } catch (preferredError) {
        const preferredMessage =
          preferredError instanceof Error ? preferredError.message : "Preferred OCR failed.";
        logClientOcr({
          engine: preferredEngine,
          status: "error",
          fallback: false,
          latencyMs: Math.round(performance.now() - preferredStart),
          errorClass: preferredError instanceof Error ? preferredError.name : "Error",
          errorCode: preferredMessage.slice(0, 80),
        });

        // Preferred OCR failed — attempt fallback and notify user.
        const fallbackStart = performance.now();
        try {
          const fallbackResult = await runFallback();
          logClientOcr({
            engine: fallbackEngine,
            status: "ok",
            fallback: true,
            latencyMs: Math.round(performance.now() - fallbackStart),
          });
          setStatus(`Fell back to ${ocrMode === "cloud" ? "local" : "cloud"} OCR: ${preferredMessage}`);
          onScanComplete(fallbackResult);
        } catch (fallbackError) {
          logClientOcr({
            engine: fallbackEngine,
            status: "error",
            fallback: true,
            latencyMs: Math.round(performance.now() - fallbackStart),
            errorClass: fallbackError instanceof Error ? fallbackError.name : "Error",
            errorCode: fallbackError instanceof Error ? fallbackError.message.slice(0, 80) : "Fallback OCR failed.",
          });
          throw fallbackError;
        }
      }
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : "Failed to scan receipt.");
    } finally {
      setIsScanning(false);
    }
  }

  /**
   * Fetches a sample receipt image from the public directory and converts
   * it into a File object ready for OCR.
   */
  async function loadSample(sampleSrc: string, filename: string) {
    setError("");
    try {
      const response = await fetch(sampleSrc);
      if (!response.ok) throw new Error("Failed to load sample receipt.");
      const blob = await response.blob();
      const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
      setUploadedImage(file);
    } catch {
      setError("Failed to load sample receipt.");
    }
  }

  useEffect(() => {
    if (autoLoadSample && SAMPLE_RECEIPTS.length > 0) {
      loadSample(SAMPLE_RECEIPTS[0].src, SAMPLE_RECEIPTS[0].filename);
    }
  }, [autoLoadSample]);

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 p-4">
      <h2 className="text-lg font-semibold text-slate-900">1) Scan Receipt</h2>

      <div className="flex items-center gap-3">
        <label
          htmlFor="receipt-file"
          className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          {uploadedImage ? "Change File" : "Choose File"}
        </label>
        <span className="text-sm text-slate-600">
          {uploadedImage ? (
            <span className="font-medium text-slate-900">{uploadedImage.name}</span>
          ) : (
            "No file chosen"
          )}
        </span>
        <input
          id="receipt-file"
          type="file"
          accept="image/*"
          onChange={(event) => setUploadedImage(event.target.files?.[0] ?? null)}
          className="sr-only"
        />
        <label
          htmlFor="receipt-camera"
          className="inline-flex cursor-pointer items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Take Photo
        </label>
        <input
          id="receipt-camera"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => setUploadedImage(event.target.files?.[0] ?? null)}
          className="sr-only"
        />
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <label className="text-sm text-slate-700">
          OCR Mode:
          <select
            value={ocrMode}
            onChange={(event) => setOcrMode(event.target.value as "cloud" | "local")}
            className="ml-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
          >
            <option value="cloud">High Accuracy (Google Vision)</option>
            <option value="local">Offline (Tesseract)</option>
          </select>
        </label>
      </div>

      <button
        type="button"
        onClick={handleScan}
        disabled={isScanning || !uploadedImage}
        className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-400 md:w-auto"
      >
        {isScanning ? `Scanning... ${scanProgress}%` : "Run OCR Scan"}
      </button>

      {onStartManual ? (
        <button
          type="button"
          onClick={onStartManual}
          className="text-sm text-gray-500 underline hover:text-gray-800"
        >
          Start without receipt →
        </button>
      ) : null}

      <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          No receipt? Try a sample
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          {SAMPLE_RECEIPTS.map((sample) => (
            <div
              key={sample.src}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sample.src}
                alt={sample.name}
                className="h-14 w-14 rounded-md object-cover"
              />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-slate-800">{sample.name}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => loadSample(sample.src, sample.filename)}
                    disabled={isScanning}
                    className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                  >
                    Use
                  </button>
                  <a
                    href={sample.src}
                    download={sample.filename}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Download
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {status ? <p className="text-sm text-amber-700">{status}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </section>
  );
}

/**
 * Sends an image to the server-side /api/ocr endpoint (Google Vision).
 *
 * @param file - Receipt image file.
 * @returns Extracted text and word bounding boxes.
 * @throws If the cloud OCR request fails.
 */
async function runCloudOcr(file: File): Promise<ScanResult> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch("/api/ocr", {
    method: "POST",
    body: formData,
  });
  const data = (await response.json()) as { text?: string; words?: OCRWord[]; error?: string };
  if (!response.ok) {
    throw new Error(data.error ?? "Cloud OCR failed.");
  }
  return {
    text: data.text ?? "",
    words: sanitizeWords(data.words),
  };
}

/**
 * Runs Tesseract.js OCR entirely in the browser.
 *
 * @param file - Receipt image file.
 * @param onProgress - Callback fired with recognition progress (0-100).
 * @returns Extracted text and word bounding boxes.
 */
async function runLocalOcr(
  file: File,
  onProgress: (progress: number) => void,
): Promise<ScanResult> {
  // Dynamic import so Tesseract.js is only loaded when local OCR is actually used.
  const Tesseract = (await import("tesseract.js")).default;
  const result = await Tesseract.recognize(file, "eng", {
    logger: (message) => {
      if (message.status === "recognizing text") {
        onProgress(Math.round((message.progress ?? 0) * 100));
      }
    },
  });

  const ocrData = result.data as unknown as {
    words?: Array<{
      text?: string;
      bbox?: { x0?: number; x1?: number; y0?: number; y1?: number };
    } | null>;
  };

  return {
    text: result.data.text ?? "",
    words: sanitizeWords(
      (ocrData.words ?? []).map((word) => ({
        text: word?.text ?? "",
        x0: word?.bbox?.x0,
        x1: word?.bbox?.x1,
        y0: word?.bbox?.y0,
        y1: word?.bbox?.y1,
      })),
    ),
  };
}

/**
 * Filters out words with invalid or missing bounding box coordinates.
 *
 * @param words - Raw word array from an OCR engine.
 * @returns Sanitized array of valid OCRWord objects.
 */
function sanitizeWords(words: Array<Partial<OCRWord> | null | undefined> | undefined): OCRWord[] {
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

function logClientOcr(fields: {
  engine: "google_vision" | "tesseract";
  status: "ok" | "error";
  fallback: boolean;
  latencyMs: number;
  errorClass?: string;
  errorCode?: string;
}) {
  const payload = JSON.stringify({ event: "ocr_scan", ...fields });
  if (fields.status === "error") {
    console.error(payload);
  } else {
    console.info(payload);
  }
}
