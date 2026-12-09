/* Grainroom tools engine. Everything runs locally in the browser: no uploads. */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in (props || {})) {
    if (k === 'class') n.className = props[k];
    else if (k === 'html') n.innerHTML = props[k];
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), props[k]);
    else if (props[k] !== undefined && props[k] !== null) n.setAttribute(k, props[k]);
  }
  for (const c of kids.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
}
const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
const baseName = n => n.replace(/\.[^.]+$/, '');
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

async function loadImage(file) {
  if (window.createImageBitmap && !(file.type === 'image/svg+xml' || /\.svg$/i.test(file.name))) {
    try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { src: b, w: b.width, h: b.height }; } catch (e) { /* fallback */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Cannot read this image')); i.src = url; });
    const nw = img.naturalWidth || 1024, nh = img.naturalHeight || Math.round(nw * 0.75);
    if (!img.naturalWidth) { img.width = nw; img.height = nh; }
    return { src: img, w: nw, h: nh };
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function toBlob(canvas, type, q) {
  return new Promise((res, rej) => canvas.toBlob(b => {
    if (!b) return rej(new Error('Could not encode image'));
    if (type && b.type !== type) return rej(new Error('Your browser cannot save ' + (EXT[type] || type).toUpperCase() + ' files'));
    res(b);
  }, type, q));
}
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/* ---------- ZIP (store only) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function makeZip(files) { // files: [{name, blob}]
  const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
  const d = new Date(), dt = ((d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate()), tm = (d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1);
  const used = new Set();
  for (const f of files) {
    let name = f.name, i = 1; while (used.has(name)) name = baseName(f.name) + '-' + (i++) + (f.name.match(/\.[^.]+$/) || [''])[0]; used.add(name);
    const data = new Uint8Array(await f.blob.arrayBuffer()), nm = enc.encode(name), crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), nm);
    offset += 30 + nm.length + data.length;
  }
  const csize = central.reduce((a, b) => a + b.length, 0);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true); eo.setUint32(12, csize, true); eo.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(eo.buffer)], { type: 'application/zip' });
}

/* ---------- PDF writer (JPEG pages) ---------- */
function buildPdf(pages) { // pages: [{jpeg:Uint8Array, iw, ih, pw, ph, x, y, w, h}]
  const enc = new TextEncoder(), chunks = [], offsets = []; let pos = 0;
  const push = d => { const u = typeof d === 'string' ? enc.encode(d) : d; chunks.push(u); pos += u.length; };
  const obj = (n, body) => { offsets[n] = pos; push(n + ' 0 obj\n'); if (typeof body === 'string') push(body); else body.forEach(push); push('\nendobj\n'); };
  const N = pages.length, f = v => (+v.toFixed(2)).toString();
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Count ' + N + ' /Kids [' + pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>');
  pages.forEach((p, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2;
    obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(p.pw) + ' ' + f(p.ph) + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
    obj(im, ['<< /Type /XObject /Subtype /Image /Width ' + p.iw + ' /Height ' + p.ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n', p.jpeg, '\nendstream']);
    const cs = 'q ' + f(p.w) + ' 0 0 ' + f(p.h) + ' ' + f(p.x) + ' ' + f(p.y) + ' cm /Im0 Do Q';
    obj(ct, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
  });
  const total = 3 + N * 3, xr = pos;
  let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let i = 1; i < total; i++) x += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
  return new Blob(chunks, { type: 'application/pdf' });
}

/* ---------- JPEG EXIF ---------- */
function readExif(u8) {
  const out = { make: '', model: '', date: '', software: '', gps: false, orientation: 1, found: false };
  if (u8[0] !== 0xFF || u8[1] !== 0xD8) return out;
  let i = 2;
  while (i + 4 < u8.length) {
    if (u8[i] !== 0xFF) break;
    const m = u8[i + 1]; if (m === 0xDA || m === 0xD9) break;
    const len = u8[i + 2] << 8 | u8[i + 3];
    if (m === 0xE1 && u8[i + 4] === 0x45 && u8[i + 5] === 0x78 && u8[i + 6] === 0x69 && u8[i + 7] === 0x66) {
      out.found = true;
      try {
        const base = i + 10, dv = new DataView(u8.buffer, u8.byteOffset + base, len - 8), le = dv.getUint16(0) === 0x4949;
        const g16 = o => dv.getUint16(o, le), g32 = o => dv.getUint32(o, le);
        const str = (cnt, vo) => { let s = ''; const st = cnt > 4 ? g32(vo) : vo; for (let k = 0; k < cnt - 1 && st + k < dv.byteLength; k++) s += String.fromCharCode(dv.getUint8(st + k)); return s.trim(); };
        const ifd = g32(4), n = g16(ifd);
        for (let k = 0; k < n; k++) {
          const e = ifd + 2 + k * 12, tag = g16(e), cnt = g32(e + 4);
          if (tag === 0x010F) out.make = str(cnt, e + 8);
          else if (tag === 0x0110) out.model = str(cnt, e + 8);
          else if (tag === 0x0131) out.software = str(cnt, e + 8);
          else if (tag === 0x0132) out.date = str(cnt, e + 8);
          else if (tag === 0x0112) out.orientation = g16(e + 8);
          else if (tag === 0x8825) out.gps = true;
        }
      } catch (e) { /* partial info is fine */ }
    }
    i += 2 + len;
  }
  return out;
}
function stripJpegMeta(u8) { // drops EXIF/XMP (APP1), APP13 (IPTC) and comments; keeps colour profile
  const parts = [u8.subarray(0, 2)]; let i = 2;
  while (i + 4 <= u8.length) {
    if (u8[i] !== 0xFF) break;
    const m = u8[i + 1];
    if (m === 0xDA) { parts.push(u8.subarray(i)); i = u8.length; break; }
    const len = u8[i + 2] << 8 | u8[i + 3], seg = u8.subarray(i, i + 2 + len);
    if (!(m === 0xE1 || m === 0xED || m === 0xFE)) parts.push(seg);
    i += 2 + len;
  }
  return new Blob(parts, { type: 'image/jpeg' });
}

/* ---------- generic UI pieces ---------- */
function dropzone(root, { multiple = true, accept = 'image/*', label = 'Drop images here or click to choose', onFiles, exts, hint }) {
  const input = el('input', { type: 'file', accept, hidden: '' }); if (multiple) input.multiple = true;
  const pdfMode = accept.includes('pdf');
  const dz = el('div', { class: 'drop', tabindex: '0', role: 'button', 'aria-label': 'Choose files' }, el('strong', {}, label), el('span', {}, hint ? hint + ' · processed on your device' : pdfMode ? 'PDF files · processed on your device' : 'JPG, PNG, WebP, GIF, BMP, AVIF, SVG · processed on your device'));
  const go = fl => { const f = [...fl].filter(x => exts ? exts.test(x.name) : pdfMode ? (x.type === 'application/pdf' || /\.pdf$/i.test(x.name)) : (x.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/i.test(x.name))); if (f.length) onFiles(multiple ? f : f.slice(0, 1)); };
  dz.onclick = () => input.click();
  dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
  input.onchange = () => { go(input.files); input.value = ''; };
  ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => go(e.dataTransfer.files));
  window.addEventListener('paste', e => { const fl = [...(e.clipboardData?.files || [])]; if (fl.length) go(fl); });
  root.append(dz, input);
  return dz;
}
function optionsUI(defs, onChange) {
  const box = el('div', { class: 'opts' }), vals = {}, nodes = {};
  const get = () => ({ ...vals });
  defs.forEach(d => {
    vals[d.id] = d.value;
    let inp;
    if (d.type === 'select') inp = el('select', {}, d.choices.map(([v, l]) => el('option', { value: v }, l)));
    else if (d.type === 'checkbox') inp = el('input', { type: 'checkbox' });
    else { inp = el('input', { type: d.type, min: d.min, max: d.max, step: d.step, placeholder: d.placeholder }); }
    if (d.type === 'checkbox') inp.checked = !!d.value; else inp.value = d.value;
    const valEl = el('span', { class: 'val' }, d.type === 'range' ? d.value + (d.suffix || '') : '');
    const upd = () => {
      let v = d.type === 'checkbox' ? inp.checked : inp.value;
      if (d.type === 'range' || d.type === 'number') v = v === '' ? '' : +v;
      vals[d.id] = v; if (d.type === 'range') valEl.textContent = v + (d.suffix || '');
      refresh(); onChange(get(), d.id);
    };
    inp.addEventListener(d.type === 'range' || d.type === 'text' || d.type === 'number' ? 'input' : 'change', upd);
    const wrap = el('div', { class: 'opt' + (d.type === 'checkbox' ? ' chk' : '') },
      d.type === 'checkbox' ? el('label', {}, inp, d.label) : [el('label', {}, d.label, valEl), inp]);
    nodes[d.id] = wrap; box.append(wrap);
  });
  function refresh() { defs.forEach(d => { if (d.when) nodes[d.id].style.display = d.when(vals) ? '' : 'none'; }); }
  refresh();
  return { box, get, set(id, v) { vals[id] = v; const i = nodes[id].querySelector('input,select'); if (i.type === 'checkbox') i.checked = v; else i.value = v; refresh(); } };
}
function privacyNote(root) {
  const L = { fr: ['🔒 100 % privé.', ' Vos fichiers ne quittent jamais cette page : tout est traité par votre navigateur, rien n’est envoyé à un serveur. ', 'Vérifiez-le'], ar: ['🔒 خصوصية 100%.', ' لا تغادر ملفاتك هذه الصفحة: كل شيء يُعالج في متصفحك ولا يُرفع أي شيء إلى خادم. ', 'تحقّق بنفسك'] }[document.documentElement.lang] || ['🔒 100% private.', ' Your files never leave this page: everything is processed by your browser, nothing is uploaded to any server. ', 'Check it yourself'];
  const pf = { fr: '/fr', ar: '/ar' }[document.documentElement.lang] || '';
  root.append(el('p', { class: 'privacy-note' }, el('b', {}, L[0]), L[1], el('a', { href: pf + '/proof' }, L[2] + ' →')));
}

/* ---------- batch framework ---------- */
function batchTool(root, cfg) {
  const state = { items: [], opts: {} };
  const ui = optionsUI(cfg.options || [], () => schedule());
  state.opts = ui.get();
  const list = el('div', { class: 'list' });
  const stat = el('span', { class: 'stat' });
  const dlAll = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download all (ZIP)');
  const clear = el('button', { class: 'btn outline', type: 'button', disabled: '' }, 'Clear');
  const bar = el('div', { class: 'bar' }, dlAll, clear, el('span', { class: 'grow' }), stat);
  dropzone(root, { label: cfg.dropLabel || 'Drop images here or click to choose', multiple: cfg.multiple !== false, onFiles: add });
  if ((cfg.options || []).length) root.append(ui.box);
  if (cfg.extra) root.append(cfg.extra(ui));
  root.append(bar, list); privacyNote(root);

  function add(files) { files.forEach(f => { const it = { file: f, id: 0, row: null }; state.items.push(it); render(it); run(it); }); upd(); }
  function render(it) {
    const th = el('img', { alt: '' }); it.th = th; it.url = URL.createObjectURL(it.file); th.src = it.url;
    it.nm = el('div', { class: 'nm' }, it.file.name); it.meta = el('div', { class: 'meta' }, 'Working…'); it.acts = el('div', { class: 'acts' });
    it.row = el('div', { class: 'row' }, th, el('div', {}, it.nm, it.meta), it.acts); list.append(it.row);
  }
  async function run(it) {
    const id = ++it.id; it.out = null; it.meta.textContent = 'Working…'; it.acts.replaceChildren(); upd();
    try {
      const o = await cfg.process(it.file, ui.get(), it);
      if (id !== it.id) return;
      it.out = o; const a = it.file.size, b = o.blob.size, d = Math.round((b - a) / a * 100);
      it.meta.replaceChildren(fmtBytes(a) + ' → ' + fmtBytes(b) + ' ', el('b', { class: d <= 0 ? 'good' : 'bad' }, (d > 0 ? '+' : '') + d + '%'), o.note ? ' · ' + o.note : '');
      it.nm.textContent = o.name;
      it.acts.replaceChildren(el('button', { class: 'btn sm', type: 'button', onclick: () => download(o.blob, o.name) }, 'Download'));
    } catch (e) { if (id !== it.id) return; it.out = null; it.meta.replaceChildren(el('span', { class: 'err' }, '⚠ ' + (e.message || e))); }
    upd();
  }
  const schedule = debounce(() => state.items.forEach(run), 250);
  function upd() {
    const done = state.items.filter(i => i.out);
    dlAll.disabled = !done.length; clear.disabled = !state.items.length;
    if (done.length) {
      const a = done.reduce((s, i) => s + i.file.size, 0), b = done.reduce((s, i) => s + i.out.blob.size, 0);
      stat.textContent = done.length + ' file' + (done.length > 1 ? 's' : '') + ' · ' + fmtBytes(a) + ' → ' + fmtBytes(b);
    } else stat.textContent = state.items.length ? 'Working…' : '';
    dlAll.textContent = done.length === 1 ? '⬇ Download' : '⬇ Download all (ZIP)';
  }
  dlAll.onclick = async () => {
    const done = state.items.filter(i => i.out);
    if (done.length === 1) return download(done[0].out.blob, done[0].out.name);
    dlAll.disabled = true; try { download(await makeZip(done.map(i => ({ name: i.out.name, blob: i.out.blob }))), 'grainroom-' + (cfg.zipName || 'images') + '.zip'); } finally { dlAll.disabled = false; }
  };
  clear.onclick = () => { state.items.forEach(i => { URL.revokeObjectURL(i.url); i.id++; }); state.items = []; list.replaceChildren(); upd(); };
  return state;
}

async function renderBitmap(im, { w, h, type, q, bg, draw }) {
  const c = makeCanvas(w || im.w, h || im.h), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  if (type === 'image/jpeg') { x.fillStyle = bg || '#ffffff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(im.src, 0, 0, c.width, c.height);
  if (draw) draw(x, c);
  return { blob: await toBlob(c, type, q), canvas: c };
}
const QOPT = { id: 'q', label: 'Quality', type: 'range', min: 40, max: 100, step: 1, value: 85, suffix: '%' };
const BGOPT = { id: 'bg', label: 'Background for transparency', type: 'color', value: '#ffffff' };

/* ---------- tool registry ---------- */
const TOOLS = {};

TOOLS.compress = root => batchTool(root, {
  zipName: 'compressed',
  options: [
    { id: 'fmt', label: 'Output format', type: 'select', value: 'image/webp', choices: [['image/webp', 'WebP (smallest)'], ['image/jpeg', 'JPG (most compatible)']] },
    { ...QOPT, value: 75 },
    { id: 'maxw', label: 'Max width (px, 0 = keep)', type: 'number', min: 0, max: 20000, step: 10, value: 0 },
    { ...BGOPT, when: o => o.fmt === 'image/jpeg' }
  ],
  async process(file, o) {
    const im = await loadImage(file); let w = im.w, h = im.h;
    if (o.maxw > 0 && w > o.maxw) { h = h * o.maxw / w; w = o.maxw; }
    const { blob } = await renderBitmap(im, { w, h, type: o.fmt, q: o.q / 100, bg: o.bg });
    return { blob, name: baseName(file.name) + '-compressed.' + EXT[o.fmt] };
  }
});

function converter(to, from) {
  return root => batchTool(root, {
    zipName: to + '-converted',
    options: [
      { ...QOPT, value: 90, when: () => to !== 'png' },
      { ...BGOPT, when: () => to === 'jpg' }
    ],
    async process(file, o) {
      const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[to];
      const im = await loadImage(file);
      const { blob } = await renderBitmap(im, { type, q: o.q / 100, bg: o.bg });
      return { blob, name: baseName(file.name) + '.' + to };
    }
  });
}
['png-to-jpg', 'jpg-to-png', 'webp-to-jpg', 'webp-to-png', 'jpg-to-webp', 'png-to-webp'].forEach(k => { const [a, b] = k.split('-to-'); TOOLS[k] = converter(b, a); });

TOOLS.resize = root => batchTool(root, {
  zipName: 'resized',
  options: [
    { id: 'mode', label: 'Resize by', type: 'select', value: 'width', choices: [['width', 'Width'], ['height', 'Height'], ['percent', 'Percent'], ['fit', 'Fit inside box'], ['exact', 'Exact size (stretch)']] },
    { id: 'w', label: 'Width (px)', type: 'number', min: 1, max: 20000, value: 1280, when: o => ['width', 'fit', 'exact'].includes(o.mode) },
    { id: 'h', label: 'Height (px)', type: 'number', min: 1, max: 20000, value: 720, when: o => ['height', 'fit', 'exact'].includes(o.mode) },
    { id: 'p', label: 'Scale', type: 'range', min: 5, max: 200, value: 50, suffix: '%', when: o => o.mode === 'percent' },
    { id: 'noup', label: 'Never enlarge', type: 'checkbox', value: true },
    { id: 'fmt', label: 'Format', type: 'select', value: 'keep', choices: [['keep', 'Same as original'], ['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']] },
    { ...QOPT, value: 90, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file); let w = im.w, h = im.h;
    const r = im.w / im.h;
    if (o.mode === 'width') { w = o.w; h = w / r; }
    else if (o.mode === 'height') { h = o.h; w = h * r; }
    else if (o.mode === 'percent') { w = im.w * o.p / 100; h = im.h * o.p / 100; }
    else if (o.mode === 'fit') { const s = Math.min(o.w / im.w, o.h / im.h); w = im.w * s; h = im.h * s; }
    else { w = o.w; h = o.h; }
    if (o.noup && (w > im.w || h > im.h) && o.mode !== 'exact') { w = im.w; h = im.h; }
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let type = o.fmt === 'keep' ? (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/png') : o.fmt;
    // step-down for big reductions keeps quality high
    let cur = im.src, cw = im.w, ch = im.h;
    while (cw / 2 > w && ch / 2 > h) { const c = makeCanvas(cw / 2, ch / 2); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, c.width, c.height); cur = c; cw = c.width; ch = c.height; }
    const { blob } = await renderBitmap({ src: cur, w: cw, h: ch }, { w, h, type, q: o.q / 100 });
    return { blob, name: baseName(file.name) + '-' + w + 'x' + h + '.' + EXT[type], note: w + '×' + h + ' px' };
  }
});

TOOLS.watermark = root => batchTool(root, {
  zipName: 'watermarked',
  options: [
    { id: 'text', label: 'Watermark text', type: 'text', value: '© Your name' },
    { id: 'pos', label: 'Position', type: 'select', value: 'br', choices: [['br', 'Bottom right'], ['bl', 'Bottom left'], ['tr', 'Top right'], ['tl', 'Top left'], ['c', 'Center'], ['tile', 'Tiled (diagonal)']] },
    { id: 'size', label: 'Size', type: 'range', min: 2, max: 20, value: 5, suffix: '%' },
    { id: 'op', label: 'Opacity', type: 'range', min: 5, max: 100, value: 60, suffix: '%' },
    { id: 'col', label: 'Colour', type: 'color', value: '#ffffff' },
    { id: 'shadow', label: 'Soft shadow', type: 'checkbox', value: true },
    { id: 'fmt', label: 'Format', type: 'select', value: 'image/jpeg', choices: [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']] },
    { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file);
    const { blob } = await renderBitmap(im, {
      type: o.fmt, q: o.q / 100,
      draw(x, c) {
        const fs = Math.max(10, Math.round(Math.min(c.width, c.height) * o.size / 100));
        x.font = '600 ' + fs + 'px "DM Sans", system-ui, sans-serif'; x.fillStyle = o.col; x.globalAlpha = o.op / 100; x.textBaseline = 'middle';
        if (o.shadow) { x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs / 6; x.shadowOffsetY = fs / 18; }
        const t = o.text || '', m = x.measureText(t).width, pad = fs * .8;
        if (o.pos === 'tile') {
          x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 6); x.textAlign = 'center';
          const stepX = m + fs * 3, stepY = fs * 3.2, R = Math.hypot(c.width, c.height);
          for (let yy = -R, r = 0; yy < R; yy += stepY, r++) for (let xx = -R + (r % 2) * stepX / 2; xx < R; xx += stepX) x.fillText(t, xx, yy);
          x.restore();
        } else {
          const L = o.pos.includes('l'), R = o.pos.includes('r'), T = o.pos.includes('t'), B = o.pos.includes('b');
          const px = o.pos === 'c' ? (c.width - m) / 2 : L ? pad : c.width - m - pad, py = o.pos === 'c' ? c.height / 2 : T ? pad + fs / 2 : c.height - pad - fs / 2;
          x.textAlign = 'left'; x.fillText(t, px, py);
        }
      }
    });
    return { blob, name: baseName(file.name) + '-watermarked.' + EXT[o.fmt] };
  }
});

TOOLS['remove-exif'] = root => {
  const infoBox = el('div', { class: 'info', style: 'display:none' });
  const t = batchTool(root, {
    zipName: 'clean',
    async process(file, o, it) {
      const isJpg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
      let rep = '';
      if (isJpg) {
        const u8 = new Uint8Array(await file.arrayBuffer()), ex = readExif(u8);
        const bits = []; if (ex.make || ex.model) bits.push('camera: ' + (ex.make + ' ' + ex.model).trim()); if (ex.date) bits.push('taken ' + ex.date); if (ex.gps) bits.push('GPS location'); if (ex.software) bits.push('software: ' + ex.software);
        rep = ex.found ? 'removed ' + (bits.join(', ') || 'metadata') : 'no EXIF found';
        if (ex.orientation > 1) { // keep the picture upright by baking rotation in
          const im = await loadImage(file); const { blob } = await renderBitmap(im, { type: 'image/jpeg', q: .95 });
          return { blob, name: baseName(file.name) + '-clean.jpg', note: rep + ' (re-encoded to keep orientation)' };
        }
        return { blob: stripJpegMeta(u8), name: baseName(file.name) + '-clean.jpg', note: rep + ' · lossless' };
      }
      const im = await loadImage(file), type = file.type === 'image/webp' ? 'image/webp' : 'image/png';
      const { blob } = await renderBitmap(im, { type, q: .95 });
      return { blob, name: baseName(file.name) + '-clean.' + EXT[type], note: 'metadata dropped by re-encoding' };
    }
  });
  return t;
};

TOOLS['image-to-pdf'] = root => {
  const files = [];
  const state = { items: files };
  const ui = optionsUI([
    { id: 'size', label: 'Page size', type: 'select', value: 'a4', choices: [['a4', 'A4'], ['letter', 'US Letter'], ['fit', 'Same as image']] },
    { id: 'margin', label: 'Margin (pt)', type: 'number', min: 0, max: 100, value: 24, when: o => o.size !== 'fit' },
    { id: 'q', label: 'JPEG quality', type: 'range', min: 50, max: 100, value: 90, suffix: '%' }
  ], () => {});
  const list = el('div', { class: 'list' }), stat = el('span', { class: 'stat' });
  const mk = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Create PDF');
  const clear = el('button', { class: 'btn outline', type: 'button', disabled: '' }, 'Clear');
  dropzone(root, { label: 'Drop images here or click to choose (one per page)', onFiles: fs => { fs.forEach(f => files.push(f)); draw(); } });
  root.append(ui.box, el('div', { class: 'bar' }, mk, clear, el('span', { class: 'grow' }), stat), list); privacyNote(root);
  function draw() {
    list.replaceChildren(...files.map((f, i) => {
      const th = el('img', { alt: '', src: URL.createObjectURL(f) });
      const mv = (d) => () => { const j = i + d; if (j < 0 || j >= files.length) return; [files[i], files[j]] = [files[j], files[i]]; draw(); };
      return el('div', { class: 'row' }, th, el('div', {}, el('div', { class: 'nm' }, (i + 1) + '. ' + f.name), el('div', { class: 'meta' }, fmtBytes(f.size))),
        el('div', { class: 'acts' }, el('button', { class: 'btn sm outline', type: 'button', title: 'Move up', onclick: mv(-1) }, '↑'), ' ', el('button', { class: 'btn sm outline', type: 'button', title: 'Move down', onclick: mv(1) }, '↓'), ' ',
          el('button', { class: 'btn sm outline', type: 'button', title: 'Remove', onclick: () => { files.splice(i, 1); draw(); } }, '✕')));
    }));
    mk.disabled = clear.disabled = !files.length; stat.textContent = files.length ? files.length + ' page' + (files.length > 1 ? 's' : '') : '';
  }
  clear.onclick = () => { files.length = 0; draw(); };
  mk.onclick = async () => {
    mk.disabled = true; stat.textContent = 'Building PDF…';
    try {
      const o = ui.get(), pages = [], A = { a4: [595.28, 841.89], letter: [612, 792] };
      for (const f of files) {
        const im = await loadImage(f), { blob } = await renderBitmap(im, { type: 'image/jpeg', q: o.q / 100, bg: '#ffffff' });
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        let pw, ph, x, y, w, h;
        if (o.size === 'fit') { pw = w = im.w * .75; ph = h = im.h * .75; x = y = 0; }
        else {
          [pw, ph] = A[o.size]; if (im.w > im.h) [pw, ph] = [ph, pw];
          const m = Math.min(o.margin, Math.min(pw, ph) / 3), s = Math.min((pw - 2 * m) / im.w, (ph - 2 * m) / im.h);
          w = im.w * s; h = im.h * s; x = (pw - w) / 2; y = (ph - h) / 2;
        }
        pages.push({ jpeg, iw: im.w, ih: im.h, pw, ph, x, y, w, h });
      }
      const pdf = buildPdf(pages); download(pdf, 'grainroom-images.pdf'); stat.textContent = 'PDF ready · ' + fmtBytes(pdf.size);
    } catch (e) { stat.textContent = '⚠ ' + e.message; }
    mk.disabled = false;
  };
  state.build = () => mk.onclick();
  return state;
};

TOOLS.collage = root => {
  const imgs = [];
  const ui = optionsUI([
    { id: 'cols', label: 'Columns', type: 'range', min: 1, max: 6, value: 2 },
    { id: 'ratio', label: 'Cell shape', type: 'select', value: '1', choices: [['1', 'Square 1:1'], ['1.3333', 'Landscape 4:3'], ['0.75', 'Portrait 3:4'], ['1.7778', 'Wide 16:9'], ['auto', 'Original proportions']] },
    { id: 'gap', label: 'Spacing', type: 'range', min: 0, max: 60, value: 12, suffix: 'px' },
    { id: 'rad', label: 'Rounded corners', type: 'range', min: 0, max: 80, value: 0, suffix: 'px' },
    { id: 'bg', label: 'Background', type: 'color', value: '#ffffff' },
    { id: 'width', label: 'Output width', type: 'select', value: '2000', choices: [['1200', '1200 px'], ['2000', '2000 px'], ['3000', '3000 px']] },
    { id: 'fmt', label: 'Format', type: 'select', value: 'image/jpeg', choices: [['image/jpeg', 'JPG'], ['image/png', 'PNG']] }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap' }, cv), stat = el('span', { class: 'stat' });
  const dl = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download collage');
  const clear = el('button', { class: 'btn outline', type: 'button', disabled: '' }, 'Clear');
  dropzone(root, { label: 'Drop 2 or more photos here or click to choose', onFiles: async fs => { for (const f of fs) { try { imgs.push(await loadImage(f)); } catch (e) { stat.textContent = '⚠ ' + e.message; } } draw(); } });
  root.append(ui.box, el('div', { class: 'bar' }, dl, clear, el('span', { class: 'grow' }), stat), wrap); privacyNote(root);
  function draw() {
    dl.disabled = clear.disabled = !imgs.length; wrap.style.display = imgs.length ? '' : 'none';
    if (!imgs.length) { stat.textContent = ''; return; }
    const o = ui.get(), n = imgs.length, cols = Math.min(o.cols, n), rows = Math.ceil(n / cols), W = +o.width, g = o.gap;
    const cw = (W - g * (cols + 1)) / cols;
    const rh = i => o.ratio === 'auto' ? cw / imgs[i].w * imgs[i].h : cw / +o.ratio;
    const rowH = []; for (let r = 0; r < rows; r++) { let m = 0; for (let c = 0; c < cols; c++) { const i = r * cols + c; if (i < n) m = Math.max(m, rh(i)); } rowH.push(m); }
    const H = Math.round(g * (rows + 1) + rowH.reduce((a, b) => a + b, 0));
    cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.fillStyle = o.bg; x.fillRect(0, 0, W, H);
    let y = g;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c; if (i >= n) break; const im = imgs[i], px = g + c * (cw + g), ch = o.ratio === 'auto' ? rh(i) : rowH[r];
        const py = y + (rowH[r] - ch) / 2;
        x.save(); x.beginPath(); if (x.roundRect) x.roundRect(px, py, cw, ch, o.rad); else x.rect(px, py, cw, ch); x.clip();
        const s = Math.max(cw / im.w, ch / im.h), dw = im.w * s, dh = im.h * s; x.drawImage(im.src, px + (cw - dw) / 2, py + (ch - dh) / 2, dw, dh); x.restore();
      }
      y += rowH[r] + g;
    }
    stat.textContent = n + ' photo' + (n > 1 ? 's' : '') + ' · ' + W + '×' + H + ' px';
  }
  dl.onclick = async () => { const o = ui.get(); download(await toBlob(cv, o.fmt, .93), 'grainroom-collage.' + EXT[o.fmt]); };
  clear.onclick = () => { imgs.length = 0; draw(); };
  draw();
};

TOOLS.meme = root => {
  let im = null;
  const ui = optionsUI([
    { id: 'top', label: 'Top text', type: 'text', value: 'WHEN THE EDIT', placeholder: 'Top text' },
    { id: 'bot', label: 'Bottom text', type: 'text', value: 'FINALLY LOOKS RIGHT', placeholder: 'Bottom text' },
    { id: 'size', label: 'Text size', type: 'range', min: 4, max: 20, value: 10, suffix: '%' },
    { id: 'col', label: 'Text colour', type: 'color', value: '#ffffff' },
    { id: 'stroke', label: 'Outline colour', type: 'color', value: '#000000' },
    { id: 'upper', label: 'UPPERCASE', type: 'checkbox', value: true }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap', style: 'display:none' }, cv), stat = el('span', { class: 'stat' });
  const dl = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download meme');
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: async fs => { try { im = await loadImage(fs[0]); draw(); } catch (e) { stat.textContent = '⚠ ' + e.message; } } });
  root.append(ui.box, el('div', { class: 'bar' }, dl, el('span', { class: 'grow' }), stat), wrap); privacyNote(root);
  function wrapLines(x, t, maxW) { const words = t.split(/\s+/).filter(Boolean), lines = []; let cur = ''; for (const w of words) { const test = cur ? cur + ' ' + w : w; if (x.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; } if (cur) lines.push(cur); return lines; }
  function draw() {
    if (!im) return; wrap.style.display = ''; dl.disabled = false;
    const s = Math.min(1, 1400 / im.w); cv.width = Math.round(im.w * s); cv.height = Math.round(im.h * s);
    const o = ui.get(), x = cv.getContext('2d'); x.drawImage(im.src, 0, 0, cv.width, cv.height);
    const fs = Math.round(cv.height * o.size / 100) , maxW = cv.width * .94;
    x.font = '900 ' + fs + 'px Impact, "Arial Black", "DM Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round'; x.lineWidth = Math.max(2, fs / 7); x.fillStyle = o.col; x.strokeStyle = o.stroke;
    const place = (t, fromTop) => {
      t = o.upper ? t.toUpperCase() : t; const lines = wrapLines(x, t, maxW), lh = fs * 1.05, total = lines.length * lh;
      let y = fromTop ? cv.height * .03 : cv.height - total - cv.height * .03;
      lines.forEach(l => { x.strokeText(l, cv.width / 2, y); x.fillText(l, cv.width / 2, y); y += lh; });
    };
    if (o.top) place(o.top, true); if (o.bot) place(o.bot, false);
    stat.textContent = cv.width + '×' + cv.height + ' px';
  }
  dl.onclick = async () => download(await toBlob(cv, 'image/png'), 'grainroom-meme.png');
};

TOOLS['color-picker'] = root => {
  let im = null;
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap', style: 'display:none;cursor:crosshair' }, cv);
  const live = el('div', { class: 'info' }, 'Move over the image and click to pick a colour.');
  const picked = el('div', { class: 'swatches' }), pal = el('div', { class: 'swatches' });
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: async fs => { im = await loadImage(fs[0]); const s = Math.min(1, 1000 / im.w); cv.width = Math.round(im.w * s); cv.height = Math.round(im.h * s); cv.getContext('2d', { willReadFrequently: true }).drawImage(im.src, 0, 0, cv.width, cv.height); wrap.style.display = ''; palette(); } });
  root.append(wrap, live, el('h3', { style: 'margin:16px 0 4px;font-size:1rem' }, 'Picked colours'), picked, el('h3', { style: 'margin:16px 0 4px;font-size:1rem' }, 'Dominant palette'), pal); privacyNote(root);
  const at = e => { const r = cv.getBoundingClientRect(), px = Math.floor((e.clientX - r.left) * cv.width / r.width), py = Math.floor((e.clientY - r.top) * cv.height / r.height); const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(Math.max(0, Math.min(cv.width - 1, px)), Math.max(0, Math.min(cv.height - 1, py)), 1, 1).data; return [d[0], d[1], d[2]]; };
  const fmt = c => { const hx = rgb2hex(...c), hs = rgb2hsl(...c); return { hex: hx.toUpperCase(), rgb: 'rgb(' + c.join(', ') + ')', hsl: 'hsl(' + hs[0] + ', ' + hs[1] + '%, ' + hs[2] + '%)' }; };
  function swatch(c) {
    const f = fmt(c), n = el('div', { class: 'sw', title: 'Click to copy HEX' }, el('i', { style: 'background:' + f.hex }), el('span', {}, el('b', {}, f.hex), f.rgb, el('br'), f.hsl));
    n.onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(f.hex) : Promise.reject()).then(() => { n.querySelector('b').textContent = 'Copied!'; setTimeout(() => n.querySelector('b').textContent = f.hex, 900); }, () => { }); };
    return n;
  }
  cv.addEventListener('mousemove', e => { const f = fmt(at(e)); live.innerHTML = '<b style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;background:' + f.hex + '"></b> <b>' + f.hex + '</b> · ' + f.rgb + ' · ' + f.hsl; });
  cv.addEventListener('click', e => { picked.prepend(swatch(at(e))); });
  function palette() {
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data, bk = new Map();
    for (let i = 0; i < d.length; i += 16) { if (d[i + 3] < 128) continue; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; const b = bk.get(k) || [0, 0, 0, 0]; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bk.set(k, b); }
    const arr = [...bk.values()].sort((a, b) => b[3] - a[3]).map(b => [Math.round(b[0] / b[3]), Math.round(b[1] / b[3]), Math.round(b[2] / b[3])]), out = [];
    for (const c of arr) { if (out.every(o => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > 48)) out.push(c); if (out.length >= 8) break; }
    pal.replaceChildren(...out.map(swatch));
  }
};


/* ---------- file-action framework (many files in, button, files out) ---------- */
function fileTool(root, cfg) {
  const files = [], ui = optionsUI(cfg.options || [], () => { if (cfg.onOptions) cfg.onOptions(ui.get(), files, info); });
  const list = el('div', { class: 'list' }), stat = el('span', { class: 'stat' }), info = el('div', { class: 'info', style: 'display:none' });
  const go = el('button', { class: 'btn', type: 'button', disabled: '' }, cfg.button || 'Download');
  const clear = el('button', { class: 'btn outline', type: 'button', disabled: '' }, 'Clear');
  const multi = cfg.multiple !== false;
  dropzone(root, { multiple: multi, accept: cfg.accept || 'image/*', label: cfg.dropLabel, exts: cfg.exts, hint: cfg.hint, onFiles: async fs => { if (!multi) files.length = 0; fs.forEach(f => files.push(f)); await draw(); } });
  if ((cfg.options || []).length) root.append(ui.box);
  root.append(info, el('div', { class: 'bar' }, go, clear, el('span', { class: 'grow' }), stat), list); privacyNote(root);
  async function draw() {
    list.replaceChildren(...files.map((f, i) => {
      const mv = d => () => { const j = i + d; if (j < 0 || j >= files.length) return; [files[i], files[j]] = [files[j], files[i]]; draw(); };
      const th = (cfg.accept === 'application/pdf' || cfg.exts) ? el('div', { class: 'meta', style: 'width:56px;height:56px;display:grid;place-items:center;background:#000;border-radius:6px;font-size:1.4rem' }, cfg.icon || '📄') : el('img', { alt: '', src: URL.createObjectURL(f) });
      return el('div', { class: 'row' }, th, el('div', {}, el('div', { class: 'nm' }, (multi ? (i + 1) + '. ' : '') + f.name), el('div', { class: 'meta' }, fmtBytes(f.size))),
        el('div', { class: 'acts' }, multi && cfg.reorder ? [el('button', { class: 'btn sm outline', type: 'button', title: 'Move up', onclick: mv(-1) }, '↑'), ' ', el('button', { class: 'btn sm outline', type: 'button', title: 'Move down', onclick: mv(1) }, '↓'), ' '] : null,
          el('button', { class: 'btn sm outline', type: 'button', title: 'Remove', onclick: () => { files.splice(i, 1); draw(); } }, '✕')));
    }));
    go.disabled = clear.disabled = !files.length; stat.textContent = files.length ? files.length + ' file' + (files.length > 1 ? 's' : '') : '';
    if (cfg.onOptions) await cfg.onOptions(ui.get(), files, info);
  }
  clear.onclick = () => { files.length = 0; draw(); };
  go.onclick = async () => {
    go.disabled = true; stat.textContent = 'Working…';
    try {
      const outs = await cfg.run(files.slice(), ui.get(), t => { stat.textContent = t; });
      if (outs.length === 1) download(outs[0].blob, outs[0].name); else download(await makeZip(outs), 'grainroom-' + (cfg.zipName || 'files') + '.zip');
      stat.textContent = '✓ ' + outs.length + ' file' + (outs.length > 1 ? 's' : '') + ' ready' + (outs.note ? ' · ' + outs.note : '');
    } catch (e) { stat.textContent = '⚠ ' + (e.message || e); }
    go.disabled = !files.length;
  };
  return { files, ui, draw };
}
function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return new Promise((res, rej) => { const s = el('script', { src: '/assets/vendor/pdf-lib.min.js' }); s.onload = () => res(window.PDFLib); s.onerror = () => rej(new Error('Could not load the PDF engine. Check your connection and retry.')); document.head.append(s); });
}
function parseRanges(str, n) { // "1-3, 5, 7-" -> [[0,1,2],[4],[6..n-1]]
  const out = [];
  for (const part of String(str).split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/) || part.match(/^(\d+)$/);
    if (!m) throw new Error('Cannot read "' + part + '". Use numbers like 1-3, 5, 8-');
    let a, b;
    if (m.length === 2) a = b = +m[1]; else { a = m[1] === '' ? 1 : +m[1]; b = m[2] === '' ? n : +m[2]; }
    if (a < 1 || b > n || a > b) throw new Error('Pages must be between 1 and ' + n + ' (got "' + part + '")');
    const pg = []; for (let i = a; i <= b; i++) pg.push(i - 1); out.push(pg);
  }
  if (!out.length) throw new Error('Enter at least one page or range');
  return out;
}
const pdfName = f => baseName(f.name);

