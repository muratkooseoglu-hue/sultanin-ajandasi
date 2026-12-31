// Sultanin Ajandasi - pencere denetleyicisi (arka planda calisir).
// Uygulama penceresini cercevesiz, gorev cubugunda gorunmeyen bir kenar cekmecesine cevirir.
// veri\pencere.json icindeki istege gore pencereyi ekran kenarindan kaydirarak acar/kapatir.
// Derleme: csc.exe /nologo /target:winexe /out:pencere.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll pencere.cs
using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

static class Pencere
{
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool bRedraw);
  [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr hWnd, uint crKey, byte bAlpha, uint dwFlags);
  [DllImport("gdi32.dll")] static extern IntPtr CreateRectRgn(int nLeftRect, int nTopRect, int nRightRect, int nBottomRect);
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int val, int size);

  [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }

  static readonly IntPtr USTTE = new IntPtr(-1);
  static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
  static Mutex mutex;

  static string kok, komutDosya, durumDosya, pidDosya, gunlukDosya;
  static IntPtr h = IntPtr.Zero;
  static bool acik, baslangic = true, yeniKomut, kapat, gizli = true;
  static string taraf = "sol";
  static int genislik = 440, lip = 4, ust = 33, yan = 0, saydamlik = 242;
  static int acSure = 230, kapaSure = 190;
  static DateTime cmdZaman = DateTime.MinValue, stilZaman = DateTime.MinValue, aramaZaman = DateTime.MinValue;
  static string bolgeImza = "";
  static Stopwatch yokSayac = Stopwatch.StartNew();

  static void Gunluk(string yazi)
  {
    try { File.AppendAllText(gunlukDosya, "[" + DateTime.Now.ToString("HH:mm:ss") + "] " + yazi + "\r\n", Utf8); } catch { }
  }

  static void DurumYaz(bool bulundu)
  {
    try
    {
      long zaman = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds;
      string j = "{\"bulundu\":" + (bulundu ? "true" : "false")
        + ",\"taraf\":\"" + taraf + "\",\"acik\":" + (acik ? "true" : "false")
        + ",\"zaman\":" + zaman + "}";
      File.WriteAllText(durumDosya, j, Utf8);
    } catch { }
  }

  static string JsonDeger(string json, string ad)
  {
    Match m = Regex.Match(json, "\"" + ad + "\"\\s*:\\s*(\"[^\"]*\"|[^,}\\s]+)");
    return m.Success ? m.Groups[1].Value : null;
  }
  static int JsonSayi(string json, string ad, int varsayilan)
  {
    string v = JsonDeger(json, ad);
    int n;
    if (v != null && int.TryParse(v, NumberStyles.Integer, CultureInfo.InvariantCulture, out n)) return n;
    return varsayilan;
  }
  static bool JsonBool(string json, string ad)
  {
    string v = JsonDeger(json, ad);
    return v != null && v.Trim().ToLowerInvariant() == "true";
  }
  static string JsonMetin(string json, string ad)
  {
    string v = JsonDeger(json, ad);
    if (v == null) return null;
    if (v.Length >= 2 && v[0] == '"' && v[v.Length - 1] == '"') return v.Substring(1, v.Length - 2);
    return v;
  }

  static void KomutOku()
  {
    string metin;
    try
    {
      if (!File.Exists(komutDosya)) return;
      DateTime z = File.GetLastWriteTimeUtc(komutDosya);
      if (z <= cmdZaman) return;
      cmdZaman = z;
      metin = File.ReadAllText(komutDosya, Utf8);
      if (string.IsNullOrEmpty(metin)) return;
    }
    catch { return; }
    if (JsonBool(metin, "kapat")) kapat = true;
    string t = JsonMetin(metin, "taraf");
    taraf = (t == "sag") ? "sag" : "sol";
    gizli = JsonBool(metin, "gizli");
    if (JsonDeger(metin, "genislik") != null) genislik = Math.Max(300, Math.Min(900, JsonSayi(metin, "genislik", genislik)));
    if (JsonDeger(metin, "lip") != null) lip = Math.Max(2, Math.Min(12, JsonSayi(metin, "lip", lip)));
    if (JsonDeger(metin, "ust") != null) ust = Math.Max(0, Math.Min(200, JsonSayi(metin, "ust", ust)));
    if (JsonDeger(metin, "yan") != null) yan = Math.Max(0, Math.Min(40, JsonSayi(metin, "yan", yan)));
    if (JsonDeger(metin, "saydamlik") != null) saydamlik = Math.Max(150, Math.Min(255, JsonSayi(metin, "saydamlik", saydamlik)));
    yeniKomut = true;
  }

  static IntPtr PencereBul()
  {
    IntPtr p = Bul("msedge");
    if (p != IntPtr.Zero) return p;
    return Bul("chrome");
  }
  static IntPtr Bul(string surecAdi)
  {
    try
    {
      foreach (Process p in Process.GetProcessesByName(surecAdi))
      {
        try
        {
          if (p.MainWindowHandle == IntPtr.Zero) continue;
          string baslik = p.MainWindowTitle ?? "";
          if (baslik.IndexOf("Ajandas", StringComparison.OrdinalIgnoreCase) < 0) continue;
          if (baslik.IndexOf("Edge", StringComparison.OrdinalIgnoreCase) >= 0) continue;
          if (baslik.IndexOf("Chrome", StringComparison.OrdinalIgnoreCase) >= 0) continue;
          return p.MainWindowHandle;
        }
        catch { }
      }
    }
    catch { }
    return IntPtr.Zero;
  }

  // Baslik cubugunu ve pencere kenarligini kaldirir; pencereyi gorev cubugundan ve Alt+Tab'dan gizler.
  // Pencereye katmanli saydamlik (WS_EX_LAYERED) ekler. Uygulama acikken 242 (hafif saydam) gonderir; yazilar okunakli kalir.
  static bool CerceveKaldir(IntPtr hwnd)
  {
    bool degisti = false;
    long st = GetWindowLongPtr(hwnd, -16).ToInt64();
    if (((st & 0x00C00000L) != 0) || ((st & 0x00040000L) != 0) || ((st & 0x80000000L) == 0))
    {
      long sil = 0x00C00000L | 0x00040000L | 0x00020000L | 0x00010000L | 0x00080000L | 0x00800000L | 0x00400000L;
      long yeni = (st & ~sil) | 0x80000000L;
      SetWindowLongPtr(hwnd, -16, new IntPtr(yeni));
      degisti = true;
    }
    long ex = GetWindowLongPtr(hwnd, -20).ToInt64();
    if (((ex & 0x00000080L) == 0) || ((ex & 0x00080000L) == 0) || ((ex & 0x00040000L) != 0))
    {
      long yeniEx = (ex & ~0x00040000L) | 0x00000080L | 0x00080000L;
      SetWindowLongPtr(hwnd, -20, new IntPtr(yeniEx));
      degisti = true;
    }
    SetLayeredWindowAttributes(hwnd, 0, (byte)saydamlik, 2);
    if (degisti)
    {
      int kose = 1;
      DwmSetWindowAttribute(hwnd, 33, ref kose, 4);
      SetWindowPos(hwnd, USTTE, 0, 0, 0, 0, 0x0020 | 0x0010 | 0x0002 | 0x0001);
      bolgeImza = "";
    }
    return degisti;
  }

  // Pencerenin sol ust kosesini, icerigin sol ust kosesi (icerikX, calisma alani ustu) olacak sekilde yerlestirir.
  // Edge'nin gorunmez yan cercevesini ve baslik alanini pencere bolgesinden kirpar; ekranda yalniz sayfa gorunur.
  static void BolgeUygula()
  {
    if (h == IntPtr.Zero) return;
    Rectangle wa = Screen.PrimaryScreen.WorkingArea;
    string imza = yan + "," + ust + "," + genislik + "," + wa.Height;
    if (imza == bolgeImza) return;
    IntPtr rgn = CreateRectRgn(yan, ust, yan + genislik, ust + wa.Height);
    SetWindowRgn(h, rgn, true);
    bolgeImza = imza;
  }

  static void Konum(int icerikX)
  {
    if (h == IntPtr.Zero) return;
    Rectangle wa = Screen.PrimaryScreen.WorkingArea;
    int w = genislik + (2 * yan);
    int hgt = wa.Height + ust;
    int wx = icerikX - yan;
    int wy = wa.Top - ust;
    SetWindowPos(h, USTTE, wx, wy, w, hgt, 0x0010 | 0x0040);
    BolgeUygula();
  }

  static int AcikX(Rectangle wa)
  {
    if (taraf == "sag") return wa.Right - genislik;
    return wa.Left;
  }
  static int KapaliX(Rectangle wa)
  {
    if (taraf == "sag") return wa.Right - lip;
    return wa.Left - genislik + lip;
  }

  // Pencereyi mevcut yerinden hedefe yumusak adimlarla kaydirir. Yeni komut gelirse yarida keser.
  static bool Kaydir(int hedefIcerikX, int sure, bool acilis)
  {
    Rectangle wa = Screen.PrimaryScreen.WorkingArea;
    int w = genislik + (2 * yan);
    int hgt = wa.Height + ust;
    int wy = wa.Top - ust;
    int hedefPencereX = hedefIcerikX - yan;
    RECT r;
    GetWindowRect(h, out r);
    int basPencereX = r.Left;
    if (Math.Abs(hedefPencereX - basPencereX) < 1)
    {
      Konum(hedefIcerikX);
      return true;
    }
    Stopwatch sw = Stopwatch.StartNew();
    uint bayrak = 0x0010 | 0x0001 | 0x0040;
    while (true)
    {
      KomutOku();
      if (kapat) return false;
      if (acilis && gizli) return false;
      if (!acilis && !gizli) return false;
      double t = (double)sw.ElapsedMilliseconds / Math.Max(1, sure);
      if (t >= 1) break;
      double e = acilis ? 1 - Math.Pow(1 - t, 3) : t * t;
      int x = (int)Math.Round(basPencereX + (hedefPencereX - basPencereX) * e);
      SetWindowPos(h, USTTE, x, wy, w, hgt, bayrak);
      Thread.Sleep(8);
    }
    Konum(hedefIcerikX);
    return true;
  }

  static int Main(string[] args)
  {
    bool olustu;
    mutex = new Mutex(true, "SultanAjandasiPencere", out olustu);
    if (!olustu) return 0;

    kok = AppDomain.CurrentDomain.BaseDirectory;
    for (int i = 0; i < args.Length - 1; i++)
    {
      if (string.Equals(args[i], "-Kok", StringComparison.OrdinalIgnoreCase) && args[i + 1].Length > 0) kok = args[i + 1];
    }
    kok = Path.GetFullPath(kok);

    string veriKlasor = Path.Combine(kok, "veri");
    komutDosya = Path.Combine(veriKlasor, "pencere.json");
    durumDosya = Path.Combine(veriKlasor, "pencere-durum.json");
    pidDosya = Path.Combine(veriKlasor, "pencere.pid");
    gunlukDosya = Path.Combine(veriKlasor, "pencere.log");
    try { Directory.CreateDirectory(veriKlasor); } catch { }
    try { File.WriteAllText(pidDosya, Process.GetCurrentProcess().Id.ToString(), new UTF8Encoding(false)); } catch { }

    Gunluk("izleyici basladi pid=" + Process.GetCurrentProcess().Id);

    while (true)
    {
      if (h != IntPtr.Zero && !IsWindow(h))
      {
        h = IntPtr.Zero;
        DurumYaz(false);
        Gunluk("pencere kapandi");
      }

      if (h == IntPtr.Zero)
      {
        if ((DateTime.Now - aramaZaman).TotalMilliseconds >= 250)
        {
          aramaZaman = DateTime.Now;
          IntPtr bulunan = PencereBul();
          if (bulunan != IntPtr.Zero)
          {
            h = bulunan;
            yokSayac.Restart();
            if (IsIconic(h)) ShowWindow(h, 9);
            CerceveKaldir(h);
            baslangic = true;
            KomutOku();
            acik = !gizli;
            baslangic = true;
            yeniKomut = true;
            DurumYaz(true);
            Gunluk("pencere bulundu h=" + h.ToInt64());
          }
        }
        if (h == IntPtr.Zero)
        {
          if (yokSayac.ElapsedMilliseconds > 60000) break;
          Thread.Sleep(100);
          continue;
        }
      }

      if (kapat)
      {
        if (h != IntPtr.Zero) PostMessage(h, 0x0010, IntPtr.Zero, IntPtr.Zero);
        break;
      }

      KomutOku();

      if ((DateTime.Now - stilZaman).TotalMilliseconds >= 600)
      {
        stilZaman = DateTime.Now;
        if (CerceveKaldir(h)) bolgeImza = "";
        BolgeUygula();
      }

      if (yeniKomut || baslangic)
      {
        yeniKomut = false;
        CerceveKaldir(h);
        Rectangle wa = Screen.PrimaryScreen.WorkingArea;
        if (gizli)
        {
          if (acik)
          {
            Gunluk("kapaniyor");
            bool tamam = Kaydir(KapaliX(wa), kapaSure, false);
            acik = false;
            if (!tamam) yeniKomut = true;
          }
          else
          {
            Konum(KapaliX(wa));
          }
        }
        else
        {
          if (!acik)
          {
            Gunluk("aciliyor");
            bool tamam = Kaydir(AcikX(wa), acSure, true);
            acik = true;
            if (!tamam) yeniKomut = true;
          }
          else
          {
            Konum(AcikX(wa));
          }
        }
        baslangic = false;
        DurumYaz(true);
        if (kapat) continue;
      }

      Thread.Sleep(18);
    }

    DurumYaz(false);
    try { File.Delete(pidDosya); } catch { }
    Gunluk("izleyici durdu");
    return 0;
  }
}
