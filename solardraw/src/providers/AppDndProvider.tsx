import type { ReactNode } from 'react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { TouchBackend } from 'react-dnd-touch-backend'

const isTouchDevice =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0)

export function AppDndProvider({ children }: { children: ReactNode }) {
  if (isTouchDevice) {
    return (
      <DndProvider
        backend={TouchBackend}
        options={{ enableMouseEvents: true }}
      >
        {children}
      </DndProvider>
    )
  }
  return <DndProvider backend={HTML5Backend}>{children}</DndProvider>
}
