// Keep only the sales route on internal navigation, never advertising identifiers.
(() => {
  const q = new URLSearchParams(location.search);
  const cid = q.get('cid');
  if (q.getAll('cid').length !== 1 || !['116641','116770'].includes(cid)) return;
  if (q.has('adGroupID') && (q.getAll('adGroupID').length !== 1 ||
      cid !== '116641' || q.get('adGroupID') !== '108721')) return;
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    const u = new URL(a.href);
    if (u.origin !== location.origin || !/^\/bar-ilan\/(index\.html|legal\.html|blog\/[^/]*)?$/.test(u.pathname)) continue;
    u.searchParams.set('cid',cid);
    if (q.has('adGroupID')) u.searchParams.set('adGroupID','108721');
    a.href = u.href;
  }
})();
