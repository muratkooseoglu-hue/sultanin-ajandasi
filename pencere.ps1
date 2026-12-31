# Sultanin Ajandasi - pencere denetleyicisi (arka planda calisir).
# Uygulama penceresini cercevesiz, gorev cubugunda gorunmeyen bir kenar cekmecesine cevirir.
# veri\pencere.json icindeki istege gore pencereyi ekran kenarindan kaydirarak acar/kapatir.
param(
  [string]$Komut = 'izle',
  [string]$Kok = $PSScriptRoot,
  [string]$Taraf = 'sol',
  [int]$Genislik = 440,
  [int]$Gizli = 1,
  [int]$Lip = 4,
  [int]$Ust = 33,
  [int]$Yan = 0,
  [int]$AcSure = 230,
  [int]$KapaSure = 190,
  [int]$Saydamlik = 242
)
$ErrorActionPreference = 'SilentlyContinue'

# Tek kopya: ikinci bir izleyici baslatilirsa hemen cikar.
$olustu = $false
$mutex = New-Object System.Threading.Mutex($true, 'SultanAjandasiPencere', [ref]$olustu)
if (-not $olustu) { exit 0 }

Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PencereWin {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool bRedraw);
  [DllImport("user32.dll")] public static extern bool SetLayeredWindowAttributes(IntPtr hWnd, uint crKey, byte bAlpha, uint dwFlags);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateRectRgn(int nLeftRect, int nTopRect, int nRightRect, int nBottomRect);
  [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int val, int size);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$veriKlasor = Join-Path $Kok 'veri'
$komutDosya = Join-Path $veriKlasor 'pencere.json'
$durumDosya = Join-Path $veriKlasor 'pencere-durum.json'
$pidDosya = Join-Path $veriKlasor 'pencere.pid'
$gunlukDosya = Join-Path $veriKlasor 'pencere.log'
try { New-Item -ItemType Directory -Force -Path $veriKlasor | Out-Null } catch {}
try { Set-Content -Path $pidDosya -Value $PID -Encoding ASCII -Force } catch {}

$USTTE = [IntPtr](-1)
$taraf = if ($Taraf -eq 'sag') { 'sag' } else { 'sol' }
$gizli = ($Gizli -eq 1)
$genislik = [Math]::Max(300, [Math]::Min(900, $Genislik))
$lip = [Math]::Max(2, [Math]::Min(12, $Lip))
$ust = [Math]::Max(0, [Math]::Min(200, $Ust))
$yan = [Math]::Max(0, [Math]::Min(40, $Yan))
$kapat = $false
$saydamlik = [Math]::Max(180, [Math]::Min(255, $Saydamlik))

$h = [IntPtr]::Zero
$acik = $false
$baslangic = $true
$yeniKomut = $false
$cmdZaman = [datetime]::MinValue
$stilZaman = [datetime]::MinValue
$aramaZaman = [datetime]::MinValue
$bolgeImza = ''
$yokSayac = [System.Diagnostics.Stopwatch]::StartNew()

function Gunluk([string]$yazi) {
  try {
    $satir = '[' + (Get-Date).ToString('HH:mm:ss') + '] ' + $yazi
    Add-Content -Path $gunlukDosya -Value $satir -Encoding UTF8
  } catch {}
}

function DurumYaz([bool]$bulundu) {
  try {
    $j = @{
      bulundu = $bulundu
      taraf = $script:taraf
      acik = $script:acik
      zaman = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    } | ConvertTo-Json -Compress
    [System.IO.File]::WriteAllText($durumDosya, $j, (New-Object System.Text.UTF8Encoding($false)))
  } catch {}
}

function PencereBul {
  $p = Get-Process msedge -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -like '*Ajandas*' -and
    $_.MainWindowTitle -notlike '*Edge*' -and $_.MainWindowTitle -notlike '*Chrome*'
  } | Select-Object -First 1
  if (-not $p) {
    $p = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object {
      $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -like '*Ajandas*' -and
      $_.MainWindowTitle -notlike '*Edge*' -and $_.MainWindowTitle -notlike '*Chrome*'
    } | Select-Object -First 1
  }
  if ($p) { return $p.MainWindowHandle }
  return [IntPtr]::Zero
}

