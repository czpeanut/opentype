"""產生 Windows 版（native/）：功能區、算式資料、圖樣、DLL 與安裝檔。
改完 palette.js 後執行：python3 tools/build_native.py
需要 node、playwright、mcs（mono）、makensis，以及 native/lib/ 的 WebView2 元件。"""
import json, os, re, shutil, subprocess, base64, glob
from html import escape as E
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = 'native/pkg'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT + '/img')
VIEW = {'射線': r'\ray{\square}', '粗體': r'\mathbf{x}', '刪節號（下）': r',\ldots,'}
P = json.loads(subprocess.check_output(['node', '-e', "require('./palette.js');console.log(JSON.stringify(globalThis.Palette))"]))
vec = r'\overrightharpoon{#@}'
eqs, pics = {}, {}   # id -> (tex, block) ; 圖檔名 -> (顯示用 LaTeX, 寬, 高)
seq = 0
def eq(tex, block=False):
    for k, v in eqs.items():
        if v == (tex, block): return k
    k = f'e{len(eqs)}'; eqs[k] = (tex, block); return k
def pic(tex, view, w, h):
    key = (view or re.sub(r'#[?@]', r'{\\square}', tex), w, h)
    for k, v in pics.items():
        if v == key: return k
    k = f'g{len(pics)}'; pics[k] = key; return k
def uid(p):
    global seq; seq += 1; return f'{p}{seq}'
def item(x, w, h, label=False):
    tex, name, view = x[0], x[1], VIEW.get(x[1]) or (x[2] if len(x) > 2 else None)
    # item 的 id 就帶著算式編號，按下時直接查表
    return f'<item id="{uid(eq(tex) + "_")}{"w" if label else ""}" image="{pic(tex, view, w, h)}" ' + (f'label="{E(name)}" ' if label else '') + f'screentip="{E(name)}"/>'
def gallery(label, icon, items, cols, w, h, tip, size=None, labels=False, key=None):
    return (f'<gallery id="{uid("gl")}" label="{E(label)}" image="{icon}" ' + (f'size="{size}" ' if size else '') + (f'keytip="{key}" ' if key else '')
            + f'screentip="{E(label)}" supertip="{E(tip)}" columns="{cols}" itemWidth="{w}" itemHeight="{h}" showItemLabel="{"true" if labels else "false"}" onAction="Pick">'
            + ''.join(item(x, w, h, labels) for x in items if x[1] != '圈號') + '</gallery>')
def button(i, label, tip, size='large', key=None):
    return f'<button id="{i}" label="{E(label)}" image="ic_{i}" size="{size}" onAction="Go" screentip="{E(label)}" supertip="{E(tip)}"' + (f' keytip="{key}"' if key else '') + '/>'

SYM = {'關係': 'yrel', '運算': 'yopr', '箭頭': 'yarr', '集合': 'yset', '幾何其他': 'ygeo'}
sy = {g[0]: g[2] for g in P['SYMBOLS']}; tp = {g[0]: g[2] for g in P['TEMPLATES']}
G = []
eq_big = [('Inline', '插入算式', '在游標處插入算式，和文字同一行。', 'I'), ('Display', '置中一行', '算式自己佔一行並置中。', 'D'), ('Number', '置中編號', '算式自己佔一行，右側自動編號 (1)、(2)。', 'N'), ('Edit', '編輯工具列', '在右側打開完整的編輯工具列：可輸入 LaTeX、修改算式、收藏常用。', 'E')]
G.append('<group id="gIn" label="插入">' + ''.join(button(*x[:3], key=x[3]) for x in eq_big) + '</group>')
KT = {'分數': 'F', '根號': 'R', '次方': 'H', '下標': 'L', '向量': 'V', '括號': '9'}
pin = P['PIN'][:5] + [[vec, '向量']] + P['PIN'][5:]
rows = ''
for r in range(3):
    b = ''
    for x in pin[r * 5:r * 5 + 5]:
        k = f' keytip="{KT[x[1]]}"' if x[1] in KT else ''
        b += f'<button id="{uid(eq(x[0]) + "_")}" image="{pic(x[0], x[2] if len(x) > 2 else None, 20, 20)}" label="{E(x[1])}" showLabel="false" screentip="{E(x[1])}" onAction="Go"{k}/>'
    rows += f'<box id="{uid("bx")}" boxStyle="horizontal">{b}</box>'
