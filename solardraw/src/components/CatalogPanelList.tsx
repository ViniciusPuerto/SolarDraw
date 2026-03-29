import type { LegacyRef } from 'react'
import { useDrag } from 'react-dnd'
import type { SolarPanel } from '../types/solarPanel'
import { CATALOG_ITEM_TYPE, type CatalogDragPayload } from './catalogDnD'

function CatalogPanelCard({ panel }: { panel: SolarPanel }) {
  const [{ isDragging }, dragRef] = useDrag(
    () => ({
      type: CATALOG_ITEM_TYPE,
      item: (): CatalogDragPayload => ({
        type: CATALOG_ITEM_TYPE,
        solarPanelId: panel.id,
        widthMm: panel.width_mm,
        heightMm: panel.height_mm,
        label: panel.name,
      }),
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [panel.id, panel.width_mm, panel.height_mm, panel.name]
  )

  const dims = `${(panel.width_mm / 1000).toFixed(2)} × ${(panel.height_mm / 1000).toFixed(2)} m`
  const price = (panel.price_cents / 100).toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })

  return (
    <div
      ref={dragRef as unknown as LegacyRef<HTMLDivElement>}
      className={`cursor-grab rounded-md border border-slate-200 bg-white px-2.5 py-2 text-left text-xs shadow-sm select-none dark:border-slate-600 dark:bg-slate-800 ${
        isDragging ? 'opacity-60' : ''
      }`}
      role="button"
      tabIndex={0}
      aria-label={`Drag ${panel.manufacturer} ${panel.name} onto the map`}
    >
      <div className="font-medium text-slate-900 dark:text-slate-100">{panel.name}</div>
      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{panel.manufacturer}</div>
      <div className="mt-1 space-y-0.5 text-[10px] text-slate-600 dark:text-slate-300">
        <div>{panel.power_watts} W · {dims}</div>
        <div>{price}</div>
      </div>
    </div>
  )
}

export function CatalogPanelList({ panels }: { panels: SolarPanel[] }) {
  return (
    <ul className="flex max-h-[min(40vh,320px)] flex-col gap-2 overflow-y-auto pr-0.5">
      {panels.map((panel) => (
        <li key={panel.id}>
          <CatalogPanelCard panel={panel} />
        </li>
      ))}
    </ul>
  )
}
