/* Sultanın Ajandası — başlatma, kurulum ve kaldırma betiklerinin ortak yardımcıları. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function portBul() {
  return Number(process.env.SULTAN_PORT || 5280);
}

export function bekle(ms) {
  return new Promise((cozum) => setTimeout(cozum, ms));
}

export async function sunucuAcik(port) {
  try {
    const y = await fetch(`http://127.0.0.1:${port}/api/ayarlar`, { signal: AbortSignal.timeout(800) });
    return y.ok;
  } catch { return false; }
}

export async function pencereKapat(port) {
  try {
    await fetch(`http://127.0.0.1:${port}/api/kapat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      signal: AbortSignal.timeout(2500)
    });
    return true;
  } catch { return false; }
}

export function izleyiciDurdur(kok) {
  try {
    const pid = Number(readFileSync(join(kok, 'veri', 'pencere.pid'), 'utf8').trim());
    if (Number.isInteger(pid) && pid > 0) process.kill(pid);
  } catch {}
}

export function dinleyenPidler(port) {
  const pidler = [];
  try {
    const cikti = execFileSync('netstat', ['-ano', '-p', 'TCP'], { encoding: 'utf8', timeout: 4000, windowsHide: true });
    for (const satir of cikti.split(/\r?\n/)) {
      const m = satir.trim().match(/^TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)$/i);
      if (!m || Number(m[1]) !== port) continue;
      const pid = Number(m[2]);
      if (pid > 0 && !pidler.includes(pid)) pidler.push(pid);
    }
  } catch {}
  return pidler;
}

export function sunucuDurdur(port) {
  let sayi = 0;
  for (const pid of dinleyenPidler(port)) {
    try { process.kill(pid); sayi++; } catch {}
  }
  return sayi;
}

function degiskenleriAc(yol) {
  return String(yol || '').replace(/%([^%]+)%/g, (t, ad) => process.env[ad] || t);
}

export function masaustuKlasor() {
  try {
    const cikti = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Desktop'], { encoding: 'utf8', timeout: 4000, windowsHide: true });
    const m = cikti.match(/Desktop\s+REG_[A-Z_]+\s+(.+)/i);
    if (m) {
      const yol = degiskenleriAc(m[1].trim());
      if (existsSync(yol)) return yol;
    }
  } catch {}
  const yedek = join(process.env.USERPROFILE || '', 'Desktop');
  return existsSync(yedek) ? yedek : '';
}

export function baslatMenuKlasor() {
  const yol = join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  return existsSync(yol) ? yol : '';
}

export function kisayolYerleri() {
  return [masaustuKlasor(), baslatMenuKlasor()].filter(Boolean);
}

export function simgeYolu() {
  const adaylar = [
    join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    join(process.env.SystemRoot || 'C:\\Windows', 'System32\\shell32.dll')
  ];
  for (const a of adaylar) if (existsSync(a)) return a;
  return join(process.env.SystemRoot || 'C:\\Windows', 'System32\\shell32.dll');
}
