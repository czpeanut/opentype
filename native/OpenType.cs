// OpenType：Word 本機增益集。功能區在 ribbon.xml，算式在 eq.txt，右側工具列是 web/ 裡的頁面。
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("OpenType")]
[assembly: AssemblyProduct("OpenType")]
[assembly: AssemblyVersion("2.0.0.0")]
[assembly: ComVisible(false)]

namespace OpenTypeWord {

[ComImport, ComVisible(true), Guid("B65AD801-ABAF-11D0-BB8B-00A0C90F2744"), InterfaceType(ComInterfaceType.InterfaceIsDual)]
public interface IDTExtensibility2 {
  [DispId(1)] void OnConnection([In, MarshalAs(UnmanagedType.IDispatch)] object app, [In] int mode, [In, MarshalAs(UnmanagedType.IDispatch)] object addIn, [In, MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_VARIANT)] ref Array custom);
  [DispId(2)] void OnDisconnection([In] int mode, [In, MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_VARIANT)] ref Array custom);
  [DispId(3)] void OnAddInsUpdate([In, MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_VARIANT)] ref Array custom);
  [DispId(4)] void OnStartupComplete([In, MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_VARIANT)] ref Array custom);
  [DispId(5)] void OnBeginShutdown([In, MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_VARIANT)] ref Array custom);
}
[ComImport, ComVisible(true), Guid("000C0396-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsDual)]
public interface IRibbonExtensibility {
  [DispId(1)] [return: MarshalAs(UnmanagedType.BStr)] string GetCustomUI([In, MarshalAs(UnmanagedType.BStr)] string ribbonId);
}
[ComImport, ComVisible(true), Guid("000C033E-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsDual)]
public interface ICustomTaskPaneConsumer {
  [DispId(1)] void CTPFactoryAvailable([In, MarshalAs(UnmanagedType.IDispatch)] object factory);
}

static class Log {
  public static readonly string Dir = Path.GetDirectoryName(new Uri(Assembly.GetExecutingAssembly().CodeBase).LocalPath);
  public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "OpenTypeWord");
  public static void Write(string s) {
    try { Directory.CreateDirectory(Data); File.AppendAllText(Path.Combine(Data, "log.txt"), DateTime.Now.ToString("s") + " " + s + "\r\n"); } catch { }
  }
  public static void Show(string what, Exception e) {
    Write(what + "\r\n" + e);
    MessageBox.Show(what + "\n\n" + e.Message, "OpenType", MessageBoxButtons.OK, MessageBoxIcon.Warning);
  }
}

class PicConv : AxHost {
  PicConv() : base("") { }
  public static object Make(Image i) { return GetIPictureDispFromPicture(i); }
}

[ComVisible(true), Guid("5B7A2D0E-6C41-4E0F-9D53-1F2A7C8E9B10"), ProgId("OpenTypeWord.Connect"), ClassInterface(ClassInterfaceType.AutoDispatch)]
public class Connect : IDTExtensibility2, IRibbonExtensibility, ICustomTaskPaneConsumer {
  dynamic app, factory;
  readonly Dictionary<string, string> eqs = new Dictionary<string, string>();
  string shell;
  readonly Dictionary<int, KeyValuePair<object, PaneHost>> panes = new Dictionary<int, KeyValuePair<object, PaneHost>>();
  Bridge bridge;

  public void OnConnection(object application, int mode, object addIn, ref Array custom) {
    try { app = application; bridge = new Bridge(app); LoadEquations(); } catch (Exception e) { Log.Write("OnConnection " + e); }
  }
  public void OnDisconnection(int mode, ref Array custom) { panes.Clear(); factory = null; app = null; }
  public void OnAddInsUpdate(ref Array custom) { }
  public void OnStartupComplete(ref Array custom) { }
  public void OnBeginShutdown(ref Array custom) { }
  public void CTPFactoryAvailable(object f) { factory = f; }

  /* ---------- 功能區 ---------- */
  public string GetCustomUI(string id) { return id == "Microsoft.Word.Document" ? File.ReadAllText(Path.Combine(Log.Dir, "ribbon.xml"), Encoding.UTF8) : null; }
  public void Loaded(object ribbon) { }
  static bool? dark;
  internal static bool Dark() {
    if (dark == null) try {
      object t = Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Office\16.0\Common", "UI Theme", 0);
      int n = t is int ? (int)t : 0; // 4 黑、6 跟隨系統
      object l = Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1);
      dark = n == 4 || n == 6 && l is int && (int)l == 0;
    } catch { dark = false; }
    return dark.Value;
  }
  public object Img(string name) {
    try {
      using (var src = new Bitmap(Path.Combine(Log.Dir, "img", name + ".png"))) {
        var b = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(b)) using (var ia = new ImageAttributes()) {
          if (Dark()) ia.SetColorMatrix(new ColorMatrix(new[] { new float[] { .2f, 0, 0, 0, 0 }, new float[] { 0, .2f, 0, 0, 0 }, new float[] { 0, 0, .2f, 0, 0 }, new float[] { 0, 0, 0, 1, 0 }, new float[] { .78f, .78f, .8f, 0, 1 } }));
          g.DrawImage(src, new Rectangle(0, 0, b.Width, b.Height), 0, 0, b.Width, b.Height, GraphicsUnit.Pixel, ia);
        }
        return PicConv.Make(b);
      }
    } catch (Exception e) { Log.Write("Img " + name + " " + e.Message); return null; }
  }
  public void Pick(object control, string id, int index) { Insert(id); }
  public void Go(object control) {
    string id = null;
    try {
      id = ((dynamic)control).Id;
      switch (id) {
        case "Edit": Pane().Item2.Focus(); return;
        case "Modify": if (WholeEquation()) RunPane("editSelected", true); else MessageBox.Show("請先把游標點進要修改的算式。", "OpenType"); return;
        case "Toggle": WholeEquation(); RunPane("toggleTex", false); return;
        case "All": RunPane("convertAll", true); return;
        default: Insert(id); return;
      }
    } catch (Exception e) { Log.Show("這個動作沒有完成。", e); }
  }
  // 游標只是點在算式裡時，改成選取整個算式
  bool WholeEquation() { return bridge.Whole(); }

  /* ---------- 插入 ---------- */
  void LoadEquations() {
    foreach (var line in File.ReadAllLines(Path.Combine(Log.Dir, "eq.txt"), Encoding.UTF8)) {
      int t = line.IndexOf('\t'); if (t < 0) continue;
      string k = line.Substring(0, t).TrimEnd('!'), v = line.Substring(t + 1);
      if (k == "*") shell = v; else eqs[k] = v;
    }
  }
  void Insert(string id) {
    try {
      if (app.Documents.Count == 0) return;
      string x; if (!eqs.TryGetValue(id.Split('_')[0], out x)) throw new Exception("找不到算式 " + id);
      dynamic f = app.Selection.Font; double size = 12; int col = -16777216;
      try { size = (double)f.Size; col = (int)f.Color; } catch { }
      if (size < 1 || size > 1638) size = 12;
      // 資料裡的字級以 2000（半點）為基準
      x = Regex.Replace(x, "<w:(sz|szCs) w:val=\"(\\d+)\"/>", m => "<w:" + m.Groups[1].Value + " w:val=\"" + Math.Max(2, Math.Round(int.Parse(m.Groups[2].Value) * size * 2 / 2000)).ToString(CultureInfo.InvariantCulture) + "\"/>");
      string hex = col >= 0 && col <= 0xFFFFFF ? (col & 255).ToString("X2") + (col >> 8 & 255).ToString("X2") + (col >> 16 & 255).ToString("X2") : null;
      x = x.Replace("<w:color w:val=\"123456\"/>", hex == null || hex == "000000" ? "" : "<w:color w:val=\"" + hex + "\"/>");
      Bridge.Record(app, "插入算式", (Action)(() => bridge.PutXml(app.Selection.Range, shell.Replace("@@", x), true)));
      try { app.ActiveWindow.SetFocus(); } catch { }
    } catch (Exception e) { Log.Show("沒有插入算式。請確認文件可以編輯，且游標在內文裡。", e); }
  }

  /* ---------- 右側工具列：每個 Word 視窗各一個 ---------- */
  Tuple<object, PaneHost> Pane() {
    if (factory == null) throw new Exception("Word 沒有提供側邊欄。");
    int h = 0; try { h = app.ActiveWindow.Hwnd; } catch { }
    KeyValuePair<object, PaneHost> p;
    if (panes.TryGetValue(h, out p)) {
      try { ((dynamic)p.Key).Visible = true; return Tuple.Create(p.Key, p.Value); } catch { panes.Remove(h); } // 視窗關過，代號被重用
    }
    PaneHost.Last = null; PaneHost.Api = bridge;
    dynamic c = factory.CreateCTP("OpenTypeWord.Pane", "OpenType", app.ActiveWindow);
    c.DockPosition = 2; c.Width = 380; c.Visible = true;
    var host = PaneHost.Last; if (host == null) throw new Exception("側邊欄元件沒有載入，請重新安裝 OpenType。");
    panes[h] = new KeyValuePair<object, PaneHost>((object)c, host);
    return Tuple.Create((object)c, host);
  }
  void RunPane(string act, bool show) {
    int h = 0; try { h = app.ActiveWindow.Hwnd; } catch { }
    KeyValuePair<object, PaneHost> p; // 開過工具列就不必再跳出來
    if (!show && panes.TryGetValue(h, out p)) { try { p.Value.Run(act); return; } catch { } }
    Pane().Item2.Run(act);
  }
}

[ComVisible(true), Guid("5B7A2D0E-6C41-4E0F-9D53-1F2A7C8E9B11"), ProgId("OpenTypeWord.Pane"), ClassInterface(ClassInterfaceType.AutoDispatch)]
public class PaneHost : UserControl {
  internal static PaneHost Last; internal static Bridge Api;
  WebView2 view; bool ready, started; readonly Queue<string> todo = new Queue<string>(); readonly Label note;
  static bool loader;
  public PaneHost() {
    Last = this; BackColor = Color.White;
    note = new Label { Dock = DockStyle.Fill, Text = "OpenType 載入中…", TextAlign = ContentAlignment.MiddleCenter, Font = new Font("Microsoft JhengHei UI", 10f) };
    Controls.Add(note);
  }
  protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); if (!started) { started = true; Start(); } }
  async void Start() {
    try {
      if (!loader) { CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Log.Dir, IntPtr.Size == 8 ? "x64" : "x86")); loader = true; }
      view = new WebView2 { Dock = DockStyle.Fill, Visible = false }; Controls.Add(view);
      var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Log.Data, "web"), null);
      await view.EnsureCoreWebView2Async(env);
      var c = view.CoreWebView2;
      c.Settings.IsStatusBarEnabled = false; c.Settings.AreDevToolsEnabled = false;
      c.SetVirtualHostNameToFolderMapping("opentype.local", Path.Combine(Log.Dir, "web"), CoreWebView2HostResourceAccessKind.Allow);
      c.AddHostObjectToScript("ot", Api);
      c.NewWindowRequested += (s, a) => { a.Handled = true; if (a.Uri.StartsWith("https://")) System.Diagnostics.Process.Start(a.Uri); };
      c.NavigationCompleted += (s, a) => {
        ready = true; view.Visible = true; note.Visible = false; while (todo.Count > 0) Exec(todo.Dequeue());
      };
      c.Navigate("https://opentype.local/word-local.html");
    } catch (Exception e) {
      Log.Write("Pane " + e);
      note.Text = "工具列需要 Microsoft Edge WebView2 才能顯示。\n請到微軟網站搜尋「WebView2 Runtime」安裝後重開 Word。\n\n上方功能區的按鈕不受影響，仍可直接插入算式。\n\n（" + e.Message + "）";
    }
  }
  public void Run(string act) { if (ready) Exec(act); else todo.Enqueue(act); }
  async void Exec(string act) { try { await view.CoreWebView2.ExecuteScriptAsync("OT.run('" + act + "')"); } catch (Exception e) { Log.Write("Exec " + e); } }
}

