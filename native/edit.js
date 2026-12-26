// 疊在文件游標處的編輯框。由 OpenTypeWord.dll 呼叫 ED.*
(function () {
'use strict';
const H = window.chrome?.webview?.hostObjects?.sync?.ed || window.EDMOCK, $ = id => document.getElementById(id), mf = $('mf');
const TIP = 'Enter 完成　Tab 下一格　Esc 取消';
MathLive.MathfieldElement.fontsDirectory = new URL('vendor/fonts', document.baseURI).href;
MathLive.MathfieldElement.soundsDirectory = null;
const saved = (k, d) => { try { return JSON.parse(localStorage.getItem('eq.o.' + k)) ?? d; } catch { return d; } };
let st = { pt: 12, color: '#000000' }, busy = false;
const tex = () => fromEdit(Eq.bigFrac(Eq.plain(mf.value).trim())); // 分數一律正常大小；上下標裡的才縮小
// 長除法在編輯時畫成「右括弧＋上橫線」，寫進文件前再轉回來
function grab(s, i) { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === '{') d++; else if (s[j] === '}' && !--d) return j; } return -1; }
function swap(s, from, open, close, tail) {
  let at = 0, i;
  while ((i = s.indexOf(from, at)) >= 0) {
    let b = i + from.length - 1; if (s[b] !== '{') { b = s.indexOf('{', b); } const e = grab(s, b); if (e < 0) break;
    if (tail && !s.startsWith(tail, e + 1)) { at = i + 1; continue; }
    s = s.slice(0, i) + open + s.slice(b, e + 1) + close + s.slice(e + 1 + (tail || '').length); at = i + open.length;
  }
  return s;
}
const toEdit = s => swap(s.replace(/\\enclose\{longdiv\}\s*(\[[^\]]*\])?\s*\{/g, '\\enclose{longdiv}\u0001{'), '\\enclose{longdiv}\u0001{', '\\left)\\overline', '\\right.');
const fromEdit = s => swap(s.replace(/\\left\)\s*\\overline\s*\{/g, '\\left)\\overline{').replace(/\}\s*\\right\s*\./g, '}\\right.'), '\\left)\\overline{', '\\enclose{longdiv}', '', '\\right.');
const wrapSel = s => s.replace(/#@(?![_^])/g, '#0');
function tip(s) { $('tip').textContent = s || TIP; $('tip').classList.toggle('bad', !!s); fit(); }
function fit() {
  requestAnimationFrame(() => { const b = $('box').getBoundingClientRect(), m = mf.getBoundingClientRect(), k = devicePixelRatio; H.Size(Math.ceil(b.width * k), Math.ceil(b.height * k), Math.ceil(m.height * k)); });
}
function changed() {
  const t = tex(), need = /\\hline/.test(t); $('pv').hidden = !need; // 表格橫線 MathLive 畫不出來，附上完成後的樣子
  if (need) try { $('pv').innerHTML = Eq.svg(t.replace(/\{\}/g, '{\\square}'), { size: st.css * .75 }).xml; } catch { $('pv').hidden = true; }
  tip();
}
function put(t) {
  const hole = /#[?@]/.test(t);
  mf.insert(toEdit(wrapSel(t)), { selectionMode: hole ? 'placeholder' : 'after', format: 'latex', focus: true }); changed();
}
async function xml(t) {
  if (saved('w-mode', 'img') === 'omml') {
    const o = Eq.omml(t, { display: false, size: Math.round(st.pt * 2), color: st.color === '#000000' ? '' : st.color.slice(1), font: saved('o-font', undefined) });
    if (!o.warn.length) return Eq.flatOpc(o.xml);
  }
  return Eq.picOpc(t, { size: st.pt, color: st.color, display: true });
}
function setup() {
  Eq.opt.slashParallel = saved('slash', true); Eq.opt.halfVec = saved('half', true);
  const { vec, overrightarrow, ...rest } = mf.macros;
  mf.macros = { ...rest, parallel: { def: '\\mathrel{/\\!/}', args: 0, captureSelection: true }, ray: '\\overrightarrow{#1}', hline: '\\rule{0em}{0em}' };
  mf.inlineShortcuts = { ...mf.inlineShortcuts, '//': '\\parallel', 'vec': '\\overrightharpoon{#?}', 'cases': '\\begin{cases}#?\\\\#?\\end{cases}', 'deg': '^{\\circ}' };
  mf.smartFence = true; mf.menuItems = []; mf.mathVirtualKeyboardPolicy = 'manual';
}
window.ED = {
  // o: {pt, css, color, tex, id, xml, wrap}
  async open(o) {
    await Eq.ready(); busy = false; st = o; setup(); mf.style.fontSize = o.css + 'px'; mf.style.color = o.color;
    let t = o.tex || ''; if (o.xml) { let why = ''; try { t = Eq.fromFlatOpc(o.xml) || ''; } catch (e) { why = '（' + e.message + '）'; } if (!t) { H.Fail('讀不出選取的算式，原來的內容沒有改動。' + why); return; } }
    if (o.ole) { st.color = window.Mtef.color() || '#000000'; mf.style.color = st.color; } // 舊 MathType 保留原來的顏色
    mf.setValue(toEdit(t), { silenceNotifications: true }); mf.executeCommand('moveToMathfieldEnd');
    const add = o.id ? EQS[o.id] : o.add; if (add) { if (o.wrap) { mf.setValue(o.wrap, { silenceNotifications: true }); mf.executeCommand('selectAll'); } put(add); }
    mf.focus(); changed();
  },
  insert(id, t) { put(id ? EQS[id] : t); mf.focus(); },
  // away：老師點到別處了，寫入後不要搶游標
  async commit(away) {
    if (busy) return; const t = tex(); if (!t.replace(/[{}\s]/g, '')) { H.Cancel(!!away); return; }
    try { Eq.mathml(t, true); } catch (e) { if (!away) { tip('還有語法錯誤：' + e.message); return; } }
    busy = true;
    try { H.Commit(await xml(t), !!away); } catch (e) { busy = false; tip('沒有寫入：' + e.message); }
  },
  async direct(o) { await Eq.ready(); st = o; setup(); busy = true; try { H.Commit(await xml(Eq.bigFrac(o.id ? EQS[o.id] : o.add)), false); } catch (e) { H.Fail(String(e.message)); } busy = false; },
};
mf.addEventListener('input', changed);
mf.addEventListener('keydown', e => {
  if (e.isComposing) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); H.Cancel(false); return; }
  if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); ED.commit(false); return; }
  if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); e.stopPropagation(); mf.executeCommand('addRowAfter'); changed(); return; }
  if (e.key === 'Tab' && !e.shiftKey && !/\\placeholder/.test(mf.value)) { // 沒有空格了：先到最後面，再按一次就完成
    e.preventDefault(); e.stopPropagation(); if (mf.position >= mf.lastOffset) ED.commit(false); else mf.position = mf.lastOffset; return;
  }
  if (!e.ctrlKey || e.altKey || e.shiftKey) return;
  const k = Palette.KEYS.find(k => k[0].slice(5) === e.key.toLowerCase()); if (!k) return;
  e.preventDefault(); e.stopPropagation(); put(k[1]);
}, true);
// 在最後面再按一次右鍵或 Tab，就離開算式回到文件
mf.addEventListener('move-out', e => { if (e.detail?.direction === 'forward') { e.preventDefault(); ED.commit(false); } });
tip();
})();
