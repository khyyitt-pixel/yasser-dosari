import { useEffect, useState } from 'react'
import { Ic } from './Icons'
import { cancelHold, fire, get, holdTap, subscribe } from '../lib/install'

export default function InstallBar() {
  const [hidden, setHidden] = useState(() => localStorage.getItem('dosari.insthide') === '1')
  const [st, setSt] = useState(() => get())
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')

  useEffect(() => subscribe(setSt), [])

  if (st.installed || hidden) return null

  const tap = async () => {
    if (busy) return
    setBusy(true)
    setSay('')
    const evt = (window as any).__bip || st.evt
    if (!evt) {
      holdTap()
      setTimeout(() => {
        if (!(window as any).__bip) {
          cancelHold()
          setSay('التثبيت مش متاح في المتصفح ده')
        }
        setBusy(false)
      }, 1500)
      return
    }
    const r = await fire()
    setBusy(false)
    if (r !== 'prompted') setSay('التثبيت مش متاح في المتصفح ده')
  }

  return (
    <div className="installbar">
      <div className="ic"><img src="/icons/icon-192.png" alt="" /></div>
      <div className="tx">
        <b>{say || 'ثبّت التطبيق على شاشتك'}</b>
        {!say && <span>يفتح لوحده، ويشتغل بدون نت.</span>}
      </div>
      <button className="cta" onClick={tap}>{busy ? '…' : 'تثبيت'}</button>
      <button className="x" aria-label="إخفاء" onClick={() => { setHidden(true); localStorage.setItem('dosari.insthide', '1') }}><Ic.close /></button>
    </div>
  )
}
