import maplibregl from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapLibreDraw } from '@birkskyum/maplibre-gl-draw'
import '../styles/maplibre-gl-draw.css'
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
import {
  createSitePolygon,
  POLYGON_COLORS,
  type PolygonColorId,
} from '../hooks/usePolygonState'
import { getPolygonValidationMessage } from '../lib/geo/polygonValidation'
import {
  buildDrawStyles,
  applyColorToFeature,
  initColoredPolygonLayers,
  syncColoredPolygons,
  removeColoredPolygonLayers,
} from '../lib/maps/drawStyles'
import {
  initPlacementLayers,
  syncPlacementLayers,
  removePlacementLayers,
  PLACED_PANELS_FILL_LAYER,
} from '../lib/maps/placementLayers'
import { useGoogleTileSession } from '../map/useGoogleTileSession'
import { useWorkspace } from '../workspace/workspaceContext'
import { MapGeolocateButton } from './MapGeolocateButton'
import { MapSearchBar } from './MapSearchBar'
import { MapDrawingControls, type DrawingMode } from './MapDrawingControls'
import '../styles/maplibre-draw-custom.css'

interface DrawFeature {
  id: string
  geometry: { coordinates: number[][][] }
}

interface DrawEvent {
  features: DrawFeature[]
}

interface ModeChangeEvent {
  mode: string
}

