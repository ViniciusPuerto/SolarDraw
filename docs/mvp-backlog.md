# MVP backlog (planning reference)

This document preserves the original MVP task breakdown. For current delivery status, see [user-stories-and-tasks.md](user-stories-and-tasks.md).

Solarsys lets users select places on a map, draw polygons, place solar panels from a catalog (backed by real panel data where available), and estimate cost and output.

## 1. Map selection and navigation

### Frontend

- Satellite map (e.g. MapLibre with raster tiles; optional hybrid Google tiles — see [hybrid-tiles.md](hybrid-tiles.md)).
- Zoom and pan; optional geolocation or search.

### Backend

- Optional: tile session endpoints for providers that require server-side keys.

## 2. Area selection

### Frontend

- Polygon drawing, resize/move, visual highlight, coordinates in React state.

### Backend

- None required initially.

## 3. Solar panel catalog

### Frontend

- Side panel listing models from the API; loading and error states.

### Backend

- `GET /api/solar_panels` — catalog (name, dimensions, price, power, etc.).

## 4. Panel placement

### Frontend

- Drag from catalog onto map; position and rotation; collision and “inside polygon” rules.

### Backend

- Client-side state for MVP; optional persistence later.

## 5. Cost and estimation

### Frontend

- Live totals from placed panels; summary UI.

### Backend

- Optional `POST /api/estimate` or client-only calculation for MVP.

## 6. Data integration

### Backend

- Optional jobs or scripts to refresh panel data from external sources.

## 7. User interface

### Frontend

- Layout: map, catalog, summary; responsive basics; errors and loading.

## Suggested stack (as implemented)

- **Frontend:** React, MapLibre GL, Tailwind, Vite (`solardraw/`)
- **Backend:** Rails API, PostgreSQL (`eclipse/`)
- **Runtime:** Docker Compose (see [docker.md](docker.md))

## Next steps (ongoing)

- Harden production config (CORS, secrets, attribution).
- Expand tests and API contracts as features stabilize.
