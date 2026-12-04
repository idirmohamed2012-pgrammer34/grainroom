/* Grainroom document readers: .docx, .pptx, .xlsx and plain text -> a small neutral model.
   Runs entirely in the browser (needs vendor/jszip.min.js). Exposes window.GRdoc.

   Model
     Doc    { blocks:[Block], page:{w,h,mt,mr,mb,ml}|null, warnings:[string] }
     Block  { t:'p', kind:'p'|'title'|'h1'..'h6', align, runs:[Run], list:{ordered,level,marker}|null,
              left, right, first (pt), before, after (pt), line (multiplier), rtl, pbBefore }
           | { t:'img', data:Uint8Array, mime, w, h, align, pbBefore }          (w, h in pt)
           | { t:'table', cols:[pt], rows:[{cells:[{blocks, span, fill}]}], borders:bool }
     Run    { text, b, i, u, sz(pt), color(hex), font }
*/
(function () {
'use strict';
const G = window.GRdoc = window.GRdoc || {};
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const EMU = 12700;

/* ---------- xml helpers ---------- */
const parseXml = s => new DOMParser().parseFromString(s, 'application/xml');
const kids = (n, name) => n ? [...n.childNodes].filter(c => c.nodeType === 1 && (!name || c.localName === name)) : [];
const kid = (n, name) => kids(n, name)[0] || null;
const at = (n, name) => { if (!n) return null; for (const a of n.attributes) if (a.localName === name) return a.value; return null; };
const rid = n => n ? n.getAttributeNS(R_NS, 'id') : null;
const rattr = (n, name) => n ? n.getAttributeNS(R_NS, name) : null;
const all = (n, name) => n ? [...n.getElementsByTagNameNS('*', name)] : [];
const zstr = async (z, p) => { const f = z.file(p); return f ? f.async('string') : null; };
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
const on = n => { if (!n) return undefined; const v = at(n, 'val'); return !(v === '0' || v === 'false' || v === 'off' || v === 'none'); };
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff', emf: 'image/emf', wmf: 'image/wmf' };
const mimeOf = n => MIME[(String(n).split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const isRtlText = s => /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(s);

function resolvePath(base, target) {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/').slice(0, -1);
  for (const seg of target.split('/')) { if (seg === '..') parts.pop(); else if (seg !== '.' && seg) parts.push(seg); }
  return parts.join('/');
}
async function readRels(z, part) {
  const dir = part.split('/').slice(0, -1).join('/'), name = part.split('/').pop();
  const x = await zstr(z, (dir ? dir + '/' : '') + '_rels/' + name + '.rels'), out = {};
  if (!x) return out;
  for (const r of all(parseXml(x), 'Relationship')) {
    const ext = at(r, 'TargetMode') === 'External';
    out[at(r, 'Id')] = { target: ext ? at(r, 'Target') : resolvePath(part, at(r, 'Target')), type: (at(r, 'Type') || '').split('/').pop(), ext };
  }
  return out;
}
async function openZip(buf, what) {
  if (!window.JSZip) throw new Error('Could not load the document engine. Check your connection and retry.');
  try { return await JSZip.loadAsync(buf); }
  catch (e) { throw new Error('This does not look like a valid ' + what + ' file. Old binary formats (.doc, .ppt, .xls) are not supported: save the file as ' + what + ' first.'); }
}

/* ---------- number formatting for lists ---------- */
function roman(n) { const m = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
function letters(n) { let s = ''; while (n > 0) { n--; s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26); } return s; }
function fmtNum(n, fmt) {
  switch (fmt) {
    case 'lowerLetter': return letters(n); case 'upperLetter': return letters(n).toUpperCase();
    case 'lowerRoman': return roman(n); case 'upperRoman': return roman(n).toUpperCase();
    case 'decimalZero': return (n < 10 ? '0' : '') + n;
    default: return String(n);
  }
}
const bulletFor = (txt, level) => {
  const c = (txt || '').trim();
  if (c && /^[•●▪■‣◦○–—\-*]$/.test(c) && level === 0) return '•';
  return level === 0 ? '•' : level === 1 ? '–' : '•';
};

/* =====================================================================
   DOCX
   ===================================================================== */
function hasBorders(bd) { if (!bd) return false; return kids(bd).some(b => { const v = at(b, 'val'); return v && v !== 'nil' && v !== 'none'; }); }
function rPrOf(n) {
  const o = {}; if (!n) return o;
  const b = on(kid(n, 'b')); if (b !== undefined) o.b = b;
  const i = on(kid(n, 'i')); if (i !== undefined) o.i = i;
  const u = kid(n, 'u'); if (u) o.u = at(u, 'val') !== 'none';
  const s = kid(n, 'strike'); if (s) o.strike = on(s);
  const sz = kid(n, 'sz'); if (sz) o.sz = num(at(sz, 'val'), 22) / 2;
  const c = kid(n, 'color'); if (c && at(c, 'val') && at(c, 'val') !== 'auto') o.color = at(c, 'val').toUpperCase();
  const f = kid(n, 'rFonts'); if (f) o.font = at(f, 'ascii') || at(f, 'hAnsi') || at(f, 'cs') || undefined;
  const v = kid(n, 'vertAlign'); if (v) o.vert = at(v, 'val');
  const cp = kid(n, 'caps'); if (cp) o.caps = on(cp);
  if (kid(n, 'rtl')) o.rtl = true;
  return o;
}
function pPrOf(n) {
  const o = {}; if (!n) return o;
  const jc = at(kid(n, 'jc'), 'val'); if (jc) o.align = { both: 'justify', distribute: 'justify', start: 'left', end: 'right', left: 'left', right: 'right', center: 'center' }[jc] || 'left';
  const sp = kid(n, 'spacing');
  if (sp) {
    if (at(sp, 'before') != null) o.before = num(at(sp, 'before'), 0) / 20;
    if (at(sp, 'after') != null) o.after = num(at(sp, 'after'), 0) / 20;
    if (at(sp, 'line') != null) { const rule = at(sp, 'lineRule') || 'auto', l = num(at(sp, 'line'), 240); if (rule === 'auto') o.line = l / 240; else o.lineExact = l / 20; }
  }
  const ind = kid(n, 'ind');
  if (ind) {
    const l = at(ind, 'left') ?? at(ind, 'start'), r = at(ind, 'right') ?? at(ind, 'end');
    if (l != null) o.left = num(l, 0) / 20; if (r != null) o.right = num(r, 0) / 20;
    if (at(ind, 'firstLine') != null) o.first = num(at(ind, 'firstLine'), 0) / 20;
    if (at(ind, 'hanging') != null) o.first = -num(at(ind, 'hanging'), 0) / 20;
  }
  const np = kid(n, 'numPr'); if (np) { o.numId = at(kid(np, 'numId'), 'val'); o.ilvl = num(at(kid(np, 'ilvl'), 'val'), 0); }
  const st = kid(n, 'pStyle'); if (st) o.styleId = at(st, 'val');
  if (kid(n, 'pageBreakBefore')) o.pbb = on(kid(n, 'pageBreakBefore'));
  if (kid(n, 'bidi')) o.bidi = on(kid(n, 'bidi'));
  const ol = kid(n, 'outlineLvl'); if (ol) o.outline = num(at(ol, 'val'), 9);
  return o;
}
function parseDocxStyles(xml) {
  const S = { defs: { rPr: {}, pPr: {} }, map: {}, defPara: null };
  if (!xml) return S;
  const d = parseXml(xml).documentElement, dd = kid(d, 'docDefaults');
  if (dd) { S.defs.rPr = rPrOf(kid(kid(dd, 'rPrDefault'), 'rPr')); S.defs.pPr = pPrOf(kid(kid(dd, 'pPrDefault'), 'pPr')); }
  for (const s of kids(d, 'style')) {
    const id = at(s, 'styleId'), type = at(s, 'type');
    S.map[id] = { id, type, name: at(kid(s, 'name'), 'val') || '', based: at(kid(s, 'basedOn'), 'val'), rPr: rPrOf(kid(s, 'rPr')), pPr: pPrOf(kid(s, 'pPr')), tblBorders: hasBorders(kid(kid(s, 'tblPr'), 'tblBorders')) };
    if (type === 'paragraph' && at(s, 'default') === '1') S.defPara = id;
  }
  return S;
}
function styleChain(S, id) { const out = []; let cur = id, g = 0; while (cur && S.map[cur] && g++ < 25) { out.unshift(S.map[cur]); cur = S.map[cur].based; } return out; }
function parseNumbering(xml) {
  const N = { abs: {}, num: {} };
  if (!xml) return N;
  const d = parseXml(xml).documentElement;
  for (const a of kids(d, 'abstractNum')) {
    const lv = {};
    for (const l of kids(a, 'lvl')) lv[num(at(l, 'ilvl'), 0)] = { fmt: at(kid(l, 'numFmt'), 'val') || 'decimal', text: at(kid(l, 'lvlText'), 'val') || '', start: num(at(kid(l, 'start'), 'val'), 1), pPr: pPrOf(kid(l, 'pPr')) };
    N.abs[at(a, 'abstractNumId')] = lv;
  }
  for (const n of kids(d, 'num')) N.num[at(n, 'numId')] = { abs: at(kid(n, 'abstractNumId'), 'val') };
  return N;
}

async function readDocx(buf) {
  const z = await openZip(buf, '.docx');
  const dx = await zstr(z, 'word/document.xml');
  if (!dx) throw new Error('This does not look like a .docx file (word/document.xml is missing).');
  const ctx = {
    z, S: parseDocxStyles(await zstr(z, 'word/styles.xml')), N: parseNumbering(await zstr(z, 'word/numbering.xml')),
    rels: await readRels(z, 'word/document.xml'), counters: {}, warnings: [], imgCache: {}
  };
  const doc = parseXml(dx).documentElement, body = kid(doc, 'body');
  if (!body) throw new Error('This .docx has no content.');
  const blocks = await parseBody(body, ctx, 0);
  // page setup
  const sp = kid(body, 'sectPr'); let page = null;
  if (sp) {
    const sz = kid(sp, 'pgSz'), mg = kid(sp, 'pgMar');
    if (sz && at(sz, 'w')) page = { w: num(at(sz, 'w'), 11906) / 20, h: num(at(sz, 'h'), 16838) / 20, mt: num(at(mg, 'top'), 1440) / 20, mr: num(at(mg, 'right'), 1440) / 20, mb: num(at(mg, 'bottom'), 1440) / 20, ml: num(at(mg, 'left'), 1440) / 20 };
  }
  return { blocks: mergeRuns(blocks), page, warnings: ctx.warnings };
}

async function parseBody(parent, ctx, depth) {
  const out = [];
  for (const c of kids(parent)) {
    const ln = c.localName;
    if (ln === 'p') out.push(...await parseDocxParagraph(c, ctx));
    else if (ln === 'tbl') {
      const t = await parseDocxTable(c, ctx, depth);
      if (depth > 0) out.push(...flattenTable(t)); else out.push(t);
    } else if (ln === 'sdt') { const sc = kid(c, 'sdtContent'); if (sc) out.push(...await parseBody(sc, ctx, depth)); }
    else if (ln === 'customXml' || ln === 'ins' || ln === 'smartTag') out.push(...await parseBody(c, ctx, depth));
  }
  return out;
}
function flattenTable(t) {
  return t.rows.map(r => ({ t: 'p', kind: 'p', runs: [{ text: r.cells.map(c => c.blocks.filter(b => b.t === 'p').map(b => b.runs.map(r => r.text).join('')).join(' ')).join('  |  ') }] }));
}
async function parseDocxTable(tbl, ctx, depth) {
  const pr = kid(tbl, 'tblPr'), bd = kid(pr, 'tblBorders'), stId = at(kid(pr, 'tblStyle'), 'val');
  const borders = bd ? hasBorders(bd) : !!(stId && ctx.S.map[stId] && (ctx.S.map[stId].tblBorders || /grid/i.test(ctx.S.map[stId].name)));
  let cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map(g => num(at(g, 'w'), 0) / 20);
  const rows = [];
  for (const tr of kids(tbl, 'tr')) {
    const cells = [];
    for (const tc of kids(tr, 'tc')) {
      const p = kid(tc, 'tcPr'), span = num(at(kid(p, 'gridSpan'), 'val'), 1), vm = kid(p, 'vMerge');
      const fill = at(kid(p, 'shd'), 'fill');
      const blocks = await parseBody(tc, ctx, depth + 1);
      cells.push({ blocks: mergeRuns(blocks), span, vm: vm ? (at(vm, 'val') === 'restart' ? 'restart' : 'cont') : null, fill: fill && fill !== 'auto' ? fill.toUpperCase() : null });
    }
    rows.push({ cells });
  }
  let autoCols = false;
  if (!cols.length || cols.every(c => !c)) { const n = Math.max(1, ...rows.map(r => r.cells.reduce((a, c) => a + c.span, 0))); cols = Array(n).fill(100); autoCols = true; }
  return { t: 'table', cols, rows, borders, autoCols };
}

async function docxImage(node, ctx) { // node: a:blip or v:imagedata
  const id = node.getAttributeNS(R_NS, 'embed') || node.getAttributeNS(R_NS, 'id') || node.getAttributeNS(R_NS, 'link');
  const rel = ctx.rels[id]; if (!rel || rel.ext) return null;
  const f = ctx.z.file(rel.target); if (!f) return null;
  const mime = mimeOf(rel.target);
  if (mime === 'image/emf' || mime === 'image/wmf') { ctx.warnings.push('A vector image (EMF/WMF) could not be converted and was skipped.'); return null; }
  const data = ctx.imgCache[rel.target] || (ctx.imgCache[rel.target] = await f.async('uint8array'));
  return { data, mime };
}

async function parseDocxParagraph(p, ctx) {
  const S = ctx.S;
  const direct = pPrOf(kid(p, 'pPr'));
  // effective paragraph properties
  const defChain = styleChain(S, S.defPara), stChain = styleChain(S, direct.styleId);
  let pp = Object.assign({}, S.defs.pPr), rp = Object.assign({}, S.defs.rPr);
  for (const s of [...defChain, ...stChain]) { Object.assign(pp, s.pPr); Object.assign(rp, s.rPr); }
  // numbering from style or direct
  const merged = Object.assign({}, pp, direct);
  const styleName = (stChain.length ? stChain[stChain.length - 1].name : '').toLowerCase();
  let kind = 'p';
  const hm = styleName.match(/^heading\s*(\d)/);
  if (hm) kind = 'h' + Math.min(6, +hm[1]); else if (styleName === 'title') kind = 'title';
  else if (styleName === 'subtitle') kind = 'subtitle';
  else if (merged.outline != null && merged.outline < 9) kind = 'h' + Math.min(6, merged.outline + 1);
  // list
  let list = null;
  if (merged.numId && merged.numId !== '0' && ctx.N.num[merged.numId]) {
    const lv = ctx.N.abs[ctx.N.num[merged.numId].abs] || {}, ilvl = merged.ilvl || 0, def = lv[ilvl];
    if (def) {
      const cs = ctx.counters[merged.numId] || (ctx.counters[merged.numId] = []);
      cs[ilvl] = (cs[ilvl] == null ? def.start - 1 : cs[ilvl]) + 1; cs.length = ilvl + 1;
      if (def.fmt === 'bullet' || def.fmt === 'none') list = { ordered: false, level: ilvl, marker: bulletFor(def.text, ilvl), id: merged.numId };
      else {
        const marker = def.text.replace(/%(\d)/g, (m, k) => { const l = lv[k - 1]; return fmtNum(cs[k - 1] == null ? (l ? l.start : 1) : cs[k - 1], l ? l.fmt : 'decimal'); }) || (cs[ilvl] + '.');
        list = { ordered: true, level: ilvl, marker, id: merged.numId };
      }
      if (def.pPr) { if (merged.left == null && def.pPr.left != null) merged.left = def.pPr.left; if (merged.first == null && def.pPr.first != null) merged.first = def.pPr.first; }
    }
  }
  // runs
  const segs = [{ runs: [], pbBefore: false }], imgs = [];
  const addText = (txt, rprops) => { if (txt) segs[segs.length - 1].runs.push({ text: txt, ...rprops }); };
  async function walk(node, link) {
    for (const c of kids(node)) {
      const ln = c.localName;
      if (ln === 'r') await doRun(c, link);
      else if (ln === 'hyperlink') { const r = rid(c); await walk(c, r && ctx.rels[r] ? ctx.rels[r].target : (at(c, 'anchor') ? '#' + at(c, 'anchor') : null)); }
      else if (ln === 'ins' || ln === 'smartTag' || ln === 'fldSimple' || ln === 'sdt' || ln === 'customXml') await walk(ln === 'sdt' ? (kid(c, 'sdtContent') || c) : c, link);
    }
  }
  async function doRun(r, link) {
    const rStyle = at(kid(kid(r, 'rPr'), 'rStyle'), 'val');
    let eff = Object.assign({}, rp);
    for (const s of styleChain(S, rStyle)) Object.assign(eff, s.rPr);
    Object.assign(eff, rPrOf(kid(r, 'rPr')));
    if (kind !== 'p' && kind !== 'title' && kind !== 'subtitle' && eff.b === undefined) eff.b = true;
    const props = { b: !!eff.b, i: !!eff.i, u: !!eff.u, sz: eff.sz || 11, color: eff.color, font: eff.font, strike: !!eff.strike };
    if (eff.vert === 'superscript' || eff.vert === 'subscript') props.sz = Math.max(6, props.sz * 0.7);
    if (link) props.link = link;
    let buf = '';
    const flush = () => { if (buf) { addText(eff.caps ? buf.toUpperCase() : buf, props); buf = ''; } };
    for (const c of kids(r)) {
      const ln = c.localName;
      if (ln === 't') buf += c.textContent;
      else if (ln === 'tab') buf += '\t';
      else if (ln === 'noBreakHyphen') buf += '-';
      else if (ln === 'cr') buf += '\n';
      else if (ln === 'br') { const t = at(c, 'type'); if (t === 'page') { flush(); segs.push({ runs: [], pbBefore: true }); } else if (t !== 'column') buf += '\n'; }
      else if (ln === 'drawing') {
        flush();
        const blip = all(c, 'blip')[0], ext = all(c, 'extent')[0];
        if (blip) {
          const im = await docxImage(blip, ctx);
          if (im) imgs.push({ t: 'img', ...im, w: ext ? num(at(ext, 'cx'), 0) / EMU : 0, h: ext ? num(at(ext, 'cy'), 0) / EMU : 0, after: segs.length - 1 });
        }
      } else if (ln === 'pict' || ln === 'object') {
        flush();
        const idn = all(c, 'imagedata')[0];
        if (idn) {
          const im = await docxImage(idn, ctx);
          const st = (all(c, 'shape')[0] && at(all(c, 'shape')[0], 'style')) || '', w = st.match(/width:([\d.]+)pt/), h = st.match(/height:([\d.]+)pt/);
          if (im) imgs.push({ t: 'img', ...im, w: w ? +w[1] : 0, h: h ? +h[1] : 0, after: segs.length - 1 });
        }
      }
    }
    flush();
  }
  await walk(p);
  const out = [];
  const align = merged.align || (merged.bidi ? 'right' : 'left');
  const allText = segs.map(s => s.runs.map(r => r.text).join('')).join('');
  const rtl = !!merged.bidi || isRtlText(allText);
  segs.forEach((seg, si) => {
    const has = seg.runs.length > 0;
    const pbHere = seg.pbBefore || (si === 0 && merged.pbb);
    if (has || (si === segs.length - 1 && !imgs.length) || (si === 0 && segs.length === 1)) {
      if (!has && si > 0 && !imgs.some(i => i.after === si)) { if (pbHere) out.push({ t: 'p', kind: 'p', runs: [], pbBefore: true }); }
      else out.push({
        t: 'p', kind, align: rtl && !merged.align ? 'right' : align, runs: seg.runs, list: si === 0 ? list : null,
        left: merged.left, right: merged.right, first: merged.first, before: merged.before, after: merged.after, line: merged.line, lineExact: merged.lineExact, rtl, pbBefore: pbHere, keepNext: kind !== 'p'
      });
    } else if (pbHere) out.push({ t: 'p', kind: 'p', runs: [], pbBefore: true });
    imgs.filter(i => i.after === si).forEach(im => out.push({ t: 'img', data: im.data, mime: im.mime, w: im.w, h: im.h, align }));
  });
  return out;
}

function mergeRuns(blocks) {
  for (const b of blocks) {
    if (b.t === 'p') {
      const out = [];
      for (const r of b.runs) {
        const l = out[out.length - 1];
        if (l && l.b === r.b && l.i === r.i && l.u === r.u && l.sz === r.sz && l.color === r.color && l.font === r.font && l.link === r.link && !!l.strike === !!r.strike) l.text += r.text; else out.push({ ...r });
      }
      b.runs = out;
    } else if (b.t === 'table') b.rows.forEach(r => r.cells.forEach(c => { c.blocks = mergeRuns(c.blocks); }));
  }
  return blocks;
}

/* =====================================================================
   PPTX
   ===================================================================== */
const SCHEME = ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
function parseTheme(xml) {
  const T = { colors: {}, major: null, minor: null };
  if (!xml) return T;
  const d = parseXml(xml).documentElement, te = kid(d, 'themeElements');
  const cs = kid(te, 'clrScheme');
  for (const c of kids(cs)) {
    const ch = kids(c)[0]; if (!ch) continue;
    T.colors[c.localName] = ch.localName === 'srgbClr' ? at(ch, 'val') : ch.localName === 'sysClr' ? (at(ch, 'lastClr') || (at(ch, 'val') === 'window' ? 'FFFFFF' : '000000')) : '000000';
  }
  const fs = kid(te, 'fontScheme');
  T.major = at(kid(kid(fs, 'majorFont'), 'latin'), 'typeface'); T.minor = at(kid(kid(fs, 'minorFont'), 'latin'), 'typeface');
  return T;
}
const hex2rgb = h => { h = (h || '000000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r, g, b) => [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb(h, s, l) { if (s === 0) return [l * 255, l * 255, l * 255]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
const CLR_KINDS = ['srgbClr', 'schemeClr', 'sysClr', 'prstClr', 'scrgbClr', 'hslClr'];
const PRST = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', orange: 'FFA500', purple: '800080', ltGray: 'D3D3D3', dkGray: 'A9A9A9' };
function clrOf(parent, th, phHex) { // th: {theme, map}
  if (!parent) return null;
  const c = kids(parent).find(k => CLR_KINDS.includes(k.localName)); if (!c) return null;
  let hex = null;
  if (c.localName === 'srgbClr') hex = at(c, 'val');
  else if (c.localName === 'sysClr') hex = at(c, 'lastClr') || '000000';
  else if (c.localName === 'prstClr') hex = PRST[at(c, 'val')] || '000000';
  else if (c.localName === 'schemeClr') {
    let v = at(c, 'val');
    if (v === 'phClr') hex = phHex || '000000';
    else { v = (th.map && th.map[v]) || v; hex = th.theme.colors[v] || (v === 'bg1' ? 'FFFFFF' : '000000'); }
  } else return null;
  let [r, g, b] = hex2rgb(hex);
  for (const m of kids(c)) {
    const v = num(at(m, 'val'), 100000) / 100000;
    if (m.localName === 'lumMod' || m.localName === 'lumOff' || m.localName === 'satMod') {
      let [h, s, l] = rgb2hsl(r, g, b);
      if (m.localName === 'lumMod') l *= v; else if (m.localName === 'lumOff') l += v; else s *= v;
      [r, g, b] = hsl2rgb(h, s, Math.max(0, Math.min(1, l)));
    } else if (m.localName === 'tint') { r = r * v + 255 * (1 - v); g = g * v + 255 * (1 - v); b = b * v + 255 * (1 - v); }
    else if (m.localName === 'shade') { r *= v; g *= v; b *= v; }
  }
  return rgb2hex(r, g, b);
}
function fillOf(spPr, th, phHex) { // returns {none:true} | {color} | null (not specified)
  if (!spPr) return null;
  if (kid(spPr, 'noFill')) return { none: true };
  const sf = kid(spPr, 'solidFill'); if (sf) return { color: clrOf(sf, th, phHex) };
  const gf = kid(spPr, 'gradFill'); if (gf) { const gs = kids(kid(gf, 'gsLst'), 'gs'); if (gs.length) return { color: clrOf(gs[0], th, phHex) }; }
  return null;
}
function lnOf(spPr, th, phHex) {
  const ln = kid(spPr, 'ln'); if (!ln) return null;
  if (kid(ln, 'noFill')) return { none: true };
  const sf = kid(ln, 'solidFill'); const w = at(ln, 'w') != null ? num(at(ln, 'w'), 9525) / EMU : null;
  return { color: sf ? clrOf(sf, th, phHex) : null, w };
}
function xfrmOf(spPr) {
  const x = kid(spPr, 'xfrm'); if (!x) return null;
  const off = kid(x, 'off'), ext = kid(x, 'ext'); if (!off || !ext) return null;
  return { x: num(at(off, 'x'), 0) / EMU, y: num(at(off, 'y'), 0) / EMU, w: num(at(ext, 'cx'), 0) / EMU, h: num(at(ext, 'cy'), 0) / EMU, rot: num(at(x, 'rot'), 0) / 60000, flipH: at(x, 'flipH') === '1', flipV: at(x, 'flipV') === '1' };
}
const phOf = sp => { const nv = kid(sp, 'nvSpPr') || kid(sp, 'nvPicPr') || kid(sp, 'nvGraphicFramePr'); const pr = kid(nv, 'nvPr'); const ph = kid(pr, 'ph'); return ph ? { type: at(ph, 'type') || 'body', idx: at(ph, 'idx'), hasType: at(ph, 'type') != null } : null; };
const phKind = ph => !ph ? 'other' : /^(title|ctrTitle)$/.test(ph.type) ? 'title' : /^(body|subTitle|obj|tbl|chart|clipArt|dgm|media|pic)$/.test(ph.type) || !ph.hasType ? 'body' : 'other';

function findPh(tree, ph) {
  if (!ph || !tree) return null;
  const sps = kids(tree, 'sp').map(s => ({ sp: s, ph: phOf(s) })).filter(x => x.ph);
  let m = ph.idx != null ? sps.find(x => x.ph.idx === ph.idx) : null;
  if (!m) m = sps.find(x => phKind(x.ph) === phKind(ph) && (phKind(ph) !== 'other' ? true : x.ph.type === ph.type));
  return m ? m.sp : null;
}
function lvlPPr(lst, lvl) { return lst ? kid(lst, 'lvl' + (lvl + 1) + 'pPr') : null; }

async function readPptx(buf, o) {
  o = o || {};
  const z = await openZip(buf, '.pptx');
  const px = await zstr(z, 'ppt/presentation.xml');
  if (!px) throw new Error('This does not look like a .pptx file (ppt/presentation.xml is missing).');
  const pres = parseXml(px).documentElement, sz = kid(pres, 'sldSz');
  const W = num(at(sz, 'cx'), 9144000) / EMU, H = num(at(sz, 'cy'), 6858000) / EMU;
  const prels = await readRels(z, 'ppt/presentation.xml');
  const defTxt = kid(pres, 'defaultTextStyle');
  const slidePaths = all(pres, 'sldId').map(s => prels[rid(s)] && prels[rid(s)].target).filter(Boolean);
  const warnings = [], cache = {}, imgCache = {};
  const load = async p => cache[p] || (cache[p] = (async () => { const x = await zstr(z, p); return x ? parseXml(x).documentElement : null; })());
  const slides = [];
  let skipped = 0;
  for (let si = 0; si < slidePaths.length; si++) {
    const sp = slidePaths[si], sxml = await load(sp); if (!sxml) continue;
    const srels = await readRels(z, sp);
    const lp = Object.values(srels).find(r => r.type === 'slideLayout'), lxml = lp ? await load(lp.target) : null;
    const lrels = lp ? await readRels(z, lp.target) : {};
    const mp = Object.values(lrels).find(r => r.type === 'slideMaster'), mxml = mp ? await load(mp.target) : null;
    const mrels = mp ? await readRels(z, mp.target) : {};
    const tp = Object.values(mrels).find(r => r.type === 'theme'), theme = parseTheme(tp ? await zstr(z, tp.target) : null);
    const cm = kid(mxml, 'clrMap'), map = {};
    if (cm) for (const a of cm.attributes) map[a.localName] = a.value;
    const th = { theme, map };
    const mTree = kid(kid(mxml, 'cSld'), 'spTree'), lTree = kid(kid(lxml, 'cSld'), 'spTree'), sTree = kid(kid(sxml, 'cSld'), 'spTree');
    const txStyles = kid(mxml, 'txStyles');
    const slide = { w: W, h: H, bg: null, shapes: [], notes: '', index: si + 1, title: '' };

    const imageOf = async (rels, id) => {
      const rel = rels[id]; if (!rel || rel.ext) return null;
      const mime = mimeOf(rel.target);
      if (mime === 'image/emf' || mime === 'image/wmf') { skipped++; return null; }
      const f = z.file(rel.target); if (!f) return null;
      return { data: imgCache[rel.target] || (imgCache[rel.target] = await f.async('uint8array')), mime };
    };
    // background
    const bgOf = async (xml, rels) => {
      const bg = kid(kid(xml, 'cSld'), 'bg'); if (!bg) return null;
      const bp = kid(bg, 'bgPr');
      if (bp) {
        const f = fillOf(bp, th); if (f && f.color) return { color: f.color };
        const bf = kid(bp, 'blipFill'); if (bf) { const bl = kid(bf, 'blip'); const im = bl ? await imageOf(rels, rattr(bl, 'embed')) : null; if (im) return { img: im }; }
      }
      const br = kid(bg, 'bgRef'); if (br) { const c = clrOf(br, th); if (c) return { color: c }; }
      return null;
    };
    slide.bg = (await bgOf(sxml, srels)) || (await bgOf(lxml, lrels)) || (await bgOf(mxml, mrels)) || { color: 'FFFFFF' };

    // text style chain for a shape
    const styleChain = (ph, shapeTx, layPh, masPh) => {
      const kind = phKind(ph), key = kind === 'title' ? 'titleStyle' : kind === 'body' ? 'bodyStyle' : 'otherStyle';
      return [kid(shapeTx, 'lstStyle'), layPh ? kid(kid(layPh, 'txBody'), 'lstStyle') : null, masPh ? kid(kid(masPh, 'txBody'), 'lstStyle') : null, txStyles ? kid(txStyles, key) : null, defTxt].filter(Boolean);
    };

    const ctxFor = (rels, tree) => ({ rels, tree });

    async function walkTree(tree, rels, tf, isSlide, layPhTree, masPhTree) {
      for (const n of kids(tree)) {
        const ln = n.localName;
        if (ln === 'grpSp') {
          const gp = kid(n, 'grpSpPr'), gx = kid(gp, 'xfrm');
          let ntf = tf;
          if (gx) {
            const off = kid(gx, 'off'), ext = kid(gx, 'ext'), co = kid(gx, 'chOff'), ce = kid(gx, 'chExt');
            const ox = num(at(off, 'x'), 0) / EMU, oy = num(at(off, 'y'), 0) / EMU, ew = num(at(ext, 'cx'), 1) / EMU, eh = num(at(ext, 'cy'), 1) / EMU;
            const cx0 = num(at(co, 'x'), 0) / EMU, cy0 = num(at(co, 'y'), 0) / EMU, cw = num(at(ce, 'cx'), 1) / EMU || 1, ch = num(at(ce, 'cy'), 1) / EMU || 1;
            const kx = ew / cw, ky = eh / ch;
            ntf = { sx: tf.sx * kx, sy: tf.sy * ky, tx: tf.tx + tf.sx * (ox - cx0 * kx), ty: tf.ty + tf.sy * (oy - cy0 * ky) };
          }
          await walkTree(n, rels, ntf, isSlide, layPhTree, masPhTree);
        } else if (ln === 'sp' || ln === 'cxnSp') await doShape(n, rels, tf, isSlide, layPhTree, masPhTree);
        else if (ln === 'pic') await doPic(n, rels, tf);
        else if (ln === 'graphicFrame') await doFrame(n, rels, tf, isSlide);
      }
    }
    const place = (box, tf) => ({ x: tf.tx + box.x * tf.sx, y: tf.ty + box.y * tf.sy, w: box.w * tf.sx, h: box.h * tf.sy, rot: box.rot, flipH: box.flipH, flipV: box.flipV });

    async function doPic(n, rels, tf) {
      const spPr = kid(n, 'spPr'), box = xfrmOf(spPr); if (!box) return;
      const bf = kid(n, 'blipFill'), bl = kid(bf, 'blip'); if (!bl) return;
      const im = await imageOf(rels, rattr(bl, 'embed')); if (!im) return;
      const sr = kid(bf, 'srcRect'), crop = sr ? { l: num(at(sr, 'l'), 0) / 1e5, t: num(at(sr, 't'), 0) / 1e5, r: num(at(sr, 'r'), 0) / 1e5, b: num(at(sr, 'b'), 0) / 1e5 } : null;
      slide.shapes.push({ k: 'img', ...place(box, tf), data: im.data, mime: im.mime, crop });
    }
    async function doFrame(n, rels, tf, isSlide) {
      const tbl = all(n, 'tbl')[0], xf = kid(n, 'xfrm'); if (!xf) { skipped++; return; }
      const off = kid(xf, 'off'), ext = kid(xf, 'ext');
      const b0 = { x: num(at(off, 'x'), 0) / EMU, y: num(at(off, 'y'), 0) / EMU, w: num(at(ext, 'cx'), 0) / EMU, h: num(at(ext, 'cy'), 0) / EMU };
      if (!tbl) { skipped++; return; }
      const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map(g => num(at(g, 'w'), 0) / EMU);
      const rows = [];
      for (const tr of kids(tbl, 'tr')) {
        const cells = [];
        for (const tc of kids(tr, 'tc')) {
          const tx = kid(tc, 'txBody');
          const paras = tx ? buildParas(tx, styleChain(null, tx, null, null), th, null, true) : [];
          const f = fillOf(kid(tc, 'tcPr'), th);
          cells.push({ paras, span: num(at(tc, 'gridSpan'), 1), fill: f && f.color ? f.color : null, hMerge: at(tc, 'hMerge') === '1', vMerge: at(tc, 'vMerge') === '1' });
        }
        rows.push({ h: num(at(tr, 'h'), 0) / EMU, cells });
      }
      const tp = place(b0, tf), sx = tf.sx, sy = tf.sy;
      slide.shapes.push({ k: 'table', ...tp, cols: cols.map(c => c * sx), rows: rows.map(r => ({ ...r, h: r.h * sy })) });
    }
    async function doShape(n, rels, tf, isSlide, layPhTree, masPhTree) {
      const spPr = kid(n, 'spPr'), ph = phOf(n);
      // placeholders of layout/master are only drawn through the slide that uses them
      if (!isSlide && ph) return;
      const layPh = isSlide ? findPh(layPhTree, ph) : null, masPh = isSlide ? findPh(masPhTree, ph) : null;
      let box = xfrmOf(spPr) || (layPh && xfrmOf(kid(layPh, 'spPr'))) || (masPh && xfrmOf(kid(masPh, 'spPr')));
      if (!box) return;
      const st = kid(n, 'style');
      const fillRef = st ? kid(st, 'fillRef') : null, lnRef = st ? kid(st, 'lnRef') : null, fontRef = st ? kid(st, 'fontRef') : null;
      const refClr = r => r ? clrOf(r, th) : null;
      let fill = fillOf(spPr, th, refClr(fillRef));
      if (!fill && layPh) fill = fillOf(kid(layPh, 'spPr'), th);
      if (!fill && fillRef && num(at(fillRef, 'idx'), 0) > 0) fill = { color: refClr(fillRef) };
      let line = lnOf(spPr, th, refClr(lnRef));
      if (!line && lnRef && num(at(lnRef, 'idx'), 0) > 0 && n.localName !== 'sp') line = { color: refClr(lnRef), w: 1 };
      if (!line && lnRef && num(at(lnRef, 'idx'), 0) > 0) line = { color: refClr(lnRef), w: 0.75 };
      const geom = at(kid(spPr, 'prstGeom'), 'prst') || 'rect';
      const isLine = n.localName === 'cxnSp' || geom === 'line' || geom === 'straightConnector1';
      const tx = kid(n, 'txBody'); let paras = [], bodyPr = null;
      if (tx) {
        bodyPr = kid(tx, 'bodyPr');
        const chain = styleChain(ph, tx, layPh, masPh);
        paras = buildParas(tx, chain, th, fontRef ? clrOf(fontRef, th) : null, false);
        if (!paras.some(p => p.runs.some(r => r.text.trim())) ) paras = paras.filter(p => p.runs.some(r => r.text));
      }
      const p = place(box, tf);
      if (isSlide && ph && phKind(ph) === 'title' && !slide.title) slide.title = paras.map(q => q.runs.map(r => r.text).join('')).join(' ').trim();
      const s = {
        k: isLine ? 'line' : 'shape', geom, ...p, fill: fill && !fill.none ? fill.color : null, line: line && !line.none ? line : null,
        paras, ph: ph ? phKind(ph) : null, phType: ph ? ph.type : null
      };
      if (bodyPr) {
        s.anchor = at(bodyPr, 'anchor') || (layPh && at(kid(kid(layPh, 'txBody'), 'bodyPr'), 'anchor')) || (masPh && at(kid(kid(masPh, 'txBody'), 'bodyPr'), 'anchor')) || 't';
        const inset = (name, d) => { let v = at(bodyPr, name); if (v == null && layPh) v = at(kid(kid(layPh, 'txBody'), 'bodyPr'), name); if (v == null && masPh) v = at(kid(kid(masPh, 'txBody'), 'bodyPr'), name); return num(v, d) / EMU; };
        s.ins = [inset('lIns', 91440), inset('tIns', 45720), inset('rIns', 91440), inset('bIns', 45720)];
        s.wrap = at(bodyPr, 'wrap') !== 'none';
        const na = kid(bodyPr, 'normAutofit') || (layPh && kid(kid(kid(layPh, 'txBody'), 'bodyPr'), 'normAutofit'));
        if (na) { s.autofit = true; s.fontScale = num(at(na, 'fontScale'), 100000) / 1e5; }
        else if (kid(bodyPr, 'spAutoFit')) s.growBox = true;
      }
      if (s.paras.length || s.fill || s.line || isLine) slide.shapes.push(s);
    }

    // master & layout decoration first (non-placeholder shapes), then the slide itself
    const showMaster = at(sxml, 'showMasterSp') !== '0' && at(lxml, 'showMasterSp') !== '0';
    const idTf = { sx: 1, sy: 1, tx: 0, ty: 0 };
    if (showMaster && mTree) await walkTree(mTree, mrels, idTf, false);
    if (lTree && at(sxml, 'showMasterSp') !== '0') await walkTree(lTree, lrels, idTf, false);
    if (sTree) await walkTree(sTree, srels, idTf, true, lTree, mTree);

    // notes
    const nr = Object.values(srels).find(r => r.type === 'notesSlide');
    if (nr) {
      const nx = await load(nr.target);
      if (nx) {
        const t = [];
        for (const sp2 of all(kid(kid(nx, 'cSld'), 'spTree'), 'sp')) {
          const ph = phOf(sp2); if (ph && ph.type === 'body') for (const pp of all(sp2, 'p')) t.push(all(pp, 't').map(x => x.textContent).join(''));
        }
        slide.notes = t.join('\n').trim();
      }
    }
    slides.push(slide);
  }
  if (skipped) warnings.push(skipped + ' chart, diagram or vector image' + (skipped > 1 ? 's' : '') + ' could not be drawn and ' + (skipped > 1 ? 'were' : 'was') + ' skipped.');
  if (!slides.length) throw new Error('No slides were found in this file.');
  return { slides, w: W, h: H, warnings };
}

/* builds paragraphs with all inherited properties resolved */
function buildParas(txBody, chain, th, fontClr, inTable) {
  const out = [], counters = [];
  const firstDef = (getter, lvl, own) => {
    let v = own != null ? getter(own) : undefined;
    if (v !== undefined) return v;
    for (const lst of chain) { const l = lvlPPr(lst, lvl); if (l) { v = getter(l); if (v !== undefined) return v; } }
    return undefined;
  };
  for (const p of kids(txBody, 'p')) {
    const pPr = kid(p, 'pPr'), lvl = num(at(pPr, 'lvl'), 0);
    const attrOf = name => l => { const v = at(l, name); return v == null ? undefined : v; };
    const algn = firstDef(attrOf('algn'), lvl, pPr), marL = firstDef(attrOf('marL'), lvl, pPr), indent = firstDef(attrOf('indent'), lvl, pPr);
    const spc = (nm) => firstDef(l => { const s = kid(l, nm); if (!s) return undefined; const pts = kid(s, 'spcPts'), pct = kid(s, 'spcPct'); return pts ? { pts: num(at(pts, 'val'), 0) / 100 } : pct ? { pct: num(at(pct, 'val'), 0) / 1e5 } : undefined; }, lvl, pPr);
    const lnSpc = spc('lnSpc'), before = spc('spcBef'), after = spc('spcAft');
    // bullet
    const bu = firstDef(l => { if (kid(l, 'buNone')) return { none: true }; const c = kid(l, 'buChar'); if (c) return { ch: at(c, 'char') }; const a = kid(l, 'buAutoNum'); if (a) return { auto: at(a, 'type'), start: num(at(a, 'startAt'), 1) }; return undefined; }, lvl, pPr);
    // run defaults
    const defR = name => firstDef(l => { const d = kid(l, 'defRPr'); return d && at(d, name) != null ? at(d, name) : undefined; }, lvl, null);
    const defClr = firstDef(l => { const d = kid(l, 'defRPr'); const sf = d && kid(d, 'solidFill'); return sf ? clrOf(sf, th) : undefined; }, lvl, null);
    const defFont = firstDef(l => { const d = kid(l, 'defRPr'); const lt = d && kid(d, 'latin'); const tf = lt && at(lt, 'typeface'); return tf || undefined; }, lvl, null);
    const runs = [];
    let hasBreak = false;
    for (const c of kids(p)) {
      const ln = c.localName;
      if (ln === 'r' || ln === 'fld') {
        const rPr = kid(c, 'rPr'), t = kid(c, 't'); if (!t) continue;
        const own = nm => rPr && at(rPr, nm) != null ? at(rPr, nm) : undefined;
        const sf = rPr && kid(rPr, 'solidFill');
        let font = rPr && at(kid(rPr, 'latin'), 'typeface') || defFont;
        if (font === '+mj-lt') font = th.theme.major; else if (font === '+mn-lt') font = th.theme.minor;
        const szv = own('sz') ?? defR('sz');
        runs.push({
          text: t.textContent, sz: szv != null ? num(szv, 1800) / 100 : null,
          b: (own('b') ?? defR('b')) === '1', i: (own('i') ?? defR('i')) === '1', u: (own('u') ?? defR('u')) && (own('u') ?? defR('u')) !== 'none' ? true : false,
          color: sf ? clrOf(sf, th) : (defClr || fontClr || null), font
        });
      } else if (ln === 'br') { runs.push({ text: '\n', sz: null }); hasBreak = true; }
    }
    // bullets & numbering
    let bullet = null;
    const txt = runs.map(r => r.text).join('');
    if (bu && !bu.none && txt.trim() && !inTable) {
      if (bu.auto) { counters[lvl] = (counters[lvl] == null ? bu.start - 1 : counters[lvl]) + 1; counters.length = lvl + 1; bullet = (/alpha.*Lc/i.test(bu.auto) ? letters(counters[lvl]) : /alpha.*Uc/i.test(bu.auto) ? letters(counters[lvl]).toUpperCase() : /roman.*Lc/i.test(bu.auto) ? roman(counters[lvl]) : /roman.*Uc/i.test(bu.auto) ? roman(counters[lvl]).toUpperCase() : String(counters[lvl])) + (/ParenBoth/.test(bu.auto) ? ')' : /Paren/.test(bu.auto) ? ')' : '.'); }
      else { counters.length = 0; const ch = bu.ch || '•'; bullet = /^[•·●▪■•]$/.test(ch) || ch.charCodeAt(0) > 0xE000 ? '•' : /^[-–—−]$/.test(ch) ? '–' : ch; }
    } else if (txt.trim()) counters.length = 0;
    out.push({
      algn: algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : algn === 'just' ? 'justify' : 'left', lvl, runs, bullet,
      marL: marL != null ? num(marL, 0) / EMU : (bullet ? 0 : 0), indent: indent != null ? num(indent, 0) / EMU : 0,
      lnSpc, before, after, rtl: isRtlText(txt) || at(pPr, 'rtl') === '1'
    });
  }
  return out;
}

/* =====================================================================
   XLSX
   ===================================================================== */
const colIndex = ref => { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const BUILTIN_DATE = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
function isDateFmt(code) { const c = String(code).replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, ''); return /[ymdhs]/i.test(c) && !/[#0?]/.test(c.replace(/(a\/p|am\/pm)/ig, '')); }
function serialToStr(v, d1904) {
  const ms = Math.round((v - (d1904 ? 24107 : 25569)) * 86400000), d = new Date(ms); if (isNaN(d)) return String(v);
  const p = n => String(n).padStart(2, '0'), date = d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
  const t = Math.round((v % 1) * 86400);
  return v % 1 === 0 ? date : (v < 1 ? '' : date + ' ') + p(Math.floor(t / 3600) % 24) + ':' + p(Math.floor(t / 60) % 60) + (t % 60 ? ':' + p(t % 60) : '');
}
const numStr = v => { const n = parseFloat(v); if (!isFinite(n)) return String(v); return String(parseFloat(n.toPrecision(15))); };

async function readXlsx(buf) {
  const z = await openZip(buf, '.xlsx');
  const wbx = await zstr(z, 'xl/workbook.xml');
  if (!wbx) throw new Error('This does not look like an .xlsx file (xl/workbook.xml is missing).');
  const wb = parseXml(wbx).documentElement, rels = await readRels(z, 'xl/workbook.xml');
  const d1904 = !!at(kid(wb, 'workbookPr'), 'date1904') && at(kid(wb, 'workbookPr'), 'date1904') !== '0';
  const ss = []; const sx = await zstr(z, 'xl/sharedStrings.xml');
  if (sx) for (const si of kids(parseXml(sx).documentElement, 'si')) {
    let t = ''; const walk = n => { for (const c of kids(n)) { if (c.localName === 't') t += c.textContent; else if (c.localName === 'r') { const tt = kid(c, 't'); if (tt) t += tt.textContent; } } };
    walk(si); ss.push(t);
  }
  // styles: which cellXfs are dates
  const dateXf = []; const stx = await zstr(z, 'xl/styles.xml');
  if (stx) {
    const sd = parseXml(stx).documentElement, custom = {};
    for (const nf of all(kid(sd, 'numFmts'), 'numFmt')) custom[at(nf, 'numFmtId')] = at(nf, 'formatCode');
    kids(kid(sd, 'cellXfs'), 'xf').forEach((xf, i) => { const id = at(xf, 'numFmtId'); dateXf[i] = BUILTIN_DATE.has(+id) || (custom[id] != null && isDateFmt(custom[id])); });
  }
  const sheets = [];
  for (const s of all(kid(wb, 'sheets'), 'sheet')) {
    const rel = rels[rid(s)]; if (!rel) continue;
    const x = await zstr(z, rel.target); if (!x) continue;
    const sd = parseXml(x).documentElement, rows = [];
    for (const row of all(kid(sd, 'sheetData'), 'row')) {
      let rIdx = num(at(row, 'r'), rows.length + 1) - 1; const arr = rows[rIdx] = rows[rIdx] || [];
      let ci = 0;
      for (const c of kids(row, 'c')) {
        const ref = at(c, 'r'); if (ref) ci = colIndex(ref);
        const t = at(c, 't'), v = kid(c, 'v'), vt = v ? v.textContent : '';
        let val = '';
        if (t === 's') val = ss[+vt] ?? ''; else if (t === 'inlineStr') val = all(c, 't').map(n => n.textContent).join('');
        else if (t === 'b') val = vt === '1' ? 'TRUE' : 'FALSE'; else if (t === 'str' || t === 'e') val = vt;
        else if (vt !== '') { const stIdx = num(at(c, 's'), 0); val = dateXf[stIdx] ? serialToStr(parseFloat(vt), d1904) : numStr(vt); }
        arr[ci] = val; ci++;
      }
    }
    for (let i = 0; i < rows.length; i++) rows[i] = rows[i] || [];
    // trim trailing empty rows / columns
    while (rows.length && rows[rows.length - 1].every(v => v === '' || v == null)) rows.pop();
    const width = rows.reduce((m, r) => { let k = r.length; while (k > 0 && (r[k - 1] === '' || r[k - 1] == null)) k--; return Math.max(m, k); }, 0);
    const grid = rows.map(r => Array.from({ length: width }, (_, i) => r[i] == null ? '' : r[i]));
    sheets.push({ name: at(s, 'name') || 'Sheet' + (sheets.length + 1), rows: grid });
  }
  if (!sheets.length) throw new Error('No worksheets were found in this file.');
  return { sheets };
}

/* =====================================================================
   Plain text / light Markdown
   ===================================================================== */
async function decodeText(file) {
  const buf = await file.arrayBuffer(), u = new Uint8Array(buf);
  if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf.slice(2));
  if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf.slice(2));
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); } catch (e) { return new TextDecoder('windows-1252').decode(buf); }
}
function mdInline(s, base) {
  const runs = []; const re = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|\[[^\]]+\]\([^)]+\))/g; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) runs.push({ ...base, text: s.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith('**') || t.startsWith('__')) runs.push({ ...base, text: t.slice(2, -2), b: true });
    else if (t[0] === '`') runs.push({ ...base, text: t.slice(1, -1), font: 'Courier New' });
    else if (t[0] === '[') { const mm = /\[([^\]]+)\]\(([^)]+)\)/.exec(t); runs.push({ ...base, text: mm[1], u: true, color: '0563C1', link: mm[2] }); }
    else runs.push({ ...base, text: t.slice(1, -1), i: true });
    last = m.index + t.length;
  }
  if (last < s.length) runs.push({ ...base, text: s.slice(last) });
  return runs.length ? runs : [{ ...base, text: '' }];
}
function readText(text, o) {
  o = o || {};
  const sz = o.size || 11, font = o.font, blocks = [], base = { b: false, i: false, u: false, sz, font };
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (!o.markdown) {
    if (o.keepLines === false) { // reflow: blank-line separated paragraphs
      let buf = [];
      const flush = () => { if (buf.length) { blocks.push({ t: 'p', kind: 'p', runs: [{ ...base, text: buf.join(' ') }], after: 8, rtl: isRtlText(buf.join('')) }); buf = []; } };
      for (const l of lines) { if (!l.trim()) flush(); else buf.push(l.trim()); } flush();
    } else for (const l of lines) blocks.push({ t: 'p', kind: 'p', runs: [{ ...base, text: l.replace(/\t/g, '    ') }], after: 0, line: 1, rtl: isRtlText(l) });
    return { blocks, page: null, warnings: [] };
  }
  let inCode = false, para = [], ordered = 0;
  const flushPara = () => { if (para.length) { const t = para.join(' '); blocks.push({ t: 'p', kind: 'p', runs: mdInline(t, base), after: 8, rtl: isRtlText(t) }); para = []; } };
  for (const l of lines) {
    if (/^```/.test(l)) { flushPara(); inCode = !inCode; continue; }
    if (inCode) { blocks.push({ t: 'p', kind: 'p', runs: [{ ...base, sz: sz - 1, font: 'Courier New', text: l.replace(/\t/g, '    ') }], after: 0, line: 1, left: 12 }); continue; }
    let m;
    if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) { flushPara(); const lv = m[1].length; blocks.push({ t: 'p', kind: 'h' + lv, runs: mdInline(m[2], { ...base, b: true, sz: [0, 24, 19, 15.5, 13, 12, 11][lv] }), before: 10, after: 6, keepNext: true }); }
    else if ((m = /^\s*([-*+])\s+(.*)$/.exec(l))) { flushPara(); blocks.push({ t: 'p', kind: 'p', runs: mdInline(m[2], base), list: { ordered: false, level: Math.floor((l.match(/^\s*/)[0].length) / 2), marker: '•' }, after: 2 }); }
    else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(l))) { flushPara(); blocks.push({ t: 'p', kind: 'p', runs: mdInline(m[2], base), list: { ordered: true, level: Math.floor((l.match(/^\s*/)[0].length) / 3), marker: m[1] + '.' }, after: 2 }); }
    else if ((m = /^>\s?(.*)$/.exec(l))) { flushPara(); blocks.push({ t: 'p', kind: 'p', runs: mdInline(m[1], { ...base, i: true, color: '555555' }), left: 18, after: 6 }); }
    else if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(l)) { flushPara(); blocks.push({ t: 'p', kind: 'p', runs: [{ ...base, text: '———' }], align: 'center', after: 6 }); }
    else if (!l.trim()) flushPara();
    else para.push(l.trim());
  }
  flushPara();
  return { blocks, page: null, warnings: [] };
}

/* ---------- plain-text extraction helpers ---------- */
const docToText = doc => {
  const out = [];
  const para = b => (b.list ? '  '.repeat(b.list.level) + b.list.marker + ' ' : '') + b.runs.map(r => r.text).join('');
  const walk = blocks => blocks.forEach(b => {
    if (b.t === 'p') out.push(para(b));
    else if (b.t === 'table') b.rows.forEach(r => out.push(r.cells.map(c => c.blocks.filter(x => x.t === 'p').map(para).join(' ').replace(/\s+/g, ' ').trim()).join('\t')));
  });
  walk(doc.blocks);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
};
const slidesToText = (pres, o) => pres.slides.map(s => {
  const lines = ['--- Slide ' + s.index + (s.title ? ': ' + s.title : '') + ' ---'];
  for (const sh of s.shapes) {
    if (sh.k === 'table') sh.rows.forEach(r => lines.push(r.cells.map(c => c.paras.map(p => p.runs.map(x => x.text).join('')).join(' ')).join('\t')));
    else for (const p of sh.paras || []) { const t = p.runs.map(r => r.text).join('').replace(/\n/g, ' '); if (t.trim()) lines.push('  '.repeat(p.lvl || 0) + (p.bullet ? p.bullet + ' ' : '') + t); }
  }
  if (o && o.notes && s.notes) lines.push('', 'Notes: ' + s.notes);
  return lines.join('\n');
}).join('\n\n') + '\n';

Object.assign(G, { readDocx, readPptx, readXlsx, readText, decodeText, docToText, slidesToText, isRtlText, mergeRuns, fmtNum, letters, roman });
})();
