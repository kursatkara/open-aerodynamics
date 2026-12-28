/* Every number quoted in this section, written as {{v:name}}. tools/numbers/quantum-advantage.js checks them by another route. */
module.exports = ({ FIG, NU, QC }) => {
  const { f, qa } = FIG, v = {}, Z = qa.ranks(), r = v2 => f(v2, 0);
  v['l.h'] = f(2 ** 30 * 1e-5 / 3600, 1); v['l.y'] = f(2 ** 30 * 1e-5 * 1e4 / 3.156e7, 1);
  v['w1'] = r(Z.w1); v['w10'] = r(Z.w10); v['lo'] = r(Math.min(...Z.all)); v['hi'] = r(Math.max(...Z.all)); for (const k of ['shear', 'vortex']) v['s.' + k] = r(qa.need(Z.sm[k], 0.01));
  const q = qa.race(), c = qa.race({ p: 3 }), k = qa.race({ cores: 1000 });
  v['q.h'] = f(q.t / 3600, 1); v['q.n'] = f(q.N / 1e11, 1); v['q.calls'] = f(Math.sqrt(q.N) / 1e5, 1); v['c.s'] = r(c.t); v['k.d'] = r(k.t / 86400);
  v['pen'] = r(1e21 / 1e4 * 1e-6 / 3.156e7 / 1000); v['g'] = f(10 ** 0.31, 1); v['g8'] = r(1e8 ** 0.31);
  // sound: 314 repetitions of the run, 1000 cores, and grid points per direction at break-even (N^(4/3) evaluations)
  { const o = { tq: 0.017 * Math.PI / 0.01, cores: 1000 }, a = qa.race({ ...o, p: 4 }); v['s.h'] = r(a.t / 3600); v['s.y'] = r(qa.race(o).t / 3.156e7 / 1000); v['s.m'] = r(a.N ** 0.25 / 100) + '00'; v['s.d'] = r(qa.race({ ...o, tq: 10 * o.tq, p: 4 }).t / 86400); }
  return v;
};
