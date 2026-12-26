/* Every number quoted in this section, written as {{v:name}}. tools/numbers/feedback-and-learning.js checks them by another route. */
module.exports = ({ FIG }) => {
  const { f, fb: { rate, margin, train } } = FIG, { PI, log, acos, atan2, hypot, abs } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('e1.t', log((1e4 - 1) / 3) / 0.2, 1); put('e1.n', log((1e4 - 1) / 3) / 0.2 / 2 / PI, 1);
  put('e3.m', margin(0.1, 0.4), 2); put('e3.p', margin(0.1, 0.4) / 2 / PI, 2); put('e3.e', acos(0.5), 2); put('e3.a', margin(0.1, 1), 2); put('e3.b', margin(0.1, 0.6), 2); put('e3.zero', rate({ sg: 0.1, K: 0.4, tau: 0 }), 2);
  put('e4.th', 2 * PI * 263.5e-4, 3); put('e4.deg', 360 * 263.5e-4, 1); put('e4.g', log(0.999) / 1e-4, 1); put('e4.h', 1000 * Math.LN2 / (-log(0.999) / 1e-4), 0); put('e4.n', 263.5 * Math.LN2 / (-log(0.999) / 1e-4), 0);
  { const h = train(), k = h[h.length - 1]; put('l.k1', k[2], 2); put('l.k2', k[3], 2); put('l.ph', atan2(-k[3], k[2]) * 180 / PI, 0); put('l.d', 0.8 * 180 / PI, 0); put('l.J', k[1], 2); put('l.J100', h[13][1], 2); }
  put('p1.A', 0.5, 1); put('p1.t', log((1e4 - 1) / 3) / 0.1, 1);
  put('p3.t', acos(2 / 3), 2); put('p3.p', acos(2 / 3) / 2 / PI, 3); put('p3.x', margin(0.1, 0.3), 2);
  { const m = hypot(0.96, 0.27); put('p4.m', m, 4); put('p4.g', log(m) * 1000, 1); put('p4.f', atan2(0.27, 0.96) * 1000 / 2 / PI, 1); }
  put('p6.n', 4 * 6 / 0.25, 0); put('p6.g', 1 - 1 / 96, 4);
  return v;
};
