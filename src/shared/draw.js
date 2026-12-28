/* =====================================================================
   A curve drawn by the reader before the computed one is shown: play.draw of a playground (format at the top of figures.js).
   Play.sheet makes the axes in which the reader draws, with a mouse, a finger, a pen or the keys, and lays the curve of the model over
   the drawing. The page around it, the buttons and the words are in playground.js.
   ===================================================================== */
(function () {
  const { abs, min, max, round, floor } = Math, N = 120, SVG = 'http://www.w3.org/2000/svg', r1 = x => +x.toFixed(1), minus = t => String(t).replace('-', '−');
  /* What can be asked about a curve, the reader's or that of the model: its value at u, the highest and lowest value and where they are, and the mean from
     a to b. Outside the part that was drawn it keeps the last value. */
  function facts(l) {                  // l = [[u, w], ...] with rising u; two points with one u are a jump
    const at = u => { if (u <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (u <= l[i][0]) { const [a, b] = [l[i - 1], l[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return l[l.length - 1][1]; };
    const top = l.reduce((a, b) => (b[1] > a[1] ? b : a)), low = l.reduce((a, b) => (b[1] < a[1] ? b : a));
    return { at, max: top[1], maxAt: top[0], min: low[1], minAt: low[0], mean: (a, b) => { let s = 0; for (let i = 0; i < 40; i++) s += at(a + (b - a) * (i + 0.5) / 40); return s / 40; } };
  }
  // "c_l" and "C_{D,i}" with real subscripts, as text of an SVG
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), sub = (t, size) => t.split(/(_\{[^}]*\}|_.)/).filter(Boolean).map(s => (s[0] === '_' && s.length > 1 ? `<tspan dy="${r1(size * 0.22)}" font-size="${r1(size * 0.72)}">${esc(s[1] === '{' ? s.slice(2, -1) : s[1])}</tspan><tspan dy="${r1(-size * 0.22)}" font-size="${size}">\u200b</tspan>` : esc(s))).join('');
  // on a small sheet the numbers that would touch a word of the same axis are left out
  const roomy = (l, px, size) => { const taken = []; return l.map((q, i) => [q, i]).sort((a, b) => (b[0][1].length > 3) - (a[0][1].length > 3) || a[1] - b[1]).filter(([[v, t]]) => { const w = t.length * size * 0.5, e = v === l[0][0] && t.length > 3 ? 0 : v === l[l.length - 1][0] && t.length > 3 ? 1 : 0.5, a = px(v) - e * w, b = a + w; if (taken.some(([c, d]) => a < d + size * 0.4 && b > c - size * 0.4)) return false; taken.push([a, b]); return true; }).map(q => q[0]); };
  const ticksOf = a => (a[3] || [a[0], (a[0] + a[1]) / 2, a[1]]).map(t => (Array.isArray(t) ? t : [t, minus(+t.toFixed(6))]));

  /* box = the element to fill, q = the task, small = for a phone, changed = called when the drawing has changed. The free variable u of q.x runs to the right, or
     upward with q.up; the drawing is one value w of q.y for each of N + 1 values of u. */
  Play.sheet = function (box, q, small, changed) {
    const W = small ? 1000 : 1600, H = small ? 960 : 700, size = small ? 38 : 27, X0 = small ? 130 : 120, X1 = W - (small ? 40 : 60), Y0 = small ? 132 : 78, Y1 = H - (small ? 112 : 84), U = q.x, V = q.y, across = q.up ? V : U, upward = q.up ? U : V;
    const px = a => X0 + (X1 - X0) * (a - across[0]) / (across[1] - across[0]), py = b => Y1 - (Y1 - Y0) * (b - upward[0]) / (upward[1] - upward[0]), P = ([u, w]) => (q.up ? [px(w), py(u)] : [px(u), py(w)]), u_ = i => U[0] + (U[1] - U[0]) * i / N;
    const text = (x, y, t, at = 'middle', c = 'ink', cls = '') => `<text x="${r1(x)}" y="${r1(y + size * 0.35)}" text-anchor="${at}" font-size="${size}"${cls} style="fill:var(--${c})">${sub(t, size)}</text>`, line = (a, b, c, w, more = '') => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" style="stroke:var(--${c})" stroke-width="${w}"${more}/>`;
    const path = l => l.map(p => P(p).map(r1).join(',')).join(' '), svg = document.createElementNS(SVG, 'svg'), truth = q.curve(q.values);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'application'); svg.setAttribute('tabindex', '0'); svg.setAttribute('class', 'sheet-svg'); svg.style.setProperty('--shape', W / H);
    svg.setAttribute('aria-label', `Empty axes to draw in: ${q.y[2]} against ${q.x[2]}. ${q.up ? 'The up and down arrow keys move along the height, left and right change the value there.' : 'The left and right arrow keys move along the axis, up and down change the height of the curve there.'}`.replace(/_\{?([^}\s]*)\}?/g, ' $1'));
    const grid = ticksOf(across).map(([v]) => line([px(v), Y0], [px(v), Y1], 'line', 1.6)).join('') + roomy(ticksOf(across), px, size).map(([v, t]) => text(px(v), Y1 + size * 1.15, t, v === across[0] && t.length > 3 ? 'start' : v === across[1] && t.length > 3 ? 'end' : 'middle')).join('') + ticksOf(upward).map(([v, t]) => line([X0, py(v)], [X1, py(v)], 'line', 1.6) + text(X0 - 14, py(v), t, 'end')).join('');
    const zero = upward[0] * upward[1] < 0 ? line([X0, py(0)], [X1, py(0)], 'mach', 2.4) : '', side = across[0] * across[1] < 0 ? line([px(0), Y0], [px(0), Y1], 'mach', 2.4) : '';
    // a name of its own for each sheet, because the page may hold more than one after another
    svg.innerHTML = `<defs><clipPath id="pg_clip"><rect x="${X0 - 4}" y="${Y0 - 4}" width="${X1 - X0 + 8}" height="${Y1 - Y0 + 8}"/></clipPath></defs><rect class="paper" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/>${grid}${zero}${side}${line([X0, Y0], [X0, Y1], 'ink', 3)}${line([X0, Y1], [X1, Y1], 'ink', 3)}${text(small ? 14 : 24, size * 0.85, upward[2], 'start')}${text(X1, H - size * 0.8, across[2], 'end')}<g class="names"></g><g clip-path="url(#pg_clip)">${q.before ? `<polyline class="before" points="${path(q.before(q.values))}"/>` : ''}<g class="mine"></g><g class="model"></g></g><g class="given">${(q.given || []).map(([u, t, dx = 1, dy = -1]) => { const w = facts(truth).at(u), p = P([u, w]); return `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${small ? 13 : 10}" style="fill:var(--ink)"/><text class="halo" x="${r1(p[0] + dx * size * 0.7)}" y="${r1(p[1] + dy * size * 0.75 + size * 0.35)}" text-anchor="${dx < 0 ? 'end' : 'start'}" font-size="${size}">${sub(t, size)}</text>`; }).join('')}</g><g class="cursor"></g>`;
    const part = c => svg.querySelector('.' + c), said = document.createElement('p'); said.className = 'sr'; said.setAttribute('role', 'status'); box.replaceChildren(svg, said);
    let w = new Array(N + 1).fill(null), pen = null, last = null, key = null, held = null, done = false;
    const drawn = () => w.map((z, i) => (z === null ? null : [u_(i), z])).filter(Boolean), share = () => { const l = w.map((z, i) => (z === null ? -1 : i)).filter(i => i >= 0); return l.length ? (l[l.length - 1] - l[0]) / N : 0; };
    function paint() {                 // what is drawn as a full line, and the gaps between two parts dashed
      const parts = [], gaps = []; let now = null, end = null; w.forEach((z, i) => { if (z === null) { now = null; return; } const p = [u_(i), z]; if (!now) { if (end) gaps.push([end, p]); parts.push(now = []); } now.push(p); end = p; });
      part('mine').innerHTML = gaps.map(l => `<polyline points="${path(l)}" class="gap"/>`).join('') + parts.map(l => (l.length > 1 ? `<polyline points="${path(l)}"/>` : `<circle cx="${r1(P(l[0])[0])}" cy="${r1(P(l[0])[1])}" r="5"/>`)).join('');
    }
    const lo = min(V[0], V[1]), hi = max(V[0], V[1]), set = (i, z) => { w[i] = max(lo, min(hi, z)); };
    function to(i, z) { const a = last; if (a && a[0] !== i) { const d = i > a[0] ? 1 : -1; for (let j = a[0] + d; j !== i; j += d) set(j, a[1] + (z - a[1]) * (j - a[0]) / (i - a[0])); } set(i, z); last = [i, z]; }
    const place = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, a = across[0] + (x - X0) / (X1 - X0) * (across[1] - across[0]), c = upward[0] + (Y1 - y) / (Y1 - Y0) * (upward[1] - upward[0]), [u, z] = q.up ? [c, a] : [a, c]; return [max(0, min(N, round((u - U[0]) / (U[1] - U[0]) * N))), z]; };
    svg.addEventListener('pointerdown', e => { if (done || e.button || pen !== null) return; pen = e.pointerId; last = null; key = null; part('cursor').innerHTML = ''; svg.setPointerCapture(pen); to(...place(e)); paint(); changed(); svg.focus({ preventScroll: true }); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (e.pointerId !== pen) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(p => to(...place(p))); paint(); changed(); });
    ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, e => { if (e.pointerId === pen) { pen = null; last = null; } }));
    svg.addEventListener('touchstart', e => { if (!done) e.preventDefault(); }, { passive: false });      // a finger draws and does not move the page
    /* With the keys: a cursor in steps of 1/24 of the axis. Changing the value sets a point of the curve, and a straight line joins it to the point set before. */
    const STEP = N / 24, name = t => t.replace(/_\{?([^}\s]*)\}?/g, ' $1');
    svg.addEventListener('keydown', e => {
      if (done) return; const go = { [q.up ? 'ArrowUp' : 'ArrowRight']: 1, [q.up ? 'ArrowDown' : 'ArrowLeft']: -1 }[e.key], turn = q.up ? 1 : V[0] > V[1] ? -1 : 1, change = { [q.up ? 'ArrowRight' : 'ArrowUp']: turn, [q.up ? 'ArrowLeft' : 'ArrowDown']: -turn }[e.key]; if (!go && !change && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault();
      if (key === null) { key = 0; held = null; } else if (go) key = max(0, min(N, key + go * STEP));
      let z = w[key] !== null ? w[key] : last ? last[1] : (lo + hi) / 2; if (!go) { if (change) z = max(lo, min(hi, z + change * (hi - lo) / (e.shiftKey ? 10 : 40))); if (last && last[0] !== key) { held = last; } last = held && held[0] !== key ? held : null; to(key, z); paint(); changed(); }
      const p = P([u_(key), z]); part('cursor').innerHTML = `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${small ? 20 : 15}"/><path d="M${r1(p[0])} ${Y0}V${Y1}" ${q.up ? 'opacity="0"' : ''}/>`; said.textContent = `${name(U[2])}: ${minus(+u_(key).toPrecision(3))}. ${name(V[2])}: ${minus(+z.toPrecision(3))}${w[key] === null ? ', no point here yet' : ''}.`;
    });
    return {
      svg, truth: facts(truth), share, get drawn() { return drawn(); }, facts: () => { const l = drawn(); return l.length ? facts(l) : null; },
      clear() { w = w.map(() => null); last = key = held = null; done = false; svg.classList.remove('done'); ['mine', 'model', 'names', 'cursor'].forEach(c => { part(c).innerHTML = ''; }); said.textContent = ''; changed(); },
      put(l) { last = null; l.forEach(([u, z]) => to(max(0, min(N, round((u - U[0]) / (U[1] - U[0]) * N))), z)); last = null; paint(); changed(); },      // for the checks in tools/
      show(still) {                    // the curve of the model over the drawing
        done = true; svg.classList.add('done'); part('cursor').innerHTML = ''; const mine = drawn().length > 0, x = small ? 14 : X1, y = small ? size * 2.1 : size * 0.85, a = small ? 'start' : 'end';
        part('model').innerHTML = `<polyline points="${path(truth)}" pathLength="1"${still ? '' : ' class="runs"'}/>`;
        const curve = part('model').firstChild; curve.onanimationend = () => curve.removeAttribute('class');
        part('names').innerHTML = small ? `<text x="${x}" y="${r1(y + size * 0.35)}" font-size="${size}">${mine ? '<tspan style="fill:var(--exp)">your drawing</tspan><tspan dx="30" style="fill:var(--accent)">' : '<tspan style="fill:var(--accent)">'}computed</tspan></text>` : `<text x="${x}" y="${r1(y + size * 0.35)}" text-anchor="${a}" font-size="${size}">${mine ? '<tspan style="fill:var(--exp)">your drawing</tspan>' : ''}<tspan dx="${mine ? 34 : 0}" style="fill:var(--accent)">computed</tspan></text>`;
      }
    };
  };
  Play.sheet.facts = facts;
})();
