# Security policy

## Supported versions

This is an early-stage project. Security fixes are applied on the default branch (`main` or equivalent) as they are discovered. There are no long-term release branches yet.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for undisclosed security problems.

Instead, contact the maintainers privately (for example via GitHub Security Advisories for the repository, if enabled, or the email listed on the maintainer’s profile). Include:

- A short description of the issue and its impact
- Steps to reproduce or a proof of concept, if possible
- Any suggested fix, if you have one

We aim to acknowledge reports within a few business days.

## Secrets and configuration

- Never commit real API keys, database passwords, or `eclipse/config/master.key`.
- Copy [`.env.example`](.env.example) to `.env` at the repo root and fill in values locally; `.env` is gitignored.
- For Rails encrypted credentials, use `RAILS_MASTER_KEY` from your local `master.key` only in private configuration (never in the repo).
- If you accidentally push a secret, revoke or rotate it in the provider (Google Cloud, MapTiler, etc.) immediately, then remove it from git history if it was committed.

## Hybrid map keys (Google Map Tiles)

The app can use Google Map Tiles API with a key that appears in browser tile URLs. Restrict keys in Google Cloud (HTTP referrers, enabled APIs) and treat keys as sensitive. See [`docs/hybrid-tiles.md`](docs/hybrid-tiles.md).
