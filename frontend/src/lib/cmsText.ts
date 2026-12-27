import { useEffect, useReducer } from 'react'

let activeText: Record<string, string> = {}
const listeners = new Set<() => void>()

export function setCmsText(content: Record<string, string>): void {
  activeText = content
  for (const listener of listeners) listener()
}

export function cmsText(key: string, fallback: string): string {
  return activeText[key] || fallback
}

export function subscribeCmsText(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCmsText(): void {
  const [, forceUpdate] = useReducer((n: number) => n + 1, 0)
  useEffect(() => subscribeCmsText(forceUpdate), [])
}
