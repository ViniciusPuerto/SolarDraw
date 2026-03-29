import { useCallback, useState } from 'react'
import type { MapLibreDraw } from '@birkskyum/maplibre-gl-draw'
import {
  POLYGON_COLORS,
  getColorDef,
  type PolygonColorId,
  type SitePolygon,
} from '../hooks/usePolygonState'

export type DrawingMode = 'none' | 'drawing' | 'editing'

export interface MapDrawingControlsProps {
  draw: MapLibreDraw | null
  mode: DrawingMode
  activeColor: PolygonColorId
  onColorChange: (color: PolygonColorId) => void
  onModeChange: (mode: DrawingMode) => void
  onClearAll: () => void
  onRemovePolygon: (id: string) => void
  onSelectPolygon: (id: string | null) => void
  polygons: SitePolygon[]
  selectedId: string | null
}

export function MapDrawingControls({
  draw,
  mode,
  activeColor,
  onColorChange,
  onModeChange,
  onClearAll,
  onRemovePolygon,
  onSelectPolygon,
  polygons,
  selectedId,
}: MapDrawingControlsProps) {
  const [colorPickerOpen, setColorPickerOpen] = useState(false)

  const handleStartDrawing = useCallback(() => {
    if (!draw) return
    try {
      draw.changeMode('draw_polygon')
      onModeChange('drawing')
    } catch (error) {
      console.error('Failed to start drawing mode:', error)
    }
  }, [draw, onModeChange])

  const handleStopDrawing = useCallback(() => {
    if (!draw) return
    try {
      draw.changeMode('simple_select')
      onModeChange('none')
    } catch (error) {
      console.error('Failed to stop drawing mode:', error)
    }
  }, [draw, onModeChange])

  const handleClearAll = useCallback(() => {
    if (!draw) return
    try {
      draw.deleteAll()
      draw.changeMode('simple_select')
      onModeChange('none')
      onClearAll()
    } catch (error) {
      console.error('Failed to clear polygons:', error)
    }
  }, [draw, onModeChange, onClearAll])

  const handleRemoveSelected = useCallback(() => {
    if (!draw || !selectedId) return
    const polygon = polygons.find((p) => p.properties.id === selectedId)
    if (!polygon) return
    try {
      draw.delete(polygon.properties.drawFeatureId)
      onRemovePolygon(selectedId)
    } catch (error) {
      console.error('Failed to remove polygon:', error)
    }
  }, [draw, selectedId, polygons, onRemovePolygon])

  const handleSelectPolygon = useCallback(
    (id: string) => {
      if (!draw) return
      const polygon = polygons.find((p) => p.properties.id === id)
      if (!polygon) return
      onSelectPolygon(id)
      try {
        draw.changeMode('simple_select', {
          featureIds: [polygon.properties.drawFeatureId],
        })
      } catch {
        // Feature may have been removed externally
      }
    },
    [draw, polygons, onSelectPolygon]
  )

  const colorDef = getColorDef(activeColor)

  return (
    <div className="drawing-controls-overlay">
      <div className="drawing-controls-header">
        <span>Drawing Tools</span>
      </div>
      <div className="drawing-controls-content">
        {/* Top row: draw + color picker */}
        <div className="flex items-center gap-2">
          {mode !== 'drawing' && (
            <button
              onClick={handleStartDrawing}
              className="draw-control-button"
              title="Draw new area"
              aria-label="Start drawing polygon area"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          )}

          {mode === 'drawing' && (
            <button
              onClick={handleStopDrawing}
              className="draw-control-button active"
              title="Cancel drawing"
              aria-label="Stop drawing mode"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}

          {/* Color picker toggle */}
          <div className="relative">
            <button
              onClick={() => setColorPickerOpen((v) => !v)}
              className="draw-control-button"
              title="Choose color"
              aria-label="Choose polygon color"
              style={{ borderColor: colorDef.stroke, borderWidth: 2 }}
            >
              <span
                className="block h-4 w-4 rounded-full"
                style={{ background: colorDef.stroke }}
              />
            </button>
            {colorPickerOpen && (
              <div className="color-picker-dropdown">
                {POLYGON_COLORS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      onColorChange(c.id)
                      setColorPickerOpen(false)
                    }}
                    className={`color-picker-swatch${c.id === activeColor ? ' active' : ''}`}
                    title={c.label}
                    aria-label={`Select ${c.label} color`}
                    style={{ background: c.stroke }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Delete selected */}
          {selectedId && mode !== 'drawing' && (
            <button
              onClick={handleRemoveSelected}
              className="draw-control-button"
              title="Delete selected area"
              aria-label="Delete selected polygon"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3,6 5,6 21,6" />
                <path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2" />
              </svg>
            </button>
          )}

          {/* Clear all */}
          {polygons.length > 1 && mode !== 'drawing' && (
            <button
              onClick={handleClearAll}
              className="draw-control-button"
              title="Clear all areas"
              aria-label="Clear all polygons"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M5 6l1 14h12l1-14" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            </button>
          )}
        </div>

        {/* Polygon list */}
        {polygons.length > 0 && (
          <div className="polygon-list">
            {polygons.map((p, i) => {
              const c = getColorDef(p.properties.color)
              const isSelected = p.properties.id === selectedId
              return (
                <button
                  key={p.properties.id}
                  onClick={() => handleSelectPolygon(p.properties.id)}
                  className={`polygon-list-item${isSelected ? ' selected' : ''}`}
                >
                  <span
                    className="polygon-list-swatch"
                    style={{ background: c.stroke }}
                  />
                  <span className="polygon-list-label">Area {i + 1}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Status */}
        <div className={`draw-status ${getStatusClass(mode, polygons.length)}`}>
          {getStatusText(mode, polygons.length)}
        </div>
      </div>
    </div>
  )
}

function getStatusText(mode: DrawingMode, count: number): string {
  switch (mode) {
    case 'drawing':
      return 'Click to add points, double-click to finish'
    case 'editing':
      return 'Drag vertices to reshape'
    case 'none':
      return count > 0 ? `${count} area${count > 1 ? 's' : ''} selected` : 'No areas'
  }
}

function getStatusClass(mode: DrawingMode, count: number): string {
  switch (mode) {
    case 'drawing':
      return 'drawing'
    case 'editing':
      return 'editing'
    case 'none':
      return count > 0 ? 'complete' : ''
  }
}
