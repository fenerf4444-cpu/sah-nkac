# ŞAHİN DRIFT — BİRLEŞİK MEGA PROMPT (v3)

**Gece Kovalamacası: Ankara & İstanbul · Android · Three.js (WebGL2) · Pixar-Esintili Stilize 3D**

> v1 (ana tasarım), v2 (Android dokunmatik kontrol + gerçek harita) ve v3 (görsel kalite, yaşayan şehir, ses ve müzik, senaryolar, sinematik menüler, performans) bu belgede birleştirilmiştir. Belge tek başına yeterlidir; geliştirici yapay zekaya yalnızca bu belgeyi vermek yeterlidir.

---

## 0. BİRLEŞTİRME KURALLARI (KOD YAZMADAN ÖNCE OKU)

1. **Hiçbir şey silinmez.** v1 ve v2’deki kurallar aynen geçerlidir; Bölüm 1 onların kilitli özetidir. v3 (Bölüm 2–10) yalnızca ekler.
2. **Çakışma kuralı:** Sayısal eşikler, süreler ve oynanış kuralları için Bölüm 1 kazanır. v3 hiçbir kilitli değeri değiştirmez; yalnızca etrafına katman ekler.
3. **Gerçek veri, sahte veri yok:** Yollar ve binalar gerçek OpenStreetMap verisinden üretilir. Yer tutucu/mock harita kabul edilmez.
4. **Harita veri kaynağı (v2’ye netleştirme):** Birincil kaynak **OSM Overpass → build-time script → gömülü GeoJSON**’dur (çevrimdışı çalışır; © OpenStreetMap contributors atfı Hakkında ekranında ve mini haritada görünür). Google Maps Platform verisi çoğunlukla önbelleğe alınıp çevrimdışı gömülemez; bu yüzden Google yalnızca **görsel stil referansıdır** (logo, marka, ikon kopyalanmaz). Canlı Overpass çekimi yalnızca isteğe bağlı “taze veri” seçeneğidir.
5. **Teslim biçimi:** Tek dosya (`index.html`, JS/CSS inline) olarak çalışan sürüm + isteğe bağlı sıkıştırılmış ses paketi (`/audio/*.ogg`) + Capacitor ile Android APK. Sürümlü ve aşamalı üretim (Bölüm 10).
6. **Dil:** Oyun içi tüm metin ve ses Türkçedir; metinler i18n sözlüğünden gelir (ileride İngilizce eklenebilir). ğ, ş, ı, İ, ö, ü, ç tüm fontlarda ve canvas yazılarında doğru çıkmalıdır.
7. **Yön:** Dikey (portrait) birincil — tek elle, başparmakla oynanır; yatay (landscape) desteklenir.
8. **Aile dostu:** Gore ve yaya yaralanması yoktur; yayalar ve hayvanlar her zaman son anda kaçar/sıçrar.

## 1. KİLİTLİ ÇEKİRDEK (v1 + v2) — DEĞİŞTİRME

### 1.1 Oynanış DNA’sı

| Konu | Kilitli kural |
| --- | --- |
| Kamera | 55°–65° eğimli dinamik takip kamerası; hızlandıkça FOV artar ve kamera hafifçe uzaklaşır; keskin driftte aksiyon merkezine odaklanır |
| Fizik | Arcade-sim dengesi: oversteer, ağırlık transferi, counter-steer ile uzun yanlama; kalıcı lastik izi; drift’te beyaz/mavi duman ve kıvılcım |
| Kuşatma (Busted) | Hız `< 15 km/s` ve en az 1 polis `≤ 3 m` → sayaç **2.5 sn**’de dolar; direksiyon/patinaj/NOS ile hızla sıfırlanır; tek dokunuşla oyun bitmez, hasar barı yok |
| Elastik zorluk | Oyuncu uzaklaşırsa polis kestirme sokaklardan çıkar; oyuncu kaza yapınca polis son anda fren/viraj hatası yapar → **0.8–1.2 sn altın kaçış penceresi** |
| Risk–ödül | Polise kıl payı/near-miss drift → NOS + puan çarpanı (`x2`, `x4`, `x8`) daha hızlı dolar |
| Ekran dışı tehdit | Yaklaşan polis/barikat için ekran kenarında kırmızı-mavi yanıp sönen üçgen ikonlar |
| Hava | Açık gece · İstanbul Yağmuru (ıslak asfalt, su birikintisi) · Ankara Ayazı (kar, buzlanma) |
| Modlar | Sonsuz Kaçış · Zamana Karşı Teslimat (Paket Servis) |

### 1.2 Araçlar, polis ve haritalar

- **Oyuncu araçları (Tofaş serisi):** Şahin S (Klasik Beyaz, dengeli, başlangıç) · Doğan SLX (Bordo/Şampanya, yüksek son hız, ağır gövde ile polisi iter) · Serçe (Fıstık Yeşili/Turuncu, çok dar dönüş) · Kartal (Air süspansiyon, yüksek dayanıklılık, sürpriz kutudan çift özellik).
- **Polis:** Seviye 1 Klasik Beyaz-Mavi Şahin Ekibi (“dii-duu”) · Seviye 2 Yunus/Trafik Önleme (agresif, önü keser, PIT) · Seviye 3 Asayiş Barikat ve Sivil Ekipler (barikat, çivili kapan, flanking). Aranma seviyesi 1–5.
- **Haritalar (gerçek koordinat, OSM):** Ankara: Kızılay–Karanfil–Konur–Yüksel–Tunalı Hilmi–Esat Dörtyol (+ Dikmen inişi) ve Ulus–Kale–Bentderesi · İstanbul: Karaköy–Galata–İstiklal arka sokakları–Tarlabaşı Bulvarı ve Kadıköy–Moda–Bahariye–Rıhtım. Gömülü dosyalar: `ankara_kizilay_tunali.geojson`, `istanbul_karakoy_kadikoy.geojson`.

### 1.3 Dokunmatik kontrol (v2 — kilitli parametreler)

| Girdi | Davranış |
| --- | --- |
| Otomatik gaz | Araç sürekli ileri hızlanır |
| `touchstart` | Dokunulan nokta `(anchorX, anchorY)` olarak kilitlenir (ekranın alt/orta yarısı) |
| Yatay sürükleme | Ölü bölge `4px`; tam kilit `45–60px` (≈1–1.5 cm); `steerInput = sign(dx) * Math.pow(Math.min(Math.abs(dx)/maxRadius, 1), 1.35)` |
| Aşağı sürükleme | `deltaY > 18px` → akıllı el freni / handbrake drift / 90°–180° dönüş |
| Yukarı itme | `deltaY < -25px` veya çift dokunuş/ikinci parmak → NOS |
| `touchend` | Direksiyon `lerp 0.18` ile yaylı biçimde merkeze döner |
| Gizmo | Dokunulan yerde %20 opaklıkta minimal ışık halkası + yön yayı |
| CSS/WebView | `touch-action: none; user-select: none;` kaydırma/zoom jestleri kapalı |
| Performans | `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))`, 60 FPS, input gecikmesi `< 16 ms` |
| Haptik | Polise sürtünme `15 ms`, kaldırım çarpması `30 ms`, NOS `20 ms` (`navigator.vibrate`) |

