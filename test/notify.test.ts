import { test } from "node:test";
import assert from "node:assert/strict";
import { destinations } from "../src/notify.js";
import { byPage, stub } from "./helpers.js";

const ITEM = byPage("bybit-20261217-1097230898");
const fast = { retryDelayMs: 10, maxWaitMs: 50 };

test("Telegram: sendMessage with HTML, no link preview, token only in the path", async () => {
  const api = await stub((_req, res) => res.end(JSON.stringify({ ok: true, result: {} })));
  try {
    const [tg] = destinations({ telegram: { token: "123:SECRET", chatId: "-1001" } }, { telegramApiBase: api.base, ...fast });
    await tg!.send(ITEM);
    const req = api.seen[0]!;
    assert.equal(req.url, "/bot123:SECRET/sendMessage");
    const body = JSON.parse(req.body);
    assert.equal(body.chat_id, "-1001");
    assert.equal(body.parse_mode, "HTML");
    assert.deepEqual(body.link_preview_options, { is_disabled: true });
    assert.ok(body.text.startsWith("<b>Bybit: New listing · TradFi</b>"));
  } finally {
    await api.close();
  }
});

test("Discord webhook: no embeds, no mentions", async () => {
  const hook = await stub((_req, res) => {
    res.statusCode = 204;
    res.end();
  });
  try {
    const [dc] = destinations({ discordWebhook: `${hook.base}/api/webhooks/1/abc` }, fast);
    await dc!.send(ITEM);
    const body = JSON.parse(hook.seen[0]!.body);
    assert.equal(body.flags, 4);
    assert.deepEqual(body.allowed_mentions, { parse: [] });
    assert.ok(body.content.includes("](<https://cryptomarkets.cc/listings/a/bybit-20261217-1097230898>)"));
  } finally {
    await hook.close();
  }
});

test("Slack webhook: text without unfurling", async () => {
  const hook = await stub((_req, res) => res.end("ok"));
  try {
    const [sl] = destinations({ slackWebhook: `${hook.base}/services/T/B/X` }, fast);
    await sl!.send(ITEM);
    const body = JSON.parse(hook.seen[0]!.body);
    assert.equal(body.unfurl_links, false);
    assert.ok(body.text.startsWith("*Bybit: New listing · TradFi*"));
  } finally {
    await hook.close();
  }
});

test("429 with retry_after is retried; the second attempt succeeds", async () => {
  let n = 0;
  const api = await stub((_req, res) => {
    n++;
    if (n === 1) {
      res.statusCode = 429;
      res.end(JSON.stringify({ ok: false, error_code: 429, description: "Too Many Requests: retry after 0.01", parameters: { retry_after: 0.01 } }));
      return;
    }
    res.end(JSON.stringify({ ok: true }));
  });
  try {
    const [tg] = destinations({ telegram: { token: "1:T", chatId: "1" } }, { telegramApiBase: api.base, ...fast });
    await tg!.send(ITEM);
    assert.equal(api.seen.length, 2);
  } finally {
    await api.close();
  }
});

test("a 4xx other than 429 fails at once; the error never shows the token or the webhook URL", async () => {
  const api = await stub((_req, res) => {
    res.statusCode = 401;
    res.end(JSON.stringify({ ok: false, error_code: 401, description: "Unauthorized" }));
  });
  try {
    const [tg, dc] = destinations({ telegram: { token: "999:VERYSECRET", chatId: "1" }, discordWebhook: `${api.base}/api/webhooks/1/HOOKSECRET` }, { telegramApiBase: api.base, ...fast });
    await assert.rejects(tg!.send(ITEM), (e: Error) => e.message === "telegram: HTTP 401: Unauthorized");
    await assert.rejects(dc!.send(ITEM), (e: Error) => !e.message.includes("HOOKSECRET") && e.message.startsWith("discord: HTTP 401"));
    assert.equal(api.seen.length, 2, "no retries");
  } finally {
    await api.close();
  }
});

test("5xx and network errors are retried, then reported", async () => {
  const api = await stub((_req, res) => {
    res.statusCode = 502;
    res.end("bad gateway");
  });
  try {
    const [sl] = destinations({ slackWebhook: `${api.base}/hook` }, { ...fast, attempts: 3 });
    await assert.rejects(sl!.send(ITEM), /slack: HTTP 502: bad gateway/);
    assert.equal(api.seen.length, 3);
  } finally {
    await api.close();
  }
  const [gone] = destinations({ slackWebhook: `${api.base}/hook` }, { ...fast, attempts: 2 });
  await assert.rejects(gone!.send(ITEM), (e: Error) => /^slack: network error/.test(e.message) && !e.message.includes("/hook"));
});

test("even an unparseable webhook URL does not reach the error message", async () => {
  const [dc] = destinations({ discordWebhook: "not a url/api/webhooks/1/SECRETPART" }, { ...fast, attempts: 1 });
  await assert.rejects(dc!.send(ITEM), (e: Error) => e.message.startsWith("discord: network error") && !e.message.includes("SECRETPART"));
});
