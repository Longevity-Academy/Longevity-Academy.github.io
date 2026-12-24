/* Bar-Ilan x Longevity Life Academy: Meta measurement for this page.
 * 2026-12-24. One browser Pixel event plus one server copy per PageView, ViewContent and Lead,
 * sharing one event_id so Meta counts each pair once. Page behavior (buttons, form steps,
 * course views, scroll, sections, FAQ, WhatsApp, time on page) is sent as browser custom events.
 *
 * Read-only towards the lead form: nothing here changes its fields, validation, payload or the
 * CRM request. The Lead event fires only after bi.js has confirmed the request (lead_form_submit).
 * Gate: production address only, LLA_CONFIG.releaseTags, and the same consent decision that loads
 * the tag container. A decline stops every event. Tester devices and qa=1 stay silent.
 * The tag container also calls PageView and Lead without an event_id: this file owns those two,
 * so the container's copies are merged into the same event instead of being counted twice.
 */
(function (root) {
  'use strict';
  if (root.BI_META) return;
  var doc = root.document, loc = root.location, CFG = root.LLA_CONFIG || {};
  var PIXEL = '1440305917310328';
  var RELAY = 'https://lla-ac-events.vercel.app/api/meta/capi';
  var RELEASE = 'bi-meta-20261224-1';
  var CONTENT = {content_name: 'Bar-Ilan Longevity Advisor Certificate',
    content_ids: ['bar-ilan-longevity-certificate'], content_type: 'product', content_category: 'bar-ilan'};
  var query = new URLSearchParams(loc.search);
  var test = /^TEST\d{3,10}$/.test(query.get('meta_test') || '') ? query.get('meta_test') : '';
  var pageId = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  var pvId = 'bi_pv_' + pageId, vcId = 'bi_vc_' + pageId;
  var started = false, pvSent = false, leadDone = false, foreign = false;
  var pending = [], receipts = [], log = [], merged = [];

  function get(store, key) { try { return root[store].getItem(key) || ''; } catch (_) { return ''; } }
  function set(store, key, v) { try { root[store].setItem(key, v); } catch (_) {} }
  function cookie(name) {
    var m = String(doc.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
    return m ? m[1] : '';
  }
  function setCookie(name, v) {
    try { doc.cookie = name + '=' + v + '; domain=.longevitylifeacademy.com; path=/; max-age=7776000; SameSite=Lax; Secure'; } catch (_) {}
  }
  function place() {
    return loc.origin === 'https://www.longevitylifeacademy.com' &&
      (loc.pathname === '/bar-ilan/' || loc.pathname === '/bar-ilan/index.html') && CFG.releaseTags === true;
  }
  function mode() {
    if (!place()) return 'off';
    if (query.get('qa') === '1' || query.get('llatest') === '1' || get('localStorage', 'lla_tester') === '1') return 'off';
    if (get('localStorage', 'bi_consent') === 'none') return 'off';
    if (!started) return 'off';
    return test ? 'test' : 'live';
  }

  /* visitor id shared with the rest of longevitylifeacademy.com */
  function xid() {
    var x = get('localStorage', 'lla_xid_v1'), c = cookie('lla_xid');
    if (!/^lla[a-z0-9]{8,40}$/.test(c)) c = '';
    if (!x && c) { x = c; set('localStorage', 'lla_xid_v1', x); }
    if (!x) { x = 'lla' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); set('localStorage', 'lla_xid_v1', x); }
    if (c !== x) setCookie('lla_xid', x);
    return x;
  }
  /* click id: cookie first, then the stored first-landing click, then the fbclid in this URL.
     An older stored click never replaces a new click in the URL. */
  function clickId() {
    var raw = /[?&]fbclid=([^&#]+)/.exec(loc.search), value = raw ? raw[1] : '';
    try { value = decodeURIComponent(value); } catch (_) {}
    return /^[A-Za-z0-9_-]+$/.test(value) ? value : '';
  }
  function validFbc(value) {
    var m = /^fb\.\d+\.(\d{13})\.([A-Za-z0-9_-]+)$/.exec(value || '');
    return m && Number(m[1]) <= Date.now() + 300000 && Date.now() - Number(m[1]) < 90 * 86400000 ? m : null;
  }
  function fbc() {
    var click = clickId(), current = cookie('_fbc'), c = validFbc(current);
    if (c && (!click || c[2] === click)) return current;
    var saved = null; try { saved = JSON.parse(get('localStorage', 'lla_fbc_v1') || 'null'); } catch (_) {}
    var s = saved && validFbc(saved.v);
    if (s && (!click || s[2] === click)) return saved.v;
    if (!click) return '';
    var value = 'fb.1.' + Date.now() + '.' + click;
    set('localStorage', 'lla_fbc_v1', JSON.stringify({v: value, raw: click, ts: Date.now()}));
    setCookie('_fbc', value);
    return value;
  }
  function fbp() {
    var v = cookie('_fbp');
    if (/^fb\.\d+\.\d+\.\d+$/.test(v)) { set('localStorage', 'lla_fbp_v1', v); return v; }
    v = get('localStorage', 'lla_fbp_v1');
    return /^fb\.\d+\.\d+\.\d+$/.test(v) ? v : '';
  }
  function letters(s) { return String(s || '').toLowerCase().replace(/[^a-z]/g, ''); }

  /* identity from the confirmed request (read only), used for matching on the Lead pair */
  function leadIdentity() {
    var out = {email: '', phone: '', fn: '', ln: '', st: '', country: ''};
    try {
      var f = doc.getElementById('lead-form'); if (!f) return out;
      var v = function (n) { var el = f.elements[n]; return el && el.value ? String(el.value).trim() : ''; };
      var parts = v('name').split(/\s+/);
      out.email = v('email').toLowerCase();
      var ph = root.LLA_US && root.LLA_US.validatePhone ? root.LLA_US.validatePhone(v('phone')) : null;
      out.phone = ph && ph.ok && ph.e164 ? String(ph.e164).replace(/\D/g, '') : '';
      out.fn = letters(parts[0]); out.ln = letters(parts.slice(1).join(''));
      out.st = v('state').toLowerCase(); out.country = 'us';
    } catch (_) {}
    return out;
  }
  function isTesterEmail(e) {
    e = String(e || '').trim().toLowerCase();
    return /@(example\.(com|org|net)|test\.com|mailinator\.com|eteacher[a-z0-9-]*\.[a-z.]+|gita-?agency\.[a-z.]+)$/.test(e) || /gitter/.test(e);
  }

  /* server copies */
  var ip6 = '';
  function learnIp6() {
    try {
      root.fetch('https://eteacher-leads-proxy.gitter-omri.workers.dev/cdn-cgi/trace', {cache: 'no-store', credentials: 'omit'})
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) { var m = /^ip=([0-9A-Fa-f:]{3,45})$/m.exec(t || ''); if (m && m[1].indexOf(':') > 0) ip6 = m[1]; })
        .catch(function () {});
    } catch (_) {}
  }
  function send(item, attempt) {
    if (mode() === 'off') return;
    if (ip6) item.client_ip_v6 = ip6;
    item.fbp = fbp(); item.fbc = fbc(); item.fbclid = clickId();
    try {
      root.fetch(RELAY, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(item), keepalive: true})
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            var ok = response.ok && body.ok === true && Number(body.events_received) >= 1;
            receipts.push({event_name: item.event_name, event_id: item.event_id, status: ok ? 'accepted' : 'rejected', http_status: response.status});
            if (!ok && (response.status >= 500 || response.status === 429) && attempt < 3)
              root.setTimeout(function () { send(item, attempt + 1); }, 1500 * attempt);
          });
        }).catch(function () {
          receipts.push({event_name: item.event_name, event_id: item.event_id, status: 'network_error'});
          if (attempt < 3) root.setTimeout(function () { send(item, attempt + 1); }, 1500 * attempt);
        });
    } catch (_) {}
  }
  function flush() { var batch = pending; pending = []; batch.forEach(function (item) { send(item, 1); }); }
  /* wait up to 4 more seconds for the Pixel to set its browser id, so the server copy carries it */
  function soon(tries) {
    if (fbp() || tries <= 0 || mode() === 'test') { flush(); return; }
    root.setTimeout(function () { soon(tries - 1); }, 500);
  }
  /* The server copy leaves 1.5 s after the Pixel copy so it can carry the browser id the Pixel just set.
     It leaves at once when the page is being left. */
  function server(name, id, who, now) {
    var out = who || {};
    out.external_id = xid();
    out.event_name = name; out.event_id = id;
    out.event_time = Math.floor(Date.now() / 1000);
    out.url = loc.href; out.referrer = doc.referrer || '';
    out.user_agent = root.navigator.userAgent; out.release = RELEASE;
    if (name !== 'PageView') {
      out.content_name = CONTENT.content_name; out.content_ids = CONTENT.content_ids;
      out.content_type = CONTENT.content_type;
    }
    if (test) out.test_event_code = test;
    pending.push(out);
    if (now) flush(); else root.setTimeout(function () { soon(8); }, 1500);
  }

  /* browser Pixel: this file owns the stub so every call passes through filter() */
  function filter(a) {
    var kind = a[0];
    if (kind !== 'track' && kind !== 'trackCustom' && kind !== 'trackSingle' && kind !== 'trackSingleCustom') return true;
    if (mode() !== 'live') return false;
    var mine = a[3] && a[3].__bi === true;
    if (mine) { delete a[3].__bi; return true; }
    if (kind === 'track' && a[1] === 'PageView') {
      if (pvSent) { merged.push('PageView'); return false; }   /* container copy of the PageView already sent */
      pvSent = true; a[3] = {eventID: pvId}; server('PageView', pvId); note('PageView', pvId); return true;
    }
    if (kind === 'track' && a[1] === 'Lead') {
      merged.push('Lead'); lead();                    /* fires the paired Lead once; the container copy is dropped */
      return false;
    }
    return true;
  }
  function ensureFbq(load) {
    if (root.fbq) { foreign = !root.fbq.__bi; return; }
    var n = root.fbq = function () {
      var a = Array.prototype.slice.call(arguments);
      if (filter(a) === false) return;
      n.callMethod ? n.callMethod.apply(n, a) : n.queue.push(a);
    };
    if (!root._fbq) root._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; n.__bi = true;
    if (!load) return;
    var t = doc.createElement('script'); t.async = true; t.src = 'https://connect.facebook.net/en_US/fbevents.js';
    var s = doc.getElementsByTagName('script')[0]; s.parentNode.insertBefore(t, s);
  }
  function newId(kind) { return 'bi_' + kind + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }
  function note(name, id, data) { log.push({t: Date.now(), event_name: name, event_id: id || '', data: data || null}); if (log.length > 200) log.shift(); }
  function leadData() {
    var d = {content_name: CONTENT.content_name, content_ids: CONTENT.content_ids, content_type: CONTENT.content_type,
      content_category: CONTENT.content_category};
    var src = formSource; if (src) d.cta_text = src;
    return d;
  }
  function pixel(kind, name, data, id) {
    if (mode() !== 'live' || foreign || !root.fbq) return;
    var opt = {__bi: true}; if (id) opt.eventID = id;
    try { root.fbq(kind, name, data || {}, opt); } catch (_) {}
  }
  /* custom behavior events: browser only (the relay accepts PageView, ViewContent and Lead) */
  function custom(name, data) {
    var id = newId('ev');
    data = data || {}; data.content_category = 'bar-ilan';
    pixel('trackCustom', name, data, id); note(name, id, data);
  }

  function start() {
    if (started || !place()) return;
    if (get('localStorage', 'bi_consent') === 'none') return;
    started = true;
    if (mode() !== 'live') {            /* tester device, qa=1 or test mode: no browser events at all, the container's included */
      ensureFbq(false);
      if (mode() === 'test') {          /* test mode: server copies only, tagged with the test code */
        learnIp6(); pvSent = true; server('PageView', pvId); server('ViewContent', vcId);
      }
      return;
    }
    learnIp6();
    ensureFbq(true);
    if (foreign) return;                /* another Pixel bootstrap is already on the page: stay out of its way */
    try { root.fbq('init', PIXEL); } catch (_) {}   /* identity is attached once, on the confirmed request */
    if (!pvSent) { pvSent = true; pixel('track', 'PageView', {}, pvId); server('PageView', pvId); note('PageView', pvId); }
    pixel('track', 'ViewContent', CONTENT, vcId); server('ViewContent', vcId); note('ViewContent', vcId);
    behavior();
  }

  function lead() {
    if (leadDone || foreign || mode() === 'off') return;
    var who = leadIdentity();
    if (isTesterEmail(who.email)) { set('localStorage', 'lla_tester', '1'); pending = []; return; }
    leadDone = true;
    var id = newId('lead');
    if (mode() === 'live' && !foreign && root.fbq) {
      var ud = {external_id: xid()};
      if (who.email) ud.em = who.email; if (who.phone) ud.ph = who.phone;
      if (who.fn) ud.fn = who.fn; if (who.ln) ud.ln = who.ln;
      if (who.st) ud.st = who.st; ud.country = 'us';
      try { root.fbq('init', PIXEL, ud); } catch (_) {}
      pixel('track', 'Lead', leadData(), id);
    }
    server('Lead', id, who, true); note('Lead', id);
  }

  /* the page already reports these to its dataLayer; listen there (read only) */
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null, formSource = '', formOpen = false;
  function onData(o) {
    if (!o || typeof o !== 'object' || typeof o.event !== 'string') return;
    if (seen) { if (seen.has(o)) return; seen.add(o); }
    var ev = o.event;
    if (ev === 'gtm.js') { start(); return; }
    if (ev === 'form_open') { formSource = String(o.source || '').slice(0, 60); formOpen = true; custom('BI_Form_Open', {cta_text: formSource}); return; }
    if (ev === 'course_open') { custom('BI_Course_Open', {course: String(o.course || '')}); return; }
    if (ev === 'lead_form_submit') { lead(); return; }
    if (ev === 'bi_lead_rejected') { custom('BI_Form_Error', {crm_status: String(o.crm_status || '')}); return; }
  }
  var dl = root.dataLayer = root.dataLayer || [];
  function hook() {
    if (dl.push && dl.push.__bi) return;
    var prev = dl.push;
    var mine = function () {
      var r = prev.apply(dl, arguments);
      for (var i = 0; i < arguments.length; i++) { try { onData(arguments[i]); } catch (_) {} }
      return r;
    };
    mine.__bi = true; dl.push = mine;
  }
  hook();
  /* the tag container replaces dataLayer.push when it loads: keep listening afterwards */
  var rehooks = 0, rehook = root.setInterval(function () { hook(); if (++rehooks > 120) root.clearInterval(rehook); }, 500);
  for (var i = 0; i < dl.length; i++) { try { onData(dl[i]); } catch (_) {} }

  /* behavior: where people click, how far they get, where they stop */
  var wired = false;
  function behavior() {
    if (wired) return; wired = true;
    function where(el) { var p = el.closest('section[id],footer,header,[id]'); return p ? (p.id || p.tagName.toLowerCase()) : ''; }
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var cta = t.closest('[data-open-form]');
      if (cta) { custom('BI_CTA_Click', {cta_text: (cta.textContent || '').trim().slice(0, 60), cta_location: where(cta)}); return; }
      var wa = t.closest('a[href*="wa.me"]');
      if (wa) { custom('BI_WhatsApp_Click', {cta_location: where(wa)}); return; }
      var a = t.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href') || '';
        if (/^https?:/i.test(href) && a.hostname !== loc.hostname) custom('BI_Outbound_Click', {link_host: a.hostname, cta_location: where(a)});
        else if (href.charAt(0) === '#' && href.length > 1) custom('BI_Nav_Click', {target: href.slice(1), cta_location: where(a)});
      }
    }, true);

    /* form steps: which field they started on, the last field they completed, and whether they left */
    var form = doc.getElementById('lead-form'), begun = false, done = {}, last = '', abandoned = false;
    function fields() { return Object.keys(done).join(','); }
    if (form) {
      form.addEventListener('input', function (e) {
        var n = e.target && e.target.name; if (!n || begun) return;
        begun = true; custom('BI_Form_Start', {first_field: n, cta_text: formSource});
      }, true);
      form.addEventListener('change', function (e) {
        var el = e.target, n = el && el.name; if (!n || /^(utm_|gclid|fbclid|topic)/.test(n)) return;
        var filled = el.type === 'checkbox' ? el.checked : !!String(el.value || '').trim();
        if (!filled || done[n]) return;
        done[n] = 1; last = n; custom('BI_Form_Field', {field: n, fields_completed: Object.keys(done).length});
      }, true);
      form.addEventListener('submit', function () { custom('BI_Form_Submit_Attempt', {fields_completed: Object.keys(done).length, fields: fields()}); }, true);
    }
    function abandon() {
      if (!begun || leadDone || abandoned) return;
      abandoned = true; custom('BI_Form_Abandon', {last_field: last, fields_completed: Object.keys(done).length, fields: fields()});
    }
    var modal = doc.getElementById('modal');
    if (modal && 'MutationObserver' in root) new MutationObserver(function () {
      if (modal.hidden && formOpen) {
        formOpen = false;
        if (!leadDone) custom('BI_Form_Close', {started: begun ? 1 : 0, last_field: last, fields_completed: Object.keys(done).length});
      }
    }).observe(modal, {attributes: true, attributeFilter: ['hidden']});
    root.addEventListener('pagehide', abandon);

    /* scroll depth and sections seen */
    var marks = [25, 50, 75, 90], hit = {}, tick = false;
    function depth() {
      tick = false;
      var h = doc.documentElement.scrollHeight - root.innerHeight; if (h <= 0) return;
      var p = Math.round(root.scrollY / h * 100);
      marks.forEach(function (m) { if (p >= m && !hit[m]) { hit[m] = 1; custom('BI_Scroll_Depth', {depth: m}); } });
    }
    root.addEventListener('scroll', function () { if (!tick) { tick = true; root.requestAnimationFrame(depth); } }, {passive: true});
    if ('IntersectionObserver' in root) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); custom('BI_Section_View', {section: e.target.id}); } });
      }, {rootMargin: '-45% 0px -45% 0px', threshold: 0});   /* counted when the section reaches the middle of the screen */
      ['audience', 'learn', 'journey', 'method', 'insights', 'about', 'barilan', 'tuition', 'eteacher', 'register', 'faq'].forEach(function (id) {
        var el = doc.getElementById(id); if (el) io.observe(el);
      });
    }
    /* FAQ questions opened */
    Array.prototype.slice.call(doc.querySelectorAll('.faq details')).forEach(function (x) {
      x.addEventListener('toggle', function () {
        if (!x.open) return; var s = x.querySelector('summary');
        custom('BI_FAQ_Open', {question: s ? (s.textContent || '').trim().slice(0, 80) : ''});
      });
    });
    /* engaged time, counted only while the tab is visible */
    var secs = 0, steps = [15, 30, 60, 120, 300];
    root.setInterval(function () {
      if (doc.visibilityState !== 'visible') return;
      secs += 5;
      if (steps.length && secs >= steps[0]) custom('BI_Time_On_Page', {seconds: steps.shift()});
    }, 5000);
  }

  /* a later decline also stops the Pixel's own automatic events; a later accept restores them */
  doc.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-consent]') : null; if (!b) return;
    root.setTimeout(function () {
      var v = get('localStorage', 'bi_consent');
      try { if (root.fbq && root.fbq.__bi) root.fbq('consent', v === 'none' ? 'revoke' : 'grant'); } catch (_) {}
      if (v === 'none') pending = [];
    }, 0);
  }, true);

  root.BI_META = {release: RELEASE, mode: mode, receipts: receipts, log: log, merged: merged, flush: flush, start: start};
  root.addEventListener('pagehide', flush);
  doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') flush(); });
  /* a returning visitor who already accepted: bi.js loads the tags on its own; this covers the same case */
  if (get('localStorage', 'bi_consent') === 'all') {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, {once: true}); else start();
  }
})(window);
