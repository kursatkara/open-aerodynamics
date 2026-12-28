(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, sqrt, log10, floor } = Math;
  /* ---------- read the flow ---------- */
  /* A velocity profile on 2^n points is held by n qubits. N runs give N grid points at random with the probabilities u^2 / |u|^2 (qubits.js). */
  const FLOW = { 'jet': 'jet', 'shear layer': 'shear', 'wave': 'wave', 'vortex': 'vortex' }, memo = {}, keys = [], state = v => { const M = 2 ** round(v.n), N = round(10 ** v.s), k = [v.kind, M, N, round(v.seed)].join('|'); if (!memo[k]) { if (keys.length > 80) delete memo[keys.shift()]; keys.push(k); const u = QC.profile(FLOW[v.kind], M), norm = QC.encode(u).norm; memo[k] = { M, N, u, norm, ...QC.read(u, N, round(v.seed)), rule: 0.5 * sqrt(M / N), need: M / 4 / 1e-4 }; } return memo[k]; };
  const big = x => (x < 1e4 ? String(round(x)) : x < 1e6 ? fx(x / 1000, 0) + ' 000' : fx(x / 1e6, 1) + ' million');
  const BASE = { kind: 'jet', n: 5, s: 3, seed: 1 };
  Play.add({
    id: 'read-the-flow', name: 'Read the flow', theory: { state },
    params: [{ name: 'kind', label: 'Flow', v: 'jet', of: Object.keys(FLOW) }, whole(num('n', 'Qubits', 5, 3, 8, 1)), num('s', 'Measurements, power of 10', 3, 1, 6, 0.25), whole(num('seed', 'Random start', 1, 1, 9, 1))],
    play: {
      about: 'A few qubits hold a velocity profile. Each measurement returns one grid point and ends the run. How well can you read the flow?', still: true, glide: ['s'], carry: v => ({ ...v, n: round(v.n), seed: round(v.seed) }),
      runs: [{ name: 'Measure on and on', path: () => [{ set: { s: 1 }, s: 0 }, { set: { s: 6 }, s: 10 }] }],
      steps: [
        { name: 'Four times as many', ask: 'We go from 1000 to 4000 measurements or so. What happens to the error?', pick: ['It falls to a quarter', 'It falls to half'], right: 1, wrong: { 0: 'That would be so if the error fell in proportion to the number of measurements.' }, from: BASE, set: { ...BASE, s: 3.6 }, vs: true, then: 'About half. Random samples improve only with the square root of their number.' },
        { name: 'A finer grid', ask: 'Two more qubits: 128 points in place of 32, with the same 1000 measurements. What happens to the error?', pick: ['It stays the same', 'It doubles', 'It falls'], right: 1, wrong: { 0: 'The number of measurements stays, but each point now gets fewer of them.', 2: 'More points show the profile in more detail. But each value becomes less certain.' }, from: BASE, set: { ...BASE, n: 7 }, vs: true, then: 'It doubles. The same counts are now spread over four times as many points.' },
        { name: 'Never seen', ask: 'A shear layer: negative velocity below, positive above. A million measurements. Is the estimate right?', pick: ['Yes, a million is enough', 'No, the sign is missing'], right: 1, wrong: { 0: 'More measurements make the size more exact. They cannot show what a measurement does not contain.' }, from: { ...BASE, kind: 'shear layer' }, set: { ...BASE, kind: 'shear layer', s: 6 }, vs: true, then: 'The size is right, the sign is missing. The probabilities are squares. A sign needs another circuit.' },
        { name: 'One percent', ask: '8 qubits, 256 points. How many measurements give an error of 1%?', pick: ['About 10 000', 'About 640 000'], right: 1, wrong: { 0: 'That would be so if one number had to be found. Here the measurements are spread over 256 points.' }, from: { ...BASE, n: 8, s: 4 }, set: { ...BASE, n: 8, s: 5.8 }, vs: true, then: '256/(4 · 0.01²) = 640 000. An ordinary memory would have needed 256 numbers.' }
      ],
      lesson: [
        { say: 'Black: the velocity that the qubits hold. Orange: what we can say about it after the measurements.', set: { ...BASE, s: 2 } },
        { say: 'Each measurement returns one grid point. Fast points come more often. The square root of the counts gives the size of the velocity.', set: BASE },
        { say: 'On the right: the error against the number of measurements. The line is the rule ½√(M/N), the dot is this experiment.', set: { ...BASE, s: 4 } },
        { say: 'Each new qubit doubles the grid, and doubles the number of measurements for the same error.', set: { ...BASE, n: 8, s: 4 } },
        { say: 'With few counts the rule fails: most points have never been seen.', set: { ...BASE, n: 8, s: 1.5 } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), P = f.axes({ x: 100, y: 90, w: 820, h: 600, xr: [0, 1], yr: [-1.5, 1.5], xt: [0, 0.25, 0.5, 0.75, 1], yt: [-1, 0, 1], dx: 2, dy: 0, xl: '', yl: '', grid: true, base: -1.5 }), cl = y => max(-1.5, min(1.5, y)), w = 0.42 / q.M;
      f.text(120, 50, 'Velocity over the height, in units of its largest value', { at: 0, size: 26 });
      q.v.forEach((y, j) => { const x = (j + 0.5) / q.M; if (y > 0) f.line([P(x - w, 0), P(x + w, 0), P(x + w, cl(y)), P(x - w, cl(y))], { c: ORANGE, w: 0.1, area: true }); }); f.line(range(161, i => P(i / 160, QC.SHAPES[FLOW[v.kind]](i / 160))), { c: K, w: 4 });
      const lg = e => max(-3, min(1, log10(max(1e-3, e)))), E = f.axes({ x: 1080, y: 90, w: 440, h: 300, xr: [1, 6], yr: [-3, 1], xt: [], yt: [], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -3 }); f.text(1105, 50, 'Error against the measurements', { at: 0, size: 26 }); [[-3, '0.1%'], [-2, '1%'], [-1, '10%'], [0, '100%']].forEach(([y, t]) => { f.line([E(1, y), E(6, y)], { c: GRAY, w: 1.5 }); f.text(1068, E(1, y)[1] + 8, t, { at: 1, size: 24 }); }); [[1, '10'], [2, '100'], [3, '10³'], [4, '10⁴'], [5, '10⁵'], [6, '10⁶']].forEach(([x, t]) => f.text(E(x, -3)[0], 420, t, { size: 24 }));
      const rule = s => range(26, i => 1 + i / 5).map(x => E(x, lg(0.5 * sqrt(s.M / 10 ** x)))); if (Q) { f.line(rule(Q), OLD); f.dot(E(G.s, lg(Q.err)), { c: GRAY, w: 18 }); } f.line(rule(q), { c: BLUE, w: 4 }); f.dot(E(v.s, lg(q.err)), { c: ORANGE, w: 20 });
      const list = s => [['Grid points', String(s.M), K], ['Measurements', big(s.N), K], ['Error of the size', `${fx(100 * s.err, 1)}%`, ORANGE], ['Rule', `${fx(100 * s.rule, 1)}%`, BLUE], ['Measurements for 1%', big(s.need), K]]; rows(f, 1000, 500, list(q), v, Q && list(Q));
      f.tip = (x, y) => { if (x > 100 && x < 920 && y > 80 && y < 700) { const j = max(0, min(q.M - 1, floor((x - 100) / 820 * q.M))); return { title: `Grid point ${j}, seen ${q.h[j]} times`, tex: tx`|u_j|\approx\|u\|\sqrt{\frac{h_j}{N}}=${n(q.norm, 2)}\sqrt{\frac{${String(q.h[j])}}{${String(q.N)}}}=${n(q.v[j], 3)}`, say: `The qubits hold the velocity ${fx(q.u[j], 3)}.`, at: P((j + 0.5) / q.M, cl(q.v[j])) }; } if (x > 1070 && x < 1530 && y > 80 && y < 400) return { title: 'Rule for the error', tex: tx`\varepsilon=\frac12\sqrt{\frac MN}=\frac12\sqrt{\frac{${String(q.M)}}{${String(q.N)}}}=${n(q.rule, 3)}`, say: 'It holds when most points are seen several times.', at: E(v.s, lg(q.rule)) }; return null; };
      f.save('values', 'Values read', ['x', 'u_exact', 'u_read'], () => Array.from(q.v, (y, j) => { const x = (j + 0.5) / q.M; return [x, QC.SHAPES[FLOW[v.kind]](x), y]; }));
      terms(f, 'Perfect qubits and gates. The error is the root mean square over all points, relative to that of the velocity; the sign is not counted.');
      return `${q.N} measurements of ${round(v.n)} qubits give the velocities on ${q.M} points with an error of ${fx(100 * q.err, 1)}%.`;
    }
  });
})();
