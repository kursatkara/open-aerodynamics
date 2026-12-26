/* Real airfoils: flat-plate relations by integration, the drag from another integral method, Howarth's flow from a solution of the
   boundary-layer equations by finite differences, and the data tables. */
module.exports = ({ AF, BL, POLARS, FIG, near, num, shown, mid, answers }) => {
  const { sqrt, log10, log, exp, abs, max, min, hypot } = Math, D = Math.PI / 180;
  const Re1 = 50 * 1.2 / 1.46e-5; shown('e1.Re', Re1 / 1e6); shown('e1.x', 0.146); shown('e1.d', 1200 * 0.37 * exp(-log(Re1) / 5)); shown('e1.lam', 6000 / sqrt(Re1)); shown('e1.ds', 1200 * 0.37 * exp(-log(Re1) / 5) * mid(s => 1 - s ** (1 / 7), 0, 1, 20000), 0.06); shown('e1.p', 37 * exp(-log(Re1) / 5));
  // the averages of the friction laws
  near(mid(x => 2 * 0.664 * sqrt(1 / 1e6), 0, 1, 10) , BL.lam.CF(1e6), 1e-6, 'laminar plate'); near(2 * num('e2.th') * 2 * num('e2.u') ** num('e2.n'), num('e2.cd'), 1.5e-4, 'example 2'); near(num('e2.n'), (num('e2.H') + 5) / 2, 0.006, 'exponent'); near(num('e2.cd'), 0.00811, 3e-4, 'drag against Ladson'); shown('e2.plate', 0.148 / 6e6 ** 0.2); near(num('e2.f'), num('e2.cd') / num('e2.plate'), 0.02, 'ratio to the plate');
  // inviscid lift of the finer panel model, against test points near 4 and 8 degrees
  { const A = AF.panels(AF.naca(0, 0.4, 0.12).outline(240)); for (const [a, al, cl] of [[4, 4.11, 0.4397], [8, 8.08, 0.8701]]) near(num('l.' + a), 100 * (A.at(al * Math.PI / 180).cl / cl - 1), 1.5, 'inviscid lift against Ladson at ' + a); }
  near(num('e2.x'), 0.975, 0.006, 'end of the calculation'); near(num('e2.cd'), POLARS.data['0012 6 trip'].a0.cd, 3e-4, 'drag against the coupled method');
  // Howarth's flow ue = 1 - x by finite differences (implicit marching in x, y in units of sqrt(νL/U)): separation at x = 0.120
  { const n = 400, h = 0.02, m = 0.0005; let u = Float64Array.from({ length: n + 1 }, (_, j) => 1), x = 0.002; { const b = BL.similar(0); for (let j = 0; j <= n; j++) u[j] = b.u(j * h / sqrt(x)) * (1 - x); }
    let xs = NaN; while (x < 0.14) { const x1 = x + m, ue = 1 - x1, w = u.slice(); let ok = true; for (let k = 0; k < 12; k++) { let v = 0; const a = [], b = [], c = [], d = []; for (let j = 1; j < n; j++) { v -= h * ((w[j] - u[j]) + (w[j - 1] - u[j - 1])) / 2 / m; a.push(-v / (2 * h) - 1 / (h * h)); b.push(w[j] / m + 2 / (h * h)); c.push(v / (2 * h) - 1 / (h * h)); d.push(w[j] * u[j] / m - ue); } d[n - 2] -= c[n - 2] * ue; for (let i = 1; i < n - 1; i++) { const f = a[i] / b[i - 1]; b[i] -= f * c[i - 1]; d[i] -= f * d[i - 1]; } let q = 0; for (let i = n - 2; i >= 0; i--) { q = (d[i] - (i < n - 2 ? c[i] * q : 0)) / b[i]; w[i + 1] = q; } w[n] = ue; w[0] = 0; }
      const slope = (4 * w[1] - w[2]) / (2 * h); if (!(slope > 0.01)) { xs = x1; break; } u = w; x = x1; } near(xs, 0.12, 0.003, 'separation of Howarth’s flow'); }
  shown('how', 1 - (0.09 / 0.075 + 1) ** (-1 / 6)); shown('e3.L', 1.3 * 0.7 / 0.38); shown('e3.x', 0.3 + num('how') * 2.3947, 0.006); shown('e3.u', 1.3 * (1 - num('how')), 0.006);
  const T = POLARS.data['0012 6 trip'], F = POLARS.data['2412 6 free'].a1, G = POLARS.data['2412 6 trip'].a1;
  for (const a of [0, 8, 14]) { const q = T['a' + a]; shown(`d.f${a}`, q.cf); shown(`d.p${a}`, q.cd - q.cf); } shown('d.share', 100 * T.a0.cf / T.a0.cd); shown('b.free', F.cd); shown('b.trip', G.cd); shown('b.x', 100 * F.xt[0]); shown('b.gain', 100 - 100 * F.cd / G.cd); shown('b.x6', 100 * POLARS.data['2412 6 free'].a6.xt[0]);
  // friction of the coupled solution from its own profiles, by the friction law of Ludwieg and Tillmann
  { const q = T.a0, cf = POLARS.x.map((x, i) => 0.246 * 10 ** (-0.678 * q.up[2][i]) * (6e6 * q.up[0][i] * q.up[1][i] * 1e-4) ** -0.268 * q.up[0][i] ** 2); let s = 0; for (let i = 1; i < cf.length; i++) if (POLARS.x[i] > 0.05) s += (cf[i] + cf[i - 1]) / 2 * (POLARS.x[i] - max(0.05, POLARS.x[i - 1])); near(2 * s, q.cf, 0.0007, 'friction drag'); }
  shown('s.max', 1.6347); shown('s.a', 17.24); shown('s.after', 1.1886); shown('s.cd0', 0.02519); shown('s.cd1', 0.25194);
  // separation with other panels
  for (const a of [8, 12, 16]) near(num(`sep.${a}`), 100 * BL.around({ pts: AF.panels(AF.naca(0.02, 0.4, 0.12).outline(200)).at(a * D).mid }, 1e6, 1)[0].off, 3, 'separation point');
  shown('re.f', 100 * (1 - exp(-log(6) / 5))); shown('y1', 1e6 / (6e6 * sqrt(0.00175))); shown('y1n', 6e6 * sqrt(0.00175)); shown('c.wr', exp(13 / 7 * Math.LN10)); shown('c.dns', exp(37 / 14 * Math.LN10));
  const cf3 = 0.074 / 3e6 ** 0.2, sy = (t, H) => 2 * t * exp((H + 5) / 2 * log(0.93));
  // problem 7 by integration of the momentum equation
  let th = 0.0008; for (let i = 0; i < 20000; i++) { const u = 1.3 - 0.4 * (i + 0.5) / 20000; th *= 1 + 3.6 * 0.4 / 20000 / u; }
  answers([[2.5, 185 / 1e6 ** 0.2], [2 * cf3, 2 * (cf3 - 1743 / 3e6)], [sy(0.0018, 1.5) + sy(0.0012, 1.45)], [1 - (0.877 * 1.6) ** 2, 1 - 0.877 ** 2], [sqrt(2400 / 1.8375), sqrt(2400 / 1.47)], [2205 * 1.2 * 0.0065, 2205 * 1.2 * 0.002 * 60], [th / 0.0008, th], [99 * sqrt(0.0015), 15 / (99 * sqrt(0.0015)), 0.45 / (99 * sqrt(0.0015))]]);
  shown('p1.l', 2.5); shown('p1.t', 11.673); shown('p2.C', cf3); shown('p2.D', 0.000581); shown('p2.t', 2 * cf3); near(num('p2.m'), 2 * (cf3 - 0.000581), 2e-5, 'transition'); shown('p3.a', sy(0.0018, 1.5)); shown('p3.b', sy(0.0012, 1.45)); shown('p3.cd', sy(0.0018, 1.5) + sy(0.0012, 1.45));
  shown('p4.u', 1.6 * 0.8768); shown('p4.c', 1 - (1.6 * 0.8768) ** 2); shown('p4.cp', 1 - 0.8768 ** 2); shown('p5.a', 36.14); shown('p5.b', 40.406); shown('p6.q', 2205); shown('p6.D', 17.199); shown('p6.P', 317.52); shown('p7.g', th / 0.0008); shown('p7.t', th); shown('p8.ut', 3.8343); shown('p8.y', 3.9121); shown('p8.w', 0.11736);
};
