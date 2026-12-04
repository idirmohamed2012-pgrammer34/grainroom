/* Grainroom document -> PDF/image engine and PDF text reader.
   Needs vendor/pdf-lib.min.js (writing) and vendor/pdf.min.js (reading PDFs). Extends window.GRdoc.
   Layout produces "pages" of draw commands; two back ends draw them: pdf-lib (real text) or canvas (any script, images). */
(function () {
'use strict';
const G = window.GRdoc = window.GRdoc || {};
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
const hex2 = h => { h = (h || '000000').replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbCss = h => { const [r, g, b] = hex2(h); return 'rgb(' + r + ',' + g + ',' + b + ')'; };
const isRtl = s => /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(s);

/* =====================================================================
   READ A PDF (text with structure)
   ===================================================================== */
const BULLET_RE = /^([•●▪■◦○‣·⁃–—*-])\s+/;
const ORD_RE = /^(\d{1,3}[.)]|\(\d{1,3}\)|[a-z]\))\s+/;

function needPdfJs() {
  if (!window.pdfjsLib) throw new Error('Could not load the PDF reader. Check your connection and retry.');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = window.pdfjsLib.GlobalWorkerOptions.workerSrc || '/assets/vendor/pdf.worker.min.js';
  return window.pdfjsLib;
}
async function openPdf(buf) {
  const lib = needPdfJs();
  try { return await lib.getDocument({ data: new Uint8Array(buf.slice ? buf.slice(0) : buf) }).promise; }
  catch (e) { throw new Error(/password/i.test(e && e.message) || (e && e.name === 'PasswordException') ? 'This PDF is password-protected. Remove the password first.' : 'Could not read this PDF. It may be damaged.'); }
}

async function extractPdf(buf, o) {
  o = o || {};
  const lib = needPdfJs(), doc = await openPdf(buf), pages = [], warnings = [];
  let chars = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    if (o.onPage) o.onPage(n, doc.numPages);
    const pg = await doc.getPage(n), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
    // font names (for bold / italic)
    const fontNames = {};
    try { await pg.getOperatorList(); } catch (e) { /* ignore */ }
    for (const fn of Object.keys(tc.styles || {})) {
      try { if (pg.commonObjs.has(fn)) { const f = pg.commonObjs.get(fn); fontNames[fn] = (f && (f.name || f.fallbackName)) || ''; } } catch (e) { /* ignore */ }
    }
    const styleOf = fn => { const nm = fontNames[fn] || ''; return { b: /bold|black|heavy|semibold|demi/i.test(nm), i: /italic|oblique/i.test(nm) }; };
    const items = [];
    for (const it of tc.items) {
      if (it.str == null || it.str === '') continue;
      const t = lib.Util.transform(vp.transform, it.transform), size = Math.hypot(t[0], t[1]) || Math.abs(it.height) || 10;
      if (!it.str.trim() && !(it.width > 0)) continue;
      items.push({ str: it.str, x: t[4], y: t[5], w: it.width || 0, size, font: it.fontName });
    }
    items.forEach(i => { chars += i.str.trim().length; });
    pages.push({ w: vp.width, h: vp.height, lines: buildLines(items, styleOf) });
  }
  if (chars < doc.numPages * 15) warnings.push('This PDF has almost no selectable text (it may be a scan). Use the “keep appearance” option to get the pages as images.');
  // body font size = most common (by characters)
  const hist = {};
  pages.forEach(p => p.lines.forEach(l => { const k = Math.round(l.size * 2) / 2; hist[k] = (hist[k] || 0) + l.text.length; }));
  let body = 11, best = 0; for (const k in hist) if (hist[k] > best) { best = hist[k]; body = +k; }
  if (o.stripRepeated !== false) stripRepeated(pages);
  const outPages = pages.map(p => ({ w: p.w, h: p.h, paras: groupParas(p, body) }));
  // join paragraphs that continue across a page break
  for (let i = 1; i < outPages.length; i++) {
    const prev = outPages[i - 1].paras, cur = outPages[i].paras, a = prev[prev.length - 1], b = cur[0];
    if (a && b && a.kind === 'p' && b.kind === 'p' && !a.list && !b.list && a.runs.length && b.runs.length && !/[.!?:;)"”»]\s*$/.test(a.runs[a.runs.length - 1].text) && /^[a-zà-ÿ]/.test(b.runs[0].text) && !a.noJoin) {
      const lr = a.runs[a.runs.length - 1]; lr.text += /-$/.test(lr.text) ? '' : ' '; a.runs.push(...b.runs); a.box = a.box; cur.shift();
    }
  }
  return { pages: outPages, body, warnings, chars };
}

