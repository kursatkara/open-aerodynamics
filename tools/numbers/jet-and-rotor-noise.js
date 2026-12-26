/* Checks of the section on jet and rotor noise: Gutin's tones against forces that move in time, the Bessel function by its series, the scaling
   laws from the formulas of the text, and the shock cells from the isentropic relations. */
module.exports = ({ SN, near, num, shown, answers }) => {
  const { PI, sqrt, sin, cos, log10, acos, abs } = Math, c = 343, rho = 1.2, ans = [];
  const bessel = (n, x) => { let t = 1, s = 0; for (let i = 1; i <= n; i++) t *= x / 2 / i; for (let k = 0; k < 30; k++) { s += t; t *= -x * x / 4 / (k + 1) / (k + 1 + n); } return s; }, power = (T, R) => T ** 1.5 / sqrt(2 * rho * PI * R * R) / 0.6;
  // level of the tone m from the pressure in time, a route that does not use the Bessel function
  const lv = (o, m = 1, d = 90) => SN.spl(SN.harmonic(SN.passage({ Q: power(o.T, o.R) / o.om, r: 10, ...o, th: d * PI / 180 }), m)), A = { B: 2, T: 4, R: 0.12, om: 700 };
  shown('e1.rpm', 700 / (2 * PI) * 60); shown('e1.f', 2 * 700 / (2 * PI)); shown('e1.M', 84 / c); const Q = power(4, 0.12) / 700, z = 2 * 0.8 * 84 / c; shown('e1.Q', Q); shown('e1.z', z); shown('e1.J', bessel(2, z)); shown('e1.F', Q * c / 700 / 0.096 ** 2);
  shown('e1.p', 2 * 700 / (2 * sqrt(2) * PI * c * 10) * Q * c / 700 / 0.096 ** 2 * bessel(2, z)); shown('e1.L', lv(A)); shown('e1.m2', lv(A, 2));
  const S = { ...A, R: 0.15, om: 700 / 1.5625 }; shown('e2.om', S.om); shown('e2.t', S.om * 0.15); shown('e2.L', lv(S)); shown('e2.d', lv(A) - lv(S)); shown('e2.P0', power(4, 0.12)); shown('e2.P', power(4, 0.15)); shown('e2.f', S.om / PI); shown('b3', lv({ ...A, B: 3 })); shown('b4', lv({ ...A, B: 4 }));
  { let best = 0, at = 0; for (let d = 92; d < 135; d++) { const q = lv(A, 1, d); if (q > best) { best = q; at = d; } } near(num('dir'), at, 1.01, 'loudest direction'); }
  shown('e3.f', 0.2 * 280 / 0.6); shown('e3.dV', 10 * log10((1 / 0.8) ** 8 * 0.8 ** 2));      // V⁸D² with D ~ 1/V
  // jet expanded to the pressure of the air: speed from the energy equation, cp = 1004.5
  const jet = (M, D) => { const T = 293 / (1 + 0.2 * M * M), V = sqrt(2 * 1004.5 * (293 - T)), U = 0.7 * V, L = PI / 2.40483 * sqrt(M * M - 1) * D; return { V, U, m: U / c, L, f: d => U / L / (1 - U / c * cos(d * PI / 180)) / 1000 }; };
  { const j = jet(1.5, 0.05); shown('j.V', j.V); shown('j.U', j.U); shown('j.Mc', j.m); shown('j.L', 1000 * j.L); near(num('j.f'), j.f(90), 0.011, 'shock-cell noise'); near(num('j.s'), j.f(180), 0.011, 'screech'); }
  shown('mw', acos(c / 560) * 180 / PI); shown('mwM', 560 / c); shown('t.a', 18 / abs(18 - 40));
  shown('p1.f', 5 * 20); shown('p1.M', 40 * PI / c); shown('p1.l', c / 100); ans.push([100, 40 * PI / c]);
  shown('p2.o', 1.2 ** -2); shown('p2.t', 1.2 ** -1); shown('p2.P', power(4, 1.2) / power(4, 1)); ans.push([1.2 ** -2, 1 / 1.2]);
  shown('p3.f', 75); shown('p3.m', 1500); ans.push([60 / 0.8, 60 / 0.04]);
  shown('p4.U', 630); shown('p4.M', 630 / c); shown('p4.t', acos(c / 630) * 180 / PI); ans.push([630 / c, acos(c / 630) * 180 / PI]);
  { const j = jet(1.3, 0.04); near(num('p5.V'), j.V, 0.11, 'speed of the jet'); near(num('p5.U'), j.U, 0.11, 'speed of the structures'); shown('p5.M', j.m); shown('p5.L', 1000 * j.L); shown('p5.f', j.f(180)); ans.push([1000 * j.L, j.f(180)]); }
  const modes = n => Math.min(...Array.from({ length: 41 }, (_, i) => abs(n * 22 + (i - 20) * 50))); shown('p6.r', 22 / 28); shown('p6.r2', 44 / modes(2)); shown('p6.t', 0.6 * 44 / 6); ans.push([modes(1), modes(2)]);
  answers(ans, 4e-3);
};
