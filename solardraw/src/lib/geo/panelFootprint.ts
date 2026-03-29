import type { Feature, Polygon } from 'geojson'

/**
 * Approximate meters → degrees at a given latitude (~1–2% error at mid-latitudes).
 * Long edge of panel should align with local E/W and N/S in meter space before rotation.
 */
function metersToLng(meters: number, latDeg: number): number {
  const cosLat = Math.cos((latDeg * Math.PI) / 180)
  const denom = 111_320 * Math.max(cosLat, 0.01)
  return meters / denom
}

function metersToLat(meters: number): number {
  return meters / 111_320
}

/**
 * Rectangle in local meters: width = X axis (east), height = Y axis (north),
 * centered at origin, then rotated by `rotationDeg` clockwise from north.
 * Corners returned as [lng, lat] in WGS84.
 */
export function panelCornersLngLat(
  centerLng: number,
  centerLat: number,
  widthMm: number,
  heightMm: number,
  rotationDeg: number
): [number, number][] {
  const w = widthMm / 1000
  const h = heightMm / 1000
  const hw = w / 2
  const hh = h / 2
  const rad = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)

  const localCorners: [number, number][] = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ]

  const corners: [number, number][] = localCorners.map(([xm, ym]) => {
    const rx = xm * cos - ym * sin
    const ry = xm * sin + ym * cos
    const dLng = metersToLng(rx, centerLat)
    const dLat = metersToLat(ry)
    return [centerLng + dLng, centerLat + dLat]
  })

  corners.push(corners[0])
  return corners
}

export function createPanelFootprintFeature(
  centerLng: number,
  centerLat: number,
  widthMm: number,
  heightMm: number,
  rotationDeg: number
): Feature<Polygon> {
  const ring = panelCornersLngLat(centerLng, centerLat, widthMm, heightMm, rotationDeg)
  return {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [ring],
    },
    properties: {},
  }
}
