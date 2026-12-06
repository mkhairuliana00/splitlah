/**
 * Section: People list — add, rename, delete participants.
 */

"use client";

import type { Person } from "@/lib/types";
import { CARD_CLASS, INPUT_CLASS, BTN_PRIMARY, BTN_DANGER } from "@/lib/constants";

interface PeopleSectionProps {
  people: Person[];
  newPersonName: string;
  onNewPersonNameChange: (value: string) => void;
  onAddPerson: () => void;
  onRenamePerson: (personId: string, nextName: string) => void;
  onDeletePerson: (personId: string) => void;
}

export function PeopleSection({
  people,
  newPersonName,
  onNewPersonNameChange,
  onAddPerson,
  onRenamePerson,
  onDeletePerson,
}: PeopleSectionProps) {
  return (
    <section className={CARD_CLASS}>
      <h2 className="text-lg font-semibold text-slate-900">2) People</h2>
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={newPersonName}
            onChange={(event) => onNewPersonNameChange(event.target.value)}
            placeholder="Person name"
            className={INPUT_CLASS}
          />
          <button
            type="button"
            onClick={onAddPerson}
            className={BTN_PRIMARY}
          >
            Add Person
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {people.map((person) => (
            <div key={person.id} className="flex items-center gap-2">
              <span className="text-2xl">{person.emoji}</span>
              <input
                type="text"
                value={person.name}
                onChange={(event) => onRenamePerson(person.id, event.target.value)}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => onDeletePerson(person.id)}
                className={BTN_DANGER}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
