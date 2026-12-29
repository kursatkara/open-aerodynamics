/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/wind-in-cities.js compares them with independent calculations. */
module.exports = ({ FIG, STREETS, URBAN, TOWN, SIMERR }) => {
  const { f, range } = FIG, { abs, max, log, sqrt, ceil } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, D = STREETS.D, at = (d, q, x) => STREETS.at(d, q, x, 0.1), pk = D.map(d => max(...range(0, 1, 0.005).map(q => abs(at(d, 'U', q * d.w)))));
  D.forEach((d, i) => { put('s.u' + i, pk[i], 2); put('s.w' + i, d.we, 3); }); { const d = D[4]; let x = 2; while (at(d, 'U', x) < 0) x += 0.01; put('s.x', x, 1); }
  put('e1.a', 5 * pk[0], 1); put('e1.b', 5 * pk[2], 1); const e = [1, 2].map(i => URBAN.renew(D[i].we * 4)); e.forEach((w, i) => { put(`e2.w${i + 1}`, w, 3); put(`e2.c${i + 1}`, 20 / (w * 20 * (i + 1)), 1); }); put('e2.r', 2 * e[1] / e[0], 1);
  { const p = 625 / 2025, q = 25 * 31 / 2025, c = URBAN.canopy(p, q); put('e3.p', p, 2); put('e3.f', q, 2); put('e3.d', 31 * c.d, 0); put('e3.z', 31 * c.z0, 1); } { const u = sqrt(9.81 * 240 / 303); put('e4.a', u / sqrt(0.1), 1); put('e4.b', u, 1); }
  put('e5.n', log(1000) / log(5), 1); put('e5.k', 5, 0); put('e6.fb', (0.3375 - 0.4) / 0.36875, 2); put('e6.f', 0.75, 2); v['c.text'] = TOWN.text; v['c.side'] = TOWN.side;
  { const w = URBAN.renew(0.047 * 6); put('p1.w', w, 3); put('p1.t', 15 / w, 0); } { const w = URBAN.renew(0.3); put('p2.w', w, 3); put('p2.c', 15 / w / 12, 1); put('p2.r', 100 * (1 - 4 / (15 / w / 12)), 0); } { const c = URBAN.canopy(0.25, 0.1875); put('p3.d', 15 * c.d, 1); put('p3.z', 15 * c.z0, 2); }
  put('p4.r', URBAN.rib(25, 8, 300, 3), 2); put('p4.u', 3 * sqrt(URBAN.rib(25, 8, 300, 3) / 0.1), 1); put('p5.n', 6, 0); put('p5.m', 37.5, 1); put('p6.b', (0.2875 - 0.32) / 0.30375, 2); put('p6.f', 0.75, 2);
  { const E = SIMERR, r = q => Math.max(...q.v.map((a, i) => 100 * q.s[i] / a)); put('s.e', r(E.c1), 0); put('s.d', Math.max(...E.c4.v.map((a, i) => 100 * abs(a / E.pub.c4[i] - 1))), 0); put('c.e', E.town.s[0], 2); put('c.p', E.town.point, 2); }
  return v;
};
