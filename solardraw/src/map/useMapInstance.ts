import { useContext } from 'react'
import { MapInstanceContext } from './mapInstanceContext'

export function useMapInstance() {
  return useContext(MapInstanceContext)
}
