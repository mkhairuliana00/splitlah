/**
 * Generates a plain-text summary of the bill for sharing.
 * Format depends on the active receipt view mode.
 */

import { CURRENCY } from "@/lib/constants";
import type {
  OriginalReceiptRow,
  PerPersonEntry,
  ReceiptViewMode,
} from "@/lib/types";
import { toPriceNumber } from "@/lib/utils";
import type { ReceiptSummary } from "@/lib/receipt-parser";

/** Inputs needed to build the share text. */
export type ShareTextInput = {
  receiptSummary: ReceiptSummary;
  receiptViewMode: ReceiptViewMode;
  perPersonSummary: PerPersonEntry[];
  originalReceiptRows: OriginalReceiptRow[];
  originalSubtotal: number;
  extraChargesTotal: number;
  originalTotal: number;
};

/**
 * Builds the share text. Switches format based on the receipt view mode:
 * - "receipts": itemized per-person breakdown
 * - "consolidated": compact name: total list
 * - "original": original receipt verification format
 */
export function generateShareText(input: ShareTextInput): string {
  const {
    receiptSummary,
    receiptViewMode,
    perPersonSummary,
    originalReceiptRows,
    originalSubtotal,
    extraChargesTotal,
    originalTotal,
  } = input;

  const lines: string[] = [];

  // Header with restaurant name and date if available.
  if (receiptSummary.restaurantName && receiptSummary.restaurantName !== "-") {
    lines.push(`🧾 ${receiptSummary.restaurantName}`);
  }
  if (receiptSummary.date && receiptSummary.date !== "-") {
    lines.push(`📅 ${receiptSummary.date}`);
  }
  if (lines.length > 0) {
    lines.push("");
  }

  if (receiptViewMode === "receipts") {
    // Itemized per-person format.
    for (const entry of perPersonSummary) {
      if (entry.items.length === 0) continue;
      lines.push(`👤 ${entry.person.name}`);
      for (const item of entry.items) {
        lines.push(`${item.name} ${CURRENCY} ${toPriceNumber(item.price).toFixed(2)}`);
      }
      lines.push(`Subtotal: ${CURRENCY} ${entry.subtotal.toFixed(2)}`);
      for (const charge of entry.extraChargeBreakdown) {
        lines.push(`${charge.label}: ${CURRENCY} ${charge.amount.toFixed(2)}`);
      }
      lines.push(`Total: ${CURRENCY} ${entry.total.toFixed(2)}`);
      lines.push("");
    }
  } else if (receiptViewMode === "consolidated") {
    // Consolidated compact format.
    for (const entry of perPersonSummary) {
      lines.push(`${entry.person.name}: ${CURRENCY} ${entry.total.toFixed(2)}`);
    }
    const grandTotal = perPersonSummary.reduce((sum, entry) => sum + entry.total, 0);
    lines.push("─────────────");
    lines.push(`Total: ${CURRENCY} ${grandTotal.toFixed(2)}`);
  } else if (receiptViewMode === "original") {
    // Original receipt verification format.
    for (const row of originalReceiptRows) {
      lines.push(`${row.name} ${CURRENCY} ${row.originalPrice.toFixed(2)}`);
      lines.push(row.statusText);
      lines.push("");
    }
    lines.push(`Subtotal: ${CURRENCY} ${originalSubtotal.toFixed(2)}`);
    lines.push(`Extra Charges: ${CURRENCY} ${extraChargesTotal.toFixed(2)}`);
    lines.push(`Total: ${CURRENCY} ${originalTotal.toFixed(2)}`);
  }

  return lines.join("\n").trim();
}
