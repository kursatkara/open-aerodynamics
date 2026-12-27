/* Figures of the section on normal shock waves. Uses fig.js (FIG) and gas.js (GAS). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add, DASHED } = FIG, { PI, sqrt, abs, min, max, log, exp } = Math, mid = { at: 'middle' }, G = 1.4;
  const key = (x, y, c, t, dash = '') => line([x, y - 4], [x + 24, y - 4], c, 2.4, dash) + text([x + 30, y], t, { cls: 'axlab', halo: true });
  const NS = M => GAS.nsFromMn(M, G), root = (h, a, b) => { const s = h(a) > 0; for (let i = 0; i < 70; i++) { const c = (a + b) / 2; if ((h(c) > 0) === s) a = c; else b = c; } return (a + b) / 2; };

  /* ---------- the shock at rest ---------- */
  add('shock', { w: 704, h: 172, label: 'A normal shock at rest. The flow ahead of it is supersonic. Behind it the flow is subsonic, with higher pressure, density and temperature, lower total pressure, and the same total temperature.', draw() {
    let s = area([[40, 12], [352, 12], [352, 126], [40, 126]], 'soft') + line([40, 12], [664, 12], 'body', 2) + line([40, 126], [664, 126], 'body', 2) + line([352, 5], [352, 133], 'comp', 5);
    for (const y of [36, 69, 102]) s += arrow([64, y], [174, y], 'stream', 2.6) + arrow([386, y], [432, y], 'stream', 2.6);
    s += text([256, 50], 'M₁ > 1', mid) + text([256, 74], 'p₁, ρ₁, T₁, u₁', mid) + text([256, 98], 'p₀,₁  T₀', mid) + text([550, 38], 'M₂ < 1', mid) + text([550, 62], 'p, ρ, T higher; u lower', { at: 'middle', c: 'comp' }) + text([550, 86], 'p₀ lower, s higher', { at: 'middle', c: 'comp' }) + text([550, 110], 'T₀ the same', mid);
    return s + text([352, 160], 'thinner than 0.001 mm at sea level', { at: 'middle', c: 'comp' }) + text([130, 160], 'ahead of the shock: 1', mid) + text([574, 160], 'behind the shock: 2', mid); } });

  /* ---------- a compression wave steepens ---------- */
  // simple wave to the right: a point with the speed u moves at a1 + (g+1)/2 u
  add('steep', { w: 704, h: 216, label: 'A smooth compression wave at three times. Its crest travels faster than its foot, so the front becomes steeper until it is vertical. From then on it is a shock. The back of the wave becomes flatter.', draw() {
    const P = q => [30 + 650 * q[0], 172 - 124 * q[1]], h = x => (abs(x) < 1 ? 0.5 * (1 + Math.cos(PI * x)) : 0); let s = line([24, 172], [690, 172], 'mach', 1.4) + arrow([600, 206], [672, 206], 'stream', 2.2) + text([590, 211], 'direction of travel', { cls: 'axlab', at: 'end' });
    [[0.1, 0, 'a smooth wave'], [0.42, 0.058, 'the crest gains on the foot'], [0.76, 0, 'a shock']].forEach(([c, k, t], i) => {
      let pts = range(-1, 1, 0.02).map(x => [c + 0.09 * x + k * h(x), h(x)]);
      if (i === 2) pts = [...range(-1, 0.6, 0.05).map(x => [c - 0.09 + 0.12 * (x + 1), 0.86 * h((x - 0.6) / 1.6)]), [c + 0.102, 0]];
      s += poly(pts.map(P), i === 2 ? 'comp' : 'accent', 3) + text([P([c, 0])[0], 194], t, mid); });
    const q = P([0.42 + 0.058, 1]); s += arrow([q[0] + 6, q[1]], [q[0] + 58, q[1]], 'accent', 2.4) + text([q[0] + 66, q[1] + 5], 'hotter, and already moving', { cls: 'axlab' }); return s + text([30, 30], 'pressure', { cls: 'axlab' }); } });

  /* ---------- the ratios across the shock ---------- */
  add('ratios', { w: 704, h: 400, label: 'Ratios across a normal shock against the Mach number ahead of it. The pressure ratio grows with the square of the Mach number, the density ratio approaches 6, and the total pressure ratio and the Mach number behind the shock fall. A table gives the values.',
    specs: [{ k: 'M', label: 'Mach number ahead, M₁', unit: '', min: 1, max: 5, step: 0.05, v: 2.4, dec: 2 }],
    draw(S) {
      const M = S.M, n = NS(M), m = range(1, 5, 0.05), P = frame({ x0: 50, y0: 30, w: 200, h: 316, xmin: 1, xmax: 5, ymin: 0, ymax: 12, xt: range(1, 5, 1), yt: range(0, 12, 2), xlab: 'M₁', ylab: 'behind / ahead', dx: 30 }), Q = frame({ x0: 304, y0: 30, w: 160, h: 316, xmin: 1, xmax: 5, ymin: 0, ymax: 1, xt: range(1, 5, 1), yt: range(0, 1, 0.2), fy: v => f(v, 1), xlab: 'M₁', dx: 30 });
      let s = text([50, 18], `M₁ = ${f(M, 2)}`, { cls: 'state' }) + P.svg + line([P.X(1), P.Y(6)], [P.X(5), P.Y(6)], 'stream', 1.2, '3 4'); [['p21', 'comp', 'p₂/p₁'], ['r21', 'stream', 'ρ₂/ρ₁'], ['T21', 'accent', 'T₂/T₁']].forEach(([k, c, t], i) => { s += P.curve(m.map(x => [x, NS(x)[k]]), c, 2.6, c === 'comp' ? DASHED : '') + (n[k] <= 12 ? dot([P.X(M), P.Y(n[k])], c, 5) : '') + key(62, 52 + 20 * i, c, t, c === 'comp' ? DASHED : ''); });
      s += Q.svg; [['p0r', 'exp', 'p₀,₂/p₀,₁'], ['Mn2', 'ink', 'M₂']].forEach(([k, c, t], i) => { s += Q.curve(m.map(x => [x, NS(x)[k]]), c, 2.6) + dot([Q.X(M), Q.Y(n[k])], c, 5) + key(366, 52 + 20 * i, c, t); });
      return s + rows(498, 60, 192, [['p₂/p₁', f(n.p21, 3), 'comp'], ['ρ₂/ρ₁ = u₁/u₂', f(n.r21, 3), 'stream'], ['T₂/T₁', f(n.T21, 3), 'accent'], ['M₂', f(n.Mn2, 4)], ['p₀,₂/p₀,₁', f(n.p0r, 4), 'exp'], ['Total pressure lost', f(100 * (1 - n.p0r), 1) + '%'], ['(s₂ − s₁)/R', f(-log(n.p0r), 3)]], 38); } });

  /* ---------- Hugoniot curve and isentrope ---------- */
  add('hugoniot', { w: 340, h: 272, label: 'Pressure ratio against specific volume ratio for a shock (the Hugoniot curve) and for an isentropic compression. Both begin at 1 with the same slope and curvature. At the same volume the shock needs more pressure, and its volume never falls below one sixth.', draw() {
    const P = frame({ x0: 44, y0: 12, w: 284, h: 214, xmin: 0, xmax: 1, ymin: 1, ymax: 20, xt: range(0, 1, 0.25), yt: [1, 5, 10, 15, 20], fx: v => f(v, 2), xlab: 'v₂/v₁ = ρ₁/ρ₂', ylab: 'p₂/p₁', dx: 28 }), H = r => (6 + r) / (1 + 6 * r), r = range(0, 80, 1).map(i => 20 ** (i / 80));
    return P.svg + line([P.X(1 / 6), P.Y(1)], [P.X(1 / 6), P.Y(20)], 'mach', 1.4, '5 4') + P.curve(r.map(q => [q ** (-1 / 1.4), q]), 'exp', 2.4, '7 5') + P.curve(r.map(q => [H(q), q]), 'comp', 2.8) + key(178, 40, 'comp', 'shock') + key(178, 60, 'exp', 'isentropic', '7 5') + text([P.X(1 / 6) + 34, P.Y(12.5)], 'limit 1/6', { cls: 'axlab', halo: true }) + dot([P.X(1), P.Y(1)], 'ink', 5); } });

  /* ---------- the Pitot tube ---------- */
  add('pitot', { w: 704, h: 262, label: 'A Pitot tube in a supersonic stream with a curved shock ahead of it, normal on the axis. Beside it, the pressure at the tube divided by the static pressure ahead, against the Mach number, lower than the total pressure of the stream above Mach 1.', draw() {
    const y = 122; let s = poly(range(-1, 1, 0.05).map(t => [118 + 96 * t * t, y + 104 * t]), 'comp', 3.4) + area([[160, y - 15], [330, y - 15], [330, y + 15], [160, y + 15], [160, y + 7], [174, y + 4], [330, y + 4], [330, y - 4], [174, y - 4], [160, y - 7]], 'soft', 'body', 2) + arrow([14, y], [110, y], 'stream', 2.6) + arrow([124, y], [150, y], 'stream', 2.2);
    s += text([22, y - 14], 'M₁ > 1, p₁') + text([222, 34], 'bow shock', { c: 'comp', halo: true }) + text([340, y + 5], 'p₀,₂', { c: 'accent' }) + text([14, 250], 'On the axis the shock is normal. Behind it the air comes to rest without losses.', { cls: 'axlab' });
    const P = frame({ x0: 446, y0: 12, w: 240, h: 182, xmin: 0, xmax: 3, ymin: 0, ymax: 20, xt: range(0, 3, 1), yt: range(0, 20, 5), xlab: 'M₁', ylab: 'ratio to p₁', dx: 30 }), m = range(0, 3, 0.05); return s + P.svg + line([P.X(1), P.Y(0)], [P.X(1), P.Y(20)], 'mach', 1.2, '3 4') + P.curve(m.map(x => [x, GAS.p0p(x, G)]), 'exp', 2.2, '7 5') + P.curve(m.map(x => [x, GAS.pitot(x, G)]), 'accent', 2.8) + key(456, 34, 'exp', 'p₀,₁/p₁', '7 5') + key(456, 54, 'accent', 'Pitot tube'); } });

  /* ---------- shock at rest and moving shock ---------- */
  add('moving', { w: 704, h: 208, label: 'The same shock seen in two ways. Left: at rest, with air entering at the speed W and leaving at W minus the piston speed. Right: running into air at rest at the speed W, with the air behind it following at the piston speed.', draw() {
    const part = (x, t) => area([[x, 34], [x + 150, 34], [x + 150, 130], [x, 130]], 'soft') + line([x, 34], [x + 312, 34], 'body', 2) + line([x, 130], [x + 312, 130], 'body', 2) + line([x + 150, 28], [x + 150, 136], 'comp', 4) + text([x + 156, 162], t, mid); let s = part(16, 'moving with the shock') + part(376, 'standing in the laboratory');
    s += arrow([146, 66], [66, 66], 'stream', 2.6) + text([24, 100], 'u₂ = W − uₚ') + arrow([318, 66], [196, 66], 'stream', 2.6) + text([210, 100], 'u₁ = W');
    s += arrow([404, 66], [464, 66], 'stream', 2.6) + text([394, 100], 'air follows at uₚ') + arrow([530, 56], [606, 56], 'comp', 3) + text([614, 61], 'W', { c: 'comp' }) + text([552, 100], 'air at rest') + text([360, 196], 'pressure, density and temperature are the same in both; total values are not', { cls: 'axlab', at: 'middle' }); return s; } });

  /* ---------- the shock tube ---------- */
  const tube = (p41, T41) => { const a4 = sqrt(T41), up = r => (r - 1) / 1.4 / sqrt((2.4 / 2.8) * (r - 1) + 1), F = r => { const b = 1 - 0.2 * up(r) / a4; return b <= 0 ? 1e30 : r * b ** -7; }, r = root(x => F(x) - p41, 1, 400), W = sqrt(1 + 6 / 7 * (r - 1)), u = up(r), a3 = a4 - 0.2 * u, r2 = NS(W).r21, T2 = NS(W).T21, r5 = (8 * r - 1) / (r + 6); return { r, W, u, a3, a4, T2, r2, r5, T3: a3 * a3, M2: u / sqrt(T2) }; };
  add('tube', { w: 704, h: 398, label: 'Diagram of position and time for a shock tube after the diaphragm has burst: an expansion fan runs into the high-pressure gas on the left, a contact surface and a shock run to the right. Below it the pressure along the tube at the marked time, and a table with the shock Mach number and the pressures.',
    specs: [{ k: 'p', label: 'Pressure ratio p₄/p₁', unit: '', min: 2, max: 100, step: 1, v: 10, dec: 0 }, { k: 'T', label: 'Temperature ratio T₄/T₁', unit: '', min: 1, max: 6, step: 0.1, v: 1, dec: 1 }],
    draw(S) {
      const q = tube(S.p, S.T), X = x => 228 + 190 * x / 2.6 / max(1, q.a4 / 1.35, q.W / 2.4), x0 = 24, x1 = 460, Y = t => 214 - 180 * t, tm = min(0.62, 0.92 * (x1 - X(0)) / (X(2.35 * q.W) - X(0))); let s = text([24, 18], `p₄/p₁ = ${f(S.p, 0)},  T₄/T₁ = ${f(S.T, 1)}`, { cls: 'state' }) + line([x0, 214], [x1, 214], 'body', 2) + line([X(0), 214], [X(0), 222], 'ink', 3) + arrow([x0, 214], [x0, 30], 'mach', 1.4) + text([x0 + 8, 40], 'time', { cls: 'axlab', halo: true });
      const ray = (v, c, w, d) => { const t = min(1, (v > 0 ? x1 - X(0) : X(0) - x0) / abs(X(v) - X(0) || 1e-9)); return line([X(0), Y(0)], [X(v * t), Y(t)], c, w, d); };
      const L = 2.35, head = -q.a4, tail = q.u - q.a3; for (let i = 0; i <= 5; i++) s += ray(L * (head + (tail - head) * i / 5), 'exp', i % 5 ? 1.2 : 2.2); s += ray(L * q.u, 'mach', 2.2, '6 5') + ray(L * q.W, 'comp', 3) + line([x0, Y(tm)], [x1, Y(tm)], 'accent', 1.2, '3 4');
      const lab = (v, t, c, d) => { const x = X(L * v * tm); return text([min(x1 - 6, max(x0 + 4, x + d)), Y(tm) - 7], t, { cls: 'axlab', c, at: d < 0 ? 'end' : 'start', halo: true }); }; s += lab(head, 'expansion', 'exp', -6) + lab(q.u, 'contact', '', X(L * q.W * tm) - X(L * q.u * tm) > 52 ? 5 : -5) + lab(q.W, 'shock', 'comp', 7);
      const P = p => 368 - 104 * p / S.p, fan = range(0, 12, 1).map(i => { const c = head + (tail - head) * i / 12, a = (2 * q.a4 - 0.4 * c) / 2.4; return [X(L * c * tm), P(S.p * (a / q.a4) ** 7)]; });
      s += line([x0, 368], [x1, 368], 'body', 1.6) + poly([[x0, P(S.p)], ...fan.map(z => [max(x0, z[0]), z[1]]), [X(L * q.W * tm), P(q.r)], [X(L * q.W * tm), P(1)], [x1, P(1)]], 'accent', 2.8) + text([x0 + 4, 258], 'p₄', { cls: 'axlab' }) + text([x1 - 4, 362 - 104 / S.p], 'p₁', { cls: 'axlab', at: 'end' }) + text([(x0 + x1) / 2, 392], 'pressure along the tube at the marked time', { cls: 'axlab', at: 'middle' });
      return s + rows(490, 58, 200, [['Shock Mach number', f(q.W, 3), 'comp'], ['p₂/p₁ behind the shock', f(q.r, 3), 'comp'], ['T₂/T₁', f(q.T2, 3)], ['T₃/T₁ behind the contact', f(q.T3, 3), 'exp'], ['Speed of the gas, uₚ/a₁', f(q.u, 3), 'accent'], ['Mach number, region 2', f(q.M2, 3)], ['p₅/p₁ after reflection', f(q.r * q.r5, 2), 'comp']], 40); } });

  /* ---------- inside the shock ---------- */
  // Becker's solution: x in units of (4/3) mu/(rho1 u1), from du/dx = K (u - u1)(u - u2)/u with u1 = 1
  const inside = M => { const u2 = 1 / NS(M).r21, K = 1.2 / 1.4, xi = u => (log(1 - u) - u2 * log(u - u2)) / (K * (1 - u2)), um = sqrt(u2), x0 = xi(um), l = []; for (let i = 1; i < 200; i++) { const z = 7 * (i / 100 - 1), u = u2 + (1 - u2) / (1 + exp(z)); l.push([xi(u) - x0, u]); } const slope = K * (1 - um) * (um - u2) / um; return { l, u2, d: (1 - u2) / slope, um }; };
  add('inside', { w: 704, h: 272, label: 'Velocity, temperature and entropy inside a normal shock from the Navier-Stokes equations. The velocity falls smoothly. The entropy has a maximum inside the shock and ends higher than it began. A second plot shows the thickness in mean free paths against the Mach number.',
    specs: [{ k: 'M', label: 'Mach number M₁', unit: '', min: 1.05, max: 3, step: 0.05, v: 1.5, dec: 2 }],
    draw(S) {
      const M = S.M, q = inside(M), T0 = 1 + 0.2 * M * M, T = u => T0 - 0.2 * M * M * u * u, sR = u => 2.5 * log(T(u)) + log(u), n = NS(M), P = frame({ x0: 50, y0: 30, w: 370, h: 188, xmin: -1, xmax: 1, ymin: 0, ymax: 1.2, xt: range(-1, 1, 0.5), yt: range(0, 1.2, 0.2), fx: v => f(v, 1), fy: v => f(v, 1), xlab: 'x/δ', ylab: 'share of the whole jump', dx: 34 });
      const c = h => q.l.map(([x, u]) => [x / q.d, h(u)]).filter(z => abs(z[0]) <= 1), dT = n.T21 - 1, sm = -log(n.p0r); let s = text([50, 18], `M₁ = ${f(M, 2)}`, { cls: 'state' }) + P.svg + P.curve(c(u => (u - q.u2) / (1 - q.u2)), 'accent', 2.8) + P.curve(c(u => (T(u) - 1) / dT), 'comp', 2.4, DASHED);
      const sc = c(u => sR(u)), top = max(...sc.map(z => z[1])); s += P.curve(sc.map(z => [z[0], z[1] / top]), 'stream', 2.2, '7 5') + key(314, 82, 'accent', 'velocity') + key(314, 99, 'comp', 'temperature', DASHED) + key(314, 116, 'stream', 'entropy', '7 5');
      const Q = frame({ x0: 486, y0: 30, w: 204, h: 90, xmin: 1, xmax: 3, ymin: 0, ymax: 20, xt: [1, 2, 3], yt: [0, 5, 10, 15, 20], xlab: 'M₁', ylab: 'δ / mean free path', dx: 32 }); s += Q.svg + Q.curve(range(1.05, 3, 0.05).map(m => [m, paths(m)]), 'accent', 2.6) + dot([Q.X(M), Q.Y(min(20, paths(M)))], 'accent', 5);
      return s + rows(470, 190, 220, [['Thickness δ', f(paths(M), 1) + ' mean free paths', 'accent'], ['Largest s − s₁, over R', f(top, 3), 'stream'], ['s₂ − s₁, over R', f(sm, 3)]], 30); } });
  // mean free path of the gas ahead: lambda = (mu/p) sqrt(pi R T/2), so (4/3) mu/(rho1 u1) = (4/3) lambda sqrt(2/(pi g))/M
  const paths = M => inside(M).d * 4 / 3 * sqrt(2 / (PI * G)) / M;

  FIG.ns = { NS, tube, inside, paths, root };
})();
