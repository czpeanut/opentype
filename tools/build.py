"""由 index.html 與 palette.js 產生 word.html、manifest.xml、shortcuts.json、icons/ 與安裝檔。
改完按鈕或網址後執行：python3 tools/build.py
需要 node；重畫圖示另需 playwright（加 --icons）。"""
import json, os, subprocess, sys
from html import escape as E
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BASE = 'https://czpeanut.github.io/opentype/'
GUID = '7c0d1b5e-52b6-4c1e-9f0a-3d8e6a41b27f'
VERSION = '1.4.0.0'
GLYPH = dict(zip('等於 不等於 小於 大於 小於等於 大於等於 約等於 恆等 全等 相似 平行 垂直 正比 加 減 乘 除 正負 負正 點乘 比 右箭頭 推得 等價 左箭頭 雙向 上 下 遞增 遞減 所以 因為 屬於 不屬於 聯集 交集 包含於 包含 空集合 度 角 三角形 正方形 圓 無限大 百分號 階乘'.split(),
                 '= ≠ < > ≤ ≥ ≈ ≡ ≅ ∼ // ⊥ ∝ ＋ − × ÷ ± ∓ · ： → ⇒ ⇔ ← ↔ ↑ ↓ ↗ ↘ ∴ ∵ ∈ ∉ ∪ ∩ ⊂ ⊃ ∅ ° ∠ △ □ ⊙ ∞ % !'.split()))
GREEK = dict(zip('alpha beta gamma theta phi pi sigma mu lambda omega delta epsilon rho Delta Omega Sigma'.split(), 'αβγθφπσμλωδερΔΩΣ'))

page = open('index.html', encoding='utf8').read()
open('word.html', 'w', encoding='utf8').write(page.replace('<title>', '<script src="https://appsforoffice.microsoft.com/lib/1/hosted/office.js"></script>\n<title>', 1))

ribbon = json.loads(subprocess.check_output(['node', '-e', "require('./palette.js');console.log(JSON.stringify(globalThis.Palette.RIBBON))"]))
short, long_, imgs = {}, {}, {}
def res(i, label, tip):
    short[i + '.L'] = label; long_[i + '.T'] = tip
    return f'<Label resid="{i}.L"/><Supertip><Title resid="{i}.L"/><Description resid="{i}.T"/></Supertip>'
def icon(name):
    for s in (16, 32, 80): imgs[f'{name}.{s}'] = f'icons/{name.lower()}-{s}.png'
    return '<Icon>' + ''.join(f'<bt:Image size="{s}" resid="{name}.{s}"/>' for s in (16, 32, 80)) + '</Icon>'
def fn(f): return f'<Action xsi:type="ExecuteFunction"><FunctionName>{f}</FunctionName></Action>'
PANE = '<Action xsi:type="ShowTaskpane"><TaskpaneId>OpenTypePane</TaskpaneId><SourceLocation resid="Pane.Url"/></Action>'
def button(i, label, tip, action): return f'<Control xsi:type="Button" id="{i}Btn">{res(i, label, tip)}{icon(i)}{action}</Control>'
def menu(m):
    items = ''.join(f'<Item id="{m["id"]}{k}">{res(m["id"] + str(k), (GLYPH.get(n) or GREEK.get(n) or '') + ('　' if n in GLYPH or n in GREEK else '') + n, "在游標處插入：" + n)}{fn("ins" + m["id"] + str(k))}</Item>' for k, (n, _) in enumerate(m['items']))
    return f'<Control xsi:type="Menu" id="{m["id"]}Menu">{res(m["id"], m["label"], m["tip"])}{icon(m["id"])}<Items>{items}</Items></Control>'
def group(i, label, body, ic):
    short[i + '.G'] = label
    return f'\n              <Group id="{i}Group"><Label resid="{i}.G"/>{icon(ic)}{body}</Group>'

