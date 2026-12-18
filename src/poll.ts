// One poll: fetch, pick what is new and matches, send it oldest first, remember it.
import { fetchListings } from "./api.js";
import type { Config } from "./config.js";
import { matches } from "./filter.js";
import { formatText } from "./format.js";
import type { Destination } from "./notify.js";
import { itemId, prune, type State } from "./state.js";
import type { Listing } from "./types.js";

export interface PollContext {
  config: Config;
  /** null on the first run (no state file yet). */
  state: State | null;
  destinations: Destination[];
  dryRun: boolean;
  userAgent: string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  /** Progress and errors (stderr). */
  log: (msg: string) => void;
  /** The messages of --dry-run (stdout). */
  print: (msg: string) => void;
  /** Called after each delivered message, so a crash cannot send it twice. */
  persist: (state: State) => void;
  sleep?: (ms: number) => Promise<void>;
}

export interface PollResult {
  state: State;
  notModified: boolean;
  firstRun: boolean;
  /** Messages delivered (or printed, with --dry-run). */
  sent: number;
  /** Delivered to some destinations but not all. */
  partial: number;
  /** Delivered nowhere: kept for the next poll. */
  undelivered: number;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function poll(ctx: PollContext): Promise<PollResult> {
  const { config } = ctx;
  const fetched = await fetchListings({
    apiBase: config.apiBase,
    windowDays: config.windowDays,
    etag: ctx.state?.etag,
    apiKey: config.apiKey,
    userAgent: ctx.userAgent,
    fetchImpl: ctx.fetchImpl,
  });
  if (fetched.notModified) {
    return { state: ctx.state ?? { version: 1, seen: {} }, notModified: true, firstRun: false, sent: 0, partial: 0, undelivered: 0 };
  }

  const items = fetched.answer.items; // newest first
  const firstRun = ctx.state === null;
  const seen: Record<string, string> = { ...(ctx.state?.seen ?? {}) };
  const pending: Listing[] = firstRun
    ? items.filter((i) => matches(i, config)).slice(0, config.backfill)
    : items.filter((i) => !(itemId(i) in seen) && matches(i, config));
  const pendingIds = new Set(pending.map(itemId));
  // Everything else in the answer counts as handled: a later filter change applies to new announcements only.
  for (const i of items) {
    const id = itemId(i);
    if (!pendingIds.has(id) && !(id in seen)) seen[id] = i.publishedAt;
  }
  // The old ETag stays until every pending message is delivered: otherwise the next poll would get a 304 and skip them.
  const state: State = { version: 1, seen, ...(ctx.state?.etag ? { etag: ctx.state.etag } : {}) };

  if (firstRun) {
    ctx.log(
      `first run: ${items.length} announcements of the last ${config.windowDays} days marked as seen` +
        (pending.length > 0 ? `, the newest ${pending.length} matching sent now (backfill).` : "; new ones are sent from now on (--backfill N sends the newest N now)."),
    );
  }

  let sent = 0;
  let partial = 0;
  let undelivered = 0;
  const queue = [...pending].reverse(); // oldest first
  for (let k = 0; k < queue.length; k++) {
    const item = queue[k]!;
    if (ctx.dryRun) {
      ctx.print(formatText(item) + "\n");
      state.seen[itemId(item)] = item.publishedAt;
      sent++;
      continue;
    }
    if (k > 0 && config.sendDelayMs > 0) await (ctx.sleep ?? wait)(config.sendDelayMs);
    const results = await Promise.allSettled(ctx.destinations.map((d) => d.send(item)));
    const ok = results.filter((r) => r.status === "fulfilled").length;
    for (const r of results) if (r.status === "rejected") ctx.log(`send failed: ${(r.reason as Error).message} (${itemId(item)})`);
    if (ok === 0) {
      undelivered = queue.length - k;
      ctx.log(`no destination took the message; ${undelivered} announcement(s) kept for the next poll.`);
      break;
    }
    if (ok < results.length) partial++;
    state.seen[itemId(item)] = item.publishedAt;
    sent++;
    ctx.persist(state);
  }

  if (undelivered === 0) {
    if (fetched.etag) state.etag = fetched.etag;
    else delete state.etag;
  }
  const pruned = prune(state, (ctx.now ?? (() => new Date()))());
  return { state: pruned, notModified: false, firstRun, sent, partial, undelivered };
}
