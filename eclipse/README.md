# Eclipse — Solarsys API

Rails **API-only** app (JSON). Codename **Eclipse** (“what is behind the sun”). Consumed by **Solardraw** (`../solardraw/`).

## Stack

| Piece | Version / notes |
|-------|-----------------|
| Ruby | See [`.ruby-version`](.ruby-version) (e.g. 3.4.9) |
| Rails | `~> 8.1.3` in [`Gemfile`](Gemfile) |
| Database | PostgreSQL (`pg` gem) |
| Server | Puma |

Rails does **not** load the **repository root** `.env` by itself. **`GOOGLE_MAPS_API_KEY`** (and other secrets) reach the app by either:

- **Docker Compose** — define them in the root `.env`; `docker-compose.yml` maps `GOOGLE_MAPS_API_KEY` into the `api` service, or  
- **Host shell** — `export GOOGLE_MAPS_API_KEY=...` before `bin/rails server`, or  
- **`eclipse/.env`** — only if you add something like `dotenv-rails` to load it (not in this repo by default).

## Run with Docker (recommended)

From the **repository root**, see **[`docs/docker.md`](../docs/docker.md)**:

```bash
cp .env.example .env
# Set RAILS_MASTER_KEY — see docs/docker.md
docker compose up --build
```

- API: `http://localhost:3000`
- Health: `GET /up` (HTML), `GET /api/health` (JSON)
- Solar panel catalog: `GET /api/solar_panels` — JSON `{ "solar_panels": [...] }`. Run `bin/rails db:migrate db:seed` for demo rows (`SolarPanel` model).
- Google Map Tiles session (Solardraw hybrid basemap): `POST /api/google_tiles/session` — returns a JSON session for 2D satellite tiles when **`GOOGLE_MAPS_API_KEY`** is set. See [`docs/hybrid-tiles.md`](../docs/hybrid-tiles.md).

## Environment variables

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes (or `config/database.yml`) | Set automatically in Compose; on the host, use `localhost` and port from `.env.example`. |
| `RAILS_MASTER_KEY` | Yes in Docker | **`config/master.key` is not copied into dev images** (`.dockerignore`). Set in root `.env` for Compose. Never commit `config/master.key`. |
| `CORS_ORIGINS` | Recommended | Comma-separated browser origins (e.g. `http://localhost:5173`, production SPA URL). **Production:** if unset or empty, Rack::Cors is **not** loaded — fail closed. **Development:** defaults to `http://localhost:5173` when unset. |
| `RAILS_ENV` | Optional | `development` in Compose. |
| `GOOGLE_MAPS_API_KEY` | For hybrid map | Server-side key for **Map Tiles API** `createSession` (never commit). Used by `POST /api/google_tiles/session`. |
| `GOOGLE_TILES_SESSION_LANGUAGE` | Optional | Default `en-US`. Passed to Google `createSession`. |
| `GOOGLE_TILES_SESSION_REGION` | Optional | Default `US` (CLDR region code). Use e.g. `BR` for Brazil-focused sessions. |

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
