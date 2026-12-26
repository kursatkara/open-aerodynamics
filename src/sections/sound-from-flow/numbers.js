/* Every number quoted in this section, written as {{v:name}}. tools/numbers/sound-from-flow.js checks them by another route. */
module.exports = ({ FIG, SN }) => {
  const { f, sound: { SETS, power, ROD } } = FIG, { PI, log10, sqrt } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('l.94', SN.spl(1), 0); put('l.u', 1 / 343 / 1.2 * 1000, 1); 
  put('e1.two', SN.sum([70, 70]), 1);  put('e1.mix', SN.sum([70, 60]), 1); put('e1.far', SN.sum([70, 70]) - 20 * log10(8), 1);
   put('a100', SN.aw(100), 0); put('a4', SN.aw(4000), 0);
  [4, 6, 8].forEach(n => put('half' + n, 10 * n * log10(2), 0)); put('e2.6', 60 * log10(0.85), 1); put('e2.8', 80 * log10(0.85), 1); 
  { const d = 0.05;  put('d.db', 10 * log10(power(SETS.dip(d))), 0);  put('q.db', 10 * log10(power(SETS.quad(d))), 0); }
  { const o = { ...ROD, V: 30 }, a = SN.aeolian(o); put('e3.f', a.f, 0); put('e3.F', a.F, 2); put('e3.p', a.p, 3); put('e3.L', SN.spl(a.p), 0); put('e3.Re', 30 * 0.02 / 1.5e-5 / 1e4, 0); put('e3.lam', 343 / a.f, 2); put('e3.up', SN.spl(SN.aeolian({ ...o, V: 60 }).p) - SN.spl(a.p), 0); }
  put('ed', 50 * log10(1.2), 1); 
  put('p1.a', SN.sum([68, 68, 68, 68]), 2); put('p1.b', SN.sum([68, 68, 68, 68]) - 20 * log10(40 / 5), 2);
  { const F = 0.5 * 1.2 * 400 * 0.004 * 0.2 * sqrt(1 * 0.012); put('p2.f', 0.2 * 20 / 0.004, 0); put('p2.F', F, 4); const p = 2 * PI * 1000 * F / (4 * PI * 343 * 3); put('p2.p', p, 5); put('p2.L', SN.spl(p), 1); }
  put('p3.v', 100 * (1 - 10 ** (-3 / 60)), 1); put('p3.w', 100 * (1 - 10 ** (-3 / 80)), 1);
  { const k = 2 * PI * 0.1; put('p4.w', 2 * (1 - Math.sin(k) / k), 4); put('p4.db', 10 * log10(2 * (1 - Math.sin(k) / k)), 1); put('p4.k', k, 3); }
  { put('p5.a', 80 * log10(280 / 200), 1); put('p5.d', 20 * log10(1.4), 1); put('p5.t', 80 * log10(200 / 280) + 20 * log10(1.4), 1);  }
  put('p6.l', 343 / 8000 * 1000, 1); put('p6.d', 343 / 8000 / 12 * 1000, 2); put('p6.n', (0.5 / (343 / 8000 / 12)) ** 3 / 1e6, 1);
  return v;
};
