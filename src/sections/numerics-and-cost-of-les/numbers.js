/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/numerics-and-cost-of-les.js compares them with independent calculations. */
module.exports = ({ FIG, SCHEMES }) => {
  const { f } = FIG, { sqrt, PI, sin } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, a = SCHEMES.points('c2', 0.01), b = SCHEMES.points('c4', 0.01);
  put('e1.x', 2 * PI / a, 3); put('e1.a', a, 1); put('e1.b', b, 1); put('e1.c', SCHEMES.points('k6', 0.01), 1); put('e1.r', (a / b) ** 3, 0);
  { const u = [3, 2, 1, 0], s = g => -u.reduce((t, w, i) => t + g(w, u[(i + 1) % 4], u[(i + 3) % 4]), 0); put('e2.a', s((w, p, m) => w * w * (p - m) / 2), 0); put('e2.d', s((w, p, m) => w * (p * p - m * m) / 4), 0); }
  { const s = 0.001 ** 2 * 200, d = SCHEMES.k('u3', PI / 4).im * 0.2 / (PI / 4) ** 2; put('e3.s', s, 4); put('e3.a', 0.1, 2); put('e3.ra', 0.1 / s, 0); put('e3.b', d, 4); put('e3.rb', d / s, 0); }
  { const p = SCHEMES.asymptotic(2, 10, 0.05), q = SCHEMES.asymptotic(4, 10, 0.05); put('e4.a', p, 1); put('e4.b', q, 1); put('e4.k', 2 * PI * (20 * PI / 2100 / 0.05) ** (1 / 6), 1); put('e4.r', Math.round((p / q) ** 4 / 50) * 50, 0); }
  { const top = s => { let m = 0; for (let x = 0; x < PI; x += 1e-4) m = Math.max(m, SCHEMES.k(s, x).re); return m; }; [['a', 'c2'], ['b', 'c4'], ['c', 'k6']].forEach(([n, s]) => { const m = top(s); put('t.k' + n, m, 2); put(`t.${n}3`, sqrt(3) / m, 2); put(`t.${n}4`, sqrt(8) / m, 2); }); }
  { const r = SCHEMES.run({ cells: 5e7, h: 0.25, U: 15, a: 340, T: 600, rate: 2e8 }), q = SCHEMES.run({ cells: 5e7, h: 0.25, U: 15, a: 100, T: 600, rate: 2e8 }); put('e5.a', r.dt * 1e3, 3); put('e5.b', 250 / 15, 1); put('e5.r', 355 / 15, 0); put('e7.n', r.steps / 1e3, 0); put('e7.u', r.updates / 1e13, 2); put('e7.h', r.hours, 0); put('e7.s', q.hours, 0); }
  put('e6.r', 3.35 / 4, 2); put('e6.n', 200, 0); put('e6.a', 12, 0); put('e6.o', 128 * 64 * 64 * 9000 / 647 / 1e6, 0);     // canyon run of tools/les: 9000 steps of 128 x 64 x 64 cells in 647 s on one core
  { const x = PI / 5, e = 1 - sin(x) / x; put('p1.e', 100 * e, 1); put('p1.b', 5 * e, 2); } put('p2.k', 0.5, 1); put('p2.l', 20, 0); put('p3.n', 0.075, 3); put('p3.r', 5000, 0); put('p4.a', SCHEMES.asymptotic(2, 20, 0.1), 0); put('p4.b', SCHEMES.asymptotic(6, 20, 0.1), 1);
  put('p5.t', sqrt(8) / 1.372 * 0.002 / 374 * 1e6, 1); put('p5.r', 11, 0); put('p6.h', 8e13 / 2.5e8 / 3600, 0); put('p6.f', 16 * 8e13 / 2.5e8 / 3600, 0);
  return v;
};
