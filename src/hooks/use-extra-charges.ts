/**
 * Hook that manages extra charges (tax, service charge, etc.).
 * Amounts are auto-derived from rate% × items subtotal.
 */

"use client";

import { useEffect, useState } from "react";

import type { ExtraCharge } from "@/lib/receipt-parser";

export function useExtraCharges(itemsSubtotal: number) {
  /** Taxes, service charges, and other global extra charges. */
  const [extraCharges, setExtraCharges] = useState<ExtraCharge[]>([]);

  /**
   * Recalculates all extra charge amounts whenever the item subtotal changes.
   * Amount = rate% × itemsSubtotal (rounded to 2 decimal places).
   */
  useEffect(() => {
    // eslint-disable-next-line
    setExtraCharges((current) =>
      current.map((charge) => ({
        ...charge,
        amount:
          charge.rate > 0 && itemsSubtotal > 0
            ? Math.round((charge.rate / 100) * itemsSubtotal * 100) / 100
            : 0,
      })),
    );
  }, [itemsSubtotal]);

  /**
   * Updates a field (label or rate) on an extra charge.
   * When rate is changed, amount is auto-calculated from the current subtotal.
   * Amount is read-only and derived from rate% × subtotal.
   */
  function updateExtraCharge(extraChargeId: string, field: "label" | "rate", value: string) {
    setExtraCharges((current) =>
      current.map((charge) => {
        if (charge.id !== extraChargeId) return charge;

        if (field === "label") {
          return { ...charge, label: value };
        }

        const newRate = Number.isFinite(Number(value)) ? Number(value) : 0;
        const newAmount =
          newRate > 0 && itemsSubtotal > 0
            ? Math.round((newRate / 100) * itemsSubtotal * 100) / 100
            : 0;

        return { ...charge, rate: newRate, amount: newAmount };
      }),
    );
  }

  /** Removes an extra charge. */
  function deleteExtraCharge(extraChargeId: string) {
    setExtraCharges((current) => current.filter((charge) => charge.id !== extraChargeId));
  }

  /** Adds a blank extra charge row for manual entry. */
  function addExtraCharge() {
    setExtraCharges((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        label: "New Charge",
        rate: 0,
        amount: 0,
      },
    ]);
  }

  /** Replaces all extra charges (called when a new scan completes). */
  function setCharges(charges: ExtraCharge[]) {
    setExtraCharges(charges);
  }

  return {
    extraCharges,
    updateExtraCharge,
    deleteExtraCharge,
    addExtraCharge,
    setCharges,
  };
}
