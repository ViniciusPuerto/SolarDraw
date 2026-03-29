import { createContext, useContext } from 'react'
import type { Map } from 'maplibre-gl'
import type { PolygonStore } from '../hooks/usePolygonState'
import type { PanelPlacement } from '../hooks/usePlacementState'

export type MapInteractionMode = 'idle' | 'drawing' | 'editing'

export interface WorkspaceContextValue {
  map: Map | null
  setMap: (m: Map | null) => void
  interactionMode: MapInteractionMode
  setInteractionMode: (m: MapInteractionMode) => void
  polygonStore: PolygonStore
  placements: PanelPlacement[]
  selectedPlacementId: string | null
  selectPlacement: (id: string | null) => void
  tryAddPlacement: (args: {
    solarPanelId: number
    lng: number
    lat: number
    widthMm: number
    heightMm: number
  }) => boolean
  updatePlacementRotation: (id: string, rotationDeg: number) => boolean
  updatePlacementPosition: (id: string, lng: number, lat: number) => boolean
  removePlacement: (id: string) => void
  clearPlacements: () => void
  clearSiteAndPlacements: () => void
  placementError: string | null
  clearPlacementError: () => void
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function useWorkspace(): WorkspaceContextValue {
  const v = useContext(WorkspaceContext)
  if (!v) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return v
}
