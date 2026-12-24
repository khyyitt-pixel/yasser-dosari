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

// ---------- تخزين صامت: من غير أي زرار تنزيل ----------
const META = 'dosari.cmeta'
type Meta = Record<string, { at: number; size: number; pin: boolean }>

function readMeta(): Meta { try { return JSON.parse(localStorage.getItem(META) || '{}') } catch { return {} } }
function writeMeta(m: Meta) { try { localStorage.setItem(META, JSON.stringify(m)) } catch {} }

function note(url: string, size: number, pin: boolean) {
  const m = readMeta()
  const prev = m[url]
  m[url] = { at: Date.now(), size: size || (prev ? prev.size : 0), pin: pin || (prev ? prev.pin : false) }
  writeMeta(m)
}

async function quota() {
  try {
    const e = await navigator.storage?.estimate?.()
    return { usage: e?.usage || 0, limit: e?.quota || 0 }
  } catch { return { usage: 0, limit: 0 } }
}

export async function evictIfNeeded() {
  const { usage, limit } = await quota()
  const overCap = usage > capBytes * 0.9
  if (!overCap && (!limit || usage < limit * 0.75)) return
  const target = overCap ? capBytes * 0.75 : (limit || 0) * 0.6
  const m = readMeta()
  const list = Object.entries(m).filter(([, v]) => !v.pin).sort((a, b) => a[1].at - b[1].at)
  const c = await caches.open(AUDIO_CACHE)
  for (const [url] of list) {
    if ((await quota()).usage < target) break
    try { await c.delete(url) } catch {}
    delete m[url]
  }
  writeMeta(m)
}

let silentBusy = false
export async function silentCache(tracks: Track[], opts: { pin?: boolean; budgetBytes?: number } = {}) {
  if (silentBusy) return 0
  silentBusy = true
  const budget = opts.budgetBytes ?? 350e6
  let spent = 0
  let n = 0
  try {
    for (const t of tracks) {
      if (!t.a) continue
      if (!navigator.onLine) break
      if (spent > budget) break
      if (await isCached(t.a)) { if (opts.pin) note(t.a, t.z || 0, true); continue }
      const ok = await store(t.a)
      if (!ok) continue
      spent += t.z || 0
      note(t.a, t.z || 0, !!opts.pin)
      n++
      await evictIfNeeded()
      await new Promise(r => setTimeout(r, 120))
    }
  } finally { silentBusy = false }
  return n
}

// ---------- تحضير تلقائي في الخلفية: السنة اللي باصص عليها الأول، وبعدها الأحدث ----------
let capBytes = 2e9
export function setCap(b: number) { if (b > 0) capBytes = b }

let prefRunning = false
let currentYear: number | null = null
export function setCurrentYear(y: number | null) { currentYear = y }

export function markHeard(url: string, size: number) {
  if (!url) return
  note(url, size || 0, true)
}

export async function startPrefetch(all: Track[], onStored?: (id: string) => void) {
  if (prefRunning) return
  prefRunning = true
  try {
    try { await (navigator.storage as any)?.persist?.() } catch {}
    const { usage, limit } = await quota()
    const free = Math.max(0, (limit || 2e9) - usage)
    const room = Math.max(0, capBytes - usage)
    const budget = Math.max(100e6, Math.min(room, free * 0.5))
    let spent = 0

    const years = Array.from(new Set(all.map(t => t.y).filter(Boolean))) as number[]
    years.sort((a, b) => b - a)
    const main: Track[] = []
    if (currentYear) main.push(...all.filter(t => t.y === currentYear))
    for (const y of years) if (y !== currentYear) main.push(...all.filter(t => t.y === y))
    main.push(...all.filter(t => !t.y))

    let i = 0
    let prio: Track[] = []
    let pi = 0
    let lastYear = currentYear

    for (;;) {
      if (!navigator.onLine) break
      if (spent > budget) break
      if (currentYear !== lastYear) {
        lastYear = currentYear
        prio = currentYear ? all.filter(t => t.y === currentYear) : []
        pi = 0
      }
      let t: Track | undefined
      while (pi < prio.length) {
        const c = prio[pi++]
        if (c.a && !(await isCached(c.a))) { t = c; break }
      }
      if (!t) {
        while (i < main.length) {
          const c = main[i++]
          if (c.a && !(await isCached(c.a))) { t = c; break }
        }
      }
      if (!t) break
      const ok = await store(t.a)
      if (!ok) continue
      note(t.a, t.z || 0, false)
      spent += t.z || 0
      onStored?.(t.id)
      await evictIfNeeded()
      await new Promise(r => setTimeout(r, 200))
    }
  } finally { prefRunning = false }
}
