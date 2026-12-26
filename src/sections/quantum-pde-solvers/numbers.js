/* Every number quoted in this section, written as {{v:name}}. tools/numbers/quantum-pde-solvers.js checks them by another route. */
module.exports = ({ FIG, QC }) => {
  const { f, qs } = FIG, v = {}, e = (Re, T, o) => 100 * qs.solve(Re, T, o).err, n = 1024, k = 4 * 1025 ** 2 / Math.PI ** 2, calls = k * Math.log(1e6);
  [1, 2, 3, 4].forEach(o => { v['a.' + o] = f(e(2, 1, o), 1); v['b.' + o] = f(e(10, 3, o), 0); }); v['c.5'] = f(e(2, 3, 5), 1); v['c.1'] = f(e(2, 3, 1), 0);
  v['k'] = f(k / 1000, 0) + '\\,000'; v['calls'] = f(calls / 1e6, 1); v['hours'] = f(calls * 1000 * 1e-5 / 3600, 0); v['size'] = String(qs.solve(2, 1, 4).size);
  v['p'] = f(100 * Math.exp(-4), 1); v['runs'] = f(Math.exp(4), 0); v['amp'] = f(Math.exp(2), 0);
  { const L = QC.ampl(0.3, 32), b = 2 * Math.PI * Math.sqrt(0.21) / 32 + Math.PI ** 2 / 1024; v['ae.in'] = f(100 * L.filter(q => Math.abs(q[0] - 0.3) <= b).reduce((s, q) => s + q[1], 0), 0); }
  return v;
};
