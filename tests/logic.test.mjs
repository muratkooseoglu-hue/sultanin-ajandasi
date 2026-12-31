// Sultanın Ajandası mantık katmanı testleri: node tests/logic.test.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const A = require('../logic.js');

let pass = 0, fail = 0;
function check(ad, kosul, ek) {
  if (kosul) pass++;
  else { fail++; console.log('KALDI: ' + ad + (ek !== undefined ? ' -> ' + JSON.stringify(ek) : '')); }
}
function eq(ad, gelen, beklenen) { check(ad, gelen === beklenen, { gelen, beklenen }); }

const D = A.DAKIKA, S = A.SAAT;
const SIMDI = new Date(2026, 11, 29, 14, 0, 0).getTime(); // 29.12.2026 14:00 yerel
let idSayac = 0;
const idUret = () => 't' + (++idSayac);

function gorev(alanlar) {
  return A.hizliGorev(Object.assign({ isTipi: 'teklif', firma: 'X Metal' }, alanlar), alanlar.olusturma || SIMDI, idUret());
}

/* --- metin ve saat yardımcıları --- */
eq('trNorm Türkçe harfler', A.trNorm('ŞİŞLİ İNŞAAT A.Ş.'), 'sisli insaat a s');
eq('normalSaat 15:00', A.normalSaat('15:00'), '15:00');
eq('normalSaat 15.30', A.normalSaat('15.30'), '15:30');
eq('normalSaat 3 → 15:00 (iş saati)', A.normalSaat('3'), '15:00');
eq('normalSaat 09:05', A.normalSaat('09:05'), '09:05');
eq('normalSaat geçersiz', A.normalSaat('25:99'), '');
eq('saatCikar "saat 16:30 gönder"', A.saatCikar('saat 16:30 gönder'), '16:30');
eq('saatCikar "15.45 teklif"', A.saatCikar('15.45 teklif'), '15:45');
eq('saatCikar "3\'te" → 15:00', A.saatCikar("saat 3'te ara"), '15:00');
eq('saatCikar saat yok', A.saatCikar('raporu gönder'), '');

const ayniGun = A.saatZamani('16:00', SIMDI, false);
eq('saatZamani bugün 16:00', ayniGun, SIMDI + 2 * S);
const gecmis = A.saatZamani('13:00', SIMDI, false);
eq('saatZamani geçmiş saat yarına', gecmis, SIMDI + 23 * S);
const yarin = A.saatZamani('13:00', SIMDI, true);
eq('saatZamani yarın', yarin, SIMDI + 23 * S);

/* --- iş tipleri --- */
eq('revize varsayılan acil', A.tipBilgi('revize').aciliyet, 4);
eq('teklif varsayılan orta', A.tipBilgi('teklif').aciliyet, 3);
eq('rapor-duzelt önem 4', A.tipBilgi('rapor-duzelt').onem, 4);
eq('bilinmeyen tip → diger', A.tipBilgi('yok').key, 'diger');
eq('başlık üretimi', A.baslikUret('revize', 'Y Gıda'), 'Rapor Revizesi — Y Gıda');
eq('başlık firmasız', A.baslikUret('teklif', ''), 'Teklif Hazırla/Gönder');
check('dokuz iş tipi var', A.TIP_SIRASI.length === 9, A.TIP_SIRASI.length);

/* --- hızlı görev --- */
const hg = A.hizliGorev({ isTipi: 'revize', firma: 'Y Gıda', ekAlan: 'İmza', planlanan: SIMDI + 30 * D }, SIMDI, 'h1');
eq('hızlı görev tipi', hg.isTipi, 'revize');
eq('hızlı görev varsayılan aciliyet', hg.aciliyet, 4);
eq('hızlı görev varsayılan önem', hg.onem, 4);
eq('hızlı görev başlık', hg.baslik, 'Rapor Revizesi — Y Gıda');
eq('hızlı görev durum', hg.durum, 'acik');
eq('hızlı görev ek alan', hg.ekAlan, 'İmza');
const hg2 = A.hizliGorev({ isTipi: 'teklif', firma: 'A', aciliyet: 5, onem: 2 }, SIMDI, 'h2');
eq('hızlı görev seçili aciliyet', hg2.aciliyet, 5);
eq('hızlı görev seçili önem', hg2.onem, 2);