G.append(f'<group id="gPin" label="最常用">{rows}</group>')
s = ''.join(gallery(l, SYM[n] and 'ic_' + SYM[n], sy[n] + ex, 6, 28, 28, t) for n, l, ex, t in [
    ('關係', '關係', [], '等於、不等於、全等、相似、平行、垂直'), ('運算', '運算', [], '乘、除、正負、點乘'), ('箭頭', '箭頭邏輯', sy['邏輯'], '推得、等價、所以、因為'),
    ('集合', '集合', [], '屬於、交集、聯集、實數'), ('幾何其他', '幾何其他', sy['空格刪節'], '度、角、三角形、無限大、刪節號')])
s += gallery('希臘字母', 'ic_ygrk', sy['希臘小寫'] + sy['希臘大寫'], 6, 28, 28, 'α β θ π σ Δ')
G.append(f'<group id="gSym" label="符號">{s}</group>')
t = ''
for n, l, ic, ex, tip in [('分數根號', '分數根號', 'tfra', [], '分數、帶分數、根號、長除法、直式'), ('上下標', '上下標', 'tscr', [], '次方、下標、分數指數、對數'), ('括號', '括號聯立', 'tfen', [], '括號、絕對值、區間、聯立方程式'),
                          ('線與向量', '線與向量', 'tbar', tp['標示箭頭'] + sy['標記'], '向量、線段、直線、射線、弧'), ('總和極限', '總和積分', 'tsum', tp['積分'], '總和、極限、積分'), ('矩陣', '矩陣', 'tmat', [], '矩陣、行列式、增廣矩陣、增減表')]:
    wide = n == '矩陣'
    t += gallery(l, 'ic_' + ic, tp[n] + ex, 4, 104 if wide else 72, 68 if wide else 48, tip, 'large')
G.append(f'<group id="gTpl" label="範本">{t}</group>')
f = ''
for lv, ic in (('國中', 'fjun'), ('高中', 'fgeo')):
    inner = ''.join(gallery(u, 'ic_' + ic, [[x[1], x[0]] for x in v['f']], 1, 300, 46, f'{lv}{u}公式，點一下插入', labels=True) for u, v in P['TABS'][lv].items() if v['f'])
    f += f'<menu id="{uid("mn")}" label="{lv}公式" image="ic_{ic}" size="large" itemSize="normal" screentip="{lv}公式" supertip="依單元分類的常用公式，點一下插入。">{inner}</menu>'
G.append(f'<group id="gFor" label="常用公式">{f}</group>')
G.append('<group id="gCv" label="修改與轉換">' + button('Modify', '修改算式', '修改游標所在的算式，也可以直接雙擊算式。舊的 MathType 和 Word 方程式都能改。', key='U') + button('Toggle', '切換 TeX', '把目前段落或選取範圍的 $LaTeX$ 變成方程式；游標在方程式裡時還原成 LaTeX。', 'large', 'J') + button('All', '轉換整份', '把整份文件的 $LaTeX$ 與 MathType 算式轉成 Word 方程式，另開新文件，原檔不動。', key='A') + '</group>')
xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<customUI xmlns="http://schemas.microsoft.com/office/2006/01/customui" onLoad="Loaded" loadImage="Img"><ribbon><tabs>'
       '<tab id="tabOpenType" label="OpenType" insertAfterMso="TabHome" keytip="OT">' + '\n'.join(G) + '</tab></tabs></ribbon></customUI>')
open(OUT + '/ribbon.xml', 'w', encoding='utf8').write(xml)
for n in ('Inline', 'Display', 'Number', 'Edit', 'Modify', 'Toggle', 'All'): shutil.copy(f'icons/{n.lower()}-80.png', f'{OUT}/img/ic_{n}.png')
for n in ('yrel yopr yarr yset ygeo ygrk tfra tscr tfen tbar tsum tmat fjun fgeo').split(): shutil.copy(f'icons/{n}-80.png', f'{OUT}/img/ic_{n}.png')

