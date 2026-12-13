/**
 * Scan Component
 *
 * Handles receipt image upload, OCR mode selection, and orchestrates both
 * cloud (Google Vision) and local (Tesseract.js) OCR engines with automatic
 * fallback between them. Selecting a file auto-starts OCR.
 *
 * Policy (R-001):
 * - Cloud calls use the bounded retry policy in `lib/ocr-client`.
 * - Only an exhausted transient cloud failure falls back to local OCR.
 * - A deterministic cloud failure surfaces immediately, without fallback.
 * - Downstream callback errors stay outside the OCR retry and fallback path.
 */

"use client";

import { useEffect, useRef, useState } from "react";

import type { OCRWord } from "@/lib/receipt-parser";
import type { OcrResult } from "@/lib/types";
import {
  describeCloudFailure,
  isCloudConfigurationCode,
  OcrCloudError,
  requestCloudOcr,
  sanitizeWords,
  type CloudOcrAttemptEvent,
  type OcrCloudFailure,
} from "@/lib/ocr-client";

/**
 * Parser input contract: raw OCR text plus word boxes.
 *
 * The receipt hook consumes text and words only. Engine metadata belongs to
 * the OCR result (`OcrResult`); manual entry and bill reset are not OCR runs
 * and must not carry an engine.
 */
export type ScanResult = {
  text: string;
  words: OCRWord[];
};

/** Details of a deterministic cloud failure, reported to the session monitor. */
export type CloudFailureReport = {
  kind: "configuration" | "error";
  code: string;
  message: string;
};

/** Callbacks the OCR flow reports to, owned by the composition root. */
type OcrFlowCallbacks = {
  /** Reports local OCR progress, 0 to 100. */
  onProgress: (progress: number) => void;
  /** Shows a status line under the scan panel. */
  setStatus: (message: string) => void;
  /** Called after every successful cloud OCR call. */
  onCloudSuccess?: () => void;
  /** Called when a cloud-preferred scan exhausts its retries and uses local OCR. */
  onCloudFallback?: () => void;
  /** Called when a cloud OCR call fails deterministically. */
  onCloudError?: (report: CloudFailureReport) => void;
};

