# User stories, tasks, and definition of done — Solarsys MVP

This document refines the [README](../README.md) technical tasks using the locked frontend stack in [frontend-libraries](./frontend-libraries.md): **React**, **MapLibre GL JS**, **Three.js** (via MapLibre custom layers), **React DnD**, **Tailwind CSS**, plus **Rails API**, **PostgreSQL**, and **Docker**.

---

## How to read this document

- **Epics** map to README sections **1–7**, plus **Epic 8** for 3D / isometric work from the libraries doc.
- Under each epic: **user story**, **implementation tasks** (frontend / backend / infra), and **definition of done (DoD)**.
- **Environment & configuration** is **Phase 0** and should be done before feature epics.

---

## Phase 0 — Environment creation and configuration

### Goals

One reproducible way to run **Postgres**, **Rails API**, and **React** (local or containerized), with documented secrets and CORS.

### Tasks

**0.1 Repository and Docker** — **done** (see [docker.md](./docker.md))

- Add a **Docker Compose** (or equivalent) service graph: `postgres` (persistent volume), `api` (Rails), optional `web` (React dev server or build + static server).
- Document **host ports**, **database URL**, and how to run `docker compose up` (or `docker-compose up`).
- Add `.env.example` at repo root (and/or per app) listing: `DATABASE_URL`, `RAILS_MASTER_KEY` / credentials note, `VITE_*` or `REACT_APP_*` variables for **tile URL template** (if not hardcoded), **geocoding** key if used, **API base URL** for the SPA.

**Delivered artifacts:** root [`docker-compose.yml`](../docker-compose.yml), [`.env.example`](../.env.example), [`.gitignore`](../.gitignore), [`eclipse/Dockerfile.dev`](../eclipse/Dockerfile.dev), [`solardraw/Dockerfile.dev`](../solardraw/Dockerfile.dev), [`solardraw/.dockerignore`](../solardraw/.dockerignore). API code lives under **`eclipse/`**; SPA under **`solardraw/`**.

**0.2 Rails API application** — **done** (see [`eclipse/README.md`](../eclipse/README.md), [`docs/docker.md`](./docker.md))

- Generate **Rails API-only** app (JSON), Ruby and Rails versions pinned in `Gemfile` / `.ruby-version`.
- Configure **PostgreSQL** adapter; run migrations path documented.
- Enable **CORS** for the React origin (development and production origins).
- Health route e.g. `GET /up` or `GET /api/health` for compose healthchecks.

**Delivered:** [`eclipse/db/migrate/.keep`](../eclipse/db/migrate/.keep), [`GET /api/health`](../eclipse/config/routes.rb) (JSON), **`api` Compose healthcheck**, production **fail-closed CORS** when `CORS_ORIGINS` empty, `.env.example` multi-origin comment, docs updates.

**0.3 React application** — **done** (see [`solardraw/README.md`](../solardraw/README.md))

- Scaffold with **Vite + React + TypeScript** (recommended) or CRA; document choice in README.
- Install and configure **Tailwind CSS** (PostCSS pipeline, `tailwind.config`, `content` paths).
- Install **MapLibre GL JS**; import its CSS; note **Content-Security-Policy** if applicable for worker/blob.
- Install **Three.js** (for later custom layer; may be unused until Epic 8).
- Install **React DnD** + **HTML5 backend** (add **touch backend** if mobile is in scope).
- Install **@turf/turf** for polygon / placement geometry.

**Delivered:** Tailwind v4 via `@tailwindcss/vite`, MapLibre map shell + CSS, `AppDndProvider` (HTML5 / touch backends), Three + `@types/three`, `@turf/turf` + `src/lib/geo.ts`, demo drag/drop UI, CSP notes in `solardraw/README.md`.

**0.4 Map tiles and attribution** — **done** (see [`solardraw/README.md`](../solardraw/README.md), [`solardraw/src/config/mapTiles.ts`](../solardraw/src/config/mapTiles.ts))

- Choose a **satellite raster tile** provider; store URL template and **required attribution** string in config.
- Render attribution on the map UI (MapLibre `AttributionControl` and/or visible footer per provider ToS).

**Delivered:** `VITE_MAP_ATTRIBUTION` + [`getRasterMapConfig`](../solardraw/src/config/mapTiles.ts); MapTiler documented as default satellite provider; OSM fallback; footer + source attribution aligned.

**0.5 Elevation (optional for MVP, config-ready)**

- If using a public elevation API: add base URL and usage limits to `.env.example`; no hardcoded secrets.
- If deferring: document “elevation deferred” and keep a stub service module in the frontend for later.

