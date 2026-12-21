import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.join(projectRoot, "src", specifier.slice(2));
      const target = existsSync(`${base}.ts`) ? `${base}.ts` : path.join(base, "index.ts");
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { generateShareText } = await import("./share-text.ts");

const baseSummary = {
  restaurantName: "Warung Kopi",
  date: "2026-12-20",
  totalAmountPaid: 30,
};

const alice = { id: "p1", name: "Alice", emoji: "🦊" };
const bob = { id: "p2", name: "Bob", emoji: "🐢" };
const charlie = { id: "p3", name: "Charlie", emoji: "" };

const perPersonSummary = [
  {
    person: alice,
    items: [{ id: "i1", name: "Nasi Lemak", quantity: 1, price: 12 }],
    subtotal: 12,
    extraChargeShare: 1.2,
    extraChargeBreakdown: [{ id: "c1", label: "Service", amount: 1.2 }],
    total: 13.2,
  },
  {
    person: bob,
    items: [{ id: "i2", name: "Teh Tarik", quantity: 1, price: 8 }],
    subtotal: 8,
    extraChargeShare: 0.8,
    extraChargeBreakdown: [{ id: "c1", label: "Service", amount: 0.8 }],
    total: 8.8,
  },
  {
    person: charlie,
    items: [],
    subtotal: 0,
    extraChargeShare: 0,
    extraChargeBreakdown: [{ id: "c1", label: "Service", amount: 0 }],
    total: 0,
  },
];

const originalReceiptRows = [
  {
    id: "r1",
    name: "Nasi Lemak",
    originalPrice: 12,
    status: "→ 🦊 Alice",
    statusText: "→ Alice",
    isUnassigned: false,
  },
  {
    id: "r2",
    name: "Truffle Fries",
    originalPrice: 16,
    status: "→ Split between 🦊 Alice & 🐢 Bob",
    statusText: "→ Split between Alice & Bob",
    isUnassigned: false,
  },
  {
    id: "r3",
    name: "Sambal",
    originalPrice: 2,
    status: "Unassigned",
    statusText: "Unassigned",
    isUnassigned: true,
  },
];

describe("generateShareText", () => {
  it("uses each person's assigned emoji instead of a hardcoded icon in receipts view", () => {
    const text = generateShareText({
      receiptSummary: baseSummary,
      receiptViewMode: "receipts",
      perPersonSummary,
      originalReceiptRows,
      originalSubtotal: 30,
      extraChargesTotal: 2,
      originalTotal: 32,
    });

    assert.equal(text.includes("👤"), false);
    assert.match(text, /^🦊 Alice$/m);
    assert.match(text, /^🐢 Bob$/m);
    assert.match(text, /Subtotal: RM\s12\.00/);
    assert.match(text, /Service: RM\s1\.20/);
    assert.match(text, /Total: RM\s13\.20/);
    assert.match(text, /Total: RM\s8\.80/);
    assert.equal(text.includes("Charlie"), false);
  });

  it("includes each person's assigned emoji and omits stray spacing when empty in consolidated view", () => {
    const text = generateShareText({
      receiptSummary: baseSummary,
      receiptViewMode: "consolidated",
      perPersonSummary,
      originalReceiptRows,
      originalSubtotal: 30,
      extraChargesTotal: 2,
      originalTotal: 32,
    });

    assert.match(text, /^🦊 Alice: RM\s13\.20$/m);
    assert.match(text, /^🐢 Bob: RM\s8\.80$/m);
    assert.match(text, /^Charlie: RM\s0\.00$/m);
    assert.match(text, /^Total: RM\s22\.00$/m);
  });

  it("reuses emoji-bearing original row status for individual, shared, and unassigned rows", () => {
    const text = generateShareText({
      receiptSummary: baseSummary,
      receiptViewMode: "original",
      perPersonSummary,
      originalReceiptRows,
      originalSubtotal: 30,
      extraChargesTotal: 2,
      originalTotal: 32,
    });

    assert.match(text, /^Nasi Lemak RM\s12\.00\n→ 🦊 Alice$/m);
    assert.match(text, /^Truffle Fries RM\s16\.00\n→ Split between 🦊 Alice & 🐢 Bob$/m);
    assert.match(text, /^Sambal RM\s2\.00\nUnassigned$/m);
    assert.match(text, /^Subtotal: RM\s30\.00$/m);
    assert.match(text, /^Extra Charges: RM\s2\.00$/m);
    assert.match(text, /^Total: RM\s32\.00$/m);
  });

  it("omits leading space when a person has no emoji in itemized view", () => {
    const text = generateShareText({
      receiptSummary: baseSummary,
      receiptViewMode: "receipts",
      perPersonSummary: [
        {
          person: charlie,
          items: [{ id: "i3", name: "Kopi O", quantity: 1, price: 3 }],
          subtotal: 3,
          extraChargeShare: 0,
          extraChargeBreakdown: [],
          total: 3,
        },
      ],
      originalReceiptRows: [],
      originalSubtotal: 0,
      extraChargesTotal: 0,
      originalTotal: 0,
    });

    assert.match(text, /^Charlie$/m);
    assert.equal(text.includes(" Charlie"), false);
  });
});
