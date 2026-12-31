/* Sultanın Ajandası — kurulum: uygulamayı bu bilgisayara kurar, masaüstü ve başlat menüsü
   kısayollarını oluşturur, istenirse hemen başlatır. Veri klasörü varsa korunur. */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { portBul, bekle, pencereKapat, izleyiciDurdur, sunucuDurdur, kisayolYerleri, simgeYolu } from './arac.mjs';

const kaynak = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const hedefArg = args.indexOf('--hedef');
const hedef = resolve(hedefArg >= 0 && args[hedefArg + 1] ? args[hedefArg + 1] : join(process.env.LOCALAPPDATA || '', 'SultaninAjandasi'));
const baslatma = args.includes('--baslatma');
const kisayolYok = args.includes('--kisayol-yok');
const sessiz = args.includes('--sessiz');

let surum = '0.0.0';
try { surum = JSON.parse(readFileSync(join(kaynak, 'package.json'), 'utf8')).version || surum; } catch {}

function sor(soru) {
  return new Promise((cozum) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(soru, (c) => { rl.close(); cozum(c); });
  });
}

if (!sessiz) {
  console.log('');
  console.log('  Sultanın Ajandası kurulumu');
  console.log('  ----------------------------');
  console.log('');
}

if (!existsSync(join(kaynak, 'server.mjs')) || !existsSync(join(kaynak, 'index.html'))) {
  console.log('Kurulum dosyaları eksik. Önce GitHub sayfasından indirdiğin zip dosyasını bir klasöre çıkar, sonra Kur.cmd dosyasına çift tıkla.');
  if (!sessiz) await sor('Kapatmak için Enter');
  process.exit(1);
}

const ayni = kaynak.toLowerCase().replace(/[\\/]+$/, '') === hedef.toLowerCase().replace(/[\\/]+$/, '');
if (!ayni) {
  /* Eski kurulum çalışıyorsa kapat. */
  const port = portBul();
  await pencereKapat(port);
  await bekle(500);
  izleyiciDurdur(hedef);
  sunucuDurdur(port);
  await bekle(500);
  mkdirSync(hedef, { recursive: true });
  const haric = ['veri', '.git', '.github', 'tests', 'node_modules'];
  for (const ad of readdirSync(kaynak)) {
    if (haric.includes(ad)) continue;
    cpSync(join(kaynak, ad), join(hedef, ad), { recursive: true, force: true });
  }
  /* Eski sürümden kalan PowerShell betiklerini temizle. */
  for (const eski of ['baslat.ps1', 'durdur.ps1', 'kur.ps1', 'kaldir.ps1', 'guncelle.ps1', 'pencere.ps1', 'Guncelle.cmd']) {
    try { if (existsSync(join(hedef, eski))) unlinkSync(join(hedef, eski)); } catch {}
  }
  if (!sessiz) console.log('Uygulama kuruldu: ' + hedef);
} else if (!sessiz) {
  console.log('Uygulama zaten bu klasörde: ' + hedef);
}

if (!kisayolYok) {
  const kisayol = join(hedef, 'kisayol.exe');
  if (existsSync(kisayol)) {
    let oldu = 0;
    for (const yer of kisayolYerleri()) {
      const lnk = join(yer, 'Sultanin Ajandasi.lnk');
      const r = spawnSync(kisayol, [lnk, process.execPath, '"' + join(hedef, 'baslat.mjs') + '"', hedef, simgeYolu(), 'Sultanin Ajandasi'], { windowsHide: true });
      if (r.status === 0) oldu++;
    }
    if (!sessiz) console.log(oldu ? 'Masaüstü ve başlat menüsü kısayolları oluşturuldu.' : 'Kısayol oluşturulamadı; Baslat.cmd dosyasından başlatabilirsin.');
  } else if (!sessiz) {
    console.log('Kısayol oluşturulamadı; Baslat.cmd dosyasından başlatabilirsin.');
  }
}

if (baslatma) {
  try {
    spawn(process.execPath, [join(hedef, 'baslat.mjs')], { cwd: hedef, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  } catch {}
  if (!sessiz) console.log('Uygulama başlatıldı. Pencere ekranın sol kenarında ince bir çizgi olarak bekler; fareyle kenara git.');
} else if (!sessiz) {
  console.log('Başlatmak için masaüstündeki "Sultanin Ajandasi" kısayoluna çift tıkla.');
}

if (!sessiz) {
  console.log('Sürüm: ' + surum);
  await sor('Kapatmak için Enter');
}
process.exit(0);