### 1.4 v1 sokak sürprizleri (aynen uygulanır; v3 yenileri ekler)

**Oyuncu lehine:** İnşaat kum yığını/moloz rampası · Su birikintisi/yağ döküntüsü (drift + NOS dolumu; kontrolsüz polis spin atar) · Dar sokak pazarı/dubalar/kasalar (polis görüşü kapanır) · Egzoz patlatma/Bass Boost şok dalgası (polisi 2–3 m iter). **Oyuncu aleyhine:** Gece yolu çalışması (çukur + bariyer) · Ters yönden gece dolmuşu/çöp kamyonu · Buzlanma/tramvay rayı kayması · Polis kapanı (çivili tuzak: 5 sn lastik patlaması, tamir kiti alınana kadar sağa-sola çekme).

### 1.5 Menü, HUD, mini harita, kalibrasyon (kilitli yapı)

- **Ana menü:** \[OYNA\] · \[GARAJ & MODİFİYE\] (araç seçimi + Hız/Drift/Sağlamlık/Çeviklik barları; renkler Beyaz/Bordo/Fıstık Yeşili/Gece Mavisi/Taksi Sarısı; jantlar CMS 40/Mangels/BBS; cam filmi; ön panjur/tampon eki; arka cam yazıları *Babam Sağolsun*, *Tek Rakibim THY*, *Hatalıysam Ara*, *Ankara Rüzgarı*; yükseltmeler: Turbo/NOS kapasitesi, Kilitli Diferansiyel, Güçlendirilmiş Tampon, Patlamaya Dayanıklı Lastik) · \[ŞEHİR & MOD SEÇİMİ\] · \[AYARLAR\].
- **HUD:** Sol üst skor + drift çarpanı + kaçış süresi · Sağ üst aranma seviyesi (1–5 çakar ikonu) + ESC/duraklat · Alt orta kavisli şeffaf NOS barı + hız · Araç üstü kırmızı-mavi yakalanma halkası · Busted ekranı (slow-motion donmuş kare, kaçış süresi, devrilen polis, en uzun drift, kazanılan para, **\[TEKRAR DENE\]**).
- **Mini harita:** Koyu lacivert-siyah gece temalı dairesel navigasyon radarı; oyuncu beyaz ok, polisler yanıp sönen kırmızı-mavi nokta, sürprizler ve kaçış noktaları ikon.
- **Kalibrasyon menüsü:** Hassasiyet `0.5x–2.0x` · Aşağı çekme eşiği Kısa/Orta/Uzun · Kontrol modu: (1) Tek Parmak Akıllı Sürükleme (önerilen) (2) Hibrit Mod (sol başparmak yönlendirme, sağ başparmak El Freni & NOS butonları) · Arka planda araç otomatik ilerlerken canlı test şeridi.

---

## 2. KATMAN A — PIXAR-ESİNTİLİ GÖRSEL KALİTE ÇITASI

### 2.1 Sanat yönetimi ilkeleri

- **Oyuncak kutusundan çıkmış ama gerçek şehirde yaşayan:** Şekiller yuvarlak, kalın ve sevimlidir; doku ve ışık ise inandırıcıdır. Hiçbir yüzey düz renk değildir; her malzemede ince doku varyasyonu bulunur (çizik, toz, güneş solması, ıslaklık).
- **Silüet okunurluğu:** Üstten bakışta oyuncu aracı her zaman çevresinden ayrışır (hafif rim light, far konisi, zemine düşen yumuşak ışık havuzu). Polis araçları beyaz-mavi gövde + çakar halesiyle uzaktan tanınır.
- **Işık hiyerarşisi:** Her sahnede 1 baskın sıcak ışık, 1 baskın soğuk ışık, 1 vurgu rengi.
- **Renk senaryosu (color script):**

| Sahne | Gölgeler | Ana ışık | Vurgu |
| --- | --- | --- | --- |
| İstanbul – açık gece | Derin teal-lacivert | Sodyum turuncusu sokak lambası | Neon pembe/camgöbeği tabela |
| İstanbul – yağmur / lodos | Mavi-gri, parlak yansıma | Islak zeminde uzayan sarı şeritler | Kırmızı-mavi çakar yansıması |
| Ankara – ayaz & kar | Soğuk mavi-mor | Ay ışığı + sıcak vitrin ışığı kontrastı | Dönerci/Eczane yeşil-kırmızı neonu |
| Şafak finali (her iki şehir) | Pembe-lila | Altın ufuk çizgisi | Çakarların soluk parıltısı |

### 2.2 Araç modelleme ve malzeme tarifi (prosedürel)

| Parça | Tarif |
| --- | --- |
| Gövde | `RoundedBoxGeometry` + `ExtrudeGeometry` profil; yuvarlatma yarıçapı gövde yüksekliğinin \~%8–12’si, 3–4 bevel segmenti; hafif basık tavan, şişkin çamurluk, abartılı far/panjur |
| Boya | `MeshPhysicalMaterial`: `metalness 0.5–0.65`, `roughness 0.3–0.4`, `clearcoat 1.0`, `clearcoatRoughness 0.06–0.1`; ince çizik/kir canvas dokusu |
| Ortam yansıması | HDR dosyası yok: sodyum + camgöbeği neon şeritli prosedürel mini sahneden `PMREMGenerator` ile üretilen ortam haritası |
| Camlar | Mavi-yeşil tint, Fresnel kenar parlaması, cam filmi koyuluğu ayarı |
| Tekerlek | \~%115 ölçek, dolgun lastik; jant tipleri CMS 40 / Mangels / BBS ayrı geometri; dönerken motion-blur diski |
| Farlar/stoplar | Emissive gövde + additive sprite halesi; fren ve geri vites ışıkları fiziğe bağlı yanar |
| Detay seviyesi | Oyuncu aracı \~12–18k üçgen; polis aracı \~8–12k; sivil araç \~3–6k; uzakta LOD |

### 2.3 Animasyon ilkeleri (Pixar prensiplerinin oyuna uyarlaması)

- **Squash & Stretch:** Gövde yalpası (roll) en çok ±6°, öne/arkaya yatma (pitch) ±4°; sert frende öne çökme, NOS’ta arkaya çökme + öne fırlama.
- **Anticipation (hazırlık):** NOS öncesi 80 ms çömelme + far parlaması; el freninde arka lastik kilitlenirken gövde hafif karşı yöne sarkar.
- **Follow-through:** Anten, arka cam sticker’ı, ayna ve asılı objeler araç durduktan sonra 0.3–0.5 sn sallanmaya devam eder.
- **Hit-stop:** Güçlü çarpışmada 60–90 ms zaman duraklaması + kamera sarsıntısı + ses low-pass dalgalanması.
- **Overshoot:** Tüm UI öğeleri `easeOutBack` ile hafif taşarak yerine oturur.
- **Hız hissi:** Kenarlarda hız çizgileri, NOS’ta hafif chromatic aberration ve radyal blur, FOV genişlemesi.

### 2.4 Mobil ışık bütçesi ve “ışık hileleri”

