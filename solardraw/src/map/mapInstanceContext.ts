import type { Map } from 'maplibre-gl'
import { createContext } from 'react'

export const MapInstanceContext = createContext<Map | null>(null)
