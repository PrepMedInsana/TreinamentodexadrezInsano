const scope = self.registration.scope
const prefix = 'gambito:' + scope + ':'
const cacheName = prefix + '54309f494c879f65'
const files = ["CREDITOS.txt","apple-touch-icon.png","assets/Gambito-Livro.schema-e_UaZ_gm.json","assets/Primeiros-Lances-TdHKnXfa.json","assets/archivo-latin-ext-wght-normal-C4zznr8T.woff2","assets/archivo-latin-wght-normal-E0tuGl4L.woff2","assets/archivo-vietnamese-wght-normal-XAtsl5Q_.woff2","assets/cloud-client-CmgdjQCt.js","assets/cloud-config-DeHuCHhr.js","assets/dm-mono-latin-400-normal--0xN8mdc.woff","assets/dm-mono-latin-400-normal-4GdczIuU.woff2","assets/index-D31E2hUR.js","assets/index-Ugyvi4a-.css","assets/manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","assets/markers-BAXVKwsj.svg","assets/pecas-b77jCws9.svg","assets/walnut-Dgul3wwA.webp","icon-192.png","icon-512.png","icon-maskable.png","index.html","livros/zurique-1953.json","manifest.json","stockfish/COPYING.txt","stockfish/stockfish-19-lite-single.js","stockfish/stockfish-19-lite-single.wasm"]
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