function buildLines(items, styleOf) {
  items.sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = [];
  for (const it of items) {
    let ln = null;
    for (let k = lines.length - 1; k >= 0 && k >= lines.length - 8; k--) { const L = lines[k]; if (Math.abs(L.y - it.y) <= Math.max(L.size, it.size) * 0.38) { ln = L; break; } }
    if (!ln) { ln = { y: it.y, size: it.size, items: [] }; lines.push(ln); }
    ln.items.push(it);
  }
  const out = [];
  for (const L of lines) {
    L.items.sort((a, b) => a.x - b.x);
    const segs = []; let prevEnd = null, text = '';
    const add = (s, st) => { if (!s) return; const l = segs[segs.length - 1]; if (l && st && l.b === st.b && l.i === st.i) l.s += s; else if (l && !st) l.s += s; else segs.push({ s, b: st ? st.b : (l ? l.b : false), i: st ? st.i : (l ? l.i : false) }); text += s; };
    const sizeVotes = {};
    for (const it of L.items) {
      if (prevEnd != null) {
        const gap = it.x - prevEnd;
        if (gap > L.size * 3.2) add('\t'); else if (gap > L.size * 0.17 && !/\s$/.test(text) && !/^\s/.test(it.str)) add(' ');
      }
      add(it.str, styleOf(it.font));
      prevEnd = it.x + it.w;
      const k = Math.round(it.size * 2) / 2; sizeVotes[k] = (sizeVotes[k] || 0) + it.str.length;
    }
    if (!text.trim()) continue;
    let size = L.size, bv = 0; for (const k in sizeVotes) if (sizeVotes[k] > bv) { bv = sizeVotes[k]; size = +k; }
    const first = L.items[0], last = L.items[L.items.length - 1];
    out.push({ y: L.y, x0: first.x, x1: last.x + last.w, size, segs, text: text.replace(/\s+$/, ''), tabbed: text.includes('\t') });
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}

function stripRepeated(pages) {
  const norm = t => t.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
  const count = {}, N = pages.length;
  pages.forEach(p => { const seen = new Set(); p.lines.forEach(l => { if (l.y < p.h * 0.09 || l.y > p.h * 0.92) { const k = norm(l.text); if (!seen.has(k)) { seen.add(k); count[k] = (count[k] || 0) + 1; } } }); });
  const min = Math.max(2, Math.ceil(N * 0.4));
  pages.forEach(p => { p.lines = p.lines.filter(l => { if (l.y >= p.h * 0.09 && l.y <= p.h * 0.92) return true; const k = norm(l.text); if (N >= 2 && count[k] >= min) return false; return !/^(page\s+)?\d{1,4}(\s*(\/|of)\s*\d{1,4})?$/i.test(l.text.trim()); }); });
}

function headingLevel(size, body, line) {
  const r = size / body;
  if (r >= 1.75) return 1; if (r >= 1.4) return 2; if (r >= 1.17) return 3;
  return 0;
}

function groupParas(page, body) {
  const lines = page.lines; if (!lines.length) return [];
  const xs1 = lines.map(l => l.x1).sort((a, b) => a - b), xs0 = lines.map(l => l.x0).sort((a, b) => a - b);
  const right = xs1[Math.floor(xs1.length * 0.9)] || xs1[xs1.length - 1], left = xs0[Math.floor(xs0.length * 0.1)] || xs0[0], cw = Math.max(50, right - left);
  const paras = []; let cur = null;
  const centerOf = l => Math.abs((l.x0 + l.x1) / 2 - page.w / 2) < page.w * 0.03 && l.x0 - left > cw * 0.08 && right - l.x1 > cw * 0.08;
  for (const L of lines) {
    const hl = headingLevel(L.size, body, L), bullet = hl ? null : BULLET_RE.exec(L.text), ord = hl || bullet ? null : ORD_RE.exec(L.text), ctr = centerOf(L);
    let startNew = !cur;
    if (cur) {
      const P = cur.last, gap = L.y - P.y;
      if (bullet || ord || L.tabbed || P.tabbed) startNew = true;
      else if (cur.list) startNew = L.x0 < cur.contX - 3 || gap > P.size * 1.7 || hl > 0;
      else if (gap > Math.max(P.size, L.size) * 1.65) startNew = true;
      else if (Math.abs(L.size - P.size) > Math.max(0.6, 0.1 * P.size)) startNew = true;
      else if (cur.hl !== hl || cur.ctr !== ctr) startNew = true;
      else if (!hl) {
        const shortPrev = right - P.x1 > cw * 0.2, indented = L.x0 - P.x0 > L.size * 0.9;
        if (shortPrev || (indented && /[.!?:]\s*$/.test(P.text)) || (L.x0 - P.x0 < -L.size * 3)) startNew = true;
      }
    }
    if (startNew) {
      cur = { lines: [], last: null, hl, ctr, list: bullet ? { ordered: false, marker: '•' } : ord ? { ordered: true, marker: ord[1] } : null, contX: 0 };
      if (cur.list) cur.contX = L.x0 + L.size * 0.6;
      paras.push(cur);
    }
    cur.lines.push(L); cur.last = L;
  }
  // convert to model blocks
  const out = [];
  for (const P of paras) {
    const first = P.lines[0], sz = Math.round(first.size * 2) / 2;
    const runs = [];
    P.lines.forEach((L, idx) => {
      let segs = L.segs.map(s => ({ ...s }));
      if (idx === 0 && P.list) { // strip the marker text
        const re = P.list.ordered ? ORD_RE : BULLET_RE; let strip = (re.exec(L.text) || [''])[0].length;
        for (const s of segs) { if (strip <= 0) break; const k = Math.min(strip, s.s.length); s.s = s.s.slice(k); strip -= k; }
        segs = segs.filter(s => s.s);
      }
      if (idx > 0) {
        const pr = runs[runs.length - 1], prevText = pr ? pr.text : '';
        if (pr && !/-$/.test(prevText) && !/\s$/.test(prevText)) pr.text += ' ';
      }
      segs.forEach(s => { const l = runs[runs.length - 1]; if (l && l.b === s.b && l.i === s.i) l.text += s.s; else runs.push({ text: s.s, b: P.hl ? true : s.b, i: s.i, u: false, sz, color: '000000' }); });
    });
    if (!runs.length) continue;
    const x0 = Math.min(...P.lines.map(l => l.x0)), x1 = Math.max(...P.lines.map(l => l.x1));
    const last = P.lines[P.lines.length - 1];
    const blk = {
      t: 'p', kind: P.hl ? 'h' + P.hl : 'p', align: P.ctr ? 'center' : 'left', runs, list: P.list ? { ...P.list, level: Math.max(0, Math.min(3, Math.round((first.x0 - left) / (body * 2)))) } : null,
      before: P.hl ? 10 : 0, after: P.hl ? 4 : 6, keepNext: !!P.hl, rtl: isRtl(runs.map(r => r.text).join('')),
      box: { x: x0, y: first.y - first.size * 0.85, w: x1 - x0, h: last.y + last.size * 0.25 - (first.y - first.size * 0.85) }, sz, noJoin: !!P.tabbed
    };
    if (!P.list && !P.ctr && !P.hl && x0 - left > body * 2.2) blk.left = Math.min(90, x0 - left);
    if (blk.rtl) blk.align = 'right';
    out.push(blk);
  }
  return out;
}

const pdfToDoc = ex => {
  const blocks = [];
  ex.pages.forEach((p, i) => { p.paras.forEach((b, k) => { const c = { ...b }; delete c.box; if (i > 0 && k === 0) c.pbBefore = false; blocks.push(c); }); });
  const pw = ex.pages[0] ? ex.pages[0].w : 595, ph = ex.pages[0] ? ex.pages[0].h : 842;
  return { blocks, page: { w: Math.round(pw), h: Math.round(ph), mt: 56, mr: 56, mb: 56, ml: 56 }, warnings: ex.warnings };
};
const pdfToText = ex => ex.pages.map(p => p.paras.map(b => (b.list ? b.list.marker + ' ' : '') + b.runs.map(r => r.text).join('')).join('\n')).join('\n\n').trim() + '\n';

/** Renders PDF pages with pdf.js. fn({i, n, canvas, w, h}) is awaited for every page. */
async function pdfEach(buf, scale, fn, pagesIdx) {
  const doc = await openPdf(buf), n = doc.numPages, idx = pagesIdx || Array.from({ length: n }, (_, i) => i);
  for (const i of idx) {
    const pg = await doc.getPage(i + 1), vp = pg.getViewport({ scale }), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise;
    const v1 = pg.getViewport({ scale: 1 });
    await fn({ i, n, canvas: c, w: v1.width, h: v1.height });
    c.width = c.height = 1;
  }
  return n;
}

/* =====================================================================
   IMAGES: decode / convert to PNG or JPEG / crop
   ===================================================================== */
const normCache = new Map();
async function decodeBitmap(data, mime) {
  const blob = new Blob([data], { type: mime });
  try { return await createImageBitmap(blob); } catch (e) { /* fallback to <img> */ }
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = url; });
  } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
}
async function normImage(data, mime, crop) {
  const key = crop ? null : data;
  if (key && normCache.has(key)) return normCache.get(key);
  const bmp = await decodeBitmap(data, mime), W = bmp.width || bmp.naturalWidth, H = bmp.height || bmp.naturalHeight;
  let res;
  if ((mime === 'image/png' || mime === 'image/jpeg') && !crop) res = { data, mime, pw: W, ph: H };
  else {
    const c = crop || { l: 0, t: 0, r: 0, b: 0 };
    const sx = Math.max(0, c.l) * W, sy = Math.max(0, c.t) * H, sw = Math.max(1, W - sx - Math.max(0, c.r) * W), sh = Math.max(1, H - sy - Math.max(0, c.b) * H);
    const cv = document.createElement('canvas'); cv.width = Math.round(sw); cv.height = Math.round(sh);
    cv.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    res = { data: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png', pw: cv.width, ph: cv.height };
  }
  if (key) normCache.set(key, res);
  return res;
}
async function normalizeDocImages(doc) {
  const warn = doc.warnings = doc.warnings || [];
  const walk = async blocks => {
    for (let i = blocks.length - 1; i >= 0; i--) {
      const b = blocks[i];
      if (b.t === 'img') {
        try { const n = await normImage(b.data, b.mime); b.data = n.data; b.mime = n.mime; b.pw = n.pw; b.ph = n.ph; }
        catch (e) { blocks.splice(i, 1); if (!warn.includes('Some images could not be read and were skipped.')) warn.push('Some images could not be read and were skipped.'); }
      } else if (b.t === 'table') for (const r of b.rows) for (const c of r.cells) await walk(c.blocks);
    }
  };
  await walk(doc.blocks);
}
async function normalizeSlideImages(pres) {
  for (const s of pres.slides) {
    for (let i = s.shapes.length - 1; i >= 0; i--) {
      const sh = s.shapes[i];
      if (sh.k === 'img') { try { const n = await normImage(sh.data, sh.mime, sh.crop); sh.data = n.data; sh.mime = n.mime; sh.pw = n.pw; sh.ph = n.ph; } catch (e) { s.shapes.splice(i, 1); } }
    }
    if (s.bg && s.bg.img) { try { const n = await normImage(s.bg.img.data, s.bg.img.mime); s.bg.img = { data: n.data, mime: n.mime, pw: n.pw, ph: n.ph }; } catch (e) { s.bg = { color: 'FFFFFF' }; } }
  }
}

/* =====================================================================
   MEASURING (two flavours share one interface)
   ===================================================================== */
const FAM = { sans: 'Helvetica, Arial, "Liberation Sans", "Noto Sans", "Segoe UI", sans-serif', serif: '"Times New Roman", Times, "Liberation Serif", "Noto Serif", Georgia, serif', mono: '"Courier New", Courier, "Liberation Mono", "Noto Sans Mono", monospace' };
const fontKind = name => { const n = String(name || ''); if (/courier|consolas|mono|menlo|lucida console|source code/i.test(n)) return 'mono'; if (/times|georgia|cambria|garamond|palatino|book antiqua|minion|century|constantia|baskerville|didot|serif/i.test(n) && !/sans/i.test(n)) return 'serif'; return 'sans'; };
const CLEAN = { ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', '　': ' ', '→': '->', '←': '<-', '−': '-', '‐': '-', '‑': '-', '‒': '-', '­': '', '​': '', '‌': '', '‍': '', '‎': '', '‏': '', '﻿': '', '✓': 'v', '✔': 'v', '★': '*', '●': '•', '▪': '•', '■': '•', '◦': '•', '○': '•', '‣': '•', '': '•', '': '•', '≤': '<=', '≥': '>=', '≠': '!=', '⁃': '-', '·': '·' };
const cleanText = s => String(s).replace(/[^\x00-\x7F]/g, ch => CLEAN[ch] !== undefined ? CLEAN[ch] : ch).replace(/[\u0000-\u0008\u000B-\u001F]/g, '');

async function makePdfMeasure() {
  const lib = window.PDFLib; if (!lib) throw new Error('Could not load the PDF engine. Check your connection and retry.');
  const { PDFDocument, StandardFonts } = lib, pdf = await PDFDocument.create(), F = {};
  const names = { sans: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], serif: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], mono: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] };
  for (const k in names) { F[k] = []; for (const n of names[k]) F[k].push(await pdf.embedFont(StandardFonts[n])); }
  const SUP = new Set(F.sans[0].getCharacterSet());
  const font = st => F[st.font || 'sans'][(st.b ? 1 : 0) + (st.i ? 2 : 0)];
  const M = { kind: 'pdf', pdf, F, font, clean: cleanText, rtlOk: false,
    w: (t, st) => { try { return font(st).widthOfTextAtSize(cleanText(t), st.sz); } catch (e) { return st.sz * 0.55 * t.length; } },
    ok: t => { for (const ch of cleanText(t)) { const c = ch.codePointAt(0); if (c === 9 || c === 10 || c === 13) continue; if (!SUP.has(c)) return false; } return true; } };
  return M;
}
function makeCanvasMeasure() {
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const fontStr = (st, px) => (st.i ? 'italic ' : '') + (st.b ? 'bold ' : '') + px + 'px ' + FAM[st.font || 'sans'];
  return { kind: 'canvas', clean: s => s, rtlOk: true, fontStr,
    w: (t, st) => { x.font = fontStr(st, st.sz * 10); return x.measureText(t).width / 10; }, ok: () => true };
}
function docNeedsRaster(doc, M) {
  let bad = false;
  const run = r => { if (!bad && r.text && !M.ok(r.text)) bad = true; };
  const walk = blocks => blocks.forEach(b => { if (b.t === 'p') { b.runs.forEach(run); if (b.list && !M.ok(b.list.marker)) bad = true; } else if (b.t === 'table') b.rows.forEach(r => r.cells.forEach(c => walk(c.blocks))); });
  walk(doc.blocks);
  return bad;
}

