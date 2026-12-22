/* Bar-Ilan certificate site monitoring loader (added 2026-12-22).
   Same three tools and the same accounts as the Longevity site's /assets/monitor.js:
   PostHog (visits, events, session video), Sentry (errors), Datadog (errors, performance, event log).
   Everything is async and wrapped so a failure here can never affect the page or the lead form.
   Read-only: it never reads what a visitor types and never touches the form, the lead request or the CRM.
   Consent: before a visitor accepts cookies nothing is stored on their device and no session video is recorded;
   page views and form milestones are still counted. After "Accept": cookies, session video and Datadog RUM switch on.
   Remove the single <script src=".../monitor.js"> line from a page to switch all three off there. */
(function(){
  var w=window,d=document;
  if(w.__llaMon)return; w.__llaMon=1;
  var isTest=false;
  try{ isTest=!!(navigator.webdriver||w._DATADOG_SYNTHETICS_BROWSER||/[?&]mon_test=1/.test(location.search)||/DatadogSynthetics|HeadlessChrome/i.test(navigator.userAgent)); }catch(e){}
  try{ if(!isTest && (localStorage.getItem('lla_tester')==='1'||sessionStorage.getItem('lla_mon_test')==='1')) isTest=true; if(isTest) sessionStorage.setItem('lla_mon_test','1'); }catch(e){}
  var page='bar-ilan';
  var sub='program'; try{ var pn=location.pathname; sub=/\/blog\//.test(pn)?'blog':(/legal/.test(pn)?'legal':(/syllabus/.test(pn)?'syllabus':'program')); }catch(e){}
  var consent=false; try{ consent=localStorage.getItem('bi_consent')==='all'; }catch(e){}
  var cid='',adg='',hasGclid=false;
  try{
    var q=new URLSearchParams(location.search.slice(1).replace(/\?(?=[a-zA-Z_]+=)/g,'&'));
    cid=q.getAll('cid').filter(function(v){return v==='116641'||v==='116770';})[0]||'';
    adg=String(q.get('adGroupID')||'').slice(0,24);
    hasGclid=q.has('gclid')||q.has('gbraid')||q.has('wbraid');
  }catch(e){}
  var base={lla_page:page,bi_page:sub,is_test:isTest,cid:cid,ad_group_id:adg,from_google_ad:hasGclid};

  /* 1. PostHog */
  try{
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled getFeatureFlag onFeatureFlags getSessionId captureException identify alias set_config startSessionRecording stopSessionRecording get_distinct_id get_session_id get_session_replay_url group setPersonProperties".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(d,w.posthog||[]);
    w.posthog.init('phc_qifMf2RMwMtKipraP6BPPJtt3jp3xHFveZuBUezjwm4z',{
      api_host:'https://us.i.posthog.com',
      person_profiles:'always',
      capture_pageview:true,
      capture_pageleave:true,
      capture_exceptions:true,
      persistence:consent?'localStorage+cookie':'memory',
      disable_session_recording:!consent,
      session_recording:{maskAllInputs:true}
    });
    w.posthog.register({is_test:isTest,lla_page:page,bi_page:sub,cid:cid,ad_group_id:adg,from_google_ad:hasGclid,cookie_consent:consent});
  }catch(e){}

  /* 2. Sentry (errors always; video on error only for visitors who accepted cookies) */
  try{
    w.sentryOnLoad=function(){
      try{
        w.Sentry.init({
          environment:isTest?'test':'production',
          replaysSessionSampleRate:0,
          replaysOnErrorSampleRate:consent?1:0,
          tracesSampleRate:0,
          initialScope:{tags:{lla_page:page,bi_page:sub,is_test:String(isTest),cid:cid}}
        });
      }catch(e){}
    };
    var s=d.createElement('script'); s.async=true; s.crossOrigin='anonymous';
    s.src='https://js-de.sentry-cdn.com/6b22f251f3e11b05cba87bbfe0318a8c.min.js';
    s.setAttribute('data-lazy','no');
    d.head.appendChild(s);
  }catch(e){}

  /* 3. Datadog RUM (errors, slow loads, failed requests; no video). RUM collects only after cookie consent;
        the event log line below is sent for every visitor and stores nothing on the device. */
  try{
    (function(h,o,u,n,dd){h=h[dd]=h[dd]||{q:[],onReady:function(c){h.q.push(c)}};dd=o.createElement(u);dd.async=1;dd.src=n;n=o.getElementsByTagName(u)[0];n.parentNode.insertBefore(dd,n)})(w,d,'script','https://www.datadoghq-browser-agent.com/us1/v6/datadog-rum.js','DD_RUM');
    w.DD_RUM.onReady(function(){
      try{
        w.DD_RUM.init({
          applicationId:'55364136-7be2-4ee8-a7be-0245d6e010f4',
          clientToken:'pubcc2c9d728c1f3677106522e0d14dec77',
          site:'datadoghq.com',
          service:'lla-site',
          env:isTest?'test':'production',
          sessionSampleRate:100,
          sessionReplaySampleRate:0,
          trackUserInteractions:true,
          trackResources:true,
          trackLongTasks:true,
          defaultPrivacyLevel:'mask-user-input',
          trackingConsent:consent?'granted':'not-granted'
        });
        w.DD_RUM.setGlobalContextProperty('lla_page',page);
        w.DD_RUM.setGlobalContextProperty('bi_page',sub);
        w.DD_RUM.setGlobalContextProperty('cid',cid);
      }catch(e){}
    });
  }catch(e){}

  /* Shared sender: every milestone goes to all three tools (same pattern as the Longevity site). */
  var ddLog=function(name,data,bad){
    try{
      var o={message:name,service:'lla-site',status:bad?'error':'info',lla_event:name,date:Date.now(),session_id:'',view:{url:location.origin+location.pathname}};
      for(var k in data){ if(Object.prototype.hasOwnProperty.call(data,k)) o[k]=data[k]; }
      try{ var ic=w.DD_RUM&&w.DD_RUM.getInternalContext&&w.DD_RUM.getInternalContext(); if(ic&&ic.session_id) o.session_id=ic.session_id; }catch(e){}
      try{ if(w.posthog&&w.posthog.get_session_id) o.posthog_session_id=w.posthog.get_session_id(); }catch(e){}
      var u='https://browser-intake-datadoghq.com/api/v2/logs?ddsource=browser&ddtags='+encodeURIComponent('service:lla-site,env:'+(isTest?'test':'production'))+'&dd-api-key=pubcc2c9d728c1f3677106522e0d14dec77&dd-evp-origin=browser';
      var body=JSON.stringify(o), ok=false;
      try{ if(navigator.sendBeacon) ok=navigator.sendBeacon(u,new Blob([body],{type:'text/plain'})); }catch(e){}
      if(!ok){ try{ fetch(u,{method:'POST',body:body,keepalive:true,mode:'no-cors',headers:{'Content-Type':'text/plain;charset=UTF-8'}}).catch(function(){}); }catch(e){} }
    }catch(e){}
  };
  var t0=Date.now();
  var sendAll=function(name,extra,bad,toSentry){
    try{
      var data={ms_since_load:Date.now()-t0,cookie_consent:consent};
      for(var b in base){ if(Object.prototype.hasOwnProperty.call(base,b)) data[b]=base[b]; }
      if(extra){ for(var k in extra){ if(Object.prototype.hasOwnProperty.call(extra,k)) data[k]=extra[k]; } }
      try{w.posthog&&w.posthog.capture(name,data);}catch(e){}
      try{w.DD_RUM&&w.DD_RUM.onReady(function(){try{w.DD_RUM.addAction(name,data);}catch(e){}});}catch(e){}
      ddLog(name,data,bad);
      if(toSentry){ try{ if(w.Sentry&&w.Sentry.captureMessage) w.Sentry.captureMessage(name+(data.error_text?': '+String(data.error_text).slice(0,120):''),{level:bad?'error':'info',extra:data,tags:{lla_event:name},fingerprint:['lla',name]}); }catch(e){} }
    }catch(e){}
  };
  sendAll('bi_page_view',{viewport_w:w.innerWidth,viewport_h:w.innerHeight,in_app:/FBAN|FBAV|Instagram/i.test(navigator.userAgent)?'meta_app':'browser'},false,false);

  /* 4. Cookie choice: switch the consent-only parts on or off the moment the visitor chooses. Read-only click listener. */
  try{
    d.addEventListener('click',function(ev){
      try{
        var b=ev.target&&ev.target.closest?ev.target.closest('.cookie [data-consent]'):null; if(!b)return;
        var yes=b.getAttribute('data-consent')==='all'; consent=yes;
        try{ if(w.posthog){ w.posthog.set_config({persistence:yes?'localStorage+cookie':'memory',disable_session_recording:!yes}); w.posthog.register({cookie_consent:yes}); if(yes) w.posthog.startSessionRecording(); else w.posthog.stopSessionRecording(); } }catch(e){}
        try{ w.DD_RUM&&w.DD_RUM.onReady(function(){ try{ w.DD_RUM.setTrackingConsent(yes?'granted':'not-granted'); }catch(e){} }); }catch(e){}
        sendAll('bi_cookie_choice',{choice:yes?'accept':'decline'},false,false);
      }catch(e){}
    },true);
  }catch(e){}

  /* 5. Every error message a visitor is shown (field messages and the lead-form error). Read-only observer. */
  try{
    var seen={};
    var report=function(el){
      try{
        var t=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,200); if(!t)return;
        var k=(el.id||el.className||'')+'|'+t, now=Date.now(); if(seen[k]&&now-seen[k]<1500)return; seen[k]=now;
        var isLead=el.id==='lead-error';
        var rejected=isLead&&/could not confirm/i.test(t), blocked=isLead&&/not available through this link|original program invitation/i.test(t);
        var fld=''; try{ var bx=el.closest?el.closest('.fld'):null, inp=bx?bx.querySelector('input,select,textarea'):null; fld=inp?String(inp.name||inp.id||'').slice(0,24):''; }catch(e){}
        var data={error_text:t,error_box:String(el.id||el.className||'').slice(0,60),field:fld};
        if(rejected) sendAll('bi_lead_rejected_shown',data,true,true);
        else if(blocked) sendAll('bi_lead_form_blocked',data,true,true);
        else sendAll(isLead?'bi_lead_error_shown':'bi_field_error_shown',data,isLead,isLead);
      }catch(e){}
    };
    var startErr=function(){
      try{
        var SEL='#lead-error,.fld .err,.consent-err,[role="alert"]';
        new MutationObserver(function(list){
          try{
            for(var i=0;i<list.length;i++){
              var n=list[i].target; if(n&&n.nodeType===3)n=n.parentNode;
              var el=n&&n.closest?n.closest(SEL):null; if(el&&!el.hidden)report(el);
            }
          }catch(e){}
        }).observe(d.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
      }catch(e){}
    };
    if(d.body)startErr(); else d.addEventListener('DOMContentLoaded',startErr);
  }catch(e){}

  /* 6. Lead-form milestones on the program page. Read-only: watches the page, never reads typed values.
        bi_cta_click / bi_form_opened / bi_form_started / bi_lead_submit_pressed / bi_lead_success / bi_whatsapp_click / bi_page_left */
  try{
    var st={opens:0,started:false,pressed:0,success:false,left:false,maxScroll:0,cta:''};
    var formInfo=function(){
      var o={form_opens:st.opens,form_started:st.started,submit_presses:st.pressed,lead_success:st.success};
      try{
        var f=d.getElementById('lead-form'); if(!f)return o;
        var els=f.querySelectorAll('input,select,textarea'), filled=0, empty=[], bad=[];
        for(var i=0;i<els.length;i++){ var el=els[i]; if(el.type==='hidden')continue; var nm=String(el.name||el.id||'').slice(0,24);
          if(el.type==='checkbox'||el.type==='radio'){ if(el.checked)filled++; else empty.push(nm); }
          else if(String(el.value||'').trim())filled++; else empty.push(nm);
          if(el.getAttribute('aria-invalid')==='true')bad.push(nm); }
        o.fields_filled=filled; o.fields_empty=empty.slice(0,8).join(','); o.fields_invalid=bad.slice(0,8).join(',');
        o.viewport_w=w.innerWidth; o.viewport_h=w.innerHeight;
      }catch(e){}
      return o;
    };
    var startForm=function(){
      try{
        d.addEventListener('click',function(ev){
          try{
            var t=ev.target&&ev.target.closest?ev.target.closest('[data-open-form]'):null;
            if(t){ st.cta=String(t.textContent||'').replace(/\s+/g,' ').trim().slice(0,60); sendAll('bi_cta_click',{cta_text:st.cta},false,false); return; }
            var wa=ev.target&&ev.target.closest?ev.target.closest('a[href*="wa.me"],a[href*="whatsapp"]'):null;
            if(wa) sendAll('bi_whatsapp_click',{},false,false);
          }catch(e){}
        },true);
        var modal=d.getElementById('modal');
        if(modal&&w.MutationObserver){
          var wasOpen=!modal.hidden;
          new MutationObserver(function(){
            try{ var open=!modal.hidden; if(open&&!wasOpen){ st.opens++; var o=formInfo(); o.cta_text=st.cta; sendAll('bi_form_opened',o,false,false); } else if(!open&&wasOpen){ sendAll('bi_form_closed',formInfo(),false,false); } wasOpen=open; }catch(e){}
          }).observe(modal,{attributes:true,attributeFilter:['hidden']});
        }
        var form=d.getElementById('lead-form'), thanks=d.getElementById('thanks');
        if(form){
          form.addEventListener('focusin',function(){ try{ if(!st.started){ st.started=true; sendAll('bi_form_started',formInfo(),false,false); } }catch(e){} },true);
          form.addEventListener('submit',function(){ try{ st.pressed++; setTimeout(function(){ try{ sendAll('bi_lead_submit_pressed',formInfo(),false,false); }catch(e){} },150); }catch(e){} },true);
        }
        if(thanks&&w.MutationObserver){
          new MutationObserver(function(){
            try{ if(!thanks.hidden&&!st.success){ st.success=true; sendAll('bi_lead_success',formInfo(),false,true); } }catch(e){}
          }).observe(thanks,{attributes:true,attributeFilter:['hidden']});
        }
      }catch(e){}
    };
    if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',startForm); else startForm();
    w.addEventListener('scroll',function(){ try{ var h=d.documentElement, p=Math.round(100*(w.scrollY+w.innerHeight)/Math.max(1,h.scrollHeight)); if(p>st.maxScroll)st.maxScroll=Math.min(100,p); }catch(e){} },{passive:true});
    var bye=function(){
      try{ if(st.left)return; st.left=true; var o=formInfo(); o.seconds_on_page=Math.round((Date.now()-t0)/1000); o.max_scroll_pct=st.maxScroll; sendAll('bi_page_left',o,false,false); }catch(e){}
    };
    w.addEventListener('pagehide',bye);
    d.addEventListener('visibilitychange',function(){ try{ if(d.visibilityState==='hidden') bye(); else st.left=false; }catch(e){} });
  }catch(e){}
})();
