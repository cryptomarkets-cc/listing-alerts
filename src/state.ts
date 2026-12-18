// The state file: which announcements were already handled, and the ETag of the last answer.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Listing } from "./types.js";

export interface State {
  version: 1;
  /** ETag of the last answer that was handled completely; sent back as If-None-Match. */
  etag?: string;
  /** Announcement id -> its publishedAt. */
  seen: Record<string, string>;
}

/** Entries older than this are dropped: the API's window is 30 days. */
export const KEEP_DAYS = 35;

/** The id of an announcement: the last part of its CryptoMarkets page (exchange-date-hash), else the exchange's URL. */
export function itemId(item: Listing): string {
  const m = /\/listings\/a\/([^/?#]+)$/.exec(item.page ?? "");
  return m?.[1] ?? item.url;
}

/** null when there is no state file yet (the first run). A file that cannot be read as state is an error, not a fresh start. */
export function loadState(path: string): State | null {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`the state file ${path} is not valid JSON; delete it to start over (the next run then marks current announcements as seen).`);
  }
  const s = data as Partial<State>;
  if (!s || s.version !== 1 || typeof s.seen !== "object" || s.seen === null) throw new Error(`the state file ${path} is not a listing-alerts state file.`);
  return { version: 1, seen: s.seen, ...(typeof s.etag === "string" ? { etag: s.etag } : {}) };
}

/** Writes through a temporary file and a rename, so a crash never leaves half a file. */
export function saveState(path: string, state: State): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 1) + "\n");
  renameSync(tmp, path);
}

export function prune(state: State, now: Date, keepDays = KEEP_DAYS): State {
  const cutoff = now.getTime() - keepDays * 86_400_000;
  const seen: Record<string, string> = {};
  for (const [id, at] of Object.entries(state.seen)) {
    const t = Date.parse(at);
    if (Number.isNaN(t) || t >= cutoff) seen[id] = at;
  }
  return { ...state, seen };
}
