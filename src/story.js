export const CAST = {
  deniz: { name: 'Deniz • Gece Frekansı', color: '#b06bff' },
  elif: { name: 'Elif', color: '#35c9a5' },
  rifat: { name: 'Rıfat Usta (kaset)', color: '#ffb23d' },
  demirkan: { name: 'Komiser Demirkan', color: '#ff4d5e' },
  telsiz: { name: 'Polis Telsizi', color: '#4da3ff' },
  sen: { name: 'Sen • Mert', color: '#e8ecf4' },
};
/* konumlar gerçek koordinat: [enlem, boylam] */

export const INTRO = 'İstanbul, Haliç’in iki yakası. Süleymaniye’deki Rıfat Usta’nın oto tamirhanesi, Demirkan İnşaat’ın yıkım listesinde. Usta bir gece kayboldu. Geriye çırağı Mert’e kalan tek şey: 1971 model kiremit rengi Şahin ve torpidodaki bir kaset.';

/* goal türleri: reach | escape | collect | tail */
export const CHAPTERS = [
  { id: 1, title: 'Emanet', place: 'Süleymaniye → Eminönü', tod: 'sunset', reward: 500, start: [41.0150, 28.9652], goal: { type: 'reach', to: [[41.0172, 28.9702]] },
    brief: 'Usta’nın Şahin’i sende. Kaseti plakçı Elif’e götür. Arabaya alış: gaz, fren, el freni.',
    before: [['rifat', 'Mert… bu kaseti dinliyorsan işler ters gitti demektir. Şahin sana emanet. Kaseti Elif’e götür.'], ['deniz', 'Gece Frekansı’ndan herkese iyi akşamlar. Bu şarkı, yolda kalanlara.']],
    during: [[6, 'sen', 'Hadi emektar, utandırma beni.'], [16, 'deniz', 'Meydan tarafında trafik akıcı. Makas atanlara selam olsun, atmayanlara daha çok.']],
    after: [['elif', 'Babamın sesi bu… Kasetin devamı dört parçaya bölünmüş. Ve Demirkan’ın adamları da duymuş.']] },
  { id: 2, title: 'İlk Siren', place: 'Ragıp Gümüşpala Caddesi', tod: 'sunset', reward: 800, start: [41.0176, 28.9688], goal: { type: 'escape', wanted: 2, time: 150 },
    brief: 'Komiser Demirkan peşine ekip taktı. Görüş alanından çık, yıldızlar sönene kadar saklan.',
    before: [['telsiz', 'Tüm ekiplere: kiremit rengi Şahin, plaka 34 ŞHN 71. Durdurun.'], ['deniz', 'Mert, ben Deniz. Ara sokaklar dostun. Gözden kaybol, sirenler yorulur.']],
    during: [[10, 'demirkan', 'O kaseti bana ver evlat, kimsenin canı yanmasın.'], [25, 'deniz', 'Köşeyi dön, düz gitme. Seni görmedikleri sürece kazanıyorsun.']],
    after: [['deniz', 'İzini kaybettiler! Sende bu yetenek varken radyoya haber yetişmez.']] },
  { id: 3, title: 'Dört Parça', place: 'Tahtakale • Mahmutpaşa • Vefa', tod: 'rain', reward: 900, start: [41.0167, 28.9678], goal: { type: 'collect', items: [[41.0130, 28.9706], [41.0115, 28.9655], [41.0164, 28.9602], [41.0200, 28.9612]] },
    brief: 'Usta kasetin parçalarını dört dosta bırakmış. Yağmurlu sokaklarda süre dolmadan hepsini topla. Zemin kaygan.',
    before: [['elif', 'Kahveci, sahaf, simitçi, bir de eski bekçi. Babam kimseye tek başına güvenmezdi.']],
    during: [[8, 'sen', 'Yol cam gibi. Gazı yumuşak ver.'], [30, 'elif', 'Acele et, dükkânlar kapanıyor.']],
    after: [['rifat', '…Demirkan, yıkım ruhsatlarını sahte imzayla çıkardı. Kanıt yayınlanmalı. Verici Galata Kulesi’nin dibinde.']] },
  { id: 4, title: 'Karşı Yaka', place: 'Galata Köprüsü • Karaköy', tod: 'night', reward: 1200, start: [41.0170, 28.9712], goal: { type: 'reach', to: [[41.0201, 28.9731], [41.0229, 28.9752], [41.0262, 28.9818]], wanted: 2 },
    brief: 'Galata Köprüsü’nden karşıya geç. Ekipler uyanık, süre kısa. Nitroyu düzlüğe sakla.',
    before: [['deniz', 'Köprü şu an açık ama uzun sürmez. Gazla, ben telsizi dinliyorum.']],
    during: [[9, 'telsiz', 'Şahin köprü istikametinde. Ekip 34, önünü kesin.'], [24, 'deniz', 'Işıklara bak Mert. Şehir buradan bambaşka görünüyor, değil mi?']],
    after: [['elif', 'Geçtin! Ama Demirkan’ın siyah minibüsü kanıt kutusunu taşıyor.']] },
  { id: 5, title: 'Siyah Minibüs', place: 'Tophane • Meclis-i Mebusan', tod: 'day', reward: 1400, start: [41.0268, 28.9815], goal: { type: 'tail', time: 130 },
    brief: 'Minibüsü takip et ve üç kez sertçe çarparak durdur. Gözden kaybetme.',
    before: [['elif', 'Kutu o minibüste. Nereye gittiğini bilmiyoruz, kaçırma!']],
    during: [[7, 'sen', 'Kusura bakma kaporta, bu iş çizilmeden olmaz.'], [28, 'demirkan', 'Sür! Sakın durma!']],
    after: [['sen', 'Kutu bizde. İçinde defterler, imzalar… hepsi burada.'], ['demirkan', 'Sen bittin evlat. Bütün şehir seni arayacak.']] },
  { id: 6, title: 'Abluka', place: 'Şişhane • Tepebaşı', tod: 'night', reward: 1800, start: [41.0288, 28.9732], goal: { type: 'escape', wanted: 4, time: 210 },
    brief: 'Dört yıldız. Yol barikatları ve helikopter. Köprüler, ara yollar, ne gerekiyorsa.',
    before: [['telsiz', 'Kod kırmızı. Hava desteği kalktı. Barikat kurun.'], ['deniz', 'Helikopter geldi. Işığından kaç, hız tek başına yetmez.']],
    during: [[20, 'deniz', 'Barikat görürsen kenarından sıyır ya da geri dön. Cesaret güzel, akıl daha güzel.']],
    after: [['deniz', 'İnanılmaz! Canlı yayında anlatsam kimse inanmaz. Aslında… anlatacağım.']] },
  { id: 7, title: 'Canlı Yayın', place: 'Cihangir → Galata Kulesi', tod: 'rain', reward: 2000, start: [41.0315, 28.9828], goal: { type: 'reach', to: [[41.0262, 28.9818], [41.0229, 28.9752], [41.0254, 28.9741]], wanted: 3 },
    brief: 'Kanıtları Galata Kulesi’nin dibindeki vericiye yetiştir. Deniz bütün şehre yayınlayacak.',
    before: [['deniz', 'Mikrofon hazır. Sen kutuyu getir, gerisini ben şehre duyururum.']],
    during: [[12, 'demirkan', 'O yayını keserim! Tüm birimler Galata’ya!'], [34, 'elif', 'Babamdan haber var: yaşıyor! Karaköy iskelesinde.']],
    after: [['deniz', 'Sevgili dinleyiciler, bu gece size bir ustanın hikâyesini anlatacağım. İmzalarıyla birlikte.']] },
  { id: 8, title: 'Son Gece', place: 'Atatürk ve Galata köprüleri', tod: 'night', reward: 4000, start: [41.0262, 28.9728], goal: { type: 'reach', to: [[41.0233, 28.9656], [41.0196, 28.9612], [41.0172, 28.9702], [41.0201, 28.9731], [41.0222, 28.9757]], wanted: 5 },
    brief: 'Usta’yı almaya iskeleye. Demirkan’ın son kozu: bütün şehir. İki köprüyü de geç.',
    before: [['demirkan', 'Yayın mayın… Sen o iskeleye varamayacaksın.'], ['deniz', 'Mert, bütün şehir radyoda. Bu gece herkes senin tarafında. Sür!']],
    during: [[18, 'telsiz', 'Merkez: Komiser Demirkan hakkında yakalama kararı… tekrar ediyorum…'], [50, 'elif', 'Babam seni bekliyor. Şahin’in sesini tanırmış.']],
    after: [['rifat', 'Emaneti iyi korumuşsun evlat. Kaportası biraz yamulmuş ama… o düzelir.'], ['deniz', 'Demirkan gözaltında, tamirhane yerinde. Bu şarkı Şahin’e.']] },
];
export const CHASE_LINES = ['Telsizde adın geçiyor, gözünü dört aç.', 'Sirenler yaklaşıyor. Turbo FM’i açtım, ayağını gazdan çekme.', 'Bir yıldız daha… Ara sokaklar seni bekliyor.'];
export const COP_LINES = ['Şahin görüldü, takipteyiz.', 'Şüpheli araç hız yapıyor, destek istiyoruz.', 'Sağa çek! Hemen sağa çek!'];