groups = group('In', '插入算式', button('Inline', '行內', '在游標處插入算式，和文字同一行', fn('eqInline')) + button('Display', '獨立', '插入獨立一行、置中的算式', fn('eqDisplay')) + button('Number', '右編號', '插入獨立一行、右側有編號的算式', fn('eqNumber')) + button('Edit', '工具列', '在側邊打開完整的符號盤、範本盤與公式（Ctrl+Alt+Q）', PANE), 'Inline')
for n, g in enumerate(ribbon): groups += group(f'Rb{n}', g['group'], ''.join(menu(m) for m in g['menus']), g['menus'][0]['id'])
groups += group('Cv', '轉換', button('Toggle', '切換 TeX', '把選取範圍或目前段落的 $LaTeX$ 變成方程式；選取方程式時還原成 LaTeX（Ctrl+Alt+J）', fn('toggleTex')) + button('All', '轉換算式', '轉換整份文件的 $LaTeX$ 與 MathType 物件，開成新文件', fn('convertAll')) + button('Modify', '修改算式', '把選取的方程式或舊 MathType 物件讀進工具列修改（Ctrl+Alt+U）', fn('editSelected')), 'Toggle')
short['Tab.L'] = 'OpenType'; short['Start.L'] = 'OpenType 已裝好'; long_['Start.T'] = '到上方「OpenType」索引標籤按「行內」開始。'
assert all(len(v) <= 125 for v in short.values()) and all(len(v) <= 250 for v in long_.values()) and all(len(k) <= 32 for k in [*short, *long_, *imgs])

