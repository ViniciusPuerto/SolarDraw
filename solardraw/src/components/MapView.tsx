import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { buildRasterStyleSpec, getRasterMapConfig } from '../config/mapTiles'

export function MapView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const config = useMemo(() => getRasterMapConfig(), [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const map = new maplibregl.Map({
      container: el,
      style: buildRasterStyleSpec(config),
      center: [-47.93, -15.78],
      zoom: 4,
    })

    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.AttributionControl({ compact: true }))

    queueMicrotask(() => map.resize())

    const ro = new ResizeObserver(() => {
      map.resize()
    })
    ro.observe(el)

    return () => {
      ro.disconnect()
      map.remove()
    }
  }, [config])

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
      <div
        ref={containerRef}
        className="min-h-[min(50vh,320px)] min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900 md:min-h-0"
        role="application"
        aria-label="Map"
      />
      <p
        className="shrink-0 px-1 text-center text-[11px] leading-snug text-slate-500 dark:text-slate-400"
        role="contentinfo"
        aria-label="Map attribution"
      >
        {config.attribution}
      </p>
    </div>
  )
}