/* ---------- more image tools ---------- */
const FMTOPT = { id: 'fmt', label: 'Format', type: 'select', value: 'keep', choices: [['keep', 'Same as original'], ['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']] };
const outType = (file, o) => o.fmt === 'keep' ? (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/png') : o.fmt;

TOOLS.rotate = root => batchTool(root, {
  zipName: 'rotated',
  options: [
    { id: 'op', label: 'Action', type: 'select', value: 'cw', choices: [['cw', 'Rotate 90° clockwise'], ['ccw', 'Rotate 90° counter-clockwise'], ['180', 'Rotate 180°'], ['fh', 'Flip horizontally (mirror)'], ['fv', 'Flip vertically']] },
    FMTOPT, { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file), type = outType(file, o), swap = o.op === 'cw' || o.op === 'ccw';
    const c = makeCanvas(swap ? im.h : im.w, swap ? im.w : im.h), x = c.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.translate(c.width / 2, c.height / 2);
    if (o.op === 'cw') x.rotate(Math.PI / 2); else if (o.op === 'ccw') x.rotate(-Math.PI / 2); else if (o.op === '180') x.rotate(Math.PI);
    else if (o.op === 'fh') x.scale(-1, 1); else x.scale(1, -1);
    x.drawImage(im.src, -im.w / 2, -im.h / 2);
    return { blob: await toBlob(c, type, o.q / 100), name: baseName(file.name) + '-' + o.op + '.' + EXT[type] };
  }
});

const CROPS = [['1080x1080', 'Instagram post (1080×1080)'], ['1080x1350', 'Instagram portrait (1080×1350)'], ['1080x1920', 'Story / Reels / TikTok (1080×1920)'], ['1280x720', 'YouTube thumbnail (1280×720)'], ['1200x630', 'Link preview / Facebook post (1200×630)'], ['820x312', 'Facebook cover (820×312)'], ['1500x500', 'X (Twitter) header (1500×500)'], ['1584x396', 'LinkedIn banner (1584×396)'], ['600x600', 'Passport / ID square (600×600)'], ['custom', 'Custom size']];
TOOLS['crop-image'] = root => batchTool(root, {
  zipName: 'cropped',
  options: [
    { id: 'preset', label: 'Crop to', type: 'select', value: '1080x1080', choices: CROPS },
    { id: 'cw', label: 'Width (px)', type: 'number', min: 1, max: 10000, value: 1000, when: o => o.preset === 'custom' },
    { id: 'ch', label: 'Height (px)', type: 'number', min: 1, max: 10000, value: 1000, when: o => o.preset === 'custom' },
    { id: 'fx', label: 'Horizontal focus', type: 'range', min: 0, max: 100, value: 50, suffix: '%' },
    { id: 'fy', label: 'Vertical focus', type: 'range', min: 0, max: 100, value: 50, suffix: '%' },
    { ...FMTOPT, value: 'image/jpeg' }, { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file); let tw, th;
    if (o.preset === 'custom') { tw = o.cw; th = o.ch; } else [tw, th] = o.preset.split('x').map(Number);
    const type = outType(file, o), s = Math.max(tw / im.w, th / im.h), dw = im.w * s, dh = im.h * s;
    const c = makeCanvas(tw, th), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, tw, th); }
    x.drawImage(im.src, -(dw - tw) * o.fx / 100, -(dh - th) * o.fy / 100, dw, dh);
    return { blob: await toBlob(c, type, o.q / 100), name: baseName(file.name) + '-' + tw + 'x' + th + '.' + EXT[type], note: tw + '×' + th + ' px' };
  }
});

