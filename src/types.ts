// The parts of a CryptoMarkets /v1/listings answer this bot reads (https://cryptomarkets.cc/openapi.json, schema Listing).

export const EVENTS = ["listing", "delisting", "warning"] as const;
export const MARKETS = ["spot", "futures", "margin", "convert", "tradfi"] as const;
/** Exchange ids the API knows (the enum of the exchange parameter). */
export const EXCHANGES = [
  "binance", "okx", "bybit", "bitget", "mexc", "kucoin", "upbit", "bithumb", "gate",
  "xt", "bingx", "cryptocom", "coinbase", "kraken", "robinhood", "whitebit", "bitstamp",
  "gopax", "bitunix", "coinspot-au", "wazirx", "bitfinex", "bitvavo",
] as const;

export type EventKind = (typeof EVENTS)[number];

export interface Listing {
  exchange: string;
  exchangeId: string;
  event: EventKind;
  /** The title says the event is postponed or cancelled. */
  postponed?: boolean;
  /** A delisting whose title also relists the market. */
  relist?: boolean;
  market: string | null;
  assets: string[];
  moreAssets?: number;
  /** A UTC date-time, or a date (YYYY-MM-DD) when the title gives no time; null when the title states none. */
  effectiveAt: string | null;
  publishedAt: string;
  title: string;
  /** CryptoMarkets' page for the announcement: linked first. */
  page: string;
  /** The exchange's own announcement: linked second, as the source. */
  url: string;
}

export interface ListingsAnswer {
  updatedAt: string;
  tier?: string;
  items: Listing[];
}
