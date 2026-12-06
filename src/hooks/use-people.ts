/**
 * Hook that manages the people list and emoji assignment.
 */

"use client";

import { useEffect, useState } from "react";

import { getRandomEmoji } from "@/lib/utils";
import type { Person } from "@/lib/types";

/** Default participants when the app first loads.
 * Emojis start empty to avoid SSR/client hydration mismatches;
 * they are randomized in a client-only effect after hydration.
 */
const defaultPeople: Person[] = [
  { id: "p1", name: "Person 1", emoji: "" },
  { id: "p2", name: "Person 2", emoji: "" },
];

export function usePeople() {
  /** List of people splitting the bill. */
  const [people, setPeople] = useState<Person[]>(defaultPeople);
  /** Input value for adding a new person. */
  const [newPersonName, setNewPersonName] = useState("");

  /**
   * Assign random emojis to default people after client-side hydration.
   * This avoids a server/client mismatch because Math.random() is not
   * safe to call during SSR.
   */
  useEffect(() => {
    // eslint-disable-next-line
    setPeople((current) =>
      current.map((person) => (person.emoji ? person : { ...person, emoji: getRandomEmoji() })),
    );
  }, []);

  /** Adds a new person to the split if the name is non-empty. */
  function addPerson() {
    const name = newPersonName.trim();
    if (!name) return;

    setPeople((current) => [...current, { id: crypto.randomUUID(), name, emoji: getRandomEmoji() }]);
    setNewPersonName("");
  }

  /** Updates the name of an existing person. */
  function renamePerson(personId: string, nextName: string) {
    setPeople((current) =>
      current.map((person) => (person.id === personId ? { ...person, name: nextName } : person)),
    );
  }

  /** Removes a person from the list. */
  function deletePerson(personId: string) {
    setPeople((current) => current.filter((person) => person.id !== personId));
  }

  /** Resets the people list to a suggested count (clamped to 2..12). */
  function setPeopleCount(count: number) {
    const clamped = Math.max(2, Math.min(12, Math.round(count)));
    setPeople(
      Array.from({ length: clamped }, (_, index) => ({
        id: `p${index + 1}`,
        name: `Person ${index + 1}`,
        emoji: getRandomEmoji(),
      })),
    );
  }

  return {
    people,
    newPersonName,
    setNewPersonName,
    addPerson,
    renamePerson,
    deletePerson,
    setPeopleCount,
  };
}
