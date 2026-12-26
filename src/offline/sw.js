/* Keeps the site on the device, so that notes, slides, marks and PDFs work without a connection. The first visit keeps the home page,
   the playgrounds and the shared files (CORE). A section, with its script and PDFs, is kept when it is first opened (SETS), because all
   sections together are large. tools/build.js writes the name of the version (a hash of every file) and both lists. */
const NAME = 'open-aerodynamics-{{version}}', CORE = {{core}}, SETS = {{sets}}, HOME = new URL('./', self.location).href;
const setOf = url => { const m = /learn\/([\w-]+)\.html$/.exec(url.split(/[?#]/)[0]); return (m && url.startsWith(HOME) && SETS[m[1]]) || null; }, add = (c, l) => c.addAll(l.map(f => new Request(f, { cache: 'no-cache' })));
async function keep(url) { const l = setOf(url); if (!l) return; const c = await caches.open(NAME); if (!(await Promise.all(l.map(f => c.match(f)))).every(Boolean)) await add(c, l); }
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME); await add(c, CORE);
  // the sections that an earlier version of the site kept here are kept again
  for (const k of await caches.keys()) if (k.startsWith('open-aerodynamics-') && k !== NAME) for (const r of await (await caches.open(k)).keys()) await keep(r.url).catch(() => {});
  await self.skipWaiting();
})()));
// Other sites share this address (github.io), so only the caches of this site are removed.
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('open-aerodynamics-') && k !== NAME) await caches.delete(k); await self.clients.claim(); for (const w of await self.clients.matchAll({ type: 'window' })) await keep(w.url).catch(() => {}); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const kept = async () => (await caches.open(NAME)).match(u.pathname.endsWith('/') ? HOME + 'index.html' : e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (e.request.mode === 'navigate') {      // pages: the newest one when the network answers in time, else the one on the device
    e.waitUntil(keep(u.href).catch(() => {}));
    e.respondWith((async () => { const net = fetch(e.request), late = new Promise(ok => setTimeout(ok, 3500)); try { const r = await Promise.race([net, late.then(kept)]); if (r) return r; } catch (x) { const k = await kept(); if (k) return k; } return net; })()); return;
  }
  e.respondWith((async () => (await kept()) || fetch(e.request))());
});
