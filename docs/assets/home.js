/* The figure at the top of the home page: a table of contents in a flow. Every theme is a streamline around an airfoil, every part of
   the site a stop on it. The flow is computed: ideal flow around a Joukowski airfoil with the Kutta condition, in a frame in which the
   wind is horizontal and the airfoil turns. build.js draws the first picture with it, home.js the others. */
const FLOWMAP = (function () {
  const { PI, sin, cos, asin, hypot, log, sqrt, abs, max } = Math, W = 760, H = 508, X0 = 412, Y0 = 228, K = 61;     // K units of the figure for a quarter of the chord
  const m = [-0.1, 0.12], R = hypot(1 - m[0], m[1]), beta = asin(m[1] / R);
  const f1 = v => +v.toFixed(1);
  // a point outside the airfoil (its own frame) to the plane of the circle: of the two roots the one farther from the center
  function back(x, y) {
    const a = x * x - y * y - 4, b = 2 * x * y, r = hypot(a, b), p = sqrt(max(0, (r + a) / 2)), q = (b < 0 ? -1 : 1) * sqrt(max(0, (r - a) / 2));
    const u = [(x + p) / 2 - m[0], (y + q) / 2 - m[1]], v = [(x - p) / 2 - m[0], (y - q) / 2 - m[1]]; return hypot(...u) > hypot(...v) ? u : v;
  }
  // stream function, zero on the airfoil; far away the speed is 1
  function psi(X, Y, al) {
    const c = cos(al), s = sin(al), [x, y] = back(X * c - Y * s, X * s + Y * c), r2 = x * x + y * y, k = R * R / r2;
    return (y * c - x * s) - k * (y * c - x * s) + R * sin(al + beta) * log(r2 / R / R);
  }
  const speed = (X, Y, al) => (psi(X, Y + 1e-3, al) - psi(X, Y - 1e-3, al)) / 2e-3;     // horizontal
  // the streamline on which psi = q: heights at even steps in x, and the time to each of them
  function line(q, al, n = 110) {
    const pts = [], time = [0], dir = q > 0 ? 1 : -1, x0 = -X0 / K - 0.2, dx = (W / K + 0.4) / n; let Y = dir * 9;
    while (dir * psi(x0, Y, al) > dir * q && abs(Y) < 20) Y -= dir * 0.1;
    for (let i = 0; i <= n; i++) {
      const X = x0 + i * dx; for (let j = 0; j < 12; j++) { const d = (q - psi(X, Y, al)) / max(0.3, speed(X, Y, al)); Y += max(-0.4, Math.min(0.4, d)); if (abs(d) < 1e-6) break; }
      pts.push([X0 + K * X, Y0 - K * Y]); if (i) time.push(time[i - 1] + dx / max(0.15, speed(X - dx / 2, (Y + (Y0 - pts[i - 1][1]) / K) / 2, al)));
    }
    return { pts, time, at(x) { const s = max(0, Math.min(n - 1e-6, (x - pts[0][0]) / K / dx)), i = s | 0; return pts[i][1] + (s - i) * (pts[i + 1][1] - pts[i][1]); } };
  }
  function foil(al) {
    return Array.from({ length: 81 }, (_, i) => { const t = -beta + i * PI / 40, x = m[0] + R * cos(t), y = m[1] + R * sin(t), r = x * x + y * y, a = x + x / r, b = y - y / r; return [X0 + K * (a * cos(al) + b * sin(al)), Y0 - K * (b * cos(al) - a * sin(al))]; });
  }
  // the chord of this airfoil, from the outline as in the playground on the Joukowski airfoil, and the lift coefficient with it
  const CHORD = (() => { const x = Array.from({ length: 721 }, (_, i) => { const t = -beta + 2 * PI * i / 720, a = m[0] + R * cos(t), b = m[1] + R * sin(t); return a + a / (a * a + b * b); }); return max(...x) - Math.min(...x); })();
  const lift = al => 8 * PI * R * sin(al + beta) / CHORD;
  const ROWS = [2.72, 1.02, -1.02, -2.68], THIN = [3.75, 1.9, 0.36, -0.36, -1.85, -3.6];
  const path = l => 'M' + l.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
  /* everything for the angle al: the lines, and the place of each stop. themes: [{ parts: [...] }] */
  function state(al, themes) {
    const rows = ROWS.map(q => line(q, al)), thin = THIN.map(q => line(q, al));
    const stops = themes.map((g, r) => { const n = g.parts.length, a = 182, b = 706; return g.parts.map((p, i) => { const x = n > 3 ? a + (b - a) * i / (n - 1) : a + 60 + (b - a - 90) * i / (n - 1); return [x, rows[r].at(x)]; }); });
    return { rows, thin, stops, foil: foil(al) };
  }
  // a label of one or two lines, above the line of the stop in the upper rows and below it in the others
  const label = (t, up, size, x = 0) => { const l = t.split('|'), y0 = up ? -15 - (l.length - 1) * size * 1.12 : 14 + size * 0.8; return l.map((s, i) => `<tspan x="${x}" y="${f1(y0 + i * size * 1.12)}">${s}</tspan>`).join(''); };
  function svg(themes, al) {
    const S = state(al, themes);
    return `<g class="thin">${S.thin.map(l => `<path d="${path(l.pts)}"/>`).join('')}</g><g class="tr"></g><path class="foil" d="${path(S.foil)}Z"/>` +
      themes.map((g, r) => `<g class="row t${r + 1}"><path class="ln" d="${path(S.rows[r].pts)}"/><text class="tn" transform="translate(8 ${f1(S.rows[r].at(60))})">${label(g.name, r < 2, 15)}</text>` +
        g.parts.map((p, i) => `<a class="stop" href="#part-${p.n}" data-n="${p.n}" aria-label="${p.title}, ${p.count} sections" transform="translate(${f1(S.stops[r][i][0])} ${f1(S.stops[r][i][1])})"><rect class="hit" x="-46" y="${r < 2 ? -46 : -16}" width="92" height="62"/><circle class="halo" r="17"/><circle class="dot" r="8.5"/><text class="sn">${label(p.short, r < 2, 14)}</text></a>`).join('') + '</g>').join('');
  }
  return { W, H, m, state, svg, path, lift, psi, line };
})();

