import type { Track } from './types'

export const AUDIO_CACHE = 'dosari-audio-v1'
const SHELL_CACHE = 'dosari-shell-v1'

export type Progress = { done: number; total: number; active: boolean; current: string }

let listeners: ((p: Progress) => void)[] = []
let prog: Progress = { done: 0, total: 0, active: false, current: '' }
let running = false
let paused = false

export function onProgress(fn: (p: Progress) => void) {
  listeners.push(fn)
  fn(prog)
  return () => { listeners = listeners.filter(l => l !== fn) }
}
function emit(p: Partial<Progress>) {
  prog = { ...prog, ...p }
  listeners.forEach(l => l(prog))
}

export async function isCached(url: string): Promise<boolean> {
  if (!url) return false
  try {
    const c = await caches.open(AUDIO_CACHE)
    return !!(await c.match(url))
  } catch { return false }
}

export async function cachedIds(tracks: Track[]): Promise<Set<string>> {
  const set = new Set<string>()
  try {
    const c = await caches.open(AUDIO_CACHE)
    for (const t of tracks) {
      if (!t.a) continue
      if (await c.match(t.a)) set.add(t.id)
    }
  } catch {}
  return set
}

export async function cachedCount(tracks: Track[]): Promise<number> {
  let n = 0
  try {
    const c = await caches.open(AUDIO_CACHE)
    for (const t of tracks) {
      if (!t.a) continue
      if (await c.match(t.a)) n++
    }
  } catch {}
  return n
}

export async function store(url: string): Promise<boolean> {
  const c = await caches.open(AUDIO_CACHE)
  if (await c.match(url)) return true
  const sameOrigin = new URL(url, location.href).origin === location.origin
  if (sameOrigin) {
    try {
      const res = await fetch(url, { credentials: 'omit' })
      if (!res.ok) return false
      await c.put(url, res.clone())
      return true
    } catch { return false }
  }
  try {
    const res = await fetch(url, { mode: 'no-cors', credentials: 'omit' })
    await c.put(url, res)
    return true
  } catch { return false }
}

export async function drop(url: string): Promise<void> {
  try {
    const c = await caches.open(AUDIO_CACHE)
    await c.delete(url)
  } catch {}
}

function onWifi(): boolean {
  const c: any = (navigator as any).connection
  if (!c || !c.type) return true
  return c.type === 'wifi' || c.type === 'ethernet' || c.type === 'unknown'
}

export async function estimate(): Promise<number> {
  try {
    const e = await navigator.storage?.estimate?.()
    return e?.usage || 0
  } catch { return 0 }
}

export async function runQueue(tracks: Track[], opts: { wifiOnly: boolean; onDone?: (id: string) => void }) {
  if (running) return
  running = true
  const queue = tracks.filter(t => t.a)
  emit({ total: queue.length, active: true, done: 0 })
  let i = 0
  while (i < queue.length) {
    if (paused) { emit({ active: false }); running = false; return }
    if (!navigator.onLine) { emit({ active: false }); running = false; return }
    if (opts.wifiOnly && !onWifi()) { emit({ active: false }); running = false; return }
    const t = queue[i]
    emit({ current: t.t })
    const ok = await store(t.a)
    if (ok) opts.onDone?.(t.id)
    i++
    emit({ done: i })
    await new Promise(r => setTimeout(r, 150))
  }
  emit({ active: false, current: '' })
  running = false
}

export function pauseQueue() { paused = true; emit({ active: false }) }
export function resumeQueue() { paused = false }

export async function clearAudio() {
  try { await caches.delete(AUDIO_CACHE) } catch {}
  emit({ done: 0, active: false })
}

export async function clearShell() {
  try { await caches.delete(SHELL_CACHE) } catch {}
}
