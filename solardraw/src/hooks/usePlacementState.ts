import { useCallback, useMemo, useState } from 'react'

export interface PanelPlacement {
  id: string
  solarPanelId: number
  lng: number
  lat: number
  rotationDeg: number
  widthMm: number
  heightMm: number
}

function newPlacementId(): string {
  return `pl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function usePlacementState() {
  const [placements, setPlacements] = useState<PanelPlacement[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const addPlacement = useCallback((p: Omit<PanelPlacement, 'id'>) => {
    const id = newPlacementId()
    setPlacements((prev) => [...prev, { ...p, id }])
    setSelectedId(id)
    return id
  }, [])

  const replacePlacement = useCallback((id: string, next: PanelPlacement) => {
    setPlacements((prev) => prev.map((x) => (x.id === id ? next : x)))
  }, [])

  const removePlacement = useCallback((id: string) => {
    setPlacements((prev) => prev.filter((x) => x.id !== id))
    setSelectedId((s) => (s === id ? null : s))
  }, [])

  const selectPlacement = useCallback((id: string | null) => {
    setSelectedId(id)
  }, [])

  const clearPlacements = useCallback(() => {
    setPlacements([])
    setSelectedId(null)
  }, [])

  return useMemo(
    () => ({
      placements,
      selectedPlacementId: selectedId,
      addPlacement,
      replacePlacement,
      removePlacement,
      selectPlacement,
      clearPlacements,
    }),
    [
      placements,
      selectedId,
      addPlacement,
      replacePlacement,
      removePlacement,
      selectPlacement,
      clearPlacements,
    ]
  )
}