/* The small pictures of the playgrounds, moving. A picture is src/playgrounds/<slug>/thumb.svg, 400 x 210 units. What moves in it is a
   line in PLAN: steps divided by ";", each an effect, the shapes it is for (numbers in the order of the file, without <defs>; g0 is the
   first group; a color such as accent stands for all lines of that color), and numbers. A picture without a line does not move.
     tube     particles along streamlines, with the speed that conservation of mass gives between neighbors
     flow     particles along lines at a constant speed        ways a:b:c   particles between two walls, with speeds along x
     row      x0 x1 y v: particles along a straight line       orbit        a point that runs around a closed line (orbit- backwards)
     draw     a line is drawn; numbers: start, duration        pop          shapes appear one after the other; start, duration
     ride     a shape goes along a line, given second          grow         bars rise from the height given
     fly      x0 x1 y k: a shape flies straight along y and turns by k degrees per unit of height of the line given second
     swing    x y angle: turns to and fro about a point        turn         x y seconds: goes round
     slide    dx dy: to and fro                                wave         shapes light up one after the other
     spinx    x: a rotor seen from the side                    pulse        a point grows and shrinks
   and some that are for one picture only, at the end of FX. Only pictures on the screen move. */
const THUMBS = (() => {
  const { sin, cos, PI, max, min, abs, hypot } = Math, T = 6, NS = 'http://www.w3.org/2000/svg';
  const PLAN = {
    'standard-atmosphere': 'draw 4 0 3; ride g0 5 0 1', 'low-speed-wind-tunnel': 'tube 0-3 40', 'pitot-tube-venturi': 'tube 0-4 40', 'potential-flow-builder': 'tube 1-10 45', 'lifting-cylinder': 'tube 1-8 45',
    'airfoil-forces': 'pop 1-36 0 2.4; pop 37-38 2.6 0.4', 'joukowski-airfoil': 'pair 2,3; pair 4,5', 'thin-airfoil-theory': 'spin 2-12', 'panel-method': 'wave 1-12; draw 15,16 0 3',
    'boundary-layer': 'row 24 384 62 64; row 24 384 118 60; row 24 384 152 30; row 24 384 163 14', 'flat-plate': 'row 24 384 34 62; row 24 384 66 60; draw 1 0 3; draw 2 0 3', 'high-speed-plate': 'row 24 384 24 78; draw 1 0 3; draw 4 0.6 2.4', 'viscous-airfoil': 'draw 5 0 3; pulse 4', 'finite-wing': 'orbit 12,13; orbit- 14,15; wave 3-11', 'climb-cruise-glide': 'ride g0 2 0 1',
    'mach-waves-sonic-boom': 'wave 0-12', 'shock-tube': 'draw 9-13 0 2.6; draw 6 0 2.2; draw 7 2.2 0.8', 'oblique-shocks-expansion-fans': 'flow 6,7 60', 'shock-reflection-interaction': 'flow 2-5 60',
    'converging-diverging-nozzle': 'ways 8,9 24:60:110:140', 'supersonic-wind-tunnel': 'ways 16,17 24:70:120:120:120:30', 'shock-diamonds': 'ways 0,14 120:110:120:110:120', 'fanno-rayleigh-flow': 'flow 26 60; draw 29,30 0 3',
    'supersonic-airfoils': 'draw 0-11 0 1.6', 'compressibility-corrections': 'draw 2-4 0 3; pulse 5', 'cones-and-wedges': 'flow 2-7 60',
    'oscillating-airfoil': 'wake', 'gust-encounter': 'gust', 'dynamic-stall': 'stall', 'sound-sources': 'sound', 'rotor-noise': 'spinx 4 200; wave 7,8 9,10 11,12',
    'atmospheric-entry': 'ride g0 2 0.08 0.86', 'capsule-shapes': 'swing g0 8 -9 7', 'capsule-swing': 'fly g0 2 30 360 105 0.55', 'ballistic-range': 'pop 3-10 0 2.4; draw 2 2.2 1.8', 'capsule-wake': 'swing g0 5 -8 10',
    'curve-fitting': 'pop 3,5,7,9,11,13,15,17,19,21 0 2; draw 1 2 1.6', 'pressure-modes': 'draw 5,6 0 2.4; grow 7-9 180', 'wake-modes': 'modes', 'dynamic-modes': 'wave 3,4 5,6 7,8; pop 11-21 0 1.8; draw 10 1.8 1.8',
    'few-sensors': 'wave 12-15; pop 28-29 1 0.3; pop 16-25 1.4 1.2', 'next-run': 'pop 2-5 0 1.2; slide 6-7 34 0', 'pitch-damping': 'pop 15-54 0 2.4; draw 14 2 2', 'find-the-law': 'ink 0 5', 'two-numbers': 'ride 1 0 0 1',
    'suction-boundary-layer': 'row 24 380 60 60; row 24 380 120 46; slide 14-39 0 4', 'jet-flap': 'tube 0-7 45; flow 8 90', 'wake-control': 'draw 2 0 3; draw 3 1.2 1.8', 'how-long-to-average': 'draw 2-6 0 4',
    'what-the-grid-sees': 'draw 2,3 0 3', 'two-neurons': 'pop 4-20 0 2; draw 3 1.8 2', 'fool-the-surrogate': 'pop 5-26 0 2; draw 2-4 1.8 2', 'place-the-points': 'pop 3-15 0 2; draw 1 1.8 2', 'inside-the-wall-model': 'wall',
    'wind-from-the-ground-up': 'ride 6 1 0.1 0.95; ride 7 2 0.15 0.95', 'leave-the-training-set': 'draw 2,3 0 3.4', 'train-the-closure': 'pop 3-19 0 2; draw 2 1.6 2', 'design-by-gradient': 'wave 3-12; draw 2 0 3', 'ice-on-the-wing': 'draw 3 0 4',
    'check-the-agent': 'slide 3-4 -46 16', 'the-tower-that-sways': 'slide 2,6,7 0 5; turn 3 181 70 -5; turn 4 259 140 5; turn 5 346 66 -5', 'a-street-in-the-wind': 'orbit 4,5; row 20 380 44 60', 'read-the-flow': 'grow 0-15 180',
    'linearize-burgers': 'pop accent 0 3; pop comp 0 3', 'drift-and-spread': 'pop 1-3 0 2.4', 'race-to-advantage': 'draw 2,3 0 3; pulse 4',
    'hot-skin': 'draw 3 0 3',
    'mack-mode': 'packet 1-40',
    'blunt-cone': 'flow 0-5 70',
    'quiet-wall': 'draw 20 0 3; row 24 376 30 60',
    'rotor-power': 'spinx 4 100; column 0,1 60; draw 8 0 3',
    'blade-design': 'turn g0 105 105 -2.6; draw 5 0 3',
    'two-rotors': 'spinx 4 170; spinx 5 238; column 0,1 60; column 2,3 60',
    'hover-in-gusts': 'ride g0 7 0 1; slide 1-6 6 0',
    'step-flow': 'tube 1-5 60; orbit 6,7',
    'flight-deck': 'turn g0 196 105 -3; row 128 390 78 40; row 128 390 105 26; row 128 390 134 40; row 100 390 22 70; row 100 390 188 70',
    'hover-in-airwake': 'orbit 2; slide g0 5 9; row 8 390 24 70'
  };
  const el = (n, o, into) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); into.append(e); return e; };
  const cut = (t, a, d) => max(0, min(1, (t % T - a) / d)), ease = s => s * s * (3 - 2 * s), beat = (t, p = T) => sin(2 * PI * t / p);
  const points = e => (e.points && e.points.length ? [...e.points].map(p => [p.x, p.y]) : (() => { const L = e.getTotalLength(), n = max(20, L / 5 | 0); return Array.from({ length: n + 1 }, (_, i) => { const p = e.getPointAtLength(L * i / n); return [p.x, p.y]; }); })());
  const yAt = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * max(0, min(1, (x - a[0]) / (b[0] - a[0] || 1))); };
  const seed = (svg, c = 'var(--stream)', r = 3.2) => el('circle', { r, style: `fill:${c}` }, svg), put = (c, x, y) => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); };
  // particles along a line, with a speed at each of its points
  function stream(svg, pts, speed, gap, c) {
    if (pts[0][0] > pts[pts.length - 1][0]) pts = [...pts].reverse(); const time = [0]; pts.forEach((p, i) => { if (i) time.push(time[i - 1] + hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) / max(6, speed((p[0] + pts[i - 1][0]) / 2))); });
    const end = time[time.length - 1], n = Math.ceil(end / gap), d = Array.from({ length: n }, () => seed(svg, c)), off = (pts[0][1] * 7.3 % gap + gap) % gap;
    return t => d.forEach((e, k) => { const s = (t + off) % gap + k * gap; if (s > end) { e.style.display = 'none'; return; } e.style.display = ''; let i = 1; while (i < time.length - 1 && time[i] < s) i++; const u = (s - time[i - 1]) / (time[i] - time[i - 1] || 1); put(e, pts[i - 1][0] + u * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + u * (pts[i][1] - pts[i - 1][1])); });
  }
  const each = l => t => l.forEach(f => f(t)), move = (e, f) => { const was = e.getAttribute('transform') || ''; return t => e.setAttribute('transform', f(t, was)); };
  const FX = {
    tube(svg, l, v) { const L = l.map(points).sort((a, b) => a[a.length >> 1][1] - b[b.length >> 1][1]), gap = (i, x) => min(...[L[i - 1], L[i + 1]].filter(Boolean).map(q => abs(yAt(q, x) - yAt(L[i], x)))); return each(L.map((p, i) => { const x0 = max(4, p[0][0]), g0 = gap(i, x0); return stream(svg, p, x => v * g0 / max(3, gap(i, x)), 1.7); })); },
    flow: (svg, l, v) => each(l.map(e => stream(svg, points(e), () => v, 1.3, /accent/.test(e.outerHTML) ? 'var(--accent)' : undefined))),
    ways(svg, l, v) { const [a, b] = l.map(points), q = String(v).split(':').map(Number), x0 = a[0][0], x1 = a[a.length - 1][0], u = x => { const s = max(0, min(0.9999, (x - x0) / (x1 - x0))) * (q.length - 1), i = s | 0; return q[i] + (s - i) * (q[i + 1] - q[i]); }; return each([0.22, 0.78].map(w => stream(svg, a.map(p => [p[0], p[1] + w * (yAt(b, p[0]) - p[1])]), u, 0.55, 'var(--ink)'))); },
    row: (svg, l, x0, x1, y, v) => stream(svg, [[x0, y], [x1, y]], () => v, 1.5),
    orbit: (svg, l, back) => each(l.map((e, i) => { const n = e.getTotalLength(), c = seed(svg, 'var(--ink)'); return t => { let s = (t / (2.6 + 1.2 * (e.getBBox().width > 60 ? 1 : 0)) + i * 0.4) % 1; if (back < 0) s = 1 - s; const p = e.getPointAtLength(n * s); put(c, p.x, p.y); }; })),
    draw: (svg, l, a = 0, d = 3) => each(l.map(e => { e.setAttribute('pathLength', 1); return t => { const s = ease(cut(t, a, d)); if (s === 1) e.style.strokeDasharray = e.style.strokeDashoffset = ''; else { e.style.strokeDasharray = '1 1.1'; e.style.strokeDashoffset = 1 - s; } e.style.visibility = s ? '' : 'hidden'; }; })),
    pop: (svg, l, a = 0, d = 2) => t => l.forEach((e, i) => { e.style.opacity = cut(t, a + d * i / l.length, 0.25); }),
    ride(svg, l, on, a = 0, b = 1) { const e = l[0], n = on.getTotalLength(), rot = /rotate\([^)]*\)/.exec(e.getAttribute('transform') || ''), g = e.tagName === 'g', x0 = +e.getAttribute('cx'), P = s => on.getPointAtLength(n * s); void x0; return t => { const p = P(g ? a + (b - a) * (t % T) / T : a + (b - a) * (0.5 - 0.5 * cos(2 * PI * t / T))); if (g) { e.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${rot ? rot[0] : ''}`); } else put(e, p.x, p.y); }; },
    // straight along y at a constant speed, turned by the height of the curve "on" (nose up where the curve is above y)
    fly(svg, l, on, x0, x1, y, k) { const c = points(on), e = l[0]; return t => { const x = x0 + (x1 - x0) * (t % T) / T; e.setAttribute('transform', `translate(${x.toFixed(1)} ${y}) rotate(${(k * (yAt(c, x) - y)).toFixed(1)})`); }; },
    grow: (svg, l, y) => t => l.forEach((e, i) => { const s = max(0.001, ease(cut(t, 0.05 * i, 1.6))); e.setAttribute('transform', `translate(0 ${(y * (1 - s)).toFixed(2)}) scale(1 ${s.toFixed(3)})`); }),
    swing: (svg, l, x, y, a) => each(l.map(e => move(e, (t, was) => `${was} rotate(${(a * beat(t, 4)).toFixed(2)} ${x} ${y})`))),
    turn: (svg, l, x, y, p) => each(l.map(e => move(e, (t, was) => `${was} rotate(${(360 * t / p % 360).toFixed(1)} ${x} ${y})`))),
    slide: (svg, l, x, y) => each(l.map(e => move(e, (t, was) => `translate(${(x * beat(t)).toFixed(1)} ${(y * beat(t, y ? 3 : T)).toFixed(1)}) ${was}`))),
    wave: (svg, l) => t => { const n = l.length; l.forEach((e, i) => { const s = ((t / 2.4 - i / n) % 1 + 1) % 1; [].concat(e).forEach(q => { q.style.opacity = 0.35 + 0.65 * max(0, 1 - 1.6 * s); }); }); },
    spinx: (svg, l, x) => t => l.forEach(e => { const s = cos(2 * PI * t / 0.9); e.setAttribute('transform', `translate(${(x * (1 - s)).toFixed(1)} 0) scale(${s.toFixed(3)} 1)`); }),
    pulse: (svg, l) => { const r = l.map(e => +e.getAttribute('r')); return t => l.forEach((e, i) => e.setAttribute('r', (r[i] * (1.15 + 0.35 * beat(t, 1.6))).toFixed(2))); },
    ink: (svg, l, p) => { const n = l[0].getTotalLength(), c = seed(svg, 'var(--accent)', 6); return t => { const q = l[0].getPointAtLength(n * (t / p % 1)); put(c, q.x, q.y); }; },
    // the same point of the circle and of the airfoil
    pair(svg, l) { const [a, b] = l.map(points), c = [seed(svg, 'var(--accent)', 5), seed(svg, 'var(--accent)', 5)]; return t => { const s = (t / T % 1) * (a.length - 1), i = s | 0, j = min(i + 1, a.length - 1); [a, b].forEach((q, k) => put(c[k], q[i][0] + (s - i) * (q[j][0] - q[i][0]), q[i][1] + (s - i) * (q[j][1] - q[i][1]))); }; },
    spin: (svg, l) => each(l.map(e => { const x = +e.getAttribute('cx'), y = +e.getAttribute('cy'), r = +e.getAttribute('r'), c = seed(svg, 'var(--exp)', 2.6); return t => put(c, x + r * cos(2 * PI * t / 2), y + r * sin(2 * PI * t / 2)); })),
    /* one picture each */
    wake(svg, l, ...a) { void a; const all = svg.shapes, c = all.slice(1, 45), q = c.map(e => [+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), e.getAttribute('style') || '', e.getAttribute('fill')]), L = 280, x0 = q[0][0], foil = all[45];
      const at = x => { x = x0 + ((x - x0) % L + L) % L; let i = 0; while (i < q.length - 1 && q[i + 1][0] < x) i++; const n = q[min(i + 1, q.length - 1)], s = max(0, min(1, (x - q[i][0]) / (n[0] - q[i][0] || 1))); return [q[i][1] + s * (n[1] - q[i][1]), q[i][2] + s * (n[2] - q[i][2]), q[i][3], q[i][4]]; };
      return t => { const d = t * 46; c.forEach((e, i) => { const p = at(q[i][0] - d); e.setAttribute('cy', p[0].toFixed(1)); e.setAttribute('r', p[1].toFixed(1)); e.setAttribute('style', p[2]); if (p[3]) e.setAttribute('fill', p[3]); }); foil.setAttribute('transform', `translate(0 ${(at(x0 - d)[0] - q[0][1]).toFixed(1)})`); }; },
    gust(svg) { const s = svg.shapes, way = points(s[11]), load = points(s[14]), plane = s[15], b = plane.getBBox(), px = b.x + b.width / 2, y0 = yAt(way, px), was = plane.getAttribute('transform') || '', c = seed(svg, 'var(--accent)', 6); return t => { const x = 40 + 330 * (t % T) / T; plane.setAttribute('transform', `translate(${(x - px).toFixed(1)} ${((x < 120 ? way[0][1] : yAt(way, x)) - y0).toFixed(1)}) ${was}`); put(c, x, yAt(load, x)); }; },
    stall(svg) { const s = svg.shapes, loop = s[3], n = loop.getTotalLength(), c = seed(svg, 'var(--accent)', 6); return t => { const p = loop.getPointAtLength(n * (t / 5 % 1)); put(c, p.x, p.y); s[0].setAttribute('transform', `rotate(${((p.x - 320) / 56 * 8).toFixed(1)} 75 72)`); s[1].setAttribute('transform', `rotate(${(-t * 160 % 360).toFixed(0)} 140 52)`); }; },
    sound(svg) { const g = el('g', {}, svg), cells = []; svg.shapes.forEach((e, i) => { if (e.tagName === 'rect') e.remove(); }); for (let y = 0; y < 210; y += 10) for (let x = 0; x < 400; x += 10) cells.push([el('rect', { x, y, width: 10, height: 10 }, g), hypot(x + 5 - 195, y - 100), hypot(x + 5 - 206, y - 100)]); svg.querySelectorAll('circle').forEach(e => svg.append(e));
      let was = -1; return t => { const f = t * 12 | 0; if (f === was) return; was = f; const p = r => cos(2 * PI * (r / 64 - t / 1.6)) / Math.sqrt(max(r, 12)); for (const [e, a, b] of cells) { const v = (p(a) - p(b)) * 9; e.setAttribute('style', `fill:var(--${v > 0 ? 'comp' : 'exp'});opacity:${min(0.75, abs(v)).toFixed(2)}`); } }; },
    // two modes with amplitudes cos and sin: together they carry the vortices downstream
    modes(svg) { const s = svg.shapes, sets = [s.slice(0, 10), s.slice(11, 21)].map(l => l.map(e => [e, e.getAttribute('style'), e.getAttribute('style').replace(/--(comp|exp)/, (m, k) => (k === 'comp' ? '--exp' : '--comp'))])); return t => { const f = 2 * PI * t / 4; [cos(f), sin(f)].forEach((a, i) => sets[i].forEach(([e, p, q]) => e.setAttribute('style', `${a > 0 ? p : q};opacity:${abs(a).toFixed(2)}`))); put(s[25], 318 + 52 * cos(f), 105 - 52 * sin(f)); }; },
    wall(svg) { const s = svg.shapes, n = s[2].getTotalLength(), y0 = s[2].getPointAtLength(0).y > 100; return t => { const u = 0.62 + 0.3 * beat(t), p = s[2].getPointAtLength(n * (y0 ? u : 1 - u)); put(s[3], p.x, p.y); s[1].setAttribute('d', `M40 185L${p.x.toFixed(1)} ${p.y.toFixed(1)}`); }; },
    // the air that a rotor pushes down, between the two edges of its wake
    column(svg, l, v) { const [a, b] = l.map(points), at = (p, y) => { let i = 1; while (i < p.length - 1 && p[i][1] < y) i++; const s = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return p[i - 1][0] + s * (p[i][0] - p[i - 1][0]); }, y0 = a[0][1], h = a[a.length - 1][1] - y0, w0 = b[0][0] - a[0][0], rows = 5, d = []; for (let k = 0; k < rows; k++) for (const u of [0.2, 0.5, 0.8]) d.push([seed(svg, 'var(--exp)', 2.6), u, k]);
      const path = [[0, y0]]; let time = 0; while (path[path.length - 1][1] < y0 + h) { const y = path[path.length - 1][1]; time += 0.05; path.push([time, y + 0.05 * v * (w0 / (at(b, y) - at(a, y))) ** 2]); } return t => d.forEach(([c, u, k]) => { const s = (t + k * time / rows) % time, y = path[s / 0.05 | 0][1], x = at(a, y); put(c, x + u * (at(b, y) - x), y); }); },
    // the air that a rotor pushes down, between the two edges of its wake
    column(svg, l, v) { const [a, b] = l.map(points), at = (p, y) => { let i = 1; while (i < p.length - 1 && p[i][1] < y) i++; const s = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return p[i - 1][0] + s * (p[i][0] - p[i - 1][0]); }, y0 = a[0][1], h = a[a.length - 1][1] - y0, w0 = b[0][0] - a[0][0], rows = 5, d = []; for (let k = 0; k < rows; k++) for (const u of [0.2, 0.5, 0.8]) d.push([seed(svg, 'var(--exp)', 2.6), u, k]);
      const path = [[0, y0]]; let time = 0; while (path[path.length - 1][1] < y0 + h) { const y = path[path.length - 1][1]; time += 0.05; path.push([time, y + 0.05 * v * (w0 / (at(b, y) - at(a, y))) ** 2]); } return t => d.forEach(([c, u, k]) => { const s = (t + k * time / rows) % time, y = path[s / 0.05 | 0][1], x = at(a, y); put(c, x + u * (at(b, y) - x), y); }); },
    packet(svg, l) { const x = l.map(e => +e.getAttribute('x')); return t => l.forEach((e, i) => { const v = sin(2 * PI * ((x[i] - 40) / 34 - t * 0.9)) * Math.exp(-(((x[i] - 205) / 90) ** 2)); e.setAttribute('style', `fill:var(--${v > 0 ? 'comp' : 'exp'});opacity:${abs(v).toFixed(2)}`); }); }
  };
  const pick = (svg, s) => s.split(',').flatMap(q => { let m; if (/^g\d+$/.test(q)) return [svg.querySelectorAll('g')[+q.slice(1)]]; if ((m = /^(\d+)-(\d+)$/.exec(q))) return svg.shapes.slice(+m[1], +m[2] + 1); if (/^\d+$/.test(q)) return [svg.shapes[+q]]; return svg.shapes.filter(e => new RegExp(`stroke:?=?"?var\\(--${q}`).test(e.outerHTML)); }).filter(Boolean);
  function ready(svg, slug) {
    svg.shapes = [...svg.querySelectorAll('polyline,polygon,path,circle,rect,line,ellipse,text')].filter(e => !e.closest('defs'));
    return each((PLAN[slug] || '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
      const [name, who, ...a] = s.split(/\s+/), num = v => (isNaN(v) ? v : +v), back = name.endsWith('-'), f = FX[name.replace('-', '')];
      if (name === 'row') return f(svg, null, num(who), ...a.map(num)); if (name === 'wave' && a.length) return f(svg, [who, ...a].map(q => pick(svg, q))); if (name === 'ride' || name === 'fly') return f(svg, pick(svg, who), pick(svg, a[0])[0], ...a.slice(1).map(num)); if (!who) return f(svg);
      return back ? f(svg, pick(svg, who), -1) : f(svg, pick(svg, who), ...a.map(num));
    }));
  }
  let on = false, last = 0; const all = new Map(), watch = new IntersectionObserver(l => l.forEach(e => { const o = all.get(e.target); if (o) o.seen = e.isIntersecting; }), { rootMargin: '40px' });
  function step(t) { if (!on) return; const dt = min(0.1, (t - last) / 1000); last = t; if (!document.hidden) for (const [svg, o] of all) { if (!svg.isConnected) { all.delete(svg); continue; } if (!o.seen) continue; if (!o.f) o.f = ready(svg, o.slug); o.t += dt; o.f(o.t); } requestAnimationFrame(step); }
  return {
    PLAN, ready, T,
    add(svg, slug, now) { if (!PLAN[slug]) return; all.set(svg, { slug, t: now ? 0 : 3.6 + (all.size * 0.37) % 2.2, seen: !!now, f: null }); watch.observe(svg); },
    move(v) { if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(step); } else on = v; }
  };
})();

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

