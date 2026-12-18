// One message per announcement: exchange, event, market, assets, effective time, the CryptoMarkets page (first), the
// exchange's page (second, as the source) and the credit line the API's terms ask for.
import type { Listing } from "./types.js";

export const CREDIT_URL = "https://cryptomarkets.cc";
export const CREDIT_TEXT = "Data: CryptoMarkets";
const MAX_ASSETS = 12;

const EVENT_LABEL: Record<string, string> = { listing: "New listing", delisting: "Delisting", warning: "Warning" };
const MARKET_LABEL: Record<string, string> = { spot: "Spot", futures: "Futures", margin: "Margin", convert: "Convert", tradfi: "TradFi" };

/** "BingX: Delisting · Futures", with "(postponed or cancelled)" or "Delist and relist" when the title says so. */
export function headline(item: Listing): string {
  let event = item.event === "delisting" && item.relist ? "Delist and relist" : (EVENT_LABEL[item.event] ?? item.event);
  if (item.postponed) event += " (postponed or cancelled)";
  const market = item.market ? ` · ${MARKET_LABEL[item.market] ?? item.market}` : "";
  return `${item.exchange}: ${event}${market}`;
}

/** "ABC, DEF +3 more", or null when the title names no asset. */
export function assetsLine(item: Listing): string | null {
  const shown = item.assets.slice(0, MAX_ASSETS);
  const more = (item.assets.length - shown.length) + (item.moreAssets ?? 0);
  if (shown.length === 0 && more === 0) return null;
  return shown.join(", ") + (more > 0 ? ` +${more} more` : "");
}

/** "2026-12-19 08:00 UTC", or the date alone when the title gives no time; null when the title states none. */
export function utcTime(value: string | null): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) return value;
  return t.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function sourceName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

interface Markup {
  bold(s: string): string;
  link(text: string, url: string): string;
  text(s: string): string;
}

function render(item: Listing, m: Markup): string {
  const lines = [m.bold(m.text(headline(item)))];
  const assets = assetsLine(item);
  if (assets) lines.push(`Assets: ${m.text(assets)}`);
  const effective = utcTime(item.effectiveAt);
  if (effective) lines.push(`Effective: ${m.text(effective)}`);
  lines.push(m.link(item.title, item.page));
  lines.push(`Source: ${m.link(sourceName(item.url), item.url)}`);
  lines.push(`Published ${m.text(utcTime(item.publishedAt) ?? item.publishedAt)} · ${m.link(CREDIT_TEXT, CREDIT_URL)}`);
  return lines.join("\n");
}

/** Plain text, for the console and --dry-run: every URL written out. */
export function formatText(item: Listing): string {
  const lines = [headline(item)];
  const assets = assetsLine(item);
  if (assets) lines.push(`Assets: ${assets}`);
  const effective = utcTime(item.effectiveAt);
  if (effective) lines.push(`Effective: ${effective}`);
  lines.push(item.title, item.page, `Source: ${item.url}`, `Published ${utcTime(item.publishedAt) ?? item.publishedAt} · ${CREDIT_TEXT} (${CREDIT_URL})`);
  return lines.join("\n");
}

const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Telegram, parse_mode HTML. */
export function formatTelegram(item: Listing): string {
  return render(item, { bold: (s) => `<b>${s}</b>`, link: (t, u) => `<a href="${html(u)}">${html(t)}</a>`, text: html });
}

const discordText = (s: string) => s.replace(/([\\*_~`|>\[\]()#-])/g, "\\$1");

/** Discord markdown. <url> inside a masked link keeps Discord from adding a preview for it. */
export function formatDiscord(item: Listing): string {
  return render(item, { bold: (s) => `**${s}**`, link: (t, u) => `[${discordText(t)}](<${u}>)`, text: discordText });
}

const slackText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Slack mrkdwn. */
export function formatSlack(item: Listing): string {
  return render(item, { bold: (s) => `*${s}*`, link: (t, u) => `<${u}|${slackText(t).replace(/\|/g, "¦")}>`, text: slackText });
}