/* --- dinamik değerlendirme --- */
const tazeNormal = gorev({ aciliyet: 3, onem: 3, olusturma: SIMDI });
const dTaze = A.degerlendir(tazeNormal, SIMDI);
eq('taze bugün seviyesi', dTaze.seviye, 'bugun');
eq('taze büyüme 1', dTaze.buyume, 1);

const acil1sa = gorev({ isTipi: 'revize', aciliyet: 4, onem: 4, olusturma: SIMDI - 1 * S });
eq('acil 1 saat → panik değil', A.degerlendir(acil1sa, SIMDI).seviye, 'acil');
const acil2sa = gorev({ isTipi: 'revize', aciliyet: 4, onem: 4, olusturma: SIMDI - 2 * S - D });
const dPanik = A.degerlendir(acil2sa, SIMDI);
eq('acil 2+ saat → panik', dPanik.seviye, 'panik');
eq('panik bayrağı', dPanik.panik, true);
check('panik kartı büyür', dPanik.buyume > 1, dPanik.buyume);

const dusukTaze = gorev({ aciliyet: 1, onem: 2, olusturma: SIMDI });
const dusukEski = gorev({ aciliyet: 2, onem: 3, olusturma: SIMDI - 20 * S });
check('acil olmayan eski görev taze düşükten yüksek skorlu', A.degerlendir(dusukEski, SIMDI).skor > A.degerlendir(dusukTaze, SIMDI).skor);
check('eski görev taze acil (4,3) skoruna yaklaşır', A.degerlendir(dusukEski, SIMDI).skor > A.degerlendir(gorev({ aciliyet: 4, onem: 3, olusturma: SIMDI }), SIMDI).skor * 0.8);

/* sıralama: saat gelen > panik > taze acil > normal */
const saatGelen = gorev({ isTipi: 'plan-degisik', firma: 'Z İnşaat', aciliyet: 3, onem: 3, olusturma: SIMDI - 5 * D, planlanan: SIMDI - D });
const dGeldi = A.degerlendir(saatGelen, SIMDI);
eq('saati gelen seviye', dGeldi.seviye, 'geldi');
check('saati gelen büyür', dGeldi.buyume > 1, dGeldi.buyume);
eq('kalanMetni gecikme', A.kalanMetni(-5 * D), '5 dk gecikti');
eq('kalanMetni şimdi', A.kalanMetni(-2000), 'şimdi');
eq('kalanMetni kalan dk', A.kalanMetni(24 * D), '24 dk kaldı');
eq('kalanMetni kalan saat', A.kalanMetni(2 * S + 10 * D), '2 sa 10 dk kaldı');

const yaklasan = gorev({ isTipi: 'rapor-ilet', firma: 'X Metal', aciliyet: 4, onem: 4, olusturma: SIMDI - 10 * D, planlanan: SIMDI + 20 * D });
eq('planlanan 20 dk kala → yaklasiyor', A.degerlendir(yaklasan, SIMDI).seviye, 'yaklasiyor');
const tazeAcil = gorev({ isTipi: 'revize', firma: 'A', aciliyet: 4, onem: 4, olusturma: SIMDI });

const sirali = A.sirala([tazeNormal, tazeAcil, dusukEski, acil2sa, saatGelen, yaklasan], SIMDI);
eq('sırada en üstte saati gelen', sirali[0], saatGelen);
eq('sırada ikinci panik', sirali[1], acil2sa);
eq('yaklaşan taze acilden üstte', sirali.indexOf(yaklasan) < sirali.indexOf(tazeAcil), true);
eq('taze acil, taze normalden üstte', sirali.indexOf(tazeAcil) < sirali.indexOf(tazeNormal), true);
check('eski düşük görevler taze normalin üstünde', sirali.indexOf(dusukEski) < sirali.indexOf(tazeNormal));

const biten = gorev({ aciliyet: 5, onem: 5, olusturma: SIMDI - 30 * S });
biten.durum = 'tamam';
check('tamamlanan görev sıralamada yok', A.sirala([biten, tazeNormal], SIMDI).length === 1);

