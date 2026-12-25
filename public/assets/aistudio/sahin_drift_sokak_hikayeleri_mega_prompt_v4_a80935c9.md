# ŞAHİN DRIFT: SOKAK HİKÂYELERİ — MEGA PROMPT (v4 · AÇIK DÜNYA)
**GTA 1/2 ruhunda üstten görünümlü açık dünya · modern sinematik 3B (Three.js) · yerli ve milli içerik · yaşayan şehir · akıllı botlar**

> Bu belge; referans videonun analizini, ŞAHİN DRIFT v1–v3 belgelerinin kilitli çekirdeğini ve v4 açık dünya katmanlarını tek yerde birleştirir. Tek başına yeterlidir; geliştirici yapay zekaya yalnızca bu belgeyi vermek yeterlidir.

---

## 0. KULLANIM VE DEĞİŞMEZ KURALLAR
1. **Devralma:** v1–v3’ten gelen kilitli değerler Bölüm 3.3 ve Bölüm 9’da korunur; v4 yalnızca ekler. Çakışmada sayısal eşikler için kilitli değerler kazanır.
2. **Platform:** Android (Capacitor/WebView) birincil; aynı kod tarayıcıda (PWA) çalışır. Dikey (portrait) birincil, yatay destekli. Orta segment Android’de **Standart** kalitede 60 FPS; üst segment ve masaüstünde **WebGPU Ultra**.
3. **Gerçek veri, sahte veri yok:** Yollar, binalar, sokak adları OpenStreetMap’ten (ODbL, “© OpenStreetMap contributors” atfı zorunlu) build-time hattıyla üretilir. Yer tutucu/mock harita kabul edilmez. Google Maps verisi gömülmez; yalnızca görsel stil referansıdır.
4. **Aile dostu (PEGI 12 hedefi):** Gore, kan, yaya veya hayvan zarar görmesi yoktur; yayalar ve hayvanlar çarpışmadan önce kaçar/sıçrar. Oyun; kovalamaca, kaçış, sürücülük, gizem ve komedi üzerine kuruludur. Silahlı çatışma yoktur.
5. **Kurgusal içerik:** Karakterler, gruplar, şirketler ve mekân adları (gerçek semt/cadde adları hariç) kurgusaldır. Gerçek kişi, parti, marka veya etnik/dini hedef gösterme yoktur. **Marka güvenli mod (`brandSafe`)** açıkken araç ve işletme adları ilham veren özgün adlarla değişir.
6. **Kültürel hassasiyet:** Ezan ve benzeri ögeler yalnızca saygılı, uzak ambiyans olarak; yoğun aksiyonda, çarpışmada ve yakalanmada çalmaz; ayardan kapatılabilir (v3 Bölüm 4.6 kuralları aynen geçerlidir).
7. **Dil:** Oyun içi tüm metin ve ses Türkçe; i18n sözlüğü ile; `ğ ş ı İ ö ü ç` her fontta ve canvas yazısında doğru çıkar.
8. **Aşamalı teslim:** Bölüm 15’e göre. Her aşamada çalışır, test edilebilir sürüm verilir; önceki aşamalar bozulmaz. Yer tutucu, sahte veri veya eksik fonksiyon bırakılmaz.

---

## 1. REFERANS VİDEO ANALİZİ
**Kaynak:** 21 sn, dikey (884×1920), 60 FPS, kış gecesi, üstten bakışlı piksel-art polis kovalamaca/drift oyunu ekran kaydı. (Yalnızca görüntü karelerinden analiz edilmiştir; ses analiz edilmemiştir.)

### 1.1 Karelerde gözlenenler
| Alan | Gözlem |
|---|---|
| Kamera | Neredeyse tam kuşbakışı; oyuncu aracı ekranın orta-alt bölgesinde, kamera sabit takip. Görüş dar (ekran boyunca ~4–5 araç boyu) → ekran dışı tehdit okları şart. |
| Görsel stil | Piksel-art + CRT tarama çizgisi + hafif vinyet; yağan kar; soğuk mavi-mor gece, sıcak sarı sokak lambası haleleri; geniş beyaz-sarı far konisi; polis çakarı zeminde mavi/kırmızı yumuşak ışık lekesi. |
| Dünya | Çatıdan görünen koyu lacivert blok binalar, sarı yanan pencereler; geniş caddeler ve kavşaklar; kaldırım kenarında turuncu küçük obje dizileri (koni/varil/kasa), çalılar, sarı-siyah bariyer, forklift, süslü yılbaşı çamı, koyu düzensiz kar yığınları, lamba direkleri. |
| Araç hissi | Bol drift; arkada turuncu parlayan lastik izi + beyaz kar/kıvılcım partikülleri; zeminde kalıcı koyu izler; araç sürekli ilerliyor, oyuncu yalnızca sağ/sol + GAS kullanıyor. |
| Polis | Mavi-beyaz ekip araçları gruplar halinde çevreyi sarıyor, yakın temas ve sıkıştırma; ekran kenarlarında kırmızı/mavi üçgen göstergeler. |
| HUD | Sol üstte radyo çipi (“94.9”, muhtemelen radyo istasyonu), üst ortada piksel sayaç (0:49 → 1:09, hayatta kalma süresi), altında 5 polis aracı simgesi (aranma seviyesi), altında “DRIFT / DRIFT ×2 / DRIFT ×3” kombo metni, sarı “AIR DRIFT! +50 XP” bildirimi (havada/boşluk üzerinde drift olarak yorumlandı), sağ üstte duraklat; altta iki ok tuşu ve altın halkalı GAS tuşu (basılıyken parlıyor). |
| Boşluklar | Sokaklarda trafik ve yaya yok; bloklar tekrar ediyor; tek hedef “hayatta kal”; hikâye, görev, ekonomi, etkileşim yok. |

### 1.2 Çıkarımlar: ne aldık, ne aştık
| Referans öğe | v4’teki karşılığı | Yükseltme |
|---|---|---|
| Süre sayacı + 5 polis simgesi | Aranma (Heat) 1–5 + kuşatma sayacı + “Sonsuz Kaçış” modu | Harita genelinde **arama bölgesi**, polis **dispatch merkezi**, tanık sistemi |
| Drift ×N kombo, AIR DRIFT +50 XP | Drift / Air / Kıl Payı / Slipstream kombo ekonomisi + XP seviyeleri | Kombo çarpanı mahalle saygınlığı ve görevle bağlanır |
| Üstten kamera | GTA 1/2 tarzı dinamik üstten kamera (hıza göre zoom, bakış önü) | 3B derinlik, gölgeler, çatı şeffaflaşması, yükseklik katmanları (köprü/alt geçit) |
| Piksel-art + CRT | “Retro GTA2” görünümü **seçenek**; varsayılan sinematik 3B | Aynı sahne, iki görünüm (Bölüm 6.10) |
| Kar izi, turuncu lastik izi | Kalıcı yüzey iz sistemi (kar, ıslak, toz, Arnavut kaldırımı) | Yüzey fiziği ile iz derinliği ve ses bağlıdır |
| Sol/sağ + GAS | v2 yüzen sürükleme (kilitli) + yaya joystick’i + bağlamsal aksiyon | Araca binme/inme, etkileşim |
| Ekran dışı üçgenler | Korunur | Yön + mesafe + siren sesi yönü + dispatch uyarısı |
| Radyo çipi | Türk müziği radyo istasyonları (özgün) | Spiker, haber, polis telsizi karışması |
| Lamba halesi, far konisi | Sinematik ışık sistemi | Kümelenmiş ışıklar, hacimsel sis, ıslak yansıma |
| Boş sokaklar | Yoğun trafik + yaya + olaylar + görevler | Bölüm 7 ve 10 |

---

## 2. VİZYON VE TASARIM SÜTUNLARI
**Cümle halinde vizyon:** *Gece yarısı Ankara’nın karlı yokuşlarından İstanbul’un yağmurlu iskelelerine uzanan, her sokağın bir hikâyesi olan, polisin gerçekten düşündüğü, şehrin gerçekten yaşadığı bir üstten-görünümlü açık dünya sürüş oyunu.*

**Sütunlar:** (1) **Akış:** ilk 3 saniyede aksiyon, ilk 60 saniyede ilk kaçış. (2) **Yaşayan şehir:** her cadde hareketli. (3) **Zeki rakip:** polis ve sivil botlar öğrenir, planlar, hata yapar. (4) **Yerli ruh:** dil, mizah, mimari, müzik, sokak kültürü. (5) **Sinematik kalite:** yüksek çıtalı ışık, malzeme ve animasyon.

### 2.1 GTA 1/2 DNA’sı ve v4 karşılıkları
| GTA 1/2 unsuru | ŞAHİN DRIFT v4 |
|---|---|
| Üstten kamera, hızla zoom | Dinamik üstten kamera (Bölüm 3.1) |
| Araca binme/inme, araç ödünç alma | Yaya modu + **araç ödünç alma** (sahibi tepki verir, itibar düşer, polis tanık olursa Heat artar) |
| Wanted (polis simgeleri) | **Heat 1–5** (videodaki 5 polis simgesi) |
| Telefon kulübesi görevleri | **Ankesörlü telefon kulübeleri** + “KURYE+” uygulaması siparişleri |
| Çeteler ve saygı (respect) | **Mahalle Birlikleri** (kurgusal esnaf/sanayi/iskele/öğrenci grupları) ve **Saygınlık** çubuğu; barışçıl görev zincirleri |
| Rampalar, atlamalar | Air Drift, köprü ve iskele rampaları |
| Silahlar | **Yok.** Silahsız gadget’lar: Bass Boost şok dalgası, yağ lekesi bırakma, farları söndürme (kamuflaj), plaka değiştirme, korna şoku |
| Ödül ve para | Lira (₺), XP, Saygınlık, garaj ve mülk (tamirhane) |

---

## 3. KAMERA, OYNANIŞ MODLARI VE KONTROL

