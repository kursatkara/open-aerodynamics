/* Every number quoted in this section, written as {{v:name}}. tools/numbers/autoencoders.js checks them by another route. */
module.exports = ({ FIG, CODE, NET }) => {
  const { f, ae } = FIG, { sqrt, max, min } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, mid = L => L.slice().sort((a, b) => a - b)[L.length >> 1];
  { const P = ae.polar(); put('p.pod', 100 * P.pod.e, 0); put('p.ae', 100 * P.e, 0); put('p.n', P.m.p.length, 0); }
  { const D = ae.pod(); [1, 2, 3, 10].forEach(k => put('w.p' + k, 100 * D[k - 1], 0)); [1, 2, 3].forEach(c => { put(`w.t${c}`, 100 * mid(CODE.runs[c].map(q => q[0])), 0); put(`w.e${c}`, 100 * mid(CODE.runs[c].map(q => q[1])), 0); }); put('w.best', 100 * ae.miss(i => ae.out()[i].a, ae.odd), 0); put('w.bt', 100 * ae.miss(i => ae.out()[i].a, ae.even), 0); ['w.rt', 'w.re'].forEach((k, o) => put(k, 100 * ae.miss(i => ae.out()[i].a, i => i >= 120 && i % 2 === o), 0)); put('w.lo', 100 * min(...CODE.runs[1].map(q => q[1])), 0); put('w.hi', 100 * max(...CODE.runs[1].map(q => q[1])), 0); put('w.t', CODE.t0 + CODE.dt * ae.NOW, 1); }
  put('e.t', 100 * mid(CODE.early.map(q => q[0])), 0); put('e.lo', 100 * min(...CODE.early.map(q => q[1])), 0); put('e.hi', 100 * max(...CODE.early.map(q => q[1])), 0);
  { const R = ae.ring(), at = ae.RING.map(x => { const y = NET.run(R.m, x); return Math.hypot(y[0] - x[0], y[1] - x[1]); }); put('r.pts', max(...at), 2); put('r.max', max(...Array.from({ length: 7200 }, (_, i) => { const x = [sqrt(2) * Math.cos(i * Math.PI / 3600), sqrt(2) * Math.sin(i * Math.PI / 3600)], y = NET.run(R.m, x); return Math.hypot(y[0] - x[0], y[1] - x[1]); })), 1); }
  const F = Object.fromEntries(ae.FIT.map(q => [q[0], q])); put('f.t2', 100 * F[2][1], 1); put('f.e2', 100 * F[2][2], 1); put('f.t8', 100 * F[8][1], 1); put('f.e8', 100 * F[8][2], 1); put('f.n8', ae.half()[1].m.p.length, 0);
  return v;
};
