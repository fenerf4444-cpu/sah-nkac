# ŞAHİN DRIFT v5 — REFERANS OYUN ANALİZİ + GERÇEKÇİ FİZİK / MOTOR / HARİTA UYUMU MEGA PROMPT

> **Kapsam:** Yüklenen oynanış videosu (21,4 sn, 884×1920, 60 fps, dikey mobil kayıt) kare kare incelendi. Bu belge (1) videoda **gözlenenleri**, (2) bunlardan **çıkarılan mekanikleri**, (3) oyunu daha gerçekçi ve daha yüksek kaliteli yapacak **kesin fizik/motor/görsel/harita şartnamesini** içerir.
>
> **Etiket sistemi (dürüstlük kuralı):**
> - **[GÖZLEM]** = videoda doğrudan görüldü.
> - **[ÇIKARIM]** = gözlemden mantıksal olarak çıkarıldı, kesin değil; ölçümle doğrulanmalı.
> - **[ÖNERİ]** = bu şartnamenin tasarım kararı (videoda olması gerekmez).
> - Piksel oranlarından yapılan tüm metre/hız tahminleri **±%25 hata payı** taşır; "ayar paneli" ile kalibre edilmelidir (§12).

---

## 1. REFERANS VİDEO ANALİZİ

### 1.1 Teknik künye [GÖZLEM]
| Öğe | Değer |
|---|---|
| Görüntü | 884×1920 (≈ 9:19,5 dikey), 60 fps, 21,4 sn, AAC ses |
| Tür | Üstten bakışlı (top-down) arcade **kış gecesi polis kaçışı + drift** |
| Grafik dili | **Piksel-art** + CRT/LCD ızgara (scanline) kaplaması, hafif film greni, kenar karartması |
| Piksel boyutu | Ekranda ≈ **4×4 px** bloklar [ÇIKARIM: mantıksal çözünürlük ≈ 221×480, tam sayı ölçekle ×4] |
| Zaman göstergesi | Üstte büyük piksel fontlu sayaç **0:48 → 1:08** (artıyor = **hayatta kalma süresi**) |

### 1.2 Kamera [GÖZLEM + ÇIKARIM]
- Dünya **kuzey-yukarı sabit**: binalar hiçbir karede dönmüyor; **kamera aracın yönüyle dönmüyor**, yalnızca kayıyor.
- Araç ekranın tam ortasında değil: **sürüş yönüne doğru önde boşluk bırakıyor** (far konisi ve yol önde görünür). [ÇIKARIM: yön-kestirimli (look-ahead) takip kamerası]
- Görünen dünya alanı [ÇIKARIM]: araç ≈ 45–50 px boyunda (yarı çözünürlükte), araç boyu 4,2 m varsayımıyla **≈ 50 m (yatay) × 105 m (dikey)**; yani oyuncu yaklaşık **1,5–2 sn sonrasını** görebiliyor.
- Kamera yumuşatması sert drift dönüşlerinde bile akıcı; sarsıntı yalnızca darbe anlarında bekleniyor.

