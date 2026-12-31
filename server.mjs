import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, appendFile, readdir, unlink } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const kok = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = Number(process.env.SULTAN_PORT || 5280);
const veriKlasor = join(kok, 'veri');
const ayarDosya = join(veriKlasor, 'ayarlar.json');
const gunlukDosya = join(veriKlasor, 'sunucu.log');
const pencereKomutDosya = join(veriKlasor, 'pencere.json');
const pencereDurumDosya = join(veriKlasor, 'pencere-durum.json');
const pencerePidDosya = join(veriKlasor, 'pencere.pid');
const ogrenmeDosya = join(veriKlasor, 'ogrenme.json');
const gorevDosya = join(veriKlasor, 'gorevler.json');
const hatirlatmaDosya = join(veriKlasor, 'hatirlatmalar.json');
const yedekKlasor = join(veriKlasor, 'yedek');
const devirDosya = join(veriKlasor, 'devirler.json');
const guncellemeDurumDosya = join(veriKlasor, 'guncelleme-durum.json');
const guncellemeIstekDosya = join(veriKlasor, 'guncelleme-istek.json');
/* Güncellemeler bu GitHub deposundan gelir; çatal (fork) için ortam değişkeniyle değiştirilebilir. */
const GITHUB_KULLANICI = process.env.SULTAN_GITHUB_KULLANICI || 'muratkooseoglu-hue';
const GITHUB_REPO = process.env.SULTAN_GITHUB_REPO || 'sultanin-ajandasi';
const GITHUB_DAL = process.env.SULTAN_GITHUB_DAL || 'main';
let SURUM = '0.0.0';
try { SURUM = String(JSON.parse(readFileSync(join(kok, 'package.json'), 'utf8')).version || SURUM); } catch {}
const SUNUCU_BASLANGIC = Date.now();

const varsayilanModel = 'gemini-3.5-flash-lite';
/* Google eski modeli kapattığında kayıtlı ayar otomatik yeni varsayılana geçer. */
const emekliModeller = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

/* Personel listesi: bir kez kayıtlı ayarlara eklenir, sonra kullanıcı düzenleyebilir. */
const KISI_SURUMU = 2;
const varsayilanAyarlar = {
  apiKey: '',
  model: varsayilanModel,
  baseUrl: 'https://generativelanguage.googleapis.com',
  kisiler: ['Murat', 'Erşah', 'Berkcan', 'Mehmet', 'Mertkan', 'Fahrettin', 'Tansel', 'Yasin Bey', 'Serhan Bey'],
  gruplar: [
    { ad: 'Mekanik', kisiler: ['Murat', 'Erşah', 'Berkcan', 'Mehmet'] },
    { ad: 'Elektrik', kisiler: ['Mertkan', 'Fahrettin', 'Tansel'] },
    { ad: 'Patronlar', kisiler: ['Yasin Bey', 'Serhan Bey'] }
  ],
  firmalar: [],
  terimler: ['irsaliye', 'teklif', 'onay', 'kargo', 'toplantı', 'revize', 'fatura', 'rapor', 'plan', 'saha', 'mühendis', 'imza', 'KEP', 'portal'],
  kullaniciRolu: 'sekreter/asistan'
};

const tipler = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};

async function gunluk(yazi) {
  try {
    await mkdir(veriKlasor, { recursive: true });
    await appendFile(gunlukDosya, `[${new Date().toISOString()}] ${yazi}\n`, 'utf8');
  } catch {}
}

async function ayarlariOku() {
  try {
    const ham = JSON.parse(await readFile(ayarDosya, 'utf8'));
    const ayarlar = { ...varsayilanAyarlar, ...(ham && typeof ham === 'object' ? ham : {}) };
    if (emekliModeller.includes(String(ayarlar.model || '').trim())) ayarlar.model = varsayilanModel;
    let degisti = false;
    if (!Array.isArray(ayarlar.gruplar) || !ayarlar.gruplar.length) {
      ayarlar.gruplar = varsayilanAyarlar.gruplar;
      degisti = true;
    }
    if (ayarlar.kisiSurum !== KISI_SURUMU) {
      const mevcut = sozdizimi(ayarlar.kisiler);
      ayarlar.kisiler = [...new Set([...mevcut, ...varsayilanAyarlar.kisiler])];
      ayarlar.kisiSurum = KISI_SURUMU;
      degisti = true;
    }
    if (degisti) { try { await ayarlariYaz(ayarlar); } catch {} }
    return ayarlar;
  } catch {
    return { ...varsayilanAyarlar };
  }
}

async function ayarlariYaz(ayarlar) {
  await mkdir(veriKlasor, { recursive: true });
  await writeFile(ayarDosya, JSON.stringify(ayarlar, null, 2), 'utf8');
}

function disAyarlar(a) {
  const { apiKey, kisiSurum, ...geri } = a;
  return { ayarlar: geri, anahtarVar: Boolean((apiKey || process.env.GEMINI_API_KEY || '').trim()) };
}

function govdeOku(req, sinir = 30 * 1024 * 1024) {
  return new Promise((cozum, ret) => {
    const parcalar = [];
    let boyut = 0;
    req.on('data', (p) => {
      boyut += p.length;
      if (boyut > sinir) { ret(Object.assign(new Error('İstek çok büyük'), { kod: 413 })); req.destroy(); return; }
      parcalar.push(p);
    });
    req.on('end', () => cozum(Buffer.concat(parcalar).toString('utf8')));
    req.on('error', ret);
  });
}

function jsonYaz(res, kod, nesne) {
  const govde = JSON.stringify(nesne);
  res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(govde);
}

function satirlar(dizi) {
  return dizi.map((s) => String(s).trim()).filter(Boolean);
}

function sozdizimi(s) {
  return Array.isArray(s) ? s.map((x) => String(x).trim()).filter(Boolean).slice(0, 80) : [];
}

const varsayilanOgrenme = { kisiler: [], firmalar: [], terimler: [], duzeltmeler: [], sayac: { duzeltme: 0, ekleme: 0 } };

