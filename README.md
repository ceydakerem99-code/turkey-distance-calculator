# 🗺 Türkiye Mesafe Hesaplayıcı

Türkiye'nin 81 ili arasında karayolu mesafesi, araçla ve otobüsle tahmini süre hesaplayan interaktif harita uygulaması.

## Özellikler

- 🗺 **İnteraktif Harita** — D3.js ile Türkiye haritası
- 📏 **Mesafe Hesaplama** — 81 il arası karayolu km
- 🚗 **Araçla Süre** — Tahmini araç süresi
- 🚌 **Otobüs Süresi** — Otobüsle tahmini süre
- ✈️ **Uçuş Bilgisi** — Direkt uçuş süreleri
- 🚄 **YHT Süresi** — Yüksek Hızlı Tren süreleri
- 📍 **Rota Planlayıcı** — Çoklu durak rotası oluşturma
- 🔒 **Şehir Kilitleme** — Sabit bir şehirden ölçüm

## Kullanım

`index.html` dosyasını tarayıcıda açın. İnternet bağlantısı gereklidir (D3.js ve harita verisi CDN'den yüklenir).

## Dosya Yapısı

```
├── index.html   → Ana HTML dosyası
├── styles.css   → Tüm CSS stilleri
├── data.js      → Şehir verileri, mesafe matrisleri
├── app.js       → Uygulama mantığı ve D3 harita
└── README.md    → Bu dosya
```

## Teknolojiler

- HTML5, CSS3, Vanilla JavaScript
- [D3.js](https://d3js.org/) — Harita görselleştirme
- [TopoJSON](https://github.com/topojson/topojson) — Harita verisi
- Google Fonts (Bebas Neue, Outfit)
