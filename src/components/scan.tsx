/**
 * Scan Component
 *
 * Handles receipt image upload, OCR mode selection, and orchestrates both
 * cloud (Google Vision) and local (Tesseract.js) OCR engines with automatic
 * fallback between them. Selecting a file auto-starts OCR.
 */

"use client";

import { useEffect, useRef, useState } from "react";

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
  /** Optional cancel back to empty stage. */
  onCancel?: () => void;
};

/** Built-in sample receipts available for quick testing. */
const SAMPLE_RECEIPTS = [
  {
    name: "Café Colombo Receipt",
    src: "/sample-receipts/20260430_211236.jpg",
    filename: "20260430_211236.jpg",
  },
];

export default function Scan({
  onScanComplete,
  onStartManual,
  autoLoadSample,
  onCancel,
}: ScanProps) {
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [error, setError] = useState("");
  const [ocrMode, setOcrMode] = useState<"cloud" | "local">("cloud");
  const [status, setStatus] = useState("");
  const autoStartedKey = useRef<string | null>(null);

  async function handleScan(file: File) {
    setError("");
    setIsScanning(true);
    setScanProgress(0);
    setStatus("");

    try {
      const preferredEngine = ocrMode === "cloud" ? "google_vision" : "tesseract";
      const fallbackEngine = ocrMode === "cloud" ? "tesseract" : "google_vision";

      const runPreferred = () =>
        ocrMode === "cloud"
          ? runCloudOcr(file)
          : runLocalOcr(file, (progress) => setScanProgress(progress));

      const runFallback = () =>
        ocrMode === "cloud"
          ? runLocalOcr(file, (progress) => setScanProgress(progress))
          : runCloudOcr(file);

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

        const fallbackStart = performance.now();
        try {
          const fallbackResult = await runFallback();
          logClientOcr({
            engine: fallbackEngine,
            status: "ok",
            fallback: true,
            latencyMs: Math.round(performance.now() - fallbackStart),
          });
          setStatus(
            `Fell back to ${ocrMode === "cloud" ? "local" : "cloud"} OCR: ${preferredMessage}`,
          );
          onScanComplete(fallbackResult);
        } catch (fallbackError) {
          logClientOcr({
            engine: fallbackEngine,
            status: "error",
            fallback: true,
            latencyMs: Math.round(performance.now() - fallbackStart),
            errorClass: fallbackError instanceof Error ? fallbackError.name : "Error",
            errorCode:
              fallbackError instanceof Error
                ? fallbackError.message.slice(0, 80)
                : "Fallback OCR failed.",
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

  function selectFile(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setUploadedImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    autoStartedKey.current = null;
  }

  async function loadSample(sampleSrc: string, filename: string) {
    setError("");
    try {
      const response = await fetch(sampleSrc);
      if (!response.ok) throw new Error("Failed to load sample receipt.");
      const blob = await response.blob();
      const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
      selectFile(file);
    } catch {
      setError("Failed to load sample receipt.");
    }
  }

  useEffect(() => {
    if (!autoLoadSample || SAMPLE_RECEIPTS.length === 0) return;
    const timer = window.setTimeout(() => {
      void loadSample(SAMPLE_RECEIPTS[0].src, SAMPLE_RECEIPTS[0].filename);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [autoLoadSample]);

  useEffect(() => {
    if (!uploadedImage || isScanning) return;
    const key = `${uploadedImage.name}-${uploadedImage.size}-${uploadedImage.lastModified}`;
    if (autoStartedKey.current === key) return;
    autoStartedKey.current = key;
    const timer = window.setTimeout(() => {
      void handleScan(uploadedImage);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [uploadedImage, isScanning, ocrMode]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {isScanning ? "Scanning..." : "Scan receipt"}
        </h2>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Back
          </button>
        ) : null}
      </div>

      {isScanning ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Receipt preview"
              className="mx-auto max-h-48 rounded-md object-contain"
            />
          ) : null}
          <p className="text-sm text-slate-600">Reading items...</p>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-[width] duration-200 motion-reduce:transition-none"
              style={{ width: `${Math.max(scanProgress, 8)}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-dashed border-slate-300 bg-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label
              htmlFor="receipt-camera"
              className="inline-flex min-h-14 cursor-pointer items-center justify-center rounded-md bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-500 sm:hidden"
            >
              Take photo
            </label>
            <input
              id="receipt-camera"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
              className="sr-only"
            />
            <label
              htmlFor="receipt-file"
              className="inline-flex min-h-14 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {uploadedImage ? "Change file" : "Choose from files"}
            </label>
            <input
              id="receipt-file"
              type="file"
              accept="image/*"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </div>
          <p className="text-sm text-slate-500">
            Tip: flat surface, good light, whole receipt in frame.
          </p>
          {uploadedImage ? (
            <p className="break-words text-sm text-slate-700">
              Selected: <span className="font-medium">{uploadedImage.name}</span>
            </p>
          ) : null}
        </div>
      )}

      {!isScanning && onStartManual ? (
        <p className="text-sm text-slate-600">
          Prefer not to scan?{" "}
          <button
            type="button"
            onClick={onStartManual}
            className="font-medium text-teal-700 hover:underline"
          >
            Enter items manually
          </button>
        </p>
      ) : null}

      {!isScanning ? (
        <details className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">Scan settings</summary>
          <label className="mt-2 flex flex-col gap-1 text-slate-700">
            OCR mode
            <select
              value={ocrMode}
              onChange={(event) => setOcrMode(event.target.value as "cloud" | "local")}
              className="rounded-md border border-slate-300 bg-white px-2 py-2 text-base"
            >
              <option value="cloud">High Accuracy (Google Vision)</option>
              <option value="local">Offline (Tesseract)</option>
            </select>
          </label>
        </details>
      ) : null}

      {status ? <p className="text-sm text-amber-700">{status}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </section>
  );
}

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

async function runLocalOcr(
  file: File,
  onProgress: (progress: number) => void,
): Promise<ScanResult> {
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
