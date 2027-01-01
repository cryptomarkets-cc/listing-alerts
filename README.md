# listing-alerts: a free Telegram bot for new Binance, Coinbase and Upbit listings (Discord and Slack too)

A Telegram bot, a Discord webhook or a Slack webhook that posts new crypto listings, delistings and warnings of 33 exchanges
(Binance, Upbit, Coinbase, OKX, Bybit, Kraken, MEXC, KuCoin and more), filtered by exchange, event, market and ticker. You run
it with your own bot; open source, no paid plan, no account.

**Do not want to run anything?** The same alerts come free [by e-mail or in your browser](https://cryptomarkets.cc/alerts), no
account needed: within minutes of the announcement (at most five e-mails a day), or on Tuesdays and Fridays. One exchange:
[Upbit](https://cryptomarkets.cc/alerts/upbit), [Binance](https://cryptomarkets.cc/alerts/binance), [Coinbase](https://cryptomarkets.cc/alerts/coinbase). To see at once whether an exchange is delisting coins you hold: [check your coins](https://cryptomarkets.cc/check).
To be told when a coin reaches a price: [free price alerts](https://cryptomarkets.cc/alerts/price). When an exchange opens the
withdrawals of a coin again: [withdrawal alerts](https://cryptomarkets.cc/alerts/withdrawals).

Node.js 20+, no runtime dependencies. Data: [CryptoMarkets](https://cryptomarkets.cc) ([API docs](https://cryptomarkets.cc/developers)),
free, no key needed; every message carries the credit line the [terms](#terms-and-credit) ask for.

## How to get notified when a coin is listed on Binance, Coinbase, Upbit or another exchange

| Way | What you do | What comes |
|---|---|---|
| On your phone, like an app | Open [cryptomarkets.cc/alerts/app](https://cryptomarkets.cc/alerts/app) on Android, iPhone, Windows or Mac and press one button; no app store, no account | A notification within minutes of a listing or a delisting on the exchanges you pick |
| E-mail or browser, nothing to install | Open the page of the exchange ([Binance](https://cryptomarkets.cc/alerts/binance), [Coinbase](https://cryptomarkets.cc/alerts/coinbase), [Upbit](https://cryptomarkets.cc/alerts/upbit), [Kraken](https://cryptomarkets.cc/alerts/kraken), [all 33](https://cryptomarkets.cc/alerts)) and leave an address, or allow messages in the browser | New listings, delistings and warnings within minutes of the exchange's own announcement; free, no account |
| Discord or Slack, nothing to install | Paste the channel's webhook address at [cryptomarkets.cc/alerts/discord](https://cryptomarkets.cc/alerts/discord) and choose the exchanges | New listings, delistings and warnings posted in the channel within minutes; no account, no bot to invite |
| Telegram, or your own rules anywhere | Run this program with your own bot (below) | The same announcements, filtered by exchange, event, market and ticker |
| ChatGPT, Claude or Gemini | Give it a task to check every morning: [ready-made prompts](https://cryptomarkets.cc/alerts/assistants) | A summary of what is new, with links |
| RSS or calendar | Subscribe to `https://cryptomarkets.cc/listings/rss.xml` or the [calendar feeds](https://cryptomarkets.cc/listings/calendar) | Each announcement in your reader; each date in your calendar |

What the exchanges send themselves, from their own help pages (read on December 31, 2026):

- **Binance**: if you hold a coin, it tells you in the app and by e-mail on the day a delisting is announced, and again seven days before it
  ([source](https://www.binance.com/en/support/faq/detail/2068a768949b4ccab0cd7ac962465ddd)).
- **Coinbase**: announces the start of a new coin on X, phase by phase; the dates of a delisting also by e-mail and on the platform
  ([source](https://help.coinbase.com/en/coinbase/trading-and-funding/advanced-trade/new-asset-listings)).
- **Kraken**: announces new coins by e-mail, on its blog and on X
  ([source](https://support.kraken.com/articles/115013895208-general-statement-on-forks-airdrops-and-addition-of-new-cryptocurrencies)).
- **MEXC**: a switch on the page of an announced coin reminds you before its trading starts
  ([source](https://www.mexc.com/support/article/how-to-set-up-new-token-listing-reminders-440618289716454400)).
- **Upbit**: its official Telegram channel [@upbit_news](https://t.me/upbit_news) passes on its notices, in Korean
  ([source](https://www.upbit.com/service_center/notice?id=5440)).

## Free crypto alerts by e-mail or in the browser, without a program

No account and no app: type your address, press the link in one e-mail, and every message has a stop link.

| Told when | Page | Notes |
|---|---|---|
| A coin reaches a price | [alerts/price](https://cryptomarkets.cc/alerts/price) | any of about 5,600 coins, your own price; a coin on MEXC or Gate is checked every minute, the others every ten |
| A coin falls or rises 5, 10, 15, 20 or 30% in a day | [alerts/price-change](https://cryptomarkets.cc/alerts/price-change) | how to be told when Bitcoin drops |
| Any coin rises 20, 30 or 50% in a day | [alerts/crypto-pump](https://cryptomarkets.cc/alerts/crypto-pump) | a pump alert without naming a coin; also for falls of 20 and 30% |
| An exchange lists, delists or warns about a coin | [alerts](https://cryptomarkets.cc/alerts) | 33 exchanges, each with a page of its own |
| A coin sets a new all-time high | [alerts/all-time-high](https://cryptomarkets.cc/alerts/all-time-high) | at any hour, at most once in 24 hours for each coin |
| Withdrawals or deposits of a coin open again | [alerts/withdrawals](https://cryptomarkets.cc/alerts/withdrawals) | read from the exchanges' own data |
| A token that is not out yet is listed for the first time | [listings/launches](https://cryptomarkets.cc/listings/launches) | twelve awaited tokens, each with its date only if the project itself has set one |
| Binance announces an Alpha airdrop | [airdrops/binance-alpha](https://cryptomarkets.cc/airdrops/binance-alpha) | the hour and the points needed, usually about two hours ahead, and again when it starts, with the token; every airdrop since June 2026 with what it was worth an hour later |
| An exchange swaps a token for its holders | [token-swaps](https://cryptomarkets.cc/token-swaps) | by coin: which exchanges have finished, which have said they will, which have closed deposits |
| The last day of an airdrop comes | [airdrops](https://cryptomarkets.cc/airdrops) | three days before, the day before and on the day |
| A last day to withdraw or to trade | [alerts/deadlines](https://cryptomarkets.cc/alerts/deadlines) | three days before, the day before and on the day |
| A wallet is shutting down | [wallets/closing](https://cryptomarkets.cc/wallets/closing) | the last day to save the keys or move the coins, for each wallet and app that closes |
| An exchange is down, and works again | [alerts/exchange-down](https://cryptomarkets.cc/alerts/exchange-down) | 32 exchanges, checked every five minutes from two places |
| A stablecoin falls to 99 cents | [alerts/stablecoin-depeg](https://cryptomarkets.cc/alerts/stablecoin-depeg) | USDT, USDC, USDe, USD1, RLUSD, FDUSD, PYUSD, USDS, USDG, TUSD, USDD |
| The US inflation figure (CPI), a Fed decision or the jobs report is about to come out | [economic-calendar](https://cryptomarkets.cc/economic-calendar) | the day before and on the day, every month; with the hour in ten cities |
| The Fear and Greed Index reaches a level | [alerts/fear-and-greed](https://cryptomarkets.cc/alerts/fear-and-greed) | once a day, after the new value |
| The kimchi premium reaches a level | [alerts/kimchi-premium](https://cryptomarkets.cc/alerts/kimchi-premium) | Bitcoin on Upbit against Binance |
| A funding rate is extreme | [alerts/funding-rate](https://cryptomarkets.cc/alerts/funding-rate) | 0.5, 1 or 2% for eight hours, on eight exchanges |
| A coin costs more on one exchange than on another | [alerts/arbitrage](https://cryptomarkets.cc/alerts/arbitrage) | 2, 3, 5 or 10%, with withdrawals and deposits open |
| Ethereum gas falls or rises to a level | [alerts/ethereum-gas](https://cryptomarkets.cc/alerts/ethereum-gas) | gwei, checked every ten minutes |
| The Bitcoin fee falls or rises to a level | [alerts/bitcoin-fees](https://cryptomarkets.cc/alerts/bitcoin-fees) | sat/vB, checked every ten minutes |
| Liquidations of one hour pass a sum | [alerts/liquidations](https://cryptomarkets.cc/alerts/liquidations) | 25, 50, 100 million dollars or more on Binance, Bybit, OKX and Gate together |
| Binance puts a coin on its Monitoring Tag | [alerts/binance-monitoring-tag](https://cryptomarkets.cc/alerts/binance-monitoring-tag) | with what followed for the coins before |

Questions that come with these alerts, each answered on one page:

- **Is my exchange closing, and can I still withdraw?** [Which crypto exchanges closed in 2026](docs/exchanges-closed-2026.md): 36 of them, the day for each and whether its customers can still
  withdraw; today's answers and the last days ahead are on [exchanges/closing](https://cryptomarkets.cc/exchanges/closing).
- **Is there a Binance Alpha airdrop today, and how many points does it take?** [Binance Alpha airdrops](https://cryptomarkets.cc/airdrops/binance-alpha): since June 2026 one claim was mostly worth $26 to $39 an hour after the start.
- **Is my wallet or my network closing?** [Wallets](https://cryptomarkets.cc/wallets/closing) and [blockchains](https://cryptomarkets.cc/networks/closing) with their last days.
- **Which exchange has all my coins?** [exchange-finder](https://cryptomarkets.cc/exchange-finder): type the coins, see who has them all, what the others lack and the fee.
- **Which coins are on one exchange and not on another?** [screener](https://cryptomarkets.cc/screener).

## Token launches ahead, with the dates the projects themselves have set

Read on the projects' own pages on December 31, 2026 and January 1, 2027; the page [listings/launches](https://cryptomarkets.cc/listings/launches) says
for each whether an exchange has announced it yet.

| Token | What is set | Source |
|---|---|---|
| Virgo (VRGOxpo) | sale on Kraken expected to open on January 4, 2027 | [blog.kraken.com](https://blog.kraken.com/product/xstocks/first-xpos-coming-soon-virgo-and-abra) |
| Variational (VAR) | launch on January 20, 2027 | [x.com/variational_io](https://x.com/variational_io/article/2136226676518363566) |
| Bullieverse (BULL) | launch on January 27, 2027 | [bullieverse.com](https://bullieverse.com) |
| Ink (INK), Teneo (TENEO), Zoth (ZOTH) | first quarter of 2027, no exact date | [inkonchain.com](https://inkonchain.com/2027preview), [teneo-protocol.ai](https://teneo-protocol.ai/roadmap), [zoth.io](https://www.zoth.io/blog/zoth-community-sale-live) |
| Jumper (JUMP), OpenSea (SEA) | a token is confirmed, no date | [jumper.xyz](https://jumper.xyz/learn/jump-allocation-logic-and-eligibility), [support.opensea.io](https://support.opensea.io/en/articles/14324219-optional-fee-refund-faq) |
| Polymarket, MetaMask | their help pages say no token is planned or announced | [help.polymarket.com](https://help.polymarket.com/en/articles/13364250-does-polymarket-have-a-token), [support.metamask.com](https://support.metamask.com/trade/metamask-rewards/what-is-metamask-rewards/) |

Last days of airdrops, by the projects' own pages: Variational, register by January 7, 2027, 00:00 UTC; Jupiter staking rewards, claim by January 12, 14:00 UTC;
Grass Stage 2, claim by January 22; USD.AI Season 2, claim before January 31; Re Season 2, claim by February 10, 23:59 UTC. Sources and reminders:
[airdrops](https://cryptomarkets.cc/airdrops).

## Official Telegram channels of the exchanges, and what they leave out

An exchange's own channel often carries its new listings, and less often its delistings: from December 1 to 31, 2026 OKX, Bybit,
Gate, BingX and Bitrue published 91 delisting notices on their sites and not one of them in their channel. Each channel here has
Telegram's own mark or is linked on the exchange's own site. "Passed on" = a post links the notice or names its coin within a week.

| Exchange | Channel | Readers | Listings passed on | Delistings passed on |
|---|---|---|---|---|
| Binance | [@binance_announcements](https://t.me/binance_announcements) | 3,007,535 | 2 of 2 | 4 of 4 |
| Bitget | [@Bitget_Announcements](https://t.me/Bitget_Announcements) | 1,510,564 | 5 of 5 | 10 of 19 |
| OKX | [@OKXAnnouncements](https://t.me/OKXAnnouncements) | 774,681 | 2 of 12 | 0 of 5 |
| Gate | [@GateOfficialNews](https://t.me/GateOfficialNews) | 492,294 | 5 of 6 | 0 of 11 |
| Bybit | [@Bybit_Announcements](https://t.me/Bybit_Announcements) | 360,462 | 24 of 25 | 0 of 28 |
| BingX | [@BingXAnnouncement](https://t.me/BingXAnnouncement) | 190,285 | 0 of 17 | 0 of 32 |
| WazirX | [@wazirx](https://t.me/wazirx) | 93,495 | none published | 1 of 3 |
| KuCoin | [@Kucoin_News](https://t.me/Kucoin_News) | 81,601 | 9 of 10 | 11 of 12 |
| WhiteBIT | [@whitebit](https://t.me/whitebit) | 68,186 | none published | none published |
| Upbit | [@upbit_news](https://t.me/upbit_news) | 41,513 | 12 of 12 | 5 of 5 |
| MEXC | [@MEXC_OfficialAnnouncements](https://t.me/MEXC_OfficialAnnouncements) | 15,717 | 43 of 43 | 20 of 20 |
| Bithumb | [@BithumbExchange](https://t.me/BithumbExchange) | 9,112 | 9 of 9 | 6 of 6 |
| Bitrue | [@Bitrue_official](https://t.me/Bitrue_official) | 8,310 | 2 of 14 | 0 of 15 |
| Coins.ph | [@coinsph_announcements](https://t.me/coinsph_announcements) | 7,595 | none published | 0 of 1 |
| GOPAX | [@gopaxkr_official](https://t.me/gopaxkr_official) | 1,230 | none published | 0 of 1 |

How it was counted, in nine languages: [cryptomarkets.cc/alerts/telegram](https://cryptomarkets.cc/alerts/telegram).
This tool sends both kinds to your own channel through your own bot.

## Quickstart (30 seconds)

See what it would post, without sending anything:

```bash
FILTER_EVENTS=listing npx listing-alerts --dry-run --once --backfill 2
```

Real output of that command (2026-12-18):

```text
listing-alerts: filters: events=listing; to: stdout (dry run); data: open data (no key)
listing-alerts: first run: 81 announcements of the last 3 days marked as seen, the newest 2 matching sent now (backfill).
Crypto.com: New listing · Futures
Q3 2027 Futures are live in the Crypto.com Derivatives Exchange
https://cryptomarkets.cc/listings/a/cryptocom-20261218-dc3e105056
Source: https://crypto.com/exchange/announcements/list/6b24d54a59d1b25503eb4a7d
Published 2026-12-18 00:00 UTC · Data: CryptoMarkets (https://cryptomarkets.cc)

KuCoin: New listing · Spot
Assets: POWER
Power Protocol (POWER) Listed on KuCoin
https://cryptomarkets.cc/listings/a/kucoin-20261218-d5fb5ded30
Source: https://www.kucoin.com/announcement/en-power-protocol-power-listed-on-kucoin?lang=en_US
Published 2026-12-18 04:19 UTC · Data: CryptoMarkets (https://cryptomarkets.cc)

listing-alerts: 2 printed.
```

Then post for real, to a Telegram channel for example:

```bash
export TELEGRAM_BOT_TOKEN=123456:ABC...   # from @BotFather; add the bot to your channel as an admin
export TELEGRAM_CHAT_ID=@yourchannel      # or a numeric id such as -1001234567890
npx listing-alerts --backfill 1           # sends the newest one now, then every new one; Ctrl-C to stop
```

## Free crypto price alerts by e-mail, without an account

This program watches announcements, not prices. For a price there is a page that needs no installation:
[cryptomarkets.cc/alerts/price](https://cryptomarkets.cc/alerts/price).

| Question | Answer |
|---|---|
| What does it cost? | Nothing: no paid plan, no trial, no sign-up |
| Which coins? | More than 5,000, with prices from Binance, Bybit, Bitget, KuCoin, Gate, MEXC, OKX and Coinbase |
| Above or below? | Both: choose a price over or under the current one, or type your own |
| Where does the message come? | By e-mail (the address is confirmed once by a link) or as a notification in your browser |
| How often is the price read? | Every ten minutes, so it suits a level you wait for, not trading by the second |
| Does the alert end after it fires? | No: it comes again when the price crosses your mark once more, at most once a day, until you remove it |
| How many alerts? | Up to 100, together with the exchanges and coins you follow |

A link can fill in the coin and the price, for example
[PEPE at $0.0000045](https://cryptomarkets.cc/alerts/price?coin=PEPE&price=0.0000045); you open it and press the button yourself.

## The message

In Telegram (HTML), Discord (markdown, no link previews, no mentions) and Slack:

> **Bybit: New listing · TradFi**<br>
> Assets: KRE<br>
> Effective: 2026-12-17 11:00 UTC<br>
> [New listing: Listing of KREUSDT on Bybit TradFi Perpetual on Dec 17, 2026, 11:00AM UTC](https://cryptomarkets.cc/listings/a/bybit-20261217-1097230898)<br>
> Source: [announcements.bybit.com](https://announcements.bybit.com/en-US/article/new-listing-listing-of-kreusdt-on-bybit-tradfi-perpetual-on-dec-17-2026-11-00am-utc--artbbe3b612693d/)<br>
> Published 2026-12-17 09:30 UTC · [Data: CryptoMarkets](https://cryptomarkets.cc)

Exchange and event (with the market when the title names one, and "postponed or cancelled" or "Delist and relist" when it
says so), the assets, the effective time when the title states one, the announcement's page on CryptoMarkets, the
exchange's own page as the source, the publication time and the credit line.

## Configuration

Destinations and the key come from the environment only (or a `.env` file in the working directory; copy
[`.env.example`](.env.example)). Filters come from the environment or a JSON config file
([`config.example.json`](config.example.json), `--config file.json`). Flags win over the environment, the environment
over the file.

| Setting | Environment | Config file | Default |
|---|---|---|---|
| Telegram | `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` | (env only) | off |
| Discord | `DISCORD_WEBHOOK_URL` | (env only) | off |
| Slack | `SLACK_WEBHOOK_URL` | (env only) | off |
| Exchanges | `FILTER_EXCHANGES=binance,upbit` | `"exchanges": [...]` | all |
| Events: `listing`, `delisting`, `warning` | `FILTER_EVENTS` | `"events"` | all |
| Markets: `spot`, `futures`, `margin`, `convert`, `tradfi` | `FILTER_MARKETS` | `"markets"` | all |
| Tickers (any asset the title names) | `FILTER_TICKERS=BTC,ETH` | `"tickers"` | all |
| Seconds between polls (min 60) | `POLL_INTERVAL` or `--interval` | `"intervalSeconds"` | 120 (+-20 % jitter) |
| State file | `STATE_FILE` or `--state` | `"stateFile"` | `listing-alerts-state.json` |
| Days each poll asks for (1-30) | `WINDOW_DAYS` | `"windowDays"` | 3 |
| First run: send the newest N now | `BACKFILL` or `--backfill` | `"backfill"` | 0 |
| Pause between two messages (ms) | `SEND_DELAY_MS` | `"sendDelayMs"` | 1000 |
| Optional free API key | `CRYPTOMARKETS_API_KEY` | (env only) | none |

Exchange ids: `binance okx bybit bitget mexc kucoin upbit bithumb gate xt bingx cryptocom coinbase kraken robinhood
whitebit bitstamp
gopax bitunix coinspot-au wazirx bitfinex bitvavo`. A value that is not one of these (a typo such as `binanse`) stops the bot with the allowed values.
With a market filter, announcements whose title names no market are left out. Several destinations can be set at once.

Flags: `--once` (poll once and exit), `--dry-run` (print instead of send, write no state), `--config`, `--state`,
`--interval`, `--backfill`, `--help`, `--version`. Exit codes: 0 ok, 1 configuration or API error, 2 some messages could
not be delivered (`--once`).

**How it decides what to send.** The first run marks every announcement of the window as seen and sends nothing (or the
newest `--backfill N`), so you never get a flood of old news. After that, each poll sends what it has not seen and what
matches the filters, oldest first, and records it in the state file after each message. A message that no destination
accepted is retried at the next poll; one that reached some destinations but not all is logged and not repeated. Polls
send `If-None-Match`, so an unchanged answer is a 304 without a body. After errors, and when the API answers HTTP 429,
the bot backs off exponentially (up to 30 minutes) and never asks again before the `Retry-After` time; `--once` waits
out a `Retry-After` of up to a minute, otherwise it stops and leaves the retry to the next scheduled run. Each poll looks
at the last `WINDOW_DAYS` (3) days only: if the bot was stopped for longer than that, raise it once. Run one instance per
state file.

## Run modes

### 1. npx (or a global install)

```bash
npx listing-alerts                            # long-running, polls every ~2 minutes
npx listing-alerts --once                     # one poll, for cron
npm install -g listing-alerts && listing-alerts --config ./config.json
```

### 2. Docker

The image runs as the unprivileged `node` user and keeps its state in the `/data` volume.

```bash
docker build -t listing-alerts .
docker run -d --name listing-alerts --restart unless-stopped \
  --env-file .env -v listing-alerts:/data listing-alerts
docker logs -f listing-alerts
```

A config file instead of `FILTER_*` variables: add `-v "$PWD/config.json:/config.json:ro"` and append `--config /config.json`.

### 3. GitHub Actions (no server)

[`examples/github-actions/listing-alerts.yml`](examples/github-actions/listing-alerts.yml) runs `--once` every 30 minutes
in your copy of this repository and keeps the state file in the Actions cache (each run restores the newest state and
saves its own; if it is ever lost, the next run starts over without resending old announcements). Setup is in the file:
move it to `.github/workflows/`, add the secrets (`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, `DISCORD_WEBHOOK_URL` or
`SLACK_WEBHOOK_URL`) and the variable `LISTING_ALERTS_ENABLED=true`, then "Run workflow" with "dry run" ticked to check.
GitHub can start scheduled runs late and pauses the schedules of public repositories after 60 days without activity, so
use Docker or systemd when timing matters.

### 4. systemd

[`examples/systemd/listing-alerts.service`](examples/systemd/listing-alerts.service): a hardened unit with a throwaway
user (`DynamicUser`) and its state in `/var/lib/listing-alerts`; tokens in `/etc/listing-alerts.env` (mode 600).
Install steps are at the top of the file.

```bash
sudo systemctl enable --now listing-alerts && journalctl -u listing-alerts -f
```

## FAQ

**How fast are the alerts?** Not instant. Without a key the bot reads the open data, which is rebuilt regularly; a free
key ([make one](https://cryptomarkets.cc/developers#key), set `CRYPTOMARKETS_API_KEY`) returns fresher data. The polling
interval comes on top. This bot is for staying informed, not for trading races.

**Rate limits?** The API needs no sign-up and has no request limit to register for, but it is a free service: please
keep the default interval (about every 2 minutes; the bot never polls faster than every 60 seconds). The bot sends
conditional requests (ETag/304) and, when the API answers HTTP 429, waits for `Retry-After` and backs off. Telegram and
Discord limit how fast a bot may post: the bot pauses one second between messages and retries a 429 after the time the
platform asks for.

**Which exchanges?** The 17 ids above. Each item links the exchange's own announcement; the API documentation says how
announcements are read: https://cryptomarkets.cc/developers.

**An alert looks wrong.** Open its CryptoMarkets page (the first link) and report it with that link in an issue
("Data error").

**Is the data free for my channel or bot?** Yes, also commercially, on one condition: show the visible link credit
"Data: CryptoMarkets" linking to https://cryptomarkets.cc where you publish the data. Every message this bot sends
carries it; keep it if you change the format.

## One page for each question

The same data without this package: one address, no key, JSON. Each page has one request, a real answer and code in Python and JavaScript.

| You need | Page | Address |
|---|---|---|
| New listings on crypto exchanges | [Listings API](https://cryptomarkets.cc/developers/listings-api) | `GET /v1/listings?event=listing` |
| Delistings and warnings | [Delistings API](https://cryptomarkets.cc/developers/delistings-api) | `GET /v1/listings?event=delisting` |
| Which exchanges list a coin, with all pairs | [Trading pairs API](https://cryptomarkets.cc/developers/trading-pairs-api) | `GET /v1/markets/<ticker>` |
| Suspended deposits and withdrawals | [Wallet status API](https://cryptomarkets.cc/developers/wallet-status-api) | `GET /v1/notices/wallets/now` |
| New perpetual futures markets | [Perpetuals API](https://cryptomarkets.cc/developers/perpetuals-api) | `GET /v1/perps` |
| Maker and taker fees of 31 exchanges | [Fees API](https://cryptomarkets.cc/developers/fees-api) | `GET /v1/fees` |
| The kimchi premium, now and by day since 2017 | [Kimchi premium API](https://cryptomarkets.cc/developers/kimchi-premium-api) | `GET /v1/kimchi` |
| The same data for Claude, Cursor and other agents | [MCP server](https://cryptomarkets.cc/developers/mcp-server) | `https://cryptomarkets.cc/mcp` |

## Terms and credit

The data comes from the [CryptoMarkets API](https://cryptomarkets.cc/developers) (`/v1/listings`,
[OpenAPI](https://cryptomarkets.cc/openapi.json)). Free to use, no key, on one condition: where you publish the data,
show the visible link credit "Data: CryptoMarkets" linking to https://cryptomarkets.cc. The announcements belong to the
exchanges; every message links the original. This project is not affiliated with any exchange.

## Development

```bash
npm install
npm test        # node:test, offline, with a recorded real API answer in test/fixtures
node build/src/cli.js --dry-run --once --backfill 3   # against the live API
```

## Ready-made tables

Open data that rebuilds itself on GitHub, as Markdown and CSV, no key and no install:

| Table | Rebuilt |
|---|---|
| [crypto-delistings](https://github.com/cryptomarkets-cc/crypto-delistings): which coins exchanges are removing, and when | every 6 hours |
| [crypto-new-listings](https://github.com/cryptomarkets-cc/crypto-new-listings): which coins exchanges are listing | every 6 hours |
| [crypto-withdrawals-suspended](https://github.com/cryptomarkets-cc/crypto-withdrawals-suspended): coins closed for deposit or withdrawal right now | every 2 hours |
| [tokenized-stocks-list](https://github.com/cryptomarkets-cc/tokenized-stocks-list): which exchange trades which stock token | twice a day |
| [binance-launchpool-history](https://github.com/cryptomarkets-cc/binance-launchpool-history): every Launchpool, HODLer Airdrops, Megadrop and Launchpad project and its price since | daily |
| [kimchi-premium-history](https://github.com/cryptomarkets-cc/kimchi-premium-history): bitcoin's premium in Korea for every day since 2017 | daily |
| [price-after-listing](https://github.com/cryptomarkets-cc/price-after-listing): what the price did after 832 listings and delistings | fixed |

## Related

- [crypto-listings-api](https://github.com/cryptomarkets-cc/crypto-listings-api): API and MCP documentation
- [cryptomarkets-mcp](https://github.com/cryptomarkets-cc/cryptomarkets-mcp): the same data as tools for AI assistants (MCP)
- [cryptomarkets-py](https://github.com/cryptomarkets-cc/cryptomarkets-py): Python client and CLI

## License

MIT, see [LICENSE](LICENSE). Contact: contact@cryptomarkets.cc
