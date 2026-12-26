import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'tms-wishlist'
const CHANGE_EVENT = 'tms-wishlist-change'

function readWishlist(): Set<string> {
  if (typeof window === 'undefined') {
    return new Set()
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) {
      return new Set()
    }
    return new Set(parsed.filter((value): value is string => typeof value === 'string'))
  } catch {
    return new Set()
  }
}

function writeWishlist(next: Set<string>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
  } catch {
    return
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function useWishlist() {
  const [items, setItems] = useState<Set<string>>(readWishlist)

  useEffect(() => {
    const sync = () => setItems(readWishlist())
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const has = useCallback((slug: string) => items.has(slug), [items])

  const toggle = useCallback((slug: string) => {
    const next = readWishlist()
    if (next.has(slug)) {
      next.delete(slug)
    } else {
      next.add(slug)
    }
    writeWishlist(next)
    setItems(next)
  }, [])

  return { items, has, toggle, count: items.size }
}