/* =====================================================================
   FLOW LAYOUT (documents)
   ===================================================================== */
const PAGES = { a4: [595.28, 841.89], letter: [612, 792] };
function pageGeom(doc, o) {
  const mode = (o && o.paper) || 'doc', dp = doc.page;
  let w, h, mt = 56, mr = 56, mb = 56, ml = 56;
  if (mode === 'doc' && dp) { w = dp.w; h = dp.h; mt = dp.mt; mr = dp.mr; mb = dp.mb; ml = dp.ml; }
  else { const s = PAGES[mode === 'letter' ? 'letter' : 'a4']; w = s[0]; h = s[1]; if (dp && mode === 'doc') { } }
  if (o && o.landscape && w < h) [w, h] = [h, w];
  const m = o && o.margin != null && o.margin !== '' ? +o.margin : null;
  if (m != null && isFinite(m)) mt = mr = mb = ml = m;
  mt = Math.min(Math.max(mt, 18), h / 3); mb = Math.min(Math.max(mb, 18), h / 3); ml = Math.min(Math.max(ml, 18), w / 3); mr = Math.min(Math.max(mr, 18), w / 3);
  return { w, h, mt, mr, mb, ml };
}
const styleOfRun = (r, o) => ({ font: fontKind(r.font), b: !!r.b, i: !!r.i, u: !!r.u, strike: !!r.strike, sz: (r.sz || (o && o.fontSize) || 11) * ((o && o.scale) || 1), color: r.color || '000000', link: r.link });