### 3.1 Kamera sistemi
| Mod | Açı | Kullanım |
|---|---|---|
| **Üstten (GTA)** — varsayılan | 72°–80° | Açık dünya sürüşü ve yaya |
| **Sinematik Eğik** (v1) | 55°–65° | Kovalamaca ve set-piece’ler (otomatik veya seçilebilir) |
| **Retro Piksel** | 85°–90° | Referans video nostaljisi (Bölüm 6.10) |

- **Dinamik zoom:** Hız arttıkça kamera yükselir ve FOV genişler; durunca yaklaşır. Aracın gittiği yönde **bakış önü (look-ahead)** `hız × 0.35 sn`.
- **Çatı şeffaflaşması:** Oyuncu bir binanın yanındayken çatı yarı saydam ve gölge/siluet olarak kalır; kapı/alt geçit/tünel girişinde kamera yumuşakça geçiş yapar.
- **Set-piece kamerası:** Köprü, yokuş inişi, tren/tramvay geçişi, şafak finali gibi anlarda kamera sinematik açıya geçer; oyuncu kontrolü kesilmez.
- **Kamera sarsıntısı:** Perlin tabanlı; çarpışma, NOS ve hit-stop ile senkron; “Sarsıntıyı azalt” ayarı.

### 3.2 Oyuncu modları
| Mod | Davranış |
|---|---|
| **Araçta** | v2 yüzen sürükleme (kilitli); el freni, NOS, korna, gadget. |
| **Yayada** | Yürüme/koşma; bağlamsal buton (Araca bin, Konuş, Telefonu aç, İçeri gir); araç ödünç alma animasyonu; çömelip gizlenme. |
| **Kapı geçişleri** | Dükkân/tamirhane/kafe girişinde kısa kapı geçişi (mini iç mekân sahnesi: tek odalık, görev nesnesi/diyalog). Büyük iç mekân yok. |
| **Telefon/Harita** | Tam ekran harita, görev günlüğü, radyo, garaj (Bölüm 13). |

### 3.3 Mobil kontrol (kilitli v2 değerleri + yaya)
| Girdi | Davranış |
|---|---|
| Otomatik gaz | Araç sürekli ileri hızlanır (araçtayken) |
| `touchstart` | Dokunulan nokta `(anchorX, anchorY)` olarak kilitlenir |
| Yatay sürükleme | Ölü bölge `4px`; tam kilit `45–60px`; `steerInput = sign(dx) * Math.pow(Math.min(Math.abs(dx)/maxRadius, 1), 1.35)` |
| Aşağı sürükleme | `deltaY > 18px` → akıllı el freni / handbrake drift |
| Yukarı itme | `deltaY < -25px` veya çift dokunuş/ikinci parmak → NOS |
| `touchend` | Direksiyon `lerp 0.18` ile merkeze döner |
| Gizmo | %20 opaklıkta minimal ışık halkası + yön yayı |
| CSS/WebView | `touch-action: none; user-select: none;` |
| Piksel oranı | `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))`, input gecikmesi `< 16 ms` |
| Haptik | Polise sürtünme `15 ms`, kaldırım çarpması `30 ms`, NOS `20 ms` |
| **Yaya (yeni)** | Sol yarıda yüzen joystick (yürü/koş eşiği), sağ yarıda tek dokunuş = bağlamsal aksiyon; araca yaklaşınca “Bin” butonu belirir |
| Ek güvenceler | Pointer Events + `setPointerCapture`, `getCoalescedEvents()`, yüzen çıpa takibi (`maxRadius × 1.6`), jest ayrıştırma (aşağı hareket yataydan ≥ 35° aşağıdaysa el freni), histerezis (giriş 18 px / çıkış 10 px), `pointercancel` güvenliği |
| Ayarlar | Hassasiyet `0.5x–2.0x`, aşağı çekme eşiği Kısa/Orta/Uzun, Tek Parmak (önerilen) veya Hibrit mod, canlı test şeridi |
| Diğer | Klavye (WASD/ok, Boşluk, Shift, E: etkileşim), Gamepad |

### 3.4 Sürüş fiziği (2.5B simülasyon, 3B görünüm)
- **Mimari kararı:** Simülasyon **2.5B**: düzlemsel 2B rijit cisim çözücü (Rapier 2D/WASM veya özel çözücü) + yükseklik katmanları (z-seviyesi: zemin, köprü, alt geçit, rampa). Görüntü tam 3B. Bu, mobilde kararlı, deterministik ve ucuz; GTA 1/2’nin katman mantığına uygundur.
- **Lastik modeli (Pacejka-lite):** yanal kuvvet `Fy = D·sin(C·atan(B·α − E·(B·α − atan(B·α))))`, `α` kayma açısı; `D` yüzey sürtünmesi × normal yük. Arka aks kayma eşiği aşılınca drift; el freni arka `D`’yi düşürür; ağırlık transferi yük dağılımını değiştirir.
- **Yüzeyler:**

| Yüzey | Sürtünme çarpanı | Not |
|---|---|---|
| Kuru asfalt | 1.00 | Referans |
| Islak asfalt | 0.70 | Su yansıması, sıçrama |
| Kar | 0.45 | Derin iz, toz kar bulutu |
| Buz | 0.22 | Sessiz kayma, polis araçları da kayar |
| Arnavut kaldırımı | 0.80 | Titreşim, süspansiyon tıkırtısı, kesik iz |
| Çim/toprak/şantiye | 0.60 | Toz, yavaşlama |
| Yağ lekesi / su birikintisi | 0.30 | Oyuncu lehine drift bonusu; kontrolsüz polis spin atar |

- **Air Drift:** Rampa veya boşluk üzerinde havadayken yaw ile dönüş; iniş açısı kayma açısına dönüşür; iyi iniş XP + NOS verir, kötü iniş hız kaybettirir.
- **Hasar:** Kozmetik + hafif performans kaybı; tek dokunuşla oyun bitmez (Bölüm 9).
- **Araç sınıfları:** Her araç `mass, wheelbase, trackWidth, power, grip, steerRate, nitro, bodyRoll` profiliyle tanımlanır; araç kataloğu Bölüm 7.1.

---

## 4. DÜNYA ÜRETİM HATTI (GERÇEK ŞEHİR)

### 4.1 Haritalar ve bölgeler
| Harita | Bölge | Karakter | Oynanış rolü |
|---|---|---|---|
| **Ankara** (~6 km², kış/kar) | Kızılay–Güvenpark–Konur | Merkez, yoğun trafik, dolmuş durakları, alt geçitler | Ana merkez, görev dağıtımı |
| | Tunalı Hilmi–Kavaklıdere–Bestekar | Kafeler, ağaçlı dar sokaklar, bol yaya | Paket servis, hız ve trafik baskısı |
| | Dikmen–Esat yokuşları | Eğimli bulvarlar, ufukta ışık denizi | Yokuş drift ve hız set-piece’i |
| | Ulus–Kale–Hamamönü | Tarihî dar sokaklar, ahşap evler | Labirent kaçış, helikopterden gizlenme |
| | Sanayi Sitesi (tamirhane bölgesi) | Atölyeler, yağ ve kasa yığınları | Tamirhane (garaj/üs), tamir görevleri |
| | Şehirlerarası bağlantı (otoyol girişi) | Doğrusal koridor | Bolu Dağı otoyol kovalamacası |
| **İstanbul** (~8 km², yağmur/lodos) | Karaköy–Galata | Taş binalar, dik yokuşlar, tramvay | Yokuş-tramvay kovalamacası |
| | Beyoğlu–İstiklal arka sokakları–Tarlabaşı | Dar, bitişik nizam, grafiti | Gizlenme ve sokak yarışı |
| | Eminönü–Sirkeci–Galata Köprüsü | İskeleler, vapur, yoğun yaya | Vapur saati görevi |
| | Kadıköy–Moda–Bahariye–Rıhtım | Çarşı, tramvay, çınarlar, sahil | Düğün konvoyu, serbest dolaşım |
| | Boğaz sahil yolu + Haliç/Liman | Rüzgâr, dalga, konteyner alanı | Lodos Gecesi |
| | Boğaz Köprüsü (final) | Renk değiştiren LED, şafak | Final |
| **Yan yaka geçişi** | Araba vapuru ve köprü | Kısa yükleme + mini aktivite | Hızlı seyahat |

### 4.2 Veri hattı (build-time, `tools/osm-bake/`)
1. **Çekim:** Overpass API ile bölge sınırları içinden: `highway=*` (`lanes`, `oneway`, `maxspeed`, `surface`, `bridge`, `tunnel`, `layer`, `junction`), `highway=traffic_signals|crossing|street_lamp|bus_stop`, `building=*` (`building:levels`, `height`, `roof:shape`, `name`), `amenity|shop|tourism` (tabela ve prop üretimi), `natural=tree|water`, `leisure=park`, `railway=tram`, feribot iskeleleri, `barrier`, `landuse`.
2. **Normalizasyon:** Douglas–Peucker sadeleştirme; düğüm birleştirme; kavşak poligonları (kenar ofseti); **şerit grafiği** (yön, şerit sayısı, hız, kural); eksik kaldırım için 2.5 m ofset; bitişik nizam binalar için ortak duvar tespiti ve poligon temizliği (earcut).
3. **Yükseklik:** Açık DEM (örn. Copernicus/SRTM) → 5 m’lik yumuşatılmış yükseklik alanı; yol eğimi ve kenar taşları DEM’e göre; Dikmen ve Galata eğimleri korunur.
4. **Karo üretimi:** 128 m’lik karolar; **ikili tampon** (quantize edilmiş `int16` konumlar, indeks, malzeme ID’si, örnek (instance) tabloları, meshopt sıkıştırması), her karo için şerit/yaya grafiği ve prop tablosu; `manifest.json` (sağlama toplamları, sürüm).
5. **Çıktılar:** `ankara_kizilay_ulus/`, `istanbul_karakoy_kadikoy/` karo klasörleri; ilk teslimde gerçek veriden üretilmiş kesitler repoya dahil edilir.
6. **Atıf:** Hakkında ekranında “© OpenStreetMap contributors (ODbL)”, ses ve font lisansları.