TOOLS['photo-filters'] = root => batchTool(root, {
  zipName: 'filtered',
  options: [
    { id: 'look', label: 'Look', type: 'select', value: root.dataset.preset || 'none', choices: [['none', 'None (use sliders)'], ['bw', 'Black & white'], ['sepia', 'Sepia'], ['vintage', 'Vintage'], ['vivid', 'Vivid'], ['fade', 'Faded film'], ['cool', 'Cool'], ['warm', 'Warm']] },
    { id: 'br', label: 'Brightness', type: 'range', min: 50, max: 150, value: 100, suffix: '%' },
    { id: 'co', label: 'Contrast', type: 'range', min: 50, max: 150, value: 100, suffix: '%' },
    { id: 'sa', label: 'Saturation', type: 'range', min: 0, max: 200, value: 100, suffix: '%' },
    { id: 'bl', label: 'Blur', type: 'range', min: 0, max: 10, value: 0, suffix: 'px' },
    FMTOPT, { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file), type = outType(file, o);
    const c = makeCanvas(im.w, im.h), x = c.getContext('2d');
    if (!('filter' in x)) throw new Error('This browser does not support canvas filters. Try Chrome, Edge or Firefox.');
    const L = { none: '', bw: 'grayscale(1) contrast(1.1)', sepia: 'sepia(.9)', vintage: 'sepia(.45) contrast(1.1) saturate(.85) brightness(1.05)', vivid: 'saturate(1.5) contrast(1.12)', fade: 'contrast(.88) brightness(1.08) saturate(.8)', cool: 'saturate(1.1) hue-rotate(-12deg) brightness(1.02)', warm: 'sepia(.25) saturate(1.2) hue-rotate(-8deg)' }[o.look];
    x.filter = (L + ' brightness(' + o.br + '%) contrast(' + o.co + '%) saturate(' + o.sa + '%)' + (o.bl ? ' blur(' + o.bl + 'px)' : '')).trim();
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(im.src, 0, 0);
    return { blob: await toBlob(c, type, o.q / 100), name: baseName(file.name) + '-filtered.' + EXT[type] };
  }
});

/* Compress an image down to a target file size (KB): binary search on quality, then shrink if needed. */
TOOLS['compress-to-size'] = root => batchTool(root, {
  zipName: 'compressed',
  options: [
    { id: 'kb', label: 'Target size (KB)', type: 'number', min: 5, max: 20000, step: 5, value: +root.dataset.preset > 0 ? +root.dataset.preset : 100 },
    { id: 'fmt', label: 'Output format', type: 'select', value: 'image/jpeg', choices: [['image/jpeg', 'JPG (works everywhere)'], ['image/webp', 'WebP (smaller)']] },
    { ...BGOPT, when: o => o.fmt === 'image/jpeg' }
  ],
  async process(file, o) {
    const im = await loadImage(file), target = Math.max(1, o.kb) * 1024;
    let scale = 1, best = null;
    for (let pass = 0; pass < 9 && !best; pass++, scale *= 0.82) {
      const w = Math.max(16, Math.round(im.w * scale)), h = Math.max(16, Math.round(im.h * scale));
      const enc = async q => (await renderBitmap(im, { w, h, type: o.fmt, q, bg: o.bg })).blob;
      const top = await enc(0.95);
      if (top.size <= target) { best = top; break; }
      let lo = 0.05, hi = 0.95;
      for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2, b = await enc(mid); if (b.size <= target) { best = b; lo = mid; } else hi = mid; }
    }
    if (!best) throw new Error('Could not reach ' + o.kb + ' KB. Try a larger target.');
    return { blob: best, name: baseName(file.name) + '-' + o.kb + 'kb.' + EXT[o.fmt] };
  }
});

