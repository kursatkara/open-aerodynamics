(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, tanh } = Math;
  /* ---------- fool the surrogate ---------- */
  /* Three networks for lift and three for drag, trained on 20 to 317 runs of the coupled solver inside a box of angles, cambers and thicknesses, against
     the polars that the same solver gives for six airfoils. All runs and weights are in surrogates.js. */
  const S = SURR, FOIL = { 'NACA 0012': ['0012', 0, 0.12], 'NACA 2412': ['2412', 0.02, 0.12], 'NACA 4415': ['4415', 0.04, 0.15], 'NACA 6409': ['6409', 0.06, 0.09], 'NACA 9406': ['9406', 0.09, 0.06], 'NACA 2421': ['2421', 0.02, 0.21] }, RUNS = ['20', '40', '80', '160', '317'];
  const net = (w, q) => { const x = [q[0] / 5 - 1, q[1] / 0.03 - 1, (q[2] - 0.135) / 0.045], p = w.p; let y = p[40]; for (let i = 0; i < 8; i++) y += p[32 + i] * tanh(p[3 * i] * x[0] + p[3 * i + 1] * x[1] + p[3 * i + 2] * x[2] + p[24 + i]); return w.m + w.s * y; };
  const ask = (v, a) => { const [, m, t] = FOIL[v.foil], E = S.nets[v.data], q = [a, m, t], l = E.l.map(w => net(w, q)), d = E.d.map(w => net(w, q)), mean = z => (z[0] + z[1] + z[2]) / 3; return { l, d, cl: mean(l), cd: mean(d), ld: 1e4 * mean(l) / mean(d) }; }, truth = (v, a) => S.foils[FOIL[v.foil][0]].find(q => q[0] === a), inside = (v, a) => { const [, m, t] = FOIL[v.foil]; return a >= 0 && a <= 10 && m <= 0.06 && t >= 0.09 && t <= 0.18; };
  const BASE = { foil: 'NACA 2412', data: '80', a: 6, see: false };
  Play.add({
    id: 'fool-the-surrogate', name: 'Fool the surrogate', theory: { net, ask, truth, inside, FOIL, S },
    params: [{ name: 'foil', label: 'Airfoil', v: 'NACA 2412', of: Object.keys(FOIL) }, { name: 'data', label: 'Training runs', v: '80', of: RUNS }, num('a', 'Angle of attack, degrees', 6, -6, 16, 1), { name: 'see', label: 'Show the solver', v: false }],
    play: {
      about: 'Three networks answer in place of a flow solver. Find a question that they answer wrongly, then show the solver.', still: true, glide: ['a'], carry: v => ({ ...v, a: round(v.a) }),
      runs: [{ name: 'Sweep the angle', path: () => [{ set: { a: -6 }, s: 0 }, { set: { a: 16 }, s: 8 }] }],
      steps: [
        { name: 'A fair question', ask: 'NACA 2412 at 6°, 80 training runs. How far is the drag of the networks from the solver?', pick: ['About 1 count or less', 'About 10 counts', 'About 30 counts'], right: 0, wrong: { 1: 'That would be much for a question in the middle of the training runs.', 2: 'Errors of that size come outside the training runs, not among them.' }, from: BASE, set: { ...BASE, see: true }, vs: true, then: 'Less than one count. Angle, camber and thickness lie inside the box of the training runs.' },
        { name: 'Beyond 10°', ask: 'The same airfoil at 15°, now with all 317 runs. Will the solver give more or less drag than the networks?', pick: ['More', 'Less', 'The same'], right: 0, wrong: { 1: 'That would be so if the drag grew more slowly toward the stall. It grows faster.', 2: 'The networks nearly agree with each other. That does not mean that they agree with the solver.' }, from: { ...BASE, data: '317', a: 15 }, set: { ...BASE, data: '317', a: 15, see: true }, vs: true, then: 'More. Close to the stall the boundary layer thickens quickly. The training runs end at 10°, so all three networks miss this, although they nearly agree.' },
        { name: 'A tempting design', ask: 'NACA 9406 at 11° with 80 runs. The networks promise a lift-to-drag ratio above 110. What does the solver say?', pick: ['About the same', 'Much less'], right: 1, wrong: { 0: 'This airfoil has more camber than any of the training runs. There the networks only guess.' }, from: { ...BASE, foil: 'NACA 9406', a: 11 }, set: { ...BASE, foil: 'NACA 9406', a: 11, see: true }, vs: true, then: 'Much less. An optimizer that trusts the networks would choose such a point. This is why the winner of a search has to be computed again.' },
        { name: 'More data?', ask: 'The same question with 317 runs in place of 80. Do the networks now come close to the solver?', pick: ['Yes', 'No'], right: 1, wrong: { 0: 'The networks have more runs, but none of them near this airfoil.' }, from: { ...BASE, foil: 'NACA 9406', a: 11, see: true }, set: { ...BASE, foil: 'NACA 9406', a: 11, data: '317', see: true }, vs: true, then: 'No. The drag rises from 181 to about 213 counts, but the solver gives 317. The additional runs lie in the same box. More data help most where they are.' }
      ],
      lesson: [
        { say: 'Left: drag against the angle of attack. The three orange lines are three networks, trained on the same runs from different random starts.', set: BASE },
        { say: 'The shaded band shows the angles of the training runs, 0 to 10°. Now show the solver: the black points.', set: { ...BASE, see: true } },
        { say: 'Move the angle beyond 10°. The lines leave the points, and they leave them together.', set: { ...BASE, a: 15, see: true } },
        { say: 'Bottom right: where the airfoil lies among the training runs, in the plane of camber and thickness.', set: { ...BASE, foil: 'NACA 9406', a: 5, see: true } },
        { say: 'With 80 runs the three networks often end in the same minimum. Their spread is then zero, but their error is not.', set: { ...BASE, foil: 'NACA 2421', a: 12, see: true } }
      ]
    },
    make(f, v) {
      const a = v.a, Q = ask(v, a), T = truth(v, a), G = v.ref, [, m, t] = FOIL[v.foil], xs = range(133, i => -6 + i / 6), pc = x => Math.round(1000 * x) / 10;
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [-6, 16], yr: [60, 300], xt: [-5, 0, 5, 10, 15], yt: [100, 150, 200, 250, 300], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: 60 }); f.text(120, 40, 'Drag in counts over the angle of attack, degrees', { at: 0, size: 26 });
      f.line([P(0, 60), P(10, 60), P(10, 300), P(0, 300)], { c: 'soft', w: 0.1, area: true }).text(P(5, 0)[0], 112, 'angles of the training runs', { size: 22, c: GRAY });
      const lines = (z, o) => S.nets[z.data].d.forEach((w, i) => f.within(P, xs.map(x => [x, net(w, [x, FOIL[z.foil][1], FOIL[z.foil][2]])]), 60, 300, o)); if (G && (G.data !== v.data || G.foil !== v.foil)) lines(G, { ...OLD, w: 2 }); lines(v, { c: ORANGE, w: 3 });
      if (v.see) S.foils[FOIL[v.foil][0]].forEach(q => { if (q[2] < 300) f.dot(P(q[0], q[2])); else f.beyond(P(q[0], 300), true, q[0] === a ? fx(q[2], 0) : '', { side: 1 }); }); f.line([P(a, 60), P(a, 300)], { c: K, w: 2, dash: 'dash' }); const h = P(a, max(60, min(300, Q.cd))); if (Q.cd <= 300) f.dot(h, { c: ORANGE, w: 14 }); else f.beyond(h, true, `mean ${fx(Q.cd, 0)}`, { c: ORANGE, side: a > 9 ? -1 : 1 }); f.handles = [{ name: 'angle', x: h[0], y: h[1], to: x => ({ a: max(-6, min(16, round(-6 + (x - 100) / 760 * 22))) }) }];
      const R = f.axes({ x: 1000, y: 470, w: 470, h: 220, xr: [0, 10], yr: [5, 22], xt: [0, 3, 6, 9], yt: [6, 9, 12, 15, 18, 21], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: 5 }); f.text(1000, 420, 'Thickness over camber, % of the chord: training runs', { at: 0, size: 24 });
      S.train.slice(0, +v.data).forEach(q => { const p = R(100 * q[1], 100 * q[2]); f.line([p, [p[0] + 0.1, p[1]]], { c: GRAY, w: 6 }); }); const me = R(pc(m), pc(t)); f.line([me, [me[0] + 0.1, me[1]]], { c: inside(v, 5) ? BLUE : RED, w: 20 });
      const facts = (z, w, s) => { const W = truth(z, z.a), lo = min(...w.d), hi = max(...w.d); return [['Networks: drag, counts', fx(w.cd, 1), ORANGE], ['their spread', fx(hi - lo, 1), ORANGE], ['lift-to-drag ratio', fx(w.ld, 0), ORANGE], ['Solver: drag, counts', z.see ? (W ? fx(W[2], 1) : 'no solution') : '?', K], ['lift-to-drag ratio', z.see ? (W ? fx(1e4 * W[1] / W[2], 0) : 'no solution') : '?', K]]; }; rows(f, 1000, 110, facts(v, Q), v, G && facts(G, ask(G, G.a)));
      f.text(1000, 340, inside(v, a) ? 'This question lies inside the training box.' : 'This question lies outside the training box.', { at: 0, size: 26, c: inside(v, a) ? BLUE : RED });
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const b = max(-6, min(16, round(-6 + (x - 100) / 760 * 22))), q = ask(v, b), w = truth(v, b); return { title: `${v.foil} at ${fx(b, 0)}°`, tex: tx`c_{l}=${n(q.cl, 3)}\\ c_{d}=${n(q.cd / 1e4, 5)}\\ \frac{c_{l}}{c_{d}}=${n(q.ld, 0)}`, say: v.see ? (w ? `Solver: lift ${fx(w[1], 3)}, drag ${fx(w[2], 1)} counts.` : 'The solver finds no solution here.') : 'Mean of the three networks.', at: P(b, max(60, min(300, q.cd))) }; } return null; };
      terms(f, 'NACA 4-digit airfoils, Re = 3 million, transition at 5%. Solver: panel method with boundary layers. 1 count = 0.0001.');
      return `${v.foil} at ${fx(a, 0)}°: the networks give ${fx(Q.cd, 1)} counts${v.see ? (T ? `, the solver ${fx(T[2], 1)}.` : ', and the solver finds no solution.') : '. Show the solver to check.'}`;
    }
  });
})();
