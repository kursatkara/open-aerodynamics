(function () {
  const { K, BLUE, RED, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, log10, round, PI, cos, sin, hypot } = Math;
  /* ---------- POD of a cylinder wake ---------- */
  /* Snapshots of u and v at 81 x 33 points, rebuilt from the harmonics in wake.js, with random errors in % of the rms fluctuation. The
     coefficients of a mode are drawn from the flow without noise. Energies in U^2 D^2, the mean over time of the square of a coefficient. */
  const Z = WAKE, W = Z.h ** 2, cache = {}, NOISE = [], size = NU.dot(Z.mean, Z.mean), noiseOf = k => NOISE[k] || (NOISE[k] = (r => Float32Array.from(Z.H[0], () => r()))(NU.normal(1000 + k)));
  function solve(v) {
    const key = [v.m, v.dt, v.noise, v.mean].join('|'); if (cache[key]) return cache[key];
    const X = range(v.m, k => { const x = Z.at(k * v.dt); if (v.noise) { const e = noiseOf(k), s = v.noise / 100 * Z.rms; for (let i = 0; i < x.length; i++) x[i] += s * e[i]; } if (v.mean) for (let i = 0; i < x.length; i++) x[i] += Z.mean[i]; return x; });
    const S = NU.snapshots(X), all = S.s.reduce((a, x) => a + x * x, 0), o = { ...S, lam: S.s.map(x => x * x * W / v.m), share: S.s.map(x => x * x / all), rank: S.s.filter(x => x > 1e-7 * S.s[0]).length }; if (Object.keys(cache).length > 8) delete cache[Object.keys(cache)[0]]; return (cache[key] = o);
  }
  const part = (x, c) => WAKE.part(x, c), peak = g => g.reduce((a, b) => max(a, abs(b)), 1e-12), BASE = { t: 10, r: 2, j: 1, m: 40, dt: 0.5, noise: 0, show: 'v', mean: false };
  const flow = v => { const x = Z.at(v.t); if (v.mean) for (let i = 0; i < x.length; i++) x[i] += Z.mean[i]; return x; }, built = (S, v, x) => { const R = range(min(v.r, S.rank), i => i); return R.length ? NU.mix(R.map(S.U), R.map(i => NU.dot(S.U(i), x))) : x.map(() => 0); };
  /* The rest of the figure needs the coefficients of the flow at hundreds of moments. The flow is a sum of 12 harmonics, so each mode is multiplied once
     with every harmonic, and a coefficient at any time is the sum of these products. */
  const PH = range(24, k => Z.at(k / 24 / Z.St)), projected = (S, i) => { const l = S.parts || (S.parts = []); return l[i] || (l[i] = { h: Z.H.map(h => NU.dot(S.U(i), h)), mean: NU.dot(S.U(i), Z.mean) }); };
  const coefficient = (S, i, t, mean) => { const p = projected(S, i); return p.h.reduce((s, q, k) => s + q * (k % 2 ? sin : cos)(2 * PI * (Math.floor(k / 2) + 1) * Z.St * t), mean ? p.mean : 0); };
  // over one period: the error in parts of the fluctuation, and the largest error at any point and moment, in U
  const errors = (S, v) => { const key = `${v.r}`; S.err = S.err || {}; if (S.err[key]) return S.err[key]; const R = range(min(v.r, S.rank), i => i), U = R.map(S.U); let e = 0, s = 0, most = 0;
    PH.forEach((g, k) => { const x = v.mean ? g.map((q, i) => q + Z.mean[i]) : g, y = R.length ? NU.mix(U, R.map(i => coefficient(S, i, k / 24 / Z.St, v.mean))) : x.map(() => 0); s += NU.dot(x, x) - (v.mean ? size : 0); for (let i = 0; i < x.length; i += 2) { const d = (x[i] - y[i]) ** 2 + (x[i + 1] - y[i + 1]) ** 2; e += d; if (d > most) most = d; } });
    return (S.err[key] = [sqrt(e / s), sqrt(most)]); };
  const miss = (S, v) => errors(S, v)[0], worst = (S, v) => errors(S, v)[1];
  Play.add({
    id: 'wake-modes', name: 'Wake modes', theory: { solve, miss, worst },
    params: [num('t', 'Time tU/D', 10, 0, 24, 0.25), whole(num('r', 'Number of modes r', 2, 0, 12, 1)), whole(num('j', 'Mode shown', 1, 1, 8, 1)), whole(num('m', 'Number of snapshots', 40, 3, 60, 1)), num('dt', 'Time between snapshots, D/U', 0.5, 0.05, 8, 0.05), num('noise', 'Noise, % of the fluctuation', 0, 0, 200, 10), { name: 'show', label: 'Velocity', v: 'v', of: ['u', 'v'] }, { name: 'mean', label: 'Keep the mean in the snapshots', v: false }],
    play: {
      about: 'Take snapshots of a vortex street, find the modes with the most energy, and rebuild the flow from a few of them.', still: true, glide: ['t', 'noise'],
      carry: v => ({ ...v, r: round(v.r), j: round(v.j), m: round(v.m) }),
      runs: [{ name: 'Let it flow', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 24 }, s: 8 }] }, { name: 'Add modes one by one', path: v => [{ set: { r: 0 }, s: 0 }, { set: { r: 8 }, s: 8 }, { set: { r: v.r }, s: 0.5 }] }],
      steps: [
        { name: 'How many modes?', ask: 'Each snapshot holds 5346 velocities. How many modes carry 90% of the energy of the fluctuation?', pick: ['2', 'About 10', 'All 40'], right: 0, from: { ...BASE, r: 0 }, set: BASE, then: 'Two carry 94.6%. The vortex street repeats itself, so its snapshots lie close to a circle in a space of 5346 dimensions.' },
        { name: 'The second mode', ask: 'Modes 1 and 2 have almost the same energy. How do their pictures differ?', pick: ['Half the wavelength', 'Shifted along the flow', 'Not at all'], right: 1, from: BASE, set: { ...BASE, j: 2 }, then: 'Mode 2 is mode 1 shifted by a quarter wavelength. A structure that travels needs both, and (a₁, a₂) runs around the circle once in a period.' },
        { name: 'A slow camera', ask: 'We take a snapshot every 0.5 D/U. Now only every 5 D/U, less than two in a period of 6 D/U. What happens to the modes?', pick: ['They are wrong', 'They stay the same'], right: 1, from: BASE, set: { ...BASE, dt: 5 }, vs: true, then: 'They stay the same. POD does not use the order or the time of the snapshots. It only needs enough different ones. The frequency, however, would come out wrong.' },
        { name: 'Noise', ask: 'We add noise as strong as the fluctuation itself and find the modes again. With two of them we rebuild the true flow. Without noise the error was 23%. And now?', pick: ['About 100%', 'About 30%'], right: 1, from: BASE, set: { ...BASE, noise: 100 }, vs: true, then: 'About 32%. The noise is spread over all 40 modes, so the first two still have nearly the right shape. Look at the floor in the energies.' },
        { name: 'The mean', ask: 'We forget to take off the mean. What is mode 1 now?', pick: ['The same as before', 'The mean flow', 'Noise'], right: 1, from: BASE, set: { ...BASE, mean: true }, vs: true, then: 'It is the mean, with 92% of the squares. The former modes 1 and 2 are now 2 and 3. This energy says nothing about the unsteady motion.' }
      ],
      lesson: [
        { say: 'Top left: the crosswise velocity behind the cylinder, red up and blue down. The mean is taken off. One snapshot is one long column of numbers.', set: { ...BASE, t: 4 } },
        { say: 'Bottom left: the first mode, the fixed pattern with the most energy. Its coefficient tells how strongly it is present at each moment.', set: BASE },
        { say: 'One mode can only swell and fade in place. The rebuilt flow stands still and vanishes twice in a period.', set: { ...BASE, r: 1, t: 10 } },
        { say: 'Two modes travel. The point (a₁, a₂) on the right moves around a circle, and the rebuilt vortices move downstream.', set: { ...BASE, r: 2, t: 11.5 } },
        { say: 'The next pairs are the second and the third harmonic. They sharpen the vortices. With six modes 0.2% of the energy is left out.', from: BASE, set: { ...BASE, r: 6, j: 3 }, vs: true },
        { say: 'Three modes cut a pair in two. The error falls, but the second harmonic now stands still and only swells and fades. Keep pairs together.', set: { ...BASE, r: 3, j: 3 } }
      ]
    },
    make(f, v) {
      const S = solve(v), G = v.ref && solve(v.ref), c = v.show === 'u' ? 0 : 1, k = 60, X0 = 60, Y = [62, 346, 630], j = min(v.j, S.rank), x = flow(v), y = built(S, v, x), base = v.mean && !c, lim = c ? 0.6 : v.mean ? 1.2 : 0.45;
      const field = (g, y0, l, title) => { f.text(X0, y0 - 24, title, { at: 0, size: 26 }); const put = (a, b) => [X0 + a * Z.h * k, y0 + (Z.ny - 1 - b) * Z.h * k * 0.95]; NU.paint(f, g, Z.nx, Z.ny, put, l); f.colorKey(500, y0 - 20, NU.tones('bg'), [[1, y0 === Y[2] ? '−0.9 max' : fx(-0.9 * l, 2)], [5.5, '0'], [10, y0 === Y[2] ? '0.9 max' : fx(0.9 * l, 2)]], { w: 160, h: 12, size: 18 }); const body = range(33, i => [X0 + k + k / 2 * cos(i * PI / 16), y0 + 1.9 * k - 0.475 * k * sin(i * PI / 16)]); f.line(body, { c: 'bg', w: 0.1, area: true }).line(body, { c: K, w: 3 }); f.line([[X0, y0], [X0 + 10 * k, y0], [X0 + 10 * k, y0 + 3.8 * k], [X0, y0 + 3.8 * k], [X0, y0]], { c: GRAY, w: 2 }); };
      const name = v.show + (v.mean ? '' : '′'); let g = part(S.U(j - 1), c); const u = S.U(j - 1), at = 2 * (16 * Z.nx + 34) + 1, sign = (abs(u[at]) > 1e-3 ? u[at] : u[at - 10 * Z.nx - 1]) < 0 ? -1 : 1; g = g.map(q => q * sign);
      field(part(x, c), Y[0], lim, `Flow at tU/D = ${fx(v.t, 1)}: ${name}/U`); field(part(y, c), Y[1], lim, `Rebuilt from ${v.r} mode${v.r === 1 ? '' : 's'}`); field(g, Y[2], peak(g), `Mode ${j}, ${fx(100 * S.share[j - 1], 1)}% of the energy`);
      // energies
      const E = f.axes({ x: 790, y: 78, w: 390, h: 250, xr: [0, 16.6], yr: [-6, 0], xt: [1, 5, 10, 15], yt: [], dx: 0, xl: '', yl: '' }), lg = q => max(-6, log10(max(q, 1e-99))); f.text(800, 36, 'Share of the energy', { at: 0, size: 26 }); [[0, '1'], [-2, '0.01'], [-4, '0.0001'], [-6, '10⁻⁶']].forEach(([a, s]) => { const q = E(0, a); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], s, { at: 1, size: 22 }); });
      if (G) G.share.slice(0, 16).forEach((q, i) => q > 1e-6 && f.arc(E(i + 1, lg(q)), 12, 0, 6.2832, { c: GRAY, w: 3 })); S.share.slice(0, 16).forEach((q, i) => q > 1e-6 && f.dot(E(i + 1, lg(q)), { c: i < v.r ? ORANGE : K, w: i === j - 1 ? 14 : 8 }));
      // two coefficients
      const a = v.mean ? 1 : 0, b = a + 1, O = [1420, 200], q = 56, sg = i => { const u = S.U(i); return (abs(u[at]) > 1e-3 ? u[at] : u[at - 10 * Z.nx - 1]) < 0 ? -1 : 1; }, co = (i, t) => sg(i) * sqrt(W) * coefficient(S, i, t, v.mean), P = t => [O[0] + q * co(a, t), O[1] - q * co(b, t)];
      f.line([[O[0] - 140, O[1]], [O[0] + 140, O[1]]], { c: GRAY, w: 2 }).line([[O[0], O[1] - 130], [O[0], O[1] + 130]], { c: GRAY, w: 2 }).text(O[0] + 148, O[1] - 20, `a${'₁₂'[a]}`, { at: 1, size: 26 }).text(O[0] + 12, O[1] - 126, `a${'₂₃'[a]}`, { at: 0, size: 26 }).text(O[0], 36, 'Two coefficients', { size: 26 }); if (S.rank > b) { f.line(range(49, i => P(i / 48 / Z.St)), { c: GRAY, w: 3 }); f.dot(P(v.t), { c: ORANGE, w: 14 }); }
      // the coefficients over time
      const top = 2, A = f.axes({ x: 790, y: 430, w: 740, h: 150, xr: [0, 24], yr: [-top, top], xt: range(7, i => 4 * i), yt: [-2, 0, 2], dx: 0, dy: 0, xl: '', yl: '' }), T = range(145, i => i / 6); f.text(800, 392, 'Coefficients over time, tU/D', { at: 0, size: 26 }); [[a, ORANGE], [b, BLUE], [a + 2, RED]].forEach(([i, col], n) => { if (S.rank > i) f.within(A, T.map(t => [t, co(i, t)]), -top, top, { c: col, w: 4, dash: n === 2 ? 'dash' : undefined }).text(1300 + 70 * n, 392, `a${'₁₂₃₄'[i]}`, { at: 0, size: 26, c: col }); }); f.line([A(v.t, -top), A(v.t, top)], { c: GRAY, w: 3, dash: 'dash' });
      const sum = (S, r) => S.share.slice(0, r).reduce((p, q) => p + q, 0), facts = (S, v) => [['Energy in r modes', `${fx(100 * sum(S, v.r), 2)}%`, ORANGE], ['Error over one period', `${fx(100 * miss(S, v), 1)}%`, ORANGE], ['Sum of all λ, U²D²', fx(S.lam.reduce((p, q) => p + q, 0), 2)], ['Largest local error, U', fx(worst(S, v), 2), ORANGE]]; rows(f, 790, 700, facts(S, v), v, G && facts(G, v.ref));
      f.tip = (px, py) => {
        if (px >= X0 && px <= X0 + 10 * k) { const i = Y.findIndex(y0 => py >= y0 && py <= y0 + 3.8 * k); if (i < 0) return null; if (i === 1) return { title: 'Rebuilt from r modes', tex: tx`\boldsymbol{u}'_r(t)=\sum_{j=1}^{${v.r}}a_j(t)\boldsymbol{\phi}_j,\qquad a_j(t)=\langle\boldsymbol{u}'(t),\boldsymbol{\phi}_j\rangle`, say: 'The coefficients come from the flow at this time, by projection. POD alone does not predict them.' }; if (i === 2) return { title: `Mode ${j}`, tex: tx`\boldsymbol{\phi}_{${j}}=\frac{\mathbf{X}\boldsymbol{\psi}_{${j}}}{\sqrt{M\lambda_{${j}}}},\qquad\lambda_{${j}}=${n(S.lam[j - 1], 4)}`, say: 'A sum of the snapshots. The colors are scaled with its largest value, and the sign is free.' };
          const a = max(0, min(Z.nx - 1, round((px - X0) / k / Z.h))), b = max(0, min(Z.ny - 1, Z.ny - 1 - round((py - Y[0]) / (0.95 * k) / Z.h))), z = 2 * (b * Z.nx + a), xx = a * Z.h - 1, yy = b * Z.h - 2; return hypot(xx, yy) < 0.5 ? { title: 'The cylinder', tex: tx`Re=\frac{UD}{\nu}=100,\qquad St=\frac{fD}{U}=${n(Z.St, 3)}`, say: 'Laminar, two-dimensional flow.' } : { title: `At x/D = ${fx(xx, 2)}, y/D = ${fx(yy, 2)}`, tex: tx`\frac{u'}{U}=${n(Z.at(v.t)[z], 3)},\qquad\frac{v'}{U}=${n(Z.at(v.t)[z + 1], 3)}`, say: 'u and v at 2673 points make one snapshot of 5346 numbers.' }; }
        if (py < 350 && px > 770 && px < 1200) { const i = max(1, min(16, S.share.length, round((px - 790) / 390 * 16.6))); return { title: `Energy of mode ${i}`, tex: tx`\lambda_{${i}}=\overline{a_{${i}}^2}=${n(S.lam[i - 1], 4)},\qquad\frac{\lambda_{${i}}}{\sum\lambda_j}=${n(100 * S.share[i - 1], 3)}\%`, say: 'The mean square of the coefficient, in units of U²D². Half of it is the kinetic energy of this mode.', at: E(i, lg(S.share[i - 1])) }; }
        if (py < 350 && px >= 1200) return { title: 'Two coefficients', tex: tx`a_{${a + 1}}\approx\sqrt{2\lambda_{${a + 1}}}\cos\omega t\\ \sqrt{2\lambda_{${a + 1}}}=${n(sqrt(2 * S.lam[a]), 2)}`, say: 'One turn is one shedding period of 5.97 D/U. A circle means a wave that travels without changing its strength.' };
        return px > 780 && py > 380 && py < 620 ? { title: 'Coefficients over time', tex: tx`a_{${a + 1}}=${n(co(a, v.t), 2)},\qquad a_{${b + 1}}=${n(co(b, v.t), 2)}`, say: `At tU/D = ${fx(v.t, 1)}. The first two follow each other by a quarter period.` } : null;
      };
      terms(f, `cylinder at Re = 100, our own two-dimensional computation, kept as its mean and six harmonics.${v.noise ? ' Independent errors at every point.' : ''}${v.mean ? ' The mean was not taken off.' : ''}`);
      return `${v.r} mode${v.r === 1 ? '' : 's'}: ${fx(100 * sum(S, v.r), 1)}% of the energy, error ${fx(100 * miss(S, v), 1)}% of the fluctuation.`;
    }
  });
})();
