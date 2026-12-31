/* The home page: the flow at the top (flowmap.js), its tour through the parts, and the small moving pictures (thumbs.js). */
(() => {
  const $ = id => document.getElementById(id), box = $('map'), svg = box.querySelector('svg'), show = $('show'), themes = JSON.parse($('themes').textContent), NS = 'http://www.w3.org/2000/svg', { max, min, PI } = Math;
  const stops = [...svg.querySelectorAll('.stop')], thin = [...svg.querySelectorAll('.thin path')], lines = [...svg.querySelectorAll('.ln')], names = [...svg.querySelectorAll('.tn')], tracers = svg.querySelector('.tr'), foil = svg.querySelector('.foil');
  const angle = $('angle'), says = $('angleSays'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let S, at = 0, moving = !calm.matches, held = false, since = 0; try { const m = localStorage.getItem('oa-motion'); if (m) moving = m === 'on'; } catch (e) { /* none */ }

  /* ---------- the flow ---------- */
  function turn(deg) {
    S = FLOWMAP.state(deg * PI / 180, themes); foil.setAttribute('d', FLOWMAP.path(S.foil) + 'Z'); thin.forEach((p, i) => p.setAttribute('d', FLOWMAP.path(S.thin[i].pts)));
    lines.forEach((p, i) => { p.setAttribute('d', FLOWMAP.path(S.rows[i].pts)); names[i].setAttribute('transform', `translate(8 ${S.rows[i].at(60).toFixed(1)})`); });
    const flat = S.stops.flat(); stops.forEach((a, i) => a.setAttribute('transform', `translate(${flat[i].map(v => v.toFixed(1)).join(' ')})`));
    const cl = FLOWMAP.lift(deg * PI / 180).toFixed(2).replace('-', '−'), d = String(deg).replace('-', '−'); says.textContent = `${d}°, lift coefficient ${cl}`; $('sameFoil').hash = `e=${-FLOWMAP.m[0]}&h=${FLOWMAP.m[1]}&a=${deg}`; angle.setAttribute('aria-valuetext', `${d} degrees, lift coefficient ${cl}`);
  }
  angle.oninput = () => { turn(+angle.value); place(); };
  // drag the airfoil: its nose follows the finger
  foil.addEventListener('pointerdown', e => { e.preventDefault(); foil.setPointerCapture(e.pointerId); const r = svg.getBoundingClientRect(), y0 = e.clientY, a0 = +angle.value, side = (e.clientX - r.left) / r.width * FLOWMAP.W < 412 ? 1 : -1;
    const move = q => { angle.value = a0 - side * (q.clientY - y0) / r.width * FLOWMAP.W / 122 * 57.3; angle.oninput(); }, end = () => { foil.removeEventListener('pointermove', move); foil.removeEventListener('pointerup', end); foil.removeEventListener('pointercancel', end); };
    foil.addEventListener('pointermove', move); foil.addEventListener('pointerup', end); foil.addEventListener('pointercancel', end); });

  // particles go with the local speed of the air: they were released together, and they do not arrive together
  const dots = []; const GAP = 1.35; let clock = 0;
  [...lines, ...thin].forEach((p, i) => { const l = i < 4 ? null : i - 4; for (let k = 0; k < 14; k++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', l == null ? 3 : 1.7); c.setAttribute('class', l == null ? `t${i + 1}` : ''); tracers.append(c); dots.push([c, l == null ? 'rows' : 'thin', l == null ? i : l, k]); } });
  function place() {
    for (const [c, kind, i, k] of dots) {
      const { pts, time } = S[kind][i], end = time[time.length - 1], t = clock % GAP + k * GAP; if (t >= end) { c.style.display = 'none'; continue; }
      let a = 0, b = time.length - 1; while (b - a > 1) { const h = (a + b) >> 1; if (time[h] <= t) a = h; else b = h; } const s = (t - time[a]) / (time[b] - time[a]);
      c.style.display = ''; c.setAttribute('cx', (pts[a][0] + s * (pts[b][0] - pts[a][0])).toFixed(1)); c.setAttribute('cy', (pts[a][1] + s * (pts[b][1] - pts[a][1])).toFixed(1));
    }
  }

  const still = new Map([...document.querySelectorAll('.part .pic svg')].map(e => [e, e.innerHTML]));

  /* ---------- the panel beside it: one part after the other ---------- */
  function part(i) {
    at = (i + stops.length) % stops.length; since = 0; const a = stops[at], n = a.dataset.n, card = $('part-' + n), theme = card.closest('.theme'), pic = card.querySelector('.pic svg');
    stops.forEach((s, j) => s.classList.toggle('on', j === at)); show.className = 'show ' + theme.classList[1];
    const copy = pic.cloneNode(false); copy.removeAttribute('id'); copy.innerHTML = still.get(pic).replace(/\bid="/g, 'id="show-').replace(/url\((&quot;|"|')?#/g, m => m + 'show-');
    $('showPic').replaceChildren(copy); $('showPic').href = `playgrounds/${card.dataset.pic}.html`; THUMBS.add(copy, card.dataset.pic, true);
    $('showWhere').textContent = `${n} · ${theme.querySelector('h3').textContent}`; $('showName').textContent = card.querySelector('h4').lastChild.textContent.trim(); $('showText').textContent = card.querySelector('.about').textContent;
    const go = $('showGo'), c = card.querySelectorAll('.secs li').length; go.href = '#part-' + n; go.textContent = `See its ${c} sections`;
  }
  stops.forEach((a, i) => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; part(i); } }); a.addEventListener('pointerleave', () => { held = false; }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { held = true; part(i); } }); a.addEventListener('blur', () => { held = false; }); });
  show.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') held = true; }); show.addEventListener('pointerleave', () => { held = false; }); show.addEventListener('focusin', () => { held = true; }); show.addEventListener('focusout', () => { held = false; });
  $('showPrev').onclick = () => part(at - 1); $('showNext').onclick = () => part(at + 1);

  /* ---------- one button stops everything that moves on the page ---------- */
  const move = on => { moving = on; THUMBS.move(on); document.querySelectorAll('[data-move]').forEach(b => { b.querySelector('span').textContent = on ? 'Pause' : 'Play'; b.setAttribute('aria-label', on ? 'Pause the moving pictures' : 'Play the moving pictures'); }); };
  document.querySelectorAll('[data-move]').forEach(b => { b.onclick = () => { move(!moving); try { localStorage.setItem('oa-motion', moving ? 'on' : 'off'); } catch (e) { /* none */ } }; });
  let seen = true, last = 0; new IntersectionObserver(l => { seen = l[0].isIntersecting; }).observe(box);
  requestAnimationFrame(function step(t) { const dt = min(0.1, (t - last) / 1000); last = t; if (moving && seen && !document.hidden) { clock += dt * 1.1; place(); if (!held && (since += dt) > 6) part(at + 1); } requestAnimationFrame(step); });

  /* ---------- the pictures of the playgrounds ---------- */
  document.querySelectorAll('.tile svg[id]').forEach(s => THUMBS.add(s, s.id.slice(3)));
  // a link to a part opens what is folded in it
  const open = () => { const c = /^#part-\d+$/.test(location.hash) && $(location.hash.slice(1)); if (c) { document.querySelectorAll('.part.here').forEach(e => e.classList.remove('here')); c.classList.add('here'); } }; addEventListener('hashchange', open); open();
  turn(+angle.value); part(0); place(); move(moving);
})();
