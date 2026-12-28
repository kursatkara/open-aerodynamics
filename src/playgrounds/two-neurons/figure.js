(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, round, tanh, abs, log10 } = Math;
  /* ---------- two neurons and a stall ---------- */
  /* c_l = b + v1 tanh k1(a - c1) + v2 tanh k2(a - c2), set by hand, and then improved by steps of the Levenberg-Marquardt method on all seven numbers. */
  const A = LADSON.map(q => q[0]), C = LADSON.map(q => q[1]), sc = a => [(a - 7.5) / 12], X = A.map(sc), Y = C.map(c => [c]), clip = (x, a, b, s) => max(a, min(b, round(x / s) * s));
  const net = v => ({ n: [1, 2, 1], p: [12 * v.k1, 12 * v.k2, v.k1 * (7.5 - v.c1), v.k2 * (7.5 - v.c2), v.v1, v.v2, v.b] }), err = m => sqrt(MLP.loss(m, X, Y)), memo = {};
  function trained(v) { const key = [v.k1, v.k2, v.c1, v.c2, v.v1, v.v2, v.b].join(); if (!memo[key]) { const m = net(v), P = [m.p.slice()], E = [err(m)]; for (let i = 0; i < 60; i++) { MLP.fit(m, X, Y, 1, 1e-6); P.push(m.p.slice()); E.push(err(m)); } const k = Object.keys(memo); if (k.length > 20) delete memo[k[0]]; memo[key] = { P, E }; } const t = memo[key]; return { m: { n: [1, 2, 1], p: t.P[v.t] }, E: t.E }; }
  const one = (p, i) => a => p[4 + i] * tanh(p[i] * sc(a)[0] + p[2 + i]), all = p => a => p[6] + one(p, 0)(a) + one(p, 1)(a), centre = (p, i) => 7.5 - 12 * p[2 + i] / p[i];
  const BASE = { c1: 2, k1: 0.05, v1: 2.3, c2: 10, k2: 0.3, v2: -0.3, b: 0.3, t: 0 }, GOOD = { ...BASE, c2: 17.5, k2: 1.5 };
  Play.add({
    id: 'two-neurons', name: 'Two neurons and a stall', theory: { net, trained, err },
    params: [whole(num('t', 'Training steps', 0, 0, 60, 1)), num('c2', 'Neuron 2: place, degrees', 10, -4, 20, 0.1), num('k2', 'Neuron 2: sharpness k', 0.3, 0.02, 4, 0.01), num('v2', 'Neuron 2: height v', -0.3, -2, 2, 0.01), num('c1', 'Neuron 1: place, degrees', 2, -4, 20, 0.1), num('k1', 'Neuron 1: sharpness k', 0.05, 0.02, 4, 0.01), num('v1', 'Neuron 1: height v', 2.3, -4, 4, 0.01), num('b', 'Offset b', 0.3, -1, 2, 0.01)],
    play: {
      about: 'Place two bends so that their sum follows a measured lift curve. Then let the training finish, and see whether it can.', still: true, glide: ['c1', 'k1', 'v1', 'c2', 'k2', 'v2', 'b', 't'],
      carry: v => ({ ...v, t: round(v.t) }),
      runs: [{ name: 'Train', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 60 }, s: 8 }] }, { name: 'Move neuron 2', path: () => [{ set: { t: 0, c2: 0 }, s: 0 }, { set: { c2: 20 }, s: 8 }] }],
      steps: [
        { name: 'What is a stall?', ask: 'Neuron 2 has the height −0.3. What does a sharper bend do to the lift curve?', pick: ['The lift falls more', 'The lift falls more suddenly', 'The stall comes later'], right: 1, wrong: { 0: 'How much the lift falls is set by the height v, and that stays.', 2: 'The place of the stall is set by c, and that stays.' }, from: { ...BASE, c2: 17.7, k2: 0.3 }, set: { ...BASE, c2: 17.7, k2: 3 }, vs: true, then: 'The sharpness k sets how suddenly, the height v how much, and the place c where. The drop is always 2v, here 0.6.' },
        { name: 'A good start', ask: 'Neuron 2 begins near the stall. How small does the error get in 60 steps?', pick: ['About 0.1', 'About 0.05', 'About 0.005'], right: 2, wrong: { 0: 'That is close to the error of a network that misses the stall. This one begins in the right place.', 1: 'Sixty steps are enough to get much further from this start.' }, from: GOOD, set: { ...GOOD, t: 60 }, vs: true, then: 'About 0.005. The training only had to sharpen a bend that was already in the right place.' },
        { name: 'A poor start', ask: 'Now neuron 2 begins at 10° as a wide bend. Will the training move it to the stall?', pick: ['Yes, it only takes longer', 'No, it stops elsewhere'], right: 1, wrong: { 0: 'Each step goes only downhill. Here the way to the stall first leads uphill.' }, from: BASE, set: { ...BASE, t: 60 }, vs: true, then: 'The error stops at 0.11. Both neurons have become wide bends. Every small change makes the loss larger, although a much better solution exists. This is a local minimum.' },
        { name: 'A hidden choice', ask: 'The good network puts the stall at 17.8°. How sure is that?', pick: ['Sure to 0.1°', 'Anywhere between 17.2° and 18.2°'], right: 1, wrong: { 0: 'The curve looks sharp, but it was fitted to points that are about 1° apart there.' }, from: { ...GOOD, c2: 17.5, k2: 3, t: 60 }, set: { ...GOOD, c2: 18, k2: 4, t: 0 }, vs: true, then: 'There is no measurement between 17.24° and 18.18°. Different places and heights of the bend can serve the points almost equally well. The network shows one of them, without a warning.' }
      ],
      lesson: [
        { say: 'Left: 17 measured lift coefficients, and in orange the sum of two neurons and an offset. Right: the two neurons alone.', set: BASE },
        { say: 'Drag the red point sideways to move neuron 2, and up or down to change its height. Where does it help most?', set: BASE },
        { say: 'Near 17.7° and with a sharp bend it makes the stall. The error in the table falls.', set: { ...BASE, c2: 17.7, k2: 2 } },
        { say: 'The rest is a task for the training. It changes all seven numbers together.', set: { ...BASE, c2: 17.7, k2: 2, t: 20 } },
        { say: 'Now begin with a wide bend at 10° and train again. Compare the errors.', set: { ...BASE, t: 60 } }
      ]
    },
    make(f, v) {
      const T = trained(v), p = T.m.p, G = v.ref, e = T.E[v.t], Q = G && trained(G), xs = range(301, i => -4.5 + i * 0.08);
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [-5, 20], yr: [-0.8, 2.2], xt: [-5, 0, 5, 10, 15, 20], yt: [-0.5, 0, 0.5, 1, 1.5, 2], dx: 0, dy: 1, xl: '', yl: '', grid: true, base: -0.8 }); f.text(120, 40, 'Lift coefficient over the angle of attack, degrees', { at: 0, size: 26 });
      const R = f.axes({ x: 990, y: 90, w: 520, h: 300, xr: [-5, 20], yr: [-3, 3], xt: [-5, 0, 5, 10, 15, 20], yt: [-2, 0, 2], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -3 }); f.text(1010, 40, 'The neurons alone:', { at: 0, size: 26 }).text(1236, 40, 'first', { at: 0, size: 26, c: BLUE }).text(1300, 40, 'second', { at: 0, size: 26, c: RED });
      const put = (B, g, a, b) => xs.map(x => B(x, max(a, min(b, g(x))))), curve = (g, o, say) => f.within(P, xs.map(x => [x, g(x)]), -0.8, 2.2, o, say); if (G) curve(all(Q.m.p), OLD); curve(all(p), { c: ORANGE, w: 5 }, y => fx(y, 1)); LADSON.forEach(q => f.dot(P(q[0], q[1])));
      f.line(put(R, one(p, 0), -3, 3), { c: BLUE, w: 4 }).line(put(R, one(p, 1), -3, 3), { c: RED, w: 4 });
      const at0 = v.t === 0; if (at0) f.handles = [[1, BLUE], [2, RED]].map(([i, c]) => { const q = R(v['c' + i] + 1 / v['k' + i] > 20 ? 20 : v['c' + i] + 1 / v['k' + i], max(-3, min(3, v['v' + i] * tanh(min(1, (20 - v['c' + i]) * v['k' + i]))))); f.line([q, [q[0] + 0.1, q[1]]], { c, w: 18 }); return { name: `neuron ${i}`, x: q[0], y: q[1], to: (x, y) => ({ ['c' + i]: clip(-5 + (x - 990) / 520 * 25 - 1 / v['k' + i], -4, 20, 0.1), ['v' + i]: clip((240 - y) / 50 / 0.76, i === 1 ? -4 : -2, i === 1 ? 4 : 2, 0.01) }) }; });
      const S = f.axes({ x: 990, y: 500, w: 520, h: 150, xr: [0, 60], yr: [-3, 0], xt: [0, 20, 40, 60], yt: [-2, -1, 0], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -3 }); f.text(1010, 452, 'Error over the training steps, as a power of 10', { at: 0, size: 26 }); const tr = E => E.map((q, i) => S(i, max(-3, min(0, log10(q))))); if (G) f.line(tr(Q.E), OLD); f.line(tr(T.E), { c: ORANGE, w: 4 }); const q = S(v.t, max(-3, min(0, log10(e)))); f.dot(q, { c: ORANGE, w: 12 });
      const facts = (E, z, p) => [['Error in lift now', fx(E[z.t], 4), ORANGE], ['Neuron 2: place', `${fx(centre(p, 1), 1)}°`, RED]]; rows(f, 990, 750, facts(T.E, v, p), v, G && facts(Q.E, G, Q.m.p));
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const a = -5 + (x - 100) / 760 * 25, j = A.reduce((b, q, i) => (abs(q - a) < abs(A[b] - a) ? i : b), 0), c = abs(A[j] - a) < 0.6 ? A[j] : a; return { title: `Angle ${fx(c, 1)}°`, tex: tx`c_{l}=b+a_{1}+a_{2}\\=${n(p[6], 2)}+(${n(one(p, 0)(c), 2)})+(${n(one(p, 1)(c), 2)})=${n(all(p)(c), 3)}`, say: c === A[j] ? `Measured: ${fx(C[j], 3)}.` : 'No measurement here.', at: P(c, max(-0.8, min(2.2, all(p)(c)))) }; } return null; };
      f.save('fit', 'Lift and the network', ['alpha_deg', 'cl_network'], () => xs.map(x => [x, all(p)(x)]));
      f.save('training', 'Error over the steps', ['step', 'error'], () => T.E.map((q, i) => [i, q]));
      terms(f, 'c_l = b + v₁ tanh k₁(α − c₁) + v₂ tanh k₂(α − c₂). NACA 0012, Re = 6 million, measured by Ladson (1988).');
      return `After ${v.t} training steps the error is ${fx(e, 4)}. ${v.t >= 30 && e > 0.05 ? 'The training is caught in a poor minimum.' : e < 0.01 ? 'The network follows the stall.' : ''}`;
    }
  });
})();