/* Add text to a photo: any language (Arabic included), wraps long text, optional outline and banner. */
TOOLS['add-text'] = root => batchTool(root, {
  zipName: 'with-text',
  options: [
    { id: 'text', label: 'Your text', type: 'text', value: 'Your text here' },
    { id: 'font', label: 'Font', type: 'select', value: 'sans', choices: [['sans', 'Modern bold'], ['serif', 'Elegant serif'], ['impact', 'Impact (meme style)'], ['hand', 'Handwritten'], ['mono', 'Typewriter']] },
    { id: 'pos', label: 'Position', type: 'select', value: 'b', choices: [['t', 'Top'], ['c', 'Middle'], ['b', 'Bottom']] },
    { id: 'size', label: 'Size', type: 'range', min: 3, max: 30, value: 9, suffix: '%' },
    { id: 'col', label: 'Text colour', type: 'color', value: '#ffffff' },
    { id: 'outline', label: 'Outline', type: 'checkbox', value: true },
    { id: 'ocol', label: 'Outline colour', type: 'color', value: '#000000', when: o => o.outline },
    { id: 'banner', label: 'Dark banner behind the text', type: 'checkbox', value: false },
    { id: 'fmt', label: 'Format', type: 'select', value: 'image/jpeg', choices: [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']] },
    { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file);
    const FONTS = { sans: '700 {s}px "DM Sans", system-ui, sans-serif', serif: '700 {s}px "Playfair Display", Georgia, serif', impact: '400 {s}px Impact, Anton, "Arial Black", sans-serif', hand: '500 {s}px Caveat, "Comic Sans MS", cursive', mono: '500 {s}px "JetBrains Mono", "Courier New", monospace' };
    try { await document.fonts.load(FONTS[o.font].replace('{s}', '32')); } catch (e) { /* fall back to system fonts */ }
    const { blob } = await renderBitmap(im, {
      type: o.fmt, q: o.q / 100,
      draw(x, c) {
        const fs = Math.max(12, Math.round(Math.min(c.width, c.height) * o.size / 100)), maxW = c.width * 0.9;
        x.font = FONTS[o.font].replace('{s}', fs); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        const text = (o.text || '').trim(); if (!text) return;
        x.direction = /[֐-ࣿ]/.test(text) ? 'rtl' : 'ltr';
        const lines = []; let cur = '';
        for (const word of text.split(/\s+/)) { const tryLine = cur ? cur + ' ' + word : word; if (cur && x.measureText(tryLine).width > maxW) { lines.push(cur); cur = word; } else cur = tryLine; }
        if (cur) lines.push(cur);
        const lh = fs * 1.2, blockH = lines.length * lh, m = fs * 0.7;
        const top = o.pos === 't' ? m : o.pos === 'c' ? (c.height - blockH) / 2 : c.height - blockH - m;
        if (o.banner) { x.save(); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, top - fs * 0.35, c.width, blockH + fs * 0.7); x.restore(); }
        lines.forEach((ln, i) => {
          const y = top + lh * i + lh / 2;
          if (o.outline) { x.strokeStyle = o.ocol; x.lineWidth = Math.max(2, fs / 7); x.strokeText(ln, c.width / 2, y); }
          x.fillStyle = o.col; x.fillText(ln, c.width / 2, y);
        });
      }
    });
    return { blob, name: baseName(file.name) + '-text.' + EXT[o.fmt] };
  }
});

function converter2(to, svg) {
  return root => batchTool(root, {
    zipName: to + '-converted',
    options: [{ ...QOPT, value: 92, when: () => to === 'jpg' }, { ...BGOPT, when: () => to === 'jpg' }, ...(svg ? [{ id: 'sw', label: 'Output width (px)', type: 'number', min: 16, max: 8000, value: 1024 }] : [])],
    async process(file, o) {
      const type = to === 'jpg' ? 'image/jpeg' : 'image/png', im = await loadImage(file);
      const w = svg ? o.sw : im.w, h = svg ? Math.round(o.sw * im.h / im.w) : im.h;
      const { blob } = await renderBitmap(im, { w, h, type, q: o.q / 100, bg: o.bg });
      return { blob, name: baseName(file.name) + '.' + to };
    }
  });
}
TOOLS['svg-to-png'] = converter2('png', true);
TOOLS['avif-to-jpg'] = converter2('jpg'); TOOLS['avif-to-png'] = converter2('png');
TOOLS['gif-to-png'] = converter2('png'); TOOLS['gif-to-jpg'] = converter2('jpg');
TOOLS['bmp-to-jpg'] = converter2('jpg'); TOOLS['bmp-to-png'] = converter2('png');

/* ---------- HEIC / HEIF (iPhone photos) ---------- */
function heicConverter(to) {
  return root => batchTool(root, {
    zipName: 'heic-to-' + to,
    dropLabel: 'Drop HEIC photos here or click to choose',
    options: [{ ...QOPT, value: 92, when: () => to === 'jpg' }],
    async process(file, o) {
      await loadScript('/assets/vendor/heic2any.min.js', () => window.heic2any);
      const type = to === 'jpg' ? 'image/jpeg' : 'image/png';
      let out;
      try { out = await window.heic2any({ blob: file, toType: type, quality: o.q / 100 }); }
      catch (e) { throw new Error('This file could not be read as HEIC. It may be damaged or already converted.'); }
      return { blob: Array.isArray(out) ? out[0] : out, name: baseName(file.name) + '.' + to };
    }
  });
}
TOOLS['heic-to-jpg'] = heicConverter('jpg'); TOOLS['heic-to-png'] = heicConverter('png');

function icoFrom(pngs) { // pngs: [{size, bytes}]
  const n = pngs.length, head = new DataView(new ArrayBuffer(6 + n * 16)); head.setUint16(2, 1, true); head.setUint16(4, n, true);
  let off = 6 + n * 16;
  pngs.forEach((p, i) => { const o = 6 + i * 16; head.setUint8(o, p.size >= 256 ? 0 : p.size); head.setUint8(o + 1, p.size >= 256 ? 0 : p.size); head.setUint16(o + 4, 1, true); head.setUint16(o + 6, 32, true); head.setUint32(o + 8, p.bytes.length, true); head.setUint32(o + 12, off, true); off += p.bytes.length; });
  return new Blob([head.buffer, ...pngs.map(p => p.bytes)], { type: 'image/x-icon' });
}
TOOLS.favicon = root => fileTool(root, {
  multiple: false, dropLabel: 'Drop a logo or image here (square works best)', button: '⬇ Download favicon pack (ZIP)', zipName: 'favicon',
  options: [{ id: 'bg', label: 'Background (leave transparent for PNG)', type: 'select', value: 'none', choices: [['none', 'Transparent'], ['white', 'White'], ['black', 'Black']] }, { id: 'pad', label: 'Padding', type: 'range', min: 0, max: 30, value: 0, suffix: '%' }],
  async run(files, o) {
    const im = await loadImage(files[0]), sizes = [16, 32, 48, 180, 192, 512], outs = [], bytes = {};
    for (const sz of sizes) {
      const c = makeCanvas(sz, sz), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      if (o.bg !== 'none') { x.fillStyle = o.bg; x.fillRect(0, 0, sz, sz); }
      const p = sz * o.pad / 100, s = Math.min((sz - 2 * p) / im.w, (sz - 2 * p) / im.h), w = im.w * s, h = im.h * s;
      x.drawImage(im.src, (sz - w) / 2, (sz - h) / 2, w, h);
      const b = await toBlob(c, 'image/png'); bytes[sz] = new Uint8Array(await b.arrayBuffer());
      const nm = sz === 180 ? 'apple-touch-icon.png' : sz >= 192 ? 'android-chrome-' + sz + '.png' : 'favicon-' + sz + '.png'; outs.push({ name: nm, blob: b });
    }
    outs.push({ name: 'favicon.ico', blob: icoFrom([16, 32, 48].map(s => ({ size: s, bytes: bytes[s] }))) });
    outs.push({ name: 'README-add-to-head.txt', blob: new Blob(['<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'], { type: 'text/plain' }) });
    return outs;
  }
});

TOOLS['image-to-base64'] = root => {
  const out = el('textarea', { readonly: '', rows: '8', style: 'width:100%;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px;font:12px monospace;margin-top:10px' });
  const stat = el('span', { class: 'stat' }), kind = el('select', { style: 'background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:8px' }, [['uri', 'Data URI'], ['img', '<img> tag'], ['css', 'CSS background'], ['raw', 'Base64 only']].map(([v, l]) => el('option', { value: v }, l)));
  const copy = el('button', { class: 'btn', type: 'button', disabled: '' }, 'Copy');
  let uri = '';
  const show = () => { if (!uri) return; out.value = { uri, img: '<img src="' + uri + '" alt="">', css: 'background-image: url("' + uri + '");', raw: uri.split(',')[1] }[kind.value]; };
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: fs => { const r = new FileReader(); r.onload = () => { uri = r.result; show(); copy.disabled = false; stat.textContent = fmtBytes(fs[0].size) + ' → ' + fmtBytes(uri.length) + ' of text' + (uri.length > 1048576 ? ' (large: better kept as a file)' : ''); }; r.readAsDataURL(fs[0]); } });
  kind.onchange = show;
  copy.onclick = () => { out.select(); (navigator.clipboard ? navigator.clipboard.writeText(out.value) : Promise.reject()).then(() => { copy.textContent = 'Copied!'; setTimeout(() => copy.textContent = 'Copy', 1000); }, () => document.execCommand('copy')); };
  root.append(el('div', { class: 'bar' }, kind, copy, el('span', { class: 'grow' }), stat), out); privacyNote(root);
};

/* ---------- PDF tools ---------- */
TOOLS['merge-pdf'] = root => fileTool(root, {
  accept: 'application/pdf', reorder: true, dropLabel: 'Drop PDF files here or click to choose', button: '⬇ Merge PDFs',
  async run(files, o, say) {
    if (files.length < 2) throw new Error('Add at least two PDF files');
    const { PDFDocument } = await loadPdfLib(), out = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
      say('Merging ' + (i + 1) + '/' + files.length + '…');
      const src = await PDFDocument.load(await files[i].arrayBuffer(), { ignoreEncryption: true });
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
    }
    return [{ name: 'grainroom-merged.pdf', blob: new Blob([await out.save()], { type: 'application/pdf' }) }];
  }
});
async function pdfInfo(files, info) {
  info.style.display = files.length ? '' : 'none'; if (!files.length) return;
  try { const { PDFDocument } = await loadPdfLib(); const d = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }); info.replaceChildren(el('b', {}, d.getPageCount() + ' pages'), ' in ' + files[0].name); }
  catch (e) { info.textContent = '⚠ Cannot read this PDF (is it password-protected?)'; }
}
TOOLS['split-pdf'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Split / extract', zipName: 'split',
  options: [
    { id: 'ranges', label: 'Pages (e.g. 1-3, 5, 8-)', type: 'text', value: '1' },
    { id: 'mode', label: 'Output', type: 'select', value: 'one', choices: [['one', 'One PDF with these pages'], ['each', 'A separate PDF for each range'], ['all', 'Every page as its own PDF']] }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o) {
    const { PDFDocument } = await loadPdfLib(), src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }), n = src.getPageCount();
    const mk = async idx => { const d = await PDFDocument.create(); (await d.copyPages(src, idx)).forEach(p => d.addPage(p)); return new Blob([await d.save()], { type: 'application/pdf' }); };
    const b = pdfName(files[0]);
    if (o.mode === 'all') return Promise.all(src.getPageIndices().map(async i => ({ name: b + '-page-' + (i + 1) + '.pdf', blob: await mk([i]) })));
    const r = parseRanges(o.ranges, n);
    if (o.mode === 'one') return [{ name: b + '-extract.pdf', blob: await mk(r.flat()) }];
    return Promise.all(r.map(async (pg, i) => ({ name: b + '-part-' + (i + 1) + '.pdf', blob: await mk(pg) })));
  }
});
TOOLS['rotate-pdf'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Rotate PDF',
  options: [
    { id: 'deg', label: 'Rotate', type: 'select', value: '90', choices: [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] },
    { id: 'pages', label: 'Pages (blank = all)', type: 'text', value: '', placeholder: 'e.g. 2-4, 7' }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o) {
    const { PDFDocument, degrees } = await loadPdfLib(), d = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }), n = d.getPageCount();
    const idx = o.pages.trim() ? parseRanges(o.pages, n).flat() : d.getPageIndices();
    idx.forEach(i => { const p = d.getPage(i); p.setRotation(degrees((p.getRotation().angle + +o.deg) % 360)); });
    return [{ name: pdfName(files[0]) + '-rotated.pdf', blob: new Blob([await d.save()], { type: 'application/pdf' }) }];
  }
});


/* ---------- ID photo (passport / CNI / visa) ---------- */
TOOLS['id-photo'] = root => {
  let im = null;
  const SIZES = [['35x45', '35 × 45 mm: passport / ID (EU, UK, Morocco, France, Japan…)'], ['51x51', '51 × 51 mm (2 × 2 in): USA, India'], ['50x70', '50 × 70 mm: Canada'], ['33x48', '33 × 48 mm: China'], ['40x50', '40 × 50 mm'], ['30x40', '30 × 40 mm (3 × 4 cm)'], ['25x35', '25 × 35 mm (small ID)'], ['custom', 'Custom size (mm)']];
  const pre = root.dataset.preset; const startSize = SIZES.some(z => z[0] === pre) ? pre : '35x45';
  const ui = optionsUI([
    { id: 'size', label: 'Photo size', type: 'select', value: startSize, choices: SIZES },
    { id: 'mw', label: 'Width (mm)', type: 'number', min: 10, max: 120, value: 35, when: o => o.size === 'custom' },
    { id: 'mh', label: 'Height (mm)', type: 'number', min: 10, max: 160, value: 45, when: o => o.size === 'custom' },
    { id: 'zoom', label: 'Zoom', type: 'range', min: 100, max: 300, value: 100, suffix: '%' },
    { id: 'fx', label: 'Move left / right', type: 'range', min: 0, max: 100, value: 50, suffix: '%' },
    { id: 'fy', label: 'Move up / down', type: 'range', min: 0, max: 100, value: 40, suffix: '%' },
    { id: 'bg', label: 'Background colour', type: 'color', value: '#ffffff' },
    { id: 'guide', label: 'Show face guide (preview only, not in the download)', type: 'checkbox', value: true }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap', style: 'display:none' }, cv), stat = el('span', { class: 'stat' });
  const b1 = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Single photo');
  const b2 = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '⬇ Print sheet 10×15 cm');
  const b3 = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '⬇ Print sheet A4');
  const b4 = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '⬇ Print sheet 4×6 in');
  dropzone(root, { multiple: false, label: 'Drop a portrait photo here or click to choose', onFiles: async fs => { try { im = await loadImage(fs[0]); draw(); } catch (e) { stat.textContent = '⚠ ' + e.message; } } });
  root.append(ui.box, el('div', { class: 'bar' }, b1, b2, b3, b4, el('span', { class: 'grow' }), stat), wrap,
    el('p', { class: 'info' }, 'Tip: face the camera, even light, neutral expression. Requirements differ by country and document, so always check the rules of the office that issues yours.')); privacyNote(root);
  const mm = o => o.size === 'custom' ? [o.mw, o.mh] : o.size.split('x').map(Number);
  const px = v => Math.round(v / 25.4 * 300);
  function photoCanvas(o) {
    const [w, h] = mm(o).map(px), c = makeCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.fillStyle = o.bg; x.fillRect(0, 0, w, h);
    const s = Math.max(w / im.w, h / im.h) * o.zoom / 100, dw = im.w * s, dh = im.h * s;
    x.drawImage(im.src, -(dw - w) * o.fx / 100, -(dh - h) * o.fy / 100, dw, dh); return c;
  }
  function draw() {
    if (!im) return; const o = ui.get(); const c = photoCanvas(o);
    cv.width = c.width; cv.height = c.height; const gx = cv.getContext('2d'); gx.drawImage(c, 0, 0); cv.style.maxHeight = '420px'; cv.style.width = 'auto';
    if (o.guide) { const W = c.width, H = c.height; gx.save(); gx.lineWidth = Math.max(2, W / 150); gx.strokeStyle = 'rgba(0,200,120,.95)'; gx.setLineDash([W / 30, W / 40]);
      gx.beginPath(); gx.ellipse(W / 2, H * .43, W * .30, H * .33, 0, 0, Math.PI * 2); gx.stroke();
      gx.beginPath(); gx.moveTo(W * .12, H * .38); gx.lineTo(W * .88, H * .38); gx.stroke(); gx.restore(); }
    wrap.style.display = ''; b1.disabled = b2.disabled = b3.disabled = b4.disabled = false;
    const [mw, mh] = mm(o); stat.textContent = mw + '×' + mh + ' mm · ' + c.width + '×' + c.height + ' px @300 dpi';
  }
  function sheet(Wmm, Hmm) {
    const o = ui.get(), ph = photoCanvas(o), W = px(Wmm), H = px(Hmm), gap = px(2), margin = px(5);
    const c = makeCanvas(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    const cols = Math.max(1, Math.floor((W - 2 * margin + gap) / (ph.width + gap))), rows = Math.max(1, Math.floor((H - 2 * margin + gap) / (ph.height + gap)));
    const gw = cols * ph.width + (cols - 1) * gap, gh = rows * ph.height + (rows - 1) * gap, ox = (W - gw) / 2, oy = (H - gh) / 2;
    x.strokeStyle = '#bbb'; x.lineWidth = 1;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const X = ox + k * (ph.width + gap), Y = oy + r * (ph.height + gap); x.drawImage(ph, X, Y); x.strokeRect(X + .5, Y + .5, ph.width - 1, ph.height - 1); }
    return { c, n: cols * rows };
  }
  b1.onclick = async () => download(await toBlob(photoCanvas(ui.get()), 'image/jpeg', .95), 'grainroom-id-photo.jpg');
  b2.onclick = async () => { const { c, n } = sheet(100, 150); stat.textContent = n + ' photos on the sheet'; download(await toBlob(c, 'image/jpeg', .95), 'grainroom-id-sheet-10x15.jpg'); };
  b4.onclick = async () => { const { c, n } = sheet(101.6, 152.4); stat.textContent = n + ' photos on the sheet'; download(await toBlob(c, 'image/jpeg', .95), 'grainroom-id-sheet-4x6in.jpg'); };
  b3.onclick = async () => { const { c, n } = sheet(210, 297); stat.textContent = n + ' photos on the sheet'; download(await toBlob(c, 'image/jpeg', .95), 'grainroom-id-sheet-A4.jpg'); };
};

