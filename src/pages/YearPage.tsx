import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import TrackRow from '../components/TrackRow'
import { Ic } from '../components/Icons'
import { arNum, norm, fmtTime } from '../lib/text'

const SECS = [
  { k: 'all', label: 'الكل' },
  { k: 'taraweeh', label: 'تراويح' },
  { k: 'prayers', label: 'فروض' },
  { k: 'miscellanies', label: 'منوّعة' },
]

export default function YearPage({ y, go }: { y: string; go: (r: string) => void }) {
  const { tracks, startCache, cache } = useApp()
  const [sec, setSec] = useState('all')
  const [q, setQ] = useState('')
  const year = Number(y)

  const all = useMemo(() => tracks.filter(t => t.y === year), [tracks, year])
  const list = useMemo(() => {
    const s = norm(q)
    return all.filter(t => (sec === 'all' || t.s === sec) && (!s || norm(t.t).includes(s)))
  }, [all, sec, q])
  const queue = list.map(t => t.id)
  const hours = Math.round(all.reduce((a, t) => a + t.d, 0) / 3600)
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: all.length }
    for (const t of all) m[t.s] = (m[t.s] || 0) + 1
    return m
  }, [all])

  return (
    <>
      <div className="top">
        <button className="iconbtn" onClick={() => go('#/')} aria-label="رجوع"><Ic.prev /></button>
        <div className="brand"><b className="wordmark">سنة {arNum(year)}هـ</b><span className="kunya">{arNum(all.length)} تلاوة · {arNum(hours)} ساعة</span></div>
        <div className="spacer" />
      </div>

      <div className="search">
        <Ic.search />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر جوه السنة…" inputMode="search" />
        {q && <button className="clear" onClick={() => setQ('')} aria-label="مسح"><Ic.close /></button>}
      </div>

      <div className="chips">
        {SECS.filter(s => s.k === 'all' || counts[s.k]).map(s => (
          <button key={s.k} className={'chip' + (sec === s.k ? ' on' : '')} onClick={() => setSec(s.k)}>
            {s.label} <i>{arNum(counts[s.k] || 0)}</i>
          </button>
        ))}
      </div>

      <div className="actions">
        <button className="btn gold" onClick={() => {
          const gb = list.reduce((a, t) => a + (t.z || 0), 0) / 1e9
          if (gb > 0.4 && !confirm(`السنة دي حوالي ${gb.toFixed(1)} جيجا. تكمل التحميل؟`)) return
          startCache(list)
        }} disabled={cache.active}>
          {cache.active ? `بيتحمّل… ${arNum(cache.done)}/${arNum(cache.total)}` : 'حمّل السنة كلها'}
        </button>
      </div>

      {list.length === 0 && <div className="empty">مفيش تلاوات بالفلتر ده</div>}
      <div className="list">
        {list.map(t => <TrackRow key={t.id} t={t} queue={queue} go={go} />)}
      </div>
      <div style={{ height: 20 }} />
    </>
  )
}
