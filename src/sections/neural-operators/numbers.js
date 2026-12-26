/* Every number quoted in this section, written as {{v:name}}. tools/numbers/neural-operators.js checks them by another route. */
module.exports = ({ FIG, OPDATA }) => {
  const { f, no } = FIG, v = {}, pc = (k, x, d = 0) => { v[k] = f(100 * x, d); }, T = no.tests(), D = OPDATA.errors, th = x => f(1000 * Math.round(x / 1000), 0).replace(/(\d)(\d{3})$/, '$1\\,$2');
  pc('t.in', T.in, 1); pc('t.n32', T.n32, 1); pc('t.n128', T.n128, 1); ['s25', 's75', 's100', 'w6', 'w8', 'c25', 'c50', 'nu'].forEach(k => pc('t.' + k, T[k])); pc('t.w2', T.w2, 1); pc('t.y50', T.y50, 1);
  no.roll().forEach((x, i) => pc('r.' + (i + 1), x, i ? 0 : 1)); { const c = no.cost(); pc('c.fd', c.fd, 1); pc('c.none', c.none); v['c.fdo'] = th(c.fdOps); v['c.no'] = th(c.netOps); }
  pc('d.few', D.few.test, 1); pc('d.lin', OPDATA.linear); pc('d.w', D.wide.test, 1); pc('d.w25', D.wide['size 0.25'], 1); pc('d.w75', D.wide['size 0.75'], 1); pc('d.w100', D.wide['size 1'], 1);
  OPDATA.shapes.forEach(([p, e]) => pc('p.' + p, e, e < 0.1 ? 1 : 0)); [1, 4, 10].forEach(k => { v['h.' + k] = f(Math.exp(-0.005 * (2 * Math.PI * k) ** 2 * 0.25), 3); });
  return v;
};
