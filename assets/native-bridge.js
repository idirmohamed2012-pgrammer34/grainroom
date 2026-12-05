/* Grainroom Android bridge. Only included in the app build (scripts/build-app.mjs).
 * The Android WebView cannot save "<a download>" blob links, so we catch them, write the file to the app
 * cache with the Capacitor Filesystem plugin and open the Android share sheet ("Save to device", Drive, ...). */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.nativePromise) return;

  function toast(msg) {
    try {
      var t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:86vw;padding:10px 16px;' +
        'background:#222;color:#fff;border-radius:10px;font:14px system-ui,sans-serif;z-index:2147483647;box-shadow:0 4px 18px rgba(0,0,0,.4)';
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 2600);
    } catch (e) {}
  }

  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }

  function safeName(n) {
    n = String(n || 'grainroom-file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
    return n || 'grainroom-file';
  }

  var busy = false;
  async function saveAndShare(href, name) {
    if (busy) return; busy = true;
    try {
      var blob = await (await fetch(href)).blob();
      var data = await blobToBase64(blob);
      var path = 'exports/' + Date.now() + '-' + safeName(name);
      var w = await C.nativePromise('Filesystem', 'writeFile', { path: path, data: data, directory: 'CACHE', recursive: true });
      await C.nativePromise('Share', 'share', { title: safeName(name), url: w.uri, dialogTitle: 'Save or share' });
    } catch (e) {
      var m = e && e.message ? String(e.message) : '';
      if (!/cancel/i.test(m)) toast('Could not save the file' + (m ? ': ' + m : ''));
    } finally { busy = false; }
  }

  function isBlobDownload(a) {
    return a && a.tagName === 'A' && a.hasAttribute('download') && /^(blob:|data:)/.test(a.href || '');
  }

  // programmatic a.click() (what the editor and the tools use)
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (isBlobDownload(this)) { saveAndShare(this.href, this.getAttribute('download')); return; }
    return origClick.apply(this, arguments);
  };
  // real taps on a download link
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (isBlobDownload(a)) { e.preventDefault(); e.stopPropagation(); saveAndShare(a.href, a.getAttribute('download')); }
  }, true);
})();
