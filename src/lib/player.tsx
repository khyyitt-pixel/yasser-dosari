import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import type { Track } from './types'

type PlayerState = {
  id: string | null
  queue: string[]
  playing: boolean
  time: number
  dur: number
  rate: number
  open: boolean
  error: string
}

type Ctx = PlayerState & {
  play: (id: string, queue?: string[]) => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (t: number) => void
  setRate: (r: number) => void
  setOpen: (b: boolean) => void
  stop: () => void
  el: () => HTMLAudioElement | null
}

const P = createContext<Ctx>(null as any)
export const usePlayer = () => useContext(P)

const LS_POS = 'dosari.pos'

export function PlayerProvider({ tracks, byId, children, onPlay }: { tracks: Track[]; byId: Record<string, Track>; children: ReactNode; onPlay?: (id: string) => void }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [st, setSt] = useState<PlayerState>({ id: null, queue: [], playing: false, time: 0, dur: 0, rate: 1, open: false, error: '' })
  const stRef = useRef(st)
  stRef.current = st

  if (!audioRef.current && typeof Audio !== 'undefined') {
    const a = new Audio()
    a.preload = 'auto'
    a.id = 'dosari-audio'
    ;(a as any).playsInline = true
    if (typeof document !== 'undefined') {
      a.style.display = 'none'
      document.body.appendChild(a)
    }
    audioRef.current = a
  }

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const onTime = () => setSt(s => ({ ...s, time: a.currentTime, dur: isFinite(a.duration) ? a.duration : s.dur }))
    const onEnd = () => {
      const s0 = stRef.current
      const cur = s0.id
      try { a.currentTime = 0 } catch {}
      if (cur) clearPos(cur)
      setSt(s => ({ ...s, playing: false, time: 0 }))
      const i = s0.queue.indexOf(cur || '')
      const nx = i >= 0 ? s0.queue[i + 1] : null
      if (nx) setTimeout(() => playRef.current(nx, s0.queue), 150)
    }
    const onPlay = () => setSt(s => ({ ...s, playing: true, error: '' }))
    const onPause = () => setSt(s => ({ ...s, playing: false }))
    const onErr = () => setSt(s => ({ ...s, playing: false, error: navigator.onLine ? 'مش قادر يشغّل التلاوة' : 'التلاوة دي لسه ما اتحمّلتش على الجهاز' }))
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('ended', onEnd)
    a.addEventListener('play', onPlay)
    a.addEventListener('pause', onPause)
    a.addEventListener('error', onErr)
    return () => {
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('ended', onEnd)
      a.removeEventListener('play', onPlay)
      a.removeEventListener('pause', onPause)
      a.removeEventListener('error', onErr)
    }
  }, [])

  const clearPos = (id: string) => {
    try {
      const all = JSON.parse(localStorage.getItem(LS_POS) || '{}')
      delete all[id]
      localStorage.setItem(LS_POS, JSON.stringify(all))
    } catch {}
  }

  const savePos = (id: string, t: number) => {
    try {
      const all = JSON.parse(localStorage.getItem(LS_POS) || '{}')
      all[id] = Math.floor(t)
      localStorage.setItem(LS_POS, JSON.stringify(all))
    } catch {}
  }

  const play = (id: string, queue?: string[]) => {
    const t = byId[id]
    const a = audioRef.current
    if (!t || !a) return
    if (!t.a) { setSt(s => ({ ...s, id, error: 'التلاوة دي مش متاحة', playing: false, queue: queue || s.queue })); return }
    const same = st.id === id
    setSt(s => ({ ...s, id, queue: queue && queue.length ? queue : (s.queue.includes(id) ? s.queue : [id]), error: '' }))
    if (!same) {
      a.src = t.a
      try {
        const all = JSON.parse(localStorage.getItem(LS_POS) || '{}')
        const saved = all[id] || 0
        a.currentTime = saved > 0 ? saved : 0
      } catch {}
      a.playbackRate = st.rate
    }
    try {
      if (a.duration && isFinite(a.duration) && a.currentTime >= a.duration - 0.4) a.currentTime = 0
    } catch {}
    a.play().catch(() => setSt(s => ({ ...s, playing: false, error: 'مش قادر يشغّل التلاوة' })))
    onPlay?.(id)
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: t.t, artist: 'ياسر الدوسري', album: t.y ? 'رمضان ' + t.y + 'هـ' : 'ياسر الدوسري', artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] })
        navigator.mediaSession.setActionHandler('play', () => a.play())
        navigator.mediaSession.setActionHandler('pause', () => a.pause())
        navigator.mediaSession.setActionHandler('nexttrack', () => next())
        navigator.mediaSession.setActionHandler('previoustrack', () => prev())
      } catch {}
    }
  }

  const playRef = useRef(play)
  playRef.current = play

  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    if (!st.id) return
    if (a.paused) {
      try { if (a.duration && isFinite(a.duration) && a.currentTime >= a.duration - 0.4) a.currentTime = 0 } catch {}
      a.play().catch(() => {})
    } else a.pause()
  }

  const next = () => {
    const i = st.queue.indexOf(st.id || '')
    const nx = st.queue[i + 1]
    if (nx) play(nx, st.queue)
  }
  const prev = () => {
    const i = st.queue.indexOf(st.id || '')
    const pv = st.queue[i - 1]
    if (pv) play(pv, st.queue)
  }

  const seek = (t: number) => {
    const a = audioRef.current
    if (!a) return
    a.currentTime = Math.max(0, Math.min(t, a.duration || t))
    setSt(s => ({ ...s, time: a.currentTime }))
  }

  const setRate = (r: number) => {
    const a = audioRef.current
    if (a) a.playbackRate = r
    setSt(s => ({ ...s, rate: r }))
  }

  const stop = () => {
    const a = audioRef.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    setSt(s => ({ ...s, id: null, playing: false, time: 0, open: false }))
  }

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const iv = setInterval(() => {
      if (!st.id || a.paused) return
      const d = a.duration
      if (d && isFinite(d) && a.currentTime > d - 2) return
      savePos(st.id, a.currentTime)
    }, 4000)
    return () => clearInterval(iv)
  }, [st.id])

  const value: Ctx = { ...st, play, toggle, next, prev, seek, setRate, setOpen: b => setSt(s => ({ ...s, open: b })), stop, el: () => audioRef.current }
  return <P.Provider value={value}>{children}</P.Provider>
}
