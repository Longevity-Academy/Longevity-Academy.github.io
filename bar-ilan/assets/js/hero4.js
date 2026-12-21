/* Hero with five review options, ported from site-v3 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var heroEl = $('.v4-hero'); if (!heroEl) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var root = document.documentElement, hdr = $('.hdr');
  function navH() { if (hdr && hdr.offsetHeight) heroEl.style.setProperty('--nav-h', hdr.offsetHeight + 'px'); }
  navH(); window.addEventListener('resize', navH); window.addEventListener('load', navH);

  var hvids = $$('.v4-hv video', heroEl);
  var phone = window.matchMedia('(max-width: 760px)').matches;
  var qs = new URLSearchParams(location.search);
  if (qs.has('clean')) root.classList.add('no-v4-review');
  function playV(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function activeVids() { return hvids.filter(function (v) { return v.closest('.v4-hv-' + heroEl.getAttribute('data-hero')) && v.offsetParent !== null; }); }
  function setHero(name) {
    if (!$('.v4-hv-' + name, heroEl)) name = 'courses';
    heroEl.setAttribute('data-hero', name);
    $$('.v4-review-opts button', heroEl).forEach(function (b) { b.classList.toggle('on', b.dataset.set === name); });
    hvids.forEach(function (v) { if (!v.closest('.v4-hv-' + name) && !v.paused) v.pause(); });
    activeVids().forEach(function (v) {
      if (!v.getAttribute('src')) {
        var m = phone && v.dataset.hsrcM;
        if (m && v.dataset.posterM) v.poster = v.dataset.posterM;
        v.muted = true; v.src = m || v.dataset.hsrc;
      }
      if (!saveData) playV(v);
    });
    heroEl.dispatchEvent(new CustomEvent('herochange'));
  }
  var ORDER = ['nadav', 'live', 'science', 'courses', 'cert'], EVERY = 8000, rvTimer = null;
  var rvBar = $('.v4-review', heroEl), rvPlay = $('.js-rplay', heroEl), rvState = $('.js-rstate', heroEl);
  function nextHero() {
    var i = ORDER.indexOf(heroEl.getAttribute('data-hero'));
    heroEl.classList.add('swap'); setHero(ORDER[(i + 1) % ORDER.length]);
  }
  function setAuto(on) {
    clearInterval(rvTimer); rvTimer = on ? setInterval(nextHero, EVERY) : null;
    if (!rvBar) return;
    rvBar.classList.toggle('auto', on);
    rvPlay.textContent = on ? 'Pause' : 'Play'; rvPlay.setAttribute('aria-pressed', String(on));
    rvState.textContent = on ? '· changes every 8 s' : '· click an option';
  }
  $$('.v4-review-opts button', heroEl).forEach(function (b) { b.addEventListener('click', function () { setAuto(false); heroEl.classList.add('swap'); setHero(b.dataset.set); }); });
  if (rvPlay) rvPlay.addEventListener('click', function () { var on = !rvTimer; if (on) nextHero(); setAuto(on); });
  setHero(qs.get('hero') || heroEl.getAttribute('data-hero'));
  setAuto(qs.has('rotate'));
  if (!saveData) {
    var tryPlay = function () { activeVids().forEach(playV); };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tryPlay(); });
    ['touchstart', 'click'].forEach(function (e) { window.addEventListener(e, tryPlay, { once: true, passive: true }); });
  }

  var COURSES = ['The Science of Longevity – What Actually Extends Life?', 'Food as Medicine – Nutrition for Lifelong Health', 'Habits That Shape Health – Behavior Change and Longevity', 'Sleep, Stress, and Healthy Aging', 'Purpose, Meaning, and Emotional Wellbeing', 'Social Connection and Longevity'];
  $$('.js-montage', heroEl).forEach(function (v) {
    var box = v.closest('.v4-hv'), last = -1;
    v.addEventListener('timeupdate', function () {
      var i = Math.max(0, Math.min(5, Math.floor((v.currentTime + 0.2) / 2.2)));
      if (i === last) return; last = i;
      $('.js-cno', box).textContent = 'Course ' + (i + 1);
      $('.js-ctitle', box).textContent = COURSES[i];
      $$('.v4-tick-bars i', box).forEach(function (b, k) { b.classList.toggle('on', k <= i); });
    });
  });

  var heroIn = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { heroIn = es[0].isIntersecting; }, { threshold: 0.1 }).observe(heroEl);
  var sci = $('#v4sci');
  if (sci) {
    var orbits = [
      { r: 52, inc: 68, rot: -20, n: [1], sp: 0.20 },
      { r: 74, inc: 62, rot: 16, n: [2, 3, 4], sp: -0.12 },
      { r: 95, inc: 70, rot: -7, n: [5, 6], sp: 0.08 }
    ];
    var back = $('.v4-sci-back', sci), front = $('.v4-sci-front', sci), box = $('.v4-sci-nodes', sci), nodes = [];
    var bh = '<circle r="99.500"/>', fh = '';
    orbits.forEach(function (o, oi) {
      o.ry = o.r * Math.cos(o.inc * Math.PI / 180); o.phi = o.rot * Math.PI / 180;
      bh += '<path transform="rotate(' + o.rot + ')" d="M' + (-o.r) + ',0 A' + o.r + ',' + o.ry + ' 0 0 1 ' + o.r + ',0"/>';
      fh += '<path transform="rotate(' + o.rot + ')" d="M' + o.r + ',0 A' + o.r + ',' + o.ry + ' 0 0 1 ' + (-o.r) + ',0"/>';
      o.n.forEach(function (num, k) {
        var el = document.createElement('b'); el.textContent = num; box.appendChild(el);
        nodes.push({ el: el, o: o, a0: (k / o.n.length) * Math.PI * 2 + oi * 1.1 + 0.6 });
      });
    });
    back.innerHTML = bh; front.innerHTML = fh;
    var draw = function (t) {
      var size = sci.offsetWidth; if (!size) return;
      nodes.forEach(function (n) {
        var th = n.a0 + t * n.o.sp, d = Math.sin(th);
        var x = n.o.r * Math.cos(th), y = n.o.ry * d;
        var X = (x * Math.cos(n.o.phi) - y * Math.sin(n.o.phi)) * size / 200, Y = (x * Math.sin(n.o.phi) + y * Math.cos(n.o.phi)) * size / 200;
        n.el.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px) scale(' + (1 + 0.16 * d).toFixed(3) + ')';
        n.el.style.opacity = (0.62 + 0.19 * (d + 1)).toFixed(2);
        n.el.style.zIndex = d > 0 ? 4 : 1;
      });
    };
    var t0 = performance.now();
    var loop = function (now) {
      if (heroEl.getAttribute('data-hero') === 'science' && heroIn) draw((now - t0) / 1000);
      requestAnimationFrame(loop);
    };
    draw(0);
    if (reduce) { heroEl.addEventListener('herochange', function () { draw(0); }); window.addEventListener('resize', function () { draw(0); }); }
    else requestAnimationFrame(loop);
  }
})();