// 工具列頁面呼叫 Word 的入口。範圍用編號代表
[ComVisible(true), ClassInterface(ClassInterfaceType.AutoDual)]
public class Bridge {
  readonly dynamic app; readonly List<object> ranges = new List<object>();
  internal Bridge(object a) { app = a; }
  internal static void Record(dynamic app, string name, Action f) {
    bool on = false; try { app.UndoRecord.StartCustomRecord(name); on = true; } catch { }
    try { f(); } finally { if (on) try { app.UndoRecord.EndCustomRecord(); } catch { } }
  }
  int Add(object r) { ranges.Add(r); return ranges.Count - 1; }
  static string J(string s) {
    var b = new StringBuilder("\"");
    foreach (char c in s ?? "") if (c < 32 || c == '"' || c == '\\' || c > 126) b.Append("\\u").Append(((int)c).ToString("x4")); else b.Append(c);
    return b.Append('"').ToString();
  }
  string Info(object o) {
    dynamic r = o; double size = 0; int col = -1; string text = "";
    try { size = (double)r.Font.Size; if (size > 1638) size = 0; } catch { }
    try { col = (int)r.Font.Color; } catch { }
    try { text = r.Text; } catch { }
    string hex = col >= 0 && col <= 0xFFFFFF ? "#" + (col & 255).ToString("X2") + (col >> 8 & 255).ToString("X2") + (col >> 16 & 255).ToString("X2") : "#000000";
    return "{\"h\":" + Add(o) + ",\"size\":" + size.ToString(CultureInfo.InvariantCulture) + ",\"color\":\"" + hex + "\",\"empty\":" + ((int)r.Start == (int)r.End ? "true" : "false") + ",\"text\":" + J((text ?? "").TrimEnd('\r', '\a')) + "}";
  }
  // 讓頁面收到看得懂的錯誤，而不是一串代碼
  string Try(Func<string> f) { try { return f(); } catch (Exception e) { Log.Write("Bridge " + e); return "!" + e.Message; } }

