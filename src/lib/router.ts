import { useMemo, useSyncExternalStore } from 'react'

export type Route =
  | { name: 'explore' }
  | { name: 'inquiries' }
  | { name: 'profile' }
  | { name: 'performer'; id: string }

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

function getSnapshot() {
  return window.location.hash
}

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+/, '')
  const [first, second] = path.split('/')
  if (first === 'performer' && second) return { name: 'performer', id: decodeURIComponent(second) }
  if (first === 'inquiries') return { name: 'inquiries' }
  if (first === 'profile') return { name: 'profile' }
  return { name: 'explore' }
}

/** Hash-based rutiranje: #/, #/inquiries, #/profile, #/performer/:id */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getSnapshot, () => '')
  return useMemo(() => parseHash(hash), [hash])
}

export function navigate(path: string) {
  window.location.hash = path
}

export function performerPath(id: string) {
  return `/performer/${encodeURIComponent(id)}`
}
