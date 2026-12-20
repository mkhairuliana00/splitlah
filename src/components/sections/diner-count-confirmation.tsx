/**
 * Section: Diner count confirmation between scanning and assignment.
 */

"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import {
  MAX_CUSTOM_DINER_COUNT,
  MIN_CUSTOM_DINER_COUNT,
  validateDinerCountInput,
} from "@/lib/diner-count";
import { BTN_PRIMARY, CARD_CLASS, INPUT_CLASS } from "@/lib/constants";

interface DinerCountConfirmationSectionProps {
  /** Suggested count from the receipt estimator (unchanged heuristic). */
  estimatedCount: number;
  /** Number of parsed receipt items waiting to be assigned. */
  itemCount: number;
  /** Applies the confirmed count. Returns false if rejected or already applied. */
  onConfirmCount: (count: number) => boolean;
}

export function DinerCountConfirmationSection({
  estimatedCount,
  itemCount,
  onConfirmCount,
}: DinerCountConfirmationSectionProps) {
  const [isChanging, setIsChanging] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  useEffect(() => {
    if (isChanging) {
      inputRef.current?.focus();
    }
  }, [isChanging]);

  function handleAcceptEstimate() {
    setError("");
    onConfirmCount(estimatedCount);
  }

  function handleToggleChangeCount() {
    setError("");
    setIsChanging((open) => !open);
  }

  function handleSubmitCustomCount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const badInput = Boolean(inputRef.current?.validity.badInput);
    const result = validateDinerCountInput(customInput, { badInput });
    if (!result.ok) {
      setError(result.error);
      inputRef.current?.focus();
      return;
    }

    setError("");
    onConfirmCount(result.value);
  }

  return (
    <section aria-labelledby={headingId} className={CARD_CLASS}>
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-500">
          {itemCount === 1
            ? "1 item parsed and ready to assign."
            : `${itemCount} items parsed and ready to assign.`}
        </p>
        <h2 id={headingId} className="text-xl font-semibold text-slate-900">
          We estimate {estimatedCount} people. Is that correct?
        </h2>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleAcceptEstimate}
          className={`${BTN_PRIMARY} min-h-11 w-full sm:w-auto`}
        >
          Yes, continue
        </button>
        <button
          type="button"
          aria-expanded={isChanging}
          aria-controls={isChanging ? `${inputId}-form` : undefined}
          onClick={handleToggleChangeCount}
          className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 sm:w-auto"
        >
          Change count
        </button>
      </div>

      {isChanging ? (
        <form
          id={`${inputId}-form`}
          noValidate
          onSubmit={handleSubmitCustomCount}
          className="space-y-3 border-t border-slate-200 pt-3"
        >
          <p className="text-sm text-slate-600">
            Estimated from this receipt: {estimatedCount} people.
          </p>
          <div className="space-y-1.5">
            <label htmlFor={inputId} className="block text-sm font-medium text-slate-800">
              Number of people
            </label>
            <input
              ref={inputRef}
              id={inputId}
              name="dinerCount"
              type="number"
              inputMode="numeric"
              min={MIN_CUSTOM_DINER_COUNT}
              max={MAX_CUSTOM_DINER_COUNT}
              step={1}
              value={customInput}
              onChange={(event) => {
                setCustomInput(event.target.value);
                if (error) setError("");
              }}
              placeholder={String(estimatedCount)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${errorId} ${hintId}` : hintId}
              className={INPUT_CLASS}
            />
            <p id={hintId} className="text-xs text-slate-500">
              Enter a whole number from {MIN_CUSTOM_DINER_COUNT} to {MAX_CUSTOM_DINER_COUNT}.
            </p>
            {error ? (
              <p id={errorId} role="alert" className="text-sm font-medium text-red-700">
                {error}
              </p>
            ) : null}
          </div>
          <button type="submit" className={`${BTN_PRIMARY} min-h-11 w-full sm:w-auto`}>
            Create people
          </button>
        </form>
      ) : null}
    </section>
  );
}
