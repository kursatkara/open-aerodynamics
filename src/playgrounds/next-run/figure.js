(function () {
  const { K, BLUE, RED, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, round } = Math, G = GLIDE;
  /* ---------- where to run next ---------- */
  /* Four runs are given. The others follow one by one from a rule, or from the points that were dragged. After every run the model is fitted
     again, with l and s of the largest likelihood unless l is set. */
  const X4 = [-4, 1, 7, 11], MOST = 11, RULES = ['Largest uncertainty', 'Largest expected gain', 'By hand'], ALL = G.dear.map(q => q[0]), HAND = [-6, 12, -1, 3, 9, 5, -2], cache = {}, T = range(145, i => -6 + i / 8);
  const model = (X, v) => (v.two ? G.two : G.one)(X, v.l ? { l: v.l } : {});
  function solve(v) {
    const hand = v.rule === RULES[2], key = [v.n, v.rule, v.two, v.l, hand ? range(v.n - 4, i => v['a' + i]) : ''].join('|'); if (cache[key]) return cache[key];
    let X = X4.slice(); const path = []; for (;;) { const h = model(X, v), top = max(...X.map(G.y)), t = G.test(h, X), g = v.rule === RULES[1] ? a => GP.gain(h, a, top) : a => sqrt(h.at(a).v), next = ALL.filter(a => !X.includes(a)).map(a => [g(a), a]).sort((a, b) => b[0] - a[0])[0]; path.push({ X: X.slice(), h, top, ...t, g, next: next[1], gain: next[0] }); if (X.length === v.n) break; X = [...X, hand ? v['a' + (X.length - 4)] : next[1]]; if (new Set(X).size < X.length) { const free = ALL.filter(a => !X.slice(0, -1).includes(a)).sort((a, b) => abs(a - X[X.length - 1]) - abs(b - X[X.length - 1])); X[X.length - 1] = free[0]; } }
    const W = { path, ...path[path.length - 1] }; if (Object.keys(cache).length > 40) Object.keys(cache).slice(0, 20).forEach(k => delete cache[k]); return (cache[key] = W);
  }
  const BASE = { n: 4, rule: RULES[1], two: false, l: 0 };
  Play.add({
    id: 'next-run', name: 'The next run', theory: { solve },
    params: [whole(num('n', 'Runs', 4, 4, MOST, 1)), { name: 'rule', label: 'How the next run is chosen', v: RULES[1], of: RULES }, { name: 'two', label: 'Add the cheap curve', v: false }, num('l', 'Length scale, degrees (0: from the data)', 0, 0, 15, 0.5), ...HAND.map((a, i) => ({ ...num('a' + i, '', a, -6, 12, 1), hidden: true }))],
    play: {
      about: 'Spend a few expensive runs well: let a Gaussian process choose the next angle of attack, or drag your own runs.', still: true, glide: [],
      fields: 'rule', carry: v => ({ ...v, n: round(v.n) }),
      runs: [{ name: 'Add runs one by one', path: () => [{ set: { n: 4 }, s: 0 }, { set: { n: MOST }, s: 9 }] }],
      steps: [
        { name: 'Where is it uncertain?', ask: 'Four runs are done. Where is the uncertainty largest?', pick: ['At the runs', 'Midway between runs', 'At the left end'], right: 2, from: { ...BASE, rule: RULES[0] }, set: { ...BASE, rule: RULES[0] }, then: 'At the left end, −6°. Outside the runs only one side has data. This is where the rule of the largest uncertainty puts the next run.' },
        { name: 'Find the best angle', ask: 'We want the highest lift-to-drag ratio. How many new runs does the expected gain need to find the best of the 19 angles?', pick: ['2', '5', '10'], right: 0, from: BASE, set: { ...BASE, n: 6 }, vs: true, then: 'Two: first 5°, then 4°, which is the best. The rule looks where the estimate is high or uncertain, and ignores the left half.' },
        { name: 'The other rule', ask: 'Now each new run goes to the largest uncertainty. Has it found the best angle after 6 runs as well?', pick: ['Yes', 'No'], right: 1, from: { ...BASE, n: 6 }, set: { ...BASE, n: 6, rule: RULES[0] }, vs: true, then: 'No. The best value is still 133, because the new runs went to both ends. But the curve as a whole is known better: the error is 9.8 instead of 20.5. A rule answers the question that it was made for.' },
        { name: 'Too stiff', ask: 'Four runs, but we claim to know that l = 15°. What happens to the band?', pick: ['It gets wider', 'It gets too narrow'], right: 1, from: BASE, set: { ...BASE, l: 15 }, vs: true, then: 'It gets too narrow: only 4 of the 15 unused runs lie inside. A stiff process believes that four runs fix the whole curve. The band is only as good as the length scale.' },
        { name: 'A cheap helper', ask: 'We add the cheap curve, computed at half the Reynolds number. What does it do to the error of the four-run model?', pick: ['Little', 'It almost halves it', 'It makes it worse'], right: 1, from: BASE, set: { ...BASE, two: true }, vs: true, then: 'It falls from 10.3 to 6.1. The cheap curve has the same peak, a little lower, and four runs are enough to correct it. The next run would now go straight to 4°, the best angle.' }
      ],
      lesson: [
        { say: 'The black dots are four expensive runs. The orange curve is the estimate, the shaded band twice its standard deviation. The open circles are runs that the model has not seen.', set: BASE },
        { say: 'Below is the expected gain: how much a run at this angle would improve the best value on average. The next run goes to its highest point.', set: BASE },
        { say: 'One more run, at 5°. The estimate rises there, and the band closes.', from: BASE, set: { ...BASE, n: 5 }, vs: true },
        { say: 'After six runs the best angle is found, and the expected gain has almost vanished. That is the sign to stop. The left half of the curve is hardly known, but we did not ask for it.', set: { ...BASE, n: 6 } },
        { say: 'To learn the whole curve, use the other rule. The lower right plot shows how the error falls with each run.', set: { ...BASE, n: 9, rule: RULES[0] } },
        { say: 'Now it is your turn: drag the ringed runs to other angles. Can you beat the rules?', set: { ...BASE, n: 7, rule: RULES[2] } }
      ]
    },
    make(f, v) {
      const W = solve(v), R = v.ref && solve(v.ref), A = f.axes({ x: 110, y: 80, w: 800, h: 430, xr: [-6, 12], yr: [-80, 200], xt: [-6, -3, 0, 3, 6, 9, 12], yt: [-50, 0, 50, 100, 150, 200], dx: 0, dy: 0, xl: '', yl: '', grid: true }), cl = y => max(-80, min(200, y)); f.text(120, 40, 'Lift / drag of the NACA 4412', { at: 0, size: 28 }).text(910, 40, 'orange: estimate and band · circles: runs not used', { at: 1, size: 22 });
      const L = T.map(a => { const q = W.h.at(a); return [a, q.m, 2 * sqrt(q.v)]; }); for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1]; f.line([A(p[0], cl(p[1] + p[2])), A(q[0], cl(q[1] + q[2])), A(q[0], cl(q[1] - q[2])), A(p[0], cl(p[1] - p[2])), A(p[0], cl(p[1] + p[2]))], { c: ORANGE, fill: true, w: 0 }); }
      if (v.two) { f.within(A, T.map(a => [a, G.low(a)]), -80, 200, { c: BLUE, w: 3, dash: 'dash' }).text(A(5.4, 0)[0], A(0, 30)[1], 'cheap curve, Re = 3 million', { at: 0, size: 22, c: BLUE }); }
      if (R) f.within(A, T.map(a => [a, R.h.at(a).m]), -80, 200, OLD); f.within(A, L, -80, 200, { c: ORANGE, w: 5 }, y => fx(y, 0));
      G.dear.forEach(q => { if (!W.X.includes(q[0])) f.arc(A(...q), 7, 0, 6.2832, { c: GRAY, w: 3 }); }); W.X.forEach((a, i) => { f.dot(A(a, G.y(a)), { c: K, w: 9 }); if (i > 3) f.text(A(a, 0)[0], A(0, G.y(a))[1] - 26, String(i + 1), { size: 22 }); });
      if (v.rule === RULES[2]) f.fields = W.X.slice(4).map((a, i) => ({ name: 'a' + i, label: `Run ${i + 5}: angle of attack, degrees`, value: a, step: 1, whole: true }));
      if (v.rule === RULES[2]) f.handles = W.X.slice(4).map((a, i) => ({ name: 'h' + i, x: A(a, 0)[0], y: A(0, G.y(a))[1], to: x => ({ ['a' + i]: max(-6, min(12, round(-6 + (x - 110) / 800 * 18))) }) }));
      // what decides the next run
      const g = T.map(W.g), top = max(...g, 1e-6), nice = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find(z => z >= 0.5 * top) || 100, B = f.axes({ x: 110, y: 600, w: 800, h: 180, xr: [-6, 12], yr: [0, 1.15 * max(top, nice)], xt: [-6, -3, 0, 3, 6, 9, 12], yt: [0, nice], dx: 0, dy: nice < 1 ? 1 : 0, xl: '', yl: '' }), gain = v.rule === RULES[1]; f.text(120, 566, gain ? 'Expected gain over the best value' : 'Standard deviation of the estimate', { at: 0, size: 26, c: BLUE }).text(910, 836, 'angle of attack, degrees', { at: 1, size: 24 }); f.line(T.map((a, i) => B(a, g[i])), { c: BLUE, w: 4 });
      if (v.rule !== RULES[2]) f.line([B(W.next, 0), A(W.next, 200)], { c: BLUE, w: 3, dash: 'dash' }).text(B(W.next, 0)[0] + (W.next > 8 ? -8 : 8), 612, `next: ${W.next}°`.replace('-', '−'), { at: W.next > 8 ? 1 : 0, size: 24, c: BLUE });
      // error against the number of runs
      const Q = f.axes({ x: 1040, y: 80, w: 490, h: 250, xr: [3.6, 11.4], yr: [0, 25], xt: range(8, i => i + 4), yt: [0, 10, 20], dx: 0, dy: 0, xl: '', yl: '' }), long = R && solve({ ...v.ref, n: MOST }), mine = solve({ ...v, n: MOST }); f.text(1050, 40, 'Error at the runs not used', { at: 0, size: 26 }).text(1530, 386, 'runs', { at: 1, size: 24 }); if (long) f.line(long.path.map(p => Q(p.X.length, min(25, p.rms))), OLD); f.line(mine.path.map(p => Q(p.X.length, min(25, p.rms))), { c: ORANGE, w: 3 }); mine.path.forEach(p => f.dot(Q(p.X.length, min(25, p.rms)), { c: p.X.length === v.n ? ORANGE : K, w: p.X.length === v.n ? 13 : 7 }));
      const facts = W => [['Best value so far', fx(W.top, 0), ORANGE], ['Error, unused runs', fx(W.rms, 1), ORANGE], ['Inside the band', `${W.hit} / ${W.n}`], ['Length scale', `${fx(W.h.l, 1)}°`], [gain ? 'Expected gain, next' : 'Uncertainty, next', fx(W.gain, 1), BLUE]]; rows(f, 960, 470, facts(W), v, R && facts(R)); if (v.two) f.text(960, 690, `Factor of the cheap curve ρ = ${fx(W.h.rho, 2)}`, { at: 0, size: 24, c: BLUE }); f.text(960, 740, `The best of all 19 angles: ${fx(max(...G.dear.map(q => q[1])), 0)} at 4°`, { at: 0, size: 24, c: GRAY });
      f.tip = (x, y) => {
        if (x > 100 && x < 920 && y > 70 && y < 520) { const a = -6 + (x - 110) / 800 * 18, near = W.X.find(b => abs(b - a) < 0.35 && abs(A(b, G.y(b))[1] - y) < 24), q = W.h.at(a); if (near !== undefined) return { title: `Run ${W.X.indexOf(near) + 1} at ${near}°`.replace('-', '−'), tex: tx`y=\frac{c_l}{c_d}=${n(G.y(near), 1)}`, say: 'The errors of the runs are taken as ±1.', at: A(near, G.y(near)) };
          return { title: `The estimate at ${fx(a, 1)}°`, tex: v.two ? tx`m=\rho y_c+m_d=${n(W.h.rho, 2)}(${n(G.low(a), 1)})${q.m - W.h.rho * G.low(a) < 0 ? '-' : '+'}${n(abs(q.m - W.h.rho * G.low(a)), 1)}=${n(q.m, 1)}\\ 2\sqrt{v}=${n(2 * sqrt(q.v), 1)}` : tx`m=m_0+\boldsymbol{k}\cdot\mathbf{K}^{-1}(\boldsymbol{y}-m_0)=${n(q.m, 1)}\\ 2\sqrt{v}=2\sqrt{s^2-\boldsymbol{k}\cdot\mathbf{K}^{-1}\boldsymbol{k}}=${n(2 * sqrt(q.v), 1)}`, say: v.two ? 'The cheap curve times its factor, plus a Gaussian process for the difference.' : `m₀ = ${fx(W.h.mean, 1)}, s = ${fx(W.h.s, 0)}, l = ${fx(W.h.l, 1)}°.`, at: A(a, cl(q.m)) }; }
        if (x > 100 && x < 920 && y > 580 && y < 800) { const a = max(-6, min(12, -6 + (x - 110) / 800 * 18)), q = W.h.at(a), s = sqrt(q.v), z = (q.m - W.top) / max(s, 1e-6); return gain ? { title: `Expected gain at ${fx(a, 1)}°`, tex: tx`G=(m-y^*)\Phi(z)+\sqrt{v}\varphi(z)=${n(W.g(a), 2)}\\ z=\frac{${n(q.m, 1)}-${n(W.top, 1)}}{${n(s, 1)}}=${abs(z) > 99 ? tx`\text{large}` : n(z, 2)}`, say: 'High where the estimate is close to the best value or above it, and where it is uncertain.', at: B(a, W.g(a)) } : { title: `Uncertainty at ${fx(a, 1)}°`, tex: tx`\sqrt{v}=${n(s, 1)}`, say: 'It depends on where the runs are, and on their values only through l and s.', at: B(a, W.g(a)) }; }
        if (x > 1000 && y < 350) { const p = mine.path[max(0, min(7, round(3.6 + (x - 1040) / 490 * 7.8) - 4))]; return { title: `After ${p.X.length} runs`, tex: tx`\sqrt{\frac{1}{${p.n}}\sum(m-y)^2}=${n(p.rms, 1)}`, say: 'Over all whole degrees that were not run. In a real project this number is not known; leave-one-out errors replace it.', at: Q(p.X.length, min(25, p.rms)) }; }
        return null;
      };
      terms(f, 'computed with a panel method coupled to boundary layers, Re = 6 million, free transition. New runs at whole degrees.');
      return `${v.n} runs: best value ${fx(W.top, 0)}, error ${fx(W.rms, 1)} at the ${W.n} angles that were not run.`;
    }
  });
})();
