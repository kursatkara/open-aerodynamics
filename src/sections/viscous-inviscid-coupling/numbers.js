/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/viscous-inviscid-coupling.js compares them with independent calculations. */
module.exports = ({ VI, FIG }) => {
  const { f, vic: { solve, inviscid, polar, FORCE, direct, model, lowest } } = FIG, { PI, log, exp, abs, atan, max } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, last = l => l[l.length - 1];
  const r4 = solve(0.02, 4, 1e6), r8 = solve(0.02, 8, 1e6);
  put('i.cl', r8.cl, 2); put('i.inv', inviscid(0.02, 8).cl, 2); put('i.loss', 100 * (1 - r8.cl / inviscid(0.02, 8).cl), 0); put('i.ds', 100 * last(r8.upper).ds, 1); put('i.dl', 100 * last(r8.lower).ds, 1);
  // example 1: blowing over the last 5% of the upper side
  { const l = r4.upper, a = l.reduce((p, q) => (abs(q.x - 0.95) < abs(p.x - 0.95) ? q : p)), b = last(l), m = q => q.u * q.ds, vn = +(1e3 * m(b)).toFixed(2) - +(1e3 * m(a)).toFixed(2), ds = +(b.s - a.s).toFixed(4); put('e1.x', a.x, 2); put('e1.ma', 1e3 * m(a), 2); put('e1.mb', 1e3 * m(b), 2); put('e1.ds', ds, 4); put('e1.v', vn / 1e3 / ds, 3); put('e1.u', (a.u + b.u) / 2, 2); put('e1.d', D * atan(+v['e1.v'] / +v['e1.u']), 1); }
  { const w = r4.wake; put('w.te', 1e3 * (last(r4.upper).u * last(r4.upper).ds + last(r4.lower).u * last(r4.lower).ds), 1); put('w.far', 1e3 * r4.cd / 2, 2); put('w.cd', r4.cd, 5); put('w.end', 1e3 * last(w).u * last(w).ds, 1); }
  // the coefficient of dH/ds for prescribed speed, for the coupled problem and for prescribed mass defect
  const hs = H => VI.tur.Hs(H, 3000), g = H => (hs(H + 1e-4) - hs(H - 1e-4)) / 2e-4 / hs(H), A = (H, e) => g(H) - (e ? (H - 1) / (H * (H + 1 + 1 / e)) : 0);
  put('h.min', lowest(3000), 1); [2, 3.1, 4].forEach((H, i) => { put(`c${i}.d`, A(H, 0), 3); put(`c${i}.e`, A(H, 0.5), 3); put(`c${i}.i`, A(H, 1e12), 3); }); put('c.eps', 1 / (3 / (4 * g(4)) - 5), 2);
  put('d.x4', 100 * direct(0.02, 4, 1e6, 0.4).stop, 0); put('d.x8', 100 * direct(0.02, 8, 1e6, 0.4).stop, 0); put('d.H', last(r8.upper).H, 1); put('d.H8', last(direct(0.02, 8, 1e6, 0.4).out).H, 1);
  // example 3
  { const { U, D: d, K, M } = model, lay = u => M - K * (u - U), out = m => U + d * m; let u = U; for (let i = 1; i < 4; i++) { u = out(lay(u)); put(`e3.u${i}`, u, 2); } put('e3.DK', d * K, 1); put('e3.u', U + d * M / (1 + d * K), 2); put('e3.m', 1e3 * M / (1 + d * K), 1); u = U; for (let i = 1; i < 4; i++) { u += 0.5 * (out(lay(u)) - u); put(`e3.r${i}`, u, 3); } put('e3.f', 1 - 0.5 * (1 + d * K), 2); }
  put('n.st', r4.state.m.length, 0); put('n.un', 2 * r4.state.m.length, 0); put('n.it', r4.iter + 1, 0);
  // example 4: turbulence of the stream
  const N = t => -8.43 - 2.4 * log(t); put('t.9', 100 * exp((-8.43 - 9) / 2.4), 2); put('e4.N', N(0.003), 1); { const q = solve(0.02, 4, 1e6, { ncrit: +N(0.003).toFixed(1) }); if (!q.ok) throw new Error('example 4 does not converge'); put('e4.x9', r4.xt[0], 2); put('e4.x', q.xt[0], 2); put('e4.cd9', r4.cd, 4); put('e4.cd', q.cd, 4); put('e4.p', 100 * (q.cd / r4.cd - 1), 0); } put('t.amp', exp(9), 0);
  // lift and moment
  { const c = inviscid(0.02, 4).cl, s = (inviscid(0.02, 5).cl - inviscid(0.02, 3).cl) / 2; put('e5.i', c, 3); put('e5.c', r4.cl, 3); put('e5.p', 100 * (1 - r4.cl / c), 0); put('e5.s', s, 3); put('e5.a', (+c.toFixed(3) - +r4.cl.toFixed(3)) / +s.toFixed(3), 1); put('e5.mi', r4.inv.cm, 3); put('e5.mc', r4.cm, 3); }
  { const L = polar('0012 6 trip'), at = a => { const i = FORCE.findIndex(q => q[0] > a), p = FORCE[i - 1], q = FORCE[i], t = (a - p[0]) / (q[0] - p[0]); return [p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]; }; for (const a of [4, 8, 12, 14]) { const q = L.find(p => p.a === a), m = at(a); put(`m${a}.i`, inviscid(0, a).cl, 3); put(`m${a}.c`, q.cl, 3); put(`m${a}.m`, m[0], 3); put(`m${a}.d`, q.cd, 4); put(`m${a}.e`, m[1], 4); } put('m.last', max(...L.map(q => q.a)), 0); }
  { const L = polar('0012 1 free'), b = L.reduce((a, q) => (q.cl > a.cl ? q : a)); put('x.cl', b.cl, 2); put('x.a', b.a, 0); }
  for (const [k, R] of [['a', 1e6], ['b', 1e7]]) { put(`k.${k}1`, 100 * R ** -0.375, 2); put(`k.${k}2`, 100 * R ** -0.5, 2); put(`k.${k}3`, 100 * R ** -0.625, 3); }
  // practice
  put('p1.v', 0.025, 3); put('p1.V', 1.25, 2); put('p1.a', D * atan(0.025 / 0.95), 2); put('p2.s', 0.5 * 60 * 0.8 * 0.009, 3); put('p2.t', 1000 * 0.0045 * 0.8, 1);
  { const d = 4 / (PI * 0.02), k = d * 0.04; put('p3.D', d, 1); put('p3.k', k, 2); put('p3.w', 2 / (1 + k), 3); put('p3.b', 1 / (1 + k), 3); }
  { const e = 4 / (PI * 0.01) * 0.006; put('p4.e', e, 3); put('p4.A', 0.024 - 0.75 / (5 + 1 / e), 3); put('p4.m', 1 / (0.75 / 0.024 - 5), 3); }
  put('p5.N', N(0.001), 2); put('p5.A', exp(+N(0.001).toFixed(2)), 0); put('p5.n1', N(0.01), 1);
  for (const [k, n] of [['a', 9], ['b', 5]]) { const t = 242 + n / 0.0104; put(`p6.${k}t`, t, 0); put(`p6.${k}x`, (t / 0.664) ** 2 / 1e6, 2); }
  put('p7.f', 60, 0); put('p7.r', 370 / 3, 0); put('p8.p', 1e6 ** -0.25, 3); put('p8.l', 1000 * 1e6 ** -0.375, 2); put('p8.h', 1000 * 1e6 ** -0.625, 3);
  return v;
};
