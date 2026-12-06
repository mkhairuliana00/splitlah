import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseReceiptData } from "./receipt-parser.ts";

describe("parseReceiptData", () => {
  it("returns empty results for empty or whitespace-only input", () => {
    const empty = parseReceiptData("", []);
    assert.deepEqual(empty.items, []);
    assert.deepEqual(empty.extraCharges, []);
    assert.equal(empty.summary.totalAmountPaid, 0);

    const whitespace = parseReceiptData("   \n\t\n  ", []);
    assert.deepEqual(whitespace.items, []);
    assert.deepEqual(whitespace.extraCharges, []);
  });

  it("parses item quantities, names, and prices", () => {
    const receipt = `WARUNG KOPI
1 Nasi Lemak
RM12.50
2 Teh Tarik
RM6.00
Sub-Total
RM18.50
Total
RM18.50`;

    const { items, summary } = parseReceiptData(receipt, []);
    assert.deepEqual(
      items.map(({ quantity, name, price }) => [quantity, name, price]),
      [
        [1, "Nasi Lemak", 12.5],
        [2, "Teh Tarik", 6.0],
      ],
    );
    assert.equal(summary.restaurantName, "WARUNG KOPI");
    assert.equal(summary.totalAmountPaid, 18.5);
  });

  it("parses stacked item names and prices with SST and rounding (Botanica layout)", () => {
    const receipt = `UD5
BOTANICA & CO RESTAURANT & BAR
26/11/2026 15:37
***Dine In***
1 BO+Co BREAKFAST
1 FLAT WHITE(Fresh Milk)
RM37.74
RM11.32
1 BOTANICA SET MENU 2026
RM54.72
- CEASAR SALAD (SM)
x 1
- GRILLED SALMON (SM)
x 1
- CHOC BROWNIES (SM)
x 1
Sub-Total
SST 6%
Rounding
RM103.78
RM6.23
RMO.01
Total
RM110.00
*** Tax Summary ***
SST 6%
RM103.78 RM6.23
Thank You, Please Come Again.`;

    const { items, extraCharges, summary } = parseReceiptData(receipt, []);
    assert.deepEqual(
      items.map(({ quantity, name, price }) => [quantity, name, price]),
      [
        [1, "BO+Co BREAKFAST", 37.74],
        [1, "FLAT WHITE(Fresh Milk)", 11.32],
        [1, "BOTANICA SET MENU 2026", 54.72],
      ],
    );
    assert.deepEqual(
      extraCharges.map(({ label, rate, amount }) => [label, rate, amount]),
      [["SST 6%", 6, 6.23]],
    );
    assert.equal(summary.totalAmountPaid, 110.0);
  });

  it("returns empty items when item count and price count do not match", () => {
    const receipt = "1 Coffee\n1 Tea\nRM5.00\nSub-Total\nRM5.00";
    const { items } = parseReceiptData(receipt, []);
    assert.deepEqual(items, []);
  });
});
