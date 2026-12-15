/* LLA monitoring loader (added 2026-12-15). Loads PostHog (session video + errors), Sentry (errors + video on error)
   and Datadog RUM (errors + performance). Everything is async and wrapped so a failure here can never affect the page.
   Remove the single <script src="/assets/monitor.js"> line from a page to switch all three off there. */
(function(){
  var w=window,d=document;
  if(w.__llaMon)return; w.__llaMon=1;
  var isTest=false;
  try{ isTest=!!(navigator.webdriver||w._DATADOG_SYNTHETICS_BROWSER||/[?&]mon_test=1/.test(location.search)||/DatadogSynthetics|HeadlessChrome/i.test(navigator.userAgent)); }catch(e){}
  try{ if(!isTest && (localStorage.getItem('lla_tester')==='1'||sessionStorage.getItem('lla_mon_test')==='1')) isTest=true; if(isTest) sessionStorage.setItem('lla_mon_test','1'); }catch(e){}
  var page='site'; try{ page=/checkout/.test(location.pathname)?'checkout':'landing'; }catch(e){}

  /* 1. PostHog */
  try{
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled getFeatureFlag onFeatureFlags getSessionId captureException identify alias set_config startSessionRecording stopSessionRecording get_distinct_id get_session_id get_session_replay_url group setPersonProperties".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(d,w.posthog||[]);
    w.posthog.init('phc_qifMf2RMwMtKipraP6BPPJtt3jp3xHFveZuBUezjwm4z',{
      api_host:'https://us.i.posthog.com',
      person_profiles:'always',
      capture_pageview:true,
      capture_pageleave:true,
      capture_exceptions:true,
      session_recording:{maskAllInputs:true}
    });
    w.posthog.register({is_test:isTest,lla_page:page});
  }catch(e){}

  /* 2. Sentry (loader: errors always, video kept when an error happens) */
  try{
    w.sentryOnLoad=function(){
      try{
        w.Sentry.init({
          environment:isTest?'test':'production',
          replaysSessionSampleRate:0,
          replaysOnErrorSampleRate:1,
          tracesSampleRate:0,
          initialScope:{tags:{lla_page:page,is_test:String(isTest)}}
        });
      }catch(e){}
    };
    var s=d.createElement('script'); s.async=true; s.crossOrigin='anonymous';
    s.src='https://js-de.sentry-cdn.com/6b22f251f3e11b05cba87bbfe0318a8c.min.js';
    s.setAttribute('data-lazy','no');
    d.head.appendChild(s);
  }catch(e){}

  /* 3. Datadog RUM (errors, slow loads, failed requests; no video, PostHog covers video) */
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
          defaultPrivacyLevel:'mask-user-input'
        });
        w.DD_RUM.setGlobalContextProperty('lla_page',page);
      }catch(e){}
    });
  }catch(e){}
  /* 4. Report every error message a visitor is shown (enroll form + checkout) to PostHog and Datadog. Read-only observer. */
  try{
    var seen={};
    var report=function(el){
      try{
        var t=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,200); if(!t)return;
        var k=(el.id||el.className||'')+'|'+t, now=Date.now(); if(seen[k]&&now-seen[k]<1500)return; seen[k]=now;
        var data={error_text:t,error_box:String(el.id||el.className||'').slice(0,60),lla_page:page,is_test:isTest};
        try{w.posthog&&w.posthog.capture('lla_error_shown',data);}catch(e){}
        try{w.DD_RUM&&w.DD_RUM.onReady(function(){try{w.DD_RUM.addAction('lla_error_shown',data);}catch(e){}});}catch(e){}
      }catch(e){}
    };
    var start=function(){
      try{
        var SEL='.em-err,[role="alert"],#awx-status';
        var mo=new MutationObserver(function(list){
          try{
            for(var i=0;i<list.length;i++){
              var n=list[i].target; if(n&&n.nodeType===3)n=n.parentNode;
              var el=n&&n.closest?n.closest(SEL):null; if(el)report(el);
              var ad=list[i].addedNodes||[];
              for(var j=0;j<ad.length;j++){ var a=ad[j]; if(a&&a.nodeType===1&&a.matches&&a.matches('[role="alert"],[role="status"]'))report(a); }
            }
          }catch(e){}
        });
        mo.observe(d.body,{subtree:true,childList:true,characterData:true});
      }catch(e){}
    };
    if(d.body)start(); else d.addEventListener('DOMContentLoaded',start);
  }catch(e){}
})();
