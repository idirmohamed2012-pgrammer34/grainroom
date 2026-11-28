/* Grainroom visual effects: scroll reveal + cursor spotlight. Decorative only. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.card,.tgrid a,.steps li,details,.toolbox,.cta-band,section.block h2,.features .card';
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('fx');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
    var i = 0;
    document.querySelectorAll(SEL).forEach(function (n) { n.classList.add('fx-reveal'); n.style.setProperty('--d', (i++ % 4) * 0.06 + 's'); io.observe(n); });
    setTimeout(function () { document.querySelectorAll('.fx-reveal:not(.in)').forEach(function (n) { var r = n.getBoundingClientRect(); if (r.top < innerHeight) n.classList.add('in'); }); }, 1200);
  }
  document.addEventListener('pointermove', function (e) {
    var t = e.target.closest && e.target.closest('.card,.tgrid a'); if (!t) return;
    var r = t.getBoundingClientRect(); t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
})();
