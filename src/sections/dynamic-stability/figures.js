/* Figures of the section on dynamic stability. Uses fig.js (FIG) and entry.js (ENTRY).
   MODEL is the ballistic range model of Schoenenberger and Queen (2008), PROBE a capsule of our own with typical values. */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sin, cos, tan, sqrt, abs, exp, log, min, max, atan2 } = Math, { rad, outline, ride, perD, critical, PLANET, density } = ENTRY;
  const MODEL = { m: 0.584, I: 1.55e-4, d: 0.07, S: 0.00385, rho: 1.2, V: 858, Cma: -0.09, CA: 1.58, CLa: -1.58 }, PROBE = { m: 50, I: 2.4, d: 0.9, S: PI * 0.81 / 4, Cma: -0.1, CA: 1.5, CLa: -1.5 };
  const place = (k, at, p, a) => ([x, z]) => { const u = x - p[0], w = z - p[1]; return [at[0] + k * (u * cos(a) + w * sin(a)), at[1] - k * (w * cos(a) - u * sin(a))]; }, shell = outline(70 * rad, 0.5, { a: 40 * rad, r: 0.2 }), both = [...shell.map(([x, r]) => [x, r]).reverse(), ...shell.map(([x, r]) => [x, -r])];
  const arc = (c, r, a, b) => range(0, 16, 1).map(i => { const q = a + (b - a) * i / 16; return [c[0] + r * cos(q), c[1] - r * sin(q)]; }), limit = (b, C0, a0, Cc = critical(b).flight) => (C0 > 0 ? 2 * a0 * sqrt(max(0, 1 - Cc / C0)) : 0);
  // exponent of the speed ratio at constant density, and the ratio K of the entry envelope
  const K = (b, C) => 1 - b.CLa / b.CA + b.m * b.d * b.d * C / (2 * b.I * b.CA);

  /* ---------- a model in free flight ---------- */
  add('swing', { w: 704, h: 330, label: 'The angle of attack of a small capsule model in free flight against the distance flown. The swing grows or decays with the damping coefficient. A dashed line shows its amplitude.',
    specs: [{ k: 'C', label: 'Damping coefficient C', unit: '', min: -0.9, max: 0.4, step: 0.05, v: 0, dec: 2 }, { k: 'a', label: 'Angle at the start', unit: '°', min: 1, max: 15, step: 1, v: 8, dec: 0 }],
    draw(S) {
      const b = { ...MODEL, C: S.C }, p = perD(b), g = p.g(S.C), L = 150, l = ride(b, S.a * rad, L / b.d, { n: 900 }), G = frame({ x0: 54, y0: 14, w: 430, h: 262, xmin: 0, xmax: L, ymin: -30, ymax: 30, xt: range(0, L, 25), yt: range(-30, 30, 10), xlab: 'distance flown, m', ylab: 'angle of attack α, degrees', zero: true }), e = range(0, L, 5).map(x => [x, S.a * exp(g * x / b.d)]), per = exp(g * 2 * PI / p.w), G100 = exp(g * 100 / b.d);
      return G.svg + G.curve(e, 'mach', 1.8, '6 5') + G.curve(e.map(([x, y]) => [x, -y]), 'mach', 1.8, '6 5') + G.curve(l.map(q => [q[0] * b.d, q[1] / rad]), 'accent', 2.8) + rows(510, 60, 180, [['After 100 m', '× ' + f(G100, 2), g > 0 ? 'comp' : 'exp'], ['Per full swing', (per > 1 ? '+' : '') + f(100 * (per - 1), 1) + '%'], ['Length of a swing', f(2 * PI / p.w * b.d, 1) + ' m'], ['Speed at 100 m', f(b.V * exp(-p.k * b.CA * 100 / b.d), 0) + ' m/s'], ['Dynamically', abs(g) < 1e-6 ? 'neutral' : g > 0 ? 'unstable' : 'stable', 'accent']], 38); } });

  /* ---------- a capsule on an axle ---------- */
  add('axle', { w: 340, h: 210, label: 'A capsule held at its center of gravity by an axle across the stream. It can only turn. The moment of the pressure acts against the angle, and the damping moment along or against the rate of turning.', draw() {
    const a = 14 * rad, O = [190, 104], put = place(150, O, [0.28, 0], a), N = 14 * rad; let s = [44, 84, 124, 164].map(y => arrow([10, y], [58, y], 'stream', 2.2)).join('') + line([84, 104], [330, 104], 'mach', 1.2, '6 5') + line(put([-0.62, 0]), put([0.75, 0]), 'mach', 1.2, '8 4 2 4') + area(both.map(put), 'soft', 'body', 2.4) + `<circle cx="${O[0]}" cy="${O[1]}" r="9" style="fill:var(--paper);stroke:var(--ink)" stroke-width="2"/>` + dot(O, 'ink', 3.5);
    const q = arc(O, 92, PI, PI - N); s += poly(q, 'accent', 1.8) + text([88, 92], 'α', { c: 'accent', at: 'end' }); const m = arc(O, 66, 0.55, -0.55); return s + poly(m.slice(2), 'comp', 2.4) + arrow(m[4], m[0], 'comp', 2.4, 13) + text([266, 82], 'moment', { cls: 'axlab', c: 'comp' }) + text([190, 200], 'only α can change', { cls: 'axlab', at: 'middle' }); } });

  /* ---------- the path swings too ---------- */
  add('heave', { w: 340, h: 210, label: 'A capsule that flies to the left. Its velocity points up by the angle gamma, its axis by the angle theta. The angle of attack is the difference of the two. The lift points down, turns the velocity down and so makes the angle of attack larger.', draw() {
    const th = 30 * rad, ga = 9 * rad, O = [214, 116], put = place(140, O, [0.28, 0], th), V = [O[0] - 176 * cos(ga), O[1] - 176 * sin(ga)]; let s = line([20, O[1]], [326, O[1]], 'mach', 1.2, '6 5') + line(put([-1.05, 0]), put([0.7, 0]), 'mach', 1.2, '8 4 2 4') + area(both.map(put), 'soft', 'body', 2.4) + arrow(O, V, 'stream', 2.8) + text([V[0] + 2, V[1] - 9], 'V', { c: 'stream' }) + arrow(O, [O[0], O[1] + 74], 'exp', 3) + text([O[0] + 9, O[1] + 74], 'lift', { c: 'exp' }) + dot(O, 'ink', 4.5);
    return s + poly(arc(O, 150, PI, PI - ga), 'stream', 1.6) + text([56, 110], 'γ', { c: 'stream', at: 'end' }) + poly(arc(O, 122, PI - ga, PI - th), 'accent', 2) + text([86, 74], 'α', { c: 'accent', at: 'end' }) + text([112, 28], 'axis, θ', { cls: 'axlab', at: 'middle' }); } });

  /* ---------- one capsule, three experiments ---------- */
  add('three', { w: 704, h: 330, label: 'Growth of the amplitude over the distance flown for the same capsule in three experiments: held at its center of gravity, free to move across the stream, and in free flight, where it also slows down. In free flight the amplitude grows most.',
    specs: [{ k: 'C', label: 'Damping coefficient C', unit: '', min: -0.6, max: 0.3, step: 0.01, v: -0.17, dec: 2 }],
    draw(S) {
      const p = perD(MODEL), l = [['Held at the center of gravity', p.gT(S.C), 'mach', 0], ['Free across the stream', p.gH(S.C), 'exp', critical(MODEL).heave], ['Free flight, slowing down', p.g(S.C), 'accent', critical(MODEL).flight]], G = frame({ x0: 54, y0: 14, w: 370, h: 262, xmin: 0, xmax: 2000, ymin: 0, ymax: 3, xt: range(0, 2000, 500), yt: [0, 1, 2, 3], xlab: 'distance flown, diameters', ylab: 'amplitude, relative' });
      let s = G.svg + line([G.X(0), G.Y(1)], [G.X(2000), G.Y(1)], 'mach', 1.2) + l.map(([, g, c]) => G.curve(range(0, 2000, 50).map(x => [x, exp(g * x)]), c, 3)).join(''); l.forEach(([t, g, c, cr], i) => { const y = 46 + 84 * i, q = exp(2000 * g); s += line([450, y - 5], [474, y - 5], c, 3) + text([482, y], t, { cls: 'axlab', c }) + rows(482, y + 24, 208, [['after 2000 d', '× ' + f(q, 2)], ['neutral at C =', f(cr, 3)]], 24); }); return s; } });

  /* ---------- the gain between two speeds ---------- */
  add('power', { w: 340, h: 230, label: 'Growth of the amplitude against the ratio of the speeds, for three damping coefficients. With C equal to zero the amplitude is proportional to the speed ratio.', draw() {
    const G = frame({ x0: 44, y0: 12, w: 282, h: 172, xmin: 1, xmax: 4, ymin: 0, ymax: 6, xt: [1, 2, 3, 4], yt: [0, 2, 4, 6], xlab: 'speed at the start / speed now', ylab: 'amplitude, relative', dx: 30 }), c = (C, k) => G.curve(range(1, 4, 0.05).map(r => [r, r ** (K(PROBE, C) / 2)]), k, 2.8); return G.svg + c(-0.3, 'exp') + c(0, 'mach') + c(0.2, 'comp') + text([G.X(2.2), G.Y(5.1)], 'C = 0.2', { c: 'comp', at: 'end', halo: true }) + text([G.X(3.4), G.Y(2.7)], 'C = 0', { c: 'mach', halo: true }) + text([G.X(3.9), G.Y(1.55)], 'C = −0.3', { c: 'exp', at: 'end', halo: true }); } });

  /* ---------- limit cycle ---------- */
  const curved = (C0, a0) => a => C0 * (1 - (a / a0) ** 2);
  add('limit', { w: 704, h: 340, label: 'Two flights with a damping coefficient that depends on the angle. The one that begins with a small angle grows, the one that begins with a large angle decays, and both end with the same amplitude, the limit cycle.',
    specs: [{ k: 'C', label: 'Coefficient at small angles C₀', unit: '', min: 0.1, max: 1, step: 0.05, v: 0.6, dec: 2 }, { k: 'a', label: 'Angle α₀ where C changes its sign', unit: '°', min: 3, max: 12, step: 0.5, v: 8, dec: 1 }],
    draw(S) {
      const b = { ...MODEL, C: curved(S.C, S.a * rad) }, L = 7000, G = frame({ x0: 54, y0: 14, w: 430, h: 270, xmin: 0, xmax: L, ymin: -45, ymax: 45, xt: range(0, L, 1000), yt: range(-45, 45, 15), xlab: 'distance flown, diameters', ylab: 'angle of attack α, degrees', zero: true }), go = a => ride(b, a * rad, L, { n: 1400 }).map(q => [q[0], q[1] / rad]), A = limit(MODEL, S.C, S.a); let s = G.svg + G.curve(go(40), 'exp', 1.8) + G.curve(go(2), 'accent', 2.4); [A, -A].forEach(y => { if (abs(y) < 45) s += line([G.X(0), G.Y(y)], [G.X(L), G.Y(y)], 'ink', 1.6, '7 5'); });
      return s + rows(510, 60, 180, [['Start at 2°', 'grows', 'accent'], ['Start at 40°', A < 40 ? 'decays' : 'grows', 'exp'], ['Limit in free flight', f(A, 1) + '°'], ['Limit on an axle', f(2 * S.a, 1) + '°'], ['Neutral C', f(critical(MODEL).flight, 2)]], 38); } });

  /* ---------- graduate: through the atmosphere ---------- */
  const E = PLANET.Earth, H = E.H;
  const envelope = (b, C, sg, r1) => { const rs = b.m / (b.CA * b.S) * sg / H, k = K(b, C); return { rs, k, at: r => (r1 / r) ** 0.25 * exp(k * (r - r1) / (4 * rs)) }; };
  // the full equation along a straight path, per diameter, with the density as it grows
  function descend(b, C, sg, h1, h2, n) {
    const r1 = density(E, h1), L = (h1 - h2) / (b.d * sg), h = L / n, k = b.S * b.d / (2 * b.m), kI = b.S * b.d ** 3 / (2 * b.I), rh = s => r1 * exp(s * b.d * sg / H), F = (s, a, w) => { const r = rh(s); return r * ((k * (b.CA - b.CLa) + kI * C / 2) * w + kI * b.Cma * a); }; let a = 1, w = 0; const out = [[h1, 1]];
    for (let i = 0; i < n; i++) { const s = i * h, k1 = F(s, a, w), w2 = w + h / 2 * k1, k2 = F(s + h / 2, a + h / 2 * w, w2), w3 = w + h / 2 * k2, k3 = F(s + h / 2, a + h / 2 * w2, w3), w4 = w + h * k3, k4 = F(s + h, a + h * w3, w4); a += h / 6 * (w + 2 * w2 + 2 * w3 + w4); w += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); out.push([h1 - (i + 1) * h * b.d * sg, a]); } return out;
  }
  add('entry', { w: 704, h: 340, label: 'Swing of a capsule along a straight entry path against altitude. While the density rises the amplitude falls. Near the altitude of the largest deceleration it reaches a minimum and grows again.',
    specs: [{ k: 'C', label: 'Damping coefficient C', unit: '', min: -0.3, max: 0.2, step: 0.01, v: 0, dec: 2 }, { k: 'g', label: 'Entry angle', unit: '°', min: 8, max: 45, step: 1, v: 20, dec: 0 }],
    draw(S) {
      const sg = sin(S.g * rad), h1 = 90, h2 = 38, r1 = density(E, h1 * 1e3), e = envelope(PROBE, S.C, sg, r1), G = frame({ x0: 54, y0: 14, w: 430, h: 270, xmin: -h1, xmax: -h2, ymin: -1.2, ymax: 1.2, xt: range(-90, -40, 10), fx: v => -v, yt: [-1, -0.5, 0, 0.5, 1], xlab: 'altitude, km', ylab: 'angle, relative to 90 km', zero: true }), n = 3200, l = descend(PROBE, S.C, sg, h1 * 1e3, h2 * 1e3, n), env = range(h2, h1, 1).map(h => [-h, e.at(density(E, h * 1e3))]), hs = H / 1e3 * log(E.rho0 / e.rs), hm = e.k > 0 ? hs + H / 1e3 * log(e.k) : null;
      let s = G.svg + G.curve(l.map(q => [-q[0] / 1e3, q[1]]), 'accent', 1.8) + G.curve(env, 'ink', 2, '7 5') + G.curve(env.map(([x, y]) => [x, -y]), 'ink', 2, '7 5'); if (hs > h2) s += line([G.X(-hs), G.Y(-1.2)], [G.X(-hs), G.Y(1.2)], 'mach', 1.6, '4 4') + text([G.X(-hs) - 8, G.Y(-1.08)], 'largest deceleration', { cls: 'axlab', c: 'mach', at: 'end', halo: true });
      return s + rows(510, 60, 180, [['K', f(e.k, 2)], ['Smallest swing at', hm == null ? 'none' : f(hm, 1) + ' km', 'accent'], ['Amplitude there', hm == null ? '—' : f(e.at(e.rs / e.k), 3)], ['At 38 km', f(e.at(density(E, h2 * 1e3)), 2)], ['Largest drag at', f(hs, 1) + ' km']], 38); } });

  /* ---------- graduate: a moment that comes late ---------- */
  add('lag', { w: 340, h: 230, label: 'Moment of the back of the capsule against the angle of attack during one swing. Without a delay it is a straight line. With a delay it is a loop that is run through clockwise, and its area is the energy given to the swing.', draw() {
    const G = frame({ x0: 40, y0: 12, w: 286, h: 178, xmin: -1.25, xmax: 1.25, ymin: -1.25, ymax: 1.25, xt: [-1, 0, 1], yt: [-1, 0, 1], fx: v => (v ? f(v, 0) : 0) + (v ? ' A' : ''), xlab: 'angle of attack α', ylab: 'moment of the back, relative', dx: 28, zero: true }), ph = 28 * rad, p = q => [cos(q), -cos(q - ph)], P = q => { const [x, y] = p(q); return [G.X(x), G.Y(y)]; }; let s = G.svg + line([G.X(0), G.Y(-1.25)], [G.X(0), G.Y(1.25)], 'mach', 1.2) + area(range(0, 72, 1).map(i => P(i * 5 * rad)), 'soft', 'comp', 2.4) + line([G.X(-1), G.Y(1)], [G.X(1), G.Y(-1)], 'mach', 1.8, '6 5'); [100, 280].forEach(d => { s += arrow(P((d - 8) * rad), P((d + 8) * rad), 'comp', 2.4, 13); });
    return s + text([G.X(0.42), G.Y(0.62)], 'with delay', { c: 'comp', cls: 'axlab', halo: true }) + text([G.X(-1.15), G.Y(-0.75)], 'without', { c: 'mach', cls: 'axlab', halo: true }); } });

  FIG.dyn = { MODEL, PROBE, K, limit, curved, envelope, descend };
})();
