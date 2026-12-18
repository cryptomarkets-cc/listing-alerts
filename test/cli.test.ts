// The built command, run as a user runs it, against local stand-ins for the API and a Discord webhook.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Listing } from "../src/types.js";
import { CLI, FIXTURE, stub } from "./helpers.js";

interface Run {
  code: number | null;
  stdout: string;
  stderr: string;
}

function run(args: string[], env: Record<string, string>, cwd: string): Promise<Run> {
  return new Promise((resolve) => {
    // Only what the test sets: nothing of the developer's own environment (tokens) leaks in.
    const child = spawn(process.execPath, [CLI, ...args], { cwd, env: { PATH: process.env.PATH ?? "", ...env } });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (c) => (stdout += c));
    child.stderr.on("data", (c) => (stderr += c));
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

async function apiStub(getItems: () => Listing[]) {
  return stub((req, res) => {
    const items = getItems();
    const etag = `W/"${items.length}"`;
    if (req.headers["if-none-match"] === etag) {
      res.statusCode = 304;
      res.end();
      return;
    }
    res.setHeader("etag", etag);
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ ...FIXTURE, items }));
  });
}

const NEW: Listing = {
  ...structuredClone(FIXTURE.items[0]!),
  exchange: "Upbit", exchangeId: "upbit", event: "listing", market: "spot", assets: ["NEWCOIN"], effectiveAt: null,
  title: "[Trade] NEWCOIN KRW market listing", page: "https://cryptomarkets.cc/listings/a/upbit-20261218-0123456789", url: "https://upbit.com/service_center/notice?id=1",
};

test("--dry-run --once --backfill 2 prints two messages and writes no state", async () => {
  const api = await apiStub(() => FIXTURE.items);
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  try {
    const r = await run(["--dry-run", "--once", "--backfill", "2"], { CRYPTOMARKETS_API_BASE: api.base }, cwd);
    assert.equal(r.code, 0, r.stderr);
    const messages = r.stdout.trim().split("\n\n");
    assert.equal(messages.length, 2);
    assert.ok(messages[1]!.includes(FIXTURE.items[0]!.page), "newest last");
    assert.ok(messages.every((m) => m.endsWith("Data: CryptoMarkets (https://cryptomarkets.cc)")));
    assert.match(r.stderr, /first run: 60 announcements/);
    assert.equal(existsSync(join(cwd, "listing-alerts-state.json")), false);
    assert.match(String(api.seen[0]!.headers["user-agent"]), /^listing-alerts\/\d/);
  } finally {
    await api.close();
  }
});

test("--once with a webhook: baseline, then only the new announcement, then a 304", async () => {
  let items = FIXTURE.items;
  const api = await apiStub(() => items);
  const hook = await stub((_req, res) => {
    res.statusCode = 204;
    res.end();
  });
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  // The webhook comes from a .env file in the working directory, as documented.
  writeFileSync(join(cwd, ".env"), `DISCORD_WEBHOOK_URL=${hook.base}/api/webhooks/1/x\n`);
  const env = { CRYPTOMARKETS_API_BASE: api.base, FILTER_EVENTS: "listing" };
  try {
    const first = await run(["--once", "--state", "data/state.json"], env, cwd);
    assert.equal(first.code, 0, first.stderr);
    assert.equal(hook.seen.length, 0);
    const state = JSON.parse(readFileSync(join(cwd, "data/state.json"), "utf8"));
    assert.equal(Object.keys(state.seen).length, 60);

    items = [NEW, ...FIXTURE.items];
    const second = await run(["--once", "--state", "data/state.json"], env, cwd);
    assert.equal(second.code, 0, second.stderr);
    assert.equal(hook.seen.length, 1);
    assert.ok(JSON.parse(hook.seen[0]!.body).content.includes("upbit-20261218-0123456789"));

    const third = await run(["--once", "--state", "data/state.json"], env, cwd);
    assert.equal(third.code, 0, third.stderr);
    assert.equal(api.seen.at(-1)!.headers["if-none-match"], `W/"61"`);
    assert.match(third.stderr, /unchanged since the last poll \(304\)/);
    assert.equal(hook.seen.length, 1, "nothing sent twice");
  } finally {
    await api.close();
    await hook.close();
  }
});

test("exit 2 when a message could not be delivered in --once mode", async () => {
  let items = FIXTURE.items;
  const api = await apiStub(() => items);
  const hook = await stub((_req, res) => {
    res.statusCode = 404;
    res.end('{"message":"Unknown Webhook"}');
  });
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  const env = { CRYPTOMARKETS_API_BASE: api.base, DISCORD_WEBHOOK_URL: `${hook.base}/api/webhooks/1/x` };
  try {
    await run(["--once"], env, cwd);
    items = [NEW, ...FIXTURE.items];
    const r = await run(["--once"], env, cwd);
    assert.equal(r.code, 2);
    assert.match(r.stderr, /send failed: discord: HTTP 404: Unknown Webhook/);
    assert.match(r.stderr, /kept for the next poll/);
  } finally {
    await api.close();
    await hook.close();
  }
});

test("configuration errors exit 1 with a readable message", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  const none = await run(["--once"], {}, cwd);
  assert.equal(none.code, 1);
  assert.match(none.stderr, /no destination: set TELEGRAM_BOT_TOKEN/);
  const typo = await run(["--dry-run", "--once"], { FILTER_EXCHANGES: "binanse" }, cwd);
  assert.equal(typo.code, 1);
  assert.match(typo.stderr, /"binanse" is not a value of exchanges/);
  const flag = await run(["--onse"], {}, cwd);
  assert.equal(flag.code, 1);
  assert.match(flag.stderr, /Unknown option '--onse'/);
});

test("--once gives up on a 429 without a short Retry-After: one request, exit 1", async () => {
  for (const headers of [{}, { "retry-after": "3600" }] as Array<Record<string, string>>) {
    const api = await stub((_req, res) => {
      res.writeHead(429, { "content-type": "text/html", ...headers });
      res.end("<html>slow down</html>");
    });
    const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
    try {
      const started = Date.now();
      const r = await run(["--dry-run", "--once"], { CRYPTOMARKETS_API_BASE: api.base }, cwd);
      assert.equal(r.code, 1);
      assert.match(r.stderr, /HTTP 429/);
      assert.equal(api.seen.length, 1, "no quick retry after a 429");
      assert.ok(Date.now() - started < 4_000, "no waiting");
    } finally {
      await api.close();
    }
  }
});

test("a refused API key exits 1", async () => {
  const api = await stub((_req, res) => {
    res.statusCode = 401;
    res.end('{"error":"invalid_key"}');
  });
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  try {
    const r = await run(["--dry-run", "--once"], { CRYPTOMARKETS_API_BASE: api.base, CRYPTOMARKETS_API_KEY: "wrong" }, cwd);
    assert.equal(r.code, 1);
    assert.match(r.stderr, /API key was refused/);
    assert.equal(api.seen[0]!.headers.authorization, "Bearer wrong");
  } finally {
    await api.close();
  }
});

test("--version and --help", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "listing-alerts-cli-"));
  const v = await run(["--version"], {}, cwd);
  assert.match(v.stdout.trim(), /^\d+\.\d+\.\d+$/);
  const h = await run(["--help"], {}, cwd);
  assert.match(h.stdout, /--dry-run/);
});