function tokenize(runs, M, o) {
  const toks = [];
  for (const r of runs) {
    if (!r.text) continue;
    const st = styleOfRun(r, o), re = /\n|\t|[^\S\n\t]+|[^\s]+/g; let m;
    while ((m = re.exec(r.text))) {
      const t = m[0];
      if (t === '\n') toks.push({ br: true, st });
      else if (t === '\t') toks.push({ tab: true, st, w: 0 });
      else if (/^\s+$/.test(t)) toks.push({ sp: true, s: t, st, w: M.w(t, st) });
      else toks.push({ s: t, st, w: M.w(t, st) });
    }
  }
  return toks;
}
function splitLong(tok, max, M) { // break an over-long word into pieces that fit
  const parts = []; let cur = '';
  for (const ch of Array.from(tok.s)) { if (cur && M.w(cur + ch, tok.st) > max) { parts.push(cur); cur = ch; } else cur += ch; }
  if (cur) parts.push(cur);
  return parts.map(s => ({ s, st: tok.st, w: M.w(s, tok.st) }));
}
function wrapTokens(toks, width, firstW, M) {
  const lines = []; let cur = { items: [], w: 0, hard: false }, avail = firstW;
  const push = hard => {
    while (cur.items.length && cur.items[cur.items.length - 1].sp) { cur.w -= cur.items[cur.items.length - 1].w; cur.items.pop(); }
    cur.hard = hard; lines.push(cur); cur = { items: [], w: 0, hard: false }; avail = width;
  };
  for (const t of toks) {
    if (t.br) { push(true); continue; }
    if (t.tab) { const stop = 36, nx = (Math.floor((cur.w + 0.01) / stop) + 1) * stop; t.w = Math.max(4, nx - cur.w); t.sp = true; t.s = ''; cur.items.push(t); cur.w += t.w; continue; }
    if (t.sp) { if (!cur.items.length) continue; cur.items.push(t); cur.w += t.w; continue; }
    let pieces = [t];
    if (t.w > width) pieces = splitLong(t, width, M);
    for (const p of pieces) {
      if (cur.w + p.w > avail + 0.01 && cur.items.some(i => !i.sp)) push(false);
      cur.items.push(p); cur.w += p.w;
    }
  }
  if (cur.items.length || !lines.length) push(true);
  return lines;
}
const lineSize = (line, def) => line.items.reduce((m, i) => Math.max(m, i.st.sz), 0) || def;

function emitLine(out, line, x0, y, width, align, rtl, lh, M, justify, maxSz) {
  const base = y + (lh - maxSz * 1.2) / 2 + maxSz * 0.92;
  let free = width - line.w, startX = x0, extra = 0;
  if (justify && free > 0.5) { const gaps = line.items.filter(i => i.sp && !i.tab).length; if (gaps) extra = free / gaps; }
  else if (align === 'center') startX = x0 + Math.max(0, free) / 2; else if (align === 'right') startX = x0 + Math.max(0, free);
  if (rtl && align === 'left') startX = x0 + Math.max(0, free);
  const items = line.items;
  // group consecutive tokens with the same style into one text command
  const groups = [];
  for (const it of items) {
    const g = groups[groups.length - 1], key = it.st.font + it.st.b + it.st.i + it.st.sz + it.st.color + it.st.u + it.st.strike + (it.st.link || '');
    const w = it.w + (it.sp && !it.tab ? extra : 0);
    if (g && g.key === key && !(justify && extra)) { g.s += it.tab ? ' ' : it.s; g.w += w; } else groups.push({ key, st: it.st, s: it.tab ? ' ' : it.s, w, tab: !!it.tab });
  }
  let x = rtl ? startX + line.w + (extra ? extra * items.filter(i => i.sp && !i.tab).length : 0) : startX;
  for (const g of groups) {
    if (rtl) { x -= g.w; }
    if (g.s.trim() || g.st.u) {
      out.push({ k: 'text', x, y: base, s: g.s, st: g.st, w: g.w, rtl });
      if (g.st.link) out.push({ k: 'link', x, y: base - g.st.sz, w: g.w, h: g.st.sz * 1.25, url: g.st.link });
    }
    if (!rtl) x += g.w;
  }
}

