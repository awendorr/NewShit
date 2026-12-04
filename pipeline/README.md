# NewShit haber hattı

Ücretsiz kaynaklardan haberleri toplar, aynı haberi veren kaynakları birleştirir,
kategorize eder, öncelik puanı verir, yabancı dildeki haberleri Türkçeye çevirir,
savaş haritası için olay çıkarır ve hepsini tek bir `feed.json` dosyasına yazar.

```
kaynaklar (RSS + Telegram) → çek → 48 saatlik pencere → tekilleştir → çevir → kategorize et
   → öncelik puanı → harita olayları → piyasa özeti → feed.json
```

## Uygulama veriyi nereden okur?

GitHub Actions her 30 dakikada bir hattı çalıştırır ve sonucu `data` dalına yazar:

- `https://raw.githubusercontent.com/awendorr/newshit/data/feed.json` – haberler, harita olayları, piyasalar
- `https://raw.githubusercontent.com/awendorr/newshit/data/sources_status.json` – hangi kaynak çalıştı/çalışmadı

Veri biçimi: [`shared/schema/news.schema.json`](../shared/schema/news.schema.json).
Gerçek verilerden kısaltılmış örnek: [`shared/sample/feed.json`](../shared/sample/feed.json).

## Kaynaklar

Tümü [`sources.yaml`](sources.yaml) içinde; hepsi ücretsiz ve anahtarsız. Yeni kaynak eklemek için bir satır yeterli.

| Konu | Kaynaklar |
|---|---|
| Türkiye gündemi / siyaset | Anadolu Ajansı, TRT Haber, NTV, BBC Türkçe, DW Türkçe, Hürriyet, Cumhuriyet, Sözcü, Sabah, Habertürk, CNN Türk, Euronews Türkçe |
| Şehitlerimiz | Google Haberler "şehit" araması + tüm gündem kaynaklarında "şehit" geçen haberler |
| Süper Lig | AA Spor, TRT Spor, Hürriyet Spor, A Spor, Sabah Spor, Google Haberler "Süper Lig" |
| Yapay zekâ | Anthropic, OpenAI, Google AI, Google DeepMind, Microsoft blogları; The Verge, TechCrunch, The Guardian, Google News (Anthropic/OpenAI/Gemini/Copilot) |
| Teknoloji | Ars Technica, Hacker News (300+ puan), Webtekno, ShiftDelete |
| Ekonomi | Bloomberg HT, AA Ekonomi, TRT Ekonomi, Dünya, CNBC, BBC Business; TCMB kurları, gram/ons altın |
| Dünya / savaş takibi | AA Dünya, NTV Dünya, BBC World, Al Jazeera, The Guardian (Ukrayna, Orta Doğu), Kyiv Independent |
| Telegram | Anadolu Ajansı, BPT, Haberler, Yeni Şafak, Ensonhaber, Kyiv Independent, Clash Report, War Monitor, Middle East Spectator |

Telegram kanalları API anahtarı olmadan, herkese açık `t.me/s/<kanal>` önizlemesinden okunur.
Tek taraflı propaganda ağırlıklı kanallar (ör. ordu sözcülükleri) bilerek eklenmedi.

## Kategoriler ve öncelik

`superlig, yapay_zeka, teknoloji, turkiye, siyaset, sehitler, ekonomi_tr, ekonomi_global, savas, dunya`

Kategori, kaynağın varsayılan kategorisi + başlık/özetteki anahtar kelimelerle belirlenir
([`categorize.py`](newshit/categorize.py)). Öncelik (0-100) = kategori önemi (şehitler, Süper Lig,
yapay zekâ, siyaset, ekonomi, savaş önde) + kaynak ağırlığı + kaç kaynağın aynı haberi verdiği
+ tazelik + "son dakika". Her kategoriden en önemli 60 haber yayınlanır.

## Çeviri

İngilizce haberlerin başlık ve özeti Türkçeye çevrilir ([`translate.py`](newshit/translate.py)):

- Özel isimler çevrilmez (Anthropic, Claude, OpenAI, Copilot, Jensen Huang, Hamas…).
- Teknik terimler Türkçeye çevrilir, orijinali parantezde: *yapay zekâ çipleri (chip)*, *halka arz (IPO)*.
- Ülke/şehir adlarında Türkçe karşılık kullanılır (Kyiv → Kiev, Gaza → Gazze).

Motorlar sırayla denenir:

1. **Claude** – repo ayarlarında `ANTHROPIC_API_KEY` secret'ı varsa. Kuralları en iyi uygulayan motor.
   Model varsayılanı `claude-opus-5-5`; daha ucuzu için Actions değişkeni `NEWSHIT_TRANSLATE_MODEL=claude-haiku-5-5`.
2. **Google (ücretsiz)** – anahtar gerekmez. Özel isimler çeviri öncesi maskelenir,
   terim parantezleri sözlükten ([`glossary.py`](newshit/glossary.py)) eklenir. Kalitesi Claude'dan düşük.
3. Çeviri yapılamazsa haber orijinal diliyle (`translated: false`) yayınlanır.

Çeviriler önbelleğe alınır; her çalıştırmada yalnızca yeni haberler çevrilir.

## Savaş haritası

`savas` haberlerinde [`geo.py`](newshit/geo.py) içindeki yer sözlüğüyle (Kiev, Harkov, Gazze,
Refah, Beyrut, Sana, Halep, Kuzey Irak, Hartum…) konum bulunur ve olay türü
(`hava_saldirisi, saldiri, catisma, cephe, diplomasi`) ile şiddet (1-3) çıkarılır.
Askeri/diplomatik bir olay sinyali olmayan haberler haritaya konmaz.

## Yerelde çalıştırma

```bash
cd pipeline
pip install -r requirements.txt
python -m pytest -q tests
python -m newshit.build --out ../out            # ../out/feed.json
python -m newshit.build --out ../out --no-translate
```
