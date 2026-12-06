/**
 * Section: Extra Charges — taxes, service charge, other global charges.
 * Rate and label are editable; amount is auto-derived from
 * rate% × items subtotal and is read-only.
 */

"use client";

import type { ExtraCharge } from "@/lib/receipt-parser";
import {
  CARD_CLASS,
  INPUT_CLASS,
  BTN_ACCENT,
  BTN_DANGER,
  BTN_DANGER_LG,
} from "@/lib/constants";

interface ExtraChargesSectionProps {
  extraCharges: ExtraCharge[];
  itemsSubtotal: number;
  extraChargesTotal: number;
  receiptComputedTotal: number;
  onUpdateExtraCharge: (
    extraChargeId: string,
    field: "label" | "rate",
    value: string,
  ) => void;
  onDeleteExtraCharge: (extraChargeId: string) => void;
  onAddExtraCharge: () => void;
}

export function ExtraChargesSection({
  extraCharges,
  itemsSubtotal,
  extraChargesTotal,
  receiptComputedTotal,
  onUpdateExtraCharge,
  onDeleteExtraCharge,
  onAddExtraCharge,
}: ExtraChargesSectionProps) {
  return (
    <section className={CARD_CLASS}>
      <h2 className="text-lg font-semibold text-slate-900">4) Extra Charges</h2>

      {/* Desktop (≥ md): traditional table layout */}
      <div className="hidden overflow-x-auto rounded-md border border-slate-200 md:block">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-semibold text-slate-900">
                Item
              </th>
              <th className="px-3 py-2 text-left font-semibold text-slate-900">
                % of sub total
              </th>
              <th className="px-3 py-2 text-left font-semibold text-slate-900">
                Amount
              </th>
              <th className="px-3 py-2 text-left font-semibold text-slate-900">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {extraCharges.map((charge) => (
              <tr key={charge.id}>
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
                    onChange={(event) =>
                      onUpdateExtraCharge(charge.id, "rate", event.target.value)
                    }
                    className={INPUT_CLASS}
                  />
                </td>
                <td className="px-3 py-2">
                  {/* Amount is auto-calculated from rate% × subtotal and is read-only. */}
                  <input
                    type="number"
                    step="0.01"
                    value={charge.amount}
                    readOnly
                    className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-700"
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
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile (< md): card layout for easy reading and tapping */}
      <div className="space-y-3 md:hidden">
        {extraCharges.map((charge) => (
          <div key={charge.id} className={CARD_CLASS}>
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
                onChange={(event) =>
                  onUpdateExtraCharge(charge.id, "rate", event.target.value)
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Amount (MYR) — auto-calculated
              </label>
              <input
                type="number"
                step="0.01"
                value={charge.amount}
                readOnly
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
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
        ))}
      </div>

      <button
        type="button"
        onClick={onAddExtraCharge}
        className={BTN_ACCENT}
      >
        Add Charge
      </button>
      {extraCharges.length === 0 ? (
        <p className="text-sm text-slate-500">No extra charges detected.</p>
      ) : null}
      <div className="space-y-1 border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
        <p>Items Sub Total: MYR {itemsSubtotal.toFixed(2)}</p>
        <p>Extra Charges Total: MYR {extraChargesTotal.toFixed(2)}</p>
        <p>Total: MYR {receiptComputedTotal.toFixed(2)}</p>
      </div>
    </section>
  );
}
