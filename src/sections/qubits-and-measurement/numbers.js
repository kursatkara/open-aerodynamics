/* Every number quoted in this section, written as {{v:name}}. tools/numbers/qubits-and-measurement.js checks them by another route. */
module.exports = ({ FIG, QC }) => {
  const { f, qm } = FIG, v = {};
  qm.NS.forEach((N, k) => { v['e.' + k] = f(100 * qm.error(N), k === 2 ? 1 : 0); });
  v['big.n'] = f(2 ** 30 / 4 / 1e-4 / 1e12, 1); v['big.d'] = f(2 ** 30 / 4 / 1e-4 * 1e-6 / 86400, 0); v['fid'] = f(100 * 0.998 ** 300, 0);
  return v;
};
