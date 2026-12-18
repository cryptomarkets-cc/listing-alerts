import { test } from "node:test";
import assert from "node:assert/strict";
import { matches } from "../src/filter.js";
import { config, FIXTURE } from "./helpers.js";

const count = (over: Parameters<typeof config>[0]) => FIXTURE.items.filter((i) => matches(i, config(over))).length;

test("no filter lets every announcement through", () => {
  assert.equal(count({}), FIXTURE.items.length);
});

test("filters by exchange, event and market (counts of the recorded answer)", () => {
  assert.equal(count({ exchanges: ["bybit"] }), 12);
  assert.equal(count({ events: ["delisting"] }), 36);
  assert.equal(count({ events: ["warning"] }), 3);
  assert.equal(count({ markets: ["futures"] }), 25);
  assert.equal(count({ exchanges: ["bybit"], events: ["delisting"] }), 8);
});

test("several values of one filter are OR, filters together are AND", () => {
  const either = count({ exchanges: ["bybit", "mexc"] });
  assert.equal(either, 12 + 11);
  assert.ok(count({ exchanges: ["bybit", "mexc"], events: ["listing"] }) < either);
});

test("a market filter drops announcements whose title names no market", () => {
  const all = FIXTURE.items.length;
  const withMarket = count({ markets: ["spot", "futures", "margin", "convert", "tradfi"] });
  assert.equal(all - withMarket, FIXTURE.items.filter((i) => i.market === null).length);
});

test("tickers match any named asset, in any case", () => {
  assert.equal(count({ tickers: ["XLV"] }), 1);
  assert.equal(count({ tickers: ["KAVA"] }), 2);
  const item = FIXTURE.items.find((i) => i.assets.includes("XLV"))!;
  assert.ok(matches({ ...item, assets: item.assets.map((a) => a.toLowerCase()) }, config({ tickers: ["XLV"] })));
  assert.equal(count({ tickers: ["NOSUCHCOIN"] }), 0);
});
