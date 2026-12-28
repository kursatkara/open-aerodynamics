(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, round, sin } = Math, S = SINDY, H = 0.05;
  /* ---------- find the law ---------- */
  /* A model swings with the angle x and the rate y, both measured with noise. The equations are found by sparse regression among ten terms. */
  const SYS = {
    'Capsule': { f: (x, y) => [y, -x + 0.1 * y - x * x * y], c: { 1: -1, 2: 0.1, 7: -1 }, say: 'ẏ = −x + 0.1 y − x² y' },
    'Stiff spring': { f: (x, y) => [y, -x - 0.1 * y - 0.5 * x * x * x], c: { 1: -1, 2: -0.1, 6: -0.5 }, say: 'ẏ = −x − 0.1 y − 0.5 x³' },
    'Pendulum': { f: (x, y) => [y, -sin(2 * x) / 2 - 0.05 * y], c: null, say: 'ẏ = −½ sin 2x − 0.05 y' }
  }, NAMES = Object.keys(SYS), cache = {};
  const write = (c, d = 2) => { const p = []; c.forEach((v, i) => { if (v) p.push(`${p.length ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : ''}${abs(v).toFixed(d)}${i ? ' ' + S.names[i] : ''}`); }); return p.join('') || '0'; };
  function solve(v) {
    const key = [v.sys, v.s, v.t, v.k, v.cut, v.weak, v.a].join('|'); if (cache[key]) return cache[key];
    const q = SYS[v.sys], N = round(v.t / H), clean = S.run(q.f, [v.a, 0], H, 600), U = S.noisy(clean.slice(0, N + 1), v.s / 100, 4), r = S.fit(U, H, { cut: v.cut, k: v.k, weak: v.weak ? min(25, Math.floor(N / 2) - 2) : 0 }), M = S.run(S.law(r.c), [v.a, 0], H, 600), good = q.c && r.c[0].every((z, i) => !!z === (i === 2)) && r.c[1].every((z, i) => !!z === !!q.c[i]);
    let e = 0; for (let i = 0; i <= 600; i++) { const m = M[i] || [9, 9]; e += min(4, (m[0] - clean[i][0]) ** 2); } const W = { q, U, clean, r, M, good, off: sqrt(e / 601), N }; if (Object.keys(cache).length > 40) Object.keys(cache).slice(0, 20).forEach(z => delete cache[z]); return (cache[key] = W);
  }
  const BASE = { sys: 'Capsule', s: 2, t: 30, k: 2, cut: 0.05, weak: false, a: 1.6 };
  Play.add({
    id: 'find-the-law', name: 'Find the law', theory: { solve },
    params: [{ name: 'sys', label: 'What swings', v: NAMES[0], of: NAMES }, num('s', 'Noise, percent', 2, 0, 15, 0.5), num('t', 'Length of the record', 30, 4, 30, 1), num('a', 'Start angle', 1.6, 0.3, 1.8, 0.05), whole(num('k', 'Smoothing, half width', 2, 0, 15, 1)), num('cut', 'Threshold', 0.05, 0, 1.2, 0.01), { name: 'weak', label: 'Weak form, no derivatives', v: false }],
    play: {
      about: 'Measure a swinging model, and let sparse regression write down its equation of motion.', still: true, glide: [],
      carry: v => ({ ...v, t: round(v.t), k: round(v.k) }),
      runs: [{ name: 'Raise the threshold', path: () => [{ set: { cut: 0 }, s: 0 }, { set: { cut: 1.1 }, s: 9 }] }, { name: 'Raise the noise', path: () => [{ set: { s: 0 }, s: 0 }, { set: { s: 15 }, s: 9 }] }],
      steps: [
        { name: 'Cut too much', ask: 'The threshold rises from 0.05 to 0.2. Which part of the behavior is lost?', pick: ['The oscillation', 'The motion that never ends', 'Nothing'], right: 1, wrong: { 0: 'The oscillation comes from the large terms, y and −x. They are far above the threshold.', 2: 'A small term can decide what happens after a long time.' }, from: BASE, set: { ...BASE, cut: 0.2 }, vs: true, then: 'The motion that never ends. The term 0.1 y falls below the threshold. It is small, but it feeds the oscillation. Without it the amplitude keeps shrinking. A small coefficient is not an unimportant one.' },
        { name: 'More noise', ask: 'The noise rises from 2% to 8%. Does the method still find the right terms?', pick: ['Yes', 'No'], right: 1, wrong: { 0: 'The path still looks right. Look at the terms themselves.' }, from: BASE, set: { ...BASE, s: 8 }, vs: true, then: 'No. It adds y³ to both equations, and the term 0.1 y is gone from ẏ. The path is still close to the truth, so a good path does not prove that the law is right.' },
        { name: 'Without derivatives', ask: 'Same noise of 8%, now in the weak form. And now?', pick: ['Exactly the right terms', 'The right terms and two small wrong ones', 'No better than before'], right: 1, wrong: { 0: 'It comes close to that, but 8% of noise is still too much to get rid of every wrong term.', 2: 'The noisy data are no longer differentiated, and that was the main source of the errors.' }, from: { ...BASE, s: 8 }, set: { ...BASE, s: 8, weak: true }, vs: true, then: 'The four right terms are there again, within 4%, and the path is much better. Two wrong terms of 0.07 and 0.08 lie just above the threshold. The weak form replaces derivatives of noisy data by integrals, in which most of the noise averages out.' },
        { name: 'Start on the loop', ask: 'The start angle is 0.65, so the model only runs along the closed loop. The noise is 2% as before. What happens?', pick: ['Same law', 'A wrong law'], right: 1, wrong: { 0: 'The law of the model is the same, but the data now show only one closed loop.' }, from: BASE, set: { ...BASE, a: 0.65 }, vs: true, then: 'A wrong law with ten terms. On the loop, x² + y² is almost constant, so that many combinations of terms look the same. The data must leave the loop to tell them apart.' },
        { name: 'A term is missing', ask: 'A pendulum has a sine, and the library has only powers. What does the method do?', pick: ['It fails', 'It finds a good substitute'], right: 1, wrong: { 0: 'A sine can be replaced by powers of x over a limited range.' }, from: { ...BASE, a: 1.2, s: 1, cut: 0.04 }, set: { ...BASE, sys: 'Pendulum', a: 1.2, s: 1, cut: 0.04 }, then: 'It finds −0.95 x + 0.49 x³ − 0.05 y, and the path is right. This is not the Taylor series, −x + 0.67 x³, but the best cubic between −1.2 and 1.2. Beyond that range it fails.' }
      ],
      lesson: [
        { say: 'Dots: measured angle and rate. The orange path is not a fit to these dots. It is the solution of the equation that was found, started at the same point.', set: BASE },
        { say: 'Below: the coefficients of all ten terms for ẋ and ẏ. The dashed lines are the threshold. Bars between them are removed, and the rest is fitted again.', set: BASE },
        { say: 'Without a threshold all twenty terms stay. The path is still good, but nobody can read this law.', set: { ...BASE, cut: 0 } },
        { say: 'Too much smoothing is as bad as too much noise: with a half width of 12 the law is wrong although the data are good.', from: BASE, set: { ...BASE, k: 12 }, vs: true },
        { say: 'A stiff spring has a cubic term in the angle. The same ten terms find it.', set: { ...BASE, sys: 'Stiff spring' } },
        { say: 'Now drag the dashed line in the lower plots. Between which thresholds does the capsule law stay the same?', set: BASE }
      ]
    },
    make(f, v) {
      const W = solve(v), R = v.ref && solve(v.ref), cl = z => max(-1.8, min(1.8, z)), A = f.axes({ x: 110, y: 80, w: 860, h: 330, xr: [0, 30], yr: [-2, 2], xt: [0, 5, 10, 15, 20, 25, 30], yt: [-1, 0, 1], dx: 0, dy: 0, xl: '', yl: '', grid: true }), P = f.axes({ x: 1110, y: 80, w: 420, h: 330, xr: [-1.8, 1.8], yr: [-1.8, 1.8], xt: [-1, 0, 1], yt: [-1, 0, 1], dx: 0, dy: 0, xl: '', yl: '', grid: true }); f.text(120, 40, 'Angle x', { at: 0, size: 28 }).text(970, 40, 'dots: measured · orange: solution of the law found', { at: 1, size: 22 }).text(970, 466, 'time', { at: 1, size: 24 }).text(1120, 40, 'Rate y against angle x', { at: 0, size: 26 });
      const path = (g, o) => { let q = []; const out = () => { if (q.length > 1) f.line(q, o); q = []; }; g.forEach(p => { if (p) q.push(p); else out(); }); out(); };
      W.U.forEach((u, i) => { if (i % 3 === 0) { const p = A(i * H, cl(u[0])), q = P(cl(u[0]), cl(u[1])); f.line([p, [p[0] + 0.1, p[1]]], { c: K, w: 6 }).line([q, [q[0] + 0.1, q[1]]], { c: GRAY, w: 6 }); } });
      path(W.clean.map((u, i) => (i % 2 || abs(u[0]) > 1.8 || abs(u[1]) > 1.8 ? null : P(...u))).filter((_, i) => i % 2 === 0), { c: K, w: 2, dash: 'dash' }); if (R) f.within(A, R.M.map((u, i) => [i * H, u[0]]), -2, 2, OLD); f.within(A, W.M.map((u, i) => [i * H, u[0]]), -2, 2, { c: ORANGE, w: 3 }, y => (abs(y) < 100 ? fx(y, 1) : 'without limit')); path(W.M.map(u => (abs(u[0]) > 1.8 || abs(u[1]) > 1.8 ? null : P(...u))), { c: ORANGE, w: 3 });
      // the coefficients before the threshold, two rows of ten bars
      const panel = (k, y, c) => { const B = f.axes({ x: 110, y, w: 700, h: 120, xr: [0, 10], yr: [-1.25, 1.25], xt: [], yt: [-1, 0, 1], dx: 0, dy: 0, xl: '', yl: '' }); W.r.full[k].forEach((z, i) => { const h = max(-1.25, min(1.25, z)), on = !!W.r.c[k][i]; f.line([B(i + 0.2, 0), B(i + 0.2, h), B(i + 0.8, h), B(i + 0.8, 0), B(i + 0.2, 0)], { c: on ? c : GRAY, area: true }); f.text(B(i + 0.5, 0)[0], y + 146, S.names[i], { size: 22, c: on ? c : GRAY }); }); const t = min(1.25, v.cut); f.line([B(0, t), B(10, t)], { c: K, w: 2, dash: 'dash' }).line([B(0, -t), B(10, -t)], { c: K, w: 2, dash: 'dash' }).line([B(0, 0), B(10, 0)], { c: K, w: 1 }); return B; };
      f.text(120, 494, 'Coefficients of ẋ', { at: 0, size: 24, c: BLUE }).text(120, 684, 'Coefficients of ẏ', { at: 0, size: 24, c: ORANGE }); const B1 = panel(0, 510, BLUE), B2 = panel(1, 700, ORANGE), H2 = B2(10, min(1.25, v.cut)); f.handles = [{ name: 'threshold', x: H2[0], y: H2[1], to: (x, y) => ({ cut: max(0, min(1.2, round(100 * (760 - y) / 120 * 2.5) / 100)) }) }];
      const one = write(W.r.c[0]), two = write(W.r.c[1]), cutup = s => { const w = s.split(/ (?=[+−] )/), o = ['']; w.forEach(z => { if ((o[o.length - 1] + ' ' + z).length > 34) o.push(z); else o[o.length - 1] += (o[o.length - 1] ? ' ' : '') + z; }); return o.length > 3 ? [...o.slice(0, 2), '… and more terms'] : o; }; f.text(870, 494, 'The law found', { at: 0, size: 26 }); let y = 536; const put = (h, s, c) => cutup(s).forEach((z, i) => { f.text(870, y, (i ? '      ' : h) + z, { at: 0, size: 26, c }); y += 36; }); put('ẋ = ', one, BLUE); y += 6; put('ẏ = ', two, ORANGE);
      y = 788; f.text(870, y, `True: ẋ = y,  ${W.q.say}`, { at: 0, size: 24, c: GRAY }); f.text(870, y + 36, W.q.c ? (W.good ? 'The right terms are found.' : 'Not the right terms.') : 'The sine is not among the ten terms.', { at: 0, size: 24, c: W.q.c && !W.good ? RED : K }).text(1530, y + 36, `error of the path ${fx(W.off, 2)}`, { at: 1, size: 24 }).fact('Error of the path', fx(W.off, 2));
      f.tip = (x, y) => {
        for (const [k, B, top] of [[0, B1, 510], [1, B2, 700]]) if (x > 110 && x < 810 && y > top - 10 && y < top + 160) { const i = max(0, min(9, Math.floor((x - 110) / 70))), z = W.r.full[k][i], c = W.r.c[k][i]; return { title: `The term ${S.names[i]} in ${k ? 'ẏ' : 'ẋ'}`, tex: tx`c_{all}=${n(z, 3)}\\ c_{kept}=${n(c, 3)}`, say: c ? 'First with all ten terms, then with the terms that were kept.' : 'It fell below the threshold and was removed.', at: B(i + 0.5, max(-1.25, min(1.25, z))) }; }
        if (y < 420 && x > 1100) { const q = [-1.8 + (x - 1110) / 420 * 3.6, 1.8 - (y - 80) / 330 * 3.6], a = S.law(W.r.c)(...q), b = W.q.f(...q); return { title: `At x = ${fx(q[0], 2)}, y = ${fx(q[1], 2)}`, tex: tx`\dot{y}_{found}=${n(a[1], 2)}\\ \dot{y}_{true}=${n(b[1], 2)}`, say: 'Far from the dots the law found is an extrapolation.', at: P(...q) }; }
        if (y < 420 && x > 110 && x < 970) { const i = round((x - 110) / 860 * 600), m = W.M[i]; return m ? { title: `Time ${fx(i * H, 1)}`, tex: tx`x_{found}=${n(m[0], 2)}\\ x_{true}=${n(W.clean[i][0], 2)}`, say: i > W.N ? 'After the end of the record: a prediction.' : 'Inside the record.', at: A(i * H, cl(m[0])) } : null; }
        return null;
      };
      f.save('record', 'Record and model', ['t', 'x_measured', 'v_measured', 'x_model', 'v_model'], () => W.U.map((u, i) => [i * H, u[0], u[1], W.M[i][0], W.M[i][1]]).filter(q => q.every(isFinite)), 'Synthetic data');
      terms(f, 'time in units of 1/ω. 20 values of x and y per unit, normal errors. Dashed path: true motion. Ten terms up to order 3.');
      return `ẋ = ${one}; ẏ = ${two}`;
    }
  });
})();
