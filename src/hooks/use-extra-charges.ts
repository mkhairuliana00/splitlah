/**
 * Hook that manages extra charges (tax, service charge, etc.).
 * Amounts are auto-derived from rate% × items subtotal.
 */

"use client";

import { useEffect, useRef, useState } from "react";

import type { ExtraCharge } from "@/lib/receipt-parser";

export function useExtraCharges(itemsSubtotal: number) {
  /** Taxes, service charges, and other global extra charges. */
  const [extraCharges, setExtraCharges] = useState<ExtraCharge[]>([]);
  const scannedSubtotalRef = useRef<number | undefined>(undefined);

  /**
   * Recalculates all extra charge amounts whenever the item subtotal changes.
   * Amount = rate% × itemsSubtotal (rounded to 2 decimal places).
   */
  useEffect(() => {
    // Keep printed amounts when the scanned items first replace the current bill.
    if (scannedSubtotalRef.current === itemsSubtotal) return;
    scannedSubtotalRef.current = undefined;
    setExtraCharges((current) =>
      current.map((charge) => {
        // rate === 0 means a fixed amount (e.g. Adjustment); leave it alone.
        if (charge.rate <= 0) return charge;
        return {
          ...charge,
          amount:
            itemsSubtotal > 0
              ? Math.round((charge.rate / 100) * itemsSubtotal * 100) / 100
              : 0,
        };
      }),
    );
  }, [itemsSubtotal]);

  /**
   * Updates a field (label or rate) on an extra charge.
   * When rate > 0, amount is auto-calculated from the current subtotal.
   * When rate is 0, amount is treated as a fixed value and left unchanged.
   */
  function updateExtraCharge(extraChargeId: string, field: "label" | "rate", value: string) {
    setExtraCharges((current) =>
      current.map((charge) => {
        if (charge.id !== extraChargeId) return charge;

        if (field === "label") {
          return { ...charge, label: value };
        }

        const newRate = Number.isFinite(Number(value)) ? Number(value) : 0;
        if (newRate <= 0) {
          return { ...charge, rate: 0 };
        }

        const newAmount =
          itemsSubtotal > 0
            ? Math.round((newRate / 100) * itemsSubtotal * 100) / 100
            : 0;

        return { ...charge, rate: newRate, amount: newAmount };
      }),
    );
  }

  /**
   * Sets a fixed-amount "Adjustment" charge so items + charges equals the
   * receipt total. Replaces any existing Adjustment row.
   */
  function applyReceiptTotalAdjustment(receiptTotal: number, itemsSubtotalValue: number) {
    setExtraCharges((current) => {
      const withoutAdjustment = current.filter(
        (charge) => charge.label.toLowerCase() !== "adjustment",
      );
      const otherTotal = withoutAdjustment.reduce((sum, charge) => sum + charge.amount, 0);
      const adjustmentAmount =
        Math.round((receiptTotal - itemsSubtotalValue - otherTotal) * 100) / 100;
      if (Math.abs(adjustmentAmount) < 0.005) {
        return withoutAdjustment;
      }
      return [
        ...withoutAdjustment,
        {
          id: crypto.randomUUID(),
          label: "Adjustment",
          rate: 0,
          amount: adjustmentAmount,
        },
      ];
    });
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
  function setCharges(charges: ExtraCharge[], scannedSubtotal?: number) {
    scannedSubtotalRef.current = scannedSubtotal;
    setExtraCharges(charges);
  }

  return {
    extraCharges,
    updateExtraCharge,
    deleteExtraCharge,
    addExtraCharge,
    setCharges,
    applyReceiptTotalAdjustment,
  };
}
