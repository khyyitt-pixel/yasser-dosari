import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import TrackRow from '../components/TrackRow'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'

export default function Mushaf({ go }: { go: (r: string) => void }) {
  const { tracks } = useApp()
  const mushaf = useMemo(() => tracks.filter(t => t.s === 'quran'), [tracks])
  const collections = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of mushaf) m.set(t.c, (m.get(t.c) || 0) + 1)
    return Array.from(m.entries())
  }, [mushaf])
  const [c, setC] = useState<string>('')
  const cur = c || collections[0]?.[0] || ''
  const list = mushaf.filter(t => t.c === cur)

  return (
    <>
      <div className="top">
        <button className="iconbtn" onClick={() => go('#/')} aria-label="رجوع"><Ic.prev /></button>
        <div className="brand"><b className="wordmark">المصحف</b><span className="kunya">{arNum(mushaf.length)} تلاوة · سور كاملة</span></div>
        <div className="spacer" />
      </div>
      <div className="chips">
        {collections.map(([name, n]) => (
          <button key={name} className={'chip' + (cur === name ? ' on' : '')} onClick={() => setC(name)}>
            {name.replace('التلاوات', '').trim()} <i>{arNum(n)}</i>
          </button>
        ))}
      </div>
      <div className="list">
        {list.map(t => <TrackRow key={t.id} t={t} queue={list.map(x => x.id)} go={go} />)}
      </div>
      <div style={{ height: 20 }} />
    </>
  )
}
