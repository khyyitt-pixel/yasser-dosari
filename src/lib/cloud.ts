const URL_ = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined
const KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined

export const cloudEnabled = !!(URL_ && KEY)

let client: any = null
export async function getClient() {
  if (!cloudEnabled) return null
  if (client) return client
  const mod: any = await import('@supabase/supabase-js')
  client = mod.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  return client
}

export type Remote = {
  fav: string[]
  playlists: { id: string; name: string; ids: string[] }[]
  recent: string[]
}

/**
 * المزامنة بتشتغل بس لو فيه جلسة حقيقية دخلها المستخدم بنفسه.
 * التطبيق عمره ما بيعمل جلسة من نفسه: المفضلة والقوائم وآخر ما سمع محفوظين على الجهاز.
 */
export async function ensureSession(): Promise<{ id: string } | null> {
  const c = await getClient()
  if (!c) return null
  try {
    const { data } = await c.auth.getSession()
    const u = data?.session?.user
    if (!u || (u as any).is_anonymous) return null
    return { id: u.id }
  } catch {
    return null
  }
}

export async function pullAll(userId: string): Promise<Remote | null> {
  const c = await getClient()
  if (!c) return null
  try {
    const [f, p, i, r] = await Promise.all([
      c.from('dosari_favorites').select('track_id').eq('user_id', userId),
      c.from('dosari_playlists').select('id,name').eq('user_id', userId),
      c.from('dosari_playlist_items').select('playlist_id,track_id,position'),
      c.from('dosari_recent').select('track_id,at').eq('user_id', userId).order('at', { ascending: false }).limit(40),
    ])
    const items = (i.data || []) as any[]
    const lists = ((p.data || []) as any[]).map(pl => ({
      id: pl.id,
      name: pl.name,
      ids: items.filter(x => x.playlist_id === pl.id).sort((a, b) => (a.position || 0) - (b.position || 0)).map(x => x.track_id),
    }))
    return {
      fav: ((f.data || []) as any[]).map(x => x.track_id),
      playlists: lists,
      recent: ((r.data || []) as any[]).map(x => x.track_id),
    }
  } catch {
    return null
  }
}

export async function pushFav(userId: string, id: string, on: boolean) {
  const c = await getClient()
  if (!c) return
  try {
    if (on) await c.from('dosari_favorites').upsert({ user_id: userId, track_id: id })
    else await c.from('dosari_favorites').delete().eq('user_id', userId).eq('track_id', id)
  } catch {}
}

export async function pushRecent(userId: string, id: string) {
  const c = await getClient()
  if (!c) return
  try {
    await c.from('dosari_recent').upsert({ user_id: userId, track_id: id, at: new Date().toISOString() })
  } catch {}
}

export async function createPlaylist(userId: string, name: string): Promise<string | null> {
  const c = await getClient()
  if (!c) return null
  try {
    const { data } = await c.from('dosari_playlists').insert({ user_id: userId, name }).select('id').single()
    return data?.id || null
  } catch {
    return null
  }
}

export async function addItem(playlistId: string, id: string, position = 0) {
  const c = await getClient()
  if (!c) return
  try {
    await c.from('dosari_playlist_items').upsert({ playlist_id: playlistId, track_id: id, position })
  } catch {}
}

export async function removeItem(playlistId: string, id: string) {
  const c = await getClient()
  if (!c) return
  try {
    await c.from('dosari_playlist_items').delete().eq('playlist_id', playlistId).eq('track_id', id)
  } catch {}
}

export async function deleteList(playlistId: string) {
  const c = await getClient()
  if (!c) return
  try {
    await c.from('dosari_playlists').delete().eq('id', playlistId)
  } catch {}
}
