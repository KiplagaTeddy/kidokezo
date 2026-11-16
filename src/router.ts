import { useSyncExternalStore } from 'react'

// "#/lessons/photosynthesis" becomes "/lessons/photosynthesis".
// An empty hash means the home screen.
function currentPath(): string {
  const raw = window.location.hash.replace(/^#/, '')
  return raw.startsWith('/') ? raw : '/lessons'
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

// The URL lives outside React, so useSyncExternalStore is the right tool:
// it re-renders whenever the hash changes.
export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}

// Adds a history entry, so the Back button returns to where you were.
export function navigate(path: string) {
  window.location.hash = path
}

// Swaps the current entry instead, for redirects that shouldn't be a "back" stop.
export function replace(path: string) {
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${path}`)
  window.dispatchEvent(new HashChangeEvent('hashchange')) // replaceState doesn't fire it
}

// matchPath("/lessons/:id", "/lessons/water-cycle") returns { id: "water-cycle" }.
// Returns null when the path doesn't fit the pattern.
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const want = pattern.split('/')
  const have = path.split('/')
  if (want.length !== have.length) return null

  const params: Record<string, string> = {}
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) {
      try {
        params[want[i].slice(1)] = decodeURIComponent(have[i])
      } catch {
        return null // malformed %-escape typed into the address bar
      }
    } else if (want[i] !== have[i]) {
      return null
    }
  }
  return params
}