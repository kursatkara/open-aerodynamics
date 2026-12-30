(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, abs } = Math, S = SHIP, kept = new Map();
  /* ---------- laminar flow over a step, expansion ratio 2: computed flows between Re = 25 and 500 ---------- */
  const mixed = (l, Re) => { let i = 0; while (i < S.S.Re.length - 2 && Re > S.S.Re[i + 1]) i++; const t = (Re - S.S.Re[i]) / (S.S.Re[i + 1] - S.S.Re[i]); return (1 - t) * l[i] + t * l[i + 1]; };
  function solve(v) {
    const key = v.Re + '|' + v.x; if (kept.has(key)) return kept.get(key); const Re = v.Re, P = range(41, i => { const y = i / 20; return [y, i === 0 || i === 40 ? 0 : S.vel(Re, v.x, y)[0]]; });
    const roof = Re < 400 ? null : [0, 1].map(k => mixed(S.S.roof.map(r => r[k] || 0), Re)), q = { P, xr: S.reattach(Re), roof, back: min(...P.map(p => p[1])), top: max(...P.map(p => p[1])), low: -100 * mixed(S.S.low, Re) }; q.over = !!roof && v.x > roof[0] && v.x < roof[1];
    if (kept.size > 80) kept.clear(); kept.set(key, q); return q;
  }
  const lines = new Map(), curves = Re => { if (lines.has(Re)) return lines.get(Re); const box = [-1, 13, 0, 2], G = S.grid((x, y) => (x < 0 && y < 1 ? NaN : S.psi(Re, x, y)), box, 140, 20), o = [[0.02, 0.1, 0.3, 0.5, 0.7, 0.9, 0.98].flatMap(l => S.contour(G, box, l).filter(q => q.length > 20)), [-0.012, -0.035, -0.055].flatMap(l => S.contour(G, box, l).filter(q => q.length > 8 && q.every(p => p[1] < 1.05)))]; if (lines.size > 40) lines.clear(); lines.set(Re, o); return o; };
  const ONE = { Re: 100, x: 2 };
  Play.add({
    id: 'step-flow', name: 'Flow over a step', theory: { solve },
    params: [num('Re', 'Reynolds number', 100, 25, 500, 5), num('x', 'Profile at x/h', 2, 0.2, 12, 0.1)],
    play: {
      about: 'Change the Reynolds number of a laminar flow over a step and see how the separation bubble grows.', glide: ['Re', 'x'],
      runs: [{ name: 'Raise Re', path: v => [{ set: { Re: 25 }, s: 0 }, { set: { Re: 500 }, s: 8 }, { set: { Re: v.Re }, s: 0.5 }] }, { name: 'Move the profile', path: v => [{ set: { x: 0.2 }, s: 0 }, { set: { x: 12 }, s: 8 }, { set: { x: v.x }, s: 0.5 }] }],
      steps: [
        { name: 'Twice the Reynolds number', ask: 'We double the Reynolds number from 100 to 200. How long is the bubble now? It was 2.9 h.', pick: ['As long as before', 'About 5 h', 'About 12 h'], right: 1, wrong: { 0: 'The length of the bubble depends on the Reynolds number as long as the flow is laminar.', 2: 'That would be more than in proportion to Re. The bubble grows a little less than that.' }, from: ONE, set: { ...ONE, Re: 200 }, vs: true, then: '5.0 h. Viscosity needs more length to spread the shear layer down to the floor. The bubble grows almost in proportion to Re, a little less.' },
        { name: 'How fast is the reversed flow?', ask: 'Look at the middle of the bubble at Re = 200. How fast does the air flow back, compared with the mean velocity U in the inlet?', pick: ['About as fast as U', 'About 16% of U', 'Less than 1% of U'], right: 1, wrong: { 0: 'The air in the bubble is only dragged along by the stream above it.', 2: 'It is slow, but not that slow. The stream above drags it along all the time.' }, from: { Re: 200, x: 0.5 }, set: { Re: 200, x: 2 }, then: 'About 16% of U. The bubble is slow but not at rest. It carries around 6% of the volume flow of the channel in a circle.' },
        { name: 'Air on the ceiling', ask: 'We raise Re to 500. What appears on the upper wall?', pick: ['Nothing', 'A second bubble', 'A shock'], right: 1, wrong: { 0: 'The stream is pushed toward the floor behind the step, and leaves the upper wall.', 2: 'The flow has constant density and is far slower than sound.' }, from: { Re: 200, x: 10 }, set: { Re: 500, x: 10 }, vs: true, then: 'A second bubble, from 7.9 h to 13.2 h. The stream spreads and slows down, its pressure rises, and the slow layer at the upper wall is pushed back.' },
        { name: 'Far downstream', ask: 'At Re = 50 we look at the profile 12 h behind the step. What is its highest velocity? In the inlet it is 1.5 U.', pick: ['1.5 U', '1 U', '0.75 U'], right: 2, wrong: { 0: 'That would be so if the channel had the same height. It has become twice as high.', 1: 'The same volume now flows through twice the height. So everything is halved, the peak too.' }, from: { Re: 50, x: 1 }, set: { Re: 50, x: 12 }, then: '0.75 U. The channel is twice as high, so the mean velocity is U/2, and a parabola has its peak at 1.5 times the mean.' },
        { name: 'A slow flow', ask: 'At Re = 25 viscosity rules. Is there still a bubble?', pick: ['No, the flow follows the step', 'Yes, about 1 h long'], right: 1, wrong: { 0: 'A sharp corner leaves a place that the stream does not reach, even at a low Reynolds number.' }, from: ONE, set: { Re: 25, x: 0.5 }, vs: true, then: 'Yes, 1.0 h long. Even a very slow flow leaves a small eddy in a sharp corner.' }
      ],
      draw: [
        { name: 'Velocity behind a step', ask: 'At a Reynolds number of 100, air flows over a step down into a channel that is twice as high. We look at the place two step heights behind the step. Draw the velocity there, to the right, at each height, upward. The step ended at y/h = 1.', set: { Re: 100, x: 2 }, up: true,
          x: [0, 2, 'Height y/h', [[0, '0'], 0.5, [1, '1'], 1.5, [2, '2']]], y: [-0.4, 1.4, 'Velocity u/U', [0, 0.5, 1]], curve: v => solve(v).P,
          look: [{ say: 'Near the lower wall the air flows backward.', ok: g => g.at(0.2) < -0.015 }, { say: 'The velocity is zero at both walls.', ok: g => abs(g.at(0)) < 0.12 && abs(g.at(2)) < 0.15 && g.max > 0.3 }, { say: 'The fastest air is above the height of the step.', ok: g => g.max > 0.3 && g.maxAt > 1 && g.maxAt < 1.75 }],
          then: (t, v) => `The stream leaves the corner of the step and goes on in the upper half. Below it a bubble of air turns around, and at the wall it flows back toward the step, with up to ${fx(-100 * t.min, 0)}% of U. The stream spreads and reaches the lower wall at x/h = ${fx(solve(v).xr, 1)}. Behind this place no air flows backward.` }
      ],
      lesson: [
        { say: 'Air enters from the left with a parabolic profile. At the edge of the step it separates.', set: { Re: 100, x: 0.2 } },
        { say: 'Below the shear layer the air circulates. Close to the floor it flows back toward the step.', set: { Re: 100, x: 1.5 } },
        { say: 'At the red point the flow reattaches. The velocity gradient at the floor is zero there.', set: { Re: 100, x: 2.9 } },
        { say: 'With a larger Reynolds number the shear layer stays thin for longer and the bubble grows.', set: { Re: 300, x: 5 } },
        { say: 'From about Re = 400 a second bubble sits on the upper wall. In experiments the flow becomes three-dimensional near this Reynolds number, and the lengths then differ from a two-dimensional computation.', set: { Re: 500, x: 10 } }
      ]
    },
    make(f, v) {
      const q = solve(v), Q = v.ref && solve(v.ref), k = 106, X = x => 58 + k * (x + 1), Y = y => 66 + k * (2 - y), P = p => [X(p[0]), Y(p[1])], [a, b] = curves(v.Re);
      f.text(58, 28, 'Laminar flow over a step in a channel', { at: 0, size: 28 }); a.forEach(l => f.line(l.map(P), { c: GRAY, w: 2.2 })); b.forEach(l => f.line(l.map(P), { c: BLUE, w: 2.4 }));
      f.line([[X(-1), Y(1)], [X(0), Y(1)], [X(0), Y(0)], [X(13), Y(0)]], { w: 6 }).line([[X(-1), Y(2)], [X(13), Y(2)]], { w: 6 }).text(X(-0.5), Y(0.5), 'step h', { size: 24 });
      if (Q) f.dot([X(Q.xr), Y(0)], { w: 12, c: GRAY }); f.dot([X(q.xr), Y(0)], { w: 15, c: RED }).text(X(q.xr), Y(0) + 34, fx(q.xr, 1) + ' h', { size: 26, c: RED }); if (q.roof) { const e = min(13, q.roof[1]); f.line([[X(q.roof[0]), Y(2) + 6], [X(e), Y(2) + 6]], { c: RED, w: 7 }).text((X(q.roof[0]) + X(e)) / 2, 36, 'bubble on the upper wall', { size: 24, c: RED }); }
      f.line([[X(v.x), Y(0)], [X(v.x), Y(2)]], { c: ORANGE, w: 3, dash: 'dash' }); f.handles = [{ name: 'x', x: X(v.x), y: Y(0.12), to: x => +max(0.2, min(12, (x - 58) / k - 1)).toFixed(1) }];
      f.flow = { inlet: [X(-1) + 4, Y(2) + 6, Y(1) - 6], out: X(13) - 6, at: (x, y) => { const a = (x - 58) / k - 1, b = 2 - (y - 66) / k; if (b < 0.02 || b > 1.98 || (a < 0 && b < 1.02)) return null; const w = S.vel(v.Re, a, b); return [w[0] * 210, -w[1] * 210]; } };
      const A = f.axes({ x: 120, y: 420, w: 360, h: 330, xr: [-0.5, 1.5], yr: [0, 2], xt: [-0.5, 0, 0.5, 1, 1.5], yt: [0, 0.5, 1, 1.5, 2], dx: 1, dy: 1, xl: '', yl: '' }); f.text(300, 820, 'velocity u / U', { size: 24 }).text(120, 370, `Height y/h over velocity at x = ${fx(v.x, 1)} h`, { at: 0, size: 26 }).line([A(0, 0), A(0, 2)], { c: GRAY, w: 2, dash: 'dash' }); if (Q) f.line(Q.P.map(p => A(p[1], p[0])), OLD); f.line(q.P.map(p => A(p[1], p[0])), { c: ORANGE, w: 5 });
      const B = f.axes({ x: 610, y: 420, w: 360, h: 330, xr: [0, 500], yr: [0, 10], xt: [0, 100, 200, 300, 400, 500], yt: [0, 2, 4, 6, 8, 10], dx: 0, dy: 0, xl: '', yl: '' }); f.text(790, 820, 'Reynolds number', { size: 24 }).text(610, 370, 'Length of the bubble / h', { at: 0, size: 26 }).line(range(39, i => B(25 + 12.5 * i, S.reattach(25 + 12.5 * i))), { c: BLUE, w: 4 }); if (Q) f.dot(B(v.ref.Re, Q.xr), { w: 12, c: GRAY }); f.dot(B(v.Re, q.xr), { w: 15, c: RED });
      const facts = q => [['Length of the bubble', fx(q.xr, 2) + ' h', RED], ['Fastest reversed flow here', q.back < -0.002 ? fx(q.back, 2) + ' U' : q.over ? 'very weak' : 'none', BLUE], ['Highest velocity here', fx(q.top, 2) + ' U', ORANGE], ['Flow in the bubble', fx(q.low, 1) + '%'], ['Bubble, upper wall', q.roof ? `${fx(q.roof[0], 1)} to ${fx(q.roof[1], 1)} h` : 'no']]; rows(f, 1060, 440, facts(q), v, Q && facts(Q));
      f.tip = (px, py) => {
        if (py < 330) { const x = (px - 58) / k - 1, y = 2 - (py - 66) / k; if (y < 0 || y > 2 || (x < 0 && y < 1)) return null; const w = S.vel(v.Re, x, y); return { title: 'Velocity here', tex: tx`u=${n(w[0], 2)}\,U\\ v=${n(w[1], 2)}\,U`, say: w[0] < -0.005 ? 'Inside a bubble: the air flows back.' : 'The velocity follows from the stream function.' }; }
        if (px < 540) return { title: 'Reynolds number', tex: tx`Re=\frac{U\,(2h)}{\nu}=${n(v.Re, 0)}`, say: 'U is the mean velocity in the inlet channel, h the height of the step.' };
        if (px < 1030) return { title: 'Reattachment', tex: tx`x_r=${n(q.xr, 2)}\,h`, say: 'At this point the velocity gradient at the floor changes its sign.' }; return null;
      };
      f.save('profile', 'Velocity profile', ['y_over_h', 'u_over_U'], () => q.P, 'At the chosen place behind the step. h = height of the step');
      f.save('length', 'Length of the bubble', ['Re', 'xr_over_h'], () => range(39, i => [25 + 12.5 * i, S.reattach(25 + 12.5 * i)]), 'xr = place at which the flow comes back to the wall');
      terms(f, 'steady, laminar, two-dimensional, incompressible flow, parabolic profile in the inlet. Computed at eight Re, interpolated between them.');
      return `The bubble is ${fx(q.xr, 1)} step heights long${q.roof ? ', and a second one lies on the upper wall' : ''}.${q.over && q.back >= -0.002 ? ' At the chosen place the flow along the upper wall runs back so slowly that the profile does not show it.' : ''}`;
    }
  });
})();
