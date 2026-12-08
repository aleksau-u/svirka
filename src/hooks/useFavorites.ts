import { useCallback, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'svirka_favorites'
const SYNC_EVENT = 'svirka:favorites-change'

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

function writeFavorites(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    window.dispatchEvent(new Event(SYNC_EVENT))
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(readFavorites)

  useEffect(() => {
    function sync() {
      setFavorites(readFavorites())
    }
    window.addEventListener(SYNC_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(SYNC_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])

  const isFavorite = useCallback((id: string) => favoriteSet.has(id), [favoriteSet])

  const toggleFavorite = useCallback((id: string) => {
    const current = readFavorites()
    const exists = current.includes(id)
    const next = exists ? current.filter((x) => x !== id) : [...current, id]
    setFavorites(next)
    writeFavorites(next)
  }, [])

  return {
    favorites,
    favoriteSet,
    count: favorites.length,
    isFavorite,
    toggleFavorite,
  }
}
