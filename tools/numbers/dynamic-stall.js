/* Checks of the section on dynamic stall. The model with the vortex is written again from its differential equations and marched with Heun's
   method in small steps, the one with a single equation likewise, and the work of the moment is found as a time integral. */
module.exports = ({ UN, AF, FIG, near, num, shown, answers }) => {
  const { PI, sin, cos, sqrt, exp, log, max, min } = Math, RD = PI / 180, K = X => (1 + sqrt(X)) ** 2 / 4;
  const X0 = a => { a = Math.abs(a); return a <= 15.25 ? 1 - 0.3 * exp((a - 15.25) / 3) : 0.04 + 0.66 * exp((15.25 - a) / 2.3); }, arm = X => 0.0025 - 0.135 * (1 - X) + 0.04 * sin(PI * X * X);
  // time in half chords; first the attached lift in closed form for each step, then the lags
  const model = (mean, amp, k, vortex = true) => { const n = 6000, ds = 2 * PI / k / n, A = [0.165, 0.335], B = [0.0455, 0.3]; let y = [0, 0], cp = 2 * PI * mean * RD, X = X0(mean), cv = 0, was = null, tv = -1, busy = false, out;
    const st = s => { const p = k * s, a = (mean + amp * sin(p)) * RD, d = amp * RD * k * cos(p), dd = -amp * RD * k * k * sin(p); return { a, d, dd, Q: a + d, dQ: d + dd }; };
    for (let c = 0; c < 4; c++) { out = []; for (let i = 0; i < n; i++) { const u = st((i + 0.5) * ds), v = st((i + 1) * ds); y = y.map((q, j) => { const m = q + ds / 2 * (A[j] * u.dQ - B[j] * q); return q + ds * (A[j] * u.dQ - B[j] * m); }); const att = 2 * PI * (v.Q - y[0] - y[1]), am = PI * v.d + PI / 2 * v.dd; cp += ds * (att + am - cp) / 1.7; X += ds * (X0(cp / 2 / PI / RD) - X) / 3;
      if (cp > 1.45 && !busy && v.d > 0) { busy = true; tv = 0; } if (cp < 1.45) busy = false; if (tv >= 0) tv += ds; const now = att * (1 - K(X)), g = was === null ? 0 : now - was; was = now; cv += -ds * cv / 6 + (vortex && tv >= 0 && tv < 7 && g > 0 ? g : 0); if (tv > 14) tv = -1;
      const x = 0.2 * (1 - cos(PI * min(max(tv, 0) / 7, 1))); out.push({ a: v.a / RD, d: v.d, cn: att * K(X) + am + cv, cv, cm: att * K(X) * arm(X) - PI / 2 * (v.d + 0.375 * v.dd) - x * cv }); } }
    return { out, damp: -out.reduce((s, q) => s + q.cm * q.d * ds, 0) / PI / (amp * RD) ** 2 }; };
  const big = l => l.reduce((a, q) => (q.cn > a.cn ? q : a));
  { const r = model(15, 10, 0.1), t = big(r.out); near(num('cn'), t.cn, 0.02, 'largest force'); near(num('cna'), t.a, 0.8, 'its angle'); near(num('cm'), min(...r.out.map(q => q.cm)), 0.015, 'moment'); near(num('lb.cv'), max(...r.out.map(q => q.cv)), 0.03, 'vortex'); near(num('lb.no'), big(model(15, 10, 0.1, false).out).cn, 0.02, 'no vortex'); shown('lb.t', 3.5); }
  { let s = 0; for (let a = 10; a < 20; a += 0.01) s = max(s, 2 * PI * sin(a * RD) * K(X0(a))); shown('cs', s); near(num('more'), 100 * (num('cn') / s - 1), 1, 'more'); }
  near(num('d.a'), model(8, 3, 0.1).damp, 0.015, 'damping'); near(num('d.b'), model(16, 3, 0.1).damp, 0.05, 'damping, fed'); shown('d.at', PI / 20);
  shown('e1.r', 106); shown('e1.a', 246); shown('e1.w', 88 / 3); shown('e1.k', 88 / 3 * 0.25 / 106); shown('e1.q', 5.386);
  { const g = 1.4, M = 0.3, p = m => (1 + 0.2 * m * m) ** -3.5; shown('cpstar', (p(1) / p(M) - 1) / (g / 2 * M * M)); const a = AF.panels(AF.naca(0, 0.4, 0.12).outline(120)).at(15 * RD); near(num('cpmin'), Math.min(...a.mid.map(q => q.cp)), 0.6, 'suction peak'); }
  shown('e2.p', 2 * PI * sin(20 * RD)); shown('e2.X0', X0(20)); shown('e2.s', 2 * PI * sin(20 * RD) * K(X0(20))); shown('e2.K', K(0.8)); shown('e2.d', 2 * PI * sin(20 * RD) * K(0.8));
  // one equation: time in c/V, explicit march
  [[0.02, 'a'], [0.05, 'b'], [0.1, 'c']].forEach(([k, n]) => { const w = 2 * k, N = 20000, dt = 2 * PI / w / N; let X = X0(15), best = [0, 0]; for (let i = 0; i < 2 * N; i++) { const t = (i + 0.5) * dt, a = 15 + 10 * sin(w * t); X += dt / 0.5 * (X0(a - 4 * 10 * w * cos(w * t)) - X); const c = 2 * PI * sin(a * RD) * K(X); if (i > N && c > best[0]) best = [c, a]; } near(num('g.' + n), best[0], 0.012, 'one equation ' + k); near(num('g.al' + n), best[1], 0.25, 'one equation, angle ' + k); });
  const T = r => 0.0815 * exp(-7 / 9 * log(r)) + 4.24; { const r = 100 * RD * 0.0125; shown('e3.r', r); shown('e3.T', T(r)); shown('e3.t', T(r) / 40); shown('e3.d', 2.5 * T(r)); }
  shown('p1.V', 80); shown('p1.w', 100 / 3); shown('p1.k', 1 / 12); shown('p1.q', 6.25); { const c = 2 * PI * sin(17 * RD); shown('p2.c', c); let a = 0, b = 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (c * K(m) < 1.15) a = m; else b = m; } shown('p2.X', a); const t = 0.9 / 15.2, w = 20 / 3; shown('p3.t', t); shown('p3.w', w); shown('p3.T', 2 * PI / w); shown('p3.f', t * w / 2 / PI);
    const r = PI / 3 / 120, d = T(r) / 60; shown('p4.r', r); shown('p4.T', T(r)); shown('p4.t', d); shown('p4.a', 13 + 60 * d); const W = PI * 5 * RD * 0.015; shown('p5.W', W); shown('p5.E', 375 * W); shown('p5.z', -0.015 / (5 * RD)); const s = 4.24 * log(2.25), L = 2 * PI * sin(20 * RD); shown('p6.t', s); shown('p6.K', K(0.5)); shown('p6.c', L * K(0.5)); shown('p6.i', L * K(0.1));
    answers([[80, 1 / 12], [a], [t, t * w / 2 / PI], [d, 13 + 60 * d], [-0.015 / (5 * RD), 375 * W], [s, L * K(0.5)]], 3e-3); }
};