/* --- aşama ilerletme --- */
const duzelt = A.hizliGorev({ isTipi: 'rapor-duzelt', firma: 'X Metal', not: 'sayfa 3' }, SIMDI - S, 'd1');
const sonraki = A.sonrakiAsama(duzelt, SIMDI);
eq('rapor düzelt → rapor ilet', sonraki.isTipi, 'rapor-ilet');
eq('ilerleyen görev başlığı', sonraki.baslik, 'Rapor Gönderimi — X Metal');
eq('ilerleyen görev yeni aciliyet', sonraki.aciliyet, 4);
check('ilerleyen görev notu', sonraki.not.indexOf('Rapor Düzeltme → Rapor İletme') >= 0, sonraki.not);
eq('fırmasız devam eden revize', A.sonrakiAsama(A.hizliGorev({ isTipi: 'revize', firma: 'Y' }, SIMDI, 'd2'), SIMDI).isTipi, 'rapor-ilet');
eq('teklifin sonraki aşaması yok', A.sonrakiAsama(A.hizliGorev({ isTipi: 'teklif', firma: 'A' }, SIMDI, 'd3'), SIMDI), null);
eq('rapor-iletin sonraki aşaması yok', A.sonrakiAsama(A.hizliGorev({ isTipi: 'rapor-ilet', firma: 'A' }, SIMDI, 'd4'), SIMDI), null);

/* --- yapay zekâ sonucunu göreve çevirme --- */
const hamSonuc = {
  gorevler: [
    { baslik: 'Faturayı muhasebeye ilet', is_tipi: 'odeme', firma: 'M Tedarik', isteyen: 'Hakan Bey (Patron)', aciliyet: 9, onem: 0, sure_ipucu: 'bugün', saat: '15:30', ek_alan: 'Fatura', guven: 1.5, belirsiz: '' },
    { baslik: '', is_tipi: 'bilinmeyen-tip', firma: '', isteyen: '', aciliyet: 'abc', onem: null, sure_ipucu: 'yarın', saat: '09:00', ek_alan: '', guven: -1, belirsiz: 'firma anlaşılmadı' }
  ],
  ozet: 'iki iş'
};
const uretilen = A.analizUygula(hamSonuc, SIMDI, idUret, 'duyulan ham metin');
eq('iki görev üretildi', uretilen.length, 2);
const u0 = uretilen[0];
eq('aciliyet 5e kırpıldı', u0.aciliyet, 5);
eq('önem 1e çekildi', u0.onem, 1);
eq('güven 1e kırpıldı', u0.guven, 1);
eq('planlanan saat bugün 15:30', u0.planlanan, SIMDI + 90 * D);
eq('kaynak ses', u0.kaynak, 'ses');
eq('ham metin taşındı', u0.hamMetin, 'duyulan ham metin');
eq('ek alan taşındı', u0.ekAlan, 'Fatura');
const u1 = uretilen[1];
eq('bilinmeyen tip diger', u1.isTipi, 'diger');
eq('boş başlık otomatik', u1.baslik, 'Görev');
eq('varsayılan aciliyet 3', u1.aciliyet, 3);
eq('güven 0a çekildi', u1.guven, 0);
eq('planlanan yarın 09:00', u1.planlanan, SIMDI + 19 * S);
eq('belirsiz notu taşındı', u1.belirsiz, 'firma anlaşılmadı');
eq('boş sonuç', A.analizUygula({ gorevler: [] }, SIMDI, idUret, '').length, 0);

/* --- yerel analiz (API anahtarsız) --- */
const ayarlar = {
  kisiler: ['Hakan Bey (Patron)', 'Zeynep Hanım'],
  firmalar: ['Y Gıda', 'X Metal', 'ABC Lojistik'],
  terimler: ['rapor', 'revize']
};
const y1 = A.yerelAnaliz("Y Gıda raporunu revize et, patron acil istedi", ayarlar, SIMDI);
eq('yerel: tek görev', y1.gorevler.length, 1);
eq('yerel: tip revize', y1.gorevler[0].is_tipi, 'revize');
eq('yerel: firma bulundu', y1.gorevler[0].firma, 'Y Gıda');
eq('yerel: acil → 5', y1.gorevler[0].aciliyet, 5);
eq('yerel: patron → önem 5', y1.gorevler[0].onem, 5);
eq('yerel: patron isteyen', y1.gorevler[0].isteyen, 'Patron');

