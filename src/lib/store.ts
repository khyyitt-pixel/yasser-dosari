import { createContext, useContext } from 'react'
import type { Track } from './types'

export type Settings = { wifiOnly: boolean }
export type CacheState = { done: number; total: number; active: boolean; bytes: number; current: string }

export type AppState = {
  tracks: Track[]
  byId: Record<string, Track>
  fav: string[]
  settings: Settings
  recent: { id: string; at: number }[]
  cache: CacheState
  cached: Set<string>
  online: boolean
  toast: (msg: string) => void
  toggleFav: (id: string) => void
  isFav: (id: string) => boolean
  setSettings: (s: Partial<Settings>) => void
  refreshCache: () => Promise<any>
  clearCache: () => Promise<void>
  startCache: (list: Track[]) => void
  pauseCache: () => void
  saveOne: (t: Track) => Promise<boolean>
  delOne: (t: Track) => Promise<void>
}

export const AppCtx = createContext<AppState>(null as any)
export const useApp = () => useContext(AppCtx)
