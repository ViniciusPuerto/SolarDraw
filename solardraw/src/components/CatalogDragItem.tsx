import type { LegacyRef } from 'react'
import { useDrag } from 'react-dnd'

const ITEM_TYPE = 'SOLAR_PANEL' as const

export function CatalogDragItem() {
  const [{ isDragging }, dragRef] = useDrag(
    () => ({
      type: ITEM_TYPE,
      item: { id: 'demo-panel', label: 'Demo panel' },
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    []
  )

  return (
    <div
      ref={dragRef as unknown as LegacyRef<HTMLDivElement>}
      className={`cursor-grab rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm select-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ${
        isDragging ? 'opacity-60' : ''
      }`}
      role="button"
      tabIndex={0}
    >
      Demo panel — drag toward the map
    </div>
  )
}

export { ITEM_TYPE }
