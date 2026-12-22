const scope = self.registration.scope
const prefix = 'gambito:' + scope + ':'
const cacheName = prefix + '__CACHE_VERSION__'
const files = __PRECACHE_FILES__
const assets = new Set(files.map((path) => new URL(path, scope).href))
const index = new URL('index.html', scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const url = request.mode === 'navigate' && !assets.has(request.url) ? index : request.url
  if (!assets.has(url)) return
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const result = await cache.match(url)
      return result ?? fetch(request)
    }),
  )
})
