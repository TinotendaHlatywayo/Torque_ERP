const OPEN_EVENT = 'tms:open-cart'

let openRequested = false

export function openCartDrawer(): void {
  openRequested = true
  window.dispatchEvent(new Event(OPEN_EVENT))
}

export function consumeCartOpenRequest(): boolean {
  const requested = openRequested
  openRequested = false
  return requested
}

export function onCartOpen(handler: () => void): () => void {
  window.addEventListener(OPEN_EVENT, handler)
  return () => window.removeEventListener(OPEN_EVENT, handler)
}
