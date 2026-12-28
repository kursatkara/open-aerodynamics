(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, atan, round, floor } = Math, RD = PI / 180;
  /* ---------- an airplane that is free to rise flies through a gust: Küssner, Wagner and added mass, with the lift slope a = 5 ---------- */
  const RHO = 1, A = 5, G0 = 9.81, shape = (L, e) => s => { if (s <= 0 || s >= L) return 0; const r = e * L / 2, d = min(s, L - s); return d >= r ? 1 : (1 - cos(PI * d / r)) / 2; }, kept = new Map();
  function solve(v) {
    const key = [v.W, v.V, v.w, v.c, v.L, v.e].join(); if (kept.has(key)) return kept.get(key);
    const mu = 2 * v.W / (RHO * v.c * A * G0), g = shape(2 * v.L, v.e), sharp = RHO * v.V * A * v.w / 2 / v.W, r = UN.encounter({ g, mu: 4 * mu, S: 120, ds: 0.05 }); let z = 0;
    const p = r.map((q, i) => { if (i) z += (q[2] + r[i - 1][2]) / 2 * v.w * (q[0] - r[i - 1][0]) * v.c / 2 / v.V; return { x: q[0] / 2, n: q[1] / 2 / PI * sharp, u: q[2] * v.w, z, al: atan((v.w * g(q[0]) - q[2] * v.w) / v.V) / RD }; });
    const S = { mu, g, sharp, p, top: p.reduce((a, b) => (b.n > a.n ? b : a)), low: p.reduce((a, b) => (b.n < a.n ? b : a)), K: 0.88 * mu / (5.3 + mu), G: v.w / v.V, at: x => p[max(0, min(p.length - 1, round(x / 60 * (p.length - 1))))] }; if (kept.size > 80) kept.clear(); kept.set(key, S); return S;
  }
  // the lift slope of a straight wing with the aspect ratio 8.4, after Helmbold with the factor of Prandtl and Glauert: 5 at low speed. Speed of sound at 2 km
  const SOUND = 332.5, slope = M => { const q = 8.4 * sqrt(1 - M * M); return 2 * PI * 8.4 / (2 + sqrt(4 + q * q)); };
  const LIGHT = { W: 800, V: 55, w: 10, c: 1.5, L: 25, e: 1, x: 12 }, LINER = { ...LIGHT, W: 6000, V: 235, c: 5 }, DRONE = { W: 60, V: 15, w: 4, c: 0.2, L: 25, e: 1, x: 12 };
  Play.add({
    id: 'gust-encounter', name: 'Gust encounter', theory: { solve },
    params: [num('x', 'Distance flown, chords', 12, 0, 60, 0.5), num('W', 'Wing loading W/S, N/m²', 800, 30, 7000, 10), num('V', 'Flight speed, m/s', 55, 10, 250, 1), num('c', 'Mean chord, m', 1.5, 0.1, 6, 0.1), num('w', 'Speed of the gust, m/s', 10, 1, 15, 0.5), num('L', 'Length of the gust, chords', 25, 1, 40, 1), num('e', 'Edges: 0 sharp, 1 smooth', 1, 0, 1, 0.1)],
    play: {
      about: 'Fly an airplane through a column of rising air and see how much of the gust load it escapes.', still: true, glide: ['x', 'W', 'L'],
      runs: [{ name: 'Fly through the gust', path: () => [{ set: { x: 0 }, s: 0 }, { set: { x: 60 }, s: 10 }] }, { name: 'Raise the wing loading', path: v => [{ set: { W: 200 }, s: 0 }, { set: { W: 7000 }, s: 9 }, { set: { W: v.W }, s: 0.5 }] }],
      steps: [
        { name: 'Light or heavy', ask: 'A light airplane has a wing loading of 800 N/m². We raise it to 2400 N/m² and change nothing else. What happens to the gust load?', pick: ['It becomes three times as large', 'It stays the same', 'It falls to less than half'], right: 2, from: LIGHT, set: { ...LIGHT, W: 2400 }, vs: true, then: 'It falls from 1.24 g to 0.48 g, to 39%. The same added lift now accelerates three times the mass. It does not fall to a third, because the heavier airplane gives way less.' },
        { name: 'Slow down', ask: 'The light airplane slows down from 55 to 40 m/s before the gust. What happens to the load?', pick: ['It falls in proportion to V', 'It falls in proportion to V²', 'It grows'], right: 0, from: LIGHT, set: { ...LIGHT, V: 40 }, vs: true, then: 'It falls in proportion to V, from 1.24 g to 0.90 g. The dynamic pressure falls with V², but the change of the angle grows with 1/V. Slow down in rough air, but not too much: the change of the angle is larger, and the stall is closer.' },
        { name: 'A short gust', ask: 'A gust with sharp edges is 25 chords long. We make it 1 chord long. What is left of the largest load?', pick: ['All of it', 'About 70%', 'About 10%'], right: 1, from: { ...LIGHT, e: 0, x: 4 }, set: { ...LIGHT, e: 0, L: 1, x: 1 }, vs: true, then: 'About 70%: 0.9 g against 1.3 g. The lift needs time to grow after the airfoil has entered the gust, and here the gust is over before that.' },
        { name: 'After the gust', ask: 'The airplane has left the smooth gust. In which direction is the load?', pick: ['Still up', 'Zero', 'Down'], right: 2, from: { ...LIGHT, x: 12 }, set: { ...LIGHT, x: 26 }, then: 'Down. The airplane still rises, now in calm air, so the air meets it from above. The lift stops the climb.' },
        { name: 'A drone', ask: 'A small drone flies at 15 m/s and meets a gust of 4 m/s. How does its load compare with that of an airliner in a gust of 10 m/s?', pick: ['Smaller', 'About the same', 'About twice as large'], right: 2, from: LINER, set: DRONE, vs: true, then: 'About twice as large: 1.55 g against 0.79 g, in a gust less than half as strong. The wing loading of the drone is a hundred times smaller. The gust changes its angle of attack by 15°, so it may also stall. At the speed of the airliner the lift slope is larger than the 5 used here, so its real load is somewhat larger, but still far below that of the drone.' }
      ],
      lesson: [
        { say: 'The airplane flies from the left to the right through a column of rising air. Its path is drawn with the height exaggerated.', set: { ...LIGHT, x: 0 } },
        { say: 'In the middle of the gust the load is near its largest value. The dashed line is the load of a sharp gust without any delay or motion.', set: { ...LIGHT, x: 13 } },
        { say: 'The airplane rises. This takes away part of the angle of attack that the gust gives: compare the orange and the blue line.', set: { ...LIGHT, x: 16 } },
        { say: 'Behind the gust the load is negative until the climb has stopped.', set: { ...LIGHT, x: 27 } },
        { say: 'An airliner at high speed. Its mass ratio is larger, it hardly rises within the gust, and it feels most of a load that is small.', set: { ...LINER, x: 14 } },
        { say: 'Now sharp edges. The load does not jump. It grows as the wing enters, and the airplane begins to give way at the same time.', set: { ...LIGHT, e: 0, x: 5 } }
      ]
    },
    limits: [{ when: v => v.V > 100, say: (v, f) => `The flight Mach number is about ${fx(f.out.M, 2)}. The lift slope 5 used here belongs to low speed. The compressibility of the air makes it larger, by about ${fx(100 * (f.out.gain - 1), 0)}% for a straight wing and less for a swept one, so the real load is larger than the one shown.` },
      { when: (v, f) => f.out.G > 12, say: (v, f) => `The gust alone changes the angle of attack by ${fx(f.out.G, 0)}°: the wing may stall, and linear theory is then wrong.` }],
    make(f, v) {
      const S = solve(v), Q = v.ref && solve(v.ref), q = S.at(v.x), X = x => 110 + 23.5 * x, Y0 = 250;
      // the gust and the path
      f.text(60, 40, 'Path through the gust. All distances are in chords.', { at: 0, size: 28 }).line([[60, Y0], [1540, Y0]], { c: 'line', w: 2 }); const N = max(1, round(v.L / 2.2)); range(N, i => (i + 0.5) / N * v.L).forEach(x => { const h = 92 / 15 * v.w * S.g(2 * x); if (h > 3) f.arrow([X(x), 358], [X(x), 358 - h], { c: BLUE, w: 4 }).arrow([X(x), 168], [X(x), 168 - h], { c: BLUE, w: 4 }); });
      f.line([[X(0), 70], [X(0), 366]], { c: BLUE, w: 2, dash: 'dash' }).line([[X(v.L), 70], [X(v.L), 366]], { c: BLUE, w: 2, dash: 'dash' });
      const zm = max(S.p[S.p.length - 1].z, ...S.p.map(a => a.z), 1e-6), k = 70 / zm, P = a => [X(a.x), Y0 - k * a.z]; f.line(S.p.filter((a, i) => i % 6 === 0).map(P), { c: GRAY, w: 3, dash: 'dash' }).line(S.p.filter((a, i) => a.x <= v.x && i % 4 === 0).map(P).concat([P(q)]), { c: ORANGE, w: 5 });
      const [ax, ay] = P(q), plane = [[34, 0], [26, 6], [-30, 5], [-44, 20], [-50, 20], [-46, 2], [-30, -5], [24, -5]].map(([a, b]) => [ax + a, ay - b]); f.line([...plane, plane[0]], { ...BODY, w: 3 }).line([[ax + 12, ay], [ax - 10, ay]], { c: K, w: 5 });
      const most = max(...[S, Q].filter(Boolean).flatMap(a => [a.top.n, -a.low.n])), { unit, k: kn } = f.steps(most, 80, [2, 10, 50, 400]); f.arrowKey(745, 40, 92 / 15 * 10, '10 m/s', { c: BLUE, w: 4 }).arrowKey(935, 40, 40, `load of ${unit / 2} g`, { c: ORANGE, w: 6 }); if (kn * abs(q.n) > 3) f.arrow([ax, ay], [ax, ay - kn * q.n], { c: ORANGE, w: 6 }); f.text(1540, 40, `height gained: ${fx(q.z, zm < 1 ? 2 : 1)} m of ${fx(zm, zm < 1 ? 2 : 1)} m`, { at: 1, size: 24, c: GRAY });
      // load factor
      const lim = f.reach(1, 1.1 * max(S.sharp, Q ? Q.sharp : 0)), t = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find(a => lim / a <= 3.2) || 50, yt = range(9, i => (i - 3) * t).filter(a => a <= lim && a >= -0.62 * lim), B = f.axes({ x: 130, y: 450, w: 400, h: 360, xr: [0, 60], yr: [-0.62 * lim, lim], xt: [0, 20, 40, 60], yt, dx: 0, dy: t < 1 ? 1 : 0, zero: true, xl: '', yl: '' }), L = (S, st) => f.line(S.p.filter((a, i) => i % 4 === 0).map(a => B(a.x, a.n)), st);
      f.text(155, 418, 'Added load factor Δn', { at: 0, size: 28 }); f.line(range(121, i => B(i / 2, S.sharp * S.g(i))), { c: GRAY, w: 3, dash: 'dash' }); if (Q) L(Q, OLD); L(S, { c: ORANGE, w: 5 }).dot(B(v.x, q.n), { c: ORANGE, w: 12 });
      // angle of attack
      const G1 = atan(S.G) / RD, G2 = Q ? atan(Q.G) / RD : 0, la = f.reach(2, 1.15 * max(G1, G2)), ta = [1, 2, 5, 10, 20].find(a => la / a <= 3) || 40, C = f.axes({ x: 660, y: 450, w: 260, h: 360, xr: [0, 60], yr: [-0.62 * la, la], xt: [0, 30, 60], yt: range(7, i => (i - 2) * ta).filter(a => a <= la && a >= -0.62 * la), dx: 0, dy: 0, zero: true, xl: '', yl: '' });
      f.text(685, 418, 'Δα, degrees', { at: 0, size: 28 }).line(range(121, i => C(i / 2, atan(S.G * S.g(i)) / RD)), { c: BLUE, w: 4 }).line(S.p.filter((a, i) => i % 6 === 0).map(a => C(a.x, a.al)), { c: ORANGE, w: 5 }).dot(C(v.x, q.al), { c: ORANGE, w: 10 });
      const facts = S => [['Gust ratio G', fx(S.G, 3), BLUE], ['Mass ratio μ', fx(S.mu, 1)], ['Sharp gust Δn', fx(S.sharp, 2), GRAY], ['Largest Δn', fx(S.top.n, 2), ORANGE], ['Smallest Δn', fx(S.low.n, 2)], ['Part of the sharp load', fx(S.top.n / S.sharp, 2), ORANGE], ['Pratt’s K', fx(S.K, 2)]]; rows(f, 980, 450, facts(S), v, Q && facts(Q));
      f.key(980, 770, [['gust alone', { c: BLUE, w: 4 }], ['sharp gust formula', { c: GRAY, w: 3, dash: 'dash' }]]);
      f.tip = (px, py) => {
        if (py < 380) { const x = (px - 110) / 23.5; if (x < 0 || x > 60) return null; const a = S.at(x); return { title: `After ${fx(x, 0)} chords`, tex: tx`\frac{w}{V_\infty}=\frac{${n(v.w * S.g(2 * x), 1)}}{${n(v.V, 0)}}=${n(S.G * S.g(2 * x), 3)}`, say: `The airplane rises at ${fx(a.u, 1)} m/s and has gained ${fx(a.z, 2)} m.` }; }
        if (px < 590) return { title: 'The load of a sharp gust', tex: tx`\Delta n=\frac{\rho V_\infty a\,w_g}{2\,W/S}=\frac{${n(RHO, 1)}\cdot${n(v.V, 0)}\cdot${n(A, 0)}\cdot${n(v.w, 1)}}{2\cdot${n(v.W, 0)}}=${n(S.sharp, 2)}`, say: `The computed largest value is ${fx(S.top.n, 2)}, after ${fx(S.top.x, 1)} chords.` };
        if (px < 950) return { title: 'The angle of the air', tex: tx`\Delta\alpha=\frac{w-\dot h}{V_\infty}=\frac{${n(v.w * S.g(2 * v.x), 1)}-${n(q.u, 1)}}{${n(v.V, 0)}}`, say: `This is ${fx(q.al, 1)}° at the leading edge after ${fx(v.x, 0)} chords.` };
        return { title: 'Mass ratio and alleviation', tex: tx`\mu_g=\frac{2\,W/S}{\rho\,\overline{c}\,a\,g_0}=${n(S.mu, 1)}\\ K_g=\frac{0.88\,\mu_g}{5.3+\mu_g}=${n(S.K, 2)}`, say: v.L === 25 && v.e === 1 ? 'Pratt’s formula was made for this gust, smooth and 25 chords long.' : 'Pratt’s formula was made for a smooth gust, 25 chords long. This one is different.' };
      };
      terms(f, 'linear theory, attached flow, ρ = 1.0 kg/m³, lift slope 5 per radian. The airplane rises, but does not pitch or bend.');
      f.out = { M: v.V / SOUND, gain: slope(v.V / SOUND) / slope(0), G: G1 }; return `The largest added load is ${fx(S.top.n, 2)} g, ${fx(100 * S.top.n / S.sharp, 0)}% of the load of a sharp gust.`;
    }
  });
})();
