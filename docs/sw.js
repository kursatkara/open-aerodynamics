/* Keeps the site on the device after the first visit, so that notes, slides, marks and PDFs work without a connection.
   tools/build.js writes the name of the version (a hash of every file) and the list of files. */
const NAME = 'open-aerodynamics-1dadb4ea2b', FILES = ["assets/icon-180.png","assets/icon-512.png","assets/icon.svg","assets/isentropic-flow.js?v=d0cae68d","assets/isentropic-flow.map.json?v=9733832a","assets/math.css?v=92e9394e","assets/pdf-lib.min.js?v=72c052d9","assets/play-mach-waves-sonic-boom.js?v=acd78d70","assets/play-thin-airfoil-theory.js?v=de80be36","assets/playground.css?v=e49cc721","assets/source-sans-3-greek-wght-normal.woff2?v=bbbb2ff8","assets/source-sans-3-latin-ext-wght-normal.woff2?v=a331b2f8","assets/source-sans-3-latin-wght-italic.woff2?v=509b3883","assets/source-sans-3-latin-wght-normal.woff2?v=c9015686","assets/source-serif-4-greek-wght-italic.woff2?v=96232e3b","assets/source-serif-4-greek-wght-normal.woff2?v=046bd539","assets/source-serif-4-latin-ext-wght-normal.woff2?v=07903aec","assets/source-serif-4-latin-wght-italic.woff2?v=0f994f48","assets/source-serif-4-latin-wght-normal.woff2?v=42c9a212","assets/style.css?v=e821084c","assets/theme.js?v=843ab9da","assets/thin-airfoil-theory.js?v=307bba28","assets/thin-airfoil-theory.map.json?v=45079512","index.html","learn/isentropic-flow-notes.pdf?v=b4b49b21","learn/isentropic-flow-slides.pdf?v=6eb20c75","learn/isentropic-flow.html","learn/thin-airfoil-theory-notes.pdf?v=bd1772e5","learn/thin-airfoil-theory-slides.pdf?v=d3e23329","learn/thin-airfoil-theory.html","manifest.webmanifest","playgrounds/mach-waves-sonic-boom.html","playgrounds/thin-airfoil-theory.html"], HOME = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME); await c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))); await self.skipWaiting();
})()));
// Other sites share this address (github.io), so only the caches of this site are removed.
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('open-aerodynamics-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const kept = async () => (await caches.open(NAME)).match(u.pathname.endsWith('/') ? HOME + 'index.html' : e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (e.request.mode === 'navigate') {      // pages: the newest one when the network answers in time, else the one on the device
    e.respondWith((async () => { const net = fetch(e.request), late = new Promise(ok => setTimeout(ok, 3500)); try { const r = await Promise.race([net, late.then(kept)]); if (r) return r; } catch (x) { const k = await kept(); if (k) return k; } return net; })()); return;
  }
  e.respondWith((async () => (await kept()) || fetch(e.request))());
});
