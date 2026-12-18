import { test } from "node:test";
import assert from "node:assert/strict";
import { poll, type PollContext } from "../src/poll.js";
import { itemId, prune, type State } from "../src/state.js";
import type { Destination } from "../src/notify.js";
import type { Listing } from "../src/types.js";
import { config, fakeApi, FIXTURE } from "./helpers.js";

function recorder(fail: (item: Listing) => boolean = () => false): Destination & { got: Listing[] } {
  const got: Listing[] = [];
  return {
    name: "recorder",
    got,
    send: async (item) => {
      if (fail(item)) throw new Error("recorder: down");
      got.push(item);
    },
  };
}

function ctx(over: Partial<PollContext>): PollContext {
  return {
    config: config(),
    state: null,
    destinations: [],
    dryRun: false,
    userAgent: "test",
    log: () => {},
    print: () => {},
    persist: () => {},
    now: () => new Date("2026-12-18T11:00:00Z"),
    ...over,
  };
}

const NEW: Listing = {
  ...structuredClone(FIXTURE.items[0]!),
  exchange: "Binance", exchangeId: "binance", event: "listing", market: "spot", assets: ["NEWCOIN"],
  effectiveAt: "2026-12-18T12:00:00.000Z", publishedAt: "2026-12-18T10:59:00.000Z",
  title: "Binance Will List NewCoin (NEWCOIN)", page: "https://cryptomarkets.cc/listings/a/binance-20261218-aaaaaaaaaa",
  url: "https://www.binance.com/en/support/announcement/new",
};

test("first run: marks everything as seen and sends nothing", async () => {
  const api = fakeApi(() => FIXTURE.items);
  const dest = recorder();
  const r = await poll(ctx({ fetchImpl: api.fetchImpl, destinations: [dest] }));
  assert.equal(r.firstRun, true);
  assert.equal(dest.got.length, 0);
  assert.equal(Object.keys(r.state.seen).length, FIXTURE.items.length);
  assert.ok(r.state.etag, "the ETag is kept");
  assert.equal(api.requests[0]!.url, "http://api.test/v1/listings?days=3");
  assert.equal(api.requests[0]!.headers["if-none-match"], undefined);
});

test("first run with backfill: sends the newest N matching, oldest of them first", async () => {
  const api = fakeApi(() => FIXTURE.items);
  const dest = recorder();
  const r = await poll(ctx({ config: config({ backfill: 3, events: ["listing"] }), fetchImpl: api.fetchImpl, destinations: [dest] }));
  const newestListings = FIXTURE.items.filter((i) => i.event === "listing").slice(0, 3);
  assert.deepEqual(dest.got.map(itemId), newestListings.reverse().map(itemId));
  assert.equal(r.sent, 3);
  assert.equal(Object.keys(r.state.seen).length, FIXTURE.items.length);
});

test("a second poll sends only what is new and matches; an unchanged answer is a 304", async () => {
  let items = FIXTURE.items;
  const api = fakeApi(() => items);
  const dest = recorder();
  const cfg = config({ exchanges: ["binance"] });
  const first = await poll(ctx({ config: cfg, fetchImpl: api.fetchImpl, destinations: [dest] }));

  const same = await poll(ctx({ config: cfg, state: first.state, fetchImpl: api.fetchImpl, destinations: [dest] }));
  assert.equal(same.notModified, true);
  assert.equal(api.requests[1]!.headers["if-none-match"], first.state.etag);

  const other = { ...NEW, exchangeId: "okx", exchange: "OKX", page: NEW.page.replace("aaaa", "bbbb") };
  items = [NEW, other, ...FIXTURE.items];
  const next = await poll(ctx({ config: cfg, state: same.state, fetchImpl: api.fetchImpl, destinations: [dest] }));
  assert.deepEqual(dest.got.map(itemId), [itemId(NEW)], "only the new Binance one");
  assert.ok(itemId(other) in next.state.seen, "the non-matching one is marked as seen too");

  const again = await poll(ctx({ config: cfg, state: { ...next.state, etag: undefined }, fetchImpl: api.fetchImpl, destinations: [dest] }));
  assert.equal(again.sent, 0, "never sent twice, even without the ETag");
  assert.equal(dest.got.length, 1);
});

