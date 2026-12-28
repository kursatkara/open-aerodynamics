(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, sqrt, cos, sin, PI, log10 } = Math;
  /* ---------- leave the training set ---------- */
  /* A Fourier neural operator for Burgers' equation, trained on sums of four waves with the size 0.5 and no mean velocity (operator.js), against the
     pseudo-spectral solver of the same file. The operator can be applied up to five times, each time to its own output. */
  const O = OPER, N = 64, G = 128, memo = {}, pick = r => Float64Array.from({ length: N }, (_, i) => r[i * r.length / N]);
  function runs(v) { const key = [v.s, v.w, v.z, v.c, v.sym].join(); if (!memo[key]) { const g = O.initial(v.s, v.w, v.z), h = x => g(x) + v.c; let r = O.grid(h, G), p = O.grid(h, N); const R = [r], P = [p], E = [0]; for (let i = 0; i < 5; i++) { r = O.solve(r, { steps: 125 }); p = v.sym ? O.sym(p) : O.net(p); R.push(r); P.push(p); E.push(O.error(p, pick(r))); } const k = Object.keys(memo); if (k.length > 30) delete memo[k[0]]; memo[key] = { R, P, E }; } return memo[key]; }
  const spec = u => range(17, k => { let a = 0, b = 0; u.forEach((q, i) => { a += q * cos(2 * PI * k * i / u.length); b += q * sin(2 * PI * k * i / u.length); }); return (k ? 2 : 1) * sqrt(a * a + b * b) / u.length; });
  const BASE = { t: 1, s: 3, w: 4, z: 0.5, c: 0, sym: false }, same = v => v.w <= 4 && abs(v.z - 0.5) < 0.026 && (abs(v.c) < 0.001 || v.sym) && v.t === 1;
  Play.add({
    id: 'leave-the-training-set', name: 'Leave the training set', theory: { runs, spec, same },
    params: [whole(num('t', 'Applied how many times', 1, 0, 5, 1)), whole(num('s', 'Input function', 3, 1, 30, 1)), whole(num('w', 'Waves in the input', 4, 1, 8, 1)), num('z', 'Size of the input', 0.5, 0.1, 1, 0.05), num('c', 'Mean velocity', 0, -0.5, 0.5, 0.05), { name: 'sym', label: 'Take the mean out first', v: false }],
    play: {
      about: 'A neural operator predicts how waves steepen. It was trained on four waves of the size 0.5. Change the input until it fails.', still: true, glide: ['z', 'c'], carry: v => ({ ...v, t: round(v.t), s: round(v.s), w: round(v.w) }),
      runs: [{ name: 'Change the size', path: () => [{ set: { z: 0.1 }, s: 0 }, { set: { z: 1 }, s: 6 }] }],
      steps: [
        { name: 'Like the training', ask: 'A new input with four waves and the size 0.5. How large is the error after one application?', pick: ['Below 1%', 'About 10%', 'About 50%'], right: 0, wrong: { 1: 'That is far too much for an input of the same kind as the training data.', 2: 'That would be as bad as a guess. The operator has learned inputs like this one.' }, from: { ...BASE, t: 0 }, set: BASE, vs: true, then: 'Below 1%. The input is new, but of the same kind as the training data.' },
        { name: 'A small wind', ask: 'The whole fluid now moves with the velocity 0.25. For the solver this changes almost nothing. And for the operator?', pick: ['Also almost nothing', 'It fails'], right: 1, wrong: { 0: 'The solver contains the law, and the law is the same in a moving frame. The operator has only seen examples.' }, from: BASE, set: { ...BASE, c: 0.25 }, vs: true, then: 'It fails. All training inputs had the mean zero, so the operator never learned that a mean velocity carries the waves along.' },
        { name: 'A repair without data', ask: 'We take the mean out, apply the operator, put the mean back, and shift the result. Does this help?', pick: ['Yes, completely', 'Only a little'], right: 0, wrong: { 1: 'The mean was the only thing that was new for the operator. Without it the input is familiar.' }, from: { ...BASE, c: 0.25 }, set: { ...BASE, c: 0.25, sym: true }, vs: true, then: 'Completely. The error is again below 1%. In a frame that moves with the fluid the input is like the training data.' },
        { name: 'Twice in a row', ask: 'We apply the operator to its own output. The first error was below 1%. What is it after the second time?', pick: ['About 1%', 'About 10%'], right: 1, wrong: { 0: 'The error does not repeat itself. The second input is of another kind than the first.' }, from: BASE, set: { ...BASE, t: 2 }, vs: true, then: 'About 10%. The output of the first application has steep fronts and a smaller size. It is not like the training inputs any more.' }
      ],
      lesson: [
        { say: 'Left: the input as a dashed gray line, the solution at a later time in black, and the neural operator in orange.', set: BASE },
        { say: 'Choose other input functions. The orange line stays on the black one, although none of these inputs was in the training.', set: { ...BASE, s: 8 } },
        { say: 'Bottom right: the waves of the input. Now it has six. The operator never saw the last two.', set: { ...BASE, w: 6 } },
        { say: 'A larger size makes steeper fronts and faster waves.', set: { ...BASE, z: 0.9 } },
        { say: 'Top right: the error when the operator is applied again and again.', set: { ...BASE, t: 5 } }
      ]
    },
    make(f, v) {
      const q = runs(v), Q = v.ref && runs(v.ref), i = v.t, e = q.E[i], loop = u => [...Array.from(u, (y, j) => [j / u.length, y]), [1, u[0]]];
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [0, 1], yr: [-1.6, 1.6], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], dx: 1, dy: 1, xl: '', yl: '', grid: true, base: -1.6 }), put = (u, o, say) => f.within(P, loop(u), -1.6, 1.6, o, say); f.text(120, 40, `Velocity u over x at the time ${fx(0.25 * i, 2)}`, { at: 0, size: 26 });
      put(q.P[0], { c: GRAY, w: 2, dash: 'dash' }); if (Q) put(Q.P[v.ref.t], OLD); put(q.R[i], { c: K, w: 3 }); put(q.P[i], { c: ORANGE, w: 5 }, y => fx(y, 1));
      const lo = x => max(0.1, min(1000, 100 * x)), R = f.axes({ x: 1000, y: 90, w: 510, h: 230, xr: [0, 5], yr: [-1, 3], xt: [1, 2, 3, 4, 5], yt: [-1, 0, 1, 2, 3], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -1 }); f.text(1000, 40, 'Error in %, as a power of 10, over the applications', { at: 0, size: 24 }); const tr = E => E.slice(1).map((x, j) => R(j + 1, log10(lo(x)))); if (Q) f.line(tr(Q.E), OLD); f.line(tr(q.E), { c: ORANGE, w: 4 }); tr(q.E).forEach((p, j) => f.dot(p, { c: ORANGE, w: j + 1 === i ? 16 : 9 }));
      const A = spec(q.P[0]), B = spec(q.R[i]), S = f.axes({ x: 1000, y: 450, w: 510, h: 200, xr: [-0.7, 16], yr: [0, 0.8], xt: [0, 4, 8, 12, 16], yt: [0, 0.4, 0.8], dx: 0, dy: 1, xl: '', yl: '', grid: true, base: 0 }); f.text(1000, 400, 'Strength of the waves:', { at: 0, size: 24 }).text(1250, 400, 'input', { at: 0, size: 24, c: GRAY }).text(1325, 400, 'solution', { at: 0, size: 24, c: BLUE }); A.forEach((a, k) => { if (a > 0.002) f.line([S(k - 0.15, 0), S(k - 0.15, min(0.8, a))], { c: GRAY, w: 7 }); if (B[k] > 0.002) f.line([S(k + 0.2, 0), S(k + 0.2, min(0.8, B[k]))], { c: BLUE, w: 7 }); });
      const pc = x => `${fx(100 * x, 100 * x < 10 ? 1 : 0)}%`; rows(f, 1000, 740, [['Error of the operator', pc(e), ORANGE]], v, Q && [['Error of the operator', pc(Q.E[v.ref.t]), ORANGE]]); f.text(1000, 800, i === 0 ? 'This is the input.' : same(v) ? 'Like the training data.' : 'Not like the training data.', { at: 0, size: 26, c: same(v) || i === 0 ? BLUE : RED });
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const j = round((x - 100) / 760 * N) % N, a = q.R[i][2 * j], b = q.P[i][j]; return { title: `x = ${fx(j / N, 2)}`, tex: tx`u=${n(a, 3)}\ \hat{u}=${n(b, 3)}`, say: 'Solver and neural operator.', at: P(j / N, cut(b)) }; } if (x > 1000 && x < 1510 && y > 450 && y < 650) { const k = max(0, min(16, round((x - 1000) / 510 * 16.7 - 0.7))); return { title: `Wave ${k}`, tex: tx`a_{0}=${n(A[k], 3)}\ a_{t}=${n(B[k], 3)}`, say: k < 10 ? 'The Fourier layers have weights for this wave.' : 'The Fourier layers leave this wave out. It can only come from the nonlinear parts.', at: S(k, min(0.8, B[k])) }; } return null; };
      f.save('velocity', 'Velocity', ['x', 'u_exact', 'u_operator'], () => Array.from(q.P[i], (u, j) => [j / q.P[i].length, q.R[i][2 * j], u]), 'One period, after the chosen number of applications');
      terms(f, `∂u/∂t + u ∂u/∂x = ν ∂²u/∂x², ν = 0.005, one application: 0.25 in time. Training: four waves, size 0.5, mean velocity 0.`);
      return `After ${i} application${i === 1 ? '' : 's'} the error of the operator is ${pc(e)}.`;
    }
  });
})();
