/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/walls-in-les.js compares them with independent calculations. */
module.exports = ({ FIG, WALLS, CHAN, SIMERR }) => {
  const { f } = FIG, { sqrt, log, abs, min, max } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, N = 1.5e-5, u = WALLS.friction(20, 0.01);
  put('e1.s', 0.036, 3); put('e1.u', u, 2); put('e1.t', 1.2 * u * u, 2); put('e1.r', 1.2 * u * u / 0.036, 0); { const a = u / 0.41 / 20; put('e2.a', a, 3); put('e2.b', 1 + a, 2); put('e2.t', 10 / (1 + a), 1); }
  { const err = k => { const D = CHAN[k], l = D.y.map((y, i) => [y / 5208.33, D.U[i] - log(y) / 0.384 - 4.27]).filter(q => q[0] > 0.15 && q[0] < 0.5); return l.reduce((a, b) => a + b[1], 0) / l.length; }, l = c => ['none', 'smag10', 'smag17', 'wale', 'vreman'].map(m => err(m + c)), a = l(1), b = l(3); put('m.a', min(...a), 1); put('m.b', max(...a), 1); put('m.c', min(...b), 1); put('m.d', max(...b), 1); put('g.u', max(...['g24', 'g40', 'g72'].map(g => abs(err(g)))), 1);
    const at = (g, y) => { const D = CHAN[g], i = D.y.findIndex(q => q / 5208.33 > y), t = (y * 5208.33 - D.y[i - 1]) / (D.y[i] - D.y[i - 1]); return D.uu[i - 1] + t * (D.uu[i] - D.uu[i - 1]); }; put('g.f', at('g24', 0.1), 1); put('g.h', at('g72', 0.1), 1); }
  // the total stress against 1 - y/h above 0.25 h: the test for a steady mean
  { const rest = k => { const D = CHAN[k], n = D.y.length, o = []; for (let i = 1; i < n - 1; i++) if (D.y[i] > 0.25 * 5208.33) o.push(abs(D.uv[i] + (1 + D.nt[i]) * (D.U[i + 1] - D.U[i - 1]) / (D.y[i + 1] - D.y[i - 1]) - 1 + D.y[i] / 5208.33)); return max(...o); }, K = Object.keys(CHAN).filter(k => k !== 'dns'), up = (l, s) => Math.ceil(max(...l.map(rest)) / s) * s; put('t.o', up(K.filter(k => !/^smag/.test(k)), 0.01), 2); put('t.s', up(K.filter(k => /^smag/.test(k)), 0.01), 2); }
  put('e3.y', 0.002 * 0.95 / N, 0); put('e3.z', 20 * N / 0.95 * 1e3, 2);
  { const r = 2.4 / log(500), s = WALLS.friction(6, 5); put('e4.u', r, 3); put('e4.s', s, 2); put('e4.r', (r / s) ** 2, 1); }
  { const a = 1.2 * WALLS.model(20, 0.005).tw, b = 1.2 * WALLS.model(20, 0.005, { dpdx: 100 / 1.2 }).tw; put('e5.a', a, 2); put('e5.b', b, 2); put('e5.p', 100 * (1 - b / a), 0); }
  put('i.s16', 100 * WALLS.pipe(16, 'steps'), 0); put('i.c16', 100 * abs(WALLS.pipe(16, 'cut')), 2); { const h = 5 * N / 0.8; put('e6.h', h * 1e3, 3); put('e6.a', 5 / h / h / 1e6, 0); put('e6.b', 8 / 0.0005 ** 2 / 1e6, 0); }
  { const a = WALLS.friction(12, 0.02), b = WALLS.friction(12, 0.02, { z0: 1e-4 }); put('p1.u', a, 3); put('p1.t', 1.2 * a * a, 3); put('p2.v', 100 / 24, 1); put('p2.t', 100 / 24 * 2 / (1 + 1 / 0.41 / 24), 1); put('p3.u', b, 3); put('p3.r', (b / a) ** 2, 1); }
  put('p4.n', 25 * 0.04 / 0.0008 ** 2 / 1e6, 2); put('p4.y', 0.002 * 1.2 / N, 0); put('p5.a', -1.8, 1); put('p5.b', 2 * 2 - 1.8, 1); put('p6.a', 32 * 9, 0); put('p6.b', 32 * 3, 0);
  put('t.e', SIMERR.c3.sU, 2); put('t.f', SIMERR.c3.suu, 2);
  return v;
};
