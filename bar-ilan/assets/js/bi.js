/* Bar-Ilan x Longevity Life Academy: page interactions (one script). */
(function () {
  'use strict';
  var d = document, root = d.documentElement, CFG = window.LLA_CONFIG || {};
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = function () { return window.innerWidth > 820; };
  window.__biReady = true;
  function resolveJournalLink(){
    var target={'#opportunities':'audience','#certification':'barilan'}[location.hash];
    if (target && d.getElementById(target)) d.getElementById(target).scrollIntoView();
  }
  resolveJournalLink();
  window.addEventListener('hashchange',resolveJournalLink);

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
    var f = $('#lead-form').hidden ? $('#thanks') : $('#f-name');
    if (f) f.focus({preventScroll:true});
    push('form_open', { source: src || '' });
  }
  function closeForm() {
    if (modal.hidden) return;
    modal.hidden = true; placeForm(); lock(false);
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
    if (ok && el.type === 'tel') ok = !/[a-z]/i.test(el.value) && !!window.LLA_US && window.LLA_US.validatePhone(el.value).ok;
    if (el.name === 'name') ok = el.value.trim().split(/\s+/).length >= 2;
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
  var states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  states.forEach(function(s){$('#f-state').add(new Option(s,s));});
  $('#f-name').dataset.msg='Please enter your first and last name.';
  $('#f-phone').dataset.msg='Please enter a US phone number with area code.';
  var button=$('button[type=submit]',form), error=$('#lead-error'), busy=false, complete=false;
  var live=location.origin==='https://www.longevitylifeacademy.com' && ['/bar-ilan/','/bar-ilan/index.html'].includes(location.pathname);
  var approved=false;
  var key='bar-ilan:search:v1', params=new URLSearchParams();
  var ids=['cid','adGroupID'], tags=['gclid','gbraid','wbraid','fbclid','utm_source','utm_medium','utm_campaign','utm_term','utm_content','google_adgroup_id'];
  var current=new URLSearchParams(location.search.slice(1).replace(/\?(?=[a-zA-Z_]+=)/g,'&'));
  function readSource(){
    var p=current;
    if(!tags.some(function(k){return p.has(k);}) && localStorageSafe()){
      try{
        var old=JSON.parse(sessionStorage.getItem(key));
        if(old && Date.now()-old.time<1800000 && Date.now()>=old.time){
          var prior=new URLSearchParams(old.value);
          if(!ids.some(function(k){return p.has(k);}) ||
            (document.referrer.startsWith(location.origin+'/bar-ilan/') &&
             p.getAll('cid').filter(function(v){return ['116641','116770'].includes(v);})[0]===prior.get('cid')))p=prior;
        }
      }catch(e){}
    }
    /* Tolerant of inherited ad-account URL suffixes: the first valid campaign ID wins and an unknown ad group value is dropped, never the lead. */
    var next=new URLSearchParams();
    var cid=p.getAll('cid').filter(function(v){return ['116641','116770'].includes(v);})[0];
    if(!cid)throw Error('unmapped');
    next.set('cid',cid);
    if(cid==='116641' && p.getAll('adGroupID').includes('108721'))next.set('adGroupID','108721');
    tags.forEach(function(k){
      var v=p.get(k);
      if(!v || v.length>500 || /[\u0000-\u001f;{}]/.test(v))return;
      next.set(k,v);
    });
    if(next.toString().length>2000)throw Error('too long');
    return next;
  }
  function localStorageSafe(){
    try{return localStorage.getItem('bi_consent')==='all';}catch(e){return false;}
  }
  function remember(){
    try{if(approved && params.has('cid'))sessionStorage.setItem(key,JSON.stringify({time:Date.now(),value:params.toString()}));
      else sessionStorage.removeItem(key);}catch(e){}
  }
  try{params=readSource();}catch(e){remember();}
  // Reuse the original form and listeners; never duplicate fields or submit handlers.
  var small = window.matchMedia('(max-width: 767px)');
  var price = d.querySelector('.v4-hero-copy .v4-hero-price');
  var returnCTA;
  var kick = null;
  // Price test (approved by Omri 28 Dec): half of phone ad visitors see the first screen without the price line.
  var pt = '';
  try { pt = sessionStorage.getItem('bi_pt') || ''; } catch (e) {}
  if (pt !== 'a' && pt !== 'b') { pt = Math.random() < 0.5 ? 'a' : 'b'; try { sessionStorage.setItem('bi_pt', pt); } catch (e) {} }
  var ptSent = false;
  function ptReport(inline) {
    if (!inline || ptSent) return;
    var v = pt === 'b' ? 'no_price' : 'price', n = 0;
    window.BI_PRICE_TEST = v;
    (function reg() {
      try { if (window.posthog && window.posthog.register) { window.posthog.register({ price_test: v }); ptSent = true; return; } } catch (e) {}
      if (n++ < 40) setTimeout(reg, 250);
    })();
  }
  function placeForm() {
    var inline = !!price && small.matches && (params.get('cid') === '116641' || params.get('cid') === '116770');
    root.classList.toggle('coach-inline',inline);
    root.classList.toggle('pt-noprice', inline && pt === 'b');
    ptReport(inline);
    // One line above the headline that repeats the ad's own promise for the search theme.
    if (inline && !kick) {
      var kw = '';
      try { kw = (new URLSearchParams(location.search).get('keyword') || params.get('keyword') || '').toLowerCase(); } catch (e) {}
      var line = /nutrition|food|diet/.test(kw) ? 'Includes Food as Medicine: Nutrition for Lifelong Health'
        : /coach/.test(kw) ? 'Go beyond general health coaching: longevity and wellbeing advisory training'
        : /longevity|aging|ageing|healthspan/.test(kw) ? 'Longevity advisory training, live online' : '';
      var h1 = d.querySelector('.v4-hero-copy h1');
      if (line && h1) { kick = d.createElement('p'); kick.className = 'v4-kick'; kick.textContent = line; h1.insertAdjacentElement('beforebegin', kick); }
    } else if (!inline && kick) { kick.remove(); kick = null; }
    if (!modal.hidden) return;
    if (inline) {
      price.insertAdjacentElement('afterend',formbox);
      if (!returnCTA) {
        returnCTA = d.createElement('button');
        returnCTA.type = 'button';
        returnCTA.className = 'btn block';
        returnCTA.setAttribute('data-open-form','');
        returnCTA.textContent = 'Request program information';
      }
      formhome.appendChild(returnCTA);
    } else {
      if (returnCTA) returnCTA.remove();
      if (formbox.parentNode !== formhome) formhome.appendChild(formbox);
    }
  }
  placeForm();
  small.addEventListener('change',placeForm);
  function report(ev,status){
    var o={form_id:form.id,crm_status:status,env:'production',cid:params.get('cid'),adGroupID:params.get('adGroupID')||''};
    if(approved)tags.forEach(function(k){if(params.has(k))o[k]=params.get(k);});
    if(!approved && ev==='lead_form_submit')return;
    try{push(ev,o);}catch(e){}
  }
  function payload(){
    var values=new FormData(form), name=values.get('name').trim().split(/\s+/),state=values.get('state');
    var phone=window.LLA_US.validatePhone(values.get('phone'));
    var p=new URLSearchParams(params);
    if(!approved)tags.forEach(function(k){p.delete(k);});
    var notes=['US State: '+state,'Bar-Ilan certificate','Contact consent: yes','Request: '+(values.get('topic')||'Program information')];
    return {ProductID:26,FirstName:name.shift(),LastName:name.join(' '),Email:values.get('email').trim(),MobilePhone:phone.e164,CountryIsoCode:'US',CountryIsoCodeByIp:'US',State:state,StateProvinceRegion:state,LandingPage:location.origin+location.pathname+'?'+p.toString(),UserAgent:navigator.userAgent,ReferringSite:document.referrer?new URL(document.referrer).origin:location.hostname,QueryString:p.toString(),AdminNotes:notes.join(' | ').slice(0,4000),DynamicParameters:Array.from(p, function(pair){return pair.join('=');}).join(';')};
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if(busy||complete)return;
    error.hidden=true;
    var bad = $$('[required]', form).filter(function (el) { return !check(el); });
    if (bad.length) { bad[0].focus(); return; }
    if(!params.has('cid')||!live||CFG.releaseLeads!==true){
      error.textContent='This form is not available through this link. Please use the original program invitation.';error.hidden=false;return;
    }
    busy=true;button.disabled=true;form.setAttribute('aria-busy','true');
    var ctrl=new AbortController(), timer=setTimeout(function(){ctrl.abort();},15000),status=0;
    try{
      var endpoint='https://eteacher-leads-proxy.gitter-omri.workers.dev/leads/production';
      var res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',signal:ctrl.signal,referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload())});
      status=res.status;
      if(status!==200)throw Error('not confirmed');
      /* Same acceptance rule as the Longevity forms: HTTP 200 from the relay. An explicit refusal in the body still counts as a failure. */
      var body='';try{body=await res.text();}catch(e){}
      var result=null;try{result=JSON.parse(body);}catch(e){}
      if(result&&typeof result==='object'&&(result.error||result.Error||[result.success,result.ok,result.Success,result.IsSuccess].includes(false)))throw Error('rejected');
      complete=true;form.hidden=true;thanks.hidden=false;thanks.focus();report('lead_form_submit','ok');
    }catch(err){
      error.textContent='We could not confirm your request. Your details are still here. Please try again later.';
      error.hidden=false;report('bi_lead_rejected',status);
    }finally{clearTimeout(timer);busy=false;button.disabled=complete;form.removeAttribute('aria-busy');}
  });
  if(!params.has('cid')){
    error.textContent='Please open your original program invitation to request information, or contact us on WhatsApp.';
    error.hidden=false;
    Array.from(form.elements).forEach(function(el){el.disabled=true;});
  }else button.disabled=false;

  /* cookie consent
     Visitors in the United States (device set to a US time zone): measurement is on unless they decline, and a Global Privacy Control signal counts as a decline.
     Everyone else: measurement stays off until they accept. A saved choice always wins. */
  var cookie = $('.cookie'), KEY = 'bi_consent';
  function showCookie(on) { cookie.hidden = !on; root.classList.toggle('has-cookie', on); }
  function usVisitor() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return /^(America\/(New_York|Detroit|Kentucky\/.+|Indiana\/.+|Indianapolis|Louisville|Fort_Wayne|Knox_IN|Chicago|Menominee|North_Dakota\/.+|Denver|Boise|Shiprock|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak)|Pacific\/Honolulu|US\/.+)$/.test(tz);
    } catch (e) { return false; }
  }
  function signal(on) {
    if (typeof window.gtag === 'function') {
      var g = on ? 'granted' : 'denied';
      window.gtag('consent', 'update', { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
    }
  }
  function loadTags() {
    if(live&&CFG.releaseTags===true&&!d.getElementById('bi-gtm')){
      push('gtm.js',{'gtm.start':Date.now()});
      var script=d.createElement('script');script.id='bi-gtm';script.async=true;script.src='https://www.googletagmanager.com/gtm.js?id=GTM-PMRKXXJV';d.head.appendChild(script);
    }
  }
  function consent(v) {
    approved=v==='all';remember();
    try { localStorage.setItem(KEY, v); } catch (e) {}
    signal(approved);
    if(approved)loadTags();
    showCookie(false);
  }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  var gpc = false; try { gpc = navigator.globalPrivacyControl === true; } catch (e) {}
  if (saved) { if (saved === 'all') consent('all'); }
  else {
    if (usVisitor() && !gpc) {
      approved = true; remember(); signal(true); loadTags();
      var note = $('p', cookie);
      if (note && note.firstChild && note.firstChild.nodeType === 3) note.firstChild.nodeValue = 'We use cookies to understand how this page is used and to measure our advertising. You can decline them at any time. ';
    }
    if (!qs.has('clean')) { setTimeout(function () { showCookie(true); }, 1200); }
  }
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
    if (root.classList.contains('coach-inline')) past = y > hero.offsetHeight;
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
