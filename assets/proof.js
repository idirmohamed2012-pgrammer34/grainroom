/* "Prove it yourself" live test. Converts an image to black and white on a canvas while watching every
   outgoing network request the page makes, so visitors can see that their image is never uploaded. */
(function () {
  'use strict';
  var box = document.getElementById('proof'); if (!box) return;
  var S; try { S = JSON.parse(box.getAttribute('data-i')); } catch (e) { S = {}; }
  var log = [];                       // {t, kind, url, bytes}
  var now = function () { return performance.now(); };
  function size(b) {
    try {
      if (b == null) return 0;
      if (typeof b === 'string') return new Blob([b]).size;
      if (b instanceof Blob) return b.size;
      if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) return b.byteLength;
      if (b instanceof FormData) { var n = 0; b.forEach(function (v) { n += (v && v.size != null) ? v.size : String(v).length; }); return n; }
      if (b instanceof URLSearchParams) return b.toString().length;
    } catch (e) {}
    return 0;
  }
  function rec(kind, url, bytes) { log.push({ t: now(), kind: kind, url: String(url), bytes: bytes || 0 }); }

  // Watch the ways a page can send data.
  var of = window.fetch; if (of) window.fetch = function (u, o) { rec('fetch', (u && u.url) || u, size(o && o.body)); return of.apply(this, arguments); };
  var ox = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__u = u; return ox.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) { rec('xhr', this.__u, size(b)); return os.apply(this, arguments); };
  if (navigator.sendBeacon) { var ob = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function (u, d) { rec('beacon', u, size(d)); return ob(u, d); }; }
  var OW = window.WebSocket; if (OW) { window.WebSocket = function (u, p) { rec('websocket', u, 0); return p ? new OW(u, p) : new OW(u); }; window.WebSocket.prototype = OW.prototype; }
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { rec('resource', e.name, 0); }); }).observe({ type: 'resource', buffered: false }); } catch (e) {}

  function el(tag, attrs, kids) { var n = document.createElement(tag); for (var k in (attrs || {})) n.setAttribute(k, attrs[k]); (kids || []).forEach(function (c) { n.append(c); }); return n; }
  function host(u) { try { return new URL(u, location.href).host; } catch (e) { return u; } }
  function own(u) { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } }

  var input = el('input', { type: 'file', accept: 'image/*', hidden: '' });
  var pick = el('button', { type: 'button', class: 'btn outline' }, [S.pick || 'Choose an image']);
  var go = el('button', { type: 'button', class: 'btn' }, [S.btn || 'Process the image']);
  var cv = el('canvas', { class: 'proofcv' }); cv.style.display = 'none';
  var stat = el('p', { class: 'stat' }, [S.idle || '']);
  var big = el('div', { class: 'proofnums' });
  var list = el('ul', { class: 'proofl' });
  var note = el('p', { class: 'stat', style: 'color:var(--muted)' });
  box.append(el('div', { class: 'bar' }, [pick, go]), input, cv, stat, big, note, list, el('h3', { class: 'proofh' }, [S.loaded_h || '']), el('ul', { class: 'proofl', id: 'loaded' }));

  function fill(ul, rows) {
    ul.textContent = '';
    rows.forEach(function (r) { var li = el('li'); li.append(el('b', {}, [own(r.url) ? (S.own || 'This site') : (S.ext || 'Third party')]), ' ', r.kind + ' · ' + host(r.url)); ul.append(li); });
  }
  function showLoaded() {
    var seen = {}, rows = [];
    (performance.getEntriesByType('resource') || []).forEach(function (e) { var h = host(e.name); if (!seen[h]) { seen[h] = 1; rows.push({ kind: e.initiatorType || 'resource', url: e.name }); } });
    fill(document.getElementById('loaded'), rows);
  }
  showLoaded();

  var img = null;
  pick.onclick = function () { input.click(); };
  input.onchange = function () {
    var f = input.files && input.files[0]; if (!f) return;
    var u = URL.createObjectURL(f), im = new Image();
    im.onload = function () { img = im; stat.textContent = (S.size || 'image size') + ': ' + im.naturalWidth + '×' + im.naturalHeight + ' · ' + Math.round(f.size / 1024) + ' KB'; };
    im.src = u;
  };
  go.onclick = function () {
    if (!img) { stat.textContent = S.noimg || ''; return; }
    var t0 = now(), w = Math.min(img.naturalWidth, 1600), h = Math.round(img.naturalHeight * w / img.naturalWidth);
    cv.width = w; cv.height = h; var x = cv.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h), p = d.data;
    for (var i = 0; i < p.length; i += 4) { var g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0); cv.style.display = ''; cv.style.maxWidth = '100%'; cv.style.height = 'auto';
    cv.toBlob(function () {
      setTimeout(function () {             // give any background request a moment to show up
        var seen = log.filter(function (r) { return r.t >= t0; });
        var bytes = seen.reduce(function (a, r) { return a + r.bytes; }, 0);
        big.textContent = '';
        big.append(el('div', {}, [el('b', {}, [String(seen.length)]), el('span', {}, [S.reqs || ''])]), el('div', {}, [el('b', {}, [String(bytes)]), el('span', {}, [S.bytes || ''])]));
        stat.textContent = S.result || '';
        note.textContent = seen.length ? (S.found || '') + ' ' + (S.analytics || '') : (S.none || '');
        fill(list, seen); showLoaded();
      }, 900);
    }, 'image/jpeg', 0.9);
  };
})();