/** Props for the Scan component. */
type ScanProps = {
  /** Callback invoked when OCR finishes successfully. */
  onScanComplete: (result: OcrResult) => void | Promise<void>;
  /** Callback invoked when the user chooses to start manually without a receipt. */
  onStartManual?: () => void;
  /** Automatically load the first built-in sample receipt on mount. */
  autoLoadSample?: boolean;
  /** Optional cancel back to empty stage. */
  onCancel?: () => void;
  /** Called when a cloud-preferred scan exhausts its retries and uses local OCR. */
  onCloudFallback?: () => void;
  /** Called after every successful cloud OCR call. */
  onCloudSuccess?: () => void;
  /** Called when a cloud OCR call fails deterministically. */
  onCloudError?: (report: CloudFailureReport) => void;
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
  onCloudFallback,
  onCloudSuccess,
  onCloudError,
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

    let result: OcrResult;
    try {
      result = await runOcr(file, ocrMode, {
        onProgress: setScanProgress,
        setStatus,
        onCloudSuccess,
        onCloudFallback,
        onCloudError,
      });
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : "Failed to scan receipt.");
      setIsScanning(false);
      return;
    }

    // Downstream parsing and callback failures stay outside the OCR retry and
    // fallback boundary: they must never trigger another OCR attempt. The
    // callback is awaited so an async rejection is handled here too.
    try {
      await onScanComplete(result);
    } catch (downstreamError) {
      logDownstreamError(downstreamError);
      setError("The receipt was read, but its items could not be prepared. Try scanning again.");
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

/**
 * Runs the preferred engine and applies the fallback policy.
 *
 * @returns The OCR result including the engine that produced it.
 */
async function runOcr(
  file: File,
  ocrMode: "cloud" | "local",
  callbacks: OcrFlowCallbacks,
): Promise<OcrResult> {
  if (ocrMode === "cloud") {
    return runCloudPreferred(file, callbacks);
  }
  return runLocalPreferred(file, callbacks);
}

/** Cloud-preferred scan, with local OCR as the automatic fallback. */
async function runCloudPreferred(file: File, callbacks: OcrFlowCallbacks): Promise<OcrResult> {
  const startedAt = performance.now();
  try {
    const result = await requestCloudOcr(file, { onAttempt: logCloudAttempt });
    callbacks.onCloudSuccess?.();
    logClientOcr({
      engine: "google_vision",
      status: "ok",
      fallback: false,
      latencyMs: Math.round(performance.now() - startedAt),
    });
    return result;
  } catch (cloudError) {
    const failure = toCloudFailure(cloudError);
    logClientOcr({
      engine: "google_vision",
      status: "error",
      fallback: false,
      latencyMs: Math.round(performance.now() - startedAt),
      errorClass: cloudError instanceof Error ? cloudError.name : "Error",
      errorCode: failure.code,
      errorDetail: failure.detail,
      retryable: failure.retryable,
      attempts: failure.attempts,
    });

    if (!failure.retryable) {
      // Deterministic failure: surface it now, without an automatic fallback.
      const report = toCloudFailureReport(failure);
      callbacks.onCloudError?.(report);
      throw new Error(report.message);
    }

    // Transient failures are exhausted: count the scan once, then use local OCR.
    callbacks.onCloudFallback?.();

    const fallbackStart = performance.now();
    try {
      const result = await runLocalOcr(file, callbacks.onProgress);
      logClientOcr({
        engine: "tesseract",
        status: "ok",
        fallback: true,
        latencyMs: Math.round(performance.now() - fallbackStart),
      });
      callbacks.setStatus(`Fell back to local OCR: ${failure.message}`);
      return result;
    } catch (localError) {
      logClientOcr({
        engine: "tesseract",
        status: "error",
        fallback: true,
        latencyMs: Math.round(performance.now() - fallbackStart),
        errorClass: localError instanceof Error ? localError.name : "Error",
        errorCode:
          localError instanceof Error ? localError.message.slice(0, 80) : "Local OCR failed.",
      });
      throw localError;
    }
  }
}

/** Local-preferred scan, keeping the existing cloud fallback for local failures. */
async function runLocalPreferred(file: File, callbacks: OcrFlowCallbacks): Promise<OcrResult> {
  const startedAt = performance.now();
  try {
    const result = await runLocalOcr(file, callbacks.onProgress);
    logClientOcr({
      engine: "tesseract",
      status: "ok",
      fallback: false,
      latencyMs: Math.round(performance.now() - startedAt),
    });
    return result;
  } catch (localError) {
    const localMessage = localError instanceof Error ? localError.message : "Local OCR failed.";
    logClientOcr({
      engine: "tesseract",
      status: "error",
      fallback: false,
      latencyMs: Math.round(performance.now() - startedAt),
      errorClass: localError instanceof Error ? localError.name : "Error",
      errorCode: localMessage.slice(0, 80),
    });

    // Existing behavior: a failed local scan falls back to the cloud once.
    const fallbackStart = performance.now();
    try {
      const result = await requestCloudOcr(file, { onAttempt: logCloudAttempt });
      callbacks.onCloudSuccess?.();
      logClientOcr({
        engine: "google_vision",
        status: "ok",
        fallback: true,
        latencyMs: Math.round(performance.now() - fallbackStart),
      });
      callbacks.setStatus(
        `Local OCR failed, so the image was sent to Google Vision cloud OCR: ${localMessage}`,
      );
      return result;
    } catch (cloudError) {
      const failure = toCloudFailure(cloudError);
      logClientOcr({
        engine: "google_vision",
        status: "error",
        fallback: true,
        latencyMs: Math.round(performance.now() - fallbackStart),
        errorClass: cloudError instanceof Error ? cloudError.name : "Error",
        errorCode: failure.code,
        errorDetail: failure.detail,
        retryable: failure.retryable,
        attempts: failure.attempts,
      });
      if (!failure.retryable) {
        const report = toCloudFailureReport(failure);
        callbacks.onCloudError?.(report);
        throw new Error(`${localMessage}. ${report.message}`);
      }
      // No further fallback: the cloud failure ends the scan.
      throw new Error(`${localMessage}. ${failure.message}`);
    }
  }
}

async function runLocalOcr(
  file: File,
  onProgress: (progress: number) => void,
): Promise<OcrResult> {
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
    engine: "tesseract",
  };
}

/** Logs a single cloud attempt for the structured client log. */
function logCloudAttempt(event: CloudOcrAttemptEvent) {
  logClientOcr({
    engine: "google_vision",
    status: event.outcome,
    fallback: false,
    latencyMs: event.latencyMs,
    attempt: event.attempt,
    errorCode: event.code,
    retryable: event.retryable,
  });
}

/** Converts a thrown value into a classified cloud failure. */
function toCloudFailure(error: unknown): OcrCloudFailure {
  if (error instanceof OcrCloudError) {
    return {
      message: error.message,
      code: error.code,
      retryable: error.retryable,
      status: error.status,
      detail: error.detail,
      attempts: error.attempts,
    };
  }
  return {
    message: error instanceof Error ? error.message : "Cloud OCR failed.",
    code: "INTERNAL_ERROR",
    retryable: false,
    attempts: 1,
  };
}

/** Builds the report used for the immediate error and the session warning. */
function toCloudFailureReport(failure: OcrCloudFailure): CloudFailureReport {
  return {
    kind: isCloudConfigurationCode(failure.code) ? "configuration" : "error",
    code: failure.code,
    message: describeCloudFailure(failure),
  };
}

function logClientOcr(fields: {
  engine: "google_vision" | "tesseract";
  status: "ok" | "error";
  fallback: boolean;
  latencyMs: number;
  attempt?: number;
  attempts?: number;
  errorClass?: string;
  errorCode?: string;
  errorDetail?: string;
  retryable?: boolean;
}) {
  const payload = JSON.stringify({ event: "ocr_scan", ...fields });
  if (fields.status === "error") {
    console.error(payload);
  } else {
    console.info(payload);
  }
}

/** Logs a downstream failure that happened after OCR had already succeeded. */
function logDownstreamError(error: unknown) {
  console.error(
    JSON.stringify({
      event: "ocr_scan_downstream_error",
      errorClass: error instanceof Error ? error.name : "Error",
      errorCode: error instanceof Error ? error.message.slice(0, 80) : "Unknown error.",
    }),
  );
}
