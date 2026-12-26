/* Finding the way, on every page: the list of all topics under the bar, the search, and on the home page the place in the menu. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, root = document.querySelector('meta[name=root]').content, bMenu = $('bMenu'), map = $('sitemap'), find = $('find'), q = $('q'), hits = $('hits');
  if (body.dataset.part) { const a = map.querySelector(`[data-part="${body.dataset.part}"]`); if (a) a.setAttribute('aria-current', 'true'); }

  /* ---------- the list of topics ---------- */
  const menu = (on, back) => { map.hidden = !on; bMenu.setAttribute('aria-expanded', on); if (on) { const a = map.querySelector('[data-part][aria-current]'); if (a) a.scrollIntoView({ block: 'nearest' }); } else if (back) bMenu.focus(); };
  bMenu.onclick = () => menu(map.hidden); map.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('pointerdown', e => { if (!map.hidden && !map.contains(e.target) && !bMenu.contains(e.target)) menu(false); });
  map.addEventListener('focusout', e => { if (e.relatedTarget && !map.contains(e.relatedTarget) && e.relatedTarget !== bMenu) menu(false); });

  /* ---------- search: the words are loaded when it is opened for the first time ---------- */
  let list = null; const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[–—]/g, '-').replace(/[’‘]/g, "'").toLowerCase(), KIND = { Topic: 5, Section: 4, Playground: 3, Path: 2, Tool: 2, Notebook: 0, Page: 1 };
  function load() { if (list) return; list = []; const s = document.createElement('script'); s.src = root + body.dataset.search; s.onload = () => { list = window.OASEARCH.map(r => ({ r, title: flat(r[0]), all: flat(r.join(' ')) })); look(); }; s.onerror = () => { list = null; $('found').textContent = 'The search could not be loaded.'; }; document.head.append(s); }
  function look() {
    const w = flat(q.value).split(/\s+/).filter(Boolean); hits.replaceChildren(); if (!w.length || !list || !list.length) { $('found').textContent = ''; return; }
    const start = (s, x) => (' ' + s.replace(/[^a-z0-9]+/g, ' ')).includes(' ' + x.replace(/[^a-z0-9]+/g, ' ')), score = o => (o.title === w.join(' ') ? 40 : 0) + (o.title.startsWith(w.join(' ')) ? 12 : 0) + w.reduce((n, x) => n + (start(o.title, x) ? 10 : o.title.includes(x) ? 5 : start(o.all, x) ? 1 : 0), 0) + KIND[o.r[2]];
    const l = list.filter(o => w.every(x => o.all.includes(x))).map(o => [score(o), o.r]).sort((a, b) => b[0] - a[0]); $('found').textContent = l.length > 30 ? `The first 30 of ${l.length} results` : l.length === 1 ? '1 result' : l.length ? `${l.length} results` : 'Nothing found. Try another word.';
    for (const [, [t, u, kind, where, cls]] of l.slice(0, 30)) { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = /^https?:/.test(u) ? u : root + u; a.className = cls; b.textContent = t; s.textContent = where ? `${kind} · ${where}` : kind; a.append(b, s); a.onclick = () => find.close(); li.append(a); hits.append(li); }
  }
  const search = () => { menu(false); load(); find.showModal(); q.focus(); q.select(); }; $('bSearch').onclick = search; q.oninput = look;
  find.addEventListener('click', e => { if (e.target === find) find.close(); });
  find.addEventListener('keydown', e => { const l = [...hits.querySelectorAll('a')], i = l.indexOf(document.activeElement), to = e.key === 'ArrowDown' ? l[i + 1] : e.key === 'ArrowUp' ? l[i - 1] || q : null; if (to) { e.preventDefault(); to.focus(); } else if (e.key === 'Enter' && e.target === q) { e.preventDefault(); if (l[0]) l[0].click(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !map.hidden) menu(false, true); if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,select,textarea,[contenteditable],dialog')) { e.preventDefault(); search(); } });

  /* ---------- on the home page: which part of it is on the screen ---------- */
  const parts = document.querySelector('.front') ? ['learn', 'playgrounds', 'paths', 'tools', 'reference'].map($) : [];
  if (parts.length) { let wait = 0; const spy = () => { wait = 0; const end = innerHeight + scrollY > document.documentElement.scrollHeight - 4, s = end ? parts[parts.length - 1] : parts.filter(e => e.getBoundingClientRect().top < innerHeight * 0.4).pop(), id = s && s.id; bMenu.classList.toggle('on', id === 'learn'); document.querySelectorAll('.menu a').forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(spy); }, { passive: true }); spy(); }
})();

/* The theme button and the offline copy, on every page. */
(() => {
  const root = document.documentElement, dark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark', b = document.getElementById('bTheme');
  if (b) b.onclick = () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* none */ } };
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').catch(() => {});
})();
