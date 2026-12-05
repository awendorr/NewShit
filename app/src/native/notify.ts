// Telefon bildirimleri: Android'deki Notify eklentisi (NotifyPlugin.java). Asil kontrol arka planda,
// 15 dakikada bir calisan isle (RefreshJob + Notifier) yapilir; burasi yalnizca ayarlari tasir.
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useEffect, useState } from 'react'

export interface NotifyStatus {
  enabled: boolean
  /** virgulle ayrilmis turler: son_dakika, sehitler, savas, superlig, yapay_zeka, ekonomi_tr, gol */
  cats: string
  permitted: boolean
  permission: 'granted' | 'denied' | 'prompt'
  /** son cokmenin yigin izi (hata ayiklama icin) */
  crash?: string | null
}

interface NotifyPlugin {
  getStatus(): Promise<NotifyStatus>
  configure(o: { enabled: boolean; cats: string }): Promise<NotifyStatus>
  requestPermission(): Promise<NotifyStatus>
  openSettings(): Promise<void>
  clearCrash(): Promise<void>
  test(): Promise<{ sent: boolean }>
  consumeOpen(): Promise<{ target?: string | null }>
  pushWidgetData(o: { feed?: string; football?: string }): Promise<void>
  addListener(ev: 'open', cb: (e: { target: string }) => void): Promise<PluginListenerHandle>
}

const Notify = registerPlugin<NotifyPlugin>('Notify')
export const nativeNotify = Capacitor.getPlatform() === 'android'

export const NOTIFY_TYPES: { id: string; label: string; note: string }[] = [
  { id: 'son_dakika', label: 'Son dakika', note: 'Son dakika olarak işaretlenen her haber' },
  { id: 'sehitler', label: 'Şehitlerimiz', note: 'Şehit haberleri' },
  { id: 'gol', label: 'Süper Lig golleri', note: 'Canlı maçlarda gol ve maç sonucu' },
  { id: 'savas', label: 'Savaş / cephe', note: 'Birden çok kaynağın verdiği önemli gelişmeler' },
  { id: 'superlig', label: 'Süper Lig haberleri', note: 'Önemli transfer ve kulüp haberleri' },
  { id: 'yapay_zeka', label: 'Yapay zekâ', note: 'Anthropic, OpenAI, Google duyuruları' },
  { id: 'ekonomi_tr', label: 'Ekonomi', note: 'Faiz, kur, enflasyon gibi önemli gelişmeler' },
]

const WEB: NotifyStatus = { enabled: false, cats: 'son_dakika,sehitler,gol', permitted: false, permission: 'denied' }

export function useNotify() {
  const [st, setSt] = useState<NotifyStatus | null>(null)
  useEffect(() => {
    if (!nativeNotify) {
      setSt(WEB)
      return
    }
    Notify.getStatus().then(setSt, () => setSt(WEB))
    const on = () => document.visibilityState === 'visible' && Notify.getStatus().then(setSt, () => {})
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  const configure = async (enabled: boolean, cats: string) => {
    if (!nativeNotify) return
    let s = st
    if (enabled && s?.permission !== 'granted') s = await Notify.requestPermission().catch(() => s)
    if (enabled && s && s.permission !== 'granted') {
      setSt(s)
      return
    }
    setSt(await Notify.configure({ enabled, cats }).catch(() => s))
  }
  return {
    status: st,
    configure,
    openSettings: () => nativeNotify && Notify.openSettings().catch(() => {}),
    clearCrash: () => {
      if (nativeNotify) void Notify.clearCrash().catch(() => {})
      setSt((x) => (x ? { ...x, crash: null } : x))
    },
    test: () => (nativeNotify ? Notify.test().then((r) => r.sent, () => false) : Promise.resolve(false)),
  }
}

/** Bildirime dokunulunca: haber kimligi ya da "spor" gelir */
export function onNotificationOpen(cb: (target: string) => void): () => void {
  if (!nativeNotify) return () => {}
  let h: PluginListenerHandle | undefined
  let alive = true
  Notify.consumeOpen().then((r) => r.target && alive && cb(r.target), () => {})
  Notify.addListener('open', (e) => cb(e.target)).then(
    (x) => {
      if (alive) h = x
      else void x.remove()
    },
    () => {},
  )
  return () => {
    alive = false
    void h?.remove()
  }
}

/** Uygulamanin indirdigi veriyi ana ekran widget'larina aktarir (widget'lar arka planda internete cikamasa da dolsun). */
export function pushWidgetData(o: { feed?: unknown; football?: unknown }) {
  if (!nativeNotify) return
  const feed = o.feed ? JSON.stringify(o.feed) : undefined
  const football = o.football ? JSON.stringify(o.football) : undefined
  Notify.pushWidgetData({ feed, football }).catch(() => {
    /* eski APK */
  })
}
