import type { StyleSpecification } from 'maplibre-gl'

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
}

/**
 * Raster basemap: MapTiler Satellite (or any XYZ template) when
 * `VITE_SATELLITE_TILE_TEMPLATE` is set; otherwise OSM for keyless dev.
 */
export function getRasterMapConfig(): RasterMapConfig {
  const template = import.meta.env.VITE_SATELLITE_TILE_TEMPLATE?.trim()

  if (!template) {
    return {
      tiles: [OSM_TILE_URL],
      attribution: OSM_ATTRIBUTION,
      mode: 'osm',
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

  return {
    tiles: [template],
    attribution,
    mode: 'satellite',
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
        tileSize: 256,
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
