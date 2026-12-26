/* Every number quoted in this section, written as {{v:name}}. tools/numbers/data-assimilation.js checks them by another route. */
module.exports = ({ FIG }) => {
  const { f, da } = FIG, v = {}, M = da.main(), Y = da.many(), I = da.ice(), at = (q, t) => q.out[t - 1], sz = m => Y.size.find(q => q.m === m), gp = g => Y.gap.find(q => q.gap === g);
  v['c.free'] = f(M.f, 0); v['c.e'] = f(M.e, 1); v['c.s'] = f(M.spread, 1);
  [5, 20, 40].forEach(m => { v['e.' + m] = f(sz(m).e, 1); v['s.' + m] = f(sz(m).s, 1); v['k.' + m] = f(sz(m).k, 0); }); v['g.05'] = f(gp(0.05).e, 1); v['g.1'] = f(gp(1).e, 0); v['w.e'] = f(Y.wrong.e, 1); v['w.k'] = f(Y.wrong.k, 1); v['w.lo'] = f(Y.wrong.k1, 1); v['w.hi'] = f(Y.wrong.k9, 0); v['k.lo'] = f(sz(20).k1, 1); v['k.hi'] = f(sz(20).k9, 1);
  v['i.a'] = f(at(I.free, 600).a, 1); v['i.s'] = f(2 * at(I.free, 600).sa, 1); v['i.stiff'] = f(at(I.stiff, 400).a, 1); v['i.da'] = f(at(I.drift, 400).a, 1); v['i.db'] = f(at(I.drift, 400).b, 2); v['i.kd'] = f(I.drift.ratioIce, 1); v['i.k'] = f(I.free.ratio, 1); v['i.k0'] = f(I.stiff.ratioIce, 0); v['i.v'] = f(100 * (Math.sqrt(5 / 3.5) - 1), 0);
  return v;
};
