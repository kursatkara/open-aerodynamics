/* Every number quoted in this section, written as {{v:name}}. tools/numbers/flow-over-a-flight-deck.js checks them by another route. */
module.exports = ({ FIG, SHIP: S }) => {
  const { f, dr: { peak, SHIPS } } = FIG, { atan, PI, sqrt, abs, max, min } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, c = S.C.a0, ln = (n, i, s) => S.line('a0', n, i, s);
  [100, 200, 400, 500].forEach(R => put('r' + R, S.reattach(R), 1)); put('r100b', S.reattach(100), 2); put('r200b', S.reattach(200), 2); put('r400b', S.reattach(400), 2);
  put('roof0', S.S.roof[6][0], 1); put('roof1', S.S.roof[6][1], 1); { const [a, b, d] = S.S.xr3[4]; put('g10', a, 2); put('g20', b, 2); put('g40', d, 2); }
  { const nu = 1.5e-5; put('e1.u', 100 * nu / (2 * 0.01), 3); put('e1.x', S.reattach(100) * 10, 0); put('e1.u4', 400 * nu / 0.02, 2); }
  put('xr', c.xr, 1); put('umin', -100 * c.umin, 0); put('xrf', S.C.b0.xr, 1); put('xrb', c.xr, 2); put('xrm', c.xr * 6, 1); put('cp', c.cp[2], 2); put('cpm', -0.5 * 1.225 * 225 * c.cp[2], 0);
  // across the deck at z = 1.25 H, landing spot at x = 2.25 H
  put('u.o', ln('across', 0, -2.25), 2); put('u.i', ln('across', 0, 0) + 1e-6, 2); put('w.i', -ln('across', 2, 0), 2); put('w.o', -ln('across', 2, -2.25), 2); put('w.m', -min(...c.across.map(p => p[2])), 2); put('su', 100 * ln('across', 3, 0), 0); put('sw', 100 * ln('across', 5, 0), 0); put('su.o', 100 * ln('across', 3, -2.25), 0);
  const U = SHIPS.U, du = (ln('across', 0, -2.25) - ln('across', 0, 0)) * U, w = -ln('across', 2, 0) * U; put('p.du', du, 1); put('p.w', w, 1); put('p.sw', ln('across', 5, 0) * U, 1); put('p.eps', atan(-ln('across', 2, 0) / ln('across', 0, 0)) * 180 / PI, 0);
  { const b = (y, i) => S.line('b0', 'across', i, y); put('u.f', b(0, 0), 2); put('w.f', -b(0, 2), 2); put('p.duf', (b(-2.25, 0) - b(0, 0)) * U, 1); put('p.wf', -b(0, 2) * U, 1); }      // the finer mesh
  const st = peak('a0', 'fw'); put('st', st, 2); put('f', st * U / SHIPS.H, 2); put('t', SHIPS.H / U / st, 1); put('b0', 0.2 * SHIPS.H / U, 2); put('b1', 2 * SHIPS.H / U, 1);
  { const band = n => { let a = 0, t = 0; c[n].forEach((q, i) => { const x = (i + 1) * c.df, s = q / x; t += s; if (x >= 0.08 && x <= 0.8) a += s; }); return 100 * a / t; }; put('in', band('fw'), 0); }
  put('T', 130 * SHIPS.H / U, 0); put('hour', 130 * SHIPS.H / U / 60, 1);
  { const l = c.sway, m = l.reduce((a, b) => a + b, 0) / l.length, d = l.map(x => x - m), q = d.reduce((a, b) => a + b * b, 0); let T = 0.5; for (let k = 1; k < d.length; k++) { let r = 0; for (let i = 0; i + k < d.length; i++) r += d[i] * d[i + k]; if (r < 0) break; T += r / q; } put('Tl', 5 * S.DT * T, 0); }
  // problems
  put('q1.re', 0.01 * 0.02 / 1e-6, 0); put('q1.x', S.reattach(200) * 10, 1);
  put('q2.s', 0.22 * 20 / 6, 3); put('q2.m', 0.22 * 10 / 0.06, 1); put('q2.r', (10 / 20) * (6 / 0.06), 0); put('q2.R', 20 * 6 / 1.5e-5 / 1e6, 0); put('q2.Rm', 10 * 0.06 / 1.5e-5 / 1e4, 0);
  put('q3.w', 0.08 * 18, 2); put('q3.e', atan(0.08 / 0.87) * 180 / PI, 2);
  put('q4.t', 2.25 * 6 / 1.5, 1); put('q4.u', (1.09 - 0.87) * 15, 2); put('q4.a', (1.09 - 0.87) * 15 / 9, 3);
  put('q5.t', 2 * (0.15 / 0.01) ** 2, 0); put('q5.s', 450 * 6 / 15, 0);
  put('q6.w', (1.5) ** 4, 2); put('q6.c', 1.5 ** 3, 2);
  return v;
};
