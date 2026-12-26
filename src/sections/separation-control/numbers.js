/* Every number quoted in this section, written as {{v:name}}. tools/numbers/separation-control.js checks them by another route. */
module.exports = ({ FIG, CT }) => {
  const { f, sepc: { run, last } } = FIG, { PI, sqrt } = Math, NU = 1.5e-5, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  // Howarth's flow U = V(1 - x/L): place where 0.45((1-x)^-6 - 1)/6 = 0.09 (Thwaites), and the solution of the equations
  const xs = 1 - (1 + 6 * 0.09 / 0.45) ** (-1 / 6), how = q => CT.layer({ U: x => 1 - x, vw: () => -q, dx: 5e-4 }).sep;
  put('e1.x', xs, 3); put('e1.mm', 1000 * xs, 0); put('e1.th', 1000 * sqrt(0.09 * NU * 1 / 20), 2); put('e1.vw', 1000 * sqrt(NU * 20), 0); put('e1.part', 100 * sqrt(NU * 20) / 20, 2); put('e1.one', 1000 * how(1), 0); put('e1.two', 1000 * how(2), 0);
  [['all', 0, 1], ['best', 0.3, 0.5], ['late', 0.4, 0.5]].forEach(([k, a, b]) => put('w.' + k, run(0.5, 0.2 / (b - a), a, b).sep, 2)); put('w.no', run(0.5, 0).sep, 2);
  put('e2.d', 1000 * NU / 0.005, 1); put('e2.re', 50 * NU / 0.005 / NU, 0); put('e2.cf', 2 * 0.005 / 50 * 1e4, 1); put('e2.Q', 0.005 * 1000, 0); put('e2.min', 50 / 54382 * 1000, 2);
  { const h = 0.02, V = 50, a = 16 * PI / 180, G = 2 * h * V * a, s = 0.05, w = 2 * G / PI * (1 / s - s / (s * s + 16 * h * h)); put('e3.G', G, 2); put('e3.w', w, 1); put('e3.x', V / w * h * 100, 0); put('e3.n', V / w, 0); }
  { const V = 34.6, L = 0.77 * V / 138.5; put('e4.L', L, 3); put('e4.c', L / 0.42, 2); }
  put('b0', last(0), 3); put('b1', last(1), 2); put('b2', last(2), 2); put('m0', last(0) / (2 - last(0)), 3); put('m1', last(1) / (2 - last(1)), 2);
  put('e5.pump', 2e-4 / 0.7 * 1e4, 1); put('e5.r', 0.003 / (2e-4 / 0.7), 0);
  const need = b => { let lo = 0, hi = 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (last(m) > b) lo = m; else hi = m; } return (lo + hi) / 2; };
  put('p1.x', 500 * xs, 1); put('p1.th', 1000 * sqrt(0.09 * NU * 0.5 / 30), 2);
  put('p2.d', 1000 * NU / 0.004, 2); put('p2.re', 40 / 0.004, 0); put('p2.cf', 2 * 0.004 / 40 * 1e4, 1);
  { const h = 0.005, V = 30, G = 2 * h * V * 0.25, s = 0.015, w = 2 * G / PI * (1 / s - s / (s * s + 16 * h * h)); put('p3.G', G, 3); put('p3.w', w, 2); put('p3.x', 1000 * h * V / w, 0); }
  put('p4.f', 50 / 0.3, 0); put('p4.U', 50 * sqrt(0.001 / 0.002), 1);
  { const s = need(-0.5); put('p5.s', s, 2); put('p5.v', 1000 * s * sqrt(0.4 * NU * 20 / 0.5), 1); }
  put('p6.c', 3e-4 * 1.4 / 0.7 * 1e4, 1); put('p6.s', (0.003 - 3e-4 * 1.4 / 0.7) * 1e4, 0);
  return v;
};
