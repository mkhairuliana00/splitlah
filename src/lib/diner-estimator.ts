import { validateDinerCountInput } from "./diner-count.ts";

const DRINK_KEYWORDS =
  /\b(tea|coffee|kopi|teh|latte|americano|cappuccino|mocha|espresso|juice|water|soda|coke|sprite|beer|wine|drink|milo|matcha|chocolate|lemonade|iced|ice)\b/i;

const MIN_DINERS = 2;
const MAX_DINERS = 12;

/**
 * Estimates how many people are at the table from parsed receipt items.
 * Uses the larger of the drink count and the food-based estimate.
 * Clamped to [2, 12].
 */
export function estimateDinerCount(items: Array<{ name: string; quantity?: number }>, rawText = ""): number {
  const pax = rawText.match(/^\s*pax[ \t]*#?\s*:?\s*(\d+)(?=[ \t]*(?:$|dine[ -]?in\b|table\b))/im);
  if (pax) {
    const count = validateDinerCountInput(pax[1]);
    if (count.ok) return count.value;
  }

  if (items.length === 0) return MIN_DINERS;

  let drinkCount = 0;
  let totalQty = 0;

  for (const item of items) {
    const qty = Math.max(1, typeof item.quantity === "number" && Number.isFinite(item.quantity) ? Math.round(item.quantity) : 1);
    totalQty += qty;
    if (DRINK_KEYWORDS.test(item.name)) {
      drinkCount += qty;
    }
  }

  const foodEstimate = Math.floor((totalQty - drinkCount) / 1.5);
  const rawEstimate = Math.max(drinkCount, foodEstimate);

  return Math.max(MIN_DINERS, Math.min(MAX_DINERS, rawEstimate));
}
