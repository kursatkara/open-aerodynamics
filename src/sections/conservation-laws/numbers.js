/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/conservation-laws.js compares them with independent calculations. */
module.exports = ({ FIG }) => {
  const { f, disk: { induced } } = FIG, { PI, sqrt, sin, cos } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('duct.Q', 0.5 * 10, 1); put('duct.m', 1.225 * 0.5 * 10, 2); put('duct.V', 0.5 * 10 / 0.2, 0);
  put('e1.th', 8 / 6, 2); put('e1.D', 1.225 * 225 * 0.008 / 6, 3);
  { const w = induced(50, 2000 / PI); put('e2.v', w, 2); put('e2.P', 2000 * (50 + w) / 1000, 1); put('e2.eta', 50 / (50 + w), 3); }
  { const p = 499 * (625 - 16), A = PI / 4 * 0.0025, m = 998 * 25 * PI / 4 * 0.0004; put('p1.p', p / 1000, 1); put('p1.m', m, 3); put('p1.pA', p * A, 1); put('p1.dm', 21 * m, 1); put('p1.F', p * A - 21 * m, 1); }
  { const k = 1.225 * 0.01 * 1600; put('p2.mV', k, 1); put('p2.x', k / 2, 2); put('p2.y', k * sin(PI / 3), 2); }
  { const D = 1.225 * 7.65; put('p3.D', D, 2); put('p3.cd', D / (0.5 * 1.225 * 900 * 0.4), 4); put('p3.err', 100 * (9 / 7.65 - 1), 0); }
  { const T = 2 * 9.807, A = PI / 4 * 0.25, w = sqrt(T / (2 * 1.225 * A)); put('p4.T', T, 2); put('p4.A', A, 4); put('p4.v', w, 2); put('p4.P', T * w, 0); }
  { const k = 2 / PI - 0.5; put('p5.k', k, 4); put('p5.th', 5 * k, 3); put('p5.D', 1.225 * 400 * 0.005 * k, 3); }
  put('p6.dp', 25, 0); put('p6.Qm', 10 / 3, 2); put('p6.Q', 10 / 3, 2);
  { const T = 3 * 9.80665, v7 = 150 / T, A = T / (2 * 1.225 * v7 * v7); put('p7.T', T, 2); put('p7.v', v7, 2); put('p7.A', A, 3); put('p7.d', sqrt(A / PI), 3); put('p7.big', 100 * (1 - 1 / 1.1), 0); put('p7.light', 100 * (1 - 0.9 ** 1.5), 0); { const d = sqrt(A / PI); put('p7.e', d, 4); put('p7.a', 150 * d / 0.36, 0); put('p7.b', 150 * d / 0.38, 1); put('p7.c', 150 * d / 0.4, 0); } }
  { const nu = 1.46e-5, Re = 50 / nu; put('ns.a', 2500, 0); put('ns.f', nu * 50, 5); put('ns.Re', Re / 1e6, 1); put('ns.d', 1000 / sqrt(Re), 2); }      // the size of the terms of the Navier–Stokes equations
  return v;
};
