// Sultanin Ajandasi - kisayol olusturucu (.lnk).
// Kullanim: kisayol.exe <lnkYolu> <hedef> <argumanlar> <calismaKlasoru> <simgeYolu> <aciklama>
// Derleme: csc.exe /nologo /target:winexe /out:kisayol.exe kisayol.cs
using System;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

[ComImport, Guid("00021401-0000-0000-C000-000000000046")]
class ShellLink { }

[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
interface IShellLinkW
{
  void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, int fFlags);
  void GetIDList(out IntPtr ppidl);
  void SetIDList(IntPtr pidl);
  void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
  void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
  void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
  void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
  void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
  void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
  void GetHotkey(out short pwHotkey);
  void SetHotkey(short wHotkey);
  void GetShowCmd(out int piShowCmd);
  void SetShowCmd(int iShowCmd);
  void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
  void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
  void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, int dwReserved);
  void Resolve(IntPtr hwnd, int fFlags);
  void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
}

static class Kisayol
{
  static int Main(string[] args)
  {
    if (args.Length < 2) return 2;
    try
    {
      IShellLinkW link = (IShellLinkW)new ShellLink();
      link.SetPath(args[1]);
      if (args.Length > 2 && args[2].Length > 0) link.SetArguments(args[2]);
      if (args.Length > 3 && args[3].Length > 0) link.SetWorkingDirectory(args[3]);
      if (args.Length > 4 && args[4].Length > 0) link.SetIconLocation(args[4], 0);
      if (args.Length > 5) link.SetDescription(args[5]);
      link.SetShowCmd(7);
      ((IPersistFile)link).Save(args[0], true);
      return 0;
    }
    catch { return 1; }
  }
}