function layoutDoc(doc, o, M) {
  o = o || {};
  const pg = pageGeom(doc, o), pages = [], cw = pg.w - pg.ml - pg.mr;
  let P = null, y = 0, prevAfter = 0;
  const newPage = () => { P = { w: pg.w, h: pg.h, cmds: [] }; pages.push(P); y = pg.mt; prevAfter = 0; };
  newPage();
  const bottom = pg.h - pg.mb;
  const pageHasContent = () => P.cmds.length > 0 || y > pg.mt + 0.5;

  function flowBlocks(blocks, x0, width, box) {
    // box mode: collects commands into box.cmds, y starts at 0, no page breaks
    const emit = c => (box ? box.cmds : P.cmds).push(c);
    const getY = () => box ? box.y : y, setY = v => { if (box) box.y = v; else y = v; };
    const ensure = (h, keep) => { if (box) return; if (getY() + h > bottom + 0.01 && pageHasContent()) { newPage(); } };
    let prevA = 0;
    blocks.forEach((b, bi) => {
      if (b.t === 'p') {
        if (b.pbBefore && !box && pageHasContent()) { newPage(); prevA = 0; }
        const heading = /^(h\d|title)$/.test(b.kind);
        const left = b.list ? (b.left != null ? b.left : 18 * (b.list.level + 1)) : (b.left || 0);
        const first = b.list ? (b.first != null ? b.first : -18) : (b.first || 0);
        const right = b.right || 0;
        const before = box ? 0 : (b.before != null ? b.before : heading ? 10 : 0), after = box ? 0 : (b.after != null ? b.after : 6);
        const avail = Math.max(8, width - left - right);
        const toks = tokenize(b.runs, M, o);
        const tfirst = b.list ? 0 : first; // list text always starts at the indent; only the marker hangs
        const lines = wrapTokens(toks, avail, Math.max(8, avail - tfirst), M);
        const defSz = ((o.fontSize || 11) * (o.scale || 1));
        const mult = b.line || 1.0;
        const lhOf = line => { const sz = lineSize(line, defSz) || defSz; return b.lineExact ? b.lineExact : sz * 1.2 * mult; };
        const rtl = !!b.rtl && M.rtlOk;
        const gapBefore = Math.max(before, prevA);
        let yy = getY();
        // keep headings with the next paragraph
        const firstH = lhOf(lines[0]);
        if (!box && (b.keepNext || heading) && bi < blocks.length - 1) { if (yy + gapBefore + firstH * 3 > bottom && pageHasContent()) { newPage(); yy = getY(); } }
        if (pageHasContent() || box) yy += (box ? 0 : (yy > pg.mt || P.cmds.length ? gapBefore : 0));
        else if (!box && yy === pg.mt) yy += 0;
        setY(yy);
        // list marker
        let markerDone = !b.list;
        lines.forEach((line, li) => {
          const maxSz = lineSize(line, defSz) || defSz, lh = lhOf(line);
          ensure(lh);
          const ly = getY(), lx = x0 + left + (li === 0 ? tfirst : 0), lw = li === 0 ? Math.max(8, avail - tfirst) : avail;
          if (!markerDone) {
            const mst = { ...(line.items.find(i => !i.sp) || { st: styleOfRun({}, o) }).st, u: false, strike: false, link: undefined };
            const mw = M.w(b.list.marker, mst), base = ly + (lh - maxSz * 1.2) / 2 + maxSz * 0.92;
            emit({ k: 'text', x: rtl ? x0 + width - (left + first) - mw : x0 + left + first, y: base, s: b.list.marker, st: mst, w: mw, rtl: false });
            markerDone = true;
          }
          if (rtl) emitLine(box ? box.cmds : P.cmds, line, x0 + right, ly, avail - (li === 0 ? tfirst : 0), b.align || 'right', true, lh, M, false, maxSz);
          else emitLine(box ? box.cmds : P.cmds, line, lx, ly, lw, b.align || 'left', false, lh, M, b.align === 'justify' && li < lines.length - 1 && !line.hard, maxSz);
          setY(ly + lh);
        });
        prevA = after;
        if (!box) prevAfter = after;
      } else if (b.t === 'img') {
        let w = b.w > 0 ? b.w : (b.pw || 200) * 0.75, h = b.h > 0 ? b.h : (b.ph || 150) * 0.75 * (b.w > 0 ? 1 : 1);
        if (!(b.w > 0) && b.pw) { h = b.ph * 0.75; }
        if (b.w > 0 && !(b.h > 0) && b.pw) h = w * b.ph / b.pw;
        const maxW = width, maxH = box ? 1e9 : (bottom - pg.mt);
        const k = Math.min(1, maxW / w, maxH / h); w *= k; h *= k;
        let yy = getY() + (box ? 0 : prevA);
        setY(yy);
        if (!box && yy + h > bottom + 0.01 && pageHasContent()) { newPage(); yy = getY(); }
        const x = b.align === 'center' ? x0 + (width - w) / 2 : b.align === 'right' ? x0 + width - w : x0;
        emit({ k: 'img', x, y: getY(), w, h, data: b.data, mime: b.mime });
        setY(getY() + h); prevA = 6;
      } else if (b.t === 'table') {
        yTable(b, x0, width, box); prevA = 6;
      }
    });
    if (!box) prevAfter = prevA;
  }

  function yTable(t, x0, width, box) {
    const pad = 4, vpad = 3;
    let cols = t.cols.slice(), total = cols.reduce((a, c) => a + c, 0);
    if (t.autoCols || !total) { cols = cols.map(() => width / cols.length); total = width; }
    else if (total > width || total < width * 0.5) { const k = width / total; cols = cols.map(c => c * k); total = width; if (k > 1.6) { /* keep natural widths for small tables */ cols = t.cols.map(c => c); total = cols.reduce((a, c) => a + c, 0); } }
    const emit = c => (box ? box.cmds : P.cmds).push(c);
    let yy = (box ? box.y : y) + 4;
    for (const row of t.rows) {
      let ci = 0; const cells = [];
      for (const cell of row.cells) {
        const span = Math.max(1, cell.span || 1);
        const cwid = cols.slice(ci, ci + span).reduce((a, c) => a + c, 0) || cols[Math.min(ci, cols.length - 1)] || 50;
        const cx = x0 + cols.slice(0, ci).reduce((a, c) => a + c, 0);
        const inner = { cmds: [], y: 0 };
        const blocks = (cell.vm === 'cont' ? [] : cell.blocks).map(b => b.t === 'p' ? { ...b, before: 0, after: 0, pbBefore: false } : b);
        flowBlocksIn(blocks, cwid - 2 * pad, inner);
        cells.push({ cx, cwid, inner, h: inner.y + 2 * vpad, fill: cell.fill });
        ci += span;
      }
      const rowH = Math.max(14, ...cells.map(c => c.h));
      if (!box && yy + rowH > bottom + 0.01 && pageHasContent()) { newPage(); yy = pg.mt; }
      for (const c of cells) {
        if (c.fill) emit({ k: 'rect', x: c.cx, y: yy, w: c.cwid, h: rowH, fill: c.fill });
        if (t.borders) emit({ k: 'rect', x: c.cx, y: yy, w: c.cwid, h: rowH, stroke: '555555', sw: 0.5 });
        c.inner.cmds.forEach(cm => { const m = { ...cm }; if ('x' in m) m.x += c.cx + pad; if ('y' in m) m.y += yy + vpad; emit(m); });
      }
      yy += rowH;
    }
    if (box) box.y = yy; else y = yy;
  }
  function flowBlocksIn(blocks, width, box) { flowBlocks(blocks, 0, width, box); }

  flowBlocks(doc.blocks, pg.ml, cw, null);
  return pages;
}

/* =====================================================================
   SLIDES -> pages of commands
   ===================================================================== */
function layoutSlideText(paras, width, scale, M) {
  // returns {lines:[{line, x, lh, align, rtl, marker, mx, topGap}], height}
  const out = []; let h = 0, prevAfter = 0;
  paras.forEach((p, pi) => {
    const marL = p.marL || (p.bullet ? 18 * (p.lvl + 1) : 0), ind = p.indent != null && (p.indent !== 0 || p.marL) ? p.indent : (p.bullet && !p.marL ? -18 : 0);
    const runs = p.runs.map(r => ({ ...r, sz: (r.sz || 18) * scale }));
    const sz0 = runs.reduce((m, r) => Math.max(m, r.sz || 0), 0) || 18 * scale;
    const toks = tokenize(runs.length ? runs : [{ text: '', sz: 18 * scale }], M, { scale: 1 });
    const avail = Math.max(20, width - marL), firstW = Math.max(20, avail - Math.min(0, ind) * 0 - (ind > 0 ? ind : 0));
    const lines = wrapTokens(toks, avail, firstW, M);
    const lsp = p.lnSpc; const mult = lsp && lsp.pct ? lsp.pct : 1;
    const gapB = p.before ? (p.before.pts != null ? p.before.pts : p.before.pct * sz0) : 0, gapA = p.after ? (p.after.pts != null ? p.after.pts : p.after.pct * sz0) : 0;
    const top = pi === 0 ? 0 : Math.max(gapB, 0) + (prevAfter || 0) * 1;
    lines.forEach((line, li) => {
      const mx = lineSize(line, sz0), lh = lsp && lsp.pts ? lsp.pts : mx * 1.2 * mult;
      const gap = li === 0 ? top : 0;
      out.push({ line, x: marL + (li === 0 ? Math.max(0, ind) : 0), w: li === 0 ? firstW : avail, lh, mx, align: p.algn, rtl: p.rtl && M.rtlOk, gap, marker: li === 0 && p.bullet ? p.bullet : null, mx0: marL + Math.min(0, ind), marker_st: line.items.find(i => !i.sp) });
      h += lh + gap;
    });
    prevAfter = gapA;
  });
  return { lines: out, height: h };
}

