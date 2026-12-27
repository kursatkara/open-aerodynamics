/* "Appearance" in the top bar of every page: the design, light or dark, and in the sections also the paper and the layout of the notes.
   A section (reader.js) adds what only it can do through Look.on. The choice is kept under oa-look and theme, for the whole site. */
window.Look = (() => {
  const $ = id => document.getElementById(id), root = document.documentElement, panel = $('look'), button = $('bLook'), on = { open() {}, layout() {} };
  const now = { look: 'white', lines: 'none', layout: 'flow', pdf: false, keys: true }; try { Object.assign(now, JSON.parse(localStorage.getItem('oa-look') || '{}')); } catch (e) { /* none */ }
  const press = (id, v, k) => { if ($(id)) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === v)); };
  function paint() {
    root.dataset.look = now.look; root.dataset.lines = now.lines; press('lookCards', now.look, 'look'); press('lookTheme', root.dataset.theme || '', 'v'); press('lookLines', now.lines, 'v'); press('lookLayout', now.layout, 'v');
    if ($('lookPdf')) { $('lookPdf').checked = now.pdf; $('lookKeys').checked = now.keys; }
  }
  const set = o => { Object.assign(now, o); try { localStorage.setItem('oa-look', JSON.stringify(now)); } catch (e) { /* none */ } paint(); };
  function theme(v) { try { if (v) { root.dataset.theme = v; localStorage.setItem('theme', v); } else { delete root.dataset.theme; localStorage.removeItem('theme'); } } catch (e) { /* none */ } paint(); }
  function open(yes) {
    if (yes) on.open(); panel.hidden = !yes; button.setAttribute('aria-expanded', yes);
    if (yes) ($('lookCards').querySelector('[aria-pressed=true]') || $('lookCards').querySelector('button')).focus({ preventScroll: true }); else if (panel.contains(document.activeElement)) button.focus({ preventScroll: true });
  }
  if (panel && button) {
    button.onclick = () => open(panel.hidden);
    panel.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const at = b.parentNode.id;
      if (b.dataset.look) set({ look: b.dataset.look, lines: b.dataset.lines }); else if (at === 'lookTheme') theme(b.dataset.v); else if (at === 'lookLines') set({ lines: b.dataset.v }); else if (at === 'lookLayout') on.layout(() => set({ layout: b.dataset.v }));
    });
    panel.addEventListener('change', e => { if (e.target.id === 'lookPdf') set({ pdf: e.target.checked }); if (e.target.id === 'lookKeys') set({ keys: e.target.checked }); });
    document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); button.focus({ preventScroll: true }); } });
    paint();
  }
  return { now, on, open, set };
})();
