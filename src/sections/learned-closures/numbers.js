/* Every number quoted in this section, written as {{v:name}}. tools/numbers/learned-closures.js checks them by another route. */
module.exports = ({ FIG }) => {
  const { f, lc } = FIG, v = {}, pc = (k, x, d = 1) => { v[k] = f(100 * x, d); }, G = lc.growth(), g = r => G.find(q => q.Re === r), N = lc.nets(), i5 = lc.RES.indexOf(5200), i10 = lc.RES.indexOf(10000);
  [180, 5200].forEach(r => { v['u.' + r] = f(lc.ref(r).slice(-1)[0].U, 1); v['d.' + r] = f(0.004 * r / 2, r < 1000 ? 2 : 1); pc('q.' + r, 0.002 * r / lc.ref(r).slice(-1)[0].U, 0); pc('s.' + r, g(r).s, r < 1000 ? 1 : 0); pc('v.' + r, g(r).v, 2); });
  pc('n.raw3', N.raw3.e[i5], 0); pc('n.both3', N.both3.e[i5]); pc('n.both4', N.both4.e[i5]); pc('n.raw4', N.raw4.e[i5], 0); pc('n.worst', N.both3.worst[i10]); pc('n.raw4in', N.raw4.e[lc.RES.indexOf(2000)]);
  { const I = lc.invert(0.01); v['i.base'] = f(lc.rms(FIG.lc.corrected(180, () => 1)), 2); v['i.rms'] = f(I.rms, 2); [10, 80, 160].forEach(y => { v['b.' + y] = f(I.B(y), 1); }); v['w.160'] = f(lc.invert(1e-6).B(160), 1); v['i.n'] = f(lc.DATA.length, 0); }
  lc.transfer().forEach(t => { pc(`t.b${t.Re}`, t.base); pc(`t.o${t.Re}`, t.outer); });
  return v;
};