### 4.3 Yol, kavşak, şerit
- Şerit genişliği 3.0–3.5 m; yol çizgileri (sarı/beyaz kesikli, ok işaretleri, yaya geçidi “zebra”, durma çizgisi) OSM şerit bilgisinden dokuya yazılır.
- Kavşak: poligon yüzeyi + bordür yuvarlatma + trafik ışığı direkleri; döner kavşak; alt geçit ve üst geçit ağızları.
- Yol detayları: rögar kapakları, yama asfalt, çatlak, çukur (ince), kasis, mazgal, Arnavut kaldırımı paterni, tramvay rayı.

### 4.4 Dikey katmanlar ve su
- **Z-seviyeleri:** Zemin(0), köprü/üst geçit(1), alt geçit/tünel(−1), rampa geçişleri. Fizik, kamera, AI ve ses katman farkındadır.
- **Su ve iskele:** Boğaz/Haliç için sahte su yüzeyi (normal haritalı, köpük çizgileri, vapur kıç dalgası); vapur ve araba vapuru hareketli platformdur.
- **Yokuşlar:** Eğim araç ağırlık transferine ve NOS’a yansır.

### 4.5 Dünya akışı (streaming)
- Oyuncu çevresinde 5×5 karo aktif (≈ 640 m), çevresinde geniş sis halkası; yön ve hıza göre öncelik.
- Yükleme `Worker` + transferable `ArrayBuffer` ile (SharedArrayBuffer’a bağımlı olma); karo başına bellek ≤ 6 MB; toplam geometri ≤ 150 MB (Standart).
- Karo başına deterministik tohum (`hash(x,y)`): aynı karoda aynı prop, yaya ve park halindeki araçlar.

---

## 5. SOKAK VE BİNA KALİTESİ

### 5.1 Prosedürel bina gramer sistemi
- **Bölme gramerleri (split grammar):** Cephe → zemin kat (vitrin/giriş) + gövde katları (bay’ler) + saçak/çatı. Her bay bir **modül** seçer; komşu modüller kural tablosuyla uyumlu olur.
- **Seviye ve ölçek:** `building:levels` varsa kullanılır; yoksa semt tipine göre dağılım (Tunalı: 4–7, Galata: 4–6, Tarlabaşı: 3–5, Sanayi: 1–2 hangar).
- **Stil ailesi:** Ankara 70’ler–2000’ler apartman, İstanbul taş/tuğla bitişik nizam, yenilenmiş cephe, tarihî ahşap cumbalı ev, sanayi hangarı, kamu binası, camii/mescit, okul, hastane.
- **Varyasyon:** Her mahalle için ≥ 12 cephe şablonu, ≥ 6 çatı şablonu; renk, kir, solma, çizik ve yağmur izi `hash` tabanlı.

### 5.2 Türk mimarisi bileşen kataloğu
| Grup | Bileşenler |
|---|---|
| **Cephe** | Kapalı cam balkon, açık balkon (korkuluk, çamaşır ipi, saksı, halı), **cumba** (İstanbul), pencere (panjur, kepenk, perde ışığı), klima dış ünitesi, doğalgaz borusu/sayaç kutusu, kapı numarası, mermer/mozaik giriş, apartman adı tabelası, bodrum penceresi |
| **Zemin kat** | Vitrin, kepenk, tente, tabela, kaldırım tezgâhı (manav/simit/çay), tekel bayii, eczane (kırmızı E), büfe, çay ocağı, berber, kuaför, lokanta, döner/aspava, oto lastikçi, kuru temizleme |
| **Çatı** | Kiremit eğimli çatı, teras; **güneş enerjili su ısıtıcı (kolektör + boyler)**, su deposu, **çanak anten**, TV anteni, baca, merdiven kulesi, çamaşır ipi, reklam panosu, GSM baz istasyonu |
| **Tarihî/dini** | Camii kubbe ve minare (siluet + ayrıntı), çeşme, hamam, han, kemerli kapı, sur parçaları, tramvay durağı |
| **Sanayi** | Hangar, forklift, palet yığını, kasa, varil, tamirhane kapısı, yağ lekesi, araç kaldırma kriko |

### 5.3 Sokak mobilyası ve tabela ekosistemi
- **Yoğunluk kuralı:** Her ~20 m yol boyunca en az bir “hikâye objesi” (çay ocağı taburesi, kedi mama kabı, askıda çamaşır, poşet, park etmiş motor, simit tezgâhı, satranç/tavla masası).
- **Mobilya:** Sokak lambası (sodyum/LED), trafik ışığı, yön tabelası (Ankara mavi-beyaz, İstanbul kırmızı-beyaz; OSM `name` ile), dolmuş/otobüs durağı, çöp konteyneri (yeşil/mavi), ankesörlü telefon kulübesi, bank, bisiklet park, korkuluk, bariyer, koni, çukur uyarı lambası, ağaç, saksı, elektrik direği ve kablo, şehir hatları panoları.
- **Tabela atlası:** Türkçe işletme adlarıyla (örn. “Nöbetçi Eczane”, “Tekel Bayii”, “Börekçi”, “Oto Yıkama”, “Lastik”) kurgusal; neon, kutu harf, tente, vinil; gece ışık döngüsü.
- **İş yeri açılış saatleri:** Saat ilerledikçe dükkânlar kapanır, kepenkler iner; gece açık kalanlar (dönerci, büfe, eczane) parlak kalır.

### 5.4 Yüzeyler ve hava durumu
- **Islak:** Roughness maskesinde dünya koordinatlı gürültü ile su birikintisi; yağmur sıçrama halkaları; yansıma (Bölüm 6.2).
- **Kar:** Normal yönüne göre dünya koordinatlı **kar birikim maskesi**; çatılarda, kaldırımda, araç üstünde birikir; tekerlek izi kar derinliğini azaltır; küreme aracı geçince kar duvarı bırakır.
- **Buz:** Düşük sürtünme + parlak yüzey + hafif mavi tint.
- **Lodos (İstanbul):** Rüzgâr yönü ve şiddeti dalga sıçramasını, uçuşan poşet/gazeteyi, araç yanal sürüklenmesini yönetir.
- **Sis:** Yükseklik sisi + hacimsel; Boğaz ve Bolu Dağı’nda yoğun.

### 5.5 Aydınlatma ve gece kimliği
| Işık | Rol |
|---|---|
| Sokak lambası (sodyum 2200 K / LED 4000 K) | Sıcak ana ışık; zeminde ışık havuzu |
| Pencere ışıkları | Saat/hava durumuna göre değişir; ekran (TV mavisi) titremesi |
| Neon tabela | Renkli vurgu, flicker, ıslakta uzayan yansıma |
| Polis çakarı | Mavi/kırmızı yıkama; zeminde, duvarda, kar tanelerinde parlama |
| Araç farları | Hacimsel koni; yağmur/karda damla parlaması |
| Ay ışığı | Soğuk dolgu; CSM gölge (Ultra/Yüksek) |
- **Renk senaryosu:** Ankara kış: soğuk mavi-mor gölge + sıcak sodyum. İstanbul yağmur: teal gölge + turuncu yansıma + neon. Şafak: pembe-lila + altın ufuk.
- **Işık hiyerarşisi:** Her sahnede 1 baskın sıcak, 1 baskın soğuk, 1 vurgu rengi.

### 5.6 Mahalle kimlik kartı
Her bölge için kod `DistrictProfile` tanımlar: renk paleti, mimari karışım, çatı/cephe şablon ağırlıkları, prop seti, trafik ve yaya yoğunluğu (gündüz/gece), ses profili (Bölüm 12), olay havuzu, radyo etkisi, polis devriye yoğunluğu, Mahalle Birliği. Mahalle değişimi sessiz ama hissedilir olmalıdır: oyuncu tabelaya bakmadan “şu an neredeyim” sorusunu cevaplayabilmelidir.

---

## 6. GRAFİK MOTORU MİMARİSİ (THREE.JS İLERİ SEVİYE)

### 6.1 Renderer ve kalite kademeleri
Three.js’in **güncel kararlı bir sürümü tek sürüme sabitlenir** (`WebGPURenderer` + TSL; WebGL2 yedek yol). Her özellik bir **kalite bayrağına** bağlıdır; çalışma anında otomatik kademe değişir (Bölüm 6.9).

| Kademe | Hedef cihaz | Renderer | Özellikler |
|---|---|---|---|
| **Ultra** | Masaüstü, üst segment | WebGPU | Forward+ **kümelenmiş ışık** (128–256 ışık), CSM 3 kademe, SSR, GTAO, hacimsel sis (froxel), TAA, hareket bulanıklığı, DoF (sinematik anlarda), GPU tabanlı culling (compute) |
| **Yüksek** | Üst-orta Android | WebGPU/WebGL2 | 64 küme ışık veya ışık-sprite/decal karışımı, CSM 2 kademe, düşük çözünürlüklü SSR, yarım çözünürlük GTAO, bloom, TAA/FXAA |
| **Standart** | Orta segment Android (**60 FPS hedefi**) | WebGL2 | ≤ 3 gerçek ışık + decal/sprite ışık havuzları, tek gölge (oyuncu çevresi), tepe-rengi sahte AO, neon yansıma decal’leri, düşük bloom, DPR ≤ 1.75 |
| **Ekonomik** | Düşük segment / pil tasarrufu | WebGL2 | 30 FPS, DPR 1.0, gölge ve bloom kapalı, sade partikül |

