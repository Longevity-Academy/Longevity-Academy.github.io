/* lp7: course detail popup */
(function () {
  var m = document.getElementById('cmodal'); if (!m) return;
  var body = m.querySelector('.cm-body'), last = null;
  function open(n, from) {
    var src = document.getElementById('cd-' + n); if (!src) return;
    body.innerHTML = src.innerHTML; last = from || null;
    m.hidden = false; document.documentElement.classList.add('cm-open');
    m.querySelector('.cm-box').scrollTop = 0; m.querySelector('.cm-x').focus();
  }
  function close() { m.hidden = true; document.documentElement.classList.remove('cm-open'); if (last) last.focus(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-course]');
    if (b) { e.preventDefault(); open(b.getAttribute('data-course'), b); return; }
    var c = e.target.closest('[data-cclose]');
    if (c && m.contains(c)) {
      var form = c.hasAttribute('data-open-form');
      e.preventDefault(); e.stopPropagation(); last = null; close();
      if (form) { var h = document.querySelector('.hdr [data-open-form]'); if (h) h.click(); }
    }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) close(); });
})();
/* course cards: poster by default, film plays on hover */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover:hover)').matches) return;
  Array.prototype.forEach.call(document.querySelectorAll('.crsg .course'), function (c) {
    var v = c.querySelector('video'); if (!v) return;
    c.addEventListener('mouseenter', function () { if (!v.src && v.dataset.src) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    c.addEventListener('mouseleave', function () { v.pause(); });
  });
})();
