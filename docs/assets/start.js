/* Questions with a few choices and a reply to each of them. A wrong choice says why, and the reader can choose again. Nothing is kept. */
document.querySelectorAll('.quiz').forEach(q => {
  const l = [...q.querySelectorAll('button')], out = q.querySelector('.rep');
  l.forEach(b => { b.onclick = () => {
    const right = b.dataset.right != null; l.forEach(o => { o.setAttribute('aria-pressed', o === b); }); b.classList.add(right ? 'ok' : 'no');
    const w = document.createElement('b'); w.textContent = right ? 'Right. ' : 'Not quite. '; out.replaceChildren(w, b.nextElementSibling.content.cloneNode(true)); }; });
});

/* What a reader has done, kept in this browser only: { <slug>: { p: [numbers of the solved problems], done: true } } under "oa-progress".
   A page shows it in every element with data-progress="<slug>" and data-of="<number of problems>", and sums it up in data-total="<slug> <slug> ...". */
const Progress = (() => {
  const KEY = 'oa-progress', plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return plain(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
  const of = slug => { const r = plain(all()[slug]); return { p: Array.isArray(r.p) ? [...new Set(r.p.filter(n => Number.isInteger(n) && n > 0))] : [], done: r.done === true }; };
  const keep = (slug, r) => { const o = all(); if (r.p.length || r.done) o[slug] = r; else delete o[slug]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* no room or not allowed: the page works without it */ } paint(); };
  const solve = (slug, n) => { const r = of(slug); if (!r.p.includes(n)) { r.p.push(n); keep(slug, r); } }, finish = (slug, on) => keep(slug, { ...of(slug), done: on });
  function paint() {
    document.querySelectorAll('[data-progress]').forEach(e => { const r = of(e.dataset.progress), l = [r.done ? '✓ finished' : '', r.p.length ? `${r.p.length} of ${e.dataset.of} problems solved` : ''].filter(Boolean); e.textContent = l.join(', '); e.hidden = !l.length; });
    document.querySelectorAll('[data-total]').forEach(e => { const l = e.dataset.total.split(' '), n = l.filter(s => of(s).done).length; e.textContent = n ? `You have finished ${n} of ${l.length} sections.` : ''; e.hidden = !n; });
  }
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) paint(); }); addEventListener('pageshow', paint); paint();
  return { of, solve, finish, paint };
})();