# Baslik cubugunu ve pencere kenarligini kaldirir; pencereyi gorev cubugundan ve Alt+Tab'dan gizler.
# Pencereye katmanli saydamlik (WS_EX_LAYERED) ekler. Uygulama acikken 242 (hafif saydam) gonderir; yazilar okunakli kalir.
# Gizliyken ince kenar izi icin daha dusuk alfa kullanilabilir.
function CerceveKaldir([IntPtr]$hwnd) {
  $degisti = $false
  $st = [PencereWin]::GetWindowLongPtr($hwnd, -16).ToInt64()
  if (($st -band [int64]0x00C00000) -ne 0 -or ($st -band [int64]0x00040000) -ne 0 -or ($st -band [int64]0x80000000) -eq 0) {
    $sil = [int64]0x00C00000 -bor [int64]0x00040000 -bor [int64]0x00020000 -bor [int64]0x00010000 -bor [int64]0x00080000 -bor [int64]0x00800000 -bor [int64]0x00400000
    $yeni = ($st -band (-bnot $sil)) -bor [int64]0x80000000
    [PencereWin]::SetWindowLongPtr($hwnd, -16, [IntPtr]$yeni) | Out-Null
    $degisti = $true
  }
  $ex = [PencereWin]::GetWindowLongPtr($hwnd, -20).ToInt64()
  if (($ex -band [int64]0x00000080) -eq 0 -or ($ex -band [int64]0x00080000) -eq 0 -or ($ex -band [int64]0x00040000) -ne 0) {
    $yeniEx = ($ex -band (-bnot [int64]0x00040000)) -bor [int64]0x00000080 -bor [int64]0x00080000
    [PencereWin]::SetWindowLongPtr($hwnd, -20, [IntPtr]$yeniEx) | Out-Null
    $degisti = $true
  }
  [PencereWin]::SetLayeredWindowAttributes($hwnd, 0, [byte]$script:saydamlik, 2) | Out-Null
  if ($degisti) {
    $kose = 1
    [PencereWin]::DwmSetWindowAttribute($hwnd, 33, [ref]$kose, 4) | Out-Null
    [PencereWin]::SetWindowPos($hwnd, $USTTE, 0, 0, 0, 0, 0x0020 -bor 0x0010 -bor 0x0002 -bor 0x0001) | Out-Null
    $script:bolgeImza = ''
  }
  return $degisti
}

function KomutOku {
  try {
    if (-not (Test-Path -LiteralPath $komutDosya)) { return }
    $z = (Get-Item -LiteralPath $komutDosya).LastWriteTimeUtc
    if ($z -le $script:cmdZaman) { return }
    $script:cmdZaman = $z
    $j = Get-Content -Raw -LiteralPath $komutDosya | ConvertFrom-Json
    if (-not $j) { return }
  } catch { return }
  if ($j.kapat -eq $true) { $script:kapat = $true }
  $script:taraf = if ($j.taraf -eq 'sag') { 'sag' } else { 'sol' }
  $script:gizli = [bool]$j.gizli
  if ($null -ne $j.genislik) { $script:genislik = [Math]::Max(300, [Math]::Min(900, [int]$j.genislik)) }
  if ($null -ne $j.lip) { $script:lip = [Math]::Max(2, [Math]::Min(12, [int]$j.lip)) }
  if ($null -ne $j.ust) { $script:ust = [Math]::Max(0, [Math]::Min(200, [int]$j.ust)) }
  if ($null -ne $j.yan) { $script:yan = [Math]::Max(0, [Math]::Min(40, [int]$j.yan)) }
  if ($null -ne $j.saydamlik) { $script:saydamlik = [Math]::Max(150, [Math]::Min(255, [int]$j.saydamlik)) }
  $script:yeniKomut = $true
}

# Pencerenin sol ust kosesini, icerigin sol ust kosesi (icerikX, calisma alani ustu) olacak sekilde yerlestirir.
# Edge'nin gorunmez yan cercevesini ve baslik alanini pencere bolgesinden kirpar; ekranda yalniz sayfa gorunur.
function BolgeUygula {
  if ($script:h -eq [IntPtr]::Zero) { return }
  $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $imza = '' + $script:yan + ',' + $script:ust + ',' + $script:genislik + ',' + $wa.Height
  if ($imza -eq $script:bolgeImza) { return }
  $rgn = [PencereWin]::CreateRectRgn([int]$script:yan, [int]$script:ust, [int]($script:yan + $script:genislik), [int]($script:ust + $wa.Height))
  [PencereWin]::SetWindowRgn($script:h, $rgn, $true) | Out-Null
  $script:bolgeImza = $imza
}

function Konum([int]$icerikX) {
  if ($script:h -eq [IntPtr]::Zero) { return }
  $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $w = $script:genislik + (2 * $script:yan)
  $hgt = $wa.Height + $script:ust
  $wx = $icerikX - $script:yan
  $wy = $wa.Top - $script:ust
  [PencereWin]::SetWindowPos($script:h, $USTTE, $wx, $wy, $w, $hgt, 0x0010 -bor 0x0040) | Out-Null
  BolgeUygula
}

