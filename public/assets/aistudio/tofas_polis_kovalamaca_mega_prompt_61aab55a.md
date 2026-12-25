# MEGA GAME DESIGN & DEVELOPMENT PROMPT: "SAHİN DRIFT: İSTANBUL & ANKARA GECE KOVALAMACASI" (Three.js / WebGL 3D Stylized)

## 1. PROJE VİZYONU VE REFERANS MEKANİK ANALİZİ
Bu proje, referans alınan üstten/izometrik açılı (top-down / angled chase) yüksek tempolu polis kovalamaca oyununun bağımlılık yaratan mekaniklerini; **Pixar/DreamWorks kalitesinde stilize 3D (Three.js / WebGL)** grafiklerle ve **Türkiye'nin (İstanbul & Ankara) otantik gece sokak kültürüyle** birleştiren tarayıcı tabanlı bir arcade-drift aksiyon oyunudur.

### Referans Video Mekanik Çözümlemesi (Temel Oynanış DNA'sı):
* **Kamera ve Perspektif:** Klasik düz 90 derece kuşbakışı yerine, hafif eğimli (örneğin 55°-65° açılı) dinamik takip kamerası. Hızlandıkça kamera hafifçe uzaklaşır (FOV artışı), keskin driftlerde aksiyonun merkezine odaklanır.
* **Drift & Çekiş Fiziği (Arcade-Sim Dengesi):** Araçlar ray üzerinde gidiyormuş gibi değil, arka tekerleklerin kaydığı (oversteer), ağırlık transferinin hissedildiği, kontradireksiyon (counter-steer) ile uzun yanlamalar yapılabilen tatmin edici bir fizik motoruna sahip olmalıdır. Lastik izleri (skidmarks) asfaltta kalıcı iz bırakmalı, drift sırasında yoğun beyaz/mavi duman ve kıvılcım partikülleri çıkmalıdır.
* **Kıstırma ve "Busted" (Yakalanma) Mekaniği:** Polis araçları oyuncuyu sadece arkadan kovalamaz; önünü keser, yanlardan sıkıştırır (PIT manevrası) ve duvar kenarlarına hapseder. Oyuncunun hızı sıfıra yaklaştığında ve etrafı polislerle sarıldığında dairesel/bar şeklinde bir **"YAKALANIYORSUN" (BUSTED)** sayacı dolar. Oyuncu bu süre dolmadan nitro basıp veya manevra yapıp sıyrılabilirse kovalamaca devam eder.
* **Ekran Kenarı Tehdit Göstergeleri (Off-Screen Indicators):** Kadraj dışından hızla yaklaşan polis araçları ve kurulan barikatlar, ekranın kenarlarında beliren kırmızı-mavi yanıp sönen üçgen ikonlarla oyuncuya önceden bildirilir.
* **Atmosfer ve Işıklandırma:** Gece/alacakaranlık teması. Oyuncu aracının güçlü far konisi (volumetric headlight cone) önündeki yolu ve engelleri aydınlatırken, polis araçlarının kırmızı-mavi çakar ışıkları (siren light blooms) binaların duvarlarına, ıslak asfalta ve kar tanelerine/yağmur damlalarına dramatik yansımalar düşürür.

---

## 2. GÖRSEL STİL VE TEKNİK MİMARİ (THREE.JS / PIXAR-ESİNTİLİ 3D)
* **Motor & Teknoloji:** Three.js (WebGL2), Cannon-es veya Rapier2D/3D (özelleştirilmiş arcade araç fiziği için), Post-Processing (UnrealBloomPass, SSAO, SMAA).
* **Sanat Yönetimi (Pixar / Toy-Like Stylized PBR):**
  * Piksel grafik yerine; yumuşatılmış köşelere (beveled edges), abartılı ama sevimli araç oranlarına (hafif basık tavan, geniş çamurluklar, belirgin far ve panjur detayları), zengin yüzey dokularına (ıslak asfalt yansımaları, taş kaldırımlar, eskitilmiş apartman cepheleri) sahip **stilize 3D modeller**.
  * **Işıklandırma:** Gece atmosferinde sıcak sarı sokak lambaları (Sodium-vapor turuncusu), neon dükkan tabelaları (Nöbetçi Eczane, Tekel, Börekçi, Oto Yıkama) ve soğuk ay ışığı kontrastı.
  * **Hava Durumu & Partiküller:** Seçilebilir veya dinamik hava durumu: *Ankara Ayazı (Hafif kar yağışı ve yer yer buzlanma)* veya *İstanbul Yağmuru (Islak parlak asfalt, su birikintileri ve yağmur damlaları)*.

