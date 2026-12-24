import { useEffect, useState } from 'react'
import { Ic } from './Icons'
import { cancelHold, fire, get, holdTap, inAppBrowser, subscribe } from '../lib/install'

export default function InstallBar() {
  const [hidden, setHidden] = useState(() => localStorage.getItem('dosari.insthide') === '1')
  const [st, setSt] = useState(() => get())
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [tick, setTick] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => subscribe(setSt), [])

  // لو رجع للصفحة من الخلفية أو من تطبيق تاني، بنعيد الفحص
  useEffect(() => {
    const bump = () => setTick(t => t + 1)
    window.addEventListener('pageshow', bump)
    window.addEventListener('focus', bump)
    document.addEventListener('visibilitychange', bump)
    return () => {
      window.removeEventListener('pageshow', bump)
      window.removeEventListener('focus', bump)
      document.removeEventListener('visibilitychange', bump)
    }
  }, [])

  const wv = inAppBrowser()

  const copy = async () => {
    const url = location.href
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const a = document.createElement('textarea')
      a.value = url
      document.body.appendChild(a)
      a.select()
      try { document.execCommand('copy') } catch {}
      a.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  // متصفح تطبيق (ماسنجر وغيره): التثبيت مستحيل فيه، فبنقولها مرة واحدة وبننسخ الرابط
  if (wv) {
    if (hidden) return null
    return (
      <div className="installbar" data-mode="webview" key={'wv' + tick}>
        <div className="ic"><img src="/icons/icon-192.png?v=3" alt="" /></div>
        <div className="tx">
          <b>{'ده متصفح ' + wv + ' ومش بيثبّت تطبيقات، افتح الرابط في كروم.'}</b>
        </div>
        <button className="cta" onClick={copy}>{copied ? 'اتنسخ ✓' : 'انسخ الرابط'}</button>
        <button className="x" aria-label="إخفاء" onClick={() => { setHidden(true); localStorage.setItem('dosari.insthide', '1') }}><Ic.close /></button>
      </div>
    )
  }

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
          setSay('كروم لسه ما عرضش التثبيت، اعمل تحديث للصفحة.')
        }
        setBusy(false)
      }, 1500)
      return
    }
    const r = await fire()
    setBusy(false)
    if (r !== 'prompted') setSay('كروم لسه ما عرضش التثبيت، اعمل تحديث للصفحة.')
  }

  return (
    <div className="installbar">
      <div className="ic"><img src="/icons/icon-192.png?v=3" alt="" /></div>
      <div className="tx">
        <b>{say || 'ثبّت التطبيق على شاشتك'}</b>
        {!say && <span>يفتح لوحده، ويشتغل بدون نت.</span>}
      </div>
      <button className="cta" onClick={tap}>{busy ? '…' : 'تثبيت'}</button>
      <button className="x" aria-label="إخفاء" onClick={() => { setHidden(true); localStorage.setItem('dosari.insthide', '1') }}><Ic.close /></button>
    </div>
  )
}
