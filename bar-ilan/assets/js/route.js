// Keep only the sales route on internal navigation, never advertising identifiers.
(() => {
  const q = new URLSearchParams(location.search);
  const cid = q.getAll('cid').find(v => ['116641','116770'].includes(v));
  if (!cid) return;
  const grp = cid === '116641' && q.getAll('adGroupID').includes('108721');
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    const u = new URL(a.href);
    if (u.origin !== location.origin || !/^\/bar-ilan\/(index\.html|legal\.html|blog\/[^/]*)?$/.test(u.pathname)) continue;
    u.searchParams.set('cid',cid);
    if (grp) u.searchParams.set('adGroupID','108721');
    a.href = u.href;
  }
})();