---

## 3. TEMA, HARİTALAR VE ARAÇLAR

### A. Oyuncu Araçları (Modifiyeli Efsane Tofaş Serisi)
1. **Şahin S (Klasik Beyaz - "Beyaz Melek"):** Dengeli hızlanma, kolay drift kontrolü, başlangıç aracı.
2. **Doğan SLX (Bordo / Şampanya - "Makas Ustası"):** Daha yüksek son hız, ağır gövde sayesinde polis araçlarını yana itebilme (Ramming) gücü.
3. **Serçe (Fıstık Yeşili / Turuncu - "Cep Herkülü"):** Çok dar dönüş yarıçapı, ara sokaklara ve engellerin arasına en kolay sızan çevik yapı.
4. **Kartal (Modifiyeli Air Süspansiyonlu - "Ağır Abi"):** Geniş bagaj hacmi sayesinde sürpriz kutulardan çift özellik alma avantajı, yüksek dayanıklılık.

### B. Polis Güçleri (Zorluk Kademesine Göre Artan Yapay Zeka)
1. **Seviye 1 - Klasik Beyaz-Mavi Şahin Polis Ekibi:** Eski tip tepe lambalı, siren sesi klasik "dii-duu" tonunda, standart takip yapay zekasına sahip ekip otoları.
2. **Seviye 2 - Yunus / Trafik Önleme Ekipleri:** Daha hızlı, oyuncunun önüne kırıp hız kesmeye çalışan agresif devriyeler.
3. **Seviye 3 - Asayiş Barikat ve Sivil Ekipler:** Kavşakları kapatan, kapan (spike strip) kuran ve akıllı kuşatma (flanking) taktiği uygulayan birimler.

### C. Haritalar ve Otantik Şehir Mimarisi
1. **İstanbul - Tarihi Yarımada & Sahil Hattı:**
   * Arnavut kaldırımlı dar yokuşlar, Galata/Karaköy tarzı bitişik nizam binalar, tramvay rayları (üzerinde kayma riski!), simitçi arabaları, çay bahçesi tabureleri, boğaz kenarı bariyerleri.
2. **Ankara - Kızılay, Tunalı & Dikmen Yokuşları:**
   * Geniş bulvarlar ve aniden daralan mahalle araları, keskin yokuş aşağı inişler (yüksek hız ve uzun drift imkanı), alt geçitler, dolmuş durakları, gece açık aspava/dönerci dükkanları önündeki ışıklandırmalar.

---

## 4. ÇİFT TARAFLI SOKAK SÜRPRİZLERİ (DİNAMİK ÇEVRE ETKİLEŞİMLERİ)
Oyun alanındaki sürprizler sadece oyuncuya avantaj sağlamaz; hem oyuncunun hem de polisin lehine veya aleyhine çalışabilen kaotik ve zekice tasarlanmış fiziksel etkileşimlerdir:

### Oyuncunun Lehine / Polisin Aleyhine Sürprizler:
* **İnşaat Kum Yığını / Moloz Rampası:** Üzerinden geçen aracı havalandırır; arkadaki polisler rampaya ters açıyla girerse takla atıp birbirine çarpar.
* **Su Birikintisi / Yağ Döküntüsü (Sanayi Çıkışı):** Oyuncu doğru açıyla girerse ekstra uzun ve hızlı drift (Nitro dolumu) kazanır; ancak kontrolsüz giren polis araçları spin atarak savrulur.
* **Dar Sokak Pazarı / Plastik Dubalar & Kasalar:** Oyuncu aralarından sıyrılıp arkadaki kasaları devirdiğinde, peşindeki polislerin görüşü kapanır ve yavaşlarlar.
* **Kısa Süreli "Egzoz Patlatma / Ses Sistemi (Bass Boost)" Güçlendirmesi:** Etrafındaki polis araçlarını şok dalgasıyla 2-3 metre geri iter, sıkışma anında hayat kurtarır.

### Oyuncunun Aleyhine / Polisin Lehine Sürprizler:
* **Gece Yarısı Belediyenin Yol Çalışması (Kazılmış Çukur & Bariyerler):** Aniden daralan şeritler oyuncunun hızını keser ve polislerin yetişmesine fırsat tanır.
* **Ters Yönden Gelen Gece Dolmuşu / Çöp Kamyonu:** Kavşaklarda aniden beliren sivil trafik engelleri; oyuncu çarpmamak için manevra yaparken polisin tuzağına düşebilir.
* **Buzlanma / Tramvay Rayı Kayması:** Frene aniden basıldığında aracın beklenenden fazla kayıp duvara sürtmesine (kıvılcım ve yavaşlama) neden olur.
* **Polis Kapanı (Çivili Tuzak):** Belirli kavşaklara kurulan kapanlar, üzerinden geçilirse 5 saniye boyunca lastiklerin patlamasına ve aracın sağa-sola çekmesine yol açar (Tamir kiti alınana kadar zorlu sürüş).

---

## 5. ZEKİCE KALİBRE EDİLMİŞ ZORLUK VE YAPAY ZEKA DENGESİ ("YAKALANMASI ZOR AMA MÜMKÜN")
Oyunun en kritik başarısı, oyuncuya **"imkansız" hissettirmeden sürekli ter döktürmesidir:**
* **Elastik Yapay Zeka (Rubber-Banding):** Oyuncu çok uzaklaşırsa polisler kestirme sokaklardan çıkarak gerilimi canlı tutar; oyuncu kaza yapıp yavaşladığında ise polisler son anda ufak fren/viraj hataları yaparak oyuncuya kaçış penceresi (0.8 - 1.2 saniyelik altın fırsat) bırakır.
* **Kademeli Yakalanma Sayacı:** Tek bir dokunuşla oyun bitmez. Aracın hasar barı değil, **Kuşatma (Pin-Down) Sayacı** vardır. Aracın hızı `15 km/s` altına düştüğünde ve en az 1 polis aracı `3 metre` yakınındaysa sayaç `2.5 saniyede` dolar. Oyuncu bu sürede direksiyonu kırıp patinajla kurtulursa sayaç hızla sıfırlanır.
* **Risk-Ödül Drift Ekonomisi:** Polislere ne kadar yakın (kıl payı / Near Miss) drift yapılırsa **Nitro (NOS)** ve **Puan Çarpanı** o kadar hızlı dolar. Güvenli ama yavaş oynamak polislerin etrafınızı sarmasını kolaylaştırır; cesur ve agresif oynamak ise sizi kurtarır.

---

## 6. EKSİKSİZ OYUN MENÜSÜ VE KULLANICI ARAYÜZÜ (UI / UX) TASARIMI