- Gerçek dinamik ışık en fazla **3**: ay (directional, yalnızca oyuncu çevresinde gölge), hemisphere/ambient, oyuncu farı (tek SpotLight).
- Polis çakarları = emissive sprite flare + zemine/duvara additive yumuşak “ışık havuzu” decal’i + dönen koni dokusu; gerçek PointLight kullanılmaz.
- Sokak lambaları = instanced emissive kafa + zeminde additive ışık havuzu; her \~25 m’de bir.
- Hacimsel far konisi = additive koni mesh’i, Fresnel düşüşlü shader, `depthWrite: false`.
- Islak asfalt: roughness haritasında su birikintisi maskesi; **Yüksek** kalitede düşük çözünürlüklü (0.25×) düzlemsel yansıma; **Orta**’da neon şerit decal’leri; **Düşük**’te yalnızca parlak roughness.
- Neon tabelalarda kontrollü titreşim (flicker) ve bazı harflerin sönük yanması.

### 2.5 Post-process ve renk derecelendirme

`ACESFilmicToneMapping` (exposure \~1.1) · `UnrealBloomPass` (threshold \~0.85, strength \~0.6; Düşük kalitede kapalı) · teal gölge / turuncu vurgu renk derecelendirme shader’ı · hafif vignette ve ince film greni · SSAO yalnızca Yüksek (Orta/Düşük’te bina diplerine vertex-color ile sahte AO) · SMAA veya FXAA · menülerde ve duraklatmada bokeh derinlik alanı.

### 2.6 Araç karakteri: Türk araba kültürü detayları

Retrovizörden sarkan **nazar boncuğu ve tesbih** (sarkaç fiziği), **Wunderbaum çam ağacı** kokusu, arka cam yazısı çıkartmaları (v1 listesi) ve ek çıkartma koleksiyonu, torpido üstü dantel örtü, dikiz aynası püskülü, bagaj üstü yük/bohça (Kartal), arka camdan görünen şoför silueti (Şahin S: bıyıklı amca, Serçe: genç kurye, Doğan SLX: şapkalı taksici, Kartal: kalın gözlüklü usta). Bu detaylar Garaj ekranında, Busted slow-motion’da ve replay kamerasında yakından görünür; oyun içi kamerada silüet düzeyinde sallanma olarak hissedilir.

---

## 3. KATMAN B — YAŞAYAN VE OTANTİK ŞEHİR

### 3.1 Silüet ve landmark (düşük poligon, tanınır)

- **İstanbul:** Galata Kulesi, uzaktan Kız Kulesi, **renk değiştiren LED’li Boğaz Köprüsü**, geçen vapur silüetleri ve ışıkları, Kadıköy Boğa Heykeli, camii kubbe-minare silüetleri, Moda çınarları, nostaljik/modern tramvay.
- **Ankara:** Atakule, Kocatepe Camii silüeti, Ulus’ta Ankara Kalesi sur siluetleri, Kızılay Güvenpark ağaçları; **Dikmen yokuşu inişinde ufukta uzanan ışık denizi** (şehir panoraması — uzun drift ve hız set-piece’i için sinematik arka plan).

### 3.2 Cephe ve prop kataloğu

|  | Cephe & mimari | Sokak objeleri |
| --- | --- | --- |
| **Ankara** | 70’ler–90’lar apartman blokları, kapalı cam balkonlar, klima dış üniteleri, çanak antenler, çamaşır ipleri, çift katlı Kızılay tabela panoları, zemin kat dükkanları (Aspava, Dönerci, Nöbetçi Eczane, Tekel, Lastikçi) | Dolmuş durağı, EGO otobüs durağı, yeşil/mavi çöp konteyneri, kar yığınları, kar küreme/tuzlama aracı, alt geçit girişleri, yaya üst geçidi, sokak bekçisi kulübesi |
| **İstanbul** | Galata/Karaköy bitişik nizam taş binalar, ahşap cumbalı evler, asma yapraklı balkonlar, kepenkli dükkanlar, Moda/Kadıköy çarşı tentaları, grafiti duvarlar | Simit arabası, çay ocağı ve taburesi, tavla masaları, kedi mama kapları, balıkçı/midyeci tezgahı, tramvay rayı ve durağı, Arnavut kaldırımı, boğaz bariyerleri, yağmur oluğu şelaleleri |

Her cephe kümesi için 4–6 prosedürel varyant (renk, kat sayısı, balkon düzeni, tabela) üretilir; bina tabanları OSM `building` poligonlarından türetilir, yükseklik `building:levels` varsa onunla, yoksa deterministik rastgele ile belirlenir.

### 3.3 Yaşam: yaya, fauna, sivil trafik

- **Yayalar:** Instanced, düşük poligon, stilize; araç yaklaşınca kaçar ve kısa seslenme yapar (“Hoop!”, “Dikkat et yahu!”). **Asla yaralanmaz.**
- **Sokak kedileri (İstanbul ağırlıklı):** Yolu aniden geçer; araç yaklaşınca son anda sıçrar; “Kedi Dostu” başarımı için sayılır.
- **Martılar (İstanbul) / güvercinler (Ankara):** Araç geçince sürü halinde havalanır; yoğun sürü kısa süreli polis görüşünü kapatan görsel örtü oluşturur.
- **Sivil trafik:** Taksi, dolmuş/minibüs, belediye otobüsü, çöp kamyonu, kar küreme aracı, kurye motorları; korna ve tepki animasyonları (el sallama, far yakma).
- **Gece figürleri:** Simitçi, çaycı, dönerci, gece bekçisi (düdük), kuryeler.

### 3.4 Zaman ve hava (v1 hava seçeneklerine ek)

- **Gece zaman çizgisi:** Gece yarısı → derin gece → sabaha karşı → **şafak** (Şafak Kaçışı senaryosunda gökyüzü, ışık ve renk senaryosu dakikalar içinde soğuk lacivertten altın-pembeye geçer).
- **İstanbul:** Yağmur, **Lodos** (rüzgâr aracı yana iter; deniz kıyısında dalga sıçraması; uçuşan poşet/gazete), Boğaz sisi (uzak planlar sisle silinir).
- **Ankara:** Ayaz kar, buzlanma, tuzlama; egzoz ve nefes buharı; kenarlarda yumuşak kar yığını (hafif çarpma yastığı).

### 3.5 Sokak tabela sistemi (v2’ye ek)

Ankara’da mavi-beyaz, İstanbul’da kırmızı-beyaz sokak tabelaları OSM `name` etiketlerinden otomatik üretilir (canvas dokusu, doğru Türkçe karakterler, yönlü ok). Gerçek isimler aynı zamanda **polis telsizi anonslarına ve mini harita etiketlerine** beslenir (Bölüm 4.5). Dükkan tabelaları neon flicker’lıdır; her şehir tabela fontu ve renk paleti ile ayrışır.

---

## 4. KATMAN C — SES TASARIMI VE MÜZİK (SÜRÜKLEYİCİ ANDROID DENEYİMİ)

### 4.1 Ses mimarisi

