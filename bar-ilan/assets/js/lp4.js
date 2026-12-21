/* lp4: popup form, floater */
(function () {
  var doc = document.documentElement;
  var modal = document.getElementById('modal'), box = document.getElementById('formbox'), home = document.getElementById('formhome');
  var slot = modal && modal.querySelector('.mslot'), last = null;
  function open(from) {
    if (!modal || !box) return;
    last = from || null; slot.appendChild(box); modal.hidden = false; doc.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    var f = box.querySelector('input:not([type=hidden])'); if (f) setTimeout(function () { f.focus(); }, 60);
    window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'lead_form_open', source: (from && (from.id || from.textContent || '').trim().slice(0, 60)) || '' });
  }
  function close() {
    if (!modal || modal.hidden) return;
    home.appendChild(box); modal.hidden = true; doc.classList.remove('modal-open'); document.body.style.overflow = '';
    if (last && last.focus) last.focus();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-open-form]');
    if (t) { e.preventDefault(); e.stopPropagation(); open(t); return; }
    if (modal && !modal.hidden && (e.target === modal || (e.target.closest && e.target.closest('.mx')))) close();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  var fl = document.getElementById('floater');
  if (fl) {
    var onScroll = function () { fl.classList.toggle('is-visible', (window.scrollY || 0) > 140); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
})();
/* lp5: layered methodology */
(function () {
  var b = document.querySelector('.build'); if (!b) return;
  var pls = [].slice.call(b.querySelectorAll('.pl')), rows = [].slice.call(b.querySelectorAll('.blist li'));
  var cur = -1, timer = null, user = false;
  function set(k) {
    cur = k; b.classList.toggle('has-on', k >= 0);
    pls.forEach(function (p) { p.classList.toggle('on', +p.dataset.k === k); });
    rows.forEach(function (r) { r.classList.toggle('on', +r.dataset.k === k); });
  }
  function start() { if (timer || user) return; timer = setInterval(function () { set((cur + 1) % 7); }, 2400); }
  function stop() { clearInterval(timer); timer = null; }
  function pick(e) { var t = e.target.closest('[data-k]'); if (!t) return; user = true; stop(); set(+t.dataset.k); }
  b.addEventListener('mouseover', pick); b.addEventListener('click', pick); b.addEventListener('focusin', pick);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { b.classList.add('in'); if (cur < 0) setTimeout(function () { if (!user) { set(0); start(); } }, 1700); else start(); }
        else stop();
      });
    }, { threshold: 0.25 }).observe(b);
  } else { b.classList.add('in'); set(0); }
})();
