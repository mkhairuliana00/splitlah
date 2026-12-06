/**
 * Hook that manages item-to-person assignments and the Assign Items view modes.
 * An item may be assigned to zero, one, or many people (equal price split).
 */

"use client";

import { useState } from "react";

import type { AssignViewMode, DisplayItem, ItemAssignments, Person } from "@/lib/types";

export function useAssignments() {
  /** Maps each item ID to assigned person IDs. */
  const [assignments, setAssignments] = useState<ItemAssignments>({});
  /** Current view mode in the Assign Items section. */
  const [viewMode, setViewMode] = useState<AssignViewMode>("items");
  /** Tracks which person cards are in edit mode in People View. */
  const [peopleEditMode, setPeopleEditMode] = useState<Record<string, boolean>>({});
  /** Draft checkbox selections per person during People View editing. */
  const [peopleDraftItems, setPeopleDraftItems] = useState<Record<string, Set<string>>>({});

  /** Replaces assignees for an item (empty array unassigns). */
  function assignItem(itemId: string, personIds: string[]) {
    setAssignments((current) => {
      const next = { ...current };
      if (personIds.length === 0) {
        delete next[itemId];
      } else {
        next[itemId] = Array.from(new Set(personIds));
      }
      return next;
    });
  }

  /** Toggles one person on/off for an item. */
  function togglePersonOnItem(itemId: string, personId: string) {
    setAssignments((current) => {
      const existing = current[itemId] ?? [];
      const has = existing.includes(personId);
      const nextIds = has
        ? existing.filter((id) => id !== personId)
        : [...existing, personId];
      const next = { ...current };
      if (nextIds.length === 0) {
        delete next[itemId];
      } else {
        next[itemId] = nextIds;
      }
      return next;
    });
  }

  /** Assigns every person to an item (equal split). */
  function assignAllPeopleToItem(itemId: string, people: Person[]) {
    assignItem(
      itemId,
      people.map((person) => person.id),
    );
  }

  /** Assigns every unassigned item to all people (equal split each). */
  function splitUnassignedEqually(items: DisplayItem[], people: Person[]) {
    if (people.length === 0) return;
    const everyone = people.map((person) => person.id);
    setAssignments((current) => {
      const next = { ...current };
      for (const item of items) {
        const assignees = next[item.id] ?? [];
        if (assignees.length === 0) {
          next[item.id] = [...everyone];
        }
      }
      return next;
    });
  }

  /** Clears all assignments (called when a new scan completes). */
  function resetAssignments() {
    setAssignments({});
  }

  /** Removes the assignment for a deleted item. */
  function removeAssignment(itemId: string) {
    setAssignments((current) => {
      const next = { ...current };
      delete next[itemId];
      return next;
    });
  }

  /** Removes a deleted person from every item's assignee list. */
  function removePersonAssignments(personId: string) {
    setAssignments((current) => {
      const next: ItemAssignments = {};
      for (const [itemId, personIds] of Object.entries(current)) {
        const filtered = personIds.filter((id) => id !== personId);
        if (filtered.length > 0) {
          next[itemId] = filtered;
        }
      }
      return next;
    });
  }

  /** Enters edit mode for a person in People View, initializing draft with their current items. */
  function enterPeopleEdit(personId: string, items: DisplayItem[]) {
    const currentAssignedItemIds = new Set(
      items
        .filter((item) => (assignments[item.id] ?? []).includes(personId))
        .map((item) => item.id),
    );
    setPeopleEditMode((prev) => ({ ...prev, [personId]: true }));
    setPeopleDraftItems((prev) => ({ ...prev, [personId]: currentAssignedItemIds }));
  }

  /** Toggles an item in a person's draft selection during People View editing. */
  function toggleDraftItem(personId: string, itemId: string) {
    setPeopleDraftItems((prev) => {
      const draft = new Set(prev[personId] ?? []);
      if (draft.has(itemId)) {
        draft.delete(itemId);
      } else {
        draft.add(itemId);
      }
      return { ...prev, [personId]: draft };
    });
  }

  /** Saves a person's draft selections, updating the global assignments. */
  function savePeopleEdit(personId: string) {
    const draft = peopleDraftItems[personId] ?? new Set<string>();

    setAssignments((current) => {
      const next: ItemAssignments = { ...current };

      for (const [itemId, personIds] of Object.entries(current)) {
        if (personIds.includes(personId) && !draft.has(itemId)) {
          const filtered = personIds.filter((id) => id !== personId);
          if (filtered.length === 0) {
            delete next[itemId];
          } else {
            next[itemId] = filtered;
          }
        }
      }

      for (const itemId of draft) {
        const existing = next[itemId] ?? [];
        if (!existing.includes(personId)) {
          next[itemId] = [...existing, personId];
        }
      }

      return next;
    });

    setPeopleEditMode((prev) => ({ ...prev, [personId]: false }));
  }

  /** Cancels a person's edit mode, discarding draft changes. */
  function cancelPeopleEdit(personId: string) {
    setPeopleEditMode((prev) => ({ ...prev, [personId]: false }));
    setPeopleDraftItems((prev) => {
      const next = { ...prev };
      delete next[personId];
      return next;
    });
  }

  /** Cleans up People View edit state for a deleted person. */
  function cleanupPersonEditState(personId: string) {
    setPeopleEditMode((prev) => {
      const next = { ...prev };
      delete next[personId];
      return next;
    });
    setPeopleDraftItems((prev) => {
      const next = { ...prev };
      delete next[personId];
      return next;
    });
  }

  return {
    assignments,
    viewMode,
    setViewMode,
    peopleEditMode,
    peopleDraftItems,
    assignItem,
    togglePersonOnItem,
    assignAllPeopleToItem,
    splitUnassignedEqually,
    resetAssignments,
    removeAssignment,
    removePersonAssignments,
    enterPeopleEdit,
    toggleDraftItem,
    savePeopleEdit,
    cancelPeopleEdit,
    cleanupPersonEditState,
  };
}