open('manifest.xml', 'w', encoding='utf8').write(f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<OfficeApp xmlns="http://schemas.microsoft.com/office/appforoffice/1.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:bt="http://schemas.microsoft.com/office/officeappbasictypes/1.0" xmlns:ov="http://schemas.microsoft.com/office/taskpaneappversionoverrides" xsi:type="TaskPaneApp">
  <Id>{GUID}</Id>
  <Version>{VERSION}</Version>
  <ProviderName>czpeanut</ProviderName>
  <DefaultLocale>zh-TW</DefaultLocale>
  <DisplayName DefaultValue="OpenType"/>
  <Description DefaultValue="給台灣國高中老師的 Word 算式編輯器。"/>
  <IconUrl DefaultValue="{BASE}icons/edit-32.png"/>
  <HighResolutionIconUrl DefaultValue="{BASE}icons/edit-80.png"/>
  <SupportUrl DefaultValue="{BASE}index.html"/>
  <Hosts><Host Name="Document"/></Hosts>
  <Requirements><Sets DefaultMinVersion="1.1"><Set Name="SharedRuntime" MinVersion="1.1"/></Sets></Requirements>
  <DefaultSettings><SourceLocation DefaultValue="{BASE}word.html"/></DefaultSettings>
  <Permissions>ReadWriteDocument</Permissions>
  <VersionOverrides xmlns="http://schemas.microsoft.com/office/taskpaneappversionoverrides" xsi:type="VersionOverridesV1_0">
    <Hosts>
      <Host xsi:type="Document">
        <Runtimes><Runtime resid="Pane.Url" lifetime="long"/></Runtimes>
        <DesktopFormFactor>
          <GetStarted><Title resid="Start.L"/><Description resid="Start.T"/><LearnMoreUrl resid="Help.Url"/></GetStarted>
          <FunctionFile resid="Pane.Url"/>
          <ExtensionPoint xsi:type="PrimaryCommandSurface">
            <CustomTab id="OpenTypeTab">{groups}
              <Label resid="Tab.L"/>
            </CustomTab>
          </ExtensionPoint>
        </DesktopFormFactor>
      </Host>
    </Hosts>
    <Resources>
      <bt:Images>{''.join(f'<bt:Image id="{k}" DefaultValue="{BASE}{v}"/>' for k, v in imgs.items())}</bt:Images>
      <bt:Urls><bt:Url id="Pane.Url" DefaultValue="{BASE}word.html"/><bt:Url id="Help.Url" DefaultValue="{BASE}index.html#help"/></bt:Urls>
      <bt:ShortStrings>{''.join(f'<bt:String id="{k}" DefaultValue="{E(v)}"/>' for k, v in short.items())}</bt:ShortStrings>
      <bt:LongStrings>{''.join(f'<bt:String id="{k}" DefaultValue="{E(v)}"/>' for k, v in long_.items())}</bt:LongStrings>
    </Resources>
  </VersionOverrides>
  <ExtendedOverrides Url="{BASE}shortcuts.json"></ExtendedOverrides>
</OfficeApp>
''')

# 啟動文件：沿用微軟 office-addin-dev-settings（MIT）的範本，打開就會載入插件
import zipfile
with zipfile.ZipFile('tools/launch-template.docx') as z, zipfile.ZipFile('Start-OpenType.docx', 'w', zipfile.ZIP_DEFLATED) as out:
    for n in z.namelist():
        d = z.read(n)
        if n.endswith('/webextension.xml'): d = d.replace(b'00000000-0000-0000-0000-000000000000', GUID.encode()).replace(b'1.0.0.0', VERSION.encode())
        out.writestr(n, d)

keys = [('toggleTex', '切換 TeX', 'J'), ('showEditor', '打開算式編輯器', 'Q'), ('editSelected', '修改選取的算式', 'U')]
json.dump({'actions': [{'id': i, 'type': 'ExecuteFunction', 'name': n} for i, n, _ in keys],
           'shortcuts': [{'action': i, 'key': {'default': 'Ctrl+Alt+' + k, 'mac': 'Command+Shift+' + k}} for i, _, k in keys]},
          open('shortcuts.json', 'w', encoding='utf8'), ensure_ascii=False, indent=2)

if '--icons' in sys.argv:
    from playwright.sync_api import sync_playwright
    os.makedirs('icons', exist_ok=True)
    P = lambda d, c='#424242': f'<path d="{d}" stroke="{c}"/>'
    BLUE = '#185abd'  # Word 藍
    LINE = {'Inline': P('M2 6h20M2 18h20') + P('M9 9.500l6 5M15 9.500l-6 5', BLUE), 'Display': P('M2 4h20M2 20h20') + P('M8 9h8v6H8z', BLUE), 'Number': P('M2 8h12v8H2z') + P('M18.500 7q-2 5 0 10M21 7q2 5 0 10', BLUE),
            'Edit': P('M2 14l3-2 4 8 5-17h8') + P('M13 10l7 9M20 10l-7 9', BLUE), 'Toggle': P('M2 7h18M16 3l4 4-4 4') + P('M22 17H4M8 13l-4 4 4 4', BLUE),
            'Modify': P('M3 21l2-6L16 4l4 4L9 19z') + P('M13 21h8', BLUE), 'All': P('M5 2h14v20H5z') + P('M9 8h6M9 12h6M9 16h6', BLUE)}
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={'width': 100, 'height': 100})
        g.set_content('<body style="margin:0;background:transparent"></body>')
        for f in ('mtef.js', 'convert.js', 'vendor/tex-svg-full.js'): g.add_script_tag(path=f)
        g.evaluate('Eq.ready()')
        def shot(name, svg, fill=1):
            for s in (16, 32, 80):
                g.evaluate('([v,s,f])=>{document.body.innerHTML=`<div id=o style="width:${s}px;height:${s}px;display:grid;place-items:center">${v}</div>`;const e=o.firstElementChild,k=Math.min(s/e.viewBox.baseVal.width,s/e.viewBox.baseVal.height*f,s*f/e.viewBox.baseVal.width*1.25);e.setAttribute("width",e.viewBox.baseVal.width*k);e.setAttribute("height",e.viewBox.baseVal.height*k)}', [svg, s, fill])
                g.locator('#o').screenshot(path=f'icons/{name.lower()}-{s}.png', omit_background=True)
        for n, d in LINE.items(): shot(n, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">{d}</svg>')
        for gr in ribbon:
            for m in gr['menus']: shot(m['id'], g.evaluate('t=>Eq.svg(t,{color:"#424242",size:12}).xml', m['icon']), 1.02 if m['id'] in ('TFra', 'TFen', 'TMat') else .74)
        b.close()
