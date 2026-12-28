(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, log10, sqrt, floor } = Math;
  /* ---------- place the points ---------- */
  /* u' = eps u'', u(0) = 0, u(1) = 1. A network with 8 units is trained by the Levenberg-Marquardt method on the residual at evenly spaced points,
     10 or 20 more points in a part of the length, and the two boundary values. */
  const EXTRA = { None: () => [], 'Right tenth': () => range(20, i => 0.9 + (i + 0.5) / 200), 'Both ends': () => range(20, i => (i < 10 ? 0 : 0.9) + ((i % 10) + 0.5) / 100) }, STEPS = 300, memo = {};
  const u0 = (x, e) => (Math.exp((x - 1) / e) - Math.exp(-1 / e)) / (1 - Math.exp(-1 / e)), at = (m, x) => PINN.at(m, 2 * x - 1)[0], res = (m, x, e) => { const u = PINN.at(m, 2 * x - 1); return 2 * u[1] - 4 * e * u[2]; };
  const points = v => [...range(v.n + 1, i => i / v.n), ...EXTRA[v.extra]()].sort((a, b) => a - b), TEST = range(1001, i => i / 1000);
  /* Root mean square error over the length. It is calculated after each of the 300 steps, so only the value of the network is, not its derivatives, and
     tanh z = 1 - 2 / (1 + e^{2z}), where e^{2z} grows by the same factor from one test point to the next. It starts anew after every 25 points. */
  const sum = new Float64Array(1001), error = (p, exact) => {
    sum.fill(p[24]); for (let i = 0; i < 8; i++) { const w = p[i], b = p[8 + i], v = p[16 + i], up = Math.exp(w * 0.004); for (let k = 0; k < 1001; k += 25) { let g = Math.exp(2 * (w * (2 * TEST[k] - 1) + b)); for (let j = k, end = min(k + 25, 1001); j < end; j++) { sum[j] += v * (1 - 2 / (1 + g)); g *= up; } } }
    let s = 0; for (let k = 0; k < 1001; k++) s += (sum[k] - exact[k]) ** 2; return sqrt(s / 1001);
  };
  function trained(v) {
    const key = [v.e, v.n, v.extra, v.seed].join(); if (!memo[key]) {
      const pts = points(v), q = 1 / sqrt(pts.length), e = v.e, m = PINN.make(8, v.seed, 2), T = [...pts.map(x => ({ x: 2 * x - 1, of: (u, a, b) => ({ r: q * (2 * a - 4 * e * b), d: [0, 2 * q, -4 * e * q] }) })), { x: -1, of: u => ({ r: 10 * u, d: [10, 0, 0] }) }, { x: 1, of: u => ({ r: 10 * (u - 1), d: [10, 0, 0] }) }];
      const P = [m.p.slice()], J = [PINN.cost(m, T)], state = {}; for (let i = 0; i < STEPS; i++) { const o = PINN.fit(m, T, 1, state); P.push(m.p.slice()); J.push(o[1]); } const exact = TEST.map(x => u0(x, e)), E = P.map(p => error(p, exact)), k = Object.keys(memo); if (k.length > 12) delete memo[k[0]]; memo[key] = { P, J, E, pts };
    } const t = memo[key]; return { m: { h: 8, p: t.P[v.t], q: 0 }, ...t };
  }
  const low = x => log10(max(1e-10, x)), power = x => { if (x >= 0.001) return fx(x, 3); const k = floor(log10(max(x, 1e-12))); return `${fx(x / 10 ** k, 1)}·10${String(k).replace(/./g, c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])}`; };
  const BASE = { e: 0.1, n: 20, extra: 'None', seed: 1, t: 0 }, THIN = { ...BASE, e: 0.01, n: 30, t: STEPS };
  Play.add({
    id: 'place-the-points', name: 'Place the points', theory: { trained, points, u0, at, res },
    params: [whole(num('t', 'Training steps', 0, 0, STEPS, 1)), num('e', 'Diffusion ε', 0.1, 0.01, 0.3, 0.01), whole(num('n', 'Intervals between even points', 20, 4, 80, 1)), { name: 'extra', label: '20 more points', v: 'None', of: Object.keys(EXTRA) }, whole(num('seed', 'Random start', 1, 1, 9, 1))],
    play: {
      about: 'A network has to solve a flow equation that is tested only at the blue points. Place them so that the solution is right, not only the loss small.', still: true, glide: ['t'], carry: v => ({ ...v, t: round(v.t) }),
      runs: [{ name: 'Train', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: STEPS }, s: 8 }] }],
      steps: [
        { name: 'A thick layer', ask: 'ε = 0.1 and 21 points. Does the network find the solution without any example of it?', pick: ['Yes', 'No'], right: 0, wrong: { 1: 'It is not shown an example. But the equation and the boundary values leave only one solution.' }, from: BASE, set: { ...BASE, t: STEPS }, vs: true, then: 'Yes. The equation at the points and the two boundary values are enough here.' },
        { name: 'A thin layer', ask: 'Now ε = 0.01 and 31 points. The loss after the training is below 0.0001. How large is the error?', pick: ['Below 0.01', 'About 0.1', 'About 1'], right: 2, wrong: { 0: 'The loss counts only what happens at the points. Between them the network is free.', 1: 'The network does not come close and miss a little. It finds another curve.' }, from: { ...THIN, t: 0 }, set: THIN, vs: true, then: 'About 1, as large as possible. The network jumps at the left end, between the first two points. The residual there is huge, but nobody tests it.' },
        { name: 'Help at the layer', ask: 'The true layer is at the right end. Do 20 more points there repair the solution?', pick: ['Yes', 'No'], right: 1, wrong: { 0: 'The new points test the right end. But the mistake sits at the left one.' }, from: THIN, set: { ...THIN, extra: 'Right tenth' }, vs: true, then: 'No. The network still hides its jump at the left end, where the points are far apart.' },
        { name: 'Close every gap', ask: 'We remove the additional points and use 60 even intervals. The distance is now 1.7 ε. And now?', pick: ['The solution is right', 'It is still wrong'], right: 0, wrong: { 1: 'The gap between two points is now too narrow for the jump of this network.' }, from: THIN, set: { ...THIN, n: 60 }, vs: true, then: 'It is right here. A hidden jump now needs a much narrower gap. But this is no proof: from other random starts a training can still fail. Try several.' }
      ],
      lesson: [
        { say: 'Left: the network in orange before the training, and the exact solution in black. The blue points show where the equation is tested.', set: BASE },
        { say: 'Move the training steps. The loss falls, and the network approaches the solution.', set: { ...BASE, t: STEPS } },
        { say: 'Top right: how far the equation is violated along the length. Between the points the residual can be larger than at them.', set: { ...BASE, e: 0.03, t: STEPS } },
        { say: 'Now a thin layer. The loss is tiny, and the solution is wrong. Look for the peak of the residual.', set: THIN },
        { say: 'Points at both ends also close the gaps that matter here. But for this you must know where a layer can be.', set: { ...THIN, extra: 'Both ends' } }
      ]
    },
    make(f, v) {
      const T = trained(v), G = v.ref, Q = G && trained(G), e = v.e, xs = [...range(401, i => i / 400), ...range(60, i => i / 1200), ...range(60, i => 1 - i / 1200)].sort((a, b) => a - b), J = T.J[v.t], E = T.E[v.t];
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [0, 1], yr: [-0.3, 1.3], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 0.5, 1], dx: 1, dy: 1, xl: '', yl: '', grid: true, base: -0.3 }); f.text(120, 40, 'Solution u over x', { at: 0, size: 26 });
      f.line(xs.map(x => P(x, u0(x, e))), { c: K, w: 3 }); if (G) f.within(P, xs.map(x => [x, at(Q.m, x)]), -0.3, 1.3, OLD); f.within(P, xs.map(x => [x, at(T.m, x)]), -0.3, 1.3, { c: ORANGE, w: 5 }, y => fx(y, 1)); const mark = (x, y) => { const p = P(x, y); f.line([p, [p[0] + 0.1, p[1]]], { c: BLUE, w: 9 }); }; T.pts.forEach(x => mark(x, -0.2));
      const top = r => max(-6, min(3, log10(max(1e-9, abs(r))))), R = f.axes({ x: 1000, y: 90, w: 510, h: 230, xr: [0, 1], yr: [-6, 3], xt: [0, 0.5, 1], yt: [-6, -3, 0, 3], dx: 1, dy: 0, xl: '', yl: '', grid: true, base: -6 }); f.text(1000, 40, 'Residual over x, as a power of 10', { at: 0, size: 26 }); f.line(xs.map(x => R(x, top(res(T.m, x, e)))), { c: GRAY, w: 2.5 }); T.pts.forEach(x => { const p = R(x, top(res(T.m, x, e))); f.line([p, [p[0] + 0.1, p[1]]], { c: BLUE, w: 8 }); });
      const S = f.axes({ x: 1000, y: 450, w: 510, h: 200, xr: [0, STEPS], yr: [-10, 1], xt: [0, 100, 200, 300], yt: [-9, -6, -3, 0], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -10 }); f.text(1000, 400, 'Over the steps:', { at: 0, size: 26 }).text(1185, 400, 'loss', { at: 0, size: 26, c: BLUE }).text(1250, 400, 'true error', { at: 0, size: 26, c: ORANGE }); const tr = z => z.map((q, i) => S(i, min(1, low(q)))); f.line(tr(T.J), { c: BLUE, w: 4 }).line(tr(T.E), { c: ORANGE, w: 4 }).dot(S(v.t, min(1, low(J))), { c: BLUE, w: 12 }).dot(S(v.t, min(1, low(E))), { c: ORANGE, w: 12 });
      const facts = (t, z) => [['Loss', power(t.J[z.t]), BLUE], ['True error', power(t.E[z.t]), ORANGE], ['Largest gap / ε', fx(max(...t.pts.map((x, i) => (i ? x - t.pts[i - 1] : 0))) / z.e, 1), K]]; rows(f, 1000, 740, facts(T, v), v, G && facts(Q, G));
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const s = round((x - 100) / 7.6) / 100, r = res(T.m, s, e); return { title: `x = ${fx(s, 2)}`, tex: tx`\hat{u}=${n(at(T.m, s), 3)}\ u=${n(u0(s, e), 3)}\\r=\hat{u}'-${n(e, 2)}\hat{u}''=${n(r, 4)}`, say: T.pts.some(q => abs(q - s) < 0.005) ? 'The equation is tested close to here.' : 'No test point here.', at: P(s, clip(at(T.m, s))) }; } return null; };
      f.save('solution', 'Solution', ['x', 'u_network', 'u_exact', 'residual'], () => xs.map(x => [x, at(T.m, x), u0(x, e), res(T.m, x, e)]));
      terms(f, `u' = ε u'', u(0) = 0, u(1) = 1. Network with 8 hidden units and 25 weights, trained by the Levenberg–Marquardt method.`);
      return `After ${v.t} steps the loss is ${power(J)} and the true error is ${power(E)}.${J < 1e-4 && E > 0.3 ? ' The loss is small, but the solution is wrong.' : ''}`;
    }
  });
})();
