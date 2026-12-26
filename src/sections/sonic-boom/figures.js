/* Figures of the section on the sonic boom. Uses fig.js (FIG) and gas.js (GAS). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sqrt, sin, cos, tan, asin, abs, min, max, exp, log } = Math, mid = { at: 'middle' }, G = 1.4, rad = PI / 180;
  // ---- standard atmosphere up to 20 km: pressure in Pa, temperature in K, speed of sound in m/s
  const air = h => { const T = max(216.65, 288.15 - 0.0065 * h), p = h < 11000 ? 101325 * (T / 288.15) ** 5.25588 : 22632 * exp(-(h - 11000) / 6341.62); return { p, T, a: sqrt(G * 287.053 * T) }; };
  const erf = x => { const n = 200; let s = 0; for (let i = 0; i <= n; i++) s += exp(-((x * i / n) ** 2)) * (i % n ? (i % 2 ? 4 : 2) : 1); return s * x / n / 3 * 2 / sqrt(PI); };
  // ---- Whitham: x = B r + y - alpha F(y); in the atmosphere alpha is smaller by the factor age
  const k = M => (G + 1) * M ** 4 / (sqrt(2) * (M * M - 1) ** 0.75);
  const age = h => { const H = h / log(101325 / air(h).p); return sqrt(2 * PI * H) * erf(sqrt(h / 2 / H)) / (2 * sqrt(h)); };
  // an airplane of the length l and the weight W at the height h: all in SI units; dp = K F on the ground, reflection included
  const flight = (M, h, l, W) => { const B = sqrt(M * M - 1), { p, a } = air(h), q = 0.7 * p * M * M, A = W * B / 2 / q, al = k(M) * sqrt(h) * age(h), K = 2 * sqrt(p * 101325) * G * M * M / sqrt(2 * B * h), s = sqrt(l);
    const N = sqrt(A / (2 * al * s)), C = (sqrt((8 / 3 * l * s) ** 2 + 8 * al * s * A) - 8 / 3 * l * s) / (4 * al * s); return { B, p, a, q, A, al, K, N, C, dN: K * N, dC: K * C, V: M * a, H: h / log(101325 / p) }; };

  // ---- F-function of an area distribution, everything in parts of the length: S' is given on a grid, straight between its points
  const X = [...range(0, 0.06, 0.002), ...range(0.07, 1, 0.01)];
  const Fof = dS => { const s = X.map(dS), Y = [...range(0, 1.2, 0.004), ...range(1.21, 4, 0.01)]; return { Y, F: Y.map(y => { let q = 0; for (let i = 1; i < X.length && X[i - 1] < y; i++) q += (s[i] - s[i - 1]) / (X[i] - X[i - 1]) * (sqrt(y - X[i - 1]) - sqrt(max(0, y - X[i]))); return q / PI; }) }; };
  // the wave after the advance alpha: the largest of G(y) - (x - y)^2 / (2 alpha), G = integral of F, puts the shocks where the areas balance
  const aged = ({ Y, F }, al, xs) => { const I = [0]; for (let i = 1; i < Y.length; i++) I.push(I[i - 1] + (F[i] + F[i - 1]) / 2 * (Y[i] - Y[i - 1])); return xs.map(x => { let b = -1e9, y = 0; for (let i = 0; i < Y.length; i++) { const v = I[i] - (x - Y[i]) ** 2 / 2 / al; if (v > b) { b = v; y = i; } } return x <= 0 && b <= 0 ? 0 : (Y[y] - x) / al; }); };
  const bump = (x, a, b) => (x <= a || x >= b ? 0 : (1 - cos(2 * PI * (x - a) / (b - a))) / (b - a));
  // two airplanes with the same equivalent area at the end: an ordinary one, and one shaped for a flat top after the advance al0
  const A0 = 0.0045, shaped = al0 => { const L = 0.82, yf = 0.03, C = (sqrt((8 / 3 * L ** 1.5) ** 2 + 8 * al0 * sqrt(L) * A0) - 8 / 3 * L ** 1.5) / (4 * al0 * sqrt(L)), I = al0 * C * C / 2, d = x => (x <= 0 ? 0 : 4 * (I / yf * (sqrt(x) - sqrt(max(0, x - yf))) + C * sqrt(max(0, x - yf)))); let n = 0; const end = x => (x < L ? 1 : max(0, 1 - ((x - L) / (1 - L)) ** 2)); for (let i = 0; i < 1000; i++) n += d((i + 0.5) / 1000) * end((i + 0.5) / 1000) / 1000; return x => d(x) * end(x) * A0 / n; };
  const plain = x => A0 * (0.3 * bump(x, 0, 0.55) + 0.7 * bump(x, 0.3, 1));

  /* ---------- the boom on the ground ---------- */
  add('ground', { w: 704, h: 250, label: 'A supersonic airplane high above the ground. Its shock waves form a cone that sweeps over the ground. Observers behind the cone have heard the boom, those ahead of it have not. An inset shows the pressure at one place: a jump up, a slow fall and a second jump.', draw() {
    const o = [470, 46], mu = 38 * rad, g = 218, x = o[0] - (g - o[1]) / tan(mu); let q = area([[0, g], [704, g], [704, 238], [0, 238]], 'soft') + line([0, g], [704, g], 'body', 2.4) + line(o, [x, g], 'comp', 3.6) + line([o[0] - 40, o[1]], [x - 40, g], 'comp', 3.6) + line(o, [o[0] - 46, 10], 'comp', 2) ;
    q += area([[o[0] + 4, o[1]], [o[0] - 14, o[1] - 5], [o[0] - 44, o[1] - 5], [o[0] - 50, o[1] - 16], [o[0] - 56, o[1] - 5], [o[0] - 56, o[1] + 3], [o[0] - 14, o[1] + 4]], 'body') + arrow([o[0] + 14, o[1]], [o[0] + 96, o[1]], 'stream', 3) + text([o[0] + 104, o[1] + 5], 'M > 1', { c: 'stream' });
    [[150, 'heard'], [x - 18, 'now'], [430, 'not yet']].forEach(([u, t]) => { q += dot([u, g - 12], 'ink', 5) + line([u, g - 8], [u, g], 'ink', 3) + text([u, g + 17], t, { cls: 'axlab', at: 'middle' }); });
    const p = [34, 78]; q += line([p[0], p[1]], [p[0] + 178, p[1]], 'mach', 1.2) + poly([[p[0], p[1]], [p[0] + 30, p[1]], [p[0] + 30, p[1] - 44], [p[0] + 140, p[1] + 44], [p[0] + 140, p[1]], [p[0] + 176, p[1]]], 'accent', 3) + text([p[0] + 46, p[1] - 42], 'bow shock', { cls: 'axlab' }) + text([p[0] + 150, p[1] + 40], 'tail shock', { cls: 'axlab' }) + text([p[0], p[1] + 66], 'pressure on the ground over time', { cls: 'axlab' });
    return q; } });

  /* ---------- area and F ---------- */
  add('areaf', { w: 704, h: 250, label: 'Left: equivalent area along the airplane, for an ordinary airplane and for one shaped for a low boom, both ending at the same value. Right: the F-functions. The ordinary one has two high peaks, the shaped one a thin spike at the nose and then a constant value.', draw() {
    const P = frame({ x0: 48, y0: 14, w: 270, h: 186, xmin: 0, xmax: 1, ymin: 0, ymax: 0.005, xt: range(0, 1, 0.25), yt: range(0, 0.005, 0.001), fx: v => f(v, 2), fy: v => f(1000 * v, 0), xlab: 'x/l', ylab: '1000 Aₑ/l²', dx: 32 }), Q = frame({ x0: 408, y0: 14, w: 284, h: 186, xmin: 0, xmax: 1.4, ymin: -0.008, ymax: 0.008, xt: range(0, 1.4, 0.2), yt: range(-0.008, 0.008, 0.002), fx: v => f(v, 1), fy: v => f(1000 * v, 0), xlab: 'y/l', ylab: '1000 F/√l', dx: 34 }); let q = P.svg + Q.svg;
    [[plain, 'exp'], [shaped(110), 'accent']].forEach(([d, c]) => { let s = 0; const l = [[0, 0]]; for (let i = 0; i < 400; i++) { s += d((i + 0.5) / 400) / 400; if (i % 8 === 7) l.push([(i + 1) / 400, s]); } const w = Fof(d); q += P.curve(l, c, 2.8) + Q.curve(w.Y.map((y, i) => [y, w.F[i]]).filter(q => q[0] <= 1.4), c, 2.6); });
    return q + text([P.X(0.62), P.Y(0.0009)], 'ordinary', { cls: 'axlab', c: 'exp' }) + text([P.X(0.06), P.Y(0.0035)], 'shaped', { cls: 'axlab', c: 'accent' }); } });

  /* ---------- live: the wave changes on its way ---------- */
  add('ageing', { w: 704, h: 340, label: 'Pressure wave of an airplane at a chosen distance. Near the airplane the wave follows the F-function. With distance the parts of high pressure move forward, the parts of low pressure fall back, and shocks form. The ordinary wave has several shocks that slowly join toward an N, the shaped one gets a flat top.',
    specs: [{ k: 'r', label: 'Distance in airplane lengths', unit: '', min: 0, max: 3000, step: 20, v: 300, dec: 0 }, { k: 's', label: 'Shape: 0 ordinary, 1 shaped', unit: '', min: 0, max: 1, step: 0.1, v: 0, dec: 1 }],
    draw(S) {
      const M = 1.4, al = max(1e-6, k(M) * sqrt(S.r)), d1 = shaped(k(M) * sqrt(560)), w = Fof(x => (1 - S.s) * plain(x) + S.s * d1(x)), xs = range(-1, 2.5, 0.01), P = frame({ x0: 52, y0: 26, w: 400, h: 264, xmin: -1, xmax: 2.5, ymin: -0.8, ymax: 0.8, xt: range(-1, 2.5, 0.5), yt: range(-0.8, 0.8, 0.2), fx: v => f(v, 1), fy: v => f(v, 1), xlab: 'place along the wave, in airplane lengths', ylab: '100 F/√l', dx: 38 }), F = S.r ? aged(w, al, xs) : null, l = F ? xs.map((x, i) => [x, 100 * F[i]]) : w.Y.map((y, i) => [y, 100 * w.F[i]]).filter(q => q[0] <= 2.5);
      let q = text([20, 16], `Mach 1.4, r/l = ${S.r}`, { cls: 'state' }) + P.svg + P.curve([[-1, 0], [0, 0], ...w.Y.map((y, i) => [y, 100 * w.F[i]]).filter(q => q[0] <= 2.5)], 'mach', 1.4, '5 4') + P.curve(l, 'accent', 3);
      const top = F ? max(...F) : max(...w.F), low = F ? min(...F) : min(...w.F), at = F ? F.findIndex(v => v > 1e-5) : 0, bow = F ? max(...F.slice(at, at + 3)) : 0, dp = S.r ? G * M * M / sqrt(2 * sqrt(M * M - 1) * S.r) : 0;
      return q + rows(486, 60, 206, [['Bow shock, 100 F/√l', S.r ? f(100 * bow, 3) : '—', 'comp'], ['Highest value', f(100 * top, 3), 'accent'], ['Lowest value', f(100 * low, 3), 'exp'], ['Bow shock Δp/p, in 0.1%', S.r ? f(1000 * bow * dp, 2) : '—', 'comp'], ['Advance α', f(S.r ? al : 0, 0)]], 34) + text([486, 250], 'dashed: near the airplane', { cls: 'axlab' }) + text([486, 270], 'uniform atmosphere', { cls: 'axlab' }) + text([486, 290], 'same length and weight', { cls: 'axlab' }); } });

  /* ---------- the balance of areas ---------- */
  add('balance', { w: 340, h: 250, label: 'After some distance the wave has bent forward and would have three values at one place. A vertical shock cuts off two parts of equal area.', draw() {
    const o = [140, 200], q0 = range(0, 1, 0.02).map(y => [y, sin(PI * y)]), al = 0.62, S = 176, H = 150, pt = (x, u) => [o[0] + S * x - 0, o[1] - H * u], c = q0.map(([y, u]) => pt(y - al * u, u)); let q = line([10, o[1]], [336, o[1]], 'mach', 1.2) + poly(q0.map(([y, u]) => pt(y, u)), 'mach', 1.6, '5 4');
    // shock: equal areas means integral of F up to y equals alpha F^2 / 2
    let y, a = 0.05, b = 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if ((1 - cos(PI * m)) / PI > al * sin(PI * m) ** 2 / 2) b = m; else a = m; } y = a; const xs = y - al * sin(PI * y), us = sin(PI * y), cut = q0.filter(p => p[0] <= y).map(p => pt(p[0] - al * p[1], p[1]));
    q += area([pt(xs, 0), ...cut, pt(xs, us)], 'soft') + poly(c, 'exp', 2.2) + poly([[20, o[1]], pt(xs, 0), pt(xs, us), ...q0.filter(p => p[0] >= y).map(p => pt(p[0] - al * p[1], p[1])), [332, o[1]]], 'accent', 3.4);
    return q + arrow([228, 40], [166, 40], 'stream', 2.4) + text([236, 45], 'moves forward', { c: 'stream', at: 'start' }) + text(pt(xs, us / 2).map((v, i) => v - (i ? 0 : 76)), 'shock', { c: 'accent' }) + text([302, 226], 'dashed: before', { cls: 'axlab', at: 'end' }); } });

  /* ---------- live: the least boom ---------- */
  add('least', { w: 704, h: 330, label: 'Least pressure jump on the ground against the length of the airplane, for an N-wave and for a wave with a flat top. Longer and lighter airplanes make less boom, and shaping lowers the jump by a factor of two or more for a slender airplane.',
    specs: [{ k: 'M', label: 'Mach number M', unit: '', min: 1.2, max: 2.4, step: 0.05, v: 1.4, dec: 2 }, { k: 'h', label: 'Altitude', unit: 'km', min: 11, max: 20, step: 0.5, v: 16.5, dec: 1 }, { k: 'l', label: 'Length l', unit: 'm', min: 15, max: 90, step: 1, v: 30, dec: 0 }, { k: 'W', label: 'Mass', unit: 't', min: 5, max: 180, step: 1, v: 10, dec: 0 }],
    draw(S) {
      const go = l => flight(S.M, 1000 * S.h, l, 9806.65 * S.W), r = go(S.l), top = r.dN > 100 ? 250 : r.dN > 40 ? 100 : 50, L = range(15, 90, 1), P = frame({ x0: 52, y0: 14, w: 380, h: 264, xmin: 15, xmax: 90, ymin: 0, ymax: top, xt: range(15, 90, 15), yt: range(0, top, top / 5), xlab: 'length l, m', ylab: 'pressure jump Δp, Pa', dx: 40 });
      return P.svg + P.curve(L.map(l => [l, go(l).dN]), 'comp', 2.8) + P.curve(L.map(l => [l, go(l).dC]), 'accent', 2.8) + dot([P.X(S.l), P.Y(min(top, r.dN))], 'comp', 5) + dot([P.X(S.l), P.Y(min(top, r.dC))], 'accent', 5) + text([466, 34], 'Least bow shock on the ground') + rows(466, 62, 228, [['N-wave', f(r.dN, 1) + ' Pa', 'comp'], ['Flat top', f(r.dC, 1) + ' Pa', 'accent']], 30) + text([466, 150], 'For both') + rows(466, 178, 228, [['Equivalent area of the lift', f(r.A, 2) + ' m²'], ['Pressure at flight level', f(r.p / 1000, 2) + ' kPa'], ['Advance α', f(r.al, 0) + ' √m']], 30) + text([466, 290], 'bow shock only, reflection factor 2', { cls: 'axlab' }); } });

  FIG.sb = { air, k, age, flight, erf, Fof, aged, plain, shaped };
})();
