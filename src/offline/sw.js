/* Keeps on the device what a reader has opened: the page, what it needs and its PDFs, so that it works without a connection. The whole site
   is kept only when the reader asks for it on the page about the site.
   tools/build.js writes the name of the version (a hash of every file), the lists of files and the size in MB. */
const NAME = 'open-aerodynamics-{{version}}', CORE = {{core}}, FILES = {{files}}, PDFS = {{pdfs}}, SIZE = {{size}}, HOME = new URL('./', self.location).href, WHOLE = HOME + '__whole';
const PAGES = new Set(FILES.filter(f => /\.html$/.test(f))), SECTION = /((?:learn|start)\/[^/]+)\.html$/, plain = f => f.split('?')[0];
const open = () => caches.open(NAME);
async function keep(f) { const c = await open(); if (!(await c.match(HOME + f))) await c.add(new Request(HOME + f, { cache: 'no-cache' })); }
// a page with the files that it names, and the PDFs of a section
async function keepPage(f) {
  if (!PAGES.has(f)) return; await keep(f); const t = await (await (await open()).match(HOME + f)).text(), l = new Set([...t.matchAll(/"(?:\.\.\/)?(assets\/[^"]+)"/g)].map(m => m[1])), s = SECTION.exec(f);
  await Promise.all([...FILES.filter(q => l.has(q)), ...(s ? PDFS.filter(q => [`${s[1]}-notes.pdf`, `${s[1]}-slides.pdf`].includes(plain(q))) : [])].map(q => keep(q).catch(() => {})));
}
async function keepAll(tell) {
  let done = 0; const l = FILES.slice(), one = async () => { while (l.length) { await keep(l.shift()); if (!(++done % 10)) tell({ done, of: FILES.length }); } };
  await Promise.all([one(), one(), one(), one(), one(), one()]); await (await open()).put(WHOLE, new Response('yes')); tell({ whole: true, size: SIZE });
}
self.addEventListener('install', e => e.waitUntil((async () => {
  await Promise.all(CORE.map(keep)); const old = (await caches.keys()).filter(k => k.startsWith('open-aerodynamics-') && k !== NAME);      // what this device had, in its new version
  for (const k of old) {
    const c = await caches.open(k), had = (await c.keys()).map(r => plain(r.url).slice(HOME.length)); if (await c.match(WHOLE)) { await keepAll(() => {}).catch(() => {}); }
    // before version 1.1 every device had all pages; the ones that were opened there are those with a PDF
    const each = had.length > 300 && !(await c.match(WHOLE)) ? had.filter(f => /-notes\.pdf$/.test(f)).map(f => f.replace('-notes.pdf', '.html')) : had.filter(f => PAGES.has(f)); for (const f of each) await keepPage(f).catch(() => {});
  }
  await self.skipWaiting();
})()));
// Other sites share this address (github.io), so only the caches of this site are removed.
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('open-aerodynamics-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => {
  const d = e.data || {}, tell = m => e.source && e.source.postMessage({ offline: m });
  if (d.page) { const f = new URL(d.page, HOME).href.slice(HOME.length); e.waitUntil(keepPage(f || 'index.html').catch(() => {})); }      // the page that is open when the first visit has put this worker in place
  if (d.offline === 'ask') e.waitUntil((async () => tell({ whole: !!(await (await open()).match(WHOLE)), size: SIZE }))());
  if (d.offline === 'whole') e.waitUntil(keepAll(tell).catch(() => tell({ failed: true })));
  if (d.offline === 'less') e.waitUntil((async () => { const c = await open(), stay = new Set(CORE.map(f => HOME + f)); for (const r of await c.keys()) if (!stay.has(r.url)) await c.delete(r); tell({ whole: false, size: SIZE }); })());
});
const NONE = () => new Response('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Not on this device · Open Aerodynamics</title><body style="font:18px/1.5 sans-serif;max-width:34em;margin:12vh auto;padding:0 20px"><h1>This page is not on this device</h1><p>There is no connection, and you have not opened this page here before. Pages that you have opened work without a connection. To keep the whole site, use the button on the page about the site when you are connected.</p><p><a href="' + HOME + 'index.html">Topics</a> · <a href="' + HOME + 'about.html#offline">About the site</a></p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const kept = async () => (await open()).match(u.pathname.endsWith('/') ? HOME + 'index.html' : e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (e.request.mode === 'navigate') {      // pages: the newest one when the network answers in time, else the one on the device
    const f = plain(u.href).slice(HOME.length); if (PAGES.has(f)) e.waitUntil(keepPage(f).catch(() => {}));
    e.respondWith((async () => { const net = fetch(e.request), late = new Promise(ok => setTimeout(ok, 3500)); try { const r = await Promise.race([net, late.then(kept)]); if (r) return r; } catch (x) { return (await kept()) || NONE(); } return net.catch(NONE); })()); return;
  }
  e.respondWith((async () => (await kept()) || fetch(e.request))());
});