/* ---------- Blur / pixelate / hide areas ---------- */
TOOLS['blur-image'] = root => {
  let im = null, base = null; const rects = [];
  const ui = optionsUI([
    { id: 'mode', label: 'Effect', type: 'select', value: 'pixel', choices: [['pixel', 'Pixelate'], ['blur', 'Blur'], ['black', 'Black box']] },
    { id: 'str', label: 'Strength', type: 'range', min: 1, max: 100, value: 40, when: o => o.mode !== 'black' }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap', style: 'display:none;cursor:crosshair' }, cv), stat = el('span', { class: 'stat' });
  const undo = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '↶ Undo'), dl = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download');
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: async fs => { try { im = await loadImage(fs[0]); const sc = Math.min(1, 1800 / Math.max(im.w, im.h)); base = makeCanvas(im.w * sc, im.h * sc); base.getContext('2d').drawImage(im.src, 0, 0, base.width, base.height); rects.length = 0; cv.width = base.width; cv.height = base.height; wrap.style.display = ''; draw(); } catch (e) { stat.textContent = '⚠ ' + e.message; } } });
  root.append(ui.box, el('div', { class: 'bar' }, undo, dl, el('span', { class: 'grow' }), stat), el('p', { class: 'info' }, 'Click and drag on the image to cover faces, plates, text or other private details. Each box uses the effect selected when you draw it.'), wrap); privacyNote(root);
  function effect(x, r) {
    const { x: rx, y: ry, w, h, mode, str } = r; if (w < 2 || h < 2) return;
    x.save(); x.beginPath(); x.rect(rx, ry, w, h); x.clip();
    if (mode === 'black') { x.fillStyle = '#000'; x.fillRect(rx, ry, w, h); }
    else if (mode === 'blur' && 'filter' in x) { x.filter = 'blur(' + Math.max(2, str / 3 * (cv.width / 1000 + .5)) + 'px)'; x.drawImage(base, 0, 0); x.filter = 'none'; }
    else { const bs = Math.max(4, Math.round(str / 4 * (cv.width / 1000 + .5))), t = makeCanvas(Math.ceil(w / bs), Math.ceil(h / bs)), tx = t.getContext('2d'); tx.imageSmoothingEnabled = true; tx.drawImage(base, rx, ry, w, h, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width, t.height, rx, ry, t.width * bs, t.height * bs); }
    x.restore();
  }
  let cur = null;
  function draw() {
    if (!base) return; const x = cv.getContext('2d'); x.drawImage(base, 0, 0);
    rects.concat(cur ? [cur] : []).forEach(r => effect(x, r));
    if (cur) { x.strokeStyle = '#ff6b3d'; x.lineWidth = Math.max(1, cv.width / 600); x.setLineDash([6, 4]); x.strokeRect(cur.x, cur.y, cur.w, cur.h); x.setLineDash([]); }
    undo.disabled = !rects.length; dl.disabled = false; stat.textContent = rects.length + ' area' + (rects.length === 1 ? '' : 's');
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  let start = null;
  cv.addEventListener('pointerdown', e => { if (!base) return; start = pt(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!start) return; const [x, y] = pt(e), o = ui.get(); cur = { x: Math.min(start[0], x), y: Math.min(start[1], y), w: Math.abs(x - start[0]), h: Math.abs(y - start[1]), mode: o.mode, str: o.str }; draw(); });
  const end = () => { if (!start) return; start = null; if (cur && cur.w > 4 && cur.h > 4) rects.push(cur); cur = null; draw(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  undo.onclick = () => { rects.pop(); draw(); };
  dl.onclick = async () => { cur = null; draw(); download(await toBlob(cv, 'image/png'), 'grainroom-blurred.png'); };
};

/* ---------- QR code ---------- */
function loadQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise((res, rej) => { const s = el('script', { src: '/assets/vendor/qrcode.js' }); s.onload = () => { window.qrcode.stringToBytes = t => Array.from(new TextEncoder().encode(t)); res(window.qrcode); }; s.onerror = () => rej(new Error('Could not load the QR engine')); document.head.append(s); });
}
TOOLS['qr-code'] = root => {
  const ta = el('textarea', { rows: '3', placeholder: 'https://example.com or any text, Wi-Fi, phone number…', style: 'width:100%;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;margin-bottom:6px' });
  ta.value = 'https://grainroomapp.vercel.app/';
  const ui = optionsUI([
    { id: 'ec', label: 'Error correction', type: 'select', value: 'M', choices: [['L', 'Low (smallest)'], ['M', 'Medium'], ['Q', 'Quartile'], ['H', 'High (best if printed or damaged)']] },
    { id: 'size', label: 'Size (px)', type: 'select', value: '1024', choices: [['512', '512'], ['1024', '1024'], ['2048', '2048']] },
    { id: 'margin', label: 'Quiet margin (modules)', type: 'range', min: 0, max: 8, value: 4 },
    { id: 'fg', label: 'Foreground', type: 'color', value: '#000000' },
    { id: 'bg', label: 'Background', type: 'color', value: '#ffffff' }
  ], () => draw());
  const cv = makeCanvas(256, 256), wrap = el('div', { class: 'canvas-wrap' }, cv), stat = el('span', { class: 'stat' });
  const png = el('button', { class: 'btn', type: 'button' }, '⬇ PNG'), svg = el('button', { class: 'btn outline', type: 'button' }, '⬇ SVG');
  root.append(ta, ui.box, el('div', { class: 'bar' }, png, svg, el('span', { class: 'grow' }), stat), wrap, el('p', { class: 'info' }, 'Keep good contrast (dark on light) so phones can scan it. Test the code with your phone before printing.')); privacyNote(root);
  let model = null, mods = 0;
  async function build() {
    const o = ui.get(), q = (await loadQr())(0, o.ec); q.addData(ta.value || ' ', 'Byte'); q.make(); model = q; mods = q.getModuleCount(); return o;
  }
  async function draw() {
    try {
      const o = await build(), size = +o.size, m = o.margin, total = mods + 2 * m, cell = size / total;
      cv.width = cv.height = size; cv.style.width = 'min(100%,360px)'; cv.style.height = 'auto';
      const x = cv.getContext('2d'); x.fillStyle = o.bg; x.fillRect(0, 0, size, size); x.fillStyle = o.fg;
      for (let r = 0; r < mods; r++) for (let c = 0; c < mods; c++) if (model.isDark(r, c)) x.fillRect(Math.floor((c + m) * cell), Math.floor((r + m) * cell), Math.ceil(cell), Math.ceil(cell));
      stat.textContent = mods + '×' + mods + ' modules'; png.disabled = svg.disabled = false;
    } catch (e) { const msg = String((e && e.message) || e); stat.textContent = '⚠ ' + (/overflow/i.test(msg) ? 'Text is too long for a QR code' : msg); png.disabled = svg.disabled = true; }
  }
  ta.addEventListener('input', debounce(draw, 150));
  png.onclick = async () => download(await toBlob(cv, 'image/png'), 'grainroom-qr.png');
  svg.onclick = () => {
    const o = ui.get(), m = o.margin, t = mods + 2 * m; let d = '';
    for (let r = 0; r < mods; r++) for (let c = 0; c < mods; c++) if (model.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
    download(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + o.bg + '"/><path d="' + d + '" fill="' + o.fg + '"/></svg>'], { type: 'image/svg+xml' }), 'grainroom-qr.svg');
  };
  draw();
};

/* ---------- Screenshot frame / mockup ---------- */
const GRADS = { sunset: ['#ff9966', '#ff5e62'], ocean: ['#2193b0', '#6dd5ed'], grape: ['#7f5af0', '#c084fc'], forest: ['#134e5e', '#71b280'], night: ['#0f2027', '#2c5364'], peach: ['#ffecd2', '#fcb69f'], white: ['#ffffff', '#ffffff'], dark: ['#16130f', '#16130f'] };
TOOLS['screenshot-frame'] = root => {
  let im = null;
  const ui = optionsUI([
    { id: 'frame', label: 'Frame', type: 'select', value: 'browser', choices: [['browser', 'Browser window'], ['browserdark', 'Browser window (dark)'], ['plain', 'Rounded card only']] },
    { id: 'bgk', label: 'Background', type: 'select', value: 'sunset', choices: [['sunset', 'Sunset'], ['ocean', 'Ocean'], ['grape', 'Grape'], ['forest', 'Forest'], ['night', 'Night'], ['peach', 'Peach'], ['white', 'White'], ['dark', 'Dark'], ['none', 'Transparent']] },
    { id: 'pad', label: 'Padding', type: 'range', min: 0, max: 20, value: 8, suffix: '%' },
    { id: 'rad', label: 'Corner radius', type: 'range', min: 0, max: 40, value: 14, suffix: 'px' },
    { id: 'shadow', label: 'Shadow', type: 'checkbox', value: true },
    { id: 'url', label: 'Address bar text', type: 'text', value: 'grainroomapp.vercel.app', when: o => o.frame !== 'plain' }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap', style: 'display:none' }, cv), stat = el('span', { class: 'stat' }), dl = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download PNG');
  dropzone(root, { multiple: false, label: 'Drop a screenshot here or click to choose', onFiles: async fs => { try { im = await loadImage(fs[0]); draw(); } catch (e) { stat.textContent = '⚠ ' + e.message; } } });
  root.append(ui.box, el('div', { class: 'bar' }, dl, el('span', { class: 'grow' }), stat), wrap); privacyNote(root);
  function draw() {
    if (!im) return; const o = ui.get(), sc = Math.min(1, 2000 / im.w), iw = Math.round(im.w * sc), ih = Math.round(im.h * sc), u = Math.max(1, iw / 900);
    const bar = o.frame === 'plain' ? 0 : Math.round(40 * u), pad = Math.round(Math.max(iw, ih) * o.pad / 100), r = o.rad * u;
    const W = iw + 2 * pad, H = ih + bar + 2 * pad; cv.width = W; cv.height = H; cv.style.width = 'auto'; cv.style.maxWidth = '100%';
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    if (o.bgk !== 'none') { const g = GRADS[o.bgk], gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
    const cx = pad, cy = pad, cw = iw, ch = ih + bar, rr = (a, b, c2, d, rad) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, c2, d, rad); else x.rect(a, b, c2, d); };
    if (o.shadow) { x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * u; x.shadowOffsetY = 18 * u; x.fillStyle = '#000'; rr(cx, cy, cw, ch, r); x.fill(); x.restore(); }
    x.save(); rr(cx, cy, cw, ch, r); x.clip();
    const dark = o.frame === 'browserdark';
    if (bar) {
      x.fillStyle = dark ? '#2b2b2f' : '#ececec'; x.fillRect(cx, cy, cw, bar);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(cx + 22 * u + i * 20 * u, cy + bar / 2, 6 * u, 0, 7); x.fill(); });
      const pw = Math.min(cw * .55, 520 * u), ph = 24 * u, px = cx + (cw - pw) / 2, py = cy + (bar - ph) / 2;
      x.fillStyle = dark ? '#1c1c1f' : '#fff'; rr(px, py, pw, ph, ph / 2); x.fill();
      x.fillStyle = dark ? '#b5b5bb' : '#6b6b6b'; x.font = '500 ' + 13 * u + 'px "DM Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.url || '', px + pw / 2, py + ph / 2 + 1);
    }
    x.drawImage(im.src, cx, cy + bar, iw, ih); x.restore();
    wrap.style.display = ''; dl.disabled = false; stat.textContent = W + '×' + H + ' px';
  }
  dl.onclick = async () => download(await toBlob(cv, 'image/png'), 'grainroom-screenshot.png');
};


/* ---------- batch 3: simple everyday tools ---------- */
TOOLS['circle-crop'] = root => batchTool(root, {
  zipName: 'cropped',
  options: [
    { id: 'shape', label: 'Shape', type: 'select', value: 'circle', choices: [['circle', 'Circle'], ['rounded', 'Rounded square'], ['square', 'Square']] },
    { id: 'size', label: 'Size (px)', type: 'select', value: '512', choices: [['256', '256'], ['512', '512'], ['1024', '1024']] },
    { id: 'rad', label: 'Corner radius', type: 'range', min: 5, max: 45, value: 22, suffix: '%', when: o => o.shape === 'rounded' },
    { id: 'fx', label: 'Move left / right', type: 'range', min: 0, max: 100, value: 50, suffix: '%' },
    { id: 'fy', label: 'Move up / down', type: 'range', min: 0, max: 100, value: 50, suffix: '%' },
    { id: 'bw', label: 'Border (px)', type: 'range', min: 0, max: 40, value: 0 },
    { id: 'bc', label: 'Border colour', type: 'color', value: '#ffffff', when: o => o.bw > 0 }
  ],
  async process(file, o) {
    const im = await loadImage(file), S = +o.size, c = makeCanvas(S, S), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    const path = (inset) => { x.beginPath(); const r = o.shape === 'circle' ? (S / 2 - inset) : o.shape === 'rounded' ? (S * o.rad / 100) : 0; if (o.shape === 'circle') x.arc(S / 2, S / 2, S / 2 - inset, 0, Math.PI * 2); else if (x.roundRect) x.roundRect(inset, inset, S - 2 * inset, S - 2 * inset, Math.max(0, r - inset)); else x.rect(inset, inset, S - 2 * inset, S - 2 * inset); };
    const bw = o.bw; path(0); x.clip();
    const s = Math.max(S / im.w, S / im.h), dw = im.w * s, dh = im.h * s; x.drawImage(im.src, -(dw - S) * o.fx / 100, -(dh - S) * o.fy / 100, dw, dh);
    if (bw > 0) { x.lineWidth = bw * 2; x.strokeStyle = o.bc; path(0); x.stroke(); }
    return { blob: await toBlob(c, 'image/png'), name: baseName(file.name) + '-' + o.shape + '.png', note: S + '×' + S + ' · transparent' };
  }
});

TOOLS['add-border'] = root => batchTool(root, {
  zipName: 'bordered',
  options: [
    { id: 'w', label: 'Border width', type: 'range', min: 1, max: 20, value: 5, suffix: '%' },
    { id: 'col', label: 'Colour', type: 'color', value: '#ffffff' },
    { id: 'inner', label: 'Inner line', type: 'checkbox', value: false },
    FMTOPT, { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file), type = outType(file, o), b = Math.round(Math.max(im.w, im.h) * o.w / 100);
    const c = makeCanvas(im.w + 2 * b, im.h + 2 * b), x = c.getContext('2d'); x.fillStyle = o.col; x.fillRect(0, 0, c.width, c.height); x.drawImage(im.src, b, b);
    if (o.inner) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = Math.max(1, b / 25); x.strokeRect(b / 2, b / 2, c.width - b, c.height - b); }
    return { blob: await toBlob(c, type, o.q / 100), name: baseName(file.name) + '-border.' + EXT[type], note: c.width + '×' + c.height + ' px' };
  }
});

TOOLS['pixel-art'] = root => batchTool(root, {
  zipName: 'pixel-art',
  options: [
    { id: 'block', label: 'Pixel size', type: 'range', min: 2, max: 64, value: 12 },
    { id: 'lv', label: 'Colours per channel (32 = off)', type: 'range', min: 2, max: 32, value: 6 }
  ],
  async process(file, o) {
    const im = await loadImage(file), bs = o.block, w = Math.max(1, Math.round(im.w / bs)), h = Math.max(1, Math.round(im.h / bs));
    const t = makeCanvas(w, h), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im.src, 0, 0, w, h);
    if (o.lv < 32) { const d = x.getImageData(0, 0, w, h), st = 255 / (o.lv - 1); for (let i = 0; i < d.data.length; i += 4) for (let k = 0; k < 3; k++) d.data[i + k] = Math.round(Math.round(d.data[i + k] / st) * st); x.putImageData(d, 0, 0); }
    const c = makeCanvas(w * bs, h * bs), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(t, 0, 0, c.width, c.height);
    return { blob: await toBlob(c, 'image/png'), name: baseName(file.name) + '-pixel.png', note: w + '×' + h + ' blocks' };
  }
});

TOOLS['split-image'] = root => fileTool(root, {
  multiple: false, dropLabel: 'Drop an image to split into a grid', button: '⬇ Split into tiles (ZIP)', zipName: 'tiles',
  options: [
    { id: 'preset', label: 'Preset', type: 'select', value: '3x3', choices: [['3x3', 'Instagram grid 3 × 3'], ['3x1', 'Carousel 3 × 1'], ['2x1', 'Carousel 2 × 1'], ['2x2', '2 × 2'], ['custom', 'Custom']] },
    { id: 'cols', label: 'Columns', type: 'number', min: 1, max: 20, value: 3, when: o => o.preset === 'custom' },
    { id: 'rows', label: 'Rows', type: 'number', min: 1, max: 20, value: 3, when: o => o.preset === 'custom' },
    { id: 'fmt', label: 'Format', type: 'select', value: 'image/jpeg', choices: [['image/jpeg', 'JPG'], ['image/png', 'PNG']] }
  ],
  async run(files, o) {
    const im = await loadImage(files[0]); const [cols, rows] = o.preset === 'custom' ? [o.cols, o.rows] : o.preset.split('x').map(Number);
    const tw = Math.floor(im.w / cols), th = Math.floor(im.h / rows), outs = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cv = makeCanvas(tw, th); cv.getContext('2d').drawImage(im.src, c * tw, r * th, tw, th, 0, 0, tw, th);
      outs.push({ name: baseName(files[0].name) + '-' + (r * cols + c + 1) + '.' + EXT[o.fmt], blob: await toBlob(cv, o.fmt, .95) });
    }
    return outs;
  }
});

function loadScript(src, test) { if (test()) return Promise.resolve(); return new Promise((res, rej) => { const s = el('script', { src }); s.onload = () => res(); s.onerror = () => rej(new Error('Could not load a required component. Check your connection and retry.')); document.head.append(s); }); }

