const BUILD = '__BUILD__'
const PRE = ['__PRECACHE__']
const CACHE = 'texter-' + BUILD
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/apple-touch-icon.png']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(SHELL.concat(PRE).map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))
    )
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('texter-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting()
})

function page(req) {
  const net = fetch(req).then((r) => {
    if (r.ok) {
      const copy = r.clone()
      caches.open(CACHE).then((c) => c.put('/', copy))
    }
    return r
  })
  const slow = new Promise((_, no) => setTimeout(no, 4000))
  return Promise.race([net, slow]).catch(() =>
    caches.match('/').then((r) => r || net.catch(() => new Response('Offline', { status: 503 })))
  )
}

function asset(req) {
  return caches.match(req).then(
    (hit) =>
      hit ||
      fetch(req)
        .then((r) => {
          if (r.ok && r.type === 'basic') {
            const copy = r.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return r
        })
        .catch(() => Response.error())
  )
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  e.respondWith(req.mode === 'navigate' ? page(req) : asset(req))
})