### Definition of done — Phase 0

- [x] **0.1** A new developer can copy `.env.example` → `.env`, add `RAILS_MASTER_KEY` (see [docker.md](./docker.md)), and start **Postgres + API** with `docker compose up --build`; optional **frontend** with `docker compose --profile web up --build`.
- [x] React app (**Solardraw**) loads a **Tailwind**-styled shell with **MapLibre** map and **React DnD** demo ([`solardraw/README.md`](../solardraw/README.md)).
- [x] Rails responds with **200** on `GET /up` and **`GET /api/health`**; connects to Postgres (`db:prepare` on API boot); migrations documented ([`docs/docker.md`](./docker.md), [`eclipse/README.md`](../eclipse/README.md)).
- [x] CORS allows configured SPA origins (`CORS_ORIGINS`, comma-separated; dev default `http://localhost:5173`); production empty → no Rack::Cors (`eclipse/config/initializers/cors.rb`).
- [x] Map-related `VITE_*` vars in `.env.example` include **tile template** and **`VITE_MAP_ATTRIBUTION`**; attribution shown via MapLibre control **and** visible footer ([Phase 0.4](../solardraw/README.md#map-tiles-and-attribution-phase-04)). **Secrets:** root `.env` and `eclipse/config/master.key` gitignored.

---

## Epic 1 — Map selection and navigation

**User story:** As a user, I want to see a **satellite** map of the world, pan and zoom, and jump to **my location** or a **searched place** so I can find my site.

### Frontend tasks

1. **Map container** — Full-bleed (or main column) `div` with stable `ref`; initialize **MapLibre** `Map` with style JSON or programmatic style: `raster` source (satellite template from env), default center/zoom.
2. **Navigation** — Enable scroll zoom, drag pan; optional **NavigationControl** (zoom buttons) styled or positioned via Tailwind wrapper.
3. **Geolocation** — Button “My location”: `navigator.geolocation` → `flyTo` / `easeTo` user coords; handle **permission denied**, **timeout**, and **unsupported** with user-visible messages (Tailwind).
4. **Search (place name)** — MVP options: (a) simple text field + **geocoding HTTP API** (Nominatim / MapTiler Geocoding / other) with ToS respected, or (b) defer search and document as Phase 1b. On success, fly to bbox or center.
5. **Resize** — Call `map.resize()` on window/layout resize if the map container size changes (e.g. sidebar toggle).

### Backend tasks

- None required for tiles (third-party). If geocoding is **not** proxied through Rails, document rate limits and keys in frontend only; optional **Rails proxy endpoint** later to hide keys and cache.

### Definition of done — Epic 1

- [ ] Satellite basemap loads with **correct attribution** visible.
- [ ] User can **pan** and **zoom** smoothly on desktop.
- [ ] “My location” either centers the map or shows a clear **error** state.
- [ ] If search is in scope: user can enter a query and map **flies** to result; empty/error states handled.
- [ ] No console errors on normal navigation; map survives React strict-mode double mount (cleanup `map.remove()` in effect teardown).

---

## Epic 2 — Area selection (polygon)

**User story:** As a user, I want to **draw**, **edit**, and **move** a polygon on the map so the **install area** is clearly marked and stored for placement rules.

### Frontend tasks

1. **Drawing UX** — Integrate a drawing library compatible with MapLibre (e.g. **Mapbox GL Draw** fork for MapLibre, or **maplibre-gl-draw**-style solution) **or** custom draw mode; modes: draw polygon, edit vertices, drag feature.
2. **Single polygon MVP** — Enforce **one** active site polygon (replace or clear previous) unless product asks multi-area later.
3. **Visual feedback** — Fill + outline layer from GeoJSON source; distinct color from basemap; optional label “Selected area”.
4. **State** — Persist polygon as **GeoJSON Polygon** (or `Feature`) in React state; sync map source when state updates from code.
5. **Validation** — Reject self-intersecting or too-small polygons if trivial to detect; else document limitation.

### Backend tasks

- None for MVP.

### Definition of done — Epic 2

- [ ] User can create a **closed polygon** on the map.
- [ ] User can **move** and **reshape** the polygon (vertices) per chosen draw tool.
- [ ] Selected area is **visually distinct** from the rest of the map.
- [ ] React state holds a **single source of truth** GeoJSON polygon usable by Epic 4 (Turf `booleanPointInPolygon`).

---

## Epic 3 — Solar panel catalog

**User story:** As a user, I want to browse **real panel models** (name, dimensions, price, power) from the API in a **side menu** with loading and errors.

### Frontend tasks

1. **API client** — `GET {API_BASE}/api/solar-panels` with typed response; centralize base URL from env.
2. **Side menu** — Tailwind layout: scrollable list of **cards** (name, dimensions, price, power); responsive (collapsible / drawer on small screens).
3. **States** — **Loading** skeleton or spinner; **empty** catalog message; **error** with retry button.
4. **Search / filter (optional)** — Client-side filter by name or query param if backend supports it.

### Backend tasks

1. **Model** — `SolarPanel` (or equivalent): `name`, `width_mm`, `height_mm` (or `dimensions` text), `price_cents` / `price`, `power_watts`, timestamps; optional `sku`, `manufacturer`.
2. **Endpoint** — `GET /api/solar-panels` returns JSON array; **JSON shape documented** (OpenAPI comment or `docs/api.md` snippet).
3. **Seed data** — `db/seeds.rb` or migration with a few real-world-style rows for demo.
4. **Optional** — Query params `?q=` for simple search.

### Definition of done — Epic 3

- [ ] Rails returns **200** with **non-empty** list after seed/migrate.
- [ ] SPA displays all fields required by README; **loading** and **error** paths verified (e.g. stop API → error UI).
- [ ] Side menu is usable with **keyboard** where reasonable (focusable retry, scroll).

---

## Epic 4 — Panel placement and arrangement

**User story:** As a user, I want to **drag** a panel from the catalog onto the map, **position** and **rotate** it inside the polygon, without **overlaps** or **out-of-area** drops.

### Frontend tasks

1. **React DnD** — `useDrag` on catalog cards; `useDrop` on map wrapper or transparent overlay **or** drop sets “pending placement” at map center — choose one flow and document it.
2. **Map coordinates** — On drop (or click-to-place after drag preview), convert screen point to **lng/lat** (`map.unproject`); create **placement record**: `{ id, solarPanelId, lng, lat, rotationDeg, footprint }`.
3. **Footprint** — Derive ground footprint from panel dimensions + rotation (simple rectangle in meters → GeoJSON polygon in local projection or approximate degree offset for MVP with documented accuracy limit).
4. **Turf rules** — **Inside polygon**: centroid or all corners inside site polygon (`booleanPointInPolygon` / `booleanWithin` as appropriate). **Collision**: pairwise overlap test on footprints (e.g. `booleanOverlap` on buffered polygons).
5. **Map layers** — GeoJSON source for placed panels (symbols, fill, or custom markers); **selection** to rotate/delete; keyboard optional.
6. **State** — Array of placements in React; derived layer from state.

### Backend tasks

- None for MVP (client-only).

### Definition of done — Epic 4

- [ ] User can place a panel **only** when drop position is **inside** the site polygon (or snap rejected with toast/message).
- [ ] **Overlapping** placement is rejected or auto-adjusted — behavior documented and tested manually.
- [ ] User can **change rotation** and **move** an existing placement; map and state stay in sync.
- [ ] Placements persist for the session (React state); refresh clears unless persistence is added later.

---

## Epic 5 — Cost and estimation

**User story:** As a user, I want **live totals** for **cost** and **power** based on placed panels, shown in a **summary** area.

### Frontend tasks

1. **Derive totals** — `sum(price * count)` and `sum(power_watts)` from placements joined with catalog by `solarPanelId`.
2. **Summary UI** — Tailwind **summary strip** or card: total cost (formatted currency), total kW or W, panel count.
3. **Updates** — Recompute on any placement add/remove/move/rotate that changes count or panel type.

### Backend tasks (optional)

1. **`POST /api/estimate`** — Body: `{ placements: [{ solar_panel_id, lng, lat, rotation_deg }] }`; response: `{ total_price_cents, total_power_watts, panel_count }` (match frontend needs).
2. **Validation** — Unknown panel IDs → 422 with errors.

### Definition of done — Epic 5

- [ ] Summary **updates immediately** when placements change.
- [ ] Numbers match a **manual spreadsheet check** for a small fixture (2–3 panels).
- [ ] If server estimate exists: frontend can **toggle** or use server for validation; schema documented.

---

## Epic 6 — Data integration (catalog freshness)

**User story:** As an operator, I want panel catalog data **refreshed** from external sources so the API serves **up-to-date** models over time.

### Backend tasks

1. **Importer** — Rake task or service object: fetch from chosen source (HTTP CSV/JSON/scrape where permitted), **normalize** fields to `SolarPanel` columns.
2. **Upsert** — Stable key (`external_id` or `sku`) to update existing rows vs insert.
3. **Schedule** — Document **cron** or **Docker** `cron` sidecar / hosted scheduler; MVP can be **manual** `rake import` only if documented.
4. **Logging** — Log import counts and failures without leaking secrets.

### Frontend tasks (optional)

- **Refresh** button or polling to re-fetch `GET /api/solar-panels` after admin import.

### Definition of done — Epic 6

- [ ] Running the documented import command **updates** DB without duplicates (per upsert key).
- [ ] API reflects new data on next `GET`.
- [ ] Failure modes (network, parse errors) are logged and exit non-zero where appropriate.

---

## Epic 7 — User interface and UX polish

**User story:** As a user, I want a **clear layout** (map, catalog, summary), **responsive** behavior, and **tooltips** / **errors** that explain what went wrong.

### Frontend tasks

1. **Shell layout** — CSS grid or flex with Tailwind: **header** (optional), **main map**, **sidebar**, **summary**; breakpoints for tablet/mobile (e.g. drawer for catalog).
2. **Controls** — Primary actions (draw area, locate, add panel) with **aria-labels** and optional **title** tooltips.
3. **Global feedback** — Toasts or inline alerts for rejected drops, geolocation errors, API errors.
4. **MapLibre + Tailwind** — Custom control buttons as HTML overlay (Tailwind), not hidden native controls without replacement.

### Backend tasks

- None.

### Definition of done — Epic 7

- [ ] Layout works at **≥320px** width without horizontal scroll (except map pan).
- [ ] **WCAG basics**: focus visible on interactive elements, semantic landmarks where applicable.
- [ ] **Loading** states exist for map-dependent async (tiles, geocode) where implemented.

---

## Epic 8 — 3D / isometric view (MapLibre + Three.js) — phased

**User story:** As a user, I want an **isometric-style** (or tilted 3D) view of the **terrain** and **placed panels** so I can better understand the site.

*Source: [frontend-libraries](./frontend-libraries.md); not required for first shippable MVP unless product prioritizes it.*

### Frontend tasks

1. **Custom layer** — Implement MapLibre **`CustomLayerInterface`**: `onAdd`, `render`, matrix sync per MapLibre docs; dispose Three.js resources on layer removal.
2. **Scene** — Three.js scene: lights, ground plane or **simple extruded mesh** from elevation samples / heightmap (MVP can be **flat** ground + panel boxes).
3. **Panel sync** — Map placement state → Three.js meshes (position, rotation, scale from catalog dimensions).
4. **Toggle** — UI control to switch **2D / 3D** or adjust pitch/bearing without breaking 2D workflows.

### Backend tasks

- Optional: endpoint or static asset for **DEM tile** or sampled heights if not fetched client-side from third party.

### Definition of done — Epic 8

- [ ] 3D view **does not leak** WebGL resources on navigation/unmount (verify with repeated toggle).
- [ ] Panel positions **visually align** with 2D map for the same state within agreed error tolerance (document if approximate).
- [ ] **Frame rate** acceptable on a mid-range laptop for typical polygon size (document test device).

---

## Suggested implementation order

1. Phase 0  
2. Epic 1 → Epic 2 → Epic 3  
3. Epic 4 + Epic 5 (can overlap after Epic 3)  
4. Epic 7 (iterate alongside 4–5)  
5. Epic 6 when catalog realism matters  
6. Epic 8 when MVP 2D flows are stable  

---

## Traceability

| README section | Epics in this doc |
|----------------|-------------------|
| 1. Map selection | Epic 1 |
| 2. Area selection | Epic 2 |
| 3. Solar panel catalog | Epic 3 |
| 4. Panel placement | Epic 4 |
| 5. Cost and estimation | Epic 5 |
| 6. Data integration | Epic 6 |
| 7. User interface | Epic 7 |
| (3D / libraries doc) | Epic 8 |

---

## Revision

| Date | Change |
|------|--------|
| 2026-03-28 | Initial refined user stories, Phase 0 env, DoD per epic |
| 2026-03-28 | Phase 0.1 implemented: Compose, `eclipse` / `solardraw` dev images, `.env.example`, [docker.md](./docker.md); Rails + Vite scaffolds |
| 2026-03-28 | Phase 0.2: `/api/health`, API healthcheck, migrations docs, CORS prod fail-closed, [eclipse/README.md](../eclipse/README.md) |
| 2026-03-28 | Phase 0.3: Solardraw — Tailwind v4, MapLibre, Three, React DnD + touch backend, Turf, [solardraw/README.md](../solardraw/README.md) |
| 2026-03-28 | Phase 0.4: `VITE_MAP_ATTRIBUTION`, [`mapTiles.ts`](../solardraw/src/config/mapTiles.ts), MapTiler docs + OSM fallback, footer attribution |
