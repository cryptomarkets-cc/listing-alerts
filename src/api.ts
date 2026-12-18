// GET /v1/listings with If-None-Match. Docs: https://cryptomarkets.cc/developers
import type { ListingsAnswer } from "./types.js";

/** Try again later: network error, 429 or 5xx. */
export class RetryableError extends Error {
  constructor(
    message: string,
    readonly retryAfterMs?: number,
    /** The HTTP status, when the API answered. */
    readonly status?: number,
  ) {
    super(message);
  }
}

/** A Retry-After header in milliseconds: delta-seconds or an HTTP date; undefined when absent or unreadable. */
export function retryAfterMs(value: string | null, now: number = Date.now()): number | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (/^\d+$/.test(v)) return Number(v) * 1000;
  if (!/[a-z]/i.test(v)) return undefined; // an HTTP date names its day and month; Date.parse("-5") would be a year
  const at = Date.parse(v);
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}
/** Retrying will not help: an invalid key or a parameter the API refuses. */
export class FatalError extends Error {}

export type Fetched = { notModified: true } | { notModified: false; answer: ListingsAnswer; etag?: string };

export interface FetchOptions {
  apiBase: string;
  windowDays: number;
  etag?: string;
  apiKey?: string;
  userAgent: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function fetchListings(o: FetchOptions): Promise<Fetched> {
  const url = `${o.apiBase}/v1/listings?days=${o.windowDays}`;
  const headers: Record<string, string> = { accept: "application/json", "user-agent": o.userAgent };
  if (o.etag) headers["if-none-match"] = o.etag;
  if (o.apiKey) headers.authorization = `Bearer ${o.apiKey}`;
  let res: Response;
  try {
    res = await (o.fetchImpl ?? fetch)(url, { headers, signal: AbortSignal.timeout(o.timeoutMs ?? 30_000) });
  } catch (e) {
    throw new RetryableError(`CryptoMarkets API not reachable: ${(e as Error).message}`);
  }
  if (res.status === 304) return { notModified: true };
  const text = await res.text();
  if (res.status === 401) throw new FatalError(`the API key was refused (HTTP 401). Fix CRYPTOMARKETS_API_KEY or remove it to use the open data. ${text.slice(0, 200)}`);
  if (res.status === 400) throw new FatalError(`the API refused the request (HTTP 400): ${text.slice(0, 300)}`);
  if (res.status === 429 || res.status >= 500) {
    const what = res.status === 429 ? "HTTP 429 (asked to slow down)" : `HTTP ${res.status}`;
    throw new RetryableError(`CryptoMarkets API answered ${what}`, retryAfterMs(res.headers.get("retry-after")), res.status);
  }
  if (!res.ok) throw new RetryableError(`CryptoMarkets API answered HTTP ${res.status}`, undefined, res.status);
  let answer: ListingsAnswer;
  try {
    answer = JSON.parse(text) as ListingsAnswer;
  } catch {
    throw new RetryableError("CryptoMarkets API answered with something that is not JSON");
  }
  if (!Array.isArray(answer.items)) throw new RetryableError("CryptoMarkets API answer has no items");
  return { notModified: false, answer, etag: res.headers.get("etag") ?? undefined };
}
