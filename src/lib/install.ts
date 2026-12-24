// حالة تثبيت التطبيق في مكان واحد: البيت والإعدادات بيسمعوا لنفس الحدث
export type InstallState = { installed: boolean; evt: any }

const KEY = 'dosari.installed'
let state: InstallState = { installed: false, evt: null }
const subs = new Set<(s: InstallState) => void>()

function readFlag(): boolean {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

function standalone(): boolean {
  try {
    return matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
  } catch { return false }
}

export function get(): InstallState { return state }

export function subscribe(fn: (s: InstallState) => void) {
  subs.add(fn)
  fn(state)
  return () => { subs.delete(fn) }
}

function emit(p: Partial<InstallState>) {
  state = { ...state, ...p }
  subs.forEach(f => f(state))
}

export function markInstalled() {
  try { localStorage.setItem(KEY, '1') } catch {}
  emit({ installed: true, evt: null })
}

export function setPrompt(e: any) {
  if (state.installed) return
  ;(window as any).__bipFired = true
  emit({ evt: e })
  if (pending) { pending = false; fire() }
}

let pending = false
let firing = false

/** ينفّذ نافذة التثبيت الحقيقية. بيرجّع: prompted / no-event / busy */
export async function fire(): Promise<'prompted' | 'no-event' | 'busy'> {
  if (state.installed) return 'no-event'
  const e = state.evt
  if (!e) return 'no-event'
  if (firing) return 'busy'
  firing = true
  try {
    e.prompt()
    let choice: any = null
    try { choice = await e.userChoice } catch {}
    ;(window as any).__installOutcome = choice && choice.outcome
    emit({ evt: null })
    ;(window as any).__bip = null
    if (choice && choice.outcome === 'accepted') markInstalled()
    return 'prompted'
  } catch {
    emit({ evt: null })
    return 'no-event'
  } finally {
    firing = false
  }
}

/** لو المستخدم دوس قبل ما المتصفح يجهّز العرض، بننفّذه أول ما يوصل */
export function holdTap() { pending = true }
export function cancelHold() { pending = false }

export function clearPrompt() { emit({ evt: null }) }

let started = false
export function initInstall() {
  if (started) return
  started = true

  // الحدث ممكن يكون وصل قبل ما الموديول يشتغل
  const early = (window as any).__bip
  if (early) setPrompt(early)

  // لو اتفتح كتطبيق متثبت (آيفون ما بيبعتش appinstalled) نعتبره متثبت ونسجّلها
  if (standalone()) markInstalled()
  else if (readFlag()) emit({ installed: true })

  window.addEventListener('appinstalled', () => markInstalled())

  try {
    const mq = matchMedia('(display-mode: standalone)')
    const on = () => { if (mq.matches) markInstalled() }
    if ((mq as any).addEventListener) mq.addEventListener('change', on)
    else if ((mq as any).addListener) (mq as any).addListener(on)
  } catch {}

  // أندرويد كروم: لو التطبيق متثبت فعلًا على الجهاز
  try {
    const fn = (navigator as any).getInstalledRelatedApps
    if (typeof fn === 'function') {
      fn.call(navigator).then((apps: any[]) => { if (apps && apps.length) markInstalled() }).catch(() => {})
    }
  } catch {}
}

/** المتصفحات الداخلية (ماسنجر، إنستجرام، فيسبوك، تيك توك، لينكدإن) ما بتفتحش نافذة تثبيت خالص */
export function inAppBrowser(ua?: string): string | null {
  const s = ua || (typeof navigator !== 'undefined' ? navigator.userAgent : '') || ''
  if (/FBAN\/MessengerFor|FB_IAB\/Messenger|MessengerForiOS|FBAN\/Messenger/i.test(s)) return 'ماسنجر'
  if (/Instagram/i.test(s)) return 'إنستجرام'
  if (/FBAN\/|FBAV\/|FB_IAB\//i.test(s)) return 'فيسبوك'
  if (/musical_ly|BytedanceWebview|TikTok|Bytedance/i.test(s)) return 'تيك توك'
  if (/LinkedInApp/i.test(s)) return 'لينكدإن'
  if (/; wv\)/i.test(s)) return 'متصفح التطبيق'
  return null
}
