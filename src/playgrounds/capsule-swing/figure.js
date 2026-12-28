(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { rad, outline, ride } = ENTRY, { sin, cos, sqrt, abs, min, max, hypot, exp, PI } = Math;
  /* ---------- a capsule swings: on an axle, free across the stream, or in free flight ----------
     Distances in diameters. k and kI compare the mass and the inertia of the air with those of the capsule. */
  const k = 3e-4, CD = 1.5, WAYS = ['On an axle', 'Free across the stream', 'Free flight'], shell = outline(70 * rad, 0.5, { a: 40 * rad, r: 0.2 }), ring = [...shell.map(([x, r]) => [x, r]).reverse(), ...shell.map(([x, r]) => [x, -r])], LONG = 6000;
  const made = {};
  function flight(v) {
    const id = [v.way, v.C, v.a0, v.a1, v.mm, v.Cma, v.CL].join('|'); if (made[id]) return made[id]; const old = Object.keys(made); if (old.length > 8) delete made[old[0]];
    const mode = WAYS.indexOf(v.way), C = a => max(-3, v.C - abs(v.C) * (a / (v.a0 * rad)) ** 2), b = { m: 1, S: 1, d: 1, rho: 2 * k, I: 1 / (2 * v.mm), CA: CD, CLa: v.CL, Cma: v.Cma, C }, kI = 2 * k * v.mm;                      // kI = rho S d^3/(2I) = k (m d^2/I)
    const l = ride({ ...b }, v.a1 * rad, LONG, { mode, n: 3000 }), feed = (mode ? -v.CL : 0) + (mode === 2 ? CD : 0), crit = -feed / v.mm, w = sqrt(kI * -v.Cma), g0 = 0.5 * (k * feed + kI * v.C / 2), A = v.C <= crit ? 0 : v.C ? 2 * v.a0 * sqrt((v.C - crit) / abs(v.C)) : Infinity;
    // the amplitude of each half swing
    const amp = []; let top = 0, at = 0, was = l[0][1]; for (const [s, a] of l) { if (a * was < 0) { amp.push([at, top / rad]); top = 0; } if (abs(a) > top) { top = abs(a); at = s; } was = a; } return (made[id] = { l, mode, crit, w, g0, A, amp, C, end: amp.length ? amp[amp.length - 1][1] : v.a1, wave: 2 * PI / w });
  }
  const base = { way: 'Free flight', C: 0, a0: 10, a1: 2, mm: 8, Cma: -0.1, CL: -1.4 };
  Play.add({
    id: 'capsule-swing', name: 'Swinging capsule', theory: { flight },
    params: [{ name: 'way', label: 'Experiment', v: 'Free flight', of: WAYS }, num('C', 'Damping coefficient at small angles C₀', 0.4, -0.8, 0.8, 0.02), num('a0', 'Angle α₀ at which C has fallen by |C₀|, degrees', 10, 3, 30, 0.5), num('a1', 'Angle at the start, degrees', 3, 1, 40, 0.5), num('mm', 'Mass against inertia, md²/(2I)', 8, 4, 14, 0.5), num('Cma', 'Static stability C_mα, 1/rad', -0.1, -0.3, -0.03, 0.01), num('CL', 'Lift slope C_Lα, 1/rad', -1.4, -1.6, 1.6, 0.1)],
    play: {
      still: true,
      about: 'Choose the experiment and the damping coefficient. Drag the first point of the curve to start with another angle.',
      runs: [{ name: 'From damped to driven', path: v => [{ set: { C: -0.6 }, s: 1 }, { set: { C: 0.6 }, s: 7 }, { set: { C: v.C }, s: 1.2 }] }, { name: 'From a small to a large start', path: v => [{ set: { a1: 1 }, s: 0.8 }, { set: { a1: 38 }, s: 7 }, { set: { a1: v.a1 }, s: 1 }] }],
      steps: [
        { name: 'No damping', ask: 'The damping coefficient is zero. On an axle the swing keeps its size. What happens in free flight?', pick: ['It keeps its size', 'It grows', 'It decays'], right: 1, wrong: { 0: 'That is so on an axle, where the capsule can only turn. In free flight its path moves as well.', 2: 'The damping coefficient is zero, so nothing calms the motion. The path even feeds it.' }, from: { ...base, way: 'On an axle' }, set: { ...base }, vs: true, then: 'It grows. The capsule slows down, and its negative lift slope turns the path away from the nose. After 6000 diameters the swing is about 13 times as large.' },
        { name: 'A wing', ask: 'We give the body the lift slope of a slender shape, +1.4 instead of −1.4. What happens to the swing in free flight?', pick: ['It grows faster', 'It nearly keeps its size', 'It decays quickly'], right: 1, wrong: { 0: 'That is so with a negative lift slope. A positive one works the other way.', 2: 'The lift now damps the motion. But the drag slows the capsule down, and that feeds it by about the same amount.' }, from: { ...base }, set: { ...base, CL: 1.4 }, vs: true, then: 'It nearly keeps its size. Now the path follows the nose. This damps the motion and almost balances the effect of the drag.' },
        { name: 'The sign of C', ask: 'A tunnel test on an axle gives C₀ = −0.2, and the swing decays. Does it also decay in free flight?', pick: ['Yes', 'No, it grows', 'It keeps its size'], right: 1, wrong: { 0: 'The axle holds the center of gravity. In free flight it moves, and that takes some damping away.', 2: 'That would need C of −0.36 exactly. This one is weaker.' }, from: { ...base, way: 'On an axle', C: -0.2, a0: 30 }, set: { ...base, C: -0.2, a0: 30 }, vs: true, then: 'It grows. In free flight this capsule needs C below −0.36. The axle hides the effects of lift and drag.' },
        { name: 'Two starts', ask: 'With C₀ = 0.4 a start at 3° ends in a steady swing. Where does a start at 35° end?', pick: ['At a larger swing', 'At the same swing', 'At zero'], right: 1, wrong: { 0: 'A larger start gives a larger swing only at first. It loses energy until it comes to the same size.', 2: 'Small swings grow with this C₀. So the capsule cannot come to rest.' }, from: { ...base, C: 0.4, a1: 3 }, set: { ...base, C: 0.4, a1: 35 }, vs: true, then: 'At the same swing of about 28°. It is a limit cycle: smaller swings gain energy, larger ones lose it.' },
        { name: 'Stiffer', ask: 'We make the capsule twice as stable statically. What changes in the limit cycle?', pick: ['Its amplitude halves', 'It swings faster, with the same amplitude', 'It disappears'], right: 1, wrong: { 0: 'A stiffer spring makes a smaller swing if the energy is the same. Here the damping decides where the swing settles.', 2: 'The cycle is there because small swings grow and large ones decay. That does not depend on the static stability.' }, from: { ...base, C: 0.4 }, set: { ...base, C: 0.4, Cma: -0.2 }, vs: true, then: 'It swings faster by a factor of 1.41, with the same amplitude. Static stability sets the frequency, not the growth.' }
      ],
      lesson: [
        { say: 'The capsule flies to the right and is drawn at several places along its way. Below you see its angle against the distance flown, in diameters.', set: { ...base, C: 0 } },
        { say: 'On an axle with C₀ = 0 the swing keeps its size. This is the reference.', set: { ...base, way: 'On an axle' } },
        { say: 'Take the axle away, but keep the speed. The lift now moves the capsule across the stream, and the swing grows.', set: { ...base, way: 'Free across the stream' } },
        { say: 'Let it slow down as well. The growth doubles. The threshold in the table is now near −0.36.', set: { ...base, way: 'Free flight' } },
        { say: 'Make C positive at small angles and negative beyond 10°. The swing grows until gains and losses are equal.', set: { ...base, C: 0.4, a1: 3 } },
        { say: 'On the right you see the angle and its rate as a point that moves clockwise. The start at 35° comes from outside and ends on the same loop.', from: { ...base, C: 0.4, a1: 3 }, set: { ...base, C: 0.4, a1: 35 }, vs: true }
      ]
    },
    limits: [{ when: (v, f) => f.out.most > 30, say: (v, f) => `The swing reaches ${f.out.most > 180 ? 'more than 180' : fx(f.out.most, 0)} degrees. The model, with moments and forces that grow linearly with the angle, holds up to about 30. Read here that a swing grows or shrinks, not how large it becomes.` }],
    make(f, v) {
      const S = flight(v), T = v.ref && flight(v.ref), last = S.l[S.l.length - 1], top = max(...S.l.map(q => abs(q[1])), ...(T ? T.l.map(q => abs(q[1])) : [0])) / rad, lim = [10, 20, 30, 45, 60, 90, 180].find(q => q >= top * 1.05) || 180, st = lim / (lim === 45 ? 3 : 2); f.out = { most: max(...S.l.map(q => abs(q[1]))) / rad };
      // the capsule at places along its way, over the last two swings
      f.text(40, 34, 'The capsule over its last two swings', { at: 0, size: 26 }).text(1010, 34, 'direction of flight →', { at: 1, size: 24, c: GREEN }); f.line([[40, 190], [1010, 190]], { c: GRAY, w: 2, dash: 'dash' });
      const N = 9, size = 96; range(N, i => { const s = LONG - (1 - i / (N - 1)) * 2 * S.wave, q = S.l[min(S.l.length - 1, Math.round(s / LONG * (S.l.length - 1)))], a = q[1], O = [90 + i * 108, 190], put = ([x, z]) => { const u = x - 0.28, w = z; return [O[0] - size * (u * cos(a) + w * sin(a)), O[1] - size * (w * cos(a) - u * sin(a))]; }; f.line([put([-0.85, 0]), put([-0.05, 0])], { c: ORANGE, w: 3 }).line(ring.map(put), BODY); if (S.mode === 0) f.dot(O, { c: K, w: 12 }); });
      f.text(40, 316, 'orange: the axis of the capsule. All distances and shapes are the same in the three experiments.', { at: 0, size: 22, c: GRAY });
      // angle against distance
      const G = f.axes({ x: 130, y: 400, w: 880, h: 390, xr: [0, LONG], yr: [-lim, lim], xt: range(7, i => 1000 * i), yt: range(2 * Math.round(lim / st) + 1, i => -lim + i * st), dx: 0, dy: 0, xl: '', yl: '', zero: true }), curve = (X, o, say) => f.within(G, X.l.map(q => [q[0], q[1] / rad]), -lim, lim, o, say);
      f.text(150, 368, 'Angle of attack α, degrees', { at: 0, size: 26 }).text(1010, 368, 'against the distance in diameters', { at: 1, size: 24 }); if (T) curve(T, { ...OLD, w: 2 }); curve(S, { c: ORANGE, w: 3 }, () => 'it tumbles'); if (isFinite(S.A) && S.A > 0 && S.A < lim) [S.A, -S.A].forEach(y => f.line([G(0, y), G(LONG, y)], { c: K, w: 2.5, dash: 'dash' }));
      // table
      const facts = S => [['Threshold of C', fx(S.crit, 2), RED], ['Small swings', abs(S.g0) < 2e-6 ? 'neutral' : S.g0 > 0 ? 'grow' : 'decay', ORANGE], ['Growth per swing', `${fx(100 * (exp(S.g0 * S.wave) - 1), 0)}%`], ['Length of a swing', `${fx(S.wave, 0)} d`, BLUE], ['Limit cycle', S.A === 0 ? 'none' : isFinite(S.A) ? `${fx(S.A, 1)}°` : 'none', K], ['Swing at 6000 d', `${fx(S.end, 1)}°`], ['Speed at 6000 d', S.mode === 2 ? `${fx(100 * exp(-k * CD * LONG), 0)}%` : '100%']]; rows(f, 1130, 70, facts(S), v, T && facts(T));
      // phase plane: rate made to the size of the angle
      const P = f.axes({ x: 1160, y: 380, w: 370, h: 370, xr: [-lim, lim], yr: [-lim, lim], xt: [-lim, 0, lim], yt: [-lim, 0, lim], dx: 0, dy: 0, xl: '', yl: '', zero: true }), ph = X => X.l.map(p => P(max(-lim, min(lim, p[1] / rad)), max(-lim, min(lim, p[2] / X.w / rad)))); f.text(1195, 340, 'Rate α′/w against the angle α', { at: 0, size: 24 }); if (T) f.line(ph(T), { ...OLD, w: 1.5 }); f.line(ph(S), { c: ORANGE, w: 2 }); if (isFinite(S.A) && S.A > 0 && S.A < lim) f.line(range(73, i => P(S.A * cos(i * 5 * rad), S.A * sin(i * 5 * rad))), { c: K, w: 2.5, dash: 'dash' }); f.dot(P(v.a1, 0), { c: BLUE, w: 14 });
      const h = G(0, min(lim, v.a1)); f.handles = [{ name: 'a1', x: h[0], y: h[1], to: (x, y) => +max(1, min(40, (595 - y) / 195 * lim)).toFixed(1) }];
      // what a tap explains
      const m = (x, d = 3) => n(x, d), sum = S.mode === 0 ? '0' : S.mode === 1 ? tx`-C_{L\alpha}` : tx`C_D-C_{L\alpha}`;
      const table = [
        () => ({ title: 'Threshold', tex: tx`C_{crit}=-\frac{2I}{md^2}\left(${sum}\right)=${m(S.crit)}`, say: 'Below this value a small swing decays in the chosen experiment.' }),
        () => ({ title: 'Small swings', tex: tx`C_0=${m(v.C, 2)}${v.C > S.crit ? '>' : '<'}C_{crit}=${m(S.crit, 2)}`, say: v.C > S.crit ? 'The motion gains energy in each swing.' : 'The motion loses energy in each swing.' }),
        () => ({ title: 'Growth of one swing', tex: tx`\frac{A_{n+1}}{A_n}=\exp\left[\frac{\pi k}{w}\left(${sum}+\frac{md^2}{2I}C_0\right)\right]=${m(exp(S.g0 * S.wave))}`, say: 'For small angles. k compares the mass of the air with that of the capsule, here 0.0003.' }),
        () => ({ title: 'Length of a swing', tex: tx`\frac{2\pi}{w}=2\pi\sqrt{\frac{2I}{-C_{m\alpha}\rho Sd^3}}=${m(S.wave, 0)}`, say: 'In diameters. It does not depend on the speed, nor on the damping.' }),
        () => ({ title: 'Limit cycle', tex: S.A > 0 && isFinite(S.A) ? tx`A=2\alpha_0\sqrt{\frac{C_0-C_{crit}}{|C_0|}}=${m(S.A, 1)}^\circ` : tx`${S.A === 0 ? tx`C_0<C_{crit}` : tx`C=0`}`, say: 'Where the damping, averaged over one swing, equals the threshold. In this model C falls with the square of the angle.' }),
        () => ({ title: 'After 6000 diameters', tex: tx`A=${m(S.end, 1)}^\circ`, say: 'From the numerical solution of the equation of motion.' }),
        () => ({ title: 'The speed after 6000 diameters', tex: S.mode === 2 ? tx`\frac V{V_0}=e^{-kC_Ds}=${m(exp(-k * CD * LONG), 2)}` : tx`V=V_0`, say: S.mode === 2 ? 'The coefficients stay the same here. Those of a real capsule change on the way, most of all between about Mach 3 and Mach 1.' : 'In this experiment the speed is kept constant.' })];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 325) return table[max(0, min(6, Math.round((y - 70) / 40)))]();
        if (x > 1150 && y > 370 && y < 760) return { title: 'Phase plane', tex: tx`\alpha''-2g\,\alpha'+w^2\alpha=0`, say: 'Without gain or loss the point moves on a circle. A spiral outward means a growing swing. The dashed loop is the limit cycle.' };
        if (x > 120 && x < 1020 && y > 390 && y < 800) { const s = max(0, min(LONG, (x - 130) / 880 * LONG)), i = Math.round(s / LONG * (S.l.length - 1)), a = S.l[i][1]; return { title: `After ${fx(s, 0)} diameters`, tex: tx`\alpha=${m(a / rad, 1)}^\circ,\qquad C(\alpha)=C_0-|C_0|\left(\frac{\alpha}{\alpha_0}\right)^2=${m(S.C(a), 2)}`, say: S.mode === 2 ? `The speed has fallen to ${fx(100 * exp(-k * CD * s), 0)}% of its first value.` : 'The speed is kept constant.', at: G(S.l[i][0], max(-lim, min(lim, a / rad))) }; }
        if (y > 60 && y < 300 && x < 1040) return S.mode ? { title: 'The path', tex: tx`\gamma'=k\,C_{L\alpha}\,\alpha`, say: v.CL < 0 ? 'Negative lift slope: with the nose up the path turns down, and the angle of attack grows.' : 'Positive lift slope: the path follows the nose, and the angle of attack shrinks.' } : { title: 'On an axle', tex: tx`I\ddot\alpha=qSd\left[C_{m\alpha}\alpha+C\frac{\dot\alpha d}{2V}\right]`, say: 'Only the angle can change. Lift and drag are carried by the axle.' }; return null;
      };
      terms(f, 'pitching motion with linear static stability, C_D = 1.5, constant density with ρSd/(2m) = 0.0003, C falls with α². No gravity. Angles above 30° are beyond the model.');
      return `Small swings ${S.g0 > 2e-6 ? 'grow' : S.g0 < -2e-6 ? 'decay' : 'keep their size'}. ${S.A > 0 && isFinite(S.A) ? `The limit cycle has an amplitude of ${fx(S.A, 1)} degrees.` : 'There is no limit cycle.'} After 6000 diameters the capsule swings by ${fx(S.end, 1)} degrees.`;
    }
  });
})();