const y2 = A.yerelAnaliz('Hakan bey saat 16:30 da X Metal raporunu gönder dedi', ayarlar, SIMDI);
eq('yerel: rapor gönder → rapor-ilet', y2.gorevler[0].is_tipi, 'rapor-ilet');
eq('yerel: isteyen Hakan Bey', y2.gorevler[0].isteyen, 'Hakan Bey (Patron)');
eq('yerel: saat 16:30', y2.gorevler[0].saat, '16:30');
eq('yerel: firma X Metal', y2.gorevler[0].firma, 'X Metal');
eq('yerel: "gönder" bugün → aciliyet 4', y2.gorevler[0].aciliyet, 4);
check('yerel: guven 0.7 üzeri', y2.gorevler[0].guven >= 0.7, y2.gorevler[0].guven);

const y3 = A.yerelAnaliz('raporu düzelt eksik sayfa var', ayarlar, SIMDI);
eq('yerel: rapor düzelt', y3.gorevler[0].is_tipi, 'rapor-duzelt');
eq('yerel: firma yok → belirsiz', y3.gorevler[0].belirsiz, 'Firma adı belirsiz');
check('yerel: firma yoksa güven düşük', y3.gorevler[0].guven < 0.75, y3.gorevler[0].guven);

const y4 = A.yerelAnaliz('yarın planı değiştir Zeynep hanım aradı', ayarlar, SIMDI);
eq('yerel: plan değişik', y4.gorevler[0].is_tipi, 'plan-degisik');
eq('yerel: isteyen Zeynep Hanım', y4.gorevler[0].isteyen, 'Zeynep Hanım');
eq('yerel: yarın → aciliyet düşük', y4.gorevler[0].aciliyet, 2);
eq('yerel: sure ipucu yarın', y4.gorevler[0].sure_ipucu, 'yarin');

const y5 = A.yerelAnaliz('pardon şey faturayı bir ara hallederiz', ayarlar, SIMDI);
eq('yerel: fatura → odeme', y5.gorevler[0].is_tipi, 'odeme');
check('yerel: "bir ara" aciliyeti düşürür', y5.gorevler[0].aciliyet <= 2, y5.gorevler[0].aciliyet);

eq('yerel: boş metin', A.yerelAnaliz('   ', ayarlar, SIMDI).gorevler.length, 0);
eq('yerel: anlamsız metin diger', A.yerelAnaliz('hı hı tamam', ayarlar, SIMDI).gorevler[0].is_tipi, 'diger');
eq('bulEslesme ilk kelime', A.bulEslesme('Hakan beye söyle', ['Hakan Bey (Patron)']), 'Hakan Bey (Patron)');
eq('bulEslesme yok', A.bulEslesme('kimse yok', ['Hakan Bey']), '');

/* yerel analiz + analizUygula uçtan uca */
const uctan = A.analizUygula(y2, SIMDI, idUret, 'Hakan bey saat 16:30 da X Metal raporunu gönder dedi');
eq('uçtan uca planlanan', uctan[0].planlanan, SIMDI + 150 * D);
eq('uçtan uca başlık', uctan[0].baslik, 'Rapor Gönderimi — X Metal');

/* --- devir metni --- */
const tamam1 = gorev({ isTipi: 'rapor-ilet', firma: 'X Metal', aciliyet: 4, onem: 4, olusturma: SIMDI - 4 * S });
tamam1.durum = 'tamam';
tamam1.tamamlanma = SIMDI - 30 * D;
const devir = A.devirMetni([tazeNormal, acil2sa, tamam1], SIMDI);
check('devir başlık', devir.indexOf('Gün Devri (29.12.2026 14:00)') >= 0, devir.slice(0, 60));
check('devir tamamlananlar', devir.indexOf('TAMAMLANANLAR (1)') >= 0 && devir.indexOf('✓ Rapor Gönderimi — X Metal — 13:30') >= 0, devir);
check('devir kalanlar sıralı', devir.indexOf('KALANLAR — öncelik sırasına göre (2)') >= 0, devir);
check('devir panik işareti', devir.indexOf('‼️') >= 0, devir);
check('devirde tamamlanan kalanlarda yok', devir.indexOf('KALANLAR') < devir.indexOf('Rapor Gönderimi') || devir.split('Rapor Gönderimi').length === 2, devir);

/* dün tamamlanan devirde sayılmaz */
const dunTamam = gorev({ isTipi: 'teklif', firma: 'Eski', olusturma: SIMDI - 40 * S });
dunTamam.durum = 'tamam';
dunTamam.tamamlanma = SIMDI - 24 * S;
check('dünkü tamamlanan devirde yok', A.devirMetni([dunTamam], SIMDI).indexOf('TAMAMLANANLAR (0)') >= 0);

