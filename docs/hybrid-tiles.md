# Hybrid Tile Strategy — MapTiler + Google Map Tiles API

This document describes the **hybrid basemap** architecture for Solardraw: **MapTiler** (or OSM) at low zoom for global context, switching to **Google Map Tiles API** at high zoom for roof/field-level precision required by polygon drawing and panel placement.

---

## Motivation

- **MapTiler / OSM satellite** is cost-effective and sufficient for navigation, but **resolution degrades** at the zoom levels needed to trace roof edges or field boundaries.
- **Google Map Tiles API** provides **higher-resolution imagery** in many areas, but is **metered** and has **policy constraints** (caching, attribution, permitted use).
- A **hybrid** approach minimizes Google tile consumption (and cost) while delivering sharp imagery **only when users need it** (zoom ≥ threshold).

---

## Architecture overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        MapLibre GL JS                           │
│  ┌───────────────────┐       ┌───────────────────────────────┐  │
│  │  MapTiler / OSM   │       │   Google 2D Tiles (session)   │  │
│  │  raster source    │       │   raster source               │  │
│  │  minzoom: 0       │       │  minzoom: HANDOFF_ZOOM        │  │
│  │  maxzoom: HANDOFF │       │  maxzoom: 22                  │  │
│  └───────────────────┘       └───────────────────────────────┘  │
│              ▲                            ▲                      │
│              │ tiles                      │ tiles + session      │
└──────────────┼────────────────────────────┼─────────────────────┘
               │                            │
       MapTiler CDN                Rails API (or serverless)
       (direct XYZ)                   POST /api/google_tiles/session
                                      → returns { session, expiry }
```

### Key components

| Component | Responsibility |
|-----------|----------------|
| **MapTiler raster source** | Global context tiles (zoom 0 – `HANDOFF_ZOOM - 1`). Direct XYZ; no session. |
| **Google raster source** | High-res tiles (zoom `HANDOFF_ZOOM` – 22). Requires **session token** and **API key**. |
| **Rails session endpoint** | `POST /api/google_tiles/session` — calls Google `createSession`, caches/returns token (valid ~2 weeks). Keeps API key server-side. |
| **MapLibre layer config** | Two `raster` layers with `minzoom` / `maxzoom` so only one is visible at a time; smooth crossfade optional. |

---

## Handoff zoom

The **handoff zoom** (`VITE_TILE_HANDOFF_ZOOM`) determines when Google tiles replace MapTiler. Typical values:

| Use case | Suggested handoff | Rationale |
|----------|-------------------|-----------|
| Roof tracing (urban) | **16–17** | Street-level detail; Google imagery usually sharp. |
| Field / rural | **15–16** | Larger area visible; Google may still be sharper than MapTiler at this scale. |
| Cost-sensitive | **17–18** | Fewer Google tile loads; user must zoom further before high-res kicks in. |

**Experiment:** Start with **16**, adjust based on imagery quality in your target regions and cost monitoring.

---

## Google Map Tiles API integration

### Session tokens

Google's Map Tiles API requires a **session token** for 2D tile requests. Sessions are created via:
```
POST https://tile.googleapis.com/v1/createSession?key=API_KEY
Content-Type: application/json

{
  "mapType": "satellite",
  "language": "en-US",
  "region": "US"
}
```

Response includes a `session` string valid for **~2 weeks**. Tile requests then use:
```
https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=SESSION&key=API_KEY
```

### Backend proxy (recommended)

**Do not expose your Google API key in client-side code.** Instead:

1. **Rails endpoint** `POST /api/google_tiles/session`:
   - Calls Google `createSession` with server-side `GOOGLE_MAPS_API_KEY`.
   - Caches the session (Redis, Rails cache, or DB) with TTL < 2 weeks.
   - Returns `{ session, expiresAt }` to the client.

2. **Client** stores session in memory/state; refreshes before expiry.

3. **Tile URL** in MapLibre uses the session from state:
   ```
   https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${session}&key=${publicKeyOrProxy}
   ```
   If you want to hide the key entirely, proxy tile requests through Rails (adds latency but maximum key protection).

### Tile URL options

| Approach | Pros | Cons |
|----------|------|------|
| **Session from backend, key in URL** | Simple; tiles fetched directly from Google CDN (fast). | API key visible in network tab (restrict by HTTP referrer). |
| **Full tile proxy through Rails** | Key never exposed; can add caching (if policy allows). | Latency; bandwidth cost; scaling burden. |
| **Serverless proxy (Cloud Function / Lambda)** | Scales independently; key hidden. | Extra infra; cold starts. |

**Recommendation for MVP:** Backend session endpoint + **referrer-restricted** API key in tile URL. Revisit if key abuse becomes a concern.

---

## Policy compliance

Google Map Tiles API has **strict policies** ([policies doc](https://developers.google.com/maps/documentation/tile/policies)):

| Requirement | How we comply |
|-------------|---------------|
| **No bulk download / offline** | Tiles fetched on-demand only; no prefetch beyond MapLibre's viewport buffer. |
| **No caching beyond session** | Do not persist tiles to disk or long-lived cache; rely on browser HTTP cache with Google's headers. |
| **Attribution** | Display **"© Google"** (or "© Google Maps") in `AttributionControl` and visible footer when Google layer is active. |
| **Visualization only** | Do not run image analysis, object detection, or geodata extraction on tiles. |
| **API key restrictions** | Restrict key to HTTP referrers (your domains) and the Map Tiles API only. |

**Audit checklist** (before production):

- [ ] API key restricted in Google Cloud Console.
- [ ] Attribution visible at all zoom levels where Google tiles are shown.
- [ ] No tile prefetch or offline storage implemented.
- [ ] Privacy policy updated if user location data is sent to Google (via tile requests).

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_MAPTILER_TILE_TEMPLATE` | Yes (for low zoom) | MapTiler XYZ URL, e.g. `https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=KEY`. |
| `VITE_MAPTILER_ATTRIBUTION` | Yes | Attribution string for MapTiler (e.g. `© MapTiler © OpenStreetMap contributors`). |
| `VITE_TILE_HANDOFF_ZOOM` | No (default 16) | Zoom level at which Google tiles replace MapTiler. |
| `VITE_GOOGLE_TILES_SESSION_URL` | Yes (for high zoom) | Backend endpoint returning Google session, e.g. `/api/google_tiles/session`. |
| `VITE_GOOGLE_TILES_KEY` | Usually yes | **Must match `GOOGLE_MAPS_API_KEY` byte-for-byte.** Embedded in the SPA for `?key=` on tile URLs; restrict via HTTP referrers in GCP. |
| `GOOGLE_MAPS_API_KEY` | Backend | Same key as `VITE_GOOGLE_TILES_KEY`; used only on the server for `createSession`. |

