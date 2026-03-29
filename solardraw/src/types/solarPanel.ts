export interface SolarPanel {
  id: number
  name: string
  manufacturer: string
  sku: string
  width_mm: number
  height_mm: number
  power_watts: number
  price_cents: number
  efficiency_percent?: number | null
}

export interface SolarPanelsResponse {
  solar_panels: SolarPanel[]
}
