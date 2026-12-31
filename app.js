/* app.js — Sultanın Ajandası arayüzü, kayıt, yapay zekâ akışı, pencere denetimi */
(function () {
  'use strict';

  var L = window.SultanLogic;
  var GOREV_ANAHTAR = 'sultan.gorevler.v1';
  var HATIRLATMA_ANAHTAR = 'sultan.hatirlatmalar.v1';
  var YEREL_ANAHTAR = 'sultan.yerel.v1';
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var hatirlatmaBildirilen = {};
  var PENCERE_ANAHTAR = 'sultan.pencere.v1';
  var PENCERE_GENISLIK = 440;
  var GENISLIK_SECENEKLERI = [400, 440, 520];
  var YAZI_SECENEKLERI = [{ k: 'kucuk', ad: 'Küçük' }, { k: 'normal', ad: 'Normal' }, { k: 'buyuk', ad: 'Büyük' }];
  var ERTELEMELER = [{ k: '10dk', ad: '+10 dk' }, { k: '1sa', ad: '+1 saat' }, { k: 'yarin09', ad: 'Yarın 09:00' }];
  var KENAR_PAY = 4;
  var SPOT_SN = 3000;
  var VARSAYILAN_MODEL = 'gemini-3.5-flash-lite';
  var SAYDAMLIK = 242;          /* panel açıkken pencere saydamlığı (0-255); 242 = hafif saydam, yazılar okunaklı kalır */
  var KENAR_BEKLEME_MS = 500;   /* fare kenar izinde bu süre kalınca panel açılır */
  var KENAR_SOGUMA_MS = 1500;   /* panel kapandıktan sonra bu süre boyunca kendiliğinden açılmaz */
  var VARSAYILAN_AYARLAR = { kisiler: [], firmalar: [], terimler: [], model: VARSAYILAN_MODEL, kullaniciRolu: 'sekreter/asistan' };

  /* Görev Ekle penceresindeki çoktan seçmeli zaman seçenekleri */
  var ZAMAN_SECENEKLERI = [
    { k: 'suresiz', ad: 'Süresiz' },
    { k: '10dk', ad: '10 dakika sonra', dk: 10 },
    { k: '30dk', ad: '30 dakika sonra', dk: 30 },
    { k: '1sa', ad: '1 saat sonra', dk: 60 },
    { k: '2sa', ad: '2 saat sonra', dk: 120 },
    { k: 'bugun17', ad: 'Bugün 17:00', saat: '17:00' },
    { k: 'yarin09', ad: 'Yarın 09:00', saat: '09:00', yarin: true },
    { k: 'ozel', ad: 'Saat seç…' }
  ];
  var ONCELIK_SECENEKLERI = [
    { ac: 5, on: 4, ad: 'Çok acil' },
    { ac: 4, on: 4, ad: 'Acil' },
    { ac: 3, on: 3, ad: 'Bugün' },
    { ac: 2, on: 2, ad: 'Normal' }
  ];
  var ONEM_SECENEKLERI = [
    { on: 5, ad: 'Çok önemli' },
    { on: 4, ad: 'Önemli' },
    { on: 3, ad: 'Normal' },
    { on: 2, ad: 'Düşük' }
  ];
  /* Mühendis ekibi ve patronlar: "Kim istedi?" bölümünde gruplu gösterilir. */
  var PERSONEL_GRUPLARI = [
    { ad: 'Mekanik', kisiler: ['Murat', 'Erşah', 'Berkcan', 'Mehmet'] },
    { ad: 'Elektrik', kisiler: ['Mertkan', 'Fahrettin', 'Tansel'] },
    { ad: 'Patronlar', kisiler: ['Yasin Bey', 'Serhan Bey'] }
  ];

  function bosKayit() {
    return { aktif: false, kaydedici: null, akis: null, parcalar: [], tanima: null, kesin: '', ara: '', basla: 0, zamanlayici: null };
  }
  function bosEkle() {
    return { isTipi: 'teklif', firma: '', isteyen: '', kisiYeni: '', aciliyet: null, onem: null, ekAlan: '', not: '', zaman: 'suresiz', saat: '' };
  }
  var FILTRELER = [
    { k: 'tumu', ad: 'Tümü' },
    { k: 'acil', ad: 'Acil' },
    { k: 'zamanli', ad: 'Zamanlı' },
    { k: 'sabit', ad: 'Sabit' },
    { k: 'geldi', ad: 'Saati gelen' },
    { k: 'kontrol', ad: 'Kontrol et' }
  ];
  var ALAN_ADLARI = { isTipi: 'İş tipi', firma: 'Firma', isteyen: 'İsteyen' };

  var durum = {
    gorevler: [],
    hatirlatmalar: [],
    hatirlatma: { id: '', baslik: '', tarih: '', saat: '', tekrar: '', not: '' },
    ayarlar: Object.assign({}, VARSAYILAN_AYARLAR),
    ogrenme: { kisiler: [], firmalar: [], terimler: [], duzeltmeler: [], duzeltmeSayisi: 0, toplamDuzeltme: 0, eklemeSayisi: 0, terimSayisi: 0 },
    anahtarVar: false,
    sunucuVar: true,
    sonFirma: '',
    ekle: bosEkle(),
    kayit: bosKayit(),
    mesgul: false,
    yeniIdler: {},
    filtre: 'tumu',
    arama: '',
    taslaklar: [],
    taslakUyari: '',
    taslakOzet: '',
    taslakMetin: '',
    oncekiFiltreVar: false,
    ctx: null,
    sonImza: null,
    sonUstId: null,
    ilkRender: true,
    bildirimZaman: null,
    spotZaman: null,
    spotAcik: false,
    spotGizliydi: false,
    pencere: { var: false, taraf: 'sol', gizli: true },
    siralama: 'onerilen',
    genislik: PENCERE_GENISLIK,
    yaziBoyutu: 'normal',
    arkaHareket: true,
    guncelleme: { mevcut: '', yeni: '', var: false, hata: '', kontrolEdiliyor: false },
    guncellemeKapatildi: false,
    guncellemeToast: false,
    toplu: false,
    secili: {},
    geriAl: null,
    devirler: [],
    devirEski: []
  };
  var sayacId = 0;
  var parkZaman = null;
  var gizliZaman = null;
  var olcuZaman = null;
  var kenarZaman = null;
  var sonKapanma = 0;
  var asistanZaman = null;

  function el(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function kimlikUret() {
    sayacId++;
    return 'g' + Date.now().toString(36) + sayacId.toString(36) + Math.floor(Math.random() * 46656).toString(36);
  }

  function bildir(metin, eylem) {
    var b = el('bildirim');
    if (!b) return;
    b.textContent = metin;
    if (eylem && eylem.etiket && typeof eylem.fn === 'function') {
      var dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'bildirim-dugme';
      dugme.textContent = eylem.etiket;
      dugme.addEventListener('click', function () {
        b.classList.remove('acik');
        clearTimeout(durum.bildirimZaman);
        eylem.fn();
      });
      b.appendChild(dugme);
    }
    b.classList.add('acik');
    clearTimeout(durum.bildirimZaman);
    durum.bildirimZaman = setTimeout(function () { b.classList.remove('acik'); }, (eylem && eylem.sure) || 3600);
  }

  /* --- kedi maskotu Pati: yapay zekâ asistanının durumu (hazir / dinliyor / dusunuyor / mutlu) --- */
  var ASISTAN_HAZIR = 'Hazırım. Kayıt Başlat\'a bas; konuşmayı dinleyip görev çıkarayım.';
  function asistanDurum(ad, metin, sure, uzunMetin) {
    document.body.setAttribute('data-asistan', ad || 'hazir');
    if (kedi) kedi.mir = false;
    var balon = el('kedi-balon');
    if (balon) {
      balon.textContent = metin || '';
      balon.classList.toggle('acik', !!metin);
    }
    var m = el('asistan-metin');
    if (m) m.textContent = uzunMetin || metin || ASISTAN_HAZIR;
    clearTimeout(asistanZaman);
    asistanZaman = null;
    if (sure) {
      asistanZaman = setTimeout(function () {
        asistanZaman = null;
        if (balon) { balon.classList.remove('acik'); balon.textContent = ''; }
        var mm = el('asistan-metin');
        if (mm) mm.textContent = ASISTAN_HAZIR;
        document.body.setAttribute('data-asistan', 'hazir');
      }, sure);
    }
  }

  /* --- Pati: panelin tamamında yaşayan sevimli yavru kedi maskotu ---
     Mimi (beyaz, iki renkli gözlü yavru; MIT, pati/LISANS.txt) kareleri oynatılır. Pati çoğunlukla
     kendi kendine gezer, düğmelere sürtünür, dinlenir, uyur; fareyi yalnızca arada bir yakalamaya
     çalışır. Fare kedinin üstüne gelince hemen başını sürtünür, tıklanınca sevinir, düğmelere tepki verir. */
  var KEDI_GEN = 104, KEDI_BOY = 104;
  /* tıklama alanı (kedi kutusu içinde): .kedi-tik ile aynı; düğme yanına yerleşirken kullanılır */
  var KEDI_HIT_X = 15, KEDI_HIT_Y = 32, KEDI_HIT_W = 74, KEDI_HIT_H = 72;
  /* kare oynatıcı: kare sayısı eyleme göre değişir; sureler kare başına ms, ms sabit süre,
     dongu tekrar eder mi, kaynak/ters sanal eylem (kos = hızlı walk, wake = ters sleep) */
  var KEDI_EYLEM = {
    idle: { kare: 6, sureler: [280, 110, 110, 140, 140, 320], dongu: true },
    walk: { kare: 8, sureler: [140, 140, 140, 140, 140, 140, 140, 220], dongu: true },
    kos: { kare: 8, ms: 85, dongu: true, kaynak: 'walk' },
    pet: { kare: 4, sureler: [140, 140, 140, 280], dongu: true },          /* el sallama: sürtünme */
    joy: { kare: 6, sureler: [150, 150, 150, 150, 150, 240], dongu: true }, /* kahkaha: sevinç / mutlu */
    review: { kare: 6, sureler: [150, 150, 150, 150, 150, 280], dongu: true }, /* düşünme / inceleme */
    eat: { kare: 6, sureler: [200, 160, 160, 200, 160, 240], dongu: true }, /* karpuz yeme */
    fish: { kare: 6, sureler: [280, 200, 200, 280, 200, 300], dongu: true }, /* balık tutma */
    work: { kare: 6, sureler: [120, 120, 120, 120, 120, 220], dongu: true }, /* ciddi çalışma pozu */
    sleep: { kare: 6, ms: 300, dongu: true },                              /* uyku (yat ve uyu) */
    wake: { kare: 6, ms: 170, dongu: false, kaynak: 'sleep', ters: true }  /* uyanma: uyku kareleri ters */
  };
  /* kendi kendine dinlenme durumları sırayla döner: inceler (bakim), oturur (idle), balık tutar (loaf), karpuz yer (curled), çalışır (facedown) */
  var KEDI_DINLENME = ['bakim', 'otur', 'loaf', 'bakim', 'curled', 'otur', 'facedown', 'bakim'];
  var kedi = {
    x: 0, y: 0, hedefX: 0, hedefY: 0, hedefTur: '', hedefDugme: null, yon: 1,
    dur: 'otur', durBitis: 0, oturSayac: 0,
    eylem: 'idle', kare: 0, kareZaman: 0,
    fare: { icerde: false, x: 0, y: 0 }, alanW: 400, alanH: 600, olcuZaman: 0, kuruldu: false,
    mir: false, balonZaman: null, sevincBitis: 0, sevincZaman: null, kucukZaman: null, kalpZaman: 0,
    surtunX: 0, surtunY: 1, surtunTur: '', surtunDugme: null,
    takipBitis: 0, takipIzni: 0, kararZaman: 0, dinlenmeSirada: 0,
    sonKare: 0, raf: 0, sonX: -1, sonY: -1, sonYon: 0
  };
  function kediSinirX() { return Math.max(0, kedi.alanW - KEDI_GEN); }
  function kediSinirY() { return Math.max(0, kedi.alanH - KEDI_BOY); }
  function kediResimUrl(eylem, kare) {
    var t = KEDI_EYLEM[eylem] || KEDI_EYLEM.idle;
    var kaynak = t.kaynak || eylem;
    var i = t.ters ? (t.kare - 1 - kare) : kare;
    return 'pati/pati-' + kaynak + '-' + i + '.webp';
  }
  function kediKareGoster(eylem, kare) {
    var resim = el('kedi-resim');
    if (!resim) return;
    var url = kediResimUrl(eylem, kare);
    if (resim.getAttribute('data-url') !== url) {
      resim.setAttribute('data-url', url);
      resim.src = url;
    }
  }
  function kediOynat(eylem) {
    if (!KEDI_EYLEM[eylem]) eylem = 'idle';
    kedi.eylem = eylem;
    kedi.kare = 0;
    kedi.kareZaman = 0;
    kediKareGoster(eylem, 0);
  }
  function kediOnYukle() {
    for (var ad in KEDI_EYLEM) {
      if (!Object.prototype.hasOwnProperty.call(KEDI_EYLEM, ad)) continue;
      var t = KEDI_EYLEM[ad];
      for (var i = 0; i < t.kare; i++) { var im = new Image(); im.src = kediResimUrl(ad, i); }
    }
  }
  /* duruma göre oynanacak eylemi seçer; döngü eylemleri kendi içinde tekrar eder, wake bitince oturur */
  function kediEylemiTazele(ts) {
    var asD = document.body.getAttribute('data-asistan') || 'hazir';
    if (ts < kedi.sevincBitis && kedi.dur !== 'tepki') {
      if (kedi.eylem !== 'joy') kediOynat('joy');
      return;
    }
    if (asD !== 'hazir') {
      var eyl = asD === 'dusunuyor' ? 'review' : asD === 'mutlu' ? 'joy' : 'idle';
      if (kedi.eylem !== eyl) kediOynat(eyl);
      return;
    }
    var eslesme = { otur: 'idle', gez: 'walk', gel: 'kos', surtun: 'pet', bakim: 'review', loaf: 'eat', curled: 'fish', facedown: 'work', yat: 'sleep', uyu: 'sleep', uyan: 'wake' };
    var istenen = eslesme[kedi.dur] || 'idle';
    if (kedi.eylem !== istenen) kediOynat(istenen);
  }
  function kediKareSuresi(t, kare) {
    return (t.sureler && t.sureler[kare]) ? t.sureler[kare] : (t.ms || 120);
  }
  function kediKareIlerlet(ts) {
    var t = KEDI_EYLEM[kedi.eylem] || KEDI_EYLEM.idle;
    if (!kedi.kareZaman) { kedi.kareZaman = ts + kediKareSuresi(t, kedi.kare); return; }
    if (ts < kedi.kareZaman) return;
    if (kedi.kare + 1 < t.kare) {
      kedi.kare++;
      kediKareGoster(kedi.eylem, kedi.kare);
      kedi.kareZaman = ts + kediKareSuresi(t, kedi.kare);
      return;
    }
    if (t.dongu) {
      kedi.kare = 0;
      kediKareGoster(kedi.eylem, 0);
      kedi.kareZaman = ts + kediKareSuresi(t, 0);
      return;
    }
    if (kedi.eylem === 'wake' && kedi.dur === 'uyan') { kediDur('otur', 900 + Math.random() * 700); return; }
    kedi.kareZaman = ts + 1000; /* son kare sabit kalır */
  }
  function kediMirKapat() {
    if (!kedi.mir) return;
    kedi.mir = false;
    if ((document.body.getAttribute('data-asistan') || 'hazir') === 'hazir') {
      var m = el('asistan-metin');
      if (m && m.textContent.indexOf('Mır mır') === 0) m.textContent = ASISTAN_HAZIR;
    }
  }
  function kediDur(d, sure) {
    if (!d) d = 'otur';
    var ayni = kedi.dur === d;
    if (!ayni) {
      kedi.dur = d;
      kedi.durBitis = performance.now() + (sure || 0);
      var k = el('kedi-kutu');
      if (k) k.setAttribute('data-dur', d);
    } else if (sure) {
      kedi.durBitis = performance.now() + sure;
    }
    if (d === 'surtun') {
      var asD = document.body.getAttribute('data-asistan') || 'hazir';
      if (kedi.surtunTur === 'fare' && !kedi.mir && asD === 'hazir') {
        var m = el('asistan-metin');
        if (m && m.textContent === ASISTAN_HAZIR) {
          m.textContent = 'Mır mır… Başını eline sürtüyor, sevildiğini anladı.';
          kedi.mir = true;
        }
      }
    } else {
      kediMirKapat();
    }
    if (ayni) return;
    if (d !== 'tepki') kediEylemiTazele(performance.now());
  }
  function kediBalon(metin, sure) {
    var b = el('kedi-balon');
    if (!b) return;
    b.textContent = metin;
    b.classList.add('acik');
    clearTimeout(kedi.balonZaman);
    kedi.balonZaman = setTimeout(function () {
      kedi.balonZaman = null;
      if (b.textContent === metin) { b.classList.remove('acik'); b.textContent = ''; }
    }, sure || 1200);
  }
  function kediKalp() {
    var kap = el('kedi-sevgi');
    if (!kap || kap.children.length > 18) return;
    var i = document.createElement('i');
    var altin = Math.random() < 0.3;
    i.textContent = altin ? '✦' : '♥';
    if (altin) i.className = 'altin';
    i.style.setProperty('--sx', (Math.random() * 64 - 32).toFixed(0) + 'px');
    i.style.setProperty('--sy', (-(34 + Math.random() * 24)).toFixed(0) + 'px');
    i.style.left = (50 + Math.round(Math.random() * 24 - 12)) + '%';
    kap.appendChild(i);
    setTimeout(function () { if (i.parentNode) i.parentNode.removeChild(i); }, 1000);
  }
  function kediDinlen() {
    var sec = KEDI_DINLENME[kedi.dinlenmeSirada % KEDI_DINLENME.length];
    kedi.dinlenmeSirada++;
    var sure = sec === 'otur' ? 1400 + Math.random() * 1800
      : sec === 'bakim' ? 1900 + Math.random() * 1600
      : 1500 + Math.random() * 1500;
    kediDur(sec, sure);
  }
  /* Panelde görünen düğmeler: Pati bunların yanına gidip sürtünebilir (açılır pencerelerdeki düğmeler hariç). */
  function kediDugmeler() {
    var kat = el('pati-katman');
    if (!kat) return [];
    var r0 = kat.getBoundingClientRect();
    var hepsi = document.querySelectorAll('#uygulama button');
    var liste = [];
    for (var i = 0; i < hepsi.length; i++) {
      var b = hepsi[i];
      if (b.closest('#pati-katman') || b.disabled) continue;
      if (b.closest('details:not([open])')) continue;
      if (b.offsetParent === null || !b.getClientRects().length) continue;
      var r = b.getBoundingClientRect();
      if (r.width < 18 || r.height < 12) continue;
      if (r.bottom < r0.top + 8 || r.top > r0.bottom - 8) continue;
      if (r.right < r0.left + 8 || r.left > r0.right - 8) continue;
      var st = getComputedStyle(b);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
      liste.push({ el: b, sol: r.left - r0.left, ust: r.top - r0.top, gen: r.width, yuk: r.height });
    }
    return liste;
  }
  function kediKesisim(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  /* Rastgele bir düğmenin hemen yanına hedef seçer; kedi tıklama alanı hiçbir düğmeyi kapatmaz. */
  function kediDugmeHedefi() {
    var dugmeler = kediDugmeler();
    if (!dugmeler.length) return false;
    var d = dugmeler[Math.floor(Math.random() * dugmeler.length)];
    var maxX = kediSinirX(), maxY = kediSinirY();
    var ortX = d.sol + d.gen / 2 - KEDI_GEN / 2;
    var ortY = d.ust + d.yuk / 2 - 65;
    var adaylar = [
      { x: ortX, y: d.ust - KEDI_BOY },                                   /* üstünde: patileri düğmenin üst kenarında */
      { x: ortX, y: d.ust + d.yuk - KEDI_HIT_Y },                         /* altında: kafası düğmenin alt kenarında */
      { x: d.sol + d.gen - KEDI_HIT_X, y: ortY },                         /* sağında */
      { x: d.sol - KEDI_HIT_X - KEDI_HIT_W, y: ortY }                     /* solunda */
    ];
    var sec = null, enIyi = 1e9, yedek = null, yedekPuan = 1e9;
    for (var i = 0; i < adaylar.length; i++) {
      var ax = adaylar[i].x, ay = adaylar[i].y;
      var sinirda = ax < 0 || ay < 0 || ax > maxX || ay > maxY;
      var cx = Math.max(0, Math.min(maxX, ax)), cy = Math.max(0, Math.min(maxY, ay));
      var kutu = { x: cx + KEDI_HIT_X, y: cy + KEDI_HIT_Y, w: KEDI_HIT_W, h: KEDI_HIT_H };
      var cakisma = false;
      for (var j = 0; j < dugmeler.length; j++) {
        var b = dugmeler[j];
        if (kediKesisim(kutu, { x: b.sol, y: b.ust, w: b.gen, h: b.yuk })) { cakisma = true; break; }
      }
      var uz = Math.abs(cx - kedi.x) + Math.abs(cy - kedi.y);
      if (!sinirda && !cakisma) { if (uz < enIyi) { enIyi = uz; sec = { x: cx, y: cy }; } }
      else {
        var puan = uz + (sinirda ? 400 : 0) + (cakisma ? 1000 : 0);
        if (puan < yedekPuan) { yedekPuan = puan; yedek = { x: cx, y: cy }; }
      }
    }
    sec = sec || yedek;
    kedi.hedefX = sec.x;
    kedi.hedefY = sec.y;
    kedi.hedefTur = 'dugme';
    kedi.hedefDugme = d.el;
    kediDur('gez', 0);
    return true;
  }
  function kediHedefSec() {
    if (Math.random() < 0.58 && kediDugmeHedefi()) return;
    var maxX = kediSinirX(), maxY = kediSinirY();
    var hx = kedi.x, hy = kedi.y;
    var enAz = Math.min(130, Math.max(40, kedi.alanH * 0.2));
    for (var i = 0; i < 8; i++) {
      hx = Math.random() * maxX;
      hy = Math.random() * maxY;
      if (Math.sqrt((hx - kedi.x) * (hx - kedi.x) + (hy - kedi.y) * (hy - kedi.y)) > enAz) break;
    }
    kedi.hedefX = hx;
    kedi.hedefY = hy;
    kedi.hedefTur = 'serbest';
    kedi.hedefDugme = null;
    kediDur('gez', 0);
  }
  function kediFare(ev) {
    var kat = el('pati-katman');
    if (!kat) return;
    var r = kat.getBoundingClientRect();
    kedi.fare.icerde = true;
    kedi.fare.x = Math.max(0, Math.min(kedi.alanW, ev.clientX - r.left));
    kedi.fare.y = Math.max(0, Math.min(kedi.alanH, ev.clientY - r.top));
  }
  function kediFareCikti() { kedi.fare.icerde = false; }
  function kediSev() {
    var k = el('kedi-kutu');
    if (!k) return;
    k.classList.remove('sevinc');
    void k.offsetWidth;
    k.classList.add('sevinc');
    clearTimeout(kedi.sevincZaman);
    kedi.sevincZaman = setTimeout(function () { k.classList.remove('sevinc'); kedi.sevincZaman = null; }, 1300);
    for (var i = 0; i < 6; i++) setTimeout(kediKalp, i * 80);
    if ((document.body.getAttribute('data-asistan') || 'hazir') === 'hazir') kediBalon('Miyav!', 1300);
    kedi.sevincBitis = performance.now() + 1300;
    if (kedi.dur !== 'tepki' && kedi.dur !== 'surtun') kediDur('otur', 1700);
    kediOynat('joy');
  }
  function kediKucukTepki() {
    var k = el('kedi-kutu');
    if (!k) return;
    k.classList.remove('kucuk-tepki');
    void k.offsetWidth;
    k.classList.add('kucuk-tepki');
    clearTimeout(kedi.kucukZaman);
    kedi.kucukZaman = setTimeout(function () { k.classList.remove('kucuk-tepki'); kedi.kucukZaman = null; }, 360);
  }
  function kediBoyut() {
    var kat = el('pati-katman');
    if (!kat) return;
    var w = kat.clientWidth || 400, h = kat.clientHeight || 600;
    if (w === kedi.alanW && h === kedi.alanH) return;
    kedi.alanW = w;
    kedi.alanH = h;
    kedi.x = Math.max(0, Math.min(kediSinirX(), kedi.x));
    kedi.y = Math.max(0, Math.min(kediSinirY(), kedi.y));
    kedi.hedefX = Math.max(0, Math.min(kediSinirX(), kedi.hedefX));
    kedi.hedefY = Math.max(0, Math.min(kediSinirY(), kedi.hedefY));
  }
  function kediDongu(ts) {
    kedi.raf = requestAnimationFrame(kediDongu);
    if (!kedi.kuruldu) return;
    if (document.hidden) { kedi.sonKare = ts; return; }
    if (document.body.classList.contains('gizli')) { kedi.sonKare = ts; return; }
    var sep = el('kedi-kutu');
    if (!sep) return;
    var dt = kedi.sonKare ? Math.min(0.05, (ts - kedi.sonKare) / 1000) : 0;
    kedi.sonKare = ts;
    if (ts - kedi.olcuZaman > 400) { kedi.olcuZaman = ts; kediBoyut(); }
    var asD = document.body.getAttribute('data-asistan') || 'hazir';
    var maxX = kediSinirX(), maxY = kediSinirY();

    if (asD !== 'hazir') {
      if (kedi.dur !== 'tepki') kediDur('tepki', 0);
      kediMirKapat();
      kedi.surtunTur = '';
      kedi.takipBitis = 0;
    } else {
      if (kedi.dur === 'tepki') kediDur('otur', 700);

      /* 1) Kullanıcı fareyi kedinin gövdesine getirdiyse hemen başını sürtünür. */
      var dokunuyor = kedi.fare.icerde &&
        kedi.fare.x >= kedi.x + 14 && kedi.fare.x <= kedi.x + KEDI_GEN - 14 &&
        kedi.fare.y >= kedi.y + 30 && kedi.fare.y <= kedi.y + KEDI_BOY + 6;
      if (dokunuyor && (kedi.dur !== 'surtun' || kedi.surtunTur !== 'fare')) {
        kedi.surtunTur = 'fare';
        kedi.surtunDugme = null;
        kedi.takipBitis = 0;
        kedi.durBitis = 0;
        kediDur('surtun', 0);
      } else if (!dokunuyor && kedi.dur === 'surtun' && kedi.surtunTur === 'fare') {
        kedi.surtunTur = '';
        kedi.surtunDugme = null;
        kedi.takipIzni = Math.max(kedi.takipIzni, ts + 14000 + Math.random() * 12000);
        kediDinlen();
      }

      /* 2) Kendi hâlindeki durumlar: gezinme, düğmeye sürtünme, dinlenme, uyku, nadir fare kovalama */
      if (kedi.dur === 'surtun' && kedi.surtunTur === 'dugme') {
        if (ts >= kedi.durBitis) {
          kedi.surtunTur = '';
          kedi.surtunDugme = null;
          kedi.oturSayac++;
          if (kedi.oturSayac % 4 === 0) kediDur('yat', 960);
          else if (Math.random() < 0.68) kediHedefSec();
          else kediDinlen();
        }
      } else if (kedi.dur === 'gez') {
        var dx = kedi.hedefX - kedi.x, dy = kedi.hedefY - kedi.y;
        var kalan = Math.sqrt(dx * dx + dy * dy);
        if (kalan < 3) {
          if (kedi.hedefTur === 'dugme' && kedi.hedefDugme && document.body.contains(kedi.hedefDugme)) {
            var lr = el('pati-katman').getBoundingClientRect();
            var dr = kedi.hedefDugme.getBoundingClientRect();
            kedi.surtunNokta = { x: dr.left - lr.left + dr.width / 2, y: dr.top - lr.top + dr.height / 2 };
            kedi.surtunTur = 'dugme';
            kedi.surtunDugme = kedi.hedefDugme;
            kediDur('surtun', 2300 + Math.random() * 1400);
          } else {
            kediDinlen();
          }
        } else {
          var adimG = Math.min(kalan, 58 * dt);
          kedi.x += dx / kalan * adimG;
          kedi.y += dy / kalan * adimG;
          if (Math.abs(dx) > 1) kedi.yon = dx > 0 ? 1 : -1;
        }
      } else if (kedi.dur === 'gel') {
        /* nadir fare kovalama: kısa süre fareyi izler, yakalayamazsa vazgeçer */
        if (!kedi.fare.icerde || ts >= kedi.takipBitis) {
          kedi.takipBitis = 0;
          if (kedi.surtunTur !== 'fare') { if (!kediHedefSec()) kediDinlen(); }
        } else {
          var hx = Math.max(0, Math.min(maxX, kedi.fare.x - KEDI_GEN / 2));
          var hy = Math.max(0, Math.min(maxY, kedi.fare.y - KEDI_BOY * 0.65));
          var fx = hx - kedi.x, fy = hy - kedi.y;
          var uz = Math.sqrt(fx * fx + fy * fy);
          if (uz < 16) {
            kedi.surtunTur = 'fare';
            kedi.takipBitis = 0;
            kedi.takipIzni = ts + 22000 + Math.random() * 20000;
            kediDur('surtun', 0);
          } else {
            var adim = Math.min(uz, 126 * dt);
            kedi.x += fx / uz * adim;
            kedi.y += fy / uz * adim;
            if (Math.abs(fx) > 1) kedi.yon = fx > 0 ? 1 : -1;
          }
        }
      } else if (KEDI_DINLENME.indexOf(kedi.dur) >= 0) {
        if (ts >= kedi.durBitis) {
          kedi.oturSayac++;
          if (kedi.oturSayac % 4 === 0) kediDur('yat', 960);
          else if (Math.random() < 0.7) kediHedefSec();
          else kediDinlen();
        }
      } else if (kedi.dur === 'yat') {
        if (ts >= kedi.durBitis) kediDur('uyu', 5200 + Math.random() * 3800);
      } else if (kedi.dur === 'uyu') {
        if (ts >= kedi.durBitis) kediDur('uyan', 1180);
      } else if (kedi.dur === 'uyan') {
        if (ts >= kedi.durBitis) kediDinlen();
      }

      /* 3) Nadir fare kovalama kararı: fare içeride, bekleme süresi geçti ve kedi boştaysa */
      if (kedi.dur !== 'gel' && kedi.dur !== 'surtun' && kedi.dur !== 'tepki' && kedi.fare.icerde && ts >= kedi.kararZaman) {
        kedi.kararZaman = ts + 1200;
        if (ts >= kedi.takipIzni && Math.random() < 0.05) {
          kedi.takipBitis = ts + 2800;
          kedi.takipIzni = ts + 22000 + Math.random() * 20000;
          kedi.surtunTur = '';
          kediDur('gel', 0);
        }
      }

      /* 4) Sürtünme yönü: fareye ya da düğmeye doğru yaslan */
      if (kedi.dur === 'surtun') {
        var hX = null, hY = null;
        if (kedi.surtunTur === 'fare') { hX = kedi.fare.x; hY = kedi.fare.y; }
        else if (kedi.surtunTur === 'dugme' && kedi.surtunNokta) { hX = kedi.surtunNokta.x; hY = kedi.surtunNokta.y; }
        if (hX !== null) {
          var merkez2 = kedi.x + KEDI_GEN / 2;
          var off = (hX - merkez2) * 0.5;
          if (Math.abs(off) < 3) off = (off >= 0 ? 1 : -1) * 4;
          off = Math.max(-9, Math.min(9, off));
          kedi.surtunX = off;
          kedi.surtunY = hY >= kedi.y + KEDI_BOY * 0.5 ? 1 : -1;
          if (Math.abs(hX - merkez2) > 4) kedi.yon = hX > merkez2 ? 1 : -1;
          if (Math.abs(off - (parseFloat(sep.style.getPropertyValue('--surtun-x')) || 0)) > 0.2) {
            sep.style.setProperty('--surtun-x', off.toFixed(1) + 'px');
            sep.style.setProperty('--surtun-y', String(kedi.surtunY));
          }
          if (ts - kedi.kalpZaman > (kedi.surtunTur === 'fare' ? 500 : 850)) { kedi.kalpZaman = ts; kediKalp(); }
        }
      }
    }

    kediEylemiTazele(ts);
    kediKareIlerlet(ts);
    /* kedi her karede panel sınırları içinde kalır (düzen değişince taşmasın) */
    kedi.x = Math.max(0, Math.min(maxX, kedi.x));
    kedi.y = Math.max(0, Math.min(maxY, kedi.y));

    if (Math.abs(kedi.x - kedi.sonX) >= 0.1 || Math.abs(kedi.y - kedi.sonY) >= 0.1) {
      kedi.sonX = kedi.x; kedi.sonY = kedi.y;
      sep.style.transform = 'translate3d(' + kedi.x.toFixed(1) + 'px,' + kedi.y.toFixed(1) + 'px,0)';
    }
    if (kedi.yon !== kedi.sonYon) {
      kedi.sonYon = kedi.yon;
      sep.setAttribute('data-yon', kedi.yon < 0 ? 'sol' : 'sag');
    }
  }
  function kediKur() {
    var katman = el('pati-katman'), kutu = el('kedi-kutu'), tik = el('kedi-tik');
    if (!katman || !kutu || kedi.kuruldu) return;
    kedi.kuruldu = true;
    kedi.alanW = katman.clientWidth || 400;
    kedi.alanH = katman.clientHeight || 600;
    kedi.x = Math.max(0, Math.min(kediSinirX(), (kedi.alanW - KEDI_GEN) / 2));
    kedi.y = Math.max(0, Math.min(kediSinirY(), kedi.alanH * 0.32));
    kedi.hedefX = kedi.x;
    kedi.hedefY = kedi.y;
    kedi.sonX = kedi.x;
    kedi.sonY = kedi.y;
    kutu.style.transform = 'translate3d(' + kedi.x.toFixed(1) + 'px,' + kedi.y.toFixed(1) + 'px,0)';
    kutu.setAttribute('data-dur', 'otur');
    kutu.setAttribute('data-yon', 'sag');
    kedi.sonYon = 1;
    kedi.durBitis = performance.now() + 1200;
    kedi.takipIzni = performance.now() + 12000 + Math.random() * 10000;
    kedi.kararZaman = performance.now() + 1500;
    kediOnYukle();
    kediOynat('idle');
    /* fare pencerenin herhangi bir yerinde olabilir (boş alt alan dâhil); olaylar belgede dinlenir */
    document.addEventListener('pointermove', kediFare, { passive: true });
    document.addEventListener('pointerdown', kediFare, { passive: true });
    document.addEventListener('pointerout', function (ev) { if (!ev.relatedTarget) kediFareCikti(); });
    window.addEventListener('blur', kediFareCikti);
    window.addEventListener('resize', kediBoyut);
    if (typeof ResizeObserver === 'function') {
      try { new ResizeObserver(kediBoyut).observe(katman); } catch (e) {}
    }
    if (tik) tik.addEventListener('click', function (ev) { ev.preventDefault(); kediSev(); });
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#kedi-tik')) return;
      if (t.closest('button')) kediKucukTepki();
    }, true);
    kedi.raf = requestAnimationFrame(kediDongu);
  }

  /* --- kayıt: tarayıcı + veri/gorevler.json --- */
  function gorevleriYukle() {
    try {
      var h = JSON.parse(localStorage.getItem(GOREV_ANAHTAR) || '[]');
      durum.gorevler = Array.isArray(h) ? h.filter(function (g) { return g && g.id && g.durum !== 'silindi'; }) : [];
    } catch (e) { durum.gorevler = []; }
  }
  var gorevYazZaman = null;
  function kaydet() {
    try { localStorage.setItem(GOREV_ANAHTAR, JSON.stringify(durum.gorevler)); }
    catch (e) { bildir('Kayıt yazılamadı: ' + (e && e.message ? e.message : e)); }
    gorevleriSunucuyaYaz();
  }
  /* Görevler dosyaya da yazılır; sunucu günde bir otomatik yedek alır (veri/yedek/). */
  function gorevleriSunucuyaYaz() {
    if (!durum.sunucuVar) return;
    if (gorevYazZaman) clearTimeout(gorevYazZaman);
    gorevYazZaman = setTimeout(function () {
      gorevYazZaman = null;
      try {
        fetch('/api/gorevler', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gorevler: durum.gorevler }) })
          .then(function (y) { return y.ok ? y.json() : null; })
          .then(function (v) { if (v && v.tamam === false) bildir('Görevler dosyaya yazılamadı.'); })
          .catch(function () {});
      } catch (e) {}
    }, 350);
  }
  async function gorevleriSunucudanYukle() {
    if (!durum.sunucuVar) return;
    try {
      var y = await fetch('/api/gorevler', { cache: 'no-store' });
      if (!y.ok) return;
      var v = await y.json();
      var uzak = Array.isArray(v.gorevler) ? v.gorevler.filter(function (g) { return g && g.id && g.durum !== 'silindi'; }) : [];
      if (!durum.gorevler.length && uzak.length) {
        durum.gorevler = uzak;
        try { localStorage.setItem(GOREV_ANAHTAR, JSON.stringify(durum.gorevler)); } catch (e2) {}
        firmaListesiniGuncelle();
        renderListe(true);
        bildir(uzak.length + ' görev dosyadan geri yüklendi.');
      } else if (durum.gorevler.length && !uzak.length) {
        gorevleriSunucuyaYaz();
      }
    } catch (e) {}
  }
  function yerelYukle() {
    try {
      var y = JSON.parse(localStorage.getItem(YEREL_ANAHTAR) || '{}');
      if (y && typeof y.sonFirma === 'string') durum.sonFirma = y.sonFirma;
      if (y && (y.yaziBoyutu === 'kucuk' || y.yaziBoyutu === 'normal' || y.yaziBoyutu === 'buyuk')) durum.yaziBoyutu = y.yaziBoyutu;
      if (y && GENISLIK_SECENEKLERI.indexOf(Number(y.genislik)) >= 0) durum.genislik = Number(y.genislik);
      if (y && (y.siralama === 'onerilen' || y.siralama === 'yeni' || y.siralama === 'firma')) durum.siralama = y.siralama;
      if (y && typeof y.arkaHareket === 'boolean') durum.arkaHareket = y.arkaHareket;
    } catch (e) {}
  }
  function kaydetYerel() {
    try {
      localStorage.setItem(YEREL_ANAHTAR, JSON.stringify({
        sonFirma: durum.sonFirma, yaziBoyutu: durum.yaziBoyutu, genislik: durum.genislik, siralama: durum.siralama,
        arkaHareket: durum.arkaHareket
      }));
    } catch (e) {}
  }
  /* --- güncelleme: sunucu GitHub'daki son sürüme bakar, guncelle.ps1 kurar --- */
  function guncellemeDurumMetni() {
    var g = durum.guncelleme;
    if (g.kontrolEdiliyor) return 'Denetleniyor…';
    if (g.var) return '<span class="guncelleme-var">Yeni sürüm hazır: <b>' + esc(g.yeni) + '</b></span> <button type="button" class="mini kucuk" data-guncelle="1">Şimdi güncelle</button>';
    if (!g.mevcut) return 'Sürüm bilgisi alınamadı.';
    if (g.hata) return 'Sürüm ' + esc(g.mevcut) + ' · ' + esc(g.hata);
    return 'Sürüm ' + esc(g.mevcut) + ' · Uygulama güncel.';
  }
  function guncellemeCiz() {
    var bar = el('guncelleme-bar');
    if (!bar) return;
    var g = durum.guncelleme;
    if (!g.var || durum.guncellemeKapatildi) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    bar.innerHTML = '<span class="guncelleme-metin">Yeni sürüm hazır: <b>' + esc(g.yeni) + '</b></span>'
      + '<button type="button" class="mini kucuk guncelleme-btn" data-guncelle="1">Güncelle</button>'
      + '<button type="button" class="mini kucuk" data-guncelle-sonra="1">Sonra</button>';
  }
  async function guncellemeDenetle(zorla) {
    if (!durum.sunucuVar) return null;
    durum.guncelleme.kontrolEdiliyor = true;
    try {
      var y = await fetch('/api/guncelleme' + (zorla ? '?zorla=1' : ''), { cache: 'no-store' });
      if (!y.ok) { durum.guncelleme.kontrolEdiliyor = false; return null; }
      var v = await y.json();
      if (!v || v.tamam === false) { durum.guncelleme.kontrolEdiliyor = false; return null; }
      durum.guncelleme = { mevcut: v.mevcut || durum.guncelleme.mevcut || '', yeni: v.yeni || '', var: !!v.var, hata: v.hata || '', kontrolEdiliyor: false };
      guncellemeCiz();
      var ayarDurum = el('a-guncelleme-durum');
      if (ayarDurum) ayarDurum.innerHTML = guncellemeDurumMetni();
      if (v.azOnceGuncellendi && !durum.guncellemeToast) {
        durum.guncellemeToast = true;
        bildir('Yeni sürüm yüklendi: ' + durum.guncelleme.mevcut, { sure: 7000 });
      }
      return durum.guncelleme;
    } catch (e) {
      durum.guncelleme.kontrolEdiliyor = false;
      return null;
    }
  }
  async function guncellemeYap() {
    if (!durum.sunucuVar) { bildir('Sunucuya ulaşılamıyor.'); return; }
    var g = durum.guncelleme;
    if (!g.var) { bildir('Uygulama zaten güncel.'); return; }
    if (!window.confirm('Yeni sürüm (' + g.yeni + ') indirilip kurulsun mu?\nUygulama yeniden başlayacak. Görevlerin ve ayarların korunur.')) return;
    bildir('Güncelleme indiriliyor, uygulama yeniden başlatılacak…', { sure: 9000 });
    try {
      var y = await fetch('/api/guncelleme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (v && v.tamam && v.basladi) {
        var bar = el('guncelleme-bar');
        if (bar) { bar.hidden = true; bar.innerHTML = ''; }
        bildir('Güncelleniyor: ' + (v.yeni || g.yeni) + ' …', { sure: 10000 });
      } else {
        bildir((v && v.hata) || 'Güncelleme başlatılamadı.');
      }
    } catch (e) { bildir('Güncelleme isteği gönderilemedi.'); }
  }

  function gorunumUygula() {
    var boyut = durum.yaziBoyutu === 'kucuk' ? '12.5px' : (durum.yaziBoyutu === 'buyuk' ? '15.5px' : '13.5px');
    document.documentElement.style.setProperty('--yazi-boyut', boyut);
    document.documentElement.style.setProperty('--panel-gen', durum.genislik + 'px');
    document.body.classList.toggle('arka-sabit', !durum.arkaHareket);
    var s = el('liste-sirala');
    if (s) s.value = durum.siralama;
  }
  function gorevGetir(id) {
    for (var i = 0; i < durum.gorevler.length; i++) if (durum.gorevler[i].id === id) return durum.gorevler[i];
    return null;
  }

  /* --- öğrenme: kullanıcının eklediği firma/kişiler ve düzelttiği kartlar sunucuya bildirilir --- */
  function ogrenmeAl(v) {
    if (!v || typeof v !== 'object') return;
    var duz = Array.isArray(v.duzeltmeler) ? v.duzeltmeler.filter(function (d) { return d && d.alan && typeof d.yeni === 'string'; }).slice(-20) : [];
    var duzSayi = Number(v.duzeltmeSayisi) || duz.length;
    durum.ogrenme = {
      kisiler: L.adListesi(v.kisiler),
      firmalar: L.adListesi(v.firmalar),
      terimler: Array.isArray(v.terimler) ? v.terimler.filter(Boolean) : [],
      duzeltmeler: duz,
      duzeltmeSayisi: duzSayi,
      toplamDuzeltme: Number(v.toplamDuzeltme) || duzSayi,
      eklemeSayisi: Number(v.eklemeSayisi) || 0,
      terimSayisi: Number(v.terimSayisi) || (Array.isArray(v.terimler) ? v.terimler.filter(Boolean).length : 0)
    };
  }
  function ogrenGonder(govde) {
    if (!durum.sunucuVar) return;
    try {
      fetch('/api/ogren', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde || {}) })
        .then(function (y) { return y.ok ? y.json() : null; })
        .then(function (v) {
          if (v && v.ogrenme) { ogrenmeAl(v.ogrenme); firmaListesiniGuncelle(); }
        })
        .catch(function () {});
    } catch (e) {}
  }

  /* --- Windows penceresi: ekran kenarına yapışık, fareyle açılan çekmece --- */
  function pencereKaydet() {
    try { localStorage.setItem(PENCERE_ANAHTAR, JSON.stringify({ taraf: durum.pencere.taraf })); } catch (e) {}
  }
  function pencereYukle() {
    try {
      var p = JSON.parse(localStorage.getItem(PENCERE_ANAHTAR) || '{}');
      if (p && p.taraf === 'sag') durum.pencere.taraf = 'sag';
    } catch (e) {}
    durum.pencere.gizli = true; /* uygulama kenara gizli bir çekmece olarak açılır */
  }
  function pencereOlcu() {
    /* Edge başlık çubuğunu kendi içinde çizer; bu ölçüyle pencere ekranın üstünden dışarı kaydırılır. */
    var ust = Math.round((window.outerHeight || 0) - (window.innerHeight || 0));
    var yan = Math.round(((window.outerWidth || 0) - (window.innerWidth || 0)) / 2);
    if (!isFinite(ust) || ust < 0) ust = 0;
    if (!isFinite(yan) || yan < 0) yan = 0;
    return { ust: Math.min(200, ust), yan: Math.min(40, yan) };
  }
  function govdeSiniflari() {
    var sag = durum.pencere.taraf === 'sag';
    document.body.classList.toggle('taraf-sol', !sag);
    document.body.classList.toggle('taraf-sag', sag);
    document.body.classList.toggle('gizli', !!durum.pencere.var && !!durum.pencere.gizli && !durum.spotAcik);
    var b = el('btn-taraf');
    if (b) b.textContent = sag ? 'Sola Al' : 'Sağa Al';
  }
  async function pencereYerlestir(gizliArg) {
    var gizli = gizliArg === undefined ? !!durum.pencere.gizli : !!gizliArg;
    if (!durum.sunucuVar) return false;
    try {
      var olcu = pencereOlcu();
      var y = await fetch('/api/pencere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taraf: durum.pencere.taraf, gizli: gizli, genislik: durum.genislik, lip: KENAR_PAY,
          ust: olcu.ust, yan: olcu.yan, saydamlik: gizli ? 235 : SAYDAMLIK
        })
      });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      durum.pencere.var = !!(v && v.tamam);
      return durum.pencere.var;
    } catch (e) { durum.pencere.var = false; return false; }
  }
  function parkIptal() {
    if (parkZaman) { clearTimeout(parkZaman); parkZaman = null; }
  }
  function gizliSinifiniGecikmeliUygula() {
    /* Pencere kenardan çekilip görünmez olana kadar içerik açık kalır; sonra ince ize döner. */
    if (gizliZaman) clearTimeout(gizliZaman);
    gizliZaman = setTimeout(function () {
      gizliZaman = null;
      if (durum.pencere.gizli && !durum.spotAcik) govdeSiniflari();
    }, 250);
  }
  function panelAc() {
    if (!durum.pencere.var) return;
    parkIptal();
    if (gizliZaman) { clearTimeout(gizliZaman); gizliZaman = null; }
    if (durum.spotAcik || !durum.pencere.gizli) return;
    durum.pencere.gizli = false;
    govdeSiniflari();
    pencereYerlestir(false);
  }
  function panelPark() {
    parkIptal();
    if (!durum.pencere.var || durum.spotAcik || durum.pencere.gizli) return;
    var katman = el('katman');
    if (katman && katman.classList.contains('acik')) return;
    if (durum.kayit && durum.kayit.aktif) return;
    var ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return;
    durum.pencere.gizli = true;
    sonKapanma = Date.now();
    pencereYerlestir(true);
    gizliSinifiniGecikmeliUygula();
  }
  function parkPlanla() {
    if (durum.spotAcik || !durum.pencere.var) return;
    parkIptal();
    parkZaman = setTimeout(function () { parkZaman = null; panelPark(); }, 450);
  }
  /* Yanlışlıkla açılmayı önle: fare kenar izinde bir süre durmalı; kapanır kapanmaz tekrar açılmaz. */
  function kenarBekleIptal() {
    if (kenarZaman) { clearTimeout(kenarZaman); kenarZaman = null; }
  }
  function kenarBekle() {
    if (!durum.pencere.var || !durum.pencere.gizli || durum.spotAcik) return;
    if (Date.now() - sonKapanma < KENAR_SOGUMA_MS) return;
    if (kenarZaman) return;
    kenarZaman = setTimeout(function () {
      kenarZaman = null;
      if (durum.pencere.gizli && !durum.spotAcik) panelAc();
    }, KENAR_BEKLEME_MS);
  }
  async function pencereGizle() {
    parkIptal();
    kenarBekleIptal();
    durum.pencere.gizli = true;
    sonKapanma = Date.now();
    if (!durum.pencere.var) { govdeSiniflari(); return; }
    pencereYerlestir(true);
    gizliSinifiniGecikmeliUygula();
  }
  async function pencereTarafDegistir() {
    durum.pencere.taraf = durum.pencere.taraf === 'sag' ? 'sol' : 'sag';
    pencereKaydet();
    govdeSiniflari();
    await pencereYerlestir();
  }

  /* --- üst çubuk --- */
  function ustTarihiGuncelle() {
    var simdi = Date.now();
    var tarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' }).format(simdi);
    el('ust-tarih').textContent = tarih + ' · ' + L.bicimSaat(simdi);
  }

  /* --- firma / kişi havuzları --- */
  function firmaHavuzu(tip) {
    var set = {};
    (durum.ayarlar.firmalar || []).forEach(function (f) { if (f) set[f] = 1; });
    (durum.ogrenme.firmalar || []).forEach(function (f) { if (f) set[f] = 1; });
    durum.gorevler.forEach(function (g) { if (g.firma) set[g.firma] = 1; });
    if (durum.sonFirma) set[durum.sonFirma] = 1;
    if (durum.ctx && durum.ctx.tur === 'ekle' && durum.ekle.firma) set[durum.ekle.firma] = 1;
    if (tip === 'musteri') (durum.ayarlar.kisiler || []).forEach(function (k) { if (k) set[k] = 1; });
    return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
  }
  function kisiHavuzu() {
    var set = {};
    (durum.ayarlar.kisiler || []).forEach(function (k) { if (k) set[k] = 1; });
    (durum.ogrenme.kisiler || []).forEach(function (k) { if (k) set[k] = 1; });
    durum.gorevler.forEach(function (g) { if (g.isteyen) set[g.isteyen] = 1; });
    return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
  }
  function kisiGruplari() {
    var havuz = kisiHavuzu();
    var bilinen = {};
    var gruplar = [];
    var tanim = Array.isArray(durum.ayarlar.gruplar) && durum.ayarlar.gruplar.length ? durum.ayarlar.gruplar : PERSONEL_GRUPLARI;
    tanim.forEach(function (g) {
      var uyeler = (g.kisiler || []).filter(function (k) { return havuz.indexOf(k) >= 0; });
      uyeler.forEach(function (k) { bilinen[k] = 1; });
      if (uyeler.length) gruplar.push({ ad: g.ad, uyeler: uyeler });
    });
    var diger = havuz.filter(function (k) { return !bilinen[k]; });
    if (diger.length) gruplar.push({ ad: 'Diğer', uyeler: diger });
    return gruplar;
  }
  function firmaListesiniGuncelle() {
    el('firma-listesi').innerHTML = firmaHavuzu('').map(function (f) { return '<option value="' + esc(f) + '"></option>'; }).join('');
    el('kisi-listesi').innerHTML = kisiHavuzu().map(function (k) { return '<option value="' + esc(k) + '"></option>'; }).join('');
  }

  /* --- Görev Ekle penceresi: hepsi çoktan seçmeli --- */
  function zamanHespla(e, simdi) {
    var s = null;
    if (e.zaman === 'ozel') {
      if (e.saat) s = L.saatZamani(e.saat, simdi, false);
    } else {
      for (var i = 0; i < ZAMAN_SECENEKLERI.length; i++) {
        var sec = ZAMAN_SECENEKLERI[i];
        if (sec.k !== e.zaman) continue;
        if (sec.dk) s = simdi + sec.dk * 60000;
        else if (sec.saat) s = L.saatZamani(sec.saat, simdi, !!sec.yarin);
        break;
      }
    }
    return s ? { planlanan: s, saatMetni: L.bicimSaat(s) } : { planlanan: null, saatMetni: '' };
  }
  /* Görev Ekle: tek ekranda kısa form. Seçenekler açılır liste değil, tıklanan düğmelerdir. */
  function ekleCiz(odakla) {
    var e = durum.ekle;
    var kutu = el('ekle-govde');
    if (!kutu) return;
    var tpl = L.tipBilgi(e.isTipi);
    var secAc = e.aciliyet != null ? e.aciliyet : tpl.aciliyet;
    var tipChipleri = L.TIP_SIRASI.map(function (k) {
      var t = L.tipBilgi(k);
      var sec = e.isTipi === k;
      return '<button type="button" class="secim tip-secim' + (sec ? ' secili' : '') + '" data-ekle="tip" data-deger="' + esc(k) + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(t.ad) + '</button>';
    }).join('');
    var kisiHtml = kisiGruplari().map(function (g) {
      var uyeler = g.uyeler.map(function (k) {
        var sec = e.isteyen === k;
        return '<button type="button" class="secim' + (sec ? ' secili' : '') + '" data-ekle="isteyen" data-deger="' + esc(k) + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(k) + '</button>';
      }).join('');
      return '<div class="kisi-grup"><span class="kisi-grup-ad">' + esc(g.ad) + '</span><div class="secim-satir">' + uyeler + '</div></div>';
    }).join('');
    if (!kisiHtml) kisiHtml = '<p class="ayar-notu">Kayıtlı kişi yok. Aşağıdan yeni kişi yazabilir ya da Ayarlar → Bağlam sözlüğü bölümüne kişi ekleyebilirsin.</p>';
    kisiHtml += '<div class="ekle-firma-satir ekle-kisi-satir"><input id="e-kisi" class="girdi" type="text" list="kisi-listesi" maxlength="60" placeholder="Yeni kişi yaz ya da seç" aria-label="Yeni kişi" value="' + esc(e.kisiYeni || '') + '"><button type="button" class="mini kucuk" data-ekle="kisi-ekle" title="Kişiyi seç ve öğren">Kişi Ekle</button></div>';
    var zamanChipleri = ZAMAN_SECENEKLERI.map(function (z) {
      var sec = e.zaman === z.k;
      return '<button type="button" class="secim' + (sec ? ' secili' : '') + '" data-ekle="zaman" data-deger="' + esc(z.k) + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(z.ad) + '</button>';
    }).join('');
    var oncelikler = ONCELIK_SECENEKLERI.map(function (o) {
      var sec = secAc === o.ac;
      return '<button type="button" class="nokta' + (sec ? ' secili' : '') + '" data-ekle="oncelik" data-deger="' + o.ac + '-' + o.on + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(o.ad) + '</button>';
    }).join('');
    var ekSecenekler = tpl.ekSecenekler || [];
    var ekChipleri = ekSecenekler.map(function (sec) {
      var secili = e.ekAlan === sec;
      return '<button type="button" class="secim' + (secili ? ' secili' : '') + '" data-ekle="ek" data-deger="' + esc(sec) + '" aria-pressed="' + (secili ? 'true' : 'false') + '">' + esc(sec) + '</button>';
    }).join('');
    var html = '<form id="ekle-form" class="ekle-form" autocomplete="off">'
      + '<div class="alan"><span>İş tipi</span><div class="tip-grid">' + tipChipleri + '</div></div>'
      + '<div class="alan"><span>Kim istedi? <span class="ekle-gerek">· isteğe bağlı</span></span>' + kisiHtml + '</div>'
      + '<label class="alan"><span>Firma <span class="ekle-gerek' + (tpl.firmaGerek ? ' zorunlu' : '') + '">' + (tpl.firmaGerek ? '· zorunlu' : '· isteğe bağlı') + '</span></span>'
      + '<div class="ekle-firma-satir"><input id="e-firma" class="girdi" type="text" list="firma-listesi" maxlength="60" placeholder="Firma adı yaz ya da seç" value="' + esc(e.firma) + '">'
      + (durum.sonFirma ? '<button type="button" class="mini kucuk" data-ekle="firma-son" title="Son firma: ' + esc(durum.sonFirma) + '">Son firma</button>' : '')
      + '</div></label>'
      + '<div class="alan"><span>Aciliyet</span><div class="nokta-satir">' + oncelikler + '</div></div>'
      + (ekSecenekler.length ? '<div class="alan"><span>Ek bilgi <span class="ekle-gerek">· isteğe bağlı</span></span><div class="secim-satir">' + ekChipleri + '</div></div>' : '')
      + '<div class="alan"><span>Zaman</span><div class="secim-satir">' + zamanChipleri + '</div>'
      + (e.zaman === 'ozel' ? '<input id="e-saat" class="girdi ekle-saat" type="time" value="' + esc(e.saat) + '" aria-label="Yapılacak saat">' : '')
      + '</div>'
      + '<label class="alan"><span>Not <span class="ekle-gerek">· isteğe bağlı</span></span>'
      + '<textarea id="e-not" class="girdi ekle-not" rows="2" maxlength="240" placeholder="Kısa bir not yaz…">' + esc(e.not) + '</textarea></label>'
      + '<p class="ayar-notu">Tekrarlı hatırlatmalar görev olarak eklenmez. Onun için ana sayfadaki <b>Hatırlatma Ekle</b> düğmesini kullan.</p>'
      + '<div class="form-dugme"><button type="submit" class="birincil">Görevi Ekle</button></div>'
      + '</form>';
    kutu.innerHTML = html;
    var form = el('ekle-form');
    if (form) form.addEventListener('submit', function (ev) { ev.preventDefault(); ekleKaydet(); });
    if (odakla) { var f = el('e-firma'); if (f) f.focus(); }
  }
  function ekleAc(oncelik) {
    durum.ekle = bosEkle();
    if (oncelik) { durum.ekle.aciliyet = oncelik.ac; durum.ekle.onem = oncelik.onem; }
    sayfaAc('Görev Ekle', '<div id="ekle-govde"></div>', 'ekle');
    ekleCiz(true);
  }
  function ekleOku() {
    var e = durum.ekle;
    var f = el('e-firma'); if (f) e.firma = f.value;
    var nt = el('e-not'); if (nt) e.not = nt.value;
    var s = el('e-saat'); if (s) e.saat = s.value;
    var k = el('e-kisi'); if (k) e.kisiYeni = k.value;
  }
  function kisiEkle() {
    if (!durum.ctx || durum.ctx.tur !== 'ekle') return;
    ekleOku();
    var e = durum.ekle;
    var ad = String(e.kisiYeni || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!ad) { var f = el('e-kisi'); if (f) f.focus(); bildir('Kişi adı yaz.'); return; }
    var temizAd = L.gecerliAd(ad);
    if (!temizAd) { bildir('Bu ad kişi olarak kaydedilemez. Gerçek bir ad yaz.'); return; }
    e.isteyen = temizAd;
    e.kisiYeni = '';
    if (durum.ogrenme.kisiler.indexOf(temizAd) < 0) {
      durum.ogrenme.kisiler = durum.ogrenme.kisiler.concat([temizAd]);
      ogrenGonder({ tur: 'ekleme', isteyen: temizAd });
    }
    firmaListesiniGuncelle();
    ekleCiz(false);
    bildir('Kişi seçildi: ' + temizAd);
  }
  function sonFirmaKoy() {
    if (!durum.sonFirma) { bildir('Henüz kayıtlı firma yok. Bir görev ekleyince hatırlanır.'); return; }
    if (durum.ctx && durum.ctx.tur !== 'ekle') return;
    if (!durum.ctx) ekleAc();
    durum.ekle.firma = durum.sonFirma;
    ekleCiz(false);
    bildir('Son firma seçildi: ' + durum.sonFirma);
  }
  function oncelikKisayol(ac, on) {
    if (durum.ctx && durum.ctx.tur === 'ekle') {
      durum.ekle.aciliyet = ac;
      durum.ekle.onem = on;
      ekleCiz(false);
    } else if (!durum.ctx) {
      ekleAc({ ac: ac, on: on });
    }
  }
  function ekleTik(b) {
    var grup = b.getAttribute('data-ekle');
    var deger = b.getAttribute('data-deger');
    if (grup === 'tip') {
      if (durum.ekle.isTipi === deger) return;
      ekleOku();
      durum.ekle.isTipi = deger;
      durum.ekle.aciliyet = null;
      durum.ekle.onem = null;
      durum.ekle.ekAlan = '';
      ekleCiz(false);
    } else if (grup === 'isteyen') {
      ekleOku();
      durum.ekle.isteyen = durum.ekle.isteyen === deger ? '' : deger;
      ekleCiz(false);
    } else if (grup === 'zaman') {
      ekleOku();
      durum.ekle.zaman = deger;
      ekleCiz(false);
      if (deger === 'ozel') { var s = el('e-saat'); if (s) s.focus(); }
    } else if (grup === 'oncelik') {
      ekleOku();
      var p = String(deger).split('-');
      durum.ekle.aciliyet = Number(p[0]);
      durum.ekle.onem = Number(p[1]);
      ekleCiz(false);
    } else if (grup === 'ek') {
      ekleOku();
      durum.ekle.ekAlan = durum.ekle.ekAlan === deger ? '' : deger;
      ekleCiz(false);
    } else if (grup === 'kisi-ekle') {
      kisiEkle();
    } else if (grup === 'firma-son') {
      if (durum.sonFirma) {
        ekleOku();
        durum.ekle.firma = durum.sonFirma;
        ekleCiz(false);
      }
    }
  }
  function ekleKaydet() {
    ekleOku();
    var e = durum.ekle, tpl = L.tipBilgi(e.isTipi);
    var firma = String(e.firma || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!firma && tpl.firmaGerek) {
      var f = el('e-firma');
      if (f) {
        f.classList.remove('uyari');
        void f.offsetWidth;
        f.classList.add('uyari');
        f.focus();
        setTimeout(function () { f.classList.remove('uyari'); }, 1200);
      }
      bildir('Firma yaz ya da seç.');
      return;
    }
    var isteyen = String(e.isteyen || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!isteyen && e.kisiYeni) isteyen = L.gecerliAd(e.kisiYeni);
    var simdi = Date.now();
    var z = zamanHespla(e, simdi);
    var not = String(e.not || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    var g = L.hizliGorev({
      isTipi: e.isTipi, firma: firma, isteyen: isteyen,
      aciliyet: e.aciliyet, onem: e.onem, ekAlan: e.ekAlan, not: not,
      planlanan: z.planlanan, saatMetni: z.saatMetni, kaynak: 'hizli'
    }, simdi, kimlikUret());
    var mukerrer = L.mukerrerBul(durum.gorevler, g);
    if (mukerrer && !window.confirm('Bu görev zaten açık:\n' + mukerrer.baslik + '\n\nYine de eklensin mi?')) return;
    durum.gorevler.push(g);
    durum.yeniIdler[g.id] = true;
    ogrenGonder({ tur: 'ekleme', firma: firma, isteyen: isteyen, isTipi: e.isTipi });
    if (firma) { durum.sonFirma = firma; kaydetYerel(); }
    kaydet();
    sayfaKapat();
    firmaListesiniGuncelle();
    renderListe(true);
    bildir('Eklendi: ' + g.baslik + (z.planlanan ? ' · Saat ' + L.bicimSaat(z.planlanan) : ''));
    asistanDurum('mutlu', 'Görev eklendi!', 1600);
    setTimeout(function () {
      delete durum.yeniIdler[g.id];
      renderListe(true);
    }, 4200);
  }

  /* --- hatırlatmalar: görevlerden ayrı bölüm, kendi kaydı --- */
  function ikiHane(n) { return (n < 10 ? '0' : '') + n; }
  function tarihGirdi(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ikiHane(d.getMonth() + 1) + '-' + ikiHane(d.getDate()); }
  function saatGirdi(ms) { var d = new Date(ms); return ikiHane(d.getHours()) + ':' + ikiHane(d.getMinutes()); }
  function bosHatirlatma() {
    var s = new Date(Date.now() + 3600000);
    s.setMinutes(0, 0, 0);
    return { id: '', baslik: '', tarih: tarihGirdi(s.getTime()), saat: saatGirdi(s.getTime()), tekrar: '', not: '' };
  }
  function hatirlatmalariYukle() {
    try {
      var h = JSON.parse(localStorage.getItem(HATIRLATMA_ANAHTAR) || '[]');
      durum.hatirlatmalar = Array.isArray(h) ? h.filter(function (x) { return x && x.id && typeof x.baslik === 'string'; }) : [];
    } catch (e) { durum.hatirlatmalar = []; }
  }
  var hatirlatmaYazZaman = null;
  function hatirlatmalariKaydet() {
    try { localStorage.setItem(HATIRLATMA_ANAHTAR, JSON.stringify(durum.hatirlatmalar)); }
    catch (e) { bildir('Hatırlatmalar kaydedilemedi: ' + (e && e.message ? e.message : e)); }
    if (!durum.sunucuVar) return;
    if (hatirlatmaYazZaman) clearTimeout(hatirlatmaYazZaman);
    hatirlatmaYazZaman = setTimeout(function () {
      hatirlatmaYazZaman = null;
      try {
        fetch('/api/hatirlatmalar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hatirlatmalar: durum.hatirlatmalar }) })
          .then(function (y) { return y.ok ? y.json() : null; })
          .then(function (v) { if (v && v.tamam === false) bildir('Hatırlatmalar dosyaya yazılamadı.'); })
          .catch(function () {});
      } catch (e) {}
    }, 350);
  }
  async function hatirlatmalariSunucudanYukle() {
    if (!durum.sunucuVar) return;
    try {
      var y = await fetch('/api/hatirlatmalar', { cache: 'no-store' });
      if (!y.ok) return;
      var v = await y.json();
      var uzak = Array.isArray(v.hatirlatmalar) ? v.hatirlatmalar.filter(function (x) { return x && x.id && typeof x.baslik === 'string'; }) : [];
      if (!durum.hatirlatmalar.length && uzak.length) {
        durum.hatirlatmalar = uzak;
        try { localStorage.setItem(HATIRLATMA_ANAHTAR, JSON.stringify(durum.hatirlatmalar)); } catch (e2) {}
        hatirlatmaCiz();
        bildir(uzak.length + ' hatırlatma dosyadan geri yüklendi.');
      } else if (durum.hatirlatmalar.length && !uzak.length) {
        hatirlatmalariKaydet();
      }
    } catch (e) {}
  }
  function hatirlatmaZamanMetni(ms, simdi) {
    var d = new Date(ms), s = new Date(simdi);
    var bugun = new Date(s.getFullYear(), s.getMonth(), s.getDate()).getTime();
    var hedef = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var fark = Math.round((hedef - bugun) / 86400000);
    var gun;
    if (fark === 0) gun = 'Bugün';
    else if (fark === 1) gun = 'Yarın';
    else if (fark === -1) gun = 'Dün';
    else if (fark < 0) gun = Math.abs(fark) + ' gün önce';
    else if (fark < 7) gun = fark + ' gün sonra';
    else gun = d.getDate() + ' ' + AYLAR[d.getMonth()] + (d.getFullYear() !== s.getFullYear() ? ' ' + d.getFullYear() : '');
    return { gun: gun, saat: L.bicimSaat(ms), tam: gun + ' ' + L.bicimSaat(ms) };
  }
  function hatirlatmaVadesiBildir(liste, simdi) {
    liste.forEach(function (h) {
      if (!h.planlanan || h.planlanan > simdi) return;
      if (simdi - h.planlanan > 30 * 60000) return;
      var anahtar = h.id + '@' + h.planlanan;
      if (hatirlatmaBildirilen[anahtar]) return;
      hatirlatmaBildirilen[anahtar] = true;
      bildir('Hatırlatma: ' + h.baslik + ' · ' + L.bicimSaat(h.planlanan), { sure: 9000 });
    });
  }
  function hatirlatmaCiz() {
    var kap = el('hatirlatma-liste');
    var bolme = el('hatirlatma-bolme');
    if (!kap || !bolme) return;
    var simdi = Date.now();
    var liste = durum.hatirlatmalar.filter(function (h) { return h && h.id && h.durum !== 'tamam'; })
      .sort(function (a, b) { return (Number(a.planlanan) || 0) - (Number(b.planlanan) || 0); });
    var sayi = el('hatirlatma-sayi');
    if (sayi) sayi.textContent = liste.length ? liste.length + ' hatırlatma' : '';
    bolme.hidden = !liste.length;
    if (!liste.length) { kap.innerHTML = ''; return; }
    kap.innerHTML = liste.map(function (h) {
      var zaman = hatirlatmaZamanMetni(h.planlanan, simdi);
      var gecti = h.planlanan <= simdi;
      var tekAd = h.tekrar ? L.tekrarAd(h.tekrar) : '';
      return '<div class="hatirlatma-kart' + (gecti ? ' vadesi-gecti' : '') + '" data-hid="' + esc(h.id) + '">'
        + '<div class="hatirlatma-sol"><b>' + esc(zaman.saat) + '</b><span>' + esc(gecti ? 'Saati geldi' : zaman.gun) + '</span></div>'
        + '<div class="hatirlatma-orta"><div class="hatirlatma-baslik">' + esc(h.baslik) + '</div><div class="hatirlatma-alt">'
        + (tekAd ? '<span class="hatirlatma-cip">' + esc(tekAd) + '</span>' : '')
        + (h.not ? '<span class="hatirlatma-not">' + esc(L.temizMetin(h.not, 90)) + '</span>' : '')
        + '</div></div>'
        + '<div class="hatirlatma-dugmeler">'
        + '<button type="button" class="mini kucuk" data-hislem="tamam" title="' + (h.tekrar ? 'Yapıldı, sonrakine geç' : 'Yapıldı') + '" aria-label="Yapıldı">✓</button>'
        + '<button type="button" class="mini kucuk" data-hislem="duzenle" title="Düzenle" aria-label="Düzenle">✎</button>'
        + '<button type="button" class="mini kucuk tehlike" data-hislem="sil" title="Sil" aria-label="Sil">✕</button>'
        + '</div></div>';
    }).join('');
    hatirlatmaVadesiBildir(liste, simdi);
  }
  function hatirlatmaFormCiz(odakla) {
    var h = durum.hatirlatma;
    var kutu = el('hatirlatma-govde');
    if (!kutu) return;
    var tekrarChipleri = L.TEKRARLAR.map(function (t) {
      var sec = (h.tekrar || '') === t.k;
      return '<button type="button" class="secim' + (sec ? ' secili' : '') + '" data-hsec="tekrar" data-deger="' + esc(t.k) + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(t.ad) + '</button>';
    }).join('');
    var duzen = !!h.id;
    kutu.innerHTML = '<form id="hatirlatma-form" class="form" autocomplete="off">'
      + '<label class="alan"><span>Ne hatırlatılsın?</span><input id="h-baslik" class="girdi" type="text" maxlength="80" placeholder="Örn: Teknorot teklifini ara" value="' + esc(h.baslik) + '"></label>'
      + '<div class="alan-ikili">'
      + '<label class="alan"><span>Tarih</span><input id="h-tarih" class="girdi" type="date" value="' + esc(h.tarih) + '"></label>'
      + '<label class="alan"><span>Saat</span><input id="h-saat" class="girdi" type="time" value="' + esc(h.saat) + '"></label>'
      + '</div>'
      + '<div class="alan"><span>Tekrar</span><div class="secim-satir">' + tekrarChipleri + '</div>'
      + '<p class="ayar-notu">Tekrarlı hatırlatma görev listesine girmez; Hatırlatmalar bölümünde kalır. Yapıldı deyince bir sonraki tarihe geçer.</p></div>'
      + '<label class="alan"><span>Not <span class="ekle-gerek">· isteğe bağlı</span></span><textarea id="h-not" class="girdi" rows="2" maxlength="160" placeholder="Kısa bir not…">' + esc(h.not) + '</textarea></label>'
      + '<div class="form-dugme"><button type="submit" class="birincil">' + (duzen ? 'Değişiklikleri Kaydet' : 'Hatırlatmayı Ekle') + '</button></div>'
      + '</form>';
    var form = el('hatirlatma-form');
    if (form) form.addEventListener('submit', function (ev) { ev.preventDefault(); hatirlatmaKaydet(); });
    if (odakla) { var f = el('h-baslik'); if (f) f.focus(); }
  }
  function hatirlatmaOku() {
    var h = durum.hatirlatma;
    var b = el('h-baslik'); if (b) h.baslik = b.value;
    var t = el('h-tarih'); if (t) h.tarih = t.value;
    var s = el('h-saat'); if (s) h.saat = s.value;
    var n = el('h-not'); if (n) h.not = n.value;
  }
  function hatirlatmaAc(id) {
    var h = null;
    if (id) for (var i = 0; i < durum.hatirlatmalar.length; i++) if (durum.hatirlatmalar[i].id === id) h = durum.hatirlatmalar[i];
    if (h) {
      durum.hatirlatma = { id: h.id, baslik: h.baslik || '', tarih: tarihGirdi(h.planlanan || Date.now()), saat: saatGirdi(h.planlanan || Date.now()), tekrar: h.tekrar || '', not: h.not || '' };
    } else {
      durum.hatirlatma = bosHatirlatma();
    }
    sayfaAc(h ? 'Hatırlatmayı Düzenle' : 'Hatırlatma Ekle', '<div id="hatirlatma-govde"></div>', 'hatirlatma');
    hatirlatmaFormCiz(true);
  }
  function hatirlatmaKaydet() {
    hatirlatmaOku();
    var e = durum.hatirlatma;
    var baslik = L.temizMetin(String(e.baslik || '').replace(/\s+/g, ' ').trim(), 80);
    if (!baslik) {
      var b = el('h-baslik');
      if (b) { b.classList.remove('uyari'); void b.offsetWidth; b.classList.add('uyari'); b.focus(); setTimeout(function () { b.classList.remove('uyari'); }, 1200); }
      bildir('Hatırlatma başlığı yaz.');
      return;
    }
    var tarih = String(e.tarih || '').trim();
    var saat = String(e.saat || '').trim() || '09:00';
    var parca = tarih.split('-'), sp = saat.split(':');
    var dt = new Date(Number(parca[0]), Number(parca[1]) - 1, Number(parca[2]), Number(sp[0]), Number(sp[1]), 0, 0);
    var planlanan = dt.getTime();
    if (!tarih || parca.length !== 3 || !isFinite(planlanan)) { bildir('Geçerli bir tarih ve saat seç.'); return; }
    var tekrar = L.tekrarAd(e.tekrar) && e.tekrar ? e.tekrar : '';
    var not = L.temizMetin(String(e.not || '').replace(/\s+/g, ' ').trim(), 160);
    var simdi = Date.now();
    if (tekrar && planlanan <= simdi) {
      var ileri = L.tekrarSonraki({ planlanan: planlanan, tekrar: tekrar }, simdi, e.id || 'h');
      if (ileri) planlanan = ileri.planlanan;
    }
    if (planlanan <= simdi) { bildir('Geçmiş bir zaman seçtin. İleri bir tarih ya da saat seç.'); return; }
    if (e.id) {
      for (var i = 0; i < durum.hatirlatmalar.length; i++) {
        var h = durum.hatirlatmalar[i];
        if (h.id !== e.id) continue;
        h.baslik = baslik; h.not = not; h.tekrar = tekrar; h.planlanan = planlanan; h.saatMetni = L.bicimSaat(planlanan);
        h.guncelleme = simdi;
        break;
      }
    } else {
      durum.hatirlatmalar.push({ id: kimlikUret(), baslik: baslik, not: not, tekrar: tekrar, planlanan: planlanan, saatMetni: L.bicimSaat(planlanan), durum: 'acik', olusturma: simdi, guncelleme: simdi });
    }
    delete hatirlatmaBildirilen[e.id + '@' + planlanan];
    hatirlatmalariKaydet();
    sayfaKapat();
    hatirlatmaCiz();
    var z = hatirlatmaZamanMetni(planlanan, simdi);
    bildir((e.id ? 'Hatırlatma güncellendi: ' : 'Hatırlatma eklendi: ') + baslik + ' · ' + z.tam);
    asistanDurum('mutlu', e.id ? 'Hatırlatma güncellendi!' : 'Hatırlatma eklendi!', 1800);
  }
  function hatirlatmaTamamla(id) {
    var simdi = Date.now();
    for (var i = 0; i < durum.hatirlatmalar.length; i++) {
      var h = durum.hatirlatmalar[i];
      if (h.id !== id) continue;
      if (h.tekrar) {
        var sonraki = L.tekrarSonraki(h, simdi, h.id);
        if (sonraki) { sonraki.id = h.id; durum.hatirlatmalar[i] = sonraki; }
        delete hatirlatmaBildirilen[h.id + '@' + h.planlanan];
        hatirlatmalariKaydet();
        hatirlatmaCiz();
        bildir('Yapıldı. Sonraki hatırlatma: ' + hatirlatmaZamanMetni(sonraki.planlanan, simdi).tam);
        asistanDurum('mutlu', 'Sonraki hatırlatma kuruldu.', 1600);
        return;
      }
      var eskiIndex = i;
      var kopya = h;
      durum.hatirlatmalar.splice(i, 1);
      delete hatirlatmaBildirilen[h.id + '@' + h.planlanan];
      hatirlatmalariKaydet();
      hatirlatmaCiz();
      bildir('Hatırlatma yapıldı: ' + h.baslik, {
        etiket: 'Geri al', sure: 8000, fn: function () {
          durum.hatirlatmalar.splice(Math.min(eskiIndex, durum.hatirlatmalar.length), 0, kopya);
          hatirlatmalariKaydet();
          hatirlatmaCiz();
          bildir('Hatırlatma geri alındı: ' + kopya.baslik);
        }
      });
      return;
    }
  }
  function hatirlatmaSil(id) {
    for (var i = 0; i < durum.hatirlatmalar.length; i++) {
      var h = durum.hatirlatmalar[i];
      if (h.id !== id) continue;
      var index = i, kopya = h;
      durum.hatirlatmalar.splice(i, 1);
      delete hatirlatmaBildirilen[h.id + '@' + h.planlanan];
      hatirlatmalariKaydet();
      hatirlatmaCiz();
      bildir('Hatırlatma silindi: ' + h.baslik, {
        etiket: 'Geri al', sure: 8000, fn: function () {
          durum.hatirlatmalar.splice(Math.min(index, durum.hatirlatmalar.length), 0, kopya);
          hatirlatmalariKaydet();
          hatirlatmaCiz();
          bildir('Hatırlatma geri alındı: ' + kopya.baslik);
        }
      });
      return;
    }
  }
  function hatirlatmaTik(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-hislem]') : null;
    if (!b) return;
    var kart = b.closest('.hatirlatma-kart');
    if (!kart) return;
    var id = kart.getAttribute('data-hid');
    var islem = b.getAttribute('data-hislem');
    if (islem === 'tamam') hatirlatmaTamamla(id);
    else if (islem === 'sil') hatirlatmaSil(id);
    else if (islem === 'duzenle') hatirlatmaAc(id);
  }

  /* --- görev listesi --- */
  function kalanHtml(d) {
    if (d.kalanMs == null) return '';
    if (d.kalanMs <= 0) return 'Gecikme: ' + esc(L.kalanMetni(d.kalanMs));
    return 'Kalan: ' + esc(L.kalanMetni(d.kalanMs));
  }
  function kisaHtml(d) {
    if (d.kalanMs == null) return '';
    if (d.kalanMs <= 0) return 'Gecikme: ' + esc(L.kalanMetni(d.kalanMs));
    return 'Kalan: ' + esc(L.kalanMetni(d.kalanMs));
  }

  function kartHtml(g, d) {
    var tpl = L.tipBilgi(g.isTipi);
    var ust = ['<span class="tip">' + esc(tpl.ad) + '</span>'];
    var hedef = '';
    if (g.firma) {
      hedef = '<span class="hedef" data-islem="firma-suz" data-firma="' + esc(g.firma) + '" title="Bu firmaya göre süz">' + esc(g.firma) + '</span>';
    } else if (g.isteyen) {
      hedef = '<span class="hedef">' + esc(g.isteyen) + '</span>';
    }
    if (hedef) ust.push(hedef);
    if (d.onemli) ust.push('<span class="onem-rozet">Önemli</span>');
    if (g.sabit) ust.push('<span class="onem-rozet sabit-rozet">Sabit</span>');

    var alt = [];
    if (d.kalanMs !== null) alt.push('<span class="geri" data-geri="' + esc(g.id) + '">' + kalanHtml(d) + '</span>');
    if (g.planlanan) alt.push('<span class="plan">Saat ' + L.bicimTarihSaat(g.planlanan) + '</span>');
    alt.push('<span class="bekleme" data-bekleme="' + esc(g.id) + '">' + esc(L.beklemeMetni(d.beklemeMs)) + ' bekliyor</span>');
    if (g.guven != null && g.guven < 0.7) {
      alt.push('<span class="guven kontrol" title="Yapay zekâ güveni: %' + Math.round(g.guven * 100) + '">Kontrol et</span>');
    }
    if (g.isteyen && g.firma) alt.push('<span class="isteyen">İsteyen: ' + esc(g.isteyen) + '</span>');
    if (g.ekAlan) alt.push('<span class="ek">' + esc(g.ekAlan) + '</span>');
    if (g.tekrar) alt.push('<span class="ek tekrar">Tekrar: ' + esc(L.tekrarAd(g.tekrar)) + '</span>');
    if (g.not) alt.push('<span class="ek not-tam">' + esc(g.not) + '</span>');
    ERTELEMELER.forEach(function (er) {
      alt.push('<button type="button" class="mini kucuk ertele-d" data-islem="ertele" data-ertele="' + er.k + '" title="Ertele: ' + esc(er.ad) + '">' + esc(er.ad) + '</button>');
    });

    var ilerlet = tpl.sonraki
      ? '<button type="button" data-islem="ilerlet" title="Sonraki aşama: ' + esc(L.tipBilgi(tpl.sonraki).ad) + '" aria-label="Sonraki aşama">→</button>'
      : '';
    var sinif = 'kart seviye-' + d.seviye + (durum.yeniIdler[g.id] ? ' yeni' : '') + (g.sabit ? ' sabit' : '')
      + (durum.toplu && durum.secili[g.id] ? ' secili' : '');

    return '<article class="' + sinif + '" data-id="' + esc(g.id) + '" style="--buyume:' + d.buyume + '">'
      + (durum.toplu ? '<span class="toplu-im" aria-hidden="true">' + (durum.secili[g.id] ? '✓' : '') + '</span>' : '')
      + '<button type="button" class="kart-tik" data-islem="tamam" title="Tamamlandı" aria-label="Tamamlandı">✓</button>'
      + '<div class="kart-govde" data-islem="duzenle" title="Düzenlemek için tıkla">'
      + '<div class="kart-ust">' + ust.join('') + '</div>'
      + '<div class="kart-baslik-satir"><div class="kart-baslik">' + esc(g.baslik) + '</div>'
      + '<span class="kart-kisa" data-kisa="' + esc(g.id) + '">' + kisaHtml(d) + '</span></div>'
      + '<div class="kart-alt">' + alt.join('') + '</div>'
      + (g.belirsiz ? '<div class="kart-ham">Not: ' + esc(g.belirsiz) + '</div>' : '')
      + '</div>'
      + '<div class="kart-eylem">' + ilerlet
      + '<button type="button" data-islem="sabitle" class="sabitle-d' + (g.sabit ? ' secili-pin' : '') + '" title="' + (g.sabit ? 'Sabitlemeyi kaldır' : 'Sabitle') + '" aria-label="Sabitle" aria-pressed="' + (g.sabit ? 'true' : 'false') + '">' + (g.sabit ? '★' : '☆') + '</button>'
      + '<button type="button" data-islem="duzenle" title="Düzenle" aria-label="Düzenle">✎</button>'
      + '<button type="button" data-islem="sil" title="Sil" aria-label="Sil">✕</button>'
      + '</div>'
      + '</article>';
  }

  function renderOzet(ogeler) {
    var say = { geldi: 0, panik: 0, yaklasiyor: 0, acil: 0, bugun: 0, normal: 0 };
    ogeler.forEach(function (o) { say[o.d.seviye] = (say[o.d.seviye] || 0) + 1; });
    var p = [];
    if (say.geldi) p.push('<span class="ozet-cip uyari">' + say.geldi + ' görevin saati geldi</span>');
    if (say.panik) p.push('<span class="ozet-cip uyari">' + say.panik + ' acil görev 2 saatten fazla bekliyor</span>');
    if (say.yaklasiyor) p.push('<span class="ozet-cip altin">' + say.yaklasiyor + ' görev yaklaşıyor</span>');
    if (say.acil) p.push('<span class="ozet-cip">' + say.acil + ' acil</span>');
    if (say.bugun) p.push('<span class="ozet-cip">' + say.bugun + ' bugün</span>');
    if (say.normal) p.push('<span class="ozet-cip">' + say.normal + ' normal</span>');
    if (!p.length) p.push('<span class="ozet-cip">Açık görev yok</span>');
    p.push('<span class="ozet-cip">Toplam ' + ogeler.length + ' açık</span>');
    el('ozet-satir').innerHTML = p.join('');
  }

  function tamamlananSayiGuncelle() {
    var tamam = 0;
    durum.gorevler.forEach(function (g) { if (g.durum === 'tamam') tamam++; });
    el('tamam-sayi').textContent = String(tamam);
  }

  function geriSayimlariGuncelle(ogeler) {
    var liste = el('liste');
    if (!liste.firstChild) return;
    ogeler.forEach(function (o) {
      var geri = liste.querySelector('[data-geri="' + o.g.id + '"]');
      if (geri) geri.innerHTML = kalanHtml(o.d);
      var bekle = liste.querySelector('[data-bekleme="' + o.g.id + '"]');
      if (bekle) bekle.textContent = L.beklemeMetni(o.d.beklemeMs) + ' bekliyor';
      var kisa = liste.querySelector('[data-kisa="' + o.g.id + '"]');
      if (kisa) kisa.innerHTML = kisaHtml(o.d);
    });
  }

  function filtreCipleriCiz(hepsi, simdi) {
    var kap = el('liste-filtre');
    if (!kap) return;
    var sayilar = { tumu: hepsi.length };
    FILTRELER.forEach(function (f) {
      if (f.k === 'tumu') return;
      sayilar[f.k] = L.filtrele(durum.gorevler, simdi, f.k, '').length;
    });
    kap.innerHTML = FILTRELER.map(function (f) {
      var sec = durum.filtre === f.k;
      return '<button type="button" class="filtre-cip' + (sec ? ' secili' : '') + '" data-filtre="' + f.k + '" aria-pressed="' + (sec ? 'true' : 'false') + '">' + esc(f.ad) + ' <span class="filtre-sayi">' + (sayilar[f.k] || 0) + '</span></button>';
    }).join('');
  }

  /* Liste sadece sıralama, filtre ya da seviye değişince baştan çizilir; geri sayım her saniye yerinde güncellenir. */
  function renderListe(zorla) {
    var simdi = Date.now();
    uyariCubuk(durum.gorevler, simdi);
    topluCubuk();
    var hepsi = L.sirala(durum.gorevler, simdi, durum.siralama).map(function (g) { return { g: g, d: L.degerlendir(g, simdi) }; });
    var sirali = L.filtrele(durum.gorevler, simdi, durum.filtre, durum.arama, durum.siralama);
    var ogeler = sirali.map(function (g) { return { g: g, d: L.degerlendir(g, simdi) }; });
    var filtreVar = durum.filtre !== 'tumu' || !!L.temizMetin(durum.arama, 0);
    var oncekiFiltre = !!durum.oncekiFiltreVar;
    durum.oncekiFiltreVar = filtreVar;
    var ustId = ogeler.length ? ogeler[0].g.id : '';
    var secimImza = durum.toplu ? 'T:' + Object.keys(durum.secili).filter(function (k) { return durum.secili[k]; }).join(',') : '';
    var imza = (filtreVar ? 'f:' + durum.filtre + ':' + L.trNorm(durum.arama) + '#' : '#') + (durum.siralama || 'onerilen') + '#' + secimImza + '#' + ustId + '#' + ogeler.map(function (o) { return o.g.id + ':' + o.d.seviye + (o.g.sabit ? 's' : '') + (o.g.tekrar ? 't' : ''); }).join('|');
    if (!zorla && imza === durum.sonImza) {
      geriSayimlariGuncelle(ogeler);
      return;
    }
    durum.sonImza = imza;
    filtreCipleriCiz(hepsi, simdi);

    /* En üstteki görev değiştiyse yalnız o görevi kısa süre göster (arama/filtre açıkken gösterme). */
    if (filtreVar) {
      durum.sonUstId = ustId || null;
    } else if (oncekiFiltre) {
      durum.sonUstId = ustId || null;
    } else if (durum.ilkRender) {
      durum.ilkRender = false;
      durum.sonUstId = ustId || null;
    } else if (ustId && ustId !== durum.sonUstId) {
      durum.sonUstId = ustId;
      spotGoster(ogeler[0].g, ogeler[0].d);
    } else if (!ustId) {
      durum.sonUstId = null;
    }

    var liste = el('liste');
    if (!ogeler.length) {
      if (filtreVar) {
        liste.innerHTML = '<div class="bos"><b>Eşleşen görev yok</b>Arama ya da filtre açık görevlerle eşleşmedi.<p><button type="button" class="mini" data-temizle-filtre="1">Aramayı ve filtreyi temizle</button></p></div>';
      } else {
        liste.innerHTML = '<div class="bos"><b>Açık görev yok</b>Pati hazır. Yeni görev için <b>+ Görev Ekle</b> düğmesine bas ya da sesle söyle.<p>Örnekleri görmek için: Ayarlar → Örnek veri yükle.</p></div>';
      }
    } else {
      liste.innerHTML = ogeler.map(function (o) { return kartHtml(o.g, o.d); }).join('');
    }
    renderOzet(hepsi);
    tamamlananSayiGuncelle();
  }

  /* --- öne çıkan görev: en üste çıkan görev 3 saniye tek başına görünür --- */
  function spotKartHtml(g, d) {
    var tpl = L.tipBilgi(g.isTipi);
    var hedef = g.firma || g.isteyen || '';
    var alt = [];
    if (d.kalanMs !== null) alt.push('<span class="geri">' + kalanHtml(d) + '</span>');
    if (g.planlanan) alt.push('<span class="plan">Saat ' + L.bicimSaat(g.planlanan) + '</span>');
    if (hedef) alt.push('<span class="hedef">' + esc(hedef) + '</span>');
    alt.push('<span>' + esc(L.beklemeMetni(d.beklemeMs)) + ' bekliyor</span>');
    return '<div class="spot-kart seviye-' + d.seviye + '">'
      + '<div class="tip">' + esc(tpl.ad) + '</div>'
      + '<div class="spot-baslik">' + esc(g.baslik) + '</div>'
      + '<div class="kart-alt">' + alt.join('') + '</div>'
      + '</div>';
  }
  function spotGoster(g, d) {
    clearTimeout(durum.spotZaman);
    var spot = el('spot');
    spot.innerHTML = '<div class="spot-ic"><div class="spot-etiket">Öne çıkan görev</div>'
      + spotKartHtml(g, d)
      + '<div class="spot-surec"></div></div>';
    spot.hidden = false;
    void spot.offsetWidth;
    spot.classList.add('acik');
    durum.spotAcik = true;
    if (gizliZaman) { clearTimeout(gizliZaman); gizliZaman = null; }
    parkIptal();
    if (durum.pencere.gizli && durum.pencere.var) {
      durum.spotGizliydi = true;
      govdeSiniflari();
      pencereYerlestir(false);
    }
    durum.spotZaman = setTimeout(function () { spotBitir(false); }, SPOT_SN);
  }
  function spotBitir(kullaniciActi) {
    clearTimeout(durum.spotZaman);
    durum.spotZaman = null;
    if (!durum.spotAcik) return;
    durum.spotAcik = false;
    var spot = el('spot');
    if (spot) {
      spot.classList.remove('acik');
      setTimeout(function () { if (!durum.spotAcik) spot.hidden = true; }, 220);
    }
    if (durum.spotGizliydi) {
      durum.spotGizliydi = false;
      if (kullaniciActi) { durum.pencere.gizli = false; pencereKaydet(); }
      if (durum.pencere.gizli) sonKapanma = Date.now();
      pencereYerlestir(durum.pencere.gizli);
      if (durum.pencere.gizli) gizliSinifiniGecikmeliUygula();
      else { parkIptal(); govdeSiniflari(); }
    }
  }

  function listeTik(e) {
    var temiz = e.target && e.target.closest ? e.target.closest('[data-temizle-filtre]') : null;
    if (temiz) {
      durum.filtre = 'tumu';
      durum.arama = '';
      var a = el('liste-arama');
      if (a) a.value = '';
      renderListe(true);
      return;
    }
    var kart = e.target && e.target.closest ? e.target.closest('.kart') : null;
    if (!kart) return;
    var id = kart.getAttribute('data-id');
    if (durum.toplu) {
      if (durum.secili[id]) delete durum.secili[id]; else durum.secili[id] = true;
      renderListe(true);
      return;
    }
    var eylem = e.target.closest('[data-islem]');
    if (!eylem) return;
    var islem = eylem.getAttribute('data-islem');
    if (islem === 'tamam') gorevTamamla(id);
    else if (islem === 'ilerlet') gorevIlerlet(id);
    else if (islem === 'duzenle') duzenleAc(id);
    else if (islem === 'sabitle') gorevSabitle(id);
    else if (islem === 'sil') gorevSil(id);
    else if (islem === 'ertele') gorevErtele(id, eylem.getAttribute('data-ertele'));
    else if (islem === 'firma-suz') {
      durum.filtre = 'tumu';
      durum.arama = eylem.getAttribute('data-firma') || '';
      var ar = el('liste-arama');
      if (ar) ar.value = durum.arama;
      renderListe(true);
      bildir('Firma süzüldü: ' + durum.arama + ' — arama kutusunu boşaltınca süzgeç kalkar.');
    }
  }

  function gorevTamamla(id) {
    var g = gorevGetir(id);
    if (!g) return;
    g.durum = 'tamam';
    g.tamamlanma = Date.now();
    g.guncelleme = g.tamamlanma;
    delete durum.yeniIdler[id];
    var sonraki = L.tekrarSonraki(g, g.tamamlanma, kimlikUret());
    if (sonraki) {
      while (gorevGetir(sonraki.id)) sonraki.id = kimlikUret();
      durum.gorevler.push(sonraki);
      durum.yeniIdler[sonraki.id] = true;
      setTimeout(function () { delete durum.yeniIdler[sonraki.id]; renderListe(true); }, 4200);
    }
    kaydet();
    renderListe(true);
    bildir('Tamamlandı: ' + g.baslik + (sonraki ? ' · Yeni tekrar ' + L.bicimTarihSaat(sonraki.planlanan) : '') + ' · Geri almak için Tamamlananlar.');
    asistanDurum('mutlu', 'Görev tamamlandı!', 1500);
  }

  function gorevSabitle(id) {
    var g = gorevGetir(id);
    if (!g) return;
    g.sabit = !g.sabit;
    g.guncelleme = Date.now();
    kaydet();
    renderListe(true);
    bildir(g.sabit ? 'Sabitlendi, en üstte kalır: ' + g.baslik : 'Sabitleme kaldırıldı: ' + g.baslik);
  }

  function gorevErtele(id, tur) {
    var g = gorevGetir(id);
    if (!g) return;
    var simdi = Date.now();
    if (!L.ertelemeZamani(g, simdi, tur)) return;
    L.ertele(g, simdi, tur);
    kaydet();
    renderListe(true);
    bildir('Ertelendi: ' + g.baslik + ' · Yeni saat ' + L.bicimTarihSaat(g.planlanan));
  }

  /* --- geri al (silme işlemleri için) --- */
  function geriAlKaydet() {
    durum.geriAl = { liste: durum.gorevler.slice() };
  }
  function geriAlYap() {
    if (!durum.geriAl) return;
    durum.gorevler = durum.geriAl.liste;
    durum.geriAl = null;
    kaydet();
    firmaListesiniGuncelle();
    renderListe(true);
    if (durum.ctx && durum.ctx.tur === 'tamamlanan') tamamlananAc();
    bildir('Geri alındı.');
  }

  /* --- kaçırılan uyarılar ve toplu işlem çubukları --- */
  function uyariCubuk(gorevler, simdi) {
    var bar = el('uyari-bar');
    if (!bar) return;
    var gelen = L.saatiGelenler(gorevler, simdi);
    if (!gelen.length) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    var adlar = gelen.slice(0, 3).map(function (g) { return g.baslik; }).join(' · ') + (gelen.length > 3 ? ' …' : '');
    bar.innerHTML = '<span class="uyari-metin">⏰ Saati gelen ' + gelen.length + ' görev: ' + esc(adlar) + '</span>'
      + '<button type="button" class="mini kucuk" data-uyari-liste="1">Listele</button>'
      + '<button type="button" class="mini kucuk" data-uyari-gor="1">Gördüm</button>';
  }
  function uyariGor() {
    var gelen = L.saatiGelenler(durum.gorevler, Date.now());
    if (!gelen.length) return;
    gelen.forEach(function (g) { g.uyariVerildi = true; });
    kaydet();
    renderListe(true);
    bildir(gelen.length + ' uyarı görüldü olarak işaretlendi.');
  }
  function topluCubuk() {
    var bar = el('toplu-bar');
    if (!bar) return;
    bar.hidden = !durum.toplu;
    document.body.classList.toggle('toplu-mod', !!durum.toplu);
    if (!durum.toplu) { bar.innerHTML = ''; return; }
    var gorunen = L.filtrele(durum.gorevler, Date.now(), durum.filtre, durum.arama, durum.siralama);
    var say = gorunen.filter(function (g) { return durum.secili[g.id]; }).length;
    var hepsi = gorunen.length > 0 && say === gorunen.length;
    bar.innerHTML = '<span class="toplu-sayi">' + say + ' seçili</span>'
      + '<button type="button" class="mini kucuk" data-toplu="hepsi">' + (hepsi ? 'Seçimi Kaldır' : 'Tümünü Seç') + '</button>'
      + '<button type="button" class="mini kucuk" data-toplu="tamamla"' + (say ? '' : ' disabled') + '>Tamamla</button>'
      + '<button type="button" class="mini kucuk" data-toplu="ertele"' + (say ? '' : ' disabled') + '>1 saat ertele</button>'
      + '<button type="button" class="mini kucuk tehlike" data-toplu="sil"' + (say ? '' : ' disabled') + '>Sil</button>'
      + '<button type="button" class="mini kucuk" data-toplu="kapat">Bitir</button>';
  }
  function topluDegistir() {
    durum.toplu = !durum.toplu;
    durum.secili = {};
    renderListe(true);
    if (durum.toplu) bildir('Toplu seçim açık: kartlara tıklayarak görev seç.');
  }
  function topluTik(eylem) {
    if (!durum.toplu) return;
    var simdi = Date.now();
    if (eylem === 'kapat') { durum.toplu = false; durum.secili = {}; renderListe(true); return; }
    var gorunen = L.filtrele(durum.gorevler, simdi, durum.filtre, durum.arama, durum.siralama);
    if (eylem === 'hepsi') {
      var hepsi = gorunen.length > 0 && gorunen.every(function (g) { return durum.secili[g.id]; });
      durum.secili = {};
      if (!hepsi) gorunen.forEach(function (g) { durum.secili[g.id] = true; });
      renderListe(true);
      return;
    }
    var idler = Object.keys(durum.secili).filter(function (k) { return durum.secili[k] && gorevGetir(k); });
    if (!idler.length) { bildir('Önce görev seç.'); return; }
    if (eylem === 'tamamla') {
      idler.forEach(function (id) {
        var g = gorevGetir(id);
        if (!g) return;
        g.durum = 'tamam'; g.tamamlanma = simdi; g.guncelleme = simdi;
        var sonraki = L.tekrarSonraki(g, simdi, kimlikUret());
        if (sonraki) { while (gorevGetir(sonraki.id)) sonraki.id = kimlikUret(); durum.gorevler.push(sonraki); }
      });
      durum.secili = {};
      kaydet(); renderListe(true);
      bildir(idler.length + ' görev tamamlandı.');
      asistanDurum('mutlu', 'Görevler tamamlandı!', 1500);
    } else if (eylem === 'ertele') {
      idler.forEach(function (id) { var g = gorevGetir(id); if (g) L.ertele(g, simdi, '1sa'); });
      durum.secili = {};
      kaydet(); renderListe(true);
      bildir(idler.length + ' görev 1 saat ertelendi.');
    } else if (eylem === 'sil') {
      geriAlKaydet();
      var silinen = idler.length;
      durum.gorevler = durum.gorevler.filter(function (g) { return !durum.secili[g.id]; });
      durum.secili = {};
      kaydet(); firmaListesiniGuncelle(); renderListe(true);
      bildir(silinen + ' görev silindi.', { etiket: 'Geri al', fn: geriAlYap, sure: 8000 });
    }
  }

  function gorevIlerlet(id) {
    var g = gorevGetir(id);
    if (!g) return;
    var yeni = L.sonrakiAsama(g, Date.now());
    if (!yeni) return;
    var ix = durum.gorevler.indexOf(g);
    durum.gorevler[ix] = yeni;
    durum.yeniIdler[yeni.id] = true;
    if (yeni.firma) { durum.sonFirma = yeni.firma; kaydetYerel(); }
    kaydet();
    firmaListesiniGuncelle();
    renderListe(true);
    bildir('Aşama ilerledi: ' + L.tipBilgi(g.isTipi).ad + ' → ' + L.tipBilgi(yeni.isTipi).ad);
    setTimeout(function () { delete durum.yeniIdler[yeni.id]; renderListe(true); }, 4200);
  }

  function gorevGeriAl(id) {
    var g = gorevGetir(id);
    if (!g) return;
    g.durum = 'acik';
    g.tamamlanma = null;
    g.guncelleme = Date.now();
    kaydet();
    renderListe(true);
    if (durum.ctx && durum.ctx.tur === 'tamamlanan') tamamlananAc();
    bildir('Geri alındı: ' + g.baslik);
  }

  /* --- pencereler --- */
  function sayfaAc(baslik, govdeHtml, sinif, buyuk) {
    var katman = el('katman');
    katman.innerHTML = '<div class="perde" data-kapat="1"></div>'
      + '<section class="sayfa' + (buyuk ? ' buyuk' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(baslik) + '">'
      + '<header class="sayfa-ust"><h2>' + esc(baslik) + '</h2><button type="button" class="mini kucuk" data-kapat="1" aria-label="Kapat">Kapat</button></header>'
      + '<div class="sayfa-govde">' + govdeHtml + '</div></section>';
    katman.classList.add('acik');
    durum.ctx = { tur: sinif || '' };
  }

  function sayfaKapat() {
    var taslakKapandi = durum.ctx && durum.ctx.tur === 'taslak';
    el('katman').classList.remove('acik');
    el('katman').innerHTML = '';
    durum.ctx = null;
    if (taslakKapandi) {
      var vardi = (durum.taslaklar || []).length;
      durum.taslaklar = [];
      durum.taslakUyari = '';
      durum.taslakOzet = '';
      durum.taslakMetin = '';
      if (vardi) {
        sesDurumYaz('Taslaklar iptal edildi. Hazır.');
        if ((document.body.getAttribute('data-asistan') || 'hazir') === 'mutlu') asistanDurum('hazir', 'Taslaklar iptal edildi.', 1800);
      }
    }
  }

  function dtDeger(ms) {
    var d = new Date(ms);
    function i(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + i(d.getMonth() + 1) + '-' + i(d.getDate()) + 'T' + i(d.getHours()) + ':' + i(d.getMinutes());
  }

  function noktaHtml(alan, secili) {
    var s = '';
    for (var i = 1; i <= 5; i++) {
      s += '<button type="button" class="nokta' + (i === secili ? ' secili' : '') + '" data-alan="' + alan + '" data-deger="' + i + '" aria-pressed="' + (i === secili ? 'true' : 'false') + '">' + i + '</button>';
    }
    return s;
  }

  function duzenleAc(id) {
    var g = gorevGetir(id);
    if (!g) return;
    var tipSecenekleri = L.TIP_SIRASI.map(function (k) {
      var t = L.tipBilgi(k);
      return '<option value="' + k + '"' + (k === g.isTipi ? ' selected' : '') + '>' + esc(t.ad) + '</option>';
    }).join('');
    var html = ''
      + (g.belirsiz ? '<div class="uyari-kutu">Yapay zekâ notu: ' + esc(g.belirsiz) + '</div>' : '')
      + (g.hamMetin ? '<div class="ham-kutu">Duyulan: “' + esc(L.temizMetin(g.hamMetin, 400)) + '”</div>' : '')
      + '<form id="duzenle-form" class="form" autocomplete="off">'
      + '<label class="alan"><span>Başlık</span><input id="d-baslik" class="girdi" type="text" maxlength="120" value="' + esc(g.baslik) + '"></label>'
      + '<div class="alan-ikili">'
      + '<label class="alan"><span>Firma</span><input id="d-firma" class="girdi" type="text" list="firma-listesi" maxlength="60" value="' + esc(g.firma) + '"></label>'
      + '<label class="alan"><span>İsteyen</span><input id="d-isteyen" class="girdi" type="text" list="kisi-listesi" maxlength="60" value="' + esc(g.isteyen) + '"></label>'
      + '</div>'
      + '<label class="alan"><span>İş tipi</span><select id="d-tip" class="girdi">' + tipSecenekleri + '</select></label>'
      + '<div class="alan"><span>Aciliyet (1 normal – 5 en acil)</span><div class="nokta-satir">' + noktaHtml('aciliyet', g.aciliyet) + '</div></div>'
      + '<div class="alan"><span>Önem (1 düşük – 5 çok önemli)</span><div class="nokta-satir">' + noktaHtml('onem', g.onem) + '</div></div>'
      + '<label class="alan"><span>Yapılacak saat (boş = zamanlı değil; saat gelince en üste çıkar)</span><input id="d-plan" class="girdi" type="datetime-local" value="' + (g.planlanan ? dtDeger(g.planlanan) : '') + '"></label>'
      + (g.tekrar ? '<label class="alan"><span>Tekrar (eski tip görev)</span><select id="d-tekrar" class="girdi">' + L.TEKRARLAR.map(function (t) {
        return '<option value="' + t.k + '"' + ((g.tekrar || '') === t.k ? ' selected' : '') + '>' + esc(t.ad) + '</option>';
      }).join('') + '</select></label>' : '')
      + '<div class="alan-ikili">'
      + '<label class="alan"><span>Ek bilgi</span><input id="d-ek" class="girdi" type="text" maxlength="60" value="' + esc(g.ekAlan) + '"></label>'
      + '<label class="alan"><span>Not</span><input id="d-not" class="girdi" type="text" maxlength="240" value="' + esc(g.not) + '"></label>'
      + '</div>'
      + (Array.isArray(g.notGecmisi) && g.notGecmisi.length
        ? '<div class="not-gecmis"><b>Eski notlar</b>' + g.notGecmisi.slice().reverse().map(function (n) {
          return '<div>' + esc(L.temizMetin(n.not, 240)) + ' <span class="soluk">· ' + esc(n.zaman ? L.bicimTarihSaat(n.zaman) : '') + '</span></div>';
        }).join('') + '</div>'
        : '')
      + '<div class="form-dugme"><button type="submit" class="birincil">Kaydet</button><button type="button" class="mini tehlike" id="d-sil">Sil</button></div>'
      + '</form>';
    sayfaAc('Görevi Düzenle', html, 'duzenle');
    durum.ctx.id = id;
    durum.ctx.aciliyet = g.aciliyet;
    durum.ctx.onem = g.onem;
    el('duzenle-form').addEventListener('submit', function (e) { e.preventDefault(); duzenleKaydet(); });
    el('d-sil').addEventListener('click', function () { gorevSil(id); });
  }

  function duzenleKaydet() {
    var c = durum.ctx;
    if (!c || c.tur !== 'duzenle') return;
    var g = gorevGetir(c.id);
    if (!g) { sayfaKapat(); return; }
    var eskiTip = g.isTipi, eskiFirma = g.firma, eskiIsteyen = g.isteyen;
    var baslik = (el('d-baslik').value || '').trim();
    var firma = (el('d-firma').value || '').trim();
    var isteyen = (el('d-isteyen').value || '').trim();
    var tip = el('d-tip').value;
    var ek = (el('d-ek').value || '').trim();
    var not = (el('d-not').value || '').trim();
    var planDeger = el('d-plan').value || '';
    var planlanan = planDeger ? new Date(planDeger).getTime() : null;
    if (planlanan !== null && !isFinite(planlanan)) planlanan = null;
    if (!L.IS_TIPLERI[tip]) tip = 'diger';
    baslik = L.temizMetin(baslik, 120);
    firma = L.temizMetin(firma, 60);
    isteyen = L.temizMetin(isteyen, 60);
    ek = L.temizMetin(ek, 60);
    not = L.temizMetin(not, 240);
    if (!baslik || baslik === L.baslikUret(eskiTip, eskiFirma)) baslik = L.baslikUret(tip, firma);
    g.baslik = baslik;
    g.firma = firma;
    g.isteyen = isteyen;
    g.isTipi = tip;
    g.ekAlan = ek;
    L.notGuncelle(g, not, Date.now());
    var tekrarKutu = el('d-tekrar');
    if (tekrarKutu) g.tekrar = L.tekrarAd(tekrarKutu.value || '') ? tekrarKutu.value : '';
    g.planlanan = planlanan;
    g.saatMetni = planlanan ? L.bicimSaat(planlanan) : '';
    g.aciliyet = Math.round(L.sayiSinirla(c.aciliyet, 1, 5, 3));
    g.onem = Math.round(L.sayiSinirla(c.onem, 1, 5, 3));
    g.guncelleme = Date.now();
    if (eskiTip !== g.isTipi || eskiFirma !== g.firma || eskiIsteyen !== g.isteyen) {
      ogrenGonder({
        tur: 'duzeltme', ham: g.hamMetin || '',
        eski: { isTipi: eskiTip, firma: eskiFirma, isteyen: eskiIsteyen },
        yeni: { isTipi: g.isTipi, firma: g.firma, isteyen: g.isteyen }
      });
    }
    if (g.firma) { durum.sonFirma = g.firma; kaydetYerel(); }
    kaydet();
    sayfaKapat();
    firmaListesiniGuncelle();
    renderListe(true);
    bildir('Görev güncellendi.');
  }

  function gorevSil(id) {
    var g = gorevGetir(id);
    if (!g) return;
    geriAlKaydet();
    durum.gorevler = durum.gorevler.filter(function (x) { return x.id !== id; });
    delete durum.yeniIdler[id];
    kaydet();
    sayfaKapat();
    firmaListesiniGuncelle();
    renderListe(true);
    bildir('Silindi: ' + g.baslik, { etiket: 'Geri al', fn: geriAlYap, sure: 7000 });
  }

  function tamamlananAc() {
    var tamam = durum.gorevler.filter(function (g) { return g.durum === 'tamam'; })
      .sort(function (a, b) { return (b.tamamlanma || 0) - (a.tamamlanma || 0); })
      .slice(0, 500);
    var html;
    if (!tamam.length) {
      html = '<p class="ayar-notu">Henüz tamamlanan görev yok. Karttaki ✓ düğmesine basınca buraya gelir.</p>';
    } else {
      html = '<p class="ayar-notu">' + tamam.length + ' tamamlanan görev. Geri alabilir, düzenleyebilir ya da silebilirsin.</p>'
        + '<div class="form-dugme" style="margin-bottom:6px"><button type="button" class="mini tehlike" data-tamam-temizle="1">Tamamlananları temizle</button></div>'
        + tamam.map(function (g) {
          return '<div class="tamam-satir"><div class="t-baslik">' + esc(g.baslik) + '<small>' + L.bicimTarihSaat(g.tamamlanma)
            + (g.not ? ' · ' + esc(L.temizMetin(g.not, 90)) : '') + (g.tekrar ? ' · Tekrar: ' + esc(L.tekrarAd(g.tekrar)) : '') + '</small></div>'
            + '<span class="t-saat">' + esc(L.tipBilgi(g.isTipi).ad) + '</span>'
            + '<button type="button" class="mini kucuk" data-geri-al="' + esc(g.id) + '">Geri al</button>'
            + '<button type="button" class="mini kucuk" data-tamam-duzenle="' + esc(g.id) + '" title="Düzenle" aria-label="Düzenle">✎</button>'
            + '<button type="button" class="mini kucuk tehlike" data-tamam-sil="' + esc(g.id) + '" title="Sil" aria-label="Sil">✕</button></div>';
        }).join('');
    }
    sayfaAc('Tamamlananlar', html, 'tamamlanan', true);
  }

  function tamamlananTemizle() {
    var sayi = durum.gorevler.filter(function (g) { return g.durum === 'tamam'; }).length;
    if (!sayi) { bildir('Silinecek tamamlanan görev yok.'); return; }
    if (!window.confirm(sayi + ' tamamlanan görev silinsin mi? Geri alabilirsin.')) return;
    geriAlKaydet();
    durum.gorevler = durum.gorevler.filter(function (g) { return g.durum !== 'tamam'; });
    kaydet();
    tamamlananAc();
    renderListe(true);
    bildir(sayi + ' tamamlanan görev silindi.', { etiket: 'Geri al', fn: geriAlYap, sure: 8000 });
  }

  function kopyala(metin, mesaj) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(metin).then(function () { bildir(mesaj); }, function () { kopyalaYedek(metin, mesaj); });
    } else kopyalaYedek(metin, mesaj);
  }
  function kopyalaYedek(metin, mesaj) {
    try {
      var ta = el('devir-metin');
      var gecici = false;
      if (!ta) {
        ta = document.createElement('textarea');
        ta.value = metin;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        (el('kabuk') || document.body).appendChild(ta);
        gecici = true;
      }
      ta.focus();
      ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand && document.execCommand('copy');
      if (gecici) ta.remove();
      bildir(ok ? mesaj : 'Kopyalanamadı. Metni seçip Ctrl+C yap.');
    } catch (e) { bildir('Kopyalanamadı. Metni seçip Ctrl+C yap.'); }
  }

  async function devirKaydet(metin) {
    if (!durum.sunucuVar) return;
    try {
      var y = await fetch('/api/devir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ metin: metin }) });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (y.ok && Array.isArray(v.liste)) durum.devirler = v.liste;
    } catch (e) {}
  }
  function devirHtml(metin) {
    var eski = durum.devirEski || [];
    var html = '<textarea id="devir-metin" class="girdi devir-alan" readonly>' + esc(metin) + '</textarea>'
      + '<div class="devir-dugme"><button type="button" class="birincil" id="devir-kopyala">Kopyala</button><button type="button" class="mini" data-kapat="1">Kapat</button></div>'
      + '<p class="ayar-notu">Bu metni WhatsApp, e-posta ya da nota yapıştırabilirsin. Gün devri her açılışta bu bilgisayara kaydedilir.</p>';
    if (eski.length) {
      html += '<div class="bolum-baslik">Eski gün raporları (' + eski.length + ')</div><div class="devir-eski">'
        + eski.slice(0, 30).map(function (d, i) {
          return '<div class="devir-satir"><span class="devir-gun">' + esc(d.gun || L.bicimTarihSaat(d.tarih || Date.now())) + '</span>'
            + '<button type="button" class="mini kucuk" data-devir-goster="' + i + '">Göster</button>'
            + '<button type="button" class="mini kucuk" data-devir-kopya="' + i + '">Kopyala</button></div>';
        }).join('') + '</div>';
    }
    return html;
  }
  async function devirAc() {
    var metin = L.devirMetni(durum.gorevler, Date.now());
    sayfaAc('Gün Devri', devirHtml(metin), 'devir');
    el('devir-kopyala').addEventListener('click', function () { kopyala(metin, 'Gün devri kopyalandı.'); });
    await devirKaydet(metin);
    if (!durum.ctx || durum.ctx.tur !== 'devir') return;
    durum.devirEski = (durum.devirler || []).filter(function (d) { return d && d.metin && d.metin !== metin; });
    sayfaAc('Gün Devri', devirHtml(metin), 'devir');
    el('devir-kopyala').addEventListener('click', function () { kopyala(metin, 'Gün devri kopyalandı.'); });
  }

  /* --- ayarlar --- */
  function ayarlariUygula(v) {
    if (!v || typeof v !== 'object') return;
    var a = v.ayarlar || {};
    durum.ayarlar = {
      model: a.model || VARSAYILAN_AYARLAR.model,
      kisiler: Array.isArray(a.kisiler) ? a.kisiler : [],
      firmalar: Array.isArray(a.firmalar) ? a.firmalar : [],
      terimler: Array.isArray(a.terimler) ? a.terimler : [],
      kullaniciRolu: a.kullaniciRolu || VARSAYILAN_AYARLAR.kullaniciRolu,
      gruplar: Array.isArray(a.gruplar) && a.gruplar.length ? a.gruplar : PERSONEL_GRUPLARI
    };
    if (v.ogrenme) ogrenmeAl(v.ogrenme);
    durum.anahtarVar = !!v.anahtarVar;
    durum.sunucuVar = true;
  }

  function ogrenmeNotu() {
    var o = durum.ogrenme || {};
    var duz = Number(o.toplamDuzeltme != null ? o.toplamDuzeltme : o.duzeltmeSayisi) || 0;
    return 'Şimdiye kadar öğrenilen: <b>' + (o.kisiler || []).length + '</b> kişi, <b>' + (o.firmalar || []).length + '</b> firma, <b>' + (o.terimler || []).length + '</b> terim, <b>' + duz + '</b> düzeltme, <b>' + (Number(o.eklemeSayisi) || 0) + '</b> görev ekleme.';
  }

  function ogrenmeListeHtml() {
    var o = durum.ogrenme || {};
    var kisiler = o.kisiler || [], firmalar = o.firmalar || [], terimler = o.terimler || [], duz = o.duzeltmeler || [];
    function cipHtml(alan, deger) {
      return '<span class="ogren-cip">' + esc(deger) + '<button type="button" class="ogren-sil" data-ogren-sil="' + alan + '" data-deger="' + esc(deger) + '" title="Bu kaydı sil" aria-label="Sil">×</button></span>';
    }
    var b = [];
    b.push('<div class="ogren-bolum"><b>Kişiler (' + kisiler.length + ')</b><div class="ogren-cip-satir">' + (kisiler.length ? kisiler.map(function (k) { return cipHtml('kisiler', k); }).join('') : '<span class="ayar-notu">Henüz kişi öğrenilmedi.</span>') + '</div></div>');
    b.push('<div class="ogren-bolum"><b>Firmalar (' + firmalar.length + ')</b><div class="ogren-cip-satir">' + (firmalar.length ? firmalar.map(function (k) { return cipHtml('firmalar', k); }).join('') : '<span class="ayar-notu">Henüz firma öğrenilmedi.</span>') + '</div></div>');
    b.push('<div class="ogren-bolum"><b>Terimler (' + terimler.length + ')</b><div class="ogren-cip-satir">' + (terimler.length ? terimler.map(function (k) { return cipHtml('terimler', k); }).join('') : '<span class="ayar-notu">Henüz terim öğrenilmedi.</span>') + '</div></div>');
    var toplam = Number(o.toplamDuzeltme != null ? o.toplamDuzeltme : o.duzeltmeSayisi) || 0;
    var duzHtml = duz.length
      ? duz.slice(-10).map(function (d) {
        return '<div class="ogren-duz"><span class="ogren-duz-alan">' + esc(ALAN_ADLARI[d.alan] || d.alan) + '</span> '
          + (d.eski ? '<span class="ogren-duz-eski">' + esc(d.eski) + '</span> → ' : '')
          + '<b>' + esc(d.yeni) + '</b>'
          + (d.ham ? '<span class="ogren-duz-ham">“' + esc(L.temizMetin(d.ham, 140)) + '”</span>' : '')
          + '<button type="button" class="ogren-sil" data-ogren-sil="duzeltmeler" data-zaman="' + esc(String(d.zaman || 0)) + '" data-alan-adi="' + esc(d.alan) + '" data-yeni="' + esc(d.yeni) + '" title="Bu düzeltmeyi sil" aria-label="Sil">×</button></div>';
      }).join('')
      : '<span class="ayar-notu">Henüz düzeltme örneği yok. Bir kartı düzenleyince burada görünür.</span>';
    b.push('<div class="ogren-bolum"><b>Düzeltmeler (' + duz.length + ' kayıt / toplam ' + toplam + ')</b>' + duzHtml + '</div>');
    return '<div class="ogren-liste">' + b.join('') + '</div>';
  }

  async function ogrenmeSil() {
    if (!window.confirm('Öğrenilen kişi, firma ve düzeltme örnekleri silinsin mi? Kayıtlı ayarların ve görevlerin silinmez.')) return;
    try {
      var y = await fetch('/api/ogren', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ temizle: true }) });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (!y.ok || !v.tamam) { bildir('Öğrenilenler silinemedi.'); return; }
      ogrenmeAl(v.ogrenme);
      firmaListesiniGuncelle();
      ayarlarAc();
      bildir('Öğrenilenler sıfırlandı.');
    } catch (e) { bildir('Sunucuya ulaşılamadı.'); }
  }

  async function ogrenmeSilTek(btn) {
    var alan = btn.getAttribute('data-ogren-sil');
    var govde = { sil: true, alan: alan, deger: btn.getAttribute('data-deger') || '' };
    if (alan === 'duzeltmeler') {
      govde.zaman = Number(btn.getAttribute('data-zaman')) || 0;
      govde.alanAdi = btn.getAttribute('data-alan-adi') || '';
      govde.yeni = btn.getAttribute('data-yeni') || '';
    }
    if (!durum.sunucuVar) { bildir('Sunucuya ulaşılamıyor.'); return; }
    try {
      var y = await fetch('/api/ogren', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (!y.ok || !v.tamam) { bildir('Kayıt silinemedi.'); return; }
      ogrenmeAl(v.ogrenme);
      firmaListesiniGuncelle();
      ayarlarAc();
      var det = el('a-ogren-detay');
      if (det) det.open = true;
      bildir('Öğrenilen kayıt silindi.');
    } catch (e) { bildir('Sunucuya ulaşılamadı.'); }
  }

  function satirListesi(metin) {
    return String(metin || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function gruplariMetne(gruplar) {
    return (Array.isArray(gruplar) ? gruplar : []).map(function (g) { return g.ad + ': ' + (g.kisiler || []).join(', '); }).join('\n');
  }
  function gruplariOku(metin) {
    var cikti = [];
    satirListesi(metin).forEach(function (satir) {
      var ix = satir.indexOf(':');
      var ad = (ix >= 0 ? satir.slice(0, ix) : satir).replace(/\s+/g, ' ').trim().slice(0, 30);
      var kisiler = (ix >= 0 ? satir.slice(ix + 1) : '').split(',').map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean).slice(0, 30);
      if (ad && kisiler.length) cikti.push({ ad: ad, kisiler: kisiler });
    });
    return cikti;
  }

  function ayarlarAc() {
    var a = durum.ayarlar;
    var html = ''
      + '<div class="bolum-baslik">Yapay zekâ (ses analizi)</div>'
      + '<p class="ayar-notu">' + (durum.sunucuVar
        ? (durum.anahtarVar ? 'Anahtar kayıtlı <b class="var">✓</b> — ses kaydı doğrudan analiz edilir.' : 'Anahtar yok <b class="yok">— ses kaydı otomatik analiz edilemez.</b> Akış: anahtar olmadan kayıtta yalnız canlı yazı kullanılır; yazı varsa yerel analiz taslak çıkarır, yazı yoksa görev çıkmaz. Görev Ekle, yazıdan analiz, sıralama ve gün devri anahtarsız da çalışır.')
        : 'Sunucuya ulaşılamıyor. Uygulamayı Baslat.cmd ile aç.') + '</p>'
      + '<label class="alan"><span>Gemini API anahtarı (Google AI Studio)</span><input id="a-anahtar" class="girdi" type="password" placeholder="' + (durum.anahtarVar ? 'Kayıtlı — değiştirmek için yeni anahtar yapıştır' : 'AIza…') + '" autocomplete="off"></label>'
      + '<label class="alan"><span>Model</span><input id="a-model" class="girdi" type="text" value="' + esc(a.model || '') + '" placeholder="' + VARSAYILAN_MODEL + '"></label>'
      + '<p class="ayar-notu">Anahtar yalnızca bu bilgisayarda, veri klasöründe tutulur; tarayıcıya geri gönderilmez.</p>'
      + '<div class="bolum-baslik">Bağlam sözlüğü (paraziti yenmek için)</div>'
      + '<label class="alan"><span>Kişiler — her satıra bir kişi, ör. Hakan Bey (Patron)</span><textarea id="a-kisiler" rows="3">' + esc((a.kisiler || []).join('\n')) + '</textarea></label>'
      + '<label class="alan"><span>Firmalar — her satıra bir firma</span><textarea id="a-firmalar" rows="3">' + esc((a.firmalar || []).join('\n')) + '</textarea></label>'
      + '<label class="alan"><span>İş terimleri — virgül ya da satırla ayır</span><textarea id="a-terimler" rows="2">' + esc((a.terimler || []).join(', ')) + '</textarea></label>'
      + '<label class="alan"><span>Personel grupları — her satıra bir grup: Grup adı: Kişi 1, Kişi 2</span><textarea id="a-gruplar" rows="3">' + esc(gruplariMetne(a.gruplar)) + '</textarea></label>'
      + '<div class="form-dugme" style="margin-bottom:4px"><button type="button" class="birincil" id="a-kaydet">Ayarları Kaydet</button><button type="button" class="mini tehlike" id="a-anahtar-sil">Anahtarı sil</button></div>'
      + '<div class="bolum-baslik">Öğrenme — yapay zekâ düzeltmelerinden öğrenir</div>'
      + '<p class="ayar-notu" id="a-ogrenme-notu">' + ogrenmeNotu() + '</p>'
      + '<details class="ogren-detay" id="a-ogren-detay"><summary>Öğrenilenleri gör</summary>' + ogrenmeListeHtml() + '</details>'
      + '<p class="ayar-notu">Görev ekledikçe firma ve kişi adlarını, kartları düzelttikçe doğru alanları öğrenir; sonraki ses ve yazı analizlerinde bunları kullanır. Her şey bu bilgisayarda saklanır.</p>'
      + '<div class="form-dugme" style="margin-bottom:4px"><button type="button" class="mini tehlike" id="a-ogrenme-sil">Öğrenilenleri sıfırla</button></div>'
      + '<div class="bolum-baslik">Görünüm</div>'
      + '<div class="alan-ikili">'
      + '<label class="alan"><span>Yazı boyutu</span><select id="a-yazi" class="girdi">' + YAZI_SECENEKLERI.map(function (y) {
        return '<option value="' + y.k + '"' + (durum.yaziBoyutu === y.k ? ' selected' : '') + '>' + y.ad + '</option>';
      }).join('') + '</select></label>'
      + '<label class="alan"><span>Panel genişliği</span><select id="a-genislik" class="girdi">' + GENISLIK_SECENEKLERI.map(function (g) {
        return '<option value="' + g + '"' + (durum.genislik === g ? ' selected' : '') + '>' + g + ' piksel' + (g === 440 ? ' (normal)' : '') + '</option>';
      }).join('') + '</select></label>'
      + '</div>'
      + '<label class="alan"><span>Arka plan</span><select id="a-arka" class="girdi">'
      + '<option value="1"' + (durum.arkaHareket ? ' selected' : '') + '>Dinamik (ışıklı, hareketli)</option>'
      + '<option value="0"' + (durum.arkaHareket ? '' : ' selected') + '>Sade (sabit)</option>'
      + '</select></label>'
      + '<p class="ayar-notu">Bu ayarlar hemen uygulanır ve bu bilgisayarda saklanır.</p>'
      + '<div class="bolum-baslik">Güncellemeler</div>'
      + '<p class="ayar-notu" id="a-guncelleme-durum">' + guncellemeDurumMetni() + '</p>'
      + '<p class="ayar-notu">Uygulama açılışta ve 30 dakikada bir GitHub\'taki son sürüme bakar. Yeni sürüm çıkınca üstte <b>Güncelle</b> düğmesi görünür; basınca indirir, kurar ve kendini yeniden başlatır. Görevlerin, ayarların ve öğrenilenler korunur.</p>'
      + '<div class="yedek-satir" style="margin-bottom:4px"><button type="button" class="mini" id="a-guncelle-denetle">Güncellemeleri denetle</button></div>'
      + '<div class="bolum-baslik">Pencere</div>'
      + '<p class="ayar-notu">Pencere çerçevesizdir ve ekranın sol ya da sağ kenarına yapışık durur. Fareyi ekranın o kenarına götürünce panel yumuşak bir kaymayla kenardan çıkar; fare panelden ayrılınca geri çekilir. Gizliyken ekran kenarında yalnızca ince altın bir çizgi görünür. <b>Sağa Al / Sola Al</b> kenarı değiştirir, <b>Gizle</b> paneli hemen geri çeker.</p>'
      + '<div class="form-dugme" style="margin-bottom:4px"><button type="button" class="mini tehlike" id="a-kapat">Uygulamayı kapat</button></div>'
      + '<div class="bolum-baslik">Veriler (bu bilgisayarda saklanır)</div>'
      + '<p class="ayar-notu">Görevler hem tarayıcıda hem <b>veri/gorevler.json</b> dosyasında tutulur. Sunucu günde bir kez <b>veri/yedek/</b> klasörüne otomatik yedek yazar (son 14 gün). İndirdiğin yedekte görevler, ayarlar ve öğrenilenler bulunur; API anahtarı yedeğe yazılmaz.</p>'
      + '<div class="yedek-satir">'
      + '<button type="button" class="mini" id="a-yedek">Yedeği indir</button>'
      + '<button type="button" class="mini" id="a-geri-yukle">Yedeği geri yükle</button>'
      + '<button type="button" class="mini" id="a-ornek">Örnek veri yükle</button>'
      + '<button type="button" class="mini tehlike" id="a-hepsini-sil">Tüm görevleri sil</button>'
      + '</div>'
      + '<input type="file" id="a-dosya" accept="application/json,.json" hidden>'
      + '<div class="bolum-baslik">Klavye kısayolları</div>'
      + '<ul class="kisayol-liste">'
      + '<li><kbd>N</kbd> Görev Ekle · <kbd>T</kbd> Tamamlananlar · <kbd>D</kbd> Gün Devri · <kbd>B</kbd> Toplu seçim</li>'
      + '<li><kbd>/</kbd> Arama kutusuna git</li>'
      + '<li><kbd>Alt+1</kbd> Çok acil · <kbd>Alt+2</kbd> Bugün · <kbd>Alt+3</kbd> Normal (Görev Ekle penceresinde öncelik seçer)</li>'
      + '<li><kbd>Ctrl+Shift+V</kbd> Son firmayı seç</li>'
      + '<li><kbd>Enter</kbd> Yeni firma ya da kişi kutusunda ekler</li>'
      + '<li><kbd>Esc</kbd> Açık pencereyi kapatır</li>'
      + '</ul>';
    sayfaAc('Ayarlar', html, 'ayarlar');
    el('a-kaydet').addEventListener('click', ayarlarKaydet);
    el('a-anahtar-sil').addEventListener('click', anahtarSil);
    el('a-ogrenme-sil').addEventListener('click', ogrenmeSil);
    el('a-yedek').addEventListener('click', yedekIndir);
    el('a-geri-yukle').addEventListener('click', function () { el('a-dosya').click(); });
    el('a-dosya').addEventListener('change', yedekDosyaSec);
    el('a-ornek').addEventListener('click', function () { ornekYukle(false); });
    el('a-hepsini-sil').addEventListener('click', hepsiniSil);
    el('a-kapat').addEventListener('click', uygulamaKapat);
    el('a-yazi').addEventListener('change', function () {
      durum.yaziBoyutu = el('a-yazi').value;
      kaydetYerel();
      gorunumUygula();
      bildir('Yazı boyutu değişti.');
    });
    el('a-genislik').addEventListener('change', function () {
      durum.genislik = Number(el('a-genislik').value) || PENCERE_GENISLIK;
      kaydetYerel();
      gorunumUygula();
      if (durum.pencere.var) pencereYerlestir(durum.pencere.gizli);
      bildir('Panel genişliği: ' + durum.genislik + ' piksel');
    });
    el('a-arka').addEventListener('change', function () {
      durum.arkaHareket = el('a-arka').value === '1';
      kaydetYerel();
      gorunumUygula();
      bildir(durum.arkaHareket ? 'Arka plan hareketi açık.' : 'Arka plan sabit.');
    });
    el('a-guncelle-denetle').addEventListener('click', async function () {
      var d = el('a-guncelleme-durum');
      if (d) d.textContent = 'Denetleniyor…';
      await guncellemeDenetle(true);
      var d2 = el('a-guncelleme-durum');
      if (d2) d2.innerHTML = guncellemeDurumMetni();
      bildir(durum.guncelleme.var ? 'Yeni sürüm var: ' + durum.guncelleme.yeni : (durum.guncelleme.hata || 'Uygulama güncel.'));
    });
    var arkaKutu = el('a-arka');
    if (arkaKutu) arkaKutu.value = durum.arkaHareket ? '1' : '0';
  }

  function uygulamaKapat() {
    if (!durum.sunucuVar) { window.close(); return; }
    fetch('/api/kapat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (y) { return y.json(); })
      .then(function (v) { if (!v || !v.tamam) bildir('Kapatma isteği gönderilemedi.'); })
      .catch(function () { bildir('Sunucuya ulaşılamadı.'); });
  }

  async function ayarlarKaydet() {
    if (!durum.sunucuVar) { bildir('Sunucuya ulaşılamıyor. Uygulamayı Baslat.cmd ile aç.'); return; }
    var govde = {
      model: (el('a-model').value || '').trim() || VARSAYILAN_MODEL,
      kisiler: satirListesi(el('a-kisiler').value),
      firmalar: satirListesi(el('a-firmalar').value),
      terimler: satirListesi(el('a-terimler').value.replace(/,/g, '\n')),
      gruplar: gruplariOku(el('a-gruplar') ? el('a-gruplar').value : '')
    };
    var anahtar = (el('a-anahtar').value || '').trim();
    if (anahtar) govde.apiKey = anahtar;
    try {
      var y = await fetch('/api/ayarlar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (!y.ok) { bildir((v && v.hata) || 'Ayarlar kaydedilemedi.'); return; }
      ayarlariUygula(v);
      firmaListesiniGuncelle();
      sayfaKapat();
      bildir(durum.anahtarVar ? 'Ayarlar kaydedildi. Yapay zekâ hazır.' : 'Ayarlar kaydedildi (API anahtarı yok).');
    } catch (e) { bildir('Sunucuya ulaşılamadı.'); }
  }

  async function anahtarSil() {
    try {
      var y = await fetch('/api/ayarlar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiKeySil: true }) });
      var v = {};
      try { v = await y.json(); } catch (e) {}
      if (!y.ok) { bildir('Anahtar silinemedi.'); return; }
      ayarlariUygula(v);
      bildir('API anahtarı silindi.');
      ayarlarAc();
    } catch (e) { bildir('Sunucuya ulaşılamadı.'); }
  }

  function yedekIndir() {
    var paket = {
      uygulama: 'sultanin-ajandasi', surum: L.SURUM, tarih: new Date().toISOString(),
      gorevler: durum.gorevler, sonFirma: durum.sonFirma,
      ayarlar: {
        model: durum.ayarlar.model, kisiler: durum.ayarlar.kisiler, firmalar: durum.ayarlar.firmalar,
        terimler: durum.ayarlar.terimler, gruplar: durum.ayarlar.gruplar, kullaniciRolu: durum.ayarlar.kullaniciRolu
      },
      ogrenme: {
        kisiler: durum.ogrenme.kisiler, firmalar: durum.ogrenme.firmalar,
        terimler: durum.ogrenme.terimler, duzeltmeler: durum.ogrenme.duzeltmeler
      }
    };
    var blob = new Blob([JSON.stringify(paket, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'sultanin-ajandasi-yedek-' + L.bicimTarih(Date.now()).replace(/\./g, '-') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    bildir('Yedek indirildi: ' + durum.gorevler.length + ' görev, ayarlar ve öğrenilenler (API anahtarı yok).');
  }

  function yedekDosyaSec(e) {
    var dosya = e.target.files && e.target.files[0];
    if (!dosya) return;
    var okuyucu = new FileReader();
    okuyucu.onload = function () {
      try {
        var v = JSON.parse(String(okuyucu.result || ''));
        var temiz = L.yedekDogrula(v);
        if (!temiz) throw new Error('Görev listesi yok');
        var ek = [];
        if (temiz.ayarlar.kisiler.length || temiz.ayarlar.firmalar.length || temiz.ayarlar.terimler.length || temiz.ayarlar.gruplar.length) ek.push('ayarlar');
        if (temiz.ogrenme.kisiler.length || temiz.ogrenme.firmalar.length || temiz.ogrenme.terimler.length || temiz.ogrenme.duzeltmeler.length) ek.push('öğrenilenler');
        var mesaj = temiz.gorevler.length + ' görev' + (ek.length ? ', ' + ek.join(' ve ') : '')
          + ' geri yüklenecek.\nMevcut görevlerin (' + durum.gorevler.length + ') üzerine yazılacak. Emin misin?';
        if (!window.confirm(mesaj)) { e.target.value = ''; return; }
        yedekUygula(temiz);
        bildir(temiz.gorevler.length + ' görev geri yüklendi.');
      } catch (err) {
        bildir('Yedek dosyası okunamadı: ' + (err && err.message ? err.message : err));
      }
      e.target.value = '';
    };
    okuyucu.readAsText(dosya);
  }

  async function yedekUygula(t) {
    geriAlKaydet();
    durum.gorevler = t.gorevler;
    if (t.sonFirma) durum.sonFirma = t.sonFirma;
    kaydet();
    kaydetYerel();
    if (durum.sunucuVar && (t.ayarlar.kisiler.length || t.ayarlar.firmalar.length || t.ayarlar.terimler.length || t.ayarlar.gruplar.length)) {
      try {
        var y = await fetch('/api/ayarlar', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kisiler: t.ayarlar.kisiler, firmalar: t.ayarlar.firmalar, terimler: t.ayarlar.terimler, gruplar: t.ayarlar.gruplar })
        });
        var v = {};
        try { v = await y.json(); } catch (e1) {}
        if (y.ok) ayarlariUygula(v);
      } catch (e2) {}
    }
    if (durum.sunucuVar && (t.ogrenme.kisiler.length || t.ogrenme.firmalar.length || t.ogrenme.terimler.length)) {
      try {
        var y2 = await fetch('/api/ogren', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kisiler: t.ogrenme.kisiler, firmalar: t.ogrenme.firmalar, terimler: t.ogrenme.terimler })
        });
        var v2 = {};
        try { v2 = await y2.json(); } catch (e1) {}
        if (y2.ok && v2.ogrenme) ogrenmeAl(v2.ogrenme);
      } catch (e3) {}
    }
    sayfaKapat();
    firmaListesiniGuncelle();
    renderListe(true);
  }

  function ornekYukle(sessiz) {
    var acik = durum.gorevler.filter(function (g) { return g.durum !== 'tamam'; }).length;
    if (acik && !sessiz) {
      if (!window.confirm('Açık görevlerinin üzerine 5 örnek görev eklenecek. Devam edilsin mi?')) return;
    }
    var yeni = L.ornekGorevler(Date.now(), kimlikUret);
    var idler = {};
    yeni.forEach(function (g) {
      while (gorevGetir(g.id)) g.id = kimlikUret();
      durum.gorevler.push(g);
      durum.yeniIdler[g.id] = true;
      idler[g.id] = true;
      if (g.firma) durum.sonFirma = g.firma;
    });
    kaydet();
    kaydetYerel();
    firmaListesiniGuncelle();
    if (sessiz) durum.ilkRender = true;
    renderListe(true);
    bildir('5 örnek görev eklendi. Saati gelen kart en üstte, kırmızı parlar.');
    setTimeout(function () {
      Object.keys(idler).forEach(function (id) { delete durum.yeniIdler[id]; });
      renderListe(true);
    }, 4200);
  }

  function hepsiniSil() {
    if (!window.confirm('Bütün görevler (tamamlananlar dahil) silinsin mi? Hemen ardından Geri al ile kurtarabilirsin.')) return;
    geriAlKaydet();
    durum.gorevler = [];
    durum.yeniIdler = {};
    kaydet();
    sayfaKapat();
    renderListe(true);
    bildir('Tüm görevler silindi.', { etiket: 'Geri al', fn: geriAlYap, sure: 9000 });
  }

  /* --- ses kaydı ve analiz --- */
  function sesDurumYaz(metin) {
    var e = el('ses-durum');
    if (e) e.textContent = metin;
  }
  function sesMetinGoster(k) {
    var e = el('ses-metin');
    if (!e) return;
    var t = ((k.kesin || '') + ' ' + (k.ara || '')).replace(/\s+/g, ' ').trim();
    e.textContent = t.length > 240 ? '…' + t.slice(-240) : t;
  }

  function guncelleMikrofon() {
    var b = el('btn-mikrofon');
    if (!b) return;
    var k = durum.kayit;
    b.disabled = durum.mesgul && !k.aktif;
    b.classList.toggle('kayit', !!k.aktif);
    b.textContent = k.aktif ? 'Kaydı Bitir' : 'Kayıt Başlat';
    b.setAttribute('aria-label', k.aktif ? 'Kaydı bitir ve analiz et' : 'Kaydı başlat');
    b.title = k.aktif ? 'Bitir ve analiz et' : 'Başlat';
    var iptal = el('btn-kayit-iptal');
    if (iptal) iptal.hidden = !k.aktif;
  }

  function kayitIptal() {
    var k = durum.kayit;
    if (!k || !k.aktif) return;
    k.aktif = false;
    if (k.zamanlayici) { clearInterval(k.zamanlayici); k.zamanlayici = null; }
    try { if (k.tanima) { k.tanima.onend = null; k.tanima.onerror = null; k.tanima.stop(); } } catch (e) {}
    if (k.kaydedici) {
      k.kaydedici.onstop = null;
      try { if (k.kaydedici.state !== 'inactive') k.kaydedici.stop(); } catch (e) {}
    }
    if (k.akis) { try { k.akis.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
    durum.kayit = bosKayit();
    var m = el('ses-metin'); if (m) m.textContent = '';
    sesDurumYaz('Kayıt iptal edildi. Hazır.');
    guncelleMikrofon();
    asistanDurum('hazir', 'Kayıt iptal edildi.', 1800);
    bildir('Kayıt iptal edildi.');
  }

  function blobBase64(blob) {
    return new Promise(function (cozum, ret) {
      var okuyucu = new FileReader();
      okuyucu.onload = function () {
        var s = String(okuyucu.result || '');
        cozum(s.slice(s.indexOf(',') + 1));
      };
      okuyucu.onerror = function () { ret(okuyucu.error); };
      okuyucu.readAsDataURL(blob);
    });
  }

  function tanimaBaslat(k) {
    var Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Tanima) return;
    try {
      var t = new Tanima();
      t.lang = 'tr-TR';
      t.continuous = true;
      t.interimResults = true;
      t.maxAlternatives = 1;
      t.onresult = function (ev) {
        var kesin = '', ara = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i];
          var metin = r[0] ? r[0].transcript : '';
          if (r.isFinal) kesin += metin + ' ';
          else ara += metin + ' ';
        }
        if (kesin) k.kesin = ((k.kesin || '') + ' ' + kesin).replace(/\s+/g, ' ').trim() + ' ';
        k.ara = ara;
        sesMetinGoster(k);
      };
      t.onerror = function (ev) {
        if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed' || ev.error === 'audio-capture')) k.tanima = null;
      };
      t.onend = function () {
        if (k.aktif && durum.kayit === k) { try { t.start(); } catch (e) { k.tanima = null; } }
      };
      t.start();
      k.tanima = t;
    } catch (e) { k.tanima = null; }
  }

  async function kayitBaslat() {
    if (durum.kayit.aktif || durum.mesgul) return;
    if (!durum.sunucuVar) {
      sesDurumYaz('Sunucu yok: ses kaydı analiz edilemez. Uygulamayı Baslat.cmd ile aç.');
      bildir('Sunucuya ulaşılamıyor; ses analizi yapılamaz.');
      return;
    }
    if (!durum.anahtarVar) {
      sesDurumYaz('Dikkat: Yapay zekâ anahtarı yok. Kayıt canlı yazıya çevrilirse yerel analizle taslak çıkar; en iyi sonuç için Ayarlar → Gemini anahtarı ekle.');
      bildir('API anahtarı yok: yalnız canlı yazıdan yerel analiz yapılabilir.');
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      bildir('Mikrofon kaydı bu pencerede kullanılamıyor. Uygulamayı Edge ile aç.');
      return;
    }
    var akis;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      bildir('Mikrofon izni verilmedi ya da mikrofon bulunamadı.');
      return;
    }
    var mime = '';
    var adaylar = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    if (MediaRecorder.isTypeSupported) {
      for (var i = 0; i < adaylar.length; i++) { if (MediaRecorder.isTypeSupported(adaylar[i])) { mime = adaylar[i]; break; } }
    }
    var kaydedici;
    try {
      kaydedici = mime ? new MediaRecorder(akis, { mimeType: mime }) : new MediaRecorder(akis);
    } catch (e) {
      try { akis.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) {}
      bildir('Kayıt başlatılamadı.');
      return;
    }
    var k = bosKayit();
    k.aktif = true;
    k.kaydedici = kaydedici;
    k.akis = akis;
    k.basla = Date.now();
    durum.kayit = k;
    kaydedici.ondataavailable = function (e) { if (e.data && e.data.size) k.parcalar.push(e.data); };
    kaydedici.onstop = function () { kayitBitti(k); };
    kaydedici.start(250);
    tanimaBaslat(k);
    el('ses-metin').textContent = '';
    var kayitNotu = durum.anahtarVar ? '' : ' · anahtar yok: canlı yazı yerel analiz edilir';
    sesDurumYaz('Kayıt sürüyor… 0:00 — bitirmek için tekrar bas ya da Vazgeç' + kayitNotu);
    asistanDurum('dinliyor', 'Dinliyorum…', 0, 'Seni dinliyorum… Telefonu hoparlöre al, bitince Kaydı Bitir\'e bas.');
    guncelleMikrofon();
    k.zamanlayici = setInterval(function () {
      if (!k.aktif) return;
      var sn = Math.floor((Date.now() - k.basla) / 1000);
      var dk = Math.floor(sn / 60), sn2 = sn % 60;
      sesDurumYaz('Kayıt sürüyor… ' + dk + ':' + (sn2 < 10 ? '0' : '') + sn2 + ' — bitirmek için tekrar bas ya da Vazgeç' + kayitNotu);
      if (sn >= 540 && !k.uyari) { k.uyari = true; bildir('Kayıt 9 dakikayı geçti; 10 dakikada kendiliğinden bitecek.'); }
      if (sn >= 600) kayitDurdur();
    }, 250);
  }

  function kayitDurdur() {
    var k = durum.kayit;
    if (!k || !k.aktif) return;
    k.aktif = false;
    if (k.zamanlayici) { clearInterval(k.zamanlayici); k.zamanlayici = null; }
    try { if (k.tanima) { k.tanima.onend = null; k.tanima.stop(); } } catch (e) {}
    sesDurumYaz('Kayıt işleniyor…');
    asistanDurum('dusunuyor', 'Düşünüyorum…', 0, 'Düşünüyorum… Konuşmayı analiz edip görevleri çıkarıyorum.');
    guncelleMikrofon();
    try {
      if (k.kaydedici && k.kaydedici.state !== 'inactive') k.kaydedici.stop();
      else kayitBitti(k);
    } catch (e) { kayitBitti(k); }
  }

  async function kayitBitti(k) {
    if (k.akis) { try { k.akis.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} k.akis = null; }
    var mime = (k.kaydedici && k.kaydedici.mimeType) || 'audio/webm';
    var blob;
    try { blob = new Blob(k.parcalar, { type: mime }); } catch (e) { blob = { size: 0 }; }
    var metin = ((k.kesin || '') + ' ' + (k.ara || '')).replace(/\s+/g, ' ').trim();
    if (durum.kayit === k) { durum.kayit = bosKayit(); guncelleMikrofon(); }
    if ((!blob || !blob.size) && !metin) { sesDurumYaz('Kayıt boş çıktı. Tekrar dene.'); asistanDurum('hazir', 'Kayıt boş çıktı.', 2000); return; }
    sesDurumYaz('Analiz ediliyor…');
    var ses = null;
    if (blob && blob.size > 800) {
      try { ses = { mime: mime, veri: await blobBase64(blob) }; } catch (e) { ses = null; }
    }
    await analizCalistir({ ses: ses, metin: metin });
  }

  function metinAnaliz() {
    if (durum.kayit && durum.kayit.aktif) { bildir('Önce kaydı bitir ya da Vazgeç.'); return; }
    var ta = el('ses-yazi');
    var metin = (ta.value || '').trim();
    if (!metin) { bildir('Kutuya duyduğun cümleyi yaz.'); ta.focus(); return; }
    analizCalistir({ ses: null, metin: metin });
  }

  async function analizCalistir(girdi) {
    if (durum.mesgul) { bildir('Önceki analiz bitmedi, bekle.'); return; }
    var metin = (girdi.metin || '').replace(/\s+/g, ' ').trim();
    var ses = girdi.ses || null;
    if (!ses && !metin) { bildir('Önce konuş ya da metin yaz.'); return; }
    durum.mesgul = true;
    guncelleMikrofon();
    sesDurumYaz('Analiz ediliyor…');
    asistanDurum('dusunuyor', 'Düşünüyorum…', 0, 'Düşünüyorum… Konuşmayı analiz edip görevleri çıkarıyorum.');

    var sonuc = null, yerel = false, uyari = '';
    if (durum.sunucuVar && durum.anahtarVar) {
      try {
        var yanit = await fetch('/api/analiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ses: ses, metin: metin })
        });
        var veri = {};
        try { veri = await yanit.json(); } catch (e) {}
        if (yanit.ok && veri && Array.isArray(veri.gorevler)) sonuc = veri;
        else if (veri && veri.kod === 'ANAHTAR_YOK') {
          uyari = 'API anahtarı yok';
          durum.anahtarVar = false;
          if (metin) uyari += ' — yazıdan yerel analiz yapıldı.';
        } else {
          uyari = (veri && veri.hata) ? veri.hata : ('Yapay zekâ yanıt vermedi (HTTP ' + yanit.status + ').');
          if (metin) uyari += ' Yazıdan yerel analiz yapıldı.';
        }
      } catch (e) {
        uyari = 'Sunucuya ulaşılamadı.';
        if (metin) uyari += ' Yazıdan yerel analiz yapıldı.';
      }
    } else if (!durum.anahtarVar) {
      if (metin) uyari = 'Yapay zekâ anahtarı yok — yazıdan yerel analiz yapıldı. Ayarlardan anahtar ekle.';
    } else if (!durum.sunucuVar) {
      uyari = 'Sunucuya ulaşılamadı.';
    }

    if (!sonuc && metin) {
      var yerelAyarlar = {
        kisiler: kisiHavuzu(),
        firmalar: firmaHavuzu(''),
        terimler: (durum.ayarlar.terimler || []).concat(durum.ogrenme.terimler || []),
        duzeltmeler: durum.ogrenme.duzeltmeler || []
      };
      sonuc = L.yerelAnaliz(metin, yerelAyarlar, Date.now());
      yerel = true;
    }
    durum.mesgul = false;
    guncelleMikrofon();

    if (!sonuc || !Array.isArray(sonuc.gorevler) || !sonuc.gorevler.length) {
      if (!durum.anahtarVar && !metin) sesDurumYaz('Yapay zekâ anahtarı yok. Ayarlar → Gemini anahtarı ekle ya da duyduğunu yaz.');
      else sesDurumYaz('Görev çıkmadı. Tekrar dene ya da duyduğunu yaz.');
      bildir(uyari || 'Görev çıkmadı.');
      asistanDurum('hazir', 'Görev çıkamadı.', 2200);
      return;
    }

    var yeni = L.analizUygula(sonuc, Date.now(), kimlikUret, metin);
    if (!yeni.length) { sesDurumYaz('Görev çıkmadı.'); asistanDurum('hazir', 'Görev çıkamadı.', 2000); return; }
    taslaklariAc(yeni, metin, uyari, yerel, sonuc.ozet);
  }

  /* --- ses/yazı analizinden çıkan taslaklar: onaylanmadan listeye eklenmez --- */
  function taslaklariAc(yeni, metin, uyari, yerel, ozet) {
    durum.taslaklar = yeni.map(function (g) {
      var kopya = {};
      Object.keys(g).forEach(function (k) { kopya[k] = g[k]; });
      kopya.sec = true;
      kopya.eksik = false;
      return kopya;
    });
    durum.taslakUyari = uyari || '';
    durum.taslakOzet = L.temizMetin(ozet || '', 300);
    durum.taslakMetin = metin || '';
    durum.taslakYerel = !!yerel;
    taslakCiz();
    sesDurumYaz(durum.taslaklar.length + ' taslak hazır — inceleyip seçtiklerini ekle.');
    asistanDurum('mutlu', durum.taslaklar.length + ' taslak hazır!', 2600);
    bildir((yerel ? 'Yerel analiz: ' : 'Yapay zekâ: ') + durum.taslaklar.length + ' taslak hazır. Gözden geçir.');
  }

  function taslakCiz() {
    var liste = durum.taslaklar || [];
    var html = '';
    if (durum.taslakUyari) html += '<div class="uyari-kutu">Not: ' + esc(durum.taslakUyari) + '</div>';
    if (durum.taslakOzet) html += '<p class="ayar-notu">Özet: ' + esc(durum.taslakOzet) + '</p>';
    if (durum.taslakMetin) html += '<div class="ham-kutu">Duyulan: “' + esc(L.temizMetin(durum.taslakMetin, 400)) + '”</div>';
    if (!liste.length) {
      html += '<p class="ayar-notu">Görev taslağı yok.</p>';
    } else {
      html += '<p class="ayar-notu">Taslakları seç, gerekirse düzelt; sonra <b>Seçilenleri Ekle</b> düğmesine bas. Hiçbir görev onayın olmadan eklenmez.</p>';
      html += '<div class="taslak-liste">';
      liste.forEach(function (g, i) {
        var tpl = L.tipBilgi(g.isTipi);
        var tipSec = L.TIP_SIRASI.map(function (k) {
          return '<option value="' + k + '"' + (k === g.isTipi ? ' selected' : '') + '>' + esc(L.tipBilgi(k).ad) + '</option>';
        }).join('');
        var sayiSec = function (alan, deger) {
          var s = '';
          for (var n = 1; n <= 5; n++) s += '<option value="' + n + '"' + (n === deger ? ' selected' : '') + '>' + n + '</option>';
          return '<select class="girdi taslak-kucuk" data-taslak="' + i + '" data-alan="' + alan + '" aria-label="' + (alan === 'aciliyet' ? 'Aciliyet' : 'Önem') + '">' + s + '</select>';
        };
        var guven = g.guven != null ? 'Güven: %' + Math.round(g.guven * 100) : '';
        var saatDeger = g.planlanan ? dtDeger(g.planlanan) : '';
        html += '<article class="taslak-kart' + (g.eksik ? ' eksik' : '') + (g.sec ? ' secili' : '') + '" data-taslak-kart="' + i + '">'
          + '<div class="taslak-ust">'
          + '<label class="taslak-sec"><input type="checkbox" data-taslak-sec="' + i + '"' + (g.sec ? ' checked' : '') + ' aria-label="Taslağı seç"><span>' + esc(tpl.ad) + '</span></label>'
          + '<span class="taslak-guven">' + esc(guven) + '</span>'
          + '</div>'
          + '<label class="alan"><span>Başlık</span><input class="girdi" type="text" maxlength="120" data-taslak="' + i + '" data-alan="baslik" value="' + esc(g.baslik) + '"></label>'
          + '<div class="alan-ikili">'
          + '<label class="alan"><span>Firma <span class="ekle-gerek taslak-firma-gerek' + (tpl.firmaGerek ? ' zorunlu' : '') + '">' + (tpl.firmaGerek ? '· zorunlu' : '· isteğe bağlı') + '</span></span><input class="girdi" type="text" list="firma-listesi" maxlength="60" data-taslak="' + i + '" data-alan="firma" value="' + esc(g.firma) + '"></label>'
          + '<label class="alan"><span>İsteyen</span><input class="girdi" type="text" list="kisi-listesi" maxlength="60" data-taslak="' + i + '" data-alan="isteyen" value="' + esc(g.isteyen) + '"></label>'
          + '</div>'
          + '<div class="alan-ikili">'
          + '<label class="alan"><span>İş tipi</span><select class="girdi" data-taslak="' + i + '" data-alan="isTipi">' + tipSec + '</select></label>'
          + '<label class="alan"><span>Yapılacak saat</span><input class="girdi" type="datetime-local" data-taslak="' + i + '" data-alan="planlanan" value="' + saatDeger + '"></label>'
          + '</div>'
          + '<label class="alan"><span>Ek bilgi <span class="ekle-gerek">· isteğe bağlı</span></span><input class="girdi" type="text" maxlength="60" data-taslak="' + i + '" data-alan="ekAlan" value="' + esc(g.ekAlan || '') + '"></label>'
          + '<div class="alan-ikili">'
          + '<label class="alan"><span>Aciliyet (1-5)</span>' + sayiSec('aciliyet', g.aciliyet) + '</label>'
          + '<label class="alan"><span>Önem (1-5)</span>' + sayiSec('onem', g.onem) + '</label>'
          + '</div>'
          + (g.belirsiz ? '<div class="uyari-kutu">Not: ' + esc(g.belirsiz) + '</div>' : '')
          + (g.eksik ? '<div class="uyari-kutu eksik-uyari">Firma zorunlu. Eklemeden önce firma yaz ya da bu taslağın seçimini kaldır.</div>' : '')
          + '</article>';
      });
      html += '</div>';
    }
    var hepsiSec = liste.length > 0 && liste.every(function (g) { return g.sec; });
    html += '<div class="form-dugme taslak-dugmeler">'
      + '<button type="button" class="mini kucuk" data-taslak-hepsi="1" title="Bütün taslakları seç ya da seçimi kaldır">' + (hepsiSec ? 'Seçimi Kaldır' : 'Tümünü Seç') + '</button>'
      + '<button type="button" class="birincil" data-taslak-ekle="1"' + (liste.length ? '' : ' disabled') + '>Seçilenleri Ekle</button>'
      + '<button type="button" class="mini" data-kapat="1">Vazgeç</button>'
      + '</div>';
    sayfaAc('Görev Taslakları', html, 'taslak', true);
  }

  function taslakGuncelle(t) {
    if (!durum.ctx || durum.ctx.tur !== 'taslak' || !t || !t.getAttribute) return;
    var i = Number(t.getAttribute('data-taslak'));
    var alan = t.getAttribute('data-alan');
    var g = durum.taslaklar && durum.taslaklar[i];
    if (!g || !alan) return;
    if (alan === 'baslik') g.baslik = String(t.value || '').slice(0, 120);
    else if (alan === 'firma') {
      g.firma = String(t.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (g.firma && g.eksik) {
        g.eksik = false;
        var kart = t.closest('.taslak-kart');
        if (kart) { kart.classList.remove('eksik'); var u = kart.querySelector('.eksik-uyari'); if (u) u.remove(); }
      }
    }     else if (alan === 'isteyen') g.isteyen = String(t.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    else if (alan === 'ekAlan') g.ekAlan = String(t.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    else if (alan === 'isTipi') {
      g.isTipi = L.IS_TIPLERI[t.value] ? t.value : 'diger';
      var yTpl = L.tipBilgi(g.isTipi);
      var yKart = t.closest ? t.closest('.taslak-kart') : null;
      if (yKart) {
        var yBas = yKart.querySelector('.taslak-sec span');
        if (yBas) yBas.textContent = yTpl.ad;
        var yGerek = yKart.querySelector('.taslak-firma-gerek');
        if (yGerek) {
          yGerek.textContent = yTpl.firmaGerek ? '· zorunlu' : '· isteğe bağlı';
          yGerek.classList.toggle('zorunlu', !!yTpl.firmaGerek);
        }
      }
    }
    else if (alan === 'aciliyet') g.aciliyet = Math.round(L.sayiSinirla(t.value, 1, 5, 3));
    else if (alan === 'onem') g.onem = Math.round(L.sayiSinirla(t.value, 1, 5, 3));
    else if (alan === 'planlanan') {
      var ms = t.value ? new Date(t.value).getTime() : null;
      g.planlanan = (ms != null && isFinite(ms)) ? ms : null;
      g.saatMetni = g.planlanan ? L.bicimSaat(g.planlanan) : '';
    }
  }

  function taslakEkle() {
    if (!durum.ctx || durum.ctx.tur !== 'taslak') return;
    var liste = durum.taslaklar || [];
    if (!liste.length) { bildir('Eklenecek taslak yok.'); return; }
    var secili = liste.filter(function (g) { return g.sec; });
    if (!secili.length) { bildir('En az bir taslak seç.'); return; }
    var eksikVar = false;
    secili.forEach(function (g) {
      var tpl = L.tipBilgi(g.isTipi);
      if (tpl.firmaGerek && !String(g.firma || '').replace(/\s+/g, ' ').trim()) { g.eksik = true; eksikVar = true; }
    });
    if (eksikVar) {
      taslakCiz();
      bildir('Kırmızı işaretli taslakta firma zorunlu. Firmayı yaz ya da seçimini kaldır.');
      return;
    }
    var simdi = Date.now();
    var eklenen = [];
    var mukerrerler = [];
    var firmalar = [], kisiler = [], terimler = [];
    secili.forEach(function (g) {
      var tpl = L.tipBilgi(g.isTipi);
      var firma = String(g.firma || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      var isteyen = String(g.isteyen || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      var baslik = String(g.baslik || '').replace(/\s+/g, ' ').trim().slice(0, 120) || L.baslikUret(tpl.key, firma);
      var planlanan = g.planlanan ? Number(g.planlanan) : null;
      var gorev = L.hizliGorev({
        isTipi: tpl.key, firma: firma, isteyen: isteyen, baslik: baslik,
        aciliyet: g.aciliyet, onem: g.onem, ekAlan: g.ekAlan, not: g.not,
        planlanan: planlanan, saatMetni: planlanan ? L.bicimSaat(planlanan) : '', kaynak: 'ses', guven: g.guven
      }, simdi, kimlikUret());
      gorev.kaynak = 'ses';
      gorev.belirsiz = String(g.belirsiz || '').slice(0, 120);
      gorev.hamMetin = String(g.hamMetin || '').slice(0, 2000);
      gorev.sureIpucu = String(g.sureIpucu || '').slice(0, 24);
      gorev.tekrar = L.tekrarAd(g.tekrar) ? g.tekrar : '';
      while (gorevGetir(gorev.id)) gorev.id = kimlikUret();
      if (L.mukerrerBul(durum.gorevler.concat(eklenen), gorev)) {
        mukerrerler.push({ gorev: gorev, firma: firma, isteyen: isteyen, tplAd: tpl.ad });
        return;
      }
      durum.gorevler.push(gorev);
      durum.yeniIdler[gorev.id] = true;
      eklenen.push(gorev);
      if (firma) { firmalar.push(firma); durum.sonFirma = firma; }
      if (isteyen) kisiler.push(isteyen);
      terimler.push(tpl.ad);
    });
    if (mukerrerler.length && window.confirm('Bu görevler zaten açık:\n' + mukerrerler.map(function (m) { return m.gorev.baslik; }).join('\n') + '\n\nYine de eklensin mi?')) {
      mukerrerler.forEach(function (m) {
        while (gorevGetir(m.gorev.id)) m.gorev.id = kimlikUret();
        durum.gorevler.push(m.gorev);
        durum.yeniIdler[m.gorev.id] = true;
        eklenen.push(m.gorev);
        if (m.firma) { firmalar.push(m.firma); durum.sonFirma = m.firma; }
        if (m.isteyen) kisiler.push(m.isteyen);
        terimler.push(m.tplAd);
      });
    } else if (mukerrerler.length) {
      mukerrerler = [];
    }
    if (!eklenen.length) { bildir('Mükerrer görevler eklenmedi.'); return; }
    var metin = durum.taslakMetin;
    durum.taslaklar = [];
    ogrenGonder({ tur: 'ekleme', firmalar: firmalar, kisiler: kisiler, terimler: terimler });
    kaydet();
    kaydetYerel();
    firmaListesiniGuncelle();
    durum.sonImza = null;
    sayfaKapat();
    renderListe(true);
    if (metin) { var ta = el('ses-yazi'); if (ta && (ta.value || '').trim() === metin.trim()) ta.value = ''; }
    sesDurumYaz(eklenen.length + ' görev eklendi: ' + eklenen.map(function (g) { return g.baslik; }).join(' · '));
    bildir(eklenen.length + ' görev eklendi.');
    asistanDurum('mutlu', eklenen.length + ' görev hazır!', 2400);
    setTimeout(function () {
      eklenen.forEach(function (g) { delete durum.yeniIdler[g.id]; });
      renderListe(true);
    }, 4200);
  }

  /* --- olaylar --- */
  function katmanTik(e) {
    var hedef = e.target;
    if (!hedef || !hedef.closest) return;
    var tkEkle = hedef.closest('[data-taslak-ekle]');
    if (tkEkle) { taslakEkle(); return; }
    var ogrSil = hedef.closest('[data-ogren-sil]');
    if (ogrSil && durum.ctx && durum.ctx.tur === 'ayarlar') { ogrenmeSilTek(ogrSil); return; }
    var tkHepsi = hedef.closest('[data-taslak-hepsi]');
    if (tkHepsi) {
      if (!durum.ctx || durum.ctx.tur !== 'taslak') return;
      var hepsiSec = (durum.taslaklar || []).length > 0 && (durum.taslaklar || []).every(function (g) { return g.sec; });
      (durum.taslaklar || []).forEach(function (g) { g.sec = !hepsiSec; if (!g.sec) g.eksik = false; });
      taslakCiz();
      return;
    }
    var tkSec = hedef.closest('[data-taslak-sec]');
    if (tkSec) {
      if (!durum.ctx || durum.ctx.tur !== 'taslak') return;
      var ti = Number(tkSec.getAttribute('data-taslak-sec'));
      var tg = durum.taslaklar && durum.taslaklar[ti];
      if (!tg) return;
      tg.sec = !!tkSec.checked;
      var tKart = tkSec.closest('.taslak-kart');
      if (!tg.sec) {
        tg.eksik = false;
        if (tKart) { tKart.classList.remove('eksik'); var eu = tKart.querySelector('.eksik-uyari'); if (eu) eu.remove(); }
      }
      if (tKart) tKart.classList.toggle('secili', tg.sec);
      var hepsiDugme = el('katman').querySelector('[data-taslak-hepsi]');
      if (hepsiDugme) {
        var tumu = (durum.taslaklar || []).length > 0 && (durum.taslaklar || []).every(function (x) { return x.sec; });
        hepsiDugme.textContent = tumu ? 'Seçimi Kaldır' : 'Tümünü Seç';
      }
      return;
    }
    if (hedef.closest('[data-kapat]')) { sayfaKapat(); return; }
    var tamTemiz = hedef.closest('[data-tamam-temizle]');
    if (tamTemiz) { tamamlananTemizle(); return; }
    var tamDuz = hedef.closest('[data-tamam-duzenle]');
    if (tamDuz) { duzenleAc(tamDuz.getAttribute('data-tamam-duzenle')); return; }
    var tamSil = hedef.closest('[data-tamam-sil]');
    if (tamSil) { gorevSil(tamSil.getAttribute('data-tamam-sil')); return; }
    var devKop = hedef.closest('[data-devir-kopya]');
    if (devKop && durum.ctx && durum.ctx.tur === 'devir') {
      var eskiRapor = (durum.devirEski || [])[Number(devKop.getAttribute('data-devir-kopya'))];
      if (eskiRapor) kopyala(eskiRapor.metin, 'Eski gün raporu kopyalandı (' + (eskiRapor.gun || '') + ').');
      return;
    }
    var devGos = hedef.closest('[data-devir-goster]');
    if (devGos && durum.ctx && durum.ctx.tur === 'devir') {
      var goster = (durum.devirEski || [])[Number(devGos.getAttribute('data-devir-goster'))];
      var taDev = el('devir-metin');
      if (goster && taDev) { taDev.value = goster.metin; taDev.scrollIntoView({ block: 'nearest' }); bildir('Gösteriliyor: ' + (goster.gun || '')); }
      return;
    }
    var geri = hedef.closest('[data-geri-al]');
    if (geri) { gorevGeriAl(geri.getAttribute('data-geri-al')); return; }
    var ekle = hedef.closest('[data-ekle]');
    if (ekle && durum.ctx && durum.ctx.tur === 'ekle') { ekleTik(ekle); return; }
    var guncDugme = hedef.closest('[data-guncelle]');
    if (guncDugme) { guncellemeYap(); return; }
    var hSec = hedef.closest('[data-hsec]');
    if (hSec && durum.ctx && durum.ctx.tur === 'hatirlatma') {
      hatirlatmaOku();
      var hDeger = hSec.getAttribute('data-deger') || '';
      durum.hatirlatma.tekrar = durum.hatirlatma.tekrar === hDeger ? '' : hDeger;
      hatirlatmaFormCiz(false);
      return;
    }
    var nokta = hedef.closest('.nokta');
    if (nokta && durum.ctx && durum.ctx.tur === 'duzenle') {
      var alan = nokta.getAttribute('data-alan');
      durum.ctx[alan] = Number(nokta.getAttribute('data-deger'));
      Array.prototype.forEach.call(nokta.parentNode.children, function (b) {
        var sec = b === nokta;
        b.classList.toggle('secili', sec);
        b.setAttribute('aria-pressed', sec ? 'true' : 'false');
      });
    }
  }

  function katmanGirdi(e) {
    var t = e.target;
    if (!t) return;
    var taslakAlan = t.closest ? t.closest('[data-taslak]') : null;
    if (taslakAlan) { taslakGuncelle(taslakAlan); return; }
    if (durum.ctx && durum.ctx.tur === 'hatirlatma') {
      var hh = durum.hatirlatma;
      if (t.id === 'h-baslik') hh.baslik = t.value || '';
      else if (t.id === 'h-tarih') hh.tarih = t.value || '';
      else if (t.id === 'h-saat') hh.saat = t.value || '';
      else if (t.id === 'h-not') hh.not = t.value || '';
      return;
    }
    if (!durum.ctx || durum.ctx.tur !== 'ekle') return;
    if (t.id === 'e-firma') durum.ekle.firma = t.value || '';
    else if (t.id === 'e-saat') durum.ekle.saat = t.value || '';
    else if (t.id === 'e-not') durum.ekle.not = t.value || '';
    else if (t.id === 'e-kisi') durum.ekle.kisiYeni = t.value || '';
  }

  function tusTiklama(e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'e-kisi') {
      e.preventDefault();
      kisiEkle();
      return;
    }
    if (e.key === 'Escape') {
      if (durum.spotAcik) { spotBitir(true); e.preventDefault(); return; }
      if (el('katman').classList.contains('acik')) { sayfaKapat(); e.preventDefault(); }
      return;
    }
    var ae0 = document.activeElement;
    var yaziyor = ae0 && (ae0.tagName === 'INPUT' || ae0.tagName === 'TEXTAREA' || ae0.tagName === 'SELECT' || ae0.isContentEditable);
    if (!yaziyor && !e.ctrlKey && !e.altKey && !e.metaKey && !el('katman').classList.contains('acik')) {
      var tus = e.key || '';
      if (tus === 'n' || tus === 'N') { ekleAc(); e.preventDefault(); return; }
      if (tus === '/') { var arK = el('liste-arama'); if (arK) { arK.focus(); arK.select(); } e.preventDefault(); return; }
      if (tus === 't' || tus === 'T') { tamamlananAc(); e.preventDefault(); return; }
      if (tus === 'd' || tus === 'D') { devirAc(); e.preventDefault(); return; }
      if (tus === 'b' || tus === 'B') { topluDegistir(); e.preventDefault(); return; }
    }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyV') {
      var ae = document.activeElement;
      var baskaGirdi = ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && ae.id !== 'e-firma'));
      if (baskaGirdi) return;
      sonFirmaKoy();
      e.preventDefault();
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.code === 'Digit1' || e.code === 'Numpad1') { oncelikKisayol(5, 4); e.preventDefault(); }
      else if (e.code === 'Digit2' || e.code === 'Numpad2') { oncelikKisayol(3, 3); e.preventDefault(); }
      else if (e.code === 'Digit3' || e.code === 'Numpad3') { oncelikKisayol(2, 2); e.preventDefault(); }
    }
  }

  async function ayarlariYukle() {
    try {
      var y = await fetch('/api/ayarlar', { cache: 'no-store' });
      if (!y.ok) throw new Error('HTTP ' + y.status);
      var v = await y.json();
      ayarlariUygula(v);
    } catch (e) { durum.sunucuVar = false; }
    firmaListesiniGuncelle();
  }

  function baslat() {
    gorevleriYukle();
    hatirlatmalariYukle();
    yerelYukle();
    pencereYukle();
    gorunumUygula();
    govdeSiniflari();
    firmaListesiniGuncelle();
    ustTarihiGuncelle();
    renderListe(true);
    hatirlatmaCiz();
    guncelleMikrofon();
    asistanDurum('hazir', '');
    kediKur();

    if (/[?&]ornek=1/.test(location.search) && !durum.gorevler.length) ornekYukle(true);
    if (/[?&]ekle=1/.test(location.search)) ekleAc();

    el('btn-gorev-ekle').addEventListener('click', function () { ekleAc(); });
    var hatEkle = el('btn-hatirlatma-ekle');
    if (hatEkle) hatEkle.addEventListener('click', function () { hatirlatmaAc(); });
    var hatListe = el('hatirlatma-liste');
    if (hatListe) hatListe.addEventListener('click', hatirlatmaTik);
    el('btn-taraf').addEventListener('click', pencereTarafDegistir);
    el('btn-gizle').addEventListener('click', pencereGizle);
    el('btn-mikrofon').addEventListener('click', function () {
      if (durum.kayit.aktif) kayitDurdur(); else kayitBaslat();
    });
    var iptalDugme = el('btn-kayit-iptal');
    if (iptalDugme) iptalDugme.addEventListener('click', kayitIptal);
    el('btn-metin-analiz').addEventListener('click', metinAnaliz);
    var aramaKutu = el('liste-arama');
    if (aramaKutu) {
      var aramaDegisti = function () {
        durum.arama = aramaKutu.value || '';
        renderListe(true);
      };
      aramaKutu.addEventListener('input', aramaDegisti);
      aramaKutu.addEventListener('search', aramaDegisti);
    }
    var filtreKap = el('liste-filtre');
    if (filtreKap) filtreKap.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-filtre]') : null;
      if (!b) return;
      durum.filtre = b.getAttribute('data-filtre') || 'tumu';
      renderListe(true);
    });
    el('liste').addEventListener('click', listeTik);
    el('btn-tamamlanan').addEventListener('click', tamamlananAc);
    el('btn-devir').addEventListener('click', devirAc);
    var siralaKutu = el('liste-sirala');
    if (siralaKutu) siralaKutu.addEventListener('change', function () {
      durum.siralama = siralaKutu.value || 'onerilen';
      kaydetYerel();
      renderListe(true);
    });
    var topluDugme = el('btn-toplu');
    if (topluDugme) topluDugme.addEventListener('click', topluDegistir);
    var topluKap = el('toplu-bar');
    if (topluKap) topluKap.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-toplu]') : null;
      if (b) topluTik(b.getAttribute('data-toplu'));
    });
    var uyariKap = el('uyari-bar');
    if (uyariKap) uyariKap.addEventListener('click', function (ev) {
      var hedef = ev.target && ev.target.closest ? ev.target : null;
      if (!hedef) return;
      if (hedef.closest('[data-uyari-gor]')) { uyariGor(); return; }
      if (hedef.closest('[data-uyari-liste]')) { durum.filtre = 'geldi'; renderListe(true); bildir('Saati gelen görevler süzüldü.'); }
    });
    el('btn-ayarlar').addEventListener('click', ayarlarAc);
    var guncBar = el('guncelleme-bar');
    if (guncBar) guncBar.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target : null;
      if (!t) return;
      if (t.closest('[data-guncelle]')) { guncellemeYap(); return; }
      if (t.closest('[data-guncelle-sonra]')) { durum.guncellemeKapatildi = true; guncellemeCiz(); }
    });
    el('katman').addEventListener('click', katmanTik);
    el('katman').addEventListener('input', katmanGirdi);
    el('katman').addEventListener('change', katmanGirdi);
    el('spot').addEventListener('click', function () { spotBitir(true); });
    document.addEventListener('keydown', tusTiklama);

    /* Fare ekran kenarındaki ince izde bir süre durunca panel açılır; hızlı geçişte açılmaz. */
    document.addEventListener('mousemove', function (ev) {
      if (durum.pencere.gizli && !durum.spotAcik) {
        if (ev && ev.buttons) { kenarBekleIptal(); return; }
        kenarBekle();
      } else {
        parkIptal();
        kenarBekleIptal();
      }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { kenarBekleIptal(); parkPlanla(); });
    document.documentElement.addEventListener('mouseleave', function () { kenarBekleIptal(); parkPlanla(); });

    /* Pencere çerçevesi kalkınca ölçüler değişir; yeni ölçüyü sunucuya bildir. */
    window.addEventListener('resize', function () {
      if (!durum.sunucuVar) return;
      if (olcuZaman) clearTimeout(olcuZaman);
      olcuZaman = setTimeout(function () {
        olcuZaman = null;
        pencereYerlestir().then(function () { govdeSiniflari(); });
      }, 140);
    });

    setInterval(function () {
      renderListe(false);
      ustTarihiGuncelle();
    }, 1000);
    setInterval(hatirlatmaCiz, 15000);

    ayarlariYukle().then(function () {
      if (durum.sunucuVar) {
        pencereYerlestir().then(function () { govdeSiniflari(); });
        gorevleriSunucudanYukle();
        hatirlatmalariSunucudanYukle();
      }
      guncellemeDenetle(false);
    });
    setInterval(function () { guncellemeDenetle(false); }, 30 * 60 * 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
  else baslat();
})();
