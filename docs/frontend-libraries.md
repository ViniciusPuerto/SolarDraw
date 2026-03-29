# Frontend library choices — Solarsys

This document records the agreed technical picks for the Solarsys MVP (see the project [README](../README.md) for product scope). It focuses on the **browser map**, **3D visualization**, **drag-and-drop**, and **styling**.

---

## Summary

| Concern | Choice | Role |
|--------|--------|------|
| Interactive map | **MapLibre GL JS** | Satellite basemap, pan/zoom, GeoJSON layers (polygon, overlays) |
| 3D / isometric scene | **Three.js** | Terrain extrusion, panel meshes, isometric-style views |
| Map + 3D integration | **MapLibre custom layers** | Official `CustomLayerInterface` — Three.js renders in the map’s WebGL context |
| Panel drag-and-drop | **React DnD** | Drag panels from the catalog onto the map |
| Styling | **Tailwind CSS** | Layout (map, side menu, summary), utilities, responsive UI |

---

## Map — MapLibre GL JS

**Why MapLibre**

- Open-source (no MapLibre library license fees).
- Strong fit for **custom basemaps** and **GeoJSON-driven** layers (polygon selection, markers, overlays).
- **Satellite** is supported via **raster tile** sources in the style (standard XYZ/TMS imagery from an allowed provider).
- Active ecosystem and Mapbox GL–compatible style concepts (easier migration of examples and styles).

**Satellite imagery**

- Configure a `raster` source and layer pointing at your provider’s tile template.
- Pick a provider whose **terms and attribution** match your use case (commercial vs hobby, caching, attribution text).
- Cost is mostly **tile/API billing** from the provider, not MapLibre itself.

**Elevation / height**

- MapLibre does not replace a dedicated elevation product by itself.
- For **numeric height** (e.g. per point or grid): use **open or commercial elevation APIs** (e.g. OpenTopoData-style services, self-hosted DEMs, or other geodata sources) and keep results in app state or GeoJSON properties.
- For **3D terrain and extrusion** in the isometric view: use **Three.js** (below) fed by the same elevation data or heightmaps where needed.

**What we are not standardizing on**

- **Google Maps / Mapbox GL** as the primary map SDK — avoided for cost predictability and to keep the stack open; tiles can still come from various hosts if permitted.
- **maptalks.three** together with MapLibre — **maptalks.three** targets **maptalks.js**, not MapLibre. 3D on MapLibre is done with **Three.js + custom layers**, not by embedding maptalks.

---

## 3D — Three.js + MapLibre custom layers

**Approach**

- Implement a MapLibre **custom layer** that implements `CustomLayerInterface` (`render`, `onAdd`, projection matrix handling as per MapLibre docs).
- Inside that layer, run a **Three.js** scene (camera sync with the map, objects placed using map coordinates converted to world space).

**Use cases for Solarsys**

- Isometric or tilted views of the selected area.
- **Extruded** terrain or simple massing from height data.
- **Panel models** (boxes or glTF) positioned and rotated to match placements on the map.

**Effort note**

- Satellite-only MapLibre: relatively small.
- Custom layer + Three.js: **medium** — camera sync, performance, and interaction need care; plan incremental milestones (e.g. one extruded polygon, then panels).

---

## Drag-and-drop — React DnD

**Why React DnD**

- Fits **React** state as the source of truth for catalog items and placed panels (aligned with the README: coordinates and panel metadata in React state for early MVP).
- Common pattern: draggable rows/cards in the **side menu**, drop target tied to the map surface or a dedicated overlay.

**Scope**

- Drag **panel type** (or a panel instance) from the **catalog** into the map workflow.
- Final **geo position and rotation** may be refined with map interactions after drop; collision and “inside polygon” rules stay in application logic (possibly with **Turf.js** or similar for geometry).

---

## Styling — Tailwind CSS

**Why Tailwind**

- Fast layout for **map + side menu + summary** (README §7).
- Consistent spacing, typography, and **responsive** behavior without a large custom CSS surface.
- Works well alongside MapLibre’s canvas (map is full-bleed; chrome uses Tailwind).

**Conventions (recommended)**

- Use Tailwind for **shell UI**; avoid fighting MapLibre’s internal controls — prefer **custom HTML controls** styled with Tailwind where needed.
- Keep **design tokens** (colors, radii) in `tailwind.config` for a single source of truth.

---

## Related backend (unchanged from README)

- **Rails API** + **PostgreSQL** for catalog and optional estimate endpoints.
- Frontend consumes **`GET /api/solar-panels`** (and optional **`POST /api/estimate`**) regardless of map implementation.

---

## Dependencies (reference)

Install when scaffolding the React app (exact versions pinned in `package.json` at implementation time):

- `maplibre-gl`
- `three`
- `react-dnd` and `react-dnd-html5-backend` (or the touch backend if mobile is required)
- `tailwindcss`, `postcss`, `autoprefixer`

Optional but likely useful:

- `@turf/turf` — polygon contains / intersection for placement rules

---

## Related documents

- [User stories, tasks, and definition of done](./user-stories-and-tasks.md) — environment setup (Phase 0), refined epics aligned with this stack, DoD per epic.
- [Docker Compose](./docker.md) — `postgres`, `eclipse` (API), `solardraw` (`web` profile), ports, `.env`, commands.
- [Solardraw (Vite SPA)](../solardraw/README.md) — Phase 0.3 stack and CSP notes.

---

## Revision

| Date | Change |
|------|--------|
| 2026-03-28 | Initial document: MapLibre, Three.js custom layers, React DnD, Tailwind |
| 2026-03-28 | Links to user stories / tasks doc and Docker doc |
| 2026-03-28 | Link to Solardraw README (Phase 0.3) |
