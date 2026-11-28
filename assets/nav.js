/* Mega-menu for the tools header. */
(function () {
  'use strict';
  var btns = [].slice.call(document.querySelectorAll('.ddb'));
  function closeAll(except) { btns.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); var m = b.nextElementSibling; if (m) m.hidden = true; } }); }
  btns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var open = b.getAttribute('aria-expanded') === 'true'; closeAll(b);
      b.setAttribute('aria-expanded', open ? 'false' : 'true'); b.nextElementSibling.hidden = open;
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.mega')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
})();