function AcikX($wa) {
  if ($script:taraf -eq 'sag') { return [int]($wa.Right - $script:genislik) }
  return [int]$wa.Left
}
function KapaliX($wa) {
  if ($script:taraf -eq 'sag') { return [int]($wa.Right - $script:lip) }
  return [int]($wa.Left - $script:genislik + $script:lip)
}

# Pencereyi mevcut yerinden hedefe yumusak adimlarla kaydirir. Yeni komut gelirse yarida keser.
function Kaydir([int]$hedefIcerikX, [int]$sure, [bool]$acilis) {
  $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $w = $script:genislik + (2 * $script:yan)
  $hgt = $wa.Height + $script:ust
  $wy = $wa.Top - $script:ust
  $hedefPencereX = $hedefIcerikX - $script:yan
  $r = New-Object PencereWin+RECT
  [PencereWin]::GetWindowRect($script:h, [ref]$r) | Out-Null
  $basPencereX = $r.Left
  if ([Math]::Abs($hedefPencereX - $basPencereX) -lt 1) {
    Konum $hedefIcerikX
    return $true
  }
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $bayrak = 0x0010 -bor 0x0001 -bor 0x0040
  while ($true) {
    KomutOku
    if ($script:kapat) { return $false }
    if ($acilis -and $script:gizli) { return $false }
    if (-not $acilis -and -not $script:gizli) { return $false }
    $t = [double]$sw.ElapsedMilliseconds / [Math]::Max(1, $sure)
    if ($t -ge 1) { break }
    if ($acilis) {
      $e = 1 - [Math]::Pow(1 - $t, 3)
    } else {
      $e = $t * $t
    }
    $x = [int][Math]::Round($basPencereX + ($hedefPencereX - $basPencereX) * $e)
    [PencereWin]::SetWindowPos($script:h, $USTTE, $x, $wy, $w, $hgt, $bayrak) | Out-Null
    [System.Threading.Thread]::Sleep(8)
  }
  Konum $hedefIcerikX
  return $true
}

Gunluk ('izleyici basladi pid=' + $PID)

while ($true) {
  if ($h -ne [IntPtr]::Zero -and -not [PencereWin]::IsWindow($h)) {
    $h = [IntPtr]::Zero
    DurumYaz $false
    Gunluk 'pencere kapandi'
  }

  if ($h -eq [IntPtr]::Zero) {
    if (((Get-Date) - $aramaZaman).TotalMilliseconds -ge 250) {
      $aramaZaman = Get-Date
      $bulunan = PencereBul
      if ($bulunan -ne [IntPtr]::Zero) {
        $h = $bulunan
        $yokSayac.Restart()
        if ([PencereWin]::IsIconic($h)) { [PencereWin]::ShowWindow($h, 9) | Out-Null }
        CerceveKaldir $h | Out-Null
        $baslangic = $true
        KomutOku
        $acik = -not $gizli
        $baslangic = $true
        $yeniKomut = $true
        DurumYaz $true
        Gunluk ('pencere bulundu h=' + $h.ToInt64())
      }
    }
    if ($h -eq [IntPtr]::Zero) {
      if ($yokSayac.ElapsedMilliseconds -gt 60000) { break }
      Start-Sleep -Milliseconds 100
      continue
    }
  }

  if ($kapat) {
    if ($h -ne [IntPtr]::Zero) {
      [PencereWin]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
    }
    break
  }

  KomutOku

  if (((Get-Date) - $stilZaman).TotalMilliseconds -ge 600) {
    $stilZaman = Get-Date
    if (CerceveKaldir $h) { $bolgeImza = '' }
    BolgeUygula
  }

  if ($yeniKomut -or $baslangic) {
    $yeniKomut = $false
    CerceveKaldir $h | Out-Null
    $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    if ($gizli) {
      if ($acik) {
        Gunluk 'kapaniyor'
        $tamam = Kaydir (KapaliX $wa) $KapaSure $false
        $acik = $false
        if (-not $tamam) { $yeniKomut = $true }
      } else {
        Konum (KapaliX $wa)
      }
    } else {
      if (-not $acik) {
        Gunluk 'aciliyor'
        $tamam = Kaydir (AcikX $wa) $AcSure $true
        $acik = $true
        if (-not $tamam) { $yeniKomut = $true }
      } else {
        Konum (AcikX $wa)
      }
    }
    $baslangic = $false
    DurumYaz $true
    if ($kapat) { continue }
  }

  Start-Sleep -Milliseconds 18
}

DurumYaz $false
try { Remove-Item -LiteralPath $pidDosya -Force } catch {}
Gunluk 'izleyici durdu'
