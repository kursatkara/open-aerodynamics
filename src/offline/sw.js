/* Keeps the site on the device after the first visit, so that notes, slides and marks work without a connection. The PDFs of a section
   are kept when the section is opened, since all of them together would be large.
   tools/build.js writes the name of the version (a hash of every file) and the lists of files. */
const NAME = 'open-aerodynamics-{{version}}', FILES = {{files}}, PDFS = {{pdfs}}, HOME = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME), old = (await caches.keys()).filter(k => k.startsWith('open-aerodynamics-') && k !== NAME); await c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })));
  for (const f of PDFS) for (const k of old) if (await (await caches.open(k)).match(f, { ignoreSearch: true })) await keep(f).catch(() => {});      // the ones this device had, in their new version
  await self.skipWaiting();
})()));
async function keep(f) { const c = await caches.open(NAME); if (!(await c.match(f))) await c.add(new Request(f, { cache: 'no-cache' })); }
// Other sites share this address (github.io), so only the caches of this site are removed.
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('open-aerodynamics-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
// the section that is open already when the first visit has put this worker in place
self.addEventListener('message', e => { const s = /((?:learn|start)\/[^/]+)\.html$/.exec((e.data || {}).page || ''); if (s) e.waitUntil(pdfs(s[1])); });
const pdfs = at => Promise.all(PDFS.filter(f => f.startsWith(`${at}-notes.pdf`) || f.startsWith(`${at}-slides.pdf`)).map(keep)).catch(() => {});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const kept = async () => (await caches.open(NAME)).match(u.pathname.endsWith('/') ? HOME + 'index.html' : e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (e.request.mode === 'navigate') {      // pages: the newest one when the network answers in time, else the one on the device
    const s = /((?:learn|start)\/[^/]+)\.html$/.exec(u.pathname); if (s) e.waitUntil(pdfs(s[1]));
    e.respondWith((async () => { const net = fetch(e.request), late = new Promise(ok => setTimeout(ok, 3500)); try { const r = await Promise.race([net, late.then(kept)]); if (r) return r; } catch (x) { const k = await kept(); if (k) return k; } return net; })()); return;
  }
  e.respondWith((async () => (await kept()) || fetch(e.request))());
});
