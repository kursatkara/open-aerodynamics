/* Every number quoted in this section, written as {{v:name}}. tools/numbers/quantum-lattice-boltzmann.js checks them by another route. */
module.exports = ({ FIG, QC }) => {
  const { f, ql } = FIG, v = {}, Z = ql.run(), pc = (k, x, d) => { v[k] = f(100 * x, d); };
  pc('p', Z.s[2].prob, 0); pc('pm', Z.m.prob, 0); pc('p3', (4 / Math.sqrt(16 + 0.96 * 100)) ** 3, 0);
  [0.05, 0.1, 0.2].forEach(a => { const n = String(a).replace('.', ''); pc('o.' + n, ql.at(0.8, a, 40).one, 1); pc('t.' + n, ql.at(0.8, a, 40).two, 1); });
  [[0.8, 'a'], [0.55, 'b'], [0.51, 'c']].forEach(([t, k]) => { pc('r.' + k, ql.at(t, 0.05, 200).two, t === 0.8 ? 1 : 0); v['re.' + k] = f(ql.re(t, 0.05), 0); });
  [2, 4].forEach(k => pc('m.' + k, ql.flow(0.5 + 0.01 / k, 0.05 / k, 200 * k)[200 * k].two, 0));
  { let n = 1; while (2 * n * 1e4 / 0.5 * 1e7 > 3 * 2 ** n) n++; v['even'] = f(n, 0); v['evenM'] = f(2 ** n / 1e12, 0); }
  return v;
};
