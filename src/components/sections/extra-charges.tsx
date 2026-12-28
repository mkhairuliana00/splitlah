/**
 * Section: Extra Charges — taxes, service charge, other global charges.
 * Collapsed by default into a summary row; expands to edit.
 */

"use client";

import { useMemo } from "react";

import type { ExtraCharge } from "@/lib/receipt-parser";
import {
  CARD_CLASS,
  INPUT_CLASS,
  BTN_ACCENT,
  BTN_DANGER,
  BTN_DANGER_LG,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";

interface ExtraChargesSectionProps {
  extraCharges: ExtraCharge[];
  itemsSubtotal: number;
  extraChargesTotal: number;
  receiptComputedTotal: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onUpdateExtraCharge: (
    extraChargeId: string,
    field: "label" | "rate",
    value: string,
  ) => void;
  onDeleteExtraCharge: (extraChargeId: string) => void;
  onAddExtraCharge: () => void;
}

function normalizeChargeLabel(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function ExtraChargesSection({
  extraCharges,
  itemsSubtotal,
  extraChargesTotal,
  receiptComputedTotal,
  expanded,
  onToggleExpanded,
  onUpdateExtraCharge,
  onDeleteExtraCharge,
  onAddExtraCharge,
}: ExtraChargesSectionProps) {
  const summaryLabel = useMemo(() => {
    if (extraCharges.length === 0) return "No charges";
    return extraCharges
      .map((charge) =>
        charge.rate > 0 ? `${charge.label} ${charge.rate}%` : charge.label,
      )
      .join(" + ");
  }, [extraCharges]);

  const duplicateLabels = useMemo(() => {
    const counts = new Map<string, number>();
    for (const charge of extraCharges) {
      const key = normalizeChargeLabel(charge.label);
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return new Set(
      [...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key),
    );
  }, [extraCharges]);

  return (
    <section className={CARD_CLASS}>
      <button
        type="button"
        onClick={onToggleExpanded}
        className="flex w-full min-w-0 items-center justify-between gap-3 text-left"
        aria-expanded={expanded}
      >
        <span className="shrink-0 text-lg font-semibold text-slate-900">
          {expanded ? "▼" : "▶"} Charges{" "}
          <span className="font-normal tabular-nums text-slate-600">
            {formatCurrency(extraChargesTotal)}
          </span>
        </span>
        {!expanded ? (
          <span className="min-w-0 truncate text-sm text-slate-500">{summaryLabel}</span>
        ) : null}
      </button>

      {!expanded && duplicateLabels.size > 0 ? (
        <p className="text-sm text-amber-700">
          Possible duplicate charges detected — expand to review.
        </p>
      ) : null}

      {expanded ? (
        <>
          {duplicateLabels.size > 0 ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Suspected duplicates: more than one charge shares the same label. Malaysian
              receipts sometimes compound SST on service — mismatches may be correct.
            </p>
          ) : null}

          <div className="hidden overflow-x-auto rounded-md border border-slate-200 md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-900">Item</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-900">
                    % of sub total
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-900">Amount</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-900">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {extraCharges.map((charge) => {
                  const isDuplicate = duplicateLabels.has(normalizeChargeLabel(charge.label));
                  return (
                    <tr key={charge.id} className={isDuplicate ? "bg-amber-50/70" : undefined}>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={charge.label}
                          onChange={(event) =>
                            onUpdateExtraCharge(charge.id, "label", event.target.value)
                          }
                          className={INPUT_CLASS}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={charge.rate}
                      onFocus={(event) => {
                        if (charge.rate === 0) event.currentTarget.select();
                      }}
                          onChange={(event) =>
                            onUpdateExtraCharge(charge.id, "rate", event.target.value)
                          }
                          className={INPUT_CLASS}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={charge.amount}
                          readOnly
                          className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-700 tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => onDeleteExtraCharge(charge.id)}
                          className={BTN_DANGER}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {extraCharges.map((charge) => {
              const isDuplicate = duplicateLabels.has(normalizeChargeLabel(charge.label));
              return (
                <div
                  key={charge.id}
                  className={`${CARD_CLASS} ${isDuplicate ? "border-amber-300 bg-amber-50/50" : ""}`}
                >
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      Charge Name
                    </label>
                    <input
                      type="text"
                      value={charge.label}
                      onChange={(event) =>
                        onUpdateExtraCharge(charge.id, "label", event.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      % of Subtotal
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={charge.rate}
                      onFocus={(event) => {
                        if (charge.rate === 0) event.currentTarget.select();
                      }}
                      onChange={(event) =>
                        onUpdateExtraCharge(charge.id, "rate", event.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      Amount (RM) — auto-calculated
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={charge.amount}
                      readOnly
                      className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-base text-slate-700 tabular-nums"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onDeleteExtraCharge(charge.id)}
                      className={BTN_DANGER_LG}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="button" onClick={onAddExtraCharge} className={BTN_ACCENT}>
            Add Charge
          </button>
          {extraCharges.length === 0 ? (
            <p className="text-sm text-slate-500">No extra charges detected.</p>
          ) : null}
          <div className="space-y-1 border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900 tabular-nums">
            <p>Items Sub Total: {formatCurrency(itemsSubtotal)}</p>
            <p>Extra Charges Total: {formatCurrency(extraChargesTotal)}</p>
            <p>Total: {formatCurrency(receiptComputedTotal)}</p>
          </div>
        </>
      ) : null}
    </section>
  );
}
