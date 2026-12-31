/* Sultanın Ajandası — kaldırma: uygulamayı kapatır, kısayolları siler ve istenirse
   kurulum klasörünü (veriler dahil) kaldırır. */
import { spawn } from 'node:child_process';
import { existsSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { portBul, bekle, pencereKapat, izleyiciDurdur, sunucuDurdur, kisayolYerleri } from './arac.mjs';

const args = process.argv.slice(2);
const hedefArg = args.indexOf('--hedef');
const hedef = resolve(hedefArg >= 0 && args[hedefArg + 1] ? args[hedefArg + 1] : join(process.env.LOCALAPPDATA || '', 'SultaninAjandasi'));
const sessiz = args.includes('--sessiz');

function sor(soru) {
  return new Promise((cozum) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(soru, (c) => { rl.close(); cozum(c); });
  });
}

if (!sessiz) {
  console.log('');
  console.log('  Sultanın Ajandası kaldırılacak.');
  console.log('  Klasör: ' + hedef);
  console.log('');
}

/* Uygulamayı kapat: panel, izleyici ve sunucu. */
const port = portBul();
await pencereKapat(port);
await bekle(600);
izleyiciDurdur(hedef);
sunucuDurdur(port);

/* Kısayolları sil. */
for (const yer of kisayolYerleri()) {
  const k = join(yer, 'Sultanin Ajandasi.lnk');
  try { if (existsSync(k)) unlinkSync(k); } catch {}
}

let klasorSil = false;
if (sessiz) {
  klasorSil = true;
} else {
  const cevap = await sor('Kurulum klasörü ve içindeki görevler/ayarlar da silinsin mi? (E/H) ');
  klasorSil = /^[Ee]/.test(cevap.trim());
}

if (klasorSil) {
  if (existsSync(hedef)) {
    try {
      spawn('cmd.exe', ['/c', 'ping -n 3 127.0.0.1 >nul & rmdir /s /q "' + hedef + '"'], { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true }).unref();
      console.log('Klasör birkaç saniye içinde silinecek.');
    } catch {}
  } else {
    console.log('Klasör zaten yok.');
  }
} else {
  console.log('Klasör korundu. Kısayollar kaldırıldı, uygulama kapatıldı.');
}
if (!sessiz) await sor('Kapatmak için Enter');
process.exit(0);
