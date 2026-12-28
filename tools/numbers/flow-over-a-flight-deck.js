/* Checks of the section on the flow over a flight deck: the laminar bubble against published values and the stored stream function, the ship numbers read from
   the stored planes instead of the stored lines, frequencies and problems by hand. */
module.exports = ({ SHIP: S, near, num, shown, answers }) => {
  const { atan, PI, sqrt } = Math;
  // published lengths for the same flow (Erturk 2008): 2.922, 4.982, 8.237; and the change of sign of the wall shear in the stored stream function
  [[100, 2.922], [200, 4.982], [400, 8.237]].forEach(([R, x]) => { near(num('r' + R), x, 0.06, 'length at Re ' + R); if (R !== 500) near(num('r' + R + 'b'), x, 0.012, 'length at Re ' + R); });
  const zero = R => { let a = 0.6, b = 14; while (b - a > 1e-4) { const m = (a + b) / 2; if (S.psi(R, m, 0.1) < 0) a = m; else b = m; } return a; }; near(num('r500'), zero(500), 0.45, 'length at Re 500'); near(num('r200'), zero(200), 0.25, 'length at Re 200');
  // second bubble: it is thinner than the stored grid, so only its middle is checked, where the layer at the roof is slowest
  { let a = 6, q = 9; for (let x = 6; x < 13; x += 0.05) { const e = 1 - S.psi(400, x, 1.9); if (e < q) { q = e; a = x; } } near((num('roof0') + num('roof1')) / 2, a, 0.4, 'middle of the second bubble'); }
  { const [a, b, c] = [num('g10'), num('g20'), num('g40')]; near((a - b) / (b - c), 3, 1, 'second order in the mesh'); near(num('r200b'), c + (c - b) / 3, 0.011, 'extrapolation'); }
  shown('e1.u', 100 * 1.5e-5 / 0.02); shown('e1.x', 29.22); num('e1.u4');
  // ship: planes
  const c = 'a0', up = (x, y, q) => S.plane(c, 1, q, x, y); { let x = 2; while (x < 5 && S.center(c, 'u', x, 0.07) < 0) x += 0.01; near(num('xr'), x, 0.15, 'reattachment'); } let m = 0; for (let x = 0.2; x < 3; x += 0.05) for (let z = 0.05; z < 1; z += 0.05) m = Math.min(m, S.center(c, 'u', x, z)); near(num('umin'), -100 * m, 2.1, 'reversed flow'); near(num('xrf'), 2.92, 0.05, 'reattachment on the finer mesh'); near(num('xrm'), 6 * num('xrb'), 0.06, 'meters');
  near(num('u.o'), up(2.25, -2.25, 'u'), 0.0111, 'headwind outside'); near(num('u.i'), up(2.25, 0, 'u'), 0.0111, 'headwind at the spot'); near(num('w.i'), -up(2.25, 0, 'w'), 0.0101, 'downwash'); let w = 0; for (let y = -3; y <= 0; y += 0.125) w = Math.min(w, up(2.25, y, 'w')); near(num('w.m'), -w, 0.0101, 'largest downwash');
  // the finer mesh, from the stored rows themselves: 27 points a quarter of H apart from y = -3.5 on, so y = 0 is number 14 and y = -2.25 number 5
  { const l = S.C.b0.across, m = l[14], o = l[5]; shown('u.f', m[0]); shown('w.f', -m[2]); shown('p.duf', 15 * (o[0] - m[0])); shown('p.wf', -15 * m[2]); }
  // the three fluctuations add up to the turbulent kinetic energy of the plane
  { const l = S.C.a0.across[14]; near((l[3] ** 2 + l[4] ** 2 + l[5] ** 2) / 2, up(2.25, 0, 'k'), 0.002, 'energy'); shown('su', 100 * l[3]); shown('sw', 100 * l[5]); shown('p.sw', 15 * l[5]); } num('su.o'); num('w.o');
  near(num('p.du'), 15 * (up(2.25, -2.25, 'u') - up(2.25, 0, 'u')), 0.2, 'loss of headwind'); near(num('p.w'), -15 * up(2.25, 0, 'w'), 0.12, 'downwash, m/s'); near(num('p.eps'), 180 / PI * atan(-up(2.25, 0, 'w') / up(2.25, 0, 'u')), 0.7, 'angle');
  near(num('cp'), S.C.a0.cp.slice(0, 8).reduce((a, b) => a + b, 0) / 8, 0.03, 'pressure'); near(num('cpm'), 0.5 * 1.225 * 225 * 0.216, 1, 'suction');
  // spectra: the peak of the smoothed curve, the variance from the area against the fluctuations
  { const l = S.C.a0.fw, d = S.C.a0.df; let a = 0, b = 0; l.forEach((q, i) => { a += q * (i + 1) * d; b += q; }); let k = 1; for (let i = 1; i < l.length - 1; i++) if (l[i - 1] + l[i] + l[i + 1] > l[k - 1] + l[k] + l[k + 1]) k = i; near(num('st'), (k + 1) * d, 0.04, 'Strouhal number'); near(num('f'), (k + 1) * d * 2.5, 0.09, 'frequency'); near(num('t'), 1 / num('f'), 0.06, 'period'); let v = 0; l.forEach((q, i) => { v += q / (i + 1); }); near(sqrt(v), 0.1, 0.02, 'fluctuation of w from the spectrum');
    let s = 0; l.forEach((q, i) => { const x = (i + 1) * d; if (x >= 0.08 && x <= 0.8) s += q / (i + 1); }); shown('in', 100 * s / v); }
  shown('b0', 0.2 * 6 / 15); shown('b1', 2 * 6 / 15); shown('T', 642 * 27 * 0.09 / 12 * 0.4); num('hour');
  { const s = S.C.a0.sway, k = 6.5, e = s.map((x, i) => i < s.length - 6 ? x * s[i + 6] : 0).reduce((a, b) => a + b, 0) / s.reduce((a, b) => a + b * b, 0); near(num('Tl'), 6.5, 1, 'time scale'); near(e, 0.37, 0.2, 'correlation after six time units'); }
  shown('q1.re', 200); shown('q1.x', 49.89); shown('q2.s', 4.4 / 6); shown('q2.m', 2.2 / 0.06); shown('q2.r', 50); shown('q2.R', 8); shown('q2.Rm', 4); shown('q3.w', 1.44); shown('q3.e', 5.254); shown('q4.t', 9); shown('q4.u', 3.3); num('q4.a'); shown('q5.t', 450); shown('q5.s', 180); shown('q6.w', 5.0625); shown('q6.c', 3.375);
  answers([[200, 49.89], [4.4 / 6, 2.2 / 0.06], [1.44, 5.2538], [9, 3.3], [450, 180], [3.375, 5.0625]]);
};
