import type { LegacyRef, ReactNode } from 'react'
import { useDrop } from 'react-dnd'
import { ITEM_TYPE } from './CatalogDragItem'

export function MapDropZone({ children }: { children: ReactNode }) {
  const [{ isOver }, dropRef] = useDrop(
    () => ({
      accept: ITEM_TYPE,
      drop: () => {
        /* Epic 4: map coordinates from screen position */
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
    }),
    []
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
