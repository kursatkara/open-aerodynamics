/* Every number quoted in this section, written as {{v:name}}. tools/numbers/gaussian-processes.js checks them by another route. */
module.exports = ({ FIG, GP, GLIDE }) => {
  const { f, gp } = FIG, { sqrt, exp, log, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const h = GLIDE.one(gp.X4), t = GLIDE.test(h, gp.X4); put('f.l', h.l, 1); put('f.s', h.s, 0); put('f.e', t.rms, 1); put('f.h', t.hit, 0); put('f.n', t.n, 0); put('f.all', 19 * 18 * 17 * 16 / 24, 0); put('f.m', h.mean, 0); }
  { const P = gp.likely(), at = l => P.reduce((a, b) => (Math.abs(b[0] - l) < Math.abs(a[0] - l) ? b : a))[1], top = Math.max(...P.map(q => q[1])); put('s.1', top - at(1.4), 1); put('s.15', top - at(15), 1); put('s.20', top - at(20), 1); }
  gp.search().forEach((q, i) => { put('h.x' + i, q.next, 0); put('h.g' + i, q.gain, 1); put('h.y' + i, q.y, 0); put('h.t' + i, q.top, 0); }); put('h.max', Math.max(...GLIDE.dear.map(q => q[1])), 0);
  { const a = GLIDE.one(gp.X5), b = GLIDE.two(gp.X5), p = GLIDE.test(a, gp.X5), q = GLIDE.test(b, gp.X5), c = GLIDE.test({ at: t => ({ m: GLIDE.low(t), v: 0 }) }, gp.X5); put('t.one', p.rms, 1); put('t.oneh', p.hit, 0); put('t.two', q.rms, 1); put('t.twoh', q.hit, 0); put('t.n', p.n, 0); put('t.low', c.rms, 1); put('t.rho', b.rho, 2); put('t.sd', b.sd, 2); put('t.s', b.s, 1); const r = GLIDE.two(gp.X4), u = GLIDE.test(r, gp.X4); put('t4.two', u.rms, 1); put('t4.h', u.hit, 0); }
  put('st.l', gp.stall(15).l, 0); put('st.l2', gp.stall(17).l, 1); put('st.m', gp.stall(15).at(18.18).m, 2);
  put('e1.m', 6 * exp(-0.5), 2); put('e1.v', 10 * sqrt(1 - exp(-1)), 2);
  put('p1.k', 0.04 * exp(-0.5), 4); put('p1.r', exp(-0.5), 3); put('p2.m', 0.9 + 0.2 * exp(-0.5), 3); put('p2.s', 0.2 * sqrt(1 - exp(-1)), 3); put('p3.m', 1.06, 2); put('p3.s', sqrt(0.008), 4);
  const G = (m, s, y) => { const z = (m - y) / s; return (m - y) * GP.cdf(z) + s * GP.pdf(z); }; put('p4.a', G(150, 5, 152), 2); put('p4.b', G(153, 1, 152), 2); put('p4.fa', GP.cdf(-0.4), 4); put('p4.pa', GP.pdf(-0.4), 4); put('p4.fb', GP.cdf(1), 4); put('p4.pb', GP.pdf(1), 4);
  put('p6.s', sqrt(50 / 3), 3); put('p6.l', -1.5 * (log(2 * PI) + log(50 / 3) + 1), 2);
  return v;
};
