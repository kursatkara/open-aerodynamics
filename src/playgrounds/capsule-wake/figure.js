(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { rad } = CW, { sin, cos, sqrt, abs, min, max, PI, round, asin } = Math;
  /* ---------- a capsule on an axle and its wake ----------
     The moment of the back answers with a delay, and the bubble may push by itself. Lengths in diameters, time in d/V. */
  const Cma = -0.1, as = 7 * rad, T = 40, PER = 120;
  const R = 1.05, e = asin(0.48 / R), shape = [...range(25, i => { const q = e * (i - 12) / 12; return [R * (1 - cos(q)), R * sin(q)]; }), [0.17, 0.5], [0.72, 0.24], [0.72, -0.24], [0.17, -0.5]], made = {};
  function flight(v) {
    const id = [v.tau, v.P, v.Cf, v.push, v.Sb, v.St, v.a0].join('|'); if (made[id]) return made[id]; const old = Object.keys(made); if (old.length > 8) delete made[old[0]];
    const p = { St: v.St / 1000, Cma, Cf: v.Cf, P: v.P / 1000, as, tau: v.tau, push: v.push / 1e4, Sb: v.Sb / 1000, a0: v.a0 * rad }, l = CW.fly(p, T / p.St, T * PER), last = l.slice(-PER - 1), size = max(...last.map(q => abs(q[1]))), ph = 360 * p.St * p.tau;
    const W = CW.area(last.map(q => [q[1], q[3]])), B = CW.balance(1e-4, p), small = B.C, here = CW.balance(max(1e-4, size), p).C, A = CW.limit(p);
    return (made[id] = { p, l, last, size, ph, W, small, here, A, most: max(...l.map(q => abs(q[1]))) });
  }
  const at = (S, s) => { const h = 1 / S.p.St / PER, i = max(0, min(S.l.length - 1, round(s / h))); return S.l[i][1]; };
  const base = { tau: 8, P: 3, Cf: -0.2, push: 0, Sb: 16, St: 10, a0: 3 };
  Play.add({
    id: 'capsule-wake', name: 'Capsule wake', theory: { flight },
    params: [num('tau', 'Delay of the wake Vτ/d', 8, 0, 25, 0.5), num('P', 'Peak moment of the back, thousandths', 3, 0, 8, 0.1), num('Cf', 'Damping coefficient of the front', -0.2, -0.8, 0, 0.02), num('push', 'Push of the pulsation, 10⁻⁴', 0, 0, 10, 0.5), num('Sb', 'Pulsation, 1000 St', 16, 2, 50, 0.5), num('St', 'Swing, 1000 St', 10, 3, 25, 0.5), num('a0', 'Angle at the start, degrees', 3, 0, 20, 0.5)],
    play: {
      still: true,
      about: 'Choose how late the wake answers, how strong its moment is, and whether its bubble pushes by itself. Drag the first point of the curve to start with another angle.',
      runs: [{ name: 'More delay', path: v => [{ set: { tau: 0 }, s: 1 }, { set: { tau: 25 }, s: 8 }, { set: { tau: v.tau }, s: 1.2 }] }, { name: 'A faster pulsation', path: v => [{ set: { push: 3, P: 0, a0: 0, Sb: 5 }, s: 1 }, { set: { Sb: 20 }, s: 8 }, { set: { push: v.push, P: v.P, a0: v.a0, Sb: v.Sb }, s: 1.2 }] }],
      steps: [
        { name: 'The wake comes late', ask: 'The front damps the swing. The moment of the back turns the capsule toward zero, too. We let it come 8 diameters later. What happens to a swing of 3°?', pick: ['It decays a little more slowly', 'It grows', 'It does not change'], right: 1, wrong: { 0: 'That is so for a weaker moment or a shorter delay. Compare the two damping coefficients in the table.', 2: 'The static stability is the same, so the frequency hardly changes. But the late moment does work in each swing.' }, from: { ...base, tau: 0 }, set: { ...base }, vs: true, then: 'It grows. The late moment gives a small swing a coefficient of +0.62, and the front takes out only 0.20.' },
        { name: 'A large start', ask: 'A start at 3° ends in a steady swing. Now we start at 18°. Where does it end?', pick: ['At a larger swing', 'At the same swing', 'At rest'], right: 1, wrong: { 0: 'A larger swing also loses more at the front. It has to shrink until both parts are equal.', 2: 'Close to rest the back feeds more than the front takes. So the capsule cannot stay there.' }, from: { ...base }, set: { ...base, a0: 18 }, vs: true, then: 'At the same swing of nearly 13°. Beyond the peak of its moment the back drives less and less, and a large swing decays.' },
        { name: 'Only a push', ask: 'The moment of the back is left out, but the bubble of a capsule that trims at an angle of attack pushes with exactly the frequency of the swing. The capsule starts at rest. What happens?', pick: ['The swing grows without end', 'The swing grows and then stays at a few degrees', 'Nothing'], right: 1, wrong: { 0: 'That needs a capsule without any damping. Here the front takes out more as the swing grows.', 2: 'A small push in the right rhythm adds up, as on a playground swing.' }, from: { ...base, P: 0, a0: 0, push: 0, Sb: 10 }, set: { ...base, P: 0, a0: 0, push: 3, Sb: 10 }, vs: true, then: 'It grows by nearly equal steps and stays at about 2.7°. There the damping takes out what the push puts in.' },
        { name: 'Another rhythm', ask: 'The pulsation now has 1.6 times the frequency of the swing. How large does the pushed swing become?', pick: ['About as large as before', 'Much smaller', 'Larger, because it pushes more often'], right: 1, wrong: { 0: 'That is so only very close to the frequency of the swing. The capsule is a sharp filter.', 2: 'More pushes help only if they come in time. These also act against the motion.' }, from: { ...base, P: 0, a0: 0, push: 3, Sb: 10 }, set: { ...base, P: 0, a0: 0, push: 3, Sb: 16 }, vs: true, then: 'Much smaller, about a tenth of a degree. The push gets out of step with the swing and works against it half of the time.' },
        { name: 'Mass farther out', ask: 'We move the mass of the capsule outward. It now swings half as fast, with the same wake. What becomes of the steady swing?', pick: ['It is half as large', 'It is nearly as large as before', 'It disappears'], right: 1, wrong: { 0: 'The growth in each swing halves. But the steady swing is where gain and loss are equal, and both change alike.', 2: 'The delay is still there. As a part of one swing it is shorter, but one swing also lasts longer.' }, from: { ...base }, set: { ...base, St: 5 }, vs: true, then: 'It is nearly as large, about 13°. It takes more swings to get there. For a short delay the damping coefficient of the back does not depend on the frequency.' }
      ],
      lesson: [
        { say: 'The capsule turns on an axle in a stream from the left. Below you see its angle over 40 swings. The front damps it, and the back answers at once.', set: { ...base, tau: 0 } },
        { say: 'Now the wake is late. The blue line is the axis of the capsule one delay earlier, and the back still feels that angle. The swing begins to grow.', set: { ...base, tau: 8 } },
        { say: 'On the right is the loop of the last swing. A clockwise loop feeds the swing. Here the loop has parts of both kinds that cancel.', set: { ...base, tau: 8 } },
        { say: 'Take more energy out at the front. The steady swing becomes smaller.', set: { ...base, Cf: -0.4 } },
        { say: 'Switch the delay off and let the bubble push in the rhythm of the swing. The capsule starts from rest.', set: { ...base, tau: 0, Cf: -0.2, push: 3, Sb: 10, a0: 0 } },
        { say: 'Move the pulsation away from the swing. Hardly anything is left. A push needs the right frequency, a late moment does not.', from: { ...base, tau: 0, push: 3, Sb: 10, a0: 0 }, set: { ...base, tau: 0, push: 3, Sb: 16, a0: 0 }, vs: true }
      ],
      challenge: {
        ask: 'A capsule is released at 15° or more in a wind tunnel. Its swing becomes much smaller, and the report calls it stable. Build a capsule for which this report is wrong: small swings of it grow. The moment of the back, the frequency and the bubble stay as they are.',
        given: ['P', 'St', 'push', 'Sb'], from: { ...base, a0: 3 },
        goals: (v, f) => [{ say: 'The start is at least 15°', is: `${fx(v.a0, 1)}°`, ok: v.a0 >= 15 }, { say: 'Small swings grow: front and back add up to more than 0.05', is: fx(f.out.net, 2), ok: f.out.net > 0.05 }, { say: 'After 40 swings less than a third of the start is left', is: `${fx(100 * f.out.size / max(0.1, v.a0), 0)}%`, ok: v.a0 > 0 && f.out.size < v.a0 / 3 }],
        hint: 'The steady swing has to be small, but not zero. It becomes smaller as the front comes close to the value of the back for small swings.',
        solution: [{ Cf: -0.52, a0: 18 }],
        then: 'The back drives small swings most, and the front damps all swings alike. If the two nearly balance at small angles, a large swing loses energy and shrinks to a small limit cycle. A test with one large start shows the loss and not the growth. A second release near 1° or 2° would have shown it.'
      }
    },
    limits: [
      { when: (v, f) => f.out.most > 25, say: (v, f) => `The swing reaches ${fx(f.out.most, 0)} degrees. The curve for the back is meant for angles up to about 25 degrees.` },
      { when: v => v.P > 0 && 360 * v.St / 1000 * v.tau > 90, say: 'The delay is longer than a quarter of a swing. One fixed delay is then a poor picture of a wake, whose memory fades. Do not use this result for a real capsule.' }
    ],
    make(f, v) {
      const S = flight(v), Q = v.ref && flight(v.ref), deg = x => x / rad; f.out = { most: deg(S.most), size: deg(S.size), net: v.Cf + S.small };
      // the capsule at four moments of the last swing, and its axis one delay earlier. The bubble is a sketch after the outlines in Ohmichi and others (2019): it starts at
      // the shoulders, follows the stream for about two diameters, and closes a little on the side away from the tail
      f.text(40, 34, 'Stream from the left. Blue: the axis of the capsule one delay earlier', { at: 0, size: 26 });
      const L = 1 / S.p.St, big = 92; range(4, i => {
        const s = S.l[S.l.length - 1][0] - (1 - i / 4) * L, a = at(S, s), w = at(S, max(0, s - S.p.tau)), O = [84 + 246 * i, 178], put = q => ([x, z]) => { const u = x - 0.3; return [O[0] + big * (u * cos(q) + z * sin(q)), O[1] - big * (z * cos(q) - u * sin(q))]; };
        const end = [O[0] + big * 1.68 * (1 + 0.1 * min(1, v.push / 3) * sin(2 * PI * S.p.Sb * s)), O[1] - big * 0.4 * sin(w)], side = k => { const A = put(a)([0.17, 0.5 * k]), B = [A[0] + big * 0.75, A[1] - big * 0.26 * k], C = [end[0], end[1] - big * 0.5 * k]; return range(21, m => { const t = m / 20, r = 1 - t; return [0, 1].map(c => r ** 3 * A[c] + 3 * r * r * t * B[c] + 3 * r * t * t * C[c] + t ** 3 * end[c]); }); };
        f.line([...side(1), ...side(-1).reverse()], { c: GRAY, w: 2.5, dash: 'dash' }).line(shape.map(put(a)), BODY).line([put(w)([-0.5, 0]), put(w)([1.6, 0])], { c: BLUE, w: 3 }).line([put(a)([-0.5, 0]), put(a)([1.6, 0])], { c: ORANGE, w: 3 }).dot(O, { c: K, w: 9 }); f.text(O[0] + 30, 316, `${fx(i / 4, 2)} swing`, { size: 21, c: GRAY });
      });
      // angle over the number of swings
      const top = max(S.most, Q ? Q.most : 0) / rad, lim = [2, 4, 10, 20, 30, 60, 90].find(q => q >= top * 1.05) || 90, G = f.axes({ x: 130, y: 400, w: 880, h: 390, xr: [0, T], yr: [-lim, lim], xt: range(5, i => 10 * i), yt: [-lim, -lim / 2, 0, lim / 2, lim], dx: 0, dy: 0, xl: '', yl: '', zero: true }), curve = (X, o) => f.within(G, X.l.filter((q, i) => i % 3 === 0).map(q => [q[0] * X.p.St, deg(q[1])]), -lim, lim, o, () => 'beyond the model');
      f.text(150, 368, 'Angle from trim, degrees', { at: 0, size: 26 }).text(1010, 368, 'against the number of swings', { at: 1, size: 24 }); if (Q) curve(Q, { ...OLD, w: 2 }); curve(S, { c: ORANGE, w: 3 }); const LA = deg(S.A); if (LA > 0 && LA < lim) [LA, -LA].forEach(y => f.line([G(0, y), G(T, y)], { c: K, w: 2.5, dash: 'dash' }));
      // table
      const facts = X => [['Delay in the swing', `${fx(X.ph, 0)}°`, BLUE], ['Back, small swings', fx(X.small, 2), RED], ['Back, at the last swing', fx(X.here, 2), RED], ['Front', fx(X.p.Cf, 2)], ['Swing without push', X.A === 0 ? 'decays' : isFinite(X.A) ? `stays at ${fx(deg(X.A), 1)}°` : 'grows on', K], ['Pushed at resonance', X.p.push && X.p.Cf < 0 ? `${fx(deg(X.p.push / (PI * X.p.St * -X.p.Cf)), 1)}°` : 'none'], ['After 40 swings', `${fx(deg(X.size), 2)}°`, ORANGE]]; rows(f, 1110, 70, facts(S), v, Q && facts(Q));
      // the loop of the last swing: moment without its static part
      const mom = X => X.last.map(q => [deg(q[1]), 1000 * (q[3] - Cma * q[1])]), M = mom(S), MQ = Q ? mom(Q) : [], my = max(0.5, ...M.map(q => abs(q[1])), ...MQ.map(q => abs(q[1]))), yl = [1, 2, 5, 10, 20, 50].find(q => q >= my * 1.05) || 50, xl = [1, 2, 5, 10, 20, 30, 60, 90].find(q => q >= 1.05 * max(deg(S.size), Q ? deg(Q.size) : 0)) || 90;
      const P = f.axes({ x: 1170, y: 400, w: 370, h: 360, xr: [-xl, xl], yr: [-yl, yl], xt: [-xl, 0, xl], yt: [-yl, 0, yl], dx: 0, dy: 0, xl: '', yl: '', zero: true }), cutAt = (l, a) => l.map(([x, y]) => P(max(-xl, min(xl, x)), max(-yl, min(yl, y)))); f.text(1190, 368, 'Moment without static part, 10⁻³', { at: 0, size: 24 }); if (Q) f.line(cutAt(MQ), { ...OLD, w: 2 }); const loop = cutAt(M), fed = S.W > 0; f.line(loop, { c: fed ? RED : BLUE, w: 3 }); if (S.size > 0.02 * xl * rad) f.heads(loop, { c: fed ? RED : BLUE, w: 3 }, [0.2, 0.7]); f.text(1355, 816, 'angle from trim, degrees', { size: 22 });
      const h = G(0, min(lim, v.a0)); f.handles = [{ name: 'a0', x: h[0], y: h[1], to: (x, y) => +max(0, min(20, (595 - y) / 195 * lim)).toFixed(1) }]; f.dot(h, { c: BLUE, w: 14 });
      // what a tap explains
      const m = (x, d = 3) => n(x, d), table = [
        () => ({ title: 'Delay as a part of one swing', tex: tx`\omega\tau=360^\circ\,St_s\,\frac{V\tau}{d}=${m(S.ph, 0)}^\circ`, say: 'One swing is 360°. A weak late moment drives most at 90°.' }),
        () => ({ title: 'Small swings', tex: tx`C_a(0)\approx2\,\frac{V\tau}{d}\,\frac{P}{\alpha_*}\,\sqrt e\;\frac{\sin\omega\tau}{\omega\tau},\qquad C_a(0)=${m(S.small, 2)}`, say: 'The damping coefficient that the late moment of the back gives to a very small swing. Positive values feed the motion. The number also counts the change of the frequency.' }),
        () => ({ title: 'At this amplitude', tex: tx`C_a(${m(deg(S.size), 1)}^\circ)=${m(S.here, 2)}`, say: 'Beyond the peak of its moment, at 7°, the back drives less and less.' }),
        () => ({ title: 'The front', tex: tx`C_f=${m(v.Cf, 2)}`, say: 'The pressure on the heat shield follows the motion at once. Its damping is taken as a constant.' }),
        () => ({ title: 'Steady swing', tex: S.A > 0 && isFinite(S.A) ? tx`C_f+C_a(A)=0,\qquad A=${m(deg(S.A), 1)}^\circ` : tx`C_f+C_a(0)=${m(v.Cf + S.small, 2)}`, say: S.A > 0 && isFinite(S.A) ? 'Here the back feeds in as much as the front takes out. The push is not included.' : S.A === 0 ? 'The sum is not positive, so small swings decay without a push.' : 'The sum stays positive at all amplitudes.' }),
        () => ({ title: 'Pushed at resonance', tex: v.push && v.Cf < 0 ? tx`A_\infty=\frac{c}{\pi St_s|C_f|}=${m(deg(S.p.push / (PI * S.p.St * -v.Cf)), 1)}^\circ` : tx`c=${m(S.p.push, 4)}`, say: v.push && v.Cf >= 0 ? 'Without damping a push at resonance has no limit.' : 'The amplitude if the pulsation had exactly the frequency of the swing and the back gave no late moment. For a capsule that trims at an angle of attack.' }),
        () => ({ title: 'After 40 swings', tex: tx`A=${m(deg(S.size), 2)}^\circ`, say: 'The largest angle in the last swing, from the numerical solution of the equation with its delay.' })];
      f.tip = (x, y) => {
        if (x > 1095 && y > 48 && y < 325) return table[max(0, min(6, round((y - 70) / 40)))]();
        if (x > 1150 && y > 380 && y < 790) return { title: 'Work of one swing', tex: tx`\oint C_m\,d\alpha=${m(1e3 * S.W, 3)}\times10^{-3}`, say: abs(S.W) < 1e-6 ? 'Nearly zero: the swing keeps its size.' : S.W > 0 ? 'Positive: on the whole the loop feeds the swing.' : 'Negative: on the whole the loop takes energy out of the swing.' };
        if (x > 120 && x < 1020 && y > 390 && y < 800) { const s = max(0, min(T, (x - 130) / 880 * T)), a = at(S, s * L); return { title: `After ${fx(s, 1)} swings`, tex: tx`\alpha=${m(deg(a), 2)}^\circ,\qquad\alpha(t-\tau)=${m(deg(at(S, max(0, s * L - v.tau))), 2)}^\circ`, say: 'The front feels the first angle, the back the second.', at: G(s, max(-lim, min(lim, deg(a)))) }; }
        if (y > 50 && y < 330 && x < 1040) return { title: 'The moment of the back', tex: tx`C_{m,a}=-P\,\frac{\alpha_\tau}{\alpha_*}\,e^{\frac12(1-\alpha_\tau^2/\alpha_*^2)},\qquad\alpha_\tau=\alpha(t-\tau)`, say: 'The orange line is the axis of the capsule, the blue one its axis one delay earlier. The back still feels that angle. The gray bubble is a sketch and not computed.' }; return null;
      };
      f.save('motion', 'Motion over 40 swings', ['swings', 'time_V_over_d', 'alpha_deg', 'alpha_late_deg', 'moment_Cm'], () => S.l.filter((q, i) => i % 4 === 0).map(q => [q[0] * S.p.St, q[0], deg(q[1]), deg(at(S, max(0, q[0] - v.tau))), q[3]]), 'time in d/V, moment_Cm is the whole moment coefficient');
      f.save('loop', 'Loop of the last swing', ['alpha_deg', 'moment_without_static_part'], () => S.last.map(q => [deg(q[1]), q[3] - Cma * q[1]]), 'the static part is -0.1 times the angle in radians');
      terms(f, 'capsule on an axle at constant speed, with a static moment slope of −0.1 per radian. Moment of the back: one peak at 7°, one fixed delay. Pulsation: a sine, for trim at an angle.');
      const end = deg(S.size); return `${S.small + v.Cf > 0.002 ? 'Small swings grow.' : S.small + v.Cf < -0.002 ? 'Small swings decay.' : 'Small swings keep their size.'} After 40 swings the capsule turns by ${fx(end, 2)} degrees. ${v.push ? 'The bubble pushes by itself.' : LA > 0 && isFinite(LA) ? `The steady swing is ${fx(LA, 1)} degrees.` : ''}`.trim();
    }
  });
})();
