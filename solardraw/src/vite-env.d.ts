/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_SATELLITE_TILE_TEMPLATE?: string
  /** Required (with real text) when using satellite tiles; see provider ToS. */
  readonly VITE_MAP_ATTRIBUTION?: string
  readonly VITE_GEOCODING_API_KEY?: string
  /** Identifying User-Agent for server-side / proxy Nominatim calls (forbidden in browser `fetch`). */
  readonly VITE_GEOCODING_USER_AGENT?: string
  /** Raster tile edge length in px from your XYZ provider (`256` or `512`); wrong value blurs the basemap. */
  readonly VITE_RASTER_TILE_SIZE?: string
  /** Initial MapLibre zoom (0–24). */
  readonly VITE_MAP_INITIAL_ZOOM?: string
  /** Low-zoom XYZ template for hybrid basemap (MapTiler). */
  readonly VITE_MAPTILER_TILE_TEMPLATE?: string
  readonly VITE_MAPTILER_ATTRIBUTION?: string
  /** Zoom at which Google satellite replaces MapTiler (default 16). */
  readonly VITE_TILE_HANDOFF_ZOOM?: string
  /** POST endpoint for Google tile session (absolute or path under VITE_API_BASE_URL). */
  readonly VITE_GOOGLE_TILES_SESSION_URL?: string
  /** Referrer-restricted Google API key for 2D tile requests. */
  readonly VITE_GOOGLE_TILES_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
