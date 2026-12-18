import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import type { Config } from "../src/config.js";
import type { Listing, ListingsAnswer } from "../src/types.js";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
/** A real answer of GET https://cryptomarkets.cc/v1/listings?limit=60, recorded 2026-12-18 (newest first). */
export const FIXTURE: ListingsAnswer = JSON.parse(readFileSync(here("../../test/fixtures/listings.json"), "utf8"));
export const FIXTURE_ETAG: string = JSON.parse(readFileSync(here("../../test/fixtures/listings.meta.json"), "utf8")).etag;
export const CLI = here("../src/cli.js");

export const byPage = (suffix: string): Listing => {
  const item = FIXTURE.items.find((i) => i.page.endsWith(suffix));
  if (!item) throw new Error(`no fixture item ${suffix}`);
  return structuredClone(item);
};

export function config(over: Partial<Config> = {}): Config {
  return {
    exchanges: [], events: [], markets: [], tickers: [],
    intervalSec: 120, stateFile: "unused.json", windowDays: 3, backfill: 0, sendDelayMs: 0,
    apiBase: "http://api.test", ...over,
  };
}

/** A fetch that answers like /v1/listings from the given items, with ETag and 304; records the requests. */
export function fakeApi(getItems: () => Listing[]) {
  const requests: Array<{ url: string; headers: Record<string, string> }> = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const headers = Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    requests.push({ url: String(url), headers });
    const items = getItems();
    const etag = `W/"${items.length}.${items[0]?.page.slice(-10) ?? "empty"}"`;
    if (headers["if-none-match"] === etag) return new Response(null, { status: 304, headers: { etag } });
    return new Response(JSON.stringify({ ...FIXTURE, items, count: items.length }), { status: 200, headers: { etag, "content-type": "application/json" } });
  }) as typeof fetch;
  return { fetchImpl, requests };
}

export interface Recorded {
  method: string;
  url: string;
  headers: IncomingMessage["headers"];
  body: string;
}

/** A local HTTP server; the handler decides each answer. */
export async function stub(handler: (req: Recorded, res: ServerResponse) => void) {
  const seen: Recorded[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const r = { method: req.method ?? "", url: req.url ?? "", headers: req.headers, body };
      seen.push(r);
      handler(r, res);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, seen, close: () => new Promise<void>((r) => server.close(() => r())) };
}
