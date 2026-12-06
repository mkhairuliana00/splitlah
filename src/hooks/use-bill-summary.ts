/**
 * Hook that computes all derived bill values from raw state.
 * Everything here is memoized — it derives from items, people, assignments,
 * and extraCharges but never mutates them.
 */

"use client";

import { useMemo } from "react";

import type { ExtraCharge } from "@/lib/receipt-parser";
import type {
  DisplayItem,
  ItemAssignments,
  OriginalReceiptRow,
  PerPersonEntry,
  Person,
} from "@/lib/types";
import { toPriceNumber } from "@/lib/utils";

function assigneesFor(assignments: ItemAssignments, itemId: string): string[] {
  return assignments[itemId] ?? [];
}

export function useBillSummary(
  items: DisplayItem[],
  people: Person[],
  assignments: ItemAssignments,
  extraCharges: ExtraCharge[],
) {
  /**
   * Computed per-person breakdown including assigned items, subtotal,
   * proportional share of extra charges, and final total.
   * Multi-person items split the price equally.
   */
  const perPersonSummary = useMemo<PerPersonEntry[]>(() => {
    const byPerson = new Map<string, PerPersonEntry>();
    for (const person of people) {
      byPerson.set(person.id, {
        person,
        items: [],
        subtotal: 0,
        extraChargeShare: 0,
        extraChargeBreakdown: [],
        total: 0,
      });
    }

    for (const item of items) {
      const personIds = assigneesFor(assignments, item.id);
      if (personIds.length === 0) continue;
      const share = toPriceNumber(item.price) / personIds.length;
      for (const personId of personIds) {
        const bucket = byPerson.get(personId);
        if (!bucket) continue;
        bucket.items.push({
          ...item,
          price: Math.round(share * 100) / 100,
        });
        bucket.subtotal += share;
      }
    }

    for (const entry of byPerson.values()) {
      entry.subtotal = Math.round(entry.subtotal * 100) / 100;
    }

    const assignedSubtotal = Array.from(byPerson.values()).reduce(
      (sum, entry) => sum + entry.subtotal,
      0,
    );
    for (const entry of byPerson.values()) {
      const ratio = assignedSubtotal > 0 ? entry.subtotal / assignedSubtotal : 0;
      entry.extraChargeBreakdown = extraCharges.map((charge) => ({
        id: charge.id,
        label: charge.label,
        amount: charge.amount * ratio,
      }));
      entry.extraChargeShare = entry.extraChargeBreakdown.reduce(
        (sum, charge) => sum + charge.amount,
        0,
      );
      entry.total = entry.subtotal + entry.extraChargeShare;
    }

    return Array.from(byPerson.values());
  }, [assignments, items, people, extraCharges]);

  /** Number of items that haven't been assigned to anyone yet. */
  const unassignedCount = useMemo(
    () => items.filter((item) => assigneesFor(assignments, item.id).length === 0).length,
    [assignments, items],
  );

  /** Sum of all item prices. */
  const itemsSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + toPriceNumber(item.price), 0),
    [items],
  );

  /** Sum of all extra charge amounts. */
  const extraChargesTotal = useMemo(
    () => extraCharges.reduce((sum, charge) => sum + charge.amount, 0),
    [extraCharges],
  );

  /** Grand total = items subtotal + extra charges. */
  const grandTotal = useMemo(
    () => itemsSubtotal + extraChargesTotal,
    [itemsSubtotal, extraChargesTotal],
  );

  /**
   * Rows for the Original Receipt view: split pairs are collapsed into one row
   * using originalPrice, and assignment status is resolved per row.
   */
  const originalReceiptRows = useMemo<OriginalReceiptRow[]>(() => {
    const rows: OriginalReceiptRow[] = [];
    const processedGroups = new Set<string>();

    for (const item of items) {
      if (item.splitGroupId) {
        if (processedGroups.has(item.splitGroupId)) continue;
        processedGroups.add(item.splitGroupId);

        const groupItems = items.filter((i) => i.splitGroupId === item.splitGroupId);
        const displayName = item.name.replace(/ \(split\)$/, "");
        const originalPrice = item.originalPrice ?? toPriceNumber(item.price);

        const uniqueAssignees = Array.from(
          new Map(
            groupItems
              .flatMap((i) => assigneesFor(assignments, i.id))
              .map((id) => people.find((p) => p.id === id))
              .filter((p): p is Person => Boolean(p))
              .map((p) => [p.id, p]),
          ).values(),
        );

        let status: string;
        let statusText: string;
        let isUnassigned = false;
        if (uniqueAssignees.length === 0) {
          status = "Unassigned";
          statusText = "Unassigned";
          isUnassigned = true;
        } else if (uniqueAssignees.length === 1) {
          const person = uniqueAssignees[0];
          status = `→ ${person.emoji} ${person.name}`;
          statusText = `→ ${person.name}`;
        } else {
          const names = uniqueAssignees.map((p) => `${p.emoji} ${p.name}`).join(" & ");
          status = `→ Split between ${names}`;
          statusText = `→ Split between ${uniqueAssignees.map((p) => p.name).join(" & ")}`;
        }

        rows.push({
          id: item.splitGroupId,
          name: displayName,
          originalPrice,
          status,
          statusText,
          isUnassigned,
        });
      } else {
        const originalPrice = item.originalPrice ?? toPriceNumber(item.price);
        const uniqueAssignees = assigneesFor(assignments, item.id)
          .map((id) => people.find((p) => p.id === id))
          .filter((p): p is Person => Boolean(p));
        let status: string;
        let statusText: string;
        let isUnassigned = false;
        if (uniqueAssignees.length === 0) {
          status = "Unassigned";
          statusText = "Unassigned";
          isUnassigned = true;
        } else if (uniqueAssignees.length === 1) {
          const person = uniqueAssignees[0];
          status = `→ ${person.emoji} ${person.name}`;
          statusText = `→ ${person.name}`;
        } else {
          const names = uniqueAssignees.map((p) => `${p.emoji} ${p.name}`).join(" & ");
          status = `→ Split between ${names}`;
          statusText = `→ Split between ${uniqueAssignees.map((p) => p.name).join(" & ")}`;
        }
        rows.push({
          id: item.id,
          name: item.name,
          originalPrice,
          status,
          statusText,
          isUnassigned,
        });
      }
    }

    return rows;
  }, [items, assignments, people]);

  /** Sum of original (pre-split) prices for the Original Receipt view. */
  const originalSubtotal = useMemo(
    () => originalReceiptRows.reduce((sum, row) => sum + row.originalPrice, 0),
    [originalReceiptRows],
  );

  /** Grand total for the Original Receipt view. */
  const originalTotal = useMemo(
    () => originalSubtotal + extraChargesTotal,
    [originalSubtotal, extraChargesTotal],
  );

  return {
    perPersonSummary,
    unassignedCount,
    itemsSubtotal,
    extraChargesTotal,
    grandTotal,
    originalReceiptRows,
    originalSubtotal,
    originalTotal,
  };
}
