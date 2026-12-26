/* Every number quoted in this section, written as {{v:name}}. tools/numbers/dynamic-mode-decomposition.js checks them by another route. */
module.exports = ({ FIG, WAKE }) => {
  const { f, dmd: { learn, noisy } } = FIG, { sqrt, PI, log, atan2, hypot, acos } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, lam = (k, re, im, dt) => { put(k + '.r', hypot(re, im), 3); put(k + '.g', log(hypot(re, im)) / dt, 2); put(k + '.f', atan2(im, re) / 2 / PI / dt, 2); put(k + '.a', atan2(im, re) * 180 / PI, 1); };
  lam('e1', 1, 1, 0.1);
  { const d = learn({ m: 24, dt: 0.5, r: 6 }), q = d.list.filter(z => z.f > 0); q.forEach((z, i) => { put('f' + (i + 1), z.f, 4); put('g' + (i + 1), z.grow, 4); }); put('err6', 100 * d.error(24), 1); const z = learn({ m: 24, dt: 0.5, r: 2 }); put('err2', 100 * z.error(24), 0); put('two.f', z.list[0].f, 4); put('two.g', z.list[0].grow, 4); }
  { const d = learn({ m: 12, dt: 5, r: 2 }); put('al', Math.abs(d.list[0].f), 4); } put('St', WAKE.St, 4); put('T', 1 / WAKE.St, 2); put('ny', 1 / 2 / WAKE.St, 2);
  { const d = learn({ m: 40, dt: 0.2, r: 2, noise: 1 }).list[0]; put('nf.g', d.grow, 3); const N = noisy(); put('n8.d', N.mean[0], 3); put('n8.t', N.mean[1], 3); put('b.10', 100 * (1 - 1 / 1.1), 0); put('b.g', log(1 / 1.1) / 0.5, 2); }
  lam('p1', 0.95, 0.2, 0.02); lam('p2', 2, 1, 1); put('p4.t', acos(0.6) * 180 / PI, 2); put('p4.f', acos(0.6) / 2 / PI / 0.01, 2); put('p6.k', 1 / 1.05, 4); put('p6.g', log(1 / 1.05) / 0.1, 3);
  return v;
};
