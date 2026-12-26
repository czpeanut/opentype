// MathType／方程式編輯器 3.0 的 MTEF 二進位格式 → LaTeX
// 支援 MTEF v5（MathType 4 以後）與 v3（方程式編輯器 3.0）
(function (root) {
'use strict';

/* ---------- OLE 複合檔（CFB）讀取 ---------- */
function readStream(u8, wanted) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== 0xE011CFD0) throw Error('不是 OLE 檔');
  const ss = 1 << dv.getUint16(30, true), mss = 1 << dv.getUint16(32, true);
  const off = s => (s + 1) * ss, END = 0xFFFFFFFA;
  const difat = [];
  for (let i = 0; i < 109; i++) difat.push(dv.getUint32(76 + i * 4, true));
  let ds = dv.getUint32(68, true), guard = 0;
  while (ds < END && guard++ < 1000) {
    for (let i = 0; i < ss / 4 - 1; i++) difat.push(dv.getUint32(off(ds) + i * 4, true));
    ds = dv.getUint32(off(ds) + ss - 4, true);
  }
  const fat = [];
  for (const s of difat) if (s < END) for (let i = 0; i < ss / 4; i++) {
    const p = off(s) + i * 4; fat.push(p + 4 <= u8.length ? dv.getUint32(p, true) : 0xFFFFFFFF);
  }
  const chain = start => {
    const parts = []; let s = start, n = 0;
    while (s < END && n++ <= fat.length) { parts.push(u8.subarray(off(s), off(s) + ss)); s = fat[s]; }
    return concat(parts);
  };
  const dir = chain(dv.getUint32(48, true)), dd = new DataView(dir.buffer);
  const entries = [];
  for (let p = 0; p + 128 <= dir.length; p += 128) {
    const len = dd.getUint16(p + 64, true); let name = '';
    for (let i = 0; i < len - 2; i += 2) name += String.fromCharCode(dd.getUint16(p + i, true));
    entries.push({ name, type: dir[p + 66], start: dd.getUint32(p + 116, true), size: dd.getUint32(p + 120, true) });
  }
  const e = entries.find(x => x.type === 2 && x.name === wanted);
  if (!e) throw Error('OLE 內沒有 ' + wanted);
  if (e.size >= dv.getUint32(56, true)) return chain(e.start).subarray(0, e.size);
  const mini = chain(entries.find(x => x.type === 5).start);
  const mf = chain(dv.getUint32(60, true)), md = new DataView(mf.buffer);
  const parts = []; let s = e.start, n = 0;
  while (s < END && n++ < mf.length) { parts.push(mini.subarray(s * mss, (s + 1) * mss)); s = md.getUint32(s * 4, true); }
  return concat(parts).subarray(0, e.size);
}
function concat(parts) {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/* ---------- MTEF 記錄解析 ---------- */
const V3 = [0, 1, 2, 3, 4, 5, 6, 7, 9, 9, 9, 9, 9, 10, 11, 'script', 12, 13, 14, 14, 14, 15, 15, 15, 15, 15, 15, 24, 24,
  16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 23, 26, 11, 21, 22, 'lscript', 30, 31, 31, 37];

function parse(b) {
  let p = 0;
  const ver = b[0];
  if (ver !== 5 && ver !== 3) throw Error('不支援的 MTEF 版本 ' + ver);
  const u8 = () => { if (p >= b.length) throw Error('MTEF 資料不完整'); return b[p++]; };
  const u16 = () => { const l = u8(); return l | u8() << 8; };
  const uint = () => { const a = u8(); return a < 255 ? a : u16(); };
  const strz = () => { let s = ''; for (let c; (c = u8());) s += String.fromCharCode(c); return s; };
  const nudge = () => { const x = u8(), y = u8(); if (x === 128 && y === 128) { u16(); u16(); } };
  const ruler = () => { const n = u8(); p += n * 3; };
  p = 5;
  if (ver === 5) { strz(); u8(); }

  function list() {
    const out = [];
    for (;;) {
      if (p >= b.length) return out;
      const r = rec();
      if (r === null) return out;
      if (r) out.push(r);
    }
  }
  function rec() {
    let t = u8(), o = 0;
    if (ver === 3) { o = t >> 4; t &= 15; }
    if (t === 0) return null;
    if (ver === 5 && t >= 1 && t <= 6) o = u8();
    switch (t) {
      case 1: {
        if (o & 8) nudge();
        if (o & 4) u16();
        if (o & 2) { if (b[p] === 7) p++; ruler(); }
        return { t: 'line', nul: !!(o & 1), c: o & 1 ? [] : list() };
      }
      case 2: {
        if (o & 8) nudge();
        const face = (u8() + 128) & 255; let code = 0, em = [];
        if (ver === 5) {
          if (!(o & 32)) code = u16();
          let fp = 0;
          if (o & 4) fp = u8(); else if (o & 16) fp = u16();
          if (o & 32) code = fp;
          if (o & 1) em = list();
        } else { code = u16(); if (o & 2) em = list(); }
        return { t: 'char', face, code, em: em.map(x => x.e) };
      }
      case 3: {
        if (o & 8) nudge();
        let sel = u8(), v = u8();
        if (ver === 5 && v & 128) v = v & 127 | u8() << 8;
        u8();
        const raw = sel, c = list();
        if (ver === 3) {
          sel = V3[sel];
          if (sel === 'script' || sel === 'lscript') { const pre = sel === 'lscript'; sel = [28, 27, 29][v] ?? 29; v = pre ? 1 : 0; }
          else if (sel <= 8) v = [3, 1, 2][v] ?? 3;
          else if (sel === 14) v = raw === 20 ? 0x30 : [0x24, 0x28, 0x2c][v] ?? 0x20;
          else if (sel === 15) v = [1, 2, 3, 1, 2, 3][raw - 21];
          else if (raw === 41) v = 2;
          else if (raw === 11 || sel === 24) v = raw === 27 ? 1 : 0;
          else if (raw === 46) v = [5, 6, 7][v]; else if (raw === 47) v = [1, 2, 3][v];
          else if (raw === 45) v = [3, 1, 2][v];
          else if (sel === 37) v = 30;
          else if (sel === 9) v = { 8: 0x22, 9: 0x33, 10: 0x23, 11: 0x12, 12: 0x30 }[raw];
        }
        return { t: 'tmpl', sel, v, c };
      }
      case 4: {
        if (o & 8) nudge();
        const h = u8(); u8();
        if (o & 2) { if (b[p] === 7) p++; ruler(); }
        return { t: 'pile', h, c: list() };
      }
      case 5: {
        if (o & 8) nudge();
        u8(); const h = u8(); u8();
        const rows = u8(), cols = u8();
        const bits = n => { const a = []; for (let i = 0; i < Math.floor((n + 4) / 4); i++) { const x = u8(); a.push(x & 3, x >> 2 & 3, x >> 4 & 3, x >> 6 & 3); } return a.slice(0, n + 1); };
        const rp = bits(rows), cp = bits(cols);
        return { t: 'matrix', h, rows, cols, rp, cp, c: list() };
      }
      case 6: { if (o & 8) nudge(); const e = u8(); if (ver === 3 && b[p] === 0 && b[p + 1] !== undefined && b[p + 1] === 0) p++; return { t: 'embell', e }; }
      case 7: ruler(); return 0;
      case 8: if (ver === 3) { u8(); u8(); strz(); } else { uint(); u8(); } return 0;
      case 9: { const s = u8(); if (s === 101) u16(); else if (s === 100) { u8(); u16(); } else u8(); return 0; }
      case 10: case 11: case 12: case 13: case 14: return 0;
      case 15: { const c = uint(); if (!used.includes(c)) used.push(c); return 0; }
      case 16: { const f = u8(), v = []; for (let i = 0; i < (f & 1 ? 4 : 3); i++) { v.push((u8() | u8() << 8) / 1000); } if (f & 4) strz(); defs.push(f & 1 ? [0, 1, 2].map(i => (1 - v[i]) * (1 - v[3])) : v); return 0; }
      case 17: uint(); strz(); return 0;
      case 18: {
        u8();
        for (let k = 0; k < 2; k++) {
          let n = u8(), hi = true;
          const nib = () => { const x = hi ? b[p] >> 4 : b[p++] & 15; hi = !hi; return x; };
          while (n--) { nib(); while (nib() !== 15); }
          if (!hi) p++;
        }
        let n = u8(); while (n--) if (u8()) u8();
        return 0;
      }
      case 19: strz(); return 0;
      default: if (t >= 100) { const n = uint(); p += n; return 0; }
        throw Error('未知的 MTEF 記錄 ' + t);
    }
  }
  return list();
}

/* ---------- 樹 → LaTeX ---------- */
const PUA = { 0xEF00: '', 0xEF01: '', 0xEF02: '\\,', 0xEF03: '\\:', 0xEF04: '\\;', 0xEF05: '\\quad', 0xEF08: '\\,', 0xEF09: '\\,', 0xEF22: '', 0xEF23: '',
  0xEB00: '\\nless', 0xE98F: '', 0xE990: '', 0xEC07: '|', 0xEC08: '|', 0xE932: '\\iff' };
const FUN = new Set(('sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh coth log ln lg exp lim max min sup inf det dim gcd deg arg hom ker Pr').split(' '));
const EM = { 2: '\\dot', 3: '\\ddot', 4: '\\dddot', 8: '\\tilde', 9: '\\hat', 10: '\\not', 11: '\\vec', 12: '\\overleftarrow', 13: '\\overleftrightarrow',
  14: '\\overrightharpoon', 15: '\\overleftharpoon', 16: '\\cancel', 17: '\\bar', 19: '\\overparen', 20: '\\overset{\\smile}', 21: '\\xcancel', 22: '\\cancel', 23: '\\bcancel',
  24: '\\ddddot', 25: '\\underset{.}', 26: '\\underset{..}', 27: '\\underset{...}', 28: '\\underset{....}', 29: '\\underline', 30: '\\underset{\\sim}', 31: '\\underset{\\frown}', 32: '\\underparen',
  33: '\\underrightarrow', 34: '\\underleftarrow', 35: '\\underleftrightarrow', 36: '\\underset{\\rightharpoonup}', 37: '\\underset{\\leftharpoonup}' };
const DELIM = { '{': '\\{', '}': '\\}', '〈': '\\langle', '〉': '\\rangle', '⟨': '\\langle', '⟩': '\\rangle', '\u2329': '\\langle', '\u232A': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil',
  '‖': '\\|', '∥': '\\|', '|': '|', '∣': '|', '⟦': '[', '⟧': ']', '〚': '[', '〛': ']' };

function toTex(nodes) {
  const T = root.EqChars, join = T.join;
  const slots = x => x.c.filter(k => k.t === 'line' || k.t === 'pile');
  const S = (x, i) => { const s = slots(x)[i]; return s ? slot(s) : ''; };
  const slot = s => s.t === 'pile' ? pile(s) : seq(s.c);

  function ch(c) {
    if (c.code in PUA) return PUA[c.code];
    if (c.code >= 0xE000 && c.code <= 0xF8FF) return '';
    return T.tex(String.fromCharCode(c.code));
  }
  function seq(list) {
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (n.t === 'char') {
        const isTxt = f => f === 1 || f === 12;
        const plain = k => k && k.t === 'char' && !k.em.length && k.code < 0xE000;
        const cjk = c => c >= 0x2E80 && c <= 0x9FFF || c >= 0xFF00 && c <= 0xFFEF || c >= 0x3000 && c <= 0x303F;
        if (plain(n) && (isTxt(n.face) || cjk(n.code))) {
          let s = '';
          while (plain(list[i]) && (isTxt(list[i].face) || cjk(list[i].code))) s += String.fromCharCode(list[i++].code);
          i--; out.push(/^\s*$/.test(s) ? '\\ ' : '\\text{' + s.replace(/([#$%&_{}])/g, '\\$1') + '}'); continue;
        }
        if (n.face === 2 && plain(n) && /[a-z]/i.test(String.fromCharCode(n.code))) {
          let s = '';
          while (plain(list[i]) && list[i].face === 2 && /[a-z]/i.test(String.fromCharCode(list[i].code))) s += String.fromCharCode(list[i++].code);
          i--; out.push(FUN.has(s) ? '\\' + s : '\\operatorname{' + s + '}'); continue;
        }
        let s = ch(n);
        if (n.face === 7 && s) s = /^[A-Za-z0-9]$/.test(s) ? '\\mathbf{' + s + '}' : '\\boldsymbol{' + s + '}';
        for (const e of n.em) {
          if (e === 5) s += "'"; else if (e === 6) s += "''"; else if (e === 18) s += "'''"; else if (e === 7) s = '{}^{\\backprime}' + s;
          else if (EM[e]) s = EM[e] + (e === 10 ? ' ' + s : '{' + s + '}');
        }
        out.push(s);
      } else if (n.t === 'tmpl') out.push(tmpl(n));
      else if (n.t === 'pile') out.push(pile(n));
      else if (n.t === 'matrix') out.push(matrix(n));
      else if (n.t === 'line') out.push(seq(n.c));
    }
    return join(out);
  }
  const al = h => ({ 1: 'l', 3: 'r' }[h] || 'c');
  function pile(x) {
    const L = x.c.map(slot);
    if (L.length === 1) return L[0];
    if (x.h === 4) {
      const cut = L.map(l => { const m = l.match(/^((?:[^{}=<>]|\{(?:[^{}]|\{[^{}]*\})*\})*?)(=|<|>|\\(?:leq?|geq?|neq?|approx|equiv|sim)\b)([\s\S]*)$/); return m ? m[1] + '&' + m[2] + m[3] : '&' + l; });
      return '\\begin{aligned}' + cut.join('\\\\') + '\\end{aligned}';
    }
    return '\\begin{array}{' + al(x.h) + '}' + L.join('\\\\') + '\\end{array}';
  }
  function matrix(x, env) {
    const cells = x.c.map(slot), rows = [];
    for (let r = 0; r < x.rows; r++) rows.push(cells.slice(r * x.cols, (r + 1) * x.cols).join('&'));
    const lined = [...x.rp, ...x.cp].some(Boolean);
    if (env && !lined && x.h !== 3) return '\\begin{' + env + '}' + rows.join('\\\\') + '\\end{' + env + '}';
    let spec = x.cp[0] ? '|' : '';
    for (let c = 0; c < x.cols; c++) spec += al(x.h) + (x.cp[c + 1] ? '|' : '');
    let body = x.rp[0] ? '\\hline ' : '';
    rows.forEach((r, i) => { const last = i === rows.length - 1; body += r + (last && !x.rp[i + 1] ? '' : '\\\\') + (x.rp[i + 1] ? '\\hline ' : ''); });
    const m = '\\begin{array}{' + spec + '}' + body + '\\end{array}';
    return env ? null : m;
  }
  const inner = s => { while (s && s.t === 'line' && s.c.length === 1 && ['pile', 'matrix', 'line'].includes(s.c[0].t)) s = s.c[0]; return s; };

  function tmpl(x) {
    const v = x.v;
    if (x.sel <= 9) {
      const PAIR = [['\\langle', '\\rangle'], ['(', ')'], ['\\{', '\\}'], ['[', ']'], ['|', '|'], ['\\|', '\\|'], ['\\lfloor', '\\rfloor'], ['\\lceil', '\\rceil'], ['[', ']']];
      let L, R;
      if (x.sel === 9) { const s = ['(', ')', '[', ']']; L = s[v & 3]; R = s[v >> 4 & 3]; }
      else { L = v & 1 ? PAIR[x.sel][0] : '.'; R = v & 2 ? PAIR[x.sel][1] : '.'; }
      const s0 = slots(x)[0], k = inner(s0);
      if (k && k.t === 'matrix') {
        const env = { '()': 'pmatrix', '[]': 'bmatrix', '||': 'vmatrix', '\\{\\}': 'Bmatrix', '\\|\\|': 'Vmatrix' }[L + R];
        const m = env && matrix(k, env); if (m) return m;
      }
      if (k && k.t === 'pile' && L === '\\{' && R === '.') return '\\begin{cases}' + k.c.map(slot).join('\\\\') + '\\end{cases}';
      if (k && k.t === 'matrix' && L === '\\{' && R === '.' && k.cols <= 2 && ![...k.rp, ...k.cp].some(Boolean)) {
        const c = k.c.map(slot), r = []; for (let i = 0; i < k.rows; i++) r.push(c.slice(i * k.cols, (i + 1) * k.cols).join('&'));
        return '\\begin{cases}' + r.join('\\\\') + '\\end{cases}';
      }
      return join(['\\left' + L, s0 ? slot(s0) : '', '\\right' + R]);
    }
    const br = s => '{' + s + '}';
    const big = op => { const lo = S(x, 1), hi = S(x, 2); return join([op + (v & 0x40 && x.sel === 15 ? '\\limits' : '') + (lo ? '_' + br(lo) : '') + (hi ? '^' + br(hi) : ''), S(x, 0)]); };
    switch (x.sel) {
      case 10: return S(x, 1) ? '\\sqrt[' + S(x, 1) + ']' + br(S(x, 0)) : '\\sqrt' + br(S(x, 0));
      case 11: return v & 2 ? br(S(x, 0)) + '/' + br(S(x, 1)) : (v & 1 ? '\\tfrac' : '\\dfrac') + br(S(x, 0)) + br(S(x, 1));
      case 12: return (v & 1 ? '\\underline{\\underline' + br(S(x, 0)) + '}' : '\\underline' + br(S(x, 0)));
      case 13: return (v & 1 ? '\\overline{\\overline' + br(S(x, 0)) + '}' : '\\overline' + br(S(x, 0)));
      case 14: {
        const L = v & 0x10, R = v & 0x20;
        const cmd = v & 1 ? '\\xrightleftarrows' : v & 2 ? '\\xrightleftharpoons' : L && R ? '\\xleftrightarrow' : L ? '\\xleftarrow' : '\\xrightarrow';
        return (cmd === '\\xrightleftarrows' ? '\\xtofrom' : cmd) + (S(x, 1) ? '[' + S(x, 1) + ']' : '') + br(S(x, 0));
      }
      case 15: { const n = v & 3, loop = v & 12; return big(loop ? (n === 2 ? '\\oiint' : '\\oint') : ['\\int', '\\int', '\\iint', '\\iiint'][n]); }
      case 16: return big('\\sum');
      case 17: return big('\\prod');
      case 18: return big('\\coprod');
      case 19: return big('\\bigcup');
      case 20: return big('\\bigcap');
      case 21: case 22: { const c = x.c.find(k => k.t === 'char'); const g = c && ch(c); return big(!g ? (x.sel === 22 ? '\\sum' : '\\int') : /^\\(sum|prod|int|big)/.test(g) ? g : '\\mathop{' + g + '}' + (x.sel === 22 ? '\\limits' : '\\nolimits')); }
      case 23: {
        const m = S(x, 0), lo = S(x, 1), hi = S(x, 2);
        if (/^\\(lim|max|min|sup|inf|gcd|det)$/.test(m)) return m + (lo ? '_' + br(lo) : '') + (hi ? '^' + br(hi) : '');
        let r = br(m); if (lo) r = '\\underset' + br(lo) + r; if (hi) r = '\\overset' + br(hi) + (lo ? br(r) : r); return r;
      }
      case 24: return v & 1 ? '\\overbrace' + br(S(x, 0)) + (S(x, 1) ? '^' + br(S(x, 1)) : '') : '\\underbrace' + br(S(x, 0)) + (S(x, 1) ? '_' + br(S(x, 1)) : '');
      case 25: return v & 1 ? '\\overbracket' + br(S(x, 0)) + (S(x, 1) ? '^' + br(S(x, 1)) : '') : '\\underbracket' + br(S(x, 0)) + (S(x, 1) ? '_' + br(S(x, 1)) : '');
      case 26: { const d = '\\enclose{longdiv}' + br(S(x, 0)); return S(x, 1) ? '\\overset' + br(S(x, 1)) + br(d) : d; }
      case 27: case 28: case 29: {
        const a = S(x, 0), c = S(x, 1);
        let r = (a ? '_' + br(a) : '') + (c ? '^' + br(c) : '');
        if (!c && x.sel === 28 && a) r = '^' + br(a);
        return (v & 1 ? '{}' : '') + r;
      }
      case 30: return (v & 1 ? '\\left\\langle ' + S(x, 0) : '\\left.') + '\\middle|' + (v & 2 ? ' ' + (S(x, 1) || (v & 1 ? '' : S(x, 0))) + '\\right\\rangle' : '\\right.');
      case 31: {
        const d = v & 3, u = v & 4; const w = d === 3 ? 'leftrightarrow' : d === 1 ? 'leftarrow' : 'rightarrow';
        if (v & 8 && !u) return '\\over' + (d === 1 ? 'left' : 'right') + 'harpoon' + br(S(x, 0));
        if (v & 8) return (u ? '\\underset' : '\\overset') + '{\\' + (d === 1 ? 'left' : 'right') + 'harpoonup}' + br(S(x, 0));
        return (u ? '\\under' : '\\over') + w + br(S(x, 0));
      }
      case 32: return '\\widetilde' + br(S(x, 0));
      case 33: return '\\widehat' + br(S(x, 0));
      case 34: return '\\overparen' + br(S(x, 0));
      case 36: return v & 1 ? '\\enclose{horizontalstrike}' + br(S(x, 0)) : (v & 6) === 6 ? '\\xcancel' + br(S(x, 0)) : (v & 4 ? '\\bcancel' : '\\cancel') + br(S(x, 0));
      case 37: {
        const side = [[2, 'left'], [4, 'right'], [8, 'top'], [16, 'bottom']].filter(s => v & s[0]).map(s => s[1]);
        return side.length === 4 || !side.length ? '\\boxed' + br(S(x, 0)) : '\\enclose{' + side.join(' ') + '}' + br(S(x, 0));
      }
      default: return slots(x).map(slot).join(' ');
    }
  }
  return seq(nodes).trim();
}

let used = [], defs = [];
// 台灣老師常在 MathType 裡打全形 ＋－＝（），改成數學符號，間距和字形才正確
const FULL = { '\u3000': '\\;', '。': '。' };
const half = c => FULL[c] ?? String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
const tidy = t => t.replace(/\\text\{([^{}]*)\}|[\uFF08\uFF09\uFF0B\uFF0D-\uFF19\uFF1C-\uFF1E\uFF21-\uFF3A\uFF41-\uFF5A\u3000]/g, (m, x) => x === undefined ? half(m) : /^[()\[\]+\-=<>\d,.（）＋－＝＜＞０-９]+$/.test(x) ? x.replace(/[（）＋－＝＜＞０-９]/g, half) : m);

// 直式除法：只有被除式那一列在「)」裡，商在上面、除式在左邊，計算過程一列一列往下排
const endOf = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === '{') d++; else if (s[j] === '}' && !--d) return j; } return -1; };
function rowsOf(s) { // 整段剛好是一個單欄陣列時拆成列，否則傳回 null
  s = s.trim(); while (s[0] === '{' && endOf(s, 0) === s.length - 1) s = s.slice(1, -1).trim();
  const m = /^\\begin\{(array|matrix)\}(?:\{[lcr]\})?/.exec(s); if (!m) return null;
  const out = []; let d = 0, env = 1, from = m[0].length;
  for (let j = from; j < s.length; j++) {
    if (s.startsWith('\\begin{', j)) { env++; j += 6; d++; continue; }
    if (s.startsWith('\\end{', j)) { if (!--env) { if (s.indexOf('}', j) !== s.length - 1) return null; out.push(s.slice(from, j)); return out; } j += 4; d++; continue; }
    if (s[j] === '&' && env === 1 && !d) return null;
    if (s[j] === '\\') { if (s[j + 1] === '\\' && env === 1 && !d) { out.push(s.slice(from, j)); from = j + 2; } j++; continue; }
    if (s[j] === '{') d++; else if (s[j] === '}') d--;
  }
  return null;
}
function steps(row) { // 底線包住好幾列時，只畫在最後一列下面
  const t = row.trim(); if (!t.startsWith('\\underline{') || endOf(t, 10) !== t.length - 1) return [row];
  const r = rowsOf(t.slice(11, -1)); if (!r) return [row];
  return [...r.slice(0, -1).flatMap(steps), '\\underline{' + r[r.length - 1] + '}'];
}
function layout(t) {
  const K = '\\enclose{longdiv}', i = t.indexOf(K); if (i < 0 || t.includes('aligned')) return t;
  const b = t.indexOf('{', i + K.length), e = endOf(t, b); if (b < 0 || e < 0) return t;
  let head = t.slice(0, i), tail = t.slice(e + 1), q = null; const r = rowsOf(t.slice(b + 1, e)) || [t.slice(b + 1, e)];
  const o = head.lastIndexOf('\\overset{'); if (o >= 0) { const c = endOf(head, o + 8); if (c > 0 && head.slice(c + 1).trim() === '{' && tail[0] === '}') { q = head.slice(o + 9, c); head = head.slice(0, o); tail = tail.slice(1); } }
  if (q === null && r.length < 2) return t;
  let n = 0; for (const c of head) n += c === '{' ? 1 : c === '}' ? -1 : 0; if (n) return t; // 包在別的結構裡就不動
  const G = '\\enspace ';
  if (q !== null) try { // MathType 的商靠右對齊；量出差距，換成前面的空格
    const w = x => root.Eq.svg(x, { size: 1 }).w, cut = q.replace(/(?:\\[,;: ]|\\quad|\s)+$/, ''), n = Math.round((w(r[0]) - w('{' + q + '}\\,') + 1 / 6) * 6);
    if (n > 0) q = '\\quad '.repeat(Math.floor(n / 6)) + '\\,'.repeat(n % 6) + cut;
  } catch (e) { }
  return '\\begin{aligned}' + (q === null ? '' : '\\,&' + G + q + '\\\\') + head + '&' + K + '{' + r[0] + '}' + r.slice(1).flatMap(steps).map(x => '\\\\\\,&' + G + x).join('') + '\\end{aligned}' + tail;
}

root.Mtef = {
  layout,
  fromOle(u8) { const s = readStream(u8, 'Equation Native'); return this.fromMtef(s.subarray(s[0] | s[1] << 8)); },
  fromMtef(u8) { used = []; defs = []; return layout(tidy(toTex(parse(u8)))); },
  // 剛讀完的算式整個只用一種顏色時傳回 #RRGGBB，否則空字串
  color() { const u = used.map(i => defs[i - 1]).filter(Boolean); return u.length === 1 && used.length === 1 ? '#' + u[0].map(x => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase() : ''; },
};
})(self);
