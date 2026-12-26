{
'use strict';
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('eq.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('eq.' + k, JSON.stringify(v)); } catch { } } };
let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2600); };

const mf = $('mf');
MathLive.MathfieldElement.fontsDirectory = new URL('vendor/fonts', document.baseURI).href;
MathLive.MathfieldElement.soundsDirectory = null;
let mjReady = false;
const show = t => {
  try {
    if (/\\hline|longdiv/.test(t)) return mjReady ? Eq.svg(t, { size: 12, color: 'currentColor', display: false }).xml : ''; // MathLive 不會畫表格橫線，改用 MathJax
    return MathLive.convertLatexToMarkup(t.replace(/\\parallel(?![a-z])/g, '\\mathrel{/\\!/}').replace(/\\ray(?![a-z])/g, '\\overrightarrow'));
  } catch { return Eq.esc(t); }
};
// 上下標接在前一個字後面；其他範本只包住選取的內容，沒選取就留空格
const wrapSel = s => s.replace(/#@(?![_^])/g, '#0');
function setOpt() {
  Eq.opt.slashParallel = $('slash').checked; Eq.opt.halfVec = $('half').checked;
  if (!mf.isConnected || !mf.shadowRoot) return;
  try { const { vec, overrightarrow, ...rest } = mf.macros; mf.macros = { ...rest, ray: '\\overrightarrow{#1}', hline: '\\rule{0em}{0em}' }; } catch { }
}

/* ---------- 按鈕盤（內容在 palette.js） ---------- */
const { PIN, SYMBOLS, TEMPLATES, TABS: LEVELS } = Palette;
let mode = 'compose', place = null; // Word 裡預設 direct：按鈕直接寫進文件
let level = store.get('level', '高中'), topic = store.get('topic', {});
const blank = s => s.replace(/#[?@]/g, '{\\square}');
const insert = (tex, whole) => {
  if (mode === 'direct') return place(tex, true);
  mf.insert(wrapSel(tex), { selectionMode: /#[?@]/.test(tex) ? 'placeholder' : 'after', focus: true }); sync(); if (whole) toast('已放進編輯區'); };
function key([tex, name, view], label) {
  const b = document.createElement('button'), v = view || blank(tex);
  const m = show(/^[\^']/.test(v) ? '\\square' + v : v);
  b.title = name; b.setAttribute('aria-label', name);
  if (label) { b.innerHTML = '<i></i><span class="n"></span>'; b.firstChild.innerHTML = m; b.lastChild.textContent = name; if (/array|matrix|cases/.test(tex) && (tex.match(/&/g) || []).length > 5 || tex.replace(/\\[a-zA-Z]+|[{}#?]/g, '').length > 13 || (tex.match(/#[?@]/g) || []).length > 3 && /harpoon/.test(tex)) b.className = 'w'; }
  else b.innerHTML = m;
  b.onclick = () => insert(tex);
  return b;
}
function formula(name, tex, onDelete) {
  const li = document.createElement('li'), f = document.createElement('button'), x = document.createElement('button');
  f.className = 'f'; f.innerHTML = '<b></b><span></span>'; f.firstChild.textContent = name; f.lastChild.innerHTML = show(tex); if (!name) f.firstChild.remove();
  f.title = mode === 'direct' ? '插入文件' : '放進編輯區'; f.onclick = () => insert(tex, true);
  x.className = 'x'; const inWord = document.body.classList.contains('in-word');
  const dir = mode === 'direct';
  x.textContent = dir ? '修改' : inWord ? '插入' : '複製'; x.title = dir ? '先放進編輯區修改' : inWord ? '直接插入 Word' : '複製到 Word'; x.setAttribute('aria-label', x.title + '：' + (name || tex));
  x.onclick = () => { if (dir) { setMode('compose'); load(tex); } else direct(tex); }; li.append(f, x);
  if (onDelete) { const d = document.createElement('button'); d.className = 'x'; d.textContent = '×'; d.setAttribute('aria-label', '刪除'); d.onclick = onDelete; li.append(d); }
  return li;
}
const head = s => { const li = document.createElement('li'), h = document.createElement('h3'); h.textContent = s; li.style.cssText = 'border:0;padding-top:10px'; li.append(h); return li; };
function put3(t, f) {
  const two = t.filter(x => /#[?@]/.test(x[0])), one = t.filter(x => !/#[?@]/.test(x[0]));
  $('tiles').replaceChildren(...two.map(x => key(x, true))); $('syms').replaceChildren(...one.map(x => key(x))); $('forms').replaceChildren(...f);
}
function drawPal() {
  if (level !== '我的' && !LEVELS[level]) level = '高中';
  const q = $('q').value.trim().toLowerCase();
  $('levels').innerHTML = [...Object.keys(LEVELS), '我的'].map(k => `<button aria-pressed="${!q && k === level}">${k}</button>`).join('');
  if (q) { // 搜尋全部單元
    $('topics').replaceChildren(); const t = [], f = [], seen = new Set();
    for (const lv in LEVELS) for (const tp in LEVELS[lv]) {
      const hit = tp.includes(q);
      LEVELS[lv][tp].t.forEach(x => { if ((hit || x[1].toLowerCase().includes(q)) && !seen.has(x[0])) { seen.add(x[0]); t.push(x); } });
      LEVELS[lv][tp].f.forEach(x => { if ((hit || x[0].toLowerCase().includes(q)) && !seen.has(x[1])) { seen.add(x[1]); f.push(formula(...x)); } });
    }
    for (const g of [...TEMPLATES, ...SYMBOLS]) g[2].forEach(x => { if ((g[0].includes(q) || x[1].toLowerCase().includes(q)) && !seen.has(x[0])) { seen.add(x[0]); t.push(x); } });
    put3(t, t.length || f.length ? f : [head('找不到。試試較短的關鍵字，例如「餘弦」「矩陣」。')]); return;
  }
  if (level === '我的') {
    $('topics').replaceChildren();
    put3([], [head('常用'), ...(favs.length ? favs.map((t, i) => formula('', t, () => { favs.splice(i, 1); store.set('favs', favs); drawPal(); })) : [note('組好算式後按星號，就會留在這裡。')]),
      head('最近用過'), ...(hist.length ? hist.map((t, i) => formula('', t, () => { hist.splice(i, 1); store.set('hist', hist); drawPal(); })) : [note('插入或複製過的算式會出現在這裡。')])]);
    return;
  }
  const L = LEVELS[level], tp = L[topic[level]] ? topic[level] : Object.keys(L)[0];
  $('topics').innerHTML = Object.keys(L).map(k => `<button role="tab" aria-selected="${k === tp}">${k}</button>`).join('');
  put3(L[tp].t, L[tp].f.map(x => formula(...x)));
}
const note = s => { const li = document.createElement('li'); li.className = 'dim'; li.style.padding = '10px 0'; li.textContent = s; return li; };
// 符號盤與範本盤：按一下在下方展開，再按一下收起；選完自動收起
let open = null;
function pop(btn, g, big) {
  if (open) open.setAttribute('aria-expanded', false);
  if (!btn || open === btn) { open = null; $('pop').hidden = true; return; }
  open = btn; btn.setAttribute('aria-expanded', true); $('pop').hidden = false; $('pop').className = big ? 'big' : '';
  $('pop').replaceChildren(...g[2].map(x => { const b = key(x, big), run = b.onclick; b.onclick = () => { pop(); run(); }; return b; }));
}
function drawPals() {
  for (const [id, list, big] of [['sy', SYMBOLS, false], ['tp', TEMPLATES, true]]) $(id).replaceChildren(...list.map(g => {
    const b = document.createElement('button'); b.innerHTML = '<i></i><span class="n"></span>'; b.firstChild.innerHTML = show(g[1]); b.lastChild.textContent = g[0];
    b.setAttribute('aria-expanded', false); b.title = g[0]; b.onclick = () => pop(b, g, big); return b;
  }));
}
function setMode(m) {
  mode = m; document.body.classList.toggle('direct', m === 'direct');
  document.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); store.set('mode', m); drawPal();
}
$('mode').onclick = e => { const m = e.target.dataset.m; if (m) setMode(m); };
drawPals();
$('pin').replaceChildren(...PIN.map(x => key(x)));
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) { level = b.textContent; store.set('level', level); $('q').value = ''; drawPal(); } };
$('topics').onclick = e => { const b = e.target.closest('button'); if (b) { topic[level] = b.textContent; store.set('topic', topic); drawPal(); } };
$('q').oninput = drawPal;
$('mx').onclick = e => { const c = e.target.dataset.cmd; if (c) { mf.executeCommand(c); mf.focus(); sync(); } };

/* ---------- 編輯器同步 ---------- */
const plain = s => s.replace(/\\placeholder(\[[^\]]*\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g, '{$2}').replace(/\\mleft/g, '\\left').replace(/\\mright/g, '\\right').replace(/\\differentialD\s?/g, 'd').replace(/\\exponentialE\s?/g, 'e').replace(/\\imaginaryI\s?/g, 'i').replace(/\\lparen\s?/g, '(').replace(/\\rparen\s?/g, ')').replace(/\\overarc\b/g, '\\overparen');
let ok = true;
function check() {
  const t = $('src').value.trim(); ok = true; $('err').textContent = '';
  $('mx').hidden = !/\\begin\{/.test(t); $('pv').hidden = !/\\hline/.test(t);
  if (t) try { Eq.mathml(t, true); if (!$('pv').hidden) $('pv').lastElementChild.innerHTML = show(t.replace(/\{\}/g, '{\\square}')); } catch (e) { ok = false; $('err').textContent = '語法有誤：' + e.message; }
}
function sync() { $('src').value = plain(mf.getValue('latex-expanded').includes('\\error') ? mf.value : mf.value); store.set('cur', $('src').value); check(); }
mf.addEventListener('input', sync);
$('src').addEventListener('input', () => {
  let v = $('src').value;
  if (/<(\w+:)?math[\s>]/.test(v)) try { v = $('src').value = Eq.importAny(v); toast('已把 MathML 轉成 LaTeX'); } catch { }
  mf.setValue(v.replace(/^\s*\$\$?|\$\$?\s*$/g, ''), { silenceNotifications: true }); store.set('cur', v); check();
});
function load(t) { mf.setValue(t, { silenceNotifications: true }); $('src').value = t; store.set('cur', t); check(); }
function cur() {
  let t = Eq.importAny($('src').value);
  if (!t) { toast('先輸入算式'); return null; }
  check(); if (!ok) { toast('LaTeX 語法有誤，請先修正'); return null; }
  return $('big').checked ? Eq.bigFrac(t) : t;
}
$('undo').onclick = () => { mf.executeCommand('undo'); sync(); }; $('redo').onclick = () => { mf.executeCommand('redo'); sync(); };
$('clear').onclick = () => { load(''); setTimeout(() => mf.focus(), 30); };

/* ---------- 常用與最近 ---------- */
let favs = store.get('favs', []), hist = store.get('hist', []);
const lists = () => { if (level === '我的') drawPal(); };
const remember = t => { hist = [t, ...hist.filter(x => x !== t)].slice(0, 15); store.set('hist', hist); lists(); };
$('save').onclick = () => { const t = cur(); if (!t) return; favs = [t, ...favs.filter(x => x !== t)]; store.set('favs', favs); lists(); toast('已加入「我的」'); };

/* ---------- 輸出 ---------- */
const dl = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function saveFile(name, blob) {
  if (dl) {
    const d = await dl; if (!d) { toast('這個檢視畫面不能下載，請在 claude.ai 開啟此頁'); return; }
    try { await d.save({ filename: name, data: blob }); toast('已存檔 ' + name); } catch { toast('沒有存檔'); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('已存檔 ' + name);
}
async function copy(s, msg) {
  try { await navigator.clipboard.writeText(s); }
  catch { const t = document.createElement('textarea'); t.value = s; document.body.append(t); t.select(); const r = document.execCommand('copy'); t.remove(); if (!r) { toast('瀏覽器擋下複製，請從原始碼欄位手動複製'); return; } }
  toast(msg);
}
const image = t => Eq.svg(t, { size: Math.min(96, Math.max(6, +$('size').value || 12)), color: $('color').value });
const act = f => async () => { const t = cur(); if (!t) return; try { await f(t); remember(t); } catch (e) { toast('失敗：' + e.message); } };
const toWord = t => copy(Eq.mathml(t, true).replace(/\s*data-mjx-[\w-]+="[^"]*"/g, '').replace(/>\s+</g, '><'), '已複製，到 Word 按 Ctrl+V');
$('c-word').onclick = act(toWord);
$('c-tex2').onclick = () => $('c-tex').click();
// 公式列右側的按鈕：在 Word 裡直接插入，網頁上則複製
let direct = async t => { try { await toWord(t); remember(t); } catch (e) { toast('失敗：' + e.message); } };
$('c-tex').onclick = act(t => { const w = $('wrap').value; t = Eq.outTex(t); return copy(w === '\\(' ? '\\(' + t + '\\)' : w + t + w, '已複製 LaTeX'); });
$('c-png').onclick = act(async t => {
  if (!window.ClipboardItem) throw Error('瀏覽器不支援複製圖片，請改用存 PNG');
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': Eq.png(image(t), 600, '#ffffff') })]); toast('已複製圖片');
});
$('d-png').onclick = act(async t => saveFile('equation.png', await Eq.png(image(t))));
$('d-svg').onclick = act(t => saveFile('equation.svg', new Blob([image(t).xml], { type: 'image/svg+xml' })));
$('d-docx').onclick = act(async t => {
  const z = new JSZip(), { xml, warn } = Eq.omml(t, { display: true, size: Math.round((+$('size').value || 12) * 2) });
  if (warn.length) throw Error(warn.join('、') + ' 無法存成 Word 方程式，請用圖片');
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>', { createFolders: false });
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body><w:p><m:oMathPara>${xml}</m:oMathPara></w:p></w:body></w:document>`, { createFolders: false });
  return saveFile('equation.docx', await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }));
});

/* ---------- 整份 Word 轉換 ---------- */
let queue = Promise.resolve();
const conv = files => { for (const f of files) queue = queue.then(() => one(f)); };
async function one(f) {
  const box = document.createElement('div'); box.className = 'res'; const h = document.createElement('h3'); h.textContent = f.name; const p = document.createElement('p'); p.textContent = '轉換中…'; box.append(h, p); $('results').prepend(box);
  try {
    if (!/\.docx$/i.test(f.name)) throw Error('只支援 .docx；.doc 請先在 Word 另存成 .docx');
    await Eq.ready(); await new Promise(r => setTimeout(r));
    const to = document.querySelector('[name=to]:checked').value;
    const { blob, log } = await Eq.docx(await f.arrayBuffer(), { from: { tex: $('f-tex').checked && to !== 'tex', mt: $('f-mt').checked, omml: $('f-omml').checked && to !== 'omml', img: $('f-img').checked && to !== 'img' }, to, font: $('o-font').value, number: $('o-num').checked, bigFrac: $('o-big').checked });
    const good = log.filter(l => l.ok), bad = log.filter(l => !l.ok), note = good.filter(l => l.msg);
    p.textContent = log.length ? `轉換 ${good.length} 個算式` + (bad.length ? `，${bad.length} 個失敗並保留原樣` : '') + '。' : '沒有找到要轉換的算式，請檢查右側勾選的來源。';
    if (good.length) { const b = document.createElement('button'); b.className = 'go'; b.textContent = '下載轉換後的檔案'; b.onclick = () => saveFile(f.name.replace(/\.docx$/i, '') + '_eq.docx', blob); box.append(b); }
    if (bad.length || note.length) {
      const t = document.createElement('table'); t.style.marginTop = '10px';
      [...bad, ...note].slice(0, 200).forEach(l => { const r = t.insertRow(), a = r.insertCell(), c = r.insertCell(); a.textContent = l.ok ? '改用圖片' : '失敗'; if (!l.ok) a.className = 'bad'; const code = document.createElement('code'); code.textContent = l.tex; c.append(code, document.createElement('br'), l.msg); });
      box.append(t);
    }
  } catch (e) { p.textContent = '無法處理：' + e.message; p.className = 'bad'; }
}
$('files').onchange = e => { conv([...e.target.files]); e.target.value = ''; };
for (const ev of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(ev, e => { e.preventDefault(); $('drop').classList.toggle('over', ev === 'dragover'); if (ev === 'drop') conv([...e.dataTransfer.files]); });
document.querySelectorAll('[name=to]').forEach(r => r.addEventListener('change', () => { if (!r.checked) return; const v = r.value; if (v === 'tex') { $('f-tex').checked = false; $('f-omml').checked = $('f-img').checked = true; } else { $('f-tex').checked = true; if (v === 'omml') $('f-omml').checked = false; else $('f-img').checked = false; } }));

/* ---------- 分頁、設定、快速鍵 ---------- */
const view = v => { if (!$('v-' + v)) v = 'edit'; document.querySelectorAll('.top button').forEach(b => { const on = b.dataset.view === v; b.setAttribute('aria-selected', on); $('v-' + b.dataset.view).hidden = !on; }); };
document.querySelector('.top').onclick = e => { const v = e.target.dataset.view; if (v) { view(v); try { history.replaceState(null, '', '#' + v); } catch { } } };
addEventListener('hashchange', () => view(location.hash.slice(1)));
for (const id of ['wrap', 'size', 'color', 'big', 'slash', 'half', 'o-big', 'o-num', 'o-font', 'w-mode']) {
  const e = $(id), k = e.type === 'checkbox' ? 'checked' : 'value', s = store.get('o.' + id, null); if (s !== null) e[k] = s;
  e.addEventListener('change', () => { store.set('o.' + id, e[k]); setOpt(); });
}
setOpt();
const KEYS = [['ctrl+f', '\\dfrac{#@}{#?}', '分數'], ['ctrl+r', '\\sqrt{#@}', '根號'], ['ctrl+h', '#@^{#?}', '上標'], ['ctrl+l', '#@_{#?}', '下標'], ['ctrl+j', '#@_{#?}^{#?}', '上下標'], ['ctrl+9', '\\left(#@\\right)', '小括號'], ['ctrl+[', '\\left[#@\\right]', '中括號'], ['ctrl+i', '\\int_{#?}^{#?}{#?}\\,dx', '定積分'], ['ctrl+m', '\\begin{bmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{bmatrix}', '3×3 矩陣']];
const WKEYS = [['Alt、O T、F', 'Word 內：分數（R 根號、H 次方、L 下標、V 向量）'], ['Alt、O T、J', 'Word 內：$…$ 與方程式互換'], ['Alt、O T、U', 'Word 內：修改游標所在的算式'], ['Alt、O T、E', 'Word 內：打開編輯工具列']];
const TYPED = [['/', '分數'], ['^', '次方'], ['_', '下標'], ['sqrt', '根號'], ['pi、theta、alpha', '希臘字母'], ['<=、>=、!=', '≤、≥、≠'], ['//', '平行'], ['vec', '向量（半箭頭）'], ['\\ray', '射線（全箭頭）'], ['Tab', '跳到下一格'], ['\\', '輸入 LaTeX 指令']];
$('keys').innerHTML = [...KEYS.map(k => [k[0].replace('ctrl', 'Ctrl').replace(/\+(.)$/, (m, c) => '+' + c.toUpperCase()), k[2]]), ...WKEYS, ...TYPED].map(([a, b]) => `<tr><td><kbd>${Eq.esc(a)}</kbd></td><td>${b}</td></tr>`).join('');
mf.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
  const k = KEYS.find(k => k[0].slice(5) === e.key.toLowerCase()); if (!k) return;
  e.preventDefault(); e.stopPropagation(); mf.insert(wrapSel(k[1]), { selectionMode: 'placeholder', focus: true }); sync();
}, true);

/* ---------- Word 插件 ---------- */
async function word() {
  const say = s => { $('w-msg').textContent = s; };
  const run = f => async () => { try { await Word.run(f); } catch (e) { say('失敗：' + e.message); console.error(e); } };
  const toB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const pane = () => Office.addin?.showAsTaskpane?.().catch(() => { });

  // 功能區按鈕與快速鍵。要在 onReady 前登記，Word 才找得到
  const acts = {
    showEditor: () => pane(),
    toggleTex: () => toggle(false)(),
    editSelected: async () => { await pane(); await read(); },
    convertAll: async () => { await pane(); await convertDoc(); },
  };
  const ribbon = { eqInline: () => place('#?', true), eqDisplay: () => block('#?'), eqNumber: () => block('#?\\tag{#?}') };
  for (const k of Object.keys(ribbon)) acts[k] = async () => { await booted; return ribbon[k](); };
  Palette.RIBBON.forEach(g => g.menus.forEach(m => m.items.forEach((x, i) => { acts['ins' + m.id + i] = async () => { if (!ribbon['ins' + m.id + i]) await booted; return ribbon['ins' + m.id + i](); }; })));
  let up; const booted = new Promise(r => { up = r; });
  for (const k in acts) Office.actions?.associate(k, async ev => { try { await acts[k](); } finally { ev?.completed?.(); } });
  const inf = await Office.onReady(); if (inf.host !== 'Word') return;
  await Eq.ready();
  document.body.classList.add('in-word');
  // 深淺色跟著 Word 的佈景主題，不跟 Windows
  const th = Office.context?.officeTheme, bg = th?.bodyBackgroundColor || '', lum = /^#[0-9a-f]{6}$/i.test(bg) ? parseInt(bg.slice(1, 3), 16) * .3 + parseInt(bg.slice(3, 5), 16) * .59 + parseInt(bg.slice(5), 16) * .11 : 255;
  document.documentElement.dataset.theme = lum < 128 ? 'dark' : 'light';
  if (bg && lum < 255) document.body.style.setProperty('--panel', bg);

  async function put(rng, tex, disp, size, color) {
    const col = color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#000000', asPic = $('w-mode').value === 'img';
    if (!asPic) {
      const o = Eq.omml(tex, { display: disp, size: size ? Math.round(size * 2) : 0, color: col === '#000000' ? '' : col.slice(1), font: $('o-font').value });
      if (!o.warn.length) { return rng.insertOoxml(Eq.flatOpc(disp ? `<m:oMathPara>${o.xml}</m:oMathPara>` : o.xml), 'Replace'); }
    }
    const sv = Eq.svg(tex, { size: size || 12, color: col, display: disp }), png = new Uint8Array(await (await Eq.png(sv)).arrayBuffer());
    const pic = rng.insertInlinePictureFromBase64(toB64(png), 'Replace');
    pic.altTextDescription = Eq.ALT + tex; pic.lockAspectRatio = false; pic.width = sv.w; pic.height = sv.h; return pic;
  }
  place = (t, blankOk) => run(async c => {
    const r = c.document.getSelection(); r.load('font/size,font/color'); await c.sync();
    const hole = /#[?@]/.test(t), g = await put(r, blankOk ? Eq.template(t) : t, false, r.font.size, r.font.color); await c.sync();
    if (!hole && g?.select) try { g.select('End'); await c.sync(); } catch { } // 游標停在剛插入的內容後面，可以接著打
    if (!hole) remember(t); say(hole ? '已插入，點虛線框填入內容。' : '已插入。');
  })();
  // 獨立成行、置中；有編號時編號靠右
  const block = t => run(async c => {
    const r = c.document.getSelection(); r.load('font/size,font/color'); await c.sync();
    const x = Eq.omml(Eq.template(t), { display: true, size: Math.round((r.font.size || 12) * 2), font: $('o-font').value }).xml;
    r.insertOoxml(Eq.flatOpc(`<m:oMathPara>${x}</m:oMathPara>`), 'Replace'); await c.sync(); say('已插入，點虛線框填入內容。');
  })();
  direct = t => place($('big').checked ? Eq.bigFrac(t) : t);
  // 功能區選單：直接插入範本，空格留給老師在 Word 裡填
  Palette.RIBBON.forEach(g => g.menus.forEach(m => m.items.forEach(([, tex], i) => { ribbon['ins' + m.id + i] = () => place(tex, true); })));
  $('w-insert').onclick = () => {
    const t = cur(); if (!t) return;
    place(t);
  };
  const selected = async c => { const x = c.document.getSelection().getOoxml(); await c.sync(); return Eq.fromFlatOpc(x.value); };
  const read = run(async c => { const t = await selected(c); if (t) { setMode('compose'); load(t); say('已讀入，改好後按「插入到 Word」取代原算式。'); mf.focus(); } else say('請先在 Word 裡選取一個算式。'); });
  $('w-read').onclick = read;

  // 同 MathType 的 Toggle TeX：$…$ → 方程式；選到的是方程式就還原成 $…$
  function toggle(whole) {
    return run(async c => {
      const sel = c.document.getSelection(); sel.load('text,isEmpty');
      const ps = (whole ? c.document.body : sel).paragraphs; ps.load('items/text'); await c.sync();
      const only = !whole && !sel.isEmpty ? sel.text : null, bad = []; let n = 0;
      for (const p of ps.items) {
        Eq.TEXRE.lastIndex = 0; let m; const seen = new Map();
        while ((m = Eq.TEXRE.exec(p.text))) {
          if (m[4] !== undefined && Eq.money(m[4])) { Eq.TEXRE.lastIndex = m.index + 1; continue; }
          if (only !== null && ps.items.length === 1 && !only.includes(m[0])) continue;
          seen.set(m[0], [(m[1] ?? m[2] ?? m[3] ?? m[4]).trim(), (m[1] ?? m[2]) !== undefined && p.text.trim() === m[0]]);
        }
        for (const [raw, [tex, disp]] of seen) {
          const q = raw.replace(/\^/g, '^^'); if (q.length > 255) { bad.push(tex.slice(0, 30) + '…（太長，請用「轉換整份文件」）'); continue; }
          try { Eq.mathml(tex, disp); } catch (e) { bad.push(tex + '（' + e.message + '）'); continue; }
          const f = p.search(q, { matchCase: true }); f.load('items/font/size,items/font/color'); await c.sync();
          for (const r of [...f.items].reverse()) { await put(r, tex, disp, r.font.size, r.font.color); n++; }
          await c.sync();
        }
      }
      if (!n && !bad.length && !whole && !sel.isEmpty) {
        const t = await selected(c);
        if (t) { sel.insertText('$' + Eq.outTex(t) + '$', 'Replace'); await c.sync(); say('已還原成 LaTeX。'); return; }
      }
      say((n ? `轉換 ${n} 個算式。` : bad.length ? '' : '這裡沒有 $…$ 算式。') + (bad.length ? `有 ${bad.length} 個無法轉換：${bad.join('；')}` : ''));
    });
  }
  $('w-sel').onclick = toggle(false);

  // 整份文件（含頁首、表格、MathType 物件）：讀出目前內容，轉好後開成新文件，原檔不動
  function docBytes() {
    return new Promise((ok, no) => Office.context.document.getFileAsync(Office.FileType.Compressed, { sliceSize: 4194304 }, r => {
      if (r.status !== 'succeeded') return no(Error(r.error.message));
      const f = r.value, out = new Uint8Array(f.size); let at = 0;
      const next = i => { if (i === f.sliceCount) { f.closeAsync(); return ok(out); } f.getSliceAsync(i, s => { if (s.status !== 'succeeded') { f.closeAsync(); return no(Error(s.error.message)); } out.set(s.value.data, at); at += s.value.data.length; next(i + 1); }); };
      next(0);
    }));
  }
  async function convertDoc() {
    say('轉換中…'); $('w-all').disabled = true;
    try {
      const { blob, log } = await Eq.docx(await docBytes(), { from: { tex: true, mt: true }, to: $('w-mode').value, font: $('o-font').value, number: $('o-num').checked, bigFrac: $('o-big').checked });
      const n = log.filter(l => l.ok).length, bad = log.filter(l => !l.ok);
      if (n) { const b = toB64(new Uint8Array(await blob.arrayBuffer())); await Word.run(async c => { c.application.createDocument(b).open(); await c.sync(); }); }
      say((n ? `轉換 ${n} 個算式，已開成新文件，原文件沒有改動。` : '沒有找到 $…$ 或 MathType 算式。') + (bad.length ? `有 ${bad.length} 個無法轉換並保留原樣：${bad.map(l => l.tex + '（' + l.msg + '）').join('；')}` : ''));
    } catch (e) { say('失敗：' + e.message + '。可改用上方「轉換 Word 檔」分頁。'); }
    $('w-all').disabled = false;
  }
  $('w-all').onclick = convertDoc;
  setMode(store.get('mode', 'direct')); up();
}

/* ---------- 啟動 ---------- */
drawPal(); view(location.hash.slice(1) || 'edit');
if (!document.body.classList.contains('in-word') && innerWidth > 900) $('d-src').open = true;
mf.addEventListener('mount', setup, { once: true });
function setup() {
  mf.macros = { ...mf.macros, parallel: { def: '\\mathrel{/\\!/}', args: 0, captureSelection: true } };
  mf.inlineShortcuts = { ...mf.inlineShortcuts, '//': '\\parallel', 'vec': '\\overrightharpoon{#?}', 'cases': '\\begin{cases}#?\\\\#?\\end{cases}', 'deg': '^{\\circ}' };
  setOpt(); mf.placeholder = '\\text{按按鈕，或直接打字}'; mf.smartFence = true; mf.menuItems = [];
}
if (mf.isConnected && mf.shadowRoot) try { setup(); } catch { }
$('src').value = store.get('cur', ''); mf.setValue($('src').value, { silenceNotifications: true });
Eq.ready().then(() => { mjReady = true; drawPal(); check(); });
if (window.Office) word().catch(() => toast('無法連上 Word'));
}
