# Şahin Kaç

Tarayıcıda çalışan, İstanbul'un gerçek sokaklarında geçen 3B kaçış oyunu (Eminönü, Süleymaniye, Galata, Karaköy; Galata ve Atatürk köprüleri): 8 bölümlük hikâye, serbest sürüş, polis kovalamacası ve akıllı radyo. Telefon, bilgisayar ve oyun kolu desteklenir.

## Çalıştırma

```
npm install
npm run dev      # geliştirme
npm run build    # yayın için dist/ klasörü
```

Cloudflare Pages / Netlify için: derleme komutu `npm run build`, yayın klasörü `dist`.

## Kontroller

| Tuş | İş |
|---|---|
| WASD / oklar | Gaz, fren, direksiyon |
| Boşluk | El freni (drift) |
| Shift | Nitro |
| C | Kamera |
| Z / X, T, M | İstasyon, şarkı, radyo aç-kapat |
| H, R, Esc | Korna, aracı düzelt, duraklat |
| G | Büyük harita (küçük haritaya dokunmak da açar) |
| V | Ara gaz |
| C / 🚁 | Kamera: yakın, uzak, kaput, helikopter |

## Şehirler ve kolaylık

İstanbul (hikâye), Ankara, İzmir ve Şanlıurfa (şehir görevleri). Haritalar `public/maps/`; yeniden üretmek için `tools/fetch_overture.py SURUM KLASOR sehir` ve `tools/build_map.py KLASOR sehir`. Ayarlar: zorluk, otomatik gaz, sürüş yardımı.

## Garaj ve hasar

Garajda egzoz/turbo ses ayarı ve görünüm modifiyesi (`src/mods.js`). Çarpmalar göçük, çatlak cam, kopan parça, duman ve sonunda motor yangını yapar (`src/damage.js`).

## Radyo

Yayınlar gerçek Türk radyolarıdır; adresleri oyun açılırken [radio-browser.info](https://www.radio-browser.info) dizininden alınır, internet gerekir.

## Harita verisi

Yollar, sokak adları, bina ayak izleri, su ve mahalleler [Overture Maps](https://overturemaps.org) verisinden gelir: © OpenStreetMap katkıcıları, ODbL. Google Haritalar kullanılmaz.

Yeniden üretmek için: `tools/fetch_overture.py`, sonra `tools/build_map.py` (çıktı `public/maps/*.json`).

## Yapı

`src/world.js` şehir • `src/roads.js` yol ağı • `src/effects.js` duman, kıvılcım, yansıma • `src/carmodel.js` araçlar • `src/car.js` fizik ve kamera • `src/ai.js` trafik ve polis • `src/audio.js` sesler ve radyo • `src/story.js` hikâye • `src/life.js` yayalar ve lastik izleri

## Kaynaklar

Dokular ve gökyüzleri: [Poly Haven](https://polyhaven.com) (CC0). Müzik ve ses efektleri oyun içinde üretilir. Araçlar ve binalar kodla modellenir. Kütüphaneler: three.js (MIT), meshoptimizer (MIT).