### A. Ana Menü (Canlı 3D Arka Plan Sahnesi)
Arka planda seçili Tofaş modeli gece vakti bir benzinlik/sanayi önünde rölantide çalışır, egzozundan hafif duman çıkar, farları yanıp söner ve uzaktan polis sirenleri duyulur.
* **[ OYNA ]** (Hızlı Başlangıç - Son seçilen şehir ve araçla doğrudan aksiyona girer)
* **[ GARAJ & MODİFİYE ]**
  * *Araç Seçimi:* Şahin S, Doğan SLX, Serçe, Kartal (Hız, Drift, Sağlamlık, Çeviklik barları).
  * *Görsel Modifiye:* Renk paleti (Beyaz, Bordo, Fıstık Yeşili, Gece Mavisi, Taksi Sarısı), Jant çeşitleri (CMS 40, Mangels, BBS), Cam filmi koyuluğu, Ön panjur ve tampon eki, Arka cam yazısı seçimi (*"Babam Sağolsun"*, *"Tek Rakibim THY"*, *"Hatalıysam Ara"*, *"Ankara Rüzgarı"*).
  * *Performans Yükseltmeleri (Oyun içi kazanılan puanlarla):* Turbo/NOS Kapasitesi, Kilitli Diferansiyel (Daha iyi drift açısı), Güçlendirilmiş Tampon (Polisleri itme gücü), Patlamaya Dayanıklı Lastik.
* **[ ŞEHİR & MOD SEÇİMİ ]**
  * *Haritalar:* İstanbul (Tarihi Yarımada) / Ankara (Kızılay & Dikmen).
  * *Hava Durumu:* Açık Gece / Yağmurlu Islak Asfalt / Karlı Ayaz.
  * *Oyun Modları:*
    1. **Sonsuz Kaçış (Endless Chase):** En uzun süre ve en yüksek skoru yapma modu.
    2. **Zaman Karşı Teslimat (Paket Servis):** Süre bitmeden haritadaki belirli noktalara uğrayıp izini kaybettirme modu.
* **[ AYARLAR ]**
  * *Grafik Kalitesi:* Düşük / Orta / Yüksek (Pixar-PBR Gölgeler, Bloom ve Islak Zemin Yansımaları aç/kapa).
  * *Kontrol Şeması:* Klavye (WASD / Yön Tuşları + Space: El Freni + Shift: NOS) veya Dokunmatik/Gamepad desteği, Direksiyon Hassasiyet Ayarı.
  * *Ses Ayarları:* Motor & Egzoz Sesi, Polis Sireni, Arabesk/Synthwave Gece Radyosu Ses Seviyesi.

### B. Oyun İçi Arayüz (HUD - Minimalist ve Temiz)
* **Sol Üst:** Anlık Skor, Drift Çarpanı (`x2`, `x4`, `x8`) ve Kaçış Süresi (`02:45`).
* **Sağ Üst:** Aranma Seviyesi (1'den 5'e kadar yanıp sönen polis çakar ikonları) ve Duraklatma (`ESC`) butonu.
* **Alt Orta:** Kavisli, şeffaf **NOS (Nitro) Barı** ve anlık hız göstergesi.
* **Araç Üzeri Dinamik Göstergeler:** Yakalanma anında aracın etrafında dolan kırmızı-mavi uyarı halkası; ekran kenarlarında yaklaşan polis yön okları.
* **Oyun Sonu (Busted) Ekranı:** Yakalanma anının yavaş çekim (slow-motion) donmuş karesi, toplam kaçış süresi, devrilen polis sayısı, en uzun drift skoru, kazanılan para ve tek tuşla **[ TEKRAR DENE ]** butonu.

---

## 7. GELİŞTİRİCİ İÇİN TEKNİK UYGULAMA TALİMATLARI (THREE.JS CODE PROMPT)
> *"Yukarıdaki tüm tasarım kurallarına sadık kalarak; tek bir modüler yapıda çalışan, harici ağır dosya bağımlılıkları olmadan prosedürel 3D geometriler (RoundedBoxGeometry, ExtrudeGeometry, CylinderGeometry) ile Pixar-stilize Tofaş ve Polis araçlarını oluşturan, PBR materyaller, dinamik nokta ve spot ışıklar (farlar ve çakarlar), parçacık sistemleri (lastik dumanı, kıvılcım, kar/yağmur), lastik izi (decal/ribbon) sistemi, akıllı polis kuşatma yapay zekası, sokak sürprizleri ve eksiksiz HTML/CSS arayüz menülerini içeren tam çalışır durumdaki Three.js oyun kodunu oluştur."*
