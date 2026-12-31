# Sultanin Ajandasi - kurulum: uygulamayi bu bilgisayara kurar, masaustu ve baslat menusu
# kisayollarini olusturur, istenirse hemen baslatir. Veri klasoru varsa korunur.
param(
  [string]$Hedef = (Join-Path $env:LOCALAPPDATA 'SultaninAjandasi'),
  [switch]$Baslatma,
  [switch]$KisayolYok,
  [switch]$Sessiz
)
$ErrorActionPreference = 'Stop'
$Kaynak = $PSScriptRoot
$surum = '0.0.0'
try { $surum = (Get-Content -LiteralPath (Join-Path $Kaynak 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version } catch {}

if (-not $Sessiz) {
  Write-Host ''
  Write-Host '  Sultanin Ajandasi kurulumu'
  Write-Host '  ----------------------------'
  Write-Host ''
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Host 'Node.js bulunamadi. Uygulama icin Node.js gerekir (ucretsiz).'
  if (-not $Sessiz) {
    try { Start-Process 'https://nodejs.org/tr/download' } catch {}
    Read-Host 'Node.js kurduktan sonra bu pencereyi kapatip Kur.cmd dosyasina tekrar cift tikla. Kapatmak icin Enter'
  }
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $Kaynak 'server.mjs')) -or -not (Test-Path -LiteralPath (Join-Path $Kaynak 'index.html'))) {
  Write-Host 'Kurulum dosyalari eksik. Once GitHub sayfasindan indirdigin zip dosyasini bir klasore cikar, sonra Kur.cmd dosyasina cift tikla.'
  if (-not $Sessiz) { Read-Host 'Kapatmak icin Enter' }
  exit 1
}

$ayni = ([IO.Path]::GetFullPath($Kaynak).TrimEnd('\') -ieq [IO.Path]::GetFullPath($Hedef).TrimEnd('\'))
if (-not $ayni) {
  # Eski kurulum calisiyorsa kapat.
  try {
    $profil = Join-Path $Hedef 'veri\profil'
    Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine -like "*$profil*" } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine -like '*pencere.ps1*' -and $_.CommandLine -like "*$Hedef*" } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  } catch {}
  try {
    $port = if ($env:SULTAN_PORT) { [int]$env:SULTAN_PORT } else { 5280 }
    $baglanti = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($baglanti) { $baglanti | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } }
  } catch {}
  Start-Sleep -Milliseconds 500
  New-Item -ItemType Directory -Force -Path $Hedef | Out-Null
  $haric = @('veri', '.git', '.github', 'tests', 'node_modules')
  Get-ChildItem -LiteralPath $Kaynak -Force | ForEach-Object {
    if ($haric -contains $_.Name) { return }
    if ($_.PSIsContainer) {
      Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Hedef $_.Name) -Recurse -Force
    } else {
      Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Hedef $_.Name) -Force
    }
  }
  if (-not $Sessiz) { Write-Host ('Uygulama kuruldu: ' + $Hedef) }
} else {
  if (-not $Sessiz) { Write-Host ('Uygulama zaten bu klasorde: ' + $Hedef) }
}

if (-not $KisayolYok) {
  try {
    $ws = New-Object -ComObject WScript.Shell
    $kisayolAdi = 'Sultanin Ajandasi.lnk'
    $yerler = @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'))
    $edgeIcon = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'
    if (-not (Test-Path -LiteralPath $edgeIcon)) { $edgeIcon = Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe' }
    foreach ($yer in $yerler) {
      try {
        if (-not (Test-Path -LiteralPath $yer)) { continue }
        $lnk = $ws.CreateShortcut((Join-Path $yer $kisayolAdi))
        $lnk.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
        $lnk.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $Hedef 'baslat.ps1') + '"'
        $lnk.WorkingDirectory = $Hedef
        $lnk.WindowStyle = 7
        $lnk.Description = 'Sultanin Ajandasi'
        if (Test-Path -LiteralPath $edgeIcon) { $lnk.IconLocation = ($edgeIcon + ',0') } else { $lnk.IconLocation = ($env:SystemRoot + '\System32\shell32.dll,13') }
        $lnk.Save()
      } catch {}
    }
    if (-not $Sessiz) { Write-Host 'Masaustu ve baslat menusu kisayollari olusturuldu.' }
  } catch { if (-not $Sessiz) { Write-Host 'Kisayol olusturulamadi; Baslat.cmd dosyasindan baslatabilirsin.' } }
}

if ($Baslatma) {
  try { Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', (Join-Path $Hedef 'baslat.ps1')) -WorkingDirectory $Hedef -WindowStyle Hidden } catch {}
  if (-not $Sessiz) { Write-Host 'Uygulama baslatildi. Pencere ekranin sol kenarinda ince bir cizgi olarak bekler; fareyle kenara git.' }
} else {
  if (-not $Sessiz) { Write-Host 'Baslatmak icin masaustundeki "Sultanin Ajandasi" kisayoluna cift tikla.' }
}
if (-not $Sessiz) {
  Write-Host ('Surum: ' + $surum)
  Read-Host 'Kapatmak icin Enter'
}
exit 0
