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
  /* Shared sender (2026-12-15): every card-step signal goes to ALL THREE tools.
     PostHog event + Datadog RUM action + Datadog log line (sent at once, not in the 30 s batch) + Sentry message. */
  var ddLog=function(name,data,bad){
    try{
      var o={message:name,service:'lla-site',status:bad?'error':'info',lla_event:name,date:Date.now(),session_id:'',view:{url:location.href}};
      for(var k in data){ if(Object.prototype.hasOwnProperty.call(data,k)) o[k]=data[k]; }
      try{ var ic=w.DD_RUM&&w.DD_RUM.getInternalContext&&w.DD_RUM.getInternalContext(); if(ic&&ic.session_id) o.session_id=ic.session_id; }catch(e){}
      try{ if(w.posthog&&w.posthog.get_session_id) o.posthog_session_id=w.posthog.get_session_id(); }catch(e){}
      var u='https://browser-intake-datadoghq.com/api/v2/logs?ddsource=browser&ddtags='+encodeURIComponent('service:lla-site,env:'+(isTest?'test':'production'))+'&dd-api-key=pubcc2c9d728c1f3677106522e0d14dec77&dd-evp-origin=browser';
      var body=JSON.stringify(o), ok=false;
      try{ if(navigator.sendBeacon) ok=navigator.sendBeacon(u,new Blob([body],{type:'text/plain'})); }catch(e){}
      if(!ok){ try{ fetch(u,{method:'POST',body:body,keepalive:true,mode:'no-cors',headers:{'Content-Type':'text/plain;charset=UTF-8'}}).catch(function(){}); }catch(e){} }
    }catch(e){}
  };
  var sendAll=function(name,data,bad,toSentry){
    try{w.posthog&&w.posthog.capture(name,data);}catch(e){}
    try{w.DD_RUM&&w.DD_RUM.onReady(function(){try{w.DD_RUM.addAction(name,data);}catch(e){}});}catch(e){}
    ddLog(name,data,bad);
    if(toSentry){ try{ if(w.Sentry&&w.Sentry.captureMessage) w.Sentry.captureMessage(name+(data&&data.code?' '+data.code:'')+(data&&data.error_text?': '+String(data.error_text).slice(0,120):''),{level:bad?'error':'info',extra:data,tags:{lla_event:name},fingerprint:['lla',name,String((data&&data.code)||'')]}); }catch(e){} }
  };

  /* 4. Report every error message a visitor is shown (enroll form + checkout) to PostHog and Datadog. Read-only observer. */
  try{
    var seen={};
    var report=function(el){
      try{
        var t=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,200); if(!t)return;
        var k=(el.id||el.className||'')+'|'+t, now=Date.now(); if(seen[k]&&now-seen[k]<1500)return; seen[k]=now;
        var red=false;
        try{ var cs=w.getComputedStyle(el).color||'', m=cs.match(/(\d+)[, ]+(\d+)[, ]+(\d+)/); if(m){ var R=+m[1],G=+m[2],B=+m[3]; red=(R>=150&&G<=90&&B<=90); } if(!red && el.classList && el.classList.contains('em-err')) red=true; }catch(e){}
        var dead=/still being confirmed|already been paid|did not load|could not be opened|contact advisor@|please contact/i.test(t);
        var data={error_text:t,error_box:String(el.id||el.className||'').slice(0,60),lla_page:page,is_test:isTest,is_red:red,dead_end:dead};
        try{ w.__llaLastMsg=t; if(dead) w.__llaDeadEnd=t; }catch(e){}
        if(dead) sendAll('lla_dead_end_shown',data,true,true);
        try{
          var isPP=(el.id==='paypal-status')||/paypal/i.test(t);
          if(/payment succeeded|payment was received/i.test(t)){ if(!w.__llaPaid){ w.__llaPaid=isPP?'paypal':'card_or_wallet'; sendAll('lla_pay_success',{error_text:t,method:w.__llaPaid,lla_page:page,is_test:isTest},false,true); } }
          else if(/do not pay again|could not confirm|has not confirmed|does not match/i.test(t)){ sendAll('lla_pay_needs_review',data,true,true); }
          else if(el.id==='paypal-status'&&/^Preparing your order/i.test(t)){ w.__llaPPPressed=true; sendAll('lla_paypal_pressed',{lla_page:page,is_test:isTest},false,true); }
          else if(el.id==='paypal-status'&&/^Confirming your PayPal/i.test(t)){ sendAll('lla_paypal_approved',{lla_page:page,is_test:isTest},false,true); }
        }catch(e){}
        sendAll(red?'lla_red_message_shown':'lla_error_shown',data,red,red);
      }catch(e){}
    };
    var start=function(){
      try{
        var SEL='.em-err,[role="alert"],#awx-status,#paypal-status,#done-state';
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

  /* 5. Checkout payment milestones (added 2026-12-15). Read-only: watches the page, never touches the card form,
        the order or the payment. Reports to PostHog + Datadog; failures also go to Sentry.
        lla_pay_form_ready / lla_pay_form_not_ready / lla_pay_card_form_focused / lla_pay_pressed / lla_pay_error / lla_pay_left_checkout */
  try{
    if(page==='checkout'){
      var t0=Date.now(), st={ready:false,tapped:false,pressed:false,errors:0,notReady:false,left:false};
      try{ d.addEventListener('click',function(ev){ try{ var tb=ev.target&&ev.target.closest?ev.target.closest('.pay-tab'):null; if(tb){ var nm=String(tb.getAttribute('data-tab')||'').slice(0,20); if(nm&&nm!==w.__llaTab){ w.__llaTab=nm; emit('lla_pay_tab_selected',{pay_tab:nm}); } } }catch(x){} },true); }catch(e){}
      /* 5b. Read-only: the Airwallex box tells the page what happens inside it (methods shown, field filled, typing error,
             method switched, confirm pressed, success, error). Only event names, field names and error texts are forwarded.
             No card data exists in these messages and none is read. */
      try{
        var boxSeen={}, boxLog=[];
        w.__llaBox=boxLog;
        w.addEventListener('message',function(e){
          try{
            if(!e||!/^https:\/\/checkout\.airwallex\.com$/.test(String(e.origin||'')))return;
            var m=e.data; if(typeof m==='string'){ if(m.length>4000||m.charAt(0)!=='{')return; try{m=JSON.parse(m);}catch(x){return;} }
            if(!m||typeof m!=='object'||typeof m.code!=='string')return;
            var c=m.code; if(c==='onResize'||c==='onFocus'||c==='onBlur')return;
            var er=m.error&&typeof m.error==='object'?m.error:null;
            var dt={box_event:c.slice(0,60)};
            if(typeof m.path==='string')dt.field=m.path.slice(0,40);
            if(typeof m.complete==='boolean')dt.field_complete=m.complete;
            if(typeof m.empty==='boolean')dt.field_empty=m.empty;
            if(typeof m.brand==='string')dt.card_brand=m.brand.slice(0,20);
            if(typeof m.method==='string')dt.method=m.method.slice(0,30);
            if(typeof m.paymentMethodType==='string')dt.method=m.paymentMethodType.slice(0,30);
            if(m.availablePaymentMethods&&m.availablePaymentMethods.join)dt.methods_shown=m.availablePaymentMethods.join(',').slice(0,80);
            if(er){ dt.code=String(er.code||'').slice(0,60); dt.error_text=String(er.message||'').slice(0,200); }
            var k=c+'|'+(dt.field||'')+'|'+(dt.field_complete)+'|'+(dt.code||'')+'|'+(dt.method||'')+'|'+(dt.methods_shown||'');
            var now=Date.now(); if(boxSeen[k]&&now-boxSeen[k]<4000)return; boxSeen[k]=now;
            var bad=!!er||/error|fail/i.test(c);
            try{ boxLog.push((bad?'!':'')+c+(dt.field?':'+dt.field:'')+(dt.method?':'+dt.method:'')+(dt.code?'='+dt.code:'')); if(boxLog.length>40)boxLog.shift(); }catch(x){}
            var nm = er&&c==='onChange' ? 'lla_pay_field_error' : (bad ? 'lla_pay_box_error' : 'lla_pay_box');
            emit(nm,dt,bad);
          }catch(x){}
        });
      }catch(e){}
      var emit=function(name,extra,bad){
        try{
          var data={lla_page:page,is_test:isTest,ms_since_load:Date.now()-t0};
          try{ var ap='no'; if(w.ApplePaySession){ ap='api_present'; try{ if(w.ApplePaySession.canMakePayments()) ap='yes'; }catch(e2){ ap='blocked'; } } data.apple_pay=ap; data.in_app=/FBAN|FBAV|Instagram/i.test(navigator.userAgent)?'meta_app':'browser'; }catch(e){}
          if(extra){ for(var k in extra){ if(Object.prototype.hasOwnProperty.call(extra,k)) data[k]=extra[k]; } }
          sendAll(name,data,!!bad,true);
        }catch(e){}
      };
      var cardFrame=function(){
        try{ var b=d.getElementById('awx-dropin'); if(!b)return null; var f=b.querySelector('iframe'); if(!f)return null; var r=f.getBoundingClientRect(); return {h:Math.round(r.height),w:Math.round(r.width)}; }catch(e){ return null; }
      };
      var iv=setInterval(function(){
        try{
          var f=cardFrame(), el=Date.now()-t0;
          if(!st.ready && f && f.h>=200){ st.ready=true; emit('lla_pay_form_ready',{frame_h:f.h,frame_w:f.w,viewport_w:w.innerWidth,viewport_h:w.innerHeight}); }
          if(!st.ready && !st.notReady && el>20000){ st.notReady=true; var sx=''; try{ sx=(d.getElementById('awx-status').textContent||'').replace(/\s+/g,' ').trim().slice(0,200); }catch(e){} emit('lla_pay_form_not_ready',{frame_h:f?f.h:-1,status_text:sx},true); }
          if(!st.pressed && w.__llaPayPressed){ st.pressed=true; emit('lla_pay_pressed',{}); }
          if(el>1800000) clearInterval(iv);
        }catch(e){}
      },500);
      w.addEventListener('blur',function(){
        try{ var a=d.activeElement, b=d.getElementById('awx-dropin'); if(!st.tapped && a && a.tagName==='IFRAME' && b && b.contains(a)){ st.tapped=true; emit('lla_pay_card_form_focused',{}); } }catch(e){}
      });
      try{
        var cw=w.console&&w.console.warn;
        if(cw){ w.console.warn=function(){ try{ if(arguments[0]==='AWX_CARD_ERROR'){ st.errors++; emit('lla_pay_error',{code:String(arguments[1]||'unknown').slice(0,60),message:String(arguments[2]||'').slice(0,200),attempt:st.errors},true); } }catch(e){} return cw.apply(this,arguments); }; }
      }catch(e){}
      var bye=function(){
        try{ if(st.left)return; st.left=true; emit('lla_pay_left_checkout',{form_ready:st.ready,card_field_tapped:st.tapped,pay_pressed:st.pressed,pay_errors:st.errors,paid:String(w.__llaPaid||'no'),paypal_pressed:!!w.__llaPPPressed,pay_tab:String(w.__llaTab||'card'),box_trail:(w.__llaBox||[]).slice(-25).join(' > ').slice(0,900),seconds_on_page:Math.round((Date.now()-t0)/1000),last_message:String(w.__llaLastMsg||'').slice(0,200),dead_end:!!w.__llaDeadEnd}); }catch(e){}
      };
      w.addEventListener('pagehide',bye);
      d.addEventListener('visibilitychange',function(){ try{ if(d.visibilityState==='hidden') bye(); else st.left=false; }catch(e){} });
    }
  }catch(e){}
  /* 6. Enroll form milestones on the landing page (added 2026-12-16). Read-only: watches the popup's class,
        never touches the form. lla_enroll_form_opened / lla_enroll_step / lla_enroll_form_closed / lla_enroll_form_left */
  try{
    if(page!=='checkout'){
      var em0=Date.now(), es={open:false,at:0,step:'',left:false,opens:0};
      var emInfo=function(m){
        var o={lla_page:page,is_test:isTest,ms_since_load:Date.now()-em0,opens:es.opens};
        try{
          var dg=m.querySelector('.em-dialog'), r=dg?dg.getBoundingClientRect():{width:0,height:0,top:0};
          var cs=w.getComputedStyle(m), on=m.querySelector('.em-screen.on');
          o.shown=!!(dg&&r.width>50&&r.height>50&&cs.display!=='none'&&cs.visibility!=='hidden'&&parseFloat(cs.opacity||'1')>0.1);
          o.dialog_w=Math.round(r.width); o.dialog_h=Math.round(r.height); o.dialog_top=Math.round(r.top);
          o.viewport_w=w.innerWidth; o.viewport_h=w.innerHeight;
          o.step=on?String(on.id):'none';
          var f=m.querySelectorAll('#emStep1 input, #emStep1 select'), filled=0, empty=[];
          for(var i=0;i<f.length;i++){ var el=f[i]; if(el.type==='hidden')continue; if(el.type==='checkbox'||el.type==='radio'){ if(el.checked)filled++; continue; } if(String(el.value||'').trim())filled++; else empty.push(String(el.id||el.name||'').slice(0,24)); }
          o.fields_filled=filled; o.fields_empty=empty.slice(0,8).join(',');
          try{ o.cta=String(w.sessionStorage.getItem('lla_cta_location')||''); }catch(e){}
          try{
            var vv=w.visualViewport, vh=vv?Math.round(vv.height):w.innerHeight, vt=vv?Math.round(vv.offsetTop):0;
            o.visible_h=vh; o.full_h=es.h0||w.innerHeight; o.keyboard_open=(o.full_h-vh)>150;
            var gb=null, gs=m.querySelectorAll('.em-go'); for(var j=0;j<gs.length;j++){ var gr=gs[j].getBoundingClientRect(); if(gr.width>20&&gr.height>10){ gb=gs[j]; break; } }
            if(gb){ var br=gb.getBoundingClientRect(); o.continue_top=Math.round(br.top); o.continue_bottom=Math.round(br.bottom); o.continue_visible=(br.top>=vt-2&&br.bottom<=vt+vh+2); o.continue_text=String(gb.textContent||'').trim().slice(0,30); o.continue_disabled=!!gb.disabled; }
            else { o.continue_visible=false; o.continue_text='none'; }
            var ae=d.activeElement; o.focused=ae?String(ae.id||ae.tagName||'').slice(0,24):'';
            var sd=d.getElementById('emDate'); if(sd){ var so=sd.options[sd.selectedIndex]; o.date_selected=String((so&&so.getAttribute('data-start'))||sd.value||'').slice(0,40); }
          }catch(e){}
        }catch(e){}
        return o;
      };
      var emStart=function(){
        var m=d.getElementById('enrollModal'); if(!m||!w.MutationObserver)return;
        var check=function(){
          try{
            var isOpen=/(^|\s)open(\s|$)/.test(m.className);
            if(isOpen&&!es.open){
              es.open=true; es.at=Date.now(); es.opens++; es.step='';
              setTimeout(function(){ try{ var o=emInfo(m); es.step=o.step; sendAll(o.shown?'lla_enroll_form_opened':'lla_enroll_form_not_shown',o,!o.shown,!o.shown); }catch(e){} },500);
            } else if(!isOpen&&es.open){
              es.open=false; var c=emInfo(m); c.seconds_open=Math.round((Date.now()-es.at)/1000); c.step=es.step||c.step;
              sendAll('lla_enroll_form_closed',c,false,false);
            } else if(isOpen&&es.step){
              var on=m.querySelector('.em-screen.on'), sid=on?String(on.id):'none';
              if(sid!==es.step){ es.step=sid; var o2=emInfo(m); o2.seconds_open=Math.round((Date.now()-es.at)/1000); sendAll('lla_enroll_step',o2,false,false); }
            }
          }catch(e){}
        };
        try{ es.h0=Math.max(w.innerHeight,(w.visualViewport&&w.visualViewport.height)||0); }catch(e){}
        m.addEventListener('click',function(ev){ try{
          if(!es.open)return; var t=ev.target, c=t&&t.closest?t.closest('.dp-card,.pp-card,.em-go,.em-x,[data-em-close]'):null;
          var o=emInfo(m); o.seconds_open=Math.round((Date.now()-es.at)/1000);
          o.tapped=c?String(c.className||'').split(' ')[0]:'empty_area'; o.tap_text=c?String(c.textContent||'').replace(/\s+/g,' ').trim().slice(0,50):'';
          setTimeout(function(){ try{ var e2=m.querySelector('.em-screen.on .em-err, #emErr2, #emErr'); var er=''; var es2=m.querySelectorAll('.em-err'); for(var q=0;q<es2.length;q++){ var x=String(es2[q].textContent||'').trim(); if(x){ er=x.slice(0,120); break; } } o.message_after=er; sendAll('lla_enroll_tap',o,false,false); }catch(e){} },400);
        }catch(e){} },true);
        new MutationObserver(check).observe(m,{attributes:true,attributeFilter:['class'],subtree:true});
        check();
        var gone=function(){ try{ if(!es.open||es.left)return; es.left=true; var o=emInfo(m); o.seconds_open=Math.round((Date.now()-es.at)/1000); sendAll('lla_enroll_form_left',o,false,false); }catch(e){} };
        w.addEventListener('pagehide',gone);
        d.addEventListener('visibilitychange',function(){ try{ if(d.visibilityState==='hidden') gone(); else es.left=false; }catch(e){} });
      };
      if(d.getElementById('enrollModal'))emStart(); else d.addEventListener('DOMContentLoaded',emStart);
    }
  }catch(e){}
})();
