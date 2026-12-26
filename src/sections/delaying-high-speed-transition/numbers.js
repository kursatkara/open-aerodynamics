/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/delaying-high-speed-transition.js compares them with independent calculations. */
module.exports = ({ WAVES, QUIET, POROUS, FIG }) => {
  const { f, nb: { top, at, strip, wave, place, pore, F1 } } = FIG, { exp, log, sqrt, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, X = (w, N = 10) => { const x = at(w, N); return x ? x / 1e6 : NaN; };
  /* four walls */
  put('f.a', X({}), 1); put('f.b', X({ phi: 0.2 }), 1); put('f.c', X({ w: 0.2 }), 1); put('f.d', X({ w: 0.2, phi: 0.2 }), 1); put('f.e', X({ w: 0.2, phi: 0.1 }), 1); put('f.k', X({ w: 0.2, phi: 0.2 }) / X({ w: 0.2 }), 1); put('f.6', X({ w: 0.6 }), 1);
  /* the wave F = 1e-4 and its strips */
  const W = wave(), p = (c, o, len) => place(c, o, len); put('w.p', W.peak / 1e6, 1); put('w.N', W.N, 1); put('w.e', W.end / 1e6, 1);
  { const a = p(3.5, { w: 0.6 }), b = p(6, { w: 0.6 }); put('s.a', a, 1); put('s.b', b, 1); put('s.x', exp(W.N - a), 0); put('s.y', exp(b - W.N), 0); }
  { const a = p(4.5, { phi: 0.3 }), b = p(2, { phi: 0.3 }); put('q.a', a, 1); put('q.b', b, 1); }
  put('d.1', WAVES.set(6, 1).d, 1); put('d.6', WAVES.set(6, 0.6).d, 1); put('d.2', WAVES.set(6, 0.2).d, 2);
  { const env = QUIET.envelope({ w: 1, phi: 0, strips: [{ a: 2.75e6, b: 4.25e6, w: 0.6 }] }); put('e.a', QUIET.reach(env, 10) / 1e6, 1); put('e.b', QUIET.reach(env, 5) / 1e6, 1); put('e.p', X({}, 5), 1); }
  /* growth at R = 2000 */
  { const m = (w, phi) => { let b = 0; for (let s = 1; s < 3.5; s += 0.1) b = Math.max(b, QUIET.g(w, phi, 2000, s)); return b; }; put('g.a', m(1, 0), 3); put('g.b', m(1, 0.2), 3); put('g.c', m(0.2, 0), 3); put('g.d', m(0.2, 0.2), 3); }
  put('r.a', pore(1, 0.2, 1000), 2); put('r.b', pore(0.2, 0.2, 1000), 2); put('r.r', POROUS.r / 20, 0); put('r.h', POROUS.h / 20 / 1000, 1);
  /* published factors */
  put('o.c', log(10), 1); put('o.m', log(14), 1); put('o.b', log(270), 1);
  /* practice */
  { const a = 2.4 / 19.5e-4, b = 1.8 / 9.95e-4; put('p1.R', a, 0); put('p1.x', 3 * a * a / 1e6, 2); put('p1.S', b, 0); put('p1.y', 3 * b * b / 1e6, 2); }
  put('p2.n', log(270), 2); put('p2.f', 270 / 140, 2); put('p3.r', 100, 0); put('p3.h', 1, 0); put('p3.n', 0.2 / PI / 1e-4, 0);
  { const a = sqrt(1.4 * 287 * 430), b = sqrt(1.4 * 287 * 86); put('p4.a', a, 0); put('p4.h', a / 1e6 * 1000, 2); put('p4.b', b, 0); put('p4.k', b / 1e6 * 1000, 2); }
  put('p5.a', 2.8, 1); put('p5.b', 1.6, 1); put('p5.r', (1 - 1.6 / 2.8) * 100, 0); put('p6.a', 0.4 / 0.003 * 20 * 60 * 300 / 1e6, 0); put('p6.b', 48 * 0.75 + 48 * 4, 0);
  return v;
};
