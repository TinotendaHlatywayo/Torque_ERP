const CART_ICON =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>'

export function flyToCart(source: HTMLElement | null): void {
  if (!source || typeof window === 'undefined') {
    return
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }
  const target =
    document.querySelector<HTMLElement>('header a[href="/cart"]') ??
    document.querySelector<HTMLElement>('.homepage .cart')
  if (!target) {
    return
  }

  const from = source.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  const icon = document.createElement('span')
  icon.setAttribute('aria-hidden', 'true')
  icon.innerHTML = CART_ICON
  Object.assign(icon.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2}px`,
    top: `${from.top + from.height / 2}px`,
    zIndex: '80',
    display: 'inline-flex',
    color: '#09918d',
    pointerEvents: 'none',
    filter: 'drop-shadow(0 6px 12px rgba(7, 31, 32, .35))',
  })
  document.body.appendChild(icon)

  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const animation = icon.animate(
    [
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.25}px)) scale(1.08)`, opacity: 1, offset: 0.55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 0.9 },
    ],
    { duration: 800, easing: 'cubic-bezier(.22,1,.36,1)' },
  )
  animation.onfinish = () => {
    icon.remove()
    target.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 280 })
  }
}
