/* Delaying transition: thickness, growth and the reflection of sound come from the matrix method with Chebyshev points, which is the notebook's
   (values in delaying-high-speed-transition.json). N factors are summed here again with small steps in R, from the tables read by straight
   lines, and the rest is worked by hand. */
module.exports = ({ near, shown, num, answers, GROWTH, POROUS }) => {
  const { sqrt, exp, log, PI, max, abs } = Math, NB = require('./delaying-high-speed-transition.json');
  shown('d.1', NB.d[0]); shown('d.6', NB.d[1]); shown('d.2', NB.d[2]); ['g.a', 'g.b', 'g.c', 'g.d'].forEach((k, i) => shown(k, NB.g[i])); shown('r.a', NB.refl[0]); shown('r.b', NB.refl[1]);
  // points of the table for porous walls against the matrix method: [w, R, s, phi, growth]
  for (const [w, R, s, phi, g] of NB.table) near(POROUS.set[w].g[POROUS.phi.indexOf(phi)][POROUS.R.indexOf(R)][Math.round((s - POROUS.s[0]) * 10)] / 1e4, g, 1.5e-4, `growth at wall ${w}, R ${R}, s ${s}, open share ${phi}`);
  /* ---------- N factors: the table in s and R by straight lines, both for smooth and porous walls ---------- */
  const line = (rows, Rs, s0, ds, R, s) => { let i = Rs.findIndex(r => r > R) - 1; if (i < 0) i = R < Rs[0] ? 0 : Rs.length - 2; const t = Math.min(1, max(0, (R - Rs[i]) / (Rs[i + 1] - Rs[i]))), q = (s - s0) / ds, j = Math.floor(q), at = i => { const a = rows[i][j], b = rows[i][j + 1]; return a == null || b == null ? (j < 8 ? -0.01 : -0.03) : (a + (q - j) * (b - a)) / 1e4; }; return j < 0 ? 0 : j > rows[0].length - 2 ? -0.03 : (1 - t) * at(i) + t * at(i + 1); };
  const rate = ({ w, phi }, F, R) => { const q = GROWTH.set[`6,${w}`], s = F * R * q.d; if (!phi) return line(q.g, GROWTH.R, GROWTH.s[0], GROWTH.s[1] - GROWTH.s[0], R, s) / q.d; return line(POROUS.set[w].g[Math.round(phi * 10)], POROUS.R, POROUS.s[0], 0.1, R, s) / q.d; };
  const run = (wall, F) => { let N = 0; const l = []; for (let R = 320; R < 2890; R += 2) { const x = 3 * R * R / 1e6; N = max(0, N + 12 * rate(wall(x), F, R)); l.push([x, N]); } return l; }, top = l => max(...l.map(q => q[1])), all = o => () => ({ w: 1, phi: 0, ...o }), strip = (c, o) => x => ({ w: 1, phi: 0, ...(x >= c - 0.75 && x < c + 0.75 ? o : {}) });
  const reach = (wall, n) => { let x = Infinity; for (let F = 0.35e-4; F < 4e-4; F *= 1.055) { const q = run(wall, F).find(q => q[1] >= n); if (q) x = Math.min(x, q[0]); } return x; };
  const about = (k, value, tol) => near(num(k), value, tol, k);
  about('f.a', reach(all({}), 10), 0.4); about('f.b', reach(all({ phi: 0.2 }), 10), 0.4); about('f.c', reach(all({ w: 0.2 }), 10), 0.2); about('f.6', reach(all({ w: 0.6 }), 10), 0.3); about('f.e', reach(all({ w: 0.2, phi: 0.1 }), 10), 0.7); about('f.d', reach(all({ w: 0.2, phi: 0.2 }), 10), 1); near(num('f.k'), num('f.d') / num('f.c'), 0.05, 'f.k');
  about('e.p', reach(all({}), 5), 0.2); about('e.a', reach(strip(3.5, { w: 0.6 }), 10), 0.5); about('e.b', reach(strip(3.5, { w: 0.6 }), 5), 0.25);
  { const l = run(all({}), 1e-4), t = top(l); about('w.N', t, 0.25); about('w.e', l.find(q => q[1] === t)[0], 0.3); let b = [0, 0]; for (let R = 800; R < 1800; R += 2) { const g = rate({ w: 1, phi: 0 }, 1e-4, R); if (g > b[0]) b = [g, 3 * R * R / 1e6]; } about('w.p', b[1], 0.15); }
  // one wave and a strip: this sum, and the notebook's with its own growth rates
  [['s.a', 3.5, { w: 0.6 }, 1], ['s.b', 6, { w: 0.6 }, 2], ['q.a', 4.5, { phi: 0.3 }, 3], ['q.b', 2, { phi: 0.3 }, 4]].forEach(([k, c, o, i]) => { about(k, top(run(strip(c, o), 1e-4)), 0.3); near(num(k) - num('w.N'), NB.N[i] - NB.N[0], 0.15, k + ' against the notebook'); }); near(num('s.x'), exp(num('w.N') - num('s.a')), 0.6, 's.x'); near(num('s.y'), exp(num('s.b') - num('w.N')), 0.9, 's.y');
  /* the numbers quoted in the playground */
  { const cold = o => x => ({ w: 0.2, phi: 0, ...o(x) }), P = { phi: 0.2 }; near(reach(strip(6, { w: 0.6 }), 10), 7.2, 0.3, 'playground: the wrong place'); near(reach(cold(() => P), 10), 24.2, 1, 'playground: pores everywhere'); near(reach(cold(x => (x > 5 ? P : {})), 10), 24.2, 1, 'playground: pores after 5 million'); near(reach(cold(() => P), 5), 8, 0.6, 'playground: N = 5 with pores'); near(reach(cold(x => (x > 5 ? P : {})), 5), 2.3, 0.2, 'playground: N = 5, pores after 5 million');
    near(top(run(x => (x >= 2.75 && x < 4.25 ? { w: 0.6, phi: 0 } : { w: 1, phi: x >= 4.3 && x < 6.3 ? 0.3 : 0 }), 1e-4)), 4.6, 0.3, 'playground: both strips'); }
  shown('r.r', 1000 / 20e6 * 1e6); shown('r.h', 10000 / 20e6 * 1000); shown('o.c', log(10)); shown('o.m', log(14)); shown('o.b', log(270));
  /* practice */
  const R1 = 2.4 / 1e-4 / 19.5, R2 = 1.8 / 1e-4 / 9.95, n = 0.2 / (PI * 0.01 ** 2), a = T => sqrt(1.4 * 287 * T), h = T => a(T) / 4 / 250e3 * 1000, heat = x => x + 4 * (1 - x), pts = 0.4 / 0.003 * 20 * 60 * 300 / 1e6;
  shown('p1.R', R1); shown('p1.x', 3 * R1 * R1 / 1e6); shown('p1.S', R2); shown('p1.y', 3 * R2 * R2 / 1e6); shown('p2.n', log(270)); shown('p2.f', 270 / 140); shown('p3.r', 1000 / 10e6 * 1e6); shown('p3.h', 10000 / 10e6 * 1000); shown('p3.n', n); shown('p4.a', a(430)); shown('p4.h', h(430)); shown('p4.b', a(86)); shown('p4.k', h(86)); shown('p5.a', heat(0.4)); shown('p5.b', heat(0.8)); shown('p5.r', 100 * (1 - heat(0.8) / heat(0.4))); shown('p6.a', pts); shown('p6.b', 0.75 * pts + 16 * pts / 4);
  answers([[3 * R1 * R1 / 1e6, 3 * R2 * R2 / 1e6], [log(270), 270 / 140], [100, 1, n], [h(430), h(86)], [100 * (1 - heat(0.8) / heat(0.4))], [pts, 4.75 * pts]]);
};
