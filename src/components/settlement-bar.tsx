/**
 * Live per-person totals: sticky bottom strip on mobile, side panel on desktop.
 */

"use client";

import type { PerPersonEntry } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface SettlementBarProps {
  perPersonSummary: PerPersonEntry[];
  assignedCount: number;
  itemCount: number;
  onReviewShare: () => void;
  /** desktop = sticky right column content; mobile = bottom strip */
  variant: "mobile" | "desktop";
}

export function SettlementBar({
  perPersonSummary,
  assignedCount,
  itemCount,
  onReviewShare,
  variant,
}: SettlementBarProps) {
  if (variant === "desktop") {
    return (
      <aside className="sticky top-4 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">Who owes what</h2>
        <ul className="space-y-3">
          {perPersonSummary.map((entry) => (
            <li
              key={entry.person.id}
              className="flex items-center justify-between gap-3 text-slate-900"
            >
              <span className="truncate font-medium">
                <span className="mr-1 text-lg" aria-hidden>
                  {entry.person.emoji}
                </span>
                {entry.person.name}
              </span>
              <span className="text-xl font-semibold tabular-nums">
                {formatCurrency(entry.total)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-500">
          {assignedCount}/{itemCount} assigned
        </p>
        <button
          type="button"
          onClick={onReviewShare}
          className="w-full rounded-md bg-teal-600 px-4 py-3 text-base font-semibold text-white hover:bg-teal-500"
        >
          Review & share
        </button>
      </aside>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 py-3">
        <div className="flex min-w-0 flex-1 gap-3 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {perPersonSummary.map((entry) => (
            <button
              key={entry.person.id}
              type="button"
              onClick={onReviewShare}
              className="flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-md px-1 py-1 text-slate-900"
            >
              <span className="text-lg" aria-hidden>
                {entry.person.emoji}
              </span>
              <span className="max-w-[4.5rem] truncate text-[11px] text-slate-500">
                {entry.person.name}
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {formatCurrency(entry.total)}
              </span>
            </button>
          ))}
        </div>
        <div className="shrink-0 space-y-1 text-right">
          <p className="text-xs text-slate-500">
            {assignedCount}/{itemCount} assigned
          </p>
          <button
            type="button"
            onClick={onReviewShare}
            className="min-h-14 rounded-md bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-500"
          >
            Review & share
          </button>
        </div>
      </div>
    </div>
  );
}
