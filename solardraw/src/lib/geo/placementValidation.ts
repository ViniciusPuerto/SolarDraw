import * as turf from '@turf/turf'
import type { Feature, Polygon } from 'geojson'
import type { SitePolygon } from '../../hooks/usePolygonState'
import { createPanelFootprintFeature } from './panelFootprint'

export interface PlacementLike {
  id: string
  lng: number
  lat: number
  rotationDeg: number
  widthMm: number
  heightMm: number
}

export function footprintForPlacement(p: PlacementLike): Feature<Polygon> {
  return createPanelFootprintFeature(
    p.lng,
    p.lat,
    p.widthMm,
    p.heightMm,
    p.rotationDeg
  )
}

/**
 * Footprint must lie entirely within at least one site polygon.
 */
export function isWithinAnySite(
  footprint: Feature<Polygon>,
  sites: SitePolygon[]
): boolean {
  if (sites.length === 0) return false
  return sites.some((site) => {
    try {
      return turf.booleanWithin(footprint, site as Feature<Polygon>)
    } catch {
      return false
    }
  })
}

/**
 * True if footprint overlaps any other footprint (shared edges may count as overlap in Turf).
 */
export function overlapsAnyOther(
  footprint: Feature<Polygon>,
  others: Feature<Polygon>[]
): boolean {
  for (const o of others) {
    try {
      if (turf.booleanOverlap(footprint, o)) return true
    } catch {
      /* ignore degenerate */
    }
  }
  return false
}

export function validateNewPlacement(
  footprint: Feature<Polygon>,
  sites: SitePolygon[],
  existing: PlacementLike[],
  excludeId?: string
): string | null {
  if (sites.length === 0) {
    return 'Draw a site area on the map before placing panels.'
  }
  if (!isWithinAnySite(footprint, sites)) {
    return 'Panel must lie completely inside a site area.'
  }
  const otherFootprints = existing
    .filter((p) => p.id !== excludeId)
    .map(footprintForPlacement)
  if (overlapsAnyOther(footprint, otherFootprints)) {
    return 'Panel overlaps another panel. Try a different position.'
  }
  return null
}
