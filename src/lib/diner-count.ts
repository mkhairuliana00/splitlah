/**
 * Pure validation and creation helpers for confirmed diner counts.
 *
 * Kept free of React/DOM dependencies and path aliases so Node's native test
 * runner can import and verify boundary behavior directly.
 */

import { MAX_CUSTOM_DINER_COUNT, MIN_CUSTOM_DINER_COUNT } from "./constants.ts";
import type { Person } from "./types.ts";

export { MAX_CUSTOM_DINER_COUNT, MIN_CUSTOM_DINER_COUNT };

export type DinerCountValidationResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

const RANGE_ERROR_MESSAGE = `Enter a whole number from ${MIN_CUSTOM_DINER_COUNT} to ${MAX_CUSTOM_DINER_COUNT}.`;
const EMPTY_ERROR_MESSAGE = "Enter the number of people.";
const DECIMAL_ERROR_MESSAGE = "Enter a whole number of people (no decimals).";
const NON_NUMERIC_ERROR_MESSAGE = "Enter a whole number of people using digits only.";

/**
 * Validates a numeric diner count at the people-array creation boundary.
 * Never clamps or rounds the submitted value.
 */
export function validateDinerCount(count: number): DinerCountValidationResult {
  if (
    typeof count !== "number" ||
    !Number.isFinite(count) ||
    !Number.isSafeInteger(count) ||
    count < MIN_CUSTOM_DINER_COUNT ||
    count > MAX_CUSTOM_DINER_COUNT
  ) {
    return { ok: false, error: RANGE_ERROR_MESSAGE };
  }

  return { ok: true, value: count };
}

/**
 * Validates raw text input from the custom diner count field.
 * Rejects empty, fractional, nonnumeric, nonfinite, unsafe-integer, zero,
 * negative, and above-maximum values without clamping or rounding.
 */
export function validateDinerCountInput(
  raw: string,
  options?: { badInput?: boolean },
): DinerCountValidationResult {
  if (options?.badInput) {
    return { ok: false, error: NON_NUMERIC_ERROR_MESSAGE };
  }

  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: false, error: EMPTY_ERROR_MESSAGE };
  }

  // Reject decimal/fractional syntax explicitly (e.g. "2.5", "2.0", ".5", "3.").
  if (/^[+-]?(?:\d+\.\d*|\.\d+)$/.test(trimmed)) {
    return { ok: false, error: DECIMAL_ERROR_MESSAGE };
  }

  // Reject negative integers explicitly (e.g. "-1", "-0").
  if (/^-\d+$/.test(trimmed)) {
    return { ok: false, error: RANGE_ERROR_MESSAGE };
  }

  // Require ASCII decimal digits only (rejects "1e3", "+4", "abc", "Infinity", "NaN", "1 0").
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: NON_NUMERIC_ERROR_MESSAGE };
  }

  const parsed = Number(trimmed);
  return validateDinerCount(parsed);
}

/**
 * Builds a fresh people list of exact validated length.
 * Returns null if the count is invalid, preventing clamping, rounding, or
 * unbounded array allocation.
 */
export function createPeopleList(count: number, getEmoji: () => string): Person[] | null {
  const result = validateDinerCount(count);
  if (!result.ok) {
    return null;
  }

  return Array.from({ length: result.value }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Person ${index + 1}`,
    emoji: getEmoji(),
  }));
}