TOOLS['gif-maker'] = root => fileTool(root, {
  accept: 'image/*', reorder: true, dropLabel: 'Drop 2 or more images (each one becomes a frame)', button: '⬇ Create GIF',
  options: [
    { id: 'delay', label: 'Time per frame', type: 'range', min: 50, max: 2000, step: 50, value: 500, suffix: ' ms' },
    { id: 'w', label: 'Width (px)', type: 'select', value: '480', choices: [['320', '320'], ['480', '480'], ['640', '640'], ['800', '800']] },
    { id: 'fit', label: 'Fit', type: 'select', value: 'contain', choices: [['contain', 'Whole image (with bars)'], ['cover', 'Fill frame (crop)']] },
    { id: 'bg', label: 'Bar colour', type: 'color', value: '#000000', when: o => o.fit === 'contain' },
    { id: 'loop', label: 'Loop forever', type: 'checkbox', value: true }
  ],
  async run(files, o, say) {
    if (files.length < 2) throw new Error('Add at least two images');
    await loadScript('/assets/vendor/gifenc.js', () => window.gifenc); const { GIFEncoder, quantize, applyPalette } = window.gifenc;
    const first = await loadImage(files[0]), W = +o.w, H = Math.max(2, Math.round(W * first.h / first.w)), gif = GIFEncoder();
    for (let i = 0; i < files.length; i++) {
      say('Frame ' + (i + 1) + '/' + files.length + '…');
      const im = i ? await loadImage(files[i]) : first, c = makeCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
      x.fillStyle = o.bg; x.fillRect(0, 0, W, H);
      const s = (o.fit === 'cover' ? Math.max : Math.min)(W / im.w, H / im.h), dw = im.w * s, dh = im.h * s; x.drawImage(im.src, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const d = x.getImageData(0, 0, W, H).data, pal = quantize(d, 256);
      gif.writeFrame(applyPalette(d, pal), W, H, { palette: pal, delay: o.delay, repeat: o.loop ? 0 : -1 });
      await new Promise(r => setTimeout(r, 0));
    }
    gif.finish(); return [{ name: 'grainroom-animation.gif', blob: new Blob([gif.bytes()], { type: 'image/gif' }) }];
  }
});

TOOLS['gradient-generator'] = root => {
  const ui = optionsUI([
    { id: 'type', label: 'Type', type: 'select', value: 'linear', choices: [['linear', 'Linear'], ['radial', 'Radial'], ['conic', 'Conic']] },
    { id: 'ang', label: 'Angle', type: 'range', min: 0, max: 360, value: 135, suffix: '°', when: o => o.type !== 'radial' },
    { id: 'c1', label: 'Colour 1', type: 'color', value: '#ff6b3d' }, { id: 'c2', label: 'Colour 2', type: 'color', value: '#7f5af0' },
    { id: 'three', label: 'Add a third colour', type: 'checkbox', value: false }, { id: 'c3', label: 'Colour 3', type: 'color', value: '#ffb84d', when: o => o.three },
    { id: 'w', label: 'PNG width', type: 'number', min: 16, max: 8000, value: 1920 }, { id: 'h', label: 'PNG height', type: 'number', min: 16, max: 8000, value: 1080 }
  ], () => draw());
  const prev = el('div', { style: 'height:220px;border-radius:12px;border:1px solid var(--line);margin-top:8px' });
  const css = el('textarea', { readonly: '', rows: '3', style: 'width:100%;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px;font:13px monospace;margin-top:10px' });
  const copy = el('button', { class: 'btn', type: 'button' }, 'Copy CSS'), png = el('button', { class: 'btn outline', type: 'button' }, '⬇ PNG');
  root.append(ui.box, prev, css, el('div', { class: 'bar' }, copy, png)); privacyNote(root);
  const stops = o => o.three ? [o.c1, o.c2, o.c3] : [o.c1, o.c2];
  const cssText = o => { const st = stops(o).join(', '); return 'background: ' + (o.type === 'linear' ? 'linear-gradient(' + o.ang + 'deg, ' + st + ')' : o.type === 'radial' ? 'radial-gradient(circle, ' + st + ')' : 'conic-gradient(from ' + o.ang + 'deg, ' + st + ')') + ';'; };
  function draw() { const o = ui.get(), t = cssText(o); prev.style.cssText += ';' + t; prev.style.background = t.replace('background: ', '').replace(/;$/, ''); css.value = t; }
  copy.onclick = () => { css.select(); (navigator.clipboard ? navigator.clipboard.writeText(css.value) : Promise.reject()).then(() => { copy.textContent = 'Copied!'; setTimeout(() => copy.textContent = 'Copy CSS', 1000); }, () => document.execCommand('copy')); };
  png.onclick = async () => {
    const o = ui.get(), W = o.w, H = o.h, c = makeCanvas(W, H), x = c.getContext('2d'), st = stops(o); let g;
    if (o.type === 'linear') { const a = (o.ang - 90) * Math.PI / 180, L = Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a)), dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2; g = x.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy); }
    else if (o.type === 'radial') g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
    else if (x.createConicGradient) g = x.createConicGradient((o.ang - 90) * Math.PI / 180, W / 2, H / 2); else g = x.createLinearGradient(0, 0, W, H);
    st.forEach((col, i) => g.addColorStop(i / (st.length - 1), col)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    download(await toBlob(c, 'image/png'), 'grainroom-gradient.png');
  };
  draw();
};

TOOLS['placeholder-image'] = root => {
  const ui = optionsUI([
    { id: 'w', label: 'Width (px)', type: 'number', min: 16, max: 6000, value: 800 }, { id: 'h', label: 'Height (px)', type: 'number', min: 16, max: 6000, value: 600 },
    { id: 'bg', label: 'Background', type: 'color', value: '#2e2b26' }, { id: 'fg', label: 'Text colour', type: 'color', value: '#f2efe8' },
    { id: 'txt', label: 'Text (blank = size)', type: 'text', value: '', placeholder: '800 × 600' },
    { id: 'fmt', label: 'Format', type: 'select', value: 'image/png', choices: [['image/png', 'PNG'], ['image/jpeg', 'JPG'], ['image/webp', 'WebP']] }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap' }, cv), dl = el('button', { class: 'btn', type: 'button' }, '⬇ Download');
  root.append(ui.box, el('div', { class: 'bar' }, dl), wrap); privacyNote(root);
  function draw() {
    const o = ui.get(), W = Math.max(16, o.w || 16), H = Math.max(16, o.h || 16); cv.width = W; cv.height = H; cv.style.width = 'auto'; cv.style.maxWidth = '100%'; cv.style.maxHeight = '360px';
    const x = cv.getContext('2d'); x.fillStyle = o.bg; x.fillRect(0, 0, W, H); x.strokeStyle = o.fg; x.globalAlpha = .25; x.lineWidth = Math.max(1, W / 400); x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.stroke(); x.globalAlpha = 1;
    const t = o.txt || (W + ' × ' + H), fs = Math.max(10, Math.min(H / 4, W / (t.length * .62 + 1))); x.fillStyle = o.fg; x.font = '700 ' + fs + 'px "DM Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H / 2);
  }
  dl.onclick = async () => { const o = ui.get(); download(await toBlob(cv, o.fmt, .92), 'placeholder-' + cv.width + 'x' + cv.height + '.' + EXT[o.fmt]); };
  draw();
};

/* ---------- more PDF tools ---------- */
TOOLS['pdf-to-jpg'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Convert pages to images', zipName: 'pdf-pages',
  options: [
    { id: 'scale', label: 'Quality', type: 'select', value: '2', choices: [['1', 'Screen (72 dpi)'], ['1.5', 'Good (108 dpi)'], ['2', 'High (144 dpi)'], ['3', 'Print (216 dpi)']] },
    { id: 'fmt', label: 'Format', type: 'select', value: root.dataset.preset === 'png' ? 'image/png' : 'image/jpeg', choices: [['image/jpeg', 'JPG'], ['image/png', 'PNG']] },
    { id: 'pages', label: 'Pages (blank = all)', type: 'text', value: '', placeholder: 'e.g. 1-3, 5' }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o, say) {
    await loadScript('/assets/vendor/pdf.min.js', () => window.pdfjsLib); const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdf.worker.min.js';
    const doc = await lib.getDocument({ data: new Uint8Array(await files[0].arrayBuffer()) }).promise, n = doc.numPages;
    const idx = o.pages.trim() ? parseRanges(o.pages, n).flat() : Array.from({ length: n }, (_, i) => i), outs = [];
    for (const i of idx) {
      say('Page ' + (i + 1) + '/' + n + '…'); const pg = await doc.getPage(i + 1), vp = pg.getViewport({ scale: +o.scale }), c = makeCanvas(vp.width, vp.height), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise;
      outs.push({ name: pdfName(files[0]) + '-page-' + (i + 1) + '.' + EXT[o.fmt], blob: await toBlob(c, o.fmt, .92) });
    }
    return outs;
  }
});
TOOLS['delete-pdf-pages'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Delete pages',
  options: [{ id: 'pages', label: 'Pages to delete (e.g. 2, 4-6)', type: 'text', value: '' }],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o) {
    const { PDFDocument } = await loadPdfLib(), d = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }), n = d.getPageCount();
    const del = [...new Set(parseRanges(o.pages, n).flat())].sort((a, b) => b - a);
    if (del.length >= n) throw new Error('You cannot delete every page');
    del.forEach(i => d.removePage(i)); return [{ name: pdfName(files[0]) + '-edited.pdf', blob: new Blob([await d.save()], { type: 'application/pdf' }) }];
  }
});
TOOLS['pdf-page-numbers'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Add page numbers',
  options: [
    { id: 'pos', label: 'Position', type: 'select', value: 'bc', choices: [['bc', 'Bottom centre'], ['br', 'Bottom right'], ['bl', 'Bottom left'], ['tc', 'Top centre'], ['tr', 'Top right'], ['tl', 'Top left']] },
    { id: 'fmt', label: 'Format', type: 'select', value: 'n', choices: [['n', '1, 2, 3'], ['p', 'Page 1'], ['of', '1 / 10']] },
    { id: 'size', label: 'Font size', type: 'range', min: 8, max: 28, value: 11, suffix: ' pt' },
    { id: 'start', label: 'Start at', type: 'number', min: 0, max: 9999, value: 1 }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o) {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib(), d = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }), f = await d.embedFont(StandardFonts.Helvetica), n = d.getPageCount();
    d.getPages().forEach((p, i) => {
      const num = o.start + i, t = o.fmt === 'p' ? 'Page ' + num : o.fmt === 'of' ? num + ' / ' + (o.start + n - 1) : String(num), { width, height } = p.getSize(), tw = f.widthOfTextAtSize(t, o.size), m = 28;
      const x = o.pos.endsWith('c') ? (width - tw) / 2 : o.pos.endsWith('l') ? m : width - m - tw, y = o.pos.startsWith('b') ? m - 6 : height - m - o.size + 6;
      p.drawText(t, { x, y, size: o.size, font: f, color: rgb(.2, .2, .2) });
    });
    return [{ name: pdfName(files[0]) + '-numbered.pdf', blob: new Blob([await d.save()], { type: 'application/pdf' }) }];
  }
});

/* ---------- v3 tools: background remover, film look, ASCII, quotes, image info, compare, reorder PDF ---------- */
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  const ta = el('textarea', { style: 'position:fixed;opacity:0' }); ta.value = t; document.body.append(ta); ta.select(); try { document.execCommand('copy'); } finally { ta.remove(); } return Promise.resolve();
}

/* Background remover: removes a flat colour (detected from the corners or picked) */
function cornerColor(p, W, H) {
  let r = 0, g = 0, b = 0, n = 0;
  for (const [cx, cy] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
    const x = clamp(cx + (cx ? -dx : dx), 0, W - 1), y = clamp(cy + (cy ? -dy : dy), 0, H - 1), i = (y * W + x) * 4; r += p[i]; g += p[i + 1]; b += p[i + 2]; n++;
  }
  return [r / n, g / n, b / n];
}
function removeBackground(d, W, H, key, tol, mode, soft) {
  const p = d.data, thr = tol / 100 * 220, thr2 = thr * thr, N = W * H, rem = new Uint8Array(N);
  const dist2 = k => { const i = k * 4, a = p[i] - key[0], b = p[i + 1] - key[1], c = p[i + 2] - key[2]; return a * a + b * b + c * c; };
  if (mode === 'all') { for (let k = 0; k < N; k++) if (dist2(k) <= thr2) rem[k] = 1; }
  else {
    const st = new Int32Array(N); let sp = 0;
    const seed = k => { if (!rem[k] && dist2(k) <= thr2) { rem[k] = 1; st[sp++] = k; } };
    for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (sp) {
      const k = st[--sp], x = k % W, y = (k - x) / W;
      if (x > 0) seed(k - 1); if (x < W - 1) seed(k + 1); if (y > 0) seed(k - W); if (y < H - 1) seed(k + W);
    }
  }
  let removed = 0;
  const edge = [];
  for (let k = 0; k < N; k++) {
    if (rem[k]) { p[k * 4 + 3] = 0; removed++; continue; }
    if (!soft) continue;
    const x = k % W, y = (k - x) / W;
    if ((x > 0 && rem[k - 1]) || (x < W - 1 && rem[k + 1]) || (y > 0 && rem[k - W]) || (y < H - 1 && rem[k + W])) edge.push(k);
  }
  for (const k of edge) { const a = clamp((Math.sqrt(dist2(k)) - thr * 0.6) / (thr * 0.8), 0, 1); p[k * 4 + 3] = Math.min(p[k * 4 + 3], Math.round(a * 255)); }
  return removed / N;
}
TOOLS['remove-bg'] = root => batchTool(root, {
  zipName: 'no-background',
  options: [
    { id: 'src', label: 'Background colour', type: 'select', value: 'auto', choices: [['auto', 'Detect from the corners'], ['custom', 'Pick a colour']] },
    { id: 'col', label: 'Colour to remove', type: 'color', value: '#ffffff', when: o => o.src === 'custom' },
    { id: 'tol', label: 'Tolerance', type: 'range', min: 1, max: 100, value: 28, suffix: '%' },
    { id: 'mode', label: 'Remove', type: 'select', value: 'edge', choices: [['edge', 'Only the background touching the edges'], ['all', 'This colour everywhere']] },
    { id: 'soft', label: 'Soft edges', type: 'checkbox', value: true }
  ],
  async process(file, o) {
    const im = await loadImage(file), s = Math.min(1, 4000 / Math.max(im.w, im.h)), c = makeCanvas(im.w * s, im.h * s), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im.src, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), key = o.src === 'custom' ? hex2rgb(o.col) : cornerColor(d.data, c.width, c.height);
    const ratio = removeBackground(d, c.width, c.height, key, o.tol, o.mode, o.soft);
    x.putImageData(d, 0, 0);
    return { blob: await toBlob(c, 'image/png'), name: baseName(file.name) + '-nobg.png', note: Math.round(ratio * 100) + '% made transparent' };
  }
});