function renderSlides(pres, o, M) {
  o = o || {};
  const pages = [];
  for (const s of pres.slides) {
    const P = { w: s.w, h: s.h, cmds: [] };
    if (s.bg && s.bg.img) P.cmds.push({ k: 'img', x: 0, y: 0, w: s.w, h: s.h, data: s.bg.img.data, mime: s.bg.img.mime });
    else P.cmds.push({ k: 'rect', x: 0, y: 0, w: s.w, h: s.h, fill: (s.bg && s.bg.color) || 'FFFFFF' });
    for (const sh of s.shapes) {
      if (sh.k === 'img') { P.cmds.push({ k: 'img', x: sh.x, y: sh.y, w: sh.w, h: sh.h, data: sh.data, mime: sh.mime }); continue; }
      if (sh.k === 'line') {
        const x1 = sh.flipH ? sh.x + sh.w : sh.x, x2 = sh.flipH ? sh.x : sh.x + sh.w, y1 = sh.flipV ? sh.y + sh.h : sh.y, y2 = sh.flipV ? sh.y : sh.y + sh.h;
        P.cmds.push({ k: 'line', x1, y1, x2, y2, color: (sh.line && sh.line.color) || '000000', w: (sh.line && sh.line.w) || 0.75 });
        continue;
      }
      if (sh.k === 'table') { renderTable(P, sh, M); continue; }
      // shape body
      const g = sh.geom || 'rect';
      if (sh.fill || sh.line) {
        const stroke = sh.line && sh.line.color ? sh.line.color : (sh.line ? '000000' : null), sw = sh.line ? (sh.line.w || 0.75) : 0;
        if (g === 'ellipse') P.cmds.push({ k: 'ellipse', x: sh.x, y: sh.y, w: sh.w, h: sh.h, fill: sh.fill, stroke, sw });
        else if (g === 'triangle' || g === 'diamond' || g === 'rtTriangle') {
          const pts = g === 'triangle' ? [[sh.x + sh.w / 2, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]] : g === 'rtTriangle' ? [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]] : [[sh.x + sh.w / 2, sh.y], [sh.x + sh.w, sh.y + sh.h / 2], [sh.x + sh.w / 2, sh.y + sh.h], [sh.x, sh.y + sh.h / 2]];
          P.cmds.push({ k: 'poly', pts, fill: sh.fill, stroke, sw });
        } else P.cmds.push({ k: 'rect', x: sh.x, y: sh.y, w: sh.w, h: sh.h, fill: sh.fill, stroke, sw });
      }
      if (!sh.paras || !sh.paras.some(p => p.runs.some(r => r.text.trim()))) continue;
      const ins = sh.ins || [7.2, 3.6, 7.2, 3.6];
      const bx = sh.x + ins[0], by = sh.y + ins[1], bw = Math.max(10, sh.w - ins[0] - ins[2]), bh = Math.max(10, sh.h - ins[1] - ins[3]);
      let scale = sh.autofit ? (sh.fontScale || 1) : 1, lay = layoutSlideText(sh.paras, sh.wrap === false ? 1e5 : bw, scale, M);
      if (sh.autofit && lay.height > bh) { for (let k = 0; k < 14 && lay.height > bh && scale > 0.35; k++) { scale -= 0.05; lay = layoutSlideText(sh.paras, sh.wrap === false ? 1e5 : bw, scale, M); } }
      let y0 = by; if (sh.anchor === 'ctr') y0 = by + (bh - lay.height) / 2; else if (sh.anchor === 'b') y0 = by + bh - lay.height;
      if (y0 < sh.y - 2 && sh.anchor !== 't') y0 = Math.max(y0, sh.y);
      let yy = y0;
      for (const L of lay.lines) {
        yy += L.gap;
        const area = sh.wrap === false ? Math.max(bw, L.line.w) : bw;
        const x0 = bx + (L.rtl ? 0 : L.x), lw = L.rtl ? area : (sh.wrap === false ? area - L.x : L.w);
        if (L.marker && L.marker_st) {
          const mst = { ...L.marker_st.st, u: false, strike: false, link: undefined }, mw = M.w(L.marker, mst), base = yy + (L.lh - L.mx * 1.2) / 2 + L.mx * 0.92;
          P.cmds.push({ k: 'text', x: L.rtl ? bx + bw - L.mx0 - mw : bx + L.mx0, y: base, s: L.marker, st: mst, w: mw, rtl: false });
        }
        emitLine(P.cmds, L.line, L.rtl ? bx : x0, yy, L.rtl ? bw - L.mx0 : lw, L.align || 'left', L.rtl, L.lh, M, L.align === 'justify' && !L.line.hard, L.mx);
        yy += L.lh;
      }
    }
    pages.push(P);
  }
  return pages;
}
function renderTable(P, sh, M) {
  const cols = sh.cols.slice(); let totalW = cols.reduce((a, c) => a + c, 0) || 1; const k = sh.w / totalW;
  const cw = cols.map(c => c * k);
  let y = sh.y;
  const rowsH = sh.rows.map(r => r.h || 20);
  sh.rows.forEach((row, ri) => {
    let ci = 0, maxH = rowsH[ri];
    const cells = [];
    for (const cell of row.cells) {
      const span = Math.max(1, cell.span || 1), w = cw.slice(ci, ci + span).reduce((a, c) => a + c, 0), x = sh.x + cw.slice(0, ci).reduce((a, c) => a + c, 0);
      ci += span; if (cell.hMerge) continue;
      const lay = layoutSlideText(cell.paras.map(p => ({ ...p, marL: 0, indent: 0, bullet: null })), Math.max(10, w - 10), 1, M);
      cells.push({ x, w, lay, fill: cell.fill }); maxH = Math.max(maxH, lay.height + 8);
    }
    for (const c of cells) {
      if (c.fill) P.cmds.push({ k: 'rect', x: c.x, y, w: c.w, h: maxH, fill: c.fill });
      P.cmds.push({ k: 'rect', x: c.x, y, w: c.w, h: maxH, stroke: 'A0A0A0', sw: 0.5 });
      let yy = y + 4;
      for (const L of c.lay.lines) { yy += L.gap; emitLine(P.cmds, L.line, c.x + 5, yy, c.w - 10, L.align || 'left', false, L.lh, M, false, L.mx); yy += L.lh; }
    }
    y += maxH;
  });
}

/* =====================================================================
   SPREADSHEET -> document (for Excel to PDF)
   ===================================================================== */
