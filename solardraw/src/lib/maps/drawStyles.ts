import { POLYGON_COLORS, type PolygonColorId, type SitePolygon } from '../../hooks/usePolygonState'
import type maplibregl from 'maplibre-gl'

const COLORED_SOURCE = 'site-polygons'
const COLORED_FILL_LAYER = 'site-polygons-fill'
const COLORED_STROKE_LAYER = 'site-polygons-stroke'

/**
 * Minimal Draw styles — nearly invisible so our independent colored
 * layers provide the visual feedback. Draw still needs *some* styles
 * for vertex handles and the guide line while drawing.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildDrawStyles(): any[] {
  return [
    // Polygon fill — very faint so the colored layer shows through
    {
      id: 'gl-draw-polygon-fill-inactive',
      type: 'fill',
      filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
      paint: { 'fill-color': '#000', 'fill-opacity': 0.01 },
    },
    {
      id: 'gl-draw-polygon-fill-active',
      type: 'fill',
      filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
      paint: { 'fill-color': '#000', 'fill-opacity': 0.03 },
    },
    // Polygon stroke — hidden (colored layer draws it)
    {
      id: 'gl-draw-polygon-stroke-inactive',
      type: 'line',
      filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
      paint: { 'line-color': '#000', 'line-width': 0 },
    },
    {
      id: 'gl-draw-polygon-stroke-active',
      type: 'line',
      filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
      paint: { 'line-color': '#000', 'line-width': 0 },
    },
    // Guide line while drawing
    {
      id: 'gl-draw-line-inactive',
      type: 'line',
      filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'LineString'], ['!=', 'mode', 'static']],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#22c55e', 'line-dasharray': [2, 2], 'line-width': 3 },
    },
    {
      id: 'gl-draw-line-active',
      type: 'line',
      filter: ['all', ['==', '$type', 'LineString'], ['==', 'active', 'true']],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#22c55e', 'line-dasharray': [0.2, 2], 'line-width': 3 },
    },
    // Vertices
    {
      id: 'gl-draw-point-stroke-active',
      type: 'circle',
      filter: ['all', ['==', '$type', 'Point'], ['==', 'active', 'true'], ['!=', 'meta', 'midpoint']],
      paint: { 'circle-radius': 7, 'circle-color': '#fff' },
    },
    {
      id: 'gl-draw-point-active',
      type: 'circle',
      filter: ['all', ['==', '$type', 'Point'], ['!=', 'meta', 'midpoint'], ['==', 'active', 'true']],
      paint: { 'circle-radius': 5, 'circle-color': '#22c55e' },
    },
    {
      id: 'gl-draw-point-inactive',
      type: 'circle',
      filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Point'], ['!=', 'meta', 'midpoint']],
      paint: { 'circle-radius': 5, 'circle-color': '#fff', 'circle-stroke-width': 2, 'circle-stroke-color': '#22c55e' },
    },
    // Midpoints
    {
      id: 'gl-draw-point-midpoint',
      type: 'circle',
      filter: ['all', ['==', 'meta', 'midpoint'], ['==', '$type', 'Point']],
      paint: { 'circle-radius': 3, 'circle-color': '#fbb03b' },
    },
  ]
}

/**
 * Initialise an independent GeoJSON source + fill/stroke layers on
 * the map for rendering the colored polygons. Call once after `map.on('load')`.
 */
export function initColoredPolygonLayers(map: maplibregl.Map) {
  if (map.getSource(COLORED_SOURCE)) return

  map.addSource(COLORED_SOURCE, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  })

  // Build match expressions for fill and stroke from the palette
  const fillCases: (string | number)[] = []
  const strokeCases: (string | number)[] = []
  for (const c of POLYGON_COLORS) {
    fillCases.push(c.id, c.fill)
    strokeCases.push(c.id, c.stroke)
  }

  map.addLayer({
    id: COLORED_FILL_LAYER,
    type: 'fill',
    source: COLORED_SOURCE,
    paint: {
      'fill-color': ['match', ['get', 'color'], ...fillCases, POLYGON_COLORS[0].fill] as unknown as string,
      'fill-opacity': 0.3,
    },
  })

  map.addLayer({
    id: COLORED_STROKE_LAYER,
    type: 'line',
    source: COLORED_SOURCE,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['match', ['get', 'color'], ...strokeCases, POLYGON_COLORS[0].stroke] as unknown as string,
      'line-width': 3,
    },
  })
}

/**
 * Sync the polygon store to the independent colored GeoJSON source.
 * Call this whenever `store.polygons` changes.
 */
export function syncColoredPolygons(map: maplibregl.Map, polygons: SitePolygon[]) {
  const source = map.getSource(COLORED_SOURCE) as maplibregl.GeoJSONSource | undefined
  if (!source) return

  const fc: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: polygons.map((p) => ({
      type: 'Feature' as const,
      geometry: p.geometry,
      properties: {
        id: p.properties.id,
        color: p.properties.color,
      },
    })),
  }

  source.setData(fc)
}

/**
 * Clean up the colored polygon layers from the map.
 */
export function removeColoredPolygonLayers(map: maplibregl.Map) {
  if (map.getLayer(COLORED_STROKE_LAYER)) map.removeLayer(COLORED_STROKE_LAYER)
  if (map.getLayer(COLORED_FILL_LAYER)) map.removeLayer(COLORED_FILL_LAYER)
  if (map.getSource(COLORED_SOURCE)) map.removeSource(COLORED_SOURCE)
}

/**
 * Replace a Draw feature with an identical copy that has the
 * `color` user-property baked in.
 *
 * The `suppressEvents` ref is set to `true` during the delete/add
 * cycle so that the caller's draw.create / draw.delete handlers
 * don't fire for this internal bookkeeping.
 *
 * Returns the new feature ID.
 */
export function applyColorToFeature(
  draw: {
    get: (id: string) => GeoJSON.Feature | undefined
    delete: (ids: string | string[]) => void
    add: (geojson: GeoJSON.Feature | GeoJSON.FeatureCollection | GeoJSON.Geometry) => string[]
  },
  featureId: string,
  _color: PolygonColorId,
  suppressEvents: { current: boolean }
): string {
  // We still replace the feature so the Draw store knows about the
  // color property (useful if we later expose it), but the visual
  // coloring is handled by the independent colored layers.
  const feature = draw.get(featureId)
  if (!feature) return featureId

  const colored = {
    ...feature,
    properties: { ...feature.properties, color: _color },
  }

  suppressEvents.current = true
  try {
    draw.delete(featureId)
    const [newId] = draw.add(colored)
    return newId ?? featureId
  } finally {
    suppressEvents.current = false
  }
}
