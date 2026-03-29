# Docker Compose — Solarsys

Monorepo layout:

| Path | Service in Compose | Role |
|------|-------------------|------|
| `eclipse/` | `api` | Rails 8 API (**Eclipse** — what is behind the sun) |
| `solardraw/` | `web` (optional profile) | Vite + React + TypeScript SPA (**Solardraw**) |
| (image `postgres:16-alpine`) | `postgres` | PostgreSQL with persistent volume |

Compose file: [`docker-compose.yml`](../docker-compose.yml) at the repository root.

---

## Prerequisites

- [Docker Engine](https://docs.docker.com/engine/) and [Docker Compose V2](https://docs.docker.com/compose/) (`docker compose`, not only legacy `docker-compose`).
- A root **`.env`** file for variable substitution (Compose reads it automatically). **Do not commit `.env`.**

### First-time `.env` setup

1. Copy the template:

   ```bash
   cp .env.example .env
   ```

2. Set **`RAILS_MASTER_KEY`** — the API image **does not** copy `eclipse/config/master.key` (see `eclipse/.dockerignore`). Rails needs the key at boot when encrypted credentials are used.

   ```bash
   # From the repo root (adjust path if needed)
   echo "RAILS_MASTER_KEY=$(cat eclipse/config/master.key)" >> .env
   ```

   If `eclipse/config/master.key` does not exist yet, generate the app first (e.g. `rails new` already created one) or run `bin/rails secret` and set `RAILS_MASTER_KEY` to that value **once**, then run `EDITOR=cat bin/rails credentials:edit` as needed.

3. Edit `.env` for optional keys (`VITE_SATELLITE_TILE_TEMPLATE`, `VITE_GEOCODING_API_KEY`, etc.).

4. **Hybrid map (Epic 1b):** put **`GOOGLE_MAPS_API_KEY`** in the same root `.env`. Compose passes it into the **`api`** container (`docker-compose.yml` → `api.environment`). If the key exists only in a file Rails never reads, or only on the host without passing through Compose, you will see `GOOGLE_MAPS_API_KEY is not configured on the server`. After editing `.env`, recreate the API container: `docker compose up -d --build api`.

   For the **`web`** service, **`VITE_GOOGLE_TILES_KEY`** defaults to **`GOOGLE_MAPS_API_KEY`** when unset, so tile `?key=` matches the session minted by Rails. Set `VITE_GOOGLE_TILES_KEY` explicitly only when you intentionally use a different key (advanced). After changing either variable, rebuild the web image: `docker compose --profile web up -d --build web`.

---

## Host ports

| Port | Variable | Service | Notes |
|------|----------|---------|--------|
| **5432** | `POSTGRES_PORT` | `postgres` | Default PostgreSQL. Change if you already use 5432 on the host. |
| **3000** | `API_PORT` | `api` | Rails + Puma (`http://localhost:3000`). |
| **5173** | `WEB_PORT` | `web` | Vite dev server (`http://localhost:5173`). |

---

## Database URL

Inside Compose, the API uses:

```text
postgresql://<POSTGRES_USER>:<POSTGRES_PASSWORD>@postgres:5432/<POSTGRES_DB>
```

`docker-compose.yml` sets this as **`DATABASE_URL`** for the `api` service (hostname **`postgres`** is the Docker service name).

From **your host** (e.g. Rails or `psql` outside Docker), use:

```text
postgresql://<POSTGRES_USER>:<POSTGRES_PASSWORD>@localhost:<POSTGRES_PORT>/<POSTGRES_DB>
```

Defaults match [`.env.example`](../.env.example): user `solarsys`, password `solarsys`, database `solarsys_development`.

---

## Database and migrations

On **first API boot**, [`eclipse/bin/docker-entrypoint`](../eclipse/bin/docker-entrypoint) runs `rails db:prepare` before `rails server`, which creates the database (if needed) and applies pending migrations.

**Run new migrations** (Compose, from repo root):

```bash
docker compose run --rm api bin/rails db:migrate
```

Other tasks use the same pattern, e.g. `db:rollback`, `db:seed`.

**Run migrations with Rails on the host** (Postgres reachable on `localhost`):

```bash
export DATABASE_URL=postgresql://solarsys:solarsys@localhost:5432/solarsys_development
cd eclipse && bin/rails db:migrate
```

Migrations live in [`eclipse/db/migrate/`](../eclipse/db/migrate/).

### API code changes (routes, controllers, models)

The **`api`** service bind-mounts [`eclipse/`](../eclipse/) into the container (`docker-compose.yml` → `volumes: ./eclipse:/rails`). Edit files on the host and **restart the API process** so Rails reloads:

```bash
docker compose restart api
```

If you **removed** the mount or use an image built without the latest `eclipse/`, rebuild: `docker compose up -d --build api`.

---

## Commands

### Postgres + API only (default)

```bash
docker compose up --build
```

Or detached:

```bash
docker compose up --build -d
```

### Include the Vite app (`web`)

The `web` service uses the Compose **`web`** [profile](https://docs.docker.com/compose/how-tos/profiles/):

```bash
docker compose --profile web up --build
```

### Legacy Compose v1 binary

If your installation only provides `docker-compose`:

```bash
docker-compose up --build
docker-compose --profile web up --build
```

### Stop and remove containers

```bash
docker compose --profile web down
```

Data in the named volume **`postgres_data`** survives `down` unless you add `-v`.

---

## Health checks

- **API (JSON):** `GET http://localhost:3000/api/health` → **200** with body like `{ "status": "ok" }`. Used by the **`api`** service Docker `healthcheck`.
- **API (HTML):** `GET http://localhost:3000/up` → **200** via Rails’ built-in health controller (load balancers, probes).
- **Postgres:** Compose `healthcheck` uses `pg_isready`; the `api` service waits for **healthy** Postgres before starting.

---

## CORS

The API allows origins listed in **`CORS_ORIGINS`** (comma-separated). Default in Compose: `http://localhost:5173` for Solardraw. In **production**, if `CORS_ORIGINS` is empty, **Rack::Cors is not enabled** (no accidental open CORS).

Configured in `eclipse/config/initializers/cors.rb` via **`rack-cors`**.

---

## Environment variables (summary)

See [`.env.example`](../.env.example) for the full list. Important ones:

| Variable | Used by | Purpose |
|----------|---------|---------|
| `POSTGRES_*` | `postgres`, interpolated into `DATABASE_URL` for `api` | DB identity and host port mapping |
| `RAILS_MASTER_KEY` | `api` | Rails credentials / boot |
| `CORS_ORIGINS` | `api` | Browser origins allowed to call the API |
| `VITE_API_BASE_URL` | `web` (Vite) | API base URL **as seen by the browser** |
| `VITE_SATELLITE_TILE_TEMPLATE` | `web` | Optional MapLibre raster `{z}/{x}/{y}` template (satellite) |
| `VITE_MAP_ATTRIBUTION` | `web` | Attribution when using satellite tiles (provider ToS); see [`solardraw/README.md`](../solardraw/README.md) |
| `VITE_GEOCODING_API_KEY` | `web` | Optional client-side geocoding (prefer server-side in production) |

---

## Implementation notes

- **`eclipse/Dockerfile.dev`** — development image: `bundle install`, `bin/docker-entrypoint` runs `db:prepare` before `rails server`.
- **`solardraw/Dockerfile.dev`** — `npm ci`, `npm run dev` with `--host 0.0.0.0` for container networking. SPA stack: Vite, React, TypeScript, Tailwind v4 (`@tailwindcss/vite`), MapLibre, React DnD, Three.js, Turf — see [`solardraw/README.md`](../solardraw/README.md).
- Production-style build for Eclipse remains the stock **`eclipse/Dockerfile`** (Kamal / Thruster); root Compose targets **local development**.

---

## Revision

| Date | Change |
|------|--------|
| 2026-03-28 | Initial Compose docs for Phase 0.1 |
| 2026-03-28 | Database/migrations section; API `/api/health` + `api` healthcheck; CORS production note |
| 2026-03-28 | Solardraw stack note (Tailwind, MapLibre, DnD, Three, Turf) |
| 2026-03-28 | `VITE_MAP_ATTRIBUTION` in env summary for `web` |
