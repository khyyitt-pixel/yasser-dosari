import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import type { Track } from '../lib/types'
import { Ic } from './Icons'
import { fmtTime, arNum } from '../lib/text'

export default function TrackRow({ t, queue, go }: { t: Track; queue: string[]; go: (r: string) => void }) {
  const { isFav, toggleFav, cached, saveOne, delOne, cache } = useApp()
  const player = usePlayer()
  const playing = player.id === t.id
  const onDevice = cached.has(t.id)
  return (
    <div className={"row" + (playing ? " playing" : "")} data-id={t.id}>
      <button className="pbtn" aria-label="تشغيل" onClick={e => {
        e.stopPropagation()
        if (playing) player.toggle()
        else player.play(t.id, queue)
      }}>
        {playing && player.playing ? <Ic.pause /> : <Ic.play />}
      </button>
      <div className="meta" onClick={() => player.play(t.id, queue)} style={{ cursor: 'pointer' }}>
        <b>{t.t}</b>
        <div className="sub">
          <span>{t.b || (t.s === 'taraweeh' ? 'تراويح' : t.s === 'prayers' ? 'فروض' : t.s === 'quran' ? 'مصحف' : 'منوّعة')}</span>
          {t.d ? <><i className="dot" /><span>{fmtTime(t.d)}</span></> : null}
          {onDevice ? <><i className="dot" /><span className="badge off"><Ic.check /> على جهازك</span></> : null}
        </div>
      </div>
      <button className={'iconbtn dl' + (onDevice ? ' on' : '')} aria-label={onDevice ? 'مسح من الجهاز' : 'تحميل'} onClick={e => {
        e.stopPropagation()
        onDevice ? delOne(t) : saveOne(t)
      }}>
        {cache.active && cache.current === t.t ? <span className="sp" /> : onDevice ? <Ic.trash /> : <Ic.cloud />}
      </button>
      <button className={'heart' + (isFav(t.id) ? ' on' : '')} aria-label="المفضلة" onClick={() => toggleFav(t.id)}>
        {isFav(t.id) ? <Ic.heartFill /> : <Ic.heart />}
      </button>
    </div>
  )
}
