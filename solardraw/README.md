# Solardraw — Solarsys frontend

SPA for map-based solar layout. Lives beside the Rails API in **`eclipse/`**; run the full stack from the repo root with **[`docs/docker.md`](../docs/docker.md)**.

## Stack (Phase 0.3–0.4)

| Choice | Notes |
|--------|--------|
| **Vite + React + TypeScript** | Default SPA toolchain (not CRA). Fast HMR, `import.meta.env` for `VITE_*` variables. |
| **Tailwind CSS v4** | `@tailwindcss/vite` plugin in [`vite.config.ts`](vite.config.ts); styles via [`src/index.css`](src/index.css) (`@import "tailwindcss"`). |
| **MapLibre GL JS** | Map in [`src/components/MapView.tsx`](src/components/MapView.tsx); raster config in [`src/config/mapTiles.ts`](src/config/mapTiles.ts); stylesheet imported in [`src/main.tsx`](src/main.tsx). |
| **Three.js** | Declared for Epic 8 (MapLibre custom layer); revision surfaced from [`src/lib/bundle-check.ts`](src/lib/bundle-check.ts). |
| **React DnD** | [`HTML5Backend`](https://react-dnd.github.io/react-dnd/docs/backends/html5) on desktop; [`TouchBackend`](https://react-dnd.github.io/react-dnd/docs/backends/touch) with `enableMouseEvents` on touch devices — [`src/providers/AppDndProvider.tsx`](src/providers/AppDndProvider.tsx). Catalog cards → map drop in [`MapDropZone.tsx`](src/components/MapDropZone.tsx). |
| **@turf/turf** | Geometry helpers, e.g. [`src/lib/geo.ts`](src/lib/geo.ts) (`isLngLatInsidePolygon`). |

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run preview
```

## Environment variables (`VITE_*`)

Defined in the root [`.env.example`](../.env.example). Vite exposes only variables prefixed with `VITE_`.

| Variable | Purpose |
|----------|---------|
| `VITE_API_BASE_URL` | Rails API base URL as seen by the **browser**. |
| `VITE_SATELLITE_TILE_TEMPLATE` | Optional `{z}/{x}/{y}` raster URL for **satellite** (documented default provider: [MapTiler](https://www.maptiler.com/) — see [terms](https://www.maptiler.com/terms/) / [copyright](https://www.maptiler.com/copyright/)). If unset, the map uses **OpenStreetMap** raster (respect [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) for non-trivial traffic). |
| `VITE_MAP_ATTRIBUTION` | **Required** (with real, provider-approved text) whenever `VITE_SATELLITE_TILE_TEMPLATE` is set. If missing, dev shows a `console.warn` and a placeholder string. Keep this **in sync** with the raster source attribution in [`mapTiles.ts`](src/config/mapTiles.ts) / MapLibre (same value drives the source, `AttributionControl`, and the visible footer under the map). |
| `VITE_GEOCODING_API_KEY` | Optional; reserved for MapTiler Geocoding or similar if added later. |
| `VITE_GEOCODING_USER_AGENT` | Optional; used only when `searchPlace` runs outside the browser (SSR/proxy). Browsers cannot set `User-Agent` on `fetch`; use a **Rails proxy** or self-hosted Nominatim in production and send a valid identifying string per [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/). |
| `VITE_RASTER_TILE_SIZE` | `256` or `512` — must match your XYZ tile dimensions. MapLibre **blurs** rasters if this disagrees with the real tile size (see [raster source `tileSize`](https://maplibre.org/maplibre-style-spec/sources/#raster)). |
| `VITE_MAP_INITIAL_ZOOM` | Optional initial zoom; defaults **11** (OSM) / **12** (satellite). Low zoom levels look "low resolution" because each tile covers a huge area. |

### Hybrid tiles (Epic 1b) — additional variables

| Variable | Purpose |
|----------|---------|
| `VITE_MAPTILER_TILE_TEMPLATE` | MapTiler XYZ URL for **low-zoom context** in hybrid mode (see [hybrid-tiles.md](../docs/hybrid-tiles.md)). |
| `VITE_MAPTILER_ATTRIBUTION` | Attribution for MapTiler (e.g. `© MapTiler © OpenStreetMap contributors`). |
| `VITE_TILE_HANDOFF_ZOOM` | Zoom level where Google tiles replace MapTiler (default **16**). |
| `VITE_GOOGLE_TILES_SESSION_URL` | Backend endpoint returning Google session token (e.g. `/api/google_tiles/session`). |
| `VITE_GOOGLE_TILES_KEY` | Same string as `GOOGLE_MAPS_API_KEY` for hybrid tiles; restrict in GCP with HTTP referrers. In Docker Compose, omit to inherit `GOOGLE_MAPS_API_KEY`. |

## Epic 1 — Map selection and navigation

- **Map instance for controls:** [`MapInstanceProvider`](src/map/MapInstanceProvider.tsx) + [`useMapInstance`](src/map/useMapInstance.ts) expose the live MapLibre `Map` to overlay UI (geolocation, search).
- **Geolocation:** [`MapGeolocateButton`](src/components/MapGeolocateButton.tsx) uses `navigator.geolocation.getCurrentPosition` and `map.flyTo`; unsupported browser, permission denied, timeout, and position unavailable show Tailwind-styled messages (`aria-live`).
- **Place search (Nominatim):** [`MapSearchBar`](src/components/MapSearchBar.tsx) + [`searchPlace`](src/lib/geocoding/nominatim.ts) call `https://nominatim.openstreetmap.org/search` (limit 1). Results with `boundingbox` use `fitBounds`; otherwise `flyTo` the point. Requests are throttled (~1.1s) to stay near the public **~1 request/second** guidance; heavy or production traffic should use **self-hosted Nominatim** or a **server-side proxy** (with caching and a proper `User-Agent`), not the public endpoint.
- **Layout:** Search and "My location" sit in an absolute stack over the map (`pointer-events` split so the canvas still pans/zooms). [`MapView`](src/components/MapView.tsx) uses `ResizeObserver` and a `window` `resize` listener so `map.resize()` runs when the layout changes. **NavigationControl** (zoom ±) is top-right; light styling is in [`src/index.css`](src/index.css).

## Epic 1b — Hybrid tiles (MapTiler + Google)

**Status:** Implemented when hybrid env vars are set (see below). Without them, the map uses the single-source path from Phase 0.4 (`VITE_SATELLITE_TILE_TEMPLATE` or OSM).

MapTiler / OSM satellite is insufficient for roof-level polygon drawing. **Epic 1b** adds a **hybrid tile strategy**:

- **Low zoom (0 – handoff):** MapTiler satellite for global context (cost-effective).
- **High zoom (handoff – 22):** Google Map Tiles API for sharp roof/field imagery.

See [**hybrid-tiles.md**](../docs/hybrid-tiles.md) for:
- Architecture diagram and component responsibilities.
- Google session token management (backend endpoint).
- Policy compliance checklist (caching, attribution, key restrictions).
- Cost model and handoff zoom tuning.

## Map tiles and attribution (Phase 0.4)

- **Satellite path:** set `VITE_SATELLITE_TILE_TEMPLATE` to your XYZ URL (e.g. MapTiler Satellite) **and** `VITE_MAP_ATTRIBUTION` to the attribution string your provider requires. MapTiler's [copyright page](https://www.maptiler.com/copyright/) describes required credits (often including **© MapTiler** and **© OpenStreetMap contributors**, with links on public sites).
- **Dev fallback:** no satellite template → OSM raster + `© OpenStreetMap contributors` (see `getRasterMapConfig()`).
- **UI:** MapLibre `AttributionControl` plus a **visible text line** under the map (`role="contentinfo"`) so attribution stays readable when the compact control collapses.

## Content Security Policy (MapLibre)

If you serve the app with a strict **CSP** (e.g. production `meta` header or reverse proxy), MapLibre may require at least:

- **`worker-src`** — often `blob:` (workers created from blob URLs).
- **`img-src`** — tile hosts you use; **`data:`** if any data-URL images appear in styles.
- **Hybrid Google tiles:** allow **`https://tile.googleapis.com`** in **`img-src`** (and **`connect-src`** if your setup treats tile fetches as connections).

Adjust directives for your tile provider and hosting setup; there is no CSP enforced in Vite dev by default.

## Epic 3 — Solar panel catalog (API + sidebar)

- **Backend:** `GET /api/solar_panels` returns `{ "solar_panels": [ { id, name, manufacturer, sku, width_mm, height_mm, power_watts, price_cents, efficiency_percent } ] }`. Seed data lives in `eclipse/db/seeds.rb` (run `bin/rails db:seed`).
- **Client:** [`fetchSolarPanels`](src/lib/api/solarPanels.ts) + types in [`src/types/solarPanel.ts`](src/types/solarPanel.ts). [`App.tsx`](src/App.tsx) loads the catalog when `VITE_API_BASE_URL` is set; shows loading, error + retry, and empty states.
- **UI:** [`CatalogPanelList`](src/components/CatalogPanelList.tsx) — scrollable cards with drag handles (React DnD).

## Epic 4 — Panel placement

- **Workspace state:** [`WorkspaceProvider`](src/workspace/WorkspaceProvider.tsx) holds site polygons ([`usePolygonState`](src/hooks/usePolygonState.ts)), panel placements ([`usePlacementState`](src/hooks/usePlacementState.ts)), and the MapLibre `map` ref so [`MapDropZone`](src/components/MapDropZone.tsx) can `unproject` drop coordinates.
- **Flow:** Drag a catalog card onto the map ring → drop position becomes the panel center (`map.unproject`). Footprint is a rectangle from `width_mm` / `height_mm` (as meters) and `rotationDeg`, built in [`panelFootprint.ts`](src/lib/geo/panelFootprint.ts) using approximate degree offsets at latitude (~1–2% error at mid-latitudes for MVP).
- **Rules:** [`placementValidation.ts`](src/lib/geo/placementValidation.ts) — `turf.booleanWithin` so the footprint lies **entirely inside at least one** site polygon; `turf.booleanOverlap` rejects collisions with other placements (touching edges may count as overlap).
- **Layers:** [`placementLayers.ts`](src/lib/maps/placementLayers.ts) — GeoJSON source `placed-panels` (fill + line) between site polygons and MapLibre Draw. Click empty map to deselect; click/drag a panel to move (revalidated on mouseup). Invalid move/rotate shows a violet alert (same pattern as polygon errors).
- **Controls:** [`PlacementToolbar`](src/components/PlacementToolbar.tsx) — rotation slider (0–359°) and remove when a placement is selected. **Session-only:** refresh clears placements.
- **Map instance:** [`MapInstanceProvider`](src/map/MapInstanceProvider.tsx) wraps [`MapDropZone`](src/components/MapDropZone.tsx) in `App.tsx` so search/geolocation and drops share `useMapInstance()`.

### Manual QA (Epic 4)

1. `bin/rails db:migrate db:seed` and set `VITE_API_BASE_URL` (CORS must allow the SPA origin).
2. Draw a site polygon, drag a panel inside it → footprint appears.
3. Drop outside / overlapping another panel → message, no duplicate invalid state.
4. Rotate and drag-move inside rules → updates; force invalid rotate → message, state unchanged.

## Docker

Development image: [`Dockerfile.dev`](Dockerfile.dev) (used from root `docker-compose.yml` with `--profile web`).
