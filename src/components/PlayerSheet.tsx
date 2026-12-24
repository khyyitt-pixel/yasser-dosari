import { useState } from 'react'
import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import { Ic, Ornament } from './Icons'
import { fmtTime, arNum } from '../lib/text'

export default function PlayerSheet() {
  const { byId, isFav, toggleFav, cached, saveOne, delOne, playlists, addToPlaylist } = useApp()
  const pl = usePlayer()
  const t = pl.id ? byId[pl.id] : null
  if (!t) return null
  const pct = pl.dur ? (pl.time / pl.dur) * 100 : 0
  const onDevice = cached.has(t.id)
  const [pick, setPick] = useState(false)
  return (
    <div className="sheetwrap">
      <div className="bg" onClick={() => pl.setOpen(false)} />
      <div className="sheet">
        <div className="grab" />
        <div className="art">
          <Ornament className="orn" style={{ color: 'var(--gold2)' }} />
          <div className="cap">{t.y ? 'رمضان ' + arNum(t.y) + 'هـ' : 'ياسر الدوسري'}</div>
        </div>
        <div className="nowplay">
          <h2>{t.t}</h2>
          <p>{[t.b, t.d ? fmtTime(t.d) : ''].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="curverse">
          {pl.error ? <div style={{ color: 'var(--danger)', fontSize: 14, fontFamily: 'var(--font-ui)' }}>{pl.error}</div>
            : <div style={{ opacity: .45, fontSize: 15, fontFamily: 'var(--font-ui)' }}>♪</div>}
        </div>
        <div className="seek">
          <div className="bar" onClick={e => {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
            const x = r.right - e.clientX
            pl.seek((x / r.width) * (pl.dur || 0))
          }}>
            <i style={{ width: pct + '%' }} />
            <b style={{ insetInlineStart: `calc(${pct}% - 6px)` }} />
          </div>
          <div className="times"><span>{fmtTime(pl.time)}</span><span>{fmtTime(pl.dur)}</span></div>
        </div>
        <div className="controls">
          <button className="c" onClick={pl.prev} aria-label="السابق"><Ic.next /></button>
          <button className="c" onClick={() => pl.seek(pl.time - 10)} aria-label="رجوع ١٠"><span style={{ fontSize: 11, fontWeight: 700 }}>١٠−</span></button>
          <button className="c play" onClick={pl.toggle} aria-label="تشغيل">{pl.playing ? <Ic.pause /> : <Ic.play />}</button>
          <button className="c" onClick={() => pl.seek(pl.time + 10)} aria-label="تقدم ١٠"><span style={{ fontSize: 11, fontWeight: 700 }}>+١٠</span></button>
          <button className="c" onClick={pl.next} aria-label="التالي"><Ic.prev /></button>
        </div>
        <div className="extra">
          <button className={'x' + (isFav(t.id) ? ' on' : '')} onClick={() => toggleFav(t.id)}>{isFav(t.id) ? 'في المفضلة' : 'أضف للمفضلة'}</button>
          {playlists.length > 0 && <button className="x" onClick={() => setPick(v => !v)}>أضف لقائمة</button>}
          <button className={'x' + (onDevice ? ' on' : '')} onClick={() => onDevice ? delOne(t) : saveOne(t)}>{onDevice ? 'امسح من الجهاز' : 'حمّل على الجهاز'}</button>
          <button className={'x' + (pl.rate !== 1 ? ' on' : '')} onClick={() => {
            const rates = [0.75, 1, 1.25, 1.5]
            const i = rates.indexOf(pl.rate)
            pl.setRate(rates[(i + 1) % rates.length])
          }}>السرعة {pl.rate}×</button>
        </div>
        {pick && (
          <div className="extra" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {playlists.map(pl => (
              <button key={pl.id} className="x" onClick={() => { addToPlaylist(pl.id, t.id); setPick(false) }}>{pl.name}</button>
            ))}
          </div>
        )}
        <div className="pad" style={{ paddingTop: 14 }}>
          <div className="links">
            {t.p && <a className="link" href={t.p} target="_blank" rel="noreferrer"><Ic.ext /><b style={{ fontSize: 12.5 }}>المصدر الرسمي</b><span>{t.p}</span></a>}
          </div>
        </div>
        <div style={{ height: 18 }} />
      </div>
    </div>
  )
}
