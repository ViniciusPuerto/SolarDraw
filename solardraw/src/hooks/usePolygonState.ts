import { useState, useCallback, useMemo } from 'react'

export const POLYGON_COLORS = [
  { id: 'green', label: 'Green', fill: 'rgba(34, 197, 94, 0.25)', stroke: '#22c55e' },
  { id: 'blue', label: 'Blue', fill: 'rgba(59, 130, 246, 0.25)', stroke: '#3b82f6' },
  { id: 'red', label: 'Red', fill: 'rgba(239, 68, 68, 0.25)', stroke: '#ef4444' },
  { id: 'yellow', label: 'Yellow', fill: 'rgba(234, 179, 8, 0.25)', stroke: '#eab308' },
  { id: 'purple', label: 'Purple', fill: 'rgba(168, 85, 247, 0.25)', stroke: '#a855f7' },
  { id: 'orange', label: 'Orange', fill: 'rgba(249, 115, 22, 0.25)', stroke: '#f97316' },
] as const

export type PolygonColorId = (typeof POLYGON_COLORS)[number]['id']

export interface SitePolygon {
  type: 'Feature'
  geometry: {
    type: 'Polygon'
    coordinates: number[][][]
  }
  properties: {
    id: string
    drawFeatureId: string
    color: PolygonColorId
    createdAt: string
  }
}

export interface PolygonStore {
  polygons: SitePolygon[]
  selectedId: string | null
  addPolygon: (polygon: SitePolygon) => void
  updatePolygon: (id: string, coordinates: number[][][]) => void
  removePolygon: (id: string) => void
  removeByDrawFeatureId: (drawFeatureId: string) => void
  selectPolygon: (id: string | null) => void
  clearAll: () => void
  getByDrawFeatureId: (drawFeatureId: string) => SitePolygon | undefined
}

export function usePolygonState(): PolygonStore {
  const [polygons, setPolygons] = useState<SitePolygon[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const addPolygon = useCallback((polygon: SitePolygon) => {
    setPolygons((prev) => [...prev, polygon])
    setSelectedId(polygon.properties.id)
  }, [])

  const updatePolygon = useCallback((id: string, coordinates: number[][][]) => {
    setPolygons((prev) =>
      prev.map((p) =>
        p.properties.id === id
          ? { ...p, geometry: { ...p.geometry, coordinates } }
          : p
      )
    )
  }, [])

  const removePolygon = useCallback((id: string) => {
    setPolygons((prev) => prev.filter((p) => p.properties.id !== id))
    setSelectedId((prev) => (prev === id ? null : prev))
  }, [])

  const removeByDrawFeatureId = useCallback((drawFeatureId: string) => {
    setPolygons((prev) => {
      const match = prev.find((p) => p.properties.drawFeatureId === drawFeatureId)
      if (!match) return prev
      setSelectedId((sel) => (sel === match.properties.id ? null : sel))
      return prev.filter((p) => p.properties.drawFeatureId !== drawFeatureId)
    })
  }, [])

  const selectPolygon = useCallback((id: string | null) => {
    setSelectedId(id)
  }, [])

  const clearAll = useCallback(() => {
    setPolygons([])
    setSelectedId(null)
  }, [])

  const getByDrawFeatureId = useCallback(
    (drawFeatureId: string) =>
      polygons.find((p) => p.properties.drawFeatureId === drawFeatureId),
    [polygons]
  )

  return useMemo(
    () => ({
      polygons,
      selectedId,
      addPolygon,
      updatePolygon,
      removePolygon,
      removeByDrawFeatureId,
      selectPolygon,
      clearAll,
      getByDrawFeatureId,
    }),
    [
      polygons,
      selectedId,
      addPolygon,
      updatePolygon,
      removePolygon,
      removeByDrawFeatureId,
      selectPolygon,
      clearAll,
      getByDrawFeatureId,
    ]
  )
}

export function createSitePolygon(
  coordinates: number[][][],
  drawFeatureId: string,
  color: PolygonColorId
): SitePolygon {
  return {
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates },
    properties: {
      id: `polygon_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      drawFeatureId,
      color,
      createdAt: new Date().toISOString(),
    },
  }
}

export function getColorDef(colorId: PolygonColorId) {
  return POLYGON_COLORS.find((c) => c.id === colorId) ?? POLYGON_COLORS[0]
}
