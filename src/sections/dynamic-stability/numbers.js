/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/dynamic-stability.js compares them with independent calculations. */
module.exports = ({ ENTRY, FIG }) => {
  const { f, dyn: { MODEL, PROBE, K, limit, envelope } } = FIG, { PI, sin, sqrt, exp, log } = Math, { rad, perD, critical, PLANET } = ENTRY, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, sci = (k, x, d) => { const e = Math.floor(Math.log10(Math.abs(x))); v[k] = `${f(x / 10 ** e, d)}\\times10^{${e}}`; };
  /* example 1: the range model, its swing and its threshold */
  { const b = MODEL, p = perD(b), c = critical(b), L = 2 * PI / p.w * b.d; put('m.nd', 2 * PI / p.w, 0); put('m.L', L, 1); put('m.f', b.V / L, 0); put('m.r1', 2 * b.I / (b.m * b.d * b.d), 3); put('m.heave', c.heave, 3); put('m.flight', c.flight, 3); put('m.100', exp(p.g(0) * 100 / b.d), 2); put('m.V%', 100 * exp(-p.k * b.CA * 100 / b.d), 0); put('m.per', 100 * (exp(p.g(0) * 2 * PI / p.w) - 1), 0); }
  /* example 2: from Mach 3 to Mach 1.5 */
  { const b = PROBE, m = b.m * b.d * b.d / (2 * b.I); put('e2.mm', m, 2); put('e2.K', K(b, 0.2), 3); put('e2.G', 2 ** (K(b, 0.2) / 2), 1); put('e2.K-', K(b, -0.2), 3); put('e2.G-', 2 ** (K(b, -0.2) / 2), 2); put('e2.c', critical(b).flight, 2); put('e2.10', 5 * 2 ** (K(b, 0.2) / 2), 0); }
  /* example 3: limit cycle */
  put('e3.t', 16, 0); put('e3.f', limit(MODEL, 0.6, 8), 1); put('e3.q', sqrt(1 + 0.342 / 0.6), 3);
  /* graduate: entry */
  { const b = PROBE, sg = sin(20 * rad), H = PLANET.Earth.H, r1 = ENTRY.density(PLANET.Earth, 90e3), e = envelope(b, 0, sg, r1), h = r => H / 1e3 * log(1.225 / r); put('g.hs', h(e.rs), 1); put('g.hm', h(e.rs / 2), 1); }
  /* graduate: delay */
  put('l.C', -2 * 4 * -0.01, 2); put('l.ph', perD(MODEL).w * 4 / rad, 1);
  /* practice */
  { const w = sqrt(30000 * 7.854e-3 * 0.1 * 0.1 / 4e-4); put('p1.w', w, 1); put('p1.f', w / 2 / PI, 1); put('p1.L', 700 / (w / 2 / PI), 0); }
  { const s = -log(2) * 12.2 / 20, C = 4 * 4e-4 * 700 * s / (30000 * 7.854e-3 * 0.01); put('p2.s', s, 3); put('p2.C', C, 3); }
  { const q = 2 * 200 / (800 * 4), c = -q * 1.4; put('p3.q', q, 3); put('p3.h', c, 3); put('p3.f', -q * 2.9, 4); }
  { const n = 0.5 * (1 + 1.3 / 1.6 + 10 * 0.1 / 1.6); put('p4.n', n, 3); put('p4.G', 2.5 ** n, 2); put('p4.a', 2 * 2.5 ** n, 1); }
  { const q = sqrt(1 + 0.2 / 0.3); put('p5.q', q, 3); put('p5.f', 12 * q, 1); }
  { const n = log(1.6) / log(1 / 0.6), C = (1.5 * (2 * n - 1) - 1.4) / 8; put('p6.n', n, 3); put('p6.C', C, 3); put('p6.0', -(1.5 + 1.4) / 8, 4); }
  { const rs = 60 * sin(15 * rad) / 7200, k = 1 + 1 + 8 * 0.1 / 1.5; sci('p7.rs', rs, 3); put('p7.K', k, 3); sci('p7.r', rs / k, 3); put('p7.h', 7.2 * log(1.225 / (rs / k)), 1); put('p7.hs', 7.2 * log(1.225 / rs), 1); }
  { put('p8.C', 2 * 4 * 0.015, 2); put('p8.t', 4 * 1.2 / 500 * 1000, 1); put('p8.K', 1 + 1 + 8 * 0.12 / 1.5, 2); }
  return v;
};
