import { useWorkspace } from '../workspace/workspaceContext'

export function PlacementToolbar() {
  const {
    placements,
    selectedPlacementId,
    updatePlacementRotation,
    removePlacement,
    clearPlacementError,
  } = useWorkspace()

  const selected = placements.find((p) => p.id === selectedPlacementId)

  if (!selected) return null

  const rotationDeg = Math.round(selected.rotationDeg)

  return (
    <section
      className="mt-3 rounded-lg border border-violet-200 bg-violet-50/80 p-3 dark:border-violet-900/50 dark:bg-violet-950/30"
      aria-label="Selected panel"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-violet-900 dark:text-violet-200">
        Selected panel
      </h3>
      <p className="mt-1 text-[11px] text-violet-800 dark:text-violet-300">
        Drag on the map to move. Adjust rotation in degrees (0–359).
      </p>
      <label className="mt-2 flex flex-col gap-1 text-[11px] text-violet-900 dark:text-violet-200">
        Rotation ({rotationDeg}°)
        <input
          type="range"
          min={0}
          max={359}
          value={rotationDeg}
          onChange={(e) => {
            const v = Number(e.target.value)
            clearPlacementError()
            updatePlacementRotation(selected.id, v)
          }}
          className="w-full accent-violet-600"
        />
      </label>
      <button
        type="button"
        onClick={() => {
          removePlacement(selected.id)
          clearPlacementError()
        }}
        className="mt-3 w-full rounded-md border border-red-200 bg-white px-2 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-200 dark:hover:bg-red-950/40"
      >
        Remove panel
      </button>
    </section>
  )
}
