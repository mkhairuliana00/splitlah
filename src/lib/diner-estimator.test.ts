import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimateDinerCount } from "./diner-estimator.ts";

describe("estimateDinerCount", () => {
  it("returns 2 when there are no items", () => {
    assert.equal(estimateDinerCount([]), 2);
  });

  it("uses drink count when it exceeds the food estimate", () => {
    const items = [
      { id: "1", quantity: 2, name: "Iced Latte", price: 24 },
      { id: "2", quantity: 1, name: "Teh Tarik", price: 6 },
      { id: "3", quantity: 1, name: "Truffle Fries", price: 18 },
      { id: "4", quantity: 2, name: "Pasta", price: 56 },
    ];
    assert.equal(estimateDinerCount(items), 3);
  });

  it("estimates diners from food when there are no drinks", () => {
    const items = [
      { id: "1", quantity: 2, name: "Nasi Lemak", price: 30 },
      { id: "2", quantity: 2, name: "Chicken Chop", price: 44 },
      { id: "3", quantity: 2, name: "Aglio Olio", price: 38 },
    ];
    assert.equal(estimateDinerCount(items), 4);
  });

  it("does not let two drinks override thirteen food items", () => {
    const items = [{ name: "Chicken Rice", quantity: 13 }, { name: "Iced Tea", quantity: 2 }];
    assert.equal(estimateDinerCount(items), 8);
  });

  it("clamps the estimate between 2 and 12", () => {
    const singleItem = [{ id: "1", quantity: 1, name: "Sandwich", price: 12 }];
    assert.equal(estimateDinerCount(singleItem), 2);

    const hugeOrder = [{ id: "1", quantity: 20, name: "Iced Tea", price: 100 }];
    assert.equal(estimateDinerCount(hugeOrder), 12);
  });
});
