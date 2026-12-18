// Destinations: Telegram (bot API), Discord (webhook), Slack (incoming webhook). Each send retries 429 and 5xx answers a few
// times; an error message never contains the token or the webhook URL.
import { setTimeout as sleep } from "node:timers/promises";
import type { Config } from "./config.js";
import { formatDiscord, formatSlack, formatTelegram } from "./format.js";
import type { Listing } from "./types.js";

export interface Destination {
  name: string;
  send(item: Listing): Promise<void>;
}

export class SendError extends Error {}

export interface SendOptions {
  fetchImpl?: typeof fetch;
  attempts?: number;
  /** Pause before a retry when the answer gives no Retry-After (ms). */
  retryDelayMs?: number;
  /** Longest wait a Retry-After may ask for (ms). */
  maxWaitMs?: number;
  timeoutMs?: number;
  telegramApiBase?: string;
}

interface Answer {
  status: number;
  body: string;
  retryAfterSec?: number;
}

async function post(name: string, url: string, payload: object, o: Required<SendOptions>): Promise<void> {
  let last = "";
  for (let attempt = 1; attempt <= o.attempts; attempt++) {
    let answer: Answer | undefined;
    try {
      const res = await o.fetchImpl(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(o.timeoutMs),
      });
      const body = await res.text();
      const header = Number(res.headers.get("retry-after"));
      answer = { status: res.status, body, retryAfterSec: Number.isFinite(header) && header > 0 ? header : retryAfterFromBody(body) };
    } catch (e) {
      // A network error. The URL holds the token or the webhook secret: cut it out of the message, whatever fetch says.
      last = `network error (${(e as Error).name}: ${(e as Error).message.split(url).join("<url>")})`;
    }
    if (answer) {
      if (answer.status >= 200 && answer.status < 300) return;
      last = `HTTP ${answer.status}: ${describe(answer.body)}`;
      const retryable = answer.status === 429 || answer.status >= 500;
      if (!retryable) break;
    }
    if (attempt < o.attempts) {
      const wait = answer?.retryAfterSec !== undefined ? answer.retryAfterSec * 1000 : o.retryDelayMs * attempt;
      await sleep(Math.min(wait, o.maxWaitMs));
    }
  }
  throw new SendError(`${name}: ${last}`);
}

/** Telegram puts it in parameters.retry_after, Discord in retry_after (both seconds). */
function retryAfterFromBody(body: string): number | undefined {
  try {
    const j = JSON.parse(body) as { retry_after?: unknown; parameters?: { retry_after?: unknown } };
    const v = j.parameters?.retry_after ?? j.retry_after;
    return typeof v === "number" && v > 0 ? v : undefined;
  } catch {
    return undefined;
  }
}

/** The useful part of an error answer, short, without echoing anything we sent. */
function describe(body: string): string {
  try {
    const j = JSON.parse(body) as { description?: unknown; message?: unknown };
    const msg = j.description ?? j.message;
    if (typeof msg === "string") return msg.slice(0, 200);
  } catch {
    // not JSON (Slack answers plain text such as "invalid_payload")
  }
  return body.slice(0, 200) || "(empty answer)";
}

export function destinations(cfg: Pick<Config, "telegram" | "discordWebhook" | "slackWebhook">, options: SendOptions = {}): Destination[] {
  const o: Required<SendOptions> = {
    fetchImpl: options.fetchImpl ?? fetch,
    attempts: options.attempts ?? 3,
    retryDelayMs: options.retryDelayMs ?? 2000,
    maxWaitMs: options.maxWaitMs ?? 60_000,
    timeoutMs: options.timeoutMs ?? 20_000,
    telegramApiBase: options.telegramApiBase ?? "https://api.telegram.org",
  };
  const out: Destination[] = [];
  if (cfg.telegram) {
    const { token, chatId } = cfg.telegram;
    out.push({
      name: "telegram",
      send: (item) =>
        post("telegram", `${o.telegramApiBase}/bot${token}/sendMessage`, {
          chat_id: chatId,
          text: formatTelegram(item),
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
        }, o),
    });
  }
  if (cfg.discordWebhook) {
    const url = cfg.discordWebhook;
    out.push({
      name: "discord",
      // flags 4 = SUPPRESS_EMBEDS; no mentions are ever parsed from announcement titles.
      send: (item) => post("discord", url, { content: formatDiscord(item), allowed_mentions: { parse: [] }, flags: 4 }, o),
    });
  }
  if (cfg.slackWebhook) {
    const url = cfg.slackWebhook;
    out.push({ name: "slack", send: (item) => post("slack", url, { text: formatSlack(item), unfurl_links: false, unfurl_media: false }, o) });
  }
  return out;
}
