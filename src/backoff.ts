// When to poll next: the interval with +-20 % jitter, so many bots do not ask at the same second; after failures an
// exponential backoff (equal jitter) capped at 30 minutes, never shorter than a Retry-After the server asked for.

export const JITTER = 0.2;
export const MAX_BACKOFF_MS = 30 * 60_000;

export function jittered(intervalMs: number, rand: () => number = Math.random): number {
  return Math.round(intervalMs * (1 - JITTER + 2 * JITTER * rand()));
}

/** failures >= 1: half of min(cap, interval * 2^failures) plus a random part of the other half. */
export function backoff(failures: number, intervalMs: number, rand: () => number = Math.random, capMs = MAX_BACKOFF_MS): number {
  const ceiling = Math.min(capMs, intervalMs * 2 ** Math.min(failures, 20));
  return Math.round(ceiling / 2 + (ceiling / 2) * rand());
}

export function nextDelay(failures: number, intervalMs: number, retryAfterMs?: number, rand: () => number = Math.random): number {
  const base = failures > 0 ? backoff(failures, intervalMs, rand) : jittered(intervalMs, rand);
  return Math.max(base, retryAfterMs ?? 0);
}
