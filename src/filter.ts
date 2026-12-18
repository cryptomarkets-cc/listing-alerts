import type { Listing } from "./types.js";

export interface Filters {
  exchanges: string[];
  events: string[];
  markets: string[];
  tickers: string[];
}

/** An empty list lets everything through. A market filter drops items whose title names no market. */
export function matches(item: Listing, f: Filters): boolean {
  if (f.exchanges.length > 0 && !f.exchanges.includes(item.exchangeId.toLowerCase())) return false;
  if (f.events.length > 0 && !f.events.includes(item.event)) return false;
  if (f.markets.length > 0 && (item.market === null || !f.markets.includes(item.market))) return false;
  if (f.tickers.length > 0 && !item.assets.some((a) => f.tickers.includes(a.toUpperCase()))) return false;
  return true;
}
