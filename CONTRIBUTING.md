# Contributing

Thanks for your interest in Solarsys.

## Before you start

1. Read the root [README](README.md) and, for your area of change, [eclipse/README.md](eclipse/README.md) and/or [solardraw/README.md](solardraw/README.md).
2. Copy `.env.example` to `.env` and configure only **local** secrets (never commit `.env` or `eclipse/config/master.key`).
3. For Docker-based development, follow [docs/docker.md](docs/docker.md).

## Development workflow

- **Rails API** (`eclipse/`): Ruby on Rails 8 API mode, PostgreSQL. Run tests with `bin/rails test` (or your usual RSpec/Minitest flow once configured).
- **Frontend** (`solardraw/`): Vite + React + MapLibre. Use `npm install` and `npm run dev` inside `solardraw/`, or the `web` service in Docker Compose.

Keep changes focused: one logical change per pull request when possible.

## Code style

- Match existing formatting and naming in the files you touch.
- Run linters available in the subproject (`npm run lint` in `solardraw/`, RuboCop in `eclipse/` if configured).

## Pull requests

- Describe **what** changed and **why**.
- Link related issues or tasks when applicable.
- Note any new environment variables and update `.env.example` if you add required configuration.

## Security

See [SECURITY.md](SECURITY.md) for how to report vulnerabilities.
