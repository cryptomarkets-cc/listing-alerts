# Contributing

Issues and pull requests are welcome.

- `npm install` and `npm test` before you open a pull request. Tests run offline against the recorded API answer in
  `test/fixtures/`; a change of the message format needs its expected text updated in `test/format.test.ts`.
- Keep it dependency-free at runtime (Node.js 20+ built-ins only).
- Every message must keep the CryptoMarkets page link first, the exchange's link second and the "Data: CryptoMarkets"
  credit (the terms of the data).
- Do not name forks or bots after an exchange: exchange names are trademarks, and Telegram's bot rules forbid
  impersonation.
- Wrong or missing data (an announcement, an exchange) is best reported with the item's CryptoMarkets page link.

By contributing you agree that your contribution is licensed under the MIT License of this repository.
