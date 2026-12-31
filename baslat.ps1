# Sultanın Ajandası — başlat: yerel sunucuyu (gerekirse) açar, uygulamayı Edge uygulama penceresinde gösterir.
$ErrorActionPreference = 'Stop'
$kok = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = if ($env:SULTAN_PORT) { [int]$env:SULTAN_PORT } else { 5280 }
$adres = "http://127.0.0.1:$port/"

function SunucuAcik {
  try {
    $r = Invoke-WebRequest -Uri ($adres + 'api/ayarlar') -UseBasicParsing -TimeoutSec 1
    return ($r.StatusCode -eq 200)
  } catch { return $false }
}

if (-not (SunucuAcik)) {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) {
    Write-Host "Node.js bulunamadi. https://nodejs.org adresinden kurup tekrar dene."
    Read-Host "Kapatmak icin Enter"
    exit 1
  }
  Start-Process -FilePath $node.Source -ArgumentList @("server.mjs") -WorkingDirectory $kok -WindowStyle Hidden
  $acildi = $false
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 300
    if (SunucuAcik) { $acildi = $true; break }
  }
  if (-not $acildi) {
    Write-Host "Sunucu baslatilamadi. veri\sunucu.log dosyasina bak."
    Read-Host "Kapatmak icin Enter"
    exit 1
  }
}

$adaylar = @(
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
)
$tarayici = $adaylar | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($tarayici) {
  $profil = Join-Path $kok "veri\profil"
  New-Item -ItemType Directory -Force -Path $profil | Out-Null
  Start-Process -FilePath $tarayici -ArgumentList @(
    "--app=$adres", "--window-size=440,980", "--window-position=0,0",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ('--user-data-dir="' + $profil + '"')
  )
} else {
  Start-Process $adres
}
