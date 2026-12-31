/* logic.js — Sultanın Ajandası'nın saf mantık katmanı (tarayıcı + Node testleri). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SultanLogic = factory();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  var SURUM = '1.6.0';
  var DAKIKA = 60000, SAAT = 3600000, GUN = 86400000;

  /* İş tipleri: sekreterin işlerinin sabit kalıpları.
     Aciliyet / önem 1-5. firmaGerek: firma yazılmadan eklenemez.
     sonraki: "Aşama İlerlet" bir sonraki tipi belirtir. */
  var IS_TIPLERI = {
    teklif: { ad: 'Teklif', ikon: '📄', baslik: 'Teklif Hazırla/Gönder', aciliyet: 3, onem: 3, firmaGerek: true, ekAlan: 'Kapsam', ekSecenekler: ['Kaldırma', 'Basınçlı', 'Yangın'], sonraki: null, ornek: 'ABC Lojistik' },
    musteri: { ad: 'Müşteri Dönüşü', ikon: '📞', baslik: 'Geri Dönüş', aciliyet: 3, onem: 3, firmaGerek: false, ekAlan: 'Konu', ekSecenekler: ['Fiyat', 'Teklif', 'Şikayet', 'Bilgi'], sonraki: null, ornek: 'Ahmet Bey' },
    'rapor-duzelt': { ad: 'Rapor Düzeltme', ikon: '✏️', baslik: 'Rapor Düzeltme', aciliyet: 3, onem: 4, firmaGerek: true, ekAlan: 'Not', ekSecenekler: ['Sayfa', 'Madde', 'Tablo'], sonraki: 'rapor-ilet', ornek: 'X Metal' },
    'rapor-ilet': { ad: 'Rapor İletme', ikon: '📤', baslik: 'Rapor Gönderimi', aciliyet: 4, onem: 4, firmaGerek: true, ekAlan: 'Kanal', ekSecenekler: ['Mail', 'KEP', 'Portal'], sonraki: null, ornek: 'X Metal' },
    revize: { ad: 'Revize', ikon: '🔁', baslik: 'Rapor Revizesi', aciliyet: 4, onem: 4, firmaGerek: true, ekAlan: 'Eksik/Hata', ekSecenekler: ['İmza', 'Ekipman', 'Standart'], sonraki: 'rapor-ilet', ornek: 'Y Gıda' },
    'plan-degisik': { ad: 'Plan Değişikliği', ikon: '🗓️', baslik: 'Saha Plan Revizesi', aciliyet: 4, onem: 4, firmaGerek: true, ekAlan: 'Değişiklik', ekSecenekler: ['Yeni tarih', 'Mühendis'], sonraki: null, ornek: 'Z İnşaat' },
    evrak: { ad: 'Evrak / İmza', ikon: '🖊️', baslik: 'Evrak/İmza', aciliyet: 3, onem: 3, firmaGerek: true, ekAlan: 'Evrak', ekSecenekler: ['Sözleşme', 'Form', 'Tutanak'], sonraki: null, ornek: 'K Yapı' },
    odeme: { ad: 'Ödeme / Fatura', ikon: '💳', baslik: 'Ödeme/Fatura', aciliyet: 3, onem: 4, firmaGerek: true, ekAlan: 'Tutar', ekSecenekler: ['Fatura', 'Tahsilat', 'Dekont'], sonraki: null, ornek: 'M Tedarik' },
    diger: { ad: 'Diğer', ikon: '📌', baslik: 'Görev', aciliyet: 3, onem: 3, firmaGerek: false, ekAlan: 'Not', ekSecenekler: ['Genel', 'Hatırlatma', 'Takip'], sonraki: null, ornek: '' }
  };
  var TIP_SIRASI = ['teklif', 'musteri', 'rapor-duzelt', 'rapor-ilet', 'revize', 'plan-degisik', 'evrak', 'odeme', 'diger'];
  Object.keys(IS_TIPLERI).forEach(function (k) { IS_TIPLERI[k].key = k; });

  /* --- küçük yardımcılar --- */
  function iki(n) { return (n < 10 ? '0' : '') + n; }

  function sayiSinirla(x, alt, ust, varsayilan) {
    var n = Number(x);
    if (!isFinite(n)) n = varsayilan;
    if (n < alt) n = alt;
    if (n > ust) n = ust;
    return n;
  }

  function temizMetin(s, uzunluk) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (uzunluk && t.length > uzunluk) t = t.slice(0, uzunluk - 1).trim() + '…';
    return t;
  }

  /* Türkçe küçük harf + aksansızlaştırma: karşılaştırma ve anahtar kelime eşleşmesi için. */
  function trNorm(s) {
    return String(s == null ? '' : s).toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u')
      .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function tipBilgi(key) {
    return IS_TIPLERI[key] || IS_TIPLERI.diger;
  }

  /* "belirsiz", "bilinmiyor", "yok" gibi yer tutucular kişi/firma adı sayılmaz. */
  var GECERSIZ_ADLAR = { 'belirsiz': 1, 'bilinmiyor': 1, 'belli degil': 1, 'anlasilmadi': 1, 'yok': 1, 'yok bos': 1, 'n a': 1, 'na': 1 };
  function gecerliAd(s) {
    var t = temizMetin(s, 60);
    if (!t || GECERSIZ_ADLAR[trNorm(t)]) return '';
    return t;
  }
  function adListesi(liste) {
    var gorulen = {};
    var cikti = [];
    (Array.isArray(liste) ? liste : []).forEach(function (x) {
      var t = gecerliAd(x);
      if (!t) return;
      var k = t.toLocaleLowerCase('tr');
      if (gorulen[k]) return;
      gorulen[k] = 1;
      cikti.push(t);
    });
    return cikti;
  }

  function baslikUret(key, firma) {
    var tpl = tipBilgi(key);
    var f = temizMetin(firma, 60);
    return f ? tpl.baslik + ' — ' + f : tpl.baslik;
  }

  function bicimSaat(ms) {
    var d = new Date(ms);
    return iki(d.getHours()) + ':' + iki(d.getMinutes());
  }

  function bicimTarih(ms) {
    var d = new Date(ms);
    return iki(d.getDate()) + '.' + iki(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  function bicimTarihSaat(ms) {
    return bicimTarih(ms) + ' ' + bicimSaat(ms);
  }

  function bugunMu(ms, simdi) {
    var a = new Date(ms), b = new Date(simdi);
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  /* --- saat ayrıştırma --- */
  /* "15:00", "15.00", "3" → "HH:MM"; geçersizse "". 1-7 arası saat iş saatine göre öğleden sonra sayılır. */
  function normalSaat(s) {
    if (s == null) return '';
    var t = String(s).toLocaleLowerCase('tr');
    var m = t.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
    var h, d;
    if (m) { h = parseInt(m[1], 10); d = parseInt(m[2], 10); }
    else {
      var m2 = t.match(/^\s*(\d{1,2})\s*$/);
      if (!m2) return '';
      h = parseInt(m2[1], 10); d = 0;
      if (h >= 1 && h <= 7) h += 12;
    }
    if (h > 23 || d > 59) return '';
    return iki(h) + ':' + iki(d);
  }

  /* Serbest metinden saat çıkar: "saat 15:00", "15.30", "3'te", "saat 4". */
  function saatCikar(metin) {
    var t = String(metin || '').toLocaleLowerCase('tr');
    var m = t.match(/\bsaat\s*(\d{1,2})(?:\s*[:.]\s*(\d{2}))?/);
    if (!m) m = t.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
    if (!m) return '';
    var h = parseInt(m[1], 10), d = m[2] ? parseInt(m[2], 10) : 0;
    if (!m[2] && t.indexOf("'t", m.index) >= 0) { if (h >= 1 && h <= 7) h += 12; }
    if (h > 23 || d > 59) return '';
    return iki(h) + ':' + iki(d);
  }

  /* Saati ("HH:MM") zamana çevir. Geçmişte kaldıysa ya da "yarın" dediyse yarına atar. */
  function saatZamani(saat, simdi, yarin) {
    var p = normalSaat(saat);
    if (!p) return null;
    var par = p.split(':');
    var t = new Date(simdi);
    t.setHours(parseInt(par[0], 10), parseInt(par[1], 10), 0, 0);
    if (yarin) t = new Date(t.getTime() + GUN);
    else if (t.getTime() < simdi) t = new Date(t.getTime() + GUN);
    return t.getTime();
  }

  /* --- görev değerlendirme: skor, seviye, büyüme --- */
  /* Seviyeler:
     geldi      : planlanan saat geldi/geçti → en üstte, geri sayım, kart büyür, kırmızı parlar
     panik      : acil (4-5) ve 2 saatten uzun bekliyor → en üstte, kırmızı parlar
     yaklasiyor : planlanan saate 1 saatten az kaldı → yükselir, geri sayım
     acil       : aciliyet 4-5
     bugun      : aciliyet 3
     normal     : aciliyet 1-2
     Bekleyen her görev yavaşça yükselir; acil olmayan uzun süre bekleyen de üst sıralara çıkar. */
  function degerlendir(gorev, simdi) {
    var ac = sayiSinirla(gorev.aciliyet, 1, 5, 3);
    var on = sayiSinirla(gorev.onem, 1, 5, 3);
    var olus = Number(gorev.olusturma) || simdi;
    var beklemeMs = Math.max(0, simdi - olus);
    var beklemeSaat = beklemeMs / SAAT;

    var skor = ac * 20 + on * 14 + Math.min(beklemeSaat, 96) * (ac >= 4 ? 4 : 1.5);

    var kalanMs = null;
    if (gorev.planlanan) {
      kalanMs = Number(gorev.planlanan) - simdi;
      if (kalanMs <= 0) skor += 1000;
      else if (kalanMs <= SAAT) skor += 80 + (1 - kalanMs / SAAT) * 120;
    }

    var panik = ac >= 4 && beklemeSaat >= 2;
    if (panik) skor += 500;

    var seviye;
    if (kalanMs !== null && kalanMs <= 0) seviye = 'geldi';
    else if (panik) seviye = 'panik';
    else if (kalanMs !== null && kalanMs <= SAAT) seviye = 'yaklasiyor';
    else if (ac >= 4) seviye = 'acil';
    else if (ac === 3) seviye = 'bugun';
    else seviye = 'normal';

    var buyume = seviye === 'geldi' ? 1.16 : (seviye === 'panik' ? 1.08 : (seviye === 'yaklasiyor' ? 1.05 : 1));

    return {
      skor: Math.round(skor * 10) / 10,
      seviye: seviye, panik: panik,
      kalanMs: kalanMs, beklemeMs: beklemeMs, beklemeSaat: beklemeSaat,
      buyume: buyume, aciliyet: ac, onem: on, onemli: on >= 4
    };
  }

  function beklemeMetni(ms) {
    var dk = Math.floor(Math.max(0, ms) / DAKIKA);
    if (dk < 1) return 'az önce';
    if (dk < 60) return dk + ' dk';
    var sa = Math.floor(dk / 60), k = dk % 60;
    if (sa < 24) return sa + ' sa' + (k ? ' ' + k + ' dk' : '');
    var gun = Math.floor(sa / 24), s = sa % 24;
    return gun + ' gün' + (s ? ' ' + s + ' sa' : '');
  }

  function kalanMetni(ms) {
    if (ms == null) return '';
    if (ms <= 0) {
      var gec = -ms;
      if (gec < DAKIKA) return 'şimdi';
      return beklemeMetni(gec) + ' gecikti';
    }
    if (ms < DAKIKA) return '1 dakikadan az kaldı';
    var dk = Math.floor(ms / DAKIKA);
    if (dk < 60) return dk + ' dk kaldı';
    var sa = Math.floor(dk / 60), k = dk % 60;
    return sa + ' sa' + (k ? ' ' + k + ' dk' : '') + ' kaldı';
  }

  function seviyeSimgesi(seviye) {
    if (seviye === 'geldi' || seviye === 'panik') return '🚨';
    if (seviye === 'acil') return '🔴';
    if (seviye === 'yaklasiyor' || seviye === 'bugun') return '🟠';
    return '🔵';
  }

  var SIRALAMALAR = [
    { k: 'onerilen', ad: 'Önerilen sıralama' },
    { k: 'yeni', ad: 'En yeni önce' },
    { k: 'firma', ad: 'Firmaya göre' }
  ];
  var TEKRARLAR = [
    { k: '', ad: 'Yok' },
    { k: 'gunluk', ad: 'Günlük' },
    { k: 'haftalik', ad: 'Haftalık' },
    { k: 'aylik', ad: 'Aylık' }
  ];
  function tekrarAd(k) {
    for (var i = 0; i < TEKRARLAR.length; i++) if (TEKRARLAR[i].k === k) return TEKRARLAR[i].ad;
    return '';
  }

  /* Açık görevleri sırala: sabitlenenler her zaman üstte; sonra seçilen sıralama.
     secim: 'onerilen' (varsayılan skor) | 'yeni' | 'firma' */
  function sirala(gorevler, simdi, secim) {
    return gorevler.filter(function (g) { return g && g.durum !== 'tamam'; })
      .map(function (g) { return { g: g, d: degerlendir(g, simdi) }; })
      .sort(function (a, b) {
        var sa = a.g.sabit ? 1 : 0, sb = b.g.sabit ? 1 : 0;
        if (sa !== sb) return sb - sa;
        if (secim === 'yeni') return (b.g.olusturma || 0) - (a.g.olusturma || 0);
        if (secim === 'firma') {
          var fa = trNorm(a.g.firma), fb = trNorm(b.g.firma);
          if (fa !== fb) {
            if (!fa) return 1;
            if (!fb) return -1;
            return fa < fb ? -1 : 1;
          }
        }
        return b.d.skor - a.d.skor || (a.g.olusturma || 0) - (b.g.olusturma || 0);
      })
      .map(function (x) { return x.g; });
  }

  /* --- görev oluşturma --- */
  function hizliGorev(g, simdi, id) {
    g = g || {};
    var tpl = tipBilgi(g.isTipi);
    var firma = temizMetin(g.firma, 60);
    var ac = g.aciliyet != null ? sayiSinirla(g.aciliyet, 1, 5, tpl.aciliyet) : tpl.aciliyet;
    var on = g.onem != null ? sayiSinirla(g.onem, 1, 5, tpl.onem) : tpl.onem;
    return {
      id: id || ('g' + simdi + Math.floor(Math.random() * 1e6)),
      baslik: temizMetin(g.baslik, 120) || baslikUret(tpl.key, firma),
      isTipi: tpl.key, firma: firma, isteyen: temizMetin(g.isteyen, 60),
      aciliyet: Math.round(ac), onem: Math.round(on),
      planlanan: g.planlanan || null, saatMetni: g.saatMetni || '',
      ekAlan: temizMetin(g.ekAlan, 60), not: temizMetin(g.not, 240),
      durum: 'acik', kaynak: g.kaynak || 'hizli',
      olusturma: simdi, guncelleme: simdi, tamamlanma: null,
      guven: g.guven != null ? g.guven : null, belirsiz: '', hamMetin: '', sureIpucu: ''
    };
  }

  /* "Aşama İlerlet": Rapor Düzelt → Rapor İlet gibi. Sonraki aşama yoksa null. */
  function sonrakiAsama(gorev, simdi) {
    var tpl = tipBilgi(gorev.isTipi);
    if (!tpl.sonraki) return null;
    var yeniTpl = tipBilgi(tpl.sonraki);
    var kopya = {};
    Object.keys(gorev).forEach(function (k) { kopya[k] = gorev[k]; });
    kopya.isTipi = yeniTpl.key;
    kopya.aciliyet = yeniTpl.aciliyet;
    kopya.onem = yeniTpl.onem;
    kopya.baslik = baslikUret(yeniTpl.key, gorev.firma);
    kopya.guncelleme = simdi;
    kopya.not = temizMetin((gorev.not ? gorev.not + ' · ' : '') + 'Aşama ilerletildi: ' + tpl.ad + ' → ' + yeniTpl.ad, 240);
    kopya.ekAlan = '';
    return kopya;
  }

  /* --- yapay zekâ / yerel analiz sonucunu göreve çevirme --- */
  function analizUygula(sonuc, simdi, kimlikUret, hamMetin) {
    var liste = (sonuc && Array.isArray(sonuc.gorevler)) ? sonuc.gorevler : [];
    var cikti = [];
    var sayac = 0;
    liste.forEach(function (h) {
      if (!h || typeof h !== 'object') return;
      var tpl = tipBilgi(h.is_tipi);
      var firma = temizMetin(h.firma, 60);
      var baslik = temizMetin(h.baslik, 120) || baslikUret(tpl.key, firma);
      var saat = normalSaat(h.saat);
      var sureIpucu = temizMetin(h.sure_ipucu, 24);
      if (!saat) saat = saatCikar(sureIpucu);
      var yarin = trNorm(sureIpucu).indexOf('yarin') >= 0;
      var planlanan = saat ? saatZamani(saat, simdi, yarin) : null;
      var ac = Math.round(sayiSinirla(h.aciliyet, 1, 5, tpl.aciliyet));
      var on = Math.round(sayiSinirla(h.onem, 1, 5, tpl.onem));
      var guven = sayiSinirla(h.guven, 0, 1, 0.6);
      cikti.push({
        id: kimlikUret ? kimlikUret(sayac) : ('a' + simdi + sayac),
        baslik: baslik, isTipi: tpl.key, firma: firma, isteyen: temizMetin(h.isteyen, 60),
        aciliyet: ac, onem: on, planlanan: planlanan, saatMetni: saat || '',
        ekAlan: temizMetin(h.ek_alan != null ? h.ek_alan : h.ekAlan, 60), not: '',
        durum: 'acik', kaynak: 'ses',
        olusturma: simdi, guncelleme: simdi, tamamlanma: null,
        guven: Math.round(guven * 100) / 100, belirsiz: temizMetin(h.belirsiz, 120),
        hamMetin: temizMetin(hamMetin, 2000), sureIpucu: sureIpucu
      });
      sayac++;
    });
    return cikti;
  }

  /* --- API anahtarı olmadan yerel (kural tabanlı) analiz --- */
  function tipBul(t) {
    if (/\brevize\b/.test(t)) return 'revize';
    if (/plan/.test(t)) return 'plan-degisik';
    if (/(gonder|ilet|yolla|mail at|kep|portal)/.test(t) && /(rapor|teklif|belge|dosya)/.test(t)) return 'rapor-ilet';
    if (/(duzelt|duzeltme|duzeltir|yanlis|hata|eksik|tamamla)/.test(t) && /(rapor|belge)/.test(t)) return 'rapor-duzelt';
    if (/teklif/.test(t)) return 'teklif';
    if (/(odeme|fatura|tahsilat|cek|dekont)/.test(t)) return 'odeme';
    if (/(imza|evrak|sozlesme|form|tutanak)/.test(t)) return 'evrak';
    if (/(musteri|geri don|donus yap|telefon et|\bara\b|arar misin|haber ver)/.test(t)) return 'musteri';
    return 'diger';
  }

  function bulEslesme(ham, liste) {
    if (!Array.isArray(liste)) return '';
    var t = ' ' + trNorm(ham) + ' ';
    for (var i = 0; i < liste.length; i++) {
      var ad = gecerliAd(liste[i]);
      if (!ad) continue;
      var n = trNorm(ad);
      if (!n) continue;
      if (t.indexOf(' ' + n + ' ') >= 0) return ad;
      var ilk = n.split(' ')[0];
      if (ilk.length >= 4 && t.indexOf(' ' + ilk) >= 0) return ad;
    }
    return '';
  }

  function kisalt(metin, uzunluk) {
    var t = temizMetin(metin, 0);
    if (t.length <= uzunluk) return t;
    return t.slice(0, uzunluk - 1).trim() + '…';
  }

  /* Kullanıcının öğrettiği düzeltmeleri bir göreve uygular.
     Düzeltmenin ham cümlesi yeni metinde geçiyorsa ya da (ham yoksa) eski değer görevde yazıyorsa yeni değer yazılır. */
  function duzeltmeUygula(gorev, duzeltmeler, hamMetin) {
    if (!gorev || typeof gorev !== 'object') return gorev;
    var kopya = {};
    Object.keys(gorev).forEach(function (k) { kopya[k] = gorev[k]; });
    if (!Array.isArray(duzeltmeler) || !duzeltmeler.length) return kopya;
    var t = ' ' + trNorm(hamMetin) + ' ';
    duzeltmeler.forEach(function (d) {
      if (!d || typeof d !== 'object') return;
      var alan = d.alan;
      if (alan !== 'isTipi' && alan !== 'firma' && alan !== 'isteyen') return;
      var anahtar = alan === 'isTipi' ? (Object.prototype.hasOwnProperty.call(kopya, 'isTipi') ? 'isTipi' : 'is_tipi') : alan;
      var yeni;
      if (alan === 'isTipi') {
        if (!IS_TIPLERI[d.yeni]) return;
        yeni = d.yeni;
      } else {
        yeni = gecerliAd(d.yeni);
        if (!yeni) return;
      }
      var h = trNorm(d.ham);
      var uygula = false;
      if (h) uygula = t.indexOf(' ' + h + ' ') >= 0 || (h.length >= 6 && t.indexOf(h) >= 0);
      else {
        var eski = trNorm(d.eski);
        uygula = !!eski && trNorm(kopya[anahtar]) === eski && trNorm(kopya[anahtar]) !== trNorm(yeni);
      }
      if (uygula) kopya[anahtar] = yeni;
    });
    return kopya;
  }

  /* Açık görevleri arama ve filtre çipine göre süzer; sıralı döndürür.
     secim: 'tumu' | 'acil' | 'zamanli' | 'sabit' | 'geldi' | 'kontrol' */
  function filtrele(gorevler, simdi, secim, arama, siralama) {
    var hepsi = (Array.isArray(gorevler) ? gorevler : []).filter(function (g) { return g && g.durum !== 'tamam'; });
    var aranan = trNorm(arama);
    var kelimeler = aranan ? aranan.split(' ').filter(Boolean) : [];
    var suzulen = hepsi.filter(function (g) {
      var d = degerlendir(g, simdi);
      if (secim === 'acil') {
        if (!(d.aciliyet >= 4 || d.seviye === 'geldi' || d.seviye === 'panik')) return false;
      } else if (secim === 'zamanli') {
        if (!g.planlanan) return false;
      } else if (secim === 'sabit') {
        if (!g.sabit) return false;
      } else if (secim === 'geldi') {
        if (!(g.planlanan && Number(g.planlanan) <= simdi)) return false;
      } else if (secim === 'kontrol') {
        if (!((g.guven != null && g.guven < 0.7) || g.belirsiz)) return false;
      }
      if (!kelimeler.length) return true;
      var metin = trNorm([g.baslik, g.firma, g.isteyen, g.not, g.ekAlan, tipBilgi(g.isTipi).ad].join(' '));
      return kelimeler.every(function (k) { return metin.indexOf(k) >= 0; });
    });
    return sirala(suzulen, simdi, siralama);
  }

  /* --- erteleme, tekrar, mükerrer, not geçmişi, uyarılar, yedek --- */
  function ertelemeZamani(gorev, simdi, tur) {
    if (tur === '10dk') return simdi + 10 * DAKIKA;
    if (tur === '1sa') return simdi + SAAT;
    if (tur === 'yarin09') {
      var t = new Date(simdi);
      t.setDate(t.getDate() + 1);
      t.setHours(9, 0, 0, 0);
      return t.getTime();
    }
    return null;
  }
  /* Görevin yapılacak saatini ileri atar (görevi değiştirir ve geri döndürür). */
  function ertele(gorev, simdi, tur) {
    if (!gorev) return gorev;
    var yeni = ertelemeZamani(gorev, simdi, tur);
    if (!yeni) return gorev;
    gorev.planlanan = yeni;
    gorev.saatMetni = bicimSaat(yeni);
    gorev.guncelleme = simdi;
    gorev.uyariVerildi = false;
    return gorev;
  }

  /* Aynı firma ve iş tipinde açık görev varsa onu döndürür (mükerrer uyarısı için).
     Firma yoksa başlık eşleşmesine bakar. */
  function mukerrerBul(gorevler, aday) {
    if (!aday) return null;
    var tip = trNorm(aday.isTipi), firma = trNorm(aday.firma), baslik = trNorm(aday.baslik);
    var acik = (Array.isArray(gorevler) ? gorevler : []).filter(function (g) { return g && g.durum !== 'tamam'; });
    for (var i = 0; i < acik.length; i++) {
      var g = acik[i];
      if (firma) { if (trNorm(g.isTipi) === tip && trNorm(g.firma) === firma) return g; }
      else if (baslik && trNorm(g.baslik) === baslik) return g;
    }
    return null;
  }

  /* Tekrarlayan görev tamamlanınca bir sonraki tekrarı üretir; tekrar yoksa null. */
  function tekrarSonraki(gorev, simdi, id) {
    if (!gorev || (gorev.tekrar !== 'gunluk' && gorev.tekrar !== 'haftalik' && gorev.tekrar !== 'aylik')) return null;
    var taban = Number(gorev.planlanan) || simdi;
    function ileri(ms, n) {
      if (gorev.tekrar === 'gunluk') return ms + n * GUN;
      if (gorev.tekrar === 'haftalik') return ms + n * 7 * GUN;
      var d = new Date(ms);
      d.setMonth(d.getMonth() + n);
      return d.getTime();
    }
    var n = 1, sonraki = ileri(taban, 1);
    while (sonraki <= simdi && n < 400) { n++; sonraki = ileri(taban, n); }
    var kopya = {};
    Object.keys(gorev).forEach(function (k) { kopya[k] = gorev[k]; });
    kopya.id = id || ('g' + simdi + Math.floor(Math.random() * 1e6));
    kopya.durum = 'acik';
    kopya.tamamlanma = null;
    kopya.olusturma = simdi;
    kopya.guncelleme = simdi;
    kopya.planlanan = sonraki;
    kopya.saatMetni = bicimSaat(sonraki);
    kopya.uyariVerildi = false;
    kopya.notGecmisi = [];
    kopya.hamMetin = '';
    return kopya;
  }

  /* Not değiştiyse eski notu geçmişe ekler (en fazla 10 eski not). */
  function notGuncelle(gorev, yeniNot, simdi) {
    if (!gorev) return gorev;
    var yeni = temizMetin(yeniNot, 240);
    var eski = temizMetin(gorev.not, 240);
    if (yeni === eski) return gorev;
    var gecmis = Array.isArray(gorev.notGecmisi) ? gorev.notGecmisi.slice(-9) : [];
    if (eski) gecmis.push({ not: eski, zaman: simdi });
    gorev.notGecmisi = gecmis;
    gorev.not = yeni;
    return gorev;
  }

  /* Saati gelmiş ya da geçmiş, uyarısı henüz görülmemiş açık görevler. */
  function saatiGelenler(gorevler, simdi) {
    return (Array.isArray(gorevler) ? gorevler : []).filter(function (g) {
      return g && g.durum !== 'tamam' && g.planlanan && Number(g.planlanan) <= simdi && !g.uyariVerildi;
    });
  }

  /* Yedek dosyasını doğrular ve temizler; geçersizse null. */
  function yedekDogrula(v) {
    if (!v || typeof v !== 'object' || !Array.isArray(v.gorevler)) return null;
    var gorevler = v.gorevler.filter(function (g) { return g && typeof g === 'object' && g.id && g.durum !== 'silindi'; }).slice(0, 5000);
    var ayar = v.ayarlar && typeof v.ayarlar === 'object' ? v.ayarlar : {};
    var ogr = v.ogrenme && typeof v.ogrenme === 'object' ? v.ogrenme : {};
    var duz = Array.isArray(ogr.duzeltmeler) ? ogr.duzeltmeler.filter(function (d) {
      return d && typeof d === 'object' && ['isTipi', 'firma', 'isteyen'].indexOf(d.alan) >= 0 && typeof d.yeni === 'string' && d.yeni.trim();
    }).slice(-80) : [];
    return {
      gorevler: gorevler,
      sonFirma: typeof v.sonFirma === 'string' ? v.sonFirma.slice(0, 60) : '',
      ayarlar: {
        kisiler: adListesi(ayar.kisiler), firmalar: adListesi(ayar.firmalar), terimler: adListesi(ayar.terimler),
        gruplar: Array.isArray(ayar.gruplar) ? ayar.gruplar.filter(function (g) { return g && g.ad && Array.isArray(g.kisiler); }).slice(0, 12) : []
      },
      ogrenme: {
        kisiler: adListesi(ogr.kisiler), firmalar: adListesi(ogr.firmalar), terimler: adListesi(ogr.terimler), duzeltmeler: duz
      }
    };
  }

  /* Parazitli ya da kısa bir metinden kural tabanlı görev taslağı çıkarır.
     Yapay zekâ yoksa ya da yanıt vermezse kullanılır. */
  function yerelAnaliz(metin, ayarlar, simdi) {
    ayarlar = ayarlar || {};
    var ham = temizMetin(metin, 2000);
    var t = trNorm(ham);
    if (!t) return { gorevler: [], ozet: '' };

    var key = tipBul(t);
    var tpl = tipBilgi(key);
    var kelimeSayisi = t.split(' ').length;

    var ac = tpl.aciliyet;
    if (/(acil|hemen|simdi|derhal|bekliyor|vakit yok|acele)/.test(t)) ac = 5;
    else if (/(bugun|ogle|aksam|kadar|saat \d)/.test(t)) ac = Math.max(ac, 4);
    else if (/(yarin|haftaya|bir ara|acele degil|sonra)/.test(t)) ac = Math.min(ac, 2);

    var on = tpl.onem;
    if (/(onemli|patron|genel mudur|mudur|resmi|musteri bekliyor)/.test(t)) on = 5;

    var firma = gecerliAd(bulEslesme(ham, ayarlar.firmalar));
    var isteyen = gecerliAd(bulEslesme(ham, ayarlar.kisiler));
    if (!isteyen && /patron|genel mudur/.test(t)) isteyen = 'Patron';

    var saat = saatCikar(ham);
    var sure = 'tarih yok';
    if (/(hemen|simdi|acil)/.test(t)) sure = 'hemen';
    else if (/bugun/.test(t)) sure = 'bugun';
    else if (/\byarin\b/.test(t)) sure = 'yarin';
    else if (/hafta/.test(t)) sure = 'haftaya';

    var baslik = key === 'diger' ? kisalt(ham, 70) : baslikUret(key, firma);

    var guven = 0.5;
    if (key !== 'diger') guven += 0.2;
    if (firma) guven += 0.15;
    if (isteyen) guven += 0.1;
    if (saat) guven += 0.05;
    if (kelimeSayisi < 4) guven -= 0.2;
    guven = Math.max(0.1, Math.min(0.95, guven));

    var belirsiz = '';
    if (tpl.firmaGerek && !firma) belirsiz = 'Firma adı belirsiz';
    else if (key !== 'diger' && kelimeSayisi < 4) belirsiz = 'Kısa ve parazitli olabilir';
    else if (key === 'diger') belirsiz = 'İş tipi anlaşılamadı';

    var ek = '';
    (tpl.ekSecenekler || []).forEach(function (sec) {
      if (!ek && t.indexOf(trNorm(sec)) >= 0) ek = sec;
    });

    var g = {
      baslik: baslik, is_tipi: key, firma: firma, isteyen: isteyen,
      aciliyet: ac, onem: on, sure_ipucu: sure, saat: saat, ek_alan: ek,
      guven: Math.round(guven * 100) / 100, belirsiz: belirsiz
    };
    if (ayarlar.duzeltmeler && ayarlar.duzeltmeler.length) {
      var onceki = { is_tipi: g.is_tipi, firma: g.firma, isteyen: g.isteyen };
      g = duzeltmeUygula(g, ayarlar.duzeltmeler, ham);
      if (g.is_tipi !== onceki.is_tipi || g.firma !== onceki.firma) {
        if (key !== 'diger' || g.is_tipi !== key) g.baslik = g.is_tipi === 'diger' ? g.baslik : baslikUret(g.is_tipi, g.firma);
      }
      g.is_tipi = tipBilgi(g.is_tipi).key;
      var tplSon = tipBilgi(g.is_tipi);
      if (tplSon.firmaGerek && !g.firma) g.belirsiz = 'Firma adı belirsiz';
      else if (g.belirsiz === 'Firma adı belirsiz') g.belirsiz = '';
    }
    return { gorevler: [g], ozet: 'Yerel analiz: ' + tipBilgi(g.is_tipi).ad };
  }

  /* --- gün sonu devir metni --- */
  function devirMetni(gorevler, simdi) {
    simdi = simdi || Date.now();
    var acik = sirala(gorevler, simdi);
    var tamam = gorevler.filter(function (g) {
      return g && g.durum === 'tamam' && g.tamamlanma && bugunMu(g.tamamlanma, simdi);
    }).sort(function (a, b) { return (b.tamamlanma || 0) - (a.tamamlanma || 0); });

    var satirlar = [];
    satirlar.push('Sultanın Ajandası — Gün Devri (' + bicimTarihSaat(simdi) + ')');
    satirlar.push('');
    satirlar.push('TAMAMLANANLAR (' + tamam.length + ')');
    if (!tamam.length) satirlar.push('- Yok');
    tamam.forEach(function (g) { satirlar.push('✓ ' + g.baslik + ' — ' + bicimSaat(g.tamamlanma)); });
    satirlar.push('');
    satirlar.push('KALANLAR — öncelik sırasına göre (' + acik.length + ')');
    if (!acik.length) satirlar.push('- Yok');
    acik.forEach(function (g, i) {
      var d = degerlendir(g, simdi);
      var tpl = tipBilgi(g.isTipi);
      var p = [(i + 1) + '.', seviyeSimgesi(d.seviye), '[' + tpl.ad + ']', g.baslik];
      if (g.planlanan) p.push('⏰ ' + bicimSaat(g.planlanan));
      p.push('(' + beklemeMetni(d.beklemeMs) + ' bekliyor)');
      if (d.seviye === 'panik' || d.seviye === 'geldi') p.push('‼️');
      satirlar.push(p.join(' '));
    });
    return satirlar.join('\n');
  }

  /* Örnek veri: ekranı ve sıralamayı denemek için. */
  function ornekGorevler(simdi, kimlikUret) {
    var yap = function (h, g) {
      var t = hizliGorev(g, simdi - h, kimlikUret ? kimlikUret() : undefined);
      return t;
    };
    return [
      yap(130 * DAKIKA, { isTipi: 'revize', firma: 'Y Gıda', isteyen: 'Hakan Bey (Patron)', aciliyet: 5, onem: 4, ekAlan: 'İmza' }),
      yap(25 * DAKIKA, { isTipi: 'rapor-ilet', firma: 'X Metal', isteyen: 'Hakan Bey (Patron)', aciliyet: 4, onem: 4, ekAlan: 'Mail', planlanan: simdi + 20 * DAKIKA, saatMetni: bicimSaat(simdi + 20 * DAKIKA) }),
      yap(8 * DAKIKA, { isTipi: 'plan-degisik', firma: 'Z İnşaat', isteyen: 'Zeynep Hanım', aciliyet: 4, onem: 4, ekAlan: 'Yeni tarih', planlanan: simdi - 5 * DAKIKA, saatMetni: bicimSaat(simdi - 5 * DAKIKA) }),
      yap(40 * DAKIKA, { isTipi: 'teklif', firma: 'ABC Lojistik', aciliyet: 3, onem: 3, ekAlan: 'Kaldırma' }),
      yap(20 * SAAT, { isTipi: 'musteri', firma: 'M Tedarik', isteyen: 'Ahmet Bey', aciliyet: 2, onem: 3, ekAlan: 'Fiyat' })
    ];
  }

  return {
    SURUM: SURUM, IS_TIPLERI: IS_TIPLERI, TIP_SIRASI: TIP_SIRASI, DAKIKA: DAKIKA, SAAT: SAAT, GUN: GUN,
    SIRALAMALAR: SIRALAMALAR, TEKRARLAR: TEKRARLAR, tekrarAd: tekrarAd,
    ertelemeZamani: ertelemeZamani, ertele: ertele, mukerrerBul: mukerrerBul, tekrarSonraki: tekrarSonraki,
    notGuncelle: notGuncelle, saatiGelenler: saatiGelenler, yedekDogrula: yedekDogrula,
    trNorm: trNorm, sayiSinirla: sayiSinirla, temizMetin: temizMetin, tipBilgi: tipBilgi,
    gecerliAd: gecerliAd, adListesi: adListesi, duzeltmeUygula: duzeltmeUygula, filtrele: filtrele,
    baslikUret: baslikUret, bicimSaat: bicimSaat, bicimTarih: bicimTarih, bicimTarihSaat: bicimTarihSaat,
    bugunMu: bugunMu, normalSaat: normalSaat, saatCikar: saatCikar, saatZamani: saatZamani,
    degerlendir: degerlendir, beklemeMetni: beklemeMetni, kalanMetni: kalanMetni, seviyeSimgesi: seviyeSimgesi,
    sirala: sirala, hizliGorev: hizliGorev, sonrakiAsama: sonrakiAsama,
    analizUygula: analizUygula, yerelAnaliz: yerelAnaliz, bulEslesme: bulEslesme,
    devirMetni: devirMetni, ornekGorevler: ornekGorevler
  };
});
