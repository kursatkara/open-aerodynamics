/* Figures of the section on the flow over a flight deck. Uses fig.js (FIG) and ship.js (SHIP). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add, colorKey } = FIG, { sqrt, max, min, abs, PI, sin, cos, log10, hypot } = Math, S = SHIP;
  const tint = (d, c, p) => (d ? `<path d="${d}" style="fill:color-mix(in srgb,var(--${c}) ${p}%,var(--paper));stroke:none"/>` : '');
  const shades = title => [[0, 1, 2, 3, 4].map(i => (i ? `color-mix(in srgb,var(--accent) ${1 + 13 * i}%,var(--paper))` : 'paper')), [[0, '0'], [1, '0.01'], [2, '0.02'], [3, '0.03'], [4, '0.04']], { w: 150, title }];      // turbulent energy over U²
  const cut = l => l.filter((_, i) => i % 3 === 0 || i === l.length - 1);
  const heli = (x, y, k, c = 'ink') => line([x - 34 * k, y], [x + 34 * k, y], c, 2.6) + line([x, y], [x, y + 8 * k], c, 2.4) + area([[x - 17 * k, y + 15 * k], [x - 12 * k, y + 8 * k], [x + 9 * k, y + 8 * k], [x + 13 * k, y + 12 * k], [x + 40 * k, y + 10 * k], [x + 40 * k, y + 13 * k], [x + 10 * k, y + 21 * k], [x - 12 * k, y + 21 * k]], c);

  /* ---------- the ship: center plane ---------- */
  function side({ x0, y0, k, X0 = -1.4, X1 = 6.9, Z1 = 2.4, c = 'a0', turb = true }) {
    const X = x => x0 + k * (x - X0), Z = z => y0 + k * (Z1 - z), box = [X0, X1, -0.75, Z1], q = n => (x, z) => S.center(c, n, x, z); let s = '';
    if (turb) { const G = S.grid(q('k'), box, 66, 25); [0.01, 0.02, 0.03, 0.04].forEach((l, i) => { s += tint(S.above(G, box, l, X, Z), 'accent', 14 + 13 * i); }); }
    const V = (x, z) => [S.center(c, 'u', x, z), S.center(c, 'w', x, z)], stop = (x, z) => x > X1 || x < X0 || z > Z1 || z < -0.74 || S.inside(x, z), U = S.grid((x, z) => -S.center(c, 'u', x, z), [0, 4.5, 0.02, 1.3], 60, 20); s += tint(S.above(U, [0, 4.5, 0.02, 1.3], 0, X, Z), 'exp', 26);
    [1.06, 1.2, 1.4, 1.65, 1.95, 2.25].forEach(z => { s += poly(cut(S.trace(V, X0 + 0.01, z, 0.04, 260, stop)).map(p => [X(p[0]), Z(p[1])]), 'body', 1.5); });
    [[0.9, 0.42], [0.75, 0.3], [1.0, 0.6]].forEach(([x, z]) => { s += poly(cut(S.trace(V, x, z, 0.03, 170, stop)).map(p => [X(p[0]), Z(p[1])]), 'exp', 1.6); });
    const b = Z(-0.75); s += area([[X(X0), Z(1)], [X(0), Z(1)], [X(0), Z(0)], [X(4.5), Z(0)], [X(4.5), b], [X(X0), b]], 'soft', 'ink', 2) + line([X(X0), b], [X(X1), b], 'exp', 2); return { s, X, Z };
  }
  add('deck', { w: 704, h: 262, label: 'Flow over the hangar and the flight deck of a ship in headwind, from our simulation. The air separates at the edge of the hangar roof. Behind the hangar lies a region with reversed flow that ends three hangar heights downstream. The turbulence is strongest at its rear end, close to the place where a helicopter lands.', draw() {
    const k = 82, { s, X, Z } = side({ x0: 12, y0: 6, k }); return s + arrow([20, 26], [96, 26], 'exp', 3) + text([104, 31], 'wind U', { c: 'exp', halo: true }) + heli(X(2.25), Z(1.25), 1) + line([X(-0.6), Z(0)], [X(-0.6), Z(1)], 'ink', 1.4) + text([X(-0.6) + 6, Z(0.45)], 'H', {}) + text([X(-1.25), Z(-0.45)], 'hangar', {}) + text([X(2.02), Z(-0.45)], 'flight deck', {}) + dot([X(S.C.a0.xr), Z(0)], 'comp', 5) + text([X(S.C.a0.xr) + 8, Z(-0.24)], 'reattachment', { c: 'comp' }) + text([X(4.9), Z(0.8)], 'orange: turbulence', { c: 'accent', halo: true }) + colorKey([X(-0.02), 236], ...shades('')) + text([X(-0.02), 218], 'turbulent energy / U²', { cls: 'axlab' }); } });

  /* ---------- laminar step ---------- */
  function stair(Re, { x0, y0, k, L = 13, ky = k }) {
    const X = x => x0 + k * (x + 1), Y = y => y0 + ky * (2 - y), box = [-1, L, 0, 2], G = S.grid((x, y) => (x < 0 && y < 1 ? NaN : S.psi(Re, x, y)), box, 10 * (L + 1), 20); let s = '';
    const B = S.grid((x, y) => -S.psi(Re, x, y), [0.02, S.reattach(Re), 0, 1], 60, 14); s += tint(S.above(B, [0.02, S.reattach(Re), 0, 1], 0.0005, X, Y), 'exp', 20);
    [0.02, 0.1, 0.3, 0.5, 0.7, 0.9, 0.98].forEach(l => S.contour(G, box, l).filter(q => q.length > 20).forEach(q => { s += poly(q.map(p => [X(p[0]), Y(p[1])]), 'body', 1.4); }));
    [-0.012, -0.035, -0.055].forEach(l => S.contour(G, box, l).filter(q => q.length > 8 && q.every(p => p[1] < 1.05)).forEach(q => { s += poly(q.map(p => [X(p[0]), Y(p[1])]), 'exp', 1.4); }));
    s += area([[X(-1), Y(1)], [X(0), Y(1)], [X(0), Y(0)], [X(L), Y(0)], [X(L), Y(0) + 8], [X(-1), Y(0) + 8]], 'soft', 'ink', 2) + line([X(-1), Y(2)], [X(L), Y(2)], 'ink', 2.4); return { s, X, Y };
  }
  add('step', { w: 704, h: 268, label: 'Streamlines of steady laminar flow over a step in a channel for two Reynolds numbers. The flow separates at the edge of the step. Below it air circulates slowly. At a Reynolds number of 100 the bubble is three step heights long, at 400 more than eight, and a second bubble appears on the upper wall.', draw() {
    let s = ''; [[100, 28], [400, 158]].forEach(([Re, y0]) => { const q = stair(Re, { x0: 12, y0, k: 48, ky: 42 }), r = S.reattach(Re); s += q.s + dot([q.X(r), q.Y(0)], 'comp', 5) + text([12, y0 - 9], 'Re = ' + Re, { cls: 'state' }) + text([q.X(r) - 8, y0 - 9], f(r, 1) + ' h', { c: 'comp', at: 'middle' }); }); return s + text([18, 104], 'h', {}); } });

  /* ---------- length of the bubble ---------- */
  const TURB = [['step, simulation (Le, Moin and Kim)', 5100, 6.28, 'ink'], ['step, experiment (Driver and Seegmiller)', 37500, 6.26, 'ink'], ['ship, our simulation', 1e4, S.C.a0.xr, 'accent'], ['ship at sea (Brownell and others)', 3e5, 1.75, 'stream']];
  add('length', { w: 704, h: 300, label: 'Length of the separation bubble over the Reynolds number with the step height. For the laminar step it grows steadily up to nine step heights. For the turbulent step it is about six at all Reynolds numbers. Behind the hangar of a ship it is only two to three.', draw() {
    const F = frame({ x0: 52, y0: 20, w: 636, h: 222, xmin: 1, xmax: 6, ymin: 0, ymax: 10, xt: [1, 2, 3, 4, 5, 6], yt: [0, 2, 4, 6, 8, 10], fx: v => ['', '10', '10²', '10³', '10⁴', '10⁵', '10⁶'][v], xlab: 'Reynolds number U h/ν (ship: U H/ν)', ylab: 'length / height', dx: 32 }), l = S.S.Re.map((R, i) => [log10(R / 2), S.S.xr[i]]); let s = F.svg + F.curve(l, 'exp', 3) + l.map(p => dot([F.X(p[0]), F.Y(p[1])], 'exp', 4)).join('') + text([F.X(1.25), F.Y(6.3)], 'laminar step,', { c: 'exp' }) + text([F.X(1.25), F.Y(5.6)], 'our solution', { c: 'exp' });
    TURB.forEach(([n, R, r, c], i) => { const p = [F.X(log10(R)), F.Y(r)]; if (i === 3) s += line([p[0], F.Y(1.5)], [p[0], F.Y(2)], c, 4); s += dot(p, c, 6); const a = [[-6, -14, 'middle'], [10, -8, 'start'], [-10, 20, 'middle'], [0, -18, 'middle']][i]; s += text([p[0] + a[0], p[1] + a[1]], ['step, DNS', 'step, experiment', 'ship deck, our simulation', 'ship at sea'][i], { c, at: a[2], halo: true }); }); return s; } });

  /* ---------- live step ---------- */
  const profile = (Re, x, n = 40) => range(0, n, 1).map(i => { const y = (x < 0 ? 1 : 0) + (x < 0 ? 1 : 2) * i / n; return [y, i === 0 || i === n ? 0 : S.vel(Re, x, y)[0]]; });
  add('learn', { w: 704, h: 352, label: 'Laminar flow over a step for a chosen Reynolds number: streamlines, the end of the bubble, and the velocity profile at a chosen place.',
    specs: [{ k: 'Re', label: 'Reynolds number', min: 25, max: 500, step: 5, v: 200, dec: 0 }, { k: 'x', label: 'Profile at x/h', min: 0.2, max: 12, step: 0.1, v: 2, dec: 1 }],
    draw(v) {
      const q = stair(v.Re, { x0: 12, y0: 24, k: 48, ky: 48 }), r = S.reattach(v.Re), P = profile(v.Re, v.x), F = frame({ x0: 60, y0: 176, w: 250, h: 128, xmin: -0.5, xmax: 1.5, ymin: 0, ymax: 2, xt: [-0.5, 0, 0.5, 1, 1.5], yt: [0, 1, 2], fx: a => f(a, 1), xlab: 'velocity u / U', ylab: 'y/h', dx: 30 }), low = min(...P.map(p => p[1])), wall = P[1][1] / P[1][0], i = v.Re < 500 ? 6 : 7, k = (v.Re - S.S.Re[i]) / 100, roof = v.Re < 400 ? null : i === 7 ? S.S.roof[7] : [0, 1].map(j => (1 - k) * S.S.roof[6][j] + k * S.S.roof[7][j]), over = !!roof && v.x > roof[0] && v.x < roof[1];
      return text([12, 14], 'Streamlines', { cls: 'state' }) + q.s + dot([q.X(r), q.Y(0)], 'comp', 5) + line([q.X(v.x), q.Y(0)], [q.X(v.x), q.Y(2)], 'accent', 2.4, '6 4') + F.svg + line([F.X(0), F.Y(0)], [F.X(0), F.Y(2)], 'mach', 1.4) + poly(P.map(p => [F.X(p[1]), F.Y(p[0])]), 'accent', 3) + rows(372, 196, 316, [['Length of the bubble', f(r, 2) + ' h', 'comp'], ['Fastest reversed flow here', low < -0.002 ? f(low, 2) + ' U' : over ? 'very weak' : 'none', 'exp'], ['Flow at the floor', wall < 0 ? 'to the left' : 'to the right'], ['Bubble, upper wall', roof ? `${f(roof[0], 1)} to ${f(roof[1], 1)} h` : 'no']], 30); } });

  /* ---------- seen from above ---------- */
  function top({ x0, y0, k, c = 'a0', n = 0, X0 = -1, X1 = 6.9, Y0 = 2, seeds, lv = [0.01, 0.02, 0.03, 0.04] }) {
    const X = x => x0 + k * (x - X0), Y = y => y0 + k * (Y0 - y), box = [X0, X1, -Y0, Y0], solid = (x, y) => n === 0 && x < 0 && abs(y) < 1.125; let s = ''; const G = S.grid((x, y) => S.plane(c, n, 'k', x, y), box, 63, 32); lv.forEach((l, i) => { s += tint(S.above(G, box, l, X, Y), 'accent', 14 + 13 * i); });
    if (n === 0) { const b = [0.02, 4.5, -1.2, 1.2]; s += tint(S.above(S.grid((x, y) => -S.plane(c, 0, 'u', x, y), b, 60, 32), b, 0, X, Y), 'exp', 26); }
    s += `<rect x="${X(X0)}" y="${Y(1.125)}" width="${k * (4.5 - X0)}" height="${2.25 * k}" style="fill:none;stroke:var(--ink)" stroke-width="1.8"/>`; const V = (x, y) => [S.plane(c, n, 'u', x, y), S.plane(c, n, 'v', x, y)], stop = (x, y) => x > X1 || x < X0 || abs(y) > Y0 || solid(x, y);
    seeds.forEach(([x, y, col, m = 400, h = 0.03]) => { s += poly(cut(S.trace(V, x, y, h, m, stop)).map(p => [X(p[0]), Y(p[1])]), col || 'body', 1.4); }); if (n === 0) s += area([[X(X0), Y(1.125)], [X(0), Y(1.125)], [X(0), Y(-1.125)], [X(X0), Y(-1.125)]], 'soft', 'ink', 2); return { s, X, Y };
  }
  add('top', { w: 704, h: 336, label: 'Mean flow at half the height of the hangar, seen from above. Air enters the region behind the hangar from both sides, turns toward the hangar door and forms two eddies. The turbulence is strongest where the two shear layers from the sides meet.', draw() {
    const e = []; [1.2, 1.35, 1.6, 1.9].forEach(y => e.push([-0.98, y], [-0.98, -y])); [1.13].forEach(y => e.push([0.05, y], [0.05, -y])); [[0.55, 0.72], [0.5, 0.55], [0.9, 0.85]].forEach(([x, y]) => e.push([x, y, 'exp', 130], [x, -y, 'exp', 130])); const q = top({ x0: 40, y0: 8, k: 79, seeds: e }); return q.s + text([q.X(-0.9), q.Y(-0.05)], 'hangar', {}) + text([q.X(3.45), q.Y(0.94)], 'flight deck', { halo: true }) + text([q.X(3.2), q.Y(-1.8)], 'orange: turbulence', { c: 'accent', halo: true }) + colorKey([q.X(5.05), 324], ...shades('turbulent energy / U²')) + text([q.X(0.08), q.Y(0) + 5], 'reversed flow', { c: 'exp', halo: true }); } });

  /* ---------- pressure on the deck ---------- */
  add('press', { w: 704, h: 206, label: 'Pressure coefficient along the center of the flight deck. It is minus 0.2 behind the hangar and rises to about zero where the flow reattaches.', draw() {
    const F = frame({ x0: 60, y0: 14, w: 628, h: 146, xmin: 0, xmax: 4.5, ymin: -0.3, ymax: 0.1, xt: [0, 1, 2, 3, 4], yt: [-0.3, -0.2, -0.1, 0, 0.1], fy: v => f(v, 1), xlab: 'distance from the hangar door x/H', ylab: 'Cp', dx: 38 }), l = S.C.a0.cp.map((c, i) => [0.1 + 0.2 * i, c]).filter(p => p[0] < 4.4), r = S.C.a0.xr; return F.svg + line([F.X(r), 14], [F.X(r), 160], 'comp', 1.6, '6 4') + text([F.X(r) - 8, 30], 'reattachment', { c: 'comp', at: 'end' }) + F.curve(l, 'accent', 3); } });

  /* ---------- what the pilot meets ---------- */
  add('cross', { w: 704, h: 346, label: 'Wind along the path of a helicopter that moves sideways from the open air to the landing spot, at 1.25 hangar heights above the deck. The headwind falls from 1.09 to 0.87 of the free wind, a downwash of 0.08 appears, and the fluctuations rise from nearly zero to 15 percent.', draw() {
    const y = range(-14, 0, 1).map(i => i / 4), g = i => y.map(q => [q, S.line('a0', 'across', i, q)]), o = { x0: 60, w: 628, xmin: -3.5, xmax: 0, xt: [-3, -2, -1, 0], dx: 40 }, A = frame({ ...o, y0: 28, h: 72, ymin: 0.8, ymax: 1.2, yt: [0.8, 1, 1.2], fx: () => '', fy: v => f(v, 1), ylab: 'u/U' }), B = frame({ ...o, y0: 130, h: 60, ymin: -0.15, ymax: 0.05, yt: [-0.1, 0], fx: () => '', fy: v => f(v, 1), ylab: 'w/U' }), C = frame({ ...o, y0: 220, h: 74, ymin: 0, ymax: 0.2, yt: [0, 0.1, 0.2], fy: v => f(v, 1), ylab: 'rms/U', xlab: 'distance from the center of the deck y/H' });
    const edge = F => `<rect x="${F.X(-1.125)}" y="${F.Y(F === A ? 1.2 : F === B ? 0.05 : 0.2)}" width="${F.X(0) - F.X(-1.125)}" height="${F === A ? 72 : F === B ? 60 : 74}" style="fill:var(--soft);stroke:none"/>`;
    return edge(A) + edge(B) + edge(C) + A.svg + B.svg + C.svg + text([60, 18], 'Headwind', { cls: 'state' }) + text([60, 121], 'Vertical wind', { cls: 'state' }) + text([60, 211], 'Fluctuations', { cls: 'state' }) + text([A.X(-0.56), 18], 'above the deck', { at: 'middle' }) + A.curve(g(0), 'exp', 3) + B.curve(g(2), 'comp', 3) + C.curve(g(3), 'exp', 2.6) + C.curve(g(5), 'comp', 2.6) + text([C.X(-0.7), C.Y(0.155)], 'along', { c: 'exp' }) + text([C.X(-0.42), C.Y(0.04)], 'vertical', { c: 'comp' }); } });

  /* ---------- frequencies ---------- */
  const SHIPS = { H: 6, U: 15 }, peak = (c, n) => { const l = S.C[c][n]; return (l.indexOf(max(...l)) + 1) * S.C[c].df; };
  // smoothed over a band that is wider at high frequencies
  const smooth = l => l.map((_, i) => { const r = i < 6 ? 0 : i < 14 ? 1 : i < 30 ? 2 : 4, a = l.slice(max(0, i - r), i + r + 1); return a.reduce((p, q) => p + q, 0) / a.length; });
  add('spectrum', { w: 704, h: 268, label: 'Which frequencies the turbulence above the landing spot contains, for the wind along the ship and the vertical wind. Both have a peak at a frequency of 0.22 times wind speed over hangar height. For a hangar of 6 meters and a wind of 15 meters per second this is 0.55 hertz, inside the band from 0.2 to 2 hertz in which pilots work hardest.', draw() {
    const c = S.C.a0, F = frame({ x0: 60, y0: 36, w: 628, h: 168, xmin: -1.4, xmax: 0.4, ymin: 0, ymax: 0.025, xt: [], yt: [0, 0.01, 0.02], fy: v => f(v, 2), ylab: 'f S(f) / U²', dx: 42 }), X = v => F.X(log10(v)); let s = ''; const lo = 0.2 * SHIPS.H / SHIPS.U, hi = 2 * SHIPS.H / SHIPS.U; s += `<rect x="${X(lo)}" y="36" width="${X(hi) - X(lo)}" height="168" style="fill:var(--soft);stroke:none"/>` + F.svg; [0.05, 0.1, 0.2, 0.5, 1, 2].forEach(v => { s += line([X(v), 36], [X(v), 204], 'line', 1) + text([X(v), 221], v, { cls: 'tick', at: 'middle' }) + text([X(v), 24], f(v * SHIPS.U / SHIPS.H, v < 0.1 ? 2 : 1), { cls: 'tick', at: 'middle' }); });
    ['fu', 'fw'].forEach((n, i) => { s += F.curve(smooth(c[n]).map((q, j) => [log10((j + 1) * c.df), q]).filter(p => p[0] > -1.4 && p[0] < 0.4), i ? 'comp' : 'exp', 3); });
    return s + text([374, 240], 'f H/U', { cls: 'axlab', at: 'middle' }) + text([60, 12], 'Frequency in Hz for H = 6 m and U = 15 m/s', { cls: 'axlab' }) + text([X(0.29), F.Y(0.0205)], 'wind along the ship', { c: 'exp' }) + text([X(0.105), F.Y(0.0085)], 'vertical', { c: 'comp', at: 'end' }) + text([X(0.45), F.Y(0.0145)], 'band of the pilot’s work', {}); } });

  /* ---------- the wake leans ---------- */
  add('lean', { w: 704, h: 226, label: 'Difference between the wind on the starboard and the port side behind the hangar over 130 time units. It stays on one side for twenty to thirty time units and then changes to the other side.', draw() {
    const l = S.C.a0.sway, F = frame({ x0: 60, y0: 16, w: 628, h: 154, xmin: 0, xmax: 130, ymin: -0.15, ymax: 0.15, xt: [0, 25, 50, 75, 100, 125], yt: [-0.1, 0, 0.1], fy: v => f(v, 1), xlab: 'time t U/H', ylab: 'Δu/U', dx: 40 }); return F.svg + F.curve(l.map((v, i) => [5 * S.DT * (i + 0.5), v]), 'accent', 2.6) + text([F.X(2), F.Y(0.12)], 'faster on the starboard side', {}) + text([F.X(2), F.Y(-0.135)], 'faster on the port side', {}); } });

  FIG.dr = { side, stair, top, tint, heli, peak, smooth, SHIPS, TURB, profile };
})();
