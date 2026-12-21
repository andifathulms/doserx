import { useSyncExternalStore } from 'react'

/**
 * Live media-query match. False on the server and on the first client render
 * (getServerSnapshot), so prerendered HTML and hydration agree; the real
 * value arrives right after. Use only for things that are fine to add a
 * moment after paint — the desktop workspace's list column is the case it
 * exists for.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** The width at which the workspace shows the drug list beside the drug. */
export const WORKSPACE_QUERY = '(min-width: 1100px)'
