/**
 * Shared TypeScript types used across the app.
 */

import type { OCRWord, ReceiptItem } from "@/lib/receipt-parser";

/** OCR engine that produced a result. */
export type OcrEngine = "google_vision" | "tesseract";

/** Successful OCR result, including the engine that actually produced it. */
export type OcrResult = {
  text: string;
  words: OCRWord[];
  engine: OcrEngine;
};

/**
 * Structured OCR failure returned by the OCR API for every error path.
 *
 * - `error`: safe, actionable message that can be shown to the user.
 * - `errorCode`: stable machine-readable code for classification and logging.
 * - `retryable`: whether retrying the same request could succeed.
 */
export type OcrErrorResponse = {
  error: string;
  errorCode: string;
  retryable: boolean;
};

/** A person participating in the bill split. */
export type Person = {
  id: string;
  name: string;
  emoji: string;
};

/** Receipt item as displayed in the UI; price may be an empty string while editing. */
export type DisplayItem = Omit<ReceiptItem, "price"> & { price: number | string };

/** Maps itemId -> personIds (empty / missing = unassigned; multiple = equal split). */
export type ItemAssignments = Record<string, string[]>;

/** View mode for the Assign Items section. */
export type AssignViewMode = "items" | "people";

/** View mode for the Personalized Receipts section. */
export type ReceiptViewMode = "receipts" | "consolidated" | "original";

/** Per-person financial breakdown used in receipts and share text. */
export type PerPersonEntry = {
  person: Person;
  items: DisplayItem[];
  subtotal: number;
  extraChargeShare: number;
  extraChargeBreakdown: Array<{ id: string; label: string; amount: number }>;
  total: number;
};

/** A row in the Original Receipt view (split pairs collapsed). */
export type OriginalReceiptRow = {
  id: string;
  name: string;
  originalPrice: number;
  status: import("react").ReactNode;
  statusText: string;
  isUnassigned: boolean;
};
