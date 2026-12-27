/* The panel "Ask or report an error": one discussion for each page, kept in the GitHub Discussions of the repository and shown by giscus.
   This file is loaded when a reader opens the panel (theme.js), and only then giscus.app is asked. The thread has the address of the page in
   the site as its title ("learn/thin-airfoil-theory"). The way it works follows js/feedback.js of ml-to-genai by Sabit Ekin (MIT License, see
   THIRD-PARTY.md): the place of a reader, the text they selected, the way back after signing in, the theme. */
window.Ask = (() => {
  const SET = {"repoId":"R_kgDOWh9hxA","category":"Q&A","categoryId":"DIC_kwDOWh9hxM4DOf_h","repo":"kursatkara/open-aerodynamics","base":"https://kursatkara.github.io/open-aerodynamics/"}, HOST = 'https://giscus.app', root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), $ = q => panel.querySelector(q);
  const page = document.querySelector('link[rel=canonical]').href, id = page.slice(SET.base.length).replace(/\.html$/, '') || 'home', title = document.title.split(' · ')[0], threads = `https://github.com/${SET.repo}/discussions`;
  let panel = null, from = null, picked = '';

  // where the reader is: the page of the notes, the slide, or the case in a playground
  function place() {
    const R = window.Reader; if (!R) return { name: title, hash: location.hash.slice(1) };
    const s = R.here(), own = s.id.startsWith('x-'), p = /^#p\d+$/.test(location.hash) && document.getElementById(location.hash.slice(1)), one = p && s.p.contains(p);      // a page that the reader added exists only on this device
    return { name: `${title}, ${own ? 'a page of my own' : one ? `problem ${location.hash.slice(2)}` : `${s.slide ? 'slide' : 'page'} “${(s.p.querySelector('h2') || s.p.querySelector('h1') || { textContent: s.id }).textContent.trim()}”`}`, hash: own ? '' : one ? location.hash.slice(1) : s.id };
  }
  const md = t => t.replace(/[\\`*_<>[\]#|~$]/g, '\\$&').replace(/@/g, '@\u200b');      // as plain text in Markdown, and nobody is notified by an @
  const text = () => { const p = place(); return `**Where:** [${md(p.name)}](${page}${p.hash ? '#' + p.hash : ''})\n\n${picked ? `> ${md(picked)}\n\n` : ''}`; };
  function show() {
    if (!panel || panel.hidden) return; $('.where').textContent = place().name; const q = $('blockquote'); q.textContent = picked; q.hidden = !picked;
  }
  function copy() {
    const say = $('.said'), t = text(), byHand = () => { say.textContent = 'Copy these lines into your comment:'; const a = document.createElement('textarea'); a.readOnly = true; a.rows = 4; a.value = t; a.setAttribute('aria-label', 'Your place'); say.append(a); a.select(); };
    try { navigator.clipboard.writeText(t).then(() => { say.textContent = 'Copied. Paste it into your comment.'; }, byHand); } catch (e) { byHand(); }
  }

  const theme = () => ((root.dataset.theme || (dark.matches ? 'dark' : 'light')) === 'dark' ? 'dark' : 'light');
  const tell = set => { const f = $('.giscus iframe'); if (f) f.contentWindow.postMessage({ giscus: { setConfig: set } }, HOST); };
  function load() {
    const box = $('.giscus'), s = document.createElement('script'), was = location.hash, p = place(), note = $('.wait'); note.textContent = 'Loading the comments …';
    // giscus takes the first lines of a new discussion and its link from these two tags
    const tags = [['name', 'giscus:backlink', page], ['property', 'og:description', `**Where:** ${md(p.name)}`]].map(([k, n, v]) => { const m = document.createElement('meta'); m.setAttribute(k, n); m.content = v; document.head.prepend(m); return m; });
    if (p.hash) box.id = p.hash;      // after signing in on GitHub, the reader comes back to the address of the page and this id
    const done = () => { tags.forEach(m => m.remove()); box.removeAttribute('id'); if (was && !location.hash) history.replaceState(null, '', was); };
    Object.entries({ repo: SET.repo, repoId: SET.repoId, category: SET.category, categoryId: SET.categoryId, mapping: 'specific', term: id, strict: '1', reactionsEnabled: '0', emitMetadata: '0', inputPosition: 'top', theme: theme(), lang: 'en' }).forEach(([k, v]) => { s.dataset[k] = v; });
    s.src = HOST + '/client.js'; s.async = true; s.crossOrigin = 'anonymous'; s.onload = () => { done(); note.textContent = ''; };
    s.onerror = () => { done(); s.remove(); load.done = false; note.innerHTML = `The comments cannot be loaded: there is no connection, or this network does not allow giscus.app. You can write <a class="inl" href="${threads}">on GitHub</a> as well.`; }; box.append(s); load.done = true;
  }

  function make() {
    panel = document.createElement('aside'); panel.className = 'asker'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'askT');
    panel.innerHTML = `<button type="button" class="btn x" aria-label="Close">✕</button><h2 id="askT">Ask or report an error</h2>
      <p>Comments on this page are public, in the <a class="inl" href="${threads}">discussions on GitHub</a>. Everyone can read them. To write, sign in with a free GitHub account.</p>
      <div class="at"><p><b>You are at</b> <span class="where"></span></p><blockquote hidden></blockquote><button type="button" class="btn copy">Copy my place</button><p class="note said" role="status">Paste it into your comment, so that others find the spot. Text that you select on the page goes with it.</p></div>
      <p class="note wait" role="status"></p><div class="giscus"></div>`;
    document.body.append(panel); $('.x').onclick = close; $('.copy').onclick = copy;
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
    // the selected text is remembered, because a tap on the panel clears the selection
    const inside = e => e && e.closest && e.closest('.asker,[data-ask]');
    document.addEventListener('selectionchange', () => { const s = getSelection(), n = s.anchorNode, e = n && (n.nodeType === 1 ? n : n.parentElement); if (!e || s.isCollapsed || inside(e)) return; const t = (s + '').replace(/\s+/g, ' ').trim(); if (t) { picked = t.length > 300 ? t.slice(0, 299) + '…' : t; show(); } });
    document.addEventListener('pointerdown', e => { if (picked && !inside(e.target)) { picked = ''; show(); } }, true);
    let t = 0; const later = () => { clearTimeout(t); t = setTimeout(show, 200); }; addEventListener('scroll', later, { passive: true }); addEventListener('hashchange', later); document.addEventListener('click', later);
    new MutationObserver(() => tell({ theme: theme() })).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); dark.addEventListener('change', () => tell({ theme: theme() }));
  }
  function close() { panel.hidden = true; if (from && from.isConnected) from.focus({ preventScroll: true }); }
  function open(by) {
    if (!panel) make(); from = by || null; const s = getSelection(), e = s.anchorNode && s.anchorNode.parentElement; if (!s.isCollapsed && e && !e.closest('.asker,[data-ask]')) picked = (s + '').replace(/\s+/g, ' ').trim().slice(0, 300);
    panel.hidden = false; show(); if (!load.done) load(); $('.x').focus({ preventScroll: true });
  }
  return { open, close };
})();
