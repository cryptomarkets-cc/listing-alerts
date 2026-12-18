import { test } from "node:test";
import assert from "node:assert/strict";
import { FatalError, fetchListings, RetryableError, retryAfterMs } from "../src/api.js";
import { FIXTURE } from "./helpers.js";

const base = { apiBase: "http://api.test", windowDays: 2, userAgent: "listing-alerts/test" };
const answer = (status: number, body: string | null, headers: Record<string, string> = {}) => (async () => new Response(body, { status, headers })) as unknown as typeof fetch;

test("200: items and ETag; request carries the window, the User-Agent, If-None-Match and the key", async () => {
  let seen: { url: string; headers: Record<string, string> } | undefined;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen = { url, headers: init.headers as Record<string, string> };
    return new Response(JSON.stringify(FIXTURE), { status: 200, headers: { etag: 'W/"x"' } });
  }) as unknown as typeof fetch;
  const r = await fetchListings({ ...base, etag: 'W/"old"', apiKey: "KEY", fetchImpl });
  assert.equal(r.notModified, false);
  assert.equal(r.notModified === false && r.answer.items.length, FIXTURE.items.length);
  assert.equal(r.notModified === false && r.etag, 'W/"x"');
  assert.equal(seen!.url, "http://api.test/v1/listings?days=2");
  assert.equal(seen!.headers["user-agent"], "listing-alerts/test");
  assert.equal(seen!.headers["if-none-match"], 'W/"old"');
  assert.equal(seen!.headers.authorization, "Bearer KEY");
});

test("304 is not modified", async () => {
  assert.deepEqual(await fetchListings({ ...base, etag: 'W/"x"', fetchImpl: answer(304, null) }), { notModified: true });
});

test("401 and 400 are fatal; 429, 5xx, network errors and garbage are retryable", async () => {
  await assert.rejects(fetchListings({ ...base, apiKey: "bad", fetchImpl: answer(401, '{"error":"invalid_key"}') }), FatalError);
  await assert.rejects(fetchListings({ ...base, fetchImpl: answer(400, '{"error":"invalid_parameter"}') }), (e: Error) => e instanceof FatalError && /invalid_parameter/.test(e.message));
  await assert.rejects(fetchListings({ ...base, fetchImpl: answer(429, "", { "retry-after": "90" }) }), (e: Error) => e instanceof RetryableError && e.retryAfterMs === 90_000);
  await assert.rejects(fetchListings({ ...base, fetchImpl: answer(503, "down") }), RetryableError);
  await assert.rejects(fetchListings({ ...base, fetchImpl: answer(200, "<html>") }), RetryableError);
  await assert.rejects(fetchListings({ ...base, fetchImpl: answer(200, "{}") }), RetryableError);
  const offline = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch;
  await assert.rejects(fetchListings({ ...base, fetchImpl: offline }), (e: Error) => e instanceof RetryableError && /not reachable/.test(e.message));
});

test("a 429 is retryable and carries its status and Retry-After", async () => {
  await assert.rejects(
    fetchListings({ ...base, fetchImpl: answer(429, "<html>slow down</html>", { "retry-after": "120" }) }),
    (e: Error) => e instanceof RetryableError && e.status === 429 && e.retryAfterMs === 120_000 && /HTTP 429/.test(e.message),
  );
  await assert.rejects(
    fetchListings({ ...base, fetchImpl: answer(429, "") }),
    (e: Error) => e instanceof RetryableError && e.status === 429 && e.retryAfterMs === undefined,
  );
});

test("Retry-After: seconds or an HTTP date; nothing when absent or unreadable", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  assert.equal(retryAfterMs("30", now), 30_000);
  assert.equal(retryAfterMs(" 0 ", now), 0);
  assert.equal(retryAfterMs("Fri, 18 Dec 2026 12:05:00 GMT", now), 300_000);
  assert.equal(retryAfterMs("Fri, 18 Dec 2026 11:00:00 GMT", now), 0, "a date in the past means now");
  assert.equal(retryAfterMs(null, now), undefined);
  assert.equal(retryAfterMs("soon", now), undefined);
  assert.equal(retryAfterMs("-5", now), undefined);
});
