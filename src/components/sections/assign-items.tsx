/**
 * Section: Assign Items — assign receipt items to people.
 * Supports two view modes: "items" (dropdowns per item) and "people"
 * (checkboxes per person for each item).
 */

"use client";

import type {
  AssignViewMode,
  DisplayItem,
  ItemAssignments,
  Person,
} from "@/lib/types";
import {
  CARD_CLASS,
  INPUT_CLASS,
  INPUT_ITEM_CLASS,
  BTN_ACCENT,
  BTN_DANGER,
  BTN_DANGER_LG,
  BTN_SPLIT,
  BTN_SPLIT_LG,
} from "@/lib/constants";
import { toPriceNumber } from "@/lib/utils";

interface AssignItemsSectionProps {
  items: DisplayItem[];
  people: Person[];
  assignments: ItemAssignments;
  viewMode: AssignViewMode;
  onSetViewMode: (mode: AssignViewMode) => void;
  onAssignItem: (itemId: string, personId: string) => void;
  onRenameItem: (itemId: string, nextName: string) => void;
  onUpdateItemPrice: (itemId: string, value: string) => void;
  onFinalizeItemPrice: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onAddAssignItem: () => void;
  onSplitItem: (itemId: string) => void;
  peopleEditMode: Record<string, boolean>;
  peopleDraftItems: Record<string, Set<string>>;
  onEnterPeopleEdit: (personId: string, items: DisplayItem[]) => void;
  onToggleDraftItem: (personId: string, itemId: string) => void;
  onSavePeopleEdit: (personId: string) => void;
  onCancelPeopleEdit: (personId: string) => void;
}

export function AssignItemsSection({
  items,
  people,
  assignments,
  viewMode,
  onSetViewMode,
  onAssignItem,
  onRenameItem,
  onUpdateItemPrice,
  onFinalizeItemPrice,
  onDeleteItem,
  onAddAssignItem,
  onSplitItem,
  peopleEditMode,
  peopleDraftItems,
  onEnterPeopleEdit,
  onToggleDraftItem,
  onSavePeopleEdit,
  onCancelPeopleEdit,
}: AssignItemsSectionProps) {
  return (
    <section className={CARD_CLASS}>
      <h2 className="text-lg font-semibold text-slate-900">3) Assign Items</h2>

      {/* View mode toggle */}
      <div className="flex gap-1 rounded-md bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onSetViewMode("items")}
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            viewMode === "items"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Items View
        </button>
        <button
          type="button"
          onClick={() => onSetViewMode("people")}
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            viewMode === "people"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          People View
        </button>
      </div>

      {/* Items view: mobile cards */}
      {viewMode === "items" && (
        <div className="space-y-2 md:hidden">
          {items.map((item) => (
            <div key={item.id} className={CARD_CLASS}>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Item Name
                </label>
                <input
                  type="text"
                  value={item.name}
                  onChange={(event) => onRenameItem(item.id, event.target.value)}
                  className={INPUT_ITEM_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Price (MYR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={item.price}
                  onChange={(event) => onUpdateItemPrice(item.id, event.target.value)}
                  onBlur={() => onFinalizeItemPrice(item.id)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Assign To
                </label>
                <select
                  value={assignments[item.id] ?? ""}
                  onChange={(event) => onAssignItem(item.id, event.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Unassigned</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.emoji} {person.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onSplitItem(item.id)}
                  className={BTN_SPLIT_LG}
                >
                  Split
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className={BTN_DANGER_LG}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={onAddAssignItem}
            className={BTN_ACCENT}
          >
            Add Item
          </button>
        </div>
      )}

      {/* Items view: desktop table */}
      {viewMode === "items" && (
        <div className="hidden overflow-x-auto rounded-md border border-slate-200 md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">
                  Item
                </th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">
                  Price
                </th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">
                  Assign To
                </th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(event) => onRenameItem(item.id, event.target.value)}
                      className={INPUT_ITEM_CLASS}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={item.price}
                      onChange={(event) => onUpdateItemPrice(item.id, event.target.value)}
                      onBlur={() => onFinalizeItemPrice(item.id)}
                      className={INPUT_CLASS}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={assignments[item.id] ?? ""}
                      onChange={(event) => onAssignItem(item.id, event.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="">Unassigned</option>
                      {people.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.emoji} {person.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onSplitItem(item.id)}
                        className={BTN_SPLIT}
                      >
                        Split
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className={BTN_DANGER}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            onClick={onAddAssignItem}
            className={BTN_ACCENT}
          >
            Add Item
          </button>
        </div>
      )}

      {/* People view: checkboxes per person */}
      {viewMode === "people" && (
        <div className="space-y-3">
          {people.map((person) => {
            const isEditing = Boolean(peopleEditMode[person.id]);
            const draftItems = peopleDraftItems[person.id] ?? new Set<string>();
            return (
              <div
                key={person.id}
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">
                    {person.emoji} {person.name}
                  </h3>
                  {isEditing ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onSavePeopleEdit(person.id)}
                        className={BTN_ACCENT}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancelPeopleEdit(person.id)}
                        className="rounded-md bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEnterPeopleEdit(person.id, items)}
                      className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                    >
                      Edit
                    </button>
                  )}
                </div>
                <div className="mt-2 space-y-1">
                  {items.map((item) => {
                    const checked = isEditing
                      ? draftItems.has(item.id)
                      : assignments[item.id] === person.id;
                    return (
                      <label
                        key={item.id}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!isEditing}
                          onChange={() => onToggleDraftItem(person.id, item.id)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                        />
                        <span className="flex-1 truncate">{item.name}</span>
                        <span className="text-slate-500">
                          MYR {toPriceNumber(item.price).toFixed(2)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
