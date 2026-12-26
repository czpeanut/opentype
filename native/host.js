// 本機版：把 app.js 用到的 Word 功能接到 OpenTypeWord.dll
(function () {
'use strict';
const H = window.chrome?.webview?.hostObjects?.sync?.ot || window.OTMOCK, acts = {};
const get = s => { s = String(s ?? ''); if (s[0] === '!') throw Error(s.slice(1)); return s; };
const list = s => { const a = JSON.parse(get(s)).map(range); return { items: a, load() { } }; };
if (H?.Font || window.chrome?.webview) window.OTFONT = async k => { const s = String(H.Font(k) || ''); return s ? Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer : null; }; // 這台電腦的 Times New Roman
let later = [], wrote = false;
function range(i) {
  const h = i.h;
  return {
    text: i.text, isEmpty: i.empty, font: { size: i.size, color: i.color }, load() { },
    get paragraphs() { return list(H.Paragraphs(h)); },
    search: q => list(H.Find(h, q)),
    getOoxml: () => ({ value: get(H.GetXml(h)) }),
    insertOoxml(x) { get(H.InsertXml(h, x, true)); wrote = true; return {}; },
    insertText(t) { get(H.InsertText(h, t)); wrote = true; return {}; },
    insertInlinePictureFromBase64(b) { const p = {}; later.push(() => get(H.InsertPicture(h, b, p.altTextDescription || '', p.width, p.height))); wrote = true; return p; },
  };
}
const flush = async () => { const l = later; later = []; l.forEach(f => f()); };
const context = {
  sync: flush, application: { createDocument: b => ({ open: () => get(H.OpenCopy(b)) }) },
  document: { getSelection: () => range(JSON.parse(get(H.Selection()))), get body() { return range(JSON.parse(get(H.Body()))); } },
};
window.Word = { async run(f) {
  H.Begin(); wrote = false;
  try { const r = await f(context); await flush(); return r; }
  finally { later = []; H.End(); if (wrote && !document.activeElement?.closest?.('#mf,#src')) H.FocusDocument(); }
} };
window.Office = {
  actions: { associate(k, f) { acts[k] = f; } }, addin: { showAsTaskpane: async () => { } }, onReady: async () => ({ host: 'Word' }), FileType: { Compressed: 'compressed' },
  context: { officeTheme: H.Dark() ? { bodyBackgroundColor: '#262626' } : { bodyBackgroundColor: '#FFFFFF' }, document: { getFileAsync(t, o, done) {
    try {
      const u = Uint8Array.from(atob(get(H.Document())), c => c.charCodeAt(0));
      done({ status: 'succeeded', value: { size: u.length, sliceCount: 1, closeAsync() { }, getSliceAsync: (i, cb) => cb({ status: 'succeeded', value: { data: u } }) } });
    } catch (e) { done({ status: 'failed', error: e }); }
  } } },
};
try { if (localStorage.getItem('eq.o.w-mode') === null) localStorage.setItem('eq.o.w-mode', '"img"'); } catch { }
window.OT = { edit(t, whole) { H.Edit(t, !!whole); }, run: async k => { for (let i = 0; i < 200 && !document.body.classList.contains('in-word'); i++) await new Promise(r => setTimeout(r, 50)); await acts[k](); } };
addEventListener('DOMContentLoaded', () => {
  for (const id of ['w-read', 'w-sel']) document.getElementById(id).addEventListener('click', () => H.Whole(), true); // 游標點在算式裡就算選到
  const m = document.getElementById('w-msg'); new MutationObserver(() => H.Status(m.textContent)).observe(m, { childList: true, characterData: true, subtree: true });
});
})();
