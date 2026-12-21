import { startTransition, useEffect, useState } from 'react'

/**
 * Live media-query match. False on the server and on the first client render,
 * so prerendered HTML and hydration agree; the real value arrives right after.
 *
 * The update is a transition on purpose. A synchronous update here (as
 * useSyncExternalStore makes when the client snapshot differs from the
 * server's) lands while lazy route boundaries are still hydrating, and React
 * throws them away to client-render instead (minified error #421) — the page
 * blinks. A transition waits for hydration to finish.
 *
 * Use only for things that are fine to add a moment after paint — the desktop
 * workspace's list column is the case it exists for.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => startTransition(() => setMatches(mql.matches))
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])
  return matches
}

/** The width at which the workspace shows the drug list beside the drug. */
export const WORKSPACE_QUERY = '(min-width: 1100px)'
