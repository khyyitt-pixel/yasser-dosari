import { useApp } from '../lib/store'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'
import { useEffect, useState } from 'react'
import { get, subscribe, fire, holdTap, cancelHold } from '../lib/install'
import { setCap } from '../lib/offline'

export default function SettingsPage() {
  const { cache, settings, setSettings, clearCache, online } = useApp()
  const [inst, setInst] = useState(get())
  useEffect(() => subscribe(setInst), [])
  const gb = cache.bytes / 1e9
  const cap = settings.cap || 2e9
  useEffect(() => { setCap(cap) }, [cap])
  const CAPS = [{ v: 5e8, t: '٥٠٠ ميجا' }, { v: 1e9, t: '١ جيجا' }, { v: 2e9, t: '٢ جيجا' }, { v: 4e9, t: '٤ جيجا' }]

  return (
    <>
      <div className="top">
        <div className="brand"><b className="wordmark">الإعدادات</b><span className="kunya">ياسر الدوسري</span></div>
        <div className="spacer" />
      </div>

      <div className="card">
        <div className="fact"><b>على جهازك</b><span>{arNum(cache.done)} تلاوة · {gb >= 1 ? gb.toFixed(1) + ' جيجا' : Math.round(cache.bytes / 1e6) + ' ميجا'}</span></div>
        <div className="fact"><b>النت</b><span>{online ? 'متصل' : 'مش متصل'}</span></div>
        {cache.active && <div className="progress"><i style={{ width: (cache.done / Math.max(1, cache.total)) * 100 + '%' }} /></div>}
      </div>

      <div className="card">
        <button className="switch" onClick={() => setSettings({ wifiOnly: !settings.wifiOnly })}>
          <span>التخزين على الواي فاي بس</span>
          <i className={settings.wifiOnly ? 'on' : ''} />
        </button>
        <div className="fact" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 8 }}>
          <b>حد التخزين</b>
          <div className="chips" style={{ margin: 0 }}>
            {CAPS.map(c => (
              <button key={c.v} className={'chip' + (cap === c.v ? ' on' : '')} onClick={() => setSettings({ cap: c.v })}>{c.t}</button>
            ))}
          </div>
        </div>
        <button className="btn danger" onClick={clearCache}>امسح كل اللي متحمّل</button>
      </div>

      <div className="card">
        {inst.installed ? <div className="fact"><b>التطبيق متثبت</b><span>شغّله من الشاشة الرئيسية</span></div>
          : <button className="btn gold" onClick={async () => { holdTap(); const r = await fire(); cancelHold(); if (r !== 'prompted') alert('من قائمة المتصفح: أضف للشاشة الرئيسية') }}><Ic.plus /> ثبّت التطبيق على الشاشة</button>}
      </div>

      <div className="note">
        الصوت من قناة الشيخ الرسمية (yaldosry.com). التلاوات بتتخزن على جهازك لوحدها عشان تشتغل من غير نت.
      </div>
      <div style={{ height: 24 }} />
    </>
  )
}
