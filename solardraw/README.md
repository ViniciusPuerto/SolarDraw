# Solardraw — Solarsys frontend

SPA for map-based solar layout. Lives beside the Rails API in **`eclipse/`**; run the full stack from the repo root with **[`docs/docker.md`](../docs/docker.md)**.

## Stack (Phase 0.3–0.4)

| Choice | Notes |
|--------|--------|
| **Vite + React + TypeScript** | Default SPA toolchain (not CRA). Fast HMR, `import.meta.env` for `VITE_*` variables. |
| **Tailwind CSS v4** | `@tailwindcss/vite` plugin in [`vite.config.ts`](vite.config.ts); styles via [`src/index.css`](src/index.css) (`@import "tailwindcss"`). |
| **MapLibre GL JS** | Map in [`src/components/MapView.tsx`](src/components/MapView.tsx); raster config in [`src/config/mapTiles.ts`](src/config/mapTiles.ts); stylesheet imported in [`src/main.tsx`](src/main.tsx). |
| **Three.js** | Declared for Epic 8 (MapLibre custom layer); revision surfaced from [`src/lib/bundle-check.ts`](src/lib/bundle-check.ts). |
| **React DnD** | [`HTML5Backend`](https://react-dnd.github.io/react-dnd/docs/backends/html5) on desktop; [`TouchBackend`](https://react-dnd.github.io/react-dnd/docs/backends/touch) with `enableMouseEvents` on touch devices — [`src/providers/AppDndProvider.tsx`](src/providers/AppDndProvider.tsx). |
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
| `VITE_GEOCODING_API_KEY` | Optional; prefer server-side geocoding in production. |

## Map tiles and attribution (Phase 0.4)

- **Satellite path:** set `VITE_SATELLITE_TILE_TEMPLATE` to your XYZ URL (e.g. MapTiler Satellite) **and** `VITE_MAP_ATTRIBUTION` to the attribution string your provider requires. MapTiler’s [copyright page](https://www.maptiler.com/copyright/) describes required credits (often including **© MapTiler** and **© OpenStreetMap contributors**, with links on public sites).
- **Dev fallback:** no satellite template → OSM raster + `© OpenStreetMap contributors` (see `getRasterMapConfig()`).
- **UI:** MapLibre `AttributionControl` plus a **visible text line** under the map (`role="contentinfo"`) so attribution stays readable when the compact control collapses.

## Content Security Policy (MapLibre)

If you serve the app with a strict **CSP** (e.g. production `meta` header or reverse proxy), MapLibre may require at least:

- **`worker-src`** — often `blob:` (workers created from blob URLs).
- **`img-src`** — tile hosts you use; **`data:`** if any data-URL images appear in styles.

Adjust directives for your tile provider and hosting setup; there is no CSP enforced in Vite dev by default.

## Docker

Development image: [`Dockerfile.dev`](Dockerfile.dev) (used from root `docker-compose.yml` with `--profile web`).
