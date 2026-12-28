(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, hypot } = Math;
  /* ---------- two equal rotors, each with a wake of vortex rings that the stream and the other rotor carry along ---------- */
  const kept = new Map(), pair = (V, d) => { const k = [V, ...d].map(a => +a.toFixed(3)).join(); if (!kept.has(k)) { if (kept.size > 600) kept.clear(); kept.set(k, ROTOR.pair(V, d)); } return kept.get(k); };
  const hit = v => abs(v.z) < 0.05 && hypot(v.x, v.y) < 2, at = v => [v.x, v.y, hit(v) ? -0.05 : v.z], solve = v => pair(v.V, at(v)), SP = [0, 0.5, 1, 1.5, 2, 3, 4, 6, 8];
  // edge of a wake in the side view: e = -1 or 1, starts at [X, Y], own velocity a, extra velocity w
  const edge = (e, X, Y, a, w, V, T = 9) => { let x = X + e, y = Y; const o = [[x, y]]; for (let t = 0; t < T; t += 0.08) { const dn = w + a * (1 + t / sqrt(1 + t * t)), U = hypot(V, dn), r = sqrt(hypot(V, a + w) / U); x += 0.08 * V / U; y -= 0.08 * dn / U; o.push([x + e * (r - 1) * min(1, dn / U + 0.0), y]); } return o; };
  const HOVER = { V: 0, x: 0, y: 0, z: -0.5 }, FAST = { V: 4, x: 2.5, y: 0, z: 0 };
  Play.add({
    id: 'two-rotors', name: 'Two rotors', theory: { solve },
    params: [num('V', 'Flight speed / v_h', 0, 0, 8, 0.25), num('x', 'Rotor 2 behind, x/R', 0, 0, 4, 0.1), num('y', 'Rotor 2 beside, y/R', 0, 0, 3, 0.1), num('z', 'Rotor 2 above, z/R', -0.5, -1.5, 1, 0.05)],
    play: {
      about: 'Place a second rotor above, beside or behind the first and see what the pair needs.', still: true, glide: ['V', 'x', 'y', 'z'],
      runs: [{ name: 'Speed up', path: v => [{ set: { V: 0 }, s: 0 }, { set: { V: 8 }, s: 8 }, { set: { V: v.V }, s: 0.5 }] }, { name: 'Move to the side', path: v => [{ set: { y: 0 }, s: 0 }, { set: { y: 3 }, s: 7 }, { set: { y: v.y }, s: 0.5 }] }],
      steps: [
        { name: 'Coaxial', ask: 'Two rotors hover far apart. We put one half a radius below the other. By how much does the induced power of the pair rise?', pick: ['Not at all', 'By about 40%', 'It doubles'], right: 1, wrong: { 0: 'That is so far apart. Here the lower rotor stands in the wake of the upper one.', 2: 'Even if both rotors worked in one and the same disk, the power would rise only by the factor √2.' }, from: { V: 0, x: 0, y: 3, z: 0 }, set: HOVER, vs: true, then: 'By about 40%. The lower rotor works in the jet of the upper one, and also draws more air through the upper disk. Momentum theory gives 41% for disks that touch and 28% if the lower one is far below.' },
        { name: 'Side by side', ask: 'In hover we place the rotors beside each other with a gap of a fifth of a radius. What does the average power do?', pick: ['It rises by a third', 'It stays nearly the same', 'It falls by a third'], right: 1, wrong: { 0: 'That happens when one stands above the other, not beside it.', 2: 'The wakes hardly touch each other, so there is little to gain or to lose.' }, from: HOVER, set: { V: 0, x: 0, y: 2.2, z: 0 }, vs: true, then: 'It stays nearly the same, the model gives 1% less. Each wake goes straight down and misses the other disk. In experiments the thrust fluctuates more, and the pair is louder.' },
        { name: 'One behind the other', ask: 'The rotors now fly one behind the other at the same height, with four times the hover velocity. Which one works harder?', pick: ['The front one', 'Both the same', 'The rear one'], right: 2, wrong: { 0: 'It feels little of the rear rotor, because its air comes from the front.', 1: 'That is so in hover. In forward flight one rotor flies in the wake of the other.' }, from: { ...FAST, V: 0 }, set: FAST, vs: true, then: 'The rear one. It works in the downwash of the front rotor and needs 2.4 times as much induced power. The pair needs 60% more than two rotors alone.' },
        { name: 'Raise the rear rotor', ask: 'We raise the rear rotor by one radius. What happens to the extra power?', pick: ['It falls to less than a half', 'It stays', 'It grows'], right: 0, wrong: { 1: 'The distance along the flight stays, but the wake moves down on its way, and now passes below the rotor.', 2: 'The rotor moves away from the wake, not into it.' }, from: FAST, set: { ...FAST, z: 1 }, vs: true, then: 'It falls from 60% to 18%. The wake of the front rotor now passes well below the rear one.' },
        { name: 'Formation', ask: 'We move the rear rotor to the side, just clear of the front one. What is the factor now?', pick: ['Above 1', 'Exactly 1', 'Below 1'], right: 2, wrong: { 0: 'That is so straight behind the front rotor, where the air goes down.', 1: 'The wake reaches beyond the edge of the front rotor, but there the air goes up.' }, from: FAST, set: { ...FAST, y: 2.2 }, vs: true, then: 'Below 1, about 0.86. The air beside a wake rises, and the rear rotor flies in this upwash. Together the two act like one wing with a larger span.' }
      ],
      lesson: [
        { say: 'A rotor in hover above another one. The lower disk works partly in the fast jet of the upper one.', set: HOVER },
        { say: 'If the lower rotor is further away, the jet has narrowed, and the outer part of the disk draws fresh air.', set: { V: 0, x: 0, y: 0, z: -1.5 } },
        { say: 'With forward speed the wake moves back. The lower rotor gets free, and the pair is nearly as good as two single rotors, or the wake meets a rotor further back.', set: { V: 2, x: 2.5, y: 0, z: 0 } },
        { say: 'At four times the hover velocity the wake is almost flat. The rear rotor works in air that moves down faster than its own induced velocity.', set: FAST },
        { say: 'A rear rotor that is lower sits right in the wake at a moderate speed. This is the worst place.', set: { V: 3, x: 2.5, y: 0, z: -0.5 } },
        { say: 'Beside each other both rotors fly in the upwash of the neighbor. Together they act like a wing with a larger span.', set: { V: 4, x: 0, y: 2.2, z: 0 } }
      ]
    },
    make(f, v) {
      const q = solve(v), Q = v.ref && solve(v.ref), k = 88, S = ([x, y]) => [150 + k * x, 250 - k * y], inside = p => p[0] < 660 && p[1] < 520 && p[1] > 60;
      f.text(60, 24, 'From the side, flight to the left', { at: 0, size: 28 });
      const z = at(v)[2]; [[0, 0, q.a, q.wa, BLUE], [v.x, z, q.b, q.wb, GREEN]].forEach(([X, Y, a, w, c]) => { const l = edge(-1, X, Y, a, w, v.V).map(S).filter(inside), r = edge(1, X, Y, a, w, v.V).map(S).filter(inside); f.line([...l, ...r.slice().reverse()], { fill: true, w: 0.01, c: 'soft', op: 0.6 }).line(l, { c, w: 3 }).line(r, { c, w: 3 }); });
      [[0, 0, q.Pa, '1'], [v.x, z, q.Pb, '2']].forEach(([X, Y, P, t]) => { const a = S([X - 1, Y]), b = S([X + 1, Y]), c = S([X, Y]); f.line([a, b], { w: 9, c: K }).arrow([c[0], c[1] + 6], [c[0], c[1] + 6 + 100 * P], { c: ORANGE, w: 5 }).text(c[0], c[1] - 24, t, { size: 26 }); });
      f.arrowKey(60, 118, 100, 'v_h, air through a disk', { c: ORANGE, w: 5 }); if (v.V) f.arrow([60, 80], [60 + 25 * v.V, 80], { c: BLUE, w: 4 }).text(84 + 25 * v.V, 80, `V = ${fx(v.V, 1)} v_h, drawn a quarter as long`, { at: 0, size: 26, c: BLUE });
      f.text(60, 538, 'From above', { at: 0, size: 28 }); // one scale for the circles and the distances: rotors that touch at the tips touch here
      const m = 44, U = [140, 772], V2 = [U[0] + m * v.x, U[1] - m * v.y], away = v.x || v.y ? 1 / hypot(v.x, v.y) : 0, ux = away ? v.x * away : 1, uy = away ? v.y * away : 0; f.arc(U, m, 0, 2 * PI, { c: BLUE, w: 4 }).arc(V2, m, 0, 2 * PI, { c: GREEN, w: 4 }).text(U[0] - 66 * ux, U[1] + 66 * uy, '1', { size: 26, c: BLUE }).text(V2[0] + 66 * ux, V2[1] - 66 * uy, '2', { size: 26, c: GREEN });
      const G = f.axes({ x: 790, y: 90, w: 700, h: 330, xr: [0, 8], yr: [0.6, 2], xt: [0, 2, 4, 6, 8], yt: [0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2], dx: 0, dy: 1, xl: '', yl: '' }), go = a => SP.map(V => [V, pair(V, at(a)).k]); f.text(790, 34, 'Induced power of the pair over two rotors alone', { at: 0, size: 28 }).text(1490, 480, 'flight speed / v_h', { at: 1, size: 24 }).line([G(0, 1), G(8, 1)], { c: GRAY, w: 2, dash: 'dash' }); if (Q) f.within(G, go(v.ref), 0.6, 2, OLD); f.within(G, go(v), 0.6, 2, { c: GREEN, w: 4.5 }, y => fx(y, 1)).dot(G(v.V, min(2, max(0.6, q.k))), { c: ORANGE, w: 14 });
      const facts = q => [['Factor κ', fx(q.k, 2), ORANGE], ['Extra induced power', fx(100 * (q.k - 1), 0) + '%', q.k > 1 ? RED : BLUE], ['Air through disk 1, / v_h', fx(q.Pa, 2)], ['   from rotor 2', fx(q.wa, 2), GREEN], ['Air through disk 2, / v_h', fx(q.Pb, 2)], ['   from rotor 1', fx(q.wb, 2), BLUE], ['One rotor alone', fx(q.v0, 2), GRAY]]; rows(f, 790, 560, facts(q), v, Q && facts(Q));
      f.tip = (px, py) => {
        if (px > 770 && py < 500) return { title: 'Power factor', tex: tx`\kappa_\text{int}=\frac{P_1+P_2}{2P_0}=${n(q.k, 2)}`, say: 'The curve keeps the position of rotor 2 and changes the speed.' };
        if (px < 700 && py < 540) { const b = hypot(px - S([v.x, z])[0], py - S([v.x, z])[1]) < hypot(px - S([0, 0])[0], py - S([0, 0])[1]), a = b ? q.b : q.a, w = b ? q.wb : q.wa; return { title: b ? 'Rotor 2' : 'Rotor 1', tex: tx`v_a=\frac{v_h^2}{\sqrt{V_\infty^2+(v_a+w_a)^2}}=${n(a, 2)}\,v_h\\ w_a=${n(w, 2)}\,v_h`, say: 'Its own induced velocity, and the average velocity from the other rotor.' }; }
        return null;
      };
      f.save('power', 'Induced power against speed', ['speed_over_vh', 'kappa'], () => go(v), 'kappa = induced power of the pair over that of two rotors alone');
      terms(f, 'uniform disks with the same thrust, wakes of vortex rings that narrow and are carried along. No friction, steady flow, the wakes do not bend each other.');
      return `Together the rotors need ${fx(100 * q.k, 0)}% of the induced power of two rotors alone.`;
    }
  });
})();
