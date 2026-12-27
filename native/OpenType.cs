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
[assembly: AssemblyVersion("2.4.3.0")]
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
  // 系統的 Times New Roman，給頁面畫字形用；沒有就傳回空字串，改用內附的替代字型
  public static string Times(string k) {
    string f = k == "r" ? "times.ttf" : k == "i" ? "timesi.ttf" : k == "b" ? "timesbd.ttf" : k == "bi" ? "timesbi.ttf" : null;
    try { string p = f == null ? null : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Fonts), f); return p != null && File.Exists(p) ? Convert.ToBase64String(File.ReadAllBytes(p)) : ""; } catch (Exception e) { Write("Font " + e.Message); return ""; }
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
  Editor editor; WordEvents events; bool paneAsked;
  readonly Dictionary<string, string> eqs = new Dictionary<string, string>();
  string shell;
  readonly Dictionary<int, KeyValuePair<object, PaneHost>> panes = new Dictionary<int, KeyValuePair<object, PaneHost>>();
  Bridge bridge;

  public void OnConnection(object application, int mode, object addIn, ref Array custom) {
    try { app = application; bridge = new Bridge(app); editor = new Editor(app, bridge); bridge.Editor = editor; events = new WordEvents(app, editor); LoadEquations(); } catch (Exception e) { Log.Write("OnConnection " + e); }
  }
  public void OnDisconnection(int mode, ref Array custom) { try { events.Stop(); editor.Dispose(); } catch { } panes.Clear(); factory = null; app = null; }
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
    editor.Preload(); // 索引標籤第一次打開時先備妥編輯框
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
        case "Edit": PaneWanted(true); Pane().Item2.Focus(); return;
        case "Modify": if (WholeEquation()) editor.Edit(); else MessageBox.Show("請先把游標點進要修改的算式。", "OpenType"); return;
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
  // 工具列第一次用時自動打開；老師關掉後就記住，不再自己跳出來
  static bool PaneWanted(bool? set = null) {
    string p = Path.Combine(Log.Data, "pane-closed");
    try { if (set == true) File.Delete(p); else if (set == false) { Directory.CreateDirectory(Log.Data); File.WriteAllText(p, ""); } return !File.Exists(p); } catch { return true; }
  }
  void AutoPane() {
    try {
      int h = app.ActiveWindow.Hwnd; KeyValuePair<object, PaneHost> p;
      if (panes.TryGetValue(h, out p)) { if (!(bool)((dynamic)p.Key).Visible) PaneWanted(false); }
      else if (!paneAsked && PaneWanted()) { paneAsked = true; Pane(); }
    } catch (Exception e) { Log.Write("AutoPane " + e.Message); }
  }
  void Insert(string id) {
    try {
      if (app.Documents.Count == 0) return;
      if (!editor.Broken) {
        if (!editor.Visible) AutoPane();
        bool whole = id.EndsWith("w"); id = id.Split('_')[0];
        if (id == "Inline" || id == "Display" || id == "Number") editor.Open(null, null, id == "Display" ? 1 : id == "Number" ? 2 : 0);
        else if (whole && !editor.Visible) editor.Direct(id, null); else editor.Open(id, null, 0);
        return;
      }
    } catch (Exception e) { Log.Show("沒有打開編輯框。", e); return; }
    InsertPlain(id);
  }
  // 電腦沒有 WebView2 時的備案：直接放 Word 內建方程式
  void InsertPlain(string id) {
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
  static System.Threading.Tasks.Task<CoreWebView2Environment> env;
  internal static System.Threading.Tasks.Task<CoreWebView2Environment> Env() {
    if (env == null || env.IsFaulted) { CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Log.Dir, IntPtr.Size == 8 ? "x64" : "x86")); env = CoreWebView2Environment.CreateAsync(null, Path.Combine(Log.Data, "web"), null); }
    return env;
  }
  public PaneHost() {
    Last = this; BackColor = Color.White;
    note = new Label { Dock = DockStyle.Fill, Text = "OpenType 載入中…", TextAlign = ContentAlignment.MiddleCenter, Font = new Font("Microsoft JhengHei UI", 10f) };
    Controls.Add(note);
  }
  protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); if (!started) { started = true; Start(); } }
  async void Start() {
    try {
      view = new WebView2 { Dock = DockStyle.Fill, Visible = false }; Controls.Add(view);
      var env = await Env();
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

// 疊在文件游標處的編輯框
class Editor : Form {
  [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint thread, ref GuiInfo info);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref Point p);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] struct GuiInfo { public int size, flags; public IntPtr active, focus, capture, menu, move, caret; public int left, top, right, bottom; }
  class Owner32 : IWin32Window { public IntPtr Handle { get; set; } }

  readonly dynamic app; readonly Bridge bridge; readonly WebView2 view; readonly Timer timer = new Timer { Interval = 150 };
  readonly Queue<string> todo = new Queue<string>(); bool ready, started; internal bool Broken;
  object target; int kind, selStart, selEnd, wantW = 120, wantH = 40, mathH = 30; Rectangle at; bool editing, leaving; IntPtr owner;
  protected override bool ShowWithoutActivation { get { return false; } }
  public Editor(object word, Bridge b) {
    app = word; bridge = b; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None; BackColor = Color.White; MinimumSize = new Size(1, 1); Text = "OpenType";
    view = new WebView2 { Dock = DockStyle.Fill }; Controls.Add(view); timer.Tick += (s, e) => Tick();
  }
  internal async void Preload() {
    if (started) return; started = true;
    try {
      var h = Handle; h = view.Handle;
      await view.EnsureCoreWebView2Async(await PaneHost.Env());
      var c = view.CoreWebView2;
      c.Settings.IsStatusBarEnabled = false; c.Settings.AreDevToolsEnabled = false; c.Settings.AreDefaultContextMenusEnabled = false; c.Settings.IsZoomControlEnabled = false; c.Settings.AreBrowserAcceleratorKeysEnabled = false;
      c.SetVirtualHostNameToFolderMapping("opentype.local", Path.Combine(Log.Dir, "web"), CoreWebView2HostResourceAccessKind.Allow);
      c.AddHostObjectToScript("ed", new EditorApi(this));
      c.NavigationCompleted += (s, a) => { ready = true; while (todo.Count > 0) Js(todo.Dequeue()); };
      c.Navigate("https://opentype.local/edit.html");
    } catch (Exception e) {
      Log.Write("Editor " + e); Broken = true; Close2();
      MessageBox.Show("這台電腦還沒有 Microsoft Edge WebView2，編輯框不能使用，先改用 Word 內建方程式。\n安裝「WebView2 Runtime」後重開 Word 即可。\n\n" + e.Message, "OpenType");
    }
  }
  async void Js(string s) {
    if (!ready) { todo.Enqueue(s); Preload(); return; }
    try { await view.CoreWebView2.ExecuteScriptAsync(s); } catch (Exception e) { Log.Write("Js " + e.Message); }
  }

  // 目前選到的是不是算式
  static bool IsEquation(dynamic sel) {
    try { if (sel.OMaths.Count > 0) return true; } catch { }
    return IsOurs(sel) && sel.End - sel.Start == 1 || Bridge.IsOldEquation(sel);
  }
  internal static bool IsOurs(dynamic sel) {
    try { return sel.InlineShapes.Count == 1 && ((string)sel.InlineShapes.Item(1).AlternativeText ?? "").StartsWith("LaTeX"); } catch { return false; }
  }
  string Prepare(string id, string add, string more) {
    dynamic sel = app.Selection, f = sel.Font; double pt = 12; int col = -1, zoom = 100;
    try { pt = (double)f.Size; } catch { } if (pt < 1 || pt > 400) pt = 12;
    try { col = (int)f.Color; } catch { }
    try { zoom = app.ActiveWindow.View.Zoom.Percentage; } catch { }
    string hex = col >= 0 && col <= 0xFFFFFF ? "#" + (col & 255).ToString("X2") + (col >> 8 & 255).ToString("X2") + (col >> 16 & 255).ToString("X2") : "#000000";
    return "{\"pt\":" + pt.ToString(CultureInfo.InvariantCulture) + ",\"css\":" + (pt * 96 / 72 * zoom / 100).ToString("0.##", CultureInfo.InvariantCulture) + ",\"color\":\"" + hex + "\"" + (id == null ? "" : ",\"id\":\"" + id + "\"") + (add == null ? "" : ",\"add\":" + Bridge.J(add)) + more + "}";
  }
  internal void Open(string id, string add, int newKind) {
    if (Visible) { if (newKind > 0) kind = newKind; if (id != null || add != null) Js("ED.insert(" + (id == null ? "null" : "'" + id + "'") + "," + (add == null ? "null" : Bridge.J(add)) + ")"); Grab(); return; }
    dynamic sel = app.Selection; string more = "";
    if (IsEquation(sel)) {
      bridge.Whole(); sel = app.Selection;
      if (sel.Start != sel.End) more = ",\"xml\":" + Bridge.J(Bridge.EquationXml(sel.Range)) + (Bridge.IsOldEquation(sel) ? ",\"ole\":true,\"prog\":" + Bridge.J(Bridge.Prog(Bridge.Embedded(sel))) : "");
    } else if (sel.Start != sel.End) {
      string t = sel.Text ?? ""; // 選了簡單的式子再按按鈕，就把它包進去；選到一般文字則寫在後面
      if (id != null && Regex.IsMatch(t, @"^[\w\s+\-*/=().,^]{1,60}$") && !Regex.IsMatch(t, @"[\r\n\u2E80-\uFFFF]")) more = ",\"wrap\":" + Bridge.J(t.Trim());
      else { sel.Collapse(0); }
    }
    kind = newKind; Begin(sel, "ED.open(" + Prepare(id, add, more) + ")");
  }
  // 修改現有的算式。認不出來就說明白，不開空白框
  internal void Edit() {
    if (Visible) { Grab(); return; }
    dynamic sel = app.Selection; object o = Bridge.Embedded(sel);
    if (IsEquation(sel)) { Open(null, null, 0); return; }
    if (o == null) { MessageBox.Show("選到的不是算式。請點一下要修改的算式，再按「修改算式」。", "OpenType"); return; }
    kind = 0; Begin(sel, "ED.open(" + Prepare(null, null, ",\"ole\":true,\"prog\":" + Bridge.J(Bridge.Prog(o)) + ",\"xml\":" + Bridge.J(Bridge.EquationXml(sel.Range))) + ")");
  }
  internal void Direct(string id, string add) {
    dynamic sel = app.Selection; if (sel.Start != sel.End) sel.Collapse(0);
    kind = 0; target = sel.Range; editing = true; leaving = false; Js("ED.direct(" + Prepare(id, add, "") + ")");
  }
  void Begin(dynamic sel, string js) {
    target = sel.Range; selStart = sel.Start; selEnd = sel.End; editing = true; leaving = false; owner = IntPtr.Zero;
    try { owner = new IntPtr((int)app.ActiveWindow.Hwnd); } catch { }
    wantW = 130; wantH = 44; mathH = 26; at = Rectangle.Empty; Place(); Js(js);
    if (owner != IntPtr.Zero) Show(new Owner32 { Handle = owner }); else Show();
    Grab(); timer.Start();
  }
  void Grab() { try { Activate(); view.Focus(); Js("document.getElementById('mf').focus()"); } catch { } }
  // 文件捲動或縮放時跟著移動
  bool Where(out Rectangle r) {
    r = Rectangle.Empty;
    try {
      object win = app.ActiveWindow; var a = new object[] { 0, 0, 0, 0, target }; var m = new ParameterModifier(5); m[0] = m[1] = m[2] = m[3] = true;
      win.GetType().InvokeMember("GetPoint", BindingFlags.InvokeMethod, null, win, a, new[] { m }, null, null);
      r = new Rectangle(Convert.ToInt32(a[0]), Convert.ToInt32(a[1]), Convert.ToInt32(a[2]), Convert.ToInt32(a[3])); return r.Height > 0;
    } catch { return false; }
  }
  void Place() {
    Rectangle r;
    if (!Where(out r)) {
      if (at != Rectangle.Empty) r = at;
      else {
        var g = new GuiInfo(); g.size = Marshal.SizeOf(typeof(GuiInfo)); Point p;
        if (GetGUIThreadInfo(0, ref g) && g.caret != IntPtr.Zero) { p = new Point(g.left, g.top); ClientToScreen(g.caret, ref p); r = new Rectangle(p, new Size(1, Math.Max(16, g.bottom - g.top))); }
        else { p = Cursor.Position; r = new Rectangle(p.X, p.Y + 40, 1, 24); }
      }
    }
    at = r; var s = Screen.FromPoint(r.Location).WorkingArea;
    int w = Math.Min(Math.Max(wantW, r.Width + 8), s.Width), x = Math.Max(s.Left, Math.Min(r.Left - 7, s.Right - w)), y = Math.Max(s.Top, Math.Min(r.Top + r.Height / 2 - mathH / 2, s.Bottom - wantH));
    var b = new Rectangle(x, y, w, wantH); if (Bounds != b) Bounds = b;
  }
  void Tick() {
    if (!Visible || leaving) return;
    try {
      dynamic s = app.Selection;
      if (s.Start != selStart || s.End != selEnd) { leaving = true; Js("ED.commit(true)"); return; } // 點到文件別處：自動完成
      Rectangle r; if (Where(out r) && r != at) Place();
    } catch { }
  }
  internal void Resized(int w, int h, int m) { wantW = w; wantH = h; mathH = m; if (Visible) Place(); }
  void Close2() { timer.Stop(); if (Visible) Hide(); editing = false; }
  internal void Cancel(bool away) { Close2(); target = null; if (!away) Back(); }
  void Back() { try { if (owner != IntPtr.Zero) SetForegroundWindow(owner); app.ActiveWindow.SetFocus(); } catch { } }
  internal void Commit(string xml, bool away) {
    if (!editing || target == null) return; object t = target; target = null; Close2();
    try { Bridge.Record(app, "插入算式", (Action)(() => { if (kind == 0) bridge.PutXml(t, xml, !away); else bridge.PutBlock(t, xml, kind == 2, !away); })); }
    catch (Exception e) { Log.Show("算式沒有寫進文件。請確認文件可以編輯。", e); }
    if (!away) Back();
  }
}
[ComVisible(true), ClassInterface(ClassInterfaceType.AutoDual)]
public class EditorApi {
  readonly Editor ed; internal EditorApi(Editor e) { ed = e; }
  public string Font(string k) { return Log.Times(k); }
  // 先讓頁面的呼叫結束，再去動 Word
  void Later(Action a) { ed.BeginInvoke(a); }
  public void Size(int w, int h, int math) { Later(() => ed.Resized(w, h, math)); }
  public void Commit(string xml, bool away) { Later(() => ed.Commit(xml, away)); }
  public void Cancel(bool away) { Later(() => ed.Cancel(away)); }
  public void Fail(string s) { Later(() => { ed.Cancel(false); MessageBox.Show(s, "OpenType"); }); }
}