### 6.2 Render hattı (sıralı geçişler)
1. **Karo/culling:** GPU compute (Ultra) veya CPU frustum + mesafe halkası (diğerleri); HLOD seçimi.
2. **Gölge:** CSM (ay ışığı) + araç/yaya için yumuşak blob gölge (Standart).
3. **Opak geçiş:** PBR (metal/rough), triplanar yol/duvar, trim sheet cepheleri; kümelenmiş ışıklar.
4. **Saydam geçiş:** Cam, su, hacimsel far konisi, partiküller (derinlik yazmadan, sıralı).
5. **SSR / ıslak yansıma:** Islak asfalt ve vitrin; Standart’ta neon-şerit decal’i.
6. **AO:** GTAO (Ultra/Yüksek), Standart’ta bina diplerinde vertex AO.
7. **Hacimsel sis:** Düşük çözünürlüklü froxel/raymarch; yükseklik sisi (Boğaz, Bolu).
8. **Son işlemler:** Bloom → TAA → hareket bulanıklığı → **LUT renk derecelendirme** (teal gölge, turuncu vurgu) → vinyet + ince film greni → (opsiyonel) Retro filtre → UI.
9. **UI katmanı:** DOM/Canvas ayrı; HUD’un render maliyeti sıfıra yakın (CSS animasyonlar, transform/opacity).

### 6.3 Malzeme ve shader tarifleri
| Malzeme | Tarif |
|---|---|
| **Islak asfalt** | Dünya koordinatlı gürültü maskesi → roughness 0.12–0.55, hafif normal bozulması, SSR; yağmur sıçrama halkaları animasyonlu normal |
| **Kar** | `snow = smoothstep(0.55, 0.85, normal.y) × snowMask(worldXZ)`; çatı/kaldırım/araç üstü; tekerlek izi derinliği ve toz kar bulutu |
| **Cephe** | Trim sheet + dünya koordinatlı kir/solma; pencere emissive haritası **saate ve bina tipine bağlı** (tek `uTime`, hash ile bay başına açık/kapalı); TV mavisi titremesi |
| **Neon** | Emissive + bloom; flicker `noise(t·f + id)`; ıslak zeminde uzayan renk şeridi (SSR veya decal) |
| **Araç boyası** | `MeshPhysicalMaterial`: clearcoat 1.0, `clearcoatRoughness 0.06–0.1`, `metalness 0.5–0.65`; çizik/kir dokusu; rim ışık (fresnel); kar/çamur örtüsü; hasar çizgileri |
| **Cam** | Fresnel + hafif tint; yağmur damlası/kar buğusu; kamera lensine damlacık efekti |
| **Su (Boğaz)** | Normal haritalı, köpük çizgili, vapur kıç dalgası, ufukta yansıyan köprü ışıkları |
| **Arnavut kaldırımı** | Triplanar taş dokusu + paralaks/normal; ıslakta parlak derz |

### 6.4 Instancing, culling ve LOD
- Tüm tekrar eden geometri (lamba, direk, çöp konteyneri, koni, ağaç, tabela, pencere modülü) **`InstancedMesh`** veya `BatchedMesh` ile çizilir; hedef: karo başına ≤ 12 draw call.
- **HLOD:** > 150 m’de bina kümeleri tek mesh’e birleşir; > 350 m’de silüet/impostor; uzakta landmark silüetleri (Galata, Atakule, Boğaz Köprüsü) ayrı korunur.
- **GPU culling (Ultra):** compute ile frustum + HZB occlusion; CPU’ya geri okuma yok.
- **Decal sistemi:** Lastik izi, yağ, boya, çamur ve kar izi; halka tampon (2000+ segment), mesafeyle solar, karo sınırında devredilir.

### 6.5 Doku ve bellek
- KTX2/Basis sıkıştırma; atlas ve trim sheet; 2048 üst sınır (Standart), 4096 (Ultra).
- Prosedürel dokular `OffscreenCanvas` ile worker’da üretilir; sokak yazıları (tabela) bir kez rasterize edilir.
- Bellek bütçesi: GPU ≤ 600 MB (Standart), ≤ 1.5 GB (Ultra); sızıntı testi (karo yükle/boşalt döngüsü).

### 6.6 Kalabalık ve karakter render
- Yayalar: iskelet animasyonu **Vertex Animation Texture (VAT)** ile instanced; 3 LOD (≈1.5k / 600 / sprite); renk/kıyafet varyasyonu tekil instance özniteliğiyle.
- Karakter çeşitliliği: ≥ 24 temel gövde+kıyafet kombinasyonu, aksesuar (file, çanta, şemsiye, telefon), mevsim kıyafeti (kar: mont/atkı).
- Silüet okunurluğu üstten bakışta kritik: baş/omuz şekli, renkli kıyafet leke dağılımı.

### 6.7 Araç render
- Kaporta gövdesi `RoundedBox` + extrude profil; **stilize ama inandırıcı**: hafif basık tavan, şişkin çamurluk (v3 ilkeleri), farlar emissive + sprite hale.
- Hasar: kaput çökmesi, tampon sarkması, ayna kopması (kozmetik), çizik/çamur; polis araçlarında çakar çubuğu animasyonu.
- Arka cam çıkartmaları, nazar boncuğu/tesbih sarkacı, plaka (kurgusal) — v3 Bölüm 2.6 aynen geçerli.
- **Squash & stretch ve ağırlık:** roll ≤ ±6°, pitch ≤ ±4°; hit-stop 60–90 ms; NOS öncesi anticipation 80 ms.

### 6.8 VFX
- **GPU partikül (Ultra/Yüksek):** compute tabanlı duman, kıvılcım, kar, yağmur sıçraması; **Standart’ta** havuzlu `Points`/instanced quad.
- **Lastik dumanı:** Yumuşak, pamuk kıvamlı puff sprite; kuru beyaz, NOS’lu driftte mavi-beyaz; **turuncu parlayan sıcak lastik izi** (video referansı) emissive çizgi olarak.
- **Polis çakarı:** Gerçek ışık yerine sprite flare + zemine/duvara additive ışık havuzu + dönen koni dokusu; ışık hassasiyeti modunda saniyede ≤ 3 flaş.
- **Hava:** Yağmur (streak), kar (çok katmanlı parallax), rüzgâr (asılı çamaşır/tente/bayrak sallanması), buhar (rögar, ızgara), kamera lensi damlası.

### 6.9 Performans bütçeleri ve otomatik kalite
| Metrik | Standart (orta Android) | Ultra |
|---|---|---|
| FPS | 60 hedef, 45 alt alarm | 60–120 |
| Draw call | ≤ 220 | ≤ 600 |
| Üçgen / kare | ≤ 450k | ≤ 2.5M |
| Aktif araç (tam AI) | ≤ 24 (toplam ≤ 40) | ≤ 60 (toplam ≤ 90) |
| Aktif yaya (tam AI) | ≤ 25 (görünen ≤ 80) | ≤ 90 (görünen ≤ 250) |
| Partikül | ≤ 800 | ≤ 20k (GPU) |
| Bellek (JS+GPU) | ≤ 700 MB | ≤ 2 GB |
| Açılış | ≤ 6 sn | ≤ 4 sn |
| Karo yükleme | ≤ 4 ms/kare ana iş parçacığı | ≤ 3 ms |

Otomatik ayar: 2 sn boyunca kare süresi > 18 ms ise sırasıyla DPR ↓ → bloom/SSR kapat → AO kapat → partikül/trafik yoğunluğu ↓ → gölge kapat; toparlanınca histerezisle geri açılır. Isınma tespiti ve pil tasarrufu modu (30 FPS).

### 6.10 Retro GTA2 görünümü (opsiyonel)
Aynı sahne düşük çözünürlüklü hedefe (`1/3` ölçek) çizilir, `nearest` ile büyütülür; palet nicemleme (örn. 32 renk + dither), CRT tarama çizgisi, hafif eğrilik, vinyet, bloom; HUD piksel yazı tipi. Bu görünüm referans videonun hissini verir; fizik, AI ve içerik aynıdır.

---

## 7. YAŞAYAN ŞEHİR: TRAFİK, YAYA, OLAYLAR

### 7.1 Araç kataloğu
| Grup | Araçlar |
|---|---|
| **Oyuncu (Tofaş serisi)** | Şahin S (dengeli), Doğan SLX (ağır, itme gücü), Serçe (çevik), Kartal (dayanıklı, çift ödül) + modifiye (renk, jant CMS 40/Mangels/BBS, cam filmi, panjur/tampon, arka cam yazıları) |
| **Klasik yerli ilhamlı** | Murat/131 tarzı, Anadol tarzı, Toros tarzı sedanlar; kamyonet (“Hacı abinin kamyoneti”) |
| **Modern sivil** | Hatchback, sedan, SUV, hafif ticari |
| **Toplu taşıma** | Sarı **taksi**, **dolmuş/minibüs**, belediye otobüsü, midibüs, tramvay (raylı), araba vapuru |
| **Hizmet** | Çöp kamyonu, kar küreme/tuzlama aracı, su tankeri, itfaiye, **ambulans (112)**, çekici, yol çalışması aracı |
| **Ticari** | Tır, kamyon, kurye motoru, simit/seyyar tezgâh arabası |
| **Polis** | Şahin Ekip (Seviye 1), Yunus/Trafik Önleme (Seviye 2, araç + motosiklet), Asayiş Barikat ve Sivil Ekip (Seviye 3), Helikopter (Heat 4–5) |
| **Özel** | Süslü **düğün arabası** ve konvoy araçları |
`brandSafe` açıkken marka adları ilham veren özgün adlarla değişir.

### 7.2 Trafik sistemi
- **Şerit grafiği** (Bölüm 4.2) üzerinde şerit takibi; araç takibi için **IDM (Akıllı Sürücü Modeli):**
  `a = a_max · [1 − (v/v0)^4 − (s*/s)^2]`, `s* = s0 + v·T + v·Δv / (2·√(a_max·b))`
  Şerit değiştirme için **MOBIL** ölçütü; kavşakta geçiş önceliği, **trafik ışığı durum makinesi** (kırmızı/sarı/yeşil/yaya), dönüş yönü seçimi.