/* "belirsiz", "bilinmiyor", "yok" gibi yer tutucular kişi/firma adı sayılmaz. */
const GECERSIZ_ADLAR = new Set(['belirsiz', 'bilinmiyor', 'belli degil', 'anlasilmadi', 'yok', 'yok bos', 'n a', 'na']);
function adNorm(x) {
  return String(x == null ? '' : x).toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function gecerliAdMi(t) {
  const n = adNorm(t);
  return Boolean(n) && !GECERSIZ_ADLAR.has(n);
}

function tekilListe(s, sinir, uzunluk) {
  if (!Array.isArray(s)) return [];
  const gorulen = new Set();
  const cikti = [];
  for (const x of s) {
    const t = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, uzunluk);
    if (!t || !gecerliAdMi(t)) continue;
    const anahtar = t.toLocaleLowerCase('tr');
    if (gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    cikti.push(t);
    if (cikti.length >= sinir) break;
  }
  return cikti;
}

/* Personel grupları: ayarlarda düzenlenebilir; en fazla 12 grup, 30 kişi. */
function gruplariTemizle(x) {
  const kaynak = Array.isArray(x) ? x : [];
  const gorulen = new Set();
  const cikti = [];
  for (const g of kaynak) {
    if (!g || typeof g !== 'object') continue;
    const ad = String(g.ad == null ? '' : g.ad).replace(/\s+/g, ' ').trim().slice(0, 30);
    const kisiler = tekilListe(g.kisiler, 30, 40);
    if (!ad || !kisiler.length) continue;
    const k = ad.toLocaleLowerCase('tr');
    if (gorulen.has(k)) continue;
    gorulen.add(k);
    cikti.push({ ad, kisiler });
    if (cikti.length >= 12) break;
  }
  return cikti;
}

/* Yerel öğrenme: kullanıcının eklediği firma/kişiler ve düzelttiği kartlar veri/ogrenme.json'da tutulur. */
async function ogrenmeOku() {
  try {
    const ham = JSON.parse(await readFile(ogrenmeDosya, 'utf8'));
    const duz = Array.isArray(ham && ham.duzeltmeler)
      ? ham.duzeltmeler.filter((d) => d && typeof d === 'object' && ['isTipi', 'firma', 'isteyen'].includes(d.alan)
        && typeof d.ham === 'string' && typeof d.yeni === 'string' && d.yeni.trim()).slice(-80)
      : [];
    const sayac = ham && ham.sayac && typeof ham.sayac === 'object' ? ham.sayac : {};
    const temiz = {
      kisiler: tekilListe(ham && ham.kisiler, 100, 60),
      firmalar: tekilListe(ham && ham.firmalar, 150, 60),
      terimler: Array.isArray(ham && ham.terimler) ? ham.terimler.map((x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean) : [],
      duzeltmeler: duz,
      sayac: { duzeltme: Number(sayac.duzeltme) || 0, ekleme: Number(sayac.ekleme) || 0 }
    };
    temiz.terimler = tekilListe(temiz.terimler, 120, 40);
    /* Eski hatalı kayıtlar (ör. kişi olarak "belirsiz") okunurken temizlenir ve dosyaya geri yazılır. */
    const eskiUzunluk = (ham && Array.isArray(ham.kisiler) ? ham.kisiler.length : 0)
      + (ham && Array.isArray(ham.firmalar) ? ham.firmalar.length : 0)
      + (ham && Array.isArray(ham.terimler) ? ham.terimler.length : 0)
      + (ham && Array.isArray(ham.duzeltmeler) ? ham.duzeltmeler.length : 0);
    if (eskiUzunluk !== temiz.kisiler.length + temiz.firmalar.length + temiz.terimler.length + temiz.duzeltmeler.length) {
      try { await ogrenmeYaz(temiz); } catch {}
    }
    return temiz;
  } catch {
    return { kisiler: [], firmalar: [], terimler: [], duzeltmeler: [], sayac: { duzeltme: 0, ekleme: 0 } };
  }
}

async function ogrenmeYaz(ogr) {
  await mkdir(veriKlasor, { recursive: true });
  await writeFile(ogrenmeDosya, JSON.stringify(ogr, null, 2), 'utf8');
}

function ogrenmeOzet(ogr) {
  return {
    kisiler: ogr.kisiler, firmalar: ogr.firmalar, terimler: ogr.terimler,
    duzeltmeler: (ogr.duzeltmeler || []).slice(-20),
    duzeltmeSayisi: ogr.duzeltmeler.length,
    toplamDuzeltme: Number(ogr.sayac && ogr.sayac.duzeltme) || ogr.duzeltmeler.length,
    kisiSayisi: ogr.kisiler.length, firmaSayisi: ogr.firmalar.length, terimSayisi: ogr.terimler.length,
    eklemeSayisi: Number(ogr.sayac && ogr.sayac.ekleme) || 0
  };
}

function listeyeEkle(liste, deger, sinir, uzunluk) {
  const t = String(deger == null ? '' : deger).replace(/\s+/g, ' ').trim().slice(0, uzunluk);
  if (!t) return;
  const k = t.toLocaleLowerCase('tr');
  if (liste.some((x) => String(x).toLocaleLowerCase('tr') === k)) return;
  liste.push(t);
  if (liste.length > sinir) liste.splice(0, liste.length - sinir);
}

async function ogrenmeGuncelle(govde) {
  if (govde && govde.temizle === true) {
    const bos = { kisiler: [], firmalar: [], terimler: [], duzeltmeler: [], sayac: { duzeltme: 0, ekleme: 0 } };
    await ogrenmeYaz(bos);
    return bos;
  }
  const ogr = await ogrenmeOku();
  if (govde && govde.sil === true) {
    const alan = String(govde.alan || '');
    const deger = String(govde.deger == null ? '' : govde.deger).replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
    if (alan === 'kisiler' || alan === 'firmalar' || alan === 'terimler') {
      ogr[alan] = ogr[alan].filter((x) => String(x).toLocaleLowerCase('tr') !== deger);
    } else if (alan === 'duzeltmeler') {
      const zaman = Number(govde.zaman);
      const alanAdi = String(govde.alanAdi || '');
      const yeni = String(govde.yeni == null ? '' : govde.yeni);
      ogr.duzeltmeler = ogr.duzeltmeler.filter((d) => !(Number(d.zaman) === zaman && d.alan === alanAdi && d.yeni === yeni));
    } else {
      return ogr;
    }
    await ogrenmeYaz(ogr);
    return ogr;
  }
  const yazi = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n);
  const firma = yazi(govde && govde.firma, 60);
  const isteyen = yazi(govde && govde.isteyen, 60);
  if (gecerliAdMi(firma)) listeyeEkle(ogr.firmalar, firma, 150, 60);
  if (gecerliAdMi(isteyen)) listeyeEkle(ogr.kisiler, isteyen, 100, 60);
  (Array.isArray(govde && govde.firmalar) ? govde.firmalar : []).slice(0, 300).forEach((f) => {
    const t = yazi(f, 60);
    if (gecerliAdMi(t)) listeyeEkle(ogr.firmalar, t, 150, 60);
  });
  (Array.isArray(govde && govde.kisiler) ? govde.kisiler : []).slice(0, 300).forEach((k) => {
    const t = yazi(k, 60);
    if (gecerliAdMi(t)) listeyeEkle(ogr.kisiler, t, 100, 60);
  });
  const terimler = Array.isArray(govde && govde.terimler) ? govde.terimler.slice(0, 300) : [];
  if (govde && govde.terim) terimler.push(govde.terim);
  terimler.forEach((t) => listeyeEkle(ogr.terimler, yazi(t, 40), 120, 40));
  if (govde && govde.tur === 'duzeltme') {
    ogr.sayac.duzeltme++;
    const ham = yazi(govde.ham, 400);
    const eski = govde.eski && typeof govde.eski === 'object' ? govde.eski : {};
    const yeni = govde.yeni && typeof govde.yeni === 'object' ? govde.yeni : {};
    ['isTipi', 'firma', 'isteyen'].forEach((alan) => {
      const e = yazi(eski[alan], 60), y = yazi(yeni[alan], 60);
      if (e === y) return;
      if (!y) return;
      if (alan === 'isTipi' && !IS_TIPI_LISTESI.includes(y)) return;
      if (alan === 'firma' && !gecerliAdMi(y)) return;
      if (alan === 'isteyen' && !gecerliAdMi(y)) return;
      if (alan === 'firma') listeyeEkle(ogr.firmalar, y, 150, 60);
      if (alan === 'isteyen') listeyeEkle(ogr.kisiler, y, 100, 60);
      /* Örnek ancak uygulanabilir bir dayanağı varsa yazılır: duyulan cümle ya da eski değer. */
      if (!ham && !e) return;
      ogr.duzeltmeler = ogr.duzeltmeler.filter((d) => !(d.ham === ham && d.alan === alan && String(d.eski || '') === e && d.yeni === y));
      ogr.duzeltmeler.push({ ham: ham.slice(0, 300), alan, eski: e, yeni: y, zaman: Date.now() });
    });
    if (ogr.duzeltmeler.length > 80) ogr.duzeltmeler = ogr.duzeltmeler.slice(-80);
  } else {
    ogr.sayac.ekleme++;
  }
  await ogrenmeYaz(ogr);
  return ogr;
}

function birlestirListe(ana, ek) {
  const gorulen = new Set();
  const cikti = [];
  [...sozdizimi(ana), ...sozdizimi(ek)].forEach((x) => {
    const k = x.toLocaleLowerCase('tr');
    if (gorulen.has(k)) return;
    gorulen.add(k);
    cikti.push(x);
  });
  return cikti;
}

/* --- Yapay zekâ istemi --- */
function istemKur(ayarlar, simdi, ogrenme) {
  const trTarih = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(simdi);
  const ogr = ogrenme && typeof ogrenme === 'object' ? ogrenme : { kisiler: [], firmalar: [], terimler: [], duzeltmeler: [] };
  const kisiler = birlestirListe(ayarlar.kisiler, ogr.kisiler).join(', ') || '(liste boş)';
  const firmalar = birlestirListe(ayarlar.firmalar, ogr.firmalar).join(', ') || '(liste boş)';
  const terimler = birlestirListe(ayarlar.terimler, ogr.terimler).join(', ') || '(liste boş)';
  const duzeltmeler = Array.isArray(ogr.duzeltmeler) ? ogr.duzeltmeler.slice(-16) : [];
  const alanAdi = { isTipi: 'iş tipi', firma: 'firma', isteyen: 'isteyen' };
  const ogrenilenBlok = duzeltmeler.length
    ? `\n\nKullanıcının öğrettikleri (geçmişte aynı tür konuşmalarda yaptığı düzeltmeler; benzer ifadelerde bu düzeltmeleri uygula):\n`
      + duzeltmeler.map((d) => `- "${String(d.ham || '').slice(0, 180)}" → ${alanAdi[d.alan] || d.alan}: "${d.yeni || ''}"` + (d.eski ? ` (önceki yanlış: "${d.eski}")` : '')).join('\n')
    : '';

  return `Görev: Bir ofis sekreterinin telefon görüşmesinden görev kartları çıkar. Kayıt hoparlörden alınmıştır: arka plan gürültüsü, yankı, yarım kalan cümleler ve konuşma diline özgü tekrarlar olabilir.

Şu an: ${trTarih} (Türkiye saati). Bugünün tarihi ${new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeZone: 'Europe/Istanbul' }).format(simdi)}.

Sekreter şu kişilerle konuşur; "bana at, hallet, ara, gönder" gibi ifadeler kullanıcıya (sekretere) verilmiş görevdir:
- Kişiler: ${kisiler}
- Firmalar: ${firmalar}
- Sık geçen iş terimleri: ${terimler}

Kurallar:
1. Duyduğunu anladığın kadarıyla, cümlenin devamını ve bağlamı kullanarak mantıklı bir görev çıkar. Kelimesi kelimesine yazma; niyeti yakala.
2. Bir görüşmede birden fazla görev varsa ayrı kart üret (en fazla 12).
3. İsim, firma, rakam veya saat gerçekten anlaşılmadıysa UYDURMA; o alanı boş bırak ve "belirsiz" alanına kısa not yaz (ör. "firma adı anlaşılmadı", "saat net değil").
4. "acil", "hemen", "şimdi", "bekliyor", "derhal" → aciliyet 5. "bugün", "öğlene kadar", "akşama" → 4. Normal iş → 3. "bir ara", "haftaya", "acele değil" → 2.
5. Önem: patron/genel müdür, müşteri, resmi rapor, teklif, ödeme → 4-5. Rutin iş → 3.
6. İş tipleri (is_tipi): "teklif", "musteri", "rapor-duzelt", "rapor-ilet", "revize", "plan-degisik", "evrak", "odeme", "diger".
   - "raporu revize et / baştan yap" → revize. "raporu düzelt / eksik tamamla" → rapor-duzelt. "raporu gönder / ilet / mail at" → rapor-ilet. "planı değiştir / ertele / yeni tarih" → plan-degisik. "geri dönecek / ara" → musteri.
7. "saat": "HH:MM" biçiminde 24 saat (ör. "15:30"). "3'te" gibi ifadelerde çalışma saatine göre 15:00 kabul et. Saat belirtilmemişse boş bırak.
8. "baslik": kısa emir cümlesi (3-8 kelime), ör. "Rapor Revizesi — Y Gıda" ya da "Faturayı muhasebeye ilet".
9. "guven": 0 ile 1 arası; ses net ve görev açıksa 0.85+, parazitli/şüpheliyse 0.3-0.6.
10. "ek_alan": varsa kısa ek bilgi (kanal: Mail/KEP/Portal, kapsam: Kaldırma/Basınçlı/Yangın, eksik: İmza/Ekipman/Standart gibi).

${ogrenilenBlok}

SADECE şu JSON biçiminde yanıt ver, başka açıklama yazma:
{"gorevler":[{"baslik":"...","is_tipi":"teklif","firma":"...","isteyen":"...","aciliyet":3,"onem":3,"sure_ipucu":"hemen|bugun|yarin|haftaya|tarih yok","saat":"","ek_alan":"","guven":0.8,"belirsiz":""}],"ozet":"tek cümlelik özet"}`;
}

function jsonAyikla(metin) {
  let t = String(metin || '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const bas = t.indexOf('{');
  const son = t.lastIndexOf('}');
  if (bas < 0 || son <= bas) throw new Error('Yanıt JSON değil');
  return JSON.parse(t.slice(bas, son + 1));
}

const IS_TIPI_LISTESI = ['teklif', 'musteri', 'rapor-duzelt', 'rapor-ilet', 'revize', 'plan-degisik', 'evrak', 'odeme', 'diger'];

function analizTemizle(ham) {
  const liste = ham && Array.isArray(ham.gorevler) ? ham.gorevler : [];
  const gorevler = liste.slice(0, 12).map((g) => {
    const tip = IS_TIPI_LISTESI.includes(g && g.is_tipi) ? g.is_tipi : 'diger';
    const sinirla = (x, alt, ust, vars) => {
      const n = Number(x);
      return isFinite(n) ? Math.min(ust, Math.max(alt, n)) : vars;
    };
    const yazi = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n);
    return {
      baslik: yazi(g && g.baslik, 120),
      is_tipi: tip,
      firma: yazi(g && g.firma, 60),
      isteyen: yazi(g && g.isteyen, 60),
      aciliyet: Math.round(sinirla(g && g.aciliyet, 1, 5, 3)),
      onem: Math.round(sinirla(g && g.onem, 1, 5, 3)),
      sure_ipucu: yazi(g && g.sure_ipucu, 24),
      saat: yazi(g && g.saat, 10),
      ek_alan: yazi(g && g.ek_alan, 60),
      guven: Math.round(sinirla(g && g.guven, 0, 1, 0.6) * 100) / 100,
      belirsiz: yazi(g && g.belirsiz, 120)
    };
  });
  return { gorevler, ozet: String((ham && ham.ozet) || '').slice(0, 300) };
}

async function analizEt(govde) {
  const ayarlar = await ayarlariOku();
  const ogrenme = await ogrenmeOku();
  const apiKey = (ayarlar.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return { kod: 400, govde: { kod: 'ANAHTAR_YOK', hata: 'Yapay zekâ API anahtarı yok. Ayarlar bölümünden anahtarını ekle.' } };

  const metin = String((govde && govde.metin) || '').trim().slice(0, 6000);
  const ses = govde && govde.ses && typeof govde.ses.veri === 'string' && govde.ses.veri.length > 100 ? govde.ses : null;
  if (!ses && !metin) return { kod: 400, govde: { kod: 'GIRDI_YOK', hata: 'Ses kaydı ya da metin gerekli.' } };

  const simdi = new Date();
  const parcalar = [];
  if (ses) {
    parcalar.push({ inlineData: { mimeType: String(ses.mime || 'audio/webm').slice(0, 60), data: ses.veri } });
  }
  const istem = istemKur(ayarlar, simdi, ogrenme)
    + (metin ? `\n\nKonuşmanın canlı metni (hatalı olabilir, ses kaydı önceliklidir):\n"${metin}"` : '')
    + (ses ? '\n\nYukarıdaki ses kaydını dinle ve yalnızca JSON döndür.' : '\n\nYukarıdaki metni analiz et ve yalnızca JSON döndür.');
  parcalar.push({ text: istem });

  const baseUrl = String(ayarlar.baseUrl || varsayilanAyarlar.baseUrl).replace(/\/+$/, '');
  const model = String(ayarlar.model || varsayilanAyarlar.model).trim();
  const adres = `${baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let yanit;
  try {
    yanit = await fetch(adres, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: parcalar }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 2048 }
      }),
      signal: AbortSignal.timeout(90000)
    });
  } catch (e) {
    await gunluk('Yapay zekâ isteği başarısız: ' + (e && e.message));
    const zamanAsimi = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
    return { kod: 502, govde: { kod: 'AG_HATASI', hata: zamanAsimi ? 'Yapay zekâ 90 saniyede yanıt vermedi.' : 'İnternet ya da servis bağlantısı kurulamadı.' } };
  }

  let veri = null;
  try { veri = await yanit.json(); } catch {}
  if (!yanit.ok) {
    const mesaj = (veri && veri.error && veri.error.message) ? String(veri.error.message).slice(0, 260) : ('HTTP ' + yanit.status);
    await gunluk('Yapay zekâ HTTP ' + yanit.status + ': ' + mesaj);
    let aciklama = mesaj;
    if (yanit.status === 400 && /API key/i.test(mesaj)) aciklama = 'API anahtarı geçersiz. Ayarlardan kontrol et.';
    else if (yanit.status === 403) aciklama = 'API anahtarı yetkisiz ya da kapalı (' + mesaj + ').';
    else if (yanit.status === 404) aciklama = 'Model bulunamadı: ' + model + '. Ayarlardan model adını kontrol et.';
    else if (yanit.status === 429) aciklama = 'Kullanım sınırı aşıldı, biraz sonra tekrar dene.';
    else if (yanit.status >= 500) aciklama = 'Yapay zekâ servisi şu an yanıt vermiyor. Biraz sonra tekrar dene.';
    return { kod: 502, govde: { kod: 'AG_HATASI', hata: aciklama, model } };
  }

  const aday = veri && veri.candidates && veri.candidates[0];
  const yanitMetni = aday && aday.content && Array.isArray(aday.content.parts)
    ? aday.content.parts.map((p) => p.text || '').join('')
    : '';
  if (!yanitMetni) {
    const sebep = (veri && veri.promptFeedback && veri.promptFeedback.blockReason) || (aday && aday.finishReason) || 'boş yanıt';
    return { kod: 502, govde: { kod: 'AG_HATASI', hata: 'Yapay zekâ boş yanıt döndü (' + sebep + ').', model } };
  }
  let ham;
  try { ham = jsonAyikla(yanitMetni); }
  catch (e) {
    await gunluk('Yapay zekâ yanıtı ayrıştırılamadı: ' + yanitMetni.slice(0, 300));
    return { kod: 502, govde: { kod: 'AG_HATASI', hata: 'Yapay zekâ yanıtı okunamadı, tekrar dene.', model } };
  }
  const temiz = analizTemizle(ham);
  if (!temiz.gorevler.length) {
    return { kod: 200, govde: { gorevler: [], ozet: temiz.ozet || 'Görev bulunamadı.', model } };
  }
  return { kod: 200, govde: { ...temiz, model } };
}

/* --- görev dosyası, günlük otomatik yedek ve gün devri geçmişi --- */
async function gorevleriOku() {
  try {
    const ham = JSON.parse(await readFile(gorevDosya, 'utf8'));
    if (Array.isArray(ham)) return { guncelleme: 0, gorevler: ham };
    const gorevler = Array.isArray(ham && ham.gorevler) ? ham.gorevler.filter((g) => g && typeof g === 'object' && g.id) : [];
    return { guncelleme: Number(ham && ham.guncelleme) || 0, gorevler };
  } catch {
    return { guncelleme: 0, gorevler: [] };
  }
}

async function gunlukYedek(gorevler) {
  try {
    await mkdir(yedekKlasor, { recursive: true });
    const d = new Date();
    const gun = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const dosya = join(yedekKlasor, `gorevler-${gun}.json`);
    if (existsSync(dosya)) return;
    const ayar = await ayarlariOku();
    const ogr = await ogrenmeOku();
    const hat = await hatirlatmalariOku();
    const paket = {
      uygulama: 'sultanin-ajandasi', tarih: new Date().toISOString(), otomatik: true,
      gorevler, hatirlatmalar: hat.hatirlatmalar,
      ayarlar: { model: ayar.model, kisiler: ayar.kisiler, firmalar: ayar.firmalar, terimler: ayar.terimler, gruplar: ayar.gruplar, kullaniciRolu: ayar.kullaniciRolu },
      ogrenme: { kisiler: ogr.kisiler, firmalar: ogr.firmalar, terimler: ogr.terimler, duzeltmeler: ogr.duzeltmeler }
    };
    await writeFile(dosya, JSON.stringify(paket), 'utf8');
    const dosyalar = (await readdir(yedekKlasor)).filter((f) => f.startsWith('gorevler-') && f.endsWith('.json')).sort();
    for (const eski of dosyalar.slice(0, Math.max(0, dosyalar.length - 14))) {
      try { await unlink(join(yedekKlasor, eski)); } catch {}
    }
  } catch (e) {
    await gunluk('Otomatik yedek yazılamadı: ' + (e && e.message));
  }
}

async function gorevleriYaz(govde) {
  const liste = Array.isArray(govde && govde.gorevler) ? govde.gorevler : null;
  if (!liste) return { kod: 400, govde: { tamam: false, hata: 'Görev listesi yok.' } };
  const temiz = liste.filter((g) => g && typeof g === 'object' && typeof g.id === 'string' && g.id).slice(0, 5000);
  await mkdir(veriKlasor, { recursive: true });
  await writeFile(gorevDosya, JSON.stringify({ guncelleme: Date.now(), gorevler: temiz }, null, 1), 'utf8');
  await gunlukYedek(temiz);
  return { kod: 200, govde: { tamam: true, sayi: temiz.length } };
}

/* Hatırlatmalar görevlerden ayrı dosyada tutulur (veri/hatirlatmalar.json). */
async function hatirlatmalariOku() {
  try {
    const ham = JSON.parse(await readFile(hatirlatmaDosya, 'utf8'));
    const liste = Array.isArray(ham) ? ham : (Array.isArray(ham && ham.hatirlatmalar) ? ham.hatirlatmalar : []);
    const hatirlatmalar = liste.filter((h) => h && typeof h === 'object' && typeof h.id === 'string' && h.id);
    return { guncelleme: Number(ham && ham.guncelleme) || 0, hatirlatmalar };
  } catch {
    return { guncelleme: 0, hatirlatmalar: [] };
  }
}

async function hatirlatmalariYaz(govde) {
  const liste = Array.isArray(govde && govde.hatirlatmalar) ? govde.hatirlatmalar : null;
  if (!liste) return { kod: 400, govde: { tamam: false, hata: 'Hatırlatma listesi yok.' } };
  const temiz = liste.filter((h) => h && typeof h === 'object' && typeof h.id === 'string' && h.id).slice(0, 2000);
  await mkdir(veriKlasor, { recursive: true });
  await writeFile(hatirlatmaDosya, JSON.stringify({ guncelleme: Date.now(), hatirlatmalar: temiz }, null, 1), 'utf8');
  try { await gunlukYedek((await gorevleriOku()).gorevler); } catch {}
  return { kod: 200, govde: { tamam: true, sayi: temiz.length } };
}

async function devirleriOku() {
  try {
    const ham = JSON.parse(await readFile(devirDosya, 'utf8'));
    const liste = Array.isArray(ham && ham.liste) ? ham.liste.filter((d) => d && typeof d.metin === 'string') : [];
    return liste.slice(0, 60);
  } catch {
    return [];
  }
}

async function devirKaydet(govde) {
  const metin = String(govde && govde.metin != null ? govde.metin : '').slice(0, 20000);
  if (!metin.trim()) return { kod: 400, govde: { tamam: false, hata: 'Metin yok.' } };
  const d = new Date();
  const gun = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const liste = (await devirleriOku()).filter((x) => x.gun !== gun);
  liste.unshift({ gun, tarih: Date.now(), metin });
  const temiz = liste.slice(0, 60);
  await mkdir(veriKlasor, { recursive: true });
  await writeFile(devirDosya, JSON.stringify({ liste: temiz }, null, 1), 'utf8');
  return { kod: 200, govde: { tamam: true, liste: temiz } };
}

/* --- güncelleme: GitHub'daki package.json sürümüne bakar, guncelle.ps1 ile kurar --- */
function surumParcala(s) {
  return String(s == null ? '' : s).replace(/[^0-9.]/g, '').split('.').filter((x) => x !== '').map((x) => Number(x) || 0);
}
function surumKarsilastir(a, b) {
  const pa = surumParcala(a), pb = surumParcala(b);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}
async function guncellemeDurumuOku() {
  try {
    const d = JSON.parse(String(await readFile(guncellemeDurumDosya, 'utf8')).replace(/^\uFEFF/, ''));
    return d && typeof d === 'object' ? d : {};
  } catch { return {}; }
}
let guncellemeOnbellek = { zaman: 0, veri: null };
async function guncellemeKontrol(zorla) {
  const simdi = Date.now();
  if (!zorla && guncellemeOnbellek.veri && simdi - guncellemeOnbellek.zaman < 10 * 60 * 1000) return guncellemeOnbellek.veri;
  const adres = process.env.SULTAN_GUNCELLEME_URL || `https://raw.githubusercontent.com/${GITHUB_KULLANICI}/${GITHUB_REPO}/${GITHUB_DAL}/package.json?t=${simdi}`;
  const veri = { mevcut: SURUM, yeni: '', var: false, guncel: true, sonKontrol: simdi, hata: '' };
  try {
    const yanit = await fetch(adres, { signal: AbortSignal.timeout(8000), headers: { 'Cache-Control': 'no-cache' } });
    if (!yanit.ok) throw new Error('HTTP ' + yanit.status);
    const uzak = await yanit.json();
    const yeni = String((uzak && uzak.version) || '').trim();
    if (!/^[0-9]+(\.[0-9]+)*$/.test(yeni)) throw new Error('Sürüm numarası okunamadı');
    veri.yeni = yeni;
    veri.var = surumKarsilastir(yeni, SURUM) > 0;
    veri.guncel = !veri.var;
  } catch (e) {
    veri.hata = (e && e.name === 'TimeoutError') ? 'İnternet yanıt vermedi.' : 'Güncelleme sunucusuna ulaşılamadı.';
  }
  guncellemeOnbellek = { zaman: simdi, veri };
  return veri;
}
async function guncellemeBilgi(zorla) {
  const v = await guncellemeKontrol(zorla);
  const durum = await guncellemeDurumuOku();
  const azOnce = Boolean(durum && durum.basarili === true && Number(durum.sonGuncelleme) > SUNUCU_BASLANGIC && durum.yeni === SURUM);
  return { tamam: true, ...v, mevcut: SURUM, repo: `${GITHUB_KULLANICI}/${GITHUB_REPO}`, dal: GITHUB_DAL, sonGuncelleme: durum && durum.basarili ? Number(durum.sonGuncelleme) || 0 : 0, azOnceGuncellendi: azOnce };
}

/* --- Windows penceresi: cercevesiz kenar cekmecesi (pencere.ps1 izleyicisi) --- */
async function izleyiciCalisiyor() {
  try {
    const pid = Number(String(await readFile(pencerePidDosya, 'utf8')).trim());
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try { process.kill(pid, 0); return true; } catch { return false; }
  } catch { return false; }
}

async function izleyiciGaranti() {
  if (await izleyiciCalisiyor()) return true;
  try {
    await mkdir(veriKlasor, { recursive: true });
    const betik = join(kok, 'pencere.ps1');
    const cocuk = spawn('powershell.exe', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden',
      '-File', betik, '-Komut', 'izle', '-Kok', kok
    ], { cwd: kok, stdio: 'ignore', windowsHide: true });
    cocuk.unref();
    return true;
  } catch (e) {
    await gunluk('Pencere izleyicisi başlatılamadı: ' + (e && e.message));
    return false;
  }
}

async function pencereBulunduMu(bekleMs) {
  const bitis = Date.now() + bekleMs;
  while (true) {
    if (await izleyiciCalisiyor()) {
      try {
        const d = JSON.parse(await readFile(pencereDurumDosya, 'utf8'));
        if (d && d.bulundu === true) return true;
      } catch {}
    }
    if (Date.now() >= bitis) return false;
    await new Promise((r) => setTimeout(r, 120));
  }
}

async function pencereDenetle(govde) {
  const taraf = govde && govde.taraf === 'sag' ? 'sag' : 'sol';
  const gizli = Boolean(govde && govde.gizli);
  const genislik = Math.min(900, Math.max(300, Number(govde && govde.genislik) || 440));
  const lip = Math.min(12, Math.max(2, Number(govde && govde.lip) || 4));
  const ustSayi = Number(govde && govde.ust);
  const yanSayi = Number(govde && govde.yan);
  const ust = Number.isFinite(ustSayi) ? Math.min(200, Math.max(0, Math.round(ustSayi))) : 33;
  const yan = Number.isFinite(yanSayi) ? Math.min(40, Math.max(0, Math.round(yanSayi))) : 0;
  const saydamSayi = Number(govde && govde.saydamlik);
  const saydamlik = Number.isFinite(saydamSayi) ? Math.min(255, Math.max(150, Math.round(saydamSayi))) : 235;
  try {
    await mkdir(veriKlasor, { recursive: true });
    await writeFile(pencereKomutDosya, JSON.stringify({ taraf, gizli, genislik, lip, ust, yan, saydamlik, zaman: Date.now() }), 'utf8');
  } catch (e) {
    await gunluk('Pencere komutu yazılamadı: ' + (e && e.message));
    return { kod: 500, govde: { tamam: false, bulundu: false, hata: 'Pencere denetlenemedi.' } };
  }
  const izleyici = await izleyiciGaranti();
  if (!izleyici) return { kod: 500, govde: { tamam: false, bulundu: false, hata: 'Pencere izleyicisi başlatılamadı.' } };
  const bulundu = await pencereBulunduMu(6000);
  return { kod: 200, govde: { tamam: bulundu, bulundu, izleyici: true } };
}

async function pencereKapat() {
  try {
    let mevcut = {};
    try { mevcut = JSON.parse(await readFile(pencereKomutDosya, 'utf8')); } catch {}
    await mkdir(veriKlasor, { recursive: true });
    await writeFile(pencereKomutDosya, JSON.stringify({ ...(mevcut && typeof mevcut === 'object' ? mevcut : {}), kapat: true, zaman: Date.now() }), 'utf8');
    await izleyiciGaranti();
    return { kod: 200, govde: { tamam: true } };
  } catch (e) {
    await gunluk('Pencere kapatılamadı: ' + (e && e.message));
    return { kod: 500, govde: { tamam: false } };
  }
}

const sunucu = createServer(async (req, res) => {
  try {
    let urlYolu;
    try { urlYolu = decodeURIComponent((req.url || '/').split('?')[0]); }
    catch { return jsonYaz(res, 400, { hata: 'Geçersiz adres' }); }

    if (urlYolu === '/api/ayarlar' && req.method === 'GET') {
      return jsonYaz(res, 200, { ...disAyarlar(await ayarlariOku()), ogrenme: ogrenmeOzet(await ogrenmeOku()) });
    }

    if (urlYolu === '/api/ayarlar' && req.method === 'POST') {
      const ham = await govdeOku(req, 1024 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { hata: 'Geçersiz JSON' }); }
      const ayarlar = await ayarlariOku();
      if (govde.apiKeySil === true) ayarlar.apiKey = '';
      else if (typeof govde.apiKey === 'string' && govde.apiKey.trim()) ayarlar.apiKey = govde.apiKey.trim();
      if (typeof govde.model === 'string' && govde.model.trim()) ayarlar.model = govde.model.trim().slice(0, 80);
      if (typeof govde.baseUrl === 'string' && govde.baseUrl.trim()) ayarlar.baseUrl = govde.baseUrl.trim().slice(0, 200);
      if (Array.isArray(govde.kisiler)) ayarlar.kisiler = sozdizimi(govde.kisiler);
      if (Array.isArray(govde.firmalar)) ayarlar.firmalar = sozdizimi(govde.firmalar);
      if (Array.isArray(govde.terimler)) ayarlar.terimler = sozdizimi(govde.terimler);
      if (govde.gruplar !== undefined) ayarlar.gruplar = gruplariTemizle(govde.gruplar);
      await ayarlariYaz(ayarlar);
      return jsonYaz(res, 200, { ...disAyarlar(ayarlar), ogrenme: ogrenmeOzet(await ogrenmeOku()) });
    }

    if (urlYolu === '/api/analiz' && req.method === 'POST') {
      const ham = await govdeOku(req);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { kod: 'GECERSIZ', hata: 'Geçersiz JSON' }); }
      const sonuc = await analizEt(govde);
      return jsonYaz(res, sonuc.kod, sonuc.govde);
    }

    if (urlYolu === '/api/ogren' && req.method === 'POST') {
      const ham = await govdeOku(req, 256 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { hata: 'Geçersiz JSON' }); }
      try {
        const ogr = await ogrenmeGuncelle(govde);
        return jsonYaz(res, 200, { tamam: true, ogrenme: ogrenmeOzet(ogr) });
      } catch (e) {
        await gunluk('Öğrenme yazılamadı: ' + (e && e.message));
        return jsonYaz(res, 500, { tamam: false, hata: 'Öğrenme kaydedilemedi.' });
      }
    }

    if (urlYolu === '/api/pencere' && req.method === 'POST') {
      const ham = await govdeOku(req, 64 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { hata: 'Geçersiz JSON' }); }
      const sonuc = await pencereDenetle(govde);
      return jsonYaz(res, sonuc.kod, sonuc.govde);
    }

    if (urlYolu === '/api/kapat' && req.method === 'POST') {
      const sonuc = await pencereKapat();
      return jsonYaz(res, sonuc.kod, sonuc.govde);
    }

    if (urlYolu === '/api/gorevler' && req.method === 'GET') {
      return jsonYaz(res, 200, { tamam: true, ...(await gorevleriOku()) });
    }

    if (urlYolu === '/api/gorevler' && req.method === 'POST') {
      const ham = await govdeOku(req, 4 * 1024 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { tamam: false, hata: 'Geçersiz JSON' }); }
      try {
        const sonuc = await gorevleriYaz(govde);
        return jsonYaz(res, sonuc.kod, sonuc.govde);
      } catch (e) {
        await gunluk('Görevler yazılamadı: ' + (e && e.message));
        return jsonYaz(res, 500, { tamam: false, hata: 'Görevler kaydedilemedi.' });
      }
    }

    if (urlYolu === '/api/hatirlatmalar' && req.method === 'GET') {
      return jsonYaz(res, 200, { tamam: true, ...(await hatirlatmalariOku()) });
    }

    if (urlYolu === '/api/hatirlatmalar' && req.method === 'POST') {
      const ham = await govdeOku(req, 1024 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { tamam: false, hata: 'Geçersiz JSON' }); }
      try {
        const sonuc = await hatirlatmalariYaz(govde);
        return jsonYaz(res, sonuc.kod, sonuc.govde);
      } catch (e) {
        await gunluk('Hatırlatmalar yazılamadı: ' + (e && e.message));
        return jsonYaz(res, 500, { tamam: false, hata: 'Hatırlatmalar kaydedilemedi.' });
      }
    }

    if (urlYolu === '/api/guncelleme' && req.method === 'GET') {
      const zorla = /[?&]zorla=1/.test(req.url || '');
      return jsonYaz(res, 200, await guncellemeBilgi(zorla));
    }

    if (urlYolu === '/api/guncelleme' && req.method === 'POST') {
      try {
        const bilgi = await guncellemeKontrol(true);
        if (!bilgi.var) {
          return jsonYaz(res, 200, { tamam: false, guncel: true, mevcut: SURUM, yeni: bilgi.yeni, hata: bilgi.hata || 'Uygulama zaten güncel.' });
        }
        await mkdir(veriKlasor, { recursive: true });
        await writeFile(guncellemeIstekDosya, JSON.stringify({ zaman: Date.now(), mevcut: SURUM, hedef: bilgi.yeni }), 'utf8');
        await gunluk(`Güncelleme başlatıldı: ${SURUM} -> ${bilgi.yeni}`);
        const cocuk = spawn('powershell.exe', [
          '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden',
          '-File', join(kok, 'guncelle.ps1'), '-Kok', kok
        ], { cwd: kok, stdio: 'ignore', windowsHide: true, detached: true });
        cocuk.unref();
        return jsonYaz(res, 200, { tamam: true, basladi: true, mevcut: SURUM, yeni: bilgi.yeni });
      } catch (e) {
        await gunluk('Güncelleme başlatılamadı: ' + (e && e.message));
        return jsonYaz(res, 500, { tamam: false, hata: 'Güncelleme başlatılamadı.' });
      }
    }

    if (urlYolu === '/api/devir' && req.method === 'GET') {
      return jsonYaz(res, 200, { tamam: true, liste: await devirleriOku() });
    }

    if (urlYolu === '/api/devir' && req.method === 'POST') {
      const ham = await govdeOku(req, 256 * 1024);
      let govde;
      try { govde = JSON.parse(ham || '{}'); } catch { return jsonYaz(res, 400, { tamam: false, hata: 'Geçersiz JSON' }); }
      try {
        const sonuc = await devirKaydet(govde);
        return jsonYaz(res, sonuc.kod, sonuc.govde);
      } catch (e) {
        await gunluk('Gün devri yazılamadı: ' + (e && e.message));
        return jsonYaz(res, 500, { tamam: false, hata: 'Gün devri kaydedilemedi.' });
      }
    }

    if (urlYolu.startsWith('/api/')) {
      return jsonYaz(res, 404, { hata: 'Bulunamadı' });
    }

    const goreli = urlYolu === '/' ? '/index.html' : urlYolu;
    const dosya = normalize(join(kok, goreli));
    if (!dosya.startsWith(kok) || goreli === '/veri' || goreli.startsWith('/veri/') || goreli.startsWith('/tests') || goreli.startsWith('/.')) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    if (!existsSync(dosya)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bulunamadı'); return; }
    const veri = await readFile(dosya);
    res.writeHead(200, {
      'Content-Type': tipler[extname(dosya).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(veri);
  } catch (e) {
    if (e && e.kod === 413) { res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ kod: 'BUYUK', hata: 'Kayıt çok büyük (en fazla 30 MB).' })); return; }
    await gunluk('Sunucu hatası: ' + (e && e.stack ? e.stack : e));
    if (!res.headersSent) jsonYaz(res, 500, { hata: 'Sunucu hatası' });
  }
});

sunucu.on('error', async (e) => {
  await gunluk('Sunucu başlatılamadı: ' + (e && e.message));
  process.exit(1);
});

sunucu.listen(port, '127.0.0.1', () => {
  console.log(`Sultanın Ajandası: http://127.0.0.1:${port}`);
  /* Açılıştan 4 saniye sonra ve 3 saatte bir güncelleme denetlenir. */
  setTimeout(() => { guncellemeKontrol(true).catch(() => {}); }, 4000);
  setInterval(() => { guncellemeKontrol(true).catch(() => {}); }, 3 * 60 * 60 * 1000);
});
