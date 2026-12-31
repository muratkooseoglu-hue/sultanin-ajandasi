# Sultanin Ajandasi - guncelleme: GitHub'dan yeni surumu indirir, verileri koruyarak
# kurar ve uygulamayi yeniden baslatir. Elle: Guncelle.cmd ya da sunucu /api/guncelleme.
param(
  [string]$Kok = $PSScriptRoot,
  [string]$KaynakZip = '',
  [string]$Kullanici = $(if ($env:SULTAN_GITHUB_KULLANICI) { $env:SULTAN_GITHUB_KULLANICI } else { 'muratkooseoglu-hue' }),
  [string]$Repo = $(if ($env:SULTAN_GITHUB_REPO) { $env:SULTAN_GITHUB_REPO } else { 'sultanin-ajandasi' }),
  [string]$Dal = $(if ($env:SULTAN_GITHUB_DAL) { $env:SULTAN_GITHUB_DAL } else { 'main' }),
  [string]$PaketAdresi = $env:SULTAN_GUNCELLEME_ZIP_ADRESI,
  [switch]$SadeceKopyala,
  [switch]$Zorla,
  [int]$Port = $(if ($env:SULTAN_PORT) { [int]$env:SULTAN_PORT } else { 5280 })
)
$ErrorActionPreference = 'Stop'
$veriKlasor = Join-Path $Kok 'veri'
$gunlukDosya = Join-Path $veriKlasor 'guncelleme.log'
try { New-Item -ItemType Directory -Force -Path $veriKlasor | Out-Null } catch {}

function Yaz([string]$m) {
  $satir = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m
  try { Add-Content -Path $gunlukDosya -Value $satir -Encoding UTF8 } catch {}
  if (-not $SadeceKopyala) { Write-Host $m }
}
function SurumDegeri([string]$s) {
  if (-not $s) { return @() }
  return @((($s.Trim() -replace '[^0-9\.]', '') -split '\.') | Where-Object { $_ -ne '' } | ForEach-Object { [int]$_ })
}
function SurumKarsilastir([string]$a, [string]$b) {
  $pa = SurumDegeri $a; $pb = SurumDegeri $b
  $n = [Math]::Max($pa.Count, $pb.Count)
  for ($i = 0; $i -lt $n; $i++) {
    $x = if ($i -lt $pa.Count) { $pa[$i] } else { 0 }
    $y = if ($i -lt $pb.Count) { $pb[$i] } else { 0 }
    if ($x -lt $y) { return -1 }
    if ($x -gt $y) { return 1 }
  }
  return 0
}
function Temizle {
  try {
    if ($gecici -and (Test-Path -LiteralPath $gecici)) { Remove-Item -LiteralPath $gecici -Recurse -Force -ErrorAction SilentlyContinue }
  } catch {}
}
function JsonYaz([string]$yol, $nesne) {
  try { [IO.File]::WriteAllText($yol, ($nesne | ConvertTo-Json), (New-Object System.Text.UTF8Encoding($false))) } catch {}
}

# Ayni anda iki guncelleme calismasin.
$olustu = $false
$mutex = New-Object System.Threading.Mutex($true, 'SultanAjandasiGuncelleme', [ref]$olustu)
if (-not $olustu) { exit 0 }

