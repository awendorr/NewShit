// NewShit veri sozlesmesi. Kaynak: /shared/schema/news.schema.json
// Haber toplama hatti (pipeline) feed.json dosyasini bu sekilde uretir.

export type CategoryId =
  | 'superlig'
  | 'yapay_zeka'
  | 'teknoloji'
  | 'turkiye'
  | 'siyaset'
  | 'sehitler'
  | 'ekonomi_tr'
  | 'ekonomi_global'
  | 'savas'
  | 'dunya'

export type SourceKind = 'web' | 'rss' | 'telegram' | 'api'

export interface Source {
  name: string
  kind: SourceKind
  url?: string
}

export interface Geo {
  lat: number
  lng: number
  place: string
  conflict_id?: string
}

export interface Article {
  id: string
  /** Turkce baslik (ceviri yapildiysa cevrilmis hali) */
  title: string
  /** Orijinal dildeki baslik, ceviri yapildiysa */
  title_original?: string
  /** Turkce ozet. Terimler parantez icinde orijinal haliyle: "buyuk dil modeli (large language model)" */
  summary: string
  summary_original?: string
  body?: string
  url: string
  source: Source
  lang_original: string
  translated: boolean
  category: CategoryId
  tags: string[]
  image_url?: string
  published_at: string
  fetched_at?: string
  translation_engine?: 'claude' | 'google_free' | null
  /** 0-100, kullanicinin oncelik listesine gore */
  priority: number
  breaking: boolean
  geo?: Geo
  /** Ayni haberi veren diger kaynaklar */
  also_reported_by?: string[]
}

export type ConflictEventType = 'saldiri' | 'catisma' | 'hava_saldirisi' | 'cephe' | 'diplomasi'

export interface ConflictEvent {
  id: string
  conflict_id: string
  type: ConflictEventType
  lat: number
  lng: number
  place: string
  title: string
  occurred_at: string
  article_id?: string
  severity: 1 | 2 | 3
}

export interface Conflict {
  id: string
  name: string
  /** harita odagi [lng, lat] */
  center: [number, number]
  /** gorunen boylam genisligi (derece) */
  span: number
  status: 'aktif' | 'ateskes' | 'gergin'
}

export interface MarketQuote {
  symbol: 'USD/TRY' | 'EUR/TRY' | 'GBP/TRY' | 'Gram Altın' | 'Ons Altın' | string
  value: number
  change_pct?: number | null
  source: string
  as_of?: string | null
}

/** conflict_id degerleri (pipeline): ukrayna-rusya, israil-gazze, israil-lubnan, iran, yemen, suriye, sudan, turkiye-teror */
export interface Feed {
  schema_version?: number
  generated_at: string
  markets?: MarketQuote[]
  articles: Article[]
  conflict_events: ConflictEvent[]
  /** Haber hattinin ESPN'den aldigi Super Lig kopyasi (uygulama ESPN'e ulasamazsa yedek) */
  football?: FeedFootball
}

export interface FeedFootball {
  table: { id: string; rank: number; team: string; played: number; wins?: number; draws?: number; losses?: number; gf?: number; ga?: number; gd: number; points: number }[]
  matches: { id: string; time: string; state: 'pre' | 'in' | 'post'; clock: string; home: string; away: string; hs: number | null; as: number | null }[]
  fetched_at: string
}

export const CATEGORIES: Record<CategoryId, { label: string; short: string }> = {
  superlig: { label: 'Süper Lig', short: 'Spor' },
  yapay_zeka: { label: 'Yapay Zekâ', short: 'YZ' },
  teknoloji: { label: 'Teknoloji', short: 'Tekno' },
  turkiye: { label: 'Türkiye', short: 'TR' },
  siyaset: { label: 'Siyaset', short: 'Siyaset' },
  sehitler: { label: 'Şehitlerimiz', short: 'Şehit' },
  ekonomi_tr: { label: 'Türkiye Ekonomisi', short: 'Ekonomi' },
  ekonomi_global: { label: 'Küresel Ekonomi', short: 'Piyasa' },
  savas: { label: 'Savaş Takibi', short: 'Cephe' },
  dunya: { label: 'Dünya', short: 'Dünya' },
}
