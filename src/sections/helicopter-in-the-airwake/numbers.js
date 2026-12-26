/* Every number quoted in this section, written as {{v:name}}. tools/numbers/helicopter-in-the-airwake.js checks them by another route. */
module.exports = ({ FIG, SHIP: S }) => {
  const { f, dr: { rot, pct, P, limit, mid, worst, SEA, moved, quiet } } = FIG, { sqrt, abs, PI, atan } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, U = 15, G = S.gain(), W = S.HELO.m * S.HELO.g;
  const erf = x => { let s = 0; const n = 400; for (let i = 0; i < n; i++) s += Math.exp(-(((i + 0.5) / n * x) ** 2)); return 2 / sqrt(PI) * s * x / n; }, J1 = x => { let s = 0; for (let i = 0; i < 400; i++) { const p = PI * (i + 0.5) / 400; s += Math.cos(p - x * Math.sin(p)); } return s / 400; };
  { const w = rot('a0', 0, 'T'); put('t.w', w, 3); put('t.wm', w * U, 2); put('t.k', G, 0); put('t.dT', G * w * U / 1000, 1); put('t.p', abs(pct(w, U)), 0); put('t.p15', abs(pct(rot('a15', -2, 'T'), U)), 0); put('t.acc', abs(G * w * U) / S.HELO.m, 1); }
  { const a = rot('a0', -2.5, 'V'), b = rot('a0', 0, 'V'), p = P('a0', -2.5, U), q = P('a0', 0, U); put('p.Vo', a, 2); put('p.Vi', b, 2); put('p.vh', S.vh(), 1); put('p.vo', S.vi(a * U, rot('a0', -2.5, 'T') * U), 1); put('p.vi', S.vi(b * U, rot('a0', 0, 'T') * U), 1); put('p.Po', p / 1000, 2); put('p.Pi', q / 1000, 2); put('p.r', 100 * (q / p - 1), 0); { const x = rot('a15', 0, 'V'); put('p.V15', x, 2); put('p.P15', P('a15', 0, U) / 1000, 2); } put('p.P0', S.power(0) / 1e6, 2); }
  put('a.pt', 100 * mid('a0'), 0); put('a.p0', 100 * mid('a0'), 0); put('a.t0', 100 * rot('a0', 0, 'T', 1), 1); put('a.tt', 100 * rot('t0', 0, 'T', 1), 1); put('a.t30', 100 * rot('a30', 0, 'T', 1), 1);
  put('l.f', 0.2 * U / 6.1, 1); put('l.s0', mid('a0'), 3); put('l.U', 1.75 / mid('a0'), 1); put('l.kn', limit(mid, 0), 0); put('l.w30', limit(worst, 30), 0);
  { const s = 2 * PI * SEA.s / SEA.T; put('d.s', s, 2); put('d.p', 100 * erf(0.5 / sqrt(2) / s), 0); put('d.q', 100 * quiet(moved).reduce((a, q) => a + q[1] - q[0], 0) / 120, 0); }
  { const t = S.HELO.m / G, s = rot('a30', 0, 'T', 1) * U; put('h.tau', t, 1); put('h.h1', S.heave(1, 0.7).h, 2); put('h.c', S.heave(0.5, 2).pilot / S.heave(0.5, 0.7).pilot, 1); put('h.lo', S.heave(0.1, 0.7).h, 1); put('h.hi', S.heave(0.01, 0.7).h, 1); put('h.f', 0.2, 1); put('h.r', 10 * S.heave(0.3, 2).pilot / S.heave(0.03, 2).pilot, 0); put('h.s', s, 2); put('h.a', s / t, 2); put('h.g', 100 * s / t / 9.81, 1); }
  put('c.U', 3 * S.vh(), 0);
  // problems
  { const A = PI * 6.4 ** 2, k = 1.225 * A * 218 * 0.08 * 5.7 / 4; put('q1.k', k, 0); put('q1.T', 1.2 * k / 1000, 2); put('q1.p', 100 * 1.2 * k / (5000 * 9.81), 1); }
  { const x = sqrt((-256 + sqrt(256 * 256 + 4 * 144 * 144)) / 2); put('q2.v', x, 2); put('q2.P', 60 * 1.2, 0); }
  { const g = l => { const k = 2 * PI * 8 / l; return abs(2 * J1(k) / k); }; put('q3.a', g(16), 2); put('q3.b', g(64), 2); put('q3.k1', PI, 2); put('q3.k2', PI / 4, 3); }
  put('q4.U', 1.75 / 0.14, 1); put('q4.kn', 1.75 / 0.14 / 0.5144, 1); put('q4.s', 0.14 * 20 * 0.5144, 2);
  { const s = 2 * PI * 0.5 / 8; put('q5.s', s, 3); put('q5.v', 1.5 + 2 * s, 2); }
  { const h = S.heave(0.3, 1, 0.7, 1.4), w = 2 * PI * 0.3; put('q6.w', w, 3); put('q6.re', 1 - w * w, 2); put('q6.im', w * (1 / 1.4 + 1.4), 2); put('q6.h', h.h, 3); put('q6.c', h.pilot, 2); }
  return v;
};
