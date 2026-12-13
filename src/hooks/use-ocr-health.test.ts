import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createOcrHealthState,
  OCR_FALLBACK_ALERT_THRESHOLD,
  reduceOcrHealth,
  type OcrHealthState,
} from "./use-ocr-health.ts";

/** Applies a list of events to a fresh session state. */
function apply(events: Array<Parameters<typeof reduceOcrHealth>[1]>): OcrHealthState {
  return events.reduce(reduceOcrHealth, createOcrHealthState());
}

describe("reduceOcrHealth", () => {
  it("stays quiet below the fallback threshold", () => {
    const state = apply([{ type: "cloud-fallback" }, { type: "cloud-fallback" }]);

    assert.equal(state.consecutiveFallbacks, 2);
    assert.equal(state.incidentTriggered, false);
    assert.equal(state.warning, null);
  });

  it("raises an incident warning on the third consecutive fallback", () => {
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
    ]);

    assert.equal(state.consecutiveFallbacks, OCR_FALLBACK_ALERT_THRESHOLD);
    assert.equal(state.incidentTriggered, true);
    assert.equal(state.warning?.kind, "incident");
    assert.match(state.warning?.message ?? "", /3 consecutive scans/);
  });

  it("keeps one warning when the fallback count grows further", () => {
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
    ]);

    assert.equal(state.consecutiveFallbacks, 4);
    assert.equal(state.incidentTriggered, true);
    assert.equal(state.warning?.kind, "incident");
  });

  it("clears the counter and the warning after a cloud success", () => {
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-success" },
    ]);

    assert.equal(state.consecutiveFallbacks, 0);
    assert.equal(state.incidentTriggered, false);
    assert.equal(state.warning, null);
  });

  it("keeps the counter when a deterministic cloud error occurs", () => {
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-error", kind: "configuration", code: "MISSING_API_KEY", message: "No key." },
    ]);

    assert.equal(state.consecutiveFallbacks, 2);
    assert.equal(state.incidentTriggered, false);
    assert.equal(state.warning?.kind, "cloud_error");
    assert.equal(state.warning?.title, "Cloud OCR is not configured");
  });

  it("keeps the incident recorded when a later cloud error replaces the warning", () => {
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-error", kind: "error", code: "INVALID_REQUEST", message: "Bad request." },
    ]);

    assert.equal(state.incidentTriggered, true);
    assert.equal(state.consecutiveFallbacks, 3);
    assert.equal(state.warning?.kind, "cloud_error");
    assert.equal(state.warning?.title, "Cloud OCR failed");
  });

  it("keeps the counter when local scans happen between degraded scans", () => {
    // Local scans, manual entry, navigation and starting a new bill produce
    // no event, so they neither increment nor clear the counter.
    const state = apply([
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
      { type: "cloud-fallback" },
    ]);

    assert.equal(state.consecutiveFallbacks, 3);
    assert.equal(state.warning?.kind, "incident");
  });
});
