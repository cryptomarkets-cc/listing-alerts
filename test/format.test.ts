import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDiscord, formatSlack, formatTelegram, formatText, headline, assetsLine, utcTime } from "../src/format.js";
import { byPage } from "./helpers.js";

const KRE = "bybit-20261217-1097230898"; // listing, tradfi, effective date-time
const XT = "xt-20261218-610b13ba4c"; // delisting, futures, effective date only
const MEXC = "mexc-20261216-dce9305b5c"; // 2 assets named + 5 more
const BITGET = "bitget-20261218-c34b961261"; // no assets, "|" in the title

test("plain text: headline, assets, effective time, our page first, the exchange's page second, the credit last", () => {
  const text = formatText(byPage(KRE));
  assert.equal(
    text,
    [
      "Bybit: New listing · TradFi",
      "Assets: KRE",
      "Effective: 2026-12-17 11:00 UTC",
      "New listing: Listing of KREUSDT on Bybit TradFi Perpetual on Dec 17, 2026, 11:00AM UTC",
      "https://cryptomarkets.cc/listings/a/bybit-20261217-1097230898",
      "Source: https://announcements.bybit.com/en-US/article/new-listing-listing-of-kreusdt-on-bybit-tradfi-perpetual-on-dec-17-2026-11-00am-utc--artbbe3b612693d/",
      "Published 2026-12-17 09:30 UTC · Data: CryptoMarkets (https://cryptomarkets.cc)",
    ].join("\n"),
  );
});

test("every format links the CryptoMarkets page before the exchange's page and carries the credit link", () => {
  for (const suffix of [KRE, XT, MEXC, BITGET]) {
    const item = byPage(suffix);
    for (const out of [formatText(item), formatTelegram(item), formatDiscord(item), formatSlack(item)]) {
      const page = out.indexOf(item.page);
      const url = out.indexOf(item.url);
      assert.ok(page >= 0 && url > page, `page before url in: ${out}`);
      assert.match(out, /Data: CryptoMarkets/);
      assert.ok(out.includes("https://cryptomarkets.cc"), "credit link");
    }
  }
});

test("Telegram HTML", () => {
  const out = formatTelegram(byPage(XT));
  assert.equal(
    out,
    [
      "<b>XT.COM: Delisting · Futures</b>",
      "Assets: AEON, FUTUON, VELO, 1000TURBO",
      "Effective: 2026-12-19",
      '<a href="https://cryptomarkets.cc/listings/a/xt-20261218-610b13ba4c">XT.COM Announcement on the Delisting of AEONUSDT, FUTUONUSDT, VELOUSDT, 1000TURBOUSDT USDT-M Perpetual Futures (2026-12-19)</a>',
      'Source: <a href="https://xtsupport.zendesk.com/hc/en-us/articles/65534011294233">xtsupport.zendesk.com</a>',
      'Published 2026-12-18 07:02 UTC · <a href="https://cryptomarkets.cc">Data: CryptoMarkets</a>',
    ].join("\n"),
  );
});

test("Telegram escapes HTML in titles and URLs", () => {
  const item = { ...byPage(BITGET), title: 'A <b>bold</b> & "quoted" title', url: "https://example.com/a?x=1&y=2" };
  const out = formatTelegram(item);
  assert.ok(out.includes("A &lt;b&gt;bold&lt;/b&gt; &amp; &quot;quoted&quot; title"));
  assert.ok(out.includes('href="https://example.com/a?x=1&amp;y=2"'));
  assert.ok(!out.includes("<b>bold</b>"));
});

test("Discord: masked links without previews, markdown in titles escaped", () => {
  const out = formatDiscord({ ...byPage(BITGET), title: "Notice | *Trading* [suspended]" });
  assert.ok(out.startsWith("**Bitget: Delisting · Spot**"));
  assert.ok(out.includes("[Notice \\| \\*Trading\\* \\[suspended\\]](<https://cryptomarkets.cc/listings/a/bitget-20261218-c34b961261>)"));
  assert.ok(out.includes("[Data: CryptoMarkets](<https://cryptomarkets.cc>)"));
});

test("Slack mrkdwn links and escaping", () => {
  const out = formatSlack({ ...byPage(BITGET), title: "a < b & c" });
  assert.ok(out.startsWith("*Bitget: Delisting · Spot*"));
  assert.ok(out.includes("<https://cryptomarkets.cc/listings/a/bitget-20261218-c34b961261|a &lt; b &amp; c>"));
  assert.ok(out.includes("<https://cryptomarkets.cc|Data: CryptoMarkets>"));
});

test("assets: none, a long list, and the ones the title only counts", () => {
  assert.equal(assetsLine(byPage(BITGET)), null);
  assert.ok(!formatText(byPage(BITGET)).includes("Assets:"));
  assert.equal(assetsLine(byPage(MEXC)), "XP, FISV +5 more");
  const many = { ...byPage(MEXC), assets: Array.from({ length: 15 }, (_, i) => `T${i}`), moreAssets: 2 };
  assert.equal(assetsLine(many), "T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11 +5 more");
});

test("headline: postponed, delist-and-relist, no market", () => {
  const xt = byPage(XT);
  assert.equal(headline({ ...xt, postponed: true }), "XT.COM: Delisting (postponed or cancelled) · Futures");
  assert.equal(headline({ ...xt, relist: true }), "XT.COM: Delist and relist · Futures");
  assert.equal(headline({ ...xt, market: null, event: "warning" }), "XT.COM: Warning");
});

test("times: date-time, date only, none, unparseable", () => {
  assert.equal(utcTime("2026-12-17T11:00:00.000Z"), "2026-12-17 11:00 UTC");
  assert.equal(utcTime("2026-12-19"), "2026-12-19");
  assert.equal(utcTime(null), null);
  assert.equal(utcTime("soon"), "soon");
  assert.ok(!formatText({ ...byPage(KRE), effectiveAt: null }).includes("Effective:"));
});
