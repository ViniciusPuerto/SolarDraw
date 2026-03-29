import type { StyleSpecification } from 'maplibre-gl'

import {
  googleSatelliteTileTemplate,
  resolveGoogleTilesSessionUrl,
} from '../lib/maps/googleTilesApi'

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

/** Default when no satellite template — OSM raster policy: https://operations.osmfoundation.org/policies/tiles/ */
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors'

const FALLBACK_SATELLITE_ATTRIBUTION =
  'Set VITE_MAP_ATTRIBUTION (see your tile provider ToS).'

export type RasterMapMode = 'osm' | 'satellite'

export interface RasterMapConfig {
  tiles: string[]
  attribution: string
  mode: RasterMapMode
  /** Must match real tile pixel width/height from the provider (wrong value = blurry upscaling). */
  tileSize: 256 | 512
  /** Native max zoom for tile requests (OSM ≈ 19; MapTiler-style satellite often 22). */
  sourceMaxZoom: number
  /** Keep map zoom within native tiles to avoid soft upscaled rasters (OSM). */
  mapMaxZoom: number
  defaultZoom: number
}

function parseTileSize(raw: string | undefined): 256 | 512 {
  if (raw === '512' || raw === '256') {
    return raw === '512' ? 512 : 256
  }
  if (raw) {
    const n = parseInt(raw, 10)
    if (n === 512) return 512
    if (n === 256) return 256
  }
  return 256
}

function parseInitialZoom(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback
  const z = parseFloat(raw)
  if (!Number.isFinite(z) || z < 0 || z > 24) return fallback
  return z
}

function parseHandoffZoom(raw: string | undefined, fallback: number): number {
  const z = parseInt(raw ?? '', 10)
  if (!Number.isFinite(z) || z < 1 || z > 22) return fallback
  return z
}

const GOOGLE_RASTER_ATTRIBUTION = 'Imagery © Google'

export type HybridBasemapConfig = {
  handoffZoom: number
  /** Low layer visible for zoom <= this value */
  lowLayerMaxZoom: number
  /** Google layer visible for zoom >= this value */
  googleLayerMinZoom: number
  lowTiles: string[]
  lowAttribution: string
  googleAttribution: string
  combinedFooterAttribution: string
  lowTileSize: 256 | 512
  googleTileSize: 256
  lowSourceMaxZoom: number
  googleSourceMaxZoom: number
  mapMaxZoom: number
  defaultZoom: number
}

/**
 * Structural checks only (no live session). Used to decide hybrid vs single basemap.
 */
export function isHybridBasemapConfigured(): boolean {
  const key = import.meta.env.VITE_GOOGLE_TILES_KEY?.trim()
  const sessionUrl = resolveGoogleTilesSessionUrl()
  const lowTemplate =
    import.meta.env.VITE_MAPTILER_TILE_TEMPLATE?.trim() ||
    import.meta.env.VITE_SATELLITE_TILE_TEMPLATE?.trim()
  return Boolean(key && sessionUrl && lowTemplate)
}

/**
 * Hybrid: MapTiler (or legacy satellite template) below handoff zoom, Google satellite at/above.
 * Returns null when required env is missing.
 */
export function getHybridBasemapConfig(): HybridBasemapConfig | null {
  if (!isHybridBasemapConfigured()) return null

  const handoffZoom = parseHandoffZoom(
    import.meta.env.VITE_TILE_HANDOFF_ZOOM,
    16
  )
  // MapLibre maxzoom is exclusive: layer visible at [minzoom, maxzoom).
  // Set lowLayerMaxZoom = handoffZoom so low tiles show at zoom < handoffZoom,
  // and Google tiles start at zoom >= handoffZoom. No gap.
  const lowLayerMaxZoom = handoffZoom
  if (handoffZoom < 1) return null

  const lowTiles = [
    import.meta.env.VITE_MAPTILER_TILE_TEMPLATE?.trim() ||
      import.meta.env.VITE_SATELLITE_TILE_TEMPLATE!.trim(),
  ]

  let lowAttribution =
    import.meta.env.VITE_MAPTILER_ATTRIBUTION?.trim() ||
    import.meta.env.VITE_MAP_ATTRIBUTION?.trim() ||
    ''
  if (!lowAttribution) {
    if (import.meta.env.DEV) {
      console.warn(
        '[map] Hybrid basemap: set VITE_MAPTILER_ATTRIBUTION or VITE_MAP_ATTRIBUTION for the low-zoom layer.'
      )
    }
    lowAttribution = 'Set VITE_MAPTILER_ATTRIBUTION (low-zoom provider ToS).'
  }

  const lowTileSize = parseTileSize(import.meta.env.VITE_RASTER_TILE_SIZE)
  const defaultZoom = parseInitialZoom(
    import.meta.env.VITE_MAP_INITIAL_ZOOM,
    12
  )

  return {
    handoffZoom,
    lowLayerMaxZoom,
    googleLayerMinZoom: handoffZoom,
    lowTiles,
    lowAttribution,
    googleAttribution: GOOGLE_RASTER_ATTRIBUTION,
    combinedFooterAttribution: `${lowAttribution} · ${GOOGLE_RASTER_ATTRIBUTION}`,
    lowTileSize,
    googleTileSize: 256,
    lowSourceMaxZoom: lowLayerMaxZoom,
    googleSourceMaxZoom: 22,
    mapMaxZoom: 22,
    defaultZoom,
  }
}