/* Film look: grain, faded blacks, tint, vignette */
function filmLook(d, W, H, o) {
  const p = d.data, s = Math.max(1, o.gsize | 0), gw = Math.ceil(W / s), gh = Math.ceil(H / s), ch = o.mono ? 1 : 3, rnd = mulberry(1234567);
  const amp = o.grain / 100 * 70, noise = new Float32Array(gw * gh * ch);
  for (let i = 0; i < noise.length; i++) noise[i] = (rnd() + rnd() + rnd() - 1.5) * 1.33 * amp;
  const fade = o.fade / 100, lift = fade * 28, scale = 1 - fade * 0.12, warm = o.warm * 0.45, vig = o.vig / 100;
  for (let y = 0; y < H; y++) {
    const ny = (y / H - 0.5) * 2, gy = Math.floor(y / s);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, nx = (x / W - 0.5) * 2, r2 = (nx * nx + ny * ny) / 2;
      let r = p[i] * scale + lift + warm, g = p[i + 1] * scale + lift + warm * 0.15, b = p[i + 2] * scale + lift - warm;
      const f = Math.min(1, Math.max(0, r2 - 0.18) / 0.82), vm = 1 - vig * f * 0.92; r *= vm; g *= vm; b *= vm;
      const L = (0.3 * r + 0.59 * g + 0.11 * b) / 255, wgt = 1 - Math.abs(2 * L - 1) * 0.55, gi = (gy * gw + Math.floor(x / s)) * ch;
      if (o.mono) { const n = noise[gi] * wgt; r += n; g += n; b += n; } else { r += noise[gi] * wgt; g += noise[gi + 1] * wgt; b += noise[gi + 2] * wgt; }
      p[i] = r < 0 ? 0 : r > 255 ? 255 : r; p[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g; p[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }
}
TOOLS['film-grain'] = root => batchTool(root, {
  zipName: 'film-look',
  options: [
    { id: 'grain', label: 'Grain', type: 'range', min: 0, max: 100, value: 35, suffix: '%' },
    { id: 'gsize', label: 'Grain size', type: 'range', min: 1, max: 4, value: 2 },
    { id: 'mono', label: 'Monochrome grain', type: 'checkbox', value: true },
    { id: 'fade', label: 'Faded blacks', type: 'range', min: 0, max: 100, value: 25, suffix: '%' },
    { id: 'warm', label: 'Tint (cool to warm)', type: 'range', min: -50, max: 50, value: 12 },
    { id: 'vig', label: 'Vignette', type: 'range', min: 0, max: 100, value: 35, suffix: '%' },
    FMTOPT, { ...QOPT, value: 92, when: o => o.fmt !== 'image/png' }
  ],
  async process(file, o) {
    const im = await loadImage(file), type = outType(file, o), s = Math.min(1, 4000 / Math.max(im.w, im.h)), c = makeCanvas(im.w * s, im.h * s), x = c.getContext('2d', { willReadFrequently: true });
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(im.src, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height); filmLook(d, c.width, c.height, o); x.putImageData(d, 0, 0);
    return { blob: await toBlob(c, type, o.q / 100), name: baseName(file.name) + '-film.' + EXT[type] };
  }
});

/* Image to ASCII art */
const RAMPS = { classic: ' .:-=+*#%@', detailed: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$', blocks: ' ░▒▓█', simple: ' .oO@' };
function toAscii(data, W, H, ramp, invert) {
  const chars = [...ramp], n = chars.length; let out = '';
  for (let y = 0; y < H; y++) {
    let line = '';
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = data[i + 3] / 255, L = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255 * a;
      let k = Math.round(L * (n - 1)); if (invert) k = n - 1 - k; line += chars[clamp(k, 0, n - 1)];
    }
    out += line.replace(/\s+$/, '') + '\n';
  }
  return out;
}
TOOLS['ascii-art'] = root => {
  let im = null, text = '';
  const ui = optionsUI([
    { id: 'cols', label: 'Width (characters)', type: 'range', min: 20, max: 220, value: 100 },
    { id: 'ramp', label: 'Characters', type: 'select', value: 'classic', choices: [['classic', 'Classic'], ['detailed', 'Detailed'], ['blocks', 'Blocks'], ['simple', 'Simple']] },
    { id: 'invert', label: 'Reverse brightness', type: 'checkbox', value: false }
  ], () => draw());
  const pre = el('pre', { class: 'ascii', 'aria-label': 'ASCII art result' }), box = el('div', { class: 'canvas-wrap ascii-wrap', style: 'display:none;text-align:left' }, pre);
  const copy = el('button', { class: 'btn', type: 'button', disabled: '' }, 'Copy text'), dl = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '⬇ Download .txt'), stat = el('span', { class: 'stat' });
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: async fs => { try { im = await loadImage(fs[0]); im.name = fs[0].name; draw(); } catch (e) { stat.textContent = '⚠ ' + e.message; } } });
  root.append(ui.box, el('div', { class: 'bar' }, copy, dl, el('span', { class: 'grow' }), stat), box); privacyNote(root);
  function draw() {
    if (!im) return; const o = ui.get(), W = o.cols, H = Math.max(1, Math.round(im.h / im.w * W * 0.5));
    const c = makeCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im.src, 0, 0, W, H);
    text = toAscii(x.getImageData(0, 0, W, H).data, W, H, RAMPS[o.ramp], o.invert);
    pre.textContent = text; box.style.display = ''; copy.disabled = dl.disabled = false; stat.textContent = W + ' × ' + H + ' characters';
    pre.style.fontSize = Math.max(3, Math.min(11, Math.floor(860 / W * 1.6))) + 'px';
  }
  copy.onclick = async () => { try { await copyText(text); stat.textContent = '✓ Copied'; } catch (e) { stat.textContent = '⚠ Copy failed'; } };
  dl.onclick = () => download(new Blob([text], { type: 'text/plain' }), baseName(im.name || 'image') + '-ascii.txt');
};

/* Quote maker */
TOOLS['quote-maker'] = root => {
  const THEMES = { sunset: GRADS.sunset, ocean: GRADS.ocean, grape: GRADS.grape, forest: GRADS.forest, night: GRADS.night, peach: GRADS.peach, paper: ['#f4efe6', '#e8dfcf'], ink: ['#16130f', '#16130f'] };
  const LIGHT = { peach: 1, paper: 1 };
  const FONTS = { serif: '"Playfair Display", Georgia, "Times New Roman", serif', sans: '"DM Sans", system-ui, sans-serif', mono: 'ui-monospace, Menlo, Consolas, monospace' };
  const ta = el('textarea', { class: 'qtext', rows: '3', maxlength: '400', placeholder: 'Type your quote…', 'aria-label': 'Quote text' }); ta.value = 'The best photograph is the one you actually took.';
  const ui = optionsUI([
    { id: 'author', label: 'Author (optional)', type: 'text', value: 'Grainroom', placeholder: 'Name' },
    { id: 'theme', label: 'Background', type: 'select', value: 'sunset', choices: Object.keys(THEMES).map(k => [k, k[0].toUpperCase() + k.slice(1)]) },
    { id: 'font', label: 'Font', type: 'select', value: 'serif', choices: [['serif', 'Elegant serif'], ['sans', 'Clean sans'], ['mono', 'Typewriter']] },
    { id: 'size', label: 'Format', type: 'select', value: '1080x1080', choices: [['1080x1080', 'Square 1080 × 1080'], ['1080x1350', 'Portrait 1080 × 1350'], ['1080x1920', 'Story 1080 × 1920'], ['1200x630', 'Wide 1200 × 630']] },
    { id: 'align', label: 'Alignment', type: 'select', value: 'center', choices: [['center', 'Centre'], ['left', 'Left']] },
    { id: 'fs', label: 'Text size', type: 'range', min: 50, max: 140, value: 100, suffix: '%' },
    { id: 'mark', label: 'Big quote mark', type: 'checkbox', value: true }
  ], () => draw());
  const cv = makeCanvas(10, 10), wrap = el('div', { class: 'canvas-wrap' }, cv), dl = el('button', { class: 'btn', type: 'button' }, '⬇ Download PNG'), stat = el('span', { class: 'stat' });
  root.append(el('div', { class: 'opt', style: 'margin-bottom:12px' }, el('label', {}, 'Quote'), ta), ui.box, el('div', { class: 'bar' }, dl, el('span', { class: 'grow' }), stat), wrap); privacyNote(root);
  function lines(x, t, maxW) { const out = []; for (const para of t.split('\n')) { let cur = ''; for (const w of para.split(/\s+/).filter(Boolean)) { const test = cur ? cur + ' ' + w : w; if (x.measureText(test).width > maxW && cur) { out.push(cur); cur = w; } else cur = test; } out.push(cur); } return out; }
  async function draw() {
    const o = ui.get(), [W, H] = o.size.split('x').map(Number), t = ta.value.trim() || ' ';
    try { await document.fonts.load('700 40px ' + FONTS[o.font].split(',')[0]); } catch (e) { /* fallback font */ }
    cv.width = W; cv.height = H; const x = cv.getContext('2d'), [c1, c2] = THEMES[o.theme], light = !!LIGHT[o.theme], fg = light ? '#2a2018' : '#ffffff';
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const pad = Math.round(W * 0.11), maxW = W - pad * 2, left = o.align === 'left';
    if (o.mark) { x.fillStyle = light ? 'rgba(42,32,24,.12)' : 'rgba(255,255,255,.2)'; x.font = '900 ' + Math.round(H * 0.34) + 'px ' + FONTS.serif; x.textAlign = left ? 'left' : 'center'; x.textBaseline = 'top'; x.fillText('“', left ? pad - W * 0.01 : W / 2, H * 0.05); }
    let fs = Math.round(Math.min(W, H * 1.15) * 0.075 * o.fs / 100), L;
    const author = o.author.trim(), reserve = author ? fs * 1.6 : 0;
    for (;;) { x.font = (o.font === 'serif' ? '700 ' : '600 ') + fs + 'px ' + FONTS[o.font]; L = lines(x, t, maxW); if (L.length * fs * 1.28 + reserve <= H - pad * 1.6 || fs <= 18) break; fs -= 2; }
    const total = L.length * fs * 1.28 + reserve; let y = (H - total) / 2;
    x.fillStyle = fg; x.textAlign = left ? 'left' : 'center'; x.textBaseline = 'top'; const px = left ? pad : W / 2;
    L.forEach(l => { x.fillText(l, px, y); y += fs * 1.28; });
    if (author) { y += fs * 0.35; x.globalAlpha = .8; x.font = '500 ' + Math.round(fs * 0.5) + 'px ' + FONTS.sans; x.fillText('— ' + author, px, y); x.globalAlpha = 1; }
    stat.textContent = W + ' × ' + H + ' px';
  }
  ta.addEventListener('input', debounce(draw, 120)); dl.onclick = async () => download(await toBlob(cv, 'image/png'), 'grainroom-quote.png'); draw();
};

/* Image info */
TOOLS['image-info'] = root => {
  const out = el('div', { class: 'infogrid' });
  dropzone(root, { multiple: false, label: 'Drop an image here or click to choose', onFiles: async fs => { try { await analyze(fs[0]); } catch (e) { out.replaceChildren(el('p', { class: 'err' }, '⚠ ' + (e.message || e))); } } });
  root.append(out); privacyNote(root);
  async function analyze(f) {
    const im = await loadImage(f), isJpg = f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name);
    const g = gcd(im.w, im.h), s = Math.min(1, 200 / Math.max(im.w, im.h)), c = makeCanvas(im.w * s, im.h * s), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im.src, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data; let r = 0, gg = 0, b = 0, n = 0, alpha = false;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) alpha = true; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    const avg = rgb2hex(Math.round(r / n), Math.round(gg / n), Math.round(b / n));
    let ex = null; if (isJpg) ex = readExif(new Uint8Array(await f.arrayBuffer()));
    const url = URL.createObjectURL(f); setTimeout(() => URL.revokeObjectURL(url), 30000);
    const cm = v => (v / 300 * 2.54).toFixed(1);
    const rows = [
      ['File name', f.name], ['File type', f.type || 'unknown'], ['File size', fmtBytes(f.size)],
      ['Dimensions', im.w + ' × ' + im.h + ' px'], ['Megapixels', (im.w * im.h / 1e6).toFixed(2) + ' MP'],
      ['Aspect ratio', (im.w / g) + ':' + (im.h / g) + ' (' + (im.w / im.h).toFixed(3) + ')'], ['Orientation', im.w === im.h ? 'Square' : im.w > im.h ? 'Landscape' : 'Portrait'],
      ['Print size at 300 dpi', cm(im.w) + ' × ' + cm(im.h) + ' cm'], ['Transparency', alpha ? 'Yes, has transparent pixels' : 'No'], ['Average colour', el('span', {}, el('i', { class: 'dot', style: 'background:' + avg }), avg.toUpperCase())]
    ];
    if (ex) {
      rows.push(['Camera', (ex.make + ' ' + ex.model).trim() || 'Not stored'], ['Date taken', ex.date || 'Not stored'], ['Software', ex.software || 'Not stored']);
      rows.push(['GPS location', ex.gps ? el('span', { class: 'bad' }, 'Embedded. Remove it with the ', el('a', { href: '/tools/remove-exif' }, 'EXIF remover'), ' before sharing.') : el('span', { class: 'good' }, 'None found')]);
    } else if (isJpg === false) rows.push(['Metadata', 'EXIF is read from JPG files only']);
    out.replaceChildren(el('img', { class: 'thumb', src: url, alt: 'Preview of ' + f.name }), el('dl', {}, rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));
  }
};

/* Before / after comparison slider */
TOOLS['image-compare'] = root => {
  const st = { a: null, b: null };
  const stage = el('div', { class: 'cmp', style: 'display:none' }), ia = el('img', { alt: 'Before' }), ib = el('img', { alt: 'After', class: 'cmp-b' }), line = el('div', { class: 'cmp-line' }, el('i', {}));
  const la = el('span', { class: 'cmp-tag l' }, 'Before'), lb = el('span', { class: 'cmp-tag r' }, 'After');
  const pos = el('input', { type: 'range', min: '0', max: '100', value: '50', class: 'cmp-range', 'aria-label': 'Comparison position' });
  stage.append(ia, ib, line, la, lb);
  const swap = el('button', { class: 'btn outline', type: 'button', disabled: '' }, '⇄ Swap'), dl = el('button', { class: 'btn', type: 'button', disabled: '' }, '⬇ Download split image'), stat = el('span', { class: 'stat' });
  dropzone(root, { multiple: true, label: 'Drop two images: first the "before", then the "after"', onFiles: fs => { if (fs.length >= 2) { set('a', fs[0]); set('b', fs[1]); } else set(st.a && !st.b ? 'b' : 'a', fs[0]); } });
  root.append(el('div', { class: 'bar' }, swap, dl, el('span', { class: 'grow' }), stat), stage, pos); pos.style.display = 'none'; privacyNote(root);
  async function set(k, f) {
    try { const im = await loadImage(f); if (st[k]) URL.revokeObjectURL(st[k].url); st[k] = { f, im, url: URL.createObjectURL(f) }; show(); } catch (e) { stat.textContent = '⚠ ' + (e.message || e); }
  }
  function move() { const v = pos.value; ib.style.clipPath = 'inset(0 0 0 ' + v + '%)'; line.style.left = v + '%'; }
  function show() {
    const A = st.a, B = st.b; if (!A) return; ia.src = A.url; stage.style.display = ''; stage.style.aspectRatio = A.im.w + ' / ' + A.im.h;
    if (B) { ib.src = B.url; pos.style.display = ''; swap.disabled = dl.disabled = false; stat.textContent = A.im.w + ' × ' + A.im.h + ' px'; } else { ib.removeAttribute('src'); stat.textContent = 'Now add the "after" image'; }
    move();
  }
  pos.addEventListener('input', move);
  swap.onclick = () => { [st.a, st.b] = [st.b, st.a]; show(); };
  dl.onclick = async () => {
    const A = st.a, B = st.b, s = Math.min(1, 2400 / Math.max(A.im.w, A.im.h)), W = Math.round(A.im.w * s), H = Math.round(A.im.h * s), c = makeCanvas(W, H), x = c.getContext('2d'), cut = Math.round(W * pos.value / 100);
    x.drawImage(A.im.src, 0, 0, W, H);
    const k = Math.max(W / B.im.w, H / B.im.h), bw = B.im.w * k, bh = B.im.h * k; x.save(); x.beginPath(); x.rect(cut, 0, W - cut, H); x.clip(); x.drawImage(B.im.src, (W - bw) / 2, (H - bh) / 2, bw, bh); x.restore();
    x.fillStyle = '#fff'; x.fillRect(cut - 2, 0, 4, H); x.beginPath(); x.arc(cut, H / 2, Math.max(14, W / 70), 0, 7); x.fill();
    download(await toBlob(c, 'image/png'), 'grainroom-compare.png');
  };
};

/* Reorder / duplicate / reverse PDF pages */
function parseOrder(str, n) {
  const out = [];
  for (const part of String(str).split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*-\s*(\d+)$/) || part.match(/^(\d+)$/);
    if (!m) throw new Error('Cannot read "' + part + '". Use numbers like 3, 1, 2 or 5-1');
    const a = +m[1], b = m.length === 2 ? a : +m[2];
    if (a < 1 || b < 1 || a > n || b > n) throw new Error('Pages must be between 1 and ' + n + ' (got "' + part + '")');
    for (let i = a; a <= b ? i <= b : i >= b; a <= b ? i++ : i--) out.push(i - 1);
  }
  if (!out.length) throw new Error('Enter the new page order, for example 3, 1, 2');
  return out;
}
TOOLS['reorder-pdf'] = root => fileTool(root, {
  accept: 'application/pdf', multiple: false, dropLabel: 'Drop a PDF here or click to choose', button: '⬇ Reorder pages',
  options: [
    { id: 'mode', label: 'Action', type: 'select', value: 'custom', choices: [['custom', 'Type a new page order'], ['reverse', 'Reverse all pages']] },
    { id: 'order', label: 'New order (e.g. 3, 1, 2 or 5-1)', type: 'text', value: '', when: o => o.mode === 'custom' }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o) {
    const { PDFDocument } = await loadPdfLib(), src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true }), n = src.getPageCount();
    const idx = o.mode === 'reverse' ? Array.from({ length: n }, (_, i) => n - 1 - i) : parseOrder(o.order, n);
    const dst = await PDFDocument.create(); (await dst.copyPages(src, idx)).forEach(p => dst.addPage(p));
    return [{ name: pdfName(files[0]) + '-reordered.pdf', blob: new Blob([await dst.save()], { type: 'application/pdf' }) }];
  }
});

