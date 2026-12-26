/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/ballistic-entry.js compares them with independent calculations. */
module.exports = ({ ENTRY, FIG }) => {
  const { f, entry: { FLOWN, theory } } = FIG, { PI, sin, cos, exp, sqrt, log, acos, tan } = Math, { PLANET: { Earth, Mars }, rad, allen, density, heat, path, peaks } = ENTRY, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, g0 = 9.81, SB = 5.670374e-8;
  put('en.11', 0.5 * 11 ** 2, 0); put('en.n', 0.5 * 11e3 ** 2 / (4186 * 80 + 2.257e6), 0);
  FLOWN.forEach((c, i) => { const t = theory(c), k = 'f' + (i + 1); put(k + '.B', c.B, 0); put(k + '.V', c.V, 2); put(k + '.g', c.g, 1); put(k + '.a', c.a, 1); if (i === 3) { put(k + '.q', c.q, 0); put(k + '.qn', t.q, 0); } });
  { const l = FLOWN.map(theory); put('fl.a', 100 * (Math.max(...l.map((t, i) => t.a / FLOWN[i].a)) - 1), 0); put('fl.a0', 100 * (1 - Math.min(...l.map((t, i) => t.a / FLOWN[i].a))), 0); put('fl.q', 100 * (Math.max(...l.map((t, i) => t.q / FLOWN[i].q)) - 1), 0); put('fl.q0', 100 * (1 - Math.min(...l.map((t, i) => t.q / FLOWN[i].q))), 0); put('fl.ae', l[1].aAE / l[1].a, 1); }
  put('atm.50', 100 * (density(Earth, 50e3) / 1.027e-3 - 1), 0); put('atm.60', 100 * (1 - density(Earth, 60e3) / 3.097e-4), 0);      // against the U.S. Standard Atmosphere 1976
  /* examples 1 and 2: a probe for Mars, 300 kg, 2 m, CD = 1.5, 6 km/s, 15 degrees, nose radius 0.5 m */
  { const B = 300 / (1.5 * PI), A = allen(Mars, B, 6000, 15 * rad); put('e1.B', B, 1); put('e1.s', sin(15 * rad), 4); put('e1.a', A.amax, 0); put('e1.g', A.amax / g0, 1); put('e1.r', A.rs * 1000, 2); put('e1.h', A.ha / 1000, 1); put('e1.V', A.Va / 1000, 2); put('e1.F', 300 * A.amax / 1000, 0);
    const k = peaks(Mars, 0.5, path(Mars, B, 6000, -15 * rad)); put('e1.n', k.a / g0, 1); put('e1.ng', -k.ga / rad, 1); put('e2.r', A.rs / 3 * 1000, 3); put('e2.q', A.qmax(0.5) / 1e4, 1); put('e2.h', A.hq / 1000, 1); put('e2.V', A.Vq / 1000, 2); put('e2.Q', A.Q(0.5) / 1e4, 0); put('e2.T', (A.qmax(0.5) / (0.85 * SB)) ** 0.25, 0); put('e2.n', k.q / 1e4, 1); put('e2.nQ', k.Q / 1e4, 0); }
  /* why blunt: slender cone of 10 degrees against a capsule, skin friction coefficient 0.003 on both */
  { const s = sin(10 * rad), cd = 2 * s * s, cf = 0.003 * cos(10 * rad) / s, a = 0.5 * 0.003 / s / (cd + cf), b = 0.5 * 0.003 * 2 / 1.6; put('b.cd', cd, 3); put('b.cf', cf, 3); put('b.S', 1 / s, 2); put('b.c', 100 * a, 0); put('b.b', 100 * b, 1); put('b.r', a / b, 0); }
  /* graduate: the bend of the path, for the Genesis capsule */
  { const c = FLOWN[3], V = c.V * 1000, r = Earth.R + 60e3, g = Earth.g * (Earth.R / r) ** 2, E = 1 / r - g / V ** 2, h = 50e3, z = cos(c.g * rad) * exp((125e3 - h) * E), a = acos(z), sc = acos(exp(-(125e3 - h) * E)), t = theory(c); put('c.g', c.g, 2); put('c.E', E * 1e8, 2); put('c.x', (125e3 - h) * E, 5); put('c.c', z, 5); put('c.a', a / rad, 1); put('c.b', V * V * sin(a) / (2 * Math.E * Earth.H) / g0, 1); put('c.ae', t.aAE, 1); put('c.n', t.a, 1); put('c.na', -t.k.ga / rad, 1); put('c.min', sc / rad, 1); }
  { const Vc = sqrt(9.6 * 6.431e6); put('g.Vc', Vc / 1000, 2); put('g.a', 9.6 / 0.3 * (1 - (5000 / Vc) ** 2) / g0, 2); put('g.0', 1 / 0.3, 1); }
  /* the entry corridor at the Earth: 11 km/s, 300 kg/m^2, 12 g; limits in degrees without lift, with L/D = 0.3 up and down */
  { const run = (g, LD) => { const l = path(Earth, 300, 11000, -g * rad, { LD, dt: 0.5, tmax: 1500 }); return { out: l[l.length - 1][1] > 100e3, a: Math.max(...l.map(r => r[4])) / g0 }; }, edge = h => { let a = 3, b = 12; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; if (h(m)) a = m; else b = m; } return (a + b) / 2; };
    for (const [k, LD] of [['0', 0], ['u', 0.3], ['d', -0.3]]) { put('k.' + k + 'a', edge(g => run(g, LD).out), 1); if (k !== 'd') put('k.' + k + 'b', edge(g => { const r = run(g, LD); return r.out || r.a < 12; }), 1); } }
  /* practice */
  { const S = 5.73, B = 320 / (1.5 * S); put('p1.B', B, 1); put('p1.2', 2 * B, 1); put('p1.d', 7.2 * log(2), 2); }
  { const A = allen(Earth, 100, 12000, 25 * rad); put('p2.a', A.amax, 0); put('p2.g', A.amax / g0, 0); put('p2.V', A.Va / 1000, 2); }
  put('p3.B', Mars.rho0 * Mars.H / sin(20 * rad), 0); put('p3.m', Mars.rho0 * Mars.H / sin(20 * rad) * 1.6 * PI * 4.5 ** 2 / 4 / 1000, 1);
  { const r = density(Mars, 10e3), x = r * Mars.H / (2 * 120 * sin(16 * rad)); put('p4.r', r * 1000, 2); put('p4.x', x, 3); put('p4.V', 5800 * exp(-x), 0); put('p4.B', r * Mars.H / (2 * sin(16 * rad) * log(5800 / 450)), 0); }
  { const q = heat(Earth, 0.25, 2e-4, 10000); put('p5.q', q / 1e4, 0); put('p5.4', q / 2e4, 0); put('p5.V', q * 0.9 ** 3 / 1e4, 0); }
  put('p6.q', sqrt(sin(20 * rad) / sin(10 * rad)), 3); put('p6.Q', sqrt(sin(10 * rad) / sin(20 * rad)), 3); put('p6.a', sin(20 * rad) / sin(10 * rad), 2);
  { const E = 1 / 6.43e6 - 9.63 / 12e3 ** 2, z = cos(7 * rad) * exp(70e3 * E); put('p7.E', E * 1e8, 2); put('p7.x', 70e3 * E, 5); put('p7.c', z, 5); put('p7.a', acos(z) / rad, 2); put('p7.g', 12e3 ** 2 * sin(acos(z)) / (2 * Math.E * 7200) / g0, 1); put('p7.s', 12e3 ** 2 * sin(7 * rad) / (2 * Math.E * 7200) / g0, 1); }
  { const Vc = sqrt(3.6 * 3.44e6), a = 3.6 / 0.24 * (1 - (2500 / Vc) ** 2); put('p8.Vc', Vc / 1000, 2); put('p8.a', a, 2); put('p8.r', 2 * 140 * a / 2500 ** 2 * 1000, 3); put('p8.h', 11.1 * log(0.02 / (2 * 140 * a / 2500 ** 2)), 1); }
  return v;
};
