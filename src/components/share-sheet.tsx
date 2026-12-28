/**
 * Final share surface: mobile bottom sheet / desktop panel overlay content.
 */

"use client";

import { useMemo, useState } from "react";

import type { PerPersonEntry, ReceiptViewMode } from "@/lib/types";
import type { ReceiptSummary } from "@/lib/receipt-parser";
import { generateShareText, type ShareTextInput } from "@/lib/share-text";
import { formatCurrency, totalsMatch } from "@/lib/utils";

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  receiptSummary: ReceiptSummary;
  perPersonSummary: PerPersonEntry[];
  grandTotal: number;
  receiptTotal: number;
  onShareWhatsApp: () => void;
  onCopyText: () => void;
  copyToast: string;
  buildShareInput: () => ShareTextInput;
  receiptViewMode: ReceiptViewMode;
  onSetReceiptViewMode: (mode: ReceiptViewMode) => void;
}

export function ShareSheet({
  open,
  onClose,
  receiptSummary,
  perPersonSummary,
  grandTotal,
  receiptTotal,
  onShareWhatsApp,
  onCopyText,
  copyToast,
  buildShareInput,
  receiptViewMode,
  onSetReceiptViewMode,
}: ShareSheetProps) {
  const [expandedPersonId, setExpandedPersonId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const previewText = useMemo(() => {
    if (!showPreview) return "";
    return generateShareText(buildShareInput());
  }, [buildShareInput, showPreview]);

  if (!open) return null;

  const matchesReceipt = receiptTotal > 0 && totalsMatch(grandTotal, receiptTotal);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6">
      <button
        type="button"
        aria-label="Close share sheet"
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-sheet-title"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl lg:rounded-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 lg:hidden" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="share-sheet-title" className="text-lg font-semibold text-slate-900">
              Share the split
            </h2>
            {receiptSummary.restaurantName && receiptSummary.restaurantName !== "-" ? (
              <p className="break-words text-sm text-slate-500">
                {receiptSummary.restaurantName}
                {receiptSummary.date && receiptSummary.date !== "-"
                  ? ` · ${receiptSummary.date}`
                  : ""}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <ul className="space-y-2">
          {perPersonSummary.map((entry) => {
            const expanded = expandedPersonId === entry.person.id;
            return (
              <li key={entry.person.id} className="rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedPersonId(expanded ? null : entry.person.id)
                  }
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
                >
                  <span className="min-w-0 truncate font-medium text-slate-900">
                    {entry.person.emoji} {entry.person.name}
                  </span>
                  <span className="shrink-0 text-lg font-semibold tabular-nums text-slate-900">
                    {formatCurrency(entry.total)}
                  </span>
                </button>
                {expanded ? (
                  <div className="space-y-1 border-t border-slate-100 px-3 py-2 text-sm text-slate-600">
                    {entry.items.length === 0 ? (
                      <p>No items</p>
                    ) : (
                      entry.items.map((item) => (
                        <p key={item.id} className="truncate">
                          {item.name}
                        </p>
                      ))
                    )}
                  </div>
                ) : entry.items.length > 0 ? (
                  <p className="truncate px-3 pb-3 text-xs text-slate-500">
                    {entry.items.map((item) => item.name).join(", ")}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="mt-4 space-y-1 border-t border-slate-200 pt-3">
          <p className="flex justify-between text-base font-bold text-slate-900">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(grandTotal)}</span>
          </p>
          {matchesReceipt ? (
            <p className="text-sm text-emerald-700">Matches receipt</p>
          ) : receiptTotal > 0 ? (
            <p className="text-sm text-amber-700 tabular-nums">
              Receipt says {formatCurrency(receiptTotal)}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-900">
            Receipt format
            <select
              value={receiptViewMode}
              onChange={(event) => onSetReceiptViewMode(event.target.value as ReceiptViewMode)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
            >
              <option value="receipts">Personalized Receipts</option>
              <option value="consolidated">Consolidated List</option>
              <option value="original">Original Receipt</option>
            </select>
          </label>
          <button
            type="button"
            onClick={onShareWhatsApp}
            className="w-full rounded-md bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Share to WhatsApp
          </button>
          <button
            type="button"
            onClick={onCopyText}
            className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            aria-live="polite"
          >
            {copyToast ? "Copied" : "Copy text"}
          </button>
          <button
            type="button"
            onClick={() => setShowPreview((value) => !value)}
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            {showPreview ? "Hide message preview" : "Preview message"}
          </button>
          {showPreview ? (
            <pre className="whitespace-pre-wrap break-words rounded-md bg-slate-50 p-3 text-xs text-slate-700">
              {previewText}
            </pre>
          ) : null}
        </div>
      </div>
    </div>
  );
}
