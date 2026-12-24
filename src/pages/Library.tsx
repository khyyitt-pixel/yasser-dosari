import { useState } from 'react'
import { useApp } from '../lib/store'
import TrackRow from '../components/TrackRow'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'

export default function Library({ go }: { go: (r: string) => void }) {
  const { tracks, byId, fav, recent, playlists, addPlaylist, deletePlaylist, removeFromPlaylist, cloudOn } = useApp()
  const [tab, setTab] = useState<'fav' | 'recent' | 'lists'>('fav')
  const [open, setOpen] = useState<string>('')
  const [name, setName] = useState('')

  const favTracks = fav.map(id => byId[id]).filter(Boolean)
  const recentTracks = recent.map(r => byId[r.id]).filter(Boolean)
  const list = open ? (playlists.find(p => p.id === open)?.ids || []).map(id => byId[id]).filter(Boolean) : []

  return (
    <>
      <div className="top">
        <div className="brand"><b className="wordmark">مكتبتي</b><span className="kunya">{cloudOn ? 'متزامنة على حسابك' : 'محفوظة على جهازك'}</span></div>
        <div className="spacer" />
      </div>

      <div className="chips">
        <button className={'chip' + (tab === 'fav' ? ' on' : '')} onClick={() => { setTab('fav'); setOpen('') }}>المفضلة <i>{arNum(favTracks.length)}</i></button>
        <button className={'chip' + (tab === 'recent' ? ' on' : '')} onClick={() => { setTab('recent'); setOpen('') }}>آخر ما سمعت <i>{arNum(recentTracks.length)}</i></button>
        <button className={'chip' + (tab === 'lists' ? ' on' : '')} onClick={() => { setTab('lists'); setOpen('') }}>قوائم التشغيل <i>{arNum(playlists.length)}</i></button>
      </div>

      {tab === 'fav' && (
        <>
          {favTracks.length === 0 && <div className="empty">لسه مفيش حاجة في المفضلة — دوس القلب على أي تلاوة</div>}
          <div className="list">{favTracks.map(t => <TrackRow key={t.id} t={t} queue={favTracks.map(x => x.id)} go={go} />)}</div>
        </>
      )}

      {tab === 'recent' && (
        <>
          {recentTracks.length === 0 && <div className="empty">لسه ما سمعتش حاجة</div>}
          <div className="list">{recentTracks.map(t => <TrackRow key={t.id} t={t} queue={recentTracks.map(x => x.id)} go={go} />)}</div>
        </>
      )}

      {tab === 'lists' && !open && (
        <>
          <div className="actions">
            <input className="searchinput" value={name} onChange={e => setName(e.target.value)} placeholder="اسم القائمة الجديدة…" />
            <button className="btn gold" onClick={async () => { if (!name.trim()) return; await addPlaylist(name.trim()); setName('') }}>اعمل قائمة</button>
          </div>
          {playlists.length === 0 && <div className="empty">مفيش قوائم لسه</div>}
          <div className="list">
            {playlists.map(p => (
              <div className="row" key={p.id}>
                <button className="pbtn" onClick={() => setOpen(p.id)} aria-label="فتح"><Ic.library /></button>
                <div className="meta" onClick={() => setOpen(p.id)} style={{ cursor: 'pointer' }}>
                  <b>{p.name}</b>
                  <div className="sub"><span>{arNum(p.ids.length)} تلاوة</span></div>
                </div>
                <button className="heart" onClick={() => deletePlaylist(p.id)} aria-label="مسح القائمة"><Ic.trash /></button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'lists' && open && (
        <>
          <div className="sectionhead">
            <h2>{playlists.find(p => p.id === open)?.name}</h2>
            <button className="linkbtn" onClick={() => setOpen('')}>رجوع للقوائم</button>
          </div>
          {list.length === 0 && <div className="empty">القائمة فاضية — ضيف تلاوات من المشغل</div>}
          <div className="list">
            {list.map(t => (
              <div key={t.id}>
                <TrackRow t={t} queue={list.map(x => x.id)} go={go} />
                <button className="linkbtn" style={{ paddingInlineStart: 64 }} onClick={() => removeFromPlaylist(open, t.id)}>شيلها من القائمة</button>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ height: 24 }} />
    </>
  )
}