/** When hybrid session fails, use MapTiler-only basemap with full zoom range. */
export function singleBasemapFromHybridLow(
  hybrid: HybridBasemapConfig
): RasterMapConfig {
  return {
    tiles: hybrid.lowTiles,
    attribution: hybrid.lowAttribution,
    mode: 'satellite',
    tileSize: hybrid.lowTileSize,
    sourceMaxZoom: 22,
    mapMaxZoom: 22,
    defaultZoom: hybrid.defaultZoom,
  }
}

export function buildHybridRasterStyleSpec(
  config: HybridBasemapConfig
): StyleSpecification {
  return {
    version: 8,
    sources: {
      'raster-low': {
        type: 'raster',
        tiles: config.lowTiles,
        tileSize: config.lowTileSize,
        maxzoom: config.lowSourceMaxZoom,
        attribution: config.lowAttribution,
      },
      'raster-google': {
        type: 'raster',
        tiles: [googleSatelliteTileTemplate()],
        tileSize: config.googleTileSize,
        minzoom: config.googleLayerMinZoom,
        maxzoom: config.googleSourceMaxZoom,
        attribution: config.googleAttribution,
      },
    },
    layers: [
      {
        id: 'basemap-low',
        type: 'raster',
        source: 'raster-low',
        minzoom: 0,
        maxzoom: config.lowLayerMaxZoom,
      },
      {
        id: 'basemap-google',
        type: 'raster',
        source: 'raster-google',
        minzoom: config.googleLayerMinZoom,
        maxzoom: config.googleSourceMaxZoom,
      },
    ],
  }
}

/**
 * Raster basemap: MapTiler Satellite (or any XYZ template) when
 * `VITE_SATELLITE_TILE_TEMPLATE` is set; otherwise OSM for keyless dev.
 */
export function getRasterMapConfig(): RasterMapConfig {
  const template = import.meta.env.VITE_SATELLITE_TILE_TEMPLATE?.trim()
  const tileSize = parseTileSize(import.meta.env.VITE_RASTER_TILE_SIZE)

  if (!template) {
    const sourceMaxZoom = 19
    return {
      tiles: [OSM_TILE_URL],
      attribution: OSM_ATTRIBUTION,
      mode: 'osm',
      tileSize,
      sourceMaxZoom,
      mapMaxZoom: sourceMaxZoom,
      defaultZoom: parseInitialZoom(
        import.meta.env.VITE_MAP_INITIAL_ZOOM,
        11
      ),
    }
  }

  let attribution = import.meta.env.VITE_MAP_ATTRIBUTION?.trim() ?? ''
  if (!attribution) {
    if (import.meta.env.DEV) {
      console.warn(
        '[map] VITE_SATELLITE_TILE_TEMPLATE is set but VITE_MAP_ATTRIBUTION is empty. ' +
          'Set VITE_MAP_ATTRIBUTION to comply with your provider terms (e.g. MapTiler).'
      )
    }
    attribution = FALLBACK_SATELLITE_ATTRIBUTION
  }

  const sourceMaxZoom = 22
  return {
    tiles: [template],
    attribution,
    mode: 'satellite',
    tileSize,
    sourceMaxZoom,
    mapMaxZoom: sourceMaxZoom,
    defaultZoom: parseInitialZoom(
      import.meta.env.VITE_MAP_INITIAL_ZOOM,
      12
    ),
  }
}

export function buildRasterStyleSpec(
  config: RasterMapConfig
): StyleSpecification {
  const sourceId =
    config.mode === 'satellite' ? 'raster-satellite' : 'raster-osm'
  const layerId = config.mode === 'satellite' ? 'satellite' : 'osm'

  return {
    version: 8,
    sources: {
      [sourceId]: {
        type: 'raster',
        tiles: config.tiles,
        tileSize: config.tileSize,
        maxzoom: config.sourceMaxZoom,
        attribution: config.attribution,
      },
    },
    layers: [
      {
        id: layerId,
        type: 'raster',
        source: sourceId,
      },
    ],
  }
}