/* --- örnek veri --- */
const ornek = A.ornekGorevler(SIMDI, idUret);
eq('beş örnek görev', ornek.length, 5);
const ornekSirali = A.sirala(ornek, SIMDI);
eq('örnekte en üstte saati gelen plan', ornekSirali[0].isTipi, 'plan-degisik');
eq('örnekte ikinci panik revize', ornekSirali[1].isTipi, 'revize');
eq('örnekte saati gelen seviye', A.degerlendir(ornekSirali[0], SIMDI).seviye, 'geldi');
eq('örnekte panik seviye', A.degerlendir(ornekSirali[1], SIMDI).seviye, 'panik');

/* --- bekleme metni --- */
eq('bekleme az önce', A.beklemeMetni(20 * 1000), 'az önce');
eq('bekleme 12 dk', A.beklemeMetni(12 * D), '12 dk');
eq('bekleme 2 sa 5 dk', A.beklemeMetni(125 * D), '2 sa 5 dk');
eq('bekleme 1 gün 3 sa', A.beklemeMetni(27 * S), '1 gün 3 sa');

/* --- öğrenme temizliği ve düzeltme uygulama --- */
eq('gecerliAd belirsiz reddedilir', A.gecerliAd('belirsiz'), '');
eq('gecerliAd Bilinmiyor reddedilir', A.gecerliAd('Bilinmiyor'), '');
eq('gecerliAd gerçek ad korunur', A.gecerliAd('  Teknorot  '), 'Teknorot');
const adlar = A.adListesi(['belirsiz', 'Ali', 'ali', 'Yok', 'Ayşe', 'Ali']);
eq('adListesi geçersizleri ve tekrarı atar', adlar.join(','), 'Ali,Ayşe');
eq('bulEslesme belirsiz kişiyi eşleştirmez', A.bulEslesme('belirsiz bir şey', ['belirsiz']), '');

const duzListe = [
  { ham: 'teknorot raporu gönder', alan: 'firma', eski: 'Teknorot', yeni: 'Teknorot A.Ş.', zaman: 1 },
  { ham: '', alan: 'isteyen', eski: 'Patron', yeni: 'Hakan Bey (Patron)', zaman: 2 },
  { ham: '', alan: 'isTipi', eski: 'diger', yeni: 'teklif', zaman: 3 }
];
const dz1 = A.duzeltmeUygula({ isTipi: 'diger', firma: '', isteyen: 'Patron' }, duzListe, 'Teknorot raporu gönder dedi');
eq('düzeltme firma uygular', dz1.firma, 'Teknorot A.Ş.');
eq('düzeltme isteyen uygular', dz1.isteyen, 'Hakan Bey (Patron)');
eq('düzeltme iş tipi uygular', dz1.isTipi, 'teklif');
const dz2 = A.duzeltmeUygula({ isTipi: 'odeme', firma: 'X Metal', isteyen: '' }, duzListe, 'başka bir cümle');
eq('alakasız metinde firma düzeltmesi uygulanmaz', dz2.firma, 'X Metal');
const dz3 = A.duzeltmeUygula({ isTipi: 'diger', firma: '', isteyen: 'Patron' }, [{ alan: 'isteyen', eski: 'Patron', yeni: 'belirsiz' }], '');
eq('düzeltme geçersiz adı yazmaz', dz3.isteyen, 'Patron');

const ogrAyarlar = Object.assign({}, ayarlar, { duzeltmeler: [{ ham: 'Y Gıda raporunu revize et', alan: 'firma', eski: 'Y Gıda', yeni: 'Y Gıda A.Ş.', zaman: 1 }] });
const y6 = A.yerelAnaliz('Y Gıda raporunu revize et', ogrAyarlar, SIMDI);
eq('yerel analiz öğrenilen düzeltmeyi uygular', y6.gorevler[0].firma, 'Y Gıda A.Ş.');
check('yerel analiz başlığı düzeltmeye göre güncellenir', y6.gorevler[0].baslik.indexOf('Y Gıda A.Ş.') >= 0, y6.gorevler[0].baslik);

