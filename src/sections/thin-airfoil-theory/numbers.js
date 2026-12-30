/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/check-numbers.js compares the relations behind them with independent integrations. */
module.exports = ({ AF, FIG }) => {
  const { f, thin: { flapTheory, FORCE, MEASURED, LIN } } = FIG, { PI, sin, cos, acos, sqrt } = Math, D = PI / 180, RHO = 1.225, v = {};
  const put = (k, x, d) => { v[k] = f(x, d); };
  { const c = 2, V = 50, a = 4 * D, q = RHO * V * V / 2, cl = 2 * PI * a, t = acos(1 - 0.5), g = 2 * a * V * (1 + cos(t)) / sin(t);           // example 1
    put('e1.a', a, 5); put('e1.cl', cl, 4); put('e1.q', q, 1); put('e1.L', q * c * cl, 0); put('e1.cmle', -cl / 4, 4); put('e1.M', -q * c * c * cl / 4, 0); put('e1.G', cl * V * c / 2, 2); put('e1.g', g, 2); put('e1.dp', RHO * V * g, 0); put('e1.dcp', 2 * g / V, 3); }
  { const T = AF.thin(4 * D, 0.02, 0.4), I0 = 4 * D - T.A[0];                                                                                 // example 2, NACA 2412
    put('e2.tp', T.tp, 4); put('e2.I0', I0 * PI, 4); put('e2.A0', T.A[0], 4); put('e2.A1', T.A[1], 4); put('e2.A2', T.A[2], 4); put('e2.a0', T.a0 / D, 2); put('e2.cl', T.cl, 3); put('e2.cm', T.cm, 3); put('e2.xcp', T.xcp, 3); put('e2.ideal', I0 / D, 2); put('e2.cs', 2 * PI * T.A[0] ** 2, 4);
    const S = AF.thin(4 * D, 0, 0.4); put('e2.sym', S.cl, 3); put('e2.gain', 100 * (T.cl / S.cl - 1), 0); }
  { const T = flapTheory(0, 0.8, 10 * D); put('e3.th', T.th, 4); put('e3.tau', T.tau, 3); put('e3.tau%', 100 * T.tau, 0); put('e3.dcl', T.dcl, 3); put('e3.cm', T.dcm, 3); put('e3.eq', 10 * T.tau, 1); put('e3.xcp', 0.25 - T.dcm / T.cl, 3); }
  { const B = AF.panels(AF.naca(0, 0.4, 0.12).outline(200)), s = (B.at(2 * D).cl - B.at(-2 * D).cl) / 4, t = 2 * PI * D, stall = FORCE.reduce((a, b) => (b[1] > a[1] ? b : a)), after = FORCE[FORCE.indexOf(stall) + 1];   // measurement
    put('d.th', t, 4); put('d.pan', s, 4); put('d.meas', MEASURED, 4); put('d.n', LIN.length, 0); { const q = FORCE.find(q => q[0] === 2.15), T = 2 * PI * q[0] * D, m = k => LIN.reduce((s, q) => s + q[k], 0) / LIN.length; put('d.m2', q[1], 4); put('d.t2', T, 4); put('d.e2', 100 * (T / q[1] - 1), 1); put('d.c0', m(1) - MEASURED * m(0), 3); } put('d.a0', LIN[0][0], 2); put('d.a1', LIN[LIN.length - 1][0], 2); put('d.pan%', 100 * (s / MEASURED - 1), 0); put('d.th%', 100 * (t / MEASURED - 1), 1); put('d.max', stall[1], 2); put('d.amax', stall[0], 1); put('d.after', after[1], 2); put('d.cd0', stall[2], 3); put('d.cd1', after[2], 2); put('d.ten', 100 * (2 * PI * 10.1 * D / 1.0775 - 1), 0); put('d.jk', 4 / (3 * sqrt(3)), 2); put('d.jk12', 100 * 4 / (3 * sqrt(3)) * 0.12, 0); }
  put('half%', 100 * (0.5 + 1 / PI), 0); put('deg', 2 * PI * D, 4);
  /* practice */
  { const c = 1.2, V = 40, q = RHO * V * V / 2, cl = 2 * PI * 3 * D; put('p1.q', q, 0); put('p1.cl', cl, 4); put('p1.L', q * c * cl, 1); put('p1.M', -q * c * c * cl / 4, 1); }
  { const a = 0.8 / (2 * PI) / D; put('p2.d', a, 2); put('p2.a', a - 2.4, 2); put('p2.cl0', 2 * PI * 2.4 * D, 3); }
  { const t = PI / 3, r = (t + sin(t)) / PI; put('p3.r', r, 4); put('p3.r%', 100 * r, 1); }
  { const T = AF.thin(2 * D, 0.03, 0.5); put('p4.a0', T.a0 / D, 2); put('p4.cl', T.cl, 3); put('p4.cm', T.cm, 4); put('p4.A1', T.A[1], 3); put('p4.xcp', T.xcp, 3); }
  { const T = flapTheory(0, 0.75, 10 * D); put('p5.th', T.th, 4); put('p5.tau', T.tau, 4); put('p5.dcl', T.dcl, 3); put('p5.cm', T.dcm, 4); }
  { const a = 5 * D; put('p7.a', a, 5); put('p7.cl', 2 * PI * a, 4); put('p7.cs', 2 * PI * a * a, 4); }
  return v;
};
