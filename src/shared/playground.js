/* =====================================================================
   The page of a playground: controls, figure, moving tracers, the equation
   behind a point, two cases, tutorial, questions and challenge, the values in words
   and tables, the address of a case, and tables to save. The figure itself is made by the
   playground's figure.js; its format is in figures.js.
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id), W = 1600, H = 900, { abs, min, max, hypot } = Math;
  const game = Play.list[0], { runs = [], steps = [], lesson = [], draw = [], measured = [], glide, challenge } = game.play, SVG = 'http://www.w3.org/2000/svg';
  const svg = $('pg_svg'), stage = $('pg_stage'), scroller = $('pg_fig'), tip = $('pg_tip'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), rich = Play.words;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.innerHTML = rich(text); return e; };
  const button = (text, fn, cls = '') => { const b = make('button', ('mini ' + cls).trim(), text); b.type = 'button'; b.onclick = fn; return b; };

  /* ---------- the figure ---------- */
  const ruler = document.createElement('canvas').getContext('2d'), small = matchMedia('(max-width: 699px)'); let big = 1, tight = null;
  const widthOf = (t, size) => { ruler.font = `100px "Source Sans 3", system-ui, sans-serif`; return ruler.measureText(t).width * size * big / 100; };
  // On a phone the whole figure fits the screen. Its labels are then drawn larger where there is room: each run of text (a label with its
  // subscripts) takes its place from the figure laid out with larger text, unless it would meet another label or leave the figure.
  const LARGE = 1.45, plainWidth = m => widthOf(m.text, m.size), textBox = (m, k) => { const y = m.y + 0.62 * m.size, h = 0.4 * k * m.size; return [m.x, y - h, m.x + k * plainWidth(m), y + h]; };
  const meet = (a, b) => min(a[2], b[2]) - max(a[0], b[0]) > -3 && min(a[3], b[3]) - max(a[1], b[1]) > 1;
  function enlarge(marks, v, held) {
    if (!tight) return marks;
    let other; big = LARGE; try { other = Play.build(game.id, v, widthOf, held).marks.filter(m => m.text != null); } catch (e) { other = []; } big = 1;
    const own = marks.filter(m => m.text != null); if (other.length !== own.length || own.some((m, i) => m.text !== other[i].text)) return marks;
    const runs = []; own.forEach((m, i) => { const p = own[i - 1], next = p && abs(m.y - p.y) < p.size && abs(m.x - p.x - plainWidth(p)) < 0.3 * p.size; if (next) runs[runs.length - 1].push(i); else runs.push([i]); });
    const boxes = own.map(m => textBox(m, 1)), view = svg.viewBox.baseVal;
    runs.forEach((run, n) => {
      const l = run.map(i => textBox(other[i], LARGE)), out = l.some(b => b[0] < view.x + 4 || b[2] > view.x + view.width - 4 || b[1] < view.y || b[3] > view.y + view.height);
      if (tight.has(n) || out || l.some(b => boxes.some((c, j) => !run.includes(j) && meet(b, c)))) { tight.add(n); return; }      // small once, small until the figure is opened again: no flicker
      run.forEach((i, j) => { boxes[i] = l[j]; own[i].k = LARGE; own[i].x = other[i].x; own[i].y = other[i].y; });
    }); return marks;
  }
  const color = c => (/^[a-z-]+$/.test(c) ? `var(--${c})` : c), r1 = x => +x.toFixed(1), points = l => l.map(q => r1(q[0]) + ',' + r1(q[1])).join(' ');
  function mark(m) {
    const c = color(m.c);
    if (m.text != null) return `<text x="${r1(m.x)}" y="${r1(m.y + (0.62 + 0.35 * (m.k || 1)) * m.size)}" style="fill:${c};font-size:${r1(m.size * (m.k || 1))}px${m.halo ? ';paint-order:stroke;stroke:var(--bg);stroke-width:7px;stroke-linejoin:round' : ''}">${esc(m.text)}</text>`;
    const dash = m.dash === 'dash' ? ` stroke-dasharray="${r1(1.6 * m.w + 8)} ${r1(2.4 * m.w + 8)}"` : m.dash ? ` stroke-dasharray="0.01 ${r1(1.6 * m.w + 7)}"` : '';
    if (m.arrow) {
      const [a, b] = m.arrow, l = hypot(b[0] - a[0], b[1] - a[1]), h = min(0.5 * l, 8 + 2.8 * m.w), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [b[0] - 0.9 * h * u[0], b[1] - 0.9 * h * u[1]], s = 0.38 * h;
      return `<polyline points="${points([a, e])}" fill="none" style="stroke:${c}" stroke-width="${m.w}" stroke-linecap="butt"${dash}/><polygon points="${points([b, [b[0] - h * u[0] - s * u[1], b[1] - h * u[1] + s * u[0]], [b[0] - h * u[0] + s * u[1], b[1] - h * u[1] - s * u[0]]])}" style="fill:${c}"/>`;
    }
    if (m.area) return `<polygon points="${points(m.pts)}" style="fill:${c}"/>`;
    return `<polyline points="${points(m.pts)}" style="fill:${m.fill ? 'color-mix(in srgb,' + c + ' 14%,var(--bg))' : 'none'};stroke:${c}" stroke-width="${m.w}" stroke-linejoin="round" stroke-linecap="round"${dash}${m.key === 'measured' && m.at ? ' data-measured=""' : ''}/>`;
  }
  const first = Object.fromEntries(game.params.map(p => [p.name, p.v]));
  const now = { v: { ...first }, held: [], flow: null, tip: null, handles: [], fields: [], facts: [], warn: [], goals: [], bad: false };     // what is on the page
  let run = null, next = null, mode = 'explore', dragged = null, given = null, sheet = null;      // given = the values that a challenge does not let change

  const reach = () => max(11, 13 * W / (svg.getBoundingClientRect().width || W));      // a handle is taken within 13 CSS px of its middle
  function show(v, asIs) {             // draws the figure for the values v; false when they cannot be used
    if (given) v = { ...v, ...given }; if (game.play.carry && !asIs) v = game.play.carry(v, now.v);
    const held = now.held; let marks, note; $('pg_bad').hidden = true;
    try {
      const b = Play.build(game.id, v, widthOf, held); marks = enlarge(b.marks, v, held); note = b.note;
      Object.assign(now, { v: b.v, held: b.held, flow: b.flow || null, tip: b.tip || null, handles: b.handles || [], fields: b.fields, data: b.data, facts: b.facts, warn: b.warn, goals: b.goals, model: b.model, parts: b.parts, test: b.test, bad: false });
    } catch (e) {
      if (!e.theory) { $('pg_bad').innerHTML = rich(e.message + ' The figure is unchanged.'); $('pg_bad').hidden = false; return false; }
      marks = Play.refuse(game.id, v, e.message, widthOf); note = e.message; Object.assign(now, { v, flow: null, tip: null, data: [], facts: [], warn: [], goals: now.goals.map(q => ({ ...q, is: 'no result here', ok: false })), bad: true });      // the handles stay, to go back
    }
    svg.innerHTML = marks.map(mark).join('') + now.handles.map(h => `<circle class="reach" data-name="${h.name}" cx="${r1(h.x)}" cy="${r1(h.y)}" r="${r1(reach())}"/>`).join('') + now.handles.map(h => `<circle class="grip${dragged === h.name ? ' on' : ''}" data-name="${h.name}" cx="${r1(h.x)}" cy="${r1(h.y)}" r="11"/>`).join('');
    $('pg_note').innerHTML = rich(note); $('pg_note').classList.toggle('playbad', now.bad); now.note = note; tell(); sync(); goals(); fitting(); settle(); if (tipAt) explain(tipAt); showBar(); stir(); return true;
  }
  const plain = v => { const o = { ...v }; delete o.ref; delete o.tag; delete o.test; return o; };
  function set(name, x) {             // one value, or an object of several
     stop(); if (!next) requestAnimationFrame(() => { const v = next; next = null; if (v) show(v); }); next = { ...(next || now.v), ...(typeof name === 'object' ? name : { [name]: x }) }; }
  function jump(v) { next = null; show(v, true); }      // to values that are right as they are

  const fit = () => { const on = scroller.classList.contains('large'); tight = small.matches && !on ? new Set() : null; $('pg_large').setAttribute('aria-pressed', on); $('pg_large').textContent = on ? 'Fit the screen' : 'Larger figure'; };
  $('pg_large').onclick = () => { noTip(); scroller.classList.toggle('large'); fit(); show(now.v, true); }; small.addEventListener('change', () => { fit(); show(now.v, true); });

  /* ---------- the values in words: warnings, tables and what a screen reader hears ---------- */
  let shownWarn = '', heard = '', rest = 0, moved = false; const cells = { is: [...document.querySelectorAll('[data-is]')], out: $('pg_out') }, put = (e, t) => { if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = rich(t); } };
  const written = (p, x) => (typeof x === 'boolean' ? (x ? 'yes' : 'no') : typeof x === 'number' ? String(+x.toFixed(3)).replace('-', '−') : x);
  $('pg_text').classList.add('live'); document.querySelectorAll('#pg_text .now[hidden]').forEach(e => { e.hidden = false; });
  function tell() {
    const w = now.warn.join('\n'); if (w !== shownWarn) { shownWarn = w; $('pg_warn').replaceChildren(...now.warn.map(t => make('p', '', t))); $('pg_warn').hidden = !w || !!sheet; }
    cells.is.forEach(e => put(e, written(null, now.v[e.dataset.is]))); if (now.model) put($('pg_model'), now.model);
    // The names of the results can depend on the state. Each present value goes to the row with its name (the second of two equal names to the second
    // row); a result that the first values do not have gets a row of its own, below
    const seen = {}, key = t => { const k = t.trim(); seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; }, left = new Map(now.facts.map(q => [key(q[0]), q])); Object.keys(seen).forEach(k => delete seen[k]);
    [...cells.out.rows].filter(r => !r.dataset.more).forEach(r => { const k = key(r.dataset.name), q = left.get(k); put(r.cells[2], q ? q[1] : '–'); left.delete(k); });
    const more = [...cells.out.rows].filter(r => r.dataset.more), extra = [...left.values()];
    extra.forEach(([name, value], i) => { const r = more[i] || cells.out.appendChild(make('tr')); if (!more[i]) { r.dataset.more = '1'; const h = make('th'); h.scope = 'row'; r.append(h, make('td', '', '–'), make('td', 'now')); } put(r.cells[0], name.trim()); put(r.cells[2], value); });
    more.slice(extra.length).forEach(r => r.remove());
  }
  // After a pause, never while a value moves: the address of the case, and the result for a screen reader
  function settle() { clearTimeout(rest); rest = setTimeout(() => { if (run || dragged) { settle(); return; } if (sheet) { keep(); return; } const t = [now.note, ...now.warn, ...(given ? [reached() ? 'All goals are reached.' : `${now.goals.filter(q => q.ok).length} of ${now.goals.length} goals are reached.`] : [])].join(' '); if (moved && t !== heard) $('pg_said').innerHTML = rich(t); heard = t; moved = true; keep(); solved(); }, 700); }

  /* ---------- the address of a case: the values that differ from the first ones ---------- */
  const caseOf = v => { const q = new URLSearchParams(); game.params.forEach(p => { const x = v[p.name]; if (x !== first[p.name]) q.set(p.name, typeof x === 'boolean' ? +x : typeof x === 'number' ? +x.toPrecision(10) : x); }); return String(q); };
  const task = () => (sheet ? 'draw' : given ? 'challenge' : now.v.test && !now.test.off.length ? (now.v.test > 1 ? 'measured-' + now.v.test : 'measured') : ''), MEASURE = /^measured(?:-(\d))?$/;
  const address = () => { const c = given ? caseOf(now.v) : task() || caseOf(now.v); return location.href.split('#')[0] + (c ? '#' + c : ''); };
  function keep() { const c = task() || caseOf(now.v), h = location.hash.slice(1); if (h !== c && (c || h.includes('=') || h === 'challenge' || h === 'draw' || MEASURE.test(h))) try { history.replaceState(history.state, '', c ? '#' + c : location.pathname + location.search); } catch (e) { /* the case is then not in the address; the button still gives it */ } }
  function fromAddress() {           // the values in the address, each through the check of its range; null when it holds no case
    const h = location.hash.slice(1); if (!h.includes('=')) return null; const v = { ...first }, no = [];
    for (const [k, x] of new URLSearchParams(h)) { const p = game.params.find(q => q.name === k); if (!p) { no.push(`“${k.slice(0, 20)}” is not a value of this playground.`); continue; } const q = Play.value(p, x); if (q.x !== undefined) v[k] = q.x; if (q.say) no.push(p.hidden ? 'A place in the link is outside its range.' : q.say); }
    return { v, say: no.length ? `The link does not fit this playground everywhere. ${no.join(' ')}` : '' };
  }
  function open() { const c = fromAddress(); if (!c) return false; stop(); if (given || sheet || away) pick('explore'); now.held = []; jump(c.v); $('pg_link').textContent = c.say; return true; }
  const called = () => (challenge && location.hash === '#challenge' ? 'challenge' : draw.length && location.hash === '#draw' ? 'draw' : measured.length && MEASURE.test(location.hash.slice(1)) ? 'measured' : '');      // the task that the address names
  const testCalled = () => max(0, min(measured.length, +(MEASURE.exec(location.hash.slice(1)) || [])[1] || 1) - 1);
  addEventListener('hashchange', () => { if (called()) { if (mode !== called() || (mode === 'measured' && now.v.test !== testCalled() + 1)) pick(called()); } else if (location.hash.slice(1) !== caseOf(now.v)) open(); });
  // A link below the figure to its measured points: the address may already be this one, and the figure has to come into view
  if (measured.length) document.querySelectorAll('a[href]').forEach(a => { if (a.pathname === location.pathname && MEASURE.test(a.hash.slice(1))) a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); pick('measured'); $('pg_modes').scrollIntoView({ block: 'start' }); document.querySelector('#pg_modes [data-mode="measured"]').focus({ preventScroll: true }); }); });
  $('pg_copy').onclick = async () => {
    const a = address(), done = $('pg_link'); let ok = false; done.textContent = '';
    try { await navigator.clipboard.writeText(a); ok = true; } catch (e) { const t = make('textarea', 'sr'); t.value = a; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { /* shown below */ } t.remove(); $('pg_copy').focus(); }
    done.textContent = ok ? (sheet ? 'Copied. The link opens this drawing task.' : task().startsWith('measured') ? 'Copied. The link opens this comparison.' : `Copied. The link opens the playground with ${caseOf(now.v) ? 'these values' : 'the first values'}.`) : `Copy this address: ${a}`;
  };

  /* ---------- the numbers as files: the settings and results, and the tables of the figure ---------- */
  function files() {                   // one button for each table; they stay while values change
    const box = $('pg_save'), l = now.data || [], key = l.map(d => d.name).join(); if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(make('span', 'note', 'Save as CSV'), ...l.map(d => button(d.label, () => save(d.name)))); } box.hidden = !l.length;
  }
  function save(name) {
    const d = now.data.find(q => q.name === name), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Play.csv(d, address())], { type: 'text/csv;charset=utf-8' })); a.download = d.file + '.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $('pg_link').textContent = `Saved as ${d.file}.csv. The first lines name the case and the model.${now.v.ref ? (name === 'results' ? ' It holds both cases.' : ` It holds case ${now.v.tag}, the one you change.`) : ''}`;
  }

  /* ---------- controls ---------- */
  const syncs = [];
  /* Parts that the reader adds, such as sources and vortices: f.parts of the figure. Buttons above the figure add one (a click, or dragged to its place), a
     list among the controls names those that are there, and a small bar beside the chosen one changes its strength or deletes it. */
  let barOpen = false, showBar = () => {};
  function partsBox() {
    const strip = $('pg_add'), items = make('div', 'ctl partlist'), bar = make('div', 'partbar'), ghost = make('div', 'partghost'), chosen = () => now.parts.items.find(q => q.on), go = v => { stop(); next = null; show(v); };
    strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Add to the figure'); strip.append(make('span', 'note', now.parts.title));
    const adds = now.parts.add.map((a, i) => {
      const b = button('+ ' + a.name), add = at => { const to = now.parts.add[i].to(at); if (!to) return false; noTip(); go({ ...now.v, ...to }); return true; }; let from = null, held = '', skip = false; strip.append(b);
      b.onclick = () => { if (skip) { skip = false; return; } if (add()) { barOpen = true; showBar(); } };
      // dragged from the button: a label follows the pointer, and over the figure the new part itself
      b.addEventListener('pointerdown', e => { if (e.button || b.disabled) return; from = [e.clientX, e.clientY]; held = ''; skip = false; b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointermove', e => {
        if (!from || (!skip && hypot(e.clientX - from[0], e.clientY - from[1]) < 8)) return; skip = true; const [x, y] = place(e), over = x >= 0 && x <= W && y >= 0 && y <= H;
        if (!held && over && now.parts.over(x, y) && add([x, y])) { held = (now.handles.find(h => h.on) || {}).name; dragged = held; barOpen = false; showBar(); }
        const h = held && now.handles.find(q => q.name === held); if (h) set(h.to(x, y)); ghost.hidden = !!held; ghost.textContent = a.name; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
      });
      const end = () => { if (!from) return; from = null; ghost.hidden = true; if (held) { dragged = null; svg.querySelectorAll('.grip.on').forEach(c => c.classList.remove('on')); barOpen = true; showBar(); } setTimeout(() => { skip = false; }); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); return b;
    });
    ghost.hidden = true; document.body.append(ghost); bar.hidden = true; bar.setAttribute('role', 'group'); stage.append(bar);
    const name = make('b'), less = button('−', () => step(-1)), more = button('+', () => step(1)), slide = make('input'), value = make('span', 'num'), drop = button('Delete', () => remove());
    Object.assign(slide, { type: 'range' }); slide.oninput = () => { const q = chosen(); if (q) set(q.set(+slide.value)); }; slide.setAttribute('aria-label', 'Strength'); less.setAttribute('aria-label', 'Weaker'); more.setAttribute('aria-label', 'Stronger'); bar.append(name, less, slide, more, value, drop);
    const step = d => { const q = chosen(); if (q) go({ ...now.v, ...q.set(min(q.hi, max(q.lo, +(q.value + d * q.step).toFixed(6)))) }); };
    const remove = (q = chosen()) => { if (!q) return; barOpen = false; go({ ...now.v, ...q.remove }); stage.focus({ preventScroll: true }); };
    showBar = () => {
      const q = now.parts && chosen(); if (!barOpen || dragged || run || !q || now.bad) { bar.hidden = true; return; }
      put(name, q.name); put(value, q.says); Object.assign(slide, { min: q.lo, max: q.hi, step: q.step, value: q.value }); slide.setAttribute('aria-label', `Strength of the ${q.name.toLowerCase()}`); less.disabled = q.value <= q.lo; more.disabled = q.value >= q.hi; bar.hidden = false;
      const k = stage.clientWidth / W, w = bar.offsetWidth, h = bar.offsetHeight, x = q.at[0] * k, y = q.at[1] * k, left = scroller.scrollLeft; bar.style.left = max(left + 2, min(left + scroller.clientWidth - w - 2, x - w / 2)) + 'px'; bar.style.top = (y + 22 + h < stage.clientHeight - 30 * k ? y + 22 : y - h - 44 * k - 8) + 'px';
    };
    stage.addEventListener('keydown', e => { if (e.key === 'Escape') { barOpen = false; showBar(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && barOpen && e.target !== slide) { e.preventDefault(); remove(); } });
    addEventListener('resize', () => showBar());
    let key = ''; syncs.push(() => {
      const l = now.parts ? now.parts.items : []; adds.forEach(b => { b.disabled = !now.parts || now.parts.full; b.title = b.disabled ? now.parts.fullSays : ''; });
      const k = l.map(q => [q.name, q.says, q.where, q.on].join()).join('|') || '-'; if (k === key) return; key = k; const i = [...items.querySelectorAll('button')].indexOf(document.activeElement);
      items.replaceChildren(make('span', 'head', now.parts.list), ...(l.length ? l.map(q => { const row = make('div', 'part'), b = button(`${q.name} ${q.says}`, () => { barOpen = true; noTip(); go({ ...now.v, ...q.pick }); }), x = button('×', () => remove(q)); b.append(make('span', 'note', q.where)); b.setAttribute('aria-pressed', !!q.on); x.setAttribute('aria-label', `Delete the ${q.name.toLowerCase()} at ${q.where}`); row.append(b, x); return row; }) : [make('p', 'note', now.parts.none)])); if (i >= 0) { const b = items.querySelectorAll('button'); if (b.length) b[min(i, b.length - 1)].focus({ preventScroll: true }); }
    });
    return items;
  }
  // A field for a number. It is read on Enter or when it is left, so that 25 is not taken for 2, and it says what it had to change.
  function field(t, box, p, get, use) {
    const said = make('p', 'note playbad'); said.id = t.id + '_say'; said.setAttribute('role', 'status'); box.append(said); t.setAttribute('aria-describedby', said.id); let typing = false;
    const tellIt = m => { said.innerHTML = m ? rich(m) : ''; t.toggleAttribute('aria-invalid', false); }, step = p.step || 1, write = x => { t.value = +(+x).toFixed(3); };
    const read = () => { if (!typing) return; typing = false; if (!t.value.trim() && !(t.validity && t.validity.badInput)) { tellIt(''); write(get()); return; } const q = Play.value(p, t.value), r = q.x === undefined ? null : use(q.x); tellIt(q.say || (r && r.say)); write(q.x === undefined || (r && r.say) ? get() : q.x); };
    t.oninput = () => { typing = true; }; t.onchange = read; t.onblur = read;
    t.onkeydown = e => { if (e.key === 'Enter') { typing = true; read(); } const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); read(); const x = min(p.hi, max(p.lo, +(+t.value + d * step).toFixed(6))); tellIt(''); if (x !== +t.value) { const r = use(x); if (r && r.say) tellIt(r.say); else write(x); } } };
    return { sync() { if (!typing) write(get()); }, clear: () => tellIt('') };
  }
  function sync() { syncs.forEach(f => f()); files(); const ref = now.v.ref; $('pg_compare').setAttribute('aria-pressed', !!ref); $('pg_compare').textContent = ref ? 'Stop comparing' : 'Compare two cases'; $('pg_swap').hidden = !ref; if (ref) $('pg_swap').textContent = `Change case ${now.v.tag === 'A' ? 'B' : 'A'}`; }
  if (game.play.parts) now.parts = Play.build(game.id, now.v, widthOf, []).parts;
  game.params.filter(p => !p.hidden).forEach(p => {
    if (p.name === game.play.parts) $('pg_controls').append(partsBox());
    const id = 'pg_' + p.name, box = make('div', 'ctl'), label = make('label'); label.append(make('span', '', p.label)); label.htmlFor = id;
    if (p.lo != null) {
      const [a, b, st] = p.slide || [p.lo, p.hi, p.step], row = make('div', 'row'), r = make('input'), t = make('input');
      Object.assign(r, { type: 'range', min: a, max: b, step: st }); r.setAttribute('aria-label', p.label + ', slider'); Object.assign(t, { type: 'number', id, min: p.lo, max: p.hi, step: 'any' });
      box.append(label, row); const f = field(t, box, p, () => now.v[p.name], x => { if (x !== now.v[p.name]) set(p.name, x); }); r.oninput = () => { f.clear(); set(p.name, +r.value); };
      row.append(r, t); syncs.push(() => { r.value = now.v[p.name]; f.sync(); });
    } else if (p.of) {
      const s = make('select'); s.id = id; p.of.forEach(o => { const e = document.createElement('option'); e.textContent = e.value = o; s.append(e); }); s.onchange = () => set(p.name, p.of[s.selectedIndex]);
      box.append(label, s); syncs.push(() => { s.value = now.v[p.name]; });
    } else if (p.text) {
      const t = make('input'); Object.assign(t, { type: 'text', id, inputMode: 'numeric', maxLength: 5, autocomplete: 'off' }); t.oninput = () => { if (/^\d{4,5}$/.test(t.value.trim())) set(p.name, t.value.trim()); }; t.onchange = () => set(p.name, t.value.trim());
      box.append(label, t); syncs.push(() => { if (document.activeElement !== t) t.value = now.v[p.name]; });
    } else {
      const c = make('input'); c.type = 'checkbox'; c.id = id; box.className = 'check'; c.onchange = () => set(p.name, c.checked); box.append(c, label); syncs.push(() => { c.checked = !!now.v[p.name]; });
    }
    if (p.name === game.play.parts) syncs.push(() => { const q = now.parts && now.parts.items.find(q => q.on); box.hidden = !q; if (q) put(label.firstChild, q.label); });
    $('pg_controls').append(box); if (p.name === game.play.fields) $('pg_controls').append(make('div', 'fields'));
  });
  // number fields for what is dragged and has no control of its own: f.fields of the figure
  const extra = document.querySelector('.playctl .fields'); let shown = '', fields = [];
  if (extra) syncs.push(() => {
    const key = now.fields.map(q => [q.name, q.label, q.lo, q.hi]).join('|');
    if (key !== shown) {
      const had = document.activeElement && extra.contains(document.activeElement) ? document.activeElement.id : ''; shown = key; extra.replaceChildren();
      fields = now.fields.map((q, i) => { const box = make('div', 'ctl'), t = make('input'), label = make('label', '', q.label), mine = () => now.fields[i] || q; t.id = label.htmlFor = 'pg_' + q.name; Object.assign(t, { type: 'number', min: q.lo, max: q.hi, step: 'any' }); box.append(label, t); extra.append(box); return field(t, box, q, () => mine().value, x => { const o = mine().set(x); if (o.say) return o; set(o); }); }); if (had && $(had)) $(had).focus();
    }
    fields.forEach(f => f.sync());
  });
  $('pg_reset').onclick = () => { if (given) { attempt(); return; } if (sheet) { sheet.again(); return; } if (away) { compare(trial); return; } stop(); now.held = []; document.querySelectorAll('.playctl .playbad').forEach(e => { e.textContent = ''; }); jump({ ...first }); $('pg_link').textContent = ''; };

  /* ---------- runs: through [{ set, s }], to the values set in s seconds ---------- */
  function play(path, label) {
    stop(); next = null; const me = run = { label }; let i = 0, from = now.v, t0 = performance.now(); runButtons();
    const step = t => {
      if (run !== me) return; const { set: to, s } = path[i], k = s ? min(1, max(0, t - t0) / 1000 / s) : 1, v = { ...now.v };      // from the present values: what carry() has changed stays changed, or every second frame would show the old case
      for (const n in to) v[n] = k === 1 ? to[n] : typeof to[n] === 'number' ? from[n] + (to[n] - from[n]) * k : from[n];
      show(v, path[i].asIs); if (k === 1) { from = now.v; t0 = t; if (++i === path.length) { stop(); return; } } requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function stop() { if (run) { run = null; runButtons(); } }
  function runButtons() { [...$('pg_runs').children].forEach(b => { const on = !!run && run.label === b.dataset.name; b.textContent = on ? 'Stop' : b.dataset.name; b.setAttribute('aria-pressed', on); }); }
  runs.forEach(r => { const b = button(r.name, () => { if (run && run.label === r.name) stop(); else play(r.path(now.v), r.name); }); b.dataset.name = r.name; $('pg_runs').append(b); });

  /* ---------- two cases: the one shown is changed by the controls, the other stays behind it in gray ---------- */
  $('pg_compare').onclick = () => { stop(); const v = now.v; jump(v.ref ? plain(v) : { ...v, ref: v, tag: 'B' }); if (mode === 'explore') explore(v.ref ? '' : 'Case A is kept in gray. The controls now change case B.'); };
  $('pg_swap').onclick = () => { stop(); const v = now.v; jump({ ...v.ref, ref: plain(v), tag: v.tag === 'A' ? 'B' : 'A', ...(v.test ? { test: v.test } : {}) }); };
  // To the values of a question or a step of the tutorial. from = where it begins; vs = keep that beside the result, as case A.
  function toCase(q, begun) {
    let v = plain(now.v); if (q.from && !begun) v = { ...v, ...q.from };
    jump(q.vs ? { ...v, ref: v, tag: 'B' } : v); if (game.play.path) { play([...game.play.path(v, q.set).map(p => ({ ...p, asIs: true })), { set: q.set, s: 0, asIs: true }], ''); return; }
    const n = Object.fromEntries(Object.entries(q.set).filter(([k, x]) => typeof x === 'number' && x !== v[k] && (!glide || glide.includes(k))));
    play([...(Object.keys(n).length ? [{ set: n, s: 1.2 }] : []), { set: q.set, s: 0, asIs: !!glide }], '');
  }

  /* ---------- explore, tutorial, questions, challenge ---------- */
  const say = (text, acts) => { const l = [make('p', '', text)]; if (acts) { const a = make('div', 'acts'); a.append(...acts); l.push(a); } $('pg_say').replaceChildren(...l); };
  // The box above the figure is as high as its longest text from the beginning, so that the figure does not move at each step. l = [paragraphs, buttons] of each state
  function room(l) {
    const box = $('pg_say'); box.style.minHeight = ''; if (!l || !l.length) return; const t = box.cloneNode(false); t.removeAttribute('id'); t.removeAttribute('aria-live'); t.setAttribute('aria-hidden', 'true'); t.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${box.offsetWidth}px`; box.parentNode.append(t);
    const h = l.map(([texts, names]) => { const a = make('div', 'acts'); a.append(...names.map(n => button(n))); t.replaceChildren(...texts.map(q => make('p', '', q)), a); return t.offsetHeight; }); t.remove(); box.style.minHeight = max(...h) + 'px';
  }
  function explore(text) { say(text || `${game.play.about} ${Play.ANY}`); }
  function tutorial(i, focus) {
    room(lesson.map(q => [[q.say], ['Back', 'Finish']])); const q = lesson[i], back = button('Back', () => tutorial(i - 1, true)), go = i < lesson.length - 1 ? button('Next', () => tutorial(i + 1, true), 'go') : button('Finish', () => pick('explore'), 'go'); back.disabled = !i;
    say(q.say, [back, make('span', 'note num', `${i + 1} of ${lesson.length}`), go]); toCase(q); if (focus) go.focus({ preventScroll: true });
  }
  /* The order in which the choices are shown. As written, the right one is too often the second. Two choices, or three that run from less to more, are
     turned around for every other question; others change places with a neighbor. The order of a question is always the same. */
  const RUNS = /\d|\b(less|more|same|stays?|unchanged|smaller|larger|rises?|falls?|grows?|doubles|halves|up|down|upstream|downstream|before|after|earlier|later|left|right|never|always|slower|faster|closer|further|louder|mostly|completely|both|neither|nothing|nobody|none|wider|lower|higher|zero|most|least|near|not at all)\b/i;
  const order = Play.order = q => { let h = 7; for (const c of q.ask) h = (h * 31 + c.charCodeAt(0)) >>> 0; const l = q.pick.map((_, k) => k), odd = (h >>> 5) % 2; if (l.length === 2 || q.pick.filter(t => RUNS.test(t)).length > 1) return odd ? l.reverse() : l; if (q.right === 1 && l.length === 3) return odd ? [1, 0, 2] : [0, 2, 1]; return l; };
  function question(i, focus) {
    const q = steps[i], jumps = steps.map((s, j) => String(j + 1)); stop(); room(small.matches ? null : steps.flatMap(q => [[[q.ask], [...q.pick, 'Show the answer', 'Question', ...jumps]], [[q.ask, 'Not this one. ' + q.then], [...q.pick, 'Next question', 'Question', ...jumps]]])); jump({ ...plain(now.v), ...q.from });
    const others = steps.map((s, j) => { const b = button(String(j + 1), () => question(j, 'nav')); b.setAttribute('aria-label', `Question ${j + 1}: ${s.name}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; });
    const answer = k => {
      picks.forEach((b, j) => { b.disabled = true; if (j === q.right) b.classList.add('yes'); else if (j === k) b.classList.add('no'); }); see.remove();
      $('pg_say').append(...(k == null || k === q.right ? [] : [make('p', 'wrong', 'Not this one. ' + q.wrong[k])]), make('p', '', (k === q.right ? 'Right. ' : '') + q.then)); toCase(q, true);
      if (i < steps.length - 1) { const n = button('Next question', () => question(i + 1, 'pick'), 'go'); shown[shown.length - 1].after(n); n.focus({ preventScroll: true }); } else others[0].focus({ preventScroll: true });
    };
    const picks = q.pick.map((p, k) => button(p, () => answer(k))), shown = order(q).map(k => picks[k]), see = button('Show the answer', () => answer());
    const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Question'), ...others); say(q.ask, [...shown, see, nav]); if (focus) (focus === 'nav' ? others[i] : shown[0]).focus({ preventScroll: true });
  }
  /* A challenge: goals to reach with some of the values given. The marks in the list follow the figure; the explanation comes when all goals are met and
     the values rest, or with the solution. It stays then, so that the reader can go on and look for another way. */
  const reached = () => now.goals.length > 0 && now.goals.every(q => q.ok); let list = null, end = null;
  function goals() { if (list) list.replaceChildren(...now.goals.map(q => { const l = make('li', q.ok ? 'met' : ''); l.append(make('span', 'mark', q.ok ? '✓' : '○'), make('span', '', q.say), make('span', 'is', q.is)); l.firstChild.setAttribute('aria-label', q.ok ? 'reached' : 'not reached'); l.firstChild.setAttribute('role', 'img'); return l; })); }
  function solved() { if (given && end && !end.done && reached()) { end.done = true; const p = make('p', '', ' ' + challenge.then); p.prepend(make('b', '', end.shown ? 'One solution.' : 'All goals are reached.')); end.replaceChildren(p); } }
  function attempt() {
    stop(); given = null; moved = true; now.held = []; const start = { ...first, ...challenge.from }; given = Object.fromEntries(challenge.given.map(k => [k, start[k]])); list = make('ul', 'goals'); list.setAttribute('aria-live', 'off'); end = make('div', 'end');
    const help = button('Show a hint', () => { help.disabled = true; end.before(make('p', 'note', challenge.hint)); }), see = button('Show a solution', () => { end.shown = true; play(challenge.solution.map(set => ({ set, s: 1.5 })), ''); });
    say(challenge.ask, [help, see, button('Start again', attempt)]); $('pg_say').firstChild.after(list); $('pg_say').append(end); jump(start); lock();
  }
  function lock() { game.params.filter(p => !p.hidden).forEach(p => { const on = !!sheet || (!!given && p.name in given), box = $('pg_' + p.name).closest('.ctl,.check'); box.classList.toggle('given', on); box.querySelectorAll('input,select').forEach(e => { e.disabled = on; }); }); }
  /* A curve to draw before it is shown (draw.js). The axes take the place of the figure, and the values are fixed. The words come below the axes, so that these stay
     where they are when the curve appears. Each line of the list is true for the computed curve; its mark says whether it is true for the drawing. */
  const desk = make('div', 'desk'), told = make('div', 'told'), sheetBox = make('div'); if (draw.length) { desk.hidden = true; desk.append(sheetBox, told); told.setAttribute('aria-live', 'polite'); scroller.after(desk); }
  function drawing(i, focus) {
    const q = draw[i], still = matchMedia('(prefers-reduced-motion: reduce)').matches; stop(); now.held = []; jump({ ...first, ...q.set }); fixed(true); told.replaceChildren();
    const see = button('Show the curve', () => reveal(true), 'go'), again = button('Start again', () => sheet.again()), skip = button('Show it without a drawing', () => reveal(false)), hint = make('span', 'note'), acts = [see, again, skip, hint];
    if (draw.length > 1) { const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Drawing'), ...draw.map((s, j) => { const b = button(String(j + 1), () => drawing(j, true)); b.setAttribute('aria-label', `Drawing ${j + 1}: ${s.name}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; })); acts.push(nav); }
    const ready = () => { const k = sheet ? sheet.share() : 0; see.disabled = k < 0.8; again.disabled = !k; hint.textContent = !k ? 'Draw in the axes below.' : k < 0.8 ? 'Draw over the whole width.'.replace('width', q.up ? 'height' : 'width') : ''; };
    sheet = null; const s = Play.sheet(sheetBox, { ...q, values: now.v }, small.matches, () => { if (sheet) ready(); }); sheet = s; s.again = () => { s.clear(); told.replaceChildren(); skip.hidden = false; ready(); s.svg.focus({ preventScroll: true }); };
    function reveal(mine) {
      const g = mine && s.facts(); s.show(still); see.disabled = true; skip.hidden = true; again.disabled = false; hint.textContent = ''; const l = make('ul', 'goals');
      if (g) l.append(...q.look.map(k => { const on = k.ok(g, s.truth), e = make('li', on ? 'met' : ''), m = make('span', 'mark', on ? '✓' : '–'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', on ? 'as in your drawing' : 'not in your drawing'); e.append(m, make('span', '', k.say)); return e; }));
      const open = button('See it in the figure', () => pick('explore')), a = make('div', 'acts'); a.append(open, ...(i < draw.length - 1 ? [button('Next drawing', () => drawing(i + 1, true), 'go')] : []));
      told.replaceChildren(...(g ? [make('b', '', 'The computed curve. ✓ marks what your drawing has as well.'), l] : []), make('p', '', typeof q.then === 'function' ? q.then(s.truth, now.v) : q.then), a); open.focus({ preventScroll: true }); if (told.getBoundingClientRect().bottom > innerHeight) told.scrollIntoView({ block: 'end', behavior: still ? 'auto' : 'smooth' });
    }
    say(q.ask, acts); ready(); sheet.reveal = reveal; if (focus) s.svg.focus({ preventScroll: true }); keep();
  }
  // While the reader draws, the figure and what is said about it are away, and the values cannot be changed
  function fixed(on) { sheet = on ? sheet || {} : null; desk.hidden = !on; scroller.hidden = $('pg_note').hidden = on; $('pg_warn').hidden = on || !now.warn.length; document.querySelectorAll('.playrun').forEach(b => { b.hidden = on; }); lock(); }
  /* Published measurements over the computed curve. The points belong to the values of the test. When the reader leaves these, the points go, and a line says
     which values they need; the other values are free, to look for what brings the curve closer. */
  let away = null, trial = 0, results = null;
  function compare(i, focus) {
    const q = measured[i], d = q.data, back = () => { stop(); now.held = []; jump({ ...first, ...q.set, test: i + 1 }); }; trial = i; stop(); back(); results = results || measured.map((s, j) => Play.build(game.id, { ...first, ...s.set, test: j + 1 }, widthOf, []).test.then());
    const a = make('a', '', 'Source'), from = make('p', 'note source', `○ ${d.who}. ${d.what}. ${d.read} `), said = make('p', 'found', results[i]); a.href = d.link; a.rel = 'noopener'; from.append(a);
    const names = measured.map((s, j) => String(j + 1)), all = measured.map((s, j) => [[s.ask, results[j], `${s.data.who}. ${s.data.what}. ${s.data.read} Source`], ['What it shows', ...(names.length > 1 ? ['Test', ...names] : [])]]); room(small.matches ? null : all);
    const see = button('What it shows', () => { see.remove(); said.tabIndex = -1; from.before(said); said.focus({ preventScroll: true }); }, 'go'), acts = [see];
    if (measured.length > 1) { const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Test'), ...measured.map((s, j) => { const b = button(String(j + 1), () => compare(j, true)); b.setAttribute('aria-label', `Test ${j + 1}: ${s.data.what}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; })); acts.push(nav); }
    away = make('p', 'playbad'); away.hidden = true; const words = make('span'); away.append(words, ' ', button('Back to the test', () => { back(); stage.focus({ preventScroll: true }); })); away.words = words;
    say(q.ask, acts); $('pg_say').append(from, away); fitting(); if (focus) see.focus({ preventScroll: true });
  }
  function fitting() { if (!away) return; const off = now.bad ? null : now.test ? now.test.off : ['the case']; away.hidden = !!off && !off.length; if (!away.hidden) put(away.words, off ? `The circles are hidden: they belong to another value of ${off.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : 'The circles are hidden: there is no result for these values.'); }
  const extraMode = (name, text) => { const b = make('button', '', text); b.type = 'button'; b.dataset.mode = name; b.setAttribute('aria-pressed', 'false'); $('pg_modes').append(b); };
  if (measured.length) extraMode('measured', 'Measured points'); if (draw.length) extraMode('draw', 'Draw a guess'); if (challenge) extraMode('challenge', 'Challenge'); $('pg_modes').parentNode.classList.toggle('many', $('pg_modes').children.length > 5);
  function pick(m) {
    stop(); mode = m; room(); barOpen = false; away = null; if (now.v.test && m !== 'measured') { const v = { ...now.v }; delete v.test; jump(v); } if (given) { given = list = end = null; lock(); } if (sheet) { fixed(false); show(now.v, true); } document.querySelectorAll('#pg_modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); noTip();
    if (m === 'explore') { if (now.v.ref) jump(plain(now.v)); explore(); } else if (m === 'tutorial') tutorial(0); else if (m === 'challenge') attempt(); else if (m === 'draw') drawing(0); else if (m === 'measured') compare(testCalled()); else question(0);
  }
  document.querySelectorAll('#pg_modes button').forEach(b => { b.onclick = () => pick(b.dataset.mode); });

  /* ---------- the equation behind a point ---------- */
  let tipAt = null, cross = null;      // the point explained, and the crosshair of the keyboard
  const place = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  function noTip() { tipAt = null; tip.hidden = true; pointer(); }
  function pointer(p) {                // a ring at the point explained, and the crosshair
    svg.querySelectorAll('.spot').forEach(e => e.remove()); const g = document.createElementNS(SVG, 'g'); g.setAttribute('class', 'spot');
    g.innerHTML = (p ? `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="9" style="fill:none;stroke:var(--accent)" stroke-width="4"/>` : '') + (cross ? `<path d="M${cross[0] - 24} ${cross[1]}h48M${cross[0]} ${cross[1] - 24}v48" style="stroke:var(--accent)" stroke-width="3"/>` : ''); svg.append(g);
  }
  function explain(p) {
    const q = now.tip && now.tip(...p); if (!q) { noTip(); return; } tipAt = p;
    const eq = make('div', 'eq'); eq.innerHTML = texToMathML(q.tex); const shut = make('button', 'shut', '×'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close the explanation'); shut.onclick = e => { e.stopPropagation(); noTip(); };
    tip.replaceChildren(make('b', '', q.title), eq, make('p', '', q.say || ''), shut); tip.hidden = false; pointer(q.at || p);
    const k = stage.clientWidth / W, [x, y] = (q.at || p).map(z => z * k), left = scroller.scrollLeft, right = left + scroller.clientWidth; tip.style.left = tip.style.top = 0; tip.style.maxWidth = min(560, scroller.clientWidth - 12) + 'px';
    const w = tip.offsetWidth, h = tip.offsetHeight, end = stage.clientHeight, up = y - h - 16, down = y + 16;
    let a = max(left + 4, min(right - w - 4, x - w / 2)), b = up >= 4 ? up : down; if (up < 4 && down + h > end - 4) { b = max(4, end - h - 4); a = x > (left + right) / 2 ? max(left + 4, x - w - 18) : min(right - w - 4, x + 18); }
    tip.style.left = a + 'px'; tip.style.top = b + 'px';
  }
  stage.addEventListener('click', e => { if (tip.contains(e.target) || e.target.dataset.name || e.target.closest('.partbar')) return; if (grabbed) { grabbed = false; return; } barOpen = false; showBar(); cross = null; explain(place(e)); });
  stage.addEventListener('keydown', e => {
    if (e.target !== stage) { if (e.key === 'Escape') { noTip(); stage.focus(); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = e.shiftKey ? 80 : 20;
    if (d) { cross = cross ? [max(0, min(W, cross[0] + d[0] * s)), max(0, min(H, cross[1] + d[1] * s))] : [W / 3, H / 4]; pointer(); e.preventDefault(); } else if (e.key === 'Enter' && cross) explain(cross); else if (e.key === 'Escape') { cross = null; noTip(); }
  });
  stage.addEventListener('blur', () => { if (cross) { cross = null; pointer(tipAt); } });

  /* ---------- points to drag ---------- */
  let grabbed = false;                 // the click after a drag or a tap on a handle belongs to the handle
  // the handle nearest to the finger, where the areas of two of them overlap
  svg.addEventListener('pointerdown', e => { if (!(e.target.dataset && e.target.dataset.name)) return; const [x, y] = place(e), far = h => hypot(h.x - x, h.y - y), n = now.handles.slice().reverse().sort((a, b) => far(a) - far(b))[0].name; dragged = n; grabbed = true; stop(); noTip(); svg.setPointerCapture(e.pointerId); e.preventDefault(); const h = now.handles.find(q => q.name === n); if (h.tap) { set(h.tap); stage.focus({ preventScroll: true }); } });
  svg.addEventListener('pointermove', e => { const h = dragged && now.handles.find(q => q.name === dragged); if (!h) return; const q = h.to(...place(e)); set(...(typeof q === 'object' ? [q] : [h.name, q])); });
  ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, () => { if (dragged) { dragged = null; svg.querySelectorAll('.grip.on').forEach(c => c.classList.remove('on')); setTimeout(() => { grabbed = false; }); if (now.parts) { barOpen = true; showBar(); } } }));
  // A finger on a handle moves it, not the page
  svg.addEventListener('touchstart', e => { if (e.target.dataset.name) e.preventDefault(); }, { passive: false });

  /* ---------- tracers that move with the flow ---------- */
  const cv = $('pg_flow'), trace = $('pg_trace'); let specks = null, seen = true; trace.checked = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('pg_tracebox').hidden = !!game.play.still; trace.onchange = () => stir(); if (window.IntersectionObserver) new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; stir(); }).observe(cv);
  function stir() { if (!specks && now.flow && trace.checked && seen) { specks = { list: [], t: 0 }; requestAnimationFrame(drift); } }
  function drift(t) {
    const c = cv.getContext('2d'), f = now.flow; if (!f || !trace.checked || !seen) { cv.width = cv.width; specks = null; return; }
    requestAnimationFrame(drift); if (document.hidden) return;
    const w = Math.round(cv.clientWidth * min(2, window.devicePixelRatio || 1)), h = Math.round(w * H / W); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const dt = min(0.05, (t - specks.t) / 1000 || 0), [x0, y0, y1] = f.inlet || [], any = Math.random, born = f.box ? () => ({ x: f.box[0] + (f.box[2] - f.box[0]) * any(), y: f.box[1] + (f.box[3] - f.box[1]) * any(), on: 0, left: 1 + 4 * any() }) : () => ({ x: x0, y: y0 + (y1 - y0) * any(), on: any() * 0.2 }); specks.t = t;
    const go = (p, h) => { const a = f.at(p.x, p.y); if (!a) return false; const b = f.at(p.x + a[0] * h / 2, p.y + a[1] * h / 2) || a; p.u = b; p.x += b[0] * h; p.y += b[1] * h; return f.box ? (p.left -= h) > 0 : p.x < f.out; };
    if (!specks.list.length) for (let i = 0; i < 170; i++) { const p = born(), k = any() * 320; for (let j = 0; j < k; j++) if (!go(p, 0.05)) Object.assign(p, born()); specks.list.push(p); }
    c.setTransform(w / W, 0, 0, w / W, 0, 0); c.clearRect(0, 0, W, H); c.strokeStyle = getComputedStyle(cv).getPropertyValue('--stream'); c.lineWidth = 3.4; c.lineCap = 'round'; c.globalAlpha = 0.65; c.beginPath();
    for (const p of specks.list) { if (p.on > 0) { p.on -= dt; continue; } if (!go(p, dt)) { Object.assign(p, born()); continue; } c.moveTo(p.x - p.u[0] * 0.045, p.y - p.u[1] * 0.045); c.lineTo(p.x, p.y); }
    c.stroke();
  }

  /* ---------- first paint, and again once the font that sets the widths is there ---------- */
  fit(); explore(); if (!open()) show(now.v); if (called()) pick(called()); addEventListener('resize', () => svg.querySelectorAll('.reach').forEach(c => c.setAttribute('r', r1(reach())))); window.PlayPage = { game, now, show, pick, question, tutorial, explain, noTip, address, drawing, get sheet() { return sheet; } };      // for the checks in tools/
  if (document.fonts && document.fonts.load) document.fonts.load('100px "Source Sans 3"', 'ABab01θρ').then(() => { if (!run) show(now.v, true); });
})();
