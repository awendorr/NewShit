# NewShit · Android uygulaması (arayüz önerileri)

React + Tailwind v4 + Framer Motion, Capacitor ile Android APK'ya paketlenir.
Şu an **örnek (doldurma) veri** ile çalışır; veri sözleşmesi `../shared/schema/news.schema.json`
(TS karşılığı `src/data/types.ts`). Haber toplama hattı `feed.json` üretince `src/data/mock.ts` yerine o okunacak.

## Seçilen tasarım: Birleşik (Akış + Bento + Kanal)

`src/designs/Birlesik.tsx`, uygulama varsayılan olarak bununla açılır. Alt menüde dört sekme:

- **Pano** (Bento): kanal halkaları, manşet, cephe haritası, piyasa, şehitler, Süper Lig, YZ widget'ları, Akış'a geçiş kartı
- **Akış**: tam ekran dikey kartlar, çeviri/orijinal geçişi, karttan kanala atlama
- **Kanallar** (Kanal): her kategori bir kanal, haberler mesaj balonu olarak
- **Cephe**: harita, zaman aralığı kaydırıcısı, kaydırmalı olay kartları

Renk temaları (`src/designs/themes.ts`, Pano'daki palet simgesinden seçilir, hatırlanır):
Gece (varsayılan, kahverengi vurgu #A0682D), Kireç, Kâğıt, Zeytin, Bordo. Vurgu rengi ayrıca serbestçe seçilebilir (hazır renkler + renk seçici). Ekran görüntüleri: `docs/ui/birlesik-temalar.jpg`.

## 7 ilk öneri

| # | Ad | Fikir |
|---|----|-------|
| 01 | Manşet | Gazete ruhu: serif manşetler, krem kâğıt, kırmızı mürekkep |
| 02 | Radar | Terminal yoğunluğu: öncelik skoru, piyasa şeridi, cephe tek ekranda |
| 03 | Akış | Tam ekran dikey kartlar, tek dokunuşla orijinal/çeviri geçişi |
| 04 | Bento | Widget panosu: lig tablosu, piyasa, harita, manşet aynı ızgarada |
| 05 | Özet | Saat saat zaman çizelgesi, çeviri terimleri sarı fosforlu |
| 06 | Cephe | Harita önce: savaş takibi ana ekran, olaylar alt panelde |
| 07 | Kanal | Mesajlaşma düzeni: her kategori bir kanal, haberler balon balon |

Her önerinin üç ekranı var: ana akış (`home`), savaş haritası (`map`), haber detayı (`detail`).
Uygulama açılışında öneri listesi gelir; seçilen öneri hatırlanır, sağ alttaki kare simgeyle listeye dönülür.

Adresler: `#/d/<id>/<ekran>/<haberId>` (ör. `#/d/cephe/map`), masaüstü karşılaştırma: `#/gallery`.

## Geliştirme

```bash
npm install
npm run dev          # tarayıcıda önizleme
npm run build
```

## APK

GitHub Actions (`.github/workflows/android-apk.yml`) her PR ve `main` push'unda debug APK derler:
- PR/çalıştırma sayfasında **Artifacts → NewShit-debug-apk**
- `main` için ayrıca **Releases → apk-latest** ön sürümüne yüklenir (telefondan direkt indirilebilir)

Yerelde: Node 24+, JDK 21, Android SDK gerekir.

```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

## Savaş haritası

`src/components/WarMap.tsx`: d3-geo + world-atlas ile çevrimdışı SVG harita (tile sunucusu gerekmez).
Olaylar `ConflictEvent` listesinden gelir; önem derecesine (1-3) göre renk, nabız animasyonu.
Cephe hattı şimdilik temsili bir çizgi.
