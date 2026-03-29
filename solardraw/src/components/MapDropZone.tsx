import type { LegacyRef, ReactNode } from 'react'
import { useContext } from 'react'
import { useDrop } from 'react-dnd'
import { MapInstanceContext } from '../map/mapInstanceContext'
import { useWorkspace } from '../workspace/workspaceContext'
import { CATALOG_ITEM_TYPE, type CatalogDragPayload } from './catalogDnD'

export function MapDropZone({ children }: { children: ReactNode }) {
  const map = useContext(MapInstanceContext)
  const { tryAddPlacement, clearPlacementError } = useWorkspace()

  const [{ isOver }, dropRef] = useDrop(
    () => ({
      accept: CATALOG_ITEM_TYPE,
      drop: (item: CatalogDragPayload, monitor) => {
        if (!map) return
        clearPlacementError()
        const offset = monitor.getClientOffset()
        if (!offset) return
        const rect = map.getContainer().getBoundingClientRect()
        const x = offset.x - rect.left
        const y = offset.y - rect.top
        const ll = map.unproject([x, y])
        tryAddPlacement({
          solarPanelId: item.solarPanelId,
          lng: ll.lng,
          lat: ll.lat,
          widthMm: item.widthMm,
          heightMm: item.heightMm,
        })
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
    }),
    [map, tryAddPlacement, clearPlacementError]
  )

  return (
    <div
      ref={dropRef as unknown as LegacyRef<HTMLDivElement>}
      className={`relative flex min-h-0 flex-1 flex-col p-2 md:p-3 ${
        isOver
          ? 'ring-2 ring-violet-500/60 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
          : ''
      }`}
    >
      {children}
    </div>
  )
}
