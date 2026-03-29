import type { Map } from 'maplibre-gl'
import type { ReactNode } from 'react'
import { MapInstanceContext } from './mapInstanceContext'

export function MapInstanceProvider({
  map,
  children,
}: {
  map: Map | null
  children: ReactNode
}) {
  return (
    <MapInstanceContext.Provider value={map}>
      {children}
    </MapInstanceContext.Provider>
  )
}
