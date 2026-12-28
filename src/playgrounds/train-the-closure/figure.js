(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, log10, log } = Math;
  /* ---------- train the closure ---------- */
  /* Channel flow in wall units. A network with five hidden units learns the eddy viscosity of a reference formula (Cess) at some Reynolds numbers, from two
     kinds of inputs. Then the flow is solved with it at any Reynolds number (closure.js). */
  const C = CLO, KIND = { 'y/h and Reynolds number': 'raw', 'y⁺ and y/h, scaled': 'both' }, DATA = { '180': [180], '180 to 590': [180, 395, 590], '180 to 2000': [180, 550, 1000, 2000] }, TEST = [180, 300, 500, 800, 1300, 2000, 3200, 5200, 10000], refs = {}, memo = {};
  const ref = Re => refs[Re] || (Object.keys(refs).length > 60 && Object.keys(refs).forEach(k => delete refs[k]), refs[Re] = C.flow(Re, C.cess(Re))), net = v => C.learn(KIND[v.inputs], DATA[v.data], 5, v.seed);
  const curve = v => { const k = [v.inputs, v.data, v.seed].join(); return memo[k] || (memo[k] = TEST.map(Re => [Re, 100 * C.error(C.flow(Re, net(v)(Re)), ref(Re))])); }, solve = v => { const Re = round(10 ** v.r), P = C.flow(Re, net(v)(Re)); return { Re, P, R: ref(Re), e: 100 * C.error(P, ref(Re)) }; }, inside = v => { const D = DATA[v.data], Re = 10 ** v.r; return Re > D[0] * 0.95 && Re < D[D.length - 1] * 1.05; };
  const BASE = { inputs: 'y/h and Reynolds number', data: '180 to 590', r: 2.6, seed: 1 }, WALL = { ...BASE, inputs: 'y⁺ and y/h, scaled' };
  Play.add({
    id: 'train-the-closure', name: 'Train the closure', theory: { solve, curve, inside, net, ref },
    params: [{ name: 'inputs', label: 'Inputs of the network', v: BASE.inputs, of: Object.keys(KIND) }, { name: 'data', label: 'Training Reynolds numbers', v: BASE.data, of: Object.keys(DATA) }, num('r', 'Test: Reynolds number, power of 10', 2.6, 2.2, 4, 0.05), whole(num('seed', 'Random start', 1, 1, 9, 1))],
    play: {
      about: 'A small network learns the turbulence of a channel. Choose what it sees, and test it at Reynolds numbers where it has no data.', still: true, glide: ['r'], carry: v => ({ ...v, seed: round(v.seed) }),
      runs: [{ name: 'Raise the Reynolds number', path: () => [{ set: { r: 2.2 }, s: 0 }, { set: { r: 4 }, s: 8 }] }],
      steps: [
        { name: 'Inside the data', ask: 'Trained at 180, 395 and 590. The test is at 400. How well does the network do?', pick: ['Error of about 1%', 'Error of about 50%'], right: 0, wrong: { 1: '400 lies right beside 395, one of the training cases.' }, from: { ...BASE, r: 2.3 }, set: BASE, vs: true, then: 'About 1%. A small network can follow this smooth function where it has data. Some other random starts do worse, up to 14% here.' },
        { name: 'Outside', ask: 'The same network at the Reynolds number 5000. What happens to the velocity?', pick: ['A few percent of error', 'It is wrong by much more than 100%'], right: 1, wrong: { 0: 'A network can be good between its data and useless beyond them.' }, from: BASE, set: { ...BASE, r: 3.7 }, vs: true, then: 'Much more than 100%. The network does not know that the eddy viscosity grows with the Reynolds number beyond its data. With too little viscosity the velocity becomes far too high.' },
        { name: 'Other inputs', ask: 'We give it the wall distance in wall units, and scale the output. Same data. And now at 5000?', pick: ['Still useless', 'Error of a few percent or less'], right: 1, wrong: { 0: 'The data are the same, but in these units the new case looks almost like the old ones.' }, from: { ...BASE, r: 3.7 }, set: { ...WALL, r: 3.7 }, vs: true, then: 'A few percent or less. In wall units the layer at the wall is the same at all Reynolds numbers, and the scaling has the right limit away from it.' },
        { name: 'Too little data', ask: 'Now with these good inputs, but trained only at 180. Is the result at 5000 still good?', pick: ['Yes', 'No'], right: 1, wrong: { 0: 'Good inputs are not enough. The data also have to show what each of them does.' }, from: { ...WALL, r: 3.7 }, set: { ...WALL, data: '180', r: 3.7 }, vs: true, then: 'No. At one Reynolds number y⁺ and y/h always change together. The network cannot know which of them matters.' }
      ],
      lesson: [
        { say: 'Left: the velocity over the wall distance, both in wall units. Black is the reference, orange the flow with the learned eddy viscosity.', set: BASE },
        { say: 'Top right: the eddy viscosity itself. This is what the network has learned.', set: { ...BASE, r: 2.8 } },
        { say: 'Bottom right: the error in velocity at many Reynolds numbers. The gray band shows the training range.', set: { ...BASE, r: 3.2 } },
        { say: 'With wall units the error stays small far beyond the band.', set: { ...WALL, r: 3.7 } },
        { say: 'Try other random starts. Good inputs help, but they do not remove chance.', set: { ...WALL, r: 4, seed: 2 } }
      ]
    },
    make(f, v) {
      const q = solve(v), G = v.ref, Q = G && solve(G), Re = q.Re, top = q.R[q.R.length - 1].U;
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [0, 4], yr: [0, 40], xt: [0, 1, 2, 3, 4], yt: [0, 10, 20, 30, 40], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: 0 }), wall = F => F.filter(p => p.y >= 1).map(p => [log10(p.y), p.U]); f.text(120, 40, 'Velocity U⁺ over the wall distance y⁺, as a power of 10', { at: 0, size: 26 });
      if (Q) f.within(P, wall(Q.P), 0, 40, OLD); f.within(P, wall(q.R), 0, 40, { c: K, w: 4 }).within(P, wall(q.P), 0, 40, { c: ORANGE, w: 5 }, y => fx(y, 0));
      const m = max(...q.R.map(p => p.nt)) * 1.6, R = f.axes({ x: 1000, y: 90, w: 510, h: 230, xr: [0, 1], yr: [0, 1], xt: [0, 0.5, 1], yt: [], dx: 1, dy: 0, xl: '', yl: '', grid: true, base: 0 }), nu = F => F.map(p => [p.y / Re, p.nt / m]); f.text(1000, 40, 'Eddy viscosity from the wall to the center', { at: 0, size: 26 }); f.line(nu(q.R).map(z => R(...z)), { c: K, w: 4 }).within(R, nu(q.P), 0, 1, { c: ORANGE, w: 4 }, y => `${fx(1.6 * y, 1)} times the true peak`);
      const lo = e => max(-2, min(4, log10(max(1e-3, e)))), S = f.axes({ x: 1000, y: 450, w: 510, h: 200, xr: [2.2, 4], yr: [-2, 4], xt: [2.5, 3, 3.5, 4], yt: [-2, 0, 2, 4], dx: 1, dy: 0, xl: '', yl: '', grid: true, base: -2 }), D = DATA[v.data], a = max(2.2, log10(D[0]) - 0.02), b = log10(D[D.length - 1]) + 0.02; f.text(1000, 400, 'Error in %, over the Reynolds number: powers of 10', { at: 0, size: 24 });
      f.line([S(a, -2), S(b, -2), S(b, 4), S(a, 4)], { c: 'soft', w: 0.1, area: true }); const tr = z => curve(z).concat([[solve(z).Re, solve(z).e]]).sort((a, b) => a[0] - b[0]).map(p => S(max(2.2, log10(p[0])), lo(p[1]))); if (Q) f.line(tr(G), OLD); f.line(tr(v), { c: ORANGE, w: 4 }); f.dot(S(v.r, lo(q.e)), { c: ORANGE, w: 14 });
      const h = S(v.r, -2); f.handles = [{ name: 'Reynolds number', x: h[0], y: S(v.r, lo(q.e))[1], to: x => ({ r: max(2.2, min(4, round((2.2 + (x - 1000) / 510 * 1.8) * 20) / 20)) }) }];
      const pc = e => `${fx(e, e < 10 ? 1 : 0)}%`; rows(f, 1000, 740, [['Reynolds number', fx(Re, 0), K], ['Error in velocity', pc(q.e), ORANGE]], v, Q && [['Reynolds number', fx(Q.Re, 0), K], ['Error in velocity', pc(Q.e), ORANGE]]); f.text(120, 800, inside(v) ? 'The test lies inside the training range.' : 'The test lies outside the training range.', { at: 0, size: 26, c: inside(v) ? BLUE : RED });
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const yp = min(Re, 10 ** ((x - 100) / 190)), i = q.R.findIndex(p => p.y >= yp), a = q.R[max(0, i)], b = q.P[max(0, i)]; return { title: `Wall distance ${fx(a.y, a.y < 10 ? 1 : 0)}`, tex: tx`\frac{dU}{dy}=\frac{1-y/Re}{1+\nu_{t}}=\frac{${n(1 - a.y / Re, 2)}}{1+${n(b.nt, 1)}}\\U=${n(b.U, 1)}`, say: `Reference: ${fx(a.U, 1)}, eddy viscosity ${fx(a.nt, 1)}.`, at: P(log10(max(1, a.y)), min(40, b.U)) }; } return null; };
      f.save('profile', 'Velocity profiles', ['y_plus', 'U_plus_network', 'U_plus_reference', 'nu_t_plus_network', 'nu_t_plus_reference'], () => q.P.map((p, i) => [p.y, p.U, q.R[i].U, p.nt, q.R[i].nt]), 'nu_t_plus = eddy viscosity over viscosity. The reference is the model that gave the training data. It is no simulation');
      f.save('error', 'Error against Reynolds number', ['Re_tau', 'error_percent'], () => curve(v));
      terms(f, 'Fully developed channel flow, (1 + ν_t) dU/dy = 1 − y/Re in wall units. Reference: eddy viscosity of Cess (1958).');
      return `At the Reynolds number ${fx(Re, 0)} the error in velocity is ${pc(q.e)}.`;
    }
  });
})();