test("a message no destination took stays pending, and the ETag is not advanced", async () => {
  let items = FIXTURE.items;
  const api = fakeApi(() => items);
  const first = await poll(ctx({ fetchImpl: api.fetchImpl }));
  items = [NEW, ...FIXTURE.items];
  const down = recorder(() => true);
  const failed = await poll(ctx({ state: first.state, fetchImpl: api.fetchImpl, destinations: [down] }));
  assert.equal(failed.undelivered, 1);
  assert.ok(!(itemId(NEW) in failed.state.seen));
  assert.equal(failed.state.etag, first.state.etag, "old ETag kept, so the next poll gets the items again");

  const up = recorder();
  const retried = await poll(ctx({ state: failed.state, fetchImpl: api.fetchImpl, destinations: [up] }));
  assert.equal(retried.sent, 1);
  assert.deepEqual(up.got.map(itemId), [itemId(NEW)]);
});

test("delivered to one destination of two: marked as seen, reported as partial", async () => {
  let items = FIXTURE.items;
  const api = fakeApi(() => items);
  const first = await poll(ctx({ fetchImpl: api.fetchImpl }));
  items = [NEW, ...FIXTURE.items];
  const ok = recorder();
  const r = await poll(ctx({ state: first.state, fetchImpl: api.fetchImpl, destinations: [ok, recorder(() => true)] }));
  assert.equal(r.sent, 1);
  assert.equal(r.partial, 1);
  assert.ok(itemId(NEW) in r.state.seen);
});

test("state is persisted after every delivered message", async () => {
  let items = FIXTURE.items;
  const api = fakeApi(() => items);
  const first = await poll(ctx({ fetchImpl: api.fetchImpl }));
  const second = { ...NEW, page: NEW.page.replace("aaaa", "cccc"), publishedAt: "2026-12-18T10:58:00.000Z" };
  items = [NEW, second, ...FIXTURE.items];
  const snapshots: string[][] = [];
  await poll(ctx({ state: first.state, fetchImpl: api.fetchImpl, destinations: [recorder()], persist: (s) => snapshots.push(Object.keys(s.seen)) }));
  assert.equal(snapshots.length, 2);
  assert.ok(snapshots[0]!.includes(itemId(second)) && !snapshots[0]!.includes(itemId(NEW)), "older one first");
});

test("dry run prints instead of sending", async () => {
  const api = fakeApi(() => FIXTURE.items);
  const printed: string[] = [];
  const dest = recorder();
  const r = await poll(ctx({ config: config({ backfill: 2 }), dryRun: true, fetchImpl: api.fetchImpl, destinations: [dest], print: (m) => printed.push(m) }));
  assert.equal(printed.length, 2);
  assert.equal(dest.got.length, 0);
  assert.equal(r.sent, 2);
  assert.ok(printed[1]!.includes(FIXTURE.items[0]!.page), "the newest is printed last");
});

test("ids come from the CryptoMarkets page; old entries are pruned after 35 days", () => {
  assert.equal(itemId(NEW), "binance-20261218-aaaaaaaaaa");
  assert.equal(itemId({ ...NEW, page: "" }), NEW.url);
  const state: State = { version: 1, seen: { old: "2026-11-01T00:00:00Z", recent: "2026-12-01T00:00:00Z", odd: "not a date" } };
  assert.deepEqual(Object.keys(prune(state, new Date("2026-12-18T00:00:00Z")).seen).sort(), ["odd", "recent"]);
});

test("state file: missing is a first run, a broken one is an error, writes are atomic and create the directory", async () => {
  const { mkdtempSync, writeFileSync, existsSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { loadState, saveState } = await import("../src/state.js");
  const dir = mkdtempSync(join(tmpdir(), "listing-alerts-state-"));
  assert.equal(loadState(join(dir, "none.json")), null);
  writeFileSync(join(dir, "broken.json"), "{");
  assert.throws(() => loadState(join(dir, "broken.json")), /not valid JSON; delete it to start over/);
  writeFileSync(join(dir, "other.json"), JSON.stringify({ hello: 1 }));
  assert.throws(() => loadState(join(dir, "other.json")), /not a listing-alerts state file/);
  const path = join(dir, "nested", "state.json");
  saveState(path, { version: 1, etag: 'W/"1"', seen: { a: "2026-12-18T00:00:00Z" } });
  assert.deepEqual(loadState(path), { version: 1, etag: 'W/"1"', seen: { a: "2026-12-18T00:00:00Z" } });
  assert.equal(existsSync(`${path}.tmp`), false);
});
