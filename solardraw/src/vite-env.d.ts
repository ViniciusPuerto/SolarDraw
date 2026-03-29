/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_SATELLITE_TILE_TEMPLATE?: string
  /** Required (with real text) when using satellite tiles; see provider ToS. */
  readonly VITE_MAP_ATTRIBUTION?: string
  readonly VITE_GEOCODING_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
