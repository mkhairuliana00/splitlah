/**
 * Shared item row for mobile cards and desktop table rows.
 * Chip toggles assign people; edit mode reveals name/price inputs and delete.
 */

"use client";

import type { DisplayItem, Person } from "@/lib/types";
import { BTN_DANGER, INPUT_CLASS, INPUT_ITEM_CLASS } from "@/lib/constants";
import { formatCurrency, toPriceNumber } from "@/lib/utils";

export type ItemRowLayout = "mobile" | "desktop";

interface ItemRowProps {
  item: DisplayItem;
  people: Person[];
  assigneeIds: string[];
  layout: ItemRowLayout;
  isEditing: boolean;
  isUnassigned: boolean;
  onTogglePerson: (personId: string) => void;
  onAssignAll: () => void;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onRenameItem: (nextName: string) => void;
  onUpdateItemPrice: (value: string) => void;
  onFinalizeItemPrice: () => void;
  onDeleteItem: () => void;
}

export function ItemRow({
  item,
  people,
  assigneeIds,
  layout,
  isEditing,
  isUnassigned,
  onTogglePerson,
  onAssignAll,
  onStartEdit,
  onStopEdit,
  onRenameItem,
  onUpdateItemPrice,
  onFinalizeItemPrice,
  onDeleteItem,
}: ItemRowProps) {
  const allSelected = people.length > 0 && people.every((p) => assigneeIds.includes(p.id));
  const borderClass = isUnassigned ? "border-l-4 border-amber-500" : "border-l-4 border-transparent";

  const chips = (
    <div
      className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center"
      role="group"
      aria-label={`Assign ${item.name}`}
    >
      {people.map((person) => {
        const selected = assigneeIds.includes(person.id);
        return (
          <button
            key={person.id}
            type="button"
            aria-pressed={selected}
            aria-label={`${selected ? "Unassign" : "Assign"} ${person.name}`}
            onClick={() => onTogglePerson(person.id)}
            className={`inline-flex min-h-11 w-full max-w-full items-center justify-center gap-1 rounded-full border px-2 text-sm font-medium transition md:w-auto ${
              selected
                ? "border-teal-600 bg-teal-600 text-white ring-2 ring-teal-300"
                : "border-slate-300 bg-white text-slate-800 hover:border-teal-400"
            }`}
          >
            <span aria-hidden className="shrink-0 text-base">{person.emoji}</span>
            <span className="wrap-anywhere text-left">{person.name}</span>
            {selected ? <span className="sr-only"> selected</span> : null}
          </button>
        );
      })}
      {people.length > 0 ? (
        <button
          type="button"
          aria-pressed={allSelected}
          onClick={onAssignAll}
          className={`min-h-11 rounded-md px-3 text-sm font-semibold transition ${
            allSelected
              ? "bg-teal-700 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All
        </button>
      ) : null}
    </div>
  );

  if (layout === "desktop") {
    return (
      <tr className={isUnassigned ? "bg-amber-50/60" : undefined}>
        <td className={`px-3 py-3 ${borderClass}`}>
          {isEditing ? (
            <input
              type="text"
              value={item.name}
              onChange={(event) => onRenameItem(event.target.value)}
              className={INPUT_ITEM_CLASS}
              aria-label="Item name"
            />
          ) : (
            <button
              type="button"
              onClick={onStartEdit}
              className="wrap-anywhere text-left font-medium text-slate-900 hover:underline"
            >
              {item.name}
            </button>
          )}
        </td>
        <td className="px-3 py-3 tabular-nums">
          {isEditing ? (
            <input
              type="number"
              step="0.01"
              value={item.price}
              onChange={(event) => onUpdateItemPrice(event.target.value)}
              onBlur={onFinalizeItemPrice}
              className={INPUT_CLASS}
              aria-label="Item price"
            />
          ) : (
            <button
              type="button"
              onClick={onStartEdit}
              className="text-left text-slate-900 hover:underline"
            >
              {formatCurrency(toPriceNumber(item.price))}
            </button>
          )}
        </td>
        <td className="px-3 py-3">{chips}</td>
        <td className="px-3 py-3">
          {isEditing ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onStopEdit}
                className="rounded-md bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-300"
              >
                Done
              </button>
              <button type="button" onClick={onDeleteItem} className={BTN_DANGER}>
                Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartEdit}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          )}
        </td>
      </tr>
    );
  }

  return (
    <div
      className={`min-h-16 min-w-0 space-y-2 rounded-lg border border-slate-200 bg-white p-3 ${borderClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {isEditing ? (
            <>
              <input
                type="text"
                value={item.name}
                onChange={(event) => onRenameItem(event.target.value)}
                className={INPUT_ITEM_CLASS}
                aria-label="Item name"
              />
              <input
                type="number"
                step="0.01"
                value={item.price}
                onChange={(event) => onUpdateItemPrice(event.target.value)}
                onBlur={onFinalizeItemPrice}
                className={INPUT_CLASS}
                aria-label="Item price"
              />
            </>
          ) : (
            <button
              type="button"
              onClick={onStartEdit}
              className="flex w-full min-w-0 items-baseline justify-between gap-3 text-left"
            >
              <span className="min-w-0 wrap-anywhere font-medium text-slate-900">{item.name}</span>
              <span className="shrink-0 tabular-nums text-slate-900">
                {formatCurrency(toPriceNumber(item.price))}
              </span>
            </button>
          )}
        </div>
        {isEditing ? (
          <div className="flex shrink-0 flex-col gap-2">
            <button
              type="button"
              onClick={onStopEdit}
              className="rounded-md bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-300"
            >
              Done
            </button>
            <button type="button" onClick={onDeleteItem} className={BTN_DANGER}>
              Delete
            </button>
          </div>
        ) : null}
      </div>
      {chips}
    </div>
  );
}
