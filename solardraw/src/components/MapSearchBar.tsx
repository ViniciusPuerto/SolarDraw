import maplibregl from 'maplibre-gl'
import { type FormEvent, useCallback, useRef, useState } from 'react'
import { searchPlace } from '../lib/geocoding/nominatim'
import { useMapInstance } from '../map/useMapInstance'

/** Minimum ms between Nominatim requests (policy-friendly). */
const THROTTLE_MS = 1100

export function MapSearchBar() {
  const map = useMapInstance()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const lastRequestAt = useRef(0)

  const submit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault()
      setMessage(null)
      if (!map) return

      const q = query.trim()
      if (!q) {
        setMessage('Enter a place name.')
        return
      }

      const now = Date.now()
      if (now - lastRequestAt.current < THROTTLE_MS) {
        setMessage('Please wait a moment before searching again.')
        return
      }
      lastRequestAt.current = now

      setLoading(true)
      const result = await searchPlace(q)
      setLoading(false)

      if (!result.ok) {
        setMessage(result.error)
        return
      }

      const { hit } = result
      const lon = Number.parseFloat(hit.lon)
      const lat = Number.parseFloat(hit.lat)
      if (Number.isNaN(lon) || Number.isNaN(lat)) {
        setMessage('Invalid coordinates in result.')
        return
      }

      const bbox = hit.boundingbox
      if (
        bbox &&
        bbox.length === 4 &&
        bbox.every((s) => !Number.isNaN(Number.parseFloat(s)))
      ) {
        const [south, north, west, east] = bbox.map(Number.parseFloat)
        map.fitBounds(
          new maplibregl.LngLatBounds(
            [west, south],
            [east, north]
          ),
          { padding: 48, maxZoom: 16, duration: 1200 }
        )
      } else {
        map.flyTo({
          center: [lon, lat],
          zoom: 12,
          essential: true,
        })
      }
    },
    [map, query]
  )

  if (!map) return null

  return (
    <div className="pointer-events-auto flex min-w-0 max-w-[min(100%,320px)] flex-col gap-1">
      <form
        onSubmit={submit}
        className="flex gap-1 rounded-md border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-sm dark:border-slate-600 dark:bg-slate-900/95"
      >
        <label htmlFor="map-place-search" className="sr-only">
          Search for a place
        </label>
        <input
          id="map-place-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search place…"
          disabled={loading}
          className="min-w-0 flex-1 rounded bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-60 dark:bg-violet-500 dark:hover:bg-violet-600"
        >
          {loading ? '…' : 'Go'}
        </button>
      </form>
      {message ? (
        <p
          className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-100"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
