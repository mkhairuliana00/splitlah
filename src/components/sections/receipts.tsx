/**
 * Section: Personalized Receipts — three view modes:
 * - "receipts": itemized per-person breakdown cards
 * - "consolidated": compact name: total list
 * - "original": original receipt rows for verification
 * Includes share buttons (WhatsApp / Copy Text).
 */

"use client";

import type {
  OriginalReceiptRow,
  PerPersonEntry,
  ReceiptViewMode,
} from "@/lib/types";
import type { ReceiptSummary } from "@/lib/receipt-parser";
import { formatCurrency, toPriceNumber } from "@/lib/utils";

interface ReceiptsSectionProps {
  receiptViewMode: ReceiptViewMode;
  onSetReceiptViewMode: (mode: ReceiptViewMode) => void;
  receiptSummary: ReceiptSummary;
  perPersonSummary: PerPersonEntry[];
  originalReceiptRows: OriginalReceiptRow[];
  originalSubtotal: number;
  extraChargesTotal: number;
  originalTotal: number;
  onShareWhatsApp: () => void;
  onCopyText: () => void;
  copyToast: string;
}

export function ReceiptsSection({
  receiptViewMode,
  onSetReceiptViewMode,
  receiptSummary,
  perPersonSummary,
  originalReceiptRows,
  originalSubtotal,
  extraChargesTotal,
  originalTotal,
  onShareWhatsApp,
  onCopyText,
  copyToast,
}: ReceiptsSectionProps) {
  const consolidatedGrandTotal = perPersonSummary.reduce(
    (sum, entry) => sum + entry.total,
    0,
  );

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4">
      <h2 className="text-lg font-semibold text-slate-900">
        Personalized Receipts
      </h2>

      {/* Toggle between view modes */}
      <div className="flex w-full min-w-0 gap-1 overflow-x-auto rounded-md bg-slate-100 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => onSetReceiptViewMode("receipts")}
          className={`flex-shrink-0 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
            receiptViewMode === "receipts"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Personalized Receipts
        </button>
        <button
          type="button"
          onClick={() => onSetReceiptViewMode("consolidated")}
          className={`flex-shrink-0 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
            receiptViewMode === "consolidated"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Consolidated List
        </button>
        <button
          type="button"
          onClick={() => onSetReceiptViewMode("original")}
          className={`flex-shrink-0 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
            receiptViewMode === "original"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Original Receipt
        </button>
      </div>

      {/* Share buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onShareWhatsApp}
          className="flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400"
        >
          <span>Share to WhatsApp</span>
        </button>
        <button
          type="button"
          onClick={onCopyText}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Copy Text
        </button>
        {copyToast ? (
          <span className="self-center text-sm text-emerald-600 font-medium">
            {copyToast}
          </span>
        ) : null}
      </div>

      {/* Per-person receipts view */}
      {receiptViewMode === "receipts" && (
        <div className="grid min-w-0 gap-3 md:grid-cols-2">
          {perPersonSummary.map((entry) => (
            <article key={entry.person.id} className="min-w-0 rounded-lg bg-slate-50 p-3">
              <h3 className="truncate font-semibold text-slate-900">
                {entry.person.emoji} {entry.person.name}
              </h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {entry.items.map((item) => (
                  <li key={item.id} className="flex min-w-0 justify-between gap-2">
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatCurrency(toPriceNumber(item.price))}
                    </span>
                  </li>
                ))}
                {entry.items.length === 0 ? <li>No assigned items.</li> : null}
              </ul>
              <div className="mt-3 space-y-1 border-t border-slate-200 pt-2 text-sm text-slate-800">
                <p className="tabular-nums">Subtotal: {formatCurrency(entry.subtotal)}</p>
                {entry.extraChargeBreakdown.map((charge) => (
                  <p key={charge.id} className="tabular-nums">
                    {charge.label}: {formatCurrency(charge.amount)}
                  </p>
                ))}
                <p className="font-semibold text-slate-900 tabular-nums">
                  Total: {formatCurrency(entry.total)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Consolidated list view */}
      {receiptViewMode === "consolidated" && (
        <div className="min-w-0 rounded-lg border border-slate-200 bg-white">
          <div className="divide-y divide-slate-200">
            {perPersonSummary.map((entry) => (
              <div
                key={entry.person.id}
                className="flex min-w-0 items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <span className="min-w-0 truncate font-medium text-slate-900">
                  {entry.person.emoji} {entry.person.name}
                </span>
                <span className="shrink-0 text-slate-700 tabular-nums">
                  {formatCurrency(entry.total)}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
            <span>Total</span>
            <span className="shrink-0 tabular-nums">{formatCurrency(consolidatedGrandTotal)}</span>
          </div>
        </div>
      )}

      {/* Original receipt view */}
      {receiptViewMode === "original" && (
        <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-4 text-center">
            <h3 className="break-words text-lg font-bold text-slate-900">
              {receiptSummary.restaurantName !== "-"
                ? receiptSummary.restaurantName
                : "-"}
            </h3>
            <p className="text-sm text-slate-500">
              {receiptSummary.date !== "-" ? receiptSummary.date : "-"}
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {originalReceiptRows.map((row) => (
              <div
                key={row.id}
                className={`flex items-center justify-between py-3 text-sm ${
                  row.isUnassigned ? "border-l-4 border-amber-500 pl-3" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate font-medium text-slate-900">{row.name}</p>
                  <p className="text-xs">{row.status}</p>
                </div>
                <span className="ml-4 shrink-0 whitespace-nowrap font-medium text-slate-900 tabular-nums">
                  {formatCurrency(row.originalPrice)}
                </span>
              </div>
            ))}
            {originalReceiptRows.length === 0 && (
              <p className="py-4 text-center text-sm text-slate-500">
                No items yet.
              </p>
            )}
          </div>

          <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-sm">
            <p className="flex items-center justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(originalSubtotal)}
              </span>
            </p>
            <p className="flex items-center justify-between">
              <span className="text-slate-600">Extra Charges</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(extraChargesTotal)}
              </span>
            </p>
            <p className="flex items-center justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(originalTotal)}</span>
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            Verify this matches your physical receipt.
          </p>
        </div>
      )}
    </section>
  );
}
