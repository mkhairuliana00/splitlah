/**
 * Generates a plain-text summary of the bill for sharing.
 * Format depends on the active receipt view mode.
 */

import type {
  OriginalReceiptRow,
  PerPersonEntry,
  ReceiptViewMode,
} from "@/lib/types";
import { formatCurrency, toPriceNumber } from "./utils.ts";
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

/** Formats a person label using their existing assigned emoji without regenerating it. */
function formatPersonLabel(person: PerPersonEntry["person"]): string {
  return person.emoji ? `${person.emoji} ${person.name}` : person.name;
}

function formatPersonLabelWithTotal(entry: PerPersonEntry): string {
  return `*${formatPersonLabel(entry.person)} — ${formatCurrency(entry.total)}*`;
}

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
    for (const entry of perPersonSummary) {
      if (entry.items.length === 0) continue;
      lines.push(formatPersonLabelWithTotal(entry));
      lines.push("");
      lines.push("Items");
      for (const item of entry.items) {
        lines.push(`• ${item.name} — ${formatCurrency(toPriceNumber(item.price))}`);
      }
      lines.push("");
      lines.push(`Subtotal: ${formatCurrency(entry.subtotal)}`);
      for (const charge of entry.extraChargeBreakdown) {
        lines.push(`${charge.label}: ${formatCurrency(charge.amount)}`);
      }
      lines.push("");
    }
  } else if (receiptViewMode === "consolidated") {
    lines.push("*Per-person totals*");
    lines.push("");
    for (const entry of perPersonSummary) {
      const personLabel = formatPersonLabel(entry.person);
      lines.push(`*${personLabel}:* ${formatCurrency(entry.total)}`);
    }
    const grandTotal = perPersonSummary.reduce((sum, entry) => sum + entry.total, 0);
    lines.push("─────────────");
    lines.push(`*Total: ${formatCurrency(grandTotal)}*`);
  } else if (receiptViewMode === "original") {
    lines.push("*Original receipt*");
    lines.push("");
    for (const row of originalReceiptRows) {
      lines.push(`${row.name} — ${formatCurrency(row.originalPrice)}`);
      lines.push(row.status);
      lines.push("");
    }
    lines.push(`Subtotal: ${formatCurrency(originalSubtotal)}`);
    lines.push(`Extra Charges: ${formatCurrency(extraChargesTotal)}`);
    lines.push("─────────────");
    lines.push(`*Total: ${formatCurrency(originalTotal)}*`);
  }

  return lines.join("\n").trim();
}
