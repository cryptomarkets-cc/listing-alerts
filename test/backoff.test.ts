import { test } from "node:test";
import assert from "node:assert/strict";
import { backoff, jittered, MAX_BACKOFF_MS, nextDelay } from "../src/backoff.js";

test("the interval gets +-20 % jitter", () => {
  assert.equal(jittered(120_000, () => 0), 96_000);
  assert.equal(jittered(120_000, () => 1), 144_000);
  assert.equal(jittered(120_000, () => 0.5), 120_000);
  for (let i = 0; i < 1000; i++) {
    const d = jittered(120_000);
    assert.ok(d >= 96_000 && d <= 144_000, String(d));
  }
});

test("backoff doubles per failure and stops at 30 minutes", () => {
  assert.equal(backoff(1, 120_000, () => 1), 240_000);
  assert.equal(backoff(2, 120_000, () => 1), 480_000);
  assert.equal(backoff(3, 120_000, () => 0), 480_000);
  assert.equal(backoff(10, 120_000, () => 1), MAX_BACKOFF_MS);
  assert.equal(backoff(1000, 120_000, () => 1), MAX_BACKOFF_MS, "no overflow on many failures");
  for (let f = 1; f < 30; f++) {
    const d = backoff(f, 120_000);
    assert.ok(d >= Math.min(MAX_BACKOFF_MS, 120_000 * 2 ** f) / 2 && d <= MAX_BACKOFF_MS, `${f}: ${d}`);
  }
});

test("nextDelay: jitter when healthy, backoff after failures, never shorter than Retry-After", () => {
  assert.equal(nextDelay(0, 120_000, undefined, () => 0.5), 120_000);
  assert.equal(nextDelay(1, 120_000, undefined, () => 1), 240_000);
  assert.equal(nextDelay(1, 120_000, 900_000, () => 1), 900_000);
  assert.equal(nextDelay(0, 120_000, 10_000, () => 0.5), 120_000);
});
