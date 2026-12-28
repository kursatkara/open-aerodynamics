/* Every number quoted in this section, written as {{v:name}}. tools/numbers/learned-closures.js checks them by another route. */
module.exports = ({ FIG, CLO }) => {
  const { f, lc } = FIG, v = {}, pc = (k, x, d = 1) => { v[k] = f(100 * x, d); }, G = lc.growth(), g = r => G.find(q => q.Re === r), N = lc.nets(), i5 = lc.RES.indexOf(5200), i10 = lc.RES.indexOf(10000);
  [180, 5200].forEach(r => { v['u.' + r] = f(lc.ref(r).slice(-1)[0].U, 1); v['d.' + r] = f(0.004 * r / 2, r < 1000 ? 2 : 1); pc('q.' + r, 0.002 * r / lc.ref(r).slice(-1)[0].U, 0); pc('s.' + r, g(r).s, r < 1000 ? 1 : 0); pc('v.' + r, g(r).v, 2); });
pc('n.mix', lc.mixed(5200)); pc('n.in3', lc.part('inputs'), 0); pc('n.in4', lc.part('inputs', 1)); pc('n.law3', lc.part('law'), 0); pc('n.law4', lc.part('law', 1), 0); pc('n.raw3', N.raw3.e[i5], 0); pc('n.both3', N.both3.e[i5]); pc('n.both4', N.both4.e[i5]); pc('n.raw4', N.raw4.e[i5], 0); pc('n.raw550', N.raw3.e[1], 0); pc('n.both550', N.both3.e[1]); pc('n.worst4', N.both4.worst[i5]); v['n.worst3'] = f(Math.floor(N.both3.worst[i5]) , 0); v['n.good3'] = f(N.both3.all[i5].filter(e => e < 0.05).length, 0); v['n.09'] = f(CLO.cess(5200)(0.9 * 5200) / (CLO.KAPPA * 0.9 * 520), 1); v['n.097'] = f(CLO.cess(5200)(0.97 * 5200) / (CLO.KAPPA * 0.97 * 0.03 * 5200), 0);
  { const I = lc.invert(0.01); v['i.base'] = f(lc.rms(FIG.lc.corrected(180, () => 1)), 2); v['i.rms'] = f(I.rms, 2); [10, 80, 160].forEach(y => { v['b.' + y] = f(I.B(y), 1); }); v['w.160'] = f(lc.invert(1e-6).B(160), 1); v['i.n'] = f(lc.DATA.length, 0); }
  lc.transfer().forEach(t => { pc(`t.b${t.Re}`, t.base); pc(`t.o${t.Re}`, t.outer); });
  return v;
};
