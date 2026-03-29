import type maplibregl from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import type { PanelPlacement } from '../../hooks/usePlacementState'
import { footprintForPlacement } from '../geo/placementValidation'

export const PLACED_PANELS_SOURCE = 'placed-panels'
export const PLACED_PANELS_FILL_LAYER = 'placed-panels-fill'
export const PLACED_PANELS_LINE_LAYER = 'placed-panels-line'

export function initPlacementLayers(map: maplibregl.Map) {
  if (map.getSource(PLACED_PANELS_SOURCE)) return

  map.addSource(PLACED_PANELS_SOURCE, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  })

  map.addLayer({
    id: PLACED_PANELS_FILL_LAYER,
    type: 'fill',
    source: PLACED_PANELS_SOURCE,
    paint: {
      'fill-color': [
        'case',
        ['==', ['get', 'selected'], true],
        'rgba(139, 92, 246, 0.45)',
        'rgba(99, 102, 241, 0.35)',
      ],
    },
  })

  map.addLayer({
    id: PLACED_PANELS_LINE_LAYER,
    type: 'line',
    source: PLACED_PANELS_SOURCE,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': [
        'case',
        ['==', ['get', 'selected'], true],
        '#5b21b6',
        '#4338ca',
      ],
      'line-width': ['case', ['==', ['get', 'selected'], true], 3, 2],
    },
  })
}

export function syncPlacementLayers(
  map: maplibregl.Map,
  placements: PanelPlacement[],
  selectedId: string | null
) {
  const source = map.getSource(PLACED_PANELS_SOURCE) as maplibregl.GeoJSONSource | undefined
  if (!source) return

  const features = placements.map((p) => {
    const fp = footprintForPlacement(p)
    return {
      ...fp,
      id: p.id,
      properties: {
        ...fp.properties,
        placementId: p.id,
        selected: p.id === selectedId,
      },
    }
  })

  const fc: FeatureCollection = {
    type: 'FeatureCollection',
    features,
  }
  source.setData(fc)
}

export function removePlacementLayers(map: maplibregl.Map) {
  if (map.getLayer(PLACED_PANELS_LINE_LAYER)) map.removeLayer(PLACED_PANELS_LINE_LAYER)
  if (map.getLayer(PLACED_PANELS_FILL_LAYER)) map.removeLayer(PLACED_PANELS_FILL_LAYER)
  if (map.getSource(PLACED_PANELS_SOURCE)) map.removeSource(PLACED_PANELS_SOURCE)
}
