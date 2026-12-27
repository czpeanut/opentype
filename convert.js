// LaTeX ↔ MathML ↔ Word 方程式（OMML）↔ 圖片，以及整份 .docx 處理
(function (root) {
'use strict';
const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kids = n => n ? [...n.childNodes].filter(x => x.nodeType === 1) : [];
const parseXml = s => {
  const d = new DOMParser().parseFromString(s, 'application/xml');
  if (d.getElementsByTagName('parsererror').length) throw Error('XML 格式錯誤');
  return d;
};

/* ================= 字元表 ================= */
const TABLE = `α alpha|β beta|γ gamma|δ delta|ε varepsilon|ϵ epsilon|ζ zeta|η eta|θ theta|ϑ vartheta|ι iota|κ kappa|λ lambda|μ mu|µ mu|ν nu|ξ xi|π pi|ϖ varpi|ρ rho|ϱ varrho|σ sigma|ς varsigma|τ tau|υ upsilon|φ varphi|ϕ phi|χ chi|ψ psi|ω omega
Γ Gamma|Δ Delta|Θ Theta|Λ Lambda|Ξ Xi|Π Pi|Σ Sigma|Υ Upsilon|Φ Phi|Ψ Psi|Ω Omega
× times|÷ div|± pm|∓ mp|· cdot|⋅ cdot|∙ bullet|∗ ast|∘ circ|• bullet|≤ le|≥ ge|≦ leqq|≧ geqq|⩽ leqslant|⩾ geqslant|≠ ne|≈ approx|≡ equiv|∼ sim|≅ cong|≃ simeq|∝ propto|≪ ll|≫ gg|≺ prec|≻ succ
∈ in|∉ notin|∋ ni|⊂ subset|⊃ supset|⊆ subseteq|⊇ supseteq|⊄ not\\subset|⊈ nsubseteq|∪ cup|∩ cap|∅ varnothing|∖ setminus|∀ forall|∃ exists|∄ nexists|¬ neg|∧ wedge|∨ vee|∴ therefore|∵ because
→ to|← leftarrow|↔ leftrightarrow|⇒ Rightarrow|⇐ Leftarrow|⇔ Leftrightarrow|↑ uparrow|↓ downarrow|↦ mapsto|⟶ longrightarrow|⟵ longleftarrow|⟹ implies|⟺ iff|⇌ rightleftharpoons|⇀ rightharpoonup|↗ nearrow|↘ searrow|⇄ rightleftarrows
∞ infty|∂ partial|∇ nabla|∠ angle|∡ measuredangle|△ triangle|∆ Delta|▵ triangle|□ square|◻ square|⊥ perp|∥ parallel|∦ nparallel|∣ mid|∤ nmid|⊙ odot|⊕ oplus|⊗ otimes|⊖ ominus|★ bigstar|⋆ star|◯ bigcirc|○ bigcirc|◇ diamond|⌒ frown|⌢ frown
… ldots|⋯ cdots|⋮ vdots|⋱ ddots|′ prime|″ prime\\prime|ℏ hbar|ℓ ell|ℜ Re|ℑ Im|ℵ aleph|℘ wp|∑ sum|∏ prod|∐ coprod|∫ int|∬ iint|∭ iiint|∮ oint|⋃ bigcup|⋂ bigcap|⋁ bigvee|⋀ bigwedge|√ surd
⌊ lfloor|⌋ rfloor|⌈ lceil|⌉ rceil|⟨ langle|⟩ rangle|〈 langle|〉 rangle|‖ Vert|← gets|ⅆ mathrm{d}|ⅇ mathrm{e}|ⅈ mathrm{i}|ı imath|ȷ jmath|† dagger|‡ ddagger`;
const CH = {};
TABLE.split(/[\n|]/).forEach(e => { const i = e.indexOf(' '); if (!(e.slice(0, i) in CH)) CH[e.slice(0, i)] = '\\' + e.slice(i + 1); });
Object.assign(CH, { '−': '-', '–': '-', '°': '^{\\circ}', 'º': '^{\\circ}', '{': '\\{', '}': '\\}', '%': '\\%', '#': '\\#', '&': '\\&', '$': '\\$', '_': '\\_', '~': '\\sim', '\\': '\\backslash', '’': "'", '∕': '/', '⁄': '/',
  '\u2061': '', '\u2062': '', '\u2063': '', '\u200B': '', '\u00A0': '\\ ', ' ': '\\ ', '\u2003': '\\quad', '\u2002': '\\enspace', '\u2004': '\\;', '\u2005': '\\;', '\u205F': '\\:', '\u2009': '\\,', '\u2006': '\\,', '\u200A': '\\,', '\u3000': '\\quad',
  'ℝ': '\\mathbb{R}', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}', 'ℂ': '\\mathbb{C}', 'ℙ': '\\mathbb{P}' });
const isCJK = c => /[\u2E80-\u303F\u3040-\u30FF\u3100-\u312F\u3400-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(c);
function join(a) {
  let o = '';
  for (const s of a) { if (!s) continue; if (/\\[a-zA-Z]+$/.test(o) && /^[a-zA-Z]/.test(s)) o += ' '; o += s; }
  return o;
}
// 不在上下標裡的 \frac 一律改成 \dfrac
function bigFrac(s) {
  let out = '', st = [], small = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] !== undefined && !/[a-z]/i.test(s[i + 1])) { out += s[i] + s[++i]; continue; }
    if (s[i] === '{') { const sc = /[_^]\s*$/.test(out); st.push(sc); if (sc) small++; }
    else if (s[i] === '}') { if (st.pop()) small--; }
    if (!small && s.startsWith('\\frac', i) && !/[a-z]/i.test(s[i + 5] || '')) { out += '\\dfrac'; i += 4; continue; }
    out += s[i];
  }
  return out;
}
// 上下標裡的分數：數字和其他指數一樣大（約七成），不跟著放大；指數的指數再小一級
function scriptFrac(s) {
  let out = '', st = [], small = 0;
  for (let i = 0; i < s.length; i++) {
    const m = /^\\[dt]?frac(?![a-zA-Z])/.exec(s.slice(i, i + 7)), lone = /[_^]\s*$/.test(out);
    if (m && (small || lone)) { out += small + (lone ? 1 : 0) > 1 ? '\\frac' : '\\tfrac'; i += m[0].length - 1; continue; }
    if (s[i] === '\\' && s[i + 1] !== undefined && !/[a-z]/i.test(s[i + 1])) { out += s[i] + s[++i]; continue; }
    if (s[i] === '{') { const n = lone ? 1 : 0; st.push(n); small += n; } else if (s[i] === '}') small -= st.pop() || 0;
    else if (s[i] === '[' && /\\sqrt\s*$/.test(out)) { st.push(2); small += 2; } else if (s[i] === ']' && st[st.length - 1] === 2) { st.pop(); small -= 2; }
    out += s[i];
  }
  return out;
}
root.EqChars = { tex: c => c in CH ? CH[c] : c, join };

/* ================= LaTeX 前處理 ================= */
const opt = { slashParallel: true, halfVec: true };
// 內部用 \\ray 表示射線（全箭頭）；輸出成 LaTeX 時換回通用寫法
const outTex = s => s.replace(/\\ray(?![a-zA-Z])/g, '\\overrightarrow');
function clean(tex) {
  let s = tex.replace(/[\u2018\u2019]/g, "'").replace(/[\u2212\u2013]/g, '-').replace(/\u00A0/g, ' ')
    .replace(/\\placeholder(\[[^\]]*\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g, '{$2}').replace(/\\placeholder\b/g, '{}');
  // 台灣高中課本：向量用半箭頭，全箭頭是射線（\ray）
  if (opt.halfVec) s = s.replace(/\\(?:vec|overrightarrow)(?![a-zA-Z])/g, '\\overrightharpoon ');
  // \vec{AB} 這種多個字母的向量，箭頭要蓋住全部字母
  s = s.replace(/\\vec\s*\{\s*([A-Za-z]\w*'?[A-Za-z0-9']+)\s*\}/g, '\\overrightarrow{$1}');
  // 台灣用法：平行記號一律斜線
  if (opt.slashParallel) s = s.replace(/\\parallel(?![a-zA-Z])/g, '\\twparallel ').replace(/∥/g, '\\twparallel ');
  return s;
}
root.MathJax = {
  startup: {
    typeset: false,
    ready() { // MathJax 沒有可伸長的半箭頭向量，補上
      const { Configuration } = MathJax._.input.tex.Configuration, { CommandMap } = MathJax._.input.tex.SymbolMap, BM = MathJax._.input.tex.base.BaseMethods.default;
      new CommandMap('eqArrows', { overrightharpoon: ['UnderOver', '21C0'], overleftharpoon: ['UnderOver', '21BC'], wideparen: ['UnderOver', '23DC'] }, BM);
      Configuration.create('eqArrows', { handler: { macro: ['eqArrows'] } });
      MathJax.startup.defaultReady();
    },
  },
  options: { enableMenu: false },
  svg: { fontCache: 'none' },
  tex: {
    packages: { '[-]': ['noundefined', 'noerrors'], '[+]': ['eqArrows'] },
    formatError: (jax, err) => { throw err; },
    macros: {
      twparallel: '\\mathrel{/\\!/}', differentialD: '\\mathrm{d}', capitalDifferentialD: '\\mathrm{D}', exponentialE: '\\mathrm{e}', imaginaryI: '\\mathrm{i}', imaginaryJ: '\\mathrm{j}',
      mleft: '\\left', mright: '\\right', overarc: ['\\overparen{#1}', 1], ray: ['\\overrightarrow{#1}', 1], arc: ['\\overparen{#1}', 1], degree: '^{\\circ}', dlim: '\\lim\\limits', ddddot: ['\\overset{....}{#1}', 1],
      bm: ['\\boldsymbol{#1}', 1], oiint: '\\mathop{\\unicode{x222F}}\\nolimits', lparen: '(', rparen: ')', R: '\\mathbb{R}', N: '\\mathbb{N}', Z: '\\mathbb{Z}', Q: '\\mathbb{Q}',
    },
  },
};
/* ---------- 字型：Times New Roman（與 MathType 預設相同） ----------
   數字、英文字母、希臘字母和逗號句點換成 Times；運算符號、括號、根號維持數學字型。
   字形輪廓直接畫進算式，看的人不必有這個字型。
   root.OTFONT(名稱) 由 Windows 版提供系統的 Times New Roman；沒有時用字寬相同的 Liberation Serif。 */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), LAT = [...range(65, 90), ...range(97, 122)], DIG = range(48, 57), GRK = [...range(0x3B1, 0x3C9), 0x3D5, 0x3D1], GRU = range(0x391, 0x3A9), PUN = [0x21, 0x25, 0x2C, 0x2E, 0x3B, 0x3F];
