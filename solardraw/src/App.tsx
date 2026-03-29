import { CatalogDragItem } from './components/CatalogDragItem'
import { MapDropZone } from './components/MapDropZone'
import { MapView } from './components/MapView'
import { threeRevision } from './lib/bundle-check'

function App() {
  const apiBase = import.meta.env.VITE_API_BASE_URL ?? ''

  return (
    <div className="flex h-svh min-h-0 flex-col bg-slate-50 text-slate-900 md:flex-row dark:bg-slate-950 dark:text-slate-100">
      <aside className="flex w-full shrink-0 flex-col gap-3 border-b border-slate-200 p-4 md:w-72 md:border-r md:border-b-0 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Solardraw</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Phase 0.3 — Tailwind, MapLibre, React DnD, Three, Turf wired.
          </p>
        </div>
        <section aria-label="Catalog">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Catalog
          </h2>
          <CatalogDragItem />
        </section>
        <p className="mt-auto text-xs text-slate-400 dark:text-slate-500">
          API:{' '}
          <code className="rounded bg-slate-200/80 px-1 dark:bg-slate-800">
            {apiBase || '(set VITE_API_BASE_URL)'}
          </code>
        </p>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <MapDropZone>
          <MapView />
        </MapDropZone>
        <footer className="shrink-0 border-t border-slate-200 px-3 py-2 text-center text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
          Three.js r{threeRevision} · MapLibre · @turf/turf
        </footer>
      </main>
    </div>
  )
}

export default App
