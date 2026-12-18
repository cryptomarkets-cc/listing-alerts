import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError, loadConfig } from "../src/config.js";

const dir = mkdtempSync(join(tmpdir(), "listing-alerts-config-"));
const file = (name: string, data: unknown) => {
  const p = join(dir, name);
  writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data));
  return p;
};

test("defaults without a file or environment", () => {
  const c = loadConfig({}, {});
  assert.deepEqual([c.exchanges, c.events, c.markets, c.tickers], [[], [], [], []]);
  assert.equal(c.intervalSec, 120);
  assert.equal(c.stateFile, "listing-alerts-state.json");
  assert.equal(c.windowDays, 3);
  assert.equal(c.backfill, 0);
  assert.equal(c.apiBase, "https://cryptomarkets.cc");
  assert.equal(c.apiKey, undefined);
  assert.equal(c.telegram, undefined);
});

test("config file, then environment, then flags", () => {
  const p = file("a.json", { exchanges: ["Binance", "upbit"], events: ["listing"], tickers: ["btc"], intervalSeconds: 300, stateFile: "s.json" });
  const c = loadConfig({ config: p }, {});
  assert.deepEqual(c.exchanges, ["binance", "upbit"]);
  assert.deepEqual(c.tickers, ["BTC"]);
  assert.equal(c.intervalSec, 300);
  const e = loadConfig({ config: p }, { FILTER_EXCHANGES: "okx, bybit", POLL_INTERVAL: "90", STATE_FILE: "env.json" });
  assert.deepEqual(e.exchanges, ["okx", "bybit"]);
  assert.deepEqual(e.events, ["listing"], "not overridden");
  assert.equal(e.intervalSec, 90);
  const f = loadConfig({ config: p, interval: "600", state: "flag.json", backfill: "2" }, { POLL_INTERVAL: "90", STATE_FILE: "env.json" });
  assert.equal(f.intervalSec, 600);
  assert.equal(f.stateFile, "flag.json");
  assert.equal(f.backfill, 2);
});

test("typos are refused with the allowed values", () => {
  assert.throws(() => loadConfig({}, { FILTER_EXCHANGES: "binanse" }), /"binanse" is not a value of exchanges\. Allowed: binance, okx/);
  assert.throws(() => loadConfig({}, { FILTER_EVENTS: "listings" }), /not a value of events/);
  assert.throws(() => loadConfig({}, { FILTER_MARKETS: "perp" }), /not a value of markets/);
  assert.throws(() => loadConfig({}, { FILTER_TICKERS: "BTC/USDT" }), /not a ticker/);
  assert.throws(() => loadConfig({ config: file("b.json", { exchange: ["binance"] }) }, {}), /unknown key "exchange"/);
  assert.throws(() => loadConfig({ config: file("c.json", "{not json") }, {}), /not valid JSON/);
  assert.throws(() => loadConfig({ config: join(dir, "missing.json") }, {}), ConfigError);
});

test("secrets in the config file are refused: they come from the environment only", () => {
  assert.throws(() => loadConfig({ config: file("d.json", { telegramBotToken: "123:abc" }) }, {}), /environment only/);
  assert.throws(() => loadConfig({ config: file("e.json", { discordWebhook: "https://x" }) }, {}), /environment only/);
});

test("secrets from the environment", () => {
  const c = loadConfig({}, {
    TELEGRAM_BOT_TOKEN: "123:abc", TELEGRAM_CHAT_ID: "-100200", DISCORD_WEBHOOK_URL: "https://discord.test/hook",
    SLACK_WEBHOOK_URL: "https://slack.test/hook", CRYPTOMARKETS_API_KEY: " k ",
  });
  assert.deepEqual(c.telegram, { token: "123:abc", chatId: "-100200" });
  assert.equal(c.discordWebhook, "https://discord.test/hook");
  assert.equal(c.slackWebhook, "https://slack.test/hook");
  assert.equal(c.apiKey, "k");
  assert.throws(() => loadConfig({}, { TELEGRAM_BOT_TOKEN: "123:abc" }), /both TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID/);
});

test("a webhook that is not a URL is refused without repeating the secret", () => {
  for (const bad of ["discord.com/api/webhooks/1/SECRETPART", "ftp://x/SECRETPART", "SECRETPART"]) {
    assert.throws(
      () => loadConfig({}, { DISCORD_WEBHOOK_URL: bad }),
      (e: Error) => e.message === "DISCORD_WEBHOOK_URL is not a URL: it must start with https://" && !e.message.includes("SECRETPART"),
    );
  }
  assert.throws(() => loadConfig({}, { SLACK_WEBHOOK_URL: "hooks.slack.com/services/SECRETPART" }), /SLACK_WEBHOOK_URL is not a URL/);
});

test("the interval is at least 60 seconds; bad numbers are refused", () => {
  const warnings: string[] = [];
  assert.equal(loadConfig({ interval: "10" }, {}, (w) => warnings.push(w)).intervalSec, 60);
  assert.match(warnings[0]!, /raised to the minimum of 60s/);
  assert.throws(() => loadConfig({ interval: "fast" }, {}), /interval must be a whole number/);
  assert.throws(() => loadConfig({ backfill: "-1" }, {}), /backfill must be a whole number from 0 to 50/);
  assert.throws(() => loadConfig({}, { WINDOW_DAYS: "31" }), /windowDays must be a whole number from 1 to 30/);
});

test("config.example.json is a valid config", () => {
  const example = fileURLToPath(new URL("../../config.example.json", import.meta.url));
  const c = loadConfig({ config: example }, {});
  assert.deepEqual(c.events, ["listing", "delisting"]);
  assert.ok(c.exchanges.includes("binance"));
});