const FACES = { r: ['normal', [...DIG, ...LAT, ...GRU, ...PUN]], i: ['italic', [...DIG, ...LAT, ...GRK]], b: ['bold', [...DIG, ...LAT, ...GRU, ...PUN]], bi: ['bold-italic', [...DIG, ...LAT, ...GRK]] };
async function fontData(k) {
  if (root.OTFONT) try { const b = await root.OTFONT(k); if (b && b.byteLength) return b; } catch (e) { }
  const r = await fetch(new URL('vendor/times/' + k + '.ttf', document.baseURI)); if (!r.ok) throw Error('字型 ' + r.status); return r.arrayBuffer();
}
let fontState = '';
async function times() {
  const jax = root.MathJax.startup.output.font;
  await Promise.all(Object.entries(FACES).map(async ([k, [variant, want]]) => {
    const buf = await fontData(k), font = root.opentype.parse(buf), u = 1000 / font.unitsPerEm, out = {}, have = [];
    for (const c of want) {
      const g = font.charToGlyph(String.fromCodePoint(c)); if (!g || !g.index) continue;
      const n = x => Math.round(x * u); let d = '', x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = (x, y) => { x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); return n(x) + ' ' + n(y); };
      g.getPath(0, 0, font.unitsPerEm); // 讓字形資料載入
      for (const q of g.path.commands) d += q.type === 'Z' ? 'Z' : q.type === 'Q' ? 'Q' + n(q.x1) + ' ' + n(q.y1) + ' ' + P(q.x, q.y) : q.type === 'C' ? 'C' + n(q.x1) + ' ' + n(q.y1) + ' ' + n(q.x2) + ' ' + n(q.y2) + ' ' + P(q.x, q.y) : q.type + P(q.x, q.y);
      if (!d) continue; const w = g.advanceWidth * u / 1000, old = (jax.getChar(variant, c) || [])[3] || {}, over = x1 * u / 1000 - w;
      out[c] = [Math.max(0, y1 * u / 1000), Math.max(0, -y0 * u / 1000), w, { ...(old.sk ? { sk: old.sk } : {}), ...(over > .005 ? { ic: +over.toFixed(3) } : {}), p: d.replace(/^M/, '').replace(/Z$/, '') }]; have.push(c);
    }
    jax.defineChars(variant, out); if (k === 'i') jax.defineChars('-tex-mathit', out);
    // 編輯框用同一份字型顯示
    if (root.FontFace && document.fonts) { const f = new FontFace('OT Times', buf, { style: /i/.test(k) ? 'italic' : 'normal', weight: /b/.test(k) ? '700' : '400', unicodeRange: have.map(c => 'U+' + c.toString(16)).join(',') }); document.fonts.add(await f.load()); }
  }));
  fontState = root.OTFONT ? 'system' : 'bundled';
}
let readyP;
const ready = () => readyP ??= root.MathJax.startup.promise.then(() => times().catch(e => { console.warn('字型沒有載入，改用原來的數學字型：' + e.message); }));
const ML_FONT = '.ML__msubsup>.ML__vlist-t:not(.ML__vlist-t2) .ML__mfrac,.ML__msubsup>.ML__vlist-t2>.ML__vlist-r:first-child>.ML__vlist>span:nth-child(2) .ML__mfrac{position:relative;top:-.286em}.ML__msubsup>.ML__vlist-t:not(.ML__vlist-t2) .ML__mfrac .ML__mfrac,.ML__msubsup>.ML__vlist-t2>.ML__vlist-r:first-child>.ML__vlist>span:nth-child(2) .ML__mfrac .ML__mfrac{top:0}.ML__cmr{font-family:"OT Times",KaTeX_Main!important}.ML__mathit{font-family:"OT Times",KaTeX_Math!important}.ML__mathbf{font-family:"OT Times",KaTeX_Main!important}';
// 讓 MathLive 的輸入框也用 Times
function dress(mf) { const go = () => { if (!mf.shadowRoot || mf.shadowRoot.querySelector('#ot-font')) return; const s = document.createElement('style'); s.id = 'ot-font'; s.textContent = ML_FONT; mf.shadowRoot.append(s); }; go(); mf.addEventListener('mount', go); }
if (typeof document !== 'undefined' && document.head) { const s = document.createElement('style'); s.textContent = ML_FONT; document.head.append(s); }
function mathml(tex, display) {
  const s = root.MathJax.tex2mml(clean(tex), { display: !!display });
  if (/<merror/.test(s)) throw Error((s.match(/data-mjx-error="([^"]*)"/) || [])[1] || 'LaTeX 語法錯誤');
  return s;
}

/* ================= MathML → OMML ================= */
const NARY = '∑∏∐∫∬∭∮∯∰⋃⋂⋁⋀⨁⨂⨀';
const REL = /^[=≠<>≤≥≦≧⩽⩾≈≡∼≅≃∝∈∉⊂⊃⊆⊇→←↔⇒⇐⇔⟹⟺⟶,;，；、∴∵]$/;
const VAR = { normal: ['p'], bold: ['b'], italic: ['i'], 'bold-italic': ['bi'], 'double-struck': ['p', 'double-struck'], script: ['p', 'script'], '-tex-calligraphic': ['p', 'script'], 'bold-script': ['b', 'script'],
  fraktur: ['p', 'fraktur'], 'bold-fraktur': ['b', 'fraktur'], 'sans-serif': ['p', 'sans-serif'], monospace: ['p', 'monospace'], '-tex-mathit': ['i'] };

const KATEX = 'Latin Modern Math'; // 與 KaTeX 同源的字形
function mml2omml(math, o) {
  // o: {display, font, size(半點), color, eaFont, warn[]}
  const font = o.font || KATEX;
  // Word 行內分數固定縮成上下標大小（比例寫在字型裡：Cambria 73%、60%，Latin Modern 70%、50%），\dfrac 沒有開關可用，只能把分子分母的字級反向放大
  const txtFont = font === KATEX ? KATEX : 'Times New Roman';
  const SC = font === 'Cambria Math' ? [1, .73, .6] : [1, .7, .5], lv = x => SC[Math.min(x || 0, 2)];
  const size = c => { const k = lv(c.wl) / lv(c.al); return Math.abs(k - 1) < .01 ? o.size : Math.round((o.size || 24) * k); };
  const wr = (c, nor) => '<w:rPr>' + (nor ? `<w:rFonts w:ascii="${esc(txtFont)}" w:hAnsi="${esc(txtFont)}" w:cs="${esc(txtFont)}"${o.eaFont ? ` w:eastAsia="${esc(o.eaFont)}"` : ''}/>` : `<w:rFonts w:ascii="${esc(font)}" w:hAnsi="${esc(font)}"/>`)
    + (c.color || o.color ? `<w:color w:val="${esc(c.color || o.color)}"/>` : '') + (size(c) ? `<w:sz w:val="${size(c)}"/><w:szCs w:val="${size(c)}"/>` : '') + '</w:rPr>';
  const ctrl = c => '<m:ctrlPr>' + wr(c) + '</m:ctrlPr>';
  const run = (t, c, v) => {
    if (!t) return '';
    const [sty, scr] = VAR[v] || [];
    const pr = (scr ? `<m:scr m:val="${scr}"/>` : '') + (sty ? `<m:sty m:val="${sty}"/>` : '');
    return `<m:r>${pr ? '<m:rPr>' + pr + '</m:rPr>' : ''}${wr(c)}<m:t xml:space="preserve">${esc(t)}</m:t></m:r>`;
  };
  const txt = (t, c) => t ? `<m:r><m:rPr><m:nor/></m:rPr>${wr(c, 1)}<m:t xml:space="preserve">${esc(t)}</m:t></m:r>` : '';
  const HOLE = '<m:box><m:boxPr>' + ctrl({}) + '</m:boxPr><m:e>' + ctrl({}) + '</m:e></m:box>'; // 功能區範本的空格：Word 會顯示虛線框
  const E = (tag, inner, pre, cc) => `<m:${tag}>${pre || ''}${inner === HOLE ? ctrl(cc || {}) : inner || '<m:r><m:t>\u200B</m:t></m:r>'}</m:${tag}>`;
  const cls = n => n.getAttribute('data-mjx-texclass');
  const only = n => { while (n && /^(mrow|mstyle|mpadded)$/.test(n.localName) && kids(n).length === 1) n = kids(n)[0]; return n; };
  const text = n => n.textContent.trim();
  const isMo = (n, c) => { n = only(n); return n && n.localName === 'mo' && (c === undefined || text(n) === c); };

  function fence(n) {
    if (n.localName !== 'mrow') return null;
    const k = kids(n); if (k.length < 2) return null;
    const a = k[0], z = k[k.length - 1];
    if (cls(a) === 'OPEN' && cls(z) === 'CLOSE' && isMo(a) && isMo(z)) return { a: text(a), z: text(z), body: k.slice(1, -1) };
    return null;
  }
  function sub(n, c) {
    const d = { ...c };
    if (n.getAttribute('mathcolor')) d.color = hex(n.getAttribute('mathcolor'));
    if (n.getAttribute('displaystyle')) d.display = n.getAttribute('displaystyle') === 'true';
    if (n.getAttribute('scriptlevel') === '0') d.wl = 0;
    if (n.getAttribute('mathbackground')) o.warn.push('底色');
    return d;
  }
  function flat(list, c, out = []) {
    for (const n of list) {
      const t = n.localName;
      if (t === 'semantics') flat(kids(n).slice(0, 1), c, out);
      else if (/^(math|mstyle|mpadded|mrow)$/.test(t) && !fence(n)) flat(kids(n), sub(n, c), out);
      else if (t === 'annotation' || t === 'annotation-xml') continue;
      else out.push([n, sub(n, c)]);
    }
    return out;
  }
  const row = (list, c) => seq(flat(Array.isArray(list) ? list : [list], c));
  const arg = (n, c) => row(n, c);
  const script = c => ({ ...c, display: false, aDisp: false, al: (c.al || 0) + 1, wl: (c.wl || 0) + 1 });

  function naryOf(n) {
    if (/^(munderover|munder|mover|msubsup|msub|msup)$/.test(n.localName)) { const b = only(kids(n)[0]); if (b.localName === 'mo' && NARY.includes(text(b))) return b; }
    return n.localName === 'mo' && NARY.includes(text(n)) ? n : null;
  }
  function funcOf(n) {
    let b = n;
    while (/^(munderover|munder|mover|msubsup|msub|msup|mrow)$/.test(b.localName) && kids(b).length) { if (b.localName === 'mrow' && kids(b).length > 1 && !kids(b).every(k => /^m[iotn]/.test(k.localName))) return false; if (b.localName === 'mrow' && kids(b).length > 1) break; b = kids(b)[0]; }
    return /^(mi|mo)$/.test(b.localName) && /^[a-z]{2,}(\s[a-z]+)?$/i.test(text(b));
  }
  // 取運算子的作用範圍
  function take(items, i, kind) {
    const start = i; let depth = 0;
    for (; i < items.length; i++) {
      const n = items[i][0], t = n.localName === 'mo' ? text(n) : '';
      if (/^[([{⌊⌈]$/.test(t)) depth++;
      else if (/^[)\]}⌋⌉]$/.test(t)) { if (--depth < 0) break; }
      if (depth) continue;
      if (REL.test(t)) break;
      if (kind === 'int') {
        const nx = items[i + 1];
        if (n.localName === 'mi' && text(n) === 'd' && nx && nx[0].localName === 'mi') return items.slice(start, i + 2);
        continue;
      }
      if (/^[+\-−±∓|]$/.test(t) && i > start) break;
      if (kind === 'func' && i > start && (funcOf(n) || (n.localName === 'mspace' && parseFloat(n.getAttribute('width')) > .5) || naryOf(n) || n.localName === 'mtext')) break;
    }
    return items.slice(start, i);
  }
  function seq(items) {
    let out = '';
    for (let i = 0; i < items.length; i++) {
      const [n, c] = items[i];
      const nb = naryOf(n);
      if (nb) {
        const ch = text(nb), k = kids(n), t = n.localName, lo = /munder|msub/.test(t) && !/^m(over|sup)$/.test(t) ? k[1] : null;
        const hi = /over$|sup$/.test(t) ? k[k.length - 1] : null, isInt = '∫∬∭∮∯∰'.includes(ch);
        let body = take(items, i + 1, isInt ? 'int' : 'sum');
        if (isInt && !body.some(b => text(b[0]) === 'd')) body = take(items, i + 1, 'sum');
        const und = /munder|mover/.test(t) && (c.display || nb.getAttribute('movablelimits') === 'false');
        out += `<m:nary><m:naryPr><m:chr m:val="${ch}"/><m:limLoc m:val="${und ? 'undOvr' : 'subSup'}"/>${lo ? '' : '<m:subHide m:val="1"/>'}${hi ? '' : '<m:supHide m:val="1"/>'}${ctrl(c)}</m:naryPr>`
          + (lo ? E('sub', arg(lo, script(c))) : '<m:sub/>') + (hi ? E('sup', arg(hi, script(c))) : '<m:sup/>') + E('e', seq(body)) + '</m:nary>';
        i += body.length; continue;
      }
      if (funcOf(n) && !(n.localName === 'mo' && !cls(n))) {
        let j = i + 1;
        if (items[j] && text(items[j][0]) === '\u2061') j++;
        if (items[j] && items[j][0].localName === 'mspace') j++;
        const body = take(items, j, 'func');
        if (body.length) { out += `<m:func><m:funcPr>${ctrl(c)}</m:funcPr>${E('fName', one(n, { ...c, fn: 1 }))}${E('e', seq(body))}</m:func>`; i = j + body.length - 1; continue; }
      }
      out += one(n, c);
    }
    return out;
  }
  const bar = (c, pos, e) => `<m:bar><m:barPr><m:pos m:val="${pos}"/>${ctrl(c)}</m:barPr>${E('e', e)}</m:bar>`;
  const grp = (c, ch, pos, e) => `<m:groupChr><m:groupChrPr><m:chr m:val="${ch}"/><m:pos m:val="${pos}"/><m:vertJc m:val="${pos === 'top' ? 'bot' : 'top'}"/>${ctrl(c)}</m:groupChrPr>${E('e', e)}</m:groupChr>`;
  const acc = (c, ch, e) => `<m:acc><m:accPr><m:chr m:val="${ch}"/>${ctrl(c)}</m:accPr>${E('e', e)}</m:acc>`;
  const lim = (c, w, e, l) => `<m:${w}><m:${w}Pr>${ctrl(c)}</m:${w}Pr>${E('e', e)}${E('lim', l)}</m:${w}>`;
  const ACC = { '^': '\u0302', 'ˆ': '\u0302', '~': '\u0303', '˜': '\u0303', '˙': '\u0307', '.': '\u0307', '¨': '\u0308', '..': '\u0308', '⃛': '\u20DB', '...': '\u20DB', '→': '\u20D7', '⃗': '\u20D7', '←': '\u20D6', '⇀': '\u20D1', '↼': '\u20D0', '↔': '\u20E1', '´': '\u0301', '`': '\u0300', '˘': '\u0306', 'ˇ': '\u030C' };

  function over(b, m, c) { // 上方附加
    const mo = only(m), t = mo.localName === 'mo' ? text(mo) : null, e = () => arg(b, c);
    if (t !== null && isMo(b) && /^[=→←↔⇒⇌≡]$/.test(text(only(b)))) return lim(c, 'limUpp', e(), arg(m, script(c)));
    if (/^[―‾¯¯_\u00AF\u203E\u2015\u2013\u2212]$/.test(t || '')) return bar(c, 'top', e());
    if (t === '⏞' || t === '⎴' || t === '⏜' || t === '⏠') return grp(c, t, 'top', e());
    if (/^[⌢⌒]$/.test(t || '')) return grp(c, '⏜', 'top', e());
    if (t in ACC && t !== null) return acc(c, ACC[t], e());
    return lim(c, 'limUpp', e(), arg(m, script(c)));
  }
  function under(b, m, c) {
    const mo = only(m), t = mo.localName === 'mo' ? text(mo) : '', e = () => arg(b, c);
    if (/^[―_¯\u00AF\u203E\u2015\u2013\u2212]$/.test(t)) return bar(c, 'bot', e());
    if (/^[⏟⎵⏝⏡→←]$/.test(t)) return grp(c, t, 'bot', e());
    return lim(c, 'limLow', e(), arg(m, script(c)));
  }
  function d(c, a, z, inner) {
    return `<m:d><m:dPr><m:begChr m:val="${esc(a)}"/><m:endChr m:val="${esc(z)}"/>${ctrl(c)}</m:dPr>${E('e', inner)}</m:d>`;
  }
  function table(n, c, wrap) {
    const rows = kids(n).filter(r => /^m(labeled)?tr$/.test(r.localName)), al = (n.getAttribute('columnalign') || '').split(/\s+/);
    const cells = rows.map(r => kids(r).filter(x => x.localName === 'mtd').slice(r.localName === 'mlabeledtr' ? 1 : 0));
    const label = rows.map(r => r.localName === 'mlabeledtr' ? kids(r)[0] : null);
    const nc = Math.max(1, ...cells.map(r => r.length));
    const lines = (a, k) => { const v = (n.getAttribute(a) || 'none').trim().split(/\s+/); return Array.from({ length: k }, (_, i) => v[Math.min(i, v.length - 1)]); };
    const vl = lines('columnlines', nc - 1), hl = lines('rowlines', rows.length - 1);
    if ([...vl, ...hl].includes('dashed')) o.warn.push('虛線格線');
    const c2 = { ...c, display: n.getAttribute('displaystyle') === 'true', aDisp: false };
    const cell = x => x ? row(kids(x), sub(x, c2)) : '';
    const aligned = /^0(em)?/.test(n.getAttribute('columnspacing') || '') && al[0] === 'right';
    if (label.some(Boolean)) // 公式編號：Word 原生靠右編號
      return `<m:eqArr><m:eqArrPr><m:maxDist m:val="1"/>${ctrl(c)}</m:eqArrPr>${cells.map((r, i) => E('e', (rows.length > 1 && !aligned ? run('&', c) : '') + r.map(cell).join(rows.length > 1 ? run('&', c) : '') + (label[i] ? run('#', c) + row(kids(label[i]), c) : ''))).join('')}</m:eqArr>`;
    if (aligned) return `<m:eqArr><m:eqArrPr>${ctrl(c)}</m:eqArrPr>${cells.map(r => E('e', r.map(cell).join(run('&', c)))).join('')}</m:eqArr>`;
    const jc = i => al[i] || al[al.length - 1] || 'center';
    const M2 = (rs, js, sp = '') => `<m:m><m:mPr>${sp}<m:mcs>${js.map(x => `<m:mc><m:mcPr><m:count m:val="1"/><m:mcJc m:val="${x}"/></m:mcPr></m:mc>`).join('')}</m:mcs>${ctrl(c)}</m:mPr>${rs.map(r => '<m:mr>' + r.map(x => E('e', x)).join('') + '</m:mr>').join('')}</m:m>`;
    const G = cells.map(r => Array.from({ length: nc }, (_, i) => cell(r[i])));
    if (![...vl, ...hl].includes('solid')) return M2(G, Array.from({ length: nc }, (_, i) => jc(i)));

    // Word 矩陣本身沒有格線：直線用括號的分隔字元，橫線用只有下緣的方框，再以隱形字撐齊欄寬與列高
    const ph = (x, z) => `<m:phant><m:phantPr><m:show m:val="0"/>${z}${ctrl(c)}</m:phantPr>${E('e', x)}</m:phant>`;
    const groups = [[]]; for (let i = 0; i < nc; i++) { groups[groups.length - 1].push(i); if (vl[i] === 'solid') groups.push([]); }
    const blocks = [[]]; G.forEach((_, i) => { blocks[blocks.length - 1].push(i); if (hl[i] === 'solid') blocks.push([]); });
    const len = x => x ? x.replace(/<[^>]*>/g, '').length : 0, widest = i => G.map(r => r[i]).reduce((a, b) => len(b) > len(a) ? b : a);
    const side = g => {
      const js = g.map(jc), parts = blocks.map((b, bi) => {
        const rs = b.map(r => g.map((ci, k) => (k === 0 && groups.length > 1 ? ph(G[r].join(''), '<m:zeroWid m:val="1"/>') : '') + G[r][ci]));
        // 每塊第一列疊上該欄最寬的隱形內容（固定行距接近 0，不佔高度），橫線才會一樣長
        if (blocks.length > 1) rs[0] = rs[0].map((x, k) =>
          M2([[ph(widest(g[k]), '<m:zeroAsc m:val="1"/><m:zeroDesc m:val="1"/>')], [x]], [js[k]], '<m:rSpRule m:val="3"/><m:rSp m:val="1"/>'));
        const m = M2(rs, js);
        return bi < blocks.length - 1 ? `<m:borderBox><m:borderBoxPr><m:hideTop m:val="1"/><m:hideLeft m:val="1"/><m:hideRight m:val="1"/>${ctrl(c)}</m:borderBoxPr>${E('e', m)}</m:borderBox>` : m;
      });
      return parts.length === 1 ? parts[0] : M2(parts.map(x => [x]), ['center']);
    };
    if (groups.length === 1) return side(groups[0]);
    const [a, z] = wrap || ['', ''];
    if (wrap) wrap.used = true;
    return `<m:d><m:dPr><m:begChr m:val="${esc(a)}"/><m:sepChr m:val="|"/><m:endChr m:val="${esc(z)}"/>${ctrl(c)}</m:dPr>${groups.map(g => E('e', side(g))).join('')}</m:d>`;
  }
  function one(n, c) {
    const k = kids(n), t = n.localName, v = n.getAttribute('mathvariant');
    if (n.textContent === '\uE0FF' && /^m(i|text)$/.test(t)) return HOLE;
    const f = fence(n);
    if (f) {
      const b = flat(f.body, c); // 括號裡只有一個表格時，直線要和外括號合成一組
      if (b.length === 1 && b[0][0].localName === 'mtable') { const w = [f.a, f.z], x = table(b[0][0], b[0][1], w); return w.used ? x : d(c, f.a, f.z, x); }
      return d(c, f.a, f.z, seq(b));
    }
    switch (t) {
      case 'mi': { const s = text(n); return run(s, c, v || ([...s].length > 1 ? 'normal' : '')); }
      case 'mn': return run(text(n), c, v && v !== 'normal' ? v : '');
      case 'mo': { const s = text(n); return run(s === '\u2061' || s === '\u2062' || s === '\u2063' ? '' : s, c, /^[a-z]{2,}/i.test(s) ? 'normal' : v && v !== 'normal' ? v : ''); }
      case 'mtext': return txt(n.textContent.replace(/\u00A0/g, ' '), c);
      case 'ms': return txt(n.textContent, c);
      case 'mspace': {
        if (n.getAttribute('linebreak') === 'newline') { o.warn.push('換行'); return ''; }
        let w = parseFloat(n.getAttribute('width')) || 0, s = ''; while (w >= .95) { s += '\u2003'; w -= 1; }
        if (w > .4) s += '\u2002'; else if (w > .25) s += '\u2005'; else if (w > .2) s += '\u205F'; else if (w > .1) s += '\u2009';
        return run(s, c, 'normal');
      }
      case 'mrow': return row(k, c);
      case 'mfrac': {
        const lt = n.getAttribute('linethickness'), type = n.getAttribute('bevelled') === 'true' ? 'skw' : lt && parseFloat(lt) === 0 ? 'noBar' : 'bar';
        const big = c.display && !c.aDisp && type === 'bar' ? '<m:argPr><m:argSz m:val="1"/></m:argPr>' : ''; // 行內 \dfrac 維持大字
        const c2 = { ...c, display: false, aDisp: false, al: (c.al || 0) + (c.aDisp ? 0 : 1), wl: (c.wl || 0) + (c.display ? 0 : 1) };
        return `<m:f><m:fPr><m:type m:val="${type}"/>${ctrl(c)}</m:fPr>${E('num', arg(k[0], c2), big, c2)}${E('den', arg(k[1], c2), big, c2)}</m:f>`;
      }
      case 'msqrt': return `<m:rad><m:radPr><m:degHide m:val="1"/>${ctrl(c)}</m:radPr><m:deg/>${E('e', row(k, c))}</m:rad>`;
      case 'mroot': return `<m:rad><m:radPr>${ctrl(c)}</m:radPr>${E('deg', arg(k[1], script(c)))}${E('e', arg(k[0], c))}</m:rad>`;
      case 'msup': return `<m:sSup><m:sSupPr>${ctrl(c)}</m:sSupPr>${E('e', arg(k[0], c))}${E('sup', arg(k[1], script(c)))}</m:sSup>`;
      case 'msub': return `<m:sSub><m:sSubPr>${ctrl(c)}</m:sSubPr>${E('e', arg(k[0], c))}${E('sub', arg(k[1], script(c)))}</m:sSub>`;
      case 'msubsup': return `<m:sSubSup><m:sSubSupPr>${ctrl(c)}</m:sSubSupPr>${E('e', arg(k[0], c))}${E('sub', arg(k[1], script(c)))}${E('sup', arg(k[2], script(c)))}</m:sSubSup>`;
      case 'mover': return over(k[0], k[1], c);
      case 'munder': return under(k[0], k[1], c);
      case 'munderover': return lim(c, 'limLow', lim(c, 'limUpp', arg(k[0], c), arg(k[2], script(c))), arg(k[1], script(c)));
      case 'mmultiscripts': {
        const p = k.findIndex(x => x.localName === 'mprescripts'), post = (p < 0 ? k.slice(1) : k.slice(1, p)), pre = p < 0 ? [] : k.slice(p + 1);
        let e = arg(k[0], c); const g = x => x && x.localName !== 'none' ? arg(x, script(c)) : '';
        if (post.length) e = `<m:sSubSup><m:sSubSupPr>${ctrl(c)}</m:sSubSupPr>${E('e', e)}${E('sub', g(post[0]))}${E('sup', g(post[1]))}</m:sSubSup>`;
        if (pre.length) e = `<m:sPre><m:sPrePr>${ctrl(c)}</m:sPrePr>${E('sub', g(pre[0]))}${E('sup', g(pre[1]))}${E('e', e)}</m:sPre>`;
        return e;
      }
      case 'mtable': return table(n, c);
      case 'mphantom': return `<m:phant><m:phantPr><m:show m:val="0"/>${ctrl(c)}</m:phantPr>${E('e', row(k, c))}</m:phant>`;
      case 'menclose': {
        const nt = (n.getAttribute('notation') || 'longdiv').split(/\s+/), e = row(k, c), h = x => nt.includes(x);
        if (h('longdiv')) return d(c, ')', '', bar(c, 'top', e));
        if (h('circle')) { // 單一字元用 Unicode 圈號
          const s = n.textContent.trim(), q = /^\d+$/.test(s) && +s <= 20 ? (+s ? String.fromCharCode(0x245F + +s) : '⓪') : /^[A-Z]$/.test(s) ? String.fromCharCode(0x24B6 + s.charCodeAt(0) - 65) : /^[a-z]$/.test(s) ? String.fromCharCode(0x24D0 + s.charCodeAt(0) - 97) : '';
          if (q) return run(q, c, 'normal'); o.warn.push('圓圈'); return e;
        }
        if (h('radical')) { o.warn.push('根號框'); return e; }
        if (nt.length === 1 && h('top')) return bar(c, 'top', e);
        if (nt.length === 1 && h('bottom')) return bar(c, 'bot', e);
        const side = (a, b) => h('box') || h('roundedbox') || h(a) ? '' : `<m:${b} m:val="1"/>`;
        const st = (a, b) => h(a) ? `<m:${b} m:val="1"/>` : '';
        return `<m:borderBox><m:borderBoxPr>${side('top', 'hideTop')}${side('bottom', 'hideBot')}${side('left', 'hideLeft')}${side('right', 'hideRight')}${st('horizontalstrike', 'strikeH')}${st('verticalstrike', 'strikeV')}${st('updiagonalstrike', 'strikeBLTR')}${st('downdiagonalstrike', 'strikeTLBR')}${ctrl(c)}</m:borderBoxPr>${E('e', e)}</m:borderBox>`;
      }
      case 'merror': throw Error('LaTeX 語法錯誤');
      case 'none': case 'mprescripts': return '';
      default: o.warn.push(t); return row(k, c);
    }
  }
  const top = flat([math], { display: !!o.display, aDisp: !!o.display }), isNl = x => x[0].localName === 'mspace' && x[0].getAttribute('linebreak') === 'newline';
  if (top.some(isNl)) { // 算式內直接用 \\ 換行
    const L = [[]]; top.forEach(x => isNl(x) ? L.push([]) : L[L.length - 1].push(x)); const c = { display: !!o.display, aDisp: !!o.display };
    return `<m:eqArr><m:eqArrPr>${ctrl(c)}</m:eqArrPr>${L.filter(l => l.length).map(l => E('e', run('&', c) + seq(l))).join('')}</m:eqArr>`;
  }
  return seq(top);
}
function hex(c) {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.slice(1).toUpperCase();
  const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; return /^#/.test(x.fillStyle) ? x.fillStyle.slice(1).toUpperCase() : '000000';
}
function omml(tex, o = {}) {
  const warn = [], doc = parseXml(mathml(tex, o.display));
  const xml = mml2omml(doc.documentElement, { ...o, warn });
  return { xml: '<m:oMath>' + xml + '</m:oMath>', warn };
}

/* ================= OMML → LaTeX ================= */
function omml2tex(el) {
  const g = (n, t) => kids(n).find(k => k.localName === t && k.namespaceURI === M);
  const val = (n, pr, t, def) => { const p = g(n, pr), x = p && g(p, t); return x ? (x.getAttributeNS(M, 'val') ?? x.getAttribute('m:val') ?? '1') : def; };
  const on = v => v !== undefined && !/^(0|off|false)$/.test(v);
  const S = n => n ? join(kids(n).map(one)).trim() : '';
  const B = n => '{' + S(n) + '}';
  const FN = /^(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|coth|log|ln|lg|exp|lim|max|min|sup|inf|det|dim|gcd|deg|arg|ker)$/;
  const DL = c => ({ '': '.', '{': '\\{', '}': '\\}', '〈': '\\langle ', '〉': '\\rangle ', '⟨': '\\langle ', '⟩': '\\rangle ', '⌊': '\\lfloor ', '⌋': '\\rfloor ', '⌈': '\\lceil ', '⌉': '\\rceil ', '‖': '\\| ', '∥': '\\| ', '∣': '|' }[c] ?? c);
  function str(s) {
    let out = [], buf = ''; s = s.replace(/[\u{1D400}-\u{1D7FF}]/gu, c => c.normalize('NFKC'));
    const fl = () => { if (buf) out.push('\\text{' + buf + '}'); buf = ''; };
    for (const c of s) { if (isCJK(c) && !(c in CH)) buf += c; else { fl(); out.push(c === ' ' ? '' : root.EqChars.tex(c)); } }
    fl(); return join(out).replace(/\/\//g, '\\parallel ').trimEnd();
  }
  function run(n) {
    const t = kids(n).filter(k => k.localName === 't').map(k => k.textContent).join('');
    const pr = g(n, 'rPr'), nor = pr && g(pr, 'nor');
    if (nor) return t ? (/^\s+$/.test(t) ? '\\ ' : '\\text{' + t.replace(/([#$%&_{}])/g, '\\$1') + '}') : '';
    const sty = val(n, 'rPr', 'sty'), scr = val(n, 'rPr', 'scr');
    if (t.includes('&') ) return t.split('&').map(str).join('&');
    if (scr === 'double-struck') return '\\mathbb{' + t + '}';
    if (scr === 'script') return '\\mathcal{' + t + '}';
    if (scr === 'fraktur') return '\\mathfrak{' + t + '}';
    if (FN.test(t.trim())) return '\\' + t.trim();
    if (sty === 'b' && /[A-Za-z0-9]/.test(t)) return '\\mathbf{' + t + '}';
    if (sty === 'bi') return '\\boldsymbol{' + str(t) + '}';
    if (sty === 'p' && /^[A-Za-z]+$/.test(t)) return t.length > 1 ? '\\operatorname{' + t + '}' : '\\mathrm{' + t + '}';
    return str(t);
  }
  const isPh = n => n.localName === 'phant' && (on(val(n, 'phantPr', 'zeroWid')) || on(val(n, 'phantPr', 'zeroAsc')));
  // 把用分隔線與框線拼成的表格還原成 array
  function grid(e) {
    const k = kids(e).filter(x => x.localName !== 'ctrlPr'); if (k.length !== 1 || k[0].localName !== 'm') return null;
    const cells = m => kids(m).filter(x => x.localName === 'mr').map(r => kids(r).filter(x => x.localName === 'e'));
    const rs = cells(k[0]), inner = x => { const q = kids(x); return q.length === 1 ? q[0] : null; };
    const jc = m => [...g(m, 'mPr').getElementsByTagNameNS(M, 'mcJc')].map(x => (x.getAttributeNS(M, 'val') || 'c')[0]);
    const line = x => { const q = inner(x); return q && q.localName === 'borderBox' && on(val(q, 'borderBoxPr', 'hideTop')) && on(val(q, 'borderBoxPr', 'hideLeft')) ? inner(g(q, 'e')) : null; };
    const body = m => cells(m).filter(r => !r.every(x => kids(x).length === 1 && kids(x)[0].localName === 'phant' && on(val(kids(x)[0], 'phantPr', 'zeroAsc')))).map(r => r.map(S));
    if (rs.length > 1 && rs[0].length === 1 && line(rs[0][0])) {
      const rows = [], hl = []; let al = [];
      for (const r of rs) { const m = line(r[0]) || inner(r[0]); if (!m || m.localName !== 'm') return null; al = jc(m); rows.push(...body(m)); if (line(r[0])) hl.push(rows.length); }
      return { rows, hl, al };
    }
    return { rows: body(k[0]), hl: [], al: jc(k[0]) };
  }
  const arr = (al, rows, hl) => '\\begin{array}{' + al + '}' + rows.map((r, i) => r.join('&') + (i < rows.length - 1 ? '\\\\' : '') + (hl.includes(i + 1) ? '\\hline ' : '')).join('') + '\\end{array}';
  const mat = n => kids(n).filter(k => k.localName === 'mr').map(r => kids(r).filter(k => k.localName === 'e').map(S).join('&')).join('\\\\');
  function one(n) {
    if (n.namespaceURI !== M) return n.localName === 'r' ? '' : S(n);
    switch (n.localName) {
      case 'r': return run(n);
      case 'f': {
        const ty = val(n, 'fPr', 'type', 'bar'), a = B(g(n, 'num')), b = B(g(n, 'den'));
        return ty === 'noBar' ? `{${a.slice(1, -1)}\\atop ${b.slice(1, -1)}}` : ty === 'lin' || ty === 'skw' ? a + '/' + b : (g(g(n, 'num'), 'argPr') ? '\\dfrac' : '\\frac') + a + b;
      }
      case 'rad': { const dg = S(g(n, 'deg')); return '\\sqrt' + (dg && !on(val(n, 'radPr', 'degHide')) ? '[' + dg + ']' : '') + B(g(n, 'e')); }
      case 'sSup': { const u = S(g(n, 'sup')); return base(g(n, 'e')) + (/^(\\prime\s*)+$/.test(u) ? "'".repeat(u.match(/prime/g).length) : '^{' + u + '}'); }
      case 'sSub': return base(g(n, 'e')) + '_' + B(g(n, 'sub'));
      case 'sSubSup': return base(g(n, 'e')) + '_' + B(g(n, 'sub')) + '^' + B(g(n, 'sup'));
      case 'sPre': return '{}_' + B(g(n, 'sub')) + '^' + B(g(n, 'sup')) + S(g(n, 'e'));
      case 'nary': {
        const c = val(n, 'naryPr', 'chr', '∫'), lo = S(g(n, 'sub')), hi = S(g(n, 'sup'));
        return join([(CH[c] || c) + (lo ? '_{' + lo + '}' : '') + (hi ? '^{' + hi + '}' : ''), S(g(n, 'e'))]);
      }
      case 'func': return join([S(g(n, 'fName')), S(g(n, 'e'))]);
      case 'limLow': { const b = S(g(n, 'e')), l = B(g(n, 'lim')); return /^\\(lim|max|min|sup|inf|gcd|underbrace)/.test(b) ? b + '_' + l : '\\underset' + l + '{' + b + '}'; }
      case 'limUpp': { const b = S(g(n, 'e')), l = B(g(n, 'lim')); return /^\\(to|rightarrow|longrightarrow)$/.test(b) ? '\\xrightarrow' + l : /^\\overbrace/.test(b) ? b + '^' + l : '\\overset' + l + '{' + b + '}'; }
      case 'bar': return (val(n, 'barPr', 'pos', 'bot') === 'top' ? '\\overline' : '\\underline') + B(g(n, 'e'));
      case 'acc': {
        const c = val(n, 'accPr', 'chr', '\u0302'), e = B(g(n, 'e')), wide = [...e].length > 3;
        const m = { '\u0302': wide ? 'widehat' : 'hat', '\u0303': wide ? 'widetilde' : 'tilde', '\u0307': 'dot', '\u0308': 'ddot', '\u20DB': 'dddot', '\u20D7': opt.halfVec ? 'ray' : wide ? 'overrightarrow' : 'vec', '\u20D6': 'overleftarrow', '\u20D1': 'overrightharpoon', '\u20D0': 'overleftharpoon', '\u20E1': 'overleftrightarrow', '\u0305': 'overline', '\u0304': 'bar', '¯': 'overline', '\u0301': 'acute', '\u0300': 'grave', '\u0306': 'breve', '\u030C': 'check' }[c] || 'hat';
        return '\\' + m + e;
      }
      case 'groupChr': {
        const c = val(n, 'groupChrPr', 'chr', '⏟'), top = val(n, 'groupChrPr', 'pos', 'bot') === 'top', e = B(g(n, 'e'));
        if (c === '⏜') return '\\overparen' + e; if (c === '⏝') return '\\underparen' + e;
        if (c === '→') return (top ? '\\overrightarrow' : '\\underrightarrow') + e; if (c === '←') return (top ? '\\overleftarrow' : '\\underleftarrow') + e;
        return (c === '⎴' || c === '⎵' ? (top ? '\\overbracket' : '\\underbracket') : top ? '\\overbrace' : '\\underbrace') + e;
      }
      case 'borderBox': { const e = B(g(n, 'e')), u = on(val(n, 'borderBoxPr', 'strikeBLTR')), dn = on(val(n, 'borderBoxPr', 'strikeTLBR')); return u && dn ? '\\xcancel' + e : u ? '\\cancel' + e : dn ? '\\bcancel' + e : '\\boxed' + e; }
      case 'phant': return isPh(n) ? '' : '\\phantom' + B(g(n, 'e'));
      case 'eqArr': {
        const r = kids(n).filter(k => k.localName === 'e').map(S), tag = r.length === 1 && r[0].match(/^([\s\S]*)\\#([\s\S]*)$/);
        if (tag) return tag[1] + '\\tag{' + tag[2].replace(/^\(|\)$/g, '').replace(/^\\text\{\(?|\)?\}$/g, '') + '}';
        return r.some(x => x.includes('&')) ? '\\begin{aligned}' + r.join('\\\\') + '\\end{aligned}' : '\\begin{array}{l}' + r.join('\\\\') + '\\end{array}';
      }
      case 'm': {
        const r0 = kids(n).filter(k => k.localName === 'mr'), p0 = r0.length === 2 && kids(kids(r0[0])[0]);
        if (p0 && p0.length === 1 && p0[0].localName === 'phant' && isPh(p0[0])) return S(kids(r0[1])[0]); // 撐欄寬用的疊放
        const gr = grid({ childNodes: [n] }); if (gr && gr.hl.length) return arr(gr.al.join(''), gr.rows, gr.hl);
        const jc = [...n.getElementsByTagNameNS(M, 'mcJc')].map(x => (x.getAttributeNS(M, 'val') || 'c')[0]);
        const body = mat(n); return jc.length && jc.some(x => x !== 'c') ? '\\begin{array}{' + (jc.length === 1 ? jc[0].repeat(body.split('\\\\')[0].split('&').length) : jc.join('')) + '}' + body + '\\end{array}' : '\\begin{matrix}' + body + '\\end{matrix}';
      }
      case 'd': {
        const a = val(n, 'dPr', 'begChr', '('), z = val(n, 'dPr', 'endChr', ')'), sp = val(n, 'dPr', 'sepChr', '|'), es = kids(n).filter(k => k.localName === 'e');
        if (es.length > 1 && sp === '|') {
          const gs = es.map(grid);
          if (gs.every(x => x && x.rows.length === gs[0].rows.length)) {
            const t = arr(gs.map(x => x.al.join('')).join('|'), gs[0].rows.map((_, i) => gs.flatMap(x => x.rows[i])), gs[0].hl);
            return a || z ? '\\left' + DL(a) + t + '\\right' + DL(z) : t;
          }
        }
        if (a === ')' && !z && es.length === 1 && kids(es[0]).length === 1 && kids(es[0])[0].localName === 'bar') return '\\enclose{longdiv}' + B(g(kids(es[0])[0], 'e'));
        const k0 = es.length === 1 ? kids(es[0]).filter(k => k.localName !== 'ctrlPr') : [];
        if (k0.length === 1 && k0[0].localName === 'm') {
          const env = { '()': 'pmatrix', '[]': 'bmatrix', '||': 'vmatrix', '{}': 'Bmatrix', '‖‖': 'Vmatrix' }[a + z], left = /array\}\{[lr]/.test(one(k0[0]));
          if (a === '{' && !z) return '\\begin{cases}' + mat(k0[0]) + '\\end{cases}';
          if (env && !left) return `\\begin{${env}}` + mat(k0[0]) + `\\end{${env}}`;
        }
        if (k0.length === 1 && k0[0].localName === 'eqArr' && a === '{' && !z) return '\\begin{cases}' + kids(k0[0]).filter(k => k.localName === 'e').map(e => S(e).replace(/^&/, '')).join('\\\\') + '\\end{cases}';
        if (k0.length === 1 && k0[0].localName === 'f' && a === '(' && z === ')' && val(k0[0], 'fPr', 'type') === 'noBar') return '\\binom' + B(g(k0[0], 'num')) + B(g(k0[0], 'den'));
        const L = DL(a), Z = DL(z);
        return join(['\\left' + L, es.map(S).join('\\middle' + DL(sp)), '\\right' + Z]);
      }
      case 'oMathPara': return kids(n).filter(k => k.localName === 'oMath').map(S).join('\\\\ ');
      case 'oMath': case 'e': case 'box': return n.localName === 'box' ? S(g(n, 'e')) : S(n);
      default: return /Pr$/.test(n.localName) ? '' : S(n);
    }
  }
  const base = n => { const s = S(n); return s === '' ? '{}' : /^(\\?[A-Za-z]+|[0-9.]+|.)$/.test(s) && !/^[a-z]{2,}$/i.test(s) || /^\\(left|begin|overline|mathbb|text)/.test(s) || /^\\(sin|cos|tan|log|ln)$/.test(s) ? s : '{' + s + '}'; };
  return one(el).trim().replace(/(?<!\\)\/\//g, '\\parallel ');
}
function mathml2tex(src) {
  const d = parseXml(src.replace(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)(\w+);/gi, (m, a, b) => { const t = document.createElement('textarea'); t.innerHTML = '&' + b + ';'; return t.value; }));
  const x = mml2omml(d.documentElement, { display: true, warn: [] });
  return omml2tex(parseXml(`<m:oMath xmlns:m="${M}" xmlns:w="${W}">${x}</m:oMath>`).documentElement);
}
// 貼上任何來源：LaTeX、MathML、Word 方程式
function importAny(s) {
  s = s.trim();
  if (/<(\w+:)?math[\s>]/.test(s)) return mathml2tex(s.slice(s.search(/<(\w+:)?math[\s>]/)).replace(/(<\/(\w+:)?math>)[\s\S]*$/, '$1'));
  return s.replace(/^\$\$?([\s\S]*?)\$\$?$/, '$1').replace(/^\\[[(]([\s\S]*?)\\[\])]$/, '$1').trim();
}

/* ================= 圖片 ================= */
// 指數裡的分數多抬高一點（約和 MathType 一樣），才看得出是次方。只影響畫出來的圖，不改原始碼
let lifting = false, liftOn = false;
function liftFilter({ data }) {
  if (!lifting) return;
  const hasFrac = n => n.kind === 'mfrac' || (n.childNodes || []).some(c => c && !/^m(sup|sub|subsup|root|sqrt)$/.test(c.kind) && hasFrac(c));
  data.root.walkTree(n => {
    if (n.kind !== 'msup' && n.kind !== 'msubsup') return; const s = n.childNodes[n.childNodes.length - 1];
    if (!s || s.kind === 'mpadded' || !hasFrac(s)) return;
    const pad = n.factory.create('mpadded', { depth: '+' + LIFT / .7 + 'em' }); n.replaceChild(pad, s); pad.appendChild(s);
  });
}
const LIFT = .2; // em
function svg(tex, o = {}) { // o: size(pt) color display
  if (!liftOn) { liftOn = true; root.MathJax.startup.document.inputJax[0].postFilters.add(liftFilter); }
  lifting = true; let wrap; try { wrap = root.MathJax.tex2svg(clean(tex).replace(/\\tag\*?\{[^}]*\}/g, ''), { display: o.display !== false }); } finally { lifting = false; }
  const pt = o.size || 12;
  const s = wrap.querySelector('svg');
  if (wrap.querySelector('[data-mml-node="merror"]')) throw Error('LaTeX 語法錯誤');
  s.querySelectorAll('mjx-assistive-mml').forEach(x => x.remove()); flatten(s);
  const vb = ink(s, s.getAttribute('viewBox').split(' ').map(Number)), k = pt / 1000; s.setAttribute('viewBox', vb.join(' '));
  const w = Math.max(vb[2], 100) * k, h = vb[3] * k, depth = (vb[1] + vb[3]) * k;
  s.setAttribute('width', w.toFixed(3) + 'pt'); s.setAttribute('height', h.toFixed(3) + 'pt'); s.removeAttribute('style'); s.removeAttribute('focusable'); s.removeAttribute('role');
  // MathJax 的格線與外框靠網頁 CSS，獨立檔案必須把樣式寫進去
  s.querySelectorAll('line, rect[data-frame]').forEach(l => {
    l.setAttribute('stroke', 'currentColor'); l.setAttribute('stroke-width', '70'); if (l.localName === 'rect') l.setAttribute('fill', 'none');
    if (/dashed/.test(l.getAttribute('class') || '')) l.setAttribute('stroke-dasharray', '140');
  });
  let out = new XMLSerializer().serializeToString(s).replace(/currentColor/g, o.color || '#000000');
  if (!/xmlns="/.test(out)) out = out.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return { xml: out, w, h, depth };
}
// 斜體字的頭尾會超出字寬，圖框要包住實際筆畫
function ink(s, vb) {
  if (!document.body) return vb;
  const box = document.createElement('div'), home = s.parentNode; box.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none'; box.append(s); document.body.append(box);
  try {
    const b = s.getBBox(), M = 15; if (!b.width || !b.height) return vb;
    const x0 = Math.min(vb[0], Math.floor(b.x - M)), y0 = Math.min(vb[1], Math.floor(b.y - M)), x1 = Math.max(vb[0] + vb[2], Math.ceil(b.x + b.width + M)), y1 = Math.max(vb[1] + vb[3], Math.ceil(b.y + b.height + M));
    return [x0, y0, x1 - x0, y1 - y0];
  } finally { if (home) home.append(s); box.remove(); }
}
// MathJax 用「內嵌 svg＋裁切」畫可伸縮的橫線與直線，Word 等軟體不一定認得；換成等大的長方形
function flatten(s) {
  const nest = [...s.querySelectorAll('svg')]; if (!nest.length || !document.body) return;
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none'; const home = s.parentNode; box.append(s); document.body.append(box);
  try {
    for (const n of nest) {
      const g = n.querySelector('path,use,rect'); if (!g) continue;
      const b = g.getBBox(), m = n.parentNode.getScreenCTM().inverse().multiply(g.getScreenCTM());
      const P = [[b.x, b.y], [b.x + b.width, b.y + b.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]), v = k => parseFloat(n.getAttribute(k) || 0);
      const x0 = Math.max(v('x'), Math.min(P[0][0], P[1][0])), x1 = Math.min(v('x') + v('width'), Math.max(P[0][0], P[1][0])), y0 = Math.max(v('y'), Math.min(P[0][1], P[1][1])), y1 = Math.min(v('y') + v('height'), Math.max(P[0][1], P[1][1]));
      if (x1 <= x0 || y1 <= y0) { n.remove(); continue; }
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); for (const [k, q] of [['x', x0], ['y', y0], ['width', x1 - x0], ['height', y1 - y0]]) r.setAttribute(k, +q.toFixed(2)); r.setAttribute('stroke', 'none'); n.replaceWith(r);
    }
  } finally { if (home) home.append(s); box.remove(); }
}
async function png(sv, dpi = 600, bg) {
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sv.xml); await img.decode();
  const k = Math.min(dpi / 72, 8000 / Math.max(sv.w, sv.h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(sv.w * k)); c.height = Math.max(1, Math.ceil(sv.h * k));
  const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('圖片產生失敗')), 'image/png'));
}

/* ================= DOCX ================= */
const TEXRE = /\$\$([^\uFFFC]+?)\$\$|\\\[([^\uFFFC]+?)\\\]|\\\(([^\uFFFC]+?)\\\)|(?<!\\)\$((?:\\[^\uFFFC]|[^$\\\uFFFC])+?)\$/g;
const money = s => !/[\\^_=]/.test(s) && [...s].some(isCJK); // 「$100 買…找 $20」這類金額不轉
const ALT = 'LaTeX: ', ALTD = 'LaTeX display: '; // 圖片替代文字裡保存原始碼，之後可還原
const altTex = s => { const m = /^\s*LaTeX( display)?\s*:\s*/.exec(s); return m && { tex: s.slice(m[0].length).trim(), ...(m[1] ? { disp: true } : {}) }; };

function runInfo(r) {
  const pr = r && kids(r).find(k => k.localName === 'rPr' && k.namespaceURI === W), g = t => pr && kids(pr).find(k => k.localName === t);
  const v = (t, a = 'val') => { const x = g(t); return x ? x.getAttributeNS(W, a) || undefined : undefined; };
  const col = v('color');
  return { size: v('sz') ? +v('sz') : undefined, color: col && col !== 'auto' && col !== '000000' ? col : undefined, eaFont: v('rFonts', 'eastAsia') };
}
function styleSizes(xml) { // 沒寫在 run 上的字級從樣式取
  const map = {}; let def = 20;
  if (!xml) return { map, def };
  const d = parseXml(xml), sz = n => { const e = n && n.getElementsByTagNameNS(W, 'sz')[0]; return e ? +e.getAttributeNS(W, 'val') : 0; };
  def = sz(d.getElementsByTagNameNS(W, 'docDefaults')[0]) || 20;
  const st = {};
  for (const s of d.getElementsByTagNameNS(W, 'style')) st[s.getAttributeNS(W, 'styleId')] = { sz: sz(s), base: s.getElementsByTagNameNS(W, 'basedOn')[0]?.getAttributeNS(W, 'val'), dflt: s.getAttributeNS(W, 'default') === '1' && s.getAttributeNS(W, 'type') === 'paragraph' };
  const res = (id, n = 0) => !st[id] || n > 20 ? 0 : st[id].sz || res(st[id].base, n + 1);
  for (const id in st) { map[id] = res(id); if (st[id].dflt) map[''] = map[id]; }
  return { map, def };
}

/* convertPart：處理一個 XML 部件
   env: {xml, rels:{id:{target,type}}, readBin(target)->Uint8Array|null, addImage(pngBlob,svg)->{png,svg}, styles, o, log} */
async function convertPart(env) {
  const { o, log } = env, doc = parseXml(env.xml);
  const jobs = [];
  const all = (ns, t) => [...doc.getElementsByTagNameNS(ns, t)];
  const para = n => { while (n && !(n.localName === 'p' && n.namespaceURI === W)) n = n.parentNode; return n; };
  const info = (r, p) => {
    const i = runInfo(r);
    if (!i.size && p) { const id = p.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val') || ''; i.size = env.styles.map[id] || env.styles.map[''] || env.styles.def; }
    return i;
  };
  // 1. LaTeX 文字
  if (o.from.tex) for (const p of all(W, 'p')) {
    const hosts = [p, ...['hyperlink', 'ins', 'smartTag'].flatMap(t => [...p.getElementsByTagNameNS(W, t)].filter(h => para(h) === p))];
    for (const host of hosts) scan(host, p);
  }
  function scan(host, p) {
    const segs = []; let s = '';
    for (const r of kids(host)) {
      if (r.localName === 'r' && r.namespaceURI === W) {
        for (const t of kids(r)) {
          if (t.localName === 't') { segs.push({ r, t, a: s.length, len: t.textContent.length }); s += t.textContent; }
          else if (t.localName === 'rPr' || t.localName === 'lastRenderedPageBreak') continue;
          else if (t.localName === 'tab' || t.localName === 'br' || t.localName === 'cr') { segs.push({ r, t, a: s.length, len: 1, atom: 1 }); s += t.localName === 'br' && t.getAttributeNS(W, 'type') === 'page' ? '\uFFFC' : ' '; }
          else { segs.push({ r, t, a: s.length, len: 1, atom: 1 }); s += '\uFFFC'; }
        }
      } else if (!/^(proofErr|bookmarkStart|bookmarkEnd|pPr|commentRangeStart|commentRangeEnd|permStart|permEnd)$/.test(r.localName)) s += '\uFFFC';
    }
    if (!/[$]|\\[([]/.test(s)) return;
    const hits = []; let m; TEXRE.lastIndex = 0;
    while ((m = TEXRE.exec(s))) {
      const disp = m[1] !== undefined || m[2] !== undefined, tex = (m[1] ?? m[2] ?? m[3] ?? m[4]).trim();
      if (!tex || (m[4] !== undefined && money(m[4]))) { if (m[4] !== undefined) TEXRE.lastIndex = m.index + 1; continue; }
      hits.push({ a: m.index, b: m.index + m[0].length, tex, disp });
    }
    // 由後往前切，前面的位置才不會跑掉
    for (const h of hits.reverse()) {
      const inside = segs.filter(g => g.a < h.b && g.a + g.len > h.a && g.r.parentNode);
      if (!inside.length) continue;
      const f = inside[0], l = inside[inside.length - 1], mark = doc.createElementNS(W, 'w:MARK');
      const keep = s.slice(l.a, l.a + l.len).slice(h.b - l.a), head = f.atom ? '' : s.slice(f.a, h.a);
      // 尾段
      if (!l.atom) {
        const tail = l.r.cloneNode(false), pr = kids(l.r).find(k => k.localName === 'rPr'); if (pr) tail.appendChild(pr.cloneNode(true));
        if (keep) { const t = doc.createElementNS(W, 'w:t'); t.setAttribute('xml:space', 'preserve'); t.textContent = l.t.textContent.slice(h.b - l.a); tail.appendChild(t); }
        let q = l.t.nextSibling; const mv = []; while (q) { mv.push(q); q = q.nextSibling; } mv.forEach(x => tail.appendChild(x));
        segs.forEach(g => { if (mv.includes(g.t)) g.r = tail; });
        if (kids(tail).some(k => k.localName !== 'rPr')) l.r.parentNode.insertBefore(tail, l.r.nextSibling);
      }
      const inf = info(f.r, p);
      f.r.parentNode.insertBefore(mark, f.r.nextSibling);
      for (const g of inside.slice(1)) { g.t.remove(); if (!kids(g.r).some(k => k.localName !== 'rPr')) g.r.remove(); }
      if (f.atom) f.t.remove(); else { f.t.textContent = head; f.t.setAttribute('xml:space', 'preserve'); if (!head) f.t.remove(); f.len = head.length; }
      if (!kids(f.r).some(k => k.localName !== 'rPr')) f.r.remove();
      jobs.push({ mark, tex: h.tex, disp: h.disp, inf, raw: s.slice(h.a, h.b), kind: 'LaTeX', r: f.r, p });
    }
  }
  // 2. MathType／方程式 3.0 物件
  if (o.from.mt) for (const ob of all(W, 'object')) {
    const ole = [...ob.getElementsByTagName('*')].find(x => x.localName === 'OLEObject');
    if (!ole || !/^Equation\./i.test(ole.getAttribute('ProgID') || '')) continue;
    const r = ob.parentNode, p = para(ob), rel = env.rels[ole.getAttributeNS(R, 'id')];
    try {
      const bin = rel && await env.readBin(rel.target); if (!bin) throw Error('找不到內嵌資料');
      const tex = scriptFrac(root.Mtef.fromOle(bin)); if (!tex) throw Error('空白方程式');
      const own = root.Mtef.color().slice(1); // 物件自己的顏色，和旁邊文字無關
      const mark = doc.createElementNS(W, 'w:MARK'); r.parentNode.insertBefore(mark, r.nextSibling);
      jobs.push({ mark, tex, disp: false, inf: { ...info(r, p), color: own && own !== '000000' ? own : undefined }, kind: 'MathType', drop: () => { ob.remove(); if (!kids(r).some(k => k.localName !== 'rPr')) r.remove(); }, r, p });
    } catch (e) { log.push({ ok: false, kind: 'MathType', tex: '(MathType 物件)', msg: e.message }); }
  }
  // 3. Word 方程式
  if (o.from.omml) for (const m of all(M, 'oMath').filter(m => m.parentNode)) {
    const par = m.parentNode.localName === 'oMathPara' ? m.parentNode : null, tgt = par || m;
    if (par && kids(par).filter(k => k.localName === 'oMath')[0] !== m) continue;
    const tex = omml2tex(tgt); if (!tex) continue;
    const sz = [...m.getElementsByTagNameNS(W, 'sz')][0], inf = info(null, para(m)); if (sz) inf.size = +sz.getAttributeNS(W, 'val');
    const mark = doc.createElementNS(W, 'w:MARK'); tgt.parentNode.insertBefore(mark, tgt);
    jobs.push({ mark, tex, disp: !!par, inf, kind: 'Word 方程式', drop: () => tgt.remove(), p: para(m) });
  }
  // 4. 本工具產生的圖片
  if (o.from.img) for (const dw of all(W, 'drawing')) {
    const pr = [...dw.getElementsByTagName('*')].find(x => x.localName === 'docPr'), ds = pr && pr.getAttribute('descr') || '';
    const at = altTex(ds); if (!at) continue;
    const r = dw.parentNode, mark = doc.createElementNS(W, 'w:MARK'); r.parentNode.insertBefore(mark, r.nextSibling);
    jobs.push({ mark, tex: scriptFrac(at.tex), disp: !!at.disp, inf: { ...info(r, para(r)) }, kind: '圖片算式', drop: () => { dw.remove(); if (!kids(r).some(k => k.localName !== 'rPr')) r.remove(); }, p: para(dw) });
  }
  // 寫回
  const frag = xml => { const d = parseXml(`<x xmlns:w="${W}" xmlns:m="${M}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${xml}</x>`); return [...d.documentElement.childNodes].map(n => doc.importNode(n, true)); };
  const textRun = (s, j) => { const r = doc.createElementNS(W, 'w:r'), pr = j.r && kids(j.r).find(k => k.localName === 'rPr'); if (pr) r.appendChild(pr.cloneNode(true)); const t = doc.createElementNS(W, 'w:t'); t.setAttribute('xml:space', 'preserve'); t.textContent = s; r.appendChild(t); return [r]; };
  const center = p => {
    let pr = kids(p).find(k => k.localName === 'pPr'); if (!pr) { pr = doc.createElementNS(W, 'w:pPr'); p.insertBefore(pr, p.firstChild); }
    if (kids(pr).some(k => k.localName === 'jc')) return;
    const jc = doc.createElementNS(W, 'w:jc'); jc.setAttributeNS(W, 'w:val', 'center');
    pr.insertBefore(jc, kids(pr).find(k => /^(textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|sectPr|pPrChange)$/.test(k.localName)) || null);
  };
  const order = new Map(all(W, 'MARK').map((m, i) => [m, i])); jobs.sort((a, b) => order.get(a.mark) - order.get(b.mark));
  for (const j of jobs) {
    if (o.bigFrac && o.to !== 'tex') j.tex = bigFrac(j.tex);
    let out, how = o.to;
    try {
      const alone = j.disp && j.p && j.mark.parentNode === j.p && kids(j.p).every(k => k === j.mark || /^(pPr|bookmark|proofErr)/.test(k.localName) || k.localName === 'oMathPara' || (k.localName === 'r' && !k.textContent.trim() && !k.getElementsByTagNameNS(W, 'drawing').length));
      if (o.to === 'tex') { out = textRun((j.disp ? '$$' : '$') + outTex(j.tex) + (j.disp ? '$$' : '$'), j); }
      else {
        let res = null, tex = j.tex;
        if (alone && o.number && !/\\tag\b/.test(tex)) tex += `\\tag{${++env.count.n}}`;
        if (o.to === 'omml') {
          res = omml(tex, { ...j.inf, font: o.font, display: j.disp });
          if (res.warn.length) { how = 'img'; j.note = [...new Set(res.warn)].join('、') + ' Word 方程式不支援，改用圖片'; }
        }
        if (how === 'omml') out = frag(alone ? `<m:oMathPara>${res.xml}</m:oMathPara>` : res.xml);
        else {
          const sv = svg(j.tex, { size: (j.inf.size || 24) / 2, display: j.disp || j.kind === '圖片算式', color: j.inf.color ? '#' + j.inf.color : '#000000' }), id = await env.addImage(await png(sv), sv.xml);
          const tag = alone && (tex.match(/\\tag\{([^}]*)\}/) || [])[1];
          out = frag(picXml(id, sv, j.tex, env.picId.n++, j.disp, (j.inf.size || 24) / 2, j.inf.color ? '#' + j.inf.color : '#000000') + (tag ? `<w:r><w:t xml:space="preserve">\u2003(${esc(tag)})</w:t></w:r>` : ''));
          if (alone) center(j.p);
        }
      }
      if (j.drop) j.drop();
      out.forEach(n => j.mark.parentNode.insertBefore(n, j.mark));
      log.push({ ok: true, kind: j.kind, tex: j.tex, how, msg: j.note || '' });
    } catch (e) {
      if (j.raw) textRun(j.raw, j).forEach(n => j.mark.parentNode.insertBefore(n, j.mark));
      log.push({ ok: false, kind: j.kind, tex: j.tex, msg: e.message || String(e) });
    }
    j.mark.remove();
  }
  let xml = new XMLSerializer().serializeToString(doc);
  if (!/^<\?xml/.test(xml)) xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + xml;
  return xml;
}
function picXml(id, sv, tex, n, disp, pt = 12, color = '#000000') { // 字級與顏色也記在這個字元上，下次修改或轉換才不會變
  const cx = Math.round(sv.w * 12700), cy = Math.round(sv.h * 12700), pos = -Math.round(sv.depth * 2);
  return `<w:r><w:rPr><w:color w:val="${color.slice(1)}"/><w:position w:val="${pos}"/><w:sz w:val="${Math.round(pt * 2)}"/><w:szCs w:val="${Math.round(pt * 2)}"/></w:rPr><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Equation ${n}" descr="${esc((disp ? ALTD : ALT) + tex)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="eq${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id.png}"><a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="${id.svg}"/></a:ext></a:extLst></a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

const RELNS = 'http://schemas.openxmlformats.org/package/2006/relationships';
async function docx(buf, o, progress = () => { }) {
  const zip = await root.JSZip.loadAsync(buf);
  if (!zip.file('word/document.xml')) throw Error('這不是 Word 的 .docx 檔');
  const parts = Object.keys(zip.files).filter(f => /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/.test(f)).sort((a, b) => (b === 'word/document.xml') - (a === 'word/document.xml'));
  const styles = styleSizes(await zip.file('word/styles.xml')?.async('string')), log = [], count = { n: 0 }, picId = { n: 90001 }; let img = 1, usedImg = false;
  const norm = t => t.startsWith('/') ? t.slice(1) : ('word/' + t).replace(/[^/]+\/\.\.\//g, '');
  for (const f of parts) {
    progress(f);
    const relPath = f.replace('word/', 'word/_rels/') + '.rels', relXml = await zip.file(relPath)?.async('string') || `<Relationships xmlns="${RELNS}"/>`;
    const rd = parseXml(relXml), rels = {};
    kids(rd.documentElement).forEach(r => { rels[r.getAttribute('Id')] = { target: r.getAttribute('Target'), el: r }; });
    const add = (type, target) => { const e = rd.createElementNS(RELNS, 'Relationship'); let k = 1; while (rels['rIdEq' + k]) k++; const id = 'rIdEq' + k; e.setAttribute('Id', id); e.setAttribute('Type', R + '/' + type); e.setAttribute('Target', target); rd.documentElement.appendChild(e); rels[id] = { target, el: e }; return id; };
    const xml0 = await zip.file(f).async('string');
    const xml = await convertPart({
      xml: xml0, rels, styles, o, log, count, picId,
      readBin: async t => zip.file(norm(t))?.async('uint8array'),
      addImage: async (p, s) => { while (zip.file(`word/media/eq${img}.png`)) img++; const n = img++; usedImg = true; zip.file(`word/media/eq${n}.png`, p, { createFolders: false }); zip.file(`word/media/eq${n}.svg`, s, { createFolders: false }); return { png: add('image', `media/eq${n}.png`), svg: add('image', `media/eq${n}.svg`) }; },
    });
    if (xml === xml0) continue;
    // 清掉已無人使用的 MathType 物件與預覽圖
    for (const id in rels) if (/embeddings\/|media\//.test(rels[id].target) && xml0.includes(`"${id}"`) && !xml.includes(`"${id}"`)) { rels[id].el.remove(); rels[id].gone = norm(rels[id].target); }
    zip.file(f, xml);
    zip.file(relPath, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(rd).replace(/^<\?xml[^>]*\?>\s*/, ''));
    const gone = Object.values(rels).filter(r => r.gone).map(r => r.gone);
    if (gone.length) { const others = (await Promise.all(Object.keys(zip.files).filter(x => /\.rels$/.test(x)).map(x => zip.file(x).async('string')))).join(); gone.forEach(g => { if (!others.includes(g.split('/').pop() + '"')) zip.remove(g); }); }
  }
  if (usedImg) {
    let ct = await zip.file('[Content_Types].xml').async('string');
    for (const [e, t] of [['png', 'image/png'], ['svg', 'image/svg+xml']]) if (!new RegExp(`Extension="${e}"`, 'i').test(ct)) ct = ct.replace(/(<Types[^>]*>)/, `$1<Default Extension="${e}" ContentType="${t}"/>`);
    zip.file('[Content_Types].xml', ct);
  }
  for (const k of Object.keys(zip.files)) if (zip.files[k].dir) delete zip.files[k]; // 資料夾項目會讓部分雲端服務打不開
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  return { blob, log };
}
// 給 Word 增益集插入用的單檔 OOXML
function flatOpc(body) {
  return `<pkg:package xmlns:pkg="http://schemas.microsoft.com/office/2006/xmlPackage"><pkg:part pkg:name="/_rels/.rels" pkg:contentType="application/vnd.openxmlformats-package.relationships+xml"><pkg:xmlData><Relationships xmlns="${RELNS}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships></pkg:xmlData></pkg:part><pkg:part pkg:name="/word/document.xml" pkg:contentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"><pkg:xmlData><w:document xmlns:w="${W}" xmlns:m="${M}"><w:body><w:p>${body}</w:p></w:body></w:document></pkg:xmlData></pkg:part></pkg:package>`;
}
// 從 Word 選取範圍的 OOXML 取出第一個算式
function fromFlatOpc(xml) {
  let d;
  try { d = parseXml(xml); } catch (e) { // 整包讀不了時，只取算式那一段
    const doc = /<w:document\b([^>]*)>/.exec(xml), eq = /<m:oMathPara\b[\s\S]*?<\/m:oMathPara>|<m:oMath\b[\s\S]*?<\/m:oMath>/.exec(xml), al = /\bdescr="([^"]*LaTeX[^"]*)"/.exec(xml);
    if (!eq && !al) throw e;
    d = parseXml(`<x${doc ? doc[1] : ` xmlns:m="${M}" xmlns:w="${W}"`}>${eq ? eq[0] : `<docPr descr="${al[1]}"/>`}</x>`);
  }
  const m = d.getElementsByTagNameNS(M, 'oMathPara')[0] || d.getElementsByTagNameNS(M, 'oMath')[0];
  if (m) return omml2tex(m);
  const pr = [...d.getElementsByTagName('*')].find(x => x.localName === 'docPr' && altTex(x.getAttribute('descr') || '')); if (pr) return altTex(pr.getAttribute('descr')).tex;
  for (const p of [...d.getElementsByTagName('*')].filter(x => x.localName === 'part' && /oleObject|embeddings/i.test([...x.attributes].map(a => a.value).join()))) {
    try { return scriptFrac(root.Mtef.fromOle(Uint8Array.from(atob(p.textContent.replace(/\s/g, '')), c => c.charCodeAt(0)))); } catch (e) { }
  }
  const t = [...d.getElementsByTagNameNS(W, 't')].map(x => x.textContent).join(''); TEXRE.lastIndex = 0; const h = TEXRE.exec(t);
  return h ? (h[1] ?? h[2] ?? h[3] ?? h[4]) : '';
}
// 和文字基線對齊的向量圖，原始碼存在替代文字裡，之後可以讀回來改
const b64 = async bl => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
async function picOpc(tex, o = {}) {
  const sv = svg(tex, o), n = 1000 + Math.floor(Math.random() * 1e8), part = (e, t, d) => `<pkg:part pkg:name="/word/media/eq1.${e}" pkg:contentType="${t}" pkg:compression="store"><pkg:binaryData>${d}</pkg:binaryData></pkg:part>`;
  const run = picXml({ png: 'rIdP', svg: 'rIdS' }, sv, o.alt || tex, n, false, o.size, o.color);
  return flatOpc(run).replace('</pkg:package>', `<pkg:part pkg:name="/word/_rels/document.xml.rels" pkg:contentType="application/vnd.openxmlformats-package.relationships+xml"><pkg:xmlData><Relationships xmlns="${RELNS}"><Relationship Id="rIdP" Type="${R}/image" Target="media/eq1.png"/><Relationship Id="rIdS" Type="${R}/image" Target="media/eq1.svg"/></Relationships></pkg:xmlData></pkg:part>${part('png', 'image/png', await b64(await png(sv)))}${part('svg', 'image/svg+xml', await b64(new Blob([sv.xml])))}</pkg:package>`)
    .replace('<w:document ', '<w:document xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="' + R + '" ');
}
const template = t => t.replace(/#[?@]/g, '\\unicode{xE0FF}');
// MathLive 的輸出整理成一般 LaTeX
const plain = s => s.replace(/\\placeholder(\[[^\]]*\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g, '{$2}').replace(/\\mleft/g, '\\left').replace(/\\mright/g, '\\right').replace(/\\differentialD\s?/g, 'd').replace(/\\exponentialE\s?/g, 'e').replace(/\\imaginaryI\s?/g, 'i').replace(/\\lparen\s?/g, '(').replace(/\\rparen\s?/g, ')').replace(/\\overarc\b/g, '\\overparen');
root.Eq = { scriptFrac, dress, font: () => fontState, plain, picOpc, template, opt, outTex, bigFrac, money, TEXRE, altTex, ready, clean, mathml, omml, omml2tex, mathml2tex, importAny, svg, png, docx, flatOpc, fromFlatOpc, ALT, esc };
})(self);
