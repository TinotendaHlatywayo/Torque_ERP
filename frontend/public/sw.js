const CACHE_VERSION = 'tms-shell-v2'
const API_CACHE = 'tms-sw-api-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.addAll(['/', '/index.html', '/manifest.webmanifest', '/tms-logo-transparent.png']).catch(() => undefined),
    ).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION && key !== API_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

async function networkFirst(request, cache) {
  try {
    const response = await fetch(request)
    if (response && response.ok && response.type === 'basic') {
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    if (request.mode === 'navigate') {
      return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error()
    }
    return Response.error()
  }
}

async function apiFirst(request, cache) {
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      const entries = await cache.keys()
      if (entries.length > 120) await cache.delete(entries[0])
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) {
      const headers = new Headers(cached.headers)
      headers.set('X-TMS-Offline-Cache', '1')
      return new Response(cached.body, { status: 200, statusText: 'Offline cache', headers })
    }
    return new Response(JSON.stringify({ message: 'You are offline and this data has not been cached yet.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'X-TMS-Offline': '1' },
    })
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(caches.open(API_CACHE).then((cache) => apiFirst(request, cache)))
    return
  }

  event.respondWith(caches.open(CACHE_VERSION).then((cache) => networkFirst(request, cache)))
})