- **Sürücü kişilikleri:** `aggression, patience, speedBias, attention` parametreleri; taksi sert fren/ani dönüş, dolmuş durakta ani duruş, tır yavaş ve geniş dönüş, temkinli sürücü.
- **Acil durum araçları:** Siren duyan sivil araçlar **sağa çekilir** (kişiliğe göre gecikmeli veya panikle); ambulans ve itfaiye kendi görev döngüsüne sahiptir.
- **Çarpışma tepkisi:** Korna, sürücüden seslenme (“Ne yapıyorsun yahu!”), kaçma, kenara çekme, polise ihbar (tanık sistemi, Bölüm 8.3).
- **Park halindeki araçlar:** Karo tohumundan yerleştirilir; oyuncu çarpınca alarm çalar, ışık yanıp söner (dikkat çeker).
- **Yoğunluk:** Gün/gece, semt ve olay durumuna göre dalgalanır; Kızılay ve Karaköy yoğun, sanayi gece boş.

### 7.3 Yaya sistemi
- **Yürüyüş grafiği:** Kaldırım ve yaya geçidi grafiği; **yerel kaçınma** (ORCA/RVO benzeri) ve akış alanları; mekânsal hash ile komşu sorgusu.
- **Davranışlar:** Dolaşma, yaya geçidinde bekleme (ışığa uyma — Türk sokağı “dikkat” kuralı olarak bazen ihlal), durakta bekleme, çay ocağında oturma/sohbet, dükkâna girme, telefonla konuşma, simit/çay satın alma, kedi besleme, sokakta koşma, çöp taşıma.
- **Çeşitlilik:** Esnaf (bakkal, manav, kasap, berber, çaycı), simitçi, öğrenci, memur, teyze (file/market poşeti), amca (tavla/gazete), taksici, dönerci, kurye, turist (İstanbul), bekçi, trafik polisi, pazarcı.
- **Oyuncuya tepki:** Korku/kaçma, çömelme, duvara yapışma, **telefonla kayıt/ihbar** (tanık Heat’i), korna şikâyeti, öfke jesti (şaka düzeyinde), bazı NPC’ler alkış (düğün konvoyu, iyi drift).
- **Güvenlik:** Yayalar asla yaralanmaz; çarpışma ihtimali varsa son anda sıçrar/kaçar ve araç “yumuşak yavaşlatma” alır (ceza yerine kıl payı XP’si).
- **Zaman döngüsü:** Gün içinde yoğunluk değişir; gece az yaya, bekçi ve gece kuşu insanlar; hafta sonu ve maç/konser/bayram günleri olay havuzu.

### 7.4 Şehir olayları (dinamik, çift taraflı)
| Olay | Oyuncuya etkisi | Polise etkisi |
|---|---|---|
| **Düğün konvoyu** (davul-zurna, kornalar, bayraklar) | Yolu daraltır; sıyrılırsan puan + alkış | Konvoy polisin yolunu kapatır |
| **Tramvay geçişi** | Raya girerken kayma; zamanlama bonusu | Polis tramvaya takılıp bekler |
| **Kar küreme/tuzlama** | Yan şeritte yavaş engel, arkasında kar duvarı | Geniş araçlar polisi sıkıştırır |
| **Simit tezgâhı** | Devirirsen simitler saçılır, martılar akın eder (görüş örtüsü) | Polis kayıp yavaşlar |
| **Taksi kapı açması** | Kapı tehlikesi, ıskalarsan kıl payı | Polis kapıyı yer |
| **Sokak yıkama / su tankeri** | Islak zemin: drift bonusu veya kayma riski | Kontrolsüz polis spin atar |
| **Bekçi düdüğü** | Yakın polis ekipleri yönlenir (aleyhine) | Konum bilgisi alır |
| **Yol çalışması** | Çukur + bariyer, şerit daralır | Polis geç yetişir |
| **Maç çıkışı / bayram kalabalığı** | Kornalı konvoy, bayrak, görüş kapanır | Polis yoğunlaşır, yön değiştirir |
| **Kaza ve ambulans** | Yol kapanması, ambulansa yol verme bonusu | Polis ekibi kaza yerine kayabilir |
| **Pazar yeri** | Dar yol, kasa devirme, yavaşlama | Görüşü kapatır |
| **Alt geçit / tünel** | Helikopterden gizlenme, çıkışta ani ışık | Polis sıraya girer |
| **Çivili tuzak (Seviye 3)** | 5 sn lastik patlaması, tamir kitine kadar yan çekme | — |
| **Gece yarısı belediye çalışması** | Aniden daralan şerit | Polise fırsat |

### 7.5 Zaman, hava ve mevsim
- **Gün-gece döngüsü:** Gündüz/akşam/gece/şafak (şafak finali kritik anlardan biri); hava durumu harita bazlı: Ankara kar-ayaz, İstanbul yağmur-lodos-sis; ayarla açık gece de seçilebilir.
- **Hava, davranışı değiştirir:** Kar/yağmurda yaya azalır, şemsiye/kapüşon artar; sürücü temkini artar; polis araçları da kayar.
- **Yaşam ritmi:** Esnaf kepenk açma/kapama, tramvay/otobüs tarifesi, vapur saatleri, ezan ve çan sesleri (v3 kuralları), simitçi/çaycı gezgin rota.

---

## 8. ZEKİ BOTLAR (YAPAY ZEKA MİMARİSİ)

### 8.1 Genel mimari
- **ECS** (örn. bitECS/miniplex) üzerinde veri odaklı; her bot bir **Beyin** bileşeni taşır: `Perception → Blackboard → Utility Skorlaması → Davranış Ağacı/GOAP aksiyonu → Steering/Kontrol`.
- **Kademeli zekâ (AI LOD):** Tam beyin (≤ 80 m veya kovalamacada), azaltılmış (80–250 m, 5 Hz), istatistiksel akış (> 250 m, soyut trafik/yaya simülasyonu).
- **Deterministik:** Sabit zaman adımı (60 Hz fizik, 15–30 Hz AI), tohumlu rastgele; **kayıt/yeniden oynatma** ile hata ayıklama.
- **İnsanlaştırma:** Reaksiyon gecikmesi (150–350 ms), algı gürültüsü, kasıtlı küçük hatalar (v1’in 0.8–1.2 sn altın kaçış penceresi kilidi geçerlidir).

### 8.2 Algı sistemi
| Duyu | Model |
|---|---|
| **Görüş** | Koni (ön 70°, uzak 60 m; far/çakar ışığı ve gece azaltma), ışın testi ile engel; yoğun sis/yağmur menzili düşürür |
| **İşitme** | Yarıçap tabanlı: siren, çarpma, korna, lastik gıcırtısı, patlama; bina oklüzyonu ile zayıflar |
| **Tanıklık** | Sivil gördüğü suçu (kırmızı geçme, çarpma, araç ödünç alma) **tanık raporu** olarak dispatch’e iletir (gecikme + güvenilirlik) |
| **Hafıza** | Son görülen konum, hız, yön, araç (renk/plaka tipi), tahmin güveni zamanla azalır |
| **Sosyal** | Telsiz/telefon ile diğer botlara bilgi geçişi; gecikmeli ve kayıplı |

### 8.3 Polis zekâsı
**DispatchCenter** (merkez beyin):
- Girdi: tanık raporları, kamera/devriye görüşü, ses, Heat seviyesi, oyuncunun **son bilinen konumu** ve tahmin edilen rota (şerit grafiği üzerinde olasılık).
- **Roller:** `Chaser` (takip), `Interceptor` (öne geçip kesme), `Blocker` (barikat/kavşak kapama), `Flanker` (yan sıkıştırma), `PIT` (kontrollü dönüş vuruşu), `Spotter` (helikopter), `Searcher` (kayıp sonrası arama).
- **Atama:** Maliyet matrisi + Macar (Hungarian) algoritması: `cost(unit, role) = ETA(unit → hedefNokta, şerit grafiği) + w1·risk + w2·rolUyumsuzluğu − w3·bölgeBilgisi`.
- **Tahmin:** Oyuncunun son 10 sn hız/yön eğilimi ve tarihçesindeki **tercih ettiği kaçış yolları** (kalıp öğrenimi); aynı yolu tekrarlarsa barikat önceden kurulur (uyarlanan zekâ, dengeli: ceza değil “şehir seni tanıyor” mizahı).
- **Taktikler (Heat’e göre):**

| Heat | Birimler | Taktikler |
|---|---|---|
| 1 | Şahin Ekip (1–2) | Takip, hoparlörle dur ihtarı, yanaşma |
| 2 | + Yunus ekipleri | Önü kesme, PIT denemesi, yan sıkıştırma |
| 3 | + Asayiş Barikat | Kavşak barikatı, **çivili tuzak**, flanking |
| 4 | + Sivil ekip + helikopter | Havadan izleme, ışıklı projektör, şehir geneli barikat ağı |
| 5 | Tüm şehir birimleri | Koordineli kapan, çoklu barikat halkası, sürekli helikopter |

- **Davranış ağacı (özet):** `Gözlem → Takip → (Yakın mı? → Sıkıştırma/PIT) → (Yol kapalı mı? → Alternatif rota) → (Görüş kaybı → Son konuma git → Arama deseni)`.
- **Arama (görüş kaybı):** Merkezi en son görülen konum olan, zamanla büyüyen **arama dairesi**; devriyeler daire içinde şerit grafiği düğümlerini tarar; oyuncu gizlenme noktalarında (alt geçit, garaj, kapalı otopark, ara sokak) kalırsa Heat yavaş soğur.
- **Soğuma kuralı:** Heat = `max(0, Heat − soğumaHızı·dt)` yalnızca **görüş dışı + arama dairesi dışı/içinde saklı** iken; araç rengi/plaka değiştirme (tamirhane veya “Pay’n’Spray” tarzı **Oto Yıkama**) Heat’i anında düşürür.
- **Hata ve esneklik (kilitli v1):** Oyuncu çok uzaklaşırsa kestirme sokaklardan polis çıkar; oyuncu kaza yapınca polis son anda fren/viraj hatası yapar (0.8–1.2 sn kaçış penceresi).

