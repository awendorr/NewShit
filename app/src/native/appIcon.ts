import { Capacitor, registerPlugin } from '@capacitor/core'

interface AppIconPlugin {
  /** Simgeyi bu renge en yakin hazir renge ayarlar; kullanici uygulamadan cikinca uygulanir. */
  setAccent(opts: { hex: string }): Promise<{ icon: string; current: string }>
}

const AppIcon = registerPlugin<AppIconPlugin>('AppIcon')

/** Ana ekran simgesini vurgu rengine esitler (yalnizca Android uygulamasinda). */
export function syncAppIcon(hex: string) {
  if (Capacitor.getPlatform() !== 'android') return
  AppIcon.setAccent({ hex }).catch(() => {
    /* eski APK'da eklenti yok */
  })
}
