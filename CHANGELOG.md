# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
versions follow [Semantic Versioning](https://semver.org/).

## [0.1.2] - 2026-12-23

- Six more exchanges for `FILTER_EXCHANGES`: Bitvavo, Bitfinex, Bitunix, CoinSpot, WazirX and GOPAX.

## [0.1.1] - 2026-12-19

### Changed

- Releases are published from GitHub Actions with npm trusted publishing: no npm token is stored, and each
  release carries npm provenance. No change to the code.

## [0.1.0] - 2026-12-18

### Added

- Posts new listing, delisting and warning announcements from the CryptoMarkets API to Telegram, Discord and Slack.
- Filters by exchange, event, market and ticker (environment or JSON config file).
- State file with de-duplication, written after each delivered message; first run marks the window as seen
  (`--backfill N` sends the newest N).
- Conditional requests (ETag/304), polling interval with jitter (default 120 s, at least 60 s), exponential backoff
  that honours HTTP 429 and `Retry-After`.
- `--once` for cron, `--dry-run` to print instead of send.
- Dockerfile (non-root), GitHub Actions workflow with the state in the Actions cache, systemd unit.
