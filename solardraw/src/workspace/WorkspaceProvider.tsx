import type { Map } from 'maplibre-gl'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { usePolygonState } from '../hooks/usePolygonState'
import { usePlacementState } from '../hooks/usePlacementState'
import { createPanelFootprintFeature } from '../lib/geo/panelFootprint'
import { validateNewPlacement } from '../lib/geo/placementValidation'
import { WorkspaceContext, type MapInteractionMode } from './workspaceContext'

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const polygonStore = usePolygonState()
  const placement = usePlacementState()
  const [map, setMap] = useState<Map | null>(null)
  const [interactionMode, setInteractionMode] = useState<MapInteractionMode>('idle')
  const [placementError, setPlacementError] = useState<string | null>(null)

  const clearPlacementError = useCallback(() => setPlacementError(null), [])

  const tryAddPlacement = useCallback(
    (args: {
      solarPanelId: number
      lng: number
      lat: number
      widthMm: number
      heightMm: number
    }) => {
      const footprint = createPanelFootprintFeature(
        args.lng,
        args.lat,
        args.widthMm,
        args.heightMm,
        0
      )
      const msg = validateNewPlacement(
        footprint,
        polygonStore.polygons,
        placement.placements
      )
      if (msg) {
        setPlacementError(msg)
        return false
      }
      setPlacementError(null)
      placement.addPlacement({
        solarPanelId: args.solarPanelId,
        lng: args.lng,
        lat: args.lat,
        rotationDeg: 0,
        widthMm: args.widthMm,
        heightMm: args.heightMm,
      })
      return true
    },
    [polygonStore, placement]
  )

  const updatePlacementRotation = useCallback(
    (id: string, rotationDeg: number) => {
      const p = placement.placements.find((x) => x.id === id)
      if (!p) return false
      const footprint = createPanelFootprintFeature(
        p.lng,
        p.lat,
        p.widthMm,
        p.heightMm,
        rotationDeg
      )
      const msg = validateNewPlacement(
        footprint,
        polygonStore.polygons,
        placement.placements,
        id
      )
      if (msg) {
        setPlacementError(msg)
        return false
      }
      setPlacementError(null)
      placement.replacePlacement(id, { ...p, rotationDeg })
      return true
    },
    [polygonStore, placement]
  )

  const updatePlacementPosition = useCallback(
    (id: string, lng: number, lat: number) => {
      const p = placement.placements.find((x) => x.id === id)
      if (!p) return false
      const footprint = createPanelFootprintFeature(
        lng,
        lat,
        p.widthMm,
        p.heightMm,
        p.rotationDeg
      )
      const msg = validateNewPlacement(
        footprint,
        polygonStore.polygons,
        placement.placements,
        id
      )
      if (msg) {
        setPlacementError(msg)
        return false
      }
      setPlacementError(null)
      placement.replacePlacement(id, { ...p, lng, lat })
      return true
    },
    [polygonStore, placement]
  )

  const clearSiteAndPlacements = useCallback(() => {
    polygonStore.clearAll()
    placement.clearPlacements()
    setPlacementError(null)
  }, [polygonStore, placement])

  const value = useMemo(
    () => ({
      map,
      setMap,
      interactionMode,
      setInteractionMode,
      polygonStore,
      placements: placement.placements,
      selectedPlacementId: placement.selectedPlacementId,
      selectPlacement: placement.selectPlacement,
      tryAddPlacement,
      updatePlacementRotation,
      updatePlacementPosition,
      removePlacement: placement.removePlacement,
      clearPlacements: placement.clearPlacements,
      clearSiteAndPlacements,
      placementError,
      clearPlacementError,
    }),
    [
      map,
      interactionMode,
      polygonStore,
      placement.placements,
      placement.selectedPlacementId,
      placement.selectPlacement,
      placement.removePlacement,
      placement.clearPlacements,
      tryAddPlacement,
      updatePlacementRotation,
      updatePlacementPosition,
      clearSiteAndPlacements,
      placementError,
      clearPlacementError,
    ]
  )

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  )
}
