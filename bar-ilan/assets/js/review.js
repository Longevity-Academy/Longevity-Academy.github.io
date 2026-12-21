/* Review only: one comment box under every fold. Send emails the comments through the review form and keeps a copy in the review comment store. Hidden with ?clean. Remove before public launch. */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  if (qs.has('clean')) return;
  var API = 'https://deck-comments.gitter-omri.workers.dev', DECK = 'barilan-site', FORM = '263441975009057', K = 'bi-rvw-';
  var CID = localStorage.getItem(K + 'cid') || (function () { var c = Math.random().toString(36).slice(2, 12); localStorage.setItem(K + 'cid', c); return c; })();
  var NAMES = { top: 'Hero', audience: "Who it's for", learn: "What you'll learn", journey: 'The six courses', method: 'Methodology', insights: 'Journal', about: 'About us', barilan: 'About Bar-Ilan University', tuition: 'Tuition', eteacher: 'About eTeacher Group', register: 'Form and certificate', faq: 'FAQ' };
  var css = '.rvw{position:relative;z-index:3;background:#fff;color:#0B1730;border-top:2px solid #3D6394;border-bottom:1px solid rgba(11,23,48,.14);font-family:Inter,system-ui,sans-serif}' +
    '.rvw-in{max-width:1320px;margin:0 auto;padding:14px clamp(20px,4vw,56px);display:grid;grid-template-columns:230px 1fr auto;gap:14px;align-items:center}' +
    '.rvw-l b{display:block;font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#3D6394}' +
    '.rvw-l span{display:block;margin-top:2px;font-size:17px;font-weight:600;line-height:1.25}' +
    '.rvw textarea{width:100%;min-height:52px;height:52px;resize:vertical;padding:12px 14px;border:1px solid rgba(11,23,48,.3);border-radius:4px;background:#F7FAFF;color:#0B1730;font:400 16px/1.4 Inter,system-ui,sans-serif}' +
    '.rvw textarea:focus{outline:2px solid #3D6394;outline-offset:1px;background:#fff}' +
    '.rvw-r{display:flex;align-items:center;gap:12px}' +
    '.rvw-f{display:flex;align-items:center;gap:6px;font-size:14.5px;font-weight:600;cursor:pointer;white-space:nowrap}' +
    '.rvw-f input{width:20px;height:20px;accent-color:#0A1E3A}' +
    '.rvw-s{min-height:48px;padding:0 20px;border:0;border-radius:4px;background:#0A1E3A;color:#fff;font:600 15.5px/1 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}' +
    '.rvw-s:hover{background:#3D6394}.rvw-s[disabled]{opacity:.6;cursor:default}' +
    '.rvw-st{grid-column:2/-1;min-height:0;font-size:13.5px;color:#44506A;margin-top:-6px}' +
    '.rvw-st:empty{display:none}.rvw-st.ok{color:#0B6B3A;font-weight:600}.rvw-st.bad{color:#B3261E;font-weight:600}' +
    '@media (max-width:820px){.rvw-in{grid-template-columns:1fr;gap:10px;padding:14px 20px 16px}.rvw-l span{font-size:16px}.rvw-r{justify-content:space-between}.rvw-s{flex:1;max-width:220px}.rvw-st{grid-column:1;margin-top:-2px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var boxes = [];
  Object.keys(NAMES).forEach(function (id) {
    var sec = document.getElementById(id); if (!sec) return;
    var d = document.createElement('div'); d.className = 'rvw'; d.setAttribute('data-fold', id);
    d.innerHTML = '<div class="rvw-in"><div class="rvw-l"><b>Review only · your comment</b><span></span></div>' +
      '<textarea aria-label="Comment on this fold" placeholder="Type your comment on this fold"></textarea>' +
      '<div class="rvw-r"><label class="rvw-f"><input type="checkbox"> Final</label><button type="button" class="rvw-s">Send my comments</button></div>' +
      '<div class="rvw-st" aria-live="polite"></div></div>';
    d.querySelector('.rvw-l span').textContent = NAMES[id];
    sec.parentNode.insertBefore(d, sec.nextSibling);
    var b = { id: id, title: NAMES[id], el: d, ta: d.querySelector('textarea'), fin: d.querySelector('input'), btn: d.querySelector('.rvw-s'), st: d.querySelector('.rvw-st') };
    b.ta.value = localStorage.getItem(K + 'c-' + id) || '';
    b.fin.checked = localStorage.getItem(K + 'f-' + id) === '1';
    if (b.ta.value) b.st.textContent = 'Saved on this device. Not sent yet.';
    var tm = null;
    function save() {
      localStorage.setItem(K + 'c-' + id, b.ta.value); localStorage.setItem(K + 'f-' + id, b.fin.checked ? '1' : '0');
      b.st.className = 'rvw-st'; b.st.textContent = 'Saved on this device. Not sent yet.';
      clearTimeout(tm); tm = setTimeout(function () {
        fetch(API + '/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deck: DECK, client: CID, slide: id, title: title(b), comment: b.ta.value, final: b.fin.checked }) }).catch(function () {});
      }, 800);
    }
    b.ta.addEventListener('input', save); b.fin.addEventListener('change', save);
    b.btn.addEventListener('click', function () { sendAll(b); });
    boxes.push(b);
  });
  function title(b) {
    if (b.id !== 'top') return b.title;
    var h = document.querySelector('.v4-hero'), opts = ['nadav', 'live', 'science', 'courses', 'cert'], i = h ? opts.indexOf(h.getAttribute('data-hero')) : -1;
    return 'Hero' + (i >= 0 ? ' (Hero ' + (i + 1) + ' showing)' : '');
  }
  function sendAll(from) {
    var items = boxes.map(function (b) { return { slide: b.id, title: title(b), comment: b.ta.value.trim(), final: b.fin.checked }; }).filter(function (i) { return i.comment || i.final; });
    if (!items.length) { from.st.className = 'rvw-st bad'; from.st.textContent = 'Nothing to send yet. Type a comment first.'; from.ta.focus(); return; }
    boxes.forEach(function (b) { b.btn.disabled = true; }); from.btn.textContent = 'Sending';
    var body = new URLSearchParams();
    body.set('formID', FORM); body.set('simple_spc', FORM + '-' + FORM); body.set('website', '');
    body.set('q2_q2_textbox0', items.map(function (i) { return i.title; }).join(', '));
    body.set('q3_q3_textarea1', items.map(function (i) { return i.title.toUpperCase() + (i.final ? ' (marked final)' : '') + '\n' + (i.comment || 'No comment.'); }).join('\n\n'));
    body.set('q4_q4_textbox2', location.href);
    fetch(API + '/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deck: DECK, client: CID, subject: 'Bar-Ilan site, fold comments', url: location.href, items: items }) }).catch(function () {});
    fetch('https://submit.jotform.com/submit/' + FORM, { method: 'POST', mode: 'no-cors', body: body })
      .then(function () {
        boxes.forEach(function (b) { if (b.ta.value.trim() || b.fin.checked) { b.st.className = 'rvw-st ok'; b.st.textContent = 'Sent. Thank you.'; } });
        from.st.className = 'rvw-st ok'; from.st.textContent = 'Sent: ' + items.length + (items.length === 1 ? ' fold.' : ' folds.') + ' Thank you.';
      })
      .catch(function () { from.st.className = 'rvw-st bad'; from.st.textContent = 'Not sent. Check your connection and press Send again.'; })
      .then(function () { boxes.forEach(function (b) { b.btn.disabled = false; }); from.btn.textContent = 'Send my comments'; });
  }
})();