/* Finding the way, on every page: the list of all topics under the bar, the search, and on the home page the place in the menu. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, root = document.querySelector('meta[name=root]').content, bMenu = $('bMenu'), map = $('sitemap'), find = $('find'), q = $('q'), hits = $('hits');
  if (body.dataset.part) { const a = map.querySelector(`[data-part="${body.dataset.part}"]`); if (a) a.setAttribute('aria-current', 'true'); }

  /* ---------- the list of topics ---------- */
  const menu = (on, back) => { map.hidden = !on; bMenu.setAttribute('aria-expanded', on); if (on) { const a = map.querySelector('[data-part][aria-current]'); if (a) a.scrollIntoView({ block: 'nearest' }); } else if (back) bMenu.focus(); };
  bMenu.onclick = () => menu(map.hidden); map.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('pointerdown', e => { if (!map.hidden && !map.contains(e.target) && !bMenu.contains(e.target)) menu(false); });
  map.addEventListener('focusout', e => { if (e.relatedTarget && !map.contains(e.relatedTarget) && e.relatedTarget !== bMenu) menu(false); });

  /* ---------- search: the titles and terms are loaded when it is opened for the first time, then the text of all pages ----------
     An entry is [title, address, kind, where, theme, more words or the definition, other names]. A word of the question has to be
     in the title, the entry or the text of the page, at the beginning of a word. Words such as "why" and "the" do not count. */
  let list = null, texts = null; const KIND = { Definition: 6, 'Start here': 6, Topic: 5, Section: 4, Playground: 3, Path: 2, Tool: 2, Notebook: 0, Page: 1 }, SMALL = new Set('a an and are as at be by calculate can compute do does explain for find from get how i in is it its me mean means my of on or s that the this to was what when where which why with you your'.split(' '));
  const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘']/g, '').toLowerCase(), clean = s => ' ' + flat(s).replace(/[^a-z0-9α-ω+]+/g, ' ').trim() + ' ';
  const stem = x => (x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x), script = (src, done) => { const s = document.createElement('script'); s.src = root + src; s.onload = done; s.onerror = () => { if (!list || !list.length) { list = null; $('found').textContent = 'The search could not be loaded.'; } }; document.head.append(s); };
  function load() {
    if (list) return; list = [];
    script(body.dataset.search, () => { list = window.OASEARCH.map(r => ({ r, title: clean(r[0]), names: (r[6] || []).map(clean), all: clean(r.slice(0, 6).concat(r[6] || []).join(' ')), text: r[2] === 'Page' || r[2] === 'Start here' ? r[1] : '' }));
      const at = new Map(list.filter(o => o.r[2] === 'Section').map(o => [o.r[1], o])); list = list.filter(o => { const s = o.text && at.get(o.r[1].split('#')[0]); if (!s || s.title !== o.title) return true; s.text = o.text; return false; });      // the first page of a section is the section
      look(); script(body.dataset.words, () => { texts = {}; for (const k in window.OATEXT) texts[k] = clean(window.OATEXT[k]); look(); }); });
  }
  // a piece of the text around the first of the words
  function piece(u, w, title) { const all = window.OATEXT[u], t = all.startsWith(title + ' ') ? all.slice(title.length + 1) : all, at = w.map(x => { const m = new RegExp('(^|[^a-z0-9])' + x.replace(/[+]/g, '\\+'), 'i').exec(t); return m ? m.index : -1; }).filter(i => i >= 0), i = Math.min(...at); if (!at.length) return ''; const a = i < 50 ? 0 : t.indexOf(' ', i - 50) + 1; return (a ? '… ' : '') + t.slice(a, a + 130).replace(/\s+\S*$/, '') + ' …'; }
  function look() {
    const ask = clean(q.value), every = ask.trim().split(' ').filter(Boolean), some = every.filter(x => !SMALL.has(x)), w = (some.length ? some : every).map(stem); hits.replaceChildren(); if (!w.length || !list || !list.length) { $('found').textContent = ''; return; }
    const phrase = ' ' + w.join(' '), start = x => (x.length > 1 ? ' ' + x : ` ${x} `), inText = (o, x) => !!texts && !!texts[o.text] && texts[o.text].includes(start(x));
    const score = o => (o.title === ask ? 40 : 0) + (o.names.includes(ask) ? 40 : 0) + (o.title.startsWith(phrase) ? 12 : 0) + (w.length > 1 && inText(o, w.join(' ')) ? 4 : 0) + w.reduce((n, x) => n + (o.title.includes(start(x)) ? 10 : o.names.some(m => m.startsWith(' ' + x)) ? 5 : o.all.includes(start(x)) ? 1 : 0), 0) + KIND[o.r[2]];
    const l = list.filter(o => w.every(x => o.all.includes(start(x)) || inText(o, x))).map(o => [score(o), o.r, o.text]).sort((a, b) => b[0] - a[0]); $('found').textContent = l.length > 30 ? `The first 30 of ${l.length} results` : l.length === 1 ? '1 result' : l.length ? `${l.length} results` : 'Nothing found. Try another word.';
    for (const [, [t, u, kind, where, cls, says], text] of l.slice(0, 30)) { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), more = kind === 'Definition' ? says : texts && window.OATEXT[text] ? piece(text, w, t) : ''; a.href = /^https?:/.test(u) ? u : root + u; a.className = cls; b.textContent = t; s.textContent = where ? `${kind} · ${where}` : kind; a.append(b, s); if (more) { const p = document.createElement('small'); p.textContent = more; a.append(p); } a.onclick = () => find.close(); li.append(a); hits.append(li); }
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
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage({ page: location.pathname })).catch(() => {});
})();
