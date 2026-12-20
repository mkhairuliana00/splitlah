import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_CUSTOM_DINER_COUNT,
  MIN_CUSTOM_DINER_COUNT,
  createPeopleList,
  validateDinerCount,
  validateDinerCountInput,
} from "./diner-count.ts";

describe("diner-count bounds constants", () => {
  it("uses 1..20 as the shared custom diner count bounds", () => {
    assert.equal(MIN_CUSTOM_DINER_COUNT, 1);
    assert.equal(MAX_CUSTOM_DINER_COUNT, 20);
  });
});

describe("validateDinerCountInput", () => {
  it("accepts boundary and valid positive whole numbers including above 12", () => {
    assert.deepEqual(validateDinerCountInput("1"), { ok: true, value: 1 });
    assert.deepEqual(validateDinerCountInput(" 4 "), { ok: true, value: 4 });
    assert.deepEqual(validateDinerCountInput("04"), { ok: true, value: 4 });
    assert.deepEqual(validateDinerCountInput("12"), { ok: true, value: 12 });
    assert.deepEqual(validateDinerCountInput("13"), { ok: true, value: 13 });
    assert.deepEqual(validateDinerCountInput("20"), { ok: true, value: 20 });
  });

  it("rejects empty and whitespace-only input", () => {
    for (const raw of ["", "   ", "\t\n"]) {
      const result = validateDinerCountInput(raw);
      assert.equal(result.ok, false, `Expected "${raw}" to be rejected`);
      assert.match(result.error, /enter the number of people/i);
    }
  });

  it("rejects zero, negative, above-max, and extremely large integers", () => {
    for (const raw of [
      "0",
      "00",
      "-0",
      "-1",
      "-12",
      "21",
      "200",
      "201",
      "999",
      "9007199254740992",
      "9007199254740993",
      "99999999999999999999999999999999",
    ]) {
      const result = validateDinerCountInput(raw);
      assert.equal(result.ok, false, `Expected "${raw}" to be rejected`);
      assert.equal(result.error, "Enter a whole number from 1 to 20.");
    }
  });

  it("rejects fractional and decimal values without rounding", () => {
    for (const raw of ["1.5", "2.0", "2.9", ".5", "3.", "-2.5", "+1.2"]) {
      const result = validateDinerCountInput(raw);
      assert.equal(result.ok, false, `Expected "${raw}" to be rejected`);
      assert.match(result.error, /whole number/i);
    }
  });

  it("rejects nonnumeric, scientific notation, and nonfinite strings", () => {
    for (const raw of ["abc", "4 people", "1e2", "1e30", "+4", "NaN", "Infinity", "-Infinity", "1 2"]) {
      const result = validateDinerCountInput(raw);
      assert.equal(result.ok, false, `Expected "${raw}" to be rejected`);
      assert.match(result.error, /digits only/i);
    }
  });

  it("rejects browser badInput even when raw value is empty", () => {
    const result = validateDinerCountInput("", { badInput: true });
    assert.equal(result.ok, false);
    assert.match(result.error, /digits only/i);
  });
});

describe("validateDinerCount", () => {
  it("accepts exact safe integers from 1 through 20", () => {
    assert.deepEqual(validateDinerCount(1), { ok: true, value: 1 });
    assert.deepEqual(validateDinerCount(13), { ok: true, value: 13 });
    assert.deepEqual(validateDinerCount(20), { ok: true, value: 20 });
  });

  it("rejects invalid, nonfinite, unsafe, zero, negative, fractional, and over-max values", () => {
    for (const value of [
      0,
      -1,
      1.5,
      21,
      200,
      201,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      const result = validateDinerCount(value);
      assert.equal(result.ok, false, `Expected ${value} to be rejected`);
      assert.equal(result.error, "Enter a whole number from 1 to 20.");
    }
  });
});

describe("createPeopleList", () => {
  it("creates exact counts for 1, 13, and 20 without clamping", () => {
    const one = createPeopleList(1, () => "🙂");
    assert.equal(one?.length, 1);
    assert.deepEqual(one, [{ id: "p1", name: "Person 1", emoji: "🙂" }]);

    const thirteen = createPeopleList(13, () => "🌟");
    assert.equal(thirteen?.length, 13);
    assert.equal(thirteen?.[0].id, "p1");
    assert.equal(thirteen?.[0].name, "Person 1");
    assert.equal(thirteen?.[12].id, "p13");
    assert.equal(thirteen?.[12].name, "Person 13");

    const max = createPeopleList(20, () => "🍀");
    assert.equal(max?.length, 20);
    assert.equal(max?.[19].id, "p20");
    assert.equal(max?.[19].name, "Person 20");
  });

  it("returns null instead of clamping, rounding, or allocating for invalid counts", () => {
    let emojiCalls = 0;
    const countEmoji = () => {
      emojiCalls += 1;
      return "🙂";
    };

    for (const value of [0, -2, 2.5, 21, 200, 201, Number.POSITIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER]) {
      assert.equal(createPeopleList(value, countEmoji), null, `Expected ${value} to return null`);
    }
    assert.equal(emojiCalls, 0);
  });
});
