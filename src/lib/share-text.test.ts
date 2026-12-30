import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateShareText } from "./share-text.ts";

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
    assert.match(text, /^\*🦊 Alice — RM\s13\.20\*\n\nItems\n• Nasi Lemak — RM\s12\.00\n\nSubtotal: RM\s12\.00/m);
    assert.match(text, /^\*🐢 Bob — RM\s8\.80\*\n\nItems\n• Teh Tarik — RM\s8\.00\n\nSubtotal: RM\s8\.00/m);
    assert.match(text, /Service: RM\s1\.20/);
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

    assert.match(text, /^\*Per-person totals\*\n\n\*🦊 Alice:\* RM\s13\.20$/m);
    assert.match(text, /^\*🐢 Bob:\* RM\s8\.80$/m);
    assert.match(text, /^\*Charlie:\* RM\s0\.00$/m);
    assert.match(text, /^\*Total: RM\s22\.00\*$/m);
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

    assert.match(text, /^\*Original receipt\*\n\nNasi Lemak — RM\s12\.00\n→ 🦊 Alice$/m);
    assert.match(text, /^Truffle Fries — RM\s16\.00\n→ Split between 🦊 Alice & 🐢 Bob$/m);
    assert.match(text, /^Sambal — RM\s2\.00\nUnassigned$/m);
    assert.match(text, /^Subtotal: RM\s30\.00$/m);
    assert.match(text, /^Extra Charges: RM\s2\.00$/m);
    assert.match(text, /^\*Total: RM\s32\.00\*$/m);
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

    assert.match(text, /^\*Charlie — RM\s3\.00\*$/m);
    assert.equal(text.includes(" Charlie "), false);
  });

  it("keeps long item lines, shared-item shares, and multiple charge rows in the itemized view", () => {
    const text = generateShareText({
      receiptSummary: baseSummary,
      receiptViewMode: "receipts",
      perPersonSummary: [
        {
          person: alice,
          items: [
            { id: "i1", name: "Grilled chicken, rice, sambal, cucumber and a very long shared house salad", quantity: 1, price: 18.75 },
            { id: "i2", name: "Shared iced lemon tea", quantity: 1, price: 2 },
          ],
          subtotal: 20.75,
          extraChargeShare: 3.11,
          extraChargeBreakdown: [
            { id: "c1", label: "10% Service Charge", amount: 2.08 },
            { id: "c2", label: "5% SST", amount: 1.03 },
          ],
          total: 23.86,
        },
      ],
      originalReceiptRows: [],
      originalSubtotal: 20.75,
      extraChargesTotal: 3.11,
      originalTotal: 23.86,
    });

    assert.match(text, /• Grilled chicken, rice, sambal, cucumber and a very long shared house salad — RM\s18\.75/);
    assert.match(text, /• Shared iced lemon tea — RM\s2\.00/);
    assert.match(text, /Subtotal: RM\s20\.75\n10% Service Charge: RM\s2\.08\n5% SST: RM\s1\.03/);
  });
});