function sheetsToDoc(sheets, o, M) {
  const blocks = [], size = 9;
  const page = pageGeom({ page: null }, { paper: o.paper === 'letter' ? 'letter' : 'a4', landscape: o.landscape, margin: 28 });
  const cw = page.w - page.ml - page.mr;
  sheets.forEach((sh, si) => {
    if (sheets.length > 1) blocks.push({ t: 'p', kind: 'h2', runs: [{ text: sh.name, b: true, sz: 13 }], before: si ? 14 : 0, after: 6, pbBefore: si > 0, keepNext: true });
    if (!sh.rows.length) { blocks.push({ t: 'p', kind: 'p', runs: [{ text: '(empty sheet)', i: true, sz: size }] }); return; }
    const n = sh.rows[0].length;
    let sz = size;
    const widths = () => Array.from({ length: n }, (_, c) => Math.max(28, ...sh.rows.map(r => Math.min(220, M.w(String(r[c] == null ? '' : r[c]), { font: 'sans', sz, b: true })) + 16)));
    let w = widths(), tot = w.reduce((a, b) => a + b, 0);
    while (tot > cw && sz > 6) { sz -= 0.5; w = widths(); tot = w.reduce((a, b) => a + b, 0); }
    const rows = sh.rows.map((r, ri) => ({ cells: Array.from({ length: n }, (_, c) => ({ span: 1, fill: ri === 0 && o.header ? 'E8EAED' : null, blocks: [{ t: 'p', kind: 'p', runs: [{ text: String(r[c] == null ? '' : r[c]), sz, b: ri === 0 && !!o.header }], align: /^-?[\d.,%\s$€£]+$/.test(String(r[c])) && String(r[c]).trim() ? 'right' : 'left' }] })) }));
    blocks.push({ t: 'table', cols: w, rows, borders: true, autoCols: false });
  });
  return { blocks, page: { w: page.w, h: page.h, mt: page.mt, mr: page.mr, mb: page.mb, ml: page.ml }, warnings: [] };
}

/* =====================================================================
   BACK ENDS
   ===================================================================== */
async function drawPdf(pages, M, title) {
  const { PDFDocument, rgb } = window.PDFLib, pdf = await PDFDocument.create();
  // reuse the fonts of the measuring document by re-embedding into this one
  const { StandardFonts } = window.PDFLib, names = { sans: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], serif: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], mono: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] };
  const F = {}; for (const k in names) { F[k] = []; for (const n of names[k]) F[k].push(await pdf.embedFont(StandardFonts[n])); }
  const fontOf = st => F[st.font || 'sans'][(st.b ? 1 : 0) + (st.i ? 2 : 0)];
  const col = h => { const [r, g, b] = hex2(h); return rgb(r / 255, g / 255, b / 255); };
  const imgs = new Map();
  const embed = async c => {
    if (imgs.has(c.data)) return imgs.get(c.data);
    let im = null;
    try { im = c.mime === 'image/jpeg' ? await pdf.embedJpg(c.data) : await pdf.embedPng(c.data); }
    catch (e) { try { const n = await normImage(c.data, c.mime, { l: 0, t: 0, r: 0, b: 0 }); im = await pdf.embedPng(n.data); } catch (e2) { im = null; } }
    imgs.set(c.data, im); return im;
  };
  for (const P of pages) {
    const page = pdf.addPage([P.w, P.h]), H = P.h;
    for (const c of P.cmds) {
      if (c.k === 'text') {
        const s = cleanText(c.s); if (!s.trim() && !c.st.u) continue;
        const f = fontOf(c.st);
        if (s.trim()) page.drawText(s, { x: c.x, y: H - c.y, size: c.st.sz, font: f, color: col(c.st.color) });
        if (c.st.u) page.drawLine({ start: { x: c.x, y: H - c.y - c.st.sz * 0.12 }, end: { x: c.x + c.w, y: H - c.y - c.st.sz * 0.12 }, thickness: Math.max(0.4, c.st.sz / 18), color: col(c.st.color) });
        if (c.st.strike) page.drawLine({ start: { x: c.x, y: H - c.y + c.st.sz * 0.3 }, end: { x: c.x + c.w, y: H - c.y + c.st.sz * 0.3 }, thickness: Math.max(0.4, c.st.sz / 18), color: col(c.st.color) });
      } else if (c.k === 'rect') {
        const o = { x: c.x, y: H - c.y - c.h, width: c.w, height: c.h };
        if (c.fill) o.color = col(c.fill); if (c.stroke) { o.borderColor = col(c.stroke); o.borderWidth = c.sw || 0.5; }
        page.drawRectangle(o);
      } else if (c.k === 'ellipse') {
        const o = { x: c.x + c.w / 2, y: H - c.y - c.h / 2, xScale: c.w / 2, yScale: c.h / 2 };
        if (c.fill) o.color = col(c.fill); if (c.stroke) { o.borderColor = col(c.stroke); o.borderWidth = c.sw || 0.5; }
        page.drawEllipse(o);
      } else if (c.k === 'poly') {
        const d = c.pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ') + ' Z';
        const o = { x: 0, y: H }; if (c.fill) o.color = col(c.fill); if (c.stroke) { o.borderColor = col(c.stroke); o.borderWidth = c.sw || 0.5; }
        page.drawSvgPath(d, o);
      } else if (c.k === 'line') {
        page.drawLine({ start: { x: c.x1, y: H - c.y1 }, end: { x: c.x2, y: H - c.y2 }, thickness: c.w || 0.75, color: col(c.color) });
      } else if (c.k === 'img') {
        const im = await embed(c); if (im) page.drawImage(im, { x: c.x, y: H - c.y - c.h, width: c.w, height: c.h });
      }
    }
  }
  if (title) { try { pdf.setTitle(title); } catch (e) { /* ignore */ } }
  try { pdf.setProducer('Grainroom'); pdf.setCreator('Grainroom'); } catch (e) { /* ignore */ }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}

const bmpCache = new Map();
async function drawCanvas(P, scale, M) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(P.w * scale)); cv.height = Math.max(1, Math.round(P.h * scale));
  const x = cv.getContext('2d'); x.scale(scale, scale); x.fillStyle = '#fff'; x.fillRect(0, 0, P.w, P.h); x.textBaseline = 'alphabetic';
  for (const c of P.cmds) {
    if (c.k === 'text') {
      if (c.s.trim()) { x.font = M.fontStr(c.st, c.st.sz); x.fillStyle = rgbCss(c.st.color); x.direction = c.rtl ? 'rtl' : 'ltr'; x.textAlign = 'left'; x.fillText(c.s, c.x, c.y); }
      if (c.st.u || c.st.strike) { x.fillStyle = rgbCss(c.st.color); const ly = c.st.u ? c.y + c.st.sz * 0.12 : c.y - c.st.sz * 0.3; x.fillRect(c.x, ly, c.w, Math.max(0.4, c.st.sz / 18)); }
    } else if (c.k === 'rect') {
      if (c.fill) { x.fillStyle = rgbCss(c.fill); x.fillRect(c.x, c.y, c.w, c.h); }
      if (c.stroke) { x.strokeStyle = rgbCss(c.stroke); x.lineWidth = c.sw || 0.5; x.strokeRect(c.x, c.y, c.w, c.h); }
    } else if (c.k === 'ellipse') {
      x.beginPath(); x.ellipse(c.x + c.w / 2, c.y + c.h / 2, Math.max(0.1, c.w / 2), Math.max(0.1, c.h / 2), 0, 0, Math.PI * 2);
      if (c.fill) { x.fillStyle = rgbCss(c.fill); x.fill(); } if (c.stroke) { x.strokeStyle = rgbCss(c.stroke); x.lineWidth = c.sw || 0.5; x.stroke(); }
    } else if (c.k === 'poly') {
      x.beginPath(); c.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
      if (c.fill) { x.fillStyle = rgbCss(c.fill); x.fill(); } if (c.stroke) { x.strokeStyle = rgbCss(c.stroke); x.lineWidth = c.sw || 0.5; x.stroke(); }
    } else if (c.k === 'line') { x.beginPath(); x.moveTo(c.x1, c.y1); x.lineTo(c.x2, c.y2); x.strokeStyle = rgbCss(c.color); x.lineWidth = c.w || 0.75; x.stroke(); }
    else if (c.k === 'img') {
      let bm = bmpCache.get(c.data);
      if (!bm) { try { bm = await decodeBitmap(c.data, c.mime); } catch (e) { bm = null; } bmpCache.set(c.data, bm); }
      if (bm) x.drawImage(bm, c.x, c.y, c.w, c.h);
    }
  }
  return cv;
}
async function pagesToJpegs(pages, M, scale, q, each) {
  const out = [];
  for (let i = 0; i < pages.length; i++) {
    const cv = await drawCanvas(pages[i], scale, M);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
    out.push(blob); if (each) await each(i, blob, cv); cv.width = cv.height = 1;
  }
  return out;
}
async function rasterPdf(pages, M, title) {
  const { PDFDocument } = window.PDFLib, pdf = await PDFDocument.create();
  for (const P of pages) {
    const cv = await drawCanvas(P, 2, M), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
    const im = await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer())), pg = pdf.addPage([P.w, P.h]);
    pg.drawImage(im, { x: 0, y: 0, width: P.w, height: P.h }); cv.width = cv.height = 1;
  }
  if (title) { try { pdf.setTitle(title); } catch (e) { /* ignore */ } }
  try { pdf.setProducer('Grainroom'); } catch (e) { /* ignore */ }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}

