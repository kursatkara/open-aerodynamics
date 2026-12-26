/* Every number quoted in this section, written as {{v:name}}. tools/numbers/neural-networks.js checks them by another route. */
module.exports = ({ FIG, NU, LADSON }) => {
  const { f, nn } = FIG, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const T = nn.two(); put('e2', T.e, 3); put('ep', T.poly.e, 3); put('c2', T.n[1].c, 1); put('drop', 2 * Math.abs(T.n[1].v), 2); }
  { const S = nn.starts(), g = S.filter(q => nn.good(q.e)); put('good', g.length, 0); put('bad', 9 - g.length, 0); put('ebad', S.find(q => !nn.good(q.e)).e, 2); }
  { const G = nn.gap(); put('g.tr', G.e, 3); put('g.te', G.test, 2); put('g.be', G.before, 3); put('g.li', G.chord, 2); put('g.lb', G.chordBefore, 3); }
  { const a = LADSON.slice(0, 15).map(q => q[0]), m = a.reduce((s, x) => s + x, 0) / 15, q = a.reduce((s, x) => s + x * x, 0) / 15, l = NU.symmetric([[2 * q, 2 * m], [2 * m, 2]]).l; put('h.l', l[0], 0); put('h.s', l[1], 2); put('h.c', l[0] / l[1], 0); put('h.max', 2 / l[0], 4); put('h.n', Math.log(0.01) / Math.log(1 - l[1] / l[0]), 0); }
  { const a = Math.tanh(0.5), y = 2 * a, e = y - 1.5, gv = 2 * e * a, gw = 2 * e * 2 * (1 - a * a), z = 0.5 - 0.1 * gw - 0.1 * gw, y2 = (2 - 0.1 * gv) * Math.tanh(z); put('x.a', a, 4); put('x.y', y, 4); put('x.J', e * e, 3); put('x.d', 2 * e, 3); put('x.gv', gv, 3); put('x.gw', gw, 3); put('x.v', 2 - 0.1 * gv, 3); put('x.w', 0.5 - 0.1 * gw, 3); put('x.b', -0.1 * gw, 3); put('x.y2', y2, 3); put('x.J2', (y2 - 1.5) ** 2, 4); }
  return v;
};