### 8.4 Sivil sürücü AI
Şerit takibi (IDM), kavşak kuralları, acil araç yol verme, panik fren, kaçış (köşe dönüşü), korna, **kural ihlali kişiliği**, park etme/çıkma, taksi (yolcu bulma rota davranışı), dolmuş (durak ve ani duruş), tır (geniş dönüş). Çarpışma sonrası sürücü kararları: devam et, kenara çek, polisi ara, tartış (animasyon).

### 8.5 Yaya AI
Günlük rutin (iş/ev/dükkân/çay ocağı), hedef seçimi **Utility AI** ile (açlık/yorgunluk/sosyallik/acelesi), grup yürüyüşü (aile/arkadaş), yaya geçidi ışığı, korku yayılımı (bir kişi kaçınca yakındakiler kaçar), **tanık/kayıt davranışı** (telefonu çıkarma animasyonu → Heat artışı), esnaf davranışı (seslenme, tezgâh toplama, kapı kapatma).

### 8.6 Rakip yarışçılar ve Mahalle Birlikleri
- **Yarışçı AI:** Yarış çizgisi (racing line) önceden hesaplanır; sollama/blok yapma, rakibe yanlış çıkma, hata kontrolü; rubber-banding **görünmez ve ölçülü** (kilitli v1).
- **Mahalle Birlikleri:** Kurgusal gruplar (Çarşı Esnafı, Sanayi Sitesi, İskele/Liman, Öğrenci Evleri, Gece Kuşağı); her grubun **Saygınlık** ilişkisi (−100…+100); düşman değil, görev ve ticaret ilişkisi; kötü ilişkide grup araçları yolu keser, pazarlık yapmaz.
- **Gizli düşmanlık:** Final perdede “Kurtoğlu Yapı” (kurgusal) güvenlik araçları, şehir ekipleri gibi kovalar; silahsızdır.

### 8.7 Performans ve AI LOD
| Katman | Güncelleme | Maliyet |
|---|---|---|
| Tam beyin | 15–30 Hz | ≤ 60 bot |
| Azaltılmış | 5 Hz | ≤ 150 bot |
| İstatistiksel | 1 Hz akış | sınırsız (soyut) |
Beyinler zaman dilimlenir (frame-sliced); AI toplam bütçesi **kare başına ≤ 2.5 ms** (Standart).

### 8.8 Hata ayıklama ve test
- **AI görselleştirici:** Algı konileri, ses halkaları, planlanan rotalar, rol etiketleri, arama dairesi, DispatchCenter maliyet matrisi (tek tuşla aç/kapa).
- **Senaryo testleri:** Başsız (headless) deterministik simülasyon; “polis X saniyede oyuncuya yetişmeli”, “oyuncu soğuma kuralları”, “trafik kilitlenmesi yok” testleri.
- **Kabul ölçütleri:** 30 dk serbest dolaşımda AI kilitlenmesi (deadlock) 0; trafik tıkanması 90 sn’de otomatik çözülür; polis rol atamaları 100 ms içinde.

---

## 9. ARANMA (HEAT) VE KUŞATMA — KİLİTLİ KURALLAR + GENİŞLEME

### 9.1 Kuşatma sayacı (kilitli, v1)
- Aracın hızı `< 15 km/s` ve en az 1 polis aracı `≤ 3 m` yakında → sayaç **2.5 sn**’de dolar.
- Direksiyon kırma, patinaj, NOS, Bass Boost, araç değiştirme veya yan atılma ile sayaç **hızla sıfırlanır**; tek dokunuşla oyun bitmez, hasar barı yoktur.
- Videodaki “polis kuşatması” hissi: araçlar aracı **çemberleme** yapar; kenarlarda kırmızı/mavi üçgen oklar ve araç üzerinde dolan halka.

### 9.2 Heat 1–5 (video: 5 polis simgesi)
- **Suç ağırlıkları:** Kırmızı ışık geçme (0.1), polise sürtme (0.4), polise çarpma (0.8), araç ödünç alma (tanık varsa 1.2), sürekli aşırı hız (0.05/sn), kovalamacada uzun süre (0.05/sn).
- **Seviye eşikleri:** `1: 1.0`, `2: 3.0`, `3: 6.0`, `4: 10.0`, `5: 15.0`; `witnessFactor` tanık sayısı ve görüş durumuna göre çarpan.
- **Videodaki süre sayacı:** “Sonsuz Kaçış” modunda hayatta kalma süresi ve en iyi süre tutulur; serbest dolaşımda “Aranma süresi” ve “Toplam kaçış” istatistik.

### 9.3 Kombo ve ödül ekonomisi
- **Kombo türleri:** Drift (×1–×8), **Air Drift (+50 XP)**, Kıl Payı (near miss), Slipstream (polisin hemen arkasında), Tramvay Kıl Payı, Yoğun Trafik Zinciri.
- **Çarpan:** Kombo süresi ve çeşitlilik çarpanı büyütür; **güvenli oyun çarpanı düşürür** (v1 risk–ödül); kaza/yakalanma kombosu sıfırlar.
- **Ödüller:** NOS dolumu, XP, Lira, mahalle Saygınlığı, nadir kozmetik.

---

## 10. SENARYO VE KAMPANYA: “GECE VARDİYASI”

### 10.1 Ton ve dünya
Sıcak, mizahi, yerli: Yeşilçam mizahının insanlığı ile modern gece sürüşü atmosferi. Kurgusal bir **yanlış anlaşılma** zinciri: sıradan bir gece vardiyası şoförü, istemeden şehrin en tehlikeli paketini taşıyan kişi olur. Hiç kimse “kötü adam” karikatürü değildir; polis de dürüst ve inatçıdır.

### 10.2 Karakterler (hepsi kurgusal)
| Karakter | Rol |
|---|---|
| **Şahin** (28) | Gece taksicisi/kurye; babasının *Babam Sağolsun* yazılı Tofaş’ı ile çalışır |
| **Hasan Usta** | Şahin’in babası, Sanayi Sitesi’nde tamirci; telsiz/telefondan rehber ve mizah kaynağı |
| **Nazlı** | “Gece Kuşağı” radyo spikeri; hikâyeyi bağlayan ses, ipucu verir |
| **Komiser Orhan** | Şahin’in peşindeki dürüst, inatçı polis; finalde kritik seçim |
| **Selin** | İstanbul’da araştırmacı gazeteci; kanıt teslim noktası |
| **Şakir Kurtoğlu / Kurtoğlu Yapı** | Kentsel dönüşüm şirketi; tamirhaneyi tahliye etmek isteyen kurgusal antagonist |
| **Mahalle karakterleri** | Simitçi Hıdır, Çaycı Naci, Bekçi Mehmet Amca, Manav Şükran, Taksi Durağı Kâmil |

### 10.3 Üç perde
| Perde | Şehir/Hava | Özet |
|---|---|---|
| **1 — Kızılay’da Kış** | Ankara, kar | Şahin yanlış paketi alır; tamirhane tahliye tebligatı gelir; polis ve Kurtoğlu’nun adamları peşine düşer. |
| **2 — İstanbul’da Yağmur** | İstanbul, yağmur/lodos | Paket içindeki belgelerin kanıt olduğu anlaşılır; Selin’e ulaşmak için iki yakayı geçmek gerekir. |
| **3 — Şafak** | Otoyol + Boğaz | Bolu Dağı’nda sis ve tünellerde son kaçış, güneş doğarken Karaköy iskelesinde teslim. |

### 10.4 Görev kataloğu (her görev 4–8 dk, net hedef + özel mekanik + set-piece)
| # | Görev | Hedef | Özel mekanik | Set-piece | Başarısızlık |
|---|---|---|---|---|---|
| 1 | **Kontak** (öğretici, Kızılay) | Yolcu al, taksi işini bitir | Drift, el freni, NOS öğretisi; ilk polis (Heat 1) | Güvenpark çevresi kontrollü kuşatma | Yakalanma, süre |
| 2 | **Sıcak Sipariş** (Tunalı) | 4 adrese döner paketi teslim et | Yemek **sıcaklık sayacı**; yaya ve trafik yoğun, dar sokaklar | Karlı ara sokaklarda kapanan kepenkler | Süre, paket kaybı |
| 3 | **Sanayi Sitesi** (tamirhane) | Tamirhane için 3 parça topla, aracı onar | Araç ödünç alma tanıtımı, tamir mini oyunu | Sanayi yağ lekeleri, forklift trafiği | Heat 3, süre |
| 4 | **Dikmen: Fren Yok** | Arızalı frenli araçla yokuşu inip teslimat | Fren yok, sadece el freni/NOS; trafik içinde kıl payı kombo | Ufukta şehir ışıkları panoraması | Çarpışma sayısı, süre |
| 5 | **Ulus Labirenti** | Belgeleri **polisten gizleyerek** teslim et | Helikopter projektörü, alt geçit/ara sokak gizlenme | Samanpazarı dar kemerli sokaklar | Yakalanma |
| 6 | **Vapur Saati** (Karaköy→Kadıköy) | 22:45 araba vapuruna yetiş | Tramvay, yağmur, trafik; iskelede rampa atlayışı | İskele rampası + kalkan vapur | Vapuru kaçırma |
| 7 | **Galata Sokak Yarışı** | 3 rakiple gece sokak yarışı | Yarışçı AI (racing line), polis baskını yarış ortasında | Dik yokuşlar, tramvay rayı | Sıralama, yakalanma |
| 8 | **Düğün Konvoyu** | Gelin arabasını konvoy içinde koru | Konvoy düzeni, kornalar, rakip grup engeli, komedi | Davul-zurna, bayraklar, kavşak kapama | Konvoy dağılması |
| 9 | **Tarlabaşı Gizemi** | Tanık bul, fotoğrafla, izini kaybettir | İz sürme + gizlenme; polis arama dairesi | Dar sokaklarda çatı geçişleri (yaya) | Tanık kaybı |
| 10 | **Lodos Gecesi** | Limanda kaybolan kamyonu bul | Rüzgâr yanal itme, dalga sıçraması | Konteyner labirenti, iskele sonu | Süre, çarpışma |
| 11 | **Bolu Dağı** | Ankara–İstanbul otoyolunda teslimat kaçışı | Sis, tüneller, tır konvoyu, polis blok ağı | Uzun tünel, viyadük | Heat 5, süre |
| 12 | **Şafak Kaçışı** (final) | Güneş doğarken Karaköy iskelesine ulaş | Heat 5, tüm birimler; gökyüzü şafağa döner | Boğaz Köprüsü ışık değişimi, kurtuluş sinematiği | Yakalanma |