/** document model -> PDF blob (real text when the fonts allow, otherwise image pages). Returns {blob, raster}. */
async function docToPdf(doc, o, title) {
  o = o || {};
  await normalizeDocImages(doc);
  const Mp = await makePdfMeasure();
  const raster = o.forceRaster || docNeedsRaster(doc, Mp);
  if (!raster) { const pages = layoutDoc(doc, o, Mp); return { blob: await drawPdf(pages, Mp, title), raster: false, pages: pages.length }; }
  const Mc = makeCanvasMeasure(), pages = layoutDoc(doc, o, Mc);
  return { blob: await rasterPdf(pages, Mc, title), raster: true, pages: pages.length };
}
async function docToPages(doc, o) { await normalizeDocImages(doc); const Mc = makeCanvasMeasure(); return { pages: layoutDoc(doc, o || {}, Mc), M: Mc }; }
async function slidesToPdf(pres, o, title) {
  o = o || {};
  await normalizeSlideImages(pres);
  const Mp = await makePdfMeasure();
  let bad = false;
  for (const s of pres.slides) for (const sh of s.shapes) { for (const p of sh.paras || []) for (const r of p.runs) if (r.text && !Mp.ok(r.text)) bad = true; if (sh.k === 'table') for (const r of sh.rows) for (const c of r.cells) for (const p of c.paras) for (const x of p.runs) if (x.text && !Mp.ok(x.text)) bad = true; }
  if (!bad) { const pages = renderSlides(pres, o, Mp); return { blob: await drawPdf(pages, Mp, title), raster: false, pages: pages.length }; }
  const Mc = makeCanvasMeasure(), pages = renderSlides(pres, o, Mc);
  return { blob: await rasterPdf(pages, Mc, title), raster: true, pages: pages.length };
}
async function slidesToPages(pres, o) { await normalizeSlideImages(pres); const Mc = makeCanvasMeasure(); return { pages: renderSlides(pres, o || {}, Mc), M: Mc }; }


/** slides -> flowing document (title, text, images, tables, notes), used for PowerPoint -> Word */
function slidesToDoc(pres, o) {
  o = o || {};
  const blocks = [], warnings = (pres.warnings || []).slice();
  pres.slides.forEach((s, si) => {
    const shapes = s.shapes.filter(x => x.k !== 'line').slice().sort((a, b) => (Math.round(a.y / 12) - Math.round(b.y / 12)) || a.x - b.x);
    blocks.push({ t: 'p', kind: 'h2', runs: [{ text: 'Slide ' + s.index + (s.title ? ': ' + s.title : ''), b: true, sz: 14 }], before: si ? 14 : 0, after: 6, keepNext: true, pbBefore: !!o.pageBreaks && si > 0 });
    for (const sh of shapes) {
      if (sh.k === 'img') { blocks.push({ t: 'img', data: sh.data, mime: sh.mime, pw: sh.pw, ph: sh.ph, w: Math.min(sh.w, 420), h: 0, align: 'center' }); continue; }
      if (sh.k === 'table') {
        blocks.push({ t: 'table', cols: sh.cols.map(c => c), borders: true, rows: sh.rows.map(r => ({ cells: r.cells.filter(c => !c.hMerge).map(c => ({ span: c.span || 1, fill: c.fill, blocks: c.paras.map(p => ({ t: 'p', kind: 'p', runs: p.runs.map(x => ({ ...x, sz: Math.min(x.sz || 11, 11) })), align: p.algn })) })) })) });
        continue;
      }
      if (sh.ph === 'title' && s.title && sh.paras.map(p => p.runs.map(r => r.text).join('')).join(' ').trim() === s.title) continue;
      for (const p of sh.paras || []) {
        const runs = p.runs.filter(r => r.text !== '').map(r => ({ text: r.text.replace(/\n/g, ' '), b: r.b, i: r.i, u: r.u, sz: Math.min(Math.max(r.sz || 12, 9), 14), color: r.color && r.color !== 'FFFFFF' ? r.color : null, font: r.font }));
        if (!runs.some(r => r.text.trim())) continue;
        blocks.push({ t: 'p', kind: 'p', runs, list: p.bullet ? { ordered: /^\w+[.)]$/.test(p.bullet), level: Math.min(p.lvl || 0, 4), marker: p.bullet } : null, align: p.algn === 'center' ? 'center' : p.rtl ? 'right' : 'left', rtl: !!p.rtl, after: 3 });
      }
    }
    if (o.notes && s.notes) {
      blocks.push({ t: 'p', kind: 'p', runs: [{ text: 'Notes: ', b: true, i: true, sz: 10, color: '555555' }, { text: s.notes.replace(/\n+/g, ' '), i: true, sz: 10, color: '555555' }], before: 4, after: 6 });
    }
  });
  return { blocks, page: { w: 595.28, h: 841.89, mt: 62, mr: 62, mb: 62, ml: 62 }, warnings };
}

Object.assign(G, { slidesToDoc, extractPdf, pdfToDoc, pdfToText, pdfEach, openPdf, normImage, normalizeDocImages, makePdfMeasure, makeCanvasMeasure, layoutDoc, renderSlides, sheetsToDoc, docToPdf, docToPages, slidesToPdf, slidesToPages, pagesToJpegs, drawPdf, rasterPdf, drawCanvas, fontKind, cleanText });
})();
