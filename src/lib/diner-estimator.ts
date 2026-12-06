const DRINK_KEYWORDS =
  /\b(tea|coffee|kopi|teh|latte|americano|cappuccino|mocha|espresso|juice|water|soda|coke|sprite|beer|wine|drink|milo|matcha|chocolate|lemonade|iced|ice)\b/i;

const MIN_DINERS = 2;
const MAX_DINERS = 12;

/**
 * Estimates how many people are at the table from parsed receipt items.
 * Uses drink count as the primary signal when at least 2 drinks are present,
 * otherwise falls back to total item quantity. Clamped to [2, 12].
 */
export function estimateDinerCount(items: Array<{ name: string; quantity?: number }>): number {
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

  const rawEstimate =
    drinkCount >= MIN_DINERS ? drinkCount : Math.round(totalQty / 1.5);

  return Math.max(MIN_DINERS, Math.min(MAX_DINERS, rawEstimate));
}
