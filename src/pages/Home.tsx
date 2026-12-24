import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import TrackRow from '../components/TrackRow'
import { Ic } from '../components/Icons'
import InstallBar from '../components/InstallBar'
import { arNum, norm, fmtTime } from '../lib/text'

export default function Home({ go }: { go: (r: string) => void }) {
  const { tracks, cache } = useApp()
  const [q, setQ] = useState('')

  const years = useMemo(() => {
    const m = new Map<number, { n: number; h: number }>()
    for (const t of tracks) {
      if (!t.y) continue
      const e = m.get(t.y) || { n: 0, h: 0 }
      e.n++; e.h += t.d
      m.set(t.y, e)
    }
    return Array.from(m.entries()).sort((a, b) => b[0] - a[0])
  }, [tracks])

  const mushaf = useMemo(() => tracks.filter(t => t.s === 'quran'), [tracks])
  const results = useMemo(() => {
    const s = norm(q)
    if (!s) return []
    return tracks.filter(t => norm(t.t).includes(s) || String(t.y || '').includes(s)).slice(0, 80)
  }, [q, tracks])

  const totalHours = Math.round(tracks.reduce((a, t) => a + t.d, 0) / 3600)

  return (
    <>
      <div className="top">
        <div className="mark"><img src="/icons/icon-192.png?v=3" alt="ياسر الدوسري" /></div>
        <div className="brand"><b className="wordmark">أنور زكريا</b><span className="kunya"><i>أبو عائشة</i> · ياسر الدوسري</span></div>
        <div className="spacer" />
      </div>

      <div className="hero">
        <div className="orb" />
        <h1>ياسر الدوسري</h1>
        <p>كل تلاواته، سنة ورا سنة — اضغط على السنة تسمع اللي فيها</p>
        <div className="stats">
          <div className="stat"><b>{arNum(tracks.length)}</b><span>تلاوة</span></div>
          <div className="stat"><b>{arNum(years.length)}</b><span>سنة</span></div>
          <div className="stat"><b>{arNum(totalHours)}</b><span>ساعة</span></div>
          <div className="stat"><b>{arNum(cache.done)}</b><span>على جهازك</span></div>
        </div>
      </div>

      <InstallBar />

      <div className="search">
        <Ic.search />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر على سورة أو سنة…" inputMode="search" />
        {q && <button className="clear" onClick={() => setQ('')} aria-label="مسح"><Ic.close /></button>}
      </div>

      {q ? (
        <>
          <div className="sectionhead"><h2>نتايج البحث</h2><span>{arNum(results.length)}</span></div>
          {results.length === 0 && <div className="empty">مفيش نتايج — جرّب اسم سورة تاني</div>}
          <div className="list">
            {results.map(t => <TrackRow key={t.id} t={t} queue={results.map(x => x.id)} go={go} />)}
          </div>
        </>
      ) : (
        <>
          <button className="card mushafcard" onClick={() => go('#/mushaf')}>
            <div className="mcicon"><Ic.book /></div>
            <div className="mctext">
              <b>المصحف المرتل</b>
              <span>{arNum(mushaf.length)} تلاوة · أربع مصاحف كاملة</span>
            </div>
            <span className="arrow">‹</span>
          </button>

          <div className="sectionhead"><h2>السنين الهجرية</h2><span>٢٧ سنة · من ١٤٢٤ لـ ١٤٤٨هـ</span></div>
          <div className="yeargrid">
            {years.map(([y, e]) => (
              <button key={y} className="ycard" onClick={() => go('#/y/' + y)}>
                <b>{arNum(y)}</b>
                <span>{arNum(e.n)} تلاوة</span>
                <i>{arNum(Math.round(e.h / 3600))} ساعة</i>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
