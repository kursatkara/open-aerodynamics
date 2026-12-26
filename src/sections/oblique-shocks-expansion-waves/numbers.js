/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/oblique-shocks-expansion-waves.js compares them with independent calculations. */
module.exports = ({ GAS, FIG }) => {
  const { f, ob: { shock, fan, nu, big, root, cross, twice, detach, neumann } } = FIG, { sqrt, sin, asin, PI } = Math, r = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, NS = M => GAS.nsFromMn(M, 1.4);
  const wedge = (k, q) => { put(k + '.b', q.beta / r, 2); put(k + '.n1', q.Mn1, 3); put(k + '.n2', q.Mn2, 4); put(k + '.M', q.M2, 3); put(k + '.p', q.p21, 3); put(k + '.T', q.T21, 3); put(k + '.p0', q.p0r, 4); };
  { const q = shock(2.6, 14), s = shock(2.6, 14, true); wedge('e1', q); put('e1.max', big(2.6), 1); put('e1.p2', 25 * q.p21, 1); put('e1.T2', 223 * q.T21, 0); put('e1.s', s.beta / r, 1); put('e1.sM', s.M2, 2); put('e1.sp', s.p21, 2); put('e1.bt', q.beta / r - 14, 2); }      // example 1
  { const a = shock(2.8, 8), b = shock(a.M2, 10); wedge('e2a', a); wedge('e2b', b); put('e2.n', NS(b.M2).p0r, 4); put('e2.all', a.p0r * b.p0r * NS(b.M2).p0r, 3); put('e2.one', NS(2.8).p0r, 3); put('e2.pc', 100 * a.p0r * b.p0r * NS(b.M2).p0r, 0); put('e2.pc1', 100 * NS(2.8).p0r, 0); }      // example 2: inlet
  { const q = fan(1.8, 16); put('e3.n1', q.nu1 / r, 2); put('e3.n2', q.nu2 / r, 2); put('e3.M', q.M2, 3); put('e3.p', q.p21, 4); put('e3.p2', 60 * q.p21, 1); put('e3.T2', 260 * q.T21, 0); put('e3.m1', q.mu1 / r, 1); put('e3.m2', q.mu2 / r, 1); put('e3.fan', q.mu1 / r + 16 - q.mu2 / r, 1); }      // example 3
  { const a = shock(2.9, 12), b = shock(a.M2, 12); wedge('e4a', a); wedge('e4b', b); put('e4.a', b.beta / r - 12, 1); put('e4.p3', a.p21 * b.p21, 2); put('e4.max', big(a.M2), 1); }      // example 4: reflection
  { const { a, b, q } = cross(3, 8, 14); put('e5.pa', a.p21, 3); put('e5.pb', b.p21, 3); put('e5.Ma', a.M2, 3); put('e5.Mb', b.M2, 3); put('e5.phi', q.phi / r, 1); put('e5.p', q.p, 3); put('e5.M4', q.wU.M2, 3); put('e5.M5', q.wL.M2, 3); put('e5.t4', 8 + q.phi / r, 1); put('e5.t5', 14 - q.phi / r, 1); }      // example 5: crossing
  put('num', 90 * (sqrt(6) - 1), 2); put('big.inf', big(1e6), 1); put('big.2', big(2), 1); put('big.3', big(3), 1);
  for (const M of [3, 5]) { put('D' + M, detach(M), 1); put('N' + M, neumann(M), 1); }
  put('N0', root(m => (neumann(m) == null ? 1 : -1), 2, 2.4), 1);
  { const M = 2, C1 = 2 / sqrt(3), C2 = 26.4 / 18, t = 10 * r, q = shock(M, 10); put('c1', C1, 3); put('c2', C2, 3); put('g.1', C1 * t, 3); put('g.2', C1 * t + C2 * t * t, 3); put('g.e', (q.p21 - 1) / 2.8, 3); put('g.b', 30 + 0.6 * 4 / 3 * 10, 1); put('g.be', q.beta / r, 1); }
  /* practice */
  { const b = 32 * r, M = root(m => GAS.thetaOf(m, b, 1.4) / r - 10, 1.01 / sin(b), 6); put('p1.M', M, 3); put('p1.n', M * sin(b), 3); put('p1.p', NS(M * sin(b)).p21, 3); }
  { const n = sqrt(1 + 6 / 7 * 1.2), b = asin(n / 2); put('p2.n', n, 4); put('p2.b', b / r, 2); put('p2.t', GAS.thetaOf(2, b, 1.4) / r, 2); }
  { const e = GAS.p0p(2.2, 1.4), M = sqrt(5 * ((3 * e) ** (2 / 7) - 1)); put('p3.e', e, 3); put('p3.e3', 3 * e, 2); put('p3.M', M, 3); put('p3.n1', nu(2.2), 2); put('p3.n2', nu(M), 2); put('p3.t', nu(M) - nu(2.2), 2); }
  { const a = shock(3, 12), e = fan(a.M2, 12); wedge('p4', a); put('p4.M3', e.M2, 3); put('p4.e', e.p21, 4); put('p4.p3', a.p21 * e.p21, 3); put('p4.v2', e.nu1 / r, 2); put('p4.v3', e.nu2 / r, 2); put('p4.l', 100 * (1 - a.p0r), 1); }
  { const a = shock(2.4, 10), b = shock(a.M2, 10); wedge('p5a', a); wedge('p5b', b); put('p5.p3', a.p21 * b.p21, 3); put('p5.max', big(a.M2), 1); }
  { const a = shock(2.5, 6), b = shock(a.M2, 6), c = shock(2.5, 12); wedge('p6a', a); wedge('p6b', b); wedge('p6c', c); put('p6.two', 100 * (1 - a.p0r * b.p0r), 2); put('p6.one', 100 * (1 - c.p0r), 2); }
  { const d = detach(2.5), a = shock(2.5, d); put('p7.d', d, 2); put('p7.n', neumann(2.5), 2); put('p7.M', a.M2, 3); put('p7.m17', big(shock(2.5, 17).M2), 2); put('p7.m18', big(shock(2.5, 18).M2), 2); }
  { const a = shock(2, 10), i = GAS.pm(2, -10 * r, 1.4); put('p8.s', a.p21, 4); put('p8.i', i.p21, 4); put('p8.n', i.nu2 / r, 2); put('p8.n1', i.nu1 / r, 2); put('p8.M', i.M2, 3); put('p8.l', 100 * (1 - a.p0r), 2); put('p8.d', 100 * (a.p21 - i.p21) / (a.p21 - 1), 2); }
  return v;
};
