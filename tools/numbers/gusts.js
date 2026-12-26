/* Checks of the section on gusts: the response to a gust from a vortex method and from an exact form of Küssner's function, the airplane that
   rises from a time march with sums over all past changes, Sears' function from the pressure integral, the turbulence from the correlation in time. */
module.exports = ({ UN, FIG, near, num, shown, answers }) => {
  const { PI, sqrt, cos, sin, hypot, atan, exp, max } = Math, RD = PI / 180;
  // example 1
  [[0.46, 235, 5, 6000, 10], [1.1, 55, 4.8, 800, 10], [1.2, 15, 4.5, 60, 5]].forEach(([r, V, a, W, w], i) => { const dL = 0.5 * r * V * V * a * (w / V); shown('n' + i, dL / W); shown('g' + i, w / V); shown('a' + i, atan(w / V) / RD); });
  { const m = 1600 / (1.1 * 1.5 * 4.8 * 9.81), K = 0.88 * m / (5.3 + m); shown('e2.m', m); shown('e2.K', K); near(num('e2.n'), K * 1.815, 0.006, 'example 2'); }
  const Ps = s => 1 - 0.5 * exp(-0.13 * s) - 0.5 * exp(-s), Ph = s => 1 - 0.165 * exp(-0.0455 * s) - 0.335 * exp(-0.3 * s);
  shown('k.2', Ps(2)); shown('k.10', Ps(10)); shown('w.2', Ph(2)); 
  // the exact function again: quasi-steady lift of the part inside the gust, summed with Wagner's function
  const exact = s => { let a = 0; const N = 400; for (let i = 0; i < N; i++) { const t = PI * (i + 0.5) / N, x = 1 - cos(t); if (x < s) a += UN.wagnerExact(s - x) * (1 - cos(t)) / N; } return a; };
  near(exact(2 * 7), 0.9, 6e-3, '90%'); shown('k.90', 7.1); [[5, 0.005], [10, 0.01], [20, 0.034]].forEach(([s, e]) => { near(UN.kussnerExact(s), exact(s), 2e-3, 'exact Küssner ' + s); near(Ps(s), exact(s), e, 'approximation ' + s); });
  // a plate that enters a sharp gust: vortex method
  { const r = UN.plate({ up: (x, t) => 0.1 * max(0, Math.min(1, (t - x) / 0.1 + 0.5)), T: 5.06, dt: 0.025, N: 30, core: 1e-6, roll: false }), at = s => r.cl[r.t.findIndex(t => t >= s / 2)] / (0.2 * PI); near(at(5), exact(5), 0.012, 'vortex method'); near(at(10), exact(10), 0.012, 'vortex method'); }
  // the airplane that rises: explicit march, all past steps summed
  { const G = s => (s <= 0 || s >= 50 ? 0 : (1 - cos(2 * PI * s / 50)) / 2), K = mu => { const ds = 0.1, n = 400, dw = [], dg = [], m = 4 * mu; let u = 0, top = 0; for (let i = 0; i < n; i++) { dg.push(G((i + 1) * ds) - G(i * ds)); let L = 0; for (let j = 0; j <= i; j++) { L += dg[j] * Ps((i - j + 0.5) * ds) - (dw[j] || 0) * Ph((i - j) * ds); } top = max(top, L); const a = 2 * PI * L / (PI * (m + 1)); dw.push(a * ds); u += a * ds; } return top; };
    // m' ḧ = ½ρV²c·cl - πρb² ḧ  gives  (m + 1) dh'/ds = cl/π with h' = ḣ/V; the load is m/(m + 1) of the circulatory part
    const load = mu => K(mu) * 4 * mu / (4 * mu + 1); near(num('c20'), load(20), 0.012, 'alleviation'); near(max(...UN.encounter({ g: G, mu: 200, S: 60 }).map(q => q[1])) / 2 / PI, load(50), 0.012, 'alleviation'); shown('p20', 17.6 / 25.3); near(num('c20'), num('p20'), 0.02, 'Pratt'); }
  // Sears: lift from the first kind of integral of the upwash, with Theodorsen's function: cl = 2π[C (J0 - iJ1) + iJ1], here from quadrature over the chord
  const S = k => { const N = 4000; let q = [0, 0], a = [0, 0]; for (let i = 0; i < N; i++) { const t = PI * (i + 0.5) / N, x = -cos(t), w = [cos(k * x), -sin(k * x)]; q[0] += w[0] * (1 + x) / N; q[1] += w[1] * (1 + x) / N; const e = (1 - x * x) / N; a[0] += w[0] * e; a[1] += w[1] * e; } const c = UN.mul(UN.theodorsen(k), q); return [c[0] - k * a[1], c[1] + k * a[0]]; };   // quasi-steady part ∫w√((1+x)/(1-x))dx/π and added mass ik∫w√(1-x²)dx/π
  [0.1, 0.5, 1, 2].forEach(k => { const a = S(k), b = UN.sears(k); near(hypot(a[0] - b[0], a[1] - b[1]), 0, 2e-3, 'Sears ' + k); });
  shown('e3.k', 0.2 * PI); near(num('e3.S'), hypot(...S(0.2 * PI)), 1e-3, 'example 3'); near(num('e3.cl'), 0.2 * PI * hypot(...S(0.2 * PI)), 1e-3, 'example 3'); shown('e3.q', 0.2 * PI); shown('e3.l', 1 / sqrt(1 + 0.4 * PI * PI));
  // vortex: finer steps
  { const r = UN.plate({ free: [{ x: -8, y: 0.25, g: 0.8 }], T: 13, dt: 0.035, N: 22, core: 0.05 }), l = r.cl.filter((q, i) => r.t[i] > 4); near(num('v.min'), Math.min(...l), 0.05, 'vortex, fine'); near(num('v.max'), max(...l), 0.06, 'vortex, fine'); }
  // turbulence: the variance of the lift by integration over log k with S from the quadrature
  const rms = L => { let s = 0; const n = 260; for (let i = 0; i < n; i++) { const u = -5 + 7 * (i + 0.5) / n, k = 10 ** u, x = 2 * L * k, z = k > 1e-3 ? (k < 20 ? hypot(...S(k)) ** 2 : 1 / (2 * PI * k)) : 1; s += 2 * L / PI * (1 + 3 * x * x) / (1 + x * x) ** 2 * k * Math.LN10 * 7 / n * z; } return sqrt(s); };
  [1, 5, 20, 100].forEach(L => near(num('r' + L), rms(L), 0.008, 'rms ' + L)); near(num('e4'), 0.24 * PI * rms(5), 4e-3, 'example 4'); shown('e4.q', 0.24 * PI);
  shown('p1.G', 1 / 3); shown('p1.a', atan(1 / 3) / RD); { const m = 10000 / (0.6 * 4 * 5.2 * 9.81), K = 0.88 * m / (5.3 + m); shown('p2.m', m); shown('p2.K', K); shown('p2.s', 0.7488); shown('p2.n', 0.7488 * K); shown('p3.f', Ps(4)); shown('p3.t', 4 / 60);
    const k = PI / 2, l = 1 / sqrt(1 + PI * PI); shown('p4.k', k); shown('p4.S', l); shown('p4.cl', 0.16 * PI * l); near(num('p4.x'), hypot(...S(k)), 1e-3, 'p4'); shown('p5.a', 13.2 / 20.3); shown('p5.b', 26.4 / 35.3); shown('p5.r', 26.4 / 35.3 / (13.2 / 20.3) / 2); shown('p6.q', 0.3 * PI); near(num('p6.r'), rms(20), 2e-3, 'p6'); near(num('p6.cl'), 0.3 * PI * rms(20), 2e-3, 'p6');
    answers([[1 / 3, atan(1 / 3) / RD], [K, 0.7488 * K], [Ps(4), 4 / 60], [l, 0.16 * PI * l], [26.4 / 35.3 / (13.2 / 20.3) / 2], [0.3 * PI * 0.889, 1 / 2 / PI]], 3e-3); }
};
