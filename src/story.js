import { at } from './roads.js';

export const CAST = {
  deniz: { name: 'Deniz • Gece Frekansı', color: '#b06bff' },
  elif: { name: 'Elif', color: '#35c9a5' },
  rifat: { name: 'Rıfat Usta (kaset)', color: '#ffb23d' },
  demirkan: { name: 'Komiser Demirkan', color: '#ff4d5e' },
  telsiz: { name: 'Polis Telsizi', color: '#4da3ff' },
  sen: { name: 'Sen • Mert', color: '#e8ecf4' },
};
const P = (i, j, dx = 0, dz = 0) => ({ x: at(i, j).x + dx, z: at(i, j).z + dz });

export const INTRO = 'İstanbul’u andıran iki yakalı bir şehir. Rıfat Usta’nın oto tamirhanesi, Demirkan İnşaat’ın yıkım listesinde. Usta bir gece kayboldu. Geriye çırağı Mert’e kalan tek şey: 1971 model kiremit rengi Şahin ve torpidodaki bir kaset.';

/* goal türleri: reach | escape | collect | tail */
export const CHAPTERS = [
  { id: 1, title: 'Emanet', place: 'Eski Çarşı → Meydan', tod: 'sunset', reward: 500, start: P(0, 3), goal: { type: 'reach', to: [P(3, 3, 0, 0)], time: 110 },
    brief: 'Usta’nın Şahin’i sende. Kaseti plakçı Elif’e götür. Arabaya alış: gaz, fren, el freni.',
    before: [['rifat', 'Mert… bu kaseti dinliyorsan işler ters gitti demektir. Şahin sana emanet. Kaseti Elif’e götür.'], ['deniz', 'Gece Frekansı’ndan herkese iyi akşamlar. Bu şarkı, yolda kalanlara.']],
    during: [[6, 'sen', 'Hadi emektar, utandırma beni.'], [16, 'deniz', 'Meydan tarafında trafik akıcı. Makas atanlara selam olsun, atmayanlara daha çok.']],
    after: [['elif', 'Babamın sesi bu… Kasetin devamı dört parçaya bölünmüş. Ve Demirkan’ın adamları da duymuş.']] },
  { id: 2, title: 'İlk Siren', place: 'Ana Bulvar', tod: 'sunset', reward: 800, start: P(3, 2), goal: { type: 'escape', wanted: 2, time: 150 },
    brief: 'Komiser Demirkan peşine ekip taktı. Görüş alanından çık, yıldızlar sönene kadar saklan.',
    before: [['telsiz', 'Tüm ekiplere: kiremit rengi Şahin, plaka 34 ŞHN 71. Durdurun.'], ['deniz', 'Mert, ben Deniz. Ara sokaklar dostun. Gözden kaybol, sirenler yorulur.']],
    during: [[10, 'demirkan', 'O kaseti bana ver evlat, kimsenin canı yanmasın.'], [25, 'deniz', 'Köşeyi dön, düz gitme. Seni görmedikleri sürece kazanıyorsun.']],
    after: [['deniz', 'İzini kaybettiler! Sende bu yetenek varken radyoya haber yetişmez.']] },
  { id: 3, title: 'Dört Parça', place: 'Eski Çarşı, yağmur', tod: 'rain', reward: 900, start: P(1, 2), goal: { type: 'collect', items: [P(1, 3), P(0, 2), P(0, 1, 0, -60), P(2, 0)], time: 170 },
    brief: 'Usta kasetin parçalarını dört dosta bırakmış. Yağmurlu sokaklarda süre dolmadan hepsini topla. Zemin kaygan.',
    before: [['elif', 'Kahveci, sahaf, simitçi, bir de eski bekçi. Babam kimseye tek başına güvenmezdi.']],
    during: [[8, 'sen', 'Yol cam gibi. Gazı yumuşak ver.'], [30, 'elif', 'Acele et, dükkânlar kapanıyor.']],
    after: [['rifat', '…Demirkan, yıkım ruhsatlarını sahte imzayla çıkardı. Kanıt karşı yakada, verici binasında.']] },
  { id: 4, title: 'Karşı Yaka', place: 'Boğaz Köprüsü', tod: 'night', reward: 1200, start: P(3, 2), goal: { type: 'reach', to: [P(4, 2), P(5, 2), P(6, 1)], time: 100, wanted: 2 },
    brief: 'Köprüden karşıya geç. Ekipler uyanık, süre kısa. Nitroyu düzlüğe sakla.',
    before: [['deniz', 'Köprü şu an açık ama uzun sürmez. Gazla, ben telsizi dinliyorum.']],
    during: [[9, 'telsiz', 'Şahin köprü istikametinde. Ekip 34, önünü kesin.'], [24, 'deniz', 'Işıklara bak Mert. Şehir buradan bambaşka görünüyor, değil mi?']],
    after: [['elif', 'Geçtin! Ama Demirkan’ın siyah minibüsü kanıt kutusunu taşıyor.']] },
  { id: 5, title: 'Siyah Minibüs', place: 'İş Merkezi', tod: 'day', reward: 1400, start: P(6, 2), goal: { type: 'tail', time: 120 },
    brief: 'Minibüsü takip et ve üç kez sertçe çarparak durdur. Gözden kaybetme.',
    before: [['elif', 'Kutu o minibüste. Nereye gittiğini bilmiyoruz, kaçırma!']],
    during: [[7, 'sen', 'Kusura bakma kaporta, bu iş çizilmeden olmaz.'], [28, 'demirkan', 'Sür! Sakın durma!']],
    after: [['sen', 'Kutu bizde. İçinde defterler, imzalar… hepsi burada.'], ['demirkan', 'Sen bittin evlat. Bütün şehir seni arayacak.']] },
  { id: 6, title: 'Abluka', place: 'Doğu Yakası', tod: 'night', reward: 1800, start: P(6, 2), goal: { type: 'escape', wanted: 4, time: 210 },
    brief: 'Dört yıldız. Yol barikatları ve helikopter. Köprüler, ara yollar, ne gerekiyorsa.',
    before: [['telsiz', 'Kod kırmızı. Hava desteği kalktı. Barikat kurun.'], ['deniz', 'Helikopter geldi. Işığından kaç, hız tek başına yetmez.']],
    during: [[20, 'deniz', 'Barikat görürsen kenarından sıyır ya da geri dön. Cesaret güzel, akıl daha güzel.']],
    after: [['deniz', 'İnanılmaz! Canlı yayında anlatsam kimse inanmaz. Aslında… anlatacağım.']] },
  { id: 7, title: 'Canlı Yayın', place: 'Verici Kulesi', tod: 'rain', reward: 2000, start: P(7, 4), goal: { type: 'reach', to: [P(6, 2), P(5, 1), { x: 620, z: -332 }], time: 120, wanted: 3 },
    brief: 'Kanıtları verici binasına yetiştir. Deniz bütün şehre yayınlayacak.',
    before: [['deniz', 'Mikrofon hazır. Sen kutuyu getir, gerisini ben şehre duyururum.']],
    during: [[12, 'demirkan', 'O yayını keserim! Tüm birimler vericiye!'], [34, 'elif', 'Babamdan haber var: yaşıyor! Eski vapur iskelesinde.']],
    after: [['deniz', 'Sevgili dinleyiciler, bu gece size bir ustanın hikâyesini anlatacağım. İmzalarıyla birlikte.']] },
  { id: 8, title: 'Son Gece', place: 'İki Köprü', tod: 'night', reward: 4000, start: P(6, 0), goal: { type: 'reach', to: [P(5, 0), P(4, 0), P(3, 2), P(4, 2), P(5, 2), P(5, 4)], time: 230, wanted: 5 },
    brief: 'Usta’yı almaya iskeleye. Demirkan’ın son kozu: bütün şehir. İki köprüyü de geç.',
    before: [['demirkan', 'Yayın mayın… Sen o iskeleye varamayacaksın.'], ['deniz', 'Mert, bütün şehir radyoda. Bu gece herkes senin tarafında. Sür!']],
    during: [[18, 'telsiz', 'Merkez: Komiser Demirkan hakkında yakalama kararı… tekrar ediyorum…'], [50, 'elif', 'Babam seni bekliyor. Şahin’in sesini tanırmış.']],
    after: [['rifat', 'Emaneti iyi korumuşsun evlat. Kaportası biraz yamulmuş ama… o düzelir.'], ['deniz', 'Demirkan gözaltında, tamirhane yerinde. Bu şarkı Şahin’e.']] },
];
export const CHASE_LINES = ['Telsizde adın geçiyor, gözünü dört aç.', 'Sirenler yaklaşıyor. Turbo FM’i açtım, ayağını gazdan çekme.', 'Bir yıldız daha… Ara sokaklar seni bekliyor.'];
export const COP_LINES = ['Şahin görüldü, takipteyiz.', 'Şüpheli araç hız yapıyor, destek istiyoruz.', 'Sağa çek! Hemen sağa çek!'];