- **Web Audio API** tabanlı bir `AudioManager`. Kanallar (bus): `master → music | engine | sfx | police | voice | ambience | ui`. Ayarlar’da her kanalın ayrı kaydırıcısı bulunur; ayrıca **“Kültürel Ambiyans (ezan, esnaf sesleri)”** ve **“Altyazı”** anahtarları eklenir.
- **Hibrit üretim:** Dinamik sesler (motor, turbo, NOS, lastik, rüzgâr, siren, yağmur) **prosedürel** üretilir (osilatör + filtreli gürültü; mümkünse `AudioWorklet`). Müzik, telsiz/anons ve esnaf/martı/ezan gibi doğal kayıtlar küçük **OGG/Opus** dosyalarıdır. Ses paketi bulunamazsa oyun sessiz kalmadan prosedürel yedeklerle çalışmalıdır.
- **Android kuralları:** İlk dokunuşta `AudioContext.resume()`; uygulama arka plana geçince (`visibilitychange` / Capacitor `appStateChange`) tüm ses ve oyun duraklar; master çıkışta yumuşak `DynamicsCompressor`; eşzamanlı ses sınırı 32 voice (havuzlu). Tekrar hissini önlemek için her efektin en az 4 varyantı vardır ve çalarken rastgele pitch ±%6, gain ±1.5 dB uygulanır.
- **Dinamik karışım durumları:** Menü · Seyir (sakin) · Kovalamaca L1–L5 · Kuşatma sayacı doluyor · Slow-motion/Busted · Duraklat (müzik low-pass 800 Hz, efektler susar) · Şafak finali. Geçişler 0.4–1.2 sn çapraz geçiştir (crossfade).
- **Ducking:** Polis anonsu/telsiz konuşurken müzik −6 dB, ambiyans −4 dB; çarpışma darbesinde 150 ms’lik −8 dB müzik düşüşü.

### 4.2 Müzik — sinematik Anadolu-synthwave

**Kimlik:** “Gece vardiyası” — soğuk synthwave dokusu + Anadolu çalgı renkleri. Ne klasik Hollywood ne düz arabesk: **sinematik Anadolu-synthwave**. Mevcut hiçbir şarkı veya melodi kopyalanmaz; tüm müzik **özgün, telifsiz veya lisanslı** olmalıdır.