/* telsiz: {s} cadde, {h} mahalle */
export const RADIO_CHASE = [
  'Merkez, şüpheli Şahin {s} üzerinde. Egzozu {h} muhtarlığından duyuluyor.',
  'Tüm ekipler {h}! {s} üzerinde bir Şahin, kendini uçak sanıyor.',
  'Merkez, araç {s} istikametinde yan yan gidiyor. Düz gitmeyi unutmuş olabilir.',
  '{s} üzerinde takipteyiz amirim. Plakayı okuyamıyorum, egzoz dumanından.',
  '{h} ekibi, Şahin size doğru geliyor. Çayınızı bırakın, kaldırımdan inmeyin.',
  'Merkez, şüphelinin aracı o kadar basık ki {s} üzerindeki logar kapaklarını topluyor.',
  'Amirim {s} köşesindeki simitçi ifade verdi: “Abi rüzgârından simit sattım” diyor.',
  'Dikkat, Şahin {h} içinde. Arkasında stututu sesi, önünde hayalleri var.',
  'Ekip on yedi, {s} girişine barikat kurun. Bariyer yoksa pazar tezgâhı da olur.',
];
export const RADIO_CALM = [
  'Merkez, {h} sakinlerinden ihbar: biri gece gece ara gaz veriyor.',
  '{s} üzerinde modifiyeli bir Şahin bildirildi. Camında yazı var, altında karizma.',
  'Merkez, {s} esnafı soruyor: o patlayan egzoz mu, düğün mü?',
  '{h} devriyesi, kahvehane önünden bir Şahin geçti, okey taşları yerinden oynadı.',
  'Amirim {s} trafiği normal. Bir kedi yaya geçidini kullandı, tebrik ettik.',
];
export const RADIO_CRASH = [
  'Merkez, {s} üzerinde kaza sesi. Kaporta ustasına iş çıktı.',
  '{h} ekibi bildiriyor: tamponun biri yolda, sahibi yoluna devam ediyor.',
];
export const RADIO_FIRE = 'Merkez, {s} üzerinde araç alev alıyor! Şoför hâlâ gaza basıyor, itfaiyeyi gönderin.';
