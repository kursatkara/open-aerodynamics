(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, hypot, atan2, floor, round } = Math, RD = PI / 180;
  /* ---------- an airfoil that pitches about its quarter chord and plunges, linear theory ---------- */
  const re = (z, p) => z[0] * cos(p) - z[1] * sin(p), size = z => hypot(...z), deg = z => atan2(z[1], z[0]) / RD, FOIL = Play.calc.naca ? Play.calc.naca('0012').outline(60) : null;
  function solve(v) { const al = [v.a * RD, 0], h = [v.h * cos(v.p * RD), v.h * sin(v.p * RD)], o = UN.oscillate(v.k, al, h), q = UN.mul([0, v.k], h), ct = v.a ? null : PI * (v.k * v.h) ** 2 * size(o.C) ** 2; return { ...o, al, h, q, ct, w: UN.shed(v.k, o.Q), steady: [2 * PI * al[0], 0] }; }
  const PITCH = { k: 0.2, a: 5, h: 0, p: 0, t: 0.1 }, PLUNGE = { ...PITCH, a: 0, h: 0.5 }, turn = (s, v) => ({ name: 'Run three periods', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 3 }, s: 12 }] });
  Play.add({
    id: 'oscillating-airfoil', name: 'Oscillating airfoil', theory: { solve },
    params: [num('t', 'Time, periods', 0.1, 0, 3, 0.01), num('k', 'Reduced frequency k', 0.2, 0.02, 1.5, 0.01), num('a', 'Pitch amplitude, degrees', 5, 0, 8, 0.5), num('h', 'Plunge amplitude h₀/b', 0, 0, 1, 0.05), num('p', 'Plunge ahead of pitch by, degrees', 0, -180, 180, 15)],
    play: {
      about: 'Make an airfoil pitch and plunge, read its wake, and see how much of the steady lift is left and how late it comes.', still: true, glide: ['t', 'k'],
      runs: [turn(), { name: 'Raise the frequency', path: v => [{ set: { k: 0.02 }, s: 0 }, { set: { k: 1.5 }, s: 10 }, { set: { k: v.k }, s: 0.5 }] }],
      steps: [
        { name: 'Faster plunging', ask: 'The airfoil plunges so that the angle of the air stays the same, and the frequency goes from 0.02 to 1. What does the lift due to circulation do?', pick: ['It stays the same', 'It falls to about half', 'It falls to zero'], right: 1, from: { ...PLUNGE, k: 0.05, h: 1 }, set: { ...PLUNGE, k: 1, h: 0.05 }, vs: true, then: 'It falls to about half: |C| goes from 0.92 at k = 0.05 to 0.55 at k = 1. For any frequency at least half is left.' },
        { name: 'Ahead or behind', ask: 'Pitching about the quarter chord at k = 0.05. Is the lift ahead of the angle or behind it?', pick: ['Ahead', 'Behind', 'Neither'], right: 1, from: { ...PITCH, k: 0.05, t: 0 }, set: { ...PITCH, k: 0.05, t: 0.1 }, then: 'Behind, by 4°. The wake delays the lift by 8°, and the turning of the airfoil gives back some of it.' },
        { name: 'At high frequency', ask: 'The same pitching at k = 0.6. Is the lift now ahead or behind?', pick: ['Ahead', 'Behind'], right: 0, from: { ...PITCH, k: 0.05 }, set: { ...PITCH, k: 0.6 }, vs: true, then: 'Ahead, by 42°. Turning raises the angle at three quarters of the chord, and the added mass acts at once. Both grow with the frequency.' },
        { name: 'A motion without lift', ask: 'Pitch 5° at k = 0.2. Which plunging takes nearly all the lift away?', pick: ['In step with the pitch', 'About a quarter period behind', 'Half a period behind'], right: 1, from: PITCH, set: { ...PITCH, h: 0.45, p: -75 }, vs: true, then: 'About a quarter of a period behind: the airfoil then climbs while its nose is up. It moves along the direction in which it points, as a fish does, and the air meets it at almost no angle.' },
        { name: 'The wake', ask: 'We raise k from 0.2 to 0.8. What happens to the wavelength of the wake?', pick: ['Four times shorter', 'The same', 'Four times longer'], right: 0, from: { ...PLUNGE, h: 0.4 }, set: { ...PLUNGE, k: 0.8, h: 0.4 }, vs: true, then: 'Four times shorter: πc/k is 15.7 chords at k = 0.2 and 3.9 at 0.8. Vortices of opposite sign are then close together, and their effects on the airfoil cancel in part.' }
      ],
      lesson: [
        { say: 'The airfoil pitches about its quarter chord. The dots behind it are the vortices that it leaves: blue ones turn clockwise, red ones counterclockwise.', set: { ...PITCH, t: 0.1 } },
        { say: 'Each part of the lift is drawn as an arrow that turns once per period. Its height is the lift at this moment. Gray is 2πα, the steady lift.', set: { ...PITCH, t: 0.2 } },
        { say: 'Blue is the quasi-steady lift: it uses the angle of the air at three quarters of the chord. Turning adds to it, a quarter of a period ahead.', set: { ...PITCH, k: 0.4, t: 0.2 } },
        { say: 'The wake shortens the blue arrow by the factor |C| and turns it back. The added mass, green, is set on its end. The orange arrow is the sum.', set: { ...PITCH, k: 0.4, t: 0.3 } },
        { say: 'Now plunging. The largest lift comes when the airfoil sinks fastest, not when it is lowest.', set: { ...PLUNGE, k: 0.15, t: 0.25 } },
        { say: 'Run three periods and watch the loop. Then try k = 1: the added mass is now a main part of the lift.', set: { ...PLUNGE, k: 1, h: 0.2, t: 0.4 } }
      ]
    },
    make(f, v) {
      const S = solve(v), G = v.ref && solve(v.ref), ph = 2 * PI * v.t, X0 = 170, Y0 = 170, B = 62, al = v.a * RD * cos(ph), hh = q => re(S.h, q);
      // the airfoil and its wake: a piece at ξ left the trailing edge at the phase ph - k(ξ - 1), at the height it had there
      const y = q => Y0 - B * (hh(q) - 1.5 * re(S.al, q)), wake = range(150, i => 1 + i * 0.145).map(x => ({ x: X0 + B * (x + 0.5), y: y(ph - v.k * (x - 1)), g: re(S.w, ph - v.k * x) })), big = Math.max(size(S.w), 1e-9);
      f.text(60, 40, 'The airfoil and its wake', { at: 0, size: 28 }).text(1530, 40, 'blue: clockwise vortices, red: counterclockwise', { at: 1, size: 22, c: GRAY }).line([[X0 - 110, Y0], [1530, Y0]], { c: 'line', w: 2 }); wake.forEach(q => { const r = 1.5 + 7 * sqrt(abs(q.g) / big) * min(1, sqrt(big / 0.12)); if (r > 1.8) f.dot([q.x, q.y], { c: q.g > 0 ? BLUE : RED, w: r }); });
      const c = 2 * B, turnY = Y0 - B * hh(ph), P = AF.naca(0, 0.4, 0.12).outline(60).map(([a, b]) => { const X = (a - 0.25) * c, Z = b * c; return [X0 + X * cos(al) + Z * sin(al), turnY + X * sin(al) - Z * cos(al)]; }); f.line([...P, P[0]], { ...BODY, w: 4 }).dot([X0, turnY], { c: K, w: 5 });
      const L = PI / v.k * c; if (L < 1150) { const x1 = X0 + 1.5 * B + 30; f.double([x1, 300], [x1 + L, 300], { c: GRAY, w: 2.5 }).text(x1 + L / 2, 330, `πc/k = ${fx(PI / v.k, 1)} chords`, { size: 24, c: GRAY }); } else f.text(X0 + 700, 330, `One wavelength is ${fx(PI / v.k, 0)} chords long`, { size: 24, c: GRAY });
      // rotating arrows
      const top = max(size(S.cl), size(S.quasi), size(S.steady), G ? size(G.cl) : 0, 0.05), O = [260, 620], R = 190 / f.reach(0, top), at = (z, o = O) => [o[0] + R * re([z[1], -z[0]], ph) * -1, o[1] - R * re(z, ph)]; const one = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].filter(a => a * R < 90).pop(); f.arrowKey(50, 446, one * R, `c_l = ${one}`, { w: 4 }).text(60, 400, 'Parts of the lift as turning arrows', { at: 0, size: 28 }).line([[O[0] - 210, O[1]], [O[0] + 210, O[1]]], { c: GRAY, w: 2 }).line([[O[0], O[1] - 200], [O[0], O[1] + 200]], { c: GRAY, w: 2 });
      f.arrow(O, at(S.steady), { c: GRAY, w: 4 }).arrow(O, at(S.quasi), { c: BLUE, w: 4 }); const e = at(S.circ); f.line([O, e], { c: BLUE, w: 3, dash: 'dash' }).arrow(e, at(S.cl), { c: GREEN, w: 5 }).arrow(O, at(S.cl), { c: ORANGE, w: 7 });
      // the loop, and the lift over time
      const lim = f.reach(1, 1.05 * top), fine = lim < 0.45, yt = [-lim, 0, lim].map(q => +q.toFixed(3)), am = max(v.a, G ? v.ref.a : 0), vert = am < 0.1, A = f.axes({ x: 570, y: 440, w: 300, h: 360, xr: vert ? [-1.1, 1.1] : [-9, 9], yr: [-1.1 * lim, 1.1 * lim], xt: vert ? [-1, 0, 1] : [-5, 0, 5], yt, dx: 0, dy: fine ? 2 : 1, zero: true, xl: '', yl: '' }), xs = (s, u) => q => (vert ? (u.h ? re(s.h, q) / u.h : 0) : u.a * cos(q));
      f.text(570, 400, vert ? 'Lift over height h/h₀' : 'Lift over α, degrees', { at: 0, size: 28 }); const T = range(121, i => i * PI / 60); if (!vert) f.line([A(-min(9, lim * 1.1 / 2 / PI / RD), -min(9 * RD * 2 * PI, lim * 1.1)), A(min(9, lim * 1.1 / 2 / PI / RD), min(9 * RD * 2 * PI, lim * 1.1))], { c: GRAY, w: 3, dash: 'dash' }); if (G) f.line(T.map(q => A(xs(G, v.ref)(q), re(G.cl, q))), OLD); f.line(T.map(q => A(xs(S, v)(q), re(S.cl, q))), { c: ORANGE, w: 5 }).dot(A(xs(S, v)(ph), re(S.cl, ph)), { c: ORANGE, w: 12 });
      const ahead = z => { const r = v.a ? deg(z) : ((deg(z) - deg(S.quasi) + 540) % 360) - 180; return r; }, facts = (S, v) => [['Size of C(k)', fx(size(S.C), 3), BLUE], ['Lag of C(k)', fx(-deg(S.C), 1) + '°', BLUE], ['Quasi-steady amplitude', fx(size(S.quasi), 3)], ['Added mass amplitude', fx(size(S.am), 3), GREEN], ['Lift amplitude', fx(size(S.cl), 3), ORANGE], [v.a ? 'Lift ahead of α by' : 'Mean thrust coefficient', v.a ? fx(deg(S.cl), 0) + '°' : fx(S.ct, 4), ORANGE]]; rows(f, 960, 470, facts(S, v), v, G && facts(G, v.ref));
      f.key(960, 740, [['steady lift 2πα', { c: GRAY, w: 4 }], ['quasi-steady; dashed: times C(k)', { c: BLUE, w: 4 }]]);
      f.tip = (px, py) => {
        if (py < 350) { if (hypot(px - X0 - 30, py - turnY) < 90) return { title: 'The angle of the air at 3c/4', tex: tx`\alpha_{3/4}=\alpha-\frac{\dot h}{V}+\frac{b\dot\alpha}{V}=${n(re(S.Q, ph) / RD, 2)}^{\circ}`, say: `At this moment α = ${fx(al / RD, 1)}°. The rest comes from the motion.` }; const x = (px - X0) / B - 0.5; if (x > 1 && x < 22) return { title: `The wake ${fx((x - 1) / 2, 1)} chords behind the trailing edge`, tex: tx`\frac{\gamma_w}{V}=${n(re(S.w, ph - v.k * x), 3)}`, say: `It was shed ${fx(v.k * (x - 1) / 2 / PI, 2)} periods ago, when the circulation was ${re(S.w, ph - v.k * x) > 0 ? 'falling' : 'growing'}.` }; return null; }
        if (px < 480) return { title: 'The sum', tex: tx`\hat c_l=2\pi C(k)\hat\alpha_{3/4}+\hat c_{l,a}\\ |\hat c_l|=${n(size(S.cl), 3)}`, say: `C(${fx(v.k, 2)}) = ${fx(S.C[0], 3)} − ${fx(-S.C[1], 3)} i. The height of an arrow is its value at this moment.` };
        if (px < 900) return { title: 'The lift at this moment', tex: tx`c_l=${n(re(S.circ, ph), 3)}+${n(re(S.am, ph), 3)}=${n(re(S.cl, ph), 3)}`, say: 'Circulation plus added mass. In steady flow the loop would be the dashed line.' };
        return { title: 'Reduced frequency', tex: tx`k=\frac{\omega c}{2V}=${n(v.k, 2)}`, say: v.k < 0.05 ? 'Nearly steady.' : 'Unsteady: the wake matters.' };
      };
      terms(f, 'linear theory of a thin airfoil in incompressible flow, attached at all times, flat wake (drawn where it was left), axis at the quarter chord.');
      return `The wake leaves ${fx(100 * size(S.C), 0)}% of the quasi-steady lift and delays it by ${fx(-deg(S.C), 0)}°. ${v.a ? `The lift is ${fx(abs(deg(S.cl)), 0)}° ${deg(S.cl) > 0 ? 'ahead of' : 'behind'} the angle of attack.` : 'The mean thrust is the suction at the leading edge.'}`;
    }
  });
})();
