/* Keeps the site on the device, so that notes, slides, marks and PDFs work without a connection. The first visit keeps the home page,
   the playgrounds and the shared files (CORE). A section, with its script and PDFs, is kept when it is first opened (SETS), because all
   sections together are large. tools/build.js writes the name of the version (a hash of every file) and both lists. */
const NAME = 'open-aerodynamics-72ca2cb792', CORE = ["assets/icon-180.png","assets/icon-512.png","assets/icon.svg","assets/math.css?v=92e9394e","assets/pdf-lib.min.js?v=72c052d9","assets/play-low-speed-wind-tunnel.js?v=82545bdb","assets/play-pitot-tube-venturi.js?v=1c51d239","assets/play-thin-airfoil-theory.js?v=e39ebdc5","assets/playground.css?v=e49cc721","assets/source-sans-3-greek-wght-normal.woff2?v=bbbb2ff8","assets/source-sans-3-latin-ext-wght-normal.woff2?v=a331b2f8","assets/source-sans-3-latin-wght-italic.woff2?v=509b3883","assets/source-sans-3-latin-wght-normal.woff2?v=c9015686","assets/source-serif-4-greek-wght-italic.woff2?v=96232e3b","assets/source-serif-4-greek-wght-normal.woff2?v=046bd539","assets/source-serif-4-latin-ext-wght-normal.woff2?v=07903aec","assets/source-serif-4-latin-wght-italic.woff2?v=0f994f48","assets/source-serif-4-latin-wght-normal.woff2?v=42c9a212","assets/style.css?v=85518f65","assets/theme.js?v=843ab9da","index.html","manifest.webmanifest","playgrounds/low-speed-wind-tunnel.html","playgrounds/pitot-tube-venturi.html","playgrounds/thin-airfoil-theory.html"], SETS = {"similarity-and-atmosphere":["assets/similarity-and-atmosphere.js?v=b3cfc086","learn/similarity-and-atmosphere.html"],"conservation-laws":["assets/conservation-laws.js?v=f5c4877c","learn/conservation-laws.html"],"thin-airfoil-theory":["assets/thin-airfoil-theory.js?v=f66a3460","assets/thin-airfoil-theory.map.json?v=72bf52be","learn/thin-airfoil-theory-notes.pdf?v=f60bdb28","learn/thin-airfoil-theory-slides.pdf?v=81e493e8","learn/thin-airfoil-theory.html"]}, HOME = new URL('./', self.location).href;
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
