/* Every number quoted in this section, written as {{v:name}}. tools/numbers/jet-and-rotor-noise.js checks them by another route. */
module.exports = ({ FIG, SN }) => {
  const { f, noise: { DRONE, full, tone, scaled, jet } } = FIG, { PI, log10, acos, sqrt } = Math, RD = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, o = full(DRONE);
  put('e1.rpm', 700 * 60 / 2 / PI, 0); put('e1.f', 700 / PI, 0); put('e1.M', 700 * 0.12 / 343, 3); put('e1.Q', o.Q, 4); put('e1.z', 2 * 0.8 * 700 * 0.12 / 343, 3); put('e1.J', SN.J(2, 2 * 0.8 * 700 * 0.12 / 343), 5); put('e1.p', SN.gutin({ ...o, th: PI / 2 }), 5); put('e1.F', o.Q * 343 / 700 / 0.096 ** 2, 2); put('e1.L', tone(DRONE), 0); put('e1.m2', tone(DRONE, 2), 0);
  { const s = scaled(1.25); put('e2.om', s.om, 0); put('e2.t', s.om * s.R, 0); put('e2.L', tone(s), 0); put('e2.d', tone(DRONE) - tone(s), 0); put('e2.P0', o.Q * 700, 0); put('e2.P', full(s).Q * s.om, 0); put('e2.f', s.om / PI, 0); put('b3', tone({ ...DRONE, B: 3 }), 0); put('b4', tone({ ...DRONE, B: 4 }), 0); }
  { let a = 0, b = -99; for (let d = 60; d < 150; d++) if (tone(DRONE, 1, d) > b) { b = tone(DRONE, 1, d); a = d; } put('dir', a, 0); }
  put('e3.f', 0.2 * 280 / 0.6, 0); put('e3.dV', 60 * log10(1.25), 1);
  { const j = jet(1.5); put('j.V', j.V, 0); put('j.U', j.Uc, 0); put('j.Mc', j.Mc, 2); put('j.L', j.Ls * 0.05 * 1000, 0); put('j.f', j.Uc / (j.Ls * 0.05) / 1000, 2); put('j.s', j.Uc / (j.Ls * 0.05) / (1 + j.Mc) / 1000, 2); }
  put('mw', acos(343 / (0.7 * 800)) / RD, 0); put('mwM', 0.7 * 800 / 343, 2);
  put('t.a', 18 / 22, 2);
  put('p1.f', 5 * 1200 / 60, 0); put('p1.M', 1200 * 2 * PI / 60 * 1 / 343, 3); put('p1.l', 343 / 100, 2);
  put('p2.o', 1 / 1.44, 3); put('p2.t', 1 / 1.2, 3); put('p2.P', 1 / 1.2, 3);
  put('p3.f', 0.2 * 300 / 0.8, 0); put('p3.m', 0.2 * 300 / 0.04, 0);
  put('p4.U', 0.7 * 900, 0); put('p4.M', 0.7 * 900 / 343, 3); put('p4.t', acos(343 / 630) / RD, 1);
  { const j = jet(1.3); put('p5.V', j.V, 1); put('p5.U', j.Uc, 1); put('p5.M', j.Mc, 3); put('p5.L', j.Ls * 0.04 * 1000, 1); put('p5.f', j.Uc / (j.Ls * 0.04) / (1 + j.Mc) / 1000, 2); }
  put('p6.r', 22 / 28, 3); put('p6.r2', 44 / 6, 2); put('p6.t', 0.6 * 44 / 6, 1);
  return v;
};