/* What a reader has done, kept in this browser only: { <slug>: { p: [numbers of the solved problems], done: true } } under "oa-progress".
   A page shows it in every element with data-progress="<slug>" and data-of="<number of problems>" (data-grad = the numbers of those for graduate students, which are counted apart), and sums it up in data-total="<slug> <slug> ...". */
const Progress = (() => {
  const KEY = 'oa-progress', plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return plain(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
  const of = slug => { const r = plain(all()[slug]); return { p: Array.isArray(r.p) ? [...new Set(r.p.filter(n => Number.isInteger(n) && n > 0))] : [], done: r.done === true }; };
  const keep = (slug, r) => { const o = all(); if (r.p.length || r.done) o[slug] = r; else delete o[slug]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* no room or not allowed: the page works without it */ } paint(); };
  const solve = (slug, n) => { const r = of(slug); if (!r.p.includes(n)) { r.p.push(n); keep(slug, r); } }, finish = (slug, on) => keep(slug, { ...of(slug), done: on });
  // solved and all problems of an element with data-of: [core, all core, graduate, all graduate]
  const count = e => { const g = (e.dataset.grad || '').split(' ').filter(Boolean).map(Number), p = of(e.dataset.progress).p, k = p.filter(n => g.includes(n)).length; return [p.length - k, e.dataset.of - g.length, k, g.length]; };
  const words = ([a, b, c, d]) => (d ? [b ? `${a} of ${b} core problems` : '', `${c} of ${d} graduate problems`].filter(Boolean).join(' and ') : `${a} of ${b} problems`) + ' solved';
  function paint() {
    document.querySelectorAll('[data-progress]').forEach(e => { const r = of(e.dataset.progress), l = [r.done ? '✓ marked as read' : '', r.p.length ? words(count(e)) : ''].filter(Boolean); e.textContent = l.join(', '); e.hidden = !l.length; });
    document.querySelectorAll('[data-total]').forEach(e => { const l = e.dataset.total.split(' '), n = l.filter(s => of(s).done).length; const m = l.reduce((s, k) => s + of(k).p.length, 0), all = [...document.querySelectorAll('[data-progress]')].filter(q => l.includes(q.dataset.progress)).map(count).reduce((s, q) => s.map((x, i) => x + q[i]), [0, 0, 0, 0]), to = l.find(s => !of(s).done), a = to && document.querySelector(`li a[href$="learn/${to}.html"]`);
      e.replaceChildren(); e.hidden = !n && !m; if (e.hidden) return; e.append(`${n} of ${l.length} sections marked as read, ${words(all)}.`); if (a) { const q = document.createElement('a'); q.href = a.href; q.className = 'inl'; q.textContent = a.textContent; e.append(' Next: ', q); } });
  }
  // the page read last, under "oa-last": the home page offers to continue there. The path that a reader follows, under "oa-path": the links below a section go along it
  const read = k => { try { return plain(JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return {}; } }, write = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { /* not kept */ } };
  const last = (S, id, page) => { clearTimeout(last.t); last.t = setTimeout(() => { const n = document.querySelector('.beside .next'); write('oa-last', { slug: S.slug, title: S.title, url: S.url + '#' + id, page, next: n ? [n.lastChild.textContent, new URL(n.getAttribute('href'), 'https://x/' + S.url).pathname.slice(1)] : null }); }, 400); };
  const follow = slug => write('oa-path', { slug });
  function goOn() {
    const e = document.getElementById('goOn'); if (!e) return; const o = read('oa-last'), text = s => typeof s === 'string' && s, ok = u => typeof u === 'string' && /^(learn|start|paths)\/[\w-]+\.html(#[\w-]+)?$/.test(u); e.hidden = true; if (!text(o.title) || !ok(o.url)) return;
    const done = of(o.slug).done && Array.isArray(o.next) && text(o.next[0]) && ok(o.next[1]), a = document.createElement('a'); a.href = done ? o.next[1] : o.url; a.textContent = done ? o.next[0] : o.title; const b = document.createElement('b'); b.textContent = done ? 'Go on:' : 'Continue:';
    e.replaceChildren(b, ' ', a, done ? `. You marked “${o.title}” as read.` : text(o.page) ? `, at “${o.page}”.` : '.'); e.hidden = false;
  }
  function along() {
    const at = document.querySelector('[data-way]'); if (at) follow(at.dataset.way); const e = document.querySelector('.beside[data-ways]'); if (!e) return;
    document.querySelectorAll('.inpath[data-path] a').forEach(a => a.addEventListener('click', () => follow(a.closest('.inpath').dataset.path)));
    const w = JSON.parse(e.dataset.ways), l = w[read('oa-path').slug]; if (l) e.querySelectorAll('a').forEach((a, i) => { a.href = l[i].url; a.firstChild.textContent = l[i].what; a.lastChild.textContent = l[i].title; });
  }
  addEventListener('pageshow', goOn); along(); goOn();
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) paint(); }); addEventListener('pageshow', paint); paint();
  return { of, solve, finish, paint, last };
})();

