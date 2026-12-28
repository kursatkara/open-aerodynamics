(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, sqrt, exp, abs, floor, ceil } = Math;
  /* ---------- drift and spread ---------- */
  /* A lattice Boltzmann method with two directions for a scalar, as a circuit with one ancilla that is measured after every step (qubits.js). */
  const N = 128, KINDS = { spot: s => i => exp(-(((i - 64) / s) ** 2) / 2), 'two spots': s => i => exp(-(((i - 44) / s) ** 2) / 2) + exp(-(((i - 84) / s) ** 2) / 2), front: s => i => (Math.tanh((i - 32) / s) - Math.tanh((i - 96) / s)) / 2 }, memo = {}, keys = [];
  const state = v => { const k = [v.kind, v.s, v.b, v.u].join('|'); if (!memo[k]) { if (keys.length > 60) delete memo[keys.shift()]; keys.push(k); memo[k] = { a: range(N, KINDS[v.kind](v.s)).map(x => x + v.b), L: [] }; } const m = memo[k]; if (!m.P) m.P = QC.spread(m.a, { u: v.u, T: 300 }).P; const T = round(v.T); return { a: m.a, phi: m.L[T] || (m.L[T] = QC.spread(m.a, { u: v.u, T }).phi), P: m.P, p: m.P[T], T }; };
  const BASE = { kind: 'spot', u: 0.2, T: 0, s: 4, b: 0 }, pc = x => `${fx(100 * x, x < 0.0995 ? 1 : 0)}%`;
  Play.add({
    id: 'drift-and-spread', name: 'Drift and spread', theory: { state },
    params: [whole(num('T', 'Steps', 60, 0, 300, 1)), num('u', 'Velocity', 0.2, -0.9, 0.9, 0.1), num('s', 'Width at the start', 4, 1, 12, 1), num('b', 'Background', 0, 0, 1, 0.1), { name: 'kind', label: 'Field', v: 'spot', of: Object.keys(KINDS) }],
    play: {
      about: 'A circuit moves and smears a warm spot. After each step an extra qubit is measured. Only if it is always 0, the run counts.', still: true, glide: ['T'], carry: v => ({ ...v, T: round(v.T) }),
      runs: [{ name: 'Let time run', path: () => [{ set: { T: 0 }, s: 0 }, { set: { T: 300 }, s: 10 }] }],
      steps: [
        { name: 'A hundred steps', ask: 'A spot 4 cells wide drifts and spreads for 100 steps. How often do all measurements give 0?', pick: ['Almost always', 'In 38% of the runs', 'Almost never'], right: 1, wrong: { 0: 'That would need a step that keeps the sum of the squares. Diffusion makes it smaller.', 2: 'After many more steps it comes to that. Here the spot has only become wider and lower.' }, from: BASE, set: { ...BASE, T: 100 }, vs: true, then: '38%: the sum of the squared values has fallen to this share. No circuit can do better when the amplitudes are the field.' },
        { name: 'A wider spot', ask: 'Now a spot 12 cells wide. Does it lose more or fewer runs in 100 steps?', pick: ['More', 'Fewer'], right: 1, wrong: { 0: 'The wide spot has more cells, but its slopes are smaller, and diffusion works on slopes.' }, from: { ...BASE, T: 100 }, set: { ...BASE, T: 100, s: 12 }, vs: true, then: 'Fewer: 77% succeed. A wide spot hardly changes by diffusion.' },
        { name: 'A background', ask: 'We add a background of 1 to the spot of width 4. What happens to the success?', pick: ['It rises to 97%', 'It stays at 38%', 'It falls'], right: 0, wrong: { 1: 'The sum of the squares now contains the background too, and this does not change.', 2: 'The background adds much to the sum of the squares, and loses nothing of it.' }, from: { ...BASE, T: 100 }, set: { ...BASE, T: 100, b: 1 }, vs: true, then: '97%. The background does not decay. But most runs now measure the background and not the spot.' },
        { name: 'A fast wind', ask: 'The velocity rises from 0.2 to 0.9 cells per step. What happens to the diffusion?', pick: ['More diffusion', 'Less diffusion', 'The same'], right: 1, wrong: { 0: 'A faster flow may seem to mix more. But in this method the diffusion comes from the steps against the drift.', 2: 'In a real gas the two are independent. In this simple method the velocity sets the diffusion as well.' }, from: { ...BASE, T: 100 }, set: { ...BASE, T: 100, u: 0.9 }, vs: true, then: 'Less: D = (1 − u²)/2 falls from 0.48 to 0.10. At u = 1 the circuit is a pure shift, and every run succeeds.' }
      ],
      lesson: [
        { say: 'Gray: the field at the start, in the amplitudes of 7 qubits.', set: BASE },
        { say: 'One step: a mean of the field shifted to the right and shifted to the left. The spot drifts and spreads.', set: { ...BASE, T: 20 } },
        { say: 'On the right: the share of runs in which every measurement so far gave 0.', set: { ...BASE, T: 60 } },
        { say: 'It falls fast at the beginning, when the spot is narrow, and slowly later.', set: { ...BASE, T: 300 } },
        { say: 'A front with a flat top keeps most of its runs.', set: { ...BASE, kind: 'front', T: 300 } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), P = f.axes({ x: 90, y: 90, w: 880, h: 600, xr: [0, N - 1], yr: [0, 2.05], xt: [0, 32, 64, 96, 127], yt: [0, 1, 2], dx: 0, dy: 0, xl: 'grid point', yl: '', grid: true, base: 0 }), S = f.axes({ x: 1100, y: 90, w: 430, h: 330, xr: [0, 300], yr: [0, 1.02], xt: [0, 100, 200, 300], yt: [0, 0.5, 1], dx: 0, dy: 1, xl: '', yl: '', grid: true, base: 0 }), w = (a, o, say) => f.within(P, Array.from(a, (y, i) => [i, y]), 0, 2.05, o, say);
      f.text(110, 50, 'Temperature', { at: 0, size: 26 }); f.text(1120, 50, 'Success, against the steps', { at: 0, size: 26 });
      w(q.a, { c: GRAY, w: 3, dash: 'dash' }); if (Q) { w(Q.phi, OLD); f.line(Q.P.map((p, t) => S(t, p)), OLD); } w(q.phi, { c: ORANGE, w: 5 }, y => fx(y, 1)); f.line(q.P.map((p, t) => S(t, p)), { c: BLUE, w: 4 }); f.dot(S(q.T, q.p), { c: ORANGE, w: 14 });
      const list = (V, s) => [['Diffusion D', fx((1 - V.u ** 2) / 2, 2), K], ['Success', pc(s.p), ORANGE], ['Runs for one', fx(1 / s.p, 1), K]]; rows(f, 1080, 550, list(v, q), v, Q && list(G, Q));
      f.tip = (x, y) => { if (x > 90 && x < 970 && y > 80 && y < 700) { const i = max(0, min(N - 1, round((x - 90) / 880 * (N - 1)))), l = q.phi[(i + N - 1) % N], r = q.phi[(i + 1) % N], kp = (1 + v.u) / 2; return { title: `Point ${i}`, tex: tx`\varphi_{\text{next}}=${n(kp, 2)}\cdot${n(l, 3)}+${n(1 - kp, 2)}\cdot${n(r, 3)}=${n(kp * l + (1 - kp) * r, 3)}`, say: `Now the value is ${fx(q.phi[i], 3)}. The next one comes from the left and the right neighbor.`, at: P(i, min(2.05, q.phi[i])) }; } if (x > 1090 && x < 1540 && y > 80 && y < 440) { const t = max(0, min(300, round((x - 1100) / 430 * 300))); return { title: `After ${t} steps`, tex: tx`P=\frac{\sum\varphi(T)^2}{\sum\varphi(0)^2}=${n(q.P[t], 3)}`, say: `${fx(1 / q.P[t], 1)} runs for one success.`, at: S(t, q.P[t]) }; } return null; };
      f.save('field', 'Field', ['point', 'start', 'after_the_steps'], () => Array.from(q.phi, (y, i) => [i, q.a[i], y]));
      f.save('success', 'Probability of success', ['step', 'probability'], () => q.P.map((p, i) => [i, p]));
      terms(f, 'Lattice Boltzmann method with two directions and relaxation time 1, 128 periodic points. Perfect qubits, computed on this computer.');
      return `After ${q.T} steps with the velocity ${fx(v.u, 1)} the circuit has succeeded in ${pc(q.p)} of the runs.`;
    }
  });
})();
