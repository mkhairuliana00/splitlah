/**
 * Shared utility functions.
 */

import { NICE_EMOJIS, CURRENCY } from "@/lib/constants";
import type { DisplayItem } from "@/lib/types";

/** Returns a random emoji from the pool. */
export function getRandomEmoji(): string {
  return NICE_EMOJIS[Math.floor(Math.random() * NICE_EMOJIS.length)] ?? "🙂";
}

/** Converts an item price to a number, treating empty strings as 0. */
export function toPriceNumber(price: number | string): number {
  if (price === "") return 0;
  return typeof price === "number" ? price : Number(price);
}

/** Formats a number as a currency string, e.g. "MYR 12.34". */
export function formatCurrency(amount: number): string {
  return `${CURRENCY} ${amount.toFixed(2)}`;
}

/**
 * Splits items with quantity > 1 into individual rows so each unit
 * can be assigned to a different person.
 *
 * @param items - Parsed receipt items (may have quantities > 1).
 * @returns Array where every item has quantity 1 and a unique ID.
 */
export function expandItemsByQuantity(items: DisplayItem[]): DisplayItem[] {
  const expanded: DisplayItem[] = [];

  for (const item of items) {
    const qty = Number.isFinite(item.quantity) && item.quantity > 1 ? Math.round(item.quantity) : 1;
    if (qty <= 1) {
      expanded.push({ ...item, quantity: 1 });
      continue;
    }

    // Derive unit price so each split row has the correct individual price.
    const numericPrice = toPriceNumber(item.price);
    const baseUnit = item.unitPrice ?? numericPrice / qty;
    const roundedUnit = Number.parseFloat(baseUnit.toFixed(2));
    for (let i = 0; i < qty; i += 1) {
      expanded.push({
        ...item,
        id: crypto.randomUUID(),
        quantity: 1,
        price: roundedUnit,
      });
    }
  }

  return expanded;
}