/* The rank of the pages for a question. Only calculation, so that it can be tested without a page (tools/check-search.js).
   An entry is [title, address, kind, where, theme, more words or the definition, other names]. A word of the question has to be in the
   title, the entry or the text of the page, at the beginning of a word. When no page has all the words, those with the rarest of them
   come first, and the reader is told so. */
const Find = (() => {
  const KIND = { Definition: 6, 'Start here': 6, Topic: 5, Section: 4, Playground: 3, Review: 3, Path: 2, Tool: 2, Notebook: 0, Page: 1 };
  const SMALL = new Set('a an and are as at be between by calculate can compute could derive did difference do does explain find for formula from function get give has have how i in interactive is it its large many mean means me most much my of off on one or really should so solve some step that the their there this to vs versus was what when where which why will with would you your'.split(' '));
  // other spellings and other words for the same thing
  const ALSO = { aerofoil: 'airfoil', aeroplane: 'airplane', airliner: 'airplane', aircraft: 'airplane', swept: 'sweep', centre: 'center', modelling: 'modeling', vapour: 'vapor', colour: 'color', metre: 'meter', optimisation: 'optimization', linearised: 'linearized', discretisation: 'discretization', behaviour: 'behavior', komega: 'k-ω', kω: 'k-ω', minimise: 'minimize', maximise: 'maximize', rho: 'density', yplus: 'y+', delays: 'delay' };
  const flat = s => s.replace(/Γ/g, ' gammacap ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘']/g, '').toLowerCase();
  const clean = s => ' ' + flat(s).replace(/[^a-z0-9α-ω+]+/g, ' ').trim() + ' ', stem = x => (x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x), start = x => (x.length > 1 ? ' ' + x : ` ${x} `);
  const root = x => (x.length > 6 ? x.replace(/(ations?|ating|ated|ing|ers?|ed|ly|es?)$/, '') : x);      // only for the closest pages
  function prepare(rows) {
    let list = rows.map(r => ({ r, title: clean(r[0]), names: (r[6] || []).map(clean), all: clean(r.slice(0, 6).concat(r[6] || []).join(' ')), text: /^(Page|Start here|Tool)$/.test(r[2]) ? r[1] : '' }));
    const at = new Map(list.filter(o => o.r[2] === 'Section').map(o => [o.r[1], o]));      // the first page of a section is the section
    return list.filter(o => { const s = o.text && at.get(o.r[1].split('#')[0]); if (!s || s.title !== o.title) return true; s.text = o.text; return false; });
  }
  const kept = ask => { const every = ask.trim().split(' ').filter(Boolean), some = every.filter(x => !SMALL.has(x)); return some.length ? some : every; }, words = ask => kept(ask).map(stem);
  function score(o, ask, w, inText) {
    const phrase = ' ' + w.join(' ');
    return (o.title === ask ? 40 : 0) + (o.names.includes(ask) ? 40 : 0) + (o.title.startsWith(phrase) ? 12 : 0) + (w.length > 1 && [o.title, ...o.names].some(m => m.includes(phrase)) ? 6 : 0) + (w.length > 1 && inText(o, w.join(' ')) ? 4 : 0) + w.reduce((n, x) => n + (o.title.includes(start(x)) ? 10 : o.names.some(m => m.startsWith(' ' + x)) ? 5 : o.all.includes(start(x)) ? 1 : 0), 0) + KIND[o.r[2]];
  }
  // the number of changed letters, up to 2; two letters in the wrong order are one change
  function far(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3; const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  let known = null, from = null;
  function vocabulary(list, texts) { if (from === texts && known) return known; known = new Map(); from = texts; const add = (s, k) => { for (const x of s.split(' ')) if (x.length > 3 && /^[a-z]+$/.test(x)) known.set(x, (known.get(x) || 0) + k); }; for (const o of list) { add(o.title, 5); o.names.forEach(n => add(n, 5)); } for (const k in texts || {}) add(texts[k], 1); return known; }
  function spelled(w, list, texts) {      // the question with the nearest known words in place of the unknown ones
    const V = vocabulary(list, texts); let changed = false; const all = [...V.keys()].map(k => ' ' + k).join('');
    const l = w.map(x => { const y = stem(x); if (x.length < 5 || !/^[a-z]+$/.test(x) || all.includes(' ' + y)) return x; const most = x.length > 8 ? 2 : 1; let best = null, b = [3, 0]; for (const [k, n] of V) { if (n < 2 || k[0] !== x[0]) continue; const f = far(x, k); if (f <= most && (f < b[0] || (f === b[0] && n > b[1]))) { best = k; b = [f, n]; } } if (!best) return x; changed = true; return best; });
    return changed ? l.join(' ') : '';
  }
  // "a plane" is an airplane, but "plane flow" and "the plane of symmetry" are not
  const airplane = q => q.replace(/\b(an?|the|my|your|do|does|can|how|why|are|is|big|small|large|heavy|paper)(\s+)(planes?)\b(?!\s+(?:flows?|waves?|walls?|jets?|shocks?|sheets?|surfaces?|stress|strain|mixing|couette|poiseuille|channel|of|through|at|normal|parallel))/gi, (m, a, s, p) => `${/^an?$/i.test(a) ? 'an' : a}${s}air${p.toLowerCase()}`).replace(/\bplanes?(?=\s+(?:fl(?:y|ies|ying)|stalls?|lands?|landing|takes?|taking|wings?|crash|turns?|climbs?)\b)/gi, m => 'air' + m.toLowerCase());
  const other = s => s.trim().split(' ').map(x => clean(ALSO[x] || ALSO[stem(x)] || x).trim()).join(' ');
  /* texts is null until the text of the pages is loaded. → { hits: [entry …], near: the last ones have only some of the words, all: how many have all of them, mean: the spelling that was used } */
  function find(question, list, texts) {
    question = airplane(question); let ask = clean(question.replace(/\bk[\s-]*omega\b/gi, 'k-ω').replace(/\by\s*plus\b/gi, 'y+').replace(/\brans\b/gi, 'rans')); if (!ask.trim()) return { hits: [], near: false, mean: '', all: 0 };
    const inText = (o, x) => !!texts && !!texts[o.text] && texts[o.text].includes(start(x)), strict = a => { const w = words(a); return list.filter(o => w.every(x => o.all.includes(start(x)) || inText(o, x))).map(o => [score(o, a, w, inText), o]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
    // a term and the page that explains it are one result, at the better place of the two: the term, since it has the sentence
    const once = l => { const term = new Map(); l.forEach(o => { if (o.r[2] === 'Definition' && !term.has(o.r[1])) term.set(o.r[1], o); }); return [...new Set(l.map(o => (o.r[2] === 'Page' && term.get(o.r[1])) || o))]; };
    let hits = strict(ask), mean = ''; if (!hits.length) { const b = ` ${other(ask)} `; if (b !== ask) { ask = b; hits = strict(ask); } }
    if (!hits.length && texts) { const s = spelled(kept(ask), list, texts); if (s) { mean = s; ask = ` ${s} `; hits = strict(ask); } }
    hits = once(hits); const all = hits.length; if (!texts || all > 3 || (all && words(ask).length < 4)) return { hits, near: false, mean, all };
    const w = [...new Set(words(ask).map(root))].filter(x => x.length > 1 || /[α-ω]/.test(x)), pages = list.filter(o => o.r[2] !== 'Notebook' && o.r[2] !== 'Topic');
    const N = Object.keys(texts).length, weight = w.map(x => { const n = Object.keys(texts).reduce((n, k) => n + (texts[k].includes(start(x)) ? 1 : 0), 0); return n ? Math.log(1 + N / n) : 0; }), sum = weight.reduce((a, b) => a + b, 0);
    const pts = o => { let s = 0, had = 0; const t = texts[o.text] || '', long = Math.sqrt(300 / Math.max(300, t.length / 6)); w.forEach((x, i) => { const n = t ? t.split(start(x)).length - 1 : 0, title = o.title.includes(start(x)), name = o.all.includes(start(x)); if (n || title || name) had += weight[i]; s += weight[i] * ((title ? 1 : name ? 0.5 : 0) + (n ? 1 + 0.6 * long * Math.log(n) : 0)); }); for (let i = 1; i < w.length; i++) if (t.includes(`${start(w[i - 1])}`) && new RegExp(` ${w[i - 1].replace(/\+/g, '\\+')}[a-z]* ${w[i].replace(/\+/g, '\\+')}`).test(t + o.all)) s += 0.5 * (weight[i] + weight[i - 1]); return [s * had / sum + 0.1 * KIND[o.r[2]], had / sum]; };
    const more = !sum ? [] : pages.filter(o => !hits.includes(o)).map(o => [...pts(o), o]).filter(x => x[1] > 0.34).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[2]); return { hits: once(hits.concat(more)), near: more.length > 0, mean, all };
  }
  return { prepare, find, clean, words };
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

  /* ---------- who made the site: the box behind the logo of the university ---------- */
  const who = $('who'), bWho = $('bWho'), box = (on, back) => { who.hidden = !on; bWho.setAttribute('aria-expanded', on); if (on) who.querySelector('a').focus({ preventScroll: true }); else if (back) bWho.focus({ preventScroll: true }); };
  bWho.onclick = () => box(who.hidden); document.addEventListener('pointerdown', e => { if (!who.hidden && !who.contains(e.target) && !bWho.contains(e.target)) box(false); });
  who.addEventListener('focusout', e => { if (e.relatedTarget && !who.contains(e.relatedTarget) && e.relatedTarget !== bWho) box(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden) box(false, true); });

  const noKeys = () => { try { return JSON.parse(localStorage.getItem('oa-look') || '{}').keys === false; } catch (e) { return false; } };      // the switch in Appearance
  /* ---------- search: the titles and terms are loaded when it is opened for the first time, then the text of all pages. find.js ranks them ---------- */
  let list = null, texts = null, lost = false; const script = (src, done, fail) => { const s = document.createElement('script'); s.src = root + src; s.onload = done; s.onerror = () => { s.remove(); fail(); }; document.head.append(s); };
  function load() {
    if (list) return; list = []; lost = false; look();
    script(body.dataset.search, () => { list = Find.prepare(window.OASEARCH); look(); full(); }, () => { list = null; lost = true; look(); });
  }
  const full = () => { lost = false; script(body.dataset.words, () => { texts = {}; for (const k in window.OATEXT) texts[k] = Find.clean(window.OATEXT[k]); look(); }, () => { lost = true; look(); }); };
  // what could not be loaded is said, with a button to try it again
  const retry = t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Try again'; b.onclick = () => { if (list) { full(); look(); } else load(); q.focus(); }; $('found').append(t, ' ', b); };
  // a piece of the text around the first of the words
  function piece(u, w, title) { const all = window.OATEXT[u], t = all.startsWith(title + ' ') ? all.slice(title.length + 1) : all, at = w.map(x => { const m = new RegExp('(^|[^a-z0-9])' + x.replace(/[+]/g, '\\+'), 'i').exec(t); return m ? m.index : -1; }).filter(i => i >= 0), i = Math.min(...at); if (!at.length) return ''; const a = i < 50 ? 0 : t.indexOf(' ', i - 50) + 1; return (a ? '… ' : '') + t.slice(a, a + 130).replace(/\s+\S*$/, '') + ' …'; }
  function look() {
    hits.replaceChildren(); $('found').textContent = ''; if (lost && !list) { retry('The search could not be loaded.'); return; } const w = Find.words(Find.clean(q.value)); if (!w.length || !list || !list.length) return;
    const { hits: l, near, mean, all } = Find.find(q.value, list, texts), used = mean ? Find.words(Find.clean(mean)) : w, n = near ? all : l.length;
    $('found').textContent = (mean ? `Shown for “${mean}”. ` : '') + (near ? `${n ? (n === 1 ? 'One page has all these words' : `${n} pages have all these words`) : 'No page has all of these words'}. ${n ? 'After it, the' : 'The'} closest pages:` : n > 30 ? `The first 30 of ${n} results` : n === 1 ? '1 result' : n ? `${n} results` : texts ? 'Nothing found. Try another word.' : lost ? 'No title has these words.' : 'Searching …'); if (lost) retry(' Only titles and terms were searched: the text of the pages could not be loaded.');
    for (const { r: [t, u, kind, where, cls, says], text } of l.slice(0, 30)) { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), more = kind === 'Definition' ? says : texts && window.OATEXT[text] ? piece(text, used, t) : ''; a.href = /^https?:/.test(u) ? u : root + u; a.className = cls; b.textContent = t; s.textContent = where ? `${kind} · ${where}` : kind; a.append(b, s); if (more) { const p = document.createElement('small'); p.textContent = more; a.append(p); } a.onclick = () => find.close(); li.append(a); hits.append(li); }
  }
  const search = () => { menu(false); load(); find.showModal(); q.focus(); q.select(); }; $('bSearch').onclick = search; q.oninput = look;
  find.addEventListener('click', e => { if (e.target === find) find.close(); });
  find.addEventListener('keydown', e => { const l = [...hits.querySelectorAll('a')], i = l.indexOf(document.activeElement), to = e.key === 'ArrowDown' ? l[i + 1] : e.key === 'ArrowUp' ? l[i - 1] || q : null; if (to) { e.preventDefault(); to.focus(); } else if (e.key === 'Enter' && e.target === q) { e.preventDefault(); if (l[0]) l[0].click(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !map.hidden) menu(false, true); if (e.key === '/' && !noKeys() && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,select,textarea,[contenteditable],dialog')) { e.preventDefault(); search(); } });

  /* ---------- on the home page: which part of it is on the screen ---------- */
  const parts = document.querySelector('.front') ? ['learn', 'playgrounds', 'paths', 'tools', 'reference'].map($) : [];
  if (parts.length) { let wait = 0; const spy = () => { wait = 0; const end = innerHeight + scrollY > document.documentElement.scrollHeight - 4, s = end ? parts[parts.length - 1] : parts.filter(e => e.getBoundingClientRect().top < innerHeight * 0.4).pop(), id = s && s.id; bMenu.classList.toggle('on', id === 'learn'); document.querySelectorAll('.menu a').forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(spy); }, { passive: true }); spy(); }
})();

/* The offline copy, new versions and questions, on every page. */
(() => {
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage({ page: location.pathname })).catch(() => {});
  // a page that stays open asks from time to time whether the site has a newer one, and offers to reload; it never reloads by itself
  const home = new URL(document.querySelector('meta[name=root]').content, location.href), mine = document.querySelector('meta[name=build]'), name = location.pathname.slice(home.pathname.length) || 'index.html';
  if (mine && mine.content && /^https?:/.test(location.protocol)) {
    let last = 0, later = '', note = null; const MIN = 60000;
    const offer = v => {
      if (note) note.remove(); note = document.createElement('div'); note.className = 'toast fresh'; note.setAttribute('role', 'status'); document.body.append(note);
      const button = (t, f) => { const q = document.createElement('button'); q.type = 'button'; q.className = 'btn'; q.textContent = t; q.onclick = f; return q; };
      note.append(`A new version of this page is available.${document.body.classList.contains('reader') ? ' Your marks stay.' : ''}`, button('Reload', () => location.reload()), button('Later', () => { later = v; note.remove(); note = null; }));
    };
    const ask = async () => {
      if (document.hidden || document.fullscreenElement || note || Date.now() - last < 10 * MIN) return; last = Date.now();
      try { const r = await fetch(`${home.href}pages.json?t=${last}`, { cache: 'no-store' }), v = r.ok && (await r.json())[name]; if (v && v !== mine.content && v !== later && !document.fullscreenElement) offer(v); } catch (e) { /* no connection: ask again later */ }
    };
    setTimeout(ask, 4000); setInterval(ask, 15 * MIN); document.addEventListener('visibilitychange', ask); addEventListener('pageshow', e => { if (e.persisted) ask(); });
  }
  // questions and errors: the panel is loaded when it is opened, or when a reader comes back from signing in on GitHub
  const panel = document.body.dataset.panel, talk = by => { if (window.Ask) window.Ask.open(by); else { const s = document.createElement('script'); s.src = panel; s.onload = () => window.Ask.open(by); s.onerror = () => { if (by) location.href = by.href; }; document.body.append(s); } };
  if (panel) { document.addEventListener('click', e => { const a = e.target.closest('a[data-ask]'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); talk(a); } }); if (new URLSearchParams(location.search).has('giscus')) (window.Reader ? window.Reader.ready : Promise.resolve()).then(() => talk()); }
  // the page about the site: keep all of it on this device, or only what was opened
  const w = document.getElementById('bWhole'), says = document.getElementById('wholeSays');
  if (w && 'serviceWorker' in navigator) {
    let whole = false; const send = m => navigator.serviceWorker.ready.then(r => r.active.postMessage({ offline: m }));
    navigator.serviceWorker.addEventListener('message', e => { const m = e.data && e.data.offline; if (!m) return; if (m.failed) { w.disabled = false; says.textContent = 'The download stopped. Check the connection and the free space, and try again: what has arrived is kept.'; return; } if (m.of) { w.disabled = true; says.textContent = `${Math.round(100 * m.done / m.of)}%`; return; }
      whole = m.whole; w.hidden = false; w.disabled = false; w.textContent = whole ? 'Keep only what I open' : `Keep the whole site on this device (${m.size} MB)`; says.textContent = whole ? 'All pages are on this device. The PDFs of a section are added when you open it.' : ''; });
    w.onclick = () => { w.disabled = true; says.textContent = whole ? 'Removing …' : 'Starting …'; send(whole ? 'less' : 'whole'); }; send('ask');
  }
})();
