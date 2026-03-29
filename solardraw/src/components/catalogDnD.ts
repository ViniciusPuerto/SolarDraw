export const CATALOG_ITEM_TYPE = 'SOLAR_PANEL' as const

export interface CatalogDragPayload {
  type: typeof CATALOG_ITEM_TYPE
  solarPanelId: number
  widthMm: number
  heightMm: number
  label: string
}
