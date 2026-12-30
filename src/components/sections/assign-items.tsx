/**
 * Section: Assign Items — chip toggle assignment with shared ItemRow.
 * Supports Items View (chip rows) and People View (checkbox drafts).
 */

"use client";

import { useEffect, useRef, useState } from "react";

import { ItemRow } from "@/components/item-row";
import type {
  AssignViewMode,
  DisplayItem,
  ItemAssignments,
  Person,
} from "@/lib/types";
import { BTN_ACCENT } from "@/lib/constants";
import { formatCurrency, toPriceNumber } from "@/lib/utils";

interface AssignItemsSectionProps {
  items: DisplayItem[];
  people: Person[];
  assignments: ItemAssignments;
  unassignedCount: number;
  viewMode: AssignViewMode;
  onSetViewMode: (mode: AssignViewMode) => void;
  onTogglePersonOnItem: (itemId: string, personId: string) => void;
  onAssignAllPeopleToItem: (itemId: string) => void;
  onSplitUnassignedEqually: () => void;
  onRenameItem: (itemId: string, nextName: string) => void;
  onUpdateItemPrice: (itemId: string, value: string) => void;
  onFinalizeItemPrice: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onAddAssignItem: () => void;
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
  unassignedCount,
  viewMode,
  onSetViewMode,
  onTogglePersonOnItem,
  onAssignAllPeopleToItem,
  onSplitUnassignedEqually,
  onRenameItem,
  onUpdateItemPrice,
  onFinalizeItemPrice,
  onDeleteItem,
  onAddAssignItem,
  peopleEditMode,
  peopleDraftItems,
  onEnterPeopleEdit,
  onToggleDraftItem,
  onSavePeopleEdit,
  onCancelPeopleEdit,
}: AssignItemsSectionProps) {
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showAllAssignedFlash, setShowAllAssignedFlash] = useState(false);
  const prevUnassignedRef = useRef(unassignedCount);

  useEffect(() => {
    const prev = prevUnassignedRef.current;
    prevUnassignedRef.current = unassignedCount;
    if (!(prev > 0 && unassignedCount === 0 && items.length > 0)) return;
    const showTimer = window.setTimeout(() => setShowAllAssignedFlash(true), 0);
    const hideTimer = window.setTimeout(() => setShowAllAssignedFlash(false), 1600);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [unassignedCount, items.length]);

  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold text-slate-900">Assign Items</h2>

      {viewMode === "items" && items.length > 0 ? (
        <div className="space-y-2">
          {unassignedCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <span>
                {unassignedCount} of {items.length} items unassigned
              </span>
              <button
                type="button"
                onClick={onSplitUnassignedEqually}
                className="rounded-md bg-amber-600 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-500"
              >
                Split unassigned equally
              </button>
            </div>
          ) : showAllAssignedFlash ? (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900">
              All items assigned
            </div>
          ) : null}
        </div>
      ) : null}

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

      {viewMode === "items" && (
        <div className="space-y-2 md:hidden">
          {items.map((item) => {
            const assigneeIds = assignments[item.id] ?? [];
            return (
              <ItemRow
                key={item.id}
                item={item}
                people={people}
                assigneeIds={assigneeIds}
                layout="mobile"
                isEditing={editingItemId === item.id}
                isUnassigned={assigneeIds.length === 0}
                onTogglePerson={(personId) => onTogglePersonOnItem(item.id, personId)}
                onAssignAll={() => onAssignAllPeopleToItem(item.id)}
                onStartEdit={() => setEditingItemId(item.id)}
                onStopEdit={() => setEditingItemId(null)}
                onRenameItem={(nextName) => onRenameItem(item.id, nextName)}
                onUpdateItemPrice={(value) => onUpdateItemPrice(item.id, value)}
                onFinalizeItemPrice={() => onFinalizeItemPrice(item.id)}
                onDeleteItem={() => {
                  onDeleteItem(item.id);
                  setEditingItemId(null);
                }}
              />
            );
          })}
          <button type="button" onClick={onAddAssignItem} className={BTN_ACCENT}>
            Add Item
          </button>
        </div>
      )}

      {viewMode === "items" && (
        <div className="hidden overflow-x-auto rounded-md border border-slate-200 md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">Item</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">Price</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">Who</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {items.map((item) => {
                const assigneeIds = assignments[item.id] ?? [];
                return (
                  <ItemRow
                    key={item.id}
                    item={item}
                    people={people}
                    assigneeIds={assigneeIds}
                    layout="desktop"
                    isEditing={editingItemId === item.id}
                    isUnassigned={assigneeIds.length === 0}
                    onTogglePerson={(personId) => onTogglePersonOnItem(item.id, personId)}
                    onAssignAll={() => onAssignAllPeopleToItem(item.id)}
                    onStartEdit={() => setEditingItemId(item.id)}
                    onStopEdit={() => setEditingItemId(null)}
                    onRenameItem={(nextName) => onRenameItem(item.id, nextName)}
                    onUpdateItemPrice={(value) => onUpdateItemPrice(item.id, value)}
                    onFinalizeItemPrice={() => onFinalizeItemPrice(item.id)}
                    onDeleteItem={() => {
                      onDeleteItem(item.id);
                      setEditingItemId(null);
                    }}
                  />
                );
              })}
            </tbody>
          </table>
          <div className="p-3">
            <button type="button" onClick={onAddAssignItem} className={BTN_ACCENT}>
              Add Item
            </button>
          </div>
        </div>
      )}

      {viewMode === "people" && (
        <div className="grid gap-y-4 md:grid-cols-2 md:gap-x-6">
          {people.map((person) => {
            const isEditing = Boolean(peopleEditMode[person.id]);
            const draftItems = peopleDraftItems[person.id] ?? new Set<string>();
            const availableItems = items.filter((item) => {
              const assignees = assignments[item.id] ?? [];
              return assignees.length === 0 || assignees.includes(person.id);
            });
            return (
              <div
                key={person.id}
                className="min-w-0 border-b border-slate-200 pb-4 last:border-b-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="min-w-0 truncate font-semibold text-slate-900">
                    {person.emoji} {person.name}
                  </h3>
                  {isEditing ? (
                    <div className="flex shrink-0 gap-2">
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
                      className="shrink-0 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                    >
                      Edit
                    </button>
                  )}
                </div>
                <div className="mt-2 space-y-1">
                  {availableItems.length === 0 ? (
                    <p className="text-sm text-slate-500">No items available for this person.</p>
                  ) : null}
                  {availableItems.map((item) => {
                    const checked = isEditing
                      ? draftItems.has(item.id)
                      : (assignments[item.id] ?? []).includes(person.id);
                    return (
                      <label
                        key={item.id}
                        className="flex min-w-0 items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!isEditing}
                          onChange={() => onToggleDraftItem(person.id, item.id)}
                          className="h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600"
                        />
                        <span className="min-w-0 flex-1 wrap-anywhere">{item.name}</span>
                        <span className="shrink-0 tabular-nums text-slate-500">
                          {formatCurrency(toPriceNumber(item.price))}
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