eqs['Inline'] = ('#?', False); eqs['Display'] = ('#?', True); eqs['Number'] = (r'#?\tag{#?}', True)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 400, 'height': 300})
    g.set_content('<body style="margin:0;background:transparent"></body>')
    for x in ('mtef.js', 'convert.js', 'vendor/tex-svg-full.js', 'vendor/opentype.min.js'): g.add_script_tag(path=x)
    g.evaluate('F=>{window.OTFONT=async k=>Uint8Array.from(atob(F[k]),c=>c.charCodeAt(0)).buffer}', {k: base64.b64encode(open(f'vendor/times/{k}.ttf', 'rb').read()).decode() for k in ('r', 'i', 'b', 'bi')})
    g.evaluate('Eq.ready()')
    # 字級寫成基準 2000、顏色寫成 123456，插入時由 DLL 換成游標處的字級與顏色
    res = g.evaluate('''L=>L.map(([k,t,d])=>{const o=Eq.omml(Eq.template(t),{display:d,size:2000,color:'123456'});return [k,o.xml.replace(/[\\r\\n\\t]+/g,' '),o.warn]})''', [[k, *v] for k, v in eqs.items()])
    bad = [(k, eqs[k][0], w) for k, _, w in res if w]
    lines = ['\t'.join(('*', g.evaluate("Eq.flatOpc('@@')")))] + [f'{k}{"!" if eqs[k][1] else ""}\t' + (f'<m:oMathPara>{x}</m:oMathPara>' if eqs[k][1] else x) for k, x, _ in res]
    open(OUT + '/eq.txt', 'w', encoding='utf8').write('\n'.join(lines))
    for k, (v, w, h) in pics.items():
        r = g.evaluate('''([t,w,h])=>{const s=Eq.svg(t,{color:'#262626',size:12,display:true}),k0=96/72*(h>30&&w<200?1:1.15);
          document.body.innerHTML=`<div id=o style="width:${w*2}px;height:${h*2}px;display:grid;place-items:center">${s.xml}</div>`;
          const e=o.firstElementChild,vb=e.viewBox.baseVal,kx=k0*s.w/vb.width*2,k=Math.min(kx,(w*2-4)/vb.width,(h*2-4)/vb.height);
          e.setAttribute('width',vb.width*k);e.setAttribute('height',vb.height*k);e.style.verticalAlign='';e.style.overflow='visible';if(w>200)o.style.placeItems='center start'}''', [('\\square' + v) if re.match(r"[\^']", v) else v, w, h])
        g.locator('#o').screenshot(path=f'{OUT}/img/{k}.png', omit_background=True)
    b.close()
print(len(eqs), 'equations', len(pics), 'pictures', 'warn:', bad)

# 右側工具列頁面
W = OUT + '/web'; os.makedirs(W)
page = open('index.html', encoding='utf8').read()
open(W + '/word-local.html', 'w', encoding='utf8').write(page.replace('<title>', '<script src="host.js"></script>\n<title>', 1))
for f in ('app.js', 'convert.js', 'mtef.js', 'palette.js', 'native/host.js', 'native/edit.html', 'native/edit.js'): shutil.copy(f, W)
open(W + '/eqs.js', 'w', encoding='utf8').write('window.EQS=' + json.dumps({k: v[0] for k, v in eqs.items()}, ensure_ascii=False))
shutil.copytree('vendor', W + '/vendor')
for f in glob.glob('native/lib/*.dll'): shutil.copy(f, OUT)
for a in ('x64', 'x86'): shutil.copytree('native/lib/' + a, f'{OUT}/{a}')
L = 'native/lib/Microsoft.Web.WebView2.'
subprocess.check_call(['mcs', '-sdk:4.7.2-api', '-target:library', '-optimize+', f'-out:{OUT}/OpenTypeWord.dll', f'-r:{L}Core.dll', f'-r:{L}WinForms.dll', '-r:System.Windows.Forms.dll', '-r:System.Drawing.dll', '-r:Microsoft.CSharp.dll', 'native/OpenType.cs'])
subprocess.check_call(['makensis', '-V2', '-INPUTCHARSET', 'UTF8', 'native/setup.nsi'])
print('OpenType-Setup.exe', os.path.getsize('OpenType-Setup.exe') // 1024, 'KB')
