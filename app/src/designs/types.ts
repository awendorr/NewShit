export type Screen = 'home' | 'map' | 'detail' | 'feed' | 'channels' | 'channel' | 'search' | 'alerts' | 'spor'

export interface DesignProps {
  screen: Screen
  articleId?: string
  go: (screen: Screen, articleId?: string) => void
}

export interface DesignMeta {
  id: string
  name: string
  tagline: string
  swatch: [string, string, string]
}
