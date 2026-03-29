import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildHybridRasterStyleSpec,
  buildRasterStyleSpec,
  getHybridBasemapConfig,
  getRasterMapConfig,
  singleBasemapFromHybridLow,
} from '../config/mapTiles'
import {
  createHybridGoogleTileTransformRequest,
} from '../lib/maps/googleTilesApi'
import { MapInstanceProvider } from '../map/MapInstanceProvider'
import { useGoogleTileSession } from '../map/useGoogleTileSession'
import { MapGeolocateButton } from './MapGeolocateButton'
import { MapSearchBar } from './MapSearchBar'

export function MapView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const singleRaster = useMemo(() => getRasterMapConfig(), [])
  const hybridConfig = useMemo(() => getHybridBasemapConfig(), [])
  const wantHybrid = hybridConfig !== null
  const { state: sessionState } = useGoogleTileSession(wantHybrid)

  const pendingHybridSession =
    wantHybrid &&
    (sessionState.status === 'loading' || sessionState.status === 'idle')

  const hybridSessionReady =
    sessionState.status === 'ready' ? sessionState.session : null

  const hybridServerKeyLen =
    sessionState.status === 'ready' ? sessionState.serverKeyLen : undefined

  const hybridSessionFailed = sessionState.status === 'error'

  const footerAttribution = useMemo(() => {
    if (!hybridConfig) return singleRaster.attribution
    if (hybridSessionReady) return hybridConfig.combinedFooterAttribution
    if (hybridSessionFailed) {
      return singleBasemapFromHybridLow(hybridConfig).attribution
    }
    return hybridConfig.combinedFooterAttribution
  }, [
    hybridConfig,
    hybridSessionReady,
    hybridSessionFailed,
    singleRaster.attribution,
  ])

  const sessionErrorMessage =
    hybridSessionFailed && hybridConfig ? sessionState.message : null

  const [map, setMap] = useState<maplibregl.Map | null>(null)

  useEffect(() => {
    if (pendingHybridSession) return

    const el = containerRef.current
    if (!el) return

    const googleKey = import.meta.env.VITE_GOOGLE_TILES_KEY?.trim() ?? ''

    if (
      import.meta.env.DEV &&
      hybridConfig &&
      hybridSessionReady &&
      googleKey.length > 0 &&
      googleKey.length < 35
    ) {
      console.warn(
        '[map] VITE_GOOGLE_TILES_KEY looks too short for a Google Maps API key (~39 chars). ' +
          'Tile requests use this value with the session from Rails; it must match GOOGLE_MAPS_API_KEY exactly or Google returns API_KEY_INVALID.'
      )
    }

    if (
      import.meta.env.DEV &&
      hybridConfig &&
      hybridSessionReady &&
      hybridServerKeyLen != null &&
      googleKey.length > 0 &&
      googleKey.length !== hybridServerKeyLen
    ) {
      console.error(
        `[map] VITE_GOOGLE_TILES_KEY length (${googleKey.length}) does not match ` +
          `server GOOGLE_MAPS_API_KEY length (${hybridServerKeyLen}). They must be the same string or Google returns API_KEY_INVALID on tiles.`
      )
    }

    let style: maplibregl.StyleSpecification
    let defaultZoom: number
    let maxZoom: number
    let transformRequest: maplibregl.RequestTransformFunction | undefined

    if (hybridConfig && hybridSessionReady) {
      style = buildHybridRasterStyleSpec(hybridConfig)
      defaultZoom = hybridConfig.defaultZoom
      maxZoom = hybridConfig.mapMaxZoom
      const sessionSnap = hybridSessionReady
      transformRequest = createHybridGoogleTileTransformRequest(
        () => sessionSnap,
        () => googleKey
      )
    } else if (hybridConfig && hybridSessionFailed) {
      const fb = singleBasemapFromHybridLow(hybridConfig)
      style = buildRasterStyleSpec(fb)
      defaultZoom = fb.defaultZoom
      maxZoom = fb.mapMaxZoom
    } else {
      style = buildRasterStyleSpec(singleRaster)
      defaultZoom = singleRaster.defaultZoom
      maxZoom = singleRaster.mapMaxZoom
    }

    const instance = new maplibregl.Map({
      container: el,
      style,
      center: [-47.93, -15.78],
      zoom: defaultZoom,
      maxZoom,
      canvasContextAttributes: { antialias: true },
      pixelRatio: window.devicePixelRatio || 1,
      transformRequest,
    })

    instance.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'top-right'
    )
    instance.addControl(new maplibregl.AttributionControl({ compact: true }))

    setMap(instance)
    queueMicrotask(() => instance.resize())

    const onWinResize = () => {
      instance.resize()
    }
    window.addEventListener('resize', onWinResize)

    const ro = new ResizeObserver(() => {
      instance.resize()
    })
    ro.observe(el)

    return () => {
      window.removeEventListener('resize', onWinResize)
      ro.disconnect()
      setMap(null)
      instance.remove()
    }
  }, [
    pendingHybridSession,
    hybridConfig,
    hybridSessionReady,
    hybridServerKeyLen,
    hybridSessionFailed,
    singleRaster,
  ])

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
      <MapInstanceProvider map={map}>
        <div className="relative min-h-[min(50vh,320px)] min-w-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900 md:min-h-0">
          <div className="absolute inset-0 min-h-0 min-w-0">
            <div
              ref={containerRef}
              className="h-full min-h-0 w-full"
              role="application"
              aria-label="Map"
            />
          </div>
          {pendingHybridSession ? (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-slate-600 dark:bg-slate-900/80 dark:text-slate-300"
              aria-live="polite"
            >
              Loading high-resolution map…
            </div>
          ) : null}
          {sessionErrorMessage ? (
            <div
              className="absolute left-2 right-2 top-14 z-10 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-center text-[11px] text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100"
              role="alert"
            >
              Google tiles unavailable ({sessionErrorMessage}). Using MapTiler
              only.
            </div>
          ) : null}
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col gap-2">
            <MapSearchBar />
            <MapGeolocateButton />
          </div>
        </div>
      </MapInstanceProvider>
      <p
        className="shrink-0 px-1 text-center text-[11px] leading-snug text-slate-500 dark:text-slate-400"
        role="contentinfo"
        aria-label="Map attribution"
      >
        {footerAttribution}
      </p>
    </div>
  )
}
