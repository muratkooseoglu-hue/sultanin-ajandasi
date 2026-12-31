/* Sultanın Ajandası — yerel sunucuyu (5280 portu) kapatır. */
import { portBul, dinleyenPidler } from './arac.mjs';

const port = portBul();
const pidler = dinleyenPidler(port);
if (!pidler.length) {
  console.log('Çalışan sunucu yok.');
  process.exit(0);
}
for (const pid of pidler) { try { process.kill(pid); } catch {} }
console.log('Sunucu kapatıldı. Pencereyi kapatmak için uygulama penceresinin X düğmesini kullan.');