### 10.5 Görev motoru (veri odaklı)
Görevler **TypeScript DSL** ile tanımlanır; sahne betiği, diyalog, kamera ve olay tetikleyicileri tek yerde:
```ts
mission('m02_sicak_siparis', {
  district: 'tunali', weather: 'snow', time: '23:10',
  steps: [
    deliver({ items: 4, timer: { hotFood: true, seconds: 360 } }),
    onHeat(2, () => dialogue('nazli_radio_warning')),
    checkpoint('after_3rd'),
  ],
  fail: [timeout(), itemLost(), busted()],
  reward: { lira: 450, xp: 300, respect: { carsi: +5 } },
})
```
- Her görevde **kontrol noktası**, yeniden deneme ≤ 3 saniye, hata durumunda hızlı geri dönüş.
- **Ara sahneler** oyun içi motorla (kamera yönetmeni + diyalog altyazıları + radyo); yüksek maliyetli video yok.

### 10.6 Yan etkinlikler
Taksi, **Paket Servis (KURYE+)**, Dolmuş hattı, Sokak yarışı, Drift meydan okuması (video: DRIFT ×N / AIR DRIFT), Çekici/kurtarma, Düğün eskortu, Ambulansa yol aç, Fotoğraf avı (landmark ve sokak hayvanları), Sonsuz Kaçış (hayatta kalma süresi), Tamirhane parça avı, Gece Kuşağı radyo ihbar görevleri.

### 10.7 Oyun modları
| Mod | Açıklama |
|---|---|
| **Hikâye** | Üç perde, 12 görev, yan etkinlikler |
| **Serbest Dolaşım** | Açık dünya, Heat sistemi, yan görevler |
| **Sonsuz Kaçış** | Videodaki mod: hayatta kalma süresi, Heat tırmanır, en iyi süre/skor |
| **Meydan Okuma** | Günlük/haftalık görevler, sabit tohumlu kaçışlar |

### 10.8 Seçimler ve sonlar
- **Orhan seçimi:** Finalde belgeleri doğrudan Komiser Orhan’a vermek mi, Selin’e ulaştırmak mı? Önceki görevlerdeki **dürüstlük** (çarpma sayısı, ihlal) güveni belirler.
- **Mahalle Birlikleri:** Saygınlığı yüksek gruplar finalde yol açar/ek kaçış rotası sunar; düşük olanlar yol keser.
- **Sonlar:** (A) Belgeler Selin’e → tamirhane kurtulur, şehir değişir (iyi son); (B) Orhan’a teslim → hukuki yol, daha sakin son; (C) Para karşılığı kaçış → Şahin yeni bir yola çıkar (açık son). Hiçbir son Şahin’i “öldürmez”; ton bozulmaz.

---

## 11. EKONOMİ VE İLERLEME
| Kaynak | Kullanım |
|---|---|
| **Lira (₺)** | Araç, modifiye, tamir, Oto Yıkama (Heat sıfırlama), yakıt/NOS dolum, garaj |
| **XP/Seviye** | Yeni araç sınıfı, yetenek (NOS kapasitesi, drift kontrolü, gizlenme, polis radar menzili) |
| **Saygınlık** | Mahalle Birliklerine özel görev zincirleri, ucuz tamir, kaçış rotası |
| **Tamirhane (mülk)** | Üs: garaj, güvenli park, araç saklama, görev panosu, kaçış noktası; yükseltmeler |
- **Garaj ve modifiye:** v1 listesi (renk, jant, cam filmi, panjur, arka cam yazıları) + performans (Turbo/NOS, kilitli diferansiyel, güçlendirilmiş tampon, patlamaya dayanıklı lastik).
- **Araç ödünç alma:** Sahip tepki verir (kovalar/ihbar eder), Saygınlık düşer; araç tamirhanede boyanıp kaydedilebilir (kamuflaj).
- **Denge:** Para kıt ama keyifli kazanılır (kombo, kıl payı, yan görev); “öğütme” (grind) yok.

---

## 12. SES VE MÜZİK (v3 MİMARİSİ KORUNUR + AÇIK DÜNYA EKLERİ)
v3’teki ses mimarisi, motor/ara gaz/NOS/lastik/çarpma, siren/anons/telsiz, ambiyans (martı, esnaf, ezan kuralları), mekânsal ses ve ses bütçesi bölümleri **aynen geçerlidir**. v4 eklemeleri:

### 12.1 Bölge müzik ve karışım
- **Katmanlı müzik (stem) sistemi:** Bölge teması (sakin) → kovalamaca (Heat’e göre katman ekleme) → kuşatma (yalnızca pad+perküsyon + nabız) → kurtuluş (tüm katmanlar geri patlar).
- **Bölge kimliği:** Ankara: kuru, sert, soğuk synth + kısa sap bağlama + halay-davul vurgusu. İstanbul: denizsi pad + kanun/ney sıçramaları + darbuka kırık ritmi. Final: yaylılar + sade bağlama + koro pad.
- Makam kimliği: **Hicaz/Uşşak/Hüseyni** renkleri; skor sesleri müziğin tonunda.
- **Tüm müzik özgün, telifsiz veya lisanslıdır;** gerçek şarkı kullanılmaz.

### 12.2 Radyo istasyonları (özgün kompozisyon)
| İstasyon | Tür |
|---|---|
| **Arabesk FM** | Özgün arabesk-esintili parçalar |
| **Türk Pop Gecesi** | Retro/modern pop |
| **Anadolu Rock & Funk** | Elektro-bağlama funk/rock |
| **Halk Hava** | Özgün türkü tarzı |
| **Synthwave 84** | Retro synth |
| **Gece Kuşağı (Nazlı)** | Konuşma, haber, ihbar, polis telsizi karışması, şehir hikâyeleri |
Videodaki “94.9” radyo çipi gibi sol üstte istasyon çipi; kaydırarak değişir; kovalamaca yoğunlaşınca otomatik kısılır.

### 12.3 Konuşma (barks) ve tepkiler (Türkçe, aile dostu)
| Kimin | Örnek |
|---|---|
| Yaya (korku) | “Hoop! Dikkat et yahu!”, “Allah Allah!”, “Yavaş be abi!” |
| Esnaf | “Taze simit, sıcak sıcak!”, “Çay var, demli çay!”, “Abi buyur, bakmanın parası yok!” |
| Sürücü | “Ne yapıyorsun usta!”, korna + far selamı |
| Taksi/dolmuş | “Abi nereye?”, “Kızılay Kızılay!” |
| Polis (hoparlör) | “Dur ihtarı! Aracı hemen kenara çekin!”, “Etraf sarıldı!”, “Tüm ekipler, kavşağa barikat!” |
| Polis telsizi | “Merkeze, şüpheli araç **{sokak}** üzerinde **{yön}** istikametine ilerliyor.” (gerçek sokak adı) |
Küfür, hakaret ve etnik/dini alay **yoktur**. Her satırın ≥ 3 varyantı; tekrar önleme zamanlayıcısı.

---

## 13. ARAYÜZ (UI/UX)
### 13.1 HUD (videodan esinli, GTA 2 sadeliği)
- **Sol üst:** radyo istasyonu çipi; altında para/XP (kısa).
- **Üst orta:** süre/mesafe + **5 polis simgesi** (Heat); altında kombo metni (DRIFT ×N, AIR DRIFT +XP, KIL PAYI).
- **Sağ üst:** duraklat + dairesel **navigasyon radarı** (gece teması; oyuncu beyaz ok; polis kırmızı-mavi nokta; görev/yan etkinlik ikonları; arama dairesi).
- **Alt orta:** hız + kavisli NOS barı; **araç üstü** kuşatma halkası; ekran kenarında polis/tehdit okları.
- **Bağlamsal buton:** Araca bin/in, Konuş, Telefonu aç, İçeri gir.
- **Görev takipçisi:** tek satır hedef + mesafe oku; hedefe giden rota ince çizgi (yardım açıksa).

### 13.2 Telefon menüsü
Harita (tam ekran, filtreler), Görevler, Radyo, Garaj, **KURYE+** siparişleri, Saygınlık, Başarımlar, Ayarlar. Kapanış jesti tek dokunuş; oyun duraklamaz (isteğe bağlı).

### 13.3 İlk deneyim
Menüden **OYNA** → ≤ 3 dokunuş; ilk 3 saniyede aksiyon (araç içinde başlar); ilk 60 saniyede ilk polis kaçışı; öğretici metinleri ekranı kapatmayan kısa ipuçları.

### 13.4 Erişilebilirlik ve güvenlik
Işık hassasiyeti modu (saniyede ≤ 3 flaş), altyazılar (anons/telsiz/NPC), titreşim aç/kapa, renk körlüğü dostu göstergeler (renge ek şekil/desen), metin boyutu/kontrast, sarsıntıyı azalt, pil tasarrufu (30 FPS), tek elle oynama modu.

---

## 14. TEKNİK MİMARİ

