/* Grainroom document writers: model -> .docx, PDF pages -> .pptx, rows -> .xlsx / .csv.
   Needs vendor/jszip.min.js (+ vendor/pptxgen.min.js for PowerPoint). Extends window.GRdoc. */
(function () {
'use strict';
const G = window.GRdoc = window.GRdoc || {};
const EMU = 12700;
const esc = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const need = () => { if (!window.JSZip) throw new Error('Could not load the document engine. Check your connection and retry.'); };

/* ---------- image size without decoding ---------- */
function imgSize(data, mime) {
  try {
    const d = data;
    if (mime === 'image/png' && d.length > 24) return { pw: (d[16] << 24 | d[17] << 16 | d[18] << 8 | d[19]) >>> 0, ph: (d[20] << 24 | d[21] << 16 | d[22] << 8 | d[23]) >>> 0 };
    if (mime === 'image/jpeg') {
      let i = 2;
      while (i < d.length) {
        if (d[i] !== 0xFF) { i++; continue; }
        const m = d[i + 1], len = d[i + 2] << 8 | d[i + 3];
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { ph: d[i + 5] << 8 | d[i + 6], pw: d[i + 7] << 8 | d[i + 8] };
        i += 2 + len;
      }
    }
  } catch (e) { /* ignore */ }
  return { pw: 400, ph: 300 };
}

/* =====================================================================
   DOCX
   ===================================================================== */
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const STYLE_OF = { title: 'Title', subtitle: 'Subtitle', h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', h4: 'Heading4', h5: 'Heading5', h6: 'Heading6' };

function stylesXml() {
  const hd = (id, name, sz, before, after) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="${after}"/><w:outlineLvl w:val="${+id.slice(-1) - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
    + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
    + `<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>`
    + `<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>`
    + `<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="200"/></w:pPr><w:rPr><w:sz w:val="52"/></w:rPr></w:style>`
    + `<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:color w:val="595959"/><w:sz w:val="28"/></w:rPr></w:style>`
    + hd('Heading1', 'heading 1', 40, 360, 120) + hd('Heading2', 'heading 2', 32, 280, 100) + hd('Heading3', 'heading 3', 28, 240, 80) + hd('Heading4', 'heading 4', 24, 200, 60) + hd('Heading5', 'heading 5', 22, 180, 60) + hd('Heading6', 'heading 6', 22, 160, 60)
    + `<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>`
    + `</w:styles>`;
}
function numberingXml() {
  const bullets = ['•', '–', '•', '–', '•', '–', '•', '–', '•'], fmts = ['decimal', 'lowerLetter', 'lowerRoman'];
  const lv = (i, fmt, text, bullet) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr>${bullet ? '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:hint="default"/></w:rPr>' : ''}</w:lvl>`;
  let a0 = '', a1 = '';
  for (let i = 0; i < 9; i++) { a0 += lv(i, 'bullet', bullets[i], true); a1 += lv(i, fmts[i % 3], '%' + (i + 1) + (i % 3 === 2 ? ')' : '.'), false); }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${a0}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${a1}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>@@NUMS@@</w:numbering>`;
}

async function writeDocx(doc, o) {
  need(); o = o || {};
  if (G.normalizeDocImages) await G.normalizeDocImages(doc);
  const z = new JSZip(), rels = [], media = [], links = new Map();
  let nextRel = 10, nextImg = 1, nextNum = 2, docPrId = 1;
  const nums = []; // ordered list instances
  const pg = doc.page || { w: 595.28, h: 841.89, mt: 72, mr: 72, mb: 72, ml: 72 };
  const textW = pg.w - pg.ml - pg.mr;
  const rel = (type, target, ext) => { const id = 'rId' + (nextRel++); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${esc(target)}"${ext ? ' TargetMode="External"' : ''}/>`); return id; };

  function runXml(r, rtl) {
    let rpr = '';
    if (r.font && !/^\+/.test(r.font)) rpr += `<w:rFonts w:ascii="${esc(r.font)}" w:hAnsi="${esc(r.font)}" w:cs="${esc(r.font)}"/>`;
    if (r.b) rpr += '<w:b/><w:bCs/>'; if (r.i) rpr += '<w:i/><w:iCs/>'; if (r.strike) rpr += '<w:strike/>';
    if (r.color && !/^0{6}$/.test(r.color)) rpr += `<w:color w:val="${esc(r.color)}"/>`;
    if (r.sz) rpr += `<w:sz w:val="${Math.max(2, Math.round(r.sz * 2))}"/><w:szCs w:val="${Math.max(2, Math.round(r.sz * 2))}"/>`;
    if (r.u) rpr += '<w:u w:val="single"/>';
    if (rtl) rpr += '<w:rtl/>';
    const parts = String(r.text).split(/(\t|\n)/).map(s => s === '\t' ? '<w:tab/>' : s === '\n' ? '<w:br/>' : s ? `<w:t xml:space="preserve">${esc(s)}</w:t>` : '').join('');
    if (!parts) return '';
    const run = `<w:r>${rpr ? '<w:rPr>' + rpr + '</w:rPr>' : ''}${parts}</w:r>`;
    if (r.link && /^(https?:|mailto:)/i.test(r.link)) {
      let id = links.get(r.link); if (!id) { id = rel('hyperlink', r.link, true); links.set(r.link, id); }
      return `<w:hyperlink r:id="${id}" w:history="1">${run}</w:hyperlink>`;
    }
    return run;
  }
  function pXml(b, numId) {
    let ppr = '';
    if (STYLE_OF[b.kind]) ppr += `<w:pStyle w:val="${STYLE_OF[b.kind]}"/>`;
    if (b.keepNext && !STYLE_OF[b.kind]) ppr += '<w:keepNext/>';
    if (b.pbBefore) ppr += '<w:pageBreakBefore/>';
    if (b.list && numId) ppr += `<w:numPr><w:ilvl w:val="${Math.min(8, b.list.level || 0)}"/><w:numId w:val="${numId}"/></w:numPr>`;
    if (b.rtl) ppr += '<w:bidi/>';
    const sp = [];
    if (b.before != null) sp.push(`w:before="${Math.round(b.before * 20)}"`); if (b.after != null) sp.push(`w:after="${Math.round(b.after * 20)}"`);
    if (b.lineExact) sp.push(`w:line="${Math.round(b.lineExact * 20)}" w:lineRule="exact"`); else if (b.line) sp.push(`w:line="${Math.round(b.line * 240)}" w:lineRule="auto"`);
    if (sp.length) ppr += `<w:spacing ${sp.join(' ')}/>`;
    if (!b.list && (b.left != null || b.right != null || b.first != null)) {
      const a = []; if (b.left != null) a.push(`w:left="${Math.round(b.left * 20)}"`); if (b.right != null) a.push(`w:right="${Math.round(b.right * 20)}"`);
      if (b.first != null) a.push(b.first < 0 ? `w:hanging="${Math.round(-b.first * 20)}"` : `w:firstLine="${Math.round(b.first * 20)}"`);
      ppr += `<w:ind ${a.join(' ')}/>`;
    }
    let al = b.align; if (b.rtl) al = al === 'right' ? 'left' : al === 'left' ? 'right' : al;
    if (al && al !== 'left') ppr += `<w:jc w:val="${al === 'justify' ? 'both' : al}"/>`;
    return `<w:p>${ppr ? '<w:pPr>' + ppr + '</w:pPr>' : ''}${b.runs.map(r => runXml(r, b.rtl)).join('')}</w:p>`;
  }
  function imgXml(b, align) {
    const sz = b.pw ? { pw: b.pw, ph: b.ph } : imgSize(b.data, b.mime);
    let w = b.w > 0 ? b.w : sz.pw * 0.75, h = b.h > 0 ? b.h : (b.w > 0 ? b.w * sz.ph / sz.pw : sz.ph * 0.75);
    const k = Math.min(1, textW / w, (pg.h - pg.mt - pg.mb) / h); w *= k; h *= k;
    const ext = b.mime === 'image/jpeg' ? 'jpg' : 'png', name = 'image' + (nextImg++) + '.' + ext;
    media.push({ name, data: b.data });
    const id = rel('image', 'media/' + name), cx = Math.round(w * EMU), cy = Math.round(h * EMU), n = docPrId++;
    return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>${align && align !== 'left' ? `<w:jc w:val="${align}"/>` : ''}</w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }
  function tblXml(t) {
    let cols = t.cols.slice(), tot = cols.reduce((a, c) => a + c, 0);
    if (t.autoCols || !tot) { cols = cols.map(() => textW / cols.length); tot = textW; }
    if (tot > textW) { const k = textW / tot; cols = cols.map(c => c * k); }
    const bd = t.borders ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('') + '</w:tblBorders>' : '';
    let x = `<w:tbl><w:tblPr><w:tblW w:w="${Math.round(cols.reduce((a, c) => a + c, 0) * 20)}" w:type="dxa"/>${bd}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${cols.map(c => `<w:gridCol w:w="${Math.round(c * 20)}"/>`).join('')}</w:tblGrid>`;
    for (const r of t.rows) {
      x += '<w:tr>'; let ci = 0;
      for (const c of r.cells) {
        const span = Math.max(1, c.span || 1), w = cols.slice(ci, ci + span).reduce((a, v) => a + v, 0) || 60; ci += span;
        let inner = c.blocks.map(b => b.t === 'p' ? pXml({ ...b, list: null, pbBefore: false }, 0) : b.t === 'img' ? imgXml(b, b.align) : '').join('');
        if (!inner) inner = '<w:p/>';
        x += `<w:tc><w:tcPr><w:tcW w:w="${Math.round(w * 20)}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${c.vm === 'restart' ? '<w:vMerge w:val="restart"/>' : c.vm === 'cont' ? '<w:vMerge/>' : ''}${c.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${esc(c.fill)}"/>` : ''}</w:tcPr>${inner}</w:tc>`;
      }
      x += '</w:tr>';
    }
    return x + '</w:tbl>';
  }

  let body = '', curNum = 0, lastOrdered = false;
  doc.blocks.forEach((b, i) => {
    if (b.t === 'p') {
      let numId = 0;
      if (b.list) {
        if (b.list.ordered) { if (!lastOrdered) { curNum = nextNum++; nums.push(curNum); } numId = curNum; lastOrdered = true; }
        else { numId = 1; lastOrdered = false; }
      } else lastOrdered = false;
      body += pXml(b, numId);
    } else if (b.t === 'img') { lastOrdered = false; body += imgXml(b, b.align); }
    else if (b.t === 'table') { lastOrdered = false; body += tblXml(b); const nx = doc.blocks[i + 1]; if (!nx || nx.t === 'table') body += '<w:p/>'; }
  });
  if (!body) body = '<w:p/>';
  const sect = `<w:sectPr><w:pgSz w:w="${Math.round(pg.w * 20)}" w:h="${Math.round(pg.h * 20)}"${pg.w > pg.h ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${Math.round(pg.mt * 20)}" w:right="${Math.round(pg.mr * 20)}" w:bottom="${Math.round(pg.mb * 20)}" w:left="${Math.round(pg.ml * 20)}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>`;
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}${sect}</w:body></w:document>`);
  z.file('word/styles.xml', stylesXml());
  z.file('word/numbering.xml', numberingXml().replace('@@NUMS@@', nums.map(n => `<w:num w:numId="${n}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')));
  const baseRels = [`<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`, `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>`];
  z.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${baseRels.join('')}${rels.join('')}</Relationships>`);
  media.forEach(m => z.file('word/media/' + m.name, m.data));
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  z.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(o.title || '')}</dc:title><dc:creator>Grainroom</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`);
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
}

/* =====================================================================
   PPTX (from PDF pages) via PptxGenJS
   ===================================================================== */
async function blobToDataUrlPart(blob) {
  const u8 = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return (blob.type || 'image/jpeg') + ';base64,' + btoa(s);
}
function newPptx(wIn, hIn, title) {
  if (!window.PptxGenJS) throw new Error('Could not load the PowerPoint engine. Check your connection and retry.');
  const p = new window.PptxGenJS(), cl = v => Math.max(1, Math.min(56, v));
  p.defineLayout({ name: 'GRPDF', width: cl(wIn), height: cl(hIn) }); p.layout = 'GRPDF';
  p.author = 'Grainroom'; p.title = title || 'Presentation';
  return p;
}
/** images: [{blob, w, h}] (w,h in pt of the original page). Each page becomes one full-bleed slide. */
async function writePptxImages(images, o) {
  o = o || {};
  const first = images[0], W = first.w / 72, H = first.h / 72, p = newPptx(W, H, o.title);
  const sw = Math.min(56, W), sh = Math.min(56, H);
  for (const im of images) {
    const s = p.addSlide(), k = Math.min(sw / (im.w / 72), sh / (im.h / 72)), w = im.w / 72 * k, h = im.h / 72 * k;
    s.addImage({ data: await blobToDataUrlPart(im.blob), x: (sw - w) / 2, y: (sh - h) / 2, w, h });
    if (o.onPage) o.onPage();
  }
  return p.write({ outputType: 'blob' });
}
/** pages: [{w,h,paras:[{runs,box,list,align,sz,kind}]}] from extractPdf; editable text boxes at the original positions. */
async function writePptxText(pages, o) {
  o = o || {};
  const first = pages[0], W = first.w / 72, H = first.h / 72, p = newPptx(W, H, o.title);
  for (const pg of pages) {
    const s = p.addSlide(), k = W / (pg.w / 72);
    for (const b of pg.paras) {
      if (!b.box) continue;
      const runs = b.runs.map((r, i) => ({ text: (i === 0 && b.list ? b.list.marker + ' ' : '') + r.text, options: { bold: !!r.b, italic: !!r.i, fontSize: Math.max(4, r.sz || b.sz || 12), color: (r.color || '000000'), fontFace: 'Arial' } }));
      if (!runs.length) continue;
      s.addText(runs, { x: b.box.x / 72 * k, y: b.box.y / 72 * k, w: Math.max(0.3, (b.box.w * 1.07 + 4) / 72 * k), h: Math.max(0.2, b.box.h / 72 * k), margin: 0, valign: 'top', align: b.align === 'center' ? 'center' : b.align === 'right' ? 'right' : 'left', wrap: true, fit: 'none', paraSpaceAfter: 0 });
    }
    if (o.onPage) o.onPage();
  }
  return p.write({ outputType: 'blob' });
}

/* =====================================================================
   CSV / XLSX
   ===================================================================== */
function detectDelimiter(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 12); if (!lines.length) return ',';
  let best = ',', score = -1;
  for (const d of [',', ';', '\t', '|']) {
    const counts = lines.map(l => { let n = 0, q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === d && !q) n++; } return n; });
    const min = Math.min(...counts), max = Math.max(...counts);
    const s = min > 0 ? (min === max ? 1000 : 500) + min : max > 0 ? max * 0.1 : 0;
    if (s > score) { score = s; best = d; }
  }
  return best;
}
function parseCsv(text, delim) {
  text = text.replace(/^﻿/, '');
  const rows = []; let row = [], cur = '', q = false, i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i += 2; continue; } q = false; i++; continue; }
      cur += ch; i++; continue;
    }
    if (ch === '"' && cur === '') { q = true; i++; continue; }
    if (ch === delim) { row.push(cur); cur = ''; i++; continue; }
    if (ch === '\r') { i++; continue; }
    if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; i++; continue; }
    cur += ch; i++;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  while (rows.length && rows[rows.length - 1].every(v => v === '')) rows.pop();
  return rows;
}
function toCsv(rows, delim, bom) {
  const q = v => { v = v == null ? '' : String(v); return /["\r\n]/.test(v) || v.includes(delim) || /^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return (bom ? '﻿' : '') + rows.map(r => r.map(q).join(delim)).join('\r\n') + '\r\n';
}
const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const NUM_RE = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
function asNumber(v, o) {
  let s = String(v).trim(); if (!s) return null;
  if (o.decimalComma && /^[-+]?\d+(,\d+)?$/.test(s)) s = s.replace(',', '.');
  if (!NUM_RE.test(s)) return null;
  if (/^[-+]?0\d/.test(s)) return null;           // keep codes like 007 as text
  if (s.replace(/[^\d]/g, '').length > 15) return null; // too long for a double
  const n = parseFloat(s); return isFinite(n) ? n : null;
}
async function writeXlsx(sheets, o) {
  need(); o = o || {};
  const z = new JSZip(), names = [];
  const clean = (n, i) => { let s = String(n || 'Sheet' + (i + 1)).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Sheet' + (i + 1); let k = 2, b = s; while (names.some(x => x.toLowerCase() === s.toLowerCase())) s = b.slice(0, 28) + ' ' + (k++); names.push(s); return s; };
  sheets.forEach((sh, si) => {
    const rows = sh.rows, width = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const widths = Array.from({ length: width }, () => 8);
    let sd = '';
    rows.forEach((r, ri) => {
      let cells = '';
      r.forEach((v, ci) => {
        if (v === '' || v == null) return;
        const ref = colName(ci) + (ri + 1), st = o.header && ri === 0 ? ' s="1"' : '';
        const n = o.numbers !== false && !(o.header && ri === 0) ? asNumber(v, o) : null;
        widths[ci] = Math.max(widths[ci], Math.min(50, String(v).split('\n')[0].length + 2));
        cells += n != null ? `<c r="${ref}"${st}><v>${n}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
      });
      sd += `<row r="${ri + 1}">${cells}</row>`;
    });
    const view = o.header && rows.length > 1 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
    const cols = width ? '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${(w * 1.1).toFixed(1)}" customWidth="1"/>`).join('') + '</cols>' : '';
    z.file('xl/worksheets/sheet' + (si + 1) + '.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${view}${cols}<sheetData>${sd}</sheetData></worksheet>`);
  });
  const sn = sheets.map((sh, i) => clean(sh.name, i));
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sn.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
}


/* slides -> a Word-friendly document (titles, bullets, pictures, tables, optional notes) */
function slidesToDoc(pres, o) {
  o = o || {}; const blocks = [];
  pres.slides.forEach((s, si) => {
    blocks.push({ t: 'p', kind: 'h1', runs: [{ text: s.title || 'Slide ' + s.index, b: true, sz: 20 }], before: 14, after: 6, keepNext: true, pbBefore: !!o.pageBreaks && si > 0 });
    for (const sh of s.shapes) {
      if (sh.k === 'img') {
        if (sh.w > s.w * 0.9 && sh.h > s.h * 0.9) continue; // full-slide background
        const w = Math.min(360, sh.w), h = sh.w ? w * sh.h / sh.w : sh.h;
        blocks.push({ t: 'img', data: sh.data, mime: sh.mime, w, h, align: 'left' });
      } else if (sh.k === 'table') {
        blocks.push({ t: 'table', cols: sh.cols.map(c => c), borders: true, rows: sh.rows.map(r => ({ cells: r.cells.filter(c => !c.hMerge).map(c => ({ span: c.span, fill: c.fill, blocks: c.paras.map(p => ({ t: 'p', kind: 'p', runs: p.runs.map(x => ({ text: x.text, b: x.b, i: x.i, sz: 10 })) })) })) })) });
      } else if (sh.paras && sh.ph !== 'title') {
        for (const p of sh.paras) {
          if (!p.runs.some(r => r.text.trim())) continue;
          const ordered = p.bullet && /^[0-9A-Za-z]+[.)]$/.test(p.bullet);
          blocks.push({ t: 'p', kind: 'p', runs: p.runs.map(r => ({ text: r.text, b: r.b, i: r.i, u: r.u, sz: 11 })), list: p.bullet ? { ordered: !!ordered, level: Math.min(p.lvl || 0, 4), marker: p.bullet } : null, after: 3, rtl: p.rtl, align: p.rtl ? 'right' : undefined });
        }
      }
    }
    if (o.notes && s.notes) blocks.push({ t: 'p', kind: 'p', runs: [{ text: 'Notes: ' + s.notes, i: true, sz: 10, color: '555555' }], after: 6 });
  });
  return { blocks, page: null, warnings: pres.warnings || [] };
}

Object.assign(G, { slidesToDoc, writeDocx, writePptxImages, writePptxText, writeXlsx, parseCsv, toCsv, detectDelimiter });
})();
