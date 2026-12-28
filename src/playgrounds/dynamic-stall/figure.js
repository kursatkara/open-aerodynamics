(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, round, floor } = Math, RD = PI / 180, kept = new Map(), N = 720;
  /* ---------- the short form of the model of Leishman and Beddoes in unsteady.js ---------- */
  function solve(v) {
    const key = [v.m, v.a, v.k].join(); if (kept.has(key)) return kept.get(key);
    const l = UN.beddoes({ mean: v.m, amp: v.a, k: v.k, n: N }), top = (k, s) => l.reduce((a, q) => (s * q[k] > s * a[k] ? q : a)), S = { l, cn: top('cn', 1), cm: top('cm', -1), z: -UN.work(l) / PI / (v.a * RD) ** 2, vortex: l.some(q => q.tv >= 0), at: t => l[(round((t - floor(t)) * N) + N - 1) % N] };
    if (kept.size > 80) kept.clear(); kept.set(key, S); return S;
  }
  const DEEP = { m: 15, a: 10, k: 0.1, t: 0.1 }, LIGHT = { m: 15, a: 4, k: 0.1, t: 0.1 }, NONE = { m: 6, a: 5, k: 0.1, t: 0.1 }, odd = (g, a) => (a < 0 ? -g(-a) : g(a));
  Play.add({
    id: 'dynamic-stall', name: 'Dynamic stall', theory: { solve },
    params: [num('t', 'Time, periods', 0.15, 0, 2, 0.005), num('m', 'Mean angle, degrees', 15, 0, 20, 0.5), num('a', 'Amplitude, degrees', 10, 1, 10, 0.5), num('k', 'Reduced frequency k', 0.1, 0.02, 0.25, 0.005)],
    play: {
      about: 'Pitch an airfoil through its stall angle and follow the separation, the vortex, the loops and the work of the moment.', still: true, glide: ['t', 'k', 'm'],
      runs: [{ name: 'Run two periods', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 2 }, s: 14 }] }, { name: 'Raise the frequency', path: v => [{ set: { k: 0.02 }, s: 0 }, { set: { k: 0.25 }, s: 9 }, { set: { k: v.k }, s: 0.5 }] }],
      steps: [
        { name: 'Slow or fast', ask: 'The airfoil pitches between 5° and 25° at k = 0.02. We pitch five times as fast. What happens to the largest normal force?', pick: ['It falls', 'It stays the same', 'It grows by about 30%'], right: 2, wrong: { 0: 'Stall takes lift away, but it needs time. A fast motion runs ahead of it.', 1: 'That would be so if the flow followed the angle at once. The separation comes with a delay.' }, from: { ...DEEP, k: 0.02 }, set: DEEP, vs: true, then: 'It grows from 1.50 to 1.94. The separation comes later, so the lift of attached flow is kept up to a higher angle, and the vortex adds to it.' },
        { name: 'Which stalls first?', ask: 'Which falls first while the nose goes up at k = 0.1?', pick: ['The normal force', 'The moment', 'Both at the same time'], right: 1, wrong: { 0: 'The lift is still fed by the vortex above the airfoil. But the vortex has already begun to move back.', 2: 'Both come from the same vortex, but a force that moves back changes the moment before it falls itself.' }, from: { ...DEEP, t: 0.05 }, set: { ...DEEP, t: 0.1 }, then: 'The moment. The vortex and the separated flow carry their force farther back, so the nose is pushed down while the normal force still grows.' },
        { name: 'On the way back', ask: 'The airfoil passes 15° on the way down. How does the normal force compare with the steady value at 15°?', pick: ['Larger', 'The same', 'Smaller'], right: 2, wrong: { 0: 'That is so on the way up, where the stall has not begun yet.', 1: 'The angle is the same, but the flow is not. It remembers the stall.' }, from: DEEP, set: { ...DEEP, t: 0.5 }, then: 'Smaller, 0.9 instead of 1.4. The flow is still separated and attaches only slowly, from the front to the rear.' },
        { name: 'Who feeds whom?', ask: 'Amplitude 3°, k = 0.1. At a mean angle of 8° the air damps the motion. What happens at 16°?', pick: ['More damping', 'No damping', 'The air feeds the motion'], right: 2, wrong: { 0: 'At a larger mean angle the flow separates and attaches in each cycle. That turns the loop of the moment around.', 1: 'The damping passes zero on the way from 8° to 16°, and goes on.' }, from: { ...LIGHT, a: 3, m: 8 }, set: { ...LIGHT, a: 3, m: 16 }, vs: true, then: 'The air feeds the motion: the damping is about −0.4. The loop of the moment is run through clockwise. This is stall flutter.' },
        { name: 'Below stall', ask: 'Between 1° and 11° there is no stall. How large is the damping compared with πk/2 = 0.16 from linear theory?', pick: ['Close to it', 'Zero', 'Many times larger'], right: 0, wrong: { 1: 'Without stall there is still damping: the air resists the turning of the airfoil.', 2: 'A large value would need a large loop of the moment. In attached flow the loop is thin.' }, from: DEEP, set: NONE, then: 'Close to it. With attached flow the model is the linear theory, apart from a small separation at the trailing edge.' }
      ],
      lesson: [
        { say: 'The airfoil pitches about its quarter chord. The nose goes up through 15°, where it would stall in steady flow. The flow is still attached.', set: { ...DEEP, t: 0 } },
        { say: 'At 19° a vortex is on the airfoil. It moves to the rear and adds to the normal force. The moment is already falling.', set: { ...DEEP, t: 0.07 } },
        { say: 'The vortex has left. The flow is separated from the nose on.', set: { ...DEEP, t: 0.2 } },
        { say: 'On the way down the normal force is far below the steady curve, the dashed line.', set: { ...DEEP, t: 0.5 } },
        { say: 'Now a small amplitude at a mean angle just above static stall. The damping is negative: the air feeds the motion.', set: { ...LIGHT, m: 16, a: 3 } },
        { say: 'With a mean angle of 6° the flow stays attached, and the moment damps the motion. Run two periods and compare the loops.', set: { ...NONE, t: 0.2 } }
      ]
    },
    make(f, v) {
      const S = solve(v), G = v.ref && solve(v.ref), q = S.at(v.t), al = q.al * RD, c = 380, X0 = 250, Y0 = 200, P = (x, y) => [X0 + c * ((x - 0.25) * cos(al) + y * sin(al)), Y0 + c * ((x - 0.25) * sin(al) - y * cos(al))], foil = AF.naca(0, 0.4, 0.12), up = x => 0.6 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      f.text(60, 40, 'The airfoil now', { at: 0, size: 28 }).text(60, 76, 'stream', { at: 0, size: 22, c: GRAY }); range(3, i => i).forEach(i => f.arrow([60, 110 + 60 * i], [130, 110 + 60 * i], { c: GRAY, w: 3 }));
      if (q.X < 0.97 && q.al > 0) { const s = max(q.X, 0.02), h = 0.03 + 0.3 * (1 - q.X) * sin(max(al, 0)) / sin(25 * RD); f.line([...range(13, i => { const x = s + (1 - s) * i / 12; return P(x, up(x)); }), P(1.3, 0.1 * h), ...range(13, i => { const u = 1 - i / 12; return P(s + (1.3 - s) * u, up(s) + h * sqrt(u) * (1.1 - 0.35 * u)); })], { c: GRAY, w: 2, dash: 'dash' }); }
      const o = foil.outline(60).map(([x, y]) => P(x, y)); f.line([...o, o[0]], { ...BODY, w: 4 }).dot(P(0.25, 0), { c: K, w: 5 }); if (q.al > 0) f.dot(P(max(q.X, 0.01), up(max(q.X, 0.01))), { c: ORANGE, w: 9 });
      if (q.tv >= 0) { const r = 12 + 62 * sqrt(max(q.cv, 0)), z = P(0.05 + 0.95 * q.tv, up(0.05 + 0.95 * q.tv) + r / c + 0.01); f.line(range(70, i => { const a = i / 69 * 4 * PI, R = r * (0.15 + 0.85 * i / 69); return [z[0] + R * cos(a), z[1] + R * sin(a)]; }), { c: BLUE, w: 4 }); }
      f.text(480, 90, q.tv >= 0 ? 'vortex on the airfoil' : q.X > 0.9 ? 'attached' : q.X > 0.4 ? 'partly separated' : 'separated', { at: 0, size: 26, c: q.tv >= 0 ? BLUE : q.X > 0.9 ? GREEN : ORANGE });
      // the motion
      const T = f.axes({ x: 900, y: 80, w: 620, h: 230, xr: [0, 2], yr: [-10, 32], xt: [0, 0.5, 1, 1.5, 2], yt: [0, 10, 20, 30], dx: 1, dy: 0, zero: true, xl: '', yl: '' }); f.text(925, 46, 'Angle of attack, degrees, over the time in periods', { at: 0, size: 26 }).line([T(0, 15), T(2, 15)], { c: GRAY, w: 2, dash: 'dash' }).line(range(161, i => T(i / 80, v.m + v.a * sin(PI * i / 40))), { c: K, w: 4 }).dot(T(v.t, q.al), { c: ORANGE, w: 11 });
      // loops
      const st = range(81, i => -10 + i / 2), closed = (A, l, k) => [...l, l[0]].filter((a, i) => i % 2 === 0).map(a => A(a.al, a[k])), A = f.axes({ x: 120, y: 450, w: 370, h: 370, xr: [-10, 30], yr: [-1.1, 2.4], xt: [0, 10, 20, 30], yt: [-1, 0, 1, 2], dx: 0, dy: 0, zero: true, xl: '', yl: '' }), B = f.axes({ x: 610, y: 450, w: 370, h: 370, xr: [-10, 30], yr: [-0.45, 0.1], xt: [0, 10, 20, 30], yt: [-0.4, -0.3, -0.2, -0.1, 0, 0.1], dx: 0, dy: 1, zero: true, xl: '', yl: '' });
      f.text(145, 414, 'Normal force over α', { at: 0, size: 28 }).text(635, 414, 'Moment about c/4 over α', { at: 0, size: 28 }).line(st.map(a => A(a, odd(UN.steady, a))), { c: GRAY, w: 3, dash: 'dash' }).line(st.map(a => B(a, odd(UN.steadyM, a))), { c: GRAY, w: 3, dash: 'dash' }); if (G) f.line(closed(A, G.l, 'cn'), OLD).line(closed(B, G.l, 'cm'), OLD);
      f.line(closed(A, S.l, 'cn'), { c: ORANGE, w: 5 }).line(closed(B, S.l, 'cm'), { c: ORANGE, w: 5 }).heads(closed(A, S.l, 'cn')).heads(closed(B, S.l, 'cm')).dot(A(q.al, q.cn), { c: ORANGE, w: 12 }).dot(B(q.al, q.cm), { c: ORANGE, w: 12 });
      const facts = (S, v) => [['Largest normal force', fx(S.cn.cn, 2), ORANGE], ['at the angle', fx(S.cn.al, 1) + '°'], ['Smallest moment', fx(S.cm.cm, 3), ORANGE], ['Damping ζ', fx(S.z, 2), S.z < 0 ? RED : BLUE], ['πk/2, attached flow', fx(PI * v.k / 2, 2)], ['X now', fx(S.at(v.t).X, 2)]]; rows(f, 1080, 460, facts(S, v), v, G && facts(G, v.ref));
      f.key(1080, 740, [['steady flow', { c: GRAY, w: 3, dash: 'dash' }], ['pitching', { c: ORANGE, w: 5 }]]).text(1080, 816, 'Moment loop, clockwise: the air feeds the motion.', { at: 0, size: 22 }).text(1080, 846, `Counterclockwise: it damps. Here: ${S.z < 0 ? 'fed' : 'damped'}, in sum.`, { at: 0, size: 22, c: S.z < 0 ? RED : BLUE });
      f.tip = (px, py) => {
        if (py < 380 && px < 860) return { title: 'Normal force at this moment', tex: tx`c_n=2\pi\alpha_E\Bigl(\frac{1+\sqrt X}2\Bigr)^2+c_{n,a}+c_v\\ c_n=${n(q.cn - q.cv, 2)}+${n(q.cv, 2)}=${n(q.cn, 2)}`.replace(/\\Bigl|\\Bigr/g, m => (m === '\\Bigl' ? '\\left' : '\\right')), say: `α = ${fx(q.al, 1)}°, separation at X = ${fx(q.X, 2)}. ${q.tv >= 0 ? 'The last part is the vortex.' : 'There is no vortex on the airfoil.'}` };
        if (py < 380) { const t = (px - 900) / 310; return t < 0 || t > 2 ? null : { title: `After ${fx(t, 2)} periods`, tex: tx`\alpha=${n(v.m, 1)}^{\circ}+${n(v.a, 1)}^{\circ}\sin\omega t=${n(v.m + v.a * sin(2 * PI * t), 1)}^{\circ}`, say: 'The dashed line is the angle of static stall, about 15°.' }; }
        if (px < 540) return { title: 'Steady flow at this angle', tex: tx`c_l=2\pi\sin\alpha\left(\frac{1+\sqrt{X_0}}2\right)^2=${n(odd(UN.steady, q.al), 2)}`, say: `The pitching airfoil has ${fx(q.cn, 2)} at this moment.` };
        if (px < 1030) return { title: 'Work of the moment in one cycle', tex: tx`\oint c_m\,d\alpha=${n(-S.z * PI * (v.a * RD) ** 2, 4)}`, say: S.z < 0 ? 'Positive: the air feeds the motion.' : 'Negative: the air damps the motion.' };
        return { title: 'Damping', tex: tx`\zeta=-\frac1{\pi\alpha_1^2}\oint c_m\,d\alpha=${n(S.z, 2)}`, say: S.vortex ? 'A vortex forms in every cycle.' : 'No vortex forms: the delayed normal force stays below its critical value.' };
      };
      f.save('cycle', 'Forces during one cycle', ['t_over_T', 'alpha_deg', 'cn', 'cm', 'separation_x_over_c'], () => S.l.filter((q, i) => (i + 1) % 4 === 0).map(q => [q.p / 2 / PI, q.al, q.cn, q.cm, q.X]), 'T = period. cn = normal force, cm = moment about the quarter chord');
      terms(f, 'Leishman and Beddoes, short form for low speed with constants of a NACA 0012 at Mach 0.3, axis at the quarter chord. The drawing of the separated flow is a sketch.');
      return `The normal force reaches ${fx(S.cn.cn, 2)} at ${fx(S.cn.al, 1)}°. ${S.z < 0 ? 'The air feeds the motion: a small vibration would grow.' : 'The air damps the motion.'}`;
    }
  });
})();
