import assert from "node:assert/strict";
import { parseReceiptData } from "../src/lib/receipt-parser.ts";

// Captured OCR layout, with receipt identifiers omitted.
const receipt = `UD5
BOTANICA & CO RESTAURANT & BAR
BAMBOO ESTATE SDNAHD
G3A/G5 VERTICALS PODIUM, BANGSAR SOUTH C
NO.8 JALAN KERINCHI,
59200 KUALA LUMPUR, MALAYSIA.
SST NO: W10-2302-32000054
Botanica Bangsar
South/001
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
Thank You, Please Come Again.
Please scan to request for E-Invoice
within 3 days`;

const { items, extraCharges, summary } = parseReceiptData(receipt, []);
assert.deepEqual(items.map(({ quantity, name, price }) => [quantity, name, price]), [
  [1, "BO+Co BREAKFAST", 37.74],
  [1, "FLAT WHITE(Fresh Milk)", 11.32],
  [1, "BOTANICA SET MENU 2026", 54.72],
]);
assert.equal(items.reduce((sum, item) => sum + Math.round(item.price * 100), 0), 10378);
assert.deepEqual(
  extraCharges.map(({ label, rate, amount }) => [label, rate, amount]),
  [["SST 6%", 6, 6.23]],
);
const itemsCents = items.reduce((sum, item) => sum + Math.round(item.price * 100), 0);
const chargesCents = extraCharges.reduce((sum, charge) => sum + Math.round(charge.amount * 100), 0);
assert.equal(itemsCents + chargesCents, 11001);
assert.deepEqual(parseReceiptData("1 Coffee\n1 Tea\nRM5.00\nSub-Total\nRM5.00", []).items, []);
