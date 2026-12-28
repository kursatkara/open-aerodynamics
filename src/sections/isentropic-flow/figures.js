/* Figures of the section on isentropic flow. Uses fig.js (FIG) and gas.js (GAS). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, asin, sqrt, abs, min, max, hypot, log, exp } = Math, mid = { at: 'middle' }, G = 1.4;
  const T0 = (M, g = G) => GAS.T0T(M, g), p0 = (M, g = G) => GAS.p0p(M, g), r0 = (M, g = G) => p0(M, g) / T0(M, g);
  const key = (x, y, c, t, dash = '') => line([x, y - 4], [x + 24, y - 4], c, 2.4, dash) + text([x + 30, y], t, { cls: 'axlab', halo: true });

  /* ---------- how much the density changes ---------- */
  add('density', { w: 704, h: 286, label: 'Change of density in percent when a stream is brought to rest, against its Mach number. The curve reaches 4.6 percent at Mach 0.3, 13 percent at Mach 0.5 and 58 percent at Mach 1. Beside it, typical Mach numbers of a drone, a small airplane, a ship, an airliner and a fighter.', draw() {
    const P = frame({ x0: 54, y0: 16, w: 390, h: 218, xmin: 0, xmax: 1, ymin: 0, ymax: 60, xt: range(0, 1, 0.2), yt: range(0, 60, 10), fx: v => f(v, 1), xlab: 'Mach number of the stream', ylab: 'rise of density, percent', dx: 36 }), c = range(0, 1, 0.02).map(M => [M, 100 * (r0(M) - 1)]);
    let s = area([[P.X(0), P.Y(0)], [P.X(0.3), P.Y(0)], [P.X(0.3), P.Y(60)], [P.X(0), P.Y(60)]], 'soft') + P.svg + P.curve(c.map(([M]) => [M, 50 * M * M]), 'mach', 2, '6 5') + P.curve(c, 'accent', 2.8) + dot([P.X(0.3), P.Y(100 * (r0(0.3) - 1))], 'accent', 5) + text([P.X(0.32), P.Y(100 * (r0(0.3) - 1)) + 14], '4.6% at M = 0.3', { halo: true });
    s += key(66, 40, 'accent', 'exact') + key(66, 60, 'mach', 'M²/2', '6 5');
    s += text([480, 30], 'Mach number near sea level or in cruise', { cls: 'axlab' }); [['Delivery drone', '0.05'], ['Small airplane', '0.2'], ['Tip of a wind turbine', '0.26'], ['Airliner', '0.8'], ['Fighter', '1.6']].forEach(([t, v], i) => { s += text([480, 62 + 32 * i], t, { cls: 'rowq' }) + text([690, 62 + 32 * i], v, { cls: 'rowa', at: 'end', c: +v > 0.3 ? 'accent' : '' }) + line([480, 71 + 32 * i], [690, 71 + 32 * i], 'line', 1); });
    return s; } });

  /* ---------- a weak wave, seen by an observer who moves with it ---------- */
  add('wave', { w: 340, h: 204, label: 'A sound wave seen from the wave. Air comes in from the left at the speed a with pressure p, density rho and temperature T, and leaves to the right at a minus dV with slightly higher pressure, density and temperature.', draw() {
    let s = area([[14, 40], [170, 40], [170, 160], [14, 160]], 'soft') + line([14, 40], [326, 40], 'body', 2) + line([14, 160], [326, 160], 'body', 2) + line([170, 34], [170, 166], 'comp', 3);
    s += arrow([34, 74], [104, 74], 'stream', 2.6) + text([112, 79], 'a', { c: 'stream' }) + arrow([196, 74], [252, 74], 'stream', 2.6) + text([260, 79], 'a − dV', { c: 'stream' });
    s += text([92, 116], 'p, ρ, T', mid) + text([252, 116], 'p + dp', mid) + text([252, 136], 'ρ + dρ, T + dT', mid) + text([170, 186], 'the wave stands still', { at: 'middle', c: 'comp' }); return s; } });

  /* ---------- sound from a moving source ---------- */
  add('cone', { w: 704, h: 332, label: 'A source of sound moves from right to left and has sent circular waves at equal intervals. Below Mach 1 the circles lie inside one another. Above Mach 1 the source outruns them and they fill a cone with the Mach angle. A plot beside it shows the Mach angle against the Mach number.',
    specs: [{ k: 'M', label: 'Mach number of the source', unit: '', min: 0, max: 3, step: 0.05, v: 1.5, dec: 2 }],
    draw(S) {
      const M = S.M, k = 24, n = 6, y = 168, head = M > 1 ? 60 : 210 - 0.45 * M * k * n, box = [8, 26, 450, 312]; let s = '';
      for (let i = 1; i <= n; i++) { const c = [head + M * k * i, y], r = k * i; const pts = range(0, 90, 1).map(j => [c[0] + r * cos(PI * j / 45), c[1] - r * sin(PI * j / 45)]); let part = []; const go = () => { if (part.length > 1) s += poly(part, 'stream', 1.6); part = []; }; pts.forEach(q => { if (q[0] < box[2]) part.push(q); else go(); }); go(); if (c[0] < box[2]) s += dot(c, 'mach', 2.6); }
      if (M > 1.001) { const m = asin(1 / M), L = min((box[2] - head) / cos(m), 140 / sin(m)); s += line([head, y], [head + L * cos(m), y - L * sin(m)], 'comp', 2.6) + line([head, y], [head + L * cos(m), y + L * sin(m)], 'comp', 2.6) + line([head, y], [box[2] - 6, y], 'mach', 1.2, '6 5') + poly(range(0, 12, 1).map(i => [head + 62 * cos(m * i / 12), y - 62 * sin(m * i / 12)]), 'comp', 1.8) + text([head + 72 * cos(m / 2), y - 72 * sin(m / 2) + 4], 'μ', { c: 'comp', halo: true }); }
      s += arrow([head - 4, y], [head - 4 - max(12, min(48, 26 * M)), y], 'ink', 2.6) + dot([head, y], 'ink', 6) + text([14, 18], `M = ${f(M, 2)}`, { cls: 'state' }) + text([14, 327], M > 1.001 ? 'Outside the cone nothing is heard.' : M > 0.999 ? 'All waves meet in one plane at the source.' : 'Every observer hears the source before it arrives.');
      const P = frame({ x0: 506, y0: 26, w: 184, h: 184, xmin: 1, xmax: 5, ymin: 0, ymax: 90, xt: range(1, 5, 1), yt: range(0, 90, 30), xlab: 'Mach number', ylab: 'Mach angle, degrees', dx: 32 });
      s += P.svg + P.curve([[1, 90], ...range(1, 5, 0.02).slice(1).map(m => [m, asin(1 / m) * 180 / PI])], 'comp', 2.6); if (M >= 1) s += dot([P.X(M), P.Y(asin(1 / M) * 180 / PI)], 'comp', 5.5);
      return s + rows(486, 266, 204, [['Mach angle μ', M >= 1 ? f(asin(1 / M) * 180 / PI, 1) + '°' : 'none', 'comp'], ['Waves ahead of the source', M < 1 ? 'yes' : 'no'], ['Pitch heard ahead', M < 0.995 ? '× ' + f(1 / (1 - M), 2) : '—']], 30);
    } });

  /* ---------- total and static, along a streamline ---------- */
  add('total', { w: 340, h: 214, label: 'A streamline from a point with the velocity V, the pressure p and the temperature T to the nose of a body, where the air is at rest and has the total pressure and the total temperature.', draw() {
    let s = ''; for (const h of [52, 28]) for (const k of [-1, 1]) s += poly(range(0, 40, 1).map(i => { const x = i / 40; return [12 + 316 * x, 100 + k * (h + 46 * (1 / (1 + exp(-(x - 0.72) * 16))))]; }), 'stream', 1.6);
    const b = range(-30, 30, 1).map(i => { const t = i / 30; return [212 + 116 * t * t, 100 + 58 * t]; }); s += area(b, 'soft', 'body', 2.4) + line([12, 100], [206, 100], 'accent', 2.6) + arrow([40, 100], [104, 100], 'accent', 2.6) + dot([48, 100], 'ink', 4.5) + dot([212, 100], 'comp', 5.5);
    s += text([14, 88], 'V, p, T', { halo: true }) + text([240, 96], 'V = 0', { c: 'comp' }) + text([240, 115], 'p₀, T₀', { c: 'comp' });
    return s + text([170, 208], 'brought to rest without heat or friction', mid); } });

  /* ---------- the ratios ---------- */
  add('ratios', { w: 704, h: 380, label: 'Static temperature, density and pressure divided by their total values against the Mach number. All three fall from 1; the pressure falls fastest. A marker shows the chosen Mach number, and a table gives the values.',
    specs: [{ k: 'M', label: 'Mach number M', unit: '', min: 0, max: 5, step: 0.05, v: 1, dec: 2 }, { k: 'g', label: 'Ratio of specific heats γ', unit: '', min: 1.1, max: 1.67, step: 0.01, v: 1.4, dec: 2 }],
    draw(S) {
      const { M, g } = S, P = frame({ x0: 54, y0: 30, w: 390, h: 298, xmin: 0, xmax: 5, ymin: 0, ymax: 1, xt: range(0, 5, 1), yt: range(0, 1, 0.2), fy: v => f(v, 1), xlab: 'Mach number', ylab: 'static / total', dx: 36 }), m = range(0, 5, 0.04), l = [['T/T₀', T0, 'comp'], ['ρ/ρ₀', r0, 'stream'], ['p/p₀', p0, 'exp']];
      let s = text([54, 18], `M = ${f(M, 2)}   γ = ${f(g, 2)}`, { cls: 'state' }) + P.svg + line([P.X(1), P.Y(0)], [P.X(1), P.Y(1)], 'mach', 1.2, '3 4') + line([P.X(M), P.Y(0)], [P.X(M), P.Y(1)], 'accent', 1.6);
      l.forEach(([t, h, c], i) => { s += P.curve(m.map(x => [x, 1 / h(x, g)]), c, 2.6) + dot([P.X(M), P.Y(1 / h(M, g))], c, 5) + key(330, 52 + 20 * i, c, t); });
      return s + rows(486, 62, 204, [['T/T₀', f(1 / T0(M, g), 4), 'comp'], ['ρ/ρ₀', f(1 / r0(M, g), 4), 'stream'], ['p/p₀', f(1 / p0(M, g), 4), 'exp'], ['T₀ if T = 220 K', f(220 * T0(M, g), 0) + ' K'], ['Speed / largest speed', f(sqrt(1 - 1 / T0(M, g)), 3), 'accent'], ['Kinetic energy / h₀', f(100 * (1 - 1 / T0(M, g)), 1) + '%']], 34); } });

  /* ---------- Bernoulli against the isentropic relation ---------- */
  const bern = M => (p0(M) - 1) / (G / 2 * M * M);
  add('bernoulli', { w: 704, h: 330, label: 'The pressure rise at a stagnation point divided by the dynamic pressure against the Mach number: 1 for incompressible flow, 1.022 at Mach 0.3 and 1.276 at Mach 1. Beside it, the error of the speed that Bernoulli’s equation gives.',
    specs: [{ k: 'M', label: 'Mach number M', unit: '', min: 0.05, max: 1, step: 0.01, v: 0.6, dec: 2 }],
    draw(S) {
      const M = S.M, P = frame({ x0: 54, y0: 30, w: 270, h: 246, xmin: 0, xmax: 1, ymin: 1, ymax: 1.3, xt: range(0, 1, 0.25), yt: range(1, 1.3, 0.05), fx: v => f(v, 2), fy: v => f(v, 2), xlab: 'Mach number', ylab: '(p₀ − p)/q', dx: 42 }), m = range(0.02, 1, 0.02);
      let s = text([54, 18], `M = ${f(M, 2)}`, { cls: 'state' }) + P.svg + P.curve([[0, 1], [1, 1]], 'mach', 2.6) + P.curve(m.map(x => [x, 1 + x * x / 4]), 'exp', 2, '6 5') + P.curve(m.map(x => [x, bern(x)]), 'accent', 2.8) + dot([P.X(M), P.Y(bern(M))], 'accent', 5.5) + key(66, 52, 'accent', 'isentropic') + key(66, 72, 'exp', '1 + M²/4', '6 5') + key(66, 92, 'mach', 'Bernoulli');
      const e = x => 100 * (sqrt(bern(x)) - 1), Q = frame({ x0: 396, y0: 30, w: 130, h: 246, xmin: 0, xmax: 1, ymin: 0, ymax: 14, xt: [0, 0.5, 1], yt: range(0, 14, 2), xlab: 'Mach number', ylab: 'error of the speed, percent', dx: 32 }); s += Q.svg + Q.curve([[0, 0], ...m.map(x => [x, e(x)])], 'accent', 2.8) + dot([Q.X(M), Q.Y(e(M))], 'accent', 5.5);
      return s + rows(546, 60, 146, [['p₀/p', f(p0(M), 4)], ['(p₀ − p)/q', f(bern(M), 4), 'accent'], ['error of V', '+' + f(e(M), 1) + '%', 'accent']], 34); } });

  /* ---------- a curved shock leaves vorticity ---------- */
  add('curved', { w: 340, h: 214, label: 'A curved shock ahead of a blunt body. The streamline near the axis crosses it where it is normal and gains much entropy. The outer streamline crosses it where it is oblique and gains little. Behind the shock the velocity therefore changes from one streamline to the next.', draw() {
    const sh = t => [96 + 150 * t * t, 178 - 150 * t]; let s = poly(range(0, 40, 1).map(i => sh(i / 40)), 'comp', 3) + area(range(0, 24, 1).map(i => { const a = PI / 2 * i / 24; return [212 - 74 * cos(a), 178 - 66 * sin(a)]; }).concat([[330, 112], [330, 178]]), 'soft', 'body', 2.2) + line([10, 178], [330, 178], 'mach', 1.2, '6 5');
    [[0.12, 0.62], [0.4, 0.78], [0.72, 0.9]].forEach(([t, k], i) => { const p = sh(t); s += arrow([14, p[1]], [p[0] - 5, p[1]], 'stream', 2); const q = [[300, 98], [312, 72], [322, 44]][i], c = [[134, 122], [170, 92], [230, 56]][i]; s += poly(range(0, 12, 1).map(j => { const u = j / 12; return [(1 - u) ** 2 * p[0] + 2 * u * (1 - u) * c[0] + u * u * q[0], (1 - u) ** 2 * p[1] + 2 * u * (1 - u) * c[1] + u * u * q[1]]; }), 'stream', 1.8); });
    return s + text([20, 150], 'large Δs', { c: 'comp', halo: true }) + text([92, 60], 'small Δs', { c: 'comp', halo: true }) + text([236, 24], 'shock', { c: 'comp', at: 'end' }) + text([170, 206], 'the entropy differs from one streamline to the next', mid); } });

  /* ---------- total temperature when the vibration of the molecules takes up energy ---------- */
  // enthalpy per R of air as 21% O2 and 79% N2, vibrating as harmonic oscillators: characteristic temperatures 2270 K and 3390 K
  const vib = (T, t) => t / (exp(t / T) - 1), hR = T => 3.5 * T + 0.79 * vib(T, 3390) + 0.21 * vib(T, 2270), cvib = (T, t) => (t / T) ** 2 * exp(t / T) / (exp(t / T) - 1) ** 2, cpR = T => 3.5 + 0.79 * cvib(T, 3390) + 0.21 * cvib(T, 2270), gam = T => cpR(T) / (cpR(T) - 1);
  const hot = (M, T) => { const want = hR(T) + gam(T) * M * M * T / 2; let a = T, b = T * T0(M) * 1.1; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (hR(c) < want) a = c; else b = c; } return a; };
  add('real', { w: 704, h: 250, label: 'Total temperature of air at 220 kelvin against the Mach number: with constant specific heats, and with the vibration of the molecules, which gives lower values above about Mach 4. Beside it, the ratio of specific heats, which falls from 1.4 to 1.3 at 1500 kelvin.', draw() {
    const P = frame({ x0: 60, y0: 14, w: 330, h: 186, xmin: 0, xmax: 7, ymin: 0, ymax: 2500, xt: range(0, 7, 1), yt: range(0, 2500, 500), xlab: 'Mach number', ylab: 'T₀, kelvin', dx: 46 }), m = range(0, 7, 0.1); let s = P.svg + P.curve(m.map(M => [M, 220 * T0(M)]), 'mach', 2.2, '6 5') + P.curve(m.map(M => [M, hot(M, 220)]), 'accent', 2.8) + key(72, 38, 'mach', 'γ = 1.4', '6 5') + key(72, 58, 'accent', 'with vibration');
    const Q = frame({ x0: 470, y0: 14, w: 218, h: 186, xmin: 200, xmax: 2000, ymin: 1.28, ymax: 1.42, xt: [500, 1000, 1500, 2000], yt: [1.3, 1.35, 1.4], fy: v => f(v, 2), xlab: 'T, kelvin', ylab: 'γ of air', dx: 40 }); return s + Q.svg + Q.curve(range(200, 2000, 20).map(T => [T, gam(T)]), 'accent', 2.8); } });

  FIG.isen = { bern, hot, gam, hR };

  /* ---------- the energy balance of a stream tube ---------- */
  FIG.add('balance', { w: 704, h: 168, label: 'A stream tube with a machine in it. One kilogram of air enters at section 1 on the left and leaves at section 2 on the right. Heat q and work w are added between the two sections.', draw() {
    const { line, poly, area, text, arrow, range } = FIG, y0 = 100, h = x => 26 + 20 * (x - 120) / 460, X = range(120, 580, 10), up = X.map(x => [x, y0 - h(x)]), lo = X.map(x => [x, y0 + h(x)]);
    let s = area([...up, ...lo.slice().reverse()], 'soft') + area([[120, y0 - h(120)], [176, y0 - h(176)], [176, y0 + h(176)], [120, y0 + h(120)]], 'soft', 'exp', 2) + area([[534, y0 - h(534)], [580, y0 - h(580)], [580, y0 + h(580)], [534, y0 + h(534)]], 'soft', 'exp', 2) + poly(up, 'body', 3) + poly(lo, 'body', 3);
    s += arrow([64, y0], [116, y0], 'comp', 3) + text([58, y0 + 5], 'p₁A₁', { c: 'comp', at: 'end' }) + arrow([640, y0], [586, y0], 'comp', 3) + text([646, y0 + 5], 'p₂A₂', { c: 'comp' }) + text([148, y0 + 5], '1 kg', { at: 'middle', c: 'exp' }) + text([557, y0 + 5], '1 kg', { at: 'middle', c: 'exp' });
    s += arrow([190, y0], [240, y0], 'exp', 2.4) + text([246, y0 + 5], 'V₁', { c: 'exp' }) + arrow([452, y0], [496, y0], 'exp', 2.4) + text([446, y0 + 5], 'V₂', { c: 'exp', at: 'end' });
    s += arrow([310, 18], [310, 66], 'accent', 3) + text([300, 34], 'heat q', { c: 'accent', at: 'end' }) + arrow([380, 18], [380, 66], 'accent', 3) + text([390, 34], 'work w of a machine', { c: 'accent' });
    return s + text([120, 162], 'section 1', { at: 'middle', cls: 'tick' }) + text([580, 162], 'section 2', { at: 'middle', cls: 'tick' }); } });
})();
