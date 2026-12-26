/* Every number quoted in this section, written as {{v:name}}. tools/numbers/differentiable-solvers.js checks them by another route. */
module.exports = ({ FIG, ADJ }) => {
  const { f, ds } = FIG, v = {}, { log10, PI, floor } = Math, sci = x => { const k = floor(log10(x)); return `${f(x / 10 ** k, 0)}\\cdot10^{${k}}`; }, { D, H, F } = ds.main(), last = H[8], S = ds.steps(), C = ds.chaos(), best = k => S.E.reduce((a, b) => (b[k] < a[k] ? b : a));
  v['d.J0'] = f(H[0].J, 3); v['d.J8'] = sci(last.J); v['d.cl'] = f(D.cl(last.g), 3); v['d.a'] = f(last.p[0] * 180 / PI, 1); v['d.z'] = f(100 * D.camber(last.p)(0.5), 1); v['d.zx'] = f(100 * ADJ.meanline(0.5, 0.5), 1); v['d.adj'] = f(last.runs, 0); v['d.fd'] = f(F[F.length - 1].runs, 0);
  v['s.h1'] = f(best('one').k, 0); v['s.e1'] = f(log10(best('one').one), 0); v['s.e2'] = f(log10(best('two').two), 0); v['s.n'] = f(S.B.n, 0); v['s.k'] = f(S.B.steps, 0);
  v['c.slope'] = f(C.slope, 1); v['c.40'] = f(floor(log10(C.size[12])), 0); v['c.10'] = f(C.size[5], 0); v['c.rate'] = f(C.rate, 1);
  v.l = f(ds.LOAD, 1); v.ck = '10\\,626';
  return v;
};