### 1.3 Kontroller [GÖZLEM]
- Alt kısımda **3 buton**: sol ok, sağ ok (sol altta yan yana), **GAS** (sağ altta, altın halkalı, büyük).
- Basılı butonlar **turuncu dolgu** ile aydınlanıyor (ör. 0:52 karede sol ok, 1:01 karede sağ ok turuncu; 1:01'de GAS gri = gaz bırakılmış, araç yine de kayarak ilerliyor).
- Direksiyon **dijital (sol/sağ)**; araç döner-kayar, **gaz oyuncudan** (otomatik gaz değil). Gaz bırakılınca araç savrulmaya/yavaşlamaya devam ediyor.
- Ekran düzeni (video oranlarından) [ÇIKARIM]: ok butonları çap ≈ **%20 genişlik**, GAS ≈ **%27 genişlik**, alt boşluk ≈ **%6 yükseklik**, butonlar yarı saydam, parmak altında kalmayacak şekilde alt köşelerde.

### 1.4 HUD [GÖZLEM]
- **Sol üst:** radyo hapı "**94.9**" + sinyal çubuğu simgesi (altın çerçeveli, yuvarlak köşeli) → in-game FM radyo istasyonu.
- **Sağ üst:** yuvarlak **duraklat** butonu.
- **Üst orta:** büyük süre sayacı; hemen altında **5–7 küçük polis arabası simgesi** sırası (0:48'de 5, 0:59'da 6, 1:02'de 7) [ÇIKARIM: aktif takipçi sayısı / ısı kademesi; zamanla artıyor].
- **Orta üst (geçici metinler):** `DRIFT ×2` (**camgöbeği**), `DRIFT ×3` (**turuncu**), `DRIFT ×4` (**sarı**) → çarpan arttıkça renk ısınıyor; `BIG AIR +80`; `AIR DRIFT! +50 XP`.
- **Ekran kenarı tehdit okları:** kenarlarda küçük **kırmızı ve mavi üçgenler** (birden çok; polis/ekip yönü).

### 1.5 Oyun döngüsü ve puanlama [GÖZLEM + ÇIKARIM]
- **Sonsuz kaçış:** süre artar, polis sayısı artar, oyuncu drift ile puan/XP toplar.
- **Drift çarpanı** ardışık drift süresine/derecesine göre ×2→×3→×4 kademeli yükseliyor (renk değişimiyle).
- **Hava mekanikleri:** `BIG AIR +80` (büyük sıçrama) ve `AIR DRIFT +50 XP` (havadayken/iniş anında kayma) → **rampa/sıçrama** ve havada yaw dönüşü ödüllendiriliyor.
- **Ödül dili:** kısa, büyük, renkli metin + XP; yakalanma (busted) kareleri videoda yok.

### 1.6 Fizik gözlemleri [GÖZLEM + ÇIKARIM]
- Araç **çok büyük kayma açılarına (≈ 45°–90°)** çıkıp kontrollü kalabiliyor; iz eğrisi ≈ **3–4 araç boyu** yarıçaplı yaylar çiziyor (kar zemini).
- **Yaw dönüşü hızlı**, ama dönüşün ardından araç **ileri doğru toparlanıyor** (karşı direksiyon/kendini hizalama yardımı hissi).
- Araç hızı orta düzey [ÇIKARIM: 12–22 m/s ≈ 45–80 km/s]; şehir blokları arasında köşe dönüşü drift ile yapılıyor.
- Polis arabaları aynı sahada **kayarak** (savrularak) takip ediyor; çarpışmalarda dönüyorlar.
- Ağır, kontrolsüz sürtünme yok: **kar zemin düşük tutuş** → drift "doğal"; fakat gaz kesilince kayma devam ediyor (atalet korunuyor).

### 1.7 Görsel gözlemleri [GÖZLEM]
- **Aydınlatma:** Çok koyu mavi-mor ortam; **sokak lambaları** sıcak (#ffd08a civarı) yuvarlak **ışık havuzları** (≈ 9–11 m yarıçaplı, katkılı/additive); **far konisi** beyaz, yumuşak kenarlı, uzun (≈ 14–18 m), araçla birlikte dönüyor; polis aracının çevresinde **kırmızı-mavi sirenin pembe/mavi parıltısı** karı boyuyor.
- **Kar:** iki-üç katmanlı yağış parçacıkları (parallax: büyük yavaş + küçük hızlı); zemin mavi-gri, hafif gürültülü doku.
- **İzler:** Zeminde **kalıcı lastik izleri** (koyu kıvrımlı çizgiler; eski izler onlarca saniye görünür kalıyor); sürüş sırasında arkada **turuncu-kırmızı parlayan bir "ısı şeridi"** ve çevresinde **beyaz-mavi kar püskürmesi** parçacıkları.
- **Binalar:** Koyu lacivert çatılar; **güney cephesinde ışıklı pencere sıraları** (üstten bakışta cephenin kenarı görünüyor → 2,5D / hafif eğik üst görünüm hissi). Çatı üzerinde küçük detaylar (havalandırma, çizgi).
- **Sahne objeleri:** turuncu **trafik konileri** (hat/öbek hâlinde), **sarı-siyah bariyerler**, yeşil **çalı/çit parçaları** (patlayınca yeşil parçacık dağılıyor), **Noel ağacı**, park hâlinde **sarı iş makineleri**, düzensiz koyu **leke bölgeleri** (kara buz / su birikintisi benzeri; [ÇIKARIM: tutuşu azaltan alan]).
- **Polis aracı:** mavi gövde, tepe çakarı; arkada yakın takip ederken **ışık parıltısı** kadrajı renklendiriyor.
- **Araç oyuncu:** kırmızı (bazı karelerde beyaz tepeli), sprite hafif eğik üst görünüm.

### 1.8 Ses gözlemleri [GÖZLEM — spektrum analizi]
- Yüksek frekans payı yüksek (**%32–38, >2 kHz**) → lastik/kar gıcırtısı, çıtırtı, rüzgâr/kar fısıltısı baskın.
- Düşük bölgede tekrar eden vurgular **≈ 82, 124, 165 Hz** (E2–B2–E3 civarı) → **E minör bas hattı / radyo müziği** [ÇIKARIM].
- Ses seviyesi (RMS) drift yoğunluğuna göre 1700–2800 arasında salınıyor; müzik sürekli, efektler üstüne biniyor.

### 1.9 Harita gözlemleri ve oyuna uyum [GÖZLEM + ÇIKARIM]
- **Yollar çok geniş** (araç genişliğinin ≈ **5–6 katı**, ≈ 20–25 m): drift yayları için gerçek alan var; duvara sürtmeden uzun kayma mümkün.
- **Bloklar dikdörtgen**, ≈ 16 m genişlik × 30–40 m uzunluk; blok araları ve geniş kavşaklar/meydanlar "drift sahası" işlevi görüyor.
- **Işık yerleşimi = yol bulma ipucu:** lambalar yol kenarında ≈ 18–22 m aralıkla; oyuncu ışık havuzlarından yolun nerede olduğunu okuyor.
- **Engeller sınırlı ve okunur:** koni hatları yol kenarını/şeridi çiziyor, bariyerler "kapalı" yol bildiriyor, çalılar "yumuşak" engel (yıkılabiliyor).
- **Tehdit okları** kadraj dışı polisi bildirdiği için **kısa görüş alanı** sorun olmuyor.
- **Sonuç:** harita = **geniş kavşak ızgarası + drift meydanları + okunur engel katmanı**. Fizik (kar tutuşu) ve harita (yol genişliği) birbirine göre ayarlanmış; biri değişirse diğeri de değişmeli (§6'daki **uyum denklemleri**).

### 1.10 Referans oyun × bizim v4 oyunu — fark tablosu
| Konu | Referans (videoda) | v4'te sorun | v5 kararı |
|---|---|---|---|
| Kamera | Sabit yönlü, yön-kestirimli, geniş alan | Arkadan dönen kamera, dar görüş | §7.1: Üstten, kuzey-yukarı veya yumuşak dönen; look-ahead |
| Kontrol | Sol/sağ/GAS net düğmeler | Sürükle-kaydır; gaz otomatik | §10: İki mod; varsayılan 3 düğme + geri/fren |
| Fizik | Büyük kayma açısı, hâlâ kontrollü | Basit vektör kayması, duvarlar hızı öldürüyor | §3: lastik modeli + drift asistanı |
| Zemin | Kar/buz tutuş farkı, kalıcı izler | Düz asfalt | §3.7, §7.5 |
| Polis | Kayarak, kuşatarak, çok sayıda | Az, uzak, yüzeysel | §5 |
| Işık | 2B ışık havuzları, far konisi bina tarafından kesilir | Tek spot ışık | §7.3 |
| Ödül | Drift çarpanı + hava + XP metinleri | Basit skor | §9 |
| Harita | Geniş yol, okunur engeller | Dar, dubalarla dolu | §6 |

---

## 2. MOTOR MİMARİSİ (YÜKSEK KALİTE İÇİN ÇEKİRDEK KURALLAR)

### 2.1 Sabit zaman adımlı simülasyon (zorunlu)
- **Fizik: 120 Hz sabit adım** (`dt = 1/120`). Render ayrı çalışır (60/90/120 Hz) ve **iki fizik durumu arasında interpolasyon** yapar (`alpha = accumulator/dt`).
- `accumulator` üst sınırı 0,1 sn (spiral of death engeli); aşılırsa simülasyon yavaşlar, takılmaz.
- **Determinizm:** tek `seed`li PRNG (mulberry32); fizikte `Math.random` yasak. Aynı girdi akışı = aynı sonuç → **replay, hayalet (ghost), hata ayıklama** mümkün.
- Girdi **tick'e damgalı** kuyruğa yazılır; simülasyon girdiyi her tick'te tüketir (render hızından bağımsız).

### 2.2 Mimari (ECS benzeri, modüler)
```
/engine   clock.ts  input.ts  rng.ts  ecs.ts  events.ts
/sim      vehicle/  (tire.ts engine.ts drivetrain.ts chassis.ts drift.ts)
          collision/ (sdf.ts shapes.ts solver.ts props.ts)
          ai/       (police.ts pathing.ts director.ts)
          world/    (roadgraph.ts surfaces.ts chunks.ts props.ts hazards.ts)
          game/     (scoring.ts missions.ts heat.ts economy.ts)
/render   pipeline.ts (lowres RT, lightmap, post) sprites.ts particles.ts trails.ts hud.ts
/audio    engine_synth.ts tire.ts radio.ts spatial.ts
/tools    tuning_panel.ts telemetry.ts replay.ts botrunner.ts
```
- **Sim ile render ayrı:** `sim` hiçbir DOM/GL bilmez; yalnızca durum üretir. Test edilebilir (Node ile başsız çalışır).

### 2.3 Durum makinesi
`BOOT → MENU → GARAGE → LOADING(chunks) → COUNTDOWN → RUN → (PAUSE) → BUSTED/WRECKED → RESULTS → MENU`.
- `RUN` içinde alt durumlar: `NORMAL`, `AIRBORNE`, `SPUN_OUT`, `PINNED`, `NITRO`, `FLAT_TIRE`.

### 2.4 Performans hedefi
- **60 fps** orta segment Android; **sim ≤ 2,0 ms/kare**, render ≤ 9 ms/kare, GC ≈ 0 (nesne havuzları).
- Parçacık ≤ **2000**, aktif polis tam simülasyon ≤ **8**, diğerleri LOD (§5.9).
- Girdi gecikmesi hedefi **< 50 ms** (dokunuştan araç tepkisine).

---

## 3. ARAÇ FİZİĞİ — AYRINTILI ŞARTNAME

### 3.1 Birimler ve koordinatlar
- **SI:** metre, saniye, kg, Newton, radyan. Dünya: `x` doğu, `z` güney (ekranda aşağı), `y` yukarı. Yaw `ψ`: 0 = **kuzey (−z)**, saat yönünde artar.
- Araç gövde eksenleri: `u` ileri hız (m/s), `v` yanal hız (sağ +), `r` yaw hızı (rad/s).
- Dünya hızı: `vx = u·sinψ + v·cosψ`, `vz = −u·cosψ + v·sinψ`.

### 3.2 Durum vektörü
```ts
interface Car {
  x:number; z:number; psi:number;          // konum, yön
  u:number; v:number; r:number;            // gövde hızları
  y:number; vy:number;                     // yükseklik (sıçrama)
  delta:number;                            // gerçek direksiyon açısı (rad)
  omega:number;                            // motor açısal hızı (rad/s)
  gear:number; clutch:number;
  wheelSpin:[number,number];               // arka tekerlek kayması (0..1)
  ax:number; ay:number;                    // ivme (yük aktarımı için)
  hp:{f:number,r:number,l:number,rt:number};// bölgesel hasar 0..1
  nos:number; heat:number;                 // NOS dolu oranı, lastik/ısı
  flat:number;                             // patlak lastik süresi
  surf:SurfaceId;                          // altındaki yüzey
  airborne:boolean;
}
```

### 3.3 Model: "Bisiklet modeli + Pacejka-lite lastik + sürtünme çemberi"
**Neden:** Gerçekçi kayma açısı ve drift davranışı, 2 eksen (ön/arka) modeliyle düşük maliyetle elde edilir; her tekerlek ayrı hesaplanırsa mobil bütçe şişer.

**Geometri:** `L = a + b` (dingil mesafesi), `a`: ağırlık merkezi→ön, `b`: ağırlık merkezi→arka, `h`: ağırlık merkezi yüksekliği.

**Kayma açıları** (düşük hızda tekilliği önlemek için `ue = max(|u|, 1,5)`):
```
alpha_f = atan2(v + a·r, ue) − delta
alpha_r = atan2(v − b·r, ue)
```
(`delta` ön tekerlek açısı; yön işareti: sağa dönüş `delta>0`.)

**Eksen başına dikey yük (ağırlık aktarımı):**
```
Fz_f = m·g·b/L − m·ax·h/L
Fz_r = m·g·a/L + m·ax·h/L
(ax: boyuna ivme, gaz=arka yük artar; fren=ön yük artar; ayrıca
 yanal aktarım ay ile içsel olarak etkisi: sönümlü kullan, ±%15 sınırla)
Fz_i = clamp(Fz_i, 0.15·m·g, 0.95·m·g)
```

**Pacejka-lite (sinüs-atan formu):**
```ts
const pac=(x:number,B:number,C:number,E:number)=>Math.sin(C*Math.atan(B*x-E*(B*x-Math.atan(B*x))));
// Fy_unit = pac(alpha, B, C, E)  → −1..+1
```

**Sürtünme çemberi (boyuna + yanal paylaşımı):**
```ts
function axle(Fz:number, mu:number, alpha:number, FxCmd:number, S:Surface){
  const Fmax = mu*Fz;
  const fx = clamp(FxCmd, -Fmax, Fmax);
  const rem = Math.sqrt(Math.max(0, 1 - (fx/Fmax)**2));      // yanal için kalan pay
  const fy = -pac(alpha, S.B, S.C, S.E) * Fmax * rem;
  return {fx, fy};
}
```
- `mu` = `S.muPeak` kayma açısı küçükken; **kayma açısı** `|alpha| > S.alphaPeak` olunca `S.muSlide` değerine **yumuşak geçiş** (drift'te tutuş düşer → savrulma doğal olur; sürükleme "sürdürülebilir").
- `S.alphaPeak` kar için ≈ 9°–12°, asfalt için ≈ 6°–8° (arcade için biraz geniş).

**Hareket denklemleri (her tick):**
```
Fy_f' = Fy_f·cos(delta) + Fx_f·sin(delta);  Fx_f' = Fx_f·cos(delta) − Fy_f·sin(delta)
u̇ = (Fx_f' + Fx_r − F_drag − F_roll·sign(u))/m + v·r
v̇ = (Fy_f' + Fy_r)/m − u·r
ṙ = (a·Fy_f' − b·Fy_r + M_assist + M_bump)/Iz
```
- `F_drag = 0,5·ρ·Cd·A·u|u|` (ρ=1,2; Cd·A ≈ 0,65 m²), `F_roll = Crr·m·g` (yüzeye bağlı).
- `Iz` ≈ `m·(a·b)·k`, k≈1,05 (aşağıda tablo).
- **Düşük hız birleşimi:** `|u| < 3 m/s` iken `lateral damping` ekle: `Fy_total += −m·v·kLow`, `kLow = lerp(12,0, |u|/3)` → park/yavaş manevrada araç buz gibi yanlamasına kaymaz, ama kar drift'inde etkilemez (yüksek hızda sıfır).
- **Dünya entegrasyonu:** `x += vx·dt; z += vz·dt; psi += r·dt` (semi-implicit Euler, 120 Hz yeterli; hızlı sıçrama/çarpışmada 2 alt adım).

### 3.4 Arcade ölçekleme (gerçekçilik ↔ eğlence kontrolü)
Gerçek kar tutuşu (`μ≈0,3–0,4`) şehir bloklarında dönüşü imkânsız kılar (§6.3 hesabı). Bu yüzden **tek bir global kaydırıcı** vardır:
```
grip_scale  G ∈ [1.0, 2.6]   (varsayılan 2.0)  → mu_eff = mu_surface · G
accel_scale A ∈ [1.0, 1.8]   (varsayılan 1.4)  → motor torku çarpanı
yaw_assist  Y ∈ [0, 1]       (varsayılan 0.55) → §3.8 drift asistanı gücü
```
- "Gerçekçi" mod: `G=1.1, A=1.0, Y=0.2`; "Arcade": `G=2.2, A=1.5, Y=0.7`. Menüde **Sim ↔ Arcade** kaydırıcısı bu üçünü birlikte oynatır.

### 3.5 Motor, şanzıman, aktarma
- **Tork eğrisi** (normalize, rpm/rpmMax): `[0.1→0.55, 0.3→0.8, 0.55→1.0, 0.8→0.92, 1.0→0.65]` (lineer ara değer). `T = Tpeak·curve(ω/ωmax)·throttle·A`.
- **Vites:** otomatik, 5 ileri `[3.55, 2.25, 1.62, 1.22, 0.95]`, nihai `4.1`, tekerlek yarıçapı `0.30 m`. Yukarı vites `%92 rpm`, aşağı `%38 rpm`; **histerezis 0,35 sn**; vites anında torkta **120 ms kesinti** (hissiyat).
- **Arka çekiş.** Diferansiyel: açık diferansiyel yerine **"kilitli fark" modeli**: iki arka teker aynı hızda döner, kayma `wheelSpin` tek değişken (drift asistanı ile uyumlu).
- **Tekerlek kayması (boyuna):** `Fx_r_cmd` (motor tork/ yarıçap) sürtünme çemberini aşarsa `wheelSpin↑` → tutuş kaybı (burnout) ve **yaw momenti**: `M_assist += k·wheelSpin·sign(steer)`.
- **NOS:** `T *= 1.35+0.05·turboLvl`, 3 sn tüketim (kapasite yükseltmesine bağlı), kullanım sırasında yanal tutuş `−%8` (kontrol zorlaşır); **blow-off** sesi/efekti bırakınca.
- **Rev limiti:** `ωmax`'ta tork düşer (kesme 60 ms).

### 3.6 Fren, el freni, geri vites
- **Fren:** `Fx_brake = −sign(u)·min(brakeInput·Fb_max, μ·Fz)`; **ön/arka dağılımı** 62/38 (ABS-benzeri yardım: kilitlenme kar'da `%30` yumuşatılır).
- **El freni:** arka dingil `mu → muSlide·0,55`, `Fx_r += −sign(u)·0,15·m·g`; **yaw momenti** pozitif geri besleme için `+M_hb` (sadece `|u|>6`). El freni bırakılınca arka tutuş **0,25 sn** içinde geri gelir (ani toparlanmayı önler).
- **Geri vites (şikâyet çözümü):**
  - Araç **`|u| < 1,5 m/s` ve fren/geri girdisi** basılıysa otomatik **geri vitese** geçer (arcade). Geri tork `0,6×`, hız sınırı `−9 m/s`.
  - Dokunmatikte **ayrı "FREN/GERİ" butonu** (gaz yanında) — basılı tutuş = fren, durunca geri.
  - **Sıkışma yardımı:** `|u|<1` ve çarpışma teması `>0,6 sn` ise **otomatik geri vites 0,9 sn** (kullanıcı bastığı kadar; iptal edilebilir).

### 3.7 Yüzey (zemin) tablosu — tutuş değişkenleri
| Yüzey | muPeak | muSlide | B | C | E | alphaPeak | Crr | Not |
|---|---|---|---|---|---|---|---|---|
| Kuru asfalt | 1,05 | 0,90 | 10,0 | 1,45 | 0,35 | 7° | 0,012 | |
| Islak asfalt | 0,75 | 0,62 | 8,5 | 1,40 | 0,35 | 8° | 0,014 | yansıma |
| Sıkışmış kar (varsayılan gece) | 0,40 | 0,30 | 6,5 | 1,30 | 0,20 | 11° | 0,022 | iz bırakır |
| Taze kar | 0,32 | 0,26 | 5,5 | 1,25 | 0,10 | 13° | 0,040 | yavaşlatır, kar püskürtür |
| Buz / kara buz | 0,14 | 0,10 | 4,5 | 1,20 | 0,00 | 14° | 0,010 | kontrol zor |
| Çakıl/moloz | 0,60 | 0,50 | 6,0 | 1,30 | 0,20 | 10° | 0,050 | taş sesi |
| Kaldırım/bordür (zıplatır) | 0,55 | 0,45 | 7,0 | 1,35 | 0,25 | 9° | 0,030 | dikey şok |
| Yağ/su birikintisi | 0,22 | 0,14 | 4,8 | 1,20 | 0,00 | 13° | 0,020 | geçici |
- Yüzey kimliği **splat harita (R=asfalt, G=kar, B=buz, A=yağ/ıslak)** ile okunur; tekerlek konumunda **bilinear** örneklenir; geçişte `mu` ve `B,C,E` **0,12 sn** süzülür (ani sıçrama yok).
- Videodaki **koyu düzensiz leke bölgeleri** = `buz/yağ` yaması olarak modellenir; polisler de etkilenir (§5).

### 3.8 Drift sistemi (çekirdek)
**Tanımlar:**
```
beta = atan2(v, max(|u|, 0.5))             // gövde kayma açısı
drifting = |beta| > 12° && speed > 8 m/s && wheelsSliding(rear)
```
**Durumlar:** `GRIP → ENTRY (|beta| 6–12°, yük aktarımı) → DRIFT (≥12°) → HOLD (gaz+karşı direksiyon, beta kararlı) → RECOVER (beta azalıyor) → GRIP`.

**Drift asistanı (üç bileşen, `Y` ile ölçeklenir):**
1. **Karşı direksiyon yardımı** (girdi yokken kendini toparlama): 
   `delta_assist = −clamp(beta·0.6, −δmax, δmax)·Y` (|beta| > 8°). Oyuncu girdiği an yardım **%0'a** iner (kontrol oyuncuda).
2. **Yaw sönümleme (savrulma önleme):** `M_damp = −kr·r·clamp(|beta|/40°,0,1)`, `kr = 0.35·Iz/s` → aşırı spin'e geçişte (>75°) artar; "sürdürülebilir ama kontrolsüz değil".
3. **Kayma hedefi tutma (hold):** gaz basılı + direksiyon ters yönde ise `beta_target = clamp(k·speed·|steer|, 15°, 55°)`; `M_hold = Kh·(beta_target−|beta|)·sign(beta)·Iz` → oyuncu **kararlı yay** çizer (videodaki uzun kaymalar).
- **Sahne tepkisi:** drift başlangıçta arka lastikte `heat ↑`, iz/duman/ısı şeridi (§7.5) ve **kamera hafif zoom-out %6**.
- **Hız koruma:** drift içinde `u` kaybı doğal ama `Fx_r` ile `%70` telafi (gaz basılıysa); gaz bırakılınca atalet korunur (referanstaki gibi).

### 3.9 Direksiyon girişinin işlenmesi (dijital düğme ve analog)
```
delta_max(u) = δ0 / (1 + (u/vref)²)          δ0=32°, vref=18 m/s
target = input·delta_max(u)
rate  = pressing ? 170°/s : 260°/s            // basarken yumuşak, bırakınca hızlı toparla
delta += clamp(target−delta, −rate·dt, rate·dt)
```
- **Hıza bağlı kilit:** yüksek hızda açı daralır (savrulma önleme).
- **Kendi kendine hizalama (self-aligning torque):** bırakılınca `delta → 0` (yaylı).
- **Analog giriş:** kaydırma değeri `s ∈ [-1,1]`, `input = sign(s)·|s|^1.35` (doğrusal olmayan hassasiyet).

### 3.10 Hava fiziği (rampa, sıçrama) — `BIG AIR` / `AIR DRIFT`
- Rampa tetikleyicisi açısı 14–20°: çıkışta `vy = |u|·sin(θ)`, `y>0` ise `airborne=true`.
- Havada: **tutuş = 0** (`Fx, Fy` uygulanmaz), yaw hızı korunur (`r` hafif sönümlü `−0,3 r/s`), yerçekimi `g=14 m/s²` (stilize, daha uzun havada kalma hissi).
- **Havada giriş:** direksiyon yaw'a küçük tork verir (`±1,2 rad/s²`) → "hava drifti".
- İniş: dikey darbe `Jv = m·|vy|`; `|vy|>5 m/s` → süspansiyon darbesi + `hp` hasarı + kıvılcım; iniş sırasında `|beta|>25°` ise **`AIR DRIFT +50 XP`**, havada kalma `>0,7 sn` ise **`BIG AIR +80`** (referanstaki metinler).
- **Gölge:** `y` arttıkça gölge küçülür/uzaklaşır; araç sprite'ı `scale = 1+0,12·y`.

### 3.11 Araç parametre tabloları (başlangıç değerleri — tuning panelinden değiştirilebilir)
| Parametre | Şahin S | Doğan SLX | Serçe | Kartal |
|---|---|---|---|---|
| Kütle m (kg) | 1050 | 1200 | 880 | 1350 |
| Dingil mesafesi L (m) | 2,45 | 2,55 | 2,30 | 2,60 |
| a / b (m) | 1,08 / 1,37 | 1,12 / 1,43 | 1,00 / 1,30 | 1,15 / 1,45 |
| h (m) | 0,52 | 0,55 | 0,48 | 0,58 |
| Iz (kg·m²) | 1550 | 1800 | 1250 | 2100 |
| Tpeak (N·m) | 190 | 230 | 150 | 260 |
| rpmMax | 6200 | 6000 | 6600 | 5800 |
| Cd·A (m²) | 0,65 | 0,70 | 0,60 | 0,78 |
| δ0 (°) | 32 | 30 | 36 | 28 |
| Tutuş çarpanı (lastik) | 1,00 | 0,94 | 1,12 | 0,92 |
| Hedef 0–100 km/s (Arcade) | 8,5 sn | 7,5 sn | 9,5 sn | 7,0 sn |
| Hedef max hız (Arcade) | 135 km/s | 150 km/s | 125 km/s | 140 km/s |
- Her yükseltme seviyesi (0–5): **Motor +6% tork**, **Lastik +5% mu**, **NOS +25% kapasite**, **Tampon +18% çarpışma kütlesi & hasar direnci**, **Turbo +4% NOS gücü**.

### 3.12 Sayısal kararlılık ve hata önleme
- Tüm kuvvetler `NaN` kontrolü; `|u|,|v|,|r|` üst sınırlar (`u ≤ 70`, `|v| ≤ 40`, `|r| ≤ 9`).
- **Sleep:** `speed<0,05` ve girdi yoksa 0,5 sn sonra durağan (jitter yok).
- **Tünel geçişi (tunneling):** hız `> 25 m/s` iken çarpışma testi **süpürmeli (swept)**: `dt` adımı 2 alt adıma bölünür.
- **Birim testler:** (a) sabit direksiyonda daire yarıçapı `R = L/tan(δ)` (düşük hızda) ±%5; (b) `0–100` süresi hedef ±%10; (c) kuru asfaltta yanal ivme tavanı `≈ muPeak·g·G` ±%8; (d) fren mesafesi `v²/(2·μ·g)` ±%12.

### 3.13 Referans iskelet (TypeScript)
```ts
export function stepCar(c:Car, p:CarParams, inp:Input, S:Surface, dt:number){
  const L=p.a+p.b, m=p.m, g=9.81*G_SCALE;
  // 1) direksiyon
  const dmax = p.d0/(1+(c.u/p.vref)**2);
  const tgt = inp.steer*dmax, rate=(inp.steer!==0?3.0:4.5);           // rad/s
  c.delta += clamp(tgt-c.delta, -rate*dt, rate*dt);
  // 2) drift asistanı (karşı direksiyon)
  const beta=Math.atan2(c.v, Math.max(Math.abs(c.u),0.5));
  if(inp.steer===0 && Math.abs(beta)>0.14) c.delta += -clamp(beta*0.6,-dmax,dmax)*ASSIST*dt*6;
  // 3) yük aktarımı
  const Fzf=clamp(m*g*p.b/L - m*c.ax*p.h/L, .15*m*g, .95*m*g);
  const Fzr=clamp(m*g*p.a/L + m*c.ax*p.h/L, .15*m*g, .95*m*g);
  // 4) motor/fren komutu
  const Fx_drive = engineForce(c,p,inp);                // N (arka)
  const Fx_brake = brakeForce(c,p,inp,Fzf,Fzr);         // {f,r}
  // 5) kayma açıları
  const ue=Math.max(Math.abs(c.u),1.5);
  const af=Math.atan2(c.v+p.a*c.r,ue)-c.delta, ar=Math.atan2(c.v-p.b*c.r,ue);
  // 6) eksen kuvvetleri
  const muF=S.muPeak*p.grip*G_SCALE, muR=(inp.handbrake?S.muSlide*.55:S.muPeak)*p.grip*G_SCALE;
  const F=axle(Fzf,muF,af,Fx_brake.f,S), R=axle(Fzr,muR,ar,Fx_drive+Fx_brake.r,S);
  // 7) gövde denklemleri
  const cd=Math.cos(c.delta), sd=Math.sin(c.delta);
  const Fxf= F.fx*cd - F.fy*sd, Fyf= F.fy*cd + F.fx*sd;
  const drag=.5*1.2*p.cda*c.u*Math.abs(c.u), roll=S.crr*m*g*Math.sign(c.u);
  const au=(Fxf+R.fx-drag-roll)/m + c.v*c.r;
  const av=(Fyf+R.fy)/m - c.u*c.r + lowSpeedDamp(c);
  const ar_=(p.a*Fyf - p.b*R.fy + driftMoment(c,p,inp,beta))/p.iz;
  c.u+=au*dt; c.v+=av*dt; c.r+=ar_*dt; c.ax=au;
  const s=Math.sin(c.psi), co=Math.cos(c.psi);
  c.x+= ( c.u*s + c.v*co)*dt; c.z+= (-c.u*co + c.v*s)*dt; c.psi+=c.r*dt;
}
```

---

## 4. ÇARPIŞMA, HASAR VE NESNE FİZİĞİ

### 4.1 Dünya çarpışma temsili: İşaretli Mesafe Alanı (SDF)
- Binalar/bariyerler/ağaçlar **0,5 m hücreli SDF ızgarasına** pişirilir (chunk başına bir kez). Sorgu `O(1)`; **normal = SDF gradyanı**.
- Araç gövdesi **3 daire zinciri** (ön, orta, arka; yarıçap 0,95 m; merkezler gövde ekseninde ±1,2 m).
- Her daire için `d = sdf(c) − r`; `d<0` ise **penetrasyon** düzeltmesi + dürtü (impulse).

### 4.2 Çarpışma çözümü (impulse tabanlı, dönmeli)
```
n: temas normali, rA: ağırlık merkezinden temas noktası
vrel = v + ω × rA
vn = vrel·n
if (vn < 0):
  e = 0.22 (bina) / 0.35 (bariyer) / 0.5 (koni)         // restitüsyon
  j = −(1+e)·vn / (1/m + (rA×n)²/Iz)
  v += (j/m)·n ;  ω += (rA × (j·n))/Iz
  sürtünme: jt = clamp(−vt·... , −μc·j, +μc·j)   μc=0.25 (duvar), 0.5 (araç-araç)
konum düzeltme: baumgarte 0.8, slop 0.02 m
```
- **Kayma (sürtme) davranışı:** teğet hız yüksekse (`>5 m/s`) duvar boyunca **süzülür**, hızı yarıya düşürmez (v4 hatası: duvarda hız sıfırlanıyordu). Sadece **normal bileşen** söndürülür.
- **Yaw tepkisi:** köşeden/yan dönüş çarpışmasında araç **dönerek** sekmeli (gerçekçi "çarpıp savrulma").

### 4.3 Araç–araç çarpışması (PIT dâhil)
- 3-daire × 3-daire; temas noktası orta nokta; `e=0.3`, `μc=0.5`.
- **PIT şartı:** polis ön tamponu oyuncunun **arka çeyreğine** ≤ 25° açıyla, bağıl hız 6–14 m/s ile çarparsa dürtünün yanal bileşeni **yaw momentine** dönüşür → oyuncu 60–120° savrulur (gerçekçi PIT).
- **Kütle oranı** sonucu belirler (Kartal/Doğan polisleri daha kolay iter; Serçe daha kolay savrulur).

### 4.4 Hasar modeli (bölgesel)
- 4 bölge (ön, arka, sol, sağ), her biri `hp 0..1`. Darbe enerjisi `E = 0,5·μ_red·vn²` (μ_red indirgenmiş kütle). `hp -= E/Ecap` (Ecap araca bağlı, tampon yükseltmesiyle ↑).
- **Etkiler:** ön `hp<0,5`: direksiyon sapması ±1° + duman; `<0,25`: üst hız −%12, motor sesi bozulur; arka `hp<0,5`: tutuş −%4; yan: kapı/dümen şakırtısı sesi. `hp<0,1` bölgede **ateş/duman** parçacığı.
- **Görsel:** çarpma noktasına **çizik/ezik decal** (sprite) + parça (cam kırığı, tampon) parçacığı.
- **Onarım:** görev sonu/garaj parası; oyun içinde **tamir kiti** toplanabilir.

### 4.5 Dinamik nesneler (düşer, savrulur — videodaki koni/çalı)
| Nesne | Kütle | Çarpışma | Tepki |
|---|---|---|---|
| Trafik konisi | 3 kg | dinamik daire r=0,25 | savrulur, +skor (+10) |
| Bariyer (hafif) | 40 kg | dinamik OBB | iter, hız −%4 |
| Bariyer (beton) | statik | SDF | duvar gibi |
| Çalı/çit | yumuşak | yıkılır | **yeşil parçacık** + hız −%6 |
| Kasa/varil | 20 kg | dinamik OBB | döner/saçılır |
| Noel ağacı | statik/yumuşak | SDF (kalın gövde) | süs, çarpılırsa dallar dökülür |
| Park iş makinesi | 3000 kg | statik | duvar |
- Dinamik nesneler `sleep` (0,5 sn hareketsiz) → CPU yükü sıfır. Üst sınır: aynı anda **150 aktif dinamik nesne**.

---

## 5. POLİS YAPAY ZEKASI (AYNI FİZİK, SANAL GİRDİ)

### 5.1 İlke: **Polis hile yapmaz; aynı araç fiziğiyle çalışır**
Polisin komutları yalnızca `{throttle, brake, steer, handbrake}` sanal girdisidir; `stepCar` aynıdır. Eğlence ayarı **sınırlı, görünür, adil** olan "rubber-band" katmanıdır (§5.7).

### 5.2 Yol grafiği ve yol takibi
- Yol ağı **yönlü grafik** (şerit merkez çizgileri + kavşak düğümleri). **A\*** (maliyet: mesafe + dönüş cezası + engel/barikat cezası) ile hedefe en kısa güzergâh; yeniden planlama aralığı **0,4 sn**.
- **Pure pursuit:** `Ld = clamp(0,35·u + 4, 6, 24)`; `eta` = hedef nokta ile yön arasındaki açı; `delta_cmd = atan(2·L·sin(eta)/Ld)`.
- **Hız planı:** her segmentte eğrilik `κ`; `v_cap = sqrt(ay_ai/κ)`, `ay_ai = 0,85·ay_player_cap`. Önde engel/araç varsa **uzaklık tabanlı fren** (`TTC < 1,2 sn`).

### 5.3 Rol ve davranış (fayda/utility tabanlı)
| Rol | Davranış | Tetik |
|---|---|---|
| **Takipçi (Chaser)** | Arkadan, 8–14 m mesafe, drift izler | Varsayılan |
| **Kesici (Interceptor)** | Oyuncunun `t=2,0 sn` sonraki konumuna (`P+v·t`) en yakın kavşağa gider, öne geçip kırar | `d>35 m` ve oyuncu doğrusal |
| **Yan sıkıştırıcı (Flanker)** | Oyuncunun yan hizasına 3–5 m girer, duvara doğru iter | Dar yol/duvar yakın |
| **PIT** | Arka çeyrek yaklaşımı (§4.3) | `d<8`, bağıl hız uygun, kutuplama açısı |
| **Barikat (Blocker)** | Yol üzerinde yerleşip **araç duvarı** kurar (boşluk ≥ 3,2 m) | Isı ≥ 3, oyuncu 90–140 m önde |
| **Çivi atar (Spike)** | Şerit boyunca çivi şeridi bırakır | Isı ≥ 4 |
| **Toparlanma (Recover)** | Spin sonrası geri vitesle yola dönme | `|u|<2` + temas |
- Roller her **0,5 sn**'de yeniden puanlanır; aynı yönden aynı anda en çok **2 flanker, 1 PIT**.

### 5.4 Isı (heat) sistemi — HUD'daki polis ikonları
- HUD'da **ikon sırası = aktif ünite**: bu videodaki 5–7 ikona karşılık **0–8 ısı seviyesi** [ÖNERİ].
- Isı artışı: `+1 / 25 sn` hayatta kalma, `+1` polis arabası devirme, `+1` bariyer/barikat kırma, `−1` uzun süre gözden kaybolma (35 sn, kapalı alan/saklanma).
- İkon durumları: **sönük** (yok), **mavi yanıp sönen** (aktif), **kırmızı** (oyuncuya 15 m içinde), **çarpı** (devre dışı).

### 5.5 Yakalanma (BUSTED) mekaniği
- Koşul: `speed < 4 m/s` **ve** en az **1 polis ≤ 3,5 m** **ve** (≥2 polis ise aralarında kuşatma açısı > 100°). Sayaç **2,5 sn**'de dolar (≥3 polis ise 1,8 sn).
- **Hızlı çıkış penceresi:** dolum **%70** üstündeyken NOS/hasar/devirme ile sıfırlanabilir. Sayaç doluluğu **ışık halkası + titreşim (haptic)** ile görünür.
- Altın pencere: oyuncu hasar aldığında polis **0,8–1,2 sn** frenler (adil kaçış fırsatı).

### 5.6 Polis hasarı/devirme
- Polis `hp` aynı modelle; `hp<0,15` → **devre dışı (WRECKED)** + duman; `+300 puan`. Devrilen polis 6 sn sonra çıkar, yerine **çevreden yeni ekip** spawn olur (isteği sabit tutar).

### 5.7 Adil zorluk (rubber-band) kuralları
- Oyuncu **>70 m** öndeyse polis `top hız +%10` (en çok 5 sn), **<15 m** yakınsa 3 sn sonra `−%8`. **Hiçbir zaman oyuncunun sürat tavanını aşmaz** (+%12 sınırı).
- Oyuncu çarpıp savrulduktan sonra ilk **1 sn** polis `−%30 hız` (altın pencere).
- Spawn: oyuncunun **görüş alanı dışında**, ancak **40–80 m** içinde, yol grafiğinde oyuncunun **arkasında/yanında** (öndeyken yalnızca barikat).

### 5.8 Kadraj dışı tehdit göstergesi (referanstaki kırmızı/mavi üçgenler)
- Kadraj dışı polis `d<130 m` ise kenarda **üçgen**: kenara olan konum = oyuncu→polis yönü; **renk = rol** (mavi=takipçi, kırmızı=kesici/barikat). Boyut ∝ yakınlık; `TTC<2 sn` ise yanıp söner.

### 5.9 LOD
- Tam simülasyon: oyuncuya en yakın 8; uzaktakiler 30 Hz basit kinematik (yol üzerinde), temasa girmeden önce tam simülasyona terfi.

---

## 6. HARİTA / DÜNYA TASARIMI VE OYUNA UYUM (FİZİK ↔ HARİTA DENKLEMLERİ)

### 6.1 Harita katmanları
1. **Yol grafiği (mantık):** düğüm (kavşak/meydan) + kenar (şerit merkez çizgisi), yön, yüzey, hız sınıfı.
2. **Yüzey haritası (splat):** asfalt/kar/buz/yağ (§3.7) — çalışma zamanında okunur.
3. **Çarpışma SDF'i:** binalar, bariyerler, ağaçlar (§4.1).
4. **Oyun nesneleri:** koni hatları, çit, bariyer, kasa, rampa, çivi/yağ tuzakları, paket noktaları, barikat spawn noktaları.
5. **Süs katmanı (çarpışmasız):** çatı detayları, kar yığınları, tabelalar, billboardlar.
6. **Işık katmanı:** lamba noktaları, neon tabelalar (renk, yarıçap, titreşim).
- **Kural:** *oyun nesnesi* ile *süs* görsel olarak ayrışmalı (oyun nesnesi daha yüksek kontrast + hafif outline) → oyuncu "neye çarpar?" sorusunu 100 ms içinde cevaplar.

### 6.2 Videodan çıkan geometri kuralları [ÇIKARIM → ÖNERİ]
| Öğe | Değer |
|---|---|
| Ana cadde genişliği `W_av` | **20–24 m** (araç genişliğinin ≈ 5–6 katı) |
| Sokak genişliği `W_st` | 14–16 m |
| Dar geçit (riskli) `W_al` | 9–11 m (yalnızca kısa bağlantı; ≥ 8 m) |
| Blok ayak izi | 16 m × 30–40 m (bina), sokak boyunca ardışık |
| Kavşak köşe yarıçapı (kaldırım) | 6–10 m yuvarlatma |
| Meydan/drift sahası | 40×40 m ile 60×60 m, çevresinde koni/çit halkası |
| Lamba aralığı | 18–22 m (dönüşümlü iki kenar), ışık havuzu r=9–11 m |
| Koni hattı | 0,9–1,2 m aralıkla; yol kenarı/şerit/bariyer yönlendirme |
| Kara buz yaması | 6–14 m çapında düzensiz; her 150–250 m'de bir |
| Rampa | Genişlik 5 m, uzunluk 6 m, açı 14–20°; her ≈ 400 m'de 1 |

### 6.3 FİZİK ↔ HARİTA UYUM DENKLEMLERİ (kritik)
**(a) Yanal ivme tavanı:** `ay_max = mu_eff · g`, `mu_eff = muPeak · G` (G = §3.4 tutuş ölçeği).
**(b) Kavşakta dönüş yarıçapı:** iki dik yol (genişlik `W`) için tüm genişliği kullanan **en geniş yay** yarıçapı:
```
R_max = √2·W / (√2 − 1) ≈ 3,414 · W        (iç köşeden geçen, iki dış kenara teğet daire)
```
**(c) Durmadan alınabilecek köşe hızı:** `v_corner = sqrt(0,8 · ay_max · R_max)`.
**(d) Kontrol:** Her yol sınıfı için `v_corner ≥ v_hedef_sınıf` olmalı, aksi hâlde oyuncu **duvara sürtmeden** köşeyi alamaz.

| Sınıf | W | R_max | ay_max (G=2,0; kar μ=0,40 → 7,85 m/s²) | v_corner | Hedef hız |
|---|---|---|---|---|---|
| Ana cadde | 22 m | 75 m | 7,85 | ≈ 21,7 m/s (78 km/s) | 20–28 m/s |
| Sokak | 15 m | 51 m | 7,85 | ≈ 17,9 m/s (64 km/s) | 14–18 m/s |
| Dar geçit | 10 m | 34 m | 7,85 | ≈ 14,6 m/s (53 km/s) | 8–12 m/s |
- `G` değiştiğinde **harita doğrulama aracı** (§12.3) tüm köşeleri yeniden kontrol eder; ihlal eden köşe işaretlenir (genişlet veya köşe yuvarla).
- **Drift kavşağı koşulu:** drift (kayma) ile köşe alırken araç dış yöne **yanal sapma** `Δ ≈ (u²/ay_max)·(1−cos β)·0,35` kadar genişler (*ampirik başlangıç formülü; bot koşusuyla kalibre et*); yol genişliği `W ≥ 2·Δ + araç genişliği + 2 m` olmalı (örn. u=18, β=40° → Δ≈ 3,4 m → W ≥ 11 m ✓).
- **Düz hat uzunluğu:** hedef hıza ulaşma mesafesi `d = v²/(2·a_boyuna)`, `a≈ 7 m/s²` → 18 m/s için ≈ 23 m. Blok uzunluğu (30–50 m) bunu karşılıyor; **ana cadde ≥ 80 m düz** olmalı (NOS/hız hissi).

### 6.4 Oyuna uyum ilkeleri
1. **Her 150 m'de bir "karar noktası"** (T/dörtlü kavşak) — polisten kaçış rotası seçeneği.
2. **Çıkmaz sokak yasak** (veya sonunda **U dönüş meydanı ≥ 24 m çap**); kapalı bölgeler bariyerle değil **doğal yüzey** (kar yığını + bariyer) ile bitmeli.
3. **Döngüler:** her bölgede en az **3 adet kapalı döngü** (≥ 220 m) → drift/kaçış "dolaşma" imkânı.
4. **Görüş:** kamera 50×105 m (§7.1). Önde keskin köşe varsa **önceden tehdit oku/ışık ipucu**: köşe duvarında parlayan tabela/lamba.
5. **Tehlike dağılımı:** buz yaması **kavşak girişlerine konmaz** (haksız); virajın çıkışına/düzlükte yerleştir (öğretici).
6. **Okunabilirlik:** yol yüzeyi (açık gri-mavi) ile bina çatısı (koyu lacivert) **kontrast ≥ 3:1**.
7. **Ses/ışık ipuçları:** polis barikatı **500 ms önceden** siren + mavi/kırmızı parıltı ile duyurulur.
8. **Mikro-yoğunluk:** her ekranda (50×105 m) **en çok 12–20 etkileşimli nesne**; fazlası görsel gürültü.

### 6.5 Gerçek şehir verisinden (OSM) üretim hattı — "Drift Uyumlandırma Geçişi"
```
Overpass → yol LineString'leri + bina poligonları
1) Sınıfla: highway=primary/secondary → W_av; residential → W_st; service/alley → W_al
2) Basitleştir: <12 m'lik kısa kenarları birleştir; açısı <25° olan dallanmaları sil
3) Yol genişliği: W = clamp(OSM_width ?? sınıf_varsayılan, 9, 24)
4) Köşe yuvarla: iç köşelere R_c = max(6, 0,35·W) kaldırım yuvarlaması
5) Çıkmazı kapat: dead-end → U dönüş meydanı veya bağlantı
6) Bina ayak izi: yola ≥ 1,2 m boşlukla küçült (şerit–bina payı)
7) Yüzey: kar/buz splat (gürültü + yol kenarlarında kar yığını)
8) Doğrulama: §6.3 denklemleri her köşe için; ihlalleri raporla/otomatik genişlet
9) Nesneler: 150 m'de karar noktası, 400 m'de rampa, koni hatları, lamba (18–22 m)
10) Bot koşusu: AI sürücü ile 30 dk simülasyon → sıkışma / duvara sürtme ısı haritası
```
- **Drift Fırsat Endeksi (DFE)** = (geniş kavşak sayısı × drift meydanı alanı) / km². Bölge için **DFE ≥ 0,6** hedefi.

### 6.6 Akış (streaming) ve bellek
- Dünya **64×64 m chunk**; oyuncu etrafında **3×5 chunk** (yatay 3, dikey 5) yüklü; gelecek yön chunk'ı **öncelikli**.
- Her chunk: yol/zemin sprite'ları (atlas), SDF dilimi, nesne listesi, ışıklar. Hedef **chunk başına ≤ 0,6 ms** yükleme (idle callback / worker).
- **İz haritası (tire-track RT):** oyuncu çevresinde 1024×1024 RT (0,25 m/px = 256 m pencere); pencere 32 m adımlarla yeniden ortalanır; kalıcılık: iz opaklığı **60 sn** içinde yavaşça silinir (referanstaki gibi eski izler görünür).

---

## 7. GÖRSEL KALİTE VE RENDER HATTI

### 7.1 Kamera sistemi
- **Üstten, hafif eğik** (2,5D hissi: cephe pencere sıraları bina güney kenarında görünür). İki seçenek: **A) Kuzey-yukarı sabit** (referans) — varsayılan; **B) Yumuşak yön takipli** (`camYaw` lag 1,2 sn) — ayarlardan.
- **Takip (look-ahead):** `focus = car.pos + vel·0,9` (en çok 18 m); **yumuşatma** `1 − exp(−dt/0,18)` (x,z ayrı), araç ekranın **alt %38'inde** (yön önde boşluk).
- **Zoom:** `visibleHeight = 95 + 22·clamp(speed/25,0,1)` m (hızla uzaklaşır) + NOS'ta `+8%`, drift'te `+6%`.
- **Sarsıntı:** yalnızca darbe `J` ile `shake = clamp(J/6000, 0, 1)`; frekans 18–26 Hz, süre 0,3 sn, **hareket yönü kaymasıyla** (rastgele değil).
- **Ekran kenarı tehdit okları:** §5.8.

### 7.2 İki görsel mod (aynı simülasyon)
| Mod | Tanım |
|---|---|
| **PIKSEL (referans)** | Mantıksal çözünürlük ≈ 224×486 (portre), tam sayı ölçek ×4; sprite tabanlı araçlar (16 yönlü + yaw interpolasyonu), 2B ışıklandırma, CRT ızgara |
| **HD STİLİZE 3D** | Three.js üstten kamera, PBR-lite araçlar (ExtrudeGeometry gövde + clearcoat), gerçek zamanlı gölge/yansıma (ıslak asfalt), bloom |
- İkisi de **aynı ışık haritası mantığını** (§7.3) ve **aynı parçacık parametrelerini** kullanır.

### 7.3 Aydınlatma — "ışık haritası" tekniği (referansın en önemli parçası)
1. **Işık haritası render hedefi (RT)** (ekranın ¼ çözünürlüğü): önce **ortam rengi** `#1a2040`'a temizle.
2. **Katkılı (additive) ışıklar** çiz: 
   - **Sokak lambası:** r=10 m, renk `#ffb86b`, yoğunluk 0,9, hafif titreşim (±3% @ 0,3 Hz).
   - **Far konisi:** uzunluk 16 m, yarım açı 24°, renk `#fff2d0`, yoğunluk 1,0, **uç yumuşatma** (smoothstep).
   - **Siren parıltısı:** r=8 m, `#ff3050` / `#3070ff`, 4 Hz dönüşümlü, yoğunluk 0,8; kar yüzeyini **boyar** (renkli).
   - **Neon tabela:** r=6 m, renkli.
3. **Işık engeli (oklüzyon):** far konisi ve lambalar **binalar tarafından kesilir** → ışık, **SDF üzerinde ışın yürütme (ray-march)** ile (24 adım) hesaplanır (fragment shader) → "bina arkasına ışık sızmaz".
4. **Sahneyi çarp (multiply)** ışık haritasıyla; parlak bölgeler için **bloom** ekle.
5. **Islak/buz yansıması:** `surf` değerine göre ışık yansıması çarpanı (asfalt ıslak ×1,4, buz ×1,7, kar ×0,9).

### 7.4 Kar atmosferi ve hava
- **Kar parçacıkları:** 3 parallax katmanı (ön büyük yavaş, orta, arka küçük hızlı); toplam ≤ 600; rüzgâr vektörü yavaş döner (`sin(t·0.07)`).
- **Araçla etkileşim:** araç yakınında kar parçacıkları hafifçe **itilir** (hız yönünde sapma).
- **Buğu/nefes:** egzozdan düşük hızda beyaz buhar; soğuk hava hissi.
- **Atmosfer rengi:** gölge `#3b4468`, aydınlık kar `#a9b7d6`, sıcak ışık `#ffd08a`, polis mavi `#2c5aa0`, oyuncu kırmızı `#c0272d`, HUD altın `#f0b840`, çarpan camgöbeği `#7fd6ff`.

### 7.5 İz, drift efektleri ve parçacıklar
- **Lastik izi:** her arka tekerlek için **şerit** (genişlik 0,32 m), yalnızca `wheelSpin>0,15` veya `|beta|>10°` iken; RT'ye çizilir; kar derinliğine göre koyu mavi-gri → asfaltta siyah.
- **Isı şeridi (referanstaki turuncu kuyruk):** arka tekerlekten **additive ribbon**; renk gradyanı `#ff6a1a → #ffb347 → şeffaf`; uzunluk 6–8 m (≈1,2 sn ömür); yoğunluk ∝ `|beta|·speed`.
- **Kar püskürmesi:** `rate = 80·slip` parçacık/sn; hız `−yanal yön`, `life 0,6–1,0 sn`, beyaz-mavi, boyut 1–3 px, sürtünme `k=2`.
- **Kıvılcım:** duvar sürtmesinde (teğet hız>5) sarı-turuncu, kısa (0,25 sn).
- **Çarpma:** cam/parça parçacıkları + **1 kare beyaz flaş** (tam ekran %8).
- **NOS:** mavi-beyaz alev (`#7df9ff`) + ışık havuzu +%30 + FOV/zoom darbe.
- **Çalı yıkımı:** yeşil parçacık dağılımı (referans).
- **Parçacık havuzu:** `Float32Array` + `InstancedMesh`/`Points`; **tek draw call**.

### 7.5.1 Araç sprite / model kalitesi (v4'teki "kötü araba görseli" çözümü)
- **PIKSEL modu:** her araç için **16 yönlü sprite atlası** (24×48 px), gövde 3 ton (ışık/orta/gölge) + `normal-lit` varyantı; **dinamik yaw interpolasyonu** (en yakın iki yön harmanı); araç altı **gölge blob** (scale ∝ yükseklik).
- **HD modu:** gövde `ExtrudeGeometry` silueti (Şahin yan profili), `MeshPhysicalMaterial(clearcoat)`, cam bandı, krom tampon, farlar (emissive), jantlar (ayrı silindirler), plaka, aynalar; polis: mavi şerit + tepe çakarı + yanıp sönen emissive.
- **Hasar görseli:** ezik decal + parça (§4.4); sağlam durumdan bozuğa **3 hasar aşaması** sprite varyantı.

### 7.6 Post-işlem (sırayla)
1. Düşük çözünürlüklü render → **en yakın komşu** büyütme (piksel modu).
2. **Palet kuantizasyonu** (64 renkli LUT) + **ordered dither** (4×4 Bayer, yoğunluk 0,25).
3. **Bloom** (ışık haritasından, eşik 0,7, yarıçap 6 px).
4. **CRT/LCD ızgara:** her 2. satır `×0,93`, hafif RGB kayması (0,5 px), **vignette** (köşe −%35), **film grain** (σ=0,02).
5. **Renk derecelendirme:** gölge mavi-mor, ışık sıcak sarı (split-toning).

### 7.7 Kalite kademeleri
| Kademe | Çözünürlük ölçeği | Işık | Parçacık | Post |
|---|---|---|---|---|
| Düşük | ×5 (daha büyük piksel) | lamba+far (oklüzyon yok) | 800 | CRT yok |
| Orta | ×4 | oklüzyon 12 adım | 1400 | CRT+dither |
| Yüksek | ×3 | oklüzyon 24 adım | 2000 | Tam |
- **Otomatik kalite:** 2 sn boyunca `frameTime > 20 ms` ise bir kademe düşür.

---

## 8. SES TASARIMI (SÜRÜKLEYİCİ VE FİZİĞE BAĞLI)

### 8.1 Motor sesi (sentez veya granüler; fizik girdilerine bağlı)
- **Ana frekans:** `f = rpm/60 · (silindir/2)` (4 silindir → 2 vuruş/devir); **harmonikler** (1×,2×,3×,0,5×) ağırlıkla karıştır; **gaz yükü** düşük geçiren filtreyi açar; **vites geçişi** rpm düşüşü + kısa susma; **rev limiti** kesme sesi; NOS'ta ıslık + gazlı ses; **blow-off**.
- **Egzoz patlaması** (gaz bırakırken, yüksek rpm).

### 8.2 Lastik / zemin sesleri
- **Kar drift hışırtısı:** geniş bant gürültü, bantgeçiren merkez frekansı `1600 + 60·|slip|`; gain `∝ |v_slip|` (referansın yüksek frekans ağırlığı).
- **Asfalt gıcırtısı:** dar bant (3–4 kHz) + vibrato, yalnızca asfaltta.
- **Kar çıtırtısı** (sıkışmış kar üzerinde sürüş): düşük genlik, hıza bağlı.
- **Kaldırım/çakıl** sesi, **su/yağ** sıçrama.

### 8.3 Çarpışma sesleri (malzemeye göre)
- Beton (tok vuruş + çınlama), metal/araç (çınlama + parça sesi), bariyer (plastik/metal), koni (tak), çalı (hışırtı), cam kırılması (ağır darbede).
- Şiddete göre **3 katman** (hafif/orta/ağır), `pitch ±%8` rastgele.

### 8.4 Siren, radyo ve uzamsal ses
- **Siren:** iki tonlu ("dii-duu") + yüksek ısıda **yelp**; **Doppler** (`f' = f·c/(c − v_rel)`), mesafeye bağlı **düşük geçiren filtre** ve **stereo pan** (kamera sağ vektörüne göre).
- **Radyo (HUD'daki 94.9):** 3–4 istasyon (synthwave/arabesk-lo-fi/haber); haber istasyonunda **polis anonsu**; dokunuşla istasyon değiştirme (kısa **tuner gürültüsü**); müzik oyuncunun **drift yoğunluğuna** göre bas filtresi açar.
- **Dinamik miks:** çarpışma/siren anında müzik **sidechain** ile −6 dB; "busted" sayacında müzik kısılır, kalp atışı vurgusu.

### 8.5 Haptik (Android)
- `vibrate(10–15 ms)` polise sürtünmede, `30 ms` duvara sert çarpmada, `20 ms` NOS'ta, drift çarpanı yükselince `8 ms` darbe; **ayarlardan kapatılabilir**.

---

## 9. OYUN SİSTEMLERİ: PUAN, GÖREV, İLERLEME, MODİFİYE, SÜRPRİZLER

### 9.1 Drift puanlama (referanstaki ×2/×3/×4)
```
driftRate = 0.9 · speed · sin(|beta|)          // puan/sn (beta 15°–60° aralığında maksimum verim)
çarpan kademeleri (sürekli drift süresi):  ×1 → ×2 (1,5 sn) → ×3 (4 sn) → ×4 (8 sn)
renk: ×2 camgöbeği #7fd6ff, ×3 turuncu #ff9f1c, ×4 sarı #ffd23f
bonus: kıl payı (polise ≤ 2,5 m, hız>15) +50·çarpan; duvara 0,6 m yakın geçiş +20; zincir (drift birleştirme) +%25
HAVA: BIG AIR (≥0,7 sn) +80 ; AIR DRIFT (iniş β>25°) +50 XP
KAYIP: çarpışma >6 m/s zinciri keser; "banked" puan yalnızca drift bitince eklenir (risk-ödül)
```
- Çarpan metni drift sırasında **orta üstte** (referans), banka alınca **toplam puan** sayacı yukarı sayar.

### 9.2 Görevler (çeşitli, ilerlemeli)
- **Türler:** Paket teslim (zamanlı), 3 polis devir, barikattan sıyrıl, belli yüzeyde drift (buz/yağ), hava drift zinciri, kıl payı serisi, hayatta kalma süresi, belirli koni hattında slalom, **gizlen** (35 sn gözden kaybol), **üç kavşakta drift**.
- **Görev zinciri/bölge:** her bölgede 12 görev + **patron kaçışı** (özel polis ekibi, helikopter ışığı efekti).
- **İlerleme:** XP → seviye → yeni bölge/araç/boya/jant kilidi; her görev **para + XP + parça** (nadir: turbo kiti).
- **Günlük/haftalık:** seed'li (aynı gün herkese aynı rota) — determinizm sayesinde (§2.1).

### 9.3 Modifiye ve garaj
- **Performans:** motor, lastik (kar/asfalt ayrı), diferansiyel (drift tutuşu), NOS kapasitesi/gücü, tampon (hasar direnci), süspansiyon (hasar ve zıplama).
- **Görsel:** renk, jant, cam filmi, ön tampon eki, arka cam yazısı ("Babam Sağolsun" vb.), neon altı aydınlatma (ışık haritasına yansır).
- **Ayar paneli (ileri):** diferansiyel kilit oranı, ön/arka lastik basıncı → **tutuş dengesi**, fren dağılımı → oyuncu aracı **kendine göre** ayarlar (kısa açıklamalı).

### 9.4 Sürprizler ve çevre olayları (dinamik, çift taraflı)
| Olay | Oyuncuya etkisi | Polise etkisi |
|---|---|---|
| Barikat (araç duvarı, boşluklu) | Hız kesmek/sıyrılmak zorunda | Arkaya aldığında sıkışır |
| Çivi şeridi | Lastik patlar 5 sn | Devre dışı kalır |
| Yağ lekesi / kara buz | Uzun kayma, NOS dolumu | Savrulur |
| Koni/çit hattı | Kayarak devir → puan | Görüş/yavaşlama |
| Rampa | BIG AIR bonusu | Takla atabilir |
| Ters yönden gelen dolmuş/çöp kamyonu | Çarpmadan kaçınma | Çarpar, yola engel olur |
| Yol çalışması (çukur+bariyer) | Hız kesilir | Takılır |
| Helikopter ışığı | Kaçış zorlaşır (spot) | Bilgi paylaşır |

---

## 10. KONTROL, UX VE HUD ŞARTNAMESİ

### 10.1 Kontrol şemaları (ayarlardan seçilir)
1. **Referans düzeni (varsayılan):** `◀ ▶` (sol alt), **GAS** (sağ alt, büyük) + **FREN/GERİ** küçük buton (GAS'ın üstünde/solunda) + **NOS** (GAS üstünde kaydırma/çift dokunma).
2. **Sürükleme modu:** ekran bir yere dokununca yön, aşağı çekme el freni (v2 spesifikasyonu).
3. **Gamepad/klavye:** `← →` + `Space` (el freni) + `Shift` (NOS) + `↓/S` (fren/geri).
- **Dijital butonlar için girdi hissi:** basış süresiyle analoğa çevir: `steer = 1 − exp(−t/0,08)` ilk basış, `0,2 sn` sonra tam; bırakınca hızlı sönüm (§3.9 oran).
- **Basılı tutma ipuçları:** buton halkası basılınca **turuncu dolgu** (referans) + hafif titreşim.

### 10.2 HUD yerleşimi (referans oranları)
- **Üst:** sol radyo hapı, orta sayaç (büyük piksel font, beyaz kontur), sağ duraklat; sayaç altında **polis ikonları**; altında geçici drift/hava metinleri.
- **Alt:** ◀ ▶ (çap %20 genişlik), GAS (çap %27), kenar boşluğu `safe-area`; tüm butonlar yarı saydam (`α=0,45`), basılınca `α=0,8`.
- **Tehdit okları:** kenarda üçgen (§5.8), **çarpan** ve **busted halkası** araç üzerinde.
- **Oyun sonu/BUSTED:** yavaş çekim (0,35×, 0,8 sn) → sonuç kartı (süre, puan, devrilen polis, en iyi drift, kazanç) → **TEKRAR DENE** (tek dokunuş, < 1 sn yeniden başlat).

### 10.3 Erişilebilirlik ve hassasiyet
- Buton boyutu ayarı (%80–%130), konum **sürükleyerek** taşıma, **direksiyon hassasiyeti** (0,5×–2,0×), **sol-el modu**, renk körü modu (polis mavi/kırmızı yerine şekil + ikon farkı), titreşim aç/kapa, **kalibrasyon test alanı** (araç otomatik ilerler, parmak testi).

---

## 11. PERFORMANS BÜTÇESİ VE TEKNİK KURALLAR
- **Draw call ≤ 150:** zemin chunk atlası (1), binalar (instanced, 1–3), nesneler (instanced), araçlar (≤ 12), parçacık (1–2), izler (RT, 1), UI (1–2), post (4–5 geçiş).
- **Bellek:** doku ≤ 64 MB (atlas, 1024–2048), SDF ≤ 12 MB.
- **GC ≈ 0:** çarpışma/parçacık/AI için nesne havuzu, çıkarsız `new` yok (render/sim döngüsünde).
- **Gecikme:** dokunma → araç tepkisi < 50 ms; girdi örneklemesi `pointerrawupdate` / ilk fırsatta tick'e.
- **Ses:** AudioContext tek, düğüm sayısı ≤ 40; ses kaynakları havuzlanır.
- **Pil/ısınma:** 60 fps kilit, `devicePixelRatio ≤ 1,75`, arka planda **duraklat**.

---

## 12. TEST, AYAR VE KABUL KRİTERLERİ

### 12.1 Canlı ayar paneli (geliştirici; `~` veya gizli dokunuş)
- Tüm §3 parametreleri (G, A, Y, yüzey `mu`, vites, tork), kamera zoom/look-ahead, ışık yoğunlukları, AI agresifliği, **kaydırıcılarla anlık değişim** + **JSON dışa/içe aktar**.
- **Telemetri yer paylaşımı:** hız, `beta`, `r`, `Fz`, `alpha_f/r`, `wheelSpin`, yüzey, `fps`, tick süresi; **kuvvet vektörleri** çizimi.

### 12.2 Fizik kabul testleri (otomatik, başsız)
| Test | Kabul |
|---|---|
| Daire yarıçapı (δ sabit, 5 m/s) | `R = L/tan(δ)` ±%5 |
| 0–100 km/s (Arcade) | hedef ±%10 (§3.11) |
| Fren mesafesi 80→0 (asfalt) | `v²/(2μg)` ±%12 |
| Kar drift sürdürme (45° kayma, 6 sn) | `beta` ±10° içinde, spin yok |
| El freni dönüş (60 km/s, 90° dönüş) | ≤ 2,2 sn, yarıçap ≤ 14 m |
| Duvar süzülme (30° açı, 15 m/s) | hız kaybı ≤ %25 |
| Sıkışma tespiti | 0,8 sn içinde otomatik geri |
| Determinizm | aynı seed+girdi = aynı son konum (1e-6) |

### 12.3 Harita doğrulama aracı
- Tüm kavşak köşeleri için §6.3 denklemlerini hesaplar, **kırmızı** (v_corner < hedef) işaretler; **bot koşusu** 30 dk'da sıkışma/duvar sürtme/çıkmaz ısı haritası; **DFE**, döngü sayısı, ortalama düz uzunluk raporu.
- **Bot:** AI sürücü oyuncu fiziğiyle; farklı seed'lerde 10 koşu; `başarı oranı`, `ortalama duvar teması/dk` (hedef < 2).

### 12.4 Oyuncu hissi kabul (playtest)
- İlk 10 sn içinde oyuncu **ilk driftini yapabilmeli** (öğretici ipuçlarıyla).
- Polisin ilk ekibi **≤ 12 sn** içinde görüş alanına girmeli; ilk 60 sn'de yakalanma oranı **%10–20** (ayarlanabilir).
- "Haksızlık" şikâyeti kontrolü: buz yaması/çivi/barikat **önceden ipucu** (ses/ışık) vermeli.

---

## 13. UYGULAMA SIRASI VE KODLAYICIYA KOMUT

### 13.1 Sıra
1. **Çekirdek:** sabit adım + determinizm + girdi kuyruğu (§2).
2. **Araç fiziği:** §3 (lastik, yük aktarımı, drift asistanı, geri vites, yüzeyler) + birim testler (§12.2).
3. **Çarpışma:** SDF + 3-daire + impulse + hasar (§4).
4. **Harita:** yol grafiği, chunk, SDF, yüzey splat, nesneler (§6) + doğrulama aracı.
5. **Polis AI:** yol takibi, roller, heat, busted (§5).
6. **Render:** ışık haritası, oklüzyon, iz RT, parçacık, post (§7), önce PİKSEL modu.
7. **Ses:** motor/lastik/çarpışma/siren/radyo (§8).
8. **Sistemler:** skor, görev, garaj, sürpriz olayları (§9), **HUD/UX** (§10).
9. **Ayar paneli + telemetri + bot** (§12) → kalibrasyon turu → kalite kademeleri (§7.7).

### 13.2 Kodlayıcı prompt'u
> *"Bu belgedeki **sabit adımlı (120 Hz) deterministik simülasyon çekirdeğini**, **bisiklet modeli + Pacejka-lite lastik + sürtünme çemberi + ağırlık aktarımı + drift asistanı** içeren araç fiziğini, **SDF tabanlı 3-daire çarpışma ve bölgesel hasar** sistemini, **yol grafiği üzerinde A\*, pure-pursuit ve rol tabanlı (Takipçi/Kesici/Yan sıkıştırıcı/PIT/Barikat) polis YZ'sini**, **fizik↔harita uyum denklemleriyle doğrulanan** şehir haritasını (geniş kavşaklar, drift meydanları, okunur engeller, koni/çit/bariyer/rampa/kara buz), **ışık haritası + SDF oklüzyonlu far/lamba/siren aydınlatması, kalıcı lastik izi, ısı şeridi, kar parçacıkları, palet-dither-CRT post-işlemi** içeren görsel hattı, **fiziğe bağlı motor/lastik/çarpışma/siren/radyo sesini**, **×2/×3/×4 drift çarpanı, hava (BIG AIR / AIR DRIFT) puanı, ısı (polis ikonları), BUSTED sayacı, görev/XP/modifiye/garaj** sistemini ve **sol/sağ/GAS/FREN-GERİ dokunmatik HUD'unu** uygulayan, **tek HTML dosya** (Three.js/WebGL2 veya Canvas2D + Web Audio, harici ağır dosya yok, localStorage'lı kayıt) hâlinde çalışan, mobil Android WebView/Capacitor'da **60 fps** çalışan tam oyunu yaz. Tüm sayısal parametreleri tek bir `CONFIG` nesnesinden oku ve canlı ayar paneli + telemetri yer paylaşımı + otomatik fizik testleri ekle."*

### 13.3 Dürüst notlar
- Bu belge, videonun **görsel/işitsel çıkarımlarından** ve **gerçek araç dinamiği ilkelerinden** türetilmiştir; hız/ölçü değerleri tahmindir (±%25). Nihai his için **§12 ayar paneli ile kalibrasyon turu zorunludur**.
- Referans oyunun kodu/içeriği kopyalanmamalı; yalnızca **mekanik ilkeleri** (üstten drift, ısı, çarpan, ışık havuzları) uyarlanmalı; görseller/sesler **özgün** üretilmelidir.
