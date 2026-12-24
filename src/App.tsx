import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import raw from './data/items.json'
import type { Track } from './lib/types'
import { AppCtx, Settings, useApp } from './lib/store'
import { PlayerProvider, usePlayer } from './lib/player'
import { cachedCount, cachedIds, clearAudio, drop, estimate, onProgress, pauseQueue, resumeQueue, runQueue, store } from './lib/offline'
import Home from './pages/Home'
import YearPage from './pages/YearPage'
import Mushaf from './pages/Mushaf'
import SettingsPage from './pages/Settings'
import PlayerBar from './components/PlayerBar'
import PlayerSheet from './components/PlayerSheet'
import { Ic } from './components/Icons'

const TRACKS = raw as Track[]

const ls = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d } },
  set(k: string, v: any) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
}

type Route = { name: 'home' | 'year' | 'mushaf' | 'settings'; id?: string }
function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, '')
  const [seg, id] = h.split('/')
  if (seg === 'y' && id) return { name: 'year', id }
  if (seg === 'mushaf') return { name: 'mushaf' }
  if (seg === 'settings') return { name: 'settings' }
  return { name: 'home' }
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash())
  const [fav, setFav] = useState<string[]>(() => ls.get('dosari.fav', []))
  const [settings, setSettingsState] = useState<Settings>(() => ls.get('dosari.set', { wifiOnly: true }))
  const [recent, setRecent] = useState<{ id: string; at: number }[]>(() => ls.get('dosari.recent', []))
  const [cached, setCached] = useState<Set<string>>(new Set())
  const [cache, setCache] = useState({ done: 0, total: 0, active: false, bytes: 0, current: '' })
  const [toastMsg, setToastMsg] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const toastTimer = useRef<any>(null)

  useEffect(() => {
    const on = () => setRoute(parseHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (r: string) => { location.hash = r }

  const toast = useCallback((m: string) => {
    setToastMsg(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600)
  }, [])

  const refreshCache = useCallback(async () => {
    const ids = await cachedIds(TRACKS)
    const bytes = TRACKS.reduce((a, t) => a + (ids.has(t.id) ? (t.z || 0) : 0), 0)
    setCache(c => ({ ...c, done: ids.size, bytes, total: TRACKS.length }))
    setCached(ids)
    return ids.size
  }, [])

  useEffect(() => {
    onProgress(p => setCache(c => ({ ...c, ...p })))
    refreshCache()
  }, [])

  useEffect(() => {
    const on = () => setOnline(navigator.onLine)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const toggleFav = (id: string) => {
    setFav(f => {
      const on = !f.includes(id)
      const n = on ? [...f, id] : f.filter(x => x !== id)
      ls.set('dosari.fav', n)
      return n
    })
  }

  const setSettings = (s: Partial<Settings>) => {
    setSettingsState(prev => { const n = { ...prev, ...s }; ls.set('dosari.set', n); return n })
  }

  const startCache = (list: Track[]) => { resumeQueue(); runQueue(list, { wifiOnly: settings.wifiOnly, onDone: id => setCached(s => new Set(s).add(id)) }) }
  const pauseCache = () => pauseQueue()
  const clearCache = async () => { await clearAudio(); setCached(new Set()); setCache(c => ({ ...c, done: 0, bytes: 0 })); toast('اتمسح كل اللي متحمّل') }
  const saveOne = async (t: Track) => {
    const ok = await store(t.a)
    if (ok) { setCached(s => new Set(s).add(t.id)); refreshCache(); toast('اتحمّلت على جهازك') }
    else toast('التحميل ما كملش — جرّب تاني')
    return ok
  }
  const delOne = async (t: Track) => { await drop(t.a); setCached(s => { const n = new Set(s); n.delete(t.id); return n }); refreshCache(); toast('اتمسحت من الجهاز') }

  const BY = useMemo(() => {
    const m: Record<string, Track> = {}
    for (const t of TRACKS) m[t.id] = t
    return m
  }, [])

  const value = {
    tracks: TRACKS, byId: BY, fav, settings, recent, cache, cached, toast, online,
    toggleFav, isFav: (id: string) => fav.includes(id),
    setSettings, refreshCache, clearCache, startCache, pauseCache, saveOne, delOne,
  }

  return (
    <AppCtx.Provider value={value}>
      <PlayerProvider tracks={TRACKS} byId={BY} onPlay={id => {
        setRecent(r => { const n = [{ id, at: Date.now() }, ...r.filter(x => x.id !== id)].slice(0, 30); ls.set('dosari.recent', n); return n })
      }}>
        <Shell route={route} go={go} online={online} />
        {toastMsg && <div className="toast">{toastMsg}</div>}
      </PlayerProvider>
    </AppCtx.Provider>
  )
}

function Shell({ route, go, online }: { route: Route; go: (r: string) => void; online: boolean }) {
  const player = usePlayer()
  useEffect(() => { player.setOpen(false) }, [route.name, route.id])
  return (
    <>
      <div className={'app' + (route.name === 'home' ? '' : ' wide')}>
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'year' && <YearPage y={route.id!} go={go} />}
        {route.name === 'mushaf' && <Mushaf go={go} />}
        {route.name === 'settings' && <SettingsPage />}
      </div>
      {player.id && <PlayerBar />}
      {player.open && player.id && <PlayerSheet />}
      <nav className="nav">
        <a href="#/" className={route.name === 'home' ? 'on' : ''}><Ic.home /><span>السنين</span></a>
        <a href="#/mushaf" className={route.name === 'mushaf' ? 'on' : ''}><Ic.book /><span>المصحف</span></a>
        <a href="#/settings" className={route.name === 'settings' ? 'on' : ''}><Ic.settings /><span>الإعدادات</span></a>
      </nav>
      {!online && <div className="toast" style={{ bottom: 'calc(var(--nav) + 130px)' }}>مفيش نت — اللي متحمّل شغال عادي</div>}
    </>
  )
}