$gecici = Join-Path $env:TEMP ('sultan-guncelle-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
$sonuc = 'hata'
try {
  $paketDosya = Join-Path $Kok 'package.json'
  try { $eskiSurum = (Get-Content -LiteralPath $paketDosya -Raw -Encoding UTF8 | ConvertFrom-Json).version } catch { $eskiSurum = '0.0.0' }
  Yaz "Guncelleme denetleniyor... Mevcut surum: $eskiSurum"
  New-Item -ItemType Directory -Force -Path $gecici | Out-Null
  $zip = $null
  if ($KaynakZip) {
    if (-not (Test-Path -LiteralPath $KaynakZip)) { throw "Kaynak zip bulunamadi: $KaynakZip" }
    $zip = $KaynakZip
  } else {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $zip = Join-Path $gecici 'guncelleme.zip'
    if ($PaketAdresi) { $adres = $PaketAdresi } else { $adres = "https://codeload.github.com/$Kullanici/$Repo/zip/refs/heads/$Dal" }
    Yaz "Indiriliyor: $adres"
    Invoke-WebRequest -Uri $adres -OutFile $zip -UseBasicParsing -TimeoutSec 90
  }
  $cikar = Join-Path $gecici 'cikar'
  Expand-Archive -LiteralPath $zip -DestinationPath $cikar -Force
  $kokDizin = Get-ChildItem -LiteralPath $cikar -Directory | Select-Object -First 1
  if (-not $kokDizin) { throw 'Zip icerigi bos.' }
  $kaynak = $kokDizin.FullName
  $yeniPaket = Join-Path $kaynak 'package.json'
  if (-not (Test-Path -LiteralPath $yeniPaket)) { throw 'Yeni surumde package.json yok.' }
  $yeniSurum = (Get-Content -LiteralPath $yeniPaket -Raw -Encoding UTF8 | ConvertFrom-Json).version
  if (-not $yeniSurum) { throw 'Yeni surum numarasi okunamadi.' }
  if (-not $Zorla -and (SurumKarsilastir $yeniSurum $eskiSurum) -le 0) {
    Yaz "Uygulama zaten guncel ($eskiSurum)."
    Temizle
    exit 0
  }
  foreach ($g in @('index.html', 'app.js', 'logic.js', 'server.mjs', 'package.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $kaynak $g))) { throw "Yeni surumde eksik dosya: $g" }
  }
  # Kullanici verilerini guvenceye al (API anahtari dahil, yalnizca bu bilgisayarda kalir).
  try {
    $yedek = Join-Path $veriKlasor ('yedek\guncelleme-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    New-Item -ItemType Directory -Force -Path $yedek | Out-Null
    foreach ($v in @('ayarlar.json', 'gorevler.json', 'hatirlatmalar.json', 'ogrenme.json', 'devirler.json')) {
      $k = Join-Path $veriKlasor $v
      if (Test-Path -LiteralPath $k) { Copy-Item -LiteralPath $k -Destination (Join-Path $yedek $v) -Force }
    }
  } catch { Yaz ('Veri yedegi alinamadi: ' + $_.Exception.Message) }
  # Kod dosyalarini kopyala; veri, .git, .github, tests ve node_modules haric.
  $haric = @('veri', '.git', '.github', 'tests', 'node_modules')
  Get-ChildItem -LiteralPath $kaynak -Force | ForEach-Object {
    if ($haric -contains $_.Name) { return }
    if ($_.PSIsContainer) {
      Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Kok $_.Name) -Recurse -Force
    } else {
      Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Kok $_.Name) -Force
    }
  }
  $durum = @{
    sonGuncelleme = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    onceki = $eskiSurum; yeni = $yeniSurum; basarili = $true; kok = $Kok
  } | ConvertTo-Json
  JsonYaz (Join-Path $veriKlasor 'guncelleme-durum.json') $durum
  Yaz "Guncellendi: $eskiSurum -> $yeniSurum"
  $sonuc = 'tamam'
} catch {
  $hata = $_.Exception.Message
  Yaz ('Guncelleme basarisiz: ' + $hata)
  JsonYaz (Join-Path $veriKlasor 'guncelleme-durum.json') @{
    sonGuncelleme = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); basarili = $false; hata = $hata
  }
}
Temizle
if ($sonuc -ne 'tamam') { exit 1 }
if ($SadeceKopyala) { exit 0 }

# Uygulamayi yeniden baslat: once eski sunucu, panel ve izleyici kapanir; sonra baslat.ps1 acilir.
Start-Sleep -Milliseconds 1200
try {
  $profil = Join-Path $veriKlasor 'profil'
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$profil*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like '*pencere.ps1*' -and $_.CommandLine -like "*$Kok*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
} catch {}
try {
  $baglanti = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if ($baglanti) {
    $baglanti | Select-Object -ExpandProperty OwningProcess -Unique |
      ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
  }
} catch {}
Start-Sleep -Milliseconds 700
try {
  Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', (Join-Path $Kok 'baslat.ps1')) -WorkingDirectory $Kok -WindowStyle Hidden
} catch { Yaz ('Yeniden baslatilamadi: ' + $_.Exception.Message) }
exit 0
