# Eclipse — Solarsys API

Rails **API-only** app (JSON). Codename **Eclipse** (“what is behind the sun”). Consumed by **Solardraw** (`../solardraw/`).

## Stack

| Piece | Version / notes |
|-------|-----------------|
| Ruby | See [`.ruby-version`](.ruby-version) (e.g. 3.4.9) |
| Rails | `~> 8.1.3` in [`Gemfile`](Gemfile) |
| Database | PostgreSQL (`pg` gem) |
| Server | Puma |

## Run with Docker (recommended)

From the **repository root**, see **[`docs/docker.md`](../docs/docker.md)**:

```bash
cp .env.example .env
# Set RAILS_MASTER_KEY — see docs/docker.md
docker compose up --build
```

- API: `http://localhost:3000`
- Health: `GET /up` (HTML), `GET /api/health` (JSON)

## Environment variables

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes (or `config/database.yml`) | Set automatically in Compose; on the host, use `localhost` and port from `.env.example`. |
| `RAILS_MASTER_KEY` | Yes in Docker | **`config/master.key` is not copied into dev images** (`.dockerignore`). Set in root `.env` for Compose. Never commit `config/master.key`. |
| `CORS_ORIGINS` | Recommended | Comma-separated browser origins (e.g. `http://localhost:5173`, production SPA URL). **Production:** if unset or empty, Rack::Cors is **not** loaded — fail closed. **Development:** defaults to `http://localhost:5173` when unset. |
| `RAILS_ENV` | Optional | `development` in Compose. |

## Credentials

- **`config/master.key`** — unlocks `config/credentials.yml.enc`. Gitignored.
- **`RAILS_MASTER_KEY`** — same value, for environments where the key file is absent (e.g. containers).

## Database and migrations

First boot via Compose runs `db:prepare` (see `bin/docker-entrypoint`).

```bash
# From repo root — apply migrations
docker compose run --rm api bin/rails db:migrate
```

Host (Postgres on `localhost`):

```bash
export DATABASE_URL=postgresql://solarsys:solarsys@localhost:5432/solarsys_development
cd eclipse && bin/rails db:migrate
```

Migrations: [`db/migrate/`](db/migrate/).

## Production image

The generator’s **[`Dockerfile`](Dockerfile)** targets Kamal / Thruster-style deploys. Local development uses **[`Dockerfile.dev`](Dockerfile.dev)** from the root `docker-compose.yml`.

## CORS details

See [`config/initializers/cors.rb`](config/initializers/cors.rb). Set **`CORS_ORIGINS`** in root `.env` for both development (Vite) and production (real HTTPS origin) as a comma-separated list.
