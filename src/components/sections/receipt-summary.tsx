/**
 * Section: Editable Receipt Summary.
 * Shows restaurant name, date, and total paid; all editable.
 */

"use client";

import type { ReceiptSummary } from "@/lib/receipt-parser";
import { CARD_CLASS, INPUT_CLASS } from "@/lib/constants";

interface ReceiptSummarySectionProps {
  receiptSummary: ReceiptSummary;
  onSummaryChange: (patch: Partial<ReceiptSummary>) => void;
}

export function ReceiptSummarySection({
  receiptSummary,
  onSummaryChange,
}: ReceiptSummarySectionProps) {
  return (
    <section className={CARD_CLASS}>
      <h2 className="text-lg font-semibold text-slate-900">Receipt Summary</h2>
      <div className="space-y-3">
        <div>
          <label
            htmlFor="restaurant-name"
            className="mb-1 block text-xs font-medium text-slate-500"
          >
            Restaurant Name
          </label>
          <input
            id="restaurant-name"
            type="text"
            value={receiptSummary.restaurantName}
            onChange={(event) =>
              onSummaryChange({ restaurantName: event.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="receipt-date" className="mb-1 block text-xs font-medium text-slate-500">
            Date
          </label>
          <input
            id="receipt-date"
            type="text"
            value={receiptSummary.date}
            onChange={(event) => onSummaryChange({ date: event.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="total-paid"
            className="mb-1 block text-xs font-medium text-slate-500"
          >
            Total Paid (MYR)
          </label>
          <input
            id="total-paid"
            type="number"
            step="0.01"
            value={receiptSummary.totalAmountPaid}
            onChange={(event) =>
              onSummaryChange({ totalAmountPaid: event.target.valueAsNumber })
            }
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </section>
  );
}
