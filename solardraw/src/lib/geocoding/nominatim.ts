/**
 * Client-side Nominatim search (https://nominatim.openstreetmap.org/).
 * Respect https://operations.osmfoundation.org/policies/nominatim/ — max ~1 req/s,
 * no bulk geocoding from the browser; production should use a proxy or self-hosted instance.
 */

const NOMINATIM_SEARCH = 'https://nominatim.openstreetmap.org/search'

export type NominatimHit = {
  lat: string
  lon: string
  boundingbox?: [string, string, string, string]
}

export type NominatimSearchResult =
  | { ok: true; hit: NominatimHit }
  | { ok: false; error: string }

function buildUserAgent(): string {
  const fromEnv = import.meta.env.VITE_GEOCODING_USER_AGENT?.trim()
  if (fromEnv) return fromEnv
  return 'Solardraw/1.0 (solarsys; contact: configure VITE_GEOCODING_USER_AGENT)'
}

export async function searchPlace(
  query: string
): Promise<NominatimSearchResult> {
  const q = query.trim()
  if (!q) {
    return { ok: false, error: 'Enter a place name.' }
  }

  const params = new URLSearchParams({
    q,
    format: 'json',
    limit: '1',
    addressdetails: '0',
  })

  try {
    const res = await fetch(`${NOMINATIM_SEARCH}?${params.toString()}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        // `User-Agent` is a forbidden header in browser `fetch`; the browser sends its own.
        // Use `VITE_GEOCODING_USER_AGENT` when calling Nominatim from a server/proxy (see README).
        ...(typeof window === 'undefined'
          ? { 'User-Agent': buildUserAgent() }
          : {}),
      },
    })

    if (!res.ok) {
      return {
        ok: false,
        error: `Search failed (${res.status}). Try again later.`,
      }
    }

    const data = (await res.json()) as NominatimHit[]
    if (!Array.isArray(data) || data.length === 0) {
      return { ok: false, error: 'No results found.' }
    }

    const hit = data[0]
    if (!hit?.lat || !hit?.lon) {
      return { ok: false, error: 'Unexpected response from geocoder.' }
    }

    return { ok: true, hit }
  } catch {
    return { ok: false, error: 'Network error. Check your connection.' }
  }
}
