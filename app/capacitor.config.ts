import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.awendorr.newshit',
  appName: 'NewShit',
  webDir: 'dist',
  backgroundColor: '#09090B',
  android: {
    allowMixedContent: false,
  },
}

export default config
