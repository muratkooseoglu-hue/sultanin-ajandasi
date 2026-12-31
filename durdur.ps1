# Sultanın Ajandası — yerel sunucuyu (5280 portu) kapatır.
$port = if ($env:SULTAN_PORT) { [int]$env:SULTAN_PORT } else { 5280 }
$baglanti = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if (-not $baglanti) {
  Write-Host "Calisan sunucu yok."
  exit 0
}
$baglanti | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
  Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
}
Write-Host "Sunucu kapatildi. Pencereyi kapatmak icin uygulama penceresinin X dugmesini kullan."