If tile requests return `API_KEY_INVALID` but `createSession` succeeds, the browser key is wrong: mismatch, truncation, or a different GCP key than the one used to mint the session. Docker Compose can omit `VITE_GOOGLE_TILES_KEY` so the `web` container inherits `GOOGLE_MAPS_API_KEY`.

---

## Cost model (rough)

Google Map Tiles API pricing (as of March 2025, subject to change):

| SKU | Free monthly | Then per 1,000 |
|-----|--------------|----------------|
| **2D Map Tiles** | **100,000** | ~$5–7 (varies by volume) |

**Estimate for a session:**
- User zooms to level 17, viewport ~12 tiles wide × 8 tall ≈ **96 tiles** per view.
- Panning / exploring a site: ~5–20 views → **500–2,000 tiles** per session.
- 100 sessions/month → **50k–200k tiles** → may exceed free tier.

**Mitigation:**
- Higher handoff zoom (fewer Google tiles).
- Limit max zoom if full resolution not needed.
- Monitor usage in Google Cloud Console; set budget alerts.

---

## Implementation tasks (see Epic 1b in user-stories-and-tasks.md)

1. **Backend session endpoint** — Rails controller + Google API call + caching.
2. **Frontend tile config** — Refactor `mapTiles.ts` for dual sources with `minzoom`/`maxzoom`.
3. **Session management hook** — `useGoogleTileSession()` fetches/refreshes session; exposes URL builder.
4. **Attribution switching** — Show correct attribution based on current zoom.
5. **Handoff UX** — Optional loading indicator or crossfade during source switch.
6. **Policy audit** — Verify caching, attribution, key restrictions before production.

---

## Alternatives considered

| Alternative | Why not chosen |
|-------------|----------------|
| **Google Maps JavaScript API only** | Requires rewriting drawing/placement tools; higher per-load cost; less control over layers. |
| **Nearmap / other high-res aerial** | Excellent where covered, but **geographic gaps** and **higher cost**; can revisit for specific markets. |
| **User-uploaded orthophoto** | Best resolution, but **per-site effort**; planned as future enhancement, not default. |
| **MapTiler only** | Insufficient resolution for roof-level polygon drawing in tested regions. |

---

## References

- [Google Map Tiles API overview](https://developers.google.com/maps/documentation/tile/overview)
- [Google Map Tiles API policies](https://developers.google.com/maps/documentation/tile/policies)
- [Google Map Tiles API session tokens](https://developers.google.com/maps/documentation/tile/session_tokens)
- [Google Maps Platform pricing](https://developers.google.com/maps/billing-and-pricing/pricing)
- [MapLibre raster source spec](https://maplibre.org/maplibre-style-spec/sources/#raster)

---

## Implementation (in this repo)

| Piece | Location |
|-------|----------|
| Session API | `POST /api/google_tiles/session` — [`eclipse/app/controllers/api/google_tiles_controller.rb`](../eclipse/app/controllers/api/google_tiles_controller.rb) |
| Hybrid style + env gating | [`solardraw/src/config/mapTiles.ts`](../solardraw/src/config/mapTiles.ts) (`isHybridBasemapConfigured`, `buildHybridRasterStyleSpec`, …) |
| Session fetch hook | [`solardraw/src/map/useGoogleTileSession.ts`](../solardraw/src/map/useGoogleTileSession.ts) |
| Tile URL transform | [`solardraw/src/lib/maps/googleTilesApi.ts`](../solardraw/src/lib/maps/googleTilesApi.ts) |
| Map wiring | [`solardraw/src/components/MapView.tsx`](../solardraw/src/components/MapView.tsx) |

Hybrid mode activates when **`VITE_GOOGLE_TILES_KEY`**, a resolvable **`VITE_GOOGLE_TILES_SESSION_URL`**, and **`VITE_MAPTILER_TILE_TEMPLATE`** or **`VITE_SATELLITE_TILE_TEMPLATE`** are all set.

---

## Revision

| Date | Change |
|------|--------|
| 2026-03-29 | Initial hybrid tile architecture document |
| 2026-03-29 | Epic 1b implementation: Rails session endpoint + MapLibre dual raster + `transformRequest` |