/* --- arama ve filtre --- */
const fGorevler = [
  gorev({ isTipi: 'revize', firma: 'X Metal', aciliyet: 4, onem: 4, olusturma: SIMDI - 3 * S }),
  gorev({ isTipi: 'teklif', firma: 'ABC Lojistik', aciliyet: 2, onem: 2, olusturma: SIMDI }),
  gorev({ isTipi: 'rapor-ilet', firma: 'Y Gıda', aciliyet: 3, onem: 3, olusturma: SIMDI, planlanan: SIMDI + 2 * S }),
  A.hizliGorev({ isTipi: 'diger', firma: 'Z', guven: 0.4, baslik: 'Belirsiz iş' }, SIMDI, 'f4')
];
eq('filtre tümü', A.filtrele(fGorevler, SIMDI, 'tumu', '').length, 4);
eq('filtre acil', A.filtrele(fGorevler, SIMDI, 'acil', '').length, 1);
eq('filtre zamanlı', A.filtrele(fGorevler, SIMDI, 'zamanli', '').length, 1);
eq('filtre kontrol et', A.filtrele(fGorevler, SIMDI, 'kontrol', '').length, 1);
eq('arama firma', A.filtrele(fGorevler, SIMDI, 'tumu', 'y gida')[0].firma, 'Y Gıda');
eq('arama Türkçe büyük/küçük', A.filtrele(fGorevler, SIMDI, 'tumu', 'LOJİSTİK').length, 1);
eq('arama eşleşmezse boş', A.filtrele(fGorevler, SIMDI, 'tumu', 'olmayan kelime').length, 0);

const y7 = A.yerelAnaliz('raporu düzelt eksik sayfa var', Object.assign({}, ayarlar, {
  duzeltmeler: [{ ham: '', alan: 'isTipi', eski: 'rapor-duzelt', yeni: 'musteri', zaman: 1 }]
}), SIMDI);
eq('düzeltme iş tipini değiştirir', y7.gorevler[0].is_tipi, 'musteri');
eq('firma gerekmeyen tipte belirsiz firma notu kalkar', y7.gorevler[0].belirsiz, '');
const y8 = A.yerelAnaliz('Y Gıda raporunu revize et', Object.assign({}, ayarlar, {
  duzeltmeler: [{ ham: 'Y Gıda raporunu revize et', alan: 'firma', eski: 'Y Gıda', yeni: 'Y Gıda A.Ş.', zaman: 1 }]
}), SIMDI);
eq('düzeltme sonrası başlık firma adıyla yenilenir', y8.gorevler[0].baslik, 'Rapor Revizesi — Y Gıda A.Ş.');

/* --- yeni: sabitleme, sıralama, filtre, erteleme, tekrar, mükerrer, not geçmişi, uyarı, yedek --- */
const sabitG = gorev({ isTipi: 'teklif', firma: 'Sabit A', aciliyet: 1, onem: 1, olusturma: SIMDI });
sabitG.sabit = true;
eq('sabit görev en üstte', A.sirala([tazeNormal, saatGelen, sabitG], SIMDI)[0], sabitG);
const yeniA = gorev({ isTipi: 'teklif', firma: 'A', olusturma: SIMDI - 5 * S });
const yeniB = gorev({ isTipi: 'teklif', firma: 'B', olusturma: SIMDI });
eq('en yeni sıralama ilk', A.sirala([yeniA, yeniB], SIMDI, 'yeni')[0], yeniB);
const firmaSirali = A.sirala([gorev({ isTipi: 'teklif', firma: 'Zeta' }, SIMDI, 'fz1'), gorev({ isTipi: 'teklif', firma: 'Alfa' }, SIMDI, 'fz2')], SIMDI, 'firma');
eq('firma sıralaması A önce', firmaSirali[0].firma, 'Alfa');
eq('filtre sabit', A.filtrele([sabitG, tazeNormal], SIMDI, 'sabit', '').length, 1);
eq('filtre saati gelen', A.filtrele([saatGelen, tazeNormal], SIMDI, 'geldi', '').length, 1);

const ertG = gorev({ isTipi: 'teklif', firma: 'E' });
A.ertele(ertG, SIMDI, '10dk');
eq('ertele 10 dk', ertG.planlanan, SIMDI + 10 * D);
A.ertele(ertG, SIMDI, '1sa');
eq('ertele 1 saat', ertG.planlanan, SIMDI + S);
A.ertele(ertG, SIMDI, 'yarin09');
eq('ertele yarın 09:00', new Date(ertG.planlanan).getHours(), 9);
eq('ertelemeZamani geçersiz', A.ertelemeZamani(ertG, SIMDI, 'yok'), null);

