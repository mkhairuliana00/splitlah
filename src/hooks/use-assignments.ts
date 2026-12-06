/**
 * Hook that manages item-to-person assignments and the Assign Items view modes.
 */

"use client";

import { useState } from "react";

import type { AssignViewMode, DisplayItem, ItemAssignments } from "@/lib/types";

export function useAssignments() {
  /** Maps each item ID to the assigned person ID. */
  const [assignments, setAssignments] = useState<ItemAssignments>({});
  /** Current view mode in the Assign Items section. */
  const [viewMode, setViewMode] = useState<AssignViewMode>("items");
  /** Tracks which person cards are in edit mode in People View. */
  const [peopleEditMode, setPeopleEditMode] = useState<Record<string, boolean>>({});
  /** Draft checkbox selections per person during People View editing. */
  const [peopleDraftItems, setPeopleDraftItems] = useState<Record<string, Set<string>>>({});

  /** Assigns an item to a person (or unassigns when personId is empty). */
  function assignItem(itemId: string, personId: string) {
    setAssignments((current) => {
      if (!personId) {
        const next = { ...current };
        delete next[itemId];
        return next;
      }
      return { ...current, [itemId]: personId };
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

  /** Removes all assignments pointing to a deleted person. */
  function removePersonAssignments(personId: string) {
    setAssignments((current) => {
      const next: ItemAssignments = {};
      for (const [itemId, assignedPersonId] of Object.entries(current)) {
        if (assignedPersonId !== personId) {
          next[itemId] = assignedPersonId;
        }
      }
      return next;
    });
  }

  /** Enters edit mode for a person in People View, initializing draft with their current items. */
  function enterPeopleEdit(personId: string, items: DisplayItem[]) {
    const currentAssignedItemIds = new Set(
      items.filter((item) => assignments[item.id] === personId).map((item) => item.id),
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

      // Unassign items previously assigned to this person that are no longer in draft.
      for (const [itemId, assignedPersonId] of Object.entries(current)) {
        if (assignedPersonId === personId && !draft.has(itemId)) {
          delete next[itemId];
        }
      }

      // Assign all draft items to this person.
      for (const itemId of draft) {
        next[itemId] = personId;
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
