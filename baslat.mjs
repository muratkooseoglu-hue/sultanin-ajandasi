/* Sultanın Ajandası — başlat: yerel sunucuyu (gerekirse) açar, uygulamayı Edge uygulama penceresinde gösterir. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { portBul, bekle, sunucuAcik } from './arac.mjs';

const kok = resolve(dirname(fileURLToPath(import.meta.url)));
const port = portBul();
const adres = `http://127.0.0.1:${port}/`;

if (!(await sunucuAcik(port))) {
  spawn(process.execPath, ['server.mjs'], { cwd: kok, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  let acildi = false;
  for (let i = 0; i < 40; i++) {
    await bekle(300);
    if (await sunucuAcik(port)) { acildi = true; break; }
  }
  if (!acildi) {
    console.error('Sunucu başlatılamadı. veri/sunucu.log dosyasına bak.');
    process.exit(1);
  }
}

const adaylar = [
  join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
  join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
  join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
  join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe')
];
const tarayici = adaylar.find((p) => p && existsSync(p));

if (tarayici) {
  const profil = join(kok, 'veri', 'profil');
  mkdirSync(profil, { recursive: true });
  spawn(tarayici, [
    `--app=${adres}`, '--window-size=440,980', '--window-position=0,0',
    '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
    `--user-data-dir=${profil}`
  ], { cwd: kok, detached: true, stdio: 'ignore' }).unref();
} else {
  spawn('explorer.exe', [adres], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
}
