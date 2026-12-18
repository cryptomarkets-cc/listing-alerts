// Settings: command-line flags > environment > config file > defaults. Tokens and webhook URLs come from the environment only.
import { readFileSync } from "node:fs";
import { EVENTS, EXCHANGES, MARKETS } from "./types.js";

export const MIN_INTERVAL_SEC = 60;

export interface Config {
  exchanges: string[];
  events: string[];
  markets: string[];
  tickers: string[];
  /** Seconds between polls in the long-running mode (at least 60: the API is a free service, be polite). */
  intervalSec: number;
  stateFile: string;
  /** How many days back each poll asks for (1-30). */
  windowDays: number;
  /** First run only: send the newest N matching announcements instead of none. */
  backfill: number;
  /** Pause between two messages, so a burst stays inside Telegram's and Discord's limits. */
  sendDelayMs: number;
  apiBase: string;
  apiKey?: string;
  telegram?: { token: string; chatId: string };
  discordWebhook?: string;
  slackWebhook?: string;
}

export interface Flags {
  config?: string;
  state?: string;
  interval?: string;
  backfill?: string;
}

export class ConfigError extends Error {}

const DEFAULTS = { intervalSec: 120, stateFile: "listing-alerts-state.json", windowDays: 3, backfill: 0, sendDelayMs: 1000 };
/** Keys a config file may hold. Secrets are not among them. */
const FILE_KEYS = ["exchanges", "events", "markets", "tickers", "intervalSeconds", "stateFile", "windowDays", "backfill", "sendDelayMs"];
const SECRET_HINT = /token|webhook|secret|key|password/i;

const list = (v: string | undefined): string[] | undefined =>
  v === undefined || v.trim() === "" ? undefined : v.split(",").map((s) => s.trim()).filter(Boolean);

function int(name: string, v: unknown, min: number, max: number): number {
  const n = typeof v === "number" ? v : Number(String(v).trim());
  if (!Number.isInteger(n) || n < min || n > max) throw new ConfigError(`${name} must be a whole number from ${min} to ${max}, got "${String(v)}".`);
  return n;
}

function oneOf(name: string, values: string[], allowed: readonly string[]): string[] {
  const out = values.map((v) => v.toLowerCase());
  for (const v of out) if (!allowed.includes(v)) throw new ConfigError(`"${v}" is not a value of ${name}. Allowed: ${allowed.join(", ")}.`);
  return out;
}

/** A webhook URL must be an http(s) URL. The message never repeats the value: it is a secret. */
function webhook(name: string, v: string | undefined): string | undefined {
  const s = v?.trim();
  if (!s) return undefined;
  let ok = false;
  try {
    ok = ["https:", "http:"].includes(new URL(s).protocol);
  } catch {
    ok = false;
  }
  if (!ok) throw new ConfigError(`${name} is not a URL: it must start with https://`);
  return s;
}

function readConfigFile(path: string): Record<string, unknown> {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (e) {
    throw new ConfigError(`cannot read the config file ${path}: ${(e as Error).message}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new ConfigError(`the config file ${path} is not valid JSON: ${(e as Error).message}`);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new ConfigError(`the config file ${path} must hold a JSON object.`);
  for (const key of Object.keys(data)) {
    if (SECRET_HINT.test(key)) throw new ConfigError(`the config file has "${key}": tokens and webhook URLs are read from the environment only (see .env.example).`);
    if (!FILE_KEYS.includes(key)) throw new ConfigError(`unknown key "${key}" in ${path}. Keys: ${FILE_KEYS.join(", ")}.`);
  }
  return data as Record<string, unknown>;
}

function strings(name: string, v: unknown): string[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || !v.every((s) => typeof s === "string")) throw new ConfigError(`${name} in the config file must be a list of strings.`);
  return v as string[];
}

export function loadConfig(flags: Flags, env: NodeJS.ProcessEnv, warn: (msg: string) => void = () => {}): Config {
  const path = flags.config ?? env.LISTING_ALERTS_CONFIG;
  const file = path ? readConfigFile(path) : {};

  const exchanges = list(env.FILTER_EXCHANGES) ?? strings("exchanges", file.exchanges) ?? [];
  const events = list(env.FILTER_EVENTS) ?? strings("events", file.events) ?? [];
  const markets = list(env.FILTER_MARKETS) ?? strings("markets", file.markets) ?? [];
  const tickers = list(env.FILTER_TICKERS) ?? strings("tickers", file.tickers) ?? [];
  for (const t of tickers) if (!/^[A-Za-z0-9]{1,16}$/.test(t)) throw new ConfigError(`"${t}" is not a ticker (letters and digits, up to 16).`);

  let intervalSec = int("interval", flags.interval ?? env.POLL_INTERVAL ?? file.intervalSeconds ?? DEFAULTS.intervalSec, 1, 86_400);
  if (intervalSec < MIN_INTERVAL_SEC) {
    warn(`interval ${intervalSec}s raised to the minimum of ${MIN_INTERVAL_SEC}s.`);
    intervalSec = MIN_INTERVAL_SEC;
  }

  const discordWebhook = webhook("DISCORD_WEBHOOK_URL", env.DISCORD_WEBHOOK_URL);
  const slackWebhook = webhook("SLACK_WEBHOOK_URL", env.SLACK_WEBHOOK_URL);
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!!token !== !!chatId) throw new ConfigError("Telegram needs both TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.");

  return {
    exchanges: oneOf("exchanges", exchanges, EXCHANGES),
    events: oneOf("events", events, EVENTS),
    markets: oneOf("markets", markets, MARKETS),
    tickers: tickers.map((t) => t.toUpperCase()),
    intervalSec,
    stateFile: flags.state ?? env.STATE_FILE ?? (file.stateFile as string | undefined) ?? DEFAULTS.stateFile,
    windowDays: int("windowDays", env.WINDOW_DAYS ?? file.windowDays ?? DEFAULTS.windowDays, 1, 30),
    backfill: int("backfill", flags.backfill ?? env.BACKFILL ?? file.backfill ?? DEFAULTS.backfill, 0, 50),
    sendDelayMs: int("sendDelayMs", env.SEND_DELAY_MS ?? file.sendDelayMs ?? DEFAULTS.sendDelayMs, 0, 60_000),
    apiBase: (env.CRYPTOMARKETS_API_BASE?.trim() || "https://cryptomarkets.cc").replace(/\/+$/, ""),
    apiKey: env.CRYPTOMARKETS_API_KEY?.trim() || undefined,
    telegram: token && chatId ? { token, chatId } : undefined,
    discordWebhook,
    slackWebhook,
  };
}
