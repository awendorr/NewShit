// DOLDURMA VERI: Arayuz onerileri icin uydurma ornek icerik. Gercek haber degildir.
import type { Article, Conflict, ConflictEvent, Feed } from './types'

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()
// Yer tutucu gorseller uygulamayla birlikte gelir (cevrimdisi da calisir). Gercek feed image_url verir.
const img = (seed: string) => `./ph/${seed}.jpg`

export const ARTICLES: Article[] = [
  {
    id: 'a1',
    title: 'Ukrayna cephesinde Zaporijya hattında yoğun çatışma bildiriliyor',
    title_original: 'Heavy fighting reported along the Zaporizhzhia line',
    summary:
      'Bölgedeki kaynaklara göre gece boyunca insansız hava aracı (drone) saldırıları sürdü; iki taraf da cephe hattında (front line) ilerleme iddia ediyor.',
    url: '#',
    source: { name: 'Reuters', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'savas',
    tags: ['Ukrayna', 'Rusya'],
    image_url: img('front-zap'),
    published_at: ago(14),
    priority: 96,
    breaking: true,
    geo: { lat: 47.6, lng: 35.4, place: 'Zaporijya', conflict_id: 'ukrayna-rusya' },
  },
  {
    id: 'a2',
    title: 'Anthropic, Claude için yeni ajan (agent) yeteneklerini duyurdu',
    title_original: 'Anthropic announces new agent capabilities for Claude',
    summary:
      'Şirket, modelin uzun süreli görevlerde araç kullanımı (tool use) ve bağlam penceresi (context window) yönetimini geliştirdiğini açıkladı.',
    url: '#',
    source: { name: 'The Verge', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'yapay_zeka',
    tags: ['Anthropic', 'Claude'],
    image_url: img('ai-lab-03'),
    published_at: ago(38),
    priority: 91,
    breaking: false,
  },
  {
    id: 'a3',
    title: 'Galatasaray deplasmanda 2-1 kazandı, zirvedeki farkı açtı',
    summary:
      'Sarı-kırmızılılar ikinci yarıda bulduğu gollerle geri dönüş yaptı. Teknik direktör maç sonu rotasyonun süreceğini söyledi.',
    url: '#',
    source: { name: 'TRT Spor', kind: 'web' },
    lang_original: 'tr',
    translated: false,
    category: 'superlig',
    tags: ['Galatasaray', '15. hafta'],
    image_url: img('stadium-night'),
    published_at: ago(52),
    priority: 88,
    breaking: false,
  },
  {
    id: 'a4',
    title: 'Merkez Bankası faiz kararını açıkladı: politika faizi yüzde 38,5',
    summary:
      'Para Politikası Kurulu metninde enflasyon beklentilerindeki iyileşmeye vurgu yapıldı. Piyasalar karar sonrası dalgalı seyretti.',
    url: '#',
    source: { name: 'AA Ekonomi', kind: 'rss' },
    lang_original: 'tr',
    translated: false,
    category: 'ekonomi_tr',
    tags: ['TCMB', 'Faiz'],
    image_url: img('istanbul-fin'),
    published_at: ago(67),
    priority: 90,
    breaking: true,
  },
  {
    id: 'a5',
    title: 'Pençe-Kilit bölgesinden acı haber: 2 askerimiz şehit oldu',
    summary:
      'Milli Savunma Bakanlığı açıklamasına göre bölücü terör örgütü mensuplarıyla çıkan çatışmada iki asker şehit düştü. Bölgede operasyon sürüyor.',
    url: '#',
    source: { name: 'MSB', kind: 'telegram' },
    lang_original: 'tr',
    translated: false,
    category: 'sehitler',
    tags: ['MSB'],
    published_at: ago(95),
    priority: 99,
    breaking: true,
    geo: { lat: 37.25, lng: 43.6, place: 'Pençe-Kilit bölgesi' },
  },
  {
    id: 'a6',
    title: 'OpenAI yeni akıl yürütme (reasoning) modelini kurumsal müşterilere açtı',
    title_original: 'OpenAI opens new reasoning model to enterprise customers',
    summary:
      'Model, uzun belgelerde çıkarım (inference) maliyetini düşürdüğü iddiasıyla API üzerinden sunuluyor. Fiyatlandırma kademeli olacak.',
    url: '#',
    source: { name: 'TechCrunch', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'yapay_zeka',
    tags: ['OpenAI'],
    image_url: img('server-hall'),
    published_at: ago(120),
    priority: 84,
    breaking: false,
  },
  {
    id: 'a7',
    title: 'Gazze’de ateşkes müzakerelerinde yeni tur Kahire’de başlıyor',
    title_original: 'New round of Gaza ceasefire talks begins in Cairo',
    summary:
      'Arabulucular insani yardım koridoru (humanitarian corridor) ve esir takası maddeleri üzerinde uzlaşma arıyor.',
    url: '#',
    source: { name: 'Al Jazeera', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'savas',
    tags: ['Gazze', 'İsrail'],
    image_url: img('cairo-talks'),
    published_at: ago(140),
    priority: 87,
    breaking: false,
    geo: { lat: 31.45, lng: 34.4, place: 'Gazze', conflict_id: 'israil-gazze' },
  },
  {
    id: 'a8',
    title: 'TBMM’de bütçe görüşmeleri: muhalefetten vergi düzenlemesine itiraz',
    summary:
      'Plan ve Bütçe Komisyonu’ndaki görüşmelerde dolaylı vergilerin payı tartışıldı. Oylamanın hafta sonuna sarkması bekleniyor.',
    url: '#',
    source: { name: 'BBC Türkçe', kind: 'rss' },
    lang_original: 'tr',
    translated: false,
    category: 'siyaset',
    tags: ['TBMM', 'Bütçe'],
    image_url: img('ankara-parl'),
    published_at: ago(160),
    priority: 80,
    breaking: false,
  },
  {
    id: 'a9',
    title: 'Fed tutanakları: yetkililer faiz indirimlerinde temkinli',
    title_original: 'Fed minutes show officials cautious on further cuts',
    summary:
      'Tutanaklar, çekirdek enflasyonun (core inflation) hedefin üzerinde kalmasından endişe edildiğini gösteriyor. Dolar endeksi yükseldi.',
    url: '#',
    source: { name: 'Bloomberg', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'ekonomi_global',
    tags: ['Fed', 'ABD'],
    image_url: img('wall-st-7'),
    published_at: ago(190),
    priority: 76,
    breaking: false,
  },
  {
    id: 'a10',
    title: 'Google, Gemini’yi Android’de varsayılan asistan yapıyor',
    title_original: 'Google makes Gemini the default assistant on Android',
    summary:
      'Güncelleme ile cihaz üzerinde çalışan (on-device) model, bildirim özetleri ve ekran bağlamı (screen context) özelliklerini getiriyor.',
    url: '#',
    source: { name: 'Android Authority', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'teknoloji',
    tags: ['Google', 'Android'],
    image_url: img('phone-glow'),
    published_at: ago(215),
    priority: 72,
    breaking: false,
  },
  {
    id: 'a11',
    title: 'Fenerbahçe’de sakatlık şoku: yıldız oyuncu 3 hafta yok',
    summary:
      'Kulüpten yapılan açıklamada oyuncunun arka adale yırtığı yaşadığı belirtildi. Derbi öncesi kadro planı değişebilir.',
    url: '#',
    source: { name: 'Fanatik', kind: 'web' },
    lang_original: 'tr',
    translated: false,
    category: 'superlig',
    tags: ['Fenerbahçe'],
    image_url: img('training-pitch'),
    published_at: ago(240),
    priority: 74,
    breaking: false,
  },
  {
    id: 'a12',
    title: 'Microsoft, Azure veri merkezleri için Türkiye bölgesini açtı',
    title_original: 'Microsoft opens Azure region in Türkiye',
    summary:
      'Yeni bölge, kamu ve finans kurumlarının veri yerelleştirme (data residency) gereksinimlerine yanıt verecek.',
    url: '#',
    source: { name: 'Microsoft Blog', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'teknoloji',
    tags: ['Microsoft', 'Azure'],
    image_url: img('datacenter-tr'),
    published_at: ago(300),
    priority: 70,
    breaking: false,
  },
  {
    id: 'a13',
    title: 'Kızıldeniz’de ticari gemiye füze saldırısı iddiası',
    title_original: 'Commercial vessel reportedly targeted in Red Sea',
    summary:
      'Denizcilik güvenlik kuruluşu (maritime security agency) olayın Hudeyde açıklarında yaşandığını, mürettebatın güvende olduğunu bildirdi.',
    url: '#',
    source: { name: 'OSINT Telegram', kind: 'telegram' },
    lang_original: 'en',
    translated: true,
    category: 'savas',
    tags: ['Yemen', 'Kızıldeniz'],
    image_url: img('cargo-sea'),
    published_at: ago(330),
    priority: 78,
    breaking: false,
    geo: { lat: 14.8, lng: 42.0, place: 'Hudeyde açıkları', conflict_id: 'kizildeniz' },
  },
  {
    id: 'a14',
    title: 'Brent petrol 4 haftanın zirvesinde, altın yatay',
    title_original: 'Brent hits four-week high as gold holds steady',
    summary:
      'Arz endişeleri ve OPEC+ (Petrol İhraç Eden Ülkeler Örgütü ve müttefikleri) açıklamaları fiyatları destekledi.',
    url: '#',
    source: { name: 'CNBC', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'ekonomi_global',
    tags: ['Petrol', 'Altın'],
    image_url: img('oil-rig-x'),
    published_at: ago(360),
    priority: 66,
    breaking: false,
  },
  {
    id: 'a15',
    title: 'İstanbul’da metro hattı için yeni ihale takvimi açıklandı',
    summary: 'İhalenin ilk çeyrekte yapılması, hattın 2029’da hizmete girmesi planlanıyor.',
    url: '#',
    source: { name: 'NTV', kind: 'web' },
    lang_original: 'tr',
    translated: false,
    category: 'turkiye',
    tags: ['İstanbul'],
    image_url: img('ist-metro'),
    published_at: ago(410),
    priority: 58,
    breaking: false,
  },
  {
    id: 'a16',
    title: 'Sudan’da El-Faşir çevresinde çatışmalar yeniden alevlendi',
    title_original: 'Fighting flares again around El Fasher',
    summary: 'BM, bölgedeki sivil kayıplar ve yerinden edilme (displacement) konusunda yeni uyarı yayımladı.',
    url: '#',
    source: { name: 'AP', kind: 'rss' },
    lang_original: 'en',
    translated: true,
    category: 'savas',
    tags: ['Sudan'],
    image_url: img('desert-town'),
    published_at: ago(470),
    priority: 62,
    breaking: false,
    geo: { lat: 13.63, lng: 25.35, place: 'El-Faşir', conflict_id: 'sudan' },
  },
]

export const CONFLICTS: Conflict[] = [
  { id: 'ukrayna-rusya', name: 'Ukrayna – Rusya', center: [34, 48.6], span: 17, status: 'aktif' },
  { id: 'israil-gazze', name: 'İsrail – Gazze', center: [34.6, 31.8], span: 6, status: 'gergin' },
  { id: 'kizildeniz', name: 'Kızıldeniz', center: [41, 15.5], span: 14, status: 'aktif' },
  { id: 'sudan', name: 'Sudan', center: [29, 14.5], span: 18, status: 'aktif' },
]

export const CONFLICT_EVENTS: ConflictEvent[] = [
  { id: 'e1', conflict_id: 'ukrayna-rusya', type: 'catisma', lat: 47.6, lng: 35.4, place: 'Zaporijya', title: 'Cephe hattında yoğun çatışma', occurred_at: ago(14), article_id: 'a1', severity: 3 },
  { id: 'e2', conflict_id: 'ukrayna-rusya', type: 'hava_saldirisi', lat: 49.99, lng: 36.23, place: 'Harkiv', title: 'Drone saldırısı, enerji altyapısı hedef', occurred_at: ago(80), severity: 2 },
  { id: 'e3', conflict_id: 'ukrayna-rusya', type: 'cephe', lat: 48.6, lng: 37.9, place: 'Bahmut hattı', title: 'Mevzi değişimi bildirildi', occurred_at: ago(210), severity: 2 },
  { id: 'e4', conflict_id: 'ukrayna-rusya', type: 'hava_saldirisi', lat: 46.48, lng: 30.73, place: 'Odessa', title: 'Liman bölgesine füze', occurred_at: ago(390), severity: 3 },
  { id: 'e5', conflict_id: 'ukrayna-rusya', type: 'saldiri', lat: 51.73, lng: 36.19, place: 'Kursk', title: 'Sınır ötesi topçu atışı', occurred_at: ago(520), severity: 1 },
  { id: 'e6', conflict_id: 'israil-gazze', type: 'diplomasi', lat: 30.04, lng: 31.24, place: 'Kahire', title: 'Ateşkes müzakereleri', occurred_at: ago(140), article_id: 'a7', severity: 1 },
  { id: 'e7', conflict_id: 'israil-gazze', type: 'hava_saldirisi', lat: 31.35, lng: 34.3, place: 'Han Yunus', title: 'Hava saldırısı bildirildi', occurred_at: ago(260), severity: 3 },
  { id: 'e8', conflict_id: 'israil-gazze', type: 'catisma', lat: 33.27, lng: 35.2, place: 'Güney Lübnan', title: 'Sınırda karşılıklı atış', occurred_at: ago(450), severity: 2 },
  { id: 'e9', conflict_id: 'kizildeniz', type: 'saldiri', lat: 14.8, lng: 42.0, place: 'Hudeyde açıkları', title: 'Ticari gemiye füze iddiası', occurred_at: ago(330), article_id: 'a13', severity: 2 },
  { id: 'e10', conflict_id: 'sudan', type: 'catisma', lat: 13.63, lng: 25.35, place: 'El-Faşir', title: 'Kent çevresinde çatışma', occurred_at: ago(470), article_id: 'a16', severity: 3 },
  { id: 'e11', conflict_id: 'sudan', type: 'saldiri', lat: 15.5, lng: 32.56, place: 'Hartum', title: 'Topçu atışı', occurred_at: ago(700), severity: 2 },
  { id: 'e12', conflict_id: 'turkiye-guvenlik', type: 'catisma', lat: 37.25, lng: 43.6, place: 'Pençe-Kilit', title: 'Terör örgütü ile çatışma', occurred_at: ago(95), article_id: 'a5', severity: 3 },
]

export const FEED: Feed = { generated_at: ago(2), articles: ARTICLES, conflict_events: CONFLICT_EVENTS }

export const STANDINGS = [
  { team: 'Galatasaray', short: 'GS', p: 15, pts: 38, gd: 21, form: 'GGBGG' },
  { team: 'Fenerbahçe', short: 'FB', p: 15, pts: 34, gd: 17, form: 'GBGGM' },
  { team: 'Beşiktaş', short: 'BJK', p: 15, pts: 29, gd: 9, form: 'BGMGG' },
  { team: 'Trabzonspor', short: 'TS', p: 15, pts: 27, gd: 6, form: 'GMBGB' },
  { team: 'Başakşehir', short: 'İBFK', p: 15, pts: 24, gd: 4, form: 'MGGBM' },
  { team: 'Samsunspor', short: 'SAM', p: 15, pts: 23, gd: 2, form: 'BBGMG' },
]

export const MARKETS = [
  { sym: 'USD/TRY', val: '42,8715', chg: +0.18 },
  { sym: 'EUR/TRY', val: '49,6402', chg: -0.07 },
  { sym: 'BIST 100', val: '11.284', chg: +1.34 },
  { sym: 'Gram Altın', val: '5.912', chg: +0.41 },
  { sym: 'Brent', val: '78,36', chg: +2.07 },
  { sym: 'BTC', val: '97.410', chg: -1.62 },
]

export const SOURCES_COUNT = 47

export function timeAgo(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (m < 1) return 'şimdi'
  if (m < 60) return `${m} dk`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} sa`
  return `${Math.floor(h / 24)} g`
}

export const byPriority = [...ARTICLES].sort((a, b) => b.priority - a.priority)
export const byCategory = (c: Article['category']) => ARTICLES.filter((a) => a.category === c)

export const LANG_NAMES: Record<string, string> = { en: 'İngilizce', tr: 'Türkçe', ar: 'Arapça', ru: 'Rusça', uk: 'Ukraynaca', de: 'Almanca', fr: 'Fransızca' }

export const getArticle = (id?: string) => ARTICLES.find((a) => a.id === id) ?? ARTICLES[1]

/** Detay ekrani icin doldurma govde metni */
export function fakeBody(a: Article): string[] {
  return [
    a.summary,
    a.translated
      ? 'Haberin ayrıntılarına göre gelişme, sektördeki diğer oyuncuların da benzer adımlar atmasının önünü açabilir. Uzmanlar, özellikle açık kaynak (open source) ekosisteminin bu hamleden nasıl etkileneceğini tartışıyor.'
      : 'Konuyla ilgili yetkililerden yapılan açıklamalarda sürecin yakından takip edildiği vurgulandı. Gelişmelerin önümüzdeki günlerde netlik kazanması bekleniyor.',
    'NewShit bu haberi kaynağından otomatik olarak aldı, kategorize etti ve önceliklendirdi. Tam metin için kaynağa gidebilirsin.',
  ]
}

export const BRIEF_STATS = { articles: 312, sources: SOURCES_COUNT, translated: 141, breaking: 3 }

/** "İngilizceden", "Arapçadan" gibi ayrılma hali */
export function fromLang(code: string): string {
  const n = LANG_NAMES[code] ?? code.toUpperCase()
  const v = [...n.toLowerCase()].reverse().find((ch) => 'aeıioöuü'.includes(ch))
  return n + (v && 'aıou'.includes(v) ? 'dan' : 'den')
}
