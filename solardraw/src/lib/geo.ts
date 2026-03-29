import { booleanPointInPolygon, point } from '@turf/turf'
import type { Polygon } from 'geojson'

export function isLngLatInsidePolygon(
  lng: number,
  lat: number,
  polygon: Polygon
): boolean {
  return booleanPointInPolygon(point([lng, lat]), polygon)
}