/* ---------- document converters (Word, PDF, PowerPoint, Excel, text) ---------- */
const DOC_SRC = { jszip: '/assets/vendor/jszip.min.js', pdflib: '/assets/vendor/pdf-lib.min.js', pdfjs: '/assets/vendor/pdf.min.js', pptx: '/assets/vendor/pptxgen.min.js', read: '/assets/doc-read.js', pdf: '/assets/doc-pdf.js', write: '/assets/doc-write.js' };
const DOC_OK = { jszip: () => window.JSZip, pdflib: () => window.PDFLib, pdfjs: () => window.pdfjsLib, pptx: () => window.PptxGenJS, read: () => window.GRdoc && window.GRdoc.readDocx, pdf: () => window.GRdoc && window.GRdoc.extractPdf, write: () => window.GRdoc && window.GRdoc.writeDocx };
async function loadDoc(list) {
  for (const n of ['jszip', 'pdflib', 'pdfjs', 'pptx', 'read', 'pdf', 'write']) if (list.includes(n)) await loadScript(DOC_SRC[n], DOC_OK[n]);
  if (window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdf.worker.min.js';
  return window.GRdoc;
}
const PAPER = { id: 'paper', label: 'Page size', type: 'select', value: 'doc', choices: [['doc', 'Same as the original'], ['a4', 'A4'], ['letter', 'US Letter']] };
const DOCX_T = { accept: '.docx', exts: /\.docx$/i, hint: 'Word files (.docx)', icon: '📝', dropLabel: 'Drop Word (.docx) files here or click to choose' };
const PPTX_T = { accept: '.pptx', exts: /\.pptx$/i, hint: 'PowerPoint files (.pptx)', icon: '📽️', dropLabel: 'Drop PowerPoint (.pptx) files here or click to choose' };
const XLSX_T = { accept: '.xlsx', exts: /\.xlsx$/i, hint: 'Excel files (.xlsx)', icon: '📊', dropLabel: 'Drop Excel (.xlsx) files here or click to choose' };
const PDF_T = { accept: 'application/pdf', dropLabel: 'Drop PDF files here or click to choose' };
const TXT_T = { accept: '.txt,.md,.markdown,.text,.log', exts: /\.(txt|md|markdown|text|log)$/i, hint: 'Text or Markdown files (.txt, .md)', icon: '🗒️', dropLabel: 'Drop text files here or click to choose' };
const bn = f => baseName(f.name);
const txtBlob = t => new Blob([t], { type: 'text/plain;charset=utf-8' });
const safe = s => String(s).replace(/[^\w\-. ]+/g, '_').trim() || 'sheet';
/** runs fn for every file, labels errors with the file name, collects warnings into outs.note */
async function eachDoc(files, say, fn) {
  const outs = [], notes = new Set();
  for (const f of files) {
    say((files.length > 1 ? f.name + ': ' : '') + 'Converting…');
    try { const r = await fn(f, n => notes.add(n)); outs.push(...(Array.isArray(r) ? r : [r])); }
    catch (e) { throw new Error(f.name + ': ' + (e.message || e)); }
  }
  if (notes.size) outs.note = [...notes].slice(0, 2).join(' ');
  return outs;
}
const RASTER_NOTE = 'This document uses characters outside the standard PDF fonts, so pages were saved as images (text is not selectable).';

TOOLS['word-to-pdf'] = root => fileTool(root, { ...DOCX_T, multiple: true, button: '⬇ Convert to PDF', zipName: 'word-to-pdf', options: [PAPER],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdflib', 'read', 'pdf']);
    return eachDoc(files, say, async (f, note) => {
      const doc = await D.readDocx(await f.arrayBuffer()), r = await D.docToPdf(doc, { paper: o.paper }, bn(f));
      if (r.raster) note(RASTER_NOTE); (doc.warnings || []).forEach(note);
      return { name: bn(f) + '.pdf', blob: r.blob };
    });
  } });
TOOLS['word-to-text'] = root => fileTool(root, { ...DOCX_T, multiple: true, button: '⬇ Extract text', zipName: 'word-to-text',
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read']);
    return eachDoc(files, say, async f => ({ name: bn(f) + '.txt', blob: txtBlob(D.docToText(await D.readDocx(await f.arrayBuffer()))) }));
  } });
TOOLS['word-to-jpg'] = root => fileTool(root, { ...DOCX_T, multiple: false, button: '⬇ Convert pages to JPG', zipName: 'word-pages',
  options: [PAPER, { id: 'scale', label: 'Quality', type: 'select', value: '2', choices: [['1.4', 'Screen (100 dpi)'], ['2', 'High (144 dpi)'], ['3', 'Print (216 dpi)']] }],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'pdf']), f = files[0], doc = await D.readDocx(await f.arrayBuffer());
    const { pages, M } = await D.docToPages(doc, { paper: o.paper }), outs = [];
    await D.pagesToJpegs(pages, M, +o.scale, 0.92, (i, blob) => { say('Page ' + (i + 1) + '/' + pages.length + '…'); outs.push({ name: bn(f) + '-page-' + (i + 1) + '.jpg', blob }); });
    return outs;
  } });

TOOLS['pdf-to-word'] = root => fileTool(root, { ...PDF_T, multiple: true, button: '⬇ Convert to Word', zipName: 'pdf-to-word',
  options: [
    { id: 'mode', label: 'Result', type: 'select', value: 'text', choices: [['text', 'Editable text (best for text documents)'], ['image', 'Keep appearance (pages as images, not editable)']] },
    { id: 'strip', label: 'Remove repeated headers, footers and page numbers', type: 'checkbox', value: true, when: o => o.mode === 'text' }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdfjs', 'read', 'pdf', 'write']);
    return eachDoc(files, say, async (f, note) => {
      const buf = await f.arrayBuffer();
      if (o.mode === 'image') {
        const blocks = []; let page = null;
        await D.pdfEach(buf, 2, async ({ i, n, canvas, w, h }) => {
          say('Page ' + (i + 1) + '/' + n + '…');
          const blob = await toBlob(canvas, 'image/jpeg', 0.9); if (!page) page = { w, h, mt: 14, mr: 14, mb: 14, ml: 14 };
          blocks.push({ t: 'img', data: new Uint8Array(await blob.arrayBuffer()), mime: 'image/jpeg', w: w * 0.97, h: h * 0.97, align: 'center', pbBefore: i > 0 });
        });
        return { name: bn(f) + '.docx', blob: await D.writeDocx({ blocks, page }, { title: bn(f) }) };
      }
      const ex = await D.extractPdf(buf, { stripRepeated: o.strip, onPage: (i, n) => say('Reading page ' + i + '/' + n + '…') });
      ex.warnings.forEach(note);
      return { name: bn(f) + '.docx', blob: await D.writeDocx(D.pdfToDoc(ex), { title: bn(f) }) };
    });
  } });
TOOLS['pdf-to-text'] = root => fileTool(root, { ...PDF_T, multiple: true, button: '⬇ Extract text', zipName: 'pdf-to-text',
  options: [{ id: 'strip', label: 'Remove repeated headers, footers and page numbers', type: 'checkbox', value: true }],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o, say) {
    const D = await loadDoc(['pdfjs', 'read', 'pdf']);
    return eachDoc(files, say, async (f, note) => {
      const ex = await D.extractPdf(await f.arrayBuffer(), { stripRepeated: o.strip, onPage: (i, n) => say('Reading page ' + i + '/' + n + '…') });
      ex.warnings.forEach(note); return { name: bn(f) + '.txt', blob: txtBlob(D.pdfToText(ex)) };
    });
  } });
TOOLS['pdf-to-pptx'] = root => fileTool(root, { ...PDF_T, multiple: true, button: '⬇ Convert to PowerPoint', zipName: 'pdf-to-pptx',
  options: [
    { id: 'mode', label: 'Result', type: 'select', value: 'image', choices: [['image', 'Page images (looks identical, not editable)'], ['text', 'Editable text boxes (pictures are not kept)']] },
    { id: 'scale', label: 'Image quality', type: 'select', value: '2', choices: [['1.5', 'Good (108 dpi)'], ['2', 'High (144 dpi)'], ['3', 'Print (216 dpi)']], when: o => o.mode === 'image' }
  ],
  onOptions: (o, files, info) => pdfInfo(files, info),
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdfjs', 'pptx', 'read', 'pdf', 'write']);
    return eachDoc(files, say, async (f, note) => {
      const buf = await f.arrayBuffer();
      if (o.mode === 'text') {
        const ex = await D.extractPdf(buf, { stripRepeated: false, onPage: (i, n) => say('Reading page ' + i + '/' + n + '…') }); ex.warnings.forEach(note);
        return { name: bn(f) + '.pptx', blob: await D.writePptxText(ex.pages, { title: bn(f) }) };
      }
      const imgs = [];
      await D.pdfEach(buf, +o.scale, async ({ i, n, canvas, w, h }) => { say('Page ' + (i + 1) + '/' + n + '…'); imgs.push({ blob: await toBlob(canvas, 'image/jpeg', 0.9), w, h }); });
      return { name: bn(f) + '.pptx', blob: await D.writePptxImages(imgs, { title: bn(f) }) };
    });
  } });

TOOLS['pptx-to-pdf'] = root => fileTool(root, { ...PPTX_T, multiple: true, button: '⬇ Convert to PDF', zipName: 'pptx-to-pdf',
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdflib', 'read', 'pdf']);
    return eachDoc(files, say, async (f, note) => {
      const pres = await D.readPptx(await f.arrayBuffer()), r = await D.slidesToPdf(pres, {}, bn(f));
      if (r.raster) note(RASTER_NOTE); (pres.warnings || []).forEach(note);
      return { name: bn(f) + '.pdf', blob: r.blob };
    });
  } });
TOOLS['pptx-to-jpg'] = root => fileTool(root, { ...PPTX_T, multiple: false, button: '⬇ Convert slides to JPG', zipName: 'slides',
  options: [{ id: 'scale', label: 'Quality', type: 'select', value: '2', choices: [['1', 'Screen (about 1000 px wide)'], ['2', 'High (about 2000 px wide)'], ['3', 'Print (about 3000 px wide)']] }],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'pdf']), f = files[0], pres = await D.readPptx(await f.arrayBuffer());
    const { pages, M } = await D.slidesToPages(pres, {}), outs = [];
    await D.pagesToJpegs(pages, M, +o.scale * 1.4, 0.92, (i, blob) => { say('Slide ' + (i + 1) + '/' + pages.length + '…'); outs.push({ name: bn(f) + '-slide-' + (i + 1) + '.jpg', blob }); });
    return outs;
  } });
TOOLS['pptx-to-text'] = root => fileTool(root, { ...PPTX_T, multiple: true, button: '⬇ Extract text', zipName: 'pptx-to-text',
  options: [{ id: 'notes', label: 'Include speaker notes', type: 'checkbox', value: true }],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read']);
    return eachDoc(files, say, async f => ({ name: bn(f) + '.txt', blob: txtBlob(D.slidesToText(await D.readPptx(await f.arrayBuffer()), { notes: o.notes })) }));
  } });
TOOLS['pptx-to-word'] = root => fileTool(root, { ...PPTX_T, multiple: true, button: '⬇ Convert to Word', zipName: 'pptx-to-word',
  options: [{ id: 'notes', label: 'Include speaker notes', type: 'checkbox', value: true }, { id: 'pb', label: 'Start every slide on a new page', type: 'checkbox', value: false }],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'pdf', 'write']);
    return eachDoc(files, say, async (f, note) => {
      const pres = await D.readPptx(await f.arrayBuffer()), doc = D.slidesToDoc(pres, { notes: o.notes, pageBreaks: o.pb });
      doc.warnings.forEach(note); return { name: bn(f) + '.docx', blob: await D.writeDocx(doc, { title: bn(f) }) };
    });
  } });

TOOLS['excel-to-csv'] = root => fileTool(root, { ...XLSX_T, multiple: true, button: '⬇ Convert to CSV', zipName: 'excel-to-csv',
  options: [
    { id: 'delim', label: 'Separator', type: 'select', value: ',', choices: [[',', 'Comma ( , )'], [';', 'Semicolon ( ; )'], ['\t', 'Tab']] },
    { id: 'bom', label: 'Add a BOM so Excel shows accents correctly', type: 'checkbox', value: true }
  ],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'write']);
    return eachDoc(files, say, async f => {
      const wb = await D.readXlsx(await f.arrayBuffer());
      return wb.sheets.map(s => ({ name: wb.sheets.length > 1 ? bn(f) + '-' + safe(s.name) + '.csv' : bn(f) + '.csv', blob: new Blob([D.toCsv(s.rows, o.delim, o.bom)], { type: 'text/csv;charset=utf-8' }) }));
    });
  } });
TOOLS['csv-to-excel'] = root => fileTool(root, { accept: '.csv,.tsv,.txt', exts: /\.(csv|tsv|txt)$/i, hint: 'CSV files (.csv, .tsv)', icon: '📊', dropLabel: 'Drop CSV files here or click to choose', multiple: true, button: '⬇ Convert to Excel', zipName: 'csv-to-excel',
  options: [
    { id: 'delim', label: 'Separator', type: 'select', value: 'auto', choices: [['auto', 'Detect automatically'], [',', 'Comma ( , )'], [';', 'Semicolon ( ; )'], ['\t', 'Tab'], ['|', 'Pipe ( | )']] },
    { id: 'header', label: 'First row is a header (bold and frozen)', type: 'checkbox', value: true },
    { id: 'numbers', label: 'Store numbers as numbers', type: 'checkbox', value: true },
    { id: 'dc', label: 'Numbers use a decimal comma (12,5)', type: 'checkbox', value: false, when: o => o.numbers }
  ],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'write']);
    return eachDoc(files, say, async f => {
      const text = await D.decodeText(f), rows = D.parseCsv(text, o.delim === 'auto' ? D.detectDelimiter(text) : o.delim);
      if (!rows.length) throw new Error('The file is empty');
      return { name: bn(f) + '.xlsx', blob: await D.writeXlsx([{ name: bn(f), rows }], { header: o.header, numbers: o.numbers, decimalComma: o.dc }) };
    });
  } });
TOOLS['excel-to-pdf'] = root => fileTool(root, { ...XLSX_T, multiple: true, button: '⬇ Convert to PDF', zipName: 'excel-to-pdf',
  options: [
    { id: 'orient', label: 'Orientation', type: 'select', value: 'l', choices: [['l', 'Landscape (wide sheets)'], ['p', 'Portrait']] },
    { id: 'paper', label: 'Page size', type: 'select', value: 'a4', choices: [['a4', 'A4'], ['letter', 'US Letter']] },
    { id: 'header', label: 'Style the first row as a header', type: 'checkbox', value: true }
  ],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdflib', 'read', 'pdf']);
    return eachDoc(files, say, async (f, note) => {
      const wb = await D.readXlsx(await f.arrayBuffer()), M = await D.makePdfMeasure();
      const doc = D.sheetsToDoc(wb.sheets, { paper: o.paper, landscape: o.orient === 'l', header: o.header }, M), r = await D.docToPdf(doc, {}, bn(f));
      if (r.raster) note(RASTER_NOTE); return { name: bn(f) + '.pdf', blob: r.blob };
    });
  } });

const TXT_OPTS = [
  { id: 'font', label: 'Font', type: 'select', value: 'sans', choices: [['sans', 'Sans-serif'], ['serif', 'Serif'], ['mono', 'Monospace']] },
  { id: 'fsize', label: 'Font size', type: 'range', min: 8, max: 18, value: 11, suffix: ' pt' },
  { id: 'md', label: 'Format', type: 'select', value: 'auto', choices: [['auto', 'Auto (Markdown for .md files)'], ['yes', 'Markdown'], ['no', 'Plain text']] }
];
const txtDoc = async (D, f, o) => D.readText(await D.decodeText(f), { markdown: o.md === 'yes' || (o.md === 'auto' && /\.(md|markdown)$/i.test(f.name)), size: o.fsize, font: o.font });
TOOLS['text-to-pdf'] = root => fileTool(root, { ...TXT_T, multiple: true, button: '⬇ Convert to PDF', zipName: 'text-to-pdf', options: [...TXT_OPTS, { ...PAPER, value: 'a4', choices: [['a4', 'A4'], ['letter', 'US Letter']] }],
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'pdflib', 'read', 'pdf']);
    return eachDoc(files, say, async (f, note) => { const r = await D.docToPdf(await txtDoc(D, f, o), { paper: o.paper, fontSize: o.fsize }, bn(f)); if (r.raster) note(RASTER_NOTE); return { name: bn(f) + '.pdf', blob: r.blob }; });
  } });
TOOLS['text-to-word'] = root => fileTool(root, { ...TXT_T, multiple: true, button: '⬇ Convert to Word', zipName: 'text-to-word', options: TXT_OPTS,
  async run(files, o, say) {
    const D = await loadDoc(['jszip', 'read', 'pdf', 'write']);
    return eachDoc(files, say, async f => { const doc = await txtDoc(D, f, o); doc.blocks.forEach(b => { if (b.t === 'p') b.runs.forEach(r => { r.font = { sans: 'Calibri', serif: 'Times New Roman', mono: 'Courier New' }[o.font] || r.font; }); }); return { name: bn(f) + '.docx', blob: await D.writeDocx(doc, { title: bn(f) }) }; });
  } });

window.GrainroomTools = { crc32, makeZip, buildPdf, readExif, stripJpegMeta, parseRanges, icoFrom, TOOLS };
function boot() { const r = $('#tool'); if (!r) return; const f = TOOLS[r.dataset.tool]; if (f) f(r); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
