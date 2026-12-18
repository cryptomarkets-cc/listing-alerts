#!/usr/bin/env node
// listing-alerts: posts new exchange listing, delisting and warning announcements to Telegram, Discord or Slack.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { FatalError, RetryableError } from "./api.js";
import { ConfigError, loadConfig, type Config } from "./config.js";
import { nextDelay } from "./backoff.js";
import { destinations } from "./notify.js";
import { poll, type PollResult } from "./poll.js";
import { loadState, saveState, type State } from "./state.js";

const VERSION = (createRequire(import.meta.url)("../../package.json") as { version: string }).version;
const USER_AGENT = `listing-alerts/${VERSION} (+https://github.com/cryptomarkets-cc/listing-alerts)`;

const HELP = `listing-alerts ${VERSION}
Posts new crypto exchange listing, delisting and warning announcements to Telegram, Discord or Slack.
Data: CryptoMarkets (https://cryptomarkets.cc).

Usage: listing-alerts [options]

  --once            poll once and exit (for cron and GitHub Actions)
  --dry-run         print the messages instead of sending them; the state file is not written
  --config <file>   JSON config file with filters (see config.example.json)
  --state <file>    state file (default listing-alerts-state.json)
  --interval <sec>  seconds between polls, at least 60 (default 120)
  --backfill <n>    first run only: send the newest n matching announcements now (default 0)
  --version, --help

Destinations, from the environment (or a .env file in the working directory):
  TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID, DISCORD_WEBHOOK_URL, SLACK_WEBHOOK_URL
Filters: FILTER_EXCHANGES, FILTER_EVENTS, FILTER_MARKETS, FILTER_TICKERS (comma-separated)
Optional free key for fresher data: CRYPTOMARKETS_API_KEY (https://cryptomarkets.cc/developers#key)

Exit codes: 0 ok, 1 configuration or API error, 2 some messages could not be delivered (--once).
Docs: https://github.com/cryptomarkets-cc/listing-alerts`;

const log = (msg: string) => console.error(`listing-alerts: ${msg}`);

function describe(cfg: Config, dryRun: boolean, names: string[]): string {
  const f = [
    cfg.exchanges.length ? `exchanges=${cfg.exchanges.join(",")}` : "",
    cfg.events.length ? `events=${cfg.events.join(",")}` : "",
    cfg.markets.length ? `markets=${cfg.markets.join(",")}` : "",
    cfg.tickers.length ? `tickers=${cfg.tickers.join(",")}` : "",
  ].filter(Boolean);
  return [
    `filters: ${f.length ? f.join(" ") : "none (everything)"}`,
    `to: ${dryRun ? "stdout (dry run)" : names.join(", ")}`,
    `data: ${cfg.apiKey ? "with API key (fresher data)" : "open data (no key)"}`,
  ].join("; ");
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      once: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      config: { type: "string" },
      state: { type: "string" },
      interval: { type: "string" },
      backfill: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
    },
    strict: true,
  });
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  if (values.version) {
    console.log(VERSION);
    return 0;
  }
  // A .env file in the working directory is read if present (Node 20.12+); variables already set win.
  const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
  if (existsSync(".env") && loadEnvFile) loadEnvFile(".env");

  const dryRun = values["dry-run"] ?? false;
  const once = values.once ?? false;
  const cfg = loadConfig({ config: values.config, state: values.state, interval: values.interval, backfill: values.backfill }, process.env, log);
  const dests = destinations(cfg);
  if (!dryRun && dests.length === 0) {
    throw new ConfigError("no destination: set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID, DISCORD_WEBHOOK_URL or SLACK_WEBHOOK_URL (or use --dry-run).");
  }
  let state: State | null = loadState(cfg.stateFile);
  log(describe(cfg, dryRun, dests.map((d) => d.name)));

  const stop = new AbortController();
  for (const sig of ["SIGINT", "SIGTERM"] as const) process.once(sig, () => stop.abort());

  let failures = 0;
  // --once tries a failing API up to three times (a few seconds apart) before it gives up. It does not wait out a long
  // Retry-After, and gives up at once on a 429 without one: the next scheduled run tries again.
  const onceDelays = [5_000, 15_000];
  const onceMaxWaitMs = 60_000;
  for (;;) {
    let retryAfterMs: number | undefined;
    let result: PollResult | undefined;
    try {
      result = await poll({
        config: cfg,
        state,
        destinations: dests,
        dryRun,
        userAgent: USER_AGENT,
        log,
        print: (m) => console.log(m),
        persist: (s) => {
          if (!dryRun) saveState(cfg.stateFile, s);
        },
      });
      state = result.state;
      if (!dryRun) saveState(cfg.stateFile, state);
      if (result.notModified && once) log("unchanged since the last poll (304).");
      if (!result.notModified && (result.sent > 0 || !result.firstRun)) {
        log(`${result.sent} ${dryRun ? "printed" : "sent"}${result.partial ? `, ${result.partial} not to every destination` : ""}${result.undelivered ? `, ${result.undelivered} kept for the next poll` : ""}.`);
      }
      failures = result.undelivered > 0 ? failures + 1 : 0;
    } catch (e) {
      if (e instanceof FatalError || e instanceof ConfigError) throw e;
      if (!(e instanceof RetryableError)) throw e;
      failures++;
      retryAfterMs = e.retryAfterMs;
      log(`${e.message} (failure ${failures})`);
      if (once) {
        const delay = onceDelays[failures - 1];
        if (delay === undefined || (retryAfterMs ?? 0) > onceMaxWaitMs || (e.status === 429 && retryAfterMs === undefined)) return 1;
        try {
          await sleep(Math.max(delay, retryAfterMs ?? 0), undefined, { signal: stop.signal });
        } catch {
          return 1;
        }
        continue;
      }
    }
    if (once) return result && (result.partial > 0 || result.undelivered > 0) ? 2 : 0;
    try {
      await sleep(nextDelay(failures, cfg.intervalSec * 1000, retryAfterMs), undefined, { signal: stop.signal });
    } catch {
      log("stopped.");
      return 0;
    }
  }
}

// exitCode, not exit(): stdout to a pipe is written asynchronously on macOS and must drain first.
main().then(
  (code) => {
    process.exitCode = code;
  },
  (e: unknown) => {
    log(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  },
);
