import type { SolarPanel, SolarPanelsResponse } from '../../types/solarPanel'

/**
 * GET /api/solar_panels — returns { solar_panels: SolarPanel[] }.
 */
export async function fetchSolarPanels(baseUrl: string): Promise<SolarPanel[]> {
  const url = `${baseUrl.replace(/\/$/, '')}/api/solar_panels`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Solar panels request failed (${res.status})`)
  }
  const data = (await res.json()) as SolarPanelsResponse
  if (!Array.isArray(data.solar_panels)) {
    throw new Error('Invalid solar_panels response shape')
  }
  return data.solar_panels
}
