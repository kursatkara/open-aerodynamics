/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/similarity-and-atmosphere.js compares them with independent calculations. */
module.exports = ({ ATM, FIG }) => {
  const { f, cryo: { n2 } } = FIG, { sqrt, exp } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, SL = ATM.at(0), big = (k, x, r = 1) => { v[k] = String(Math.round(x / r) * r).replace(/\B(?=(\d{3})+$)/g, '\u2009'); };
  { const nu = 1.461e-5, CL = 105 / (0.5 * 1.225 * 625 * 0.64); put('e1.Re', 45 / nu / 1e6, 2); put('e1.V', 150, 0); put('e1.M', 150 / 340.3, 2); put('e1.CL', CL, 3); put('e1.L', 0.5 * 1.225 * 900 * 16 * CL, 0); put('e1.Rem', 7.5 / nu / 1e6, 2); }
  put('geo', ATM.geometric(11000) - 11000, 0);
  { const A = ATM.at(9000), V = 0.8 * A.a; put('e2.T', A.T, 2); put('e2.p', A.p, 0); put('e2.rho', A.rho, 4); put('e2.a', A.a, 1); put('e2.mu', A.mu * 1e5, 3); put('e2.V', V, 0); put('e2.Re', V * 7 / A.nu / 1e6, 0); put('e2.s%', 100 * A.rho / SL.rho, 0); put('e2.m%', 100 - 100 * A.mu / SL.mu, 0); put('e2.nu', A.nu / SL.nu, 1); }
  { const rho = 84000 / (ATM.R * 305.15), hp = ATM.where('p', 84000), hd = ATM.where('rho', rho), k = 1.225 / rho; put('e3.rho', rho, 4); put('e3.hp', hp, 0); put('e3.hd', hd, 0); put('e3.d', hd - hp, 0); put('e3.V', 35 * sqrt(k), 1); put('e3.v%', 100 * (sqrt(k) - 1), 0); put('e3.r%', 100 * (k - 1), 0); }
  { const Re = (T, p) => sqrt(1.4 / 296.8) * p * 0.85 * 0.2 / (n2(T) * sqrt(T)), a = Re(300, 1e5), b = Re(120, 3e5); put('e4.mu1', n2(300) * 1e5, 2); put('e4.mu2', n2(120) * 1e5, 2); put('e4.Re1', a / 1e6, 2); put('e4.Re2', b / 1e6, 0); put('e4.f', b / a, 1); put('e4.fT', b / a / 3, 1); }
  // the layers above 20 km
  ATM.LAYERS.slice(1).forEach(([h], i) => { const { p } = ATM.at(h); put('u.p' + (i + 1), p, p > 1000 ? 0 : p > 100 ? 1 : p > 10 ? 2 : 3); });
  { const A = ATM.at(50000); put('u.T', ATM.at(ATM.TOP).T, 1); put('u.p50', A.p, 1); put('u.r50', A.rho * 1e4, 2); put('u.l0', SL.path * 1e9, 0); put('u.l80', ATM.at(80000).path * 1e3, 1); put('u.ten', ATM.TOP / 1000 / Math.log10(SL.p / ATM.at(ATM.TOP).p), 0); }
  // practice
  { put('p1.P', 180 / 27 * 1024, 0); }
  { const V = 250 * 1e-6 / 1.461e-5; put('p2.V', V, 2); put('p2.D', 880 * 1.225 / 998 * (25 / V) ** 2 * 100, 0); }
  { const x = -ATM.G0 * 4000 / (287.05 * 216.65), r = exp(x); put('p3.x', x, 4); put('p3.r', r, 4); put('p3.p', 22632 * r, 0); put('p3.rho', 0.3639 * r, 4); put('p3.half', 287.05 * 216.65 * Math.log(2) / ATM.G0 / 1000, 1); }
  { const t = (61640 / 101325) ** 0.19026, rho = 61640 / (287.05 * 253.15), t2 = (rho / 1.225) ** 0.23496; put('p4.t', t, 4); put('p4.hp', 288.15 / 0.0065 * (1 - t), 0); put('p4.rho', rho, 4); put('p4.t2', t2, 4); put('p4.hd', 288.15 / 0.0065 * (1 - t2), 0); put('p4.Ts', 288.15 * t - 273.15, 0); }
  { const V = 90 * sqrt(1.225 / 0.5252), a = sqrt(1.4 * 287.05 * 236.15); put('p5.V', V, 1); put('p5.a', a, 1); put('p5.M', V / a, 3); put('p5.M0', 90 / 340.3, 2); }
  { const m1 = ATM.mu(216.65), m2 = ATM.mu(290), p = 22632 * 20 * m2 / m1 * sqrt(290 / 216.65); put('p6.m1', m1 * 1e5, 3); put('p6.m2', m2 * 1e5, 3); put('p6.p', p / 1e5, 1); put('p6.q', p / 22632, 1); put('p6.Re', sqrt(1.4 / ATM.R) * 22632 * 0.8 * 5 / (m1 * sqrt(216.65)) / 1e6, 1); }
  return v;
};
