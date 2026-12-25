# MEGA GAME DESIGN & DEVELOPMENT PROMPT (v2): "ŞAHİN DRIFT: MOBİL SOKAK KOVALAMACASI"
**Platform:** Android (APK / WebView / Capacitor / Three.js WebGL2)
**Kontrol Odağı:** Ultra-Hassas Parmak Kaydırma (Relative Touch-Drag / Floating Virtual Steering)
**Harita Mimarisi:** Google Maps / OpenStreetMap Gerçek Yol Ağı & Pixar-Stilize 3D Dönüşüm Motoru

---

## 1. ANDROID DOKUNMATİK KONTROL MİMARİSİ (ULTRA-HASSAS PARMAK YÖNLENDİRME)
Mobil cihazlarda (özellikle tek elle veya başparmakla oynanırken) standart sabit sanal direksiyonlar yerine, ekrana dokunulan herhangi bir noktayı referans alan **Dinamik Göreceli Sürükleme (Floating Relative Touch-Drag / Virtual Joystick)** sistemi uygulanmalıdır:

### A. Temel Dokunmatik Fizik ve Hareket Mantığı
* **Otomatik Gaz (Auto-Accelerate):** Araç varsayılan olarak ileri doğru hızlanır; oyuncunun aynı anda hem gaz tuşuna basıp hem yön vermesine gerek yoktur.
* **Ekrana İlk Dokunuş (TouchStart - Referans Noktası Belirleme):**
  * Oyuncu ekranın alt/orta yarısında herhangi bir yere parmağını koyduğu an (`touchstart`), o piksel koordinatı `(anchorX, anchorY)` olarak kilitlenir.
