import type { RequestTransformFunction } from 'maplibre-gl'

/** Placeholders replaced in tile URLs by `createHybridGoogleTileTransformRequest`. */
export const GMAPS_SESSION_PLACEHOLDER = '___GMAPS_SESSION___'
export const GMAPS_KEY_PLACEHOLDER = '___GMAPS_KEY___'

export type GoogleTileSessionPayload = {
  session: string
  expiry?: string
  tileWidth?: number
  tileHeight?: number
  imageFormat?: string
  /** Rails development only: length of GOOGLE_MAPS_API_KEY (not the secret). */
  debug_google_maps_key_len?: number
}

/**
 * Resolves the full URL for `POST` session creation.
 * Absolute URLs are used as-is; relative paths are joined with `VITE_API_BASE_URL`.
 */
export function resolveGoogleTilesSessionUrl(): string | null {
  const path = import.meta.env.VITE_GOOGLE_TILES_SESSION_URL?.trim()
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
  if (!base) {
    if (import.meta.env.DEV) {
      console.warn(
        '[map] VITE_GOOGLE_TILES_SESSION_URL is relative but VITE_API_BASE_URL is empty; cannot resolve session URL.'
      )
    }
    return null
  }
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${base}${suffix}`
}

export async function fetchGoogleTileSession(
  url: string
): Promise<GoogleTileSessionPayload> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(
      `Session request failed (${res.status})${text ? `: ${text.slice(0, 200)}` : ''}`
    )
  }
  const data = (await res.json()) as GoogleTileSessionPayload
  if (!data.session) {
    throw new Error('Session response missing "session"')
  }
  return data
}

/**
 * Google 2D tiles template — placeholders substituted per request (session + key).
 * @see https://developers.google.com/maps/documentation/tile/satellite
 */
export function googleSatelliteTileTemplate(): string {
  return `https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${GMAPS_SESSION_PLACEHOLDER}&key=${GMAPS_KEY_PLACEHOLDER}`
}

export function createHybridGoogleTileTransformRequest(
  getSession: () => string | null,
  getKey: () => string
): RequestTransformFunction {
  return (url, resourceType) => {
    if (resourceType != null && resourceType !== 'Tile') {
      return { url }
    }
    if (
      !url.includes(GMAPS_SESSION_PLACEHOLDER) &&
      !url.includes(GMAPS_KEY_PLACEHOLDER)
    ) {
      return { url }
    }
    const session = getSession()
    const key = getKey()
    if (!session || !key) {
      return { url }
    }
    let next = url
    next = next.split(GMAPS_SESSION_PLACEHOLDER).join(encodeURIComponent(session))
    next = next.split(GMAPS_KEY_PLACEHOLDER).join(encodeURIComponent(key))
    return { url: next }
  }
}
