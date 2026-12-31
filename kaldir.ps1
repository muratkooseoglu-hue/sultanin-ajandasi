# Sultanin Ajandasi - kaldirma: uygulamayi kapatir, kisayollari siler ve istenirse
# kurulum klasorunu (veriler dahil) kaldirir.
param(
  [string]$Hedef = (Join-Path $env:LOCALAPPDATA 'SultaninAjandasi'),
  [switch]$Sessiz
)
$ErrorActionPreference = 'SilentlyContinue'
if (-not $Sessiz) {
  Write-Host ''
  Write-Host '  Sultanin Ajandasi kaldirilacak.'
  Write-Host ('  Klasor: ' + $Hedef)
  Write-Host ''
}

# Uygulamayi kapat: panel, izleyici ve sunucu.
try {
  $profil = Join-Path $Hedef 'veri\profil'
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$profil*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine -like '*pencere.ps1*' -and $_.CommandLine -like "*$Hedef*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
} catch {}
try {
  $port = if ($env:SULTAN_PORT) { [int]$env:SULTAN_PORT } else { 5280 }
  $baglanti = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($baglanti) {
    $baglanti | Select-Object -ExpandProperty OwningProcess -Unique |
      ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
  }
} catch {}

# Kisayollari sil.
try {
  $ad = 'Sultanin Ajandasi.lnk'
  foreach ($yer in @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'))) {
    $k = Join-Path $yer $ad
    if (Test-Path -LiteralPath $k) { Remove-Item -LiteralPath $k -Force -ErrorAction SilentlyContinue }
  }
} catch {}

$klasorSil = $false
if ($Sessiz) {
  $klasorSil = $true
} else {
  $cevap = Read-Host 'Kurulum klasoru ve icindeki gorevler/ayarlar da silinsin mi? (E/H)'
  if ($cevap -match '^[Ee]') { $klasorSil = $true }
}

if ($klasorSil) {
  if (Test-Path -LiteralPath $Hedef) {
    try {
      Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c', ('ping -n 3 127.0.0.1 >nul & rmdir /s /q "' + $Hedef + '"')) -WindowStyle Hidden
    } catch {}
    Write-Host 'Klasor birkac saniye icinde silinecek.'
  } else {
    Write-Host 'Klasor zaten yok.'
  }
} else {
  Write-Host 'Klasor korundu. Kisayollar kaldirildi, uygulama kapatildi.'
}
if (-not $Sessiz) { Read-Host 'Kapatmak icin Enter' }
exit 0
