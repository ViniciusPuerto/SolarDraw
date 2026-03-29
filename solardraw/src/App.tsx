import { useCallback, useEffect, useState } from 'react'
import { CatalogPanelList } from './components/CatalogPanelList'
import { MapDropZone } from './components/MapDropZone'
import { MapView } from './components/MapView'
import { PlacementToolbar } from './components/PlacementToolbar'
import { fetchSolarPanels } from './lib/api/solarPanels'
import { threeRevision } from './lib/bundle-check'
import { MapInstanceProvider } from './map/MapInstanceProvider'
import type { SolarPanel } from './types/solarPanel'
import { useWorkspace } from './workspace/workspaceContext'

export default function App() {
  const apiBase = import.meta.env.VITE_API_BASE_URL?.trim() ?? ''
  const { map } = useWorkspace()

  const [panels, setPanels] = useState<SolarPanel[] | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)

  const loadCatalog = useCallback(() => {
    if (!apiBase) {
      setCatalogError('Set VITE_API_BASE_URL to load the catalog.')
      setPanels([])
      return
    }
    setCatalogError(null)
    setPanels(null)
    fetchSolarPanels(apiBase)
      .then((data) => {
        setPanels(data)
      })
      .catch((e: Error) => {
        setCatalogError(e.message ?? 'Failed to load catalog')
        setPanels([])
      })
  }, [apiBase])

  useEffect(() => {
    queueMicrotask(() => loadCatalog())
  }, [loadCatalog])

  return (
    <div className="flex h-svh min-h-0 flex-col bg-slate-50 text-slate-900 md:flex-row dark:bg-slate-950 dark:text-slate-100">
      <aside className="flex w-full shrink-0 flex-col gap-3 border-b border-slate-200 p-4 md:w-72 md:border-r md:border-b-0 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Solardraw</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Epic 4 — Drag panels from the catalog onto a drawn site area.
          </p>
        </div>
        <section aria-label="Catalog">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Catalog
          </h2>
          {panels === null && !catalogError ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading panels…</p>
          ) : null}
          {catalogError ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-2 py-2 text-[11px] text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
              <p>{catalogError}</p>
              <button
                type="button"
                onClick={loadCatalog}
                className="mt-2 rounded border border-amber-300 bg-white px-2 py-1 text-[11px] font-medium dark:border-amber-800 dark:bg-slate-900"
              >
                Retry
              </button>
            </div>
          ) : null}
          {panels && panels.length === 0 && !catalogError ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No panels in catalog.</p>
          ) : null}
          {panels && panels.length > 0 ? <CatalogPanelList panels={panels} /> : null}
        </section>
        <PlacementToolbar />
        <p className="mt-auto text-xs text-slate-400 dark:text-slate-500">
          API:{' '}
          <code className="rounded bg-slate-200/80 px-1 dark:bg-slate-800">
            {apiBase || '(set VITE_API_BASE_URL)'}
          </code>
        </p>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <MapInstanceProvider map={map}>
          <MapDropZone>
            <MapView />
          </MapDropZone>
        </MapInstanceProvider>
        <footer className="shrink-0 border-t border-slate-200 px-3 py-2 text-center text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
          Three.js r{threeRevision} · MapLibre · @turf/turf
        </footer>
      </main>
    </div>
  )
}
