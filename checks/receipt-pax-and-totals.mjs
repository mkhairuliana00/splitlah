import assert from "node:assert/strict";
import { estimateDinerCount } from "../src/lib/diner-estimator.ts";
import { parseReceiptData } from "../src/lib/receipt-parser.ts";

// Shortened Google OCR layout with receipt identifiers omitted.
const text = `Pax #
: 8
Qty Description
Amount
1 SAGO GULA MELAKA
9.90
1 SAGO GULA MELAKA
9.90
Subtotal
Service Fee @ 10%
Service Tax @6%
19.80
1.98
1.2
0.02
Rounding Adj
Total (TAX Included)
Change
THANK YOU
Please Come Again
23.00`;

const { items, extraCharges, summary } = parseReceiptData(text, []);
assert.deepEqual(items.map(({ name, price }) => [name, price]), [
  ["SAGO GULA MELAKA", 9.9],
  ["SAGO GULA MELAKA", 9.9],
]);
assert.deepEqual(extraCharges.map(({ rate, amount }) => [rate, amount]), [[10, 1.98], [6, 1.2], [0, 0.02]]);
assert.equal(summary.totalAmountPaid, 23);
assert.equal(estimateDinerCount(items, text), 8);
assert.equal(estimateDinerCount(items, "Pax: 1"), 1);
assert.equal(estimateDinerCount(items, "Pax: 99"), 2);
assert.equal(estimateDinerCount(items, "Pax: 8.5"), 2);