  public void Begin() { ranges.Clear(); try { app.UndoRecord.StartCustomRecord("OpenType"); } catch { } }
  public void End() { try { app.UndoRecord.EndCustomRecord(); } catch { } }
  public string Selection() { return Try(() => Info((object)app.Selection.Range)); }
  public string Body() { return Try(() => Info((object)app.ActiveDocument.Content)); }
  public string Paragraphs(int h) {
    return Try(() => { var b = new StringBuilder("["); foreach (dynamic p in ((dynamic)ranges[h]).Paragraphs) { if (b.Length > 1) b.Append(','); b.Append(Info((object)p.Range)); } return b.Append(']').ToString(); });
  }
  public string Find(int h, string text) {
    return Try(() => {
      dynamic all = ranges[h], r = all.Duplicate; int end = all.End; var b = new StringBuilder("["); int guard = 0;
      dynamic f = r.Find; f.ClearFormatting(); f.Text = text; f.MatchCase = true; f.MatchWildcards = false; f.Forward = true; f.Wrap = 0; f.Format = false;
      while (guard++ < 500 && f.Execute() && r.End <= end) { if (b.Length > 1) b.Append(','); b.Append(Info((object)r.Duplicate)); r.Collapse(0); }
      return b.Append(']').ToString();
    });
  }
  public string GetXml(int h) { return Try(() => (string)((dynamic)ranges[h]).WordOpenXML); }
  public string InsertXml(int h, string xml, bool caret) { return Try(() => { PutXml(ranges[h], xml, caret); return ""; }); }
  public string InsertText(int h, string t) { return Try(() => { ((dynamic)ranges[h]).Text = t; return ""; }); }
  public string InsertPicture(int h, string b64, string alt, double w, double ht) {
    return Try(() => {
      string p = Path.Combine(Path.GetTempPath(), "opentype-" + Guid.NewGuid().ToString("N") + ".png"); File.WriteAllBytes(p, Convert.FromBase64String(b64));
      try {
        dynamic r = ranges[h]; if (r.Start != r.End) r.Delete();
        dynamic s = r.InlineShapes.AddPicture(p, false, true, r); s.LockAspectRatio = 0; s.Width = (float)w; s.Height = (float)ht; s.AlternativeText = alt;
      } finally { File.Delete(p); }
      return "";
    });
  }
  // 整份文件的副本，不動到正在編輯的檔案
  public string Document() {
    return Try(() => {
      string p = Path.Combine(Path.GetTempPath(), "opentype-" + Guid.NewGuid().ToString("N") + ".docx");
      try { ((System.Runtime.InteropServices.ComTypes.IPersistFile)(object)app.ActiveDocument).Save(p, false); return Convert.ToBase64String(ReadShared(p)); }
      finally { try { File.Delete(p); } catch { } }
    });
  }
  static byte[] ReadShared(string p) { using (var f = new FileStream(p, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) { var m = new MemoryStream(); f.CopyTo(m); return m.ToArray(); } }
  public string OpenCopy(string b64) {
    return Try(() => {
      string p = Path.Combine(Path.GetTempPath(), "opentype-" + Guid.NewGuid().ToString("N") + ".docx"); File.WriteAllBytes(p, Convert.FromBase64String(b64));
      app.Documents.Add(p); try { File.Delete(p); } catch { } return "";
    });
  }
  public bool Whole() {
    try {
      dynamic s = app.Selection;
      if (s.OMaths.Count > 0) { if (s.Start == s.End) s.OMaths.Item(1).Range.Select(); return true; }
      return s.Start != s.End;
    } catch { return false; }
  }
  public bool Dark() { return Connect.Dark(); }
  public void Status(string s) { try { app.StatusBar = "OpenType：" + s; } catch { } }
  public void FocusDocument() { try { app.ActiveWindow.SetFocus(); } catch { } }

  // InsertXML 會把來源的段落記號一起帶進來；行內算式插完要把多出來的那個拿掉
  internal void PutXml(object target, string xml, bool caret) {
    dynamic r = target, story = r.Duplicate; story.WholeStory();
    if (r.Start != r.End) r.Delete();
    int start = r.Start, len = story.End, paras = story.Paragraphs.Count;
    r.InsertXML(xml);
    story.WholeStory(); int added = story.End - len, more = story.Paragraphs.Count - paras;
    int end = start + added;
    if (more > 0) {
      dynamic m = r.Duplicate; m.SetRange(end - 1, end);
      if ((string)m.Text == "\r") { m.Delete(); end--; }
    }
    if (caret) { dynamic c = r.Duplicate; c.SetRange(end, end); c.Select(); }
  }
}
}
