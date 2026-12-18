# Security

Please report a vulnerability privately by e-mail to **contact@cryptomarkets.cc**, not in a public issue.
Include what is affected, how to reproduce it and the version. You will get an answer within a few days.

The bot handles secrets: a Telegram bot token, webhook URLs and an optional API key. It reads them from the environment
(or a `.env` file) only, refuses them in the config file, and never writes them to its log or state file. Keep `.env`
out of version control (it is in `.gitignore`); in GitHub Actions store them as repository secrets.

Only the latest release is supported.
