/* Bar-Ilan x Longevity Life Academy: page interactions (one script). */
(function () {
  'use strict';
  var d = document, root = d.documentElement, CFG = window.LLA_CONFIG || {};
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = function () { return window.innerWidth > 820; };
  window.__biReady = true;

  /* header + mobile menu */
  var hdr = $('.hdr'), mbtn = $('.mbtn'), mnav = $('#mnav');
  function setMenu(open) {
    mnav.classList.toggle('open', open);
    mnav.setAttribute('aria-hidden', String(!open));
    mbtn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('menu-open', open);
  }
  mbtn.addEventListener('click', function () { setMenu(!mnav.classList.contains('open')); });
  $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* reveal */
  var rv = $$('[data-rv]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* lazy video: plays only while on screen */
  function load(v) { if (!v.src && v.dataset.src) { v.src = v.dataset.src; } }
  if ('IntersectionObserver' in window && !reduce) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { load(v); v.style.opacity = 1; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else { v.pause(); }
      });
    }, { threshold: 0.35 });
    $$('video[data-auto]').forEach(function (v) { v.style.opacity = 0; v.style.transition = 'opacity .6s'; vio.observe(v); });
    /* course cards: film plays on hover (desktop) */
    $$('.ccard').forEach(function (c) {
      var v = $('video', c); if (!v) return;
      c.addEventListener('mouseenter', function () { if (!desk()) return; load(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); c.classList.add('playing'); });
      c.addEventListener('mouseleave', function () { v.pause(); c.classList.remove('playing'); });
    });
  }

  /* goals: show all on phone */
  var goals = $('#goals'), more = $('.more-btn');
  if (more) more.addEventListener('click', function () { goals.classList.add('open'); $$('li', goals).forEach(function (li) { li.classList.add('in'); }); });

  /* tuition: secondary details open on desktop */
  if (desk()) $$('details[data-desk-open]').forEach(function (x) { x.open = true; });

  /* faq: one open at a time */
  var faqs = $$('.faq details');
  faqs.forEach(function (x) { x.addEventListener('toggle', function () { if (x.open) faqs.forEach(function (o) { if (o !== x) o.open = false; }); }); });

  /* count-up */
  var counts = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, t0 = null;
        function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counts.forEach(function (el) { cio.observe(el); });
  }

  /* modals */
  var lastFocus = null, openCount = 0;
  function lock(on) { openCount = Math.max(0, openCount + (on ? 1 : -1)); root.classList.toggle('modal-open', openCount > 0); }
  var modal = $('#modal'), slot = $('.mslot', modal), formbox = $('#formbox'), formhome = $('#formhome');
  function openForm(src) {
    if (!modal.hidden) return;
    closeCourse(); setMenu(false);
    lastFocus = d.activeElement;
    slot.appendChild(formbox); modal.hidden = false; lock(true);
    var topic = $('#lead-form [name=topic]'); if (topic) topic.value = src || '';
    var f = $('#f-name'); if (f && !$('#lead-form').hidden) setTimeout(function () { f.focus(); }, 60);
    push('form_open', { source: src || '' });
  }
  function closeForm() {
    if (modal.hidden) return;
    modal.hidden = true; formhome.appendChild(formbox); lock(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  d.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-form]');
    if (t) { e.preventDefault(); openForm((t.textContent || '').trim().slice(0, 60)); }
  });
  $('.mx', modal).addEventListener('click', closeForm);
  modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeForm(); });

  var cmodal = $('#cmodal'), cbody = $('.cm-body', cmodal);
  function openCourse(n) {
    var src = $('#cd-' + n); if (!src) return;
    lastFocus = d.activeElement;
    cbody.innerHTML = src.innerHTML + '<div class="cm-foot"><button class="btn" type="button" data-open-form>Request program information <svg aria-hidden="true"><use href="#arr"/></svg></button></div>';
    $$('img', cbody).forEach(function (im) { im.loading = 'eager'; });
    cmodal.hidden = false; cmodal.scrollTop = 0; lock(true);
    $('.cm-x', cmodal).focus();
    push('course_open', { course: n });
  }
  function closeCourse() {
    if (cmodal.hidden) return;
    cmodal.hidden = true; cbody.innerHTML = ''; lock(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-course]').forEach(function (b) { b.addEventListener('click', function () { openCourse(b.dataset.course); }); });
  $$('[data-cclose]', cmodal).forEach(function (b) { b.addEventListener('click', closeCourse); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeForm(); closeCourse(); setMenu(false); } });

  /* form */
  function push(ev, o) { o = o || {}; o.event = ev; (window.dataLayer = window.dataLayer || []).push(o); }
  var form = $('#lead-form'), thanks = $('#thanks');
  var qs = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'].forEach(function (k) {
    var i = $('[name=' + k + ']', form); if (i && qs.get(k)) i.value = qs.get(k);
  });
  function check(el) {
    var ok = el.type === 'checkbox' ? el.checked : !!el.value.trim();
    if (ok && el.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
    if (ok && el.type === 'tel') ok = el.value.replace(/\D/g, '').length >= 7;
    var box = el.closest('.fld'), err = box ? $('.err', box) : $('.consent-err', form);
    if (box) box.classList.toggle('bad', !ok);
    if (err) err.textContent = ok ? '' : (el.dataset.msg || 'Required.');
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  $$('[required]', form).forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value || el.type === 'checkbox') check(el); });
    el.addEventListener('change', function () { check(el); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = $$('[required]', form).filter(function (el) { return !check(el); });
    if (bad.length) { bad[0].focus(); return; }
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    data.page = location.href;
    function done() { form.hidden = true; thanks.hidden = false; thanks.focus(); push('lead_submit', { background: data.background, timing: data.timing }); }
    if (CFG.crmEndpoint) {
      fetch(CFG.crmEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(done, done);
    } else { done(); }
  });

  /* cookie consent */
  var cookie = $('.cookie'), KEY = 'bi_consent';
  function showCookie(on) { cookie.hidden = !on; root.classList.toggle('has-cookie', on); }
  function consent(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (typeof window.gtag === 'function') {
      var g = v === 'all' ? 'granted' : 'denied';
      window.gtag('consent', 'update', { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
    }
    showCookie(false);
  }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved) { if (saved === 'all') consent('all'); } else if (!qs.has('clean')) { setTimeout(function () { showCookie(true); }, 1200); }
  $$('[data-consent]', cookie).forEach(function (b) { b.addEventListener('click', function () { consent(b.dataset.consent); }); });
  $$('[data-cookie-settings]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); showCookie(true); }); });

  /* floater + whatsapp + stage path */
  var floater = $('#floater'), wa = $('.wa'), hero = $('.v4-hero'), reg = $('#register'), ftr = $('.ftr'), path = $('#path');
  var regOn = false, ftrOn = false, tick = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { regOn = es[0].isIntersecting; update(); }, { threshold: 0.12 }).observe(reg);
    new IntersectionObserver(function (es) { ftrOn = es[0].isIntersecting; update(); }, { threshold: 0.3 }).observe(ftr);
  }
  function update() {
    tick = false;
    var y = window.scrollY, past = y > (hero ? hero.offsetHeight * 0.75 : 500);
    hdr.classList.toggle('scrolled', y > 20);
    floater.classList.toggle('show', past && !regOn && !ftrOn);
    wa.classList.toggle('show', past && !ftrOn);
    if (path) {
      var r = path.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * 0.62 - r.top) / r.height));
      if (reduce) p = 1;
      path.style.setProperty('--p', p.toFixed(3));
      var lis = path.children;
      for (var i = 0; i < lis.length; i++) lis[i].classList.toggle('on', p >= (lis[i].offsetTop + 6) / r.height - 0.001);
    }
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