### 14.1 Teknoloji yığını
| Katman | Seçim |
|---|---|
| Dil | **TypeScript (strict)** |
| Derleme | Vite; prototip aşamasında `vite-plugin-singlefile` ile tek HTML çıktısı |
| 3B | Three.js (sabit sürüm), `WebGPURenderer` + TSL, WebGL2 yedek |
| Fizik | Rapier 2D (WASM) veya özel 2.5B çözücü |
| ECS | bitECS/miniplex |
| Varlık | KTX2/Basis, meshopt, glTF (yalnızca el yapımı özel modeller) |
| Çalışanlar | Karo yükleme, yol-şerit grafiği, AI planlama, dokular (OffscreenCanvas) |
| Ses | Web Audio (AudioWorklet) |
| Android | Capacitor (`app`, `haptics`, `preferences`, `splash-screen`, `status-bar`) |
| Test | Vitest, Playwright, başsız deterministik simülasyon |

### 14.2 Modül yapısı
`core/` (döngü, zaman, girdi, kalite) · `sim/` (2.5B fizik, araç, yaya) · `world/` (karo, yol, bina gramer, prop) · `render/` (hat, malzeme, VFX, kalabalık) · `ai/` (algı, beyin, Dispatch, trafik, yaya) · `game/` (görev DSL, Heat, ekonomi, garaj) · `audio/` · `ui/` · `platform/` (Capacitor köprüsü) · `tools/osm-bake/` · `data/` (karolar, tabela atlası, DistrictProfile).

### 14.3 Anahtar arayüzler
```ts
export type EntityId = number;
export type Vec2 = { x: number; y: number };

export interface Blackboard {
  target?: EntityId;
  lastSeen?: { pos: Vec2; vel: Vec2; t: number; confidence: number };
  searchCircle?: { c: Vec2; r: number; t0: number };
  role?: 'chaser' | 'interceptor' | 'blocker' | 'flanker' | 'pit' | 'spotter' | 'searcher';
}

export interface DispatchCost { eta: number; risk: number; roleMismatch: number; localKnowledge: number }
export const cost = (c: DispatchCost, w = { r: 0.6, m: 1.0, k: 0.4 }) =>
  c.eta + w.r * c.risk + w.m * c.roleMismatch - w.k * c.localKnowledge;

// IDM: araç takibi
export function idmAccel(v: number, v0: number, s: number, dv: number,
  aMax = 2.2, b = 3.0, T = 1.2, s0 = 2.0, delta = 4): number {
  const sStar = s0 + v * T + (v * dv) / (2 * Math.sqrt(aMax * b));
  return aMax * (1 - Math.pow(v / v0, delta) - Math.pow(sStar / Math.max(s, 0.1), 2));
}

// Heat güncelleme: suç ağırlığı × tanık faktörü; soğuma yalnızca görüş dışında
export function updateHeat(heat: number, crime: number, witness: number,
  visible: boolean, dt: number, cool = 0.08): number {
  const next = heat + crime * witness;
  return visible ? next : Math.max(0, next - cool * dt);
}
```

### 14.4 Kayıt ve kalıcılık
IndexedDB + `@capacitor/preferences`; otomatik kayıt (görev kontrol noktası, tamirhane); bulutsuz, çevrimdışı; ayarlar ve kalibrasyon kalıcı.

### 14.5 Android paketleme
Dikey öncelik (yatay destek), tam ekran immersive, donanım ivmesi açık, ses kilidi ilk dokunuşta, arka planda otomatik duraklat; izin yalnızca `VIBRATE` (internet izni yalnızca isteğe bağlı güncelleme için); APK ≤ 120 MB (ses ≤ 20 MB, harita karoları ≤ 60 MB, geri kalanı kod ve doku); Hakkında ekranında OSM atfı ve ses/font lisansları.

---

## 15. ÜRETİM PLANI VE KABUL KRİTERLERİ
Tüm oyunu tek yanıtta üretmeye çalışma. Her aşama sonunda **çalışır, test edilebilir sürüm** (v0.1, v0.2, …) teslim edilir. Her aşamada önce kısa plan, sonra kod, sonra test; belirsiz noktalarda Bölüm 0 kurallarına göre karar ver ve kısa bir notla belirt.

| Aşama | İçerik | Kabul kriteri |
|---|---|---|
| **M0 İskelet** | Vite+TS, Three sabit, render döngüsü, kalite kademeleri, ölçüm HUD, i18n | Boş sahne 60 FPS; kalite değişimi çalışıyor |
| **M1 Sürüş çekirdeği** | 2.5B fizik, kamera, v2 kontrol, kalibrasyon, yüzeyler, iz sistemi | 1–1.5 cm ile tam kilit; el freni/NOS yanlış tetiklenmez; yüzey farkı hissedilir |
| **M2 Gerçek dünya** | OSM baking, karo akışı, yol/kavşak/bina, Ankara kesiti | Gerçek sokak adları ve geometri doğru; karo akışı takılmasız |
| **M3 Şehir kalitesi** | Bina gramer, prop, ışık, kar/yağmur, neon, gece kimliği | Her 20 m’de hikâye objesi; ıslak/kar yüzeyler; sodyum+neon atmosfer |
| **M4 Trafik ve yaya** | Şerit grafiği, IDM, yaya, olaylar | Yoğun caddede trafik ve yaya akışı; kilitlenme yok |
| **M5 Polis ve Heat** | Dispatch, roller, kuşatma, arama, helikopter | 2.5 sn / 15 km/s / 3 m kuralı birebir; 0.8–1.2 sn pencere ölçülebilir; arama ve soğuma çalışır |
| **M6 Oyun akışı** | Yaya modu, araca bin/in, kapı geçişleri, ekonomi, garaj, tamirhane | Kesintisiz yaya↔araç geçişi; garaj/boya kaydı |
| **M7 Senaryo (Perde 1)** | Görev motoru, 5 görev, diyalog, radyo, Mahalle Birlikleri | Perde 1 baştan sona oynanır; yeniden deneme ≤ 3 sn |
| **M8 İstanbul (Perde 2)** | İstanbul haritası, vapur, tramvay, lodos, Boğaz, düğün konvoyu | Vapur ve tramvay set-piece’leri; lodos etkisi ölçülür |
| **M9 Final** | Bolu Dağı, şafak finali, sonlar | Üç son; kurtuluş sinematiği |
| **M10 Ses ve müzik** | v3 mimarisi + açık dünya ekleri | Tüm mix durumları geçişli; ezan yalnızca sakin anlarda; ses ≤ 20 MB |
| **M11 UI/UX ve görünüm** | HUD, telefon menüsü, Retro mod, fotoğraf modu, erişilebilirlik | Menüden oyuna ≤ 3 dokunuş; Retro mod aynı içerikle çalışır |
| **M12 Cila ve paketleme** | Otomatik kalite, performans, Capacitor APK, atıf/lisans | Orta segment cihazda ısınma/takılma yok; APK ≤ 120 MB |

**Genel kabul:** Konsol hatası yok; mock veri yok; her şehir/hava/araç kombinasyonu açılır; Türkçe karakterler doğru; ses ilk dokunuşta başlar; uygulama arka plana atılınca ses ve oyun duraklar; 30 dk serbest dolaşımda AI kilitlenmesi 0; Standart kalitede 60 FPS (≤ 18 ms kare süresi).

### 15.1 Bilinen riskler ve kararlar
| Risk | Karar |
|---|---|
| OSM’de eksik bina yüksekliği | `hash` tabanlı deterministik yükseklik + semt dağılımı |
| WebGPU her cihazda yok | WebGL2 yedek yol; kalite kademeleri |
| Android WebView performans farkı | Standart kademe merkezli tasarım; otomatik kalite |
| Ses/müzik telifi | Yalnızca özgün/lisanslı; lisans listesi Hakkında’da |
| Marka/lisans | `brandSafe` modu; ilham veren özgün adlar |
| Kapsam | Aşamalı teslim; M5 ve M7 oynanabilir dikey dilim (vertical slice) sayılır |

---

## 16. NİHAİ GELİŞTİRİCİ KOMUTU (PROMPT)
> “Bu belgedeki tüm kurallara — özellikle Bölüm 3.3 (dokunmatik kontrol), Bölüm 9 (kuşatma ve Heat) ve Bölüm 0 (gerçek veri, aile dostu içerik, aşamalı teslim) — sadık kalarak, Bölüm 15’teki aşama sırasıyla ilerle. Her aşamada çalışır, test edilebilir sürüm ver. TypeScript (strict) ve Three.js ile GTA 1/2 ruhunda, üstten görünümlü, yerli ve milli içerikli bir açık dünya sürüş oyunu geliştir: OSM verisinden üretilen gerçek Ankara/İstanbul yol ve binaları (prosedürel Türk mimarisi gramerleri ve sokak mobilyası), 2.5B arcade-sim sürüş fiziği (yüzeye göre drift, Air Drift, kalıcı iz sistemi), şerit grafiği üzerinde IDM tabanlı yoğun trafik ve ORCA tabanlı yaya kalabalığı, algıya dayalı zeki polis (DispatchCenter, roller, barikat, arama dairesi, helikopter, uyarlanan taktikler), sivil botların tepkileri ve tanık sistemi, 12 görevlik üç perdelik senaryo (Kontak’tan Şafak Kaçışı’na), yan etkinlikler, Saygınlık ve garaj/tamirhane ekonomisi, sinematik ışık ve ıslak/kar yüzey shader’ları, WebGPU Ultra ve WebGL2 Standart kademeleri, Retro GTA2 görünümü, katmanlı Anadolu-synthwave müzik ve Web Audio ses sistemi, telefon menüsü ve erişilebilirlik ile Capacitor ile Android APK paketlemesini eksiksiz uygula. Yer tutucu, sahte veri veya eksik fonksiyon bırakma; belirsiz bir noktada Bölüm 0’daki kurallara göre karar ver ve kararı kısa bir notla belirt.”