| Parça | Tempo / makam | Enstrüman paleti | Rol |
| --- | --- | --- | --- |
| **Ana Menü: “Gece Başlıyor”** | 78–84 BPM, **Hicaz** (Re–Mib–Fa#–Sol–La–Sib–Do) | Uzun synth pad + alçak drone, bağlama ostinatosu, ney benzeri solo ses, kanun arpejleri, derin davul vuruşları, uzaktan siren motifi | Yavaş yükselen sinematik gerilim; menü ilerledikçe katman eklenir; OYNA’da riser + vuruş (stinger) |
| **Garaj** | 90 BPM, Hicaz/Uşşak karışımı | Lo-fi synth, vinil çıtırtısı, hafif darbuka, tel çalgı | Rahat ve kişisel; altta motor rölantisi |
| **İstanbul Kovalamaca** | 120→140 BPM | Darbuka kırık ritimleri, kanun/ney sıçramaları, synth bas, denizsi pad | Su ve dalga dokulu şehir kimliği |
| **Ankara Kovalamaca** | 118→138 BPM | Kısa sap bağlama riffleri, halay-davul vurgusu, soğuk synth, buz çanı sesleri | Daha sert ve kuru; yokuş inişlerinde hızlanır |
| **Şafak Finali** | 70 BPM | Yaylılar + sade bağlama, koro pad | Kurtuluş duygusu |

- **Dikey katmanlama (stem sistemi):** Her kovalamaca parçası 5 senkron katmandır: (1) pad (2) perküsyon (3) bas + bağlama ostinato (4) yaylı/pirinç (5) lead riff. Aranma seviyesi 1→5 yükseldikçe katmanlar eklenir; kuşatma sayacı dolarken yalnızca (1)+(2) kalır ve kalp atışı eklenir; kurtulunca tüm katmanlar tek vuruşla geri patlar.
- **Stinger’lar:** Near-miss (kısa bağlama pluck), NOS (yükselen sweep), polis devrildi (davul fill), seviye atlama (kanun glissando), Busted (alçalan drone + ani kesilme).
- **Skor tikleri müzik tonunda:** Drift çarpanı `x2`, `x4`, `x8` anlarında çalan sesler müziğin makamındaki yükselen notalardır; skor sesi müzikle uyumlu çalar.
- **Gece Radyosu (v1 ayarına ek):** Üç istasyon — *Arabesk FM* (özgün arabesk-esintili parçalar), *Synthwave 84*, *Anadolu Funk & Rock*. İstasyonlar arasında kısa parazit; kısa DJ jingle’ları (“Gece yarısı kuşağı…”). Radyo Garaj ve Seyir modunda açılabilir, kovalamaca yoğunlaşınca otomatik kısılır. **Gerçek şarkılar kullanılmaz.**

### 4.3 Araç sesleri

- **Motor (prosedürel, RPM tabanlı):** 2–3 osilatör (testere + kare) + alçak geçiren filtre + hafif LFO dalgalanması; RPM 900–6500; 4–5 vites geçişi hissedilir. Karakter: **karbüratörlü eski Tofaş/Fiat tipi** — hafif metalik, kaba, tok rölanti. Doğan SLX daha derin, Serçe daha ince ve tiz, Kartal’da inişlerde air süspansiyon “psşşt” sesi.
- **Ara gaz (rev-match blip):** Vites düşürme, el freni girişi ve virajda gazdan çekilme anlarında motor RPM’i 120–180 ms içinde kısa sıçrar; her ara gazın rastgele varyasyonu vardır. Ardından egzozdan “pat-pat” kesme patlamaları gelir (özellikle NOS sonrası ve yokuş inişinde).
- **Turbo / NOS:** Turbo ıslığı (RPM ile yükselen sinüs + gürültü), NOS ateşlemede yükselen bandpass süpürmesi “vuuuş”, bitişte **blow-off “psşt”** ve egzoz patlaması; NOS dolunca küçük “tık” ipucu sesi.
- **Lastik / zemin (yüzeye göre):** Kuru asfaltta kayma açısına bağlı lastik gıcırtısı (bandpass gürültü + ton); ıslak asfaltta su fışkırması hışırtısı; **Arnavut kaldırımında** titreşimli “tırrr” ve süspansiyon tıkırtısı; karda gıcırtı/çıtırtı; buzda sessiz kayma; tramvay rayında “tak-tak” metal vuruşu; rögar kapağı “tong”; su birikintisi sıçraması; kasa/duba çarpınca tahta-plastik dağılması.
- **Hız ve rüzgâr:** Hız arttıkça kulak çevresinde rüzgâr gürültüsü; NOS’ta daralan (dar bant) tünel etkisi.

### 4.4 Çarpma, sürtünme ve hasar sesleri

- **Katmanlı çarpma:** Alçak “tomp” + metal çıtlama/ezilme + plastik kırılma + cam çıtırtısı (yan ayna kopması) + parça saçılması. **Üç şiddet kademesi** (hafif sürtme / orta çarpma / ağır çarpma), her kademede ≥ 4 varyant; şiddet = bağıl hız × kütle.
- **Sürtünme:** Duvar/bariyer sürtünmesinde metal çınlaması + kıvılcım cızırtısı; polise sürtünme anında (v1’deki 15 ms haptik ile eş zamanlı) kısa metalik “tşıng”.
- **Polisi itme (Doğan SLX):** Ağır, boğuk “güm”; devrilen polis aracında takla sesleri ve zincirleme çarpışma.
- **Hit-stop ses işleme:** Ağır çarpmada 60–90 ms boyunca tüm sesler low-pass (600 Hz) ve hafif pitch düşüşü; ardından hızla normale döner.
- **Lastik patlaması (çivili tuzak):** Keskin patlama + hava kaçağı “fışşş”; 5 sn boyunca sağa-sola çekmede jant-metal sürtünmesi.

### 4.5 Polis sesleri: siren, uyarı anonsu ve telsiz

- **Siren (seviyeye göre):** L1 klasik “dii-duu” iki tonlu ekip otosu sireni (iki ton \~0.45–0.55 sn aralıklı); L2 Yunus ekipleri wail+yelp karışımı ve ara sıra korna; L3 hızlı yelp + anons. Çakarlar siren fazıyla senkron yanıp söner. Her polis aracının kendi sireni ve **Doppler** etkisi vardır (`PannerNode` + hıza bağlı playbackRate); uzakta çaprazlayan ek sirenler tehdit hissini büyütür.
- **Uyarı anonsu (hoparlör, megafon filtresi):** Aranma seviyesine ve duruma göre sıralı satırlar:
  - L1: “Dur ihtarı! Beyaz Tofaş sürücüsü, aracı hemen kenara çekin!”
  - L2: “Kaçmaya çalışmayın! Etraf sarıldı!”
  - L3: “Tüm ekipler dikkat, kavşağa barikat kurun!”
  - Kuşatma sayacı dolarken: “Aracı durdurun, kontağı kapatın!”
  - Kaçış başarısında telsiz: “Hedef kayboldu, takibe devam…” Her satırın 2–3 ses varyantı vardır; anonslar arasında en az 8 sn bekleme uygulanır. Altyazı açıkken ekranın altında görünür.
- **Telsiz (dinamik sokak adı):** Haritadaki **gerçek sokak adlarını** kullanan şablonlar: “Merkeze, şüpheli araç **{sokak}** üzerinde **{yön}** istikametine ilerliyor.” (örn. *Tunalı Hilmi Caddesi*, *Moda Caddesi*). **Teknik not:** Web Speech `speechSynthesis` çıktısı WebAudio’ya yönlendirilemez; bu yüzden telsiz/anons cümleleri önceden TTS ile veya ses sanatçısıyla kaydedilip **şablon + sokak adı + yön** parçalarına bölünmüş OGG dosyaları olarak gönderilir. Çalışma anında **bandpass 400–3400 Hz + hafif distorsiyon + statik parazit + “tık” PTT sesiyle** telsiz havası verilir. Kayıt yoksa yalnızca altyazı + kısa bip gösterilir.
- **Helikopter (aranma 5):** Alçak frekanslı rotor vuruşu, yere düşen yumuşak projektör dairesi; alt geçit/tünel/kapalı alanda ses boğulur ve ışık kesilir (kaçış ipucu).

### 4.6 Şehir ambiyansı ve “yaşayan sokak” sesleri

**Ortak katmanlar:** Uzak trafik uğultusu, korna, klima/kompresör vızıltısı, kapı-pencere sesleri, uzaktan TV/radyo sızıntısı, hava durumuna bağlı yağmur/kar/rüzgâr katmanı.

|  | İstanbul | Ankara |
| --- | --- | --- |
| **Doğa & fauna** | **Martı çığlıkları** (uzak + sürü kalkışı), kedi miyavlamaları, rıhtım dalgası, Boğaz rüzgârı | Güvercin kanat çırpışı, soğuk rüzgâr uğultusu, kar basarken çıtırtı |
| **Ulaşım** | **Vapur düdüğü** (uzaktan), tramvay çanı ve ray gürültüsü, dolmuş/minibüs kornası | Dolmuş şoförü “Kızılay Kızılay!”, EGO otobüsü hidroliği, Ankaray/metro geçişi, çöp kamyonu, kar küreme aracı |
| **Esnaf & insan** | “Simit, taze simit!”, midyeci/balıkçı seslenişi, çay bahçesinde tavla zarları ve çay bardağı sesi, Galata sokak müzisyeni | **Bağıran esnaf** (“Abi buyur!”, “Taze taze!”), pazarcı “Gel gel!”, dönerci/aspava ızgara cızırtısı, gece **bekçi düdüğü** |
| **Dini ambiyans** | Birkaç camiden hafif gecikmeli, yankılı **ezan** (uzak, alçak geçişli) | Tek, net ve yankılı ezan (karlı sessizlikte belirgin) |

**Ezan ve esnaf sesleri için kurallar (saygı + oynanış):**

- Ezan yalnızca **uzak ambiyans** olarak, alçak geçiren filtreyle, uzun aralıklarla ve **sakin anlarda** (gerilim yönetmeninin NEFES evresi, Bölüm 6.2) duyulur. Kovalamaca yoğunken, çarpışma anında veya Busted’da asla çalmaz; üzerine ses efekti bindirilmez, şaka konusu yapılmaz.
- Ayarlardaki **“Kültürel Ambiyans (ezan, esnaf sesleri)”** anahtarı kapalıyken yalnızca doğa ve trafik ambiyansı çalar.
- Kayıtlar telif bakımından temiz olmalıdır (CC0, lisanslı veya özgün kayıt); kaynak ve lisans bilgisi Hakkında ekranında listelenir.
- Esnaf seslenişleri 1–2 sn’lik, çok varyantlı, mekânsal (dükkânın konumundan gelen) kısa kayıtlardır; küfür ve hakaret içermez.
- **Sivil tepkiler:** Near-miss anında yaya/şoför seslenmeleri — “Hoop!”, “Allah Allah!”, “Yavaş be abi!” — korna + far selamıyla birlikte, kısa ve mekânsal.

### 4.7 Mekânsal ses ve ortam akustiği

- **Konumsal ses:** Siren, esnaf, martı, ezan, dolmuş gibi tüm kaynaklar `PannerNode` (HRTF veya equalpower) ile 3B konumlanır; mesafe sönümü kameraya göre hesaplanır.
- **Yansıma bölgeleri (reverb zone):** Dar sokak (cephelerden dönen kısa slap-back yankı), alt geçit/tünel (uzun yankı), açık bulvar (kuru), rıhtım (açık alan + gecikme). Konvolüsyon yanıtları (IR) prosedürel üretilir.
- **Oklüzyon:** Kaynak ile oyuncu arasında bina varsa ucuz ışın testiyle alçak geçiren filtre uygulanır (sokak köşesinde “duvar arkasından gelen siren” hissi).
- **Hava etkisi:** Yağmur yüksek frekansı artırır (hışırtı), kar sesi yutar (uzak sesler yumuşar).

### 4.8 Menü ve arayüz sesleri

Menü sesleri gerçek nesne sesleri gibi tasarlanır: kontak çevirme (OYNA), kapı çarpma (araç seçimi), cırcır anahtarı (yükseltme satın alma), sprey kutusu çalkalama ve püskürtme (renk değiştirme), tespih tıkı (küçük seçimler), kasa “çın” sesi (para kazanma), arka cam çıkartması yapıştırma (sticker seçimi), kalibrasyon testinde hafif yönlendirme tıkları. Tüm UI sesleri müzik tonunda ve kısa tutulur.

### 4.9 Ses bütçesi

- Toplam ses paketi ≤ **12 MB** (OGG/Opus 64–96 kbps; müzik loop’ları ≤ 1.2 MB/parça); şehir ambiyansları **lazy-load** (yalnızca seçilen şehir).
- Uzun müzikler akışla; kısa efektler `decodeAudioData` ile çözülüp havuzlanır.
- Adlandırma: `sfx_<kategori>_<ad>_<nn>.ogg` (örn. `sfx_crash_heavy_03.ogg`, `amb_istanbul_seagull_02.ogg`).

---

## 5. KATMAN D — ARAÇ VE SOKAK EFEKTLERİ (VFX)

### 5.1 Araç efektleri

| Efekt | Tarif |
| --- | --- |
| Lastik dumanı | Yumuşak, pamuk kıvamlı “çizgi film” duman puff’ları (billboard sprite; yükselirken büyür ve şeffaflaşır); yoğunluk drift açısına bağlı; kuru asfaltta beyaz, NOS’lu driftte mavi-beyaz |
| Lastik izi | Ribbon/decal ring buffer (\~2000 segment), mesafeyle solar; ıslakta parlak ince su izi, karda derin iz, Arnavut kaldırımında kesik kesik iz |
| Kıvılcım | Duvar/bariyer sürtünmesinde turuncu-sarı additive çizgi parçacıkları; kısa ömürlü, `InstancedMesh` |
| Egzoz | Soğukta beyaz buhar; NOS’ta mavi-turuncu alev dili (uzar-büzülür); kesme patlamasında küçük alev flaşı |
| Far | Hacimsel koni; yağmur/karda ışıkta parlayan damlalar; sisi kesen belirgin demet |
| Çakarlar | L1 yavaş dönen, L2 hızlı flaş, L3 çift flaş deseni; çevredeki ıslak zeminde ve duvarlarda renk yıkaması |
| Hasar | Tampon sarkması, yan ayna kopması, kaput çökmesi (kozmetik, performansı etkilemez); lastik patlayınca jant kıvılcımı |
| Su / kar sıçraması | Birikintiden geçerken yanlara su perdesi + kamera lensine damlacık decal’ı; karda toz kar bulutu |
| NOS | Radyal blur, FOV +8°, kenarlarda hız çizgileri, aracın arkasında ışık izi (light trail) |
| Bass Boost şok dalgası | Halkasal dalga + zemin çatlağı decal’ı + çevre objelerde titreşim |
| Kuşatma halkası | Aracın etrafında dolan kırmızı-mavi halka; kalp atışına senkron nabız; ekranda hafif tünel görüşü (vignette) |

### 5.2 Sokak efektleri

- Neon tabela flicker’ı ve ıslak zeminde uzayan renk şeritleri; çakarların duvarlarda dönen yansıması.
- **Rüzgâr:** Asılı çamaşırlar, tentalar, bayraklar, afişler hareket eder; lodosta daha şiddetlidir.
- **Devrilebilir objeler:** Dubalar, plastik kasalar, çöp kutuları, tabureler, simit arabası (simitler saçılır, martılar akın eder), çay bardakları; basit fizikle ve nesne havuzundan.
- **Buharlar:** Rögar buharı, dönerci/aspava ızgara dumanı, alt geçit sisi.
- **Yağmur:** Araç camında ve kamera lensinde damlalar, birikintilerde halkalı damla, çatılardan oluk suyu.
- **Kar:** Yüzeylerde birikme (beyazlaşma shader’ı), araç geçince açılan iz, küreme aracının bıraktığı kar duvarı.
- **Çevresel tepkiler:** Araç geçerken sokak lambalarının hafif sallanması, tramvay yaklaşırken ray parlamaları, ışıklı tabelada ara sıra kısa devre kıvılcımı.
- **Yaşam göstergeleri:** İstanbul’da vapur geçişi ve Boğaz Köprüsü ışık değişimi; Ankara’da uzak şehir ışıkları (Dikmen inişi).

---

## 6. KATMAN E — SENARYOLAR, OLAYLAR VE GERİLİM YÖNETMENİ

### 6.1 Kampanya: “Gece Vardiyası”

Her bölüm kısa (3–6 dk), net hedefli ve bir **set-piece** içerir; bölüm girişleri telsiz konuşması + kısa kamera hareketiyle verilir. Ton: sıcak ve hafif mizahi — babasının Tofaş’ıyla (*Babam Sağolsun*) şehirde yetişmesi gereken işleri olan gece vardiyası şoförü ve büyük bir yanlış anlaşılma yüzünden peşine düşen polis ekipleri. Her bölümde 3 yıldız hedefi: ★ bitir · ★★ hiç “Busted” olmadan bitir · ★★★ bölüme özel hedef (kombo, süre, near-miss sayısı). Ödüller: para, boya/jant/çıkartma paketleri, yeni araç.

| # | Şehir | Bölüm | Hedef | Set-piece |
| --- | --- | --- | --- | --- |
| 1 | Ankara | **Kızılay’da İlk Gece** (öğretici) | Kalibrasyon şeridinde sürükleme/el freni/NOS’u öğren, ilk polisten kaç | Güvenpark çevresi, kontrollü kuşatma |
| 2 | Ankara | **Tunalı’da Sıcak Sipariş** | Döner paketlerini soğumadan 3 noktaya ulaştır (Paket Servis) | Karlı dar ara sokaklar, kapanan dükkan kepenkleri |
| 3 | Ankara | **Dikmen Yokuşu** | Yokuş aşağı 90 sn hız koşusu | Işık denizi panoraması, buzlanma, uzun drift |
| 4 | Ankara | **Ulus–Kale Labirenti** | L3 barikatlardan sıyrıl, helikopterden gizlen | Alt geçit, sur içi dar kemerler |
| 5 | İstanbul | **Karaköy Balıkçıları** | Galata yokuşunda simit arabası ve kedilerle dolu kovalamaca | Arnavut kaldırımı, tramvay rayı |
| 6 | İstanbul | **Kadıköy Tramvayı** | Tramvay geçmeden kavşaktan geç; polis tramvaya takılsın | Tramvay çanı, bariyer, geçiş zamanlaması |
| 7 | İstanbul | **Lodos Gecesi** | Rıhtımda rüzgâr ve dalga sıçramasıyla sürüş | Deniz kenarı bariyerleri, dalga baskını |
| 8 | Her iki şehir | **Şafak Kaçışı** (final) | Güneş doğana kadar (yaklaşık 4 dk) yakalanma | Gökyüzü şafağa döner, sabah ezanı ve martılar, kurtuluş sinematiği |

### 6.2 Gerilim Yönetmeni (Pacing Director)

Oyunun akışını bir durum makinesi yönetir: **BİRİKİM → ZİRVE → NEFES** (döngü).

- **BİRİKİM (20–40 sn):** Polis sayısı kademeli artar, ara sıra kestirme çıkışları olur, ekran dışı oklar sıklaşır, müziğe katman eklenir.
- **ZİRVE (10–20 sn):** Barikat/PIT/helikopter, çifte olay, en yoğun müzik ve siren katmanı.
- **NEFES (8–12 sn):** Polis baskısı hafifler (elastik zorluk gevşer), müzik sadeleşir, şehir ambiyansı yükselir (martı, esnaf, ezan **yalnızca bu evrede**), NOS dolumu ve kısa övgü altyazısı (“Sıyırdın!”) verilir.
- **Uyarlanabilirlik:** Oyuncunun yakalanmaya yakınlığına ve başarı oranına göre yönetmen ZİRVE süresini kısaltır veya uzatır; oyun hiçbir zaman “imkânsız” hissettirmez, ama sürekli ter döktürür (v1 hedefi).
- **Olay seçimi:** Aynı olay 90 sn içinde tekrarlanmaz; olaylar yolun gerçek türüne uygun seçilir (tramvay yalnızca raylı yolda, tünel olayı yalnızca alt geçit yakınında).

### 6.3 Yeni çift taraflı sokak olayları (v1 sürprizlerine ek)

| Olay | Oyuncuya etkisi | Polise etkisi |
| --- | --- | --- |
| **Düğün konvoyu** (davul-zurna, kornalar, bayraklı araçlar) | Yolu daraltır; aralarından sıyrılırsan puan + sivil “alkış” sesi | Konvoy polisin yolunu kapatıp yavaşlatır |
| **Tramvay geçişi** | Raya girerken kayma; zamanlama doğruysa kıl payı bonusu | Polis tramvaya takılıp bekler |
| **Kar küreme / tuzlama aracı** | Yan şeritte yavaş engel; arkasında kar duvarı | Geniş araçlar polisin sıkışmasına yol açar |
| **Simit arabası** | Devirirsen simitler saçılır, martılar akın eder (görüş örtüsü) | Polis simitlere kayıp yavaşlar |
| **Taksi kapı açması** | Kapı tehlikesi; ıskalarsan near-miss | Polis kapıyı yer, ekip dönüşte hata yapar |
| **Su tankeri / sokak yıkama** | Islak zemin: drift bonusu veya kayma riski | Kontrolsüz giren polis spin atar |
| **Bekçi düdüğü** | Yakındaki polis ekipleri yönlenir (oyuncu aleyhine) | Konumlarını hızlıca öğrenir |
| **Alt geçit / tünel** | Helikopterden gizlenme, sesin boğulması, çıkışta ani ışık | Polis tünelde sıraya girer; flanking fırsatı |

### 6.4 Başarımlar ve keyif katmanı

- **Başarımlar:** “Simit Dökmeden 3 km”, “Kedi Dostu” (50 kediyi ıskala), “Martı Sürüsü” (30 sürü dağıt), “Tramvaydan Kıl Payı”, “Sabaha Kadar Dayan”, “Dikmen’den Sıfır Fren”, “Düğün Konvoyunu Aş”.
- **Koleksiyon:** Arka cam yazıları, nazar boncuğu/tesbih/çam ağacı tipleri, fiktif plaka çerçeveleri, jant ve boya paketleri.
- **Günlük görevler + haftalık meydan okuma;** kişisel rekor takibi.
- **Fotoğraf modu:** Serbest kamera, derinlik alanı, renk filtreleri, kaydet/paylaş.

---

## 7. KATMAN F — SİNEMATİK MENÜLER VE OYUN AKIŞI

### 7.1 Açılış ve ana menü

- **Açılış akışı:** Logo (2 sn) → **açılış sinematiği (12–15 sn):** gece şehri üzerinde vinç kamerası, uzaktan siren, garajdan çıkan Tofaş farları, telsizde “…beyaz Tofaş…” sesi → “ŞAHİN DRIFT” başlığı ışıklı harflerle çakılır → ana menü. Dokunarak atlanabilir.
- **Canlı 3B menü sahnesi (v1 ile uyumlu):** Seçili Tofaş gece benzinlik/sanayi önünde rölantide; egzozdan hafif duman, far kırpması, uzakta siren. Kamera parmakla hafif orbit eder, ivmeölçerle hafif paralaks verir; arka planda bokeh sodyum ışıkları; seçili hava durumu (yağmur/kar) menüde de yağar.
- **Müzik:** “Gece Başlıyor” teması; her alt menü bir katman ekler/çıkarır; OYNA’ya basınca riser + kontak sesi.
- **Geçişler:** Ekranlar arasında bir araç ekranı yandan yan sürerek geçer (şerit çekme) veya kapı çarpma efekti; 300–500 ms, atlanabilir.
- **Android davranışı:** Geri tuşu (menüde üst ekrana, oyunda duraklatmaya), tam ekran immersive mod, kesinti yönetimi (arama gelince otomatik duraklat).

### 7.2 Garaj

Gerçek garaj ambiyansı (tamirhane sesleri, uzaktan radyo); araç parmakla 360° döner; renk, jant ve çıkartma değişiminde kısa animasyon + ses (sprey, cırcır); şoför silueti ve nazar boncuğu yakın planda sallanır; performans çubukları animasyonla dolar.

### 7.3 Oyun içi kamera yönetmeni

- **Near-miss slow-mo:** Zaman ölçeği 0.25 sn boyunca 0.35’e iner (ses low-pass), kamera hafif yaklaşır.
- **Polis devrilme kamerası:** Büyük çarpışmalarda 0.8 sn’lik kısa zoom/kayma.
- **Set-piece’ler:** Dikmen inişi, Boğaz sahili gibi yerlerde kamera uzaklaşıp manzarayı gösterir (oyuncunun kontrolü kesilmez).
- **Busted ekranı:** Yavaş çekim donuk kare, vignette, nabız sesi; ardından **tek tuşla \[TEKRAR DENE\]** (1 sn altında yeniden başlar).
- **Kurtuluş sinematiği:** Şafakta güneş doğar, çakarlar sönükleşir, sabah ezanı ve martılar, araç ufka doğru siluet olur; skor özeti.
- **Replay:** Son 10 sn serbest kamerayla izlenir.

### 7.4 Erişilebilirlik ve güvenlik

- **Işık hassasiyeti modu:** Çakar ve neon flaşlarını saniyede en çok 3 flaşa ve düşük kontrasta çeker (fotosensitif epilepsi güvenliği); ilk açılışta uyarı gösterilir.
- Altyazılar (anons, telsiz, sivil seslenmeler), titreşim aç/kapa, renk körlüğü dostu tehdit göstergeleri (renge ek olarak şekil/desen), metin boyutu ve kontrast seçenekleri.
- Oyun sırasında ekran uyku kilidi kapalı; pil tasarrufu modu (30 FPS + düşük kalite).

---

## 8. KATMAN G — DOKUNMATİK KONTROL EK GÜVENCELERİ (v2 çekirdeğini DEĞİŞTİRMEZ)

Bölüm 1.3’teki v2 değerleri aynen korunur; yalnızca algılama sağlamlaştırılır:

1. **Pointer Events + `setPointerCapture`:** Her parmak `pointerId` ile izlenir (ikinci parmak NOS için); `pointercancel`/`touchcancel` gelirse direksiyon güvenle sıfırlanır.
2. **Girdi örnekleme:** `getCoalescedEvents()` ile ara noktalar alınır; sabit 60 Hz fizik adımında en son durum okunur; input→render gecikmesi ≤ 16 ms.
3. **Yüzen çıpa takibi:** Parmak `maxRadius × 1.6` sınırını aşarsa çıpa parmağa doğru yavaşça kayar; oyuncu ekran kenarına sıkışmaz ve sürekli ince ayar yapabilir.
4. **Jest ayrıştırma (yanlış el freni önleme):** Aşağı sürükleme eşiği (`deltaY > 18px`) yalnızca hareket yönü yataydan ≥ 35° aşağıdaysa **veya** dikey hız eşiği aşılmışsa geçerlidir; direksiyon sırasında başparmağın doğal aşağı kayması el freni tetiklemez. Yukarı itme (`deltaY < -25px`) aynı mantıkla ayrıştırılır; çift dokunuş penceresi ≤ 250 ms.
5. **Histerezis:** El freni ve NOS için giriş ve çıkış eşikleri farklıdır (örn. giriş 18 px, çıkış 10 px); titreşen tetiklemeyi önler.
6. **Kalıcı ayar:** Kalibrasyon seçimleri `@capacitor/preferences` ile saklanır (WebView `localStorage` temizlenebilir).
7. **Gizmo:** %20 opaklık korunur; yüksek hızda bile en fazla 1 kare gecikmeyle parmağı izler.

---

## 9. PERFORMANS VE ANDROID PAKETLEME

### 9.1 Bütçeler (hedef: orta segment Android, Snapdragon 6xx / Mali-G52 sınıfı)

| Metrik | Hedef |
| --- | --- |
| FPS | 60 hedef; 45 altı alarm; pil tasarrufunda 30 |
| Draw call | ≤ 150 (instancing/merge zorunlu) |
| Üçgen | ≤ 250k / kare (görünür) |
| Parçacık | Orta kalitede ≤ 600 aktif |
| Bellek | ≤ 400 MB |
| Açılış | ≤ 5 sn (şehir verisi ve sesler lazy-load) |
| APK | ≤ 60 MB (ses ≤ 12 MB) |

### 9.2 Kalite kademeleri ve otomatik ayar

Düşük / Orta / Yüksek (v1 grafik ayarı). Ortalama kare süresi 2 sn boyunca > 18 ms olursa sırasıyla: DPR düşür (1.75 → 1.25 → 1.0) → bloom kapat → yansıma/SSAO kapat → parçacık sayısını azalt → gölgeyi kapat; toparlanınca histerezisle geri açılır.

### 9.3 Dünya akışı (streaming)

Yol/bina meşleri **chunk** (örn. 128 m karolar) olarak üretilir; oyuncunun çevresinde 3×3 chunk aktiftir, uzaktakiler havuza döner. Bina/prop `InstancedMesh` veya birleştirilmiş mesh olur; OSM→mesh dönüşümünün ağır kısmı build-time yapılır, çalışma anında yalnızca yerleştirme yapılır; malzemeler atlas ile birleştirilir.

### 9.4 Android paketleme (Capacitor)

- `@capacitor/app` (geri tuşu, yaşam döngüsü), `@capacitor/haptics` (varsa `navigator.vibrate` yerine daha ince titreşim), `@capacitor/preferences`, `@capacitor/splash-screen`, `@capacitor/status-bar` (immersive/tam ekran).
- Yönelim: dikey öncelikli; yatay desteği ayardan açılır.
- Donanım ivmesi açık; ses kilidi ilk dokunuşta açılır.
- İzinler: yalnızca `VIBRATE`; internet izni yalnızca isteğe bağlı “taze harita verisi” için.
- Çevrimdışı çalışır: `ankara_kizilay_tunali.geojson` ve `istanbul_karakoy_kadikoy.geojson` APK içinde gömülüdür. Hakkında ekranında OSM atfı ve ses lisansları listelenir.

---

## 10. AŞAMALI ÜRETİM PLANI VE KABUL KRİTERLERİ

Tüm oyunu tek yanıtta üretmeye çalışma. Her aşama sonunda **çalışır, test edilebilir** bir sürüm (v0.1, v0.2, …) teslim edilir; önceki aşamalar bozulmaz.

| Aşama | İçerik | Kabul kriteri |
| --- | --- | --- |
| 1 — Çekirdek | Sahne, kamera, arcade araç fiziği, v2 dokunmatik kontrol, kalibrasyon test şeridi, temel haptik | 1–1.5 cm parmak hareketiyle tam kilit; el freni/NOS yanlış tetiklenmez; 60 FPS |
| 2 — Şehir | OSM→GeoJSON→yol/bina/kaldırım, tabelalar, mini harita, ilk şehir (Ankara) | Gerçek sokak adları ve kavşak geometrisi doğru; mini harita senkron |
| 3 — Polis AI | Kuşatma sayacı, PIT, flanking, elastik zorluk, Busted akışı, ekran dışı oklar | 2.5 sn / 15 km/s / 3 m kuralı birebir; 0.8–1.2 sn kaçış penceresi ölçülebilir |
| 4 — Ses | AudioManager, motor/ara gaz/NOS/lastik/çarpma, siren, anons-telsiz, şehir ambiyansı, müzik katmanları | Tüm mix durumları geçişli; ezan yalnızca NEFES evresinde; ses paketi ≤ 12 MB |
| 5 — Efekt & sürpriz | VFX (Bölüm 5), v1 + v3 sokak olayları, hava durumları, İstanbul şehri | Gerilim yönetmeni döngüsü çalışır; aynı olay 90 sn içinde tekrarlanmaz |
| 6 — Menü & sinematik | Açılış sinematiği, canlı menü sahnesi, garaj, geçişler, kampanya bölümleri, başarımlar | Menüden oyuna ≤ 3 dokunuş; TEKRAR DENE ≤ 1 sn |
| 7 — Cila & paketleme | Otomatik kalite, erişilebilirlik, Capacitor APK, lisans/atıf ekranı | Orta segment cihazda ısınma/takılma yok; APK ≤ 60 MB |

**Genel kabul:** Konsol hatası yok; mock veri yok; her şehir/hava/araç kombinasyonu açılır; Türkçe karakterler doğru; ses ilk dokunuşta başlar; uygulama arka plana atılınca ses ve oyun duraklar.

---

## 11. NİHAİ GELİŞTİRİCİ KOMUTU (PROMPT)

> “Bu belgedeki tüm kurallara — özellikle Bölüm 1’deki kilitli v1/v2 çekirdeğine — sadık kalarak, Bölüm 10’daki aşama sırasıyla ilerle; her aşamada çalışır, test edilebilir, tek parça (inline) Three.js sürümünü ver. Prosedürel Pixar-esintili stilize 3B Tofaş ve polis araçlarını (RoundedBoxGeometry/ExtrudeGeometry, PBR clearcoat boya), OSM tabanlı gerçek Ankara/İstanbul yol ve bina üretimini, floating relative touch-drag kontrolünü, akıllı polis kuşatma yapay zekasını ve gerilim yönetmenini, v1/v3 çift taraflı sokak olaylarını, Web Audio tabanlı dinamik ses ve müzik sistemini (motor, ara gaz, NOS, çarpma, lastik, siren, anons/telsiz, martı/esnaf/ezan ambiyansı, katmanlı sinematik Anadolu-synthwave müzik), sinematik menüleri ve kalibrasyon ekranını, mobil performans bütçelerini ve Capacitor ile Android APK paketlemesini eksiksiz uygula. Yer tutucu, sahte veri veya eksik fonksiyon bırakma; belirsiz bir noktada Bölüm 0’daki kurallara göre karar ver ve kararı kısa bir notla belirt.”
