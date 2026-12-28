(function () {
  const { K, BLUE, RED, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, log10, round } = Math;
  /* ---------- airfoil pressures from a few singular vectors ---------- */
  /* Pressures of the panel method at 100 points and 17 angles of attack from -4 to 12 degrees, with random errors of the standard
     deviation s. The mean of each row can be subtracted first (PCA). */
  const cache = {};
  function solve(v) {
    const key = [v.m, v.t, v.s, v.mean].join('|'); if (cache[key]) return cache[key]; const o = { m: v.m / 100, t: v.t / 100 }, P = PRES.matrix({ ...o, noise: v.s }), C = v.s ? PRES.matrix(o) : P, Q = v.mean ? PRES.center(P.X) : { M: P.X, mean: P.x.map(() => 0) }, S = NU.svd(Q.M), all = S.s.reduce((a, x) => a + x * x, 0);
    const at = (r, i, j) => { let z = Q.mean[i]; for (let k = 0; k < r; k++) z += S.s[k] * S.U[k][i] * S.V[k][j]; return z; }, err = r => { let e = 0; C.X.forEach((q, i) => q.forEach((x, j) => { e += (at(r, i, j) - x) ** 2; })); return sqrt(e / 1700); }, th = v.s ? PRES.threshold(100, 17, v.s) : 0;
    const W = { P, C, S, at, err: range(11, err), th, keep: S.s.filter(x => x > max(th, 1e-9 * S.s[0])).length, share: r => S.s.slice(0, r).reduce((a, x) => a + x * x, 0) / all, mean: Q.mean }; if (Object.keys(cache).length > 60) Object.keys(cache).slice(0, 30).forEach(k => delete cache[k]); return (cache[key] = W);
  }
  const BASE = { r: 3, a: 10, s: 0, m: 2, t: 12, mean: false }, upper = P => range(100, i => i).filter(i => P.up[i]), lower = P => range(100, i => i).filter(i => !P.up[i]), COL = [ORANGE, BLUE, RED];
  Play.add({
    id: 'pressure-modes', name: 'Pressure modes', theory: { solve },
    params: [whole(num('r', 'Number of modes r', 3, 0, 10, 1)), num('a', 'Angle of attack shown, degrees', 10, -4, 12, 1), num('s', 'Noise in the pressure coefficient', 0, 0, 0.5, 0.02), num('m', 'Camber, % of the chord', 2, 0, 6, 1), num('t', 'Thickness, % of the chord', 12, 6, 21, 1), { name: 'mean', label: 'Subtract the mean first (PCA)', v: false }],
    play: {
      about: 'Rebuild the pressure on an airfoil from a few singular vectors, add noise, and find out how many patterns the data contain.', still: true, glide: ['s'],
      carry: v => ({ ...v, r: round(v.r), a: round(v.a), m: round(v.m), t: round(v.t) }),
      runs: [{ name: 'Add modes one by one', path: v => [{ set: { r: 0 }, s: 0 }, { set: { r: 6 }, s: 7 }, { set: { r: v.r }, s: 0.5 }] }, { name: 'Sweep the angle', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 12 }, s: 6 }, { set: { a: v.a }, s: 1 }] }],
      steps: [
        { name: 'How many patterns?', ask: 'The matrix has 17 pressure curves with 100 values each. How many modes rebuild all of them exactly?', pick: ['3', '17', '100'], right: 0, wrong: { 1: 'That is the number of curves. It would take all of them only if no curve were a mix of others.', 2: 'There cannot be more modes than curves, and there are 17.' }, from: { ...BASE, r: 1 }, set: BASE, vs: true, then: 'Three. The velocity is a cos α + b sin α, so the pressure contains only 1, cos 2α and sin 2α. The fourth singular value is zero up to rounding.' },
        { name: 'Add noise', ask: 'Every pressure now gets a random error of 0.2. How many of the 17 singular values are then not zero?', pick: ['Still 3', 'All 17'], right: 1, wrong: { 0: 'That is so without errors. Noise is not made of the same three patterns.' }, from: BASE, set: { ...BASE, s: 0.2 }, vs: true, then: 'All 17. Noise has no pattern, so it spreads over all of them. The three of the signal stand above the red line, the best threshold of 3.3.' },
        { name: 'More modes', ask: 'With this noise we go from 3 modes to 8. What happens to the error, measured against the true pressure?', pick: ['It falls', 'It stays', 'It grows'], right: 2, wrong: { 0: 'The rebuilt curves come closer to the data. But the data contain the noise.', 1: 'The modes 4 to 8 are not empty. They contain noise, and it comes along.' }, from: { ...BASE, s: 0.2 }, set: { ...BASE, s: 0.2, r: 8 }, vs: true, then: 'It grows, from 0.09 to 0.15. The added modes contain only noise. With all 17 the error would be that of the data, 0.19.' },
        { name: 'Subtract the mean', ask: 'Without noise again. We subtract the mean of all 17 curves first. How many modes are needed now?', pick: ['2', '3', '4'], right: 0, wrong: { 1: 'Before, one of the three patterns was a constant one. The mean takes it over.', 2: 'Taking something away does not need a new pattern here, because the mean is itself a mix of the three.' }, from: BASE, set: { ...BASE, mean: true, r: 2 }, vs: true, then: 'Two. The mean takes over the constant pattern, and cos 2α and sin 2α remain. The first of them alone has 93.3% of the variance.' },
        { name: 'Another airfoil', ask: 'We change to a symmetric airfoil, 21% thick. Does the number of patterns change?', pick: ['Fewer', 'The same', 'More'], right: 1, wrong: { 0: 'A symmetric airfoil has simpler curves at α = 0. At other angles it needs the same three patterns.', 2: 'A thicker airfoil has other patterns, but the angle still enters in the same three ways.' }, from: BASE, set: { ...BASE, m: 0, t: 21 }, vs: true, then: 'The same. The patterns change with the shape, their number does not. It follows from the dependence on α, which is the same for every airfoil with thickness in this flow.' }
      ],
      lesson: [
        { say: 'The dots are the pressure at one angle of attack. With r = 0 nothing is kept yet, and the rebuilt pressure, the orange line, is zero everywhere.', set: { ...BASE, r: 0 } },
        { say: 'One mode: a fixed pattern times one weight for each angle. The curve has a suction peak, but of the wrong height: at 4° it is −1.66, where the data have −1.38.', set: { ...BASE, r: 1, a: 4 } },
        { say: 'Two and three modes: the peak has the right height, and the curve passes through all points. Look at the singular values: after the third they drop by fourteen powers of ten.', set: BASE },
        { say: 'Now with noise. The first three singular values hardly move. The others rise to a floor that depends only on the noise and the size of the matrix.', from: BASE, set: { ...BASE, s: 0.2 } },
        { say: 'The rebuilt curve is much closer to the truth than the data. The SVD averages over all 17 angles, although each was measured once.', set: { ...BASE, s: 0.2, a: 6 } },
        { say: 'With noise 0.5 the third singular value is only just above the threshold, 9.5 against 8.4. Noise has turned its mode so much that it hardly helps: the error is 0.23 with it and 0.24 without.', set: { ...BASE, s: 0.5 } }
      ]
    },
    make(f, v) {
      const W = solve(v), { P, C, S } = W, j = round(v.a) + 4, G = v.ref && solve(v.ref), jr = v.ref && round(v.ref.a) + 4, Q = f.axes({ x: 110, y: 90, w: 740, h: 650, xr: [0, 1], yr: [2, -6], xt: [0, 0.25, 0.5, 0.75, 1], yt: [2, 1, 0, -1, -2, -3, -4, -5, -6], dx: 2, dy: 0, xl: '', yl: '', grid: true });
      f.text(126, 40, 'Pressure coefficient, suction up', { at: 0, size: 28 }).text(850, 806, 'x/c', { at: 1, size: 26 });
      const draw = (g, o) => f.within(Q, range(100, i => [P.x[i], g(i)]), -6, 2, o, o.w > 4 ? y => fx(y, 1) : null);
      if (G) f.within(Q, range(100, i => [G.P.x[i], G.at(v.ref.r, i, jr)]), -6, 2, OLD);
      if (v.s) draw(i => C.X[i][j], { c: BLUE, w: 3, dash: 'dash' });
      range(100, i => { const y = P.X[i][j]; if (y > -6 && y < 2) f.dot(Q(P.x[i], y), { c: K, w: 5 }); }); draw(i => W.at(v.r, i, j), { c: ORANGE, w: 5 });
      f.text(840, 120, v.s ? 'dots: with noise · dashed: true · orange: rebuilt' : 'dots: data · orange: rebuilt', { at: 1, size: 22 });
      // singular values
      const lo = v.s ? -1 : -4, lg = y => max(lo, min(2, log10(max(y, 1e-30)))), E = f.axes({ x: 1010, y: 90, w: 520, h: 220, xr: [0, 17.6], yr: [lo, 2], xt: [1, 5, 10, 15], yt: [], dx: 0, xl: '', yl: '' }), sup = { '-4': '0.0001', '-2': '0.01', '-1': '0.1', 0: '1', 1: '10', 2: '100' };
      range(3 - lo, i => lo + i).filter(y => sup[y]).forEach(y => { const q = E(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], sup[y], { at: 1, size: 22 }); }); f.text(1020, 40, 'Singular values σ_j, j = 1 to 17', { at: 0, size: 26 });
      if (W.th) f.line([E(0, lg(W.th)), E(17.6, lg(W.th))], { c: RED, w: 3, dash: 'dash' }).text(1526, E(0, lg(W.th))[1] - 18, 'threshold', { at: 1, size: 22, c: RED });
      if (G) range(17, k => G.S.s[k] > 10 ** lo && f.arc(E(k + 1, lg(G.S.s[k])), 12, 0, 6.2832, { c: GRAY, w: 3 })); range(17, k => S.s[k] > 10 ** lo && f.dot(E(k + 1, lg(S.s[k])), { c: k < v.r ? ORANGE : K, w: 8 }));
      // the first modes along the chord
      const big = 0.6, U = f.axes({ x: 1010, y: 420, w: 520, h: 170, xr: [0, 1], yr: [-big, big], xt: [0, 0.5, 1], yt: [-0.5, 0, 0.5], dx: 1, dy: 1, xl: '', yl: '' }), sg = k => { const u = S.U[k]; let s = 0; u.forEach(x => { s += x; }); return s > 0 ? -1 : 1; }, shown = min(3, v.r, W.keep); f.text(1020, 384, 'Modes', { at: 0, size: 26 });
      range(shown, k => [upper(P), lower(P)].forEach((I, q) => f.line(I.map(i => U(P.x[i], max(-big, min(big, -sg(k) * S.U[k][i])))), { c: COL[k], w: q ? 2.5 : 5, dash: k === 2 ? 'dash' : undefined }))); range(shown, k => f.text(1110 + 60 * k, 384, `u${'₁₂₃'[k]}${k === 2 ? ', dashed' : ''}`, { at: 0, size: 26, c: COL[k] })); if (shown) f.text(1536, 384, 'thick: upper side', { at: 1, size: 22 });
      const facts = (W, v) => [['Share of the squares kept', `${fx(100 * W.share(v.r), 1)}%`, ORANGE], ['Error of the rebuilt pressure', fx(W.err[v.r], 3), ORANGE], ['Error of the data', fx(v.s ? sqrt(W.P.X.reduce((s, q, i) => s + q.reduce((a, x, c) => a + (x - W.C.X[i][c]) ** 2, 0), 0) / 1700) : 0, 3)], ['Modes above the threshold', String(W.keep), RED]]; rows(f, 960, 680, facts(W, v), v, G && facts(G, v.ref));
      f.tip = (x, y) => {
        if (x > 1000 && y > 70 && y < 330) { const k = max(0, min(16, round((x - 1010) / 520 * 17.6) - 1)); return { title: `Singular value ${k + 1}`, tex: tx`\sigma_{${k + 1}}=${S.s[k] > 1e-3 ? n(S.s[k], 2) : '0'},\qquad\frac{\sigma_{${k + 1}}^2}{\sum\sigma_j^2}=${n(100 * (W.share(k + 1) - W.share(k)), 2)}\%${W.th ? tx`\\ \tau=\omega(\beta)\sqrt{m}\,s=1.67(10)(${n(v.s, 2)})=${n(W.th, 2)}` : ''}`, say: W.th ? (S.s[k] > W.th ? 'Above the threshold: this mode makes the rebuilt pressure better.' : 'Below the threshold: this mode is mostly noise.') : S.s[k] > 1e-3 ? 'One of the patterns that the data contain.' : 'Zero up to rounding: the data do not contain another pattern.', at: E(k + 1, lg(S.s[k])) }; }
        if (x > 1000 && y > 360 && y < 620 && shown) return { title: 'Modes', tex: tx`\boldsymbol{u}_i\cdot\boldsymbol{u}_j=0\ (i\ne j),\qquad|\boldsymbol{u}_j|=1`, say: 'Each mode is a fixed pattern along the surface. Its sign is free: here it is chosen so that the sum over all points is positive.' };
        if (x < 100 || x > 860 || y < 80 || y > 760) return null; const near = range(100, i => [Math.hypot(Q(P.x[i], cl(W.at(v.r, i, j)))[0] - x, Q(P.x[i], cl(W.at(v.r, i, j)))[1] - y), i]).sort((a, b) => a[0] - b[0])[0], i = near[1], parts = range(min(3, v.r), k => S.s[k] * S.U[k][i] * S.V[k][j]), sum = W.at(v.r, i, j), sign = z => (z < 0 ? '' : '+') + n(z, 2);
        return { title: 'The rebuilt pressure', tex: tx`C_p=${v.mean ? tx`\overline{C_p}+` : ''}\sum_{j=1}^{${v.r}}\sigma_ju_jv_j\\ ${v.mean ? n(W.mean[i], 2) : ''}${parts.map((z, k) => (k || v.mean ? sign(z) : n(z, 2))).join('') || (v.mean ? '' : '0')}${v.r > 3 ? '+...' : ''}=${n(sum, 2)}`, say: `At x/c = ${fx(P.x[i], 2)} on the ${P.up[i] ? 'upper' : 'lower'} side. The data have ${fx(P.X[i][j], 2)} there.`, at: Q(P.x[i], cl(sum)) };
      };
      f.save('pressure', 'Pressure and its approximation', ['x_over_c', 'cp', 'cp_rebuilt'], () => range(100, i => [P.x[i], P.X[i][j], W.at(v.r, i, j)]), 'cp = the data, cp_rebuilt = from the chosen number of modes. One line for each panel, once around the airfoil');
      f.save('values', 'Singular values', ['mode', 'singular_value'], () => range(17, i => [i + 1, S.s[i]]));
      f.save('modes', 'First three modes', ['x_over_c', 'mode_1', 'mode_2', 'mode_3'], () => range(100, i => [P.x[i], S.U[0][i], S.U[1][i], S.U[2][i]]), 'Vectors of length 1. Their signs are free');
      terms(f, `inviscid, incompressible flow (panel method), α = −4° to 12° in 17 steps.${v.s ? ' Independent errors of equal size.' : ''}${v.mean ? ' The mean was subtracted.' : ''}`);
      return `${v.r} mode${v.r === 1 ? '' : 's'}: error ${fx(W.err[v.r], 3)} of the pressure coefficient. The data contain ${W.keep} pattern${W.keep === 1 ? '' : 's'}${v.s ? ' above the noise' : ''}.`;
    }
  });
})();
