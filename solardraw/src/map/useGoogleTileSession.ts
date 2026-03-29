/* eslint-disable react-hooks/set-state-in-effect -- session fetch resets state when `enabled` toggles; acceptable for this small hook */
import { useCallback, useEffect, useState } from 'react'
import {
  fetchGoogleTileSession,
  resolveGoogleTilesSessionUrl,
} from '../lib/maps/googleTilesApi'

export type GoogleTileSessionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'ready'
      session: string
      /** From Rails `debug_google_maps_key_len` in development only. */
      serverKeyLen?: number
    }
  | { status: 'error'; message: string }

/**
 * Fetches a Google Map Tiles API session from the Rails proxy when hybrid mode is enabled.
 */
export function useGoogleTileSession(enabled: boolean): {
  state: GoogleTileSessionState
  refresh: () => Promise<void>
} {
  const [state, setState] = useState<GoogleTileSessionState>(() =>
    enabled ? { status: 'loading' } : { status: 'idle' }
  )

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'idle' })
      return
    }

    setState({ status: 'loading' })

    let cancelled = false
    const url = resolveGoogleTilesSessionUrl()
    if (!url) {
      setState({
        status: 'error',
        message: 'Google tiles session URL is not configured',
      })
      return
    }

    void fetchGoogleTileSession(url)
      .then((payload) => {
        if (!cancelled) {
          setState({
            status: 'ready',
            session: payload.session,
            serverKeyLen: payload.debug_google_maps_key_len,
          })
        }
      })
      .catch((e) => {
        if (!cancelled) {
          const message = e instanceof Error ? e.message : 'Unknown error'
          setState({ status: 'error', message })
        }
      })

    return () => {
      cancelled = true
    }
  }, [enabled])

  const refresh = useCallback(async () => {
    if (!enabled) return
    const url = resolveGoogleTilesSessionUrl()
    if (!url) {
      setState({
        status: 'error',
        message: 'Google tiles session URL is not configured',
      })
      return
    }
    setState({ status: 'loading' })
    try {
      const payload = await fetchGoogleTileSession(url)
      setState({
        status: 'ready',
        session: payload.session,
        serverKeyLen: payload.debug_google_maps_key_len,
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      setState({ status: 'error', message })
    }
  }, [enabled])

  return { state, refresh }
}