[ComImport, ComVisible(true), Guid("00020A01-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIDispatch)]
public interface IWordEvents {
  [DispId(14)] void WindowBeforeDoubleClick([In, MarshalAs(UnmanagedType.IDispatch)] object sel, [In, Out] ref bool cancel);
}
// 雙擊 OpenType、MathType 或方程式編輯器 3.0 的算式，就地修改
[ComVisible(true), ClassInterface(ClassInterfaceType.None)]
public class WordEvents : IWordEvents {
  readonly Editor ed; readonly System.Runtime.InteropServices.ComTypes.IConnectionPoint point; readonly int cookie;
  internal WordEvents(object app, Editor e) {
    ed = e;
    try { var id = new Guid("00020A01-0000-0000-C000-000000000046"); ((System.Runtime.InteropServices.ComTypes.IConnectionPointContainer)app).FindConnectionPoint(ref id, out point); point.Advise(this, out cookie); }
    catch (Exception x) { Log.Write("Events " + x.Message); }
  }
  internal void Stop() { if (point != null) point.Unadvise(cookie); }
  public void WindowBeforeDoubleClick(object sel, ref bool cancel) {
    try { if (!ed.Broken && (Editor.IsOurs(sel) || Bridge.IsOldEquation(sel))) { cancel = true; var h = ed.Handle; ed.BeginInvoke((Action)(() => { try { ed.Edit(); } catch (Exception e) { Log.Show("沒有打開編輯框。", e); } })); } } catch (Exception e) { Log.Write("DoubleClick " + e); }
  }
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
  internal Editor Editor;
  public void Edit(string tex, bool whole) { if (whole && !Editor.Visible) Editor.Direct(null, tex); else Editor.Open(null, tex, 0); }
  internal static string J(string s) {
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
  // OpenType 的算式：原始碼就在替代文字裡，直接讀，不必解析 Word 匯出的整包資料
  internal static string EquationXml(object range) {
    dynamic r = range;
    try {
      foreach (dynamic i in r.InlineShapes) {
        string a = (string)i.AlternativeText ?? "";
        if (a.StartsWith("LaTeX")) return "<x><docPr descr=\"" + System.Security.SecurityElement.Escape(a) + "\"/></x>";
      }
    } catch (Exception e) { Log.Write("AltText " + e.Message); }
    string all = (string)r.WordOpenXML;
    // MathType、方程式編輯器 3.0：只取嵌入物件本身
    var m = Regex.Match(all, "<pkg:part [^>]*pkg:name=\"[^\"]*embeddings/oleObject[^\"]*\"[^>]*>\\s*<pkg:binaryData>([^<]*)</pkg:binaryData>");
    if (m.Success && !all.Contains("<m:oMath")) return "<x><part name=\"embeddings/oleObject\">" + m.Groups[1].Value + "</part></x>";
    return all;
  }
  // 舊的 MathType／方程式編輯器物件
  internal static bool IsOldEquation(dynamic sel) {
    dynamic i = Embedded(sel); if (i == null) return false;
    return Regex.IsMatch(Prog(i), "Equation|MathType", RegexOptions.IgnoreCase);
  }
  // 選到的剛好是一個嵌入物件就傳回它。嵌入物件是欄位，選取長度會包含隱藏的 { EMBED … }，不能用長度判斷
  internal static object Embedded(dynamic sel) {
    try {
      if (sel.InlineShapes.Count != 1) return null; dynamic i = sel.InlineShapes.Item(1); int t = (int)i.Type; if (t != 1 && t != 2) return null;
      string text = ""; try { text = (string)sel.Text ?? ""; } catch { }
      text = Regex.Replace(text, @"(EMBED|LINK)\s+[^\x14\x01\x15]*", ""); return Regex.Replace(text, @"[\x00-\x20/\uFFFC]", "") == "" ? (object)i : null;
    } catch (Exception e) { Log.Write("Embedded " + e.Message); return null; }
  }
  internal static string Prog(object shape) {
    dynamic i = shape; string p = "";
    try { p = (string)i.OLEFormat.ProgID ?? ""; } catch { } if (p == "") try { p = (string)i.OLEFormat.ClassType ?? ""; } catch { }
    if (p == "") try { p = (string)i.Field.Code.Text ?? ""; } catch { } // 沒裝 MathType 的電腦可能只剩欄位代碼可看
    return p;
  }
  public string GetXml(int h) { return Try(() => EquationXml(ranges[h])); }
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
  public string Font(string k) { return Log.Times(k); }
  public bool Dark() { return Connect.Dark(); }
  public void Status(string s) { try { app.StatusBar = "OpenType：" + s; } catch { } }
  public void FocusDocument() { try { app.ActiveWindow.SetFocus(); } catch { } }

  // 獨立一行：前後斷開段落、置中；編號用 Word 的 SEQ 欄位，刪改後可更新
  internal void PutBlock(object target, string xml, bool number, bool caret) {
    dynamic r = target; if (r.Start != r.End) r.Delete();
    if (r.Start > r.Paragraphs.Item(1).Range.Start) { r.InsertParagraph(); r.Collapse(0); }
    int s = r.Start; r.InsertParagraph(); r.SetRange(s, s);
    dynamic f = r.ParagraphFormat; f.FirstLineIndent = 0f; f.LeftIndent = 0f; f.Alignment = number ? 0 : 1;
    if (number) {
      double w = 415; try { w = (double)r.Sections.Item(1).PageSetup.TextColumns.Item(1).Width; } catch { }
      f.TabStops.ClearAll(); f.TabStops.Add((float)(w / 2), 1, 0); f.TabStops.Add((float)w, 2, 0);
      r.InsertAfter("\t"); r.Collapse(0);
    }
    PutXml(r, xml, false);
    dynamic p = r.Document.Range(s, s).Paragraphs.Item(1).Range;
    if (number) {
      int e = p.End - 1; dynamic q = p.Duplicate; q.SetRange(e, e); q.InsertAfter("\t()"); q.SetRange(e + 2, e + 2);
      q.Fields.Add(q, -1, "SEQ Equation \\* ARABIC", false);
      foreach (dynamic x in q.Document.Fields) if ((int)x.Type == 12) x.Update();
      p = r.Document.Range(s, s).Paragraphs.Item(1).Range;
    }
    if (caret) { dynamic c = p.Duplicate; c.SetRange(p.End, p.End); c.Select(); }
  }

  // InsertXML 會把來源的段落記號一起帶進來；行內算式插完要把多出來的那個拿掉
  internal void PutXml(object target, string xml, bool caret) {
    dynamic r = target;
    dynamic old = Embedded(r); if (old != null) old.Delete();
    if (r.Start != r.End) r.Delete();
    dynamic story = r.Duplicate; story.WholeStory();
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
