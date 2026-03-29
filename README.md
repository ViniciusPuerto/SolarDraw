# Solarsys

Map-based **solar panel layout** prototype: draw site polygons on a satellite map, browse a **panel catalog** from the Rails API, and place panels with **collision** and **inside-polygon** checks. Built for learning and iteration toward cost and production estimates.

## Repository layout

| Path | Role |
|------|------|
| [`eclipse/`](eclipse/) | Ruby on Rails 8 **API** (PostgreSQL, CORS, catalog, optional Google Map Tiles session) |
| [`solardraw/`](solardraw/) | **React** SPA (Vite, MapLibre, drag-and-drop placement) |
| [`docs/`](docs/) | Architecture, Docker, hybrid tiles, user stories — start with [docs/README.md](docs/README.md) |
| [`docker-compose.yml`](docker-compose.yml) | Postgres + API (+ optional `web` profile for the Vite app) |

## Quick start (Docker)

1. Clone the repo.
2. Copy environment template: `cp .env.example .env`
3. Add `RAILS_MASTER_KEY` to `.env` (value from your local `eclipse/config/master.key` — that file is **never** committed). See [docs/docker.md](docs/docker.md).
4. Start API and database: `docker compose up -d postgres api`
5. Prepare DB (first time): `docker compose exec api bin/rails db:prepare`
6. Optional — run the SPA in Docker: `docker compose --profile web up -d --build web`  
   Or run Vite on the host: `cd solardraw && npm install && npm run dev`

Default URLs: API `http://localhost:3000`, Vite `http://localhost:5173` (see `.env.example` for ports).

## Configuration and secrets

- **All secrets stay local:** use root `.env` (gitignored) and Rails `master.key` (gitignored). Template: [`.env.example`](.env.example).
- **Google hybrid tiles** (optional): set `GOOGLE_MAPS_API_KEY` and read [docs/hybrid-tiles.md](docs/hybrid-tiles.md) for restrictions and flow.
- **Do not** commit API keys, production passwords, or credential key files.

## API sketch

- `GET /api/solar_panels` — panel catalog  
- `POST /api/google_tiles/session` — Google Map Tiles session (when `GOOGLE_MAPS_API_KEY` is set)

Details: [eclipse/README.md](eclipse/README.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
