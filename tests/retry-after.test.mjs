import assert from "node:assert/strict";
import test from "node:test";
import { formatRetryWait, parseRetryAfter, retrySecondsFromDetails, secondsUntilRetry } from "../src/lib/retry-after.ts";

test("reads HTTP Retry-After durations and dates", () => {
  const now = Date.parse("Wed, 09 Dec 2026 10:00:00 GMT");
  assert.equal(parseRetryAfter("120", now), 120);
  assert.equal(parseRetryAfter("Wed, 09 Dec 2026 10:01:00 GMT", now), 60);
  for (const hint of ["-1", "0", "1.5", "invalid", "Wed, 09 Dec 2026 09:59:00 GMT", undefined]) {
    assert.equal(parseRetryAfter(hint, now), undefined);
  }
});

test("uses only positive whole seconds from GraphQL error details", () => {
  assert.equal(retrySecondsFromDetails({ retryAfterSeconds: 3_591 }), 3_591);
  for (const details of [null, [], { retryAfterSeconds: "60" }, { retryAfterSeconds: 0 }, { retryAfterSeconds: 1.5 }]) {
    assert.equal(retrySecondsFromDetails(details), undefined);
  }
});

test("keeps the action disabled until the deadline and formats long waits", () => {
  assert.equal(secondsUntilRetry(12_500, 12_001), 1);
  assert.equal(secondsUntilRetry(12_500, 12_500), 0);
  assert.equal(secondsUntilRetry(12_500, 13_000), 0);
  assert.equal(formatRetryWait(125), "2m 5s");
  assert.equal(formatRetryWait(60), "1m");
  assert.equal(formatRetryWait(12), "12s");
});
