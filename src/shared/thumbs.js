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
