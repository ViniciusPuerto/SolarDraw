import { useCallback, useState } from 'react'
import { useMapInstance } from '../map/useMapInstance'

function geolocationMessage(code: number): string {
  switch (code) {
    case 1:
      return 'Location access denied. Allow location in your browser settings.'
    case 2:
      return 'Position unavailable. Try again or move outdoors.'
    case 3:
      return 'Location request timed out. Try again.'
    default:
      return 'Could not get your location.'
  }
}

export function MapGeolocateButton() {
  const map = useMapInstance()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const locate = useCallback(() => {
    setMessage(null)

    if (!map) return

    if (!navigator.geolocation) {
      setMessage('Geolocation is not supported in this browser.')
      return
    }

    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { longitude, latitude } = pos.coords
        map.flyTo({
          center: [longitude, latitude],
          zoom: Math.max(map.getZoom(), 14),
          essential: true,
        })
        setLoading(false)
      },
      (err) => {
        setMessage(geolocationMessage(err.code))
        setLoading(false)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 60_000,
        timeout: 12_000,
      }
    )
  }, [map])

  if (!map) return null

  return (
    <div className="pointer-events-auto flex flex-col gap-1">
      <button
        type="button"
        onClick={locate}
        disabled={loading}
        className="rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-left text-sm font-medium text-slate-800 shadow-sm backdrop-blur-sm hover:bg-white disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:bg-slate-900"
      >
        {loading ? 'Locating…' : 'My location'}
      </button>
      {message ? (
        <p
          className="max-w-[220px] rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-100"
          role="alert"
          aria-live="polite"
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