export function MapView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const {
    map,
    setMap,
    setInteractionMode,
    polygonStore: store,
    placements,
    selectedPlacementId,
    selectPlacement,
    updatePlacementPosition,
    clearSiteAndPlacements,
    placementError,
    clearPlacementError,
  } = useWorkspace()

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
    if (hybridSessionFailed)
      return singleBasemapFromHybridLow(hybridConfig).attribution
    return hybridConfig.combinedFooterAttribution
  }, [hybridConfig, hybridSessionReady, hybridSessionFailed, singleRaster.attribution])

  const sessionErrorMessage =
    hybridSessionFailed && hybridConfig ? sessionState.message : null

  // ── Core state ───────────────────────────────────────────────
  const [draw, setDraw] = useState<MapLibreDraw | null>(null)
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('none')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [activeColor, setActiveColor] = useState<PolygonColorId>(POLYGON_COLORS[0].id)

  // Refs for values that draw event closures need without re-creating
  // the draw instance on every state change.
  const activeColorRef = useRef(activeColor)
  useEffect(() => { activeColorRef.current = activeColor }, [activeColor])

  const storeRef = useRef(store)
  useEffect(() => { storeRef.current = store }, [store])

  const interactionModeRef = useRef<'idle' | 'drawing' | 'editing'>('idle')
  useEffect(() => {
    const m = drawingMode === 'none' ? 'idle' : drawingMode
    interactionModeRef.current = m
    setInteractionMode(m)
  }, [drawingMode, setInteractionMode])

  // Flag to suppress event handling during internal feature replacement
  const suppressEventsRef = useRef(false)
  const placementDragIdRef = useRef<string | null>(null)

  // ── Drawing control callbacks ────────────────────────────────
  const handleModeChange = useCallback((mode: DrawingMode) => {
    setDrawingMode(mode)
  }, [])

  const handleClearAll = useCallback(() => {
    if (draw) draw.deleteAll()
    clearSiteAndPlacements()
    setValidationError(null)
    setDrawingMode('none')
  }, [draw, clearSiteAndPlacements])

  const exitDrawingMode = useCallback(() => {
    if (!draw) return
    try {
      draw.changeMode('simple_select')
      setDrawingMode('none')
    } catch {
      setDrawingMode('none')
    }
  }, [draw])

  // ── Map initialisation ───────────────────────────────────────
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
        '[map] VITE_GOOGLE_TILES_KEY looks too short for a Google Maps API key (~39 chars).'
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
        `[map] VITE_GOOGLE_TILES_KEY length (${googleKey.length}) ≠ server key length (${hybridServerKeyLen}).`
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
      const snap = hybridSessionReady
      transformRequest = createHybridGoogleTileTransformRequest(
        () => snap,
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

    const onWinResize = () => instance.resize()
    window.addEventListener('resize', onWinResize)
    const ro = new ResizeObserver(() => instance.resize())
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
    setMap,
  ])

  // ── Colored site polygons + placement layers ─────────────────
  useEffect(() => {
    if (!map) return
    const init = () => {
      initColoredPolygonLayers(map)
      initPlacementLayers(map)
    }
    if (map.loaded()) init()
    else map.on('load', init)
    return () => {
      map.off('load', init)
      removePlacementLayers(map)
      removeColoredPolygonLayers(map)
    }
  }, [map])

  // Sync the colored polygon source whenever polygons change
  useEffect(() => {
    if (!map) return
    syncColoredPolygons(map, store.polygons)
  }, [map, store.polygons])

  useEffect(() => {
    if (!map) return
    syncPlacementLayers(map, placements, selectedPlacementId)
  }, [map, placements, selectedPlacementId])

  // ── Placement select / drag (when not drawing) ───────────────
  useEffect(() => {
    if (!map) return

    const onDown = (e: maplibregl.MapLayerMouseEvent) => {
      if (interactionModeRef.current !== 'idle') return
      const raw = e.features?.[0]?.properties?.placementId
      const pid = typeof raw === 'string' ? raw : String(raw ?? '')
      if (!pid) return
      e.preventDefault()
      map.dragPan.disable()
      placementDragIdRef.current = pid
      selectPlacement(pid)
      clearPlacementError()
    }

    const onUp = (e: MouseEvent) => {
      const id = placementDragIdRef.current
      if (!id) return
      placementDragIdRef.current = null
      const rect = map.getContainer().getBoundingClientRect()
      const ll = map.unproject([e.clientX - rect.left, e.clientY - rect.top])
      updatePlacementPosition(id, ll.lng, ll.lat)
      map.dragPan.enable()
    }

    map.on('mousedown', PLACED_PANELS_FILL_LAYER, onDown)
    document.addEventListener('mouseup', onUp)
    return () => {
      map.off('mousedown', PLACED_PANELS_FILL_LAYER, onDown)
      document.removeEventListener('mouseup', onUp)
      map.dragPan.enable()
      placementDragIdRef.current = null
    }
  }, [map, selectPlacement, updatePlacementPosition, clearPlacementError])

  useEffect(() => {
    if (!map) return
    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (interactionModeRef.current !== 'idle') return
      const hits = map.queryRenderedFeatures(e.point, {
        layers: [PLACED_PANELS_FILL_LAYER],
      })
      if (hits.length === 0) selectPlacement(null)
    }
    map.on('click', onClick)
    return () => {
      map.off('click', onClick)
    }
  }, [map, selectPlacement])

  // ── Draw control initialisation ──────────────────────────────
  useEffect(() => {
    if (!map) return

    const drawInstance = new MapLibreDraw({
      displayControlsDefault: false,
      styles: buildDrawStyles(),
      modes: { ...MapLibreDraw.modes },
    })
    map.addControl(drawInstance as unknown as maplibregl.IControl)
    queueMicrotask(() => setDraw(drawInstance))

    const handleDrawCreate = (e: DrawEvent) => {
      if (suppressEventsRef.current) return
      const features = e.features
      if (!features?.length) return

      const feature = features[0]
      const coordinates = feature.geometry.coordinates

      const msg = getPolygonValidationMessage(coordinates)
      if (msg) {
        setValidationError(msg)
        drawInstance.delete(feature.id)
        return
      }

      setValidationError(null)
      const color = activeColorRef.current
      const newId = applyColorToFeature(drawInstance, feature.id, color, suppressEventsRef)
      const polygon = createSitePolygon(coordinates, newId, color)
      storeRef.current.addPolygon(polygon)
      setDrawingMode('none')
    }

    const handleDrawUpdate = (e: DrawEvent) => {
      if (!e.features?.length) return
      const feature = e.features[0]
      const coordinates = feature.geometry.coordinates
      const msg = getPolygonValidationMessage(coordinates)
      if (msg) {
        setValidationError(msg)
        return
      }
      setValidationError(null)

      const existing = storeRef.current.getByDrawFeatureId(feature.id)
      if (existing) {
        storeRef.current.updatePolygon(existing.properties.id, coordinates)
      }
    }

    const handleDrawDelete = (e: DrawEvent) => {
      if (suppressEventsRef.current) return
      if (!e.features?.length) return
      for (const f of e.features) {
        storeRef.current.removeByDrawFeatureId(f.id)
      }
      setValidationError(null)
    }

    const handleModeChange = (e: ModeChangeEvent) => {
      if (e.mode === 'draw_polygon') {
        setDrawingMode('drawing')
      } else if (e.mode === 'direct_select') {
        setDrawingMode('editing')
      } else {
        setDrawingMode('none')
      }
    }

    map.on('draw.create', handleDrawCreate)
    map.on('draw.update', handleDrawUpdate)
    map.on('draw.delete', handleDrawDelete)
    map.on('draw.modechange', handleModeChange)

    return () => {
      map.off('draw.create', handleDrawCreate)
      map.off('draw.update', handleDrawUpdate)
      map.off('draw.delete', handleDrawDelete)
      map.off('draw.modechange', handleModeChange)
      setDraw(null)
    }
  }, [map])

  // ── Escape key exits editing mode ────────────────────────────
  useEffect(() => {
    if (!draw || drawingMode !== 'editing') return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        exitDrawingMode()
        setValidationError(null)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [drawingMode, draw, exitDrawingMode])

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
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
              Google tiles unavailable ({sessionErrorMessage}). Using MapTiler only.
            </div>
          ) : null}
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col gap-2">
            <MapSearchBar />
            <MapGeolocateButton />
          </div>
          <div className="pointer-events-none absolute right-2 top-2 z-10 flex flex-col gap-2">
            <div className="pointer-events-auto">
              <MapDrawingControls
                draw={draw}
                mode={drawingMode}
                activeColor={activeColor}
                onColorChange={setActiveColor}
                onModeChange={handleModeChange}
                onClearAll={handleClearAll}
                onRemovePolygon={store.removePolygon}
                onSelectPolygon={store.selectPolygon}
                polygons={store.polygons}
                selectedId={store.selectedId}
              />
            </div>
          </div>
          {drawingMode === 'drawing' && (
            <div className="drawing-feedback-overlay">
              <p>Click to add points • Press Enter or click first point to finish</p>
            </div>
          )}
          {validationError ? (
            <div
              className="absolute left-2 right-2 top-20 z-10 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-center text-[11px] text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100"
              role="alert"
            >
              {validationError}
            </div>
          ) : null}
          {placementError ? (
            <div
              className="absolute left-2 right-2 top-[7.5rem] z-10 rounded-md border border-violet-200 bg-violet-50 px-2 py-1.5 text-center text-[11px] text-violet-950 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-100"
              role="alert"
            >
              {placementError}
            </div>
          ) : null}
        </div>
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
