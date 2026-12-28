(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, sqrt, PI, sin, log10, log2, ceil, abs } = Math;
  /* ---------- linearize Burgers' equation ---------- */
  /* u_t + u u_x = u_xx / Re in six sine waves, and the linear system in which products of the amplitudes up to a given order are unknowns (qubits.js). */
  const START = { 'one wave': [1, 0, 0, 0, 0, 0], 'two waves': [0.8, 0.6, 0, 0, 0, 0], 'two waves, one negative': [0.8, -0.6, 0, 0, 0, 0] }, memo = {}, keys = [], one = (v, order) => { const k = [v.start, v.Re, v.T, order].join('|'); if (!memo[k]) { if (keys.length > 200) delete memo[keys.shift()]; keys.push(k); const r = QC.carleman(START[v.start], { nu: 1 / v.Re, T: max(0.01, v.T), order }); r.err = sqrt(r.exact.reduce((s, a, i) => s + (a - r.lin[i]) ** 2, 0) / r.exact.reduce((s, a) => s + a * a, 0)); memo[k] = r; } return memo[k]; };
  const state = v => { const E = range(5, i => one(v, i + 1)), r = E[round(v.order) - 1]; return { ...r, E: E.map(q => q.err) }; };
  const BASE = { start: 'one wave', Re: 2, T: 1, order: 2 };
  Play.add({
    id: 'linearize-burgers', name: 'Linearize Burgers’ equation', theory: { state },
    params: [num('Re', 'Reynolds number', 2, 0.5, 20, 0.5), num('T', 'Time', 1, 0.1, 4, 0.1), whole(num('order', 'Order of the linear system', 2, 1, 5, 1)), { name: 'start', label: 'Start', v: 'one wave', of: Object.keys(START) }],
    play: {
      about: 'A quantum computer needs a linear system. Products of the unknowns become new unknowns. When does this give the right flow?', still: true, glide: ['T', 'Re'], carry: v => ({ ...v, order: round(v.order) }),
      runs: [{ name: 'Let time run', path: () => [{ set: { T: 0.1 }, s: 0 }, { set: { T: 4 }, s: 8 }] }],
      steps: [
        { name: 'More orders', ask: 'Reynolds number 2, time 1. We go from order 2 to order 4. What happens to the error?', pick: ['It falls a lot', 'It stays the same', 'It grows'], right: 0, wrong: { 1: 'The added orders contain the products that were cut off before, and here they matter.', 2: 'A series can do that when it does not converge. Here the viscosity is large enough.' }, from: BASE, set: { ...BASE, order: 4 }, vs: true, then: 'It falls from 6.6% to 0.8%. Here the damping is strong enough.' },
        { name: 'A faster flow', ask: 'Now the Reynolds number 10 and the time 3. Again from order 2 to order 4. And now?', pick: ['It falls a lot', 'It stays the same', 'It grows'], right: 2, wrong: { 0: 'That was so at the Reynolds number 2. With less viscosity the products of the waves grow too much.', 1: 'The added orders are not small here, so they change the result.' }, from: { ...BASE, Re: 10, T: 3 }, set: { ...BASE, Re: 10, T: 3, order: 4 }, vs: true, then: 'It doubles, from 97% to 193%. The series does not converge any more.' },
        { name: 'Early times', ask: 'The same Reynolds number 10, but only up to the time 0.5. Does order 4 help here?', pick: ['Yes', 'No'], right: 0, wrong: { 1: 'That is so at the time 3. For a short time the series still works.' }, from: { ...BASE, Re: 10, T: 0.5 }, set: { ...BASE, Re: 10, T: 0.5, order: 4 }, vs: true, then: 'Yes, from 7.8% to 1.4%. For a short time the products have not yet grown. Many papers show such short times.' },
        { name: 'The price in qubits', ask: 'Order 4 has 1554 unknowns in place of 6. How many qubits more does it need?', pick: ['8 more', 'About 1500 more'], right: 0, wrong: { 1: 'That is the number of added unknowns. One more qubit doubles the number of values that can be stored.' }, from: { ...BASE, order: 1 }, set: { ...BASE, order: 4 }, vs: true, then: '11 in place of 3. The size of the linear system is not the problem on a quantum computer. The convergence is.' }
      ],
      draw: [
        { name: 'What becomes of a wave', ask: 'The dashed line is the velocity at the start. Each part of the wave is carried along with its own velocity, to the right, and viscosity acts on it. Draw the wave a little later.', set: { Re: 5, T: 1.5, order: 2, start: 'one wave' },
          x: [0, PI, 'Position x', [[0, '0'], [PI / 2, 'π/2'], [PI, 'π']]], y: [0, 1.2, 'Velocity u', [0, 0.25, 0.5, 0.75, 1]], before: v => range(61, i => [PI * i / 60, QC.wave(START[v.start], PI * i / 60)]), curve: v => { const a = state(v).exact; return range(121, i => [PI * i / 120, max(0, QC.wave(a, PI * i / 120))]); },
          look: [{ say: 'The highest point has moved to the right.', ok: g => g.maxAt > 1.75 && g.maxAt < 3.05 && g.max > g.at(0.3) + 0.15 }, { say: 'The wave has become lower.', ok: g => g.max < 0.93 }, { say: 'It is steeper in front than behind.', ok: g => g.max > 0.15 && g.at(PI - 0.4) > 1.3 * g.at(0.4) }],
          then: t => `The top of the wave moves fastest and catches up with the slow part in front of it, so the front becomes steep. Viscosity wears the wave down, to ${fx(t.max, 2)}, and keeps the front from breaking into a jump. The steep front contains short waves that were not there at the start. A linear equation with constant coefficients could not make them, and this is the difficulty for a quantum computer.` }
      ],
      lesson: [
        { say: 'Gray: the velocity at the start. Black: the solution of the nonlinear equations. Orange: that of the linear system.', set: { ...BASE, order: 1 } },
        { say: 'Order 1 has no nonlinear term at all. The wave only becomes smaller.', set: { ...BASE, order: 1, Re: 5 } },
        { say: 'Order 2 lets the products of two amplitudes act on the wave. It begins to steepen.', set: { ...BASE, order: 2, Re: 5 } },
        { say: 'On the right: the error of all five orders. Falling bars mean that the method converges.', set: { ...BASE, order: 5 } },
        { say: 'Rising bars mean that more orders do harm.', set: { ...BASE, order: 5, Re: 12, T: 3 } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), lim = 1.8, P = f.axes({ x: 100, y: 90, w: 860, h: 600, xr: [0, 2 * PI], yr: [-lim, lim], xt: [], yt: [-1, 0, 1], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -lim }), X = range(161, i => 2 * PI * i / 160), w = (a, o, say) => f.within(P, X.map(x => [x, QC.wave(a, x)]), -lim, lim, o, say);
      f.text(120, 50, 'Velocity over one wavelength', { at: 0, size: 26 }); [[0, '0'], [PI, 'π'], [2 * PI, '2π']].forEach(([x, t]) => f.text(P(x, -lim)[0], 725, t, { size: 24 })); w(START[v.start], { c: GRAY, w: 3, dash: 'dash' }); if (Q) w(Q.lin, OLD); w(q.exact, { c: K, w: 6 }); w(q.lin, { c: ORANGE, w: 4 }, y => fx(y, 1));
      const h = e => (max(-2, min(1, log10(max(1e-3, e)))) + 2) * 95, y0 = 400; f.text(1080, 50, 'Error of the orders 1 to 5', { at: 0, size: 26 }); [[-2, '1%'], [-1, '10%'], [0, '100%']].forEach(([y, t]) => { f.line([[1090, y0 - (y + 2) * 95], [1520, y0 - (y + 2) * 95]], { c: GRAY, w: 1.5 }); f.text(1078, y0 - (y + 2) * 95 + 8, t, { at: 1, size: 24 }); });
      q.E.forEach((e, i) => { const x = 1105 + 84 * i, on = i + 1 === round(v.order), y = y0 - max(3, h(e)); if (Q) f.line([[x - 10, y0], [x, y0], [x, y0 - max(3, h(Q.E[i]))], [x - 10, y0 - max(3, h(Q.E[i]))]], { c: GRAY, w: 0.1, area: true }); f.line([[x, y0], [x + 56, y0], [x + 56, y], [x, y]], { c: on ? ORANGE : e > 1 ? RED : BLUE, w: 0.1, area: true }); f.text(x + 28, 432, String(i + 1), { size: 24, c: on ? ORANGE : K }); });
      const pc = e => `${fx(100 * e, e < 0.1 ? 1 : 0)}%`, list = s => [['Unknowns', String(s.size), K], ['Qubits', String(ceil(log2(s.size))), K], ['Error', pc(s.err), ORANGE]]; rows(f, 1060, 530, list(q), v, Q && list(Q));
      f.tip = (x, y) => { if (x > 100 && x < 960 && y > 80 && y < 700) { const s = (x - 100) / 860 * 2 * PI, a = QC.wave(q.exact, s), b = QC.wave(q.lin, s); return { title: `x = ${fx(s, 2)}`, tex: tx`u=\sum_{k=1}^{6}a_k\sin kx=${n(b, 3)}`, say: `The nonlinear equations give ${fx(a, 3)}.`, at: P(s, cl(b)) }; } if (x > 1080 && x < 1530 && y > 100 && y < 440) { const i = max(0, min(4, Math.floor((x - 1095) / 84))); return { title: `Order ${i + 1}`, tex: tx`\frac{\|a_{\text{lin}}-a\|}{\|a\|}=${n(q.E[i], 3)}`, say: 'Error of the six amplitudes against the nonlinear equations.', at: [1133 + 84 * i, y0 - max(3, h(q.E[i]))] }; } return null; };
      f.save('velocity', 'Velocity', ['x', 'u_exact', 'u_linear', 'u_start'], () => X.map(x => [x, QC.wave(q.exact, x), QC.wave(q.lin, x), QC.wave(START[v.start], x)]), 'One period, x from 0 to 2 pi. u_linear = from the linear system of the chosen order');
      terms(f, 'Six sine waves, first amplitude and wavenumber as units. The linear system is solved on this computer, without errors of a quantum machine.');
      return `At the Reynolds number ${fx(v.Re, 1)} and the time ${fx(v.T, 1)} the linear system of order ${round(v.order)} has an error of ${pc(q.err)}.`;
    }
  });
})();
