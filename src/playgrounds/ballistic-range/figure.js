(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { shoot, fitShot, information, inverse, rnd, normal, critical, perD } = ENTRY, { sin, cos, sqrt, abs, log, min, max, exp, PI } = Math;
  /* ---------- a shot in a ballistic range, and what it tells about two damping coefficients ----------
     Synthetic data: the motion of the model with known coefficients, plus random errors of the angles. */
  const BODY0 = { m: 0.584, I: 1.55e-4, d: 0.07, S: 0.00385, V: 858, Cma: -0.09, CA: 1.58, CLa: -1.58 }, made = {};
  function shot(v) {
    const id = [v.C0, v.C2, v.a, v.N, v.L, v.e, v.rho, v.seed, v.shots].join('|'); if (made[id]) return made[id]; const old = Object.keys(made); if (old.length > 8) delete made[old[0]];
    const b = { ...BODY0, rho: v.rho }, s = v.L / b.d, truth = [v.a, 0, -0.09, v.C0, v.C2], u = rnd(v.seed * 101), y = shoot(b, truth, s, v.N).map(x => x + v.e * normal(u)), fit = [-0.08, -0.09, -0.1].map(c => fitShot(b, y, s, v.e, [y[0], 0, c, 0, 0])).reduce((a, q) => (q.chi2 < a.chi2 ? q : a));
    // what the plan of the test promises: this shot, and a second one with three times or a third of the angle
    const I = information(b, truth, s, v.N, v.e), a2 = v.a <= 8 ? 3 * v.a : v.a / 3, J = v.shots === 'Two amplitudes' ? information(b, [a2, 0, -0.09, v.C0, v.C2], s, v.N, v.e) : v.shots === 'The same shot twice' ? I : null, C = inverse(J ? I.map((r, i) => r.map((x, j) => x + J[i][j])) : I), P = perD(b);
    return (made[id] = { b, s, truth, y, fit, C, a2, P, d0: sqrt(C[1][1]), d2: sqrt(C[2][2]), r: C[1][2] / sqrt(C[1][1] * C[2][2]), swings: s * P.w / (2 * PI), crit: critical(b).flight, A: max(...shoot(b, truth, s, 200).map(abs)) });
  }
  const base = { C0: 0.3, C2: -0.47, a: 5, N: 30, L: 150, e: 0.5, rho: 1.2, seed: 3, shots: 'One shot' };
  Play.add({
    id: 'ballistic-range', name: 'Ballistic range', theory: { shot },
    params: [num('C0', 'True damping at small angles C₀', 0.3, -0.8, 0.6, 0.02), num('C2', 'True change to 10°, C₂', -0.47, -1, -0.1, 0.01), num('a', 'Angle at the first station, degrees', 5, 1, 24, 0.5), whole(num('N', 'Stations', 30, 20, 48, 1)), num('L', 'Length of the range, m', 150, 60, 200, 5), num('e', 'Error of one angle, degrees', 0.5, 0.1, 1.5, 0.1), num('rho', 'Density of the air, kg/m³', 1.2, 0.6, 1.6, 0.1), { name: 'shots', label: 'Plan', v: 'One shot', of: ['One shot', 'The same shot twice', 'Two amplitudes'] }, whole(num('seed', 'Number of the shot', 3, 1, 40, 1))],
    play: {
      still: true,
      about: 'Fire a model, measure its angle at the stations, and see how well the damping is known afterward.',
      runs: [{ name: 'Fire twelve shots', path: v => range(12, i => ({ set: { seed: i + 1 }, s: 0.8 })).concat([{ set: { seed: v.seed }, s: 0.3 }]) }, { name: 'From small to large angles', path: v => [{ set: { a: 1 }, s: 0.8 }, { set: { a: 24 }, s: 8 }, { set: { a: v.a }, s: 1 }] }],
      steps: [
        { name: 'More stations', ask: 'We go from 24 to 48 stations over the same length. By how much does the uncertainty of C₀ fall?', pick: ['By about 30%', 'By half', 'To a quarter'], right: 0, from: { ...base, N: 24 }, set: { ...base, N: 48 }, vs: true, then: 'By almost 30%, from 0.063 to 0.046. It falls with the square root of the number of points.' },
        { name: 'A longer range', ask: 'Now we keep 30 stations and make the range twice as long, from 90 to 180 m. What happens to the uncertainty of C₀?', pick: ['It falls by about 30%', 'It falls to less than a third', 'Nothing'], right: 1, from: { ...base, L: 90 }, set: { ...base, L: 180 }, vs: true, then: 'It falls to less than a third, from 0.15 to 0.04. The growth has more length to show itself, and the amplitude changes more, which separates C₀ from C₂.' },
        { name: 'Large angles', ask: 'We launch the model at 18° instead of 5°. The signal is much larger. Is C₀ known better now?', pick: ['Yes, much better', 'About the same', 'No, worse'], right: 2, from: { ...base }, set: { ...base, a: 18 }, vs: true, then: 'Worse, 0.14 in place of 0.06. The ellipse becomes thinner, but it turns. The shot knows the mean damping at 18° well and says little about zero.' },
        { name: 'The second shot', ask: 'We have a second model. Which shot helps more?', pick: ['The same one again', 'One with another amplitude'], right: 1, from: { ...base, shots: 'The same shot twice' }, set: { ...base, shots: 'Two amplitudes' }, vs: true, then: 'One with another amplitude. The same shot again brings the error of C₀ to 0.041, the other one to 0.026. A shot at 15° crosses the first ellipse, and both coefficients become clear.' },
        { name: 'Thinner air', ask: 'We halve the density in the range. What happens to the uncertainty of C₀?', pick: ['It stays', 'It grows'], right: 1, from: { ...base }, set: { ...base, rho: 0.6 }, vs: true, then: 'It grows almost fourfold, to 0.21. The air has less effect on the motion over the same length, and the model makes fewer swings.' }
      ],
      lesson: [
        { say: 'Dots are the measured angles. The gray line is the true motion, the orange line the fit. You never see the gray line in a real test.', set: { ...base } },
        { say: 'Look at the table. The static stability is known to a fraction of a percent. The damping is much less certain.', set: { ...base } },
        { say: 'On the right: the ellipse holds 95% of the estimates of many shots. The orange point is this one. Choose Fire twelve shots and watch it move.', set: { ...base, seed: 7 } },
        { say: 'With an error of 0.2° the ellipse shrinks in all directions, but it keeps its shape.', from: { ...base }, set: { ...base, e: 0.2 }, vs: true },
        { say: 'A second shot with another amplitude changes the shape. This is worth more than a better camera.', from: { ...base }, set: { ...base, shots: 'Two amplitudes' }, vs: true }
      ]
    },
    make(f, v) {
      const S = shot(v), T = v.ref && shot(v.ref), lim = S.A > 27 ? 45 : 30, X0 = 130, W = 880, D = v.L / (v.N - 1);
      // the range with its stations and the model on its way
      f.text(40, 34, 'The range: one station every ' + fx(D, 1) + ' m', { at: 0, size: 26 }).text(1010, 34, 'direction of flight →', { at: 1, size: 24, c: GREEN }); range(v.N, i => { const x = X0 + W * i / (v.N - 1); f.line([[x, 70], [x, 210]], { c: GRAY, w: 1.6 }); }); f.line([[X0, 140], [X0 + W, 140]], { c: GRAY, w: 2, dash: 'dash' });
      const fine = shoot(S.b, S.truth, S.s, 401), G = f.axes({ x: X0, y: 330, w: W, h: 460, xr: [0, v.L], yr: [-lim, lim], xt: range(Math.floor(v.L / 25) + 1, i => i * 25), yt: lim === 45 ? [-45, -30, -15, 0, 15, 30, 45] : [-30, -20, -10, 0, 10, 20, 30], dx: 0, dy: 0, xl: '', yl: '', zero: true }), put = (l, o, say) => f.within(G, l.map((a, i) => [i * v.L / (l.length - 1), a]), -lim, lim, o, say);
      const shell = ENTRY.outline(70 * PI / 180, 0.5, { a: 40 * PI / 180, r: 0.2 }), ring = [...shell.map(([x, r]) => [x, r]).reverse(), ...shell.map(([x, r]) => [x, -r])]; range(7, i => { const q = i / 6, a = fine[Math.round(q * 400)] * PI / 180, O = [X0 + W * q, 140]; f.line(ring.map(([x, z]) => { const u = x - 0.28; return [O[0] - 74 * (u * cos(a) + z * sin(a)), O[1] - 74 * (z * cos(a) - u * sin(a))]; }), Play.kit.BODY); });
      f.text(150, 298, 'Angle of attack, degrees', { at: 0, size: 26 }).text(1010, 298, 'against the distance in m', { at: 1, size: 24 }); put(fine, { c: GRAY, w: 6 }); put(shoot(S.b, S.fit.p, S.s, 401), { c: ORANGE, w: 3 }, y => `${fx(y, 0)}°`); S.y.forEach((a, i) => { if (abs(a) < lim) f.dot(G(i * D, a), { c: K, w: 11 }); });
      const p = S.fit.p, facts = S => [['C₀ of this fit', fx(S.fit.p[3], 2), ORANGE], ['C₂ of this fit', fx(S.fit.p[4], 2), ORANGE], ['C_{mα} of this fit', fx(S.fit.p[2], 4)], ['Error of C₀, plan', `± ${fx(S.d0, 3)}`, BLUE], ['Error of C₂, plan', `± ${fx(S.d2, 3)}`, BLUE], ['Swings in the range', fx(S.swings, 1)], ['Misfit χ²', `${fx(S.fit.chi2, 0)} of ${S.y.length - 5}`]]; rows(f, 1130, 70, facts(S), v, T && facts(T));
      // the plane of the two coefficients
      const c = [v.C0, v.C2], P = f.axes({ x: 1190, y: 420, w: 330, h: 370, xr: [v.C0 - 0.4, v.C0 + 0.4], yr: [v.C2 - 0.9, v.C2 + 0.9], xt: [-0.4, 0, 0.4].map(q => +(v.C0 + q).toFixed(2)), yt: [-0.6, 0, 0.6].map(q => +(v.C2 + q).toFixed(2)), dx: 1, dy: 1, xl: '', yl: '' });
      const oval = X => { const [a, b, d] = [X.C[1][1], X.C[1][2], X.C[2][2]], l1 = sqrt(a), l2 = b / l1, l3 = sqrt(max(0, d - l2 * l2)), r = sqrt(-2 * log(0.05)), out = []; let run = []; range(721, i => { const t = i * PI / 360, x = r * l1 * cos(t), y = r * (l2 * cos(t) + l3 * sin(t)); if (abs(x) <= 0.4 && abs(y) <= 0.9) run.push(P(v.C0 + x, v.C2 + y)); else { if (run.length > 1) out.push(run); run = []; } }); if (run.length > 1) out.push(run); return out; };
      f.text(1225, 388, 'C₂ against C₀, 95% region', { at: 0, size: 24 }); if (T) oval(T).forEach(l => f.line(l, OLD)); oval(S).forEach(l => f.line(l, { c: BLUE, w: 4 })); f.dot(P(...c), { c: K, w: 14 }); if (abs(p[3] - v.C0) < 0.4 && abs(p[4] - v.C2) < 0.9) f.dot(P(p[3], p[4]), { c: ORANGE, w: 16 });
      const h = G(0, min(lim, v.a)); f.handles = [{ name: 'a', x: h[0], y: h[1], to: (x, y) => +(2 * max(1, min(24, (560 - y) / 230 * lim))).toFixed(0) / 2 }];
      // what a tap explains
      const m = (x, d = 3) => n(x, d), known = () => ({ title: 'Uncertainty', tex: tx`\sigma_{C_0}=${m(S.d0)},\qquad\sigma_{C_2}=${m(S.d2)},\qquad r=${m(S.r, 2)}`, say: v.shots === 'One shot' ? 'From the covariance of the least squares estimate, for this plan and the true coefficients.' : v.shots === 'Two amplitudes' ? `Two shots, with first angles of ${fx(v.a, 1)}° and ${fx(S.a2, 1)}°, fitted together.` : 'Two equal shots, fitted together: smaller by the square root of 2.' });
      const table = [
        () => ({ title: 'Damping at small angles', tex: tx`\hat C_0=${m(p[3], 2)},\qquad C_0=${m(v.C0, 2)}`, say: 'The estimate from the points of this shot, and the true value.' }), () => ({ title: 'Change to 10°', tex: tx`C(\alpha)=C_0+C_2\left(\frac{\alpha}{10^\circ}\right)^2,\qquad\hat C_2=${m(p[4], 2)}`, say: `The true value is ${fx(v.C2, 2)}. Errors of C₀ and C₂ go in opposite directions.` }),
        () => ({ title: 'Static stability', tex: tx`\hat C_{m\alpha}=${m(p[2], 4)}`, say: 'True value −0.09. The frequency is many times larger than the growth rate, and both are found with the same absolute error, so this one is known well.' }), known, known, () => ({ title: 'Number of swings', tex: tx`\frac{L}{2\pi d}\sqrt{\frac{-C_{m\alpha}\rho Sd^3}{2I}}=${m(S.swings, 1)}`, say: 'Two stations per swing are not enough to see the amplitude.' }),
        () => ({ title: 'Misfit', tex: tx`\chi^2=\frac{1}{\sigma^2}\sum(\alpha_i-\alpha(s_i))^2=${m(S.fit.chi2, 1)}`, say: `Expected ${S.y.length - 5}, with a scatter of ${fx(sqrt(2 * (S.y.length - 5)), 0)}. Much more would mean a wrong model or a wrong error.` })];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 335) return table[max(0, min(6, Math.round((y - 70) / 40)))]();
        if (x > 1150 && y > 370 && y < 800) return { title: 'What one shot tells', tex: tx`\bar C(A)=C_0+\frac{C_2}{4}\left(\frac{A}{10^\circ}\right)^2`, say: 'A shot with a steady amplitude knows only this mean. The ellipse is long in the direction in which it stays the same.' };
        if (x > 120 && x < 1020 && y > 320 && y < 800) { const i = max(0, min(v.N - 1, Math.round((x - X0) / W * (v.N - 1)))); return { title: `Station ${i + 1}, at ${fx(i * D, 1)} m`, tex: tx`\alpha_{${i + 1}}=${m(S.y[i], 1)}^\circ,\qquad\mathrm{fit}\ ${m(S.y[i] - S.fit.res[i], 1)}^\circ`, say: `The residual is ${fx(S.fit.res[i], 1)}°, for an assumed error of ${fx(v.e, 1)}°.`, at: G(i * D, max(-lim, min(lim, S.y[i]))) }; }
        if (y > 50 && y < 230 && x < 1040) return { title: 'The model', tex: tx`d=70\ \mathrm{mm},\quad m=0.584\ \mathrm{kg},\quad V_1=858\ \mathrm{m/s}`, say: `At the end of the range it still has ${fx(100 * exp(-S.P.k * 1.58 * S.s), 0)}% of its speed. Values of M. Schoenenberger and E. M. Queen (2008); the damping is chosen by you.` }; return null;
      };
      terms(f, 'synthetic data for motion in one plane, linear static stability, known drag and lift slope, normal random errors. Gray: truth, orange: fit.');
      return `The fit gives a damping coefficient at small angles of ${fx(p[3], 2)}, for a true value of ${fx(v.C0, 2)}. With this plan its uncertainty is ${fx(S.d0, 3)}.`;
    }
  });
})();