* **Parmağı Hafif Sağa / Sola / Aşağı Sürükleme (TouchMove - Vektör Hesaplama):**
  * **Hafif Sağa / Sola Sürükleme (`deltaX`):** Parmağın ilk dokunulan noktadan sağa veya sola kaydırılma mesafesi doğrudan direksiyon açısına (`steerAngle`) dönüşür.
    * *Ölü Bölge (Deadzone):* `4px` (Parmağın doğal titremesini filtreler, aracın düz yolda yalpalamasını önler).
    * *Maksimum Dönüş Eşiği (Max Steer Radius):* `45px - 60px` (Parmağı ekranda boydan boya sürüklemeye gerek kalmadan, sadece **1-1.5 cm'lik** hafif bir parmak hareketiyle tam kilit direksiyon ve keskin drift yapılabilir).
    * *Doğrusal Olmayan Hassasiyet Eğrisi (Non-Linear Response Curve):* `steerInput = sign(deltaX) * Math.pow(Math.min(Math.abs(deltaX) / maxRadius, 1), 1.35)` — Küçük parmak hareketlerinde milimetrik şerit değiştirme, biraz daha fazla kaydırmada agresif drift açısı sağlar.
  * **Parmağı Hafif Aşağı Sürükleme (`deltaY > 18px` - Akıllı El Freni & Keskin U-Dönüşü):**
    * Oyuncu parmağını hafifçe aşağı doğru çektiğinde (`deltaY`), araç otomatik olarak **El Freni (Handbrake Drift)** moduna geçer; arka tekerlekler kilitlenir ve araç ağırlık merkeziyle dar sokak kavşaklarında 90° veya 180° keskin dönüş yapar.
  * **Parmağı Yukarı İtme (`deltaY < -25px` veya Çift Dokunuş / İkinci Parmak):**
    * **NOS (Nitro) Ateşlemesi** tetiklenir.
* **Parmağı Ekrandan Kaldırma (`touchEnd`):**
  * Direksiyon açısı yaylı bir amortisör gibi (`lerp` hızı `0.18`) yumuşakça merkeze (`0`) döner ve araç kendini toplar.
* **Görsel Geri Bildirim (Subtle Touch Gizmo):**
  * Parmağın dokunduğu yerde sadece oyuncunun görebileceği, ekranı kapatmayan **%20 opaklıkta minimal bir ışık halkası ve yön yayı** belirir; böylece parmağın merkezden ne kadar saptığı sezgisel olarak hissedilir.

### B. Android Performans ve Ekran Optimizasyonu
* `touch-action: none;` ve `user-select: none;` CSS kuralları ile Android tarayıcı/WebView kaydırma ve yakınlaştırma jestleri tamamen devre dışı bırakılır.
* **60 FPS Sabit Kare Hızı & Dinamik Çözünürlük Ölçekleme (DPR Clamping):** `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))` ile orta segment Android cihazlarda dahi ısınma ve takılma olmadan akıcı dokunmatik tepki süresi (`< 16ms` input latency) garanti edilir.
* **Dokunsal Titreşim (Haptic Feedback - `navigator.vibrate`):** Polise sürtünme anında `15ms`, kaldırıma çarpma anında `30ms`, NOS patlamasında `20ms` mikro titreşimler verilir.

---

## 2. GERÇEK ANKARA & İSTANBUL SOKAK HARİTASI ENTEGRASYONU (GOOGLE MAPS / GERÇEK YOL VERİSİ MİMARİSİ)
Oyundaki yolların gerçek Ankara ve İstanbul sokak dokusuna, kavşak geometrisine ve mahalle isimlerine birebir benzemesi için **Hibrit Harita Üretim Hattı (Real-World GIS-to-3D Procedural Pipeline)** kullanılır:

### A. Gerçek Koordinat ve Yol Geometrisi Çekimi
1. **Gerçek Harita Bölgeleri (Koordinat Merkezleri):**
   * **Ankara Paketi:**
     * *Kızılay – Karanfil – Konur – Yüksel – Tunalı Hilmi – Esat Dörtyol* hattı (Dik kesişen bulvarlar, tek yönlü ara sokaklar, yokuş aşağı Esat/Dikmen bağlantıları ve alt geçitler).
     * *Ulus – Kale – Bentderesi* hattı (Dar, kıvrımlı tarihi sokaklar ve ani meydan çıkışları).
   * **İstanbul Paketi:**
     * *Karaköy – Galata – İstiklal Arka Sokakları – Tarlabaşı Bulvarı* (Eğimli dar taş sokaklar, keskin virajlar ve sahil yolu bağlantısı).
     * *Kadıköy – Moda – Bahariye – Rıhtım* (Tramvay hattı güzergahı, dar çarşı araları ve sahil virajları).
2. **Google Maps Platform / Vector Tile & Overpass GIS Entegrasyonu:**
   * **Yöntem 1 (Canlı / Dinamik Veri Çekimi):** Google Maps JavaScript API (`Maps Vector / Roads API`) veya açık kaynak **OSM Overpass API** üzerinden seçilen gerçek koordinatların (`lat, lng`) yol poligonları (`highway=primary, secondary, residential`), kavşak açıları, tek yön/çift yön bilgileri ve bina taban alanları (`building footprints`) JSON olarak çekilir.
   * **Yöntem 2 (Çevrimdışı / Hızlı Android APK Paketi İçin Önceden İşlenmiş GeoJSON):** İnternet bağlantısı olmasa bile Android APK içinde anında yüklenmesi için gerçek Ankara ve İstanbul harita kesitleri `ankara_kizilay_tunali.geojson` ve `istanbul_karakoy_kadikoy.geojson` olarak gömülür.
3. **Gerçek Sokak İsimleri ve Tabela Sistemi:**
   * Haritadaki kavşaklarda gerçek sokak tabelaları (örneğin Ankara için mavi-beyaz *"Tunalı Hilmi Cad."*, *"Bestekar Sok."*, *"Atatürk Bulvarı"*; İstanbul için kırmızı-beyaz *"Kemankeş Cad."*, *"Moda Cad."*, *"Galata Kulesi Sok."*) prosedürel olarak 3D direklere yerleştirilir.

### B. Harita Verisinin Pixar-Stilize 3D Dünyaya Dönüştürülmesi
* **Yol Ağları (Road Mesh Generator):** GeoJSON/Google Maps çizgileri (`LineString`), şerit genişliklerine göre otomatik olarak kavisli asfalt şeritlerine, sarı/beyaz yol çizgilerine, yaya geçitlerine ve yükseltilmiş taş kaldırımlara dönüştürülür.
* **Bina Taban Alanları (Extruded Stylized Buildings):** Haritadaki gerçek bina poligonları (`building footprint`), Pixar stiline uygun şekilde hafif yuvarlatılmış köşelerle yükseltilir; cephelerine Türk apartman mimarisine özgü balkonlar, tenteler, zemin kat dükkan vitrinleri (Aspava, Nöbetçi Eczane, Tekel, Börekçi, Oto Lastikçi) giydirilir.
* **Mini-Harita (Google Maps Tarzı Gece Navigasyon Radarı):**
  * Ekranın sağ üst veya sol alt köşesinde, koyu lacivert-siyah gece temalı **Google Maps Navigasyon Görünümlü Dairesel Radar** yer alır. Oyuncunun konumu beyaz ok ile, yaklaşan polis araçları yanıp sönen kırmızı-mavi noktalarla, sokak sürprizleri ve kaçış noktaları ise canlı ikonlarla gösterilir.

---

## 3. HASSASİYET & KONTROL KALİBRASYON MENÜSÜ (OYUNCUYA ÖZEL İNCE AYAR)
Her oyuncunun telefon ekran boyutu ve başparmak hızı farklı olduğu için Ayarlar menüsüne özel bir **"Dokunmatik Kalibrasyon Test Alanı"** eklenir:
* **Direksiyon Hassasiyeti Kaydırıcısı (`0.5x` - `2.0x`):** Parmağı ne kadar az hareket ettirince aracın tepki vereceğini ayarlar.
* **Drift / Aşağı Çekme Eşiği:** El freni için parmağı aşağı çekme mesafesini (`Kısa / Orta / Uzun`) belirler.
* **Kontrol Modu Seçeneği:**
  1. *Tek Parmak Akıllı Sürükleme (Önerilen - Sağ/Sol Dönüş + Aşağı Çekme El Freni + Yukarı İtme NOS)*
  2. *Hibrit Mod (Sol Başparmak: Hassas Sürükleme Yönlendirme / Sağ Başparmak: El Freni & NOS Butonları)*
* **Canlı Test Şeridi:** Ayarlar ekranının arka planında araç otomatik ilerlerken oyuncu parmağını kaydırarak hassasiyeti anında test edebilir.

---

## 4. GELİŞTİRİCİ İÇİN ANDROID + THREE.JS KOD ÜRETİM KOMUTU (PROMPT)
> *"Önceki ana tasarım belgesindeki Pixar-stilize 3D görsel kaliteyi, Tofaş araç çeşitlerini, çift taraflı sokak sürprizlerini ve elastik polis yapay zekasını koruyarak; bu ek spesifikasyondaki **Floating Relative Touch-Drag (ekrana dokunulan noktadan hafif sağ/sol/aşağı parmak hareketiyle çalışan ultra-hassas Android dokunmatik kontrol sistemini)**, **60 FPS mobil optimizasyonunu**, **Google Maps gece navigasyonu tarzı mini-radarı** ve **Ankara (Kızılay/Tunalı) ile İstanbul (Karaköy/Kadıköy) gerçek sokak geometrilerini/tabelalarını simüle eden GeoJSON/prosedürel yol motorunu** içeren, hem mobil tarayıcıda hem de Android WebView/Capacitor APK içerisinde kusursuz çalışan tek parça modüler Three.js oyun kodunu oluştur."*
