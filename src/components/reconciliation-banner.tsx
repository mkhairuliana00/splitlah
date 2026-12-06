/**
 * Surfaces computed vs receipt totals and offers one-tap fixes.
 */

"use client";

import { formatCurrency, totalsMatch } from "@/lib/utils";

interface ReconciliationBannerProps {
  itemsSubtotal: number;
  extraChargesTotal: number;
  grandTotal: number;
  receiptTotal: number;
  onUseReceiptTotal: () => void;
  onFixCharges: () => void;
}

export function ReconciliationBanner({
  itemsSubtotal,
  extraChargesTotal,
  grandTotal,
  receiptTotal,
  onUseReceiptTotal,
  onFixCharges,
}: ReconciliationBannerProps) {
  if (!(receiptTotal > 0) || totalsMatch(grandTotal, receiptTotal)) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
        <p className="font-medium tabular-nums">
          Items {formatCurrency(itemsSubtotal)} + Charges{" "}
          {formatCurrency(extraChargesTotal)} = {formatCurrency(grandTotal)}
          {receiptTotal > 0 ? (
            <span className="ml-2 font-normal text-emerald-700">
              Matches receipt {formatCurrency(receiptTotal)}
            </span>
          ) : null}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-950">
      <p className="font-medium">
        Totals don&apos;t match: items + charges{" "}
        <span className="tabular-nums">{formatCurrency(grandTotal)}</span> vs receipt{" "}
        <span className="tabular-nums">{formatCurrency(receiptTotal)}</span>
      </p>
      <p className="text-xs text-amber-800 tabular-nums">
        Items {formatCurrency(itemsSubtotal)} + Charges{" "}
        {formatCurrency(extraChargesTotal)} = {formatCurrency(grandTotal)}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onUseReceiptTotal}
          className="rounded-md bg-amber-600 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-500"
        >
          Use receipt total
        </button>
        <button
          type="button"
          onClick={onFixCharges}
          className="rounded-md border border-amber-400 bg-white px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          Fix charges
        </button>
      </div>
    </div>
  );
}
