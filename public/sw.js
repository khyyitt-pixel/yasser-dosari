const SHELL = 'dosari-shell-v2'
const AUDIO = 'dosari-audio-v1'

self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil((async () => {
    const c = await caches.open(SHELL)
    try { await c.addAll(['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png?v=3']) } catch (err) {}
    try {
      const r = await fetch('/sw-manifest.json', { cache: 'no-store' })
      if (r.ok) {
        const list = await r.json()
        await c.addAll(list.filter(u => !u.endsWith('.map')))
      }
    } catch (err) {}
  })())
})

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n !== SHELL && n !== AUDIO).map(n => caches.delete(n)))
    await caches.delete('dosari-shell-v1')
    await self.clients.claim()
  })())
})

const isAudio = url => url.pathname.startsWith('/audio/') || url.hostname === 'media.altilawat.com' || /\.(m4a|mp3|ogg|opus|wav)$/i.test(url.pathname)

async function audioHandler(req) {
  const cache = await caches.open(AUDIO)
  const hit = await cache.match(req.url)
  if (hit) {
    const range = req.headers.get('range')
    if (range && hit.type !== 'opaque') {
      try {
        const buf = await hit.clone().arrayBuffer()
        const m = /bytes=(\d+)-(\d*)/.exec(range)
        if (m) {
          const start = +m[1]
          const end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1
          return new Response(buf.slice(start, end + 1), {
            status: 206,
            statusText: 'Partial Content',
            headers: {
              'Content-Type': hit.headers.get('Content-Type') || 'audio/mp4',
              'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(end - start + 1)
            }
          })
        }
      } catch (err) {}
    }
    return hit
  }
  return fetch(req)
}

async function navHandler(req) {
  try {
    const res = await fetch(req)
    if (res && res.ok) {
      const c = await caches.open(SHELL)
      c.put('/index.html', res.clone()).catch(() => {})
    }
    return res
  } catch (err) {
    const c = await caches.open(SHELL)
    return (await c.match('/index.html')) || (await c.match('/')) || new Response('offline', { status: 503 })
  }
}

async function staticHandler(req) {
  const cache = await caches.open(SHELL)
  const hit = await cache.match(req)
  if (hit) return hit
  try {
    const res = await fetch(req)
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {})
    return res
  } catch (err) {
    return new Response('', { status: 504 })
  }
}

self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (isAudio(url)) { e.respondWith(audioHandler(req)); return }
  if (req.mode === 'navigate') { e.respondWith(navHandler(req)); return }
  if (url.origin === location.origin) { e.respondWith(staticHandler(req)) }
})
