/**
 * Hook that manages receipt items, summary, and raw OCR text state.
 */

"use client";

import { useState } from "react";

import { parseReceiptData, type ExtraCharge, type ReceiptSummary } from "@/lib/receipt-parser";
import type { DisplayItem } from "@/lib/types";
import { expandItemsByQuantity, toPriceNumber } from "@/lib/utils";
import type { ScanResult } from "@/components/scan";

export function useReceiptItems() {
  /** Raw OCR text for the debug view. */
  const [ocrText, setOcrText] = useState("");
  /** Parsed receipt line items (quantities expanded to individual rows). */
  const [items, setItems] = useState<DisplayItem[]>([]);
  /** Parsed receipt summary (restaurant, date, total). */
  const [receiptSummary, setReceiptSummary] = useState<ReceiptSummary>({
    restaurantName: "-",
    date: "-",
    totalAmountPaid: 0,
  });

  /**
   * Callback invoked when OCR scanning completes.
   * Parses the raw OCR result, expands quantities, and resets assignments.
   * Returns the parsed extra charges and a possible error message so the
   * caller can coordinate state resets.
   */
  function handleScanComplete(scanResult: ScanResult): {
    items: DisplayItem[];
    extraCharges: ExtraCharge[];
    itemError: string;
    itemCount: number;
  } {
    const parsedReceipt = parseReceiptData(scanResult.text, scanResult.words);
    const parsedItems = expandItemsByQuantity(parsedReceipt.items);

    setOcrText(scanResult.text);
    setItems(parsedItems);
    setReceiptSummary((current) => ({
      ...parsedReceipt.summary,
      restaurantName: parsedReceipt.summary.restaurantName || current.restaurantName,
      date: parsedReceipt.summary.date || current.date,
    }));

    const itemError =
      parsedItems.length === 0
        ? "OCR worked, but no table items were detected from columns. Try a clearer photo."
        : "";

    return {
      items: parsedItems,
      extraCharges: parsedReceipt.extraCharges,
      itemError,
      itemCount: parsedItems.length,
    };
  }

  /** Renames a receipt item. */
  function renameItem(itemId: string, nextName: string) {
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, name: nextName } : item)),
    );
  }

  /** Deletes a receipt item. */
  function deleteItem(itemId: string) {
    setItems((current) => current.filter((item) => item.id !== itemId));
  }

  /** Updates the price of a receipt item from a string input. */
  function updateItemPrice(itemId: string, value: string) {
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, price: value } : item)),
    );
  }

  /** Converts an empty price string to 0 when the user leaves the input. */
  function finalizeItemPrice(itemId: string) {
    setItems((current) =>
      current.map((item) =>
        item.id === itemId && item.price === "" ? { ...item, price: 0 } : item,
      ),
    );
  }

  /** Adds a blank item row for manual entry. */
  function addAssignItem() {
    setItems((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name: "New Item",
        quantity: 1,
        price: "",
      },
    ]);
  }

  /**
   * Splits an item into two equal halves.
   * The original item's price is halved and a new unassigned item
   * with the same name (appended with " (split)") and halved price
   * is inserted immediately after it. originalPrice and splitGroupId
   * are set so the Original Receipt view can show the pre-split price.
   */
  function splitItem(itemId: string) {
    setItems((current) => {
      const index = current.findIndex((item) => item.id === itemId);
      if (index === -1) return current;

      const original = current[index];
      const numericPrice = toPriceNumber(original.price);
      const halfPrice = Math.round(numericPrice * 100) / 100 / 2;
      const roundedHalf = Math.round(halfPrice * 100) / 100;
      const splitGroupId = `split-${itemId}-${Date.now()}`;

      /** Appends " (split)" to a name if it isn't already present. */
      const withSplitLabel = (name: string) =>
        name.endsWith(" (split)") ? name : `${name} (split)`;

      const newItem: DisplayItem = {
        id: crypto.randomUUID(),
        name: withSplitLabel(original.name),
        price: roundedHalf,
        quantity: original.quantity,
        originalPrice: numericPrice,
        splitGroupId,
      };

      const next = [...current];
      next[index] = {
        ...original,
        name: withSplitLabel(original.name),
        price: roundedHalf,
        originalPrice: original.originalPrice ?? numericPrice,
        splitGroupId,
      };
      next.splice(index + 1, 0, newItem);
      return next;
    });
  }

  return {
    ocrText,
    items,
    receiptSummary,
    setReceiptSummary,
    handleScanComplete,
    renameItem,
    deleteItem,
    updateItemPrice,
    finalizeItemPrice,
    addAssignItem,
    splitItem,
  };
}
