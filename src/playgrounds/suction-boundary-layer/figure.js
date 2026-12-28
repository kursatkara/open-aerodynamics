(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, tanh, exp } = Math;
  /* ---------- laminar layer: outer speed 1 up to x = 0.3, then falling with the slope g; suction q = |v_w| √Re / V between a and b ---------- */
  const flow = g => x => { const d = x - 0.3, w = 0.05; return 1 - g * (d < -w ? 0 : d > w ? d : (d + w) ** 2 / (4 * w)); }, slot = (q, a, b) => x => -q / 2 * (tanh((x - a) / 0.008) - tanh((x - b) / 0.008)), at = [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95], memo = new Map();
  const solve = v => { const b = max(v.b, v.a), k = [v.g, v.q, v.a, b].map(q => q.toFixed(3)).join(); if (memo.has(k)) return memo.get(k); const go = q => CT.layer({ U: flow(v.g), vw: slot(q, v.a, b), dx: 0.005, N: 90, ymax: 9, keep: at }), Z = go(v.q); Z.none = v.q ? go(0).sep : Z.sep; Z.amount = v.q * (b - v.a); Z.b = b; Z.end = Z.out[Z.out.length - 1]; if (memo.size > 60) memo.clear(); memo.set(k, Z); return Z; };
  const A = { g: 0.5, q: 1.5, a: 0.3, b: 1 }, near = (l, x) => l.reduce((p, q) => (abs(q.x - x) < abs(p.x - x) ? q : p));
  Play.add({
    id: 'suction-boundary-layer', name: 'Boundary layer with suction', theory: { solve },
    params: [num('g', 'Fall of the outer speed', 0.5, 0, 1.2, 0.05), num('q', 'Suction strength', 1.5, 0, 4, 0.1), num('a', 'Suction from x / L', 0.3, 0, 0.9, 0.05), num('b', 'Suction to x / L', 1, 0.1, 1, 0.05)],
    play: {
      about: 'Let the outer flow slow down and hold the layer on the wall with suction. Find the best place and the least amount.', still: true, glide: ['q', 'g'],
      runs: [{ name: 'Turn the suction on', path: v => [{ set: { q: 0 }, s: 0 }, { set: { q: 2 }, s: 6 }, { set: { q: v.q }, s: 0.5 }] }, { name: 'Raise the pressure', path: v => [{ set: { g: 0 }, s: 0 }, { set: { g: 1 }, s: 6 }, { set: { g: v.g }, s: 0.5 }] }],
      challenge: {
        ask: 'Hold this laminar layer on the wall to the end. Every bit of air that you suck costs power, so use little.',
        given: ['g'], from: { g: 0.5, q: 3, a: 0, b: 1 },
        goals: (v, f) => [{ say: 'No separation up to the end', is: f.out.holds ? 'none' : f.out.sep ? `at ${fx(f.out.sep, 2)} L` : 'not found', ok: f.out.holds }, { say: 'Amount of suction at most 0.95 VL/√Re', is: fx(f.out.amount, 2), ok: f.out.amount <= 0.95 + 1e-9 }],
        hint: 'Take the suction off for a moment. Where does the layer separate? Ahead of the place where the outer speed begins to fall, the layer needs no help.',
        solution: [{ q: 1.4, a: 0.35 }],
        then: 'Suction is wasted where the pressure falls or stays the same. It has to begin just ahead of the place where the layer would separate, and go on as long as the pressure rises. It takes away the slow air at the wall, which the pressure would stop first.'
      },
      steps: [
        { name: 'No control', ask: 'The outer speed falls slowly from x = 0.3 on. How far does a laminar layer follow the wall?', pick: ['To the end', 'To about half the wall', 'Only a little beyond the beginning of the fall'], right: 2, wrong: { 0: 'A turbulent layer could follow much longer. A laminar one has little speed near the wall.', 1: 'By then the outer speed has fallen far too much for a laminar layer.' }, from: { ...A, g: 0, q: 0 }, set: { ...A, q: 0 }, then: 'Only to 0.36. The outer speed has fallen by only 3% there. A laminar layer stands almost no pressure rise.' },
        { name: 'The place', ask: 'We suck the same amount, but between 0.4 and 0.6 instead of 0.3 and 0.5. What happens?', pick: ['Nothing changes', 'It works better', 'It has no effect at all'], right: 2, wrong: { 0: 'The amount is the same, but the place decides whether it reaches the layer before it separates.', 1: 'The slot now lies behind the place of separation.' }, from: { ...A, q: 1, b: 0.5 }, set: { ...A, q: 1, a: 0.4, b: 0.6 }, vs: true, then: 'No effect. The layer has already separated at 0.36, ahead of the slot. In this model nothing travels upstream. In a real flow a very strong suction could still pull the flow back.' },
        { name: 'Spread or concentrate', ask: 'An amount of 0.2 is spread over the whole wall. Now we put it between 0.3 and 0.5. Where does the layer separate?', pick: ['Earlier', 'At the same place', 'Later'], right: 2, wrong: { 0: 'The suction is stronger where it is needed, so the layer holds on longer.', 1: 'The amount stays, but at the front of the wall it is not needed, and now it is used farther back.' }, from: { ...A, q: 0.2, a: 0, b: 1 }, set: { ...A, q: 1, b: 0.5 }, vs: true, then: 'Later, at 0.52 instead of 0.41. Suction where the layer is healthy is mostly lost.' },
        { name: 'Enough suction', ask: 'Suction acts from 0.3 to the end. Which strength is just enough to hold the layer to the end?', pick: ['About 0.4', 'About 1.4', 'About 4'], right: 1, wrong: { 0: 'With this strength the layer separates before the end.', 2: 'That holds the layer too, but it is about three times more than needed.' }, from: { ...A, q: 0 }, set: { ...A, q: 1.4 }, then: 'About 1.4, in units of V/√Re. At a Reynolds number of one million this is 0.14% of the speed.' },
        { name: 'Twice the pressure rise', ask: 'The outer speed now falls twice as fast. How much suction holds the layer to the end?', pick: ['The same', 'About twice as much', 'About ten times as much'], right: 1, wrong: { 0: 'The layer now has to climb a steeper pressure rise.', 2: 'The need grows with the slope, but not that strongly.' }, from: { ...A, q: 1.4 }, set: { ...A, g: 1, q: 3 }, vs: true, then: 'A little more than twice as much, 3 instead of 1.4. The layer must also withstand the pressure rise where the outer flow is already slow.' }
      ],
      lesson: [
        { say: 'Air flows from left to right, and the outer speed is constant. The layer grows, and the profiles stay full.', set: { ...A, g: 0, q: 0 } },
        { say: 'Now the outer speed falls from 0.3 on. The fluid near the wall stops first. At the red point the wall shear stress is zero, and the layer leaves the wall.', set: { ...A, q: 0 } },
        { say: 'Suction from 0.3 on, shown by the arrows. The slow fluid disappears through the wall, and separation moves back.', set: { ...A, q: 1 } },
        { say: 'A little more, and the layer is attached to the end. The gray curve is the wall shear stress without suction.', set: { ...A, q: 1.5 } },
        { say: 'More suction makes the layer thinner, but the wall shear stress grows. The friction is the price, beside the power of the pump.', set: { ...A, q: 3 } },
        { say: 'Stop the suction at 0.6. The layer grows again, and separates some distance behind the slot. How far can you go with an amount of 0.6?', set: { ...A, q: 2, b: 0.6 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), X = x => 90 + 1400 * x, Y0 = 380, W = 105, yk = 34, U = flow(v.g);
      f.out = { holds: !Z.sep && Z.end !== undefined && Z.out[Z.out.length - 1].x > 0.999, sep: Z.sep, amount: Z.amount };
      f.text(60, 42, 'Velocity profiles, the height is strongly enlarged', { at: 0, size: 28 });
      // the layer up to about three displacement thicknesses
      const edge = Z.out.filter((q, i) => i % 3 === 0 || i === Z.out.length - 1).map(q => [X(q.x), Y0 - yk * min(8.2, 2.9 * q.d1)]); f.line([[X(0), Y0], ...edge, [edge[edge.length - 1][0], Y0]], { c: 'laminar', w: 0, area: true }).line(edge, { c: BLUE, w: 2, dash: 'dash' }).line([[X(0), Y0], [X(1), Y0]], { c: K, w: 6 });
      Z.shots.forEach(p => { const x = X(p.x), l = []; for (let i = 0; i < p.y.length && p.y[i] < 8.4; i += 2) { l.push([x + W * p.u[i] * U(p.x), Y0 - yk * p.y[i]]); if (p.u[i] > 0.999 && p.y[i] > 3.2 * near(Z.out, p.x).d1) break; } f.line([[x, Y0], [x, l[l.length - 1][1]]], { c: 'line', w: 2 }).line(l, { c: ORANGE, w: 4 }); });
      if (Z.sep) f.line(range(31, i => { const u = i / 30 * (1 - Z.sep); return [X(Z.sep + u), Y0 - 270 * (1 - exp(-3 * u))]; }), { c: RED, w: 3, dash: 'dash' }).dot([X(Z.sep), Y0], { c: RED, w: 11 }).text(X(Z.sep) + (Z.sep > 0.88 ? -18 : 60), Y0 - 18, 'separation', { at: Z.sep > 0.88 ? 1 : 0, size: 26, c: RED }); if (G && G.sep) f.dot([X(G.sep), Y0], { c: GRAY, w: 8 });
      if (v.q > 0) range(41, i => i / 40).filter(x => x >= v.a - 1e-9 && x <= Z.b + 1e-9).forEach(x => f.arrow([X(x), Y0 + 10], [X(x), Y0 + 10 + 17 * v.q], { c: GREEN, w: 3 })); if (v.q > 0) f.arrowKey(X(1) - 210, Y0 + 112, 34, 'suction strength 2', { up: -1, c: GREEN, w: 3 }); else f.text(X(1), Y0 + 112, 'solid wall', { at: 1, size: 24, c: GRAY });
      const S = f.axes({ x: 110, y: 550, w: 760, h: 260, xr: [0, 1], yr: [0, 3], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 1, 2, 3], dx: 1, dy: 0, xl: '', yl: '' }), T = (l, o, say) => f.within(S, l.filter((q, i) => q.x > 0.005 && (i % 2 === 0 || i > l.length - 6)).map(q => [q.x, q.tau]), 0, 3, o, say); f.text(135, 520, 'Wall shear stress, in μV√Re / L', { at: 0, size: 26 });
      if (v.q > 0) T(solve({ ...v, q: 0 }).out, { c: GRAY, w: 3, dash: 'dash' }); if (G) T(G.out, OLD); T(Z.out, { c: ORANGE, w: 5 }, () => 'higher at the front'); if (Z.sep) f.dot(S(Z.sep, 0), { c: RED, w: 10 });
      const facts = Z => [['Separation', Z.sep ? 'at ' + fx(Z.sep, 2) + ' L' : Z.end === 'failed' ? `not found up to ${fx(Z.stop, 2)} L` : 'none', ORANGE], ['without suction', Z.none ? 'at ' + fx(Z.none, 2) + ' L' : 'none'], ['Amount of suction', fx(Z.amount, 2) + ' VL/√Re', GREEN], [Z.sep ? 'δ* at separation' : 'δ* at the end', fx(Z.end.d1, 2) + ' L/√Re'], ['Wall shear there', fx(Z.sep ? 0 : Z.end.tau, 2)]]; rows(f, 980, 570, facts(Z), v, G && facts(G));
      f.tip = (x, y) => {
        const q = max(0.01, min(1, (x - 90) / 1400)); if (y < 390 && y > 60) { if (Z.sep && q > Z.sep) return { title: 'Separated flow', say: 'The boundary-layer equations end at the red point. The dashed line is a sketch.' }; const p = near(Z.out, q); return { title: `Layer at x = ${fx(q, 2)} L`, tex: tx`u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}=U\frac{dU}{dx}+\nu\frac{\partial^2u}{\partial y^2}`, say: `Outer speed ${fx(U(q), 2)} V, displacement thickness ${fx(p.d1, 2)} L/√Re, H = ${fx(p.d1 / p.th, 2)}.` }; }
        if (y >= 390 && y < 495) return { title: 'The wall', tex: tx`v_w=-${n(v.q, 1)}\,\frac V{\sqrt{Re}}`, say: v.q > 0 ? `Between ${fx(v.a, 2)} L and ${fx(Z.b, 2)} L. At Re = 10⁶ this is ${fx(v.q / 10, 2)}% of V.` : 'No flow through the wall.' };
        if (x < 900 && y > 500) { const r = max(0.01, min(1, (x - 110) / 760)), p = near(Z.out, r); return Z.sep && r > Z.sep ? { title: 'Behind separation', say: 'No solution here.' } : { title: `Wall shear stress at ${fx(r, 2)} L`, tex: tx`\tau_w=\mu\left(\frac{\partial u}{\partial y}\right)_0=${n(p.tau, 2)}\,\frac{\mu V\sqrt{Re}}L`, say: 'It falls where the pressure rises and grows with suction. Zero means separation.' }; }
        if (x > 940 && y > 520) return { title: 'Amount of suction', tex: tx`\int_0^L|v_w|\,dx=${n(Z.amount, 2)}\,\frac{VL}{\sqrt{Re}}`, say: 'Per meter of span. The pump has to move this volume in each second.' };
        return null;
      };
      f.save('layer', 'Along the plate', ['x_over_L', 'ue_over_V', 'tau_w_scaled', 'delta_star_scaled'], () => Z.out.map(q => [q.x, flow(v.g)(q.x), q.tau, q.d1]), 'tau_w_scaled = tau_w sqrt(Re)/(rho V^2), delta_star_scaled = delta* sqrt(Re)/L, Re = V L/nu. A layer that separates ends there');
      terms(f, 'laminar incompressible layer in a given outer flow, solved from the front to the rear. The last steps to separation are extrapolated. Re = VL/ν.');
      return Z.end === 'failed' ? `The calculation stops at ${fx(Z.stop, 2)} L before the wall shear stress is small. This says nothing about separation.` : Z.sep ? `The layer separates at ${fx(Z.sep, 2)} L.${v.q > 0 && Z.none ? ` Without suction it would separate at ${fx(Z.none, 2)} L.` : ''}` : Z.none ? 'The layer stays on the wall to the end. Without suction it would separate.' : 'The layer stays on the wall to the end.';
    }
  });
})();
