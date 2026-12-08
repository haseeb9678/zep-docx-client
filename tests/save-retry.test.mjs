import assert from "node:assert/strict";
import test from "node:test";
import { saveRetryDelay, shouldRetrySave } from "../src/lib/save-retry.ts";

test("retries only bounded transient failures while online", () => {
  assert.equal(shouldRetrySave(0, true, undefined, false), true);
  assert.equal(shouldRetrySave(0, true, 503, true), true);
  assert.equal(shouldRetrySave(0, true, 429, true), true);
  assert.equal(shouldRetrySave(0, true, 400, true), false);
  assert.equal(shouldRetrySave(0, true, undefined, true), false);
  assert.equal(shouldRetrySave(2, true, 503, true), false);
  assert.equal(shouldRetrySave(0, false, 503, true), false);
});

test("uses capped exponential delays with full jitter", () => {
  assert.equal(saveRetryDelay(0, 0), 0);
  assert.equal(saveRetryDelay(1, 0.5), 500);
  assert.equal(saveRetryDelay(20, 0.5), 2_500);
});