const tekG = gorev({ isTipi: 'teklif', firma: 'T', planlanan: SIMDI });
tekG.tekrar = 'gunluk';
const tekSonraki = A.tekrarSonraki(tekG, SIMDI, 'yeni1');
eq('tekrar yeni id', tekSonraki.id, 'yeni1');
eq('tekrar günlük planlanan', tekSonraki.planlanan, SIMDI + A.GUN);
eq('tekrar durum açık', tekSonraki.durum, 'acik');
eq('tekrarsız null', A.tekrarSonraki(gorev({}), SIMDI, 'x'), null);
const haftaG = gorev({ isTipi: 'teklif', firma: 'T', planlanan: SIMDI - 10 * A.GUN });
haftaG.tekrar = 'haftalik';
check('haftalık geçmiş tarih ileri atılır', A.tekrarSonraki(haftaG, SIMDI, 'y2').planlanan > SIMDI);
const ayG = gorev({ isTipi: 'teklif', firma: 'T', planlanan: SIMDI });
ayG.tekrar = 'aylik';
const aySonraki = A.tekrarSonraki(ayG, SIMDI, 'y3').planlanan;
check('aylık tekrar bir ay sonraya düşer', aySonraki > SIMDI + 27 * A.GUN && aySonraki < SIMDI + 32 * A.GUN, new Date(aySonraki).toISOString());
eq('tekrar adı', A.tekrarAd('haftalik'), 'Haftalık');

eq('mükerrer aynı firma ve tip', A.mukerrerBul([gorev({ isTipi: 'teklif', firma: 'X Metal' }, SIMDI, 'm1')], { isTipi: 'teklif', firma: 'x metal' }).firma, 'X Metal');
eq('mükerrer farklı tip yok', A.mukerrerBul([gorev({ isTipi: 'teklif', firma: 'X Metal' }, SIMDI, 'm2')], { isTipi: 'revize', firma: 'X Metal' }), null);
const tamamMuk = gorev({ isTipi: 'teklif', firma: 'X Metal' }, SIMDI, 'm3');
tamamMuk.durum = 'tamam';
eq('tamamlanan mükerrer sayılmaz', A.mukerrerBul([tamamMuk], { isTipi: 'teklif', firma: 'X Metal' }), null);

const notG = gorev({ isTipi: 'teklif', firma: 'N' }, SIMDI, 'n1');
notG.not = 'ilk not';
A.notGuncelle(notG, 'ikinci not', SIMDI);
eq('not güncellendi', notG.not, 'ikinci not');
eq('not geçmişi tutuldu', notG.notGecmisi[0].not, 'ilk not');
A.notGuncelle(notG, 'ikinci not', SIMDI);
eq('aynı not geçmişe eklenmez', notG.notGecmisi.length, 1);

const ug = gorev({ isTipi: 'teklif', firma: 'U', planlanan: SIMDI - D }, SIMDI, 'u1');
check('saati gelen uyarı listesinde', A.saatiGelenler([ug], SIMDI).length === 1);
ug.uyariVerildi = true;
eq('görülen uyarı listede değil', A.saatiGelenler([ug], SIMDI).length, 0);

const yedek = A.yedekDogrula({
  gorevler: [tazeNormal, null],
  ayarlar: { kisiler: ['Ali', 'belirsiz'], firmalar: ['X Metal'], gruplar: [{ ad: 'Mekanik', kisiler: ['Ali'] }] },
  ogrenme: { kisiler: ['Veli'], duzeltmeler: [{ alan: 'firma', yeni: 'Y' }, { alan: 'yok', yeni: 'Z' }] }
});
eq('yedek görevleri alır', yedek.gorevler.length, 1);
eq('yedek kişileri temizler', yedek.ayarlar.kisiler.join(','), 'Ali');
eq('yedek grupları taşır', yedek.ayarlar.gruplar.length, 1);
eq('yedek düzeltmeleri süzer', yedek.ogrenme.duzeltmeler.length, 1);
eq('geçersiz yedek null', A.yedekDogrula({}), null);
eq('sürüm 1.6.0', A.SURUM, '1.6.0');

console.log(pass + ' kontrol geçti, ' + fail + ' kaldı.');
process.exit(fail ? 1 : 0);
