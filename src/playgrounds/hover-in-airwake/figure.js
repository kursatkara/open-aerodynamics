(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI } = Math, S = SHIP, KN = 0.5144, H = 6.1, dt = 0.02, LAG = 10, END = 36;
  const WIND = { 'from ahead': 'a0', 'from ahead, turbulent': 't0', '15° starboard': 'a15', '30° starboard': 'a30', '45° starboard': 'a45' }, PLACE = { 'above the deck': 0, 'port, beside the deck': -2 }, KEYS = ['wind', 'y', 'U', 'm', 'wc', 's'];
  /* ---------- height of a hovering helicopter: gusts averaged over the rotor from our simulations, a pilot who sees height and climb rate 0.2 s late ---------- */
  const kept = new Map(), rms = l => { const m = l.reduce((a, b) => a + b, 0) / l.length; return sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); };
  function solve(v) {
    const key = KEYS.map(k => v[k]).join(); if (kept.has(key)) return kept.get(key); const c = WIND[v.wind], y = PLACE[v.y], U = v.U * KN, o = { ...S.HELO, m: 1000 * v.m }, k = S.gain(o) / o.m, l = Array.from(S.series(c, y)), R = S.C[c].rotor[y], mean = l.reduce((a, b) => a + b, 0) / l.length;
    const w = t => { const q = t * U / H / S.DT, i = Math.floor(q), a = l[i % l.length], b = l[(i + 1) % l.length]; return a + (q - i) * (b - a); }, N = Math.round(END / dt), P = [], u = v.wc; let h = 0, d = 0; const late = Array(LAG).fill([0, 0]);
    for (let i = 0; i <= N; i++) { const t = i * dt, g = (w(t) - mean) * U; late.push([h, d]); const [a, b] = late.shift(), p = -(u * u * a + 1.4 * u * b), acc = k * (g - d) + p; if (i % 5 === 0) P.push([t, 100 * k * w(t) * U / o.g, h, 100 * p / o.g]); d += acc * dt; h += d * dt; }
    const deck = S.deckMotion(max(v.s, 0.0001), 9, END * 10 + 1, 0.1), q = { P, deck, mean: 100 * k * R.T[0] * U / o.g, gust: rms(P.map(p => p[1])), h: rms(P.map(p => p[2])), far: max(...P.map(p => abs(p[2]))), work: rms(P.map(p => p[3])), power: S.power(R.V[0] * U, R.T[0] * U, o) / 1000, out: S.power(U, 0, o) / 1000, up: max(...deck.map(p => p[2])) };
    if (kept.size > 60) kept.clear(); kept.set(key, q); return q;
  }
  const ONE = { wind: 'from ahead', y: 'above the deck', U: 30, m: 9.5, wc: 1, s: 0.5 };
  Play.add({
    id: 'hover-in-airwake', name: 'Hover in the airwake', theory: { solve },
    params: [{ name: 'wind', label: 'Wind', v: 'from ahead', of: Object.keys(WIND) }, { name: 'y', label: 'Place', v: 'above the deck', of: Object.keys(PLACE) }, num('U', 'Wind over the deck, knots', 30, 10, 45, 1), num('m', 'Mass, t', 9.5, 6, 12, 0.5), num('wc', 'Bandwidth of the pilot, rad/s', 1, 0.3, 2, 0.1), num('s', 'Heave of the deck, m rms', 0.5, 0, 1.5, 0.1)],
    play: {
      about: 'Hold a helicopter behind the hangar in the gusts of our simulations and see how hard the pilot works.', still: true, glide: ['U', 'wc', 's'],
      runs: [{ name: 'More wind', path: v => [{ set: { U: 10 }, s: 0 }, { set: { U: 45 }, s: 8 }, { set: { U: v.U }, s: 0.5 }] }, { name: 'Tighter control', path: v => [{ set: { wc: 0.3 }, s: 0 }, { set: { wc: 2 }, s: 6 }, { set: { wc: v.wc }, s: 0.5 }] }],
      steps: [
        { name: 'Wind from the side', ask: 'The wind turns from ahead to 30° starboard, with the same speed. What happens to the mean thrust at fixed controls?', pick: ['It falls even more', 'It rises above the weight', 'Nothing'], right: 1, from: ONE, set: { ...ONE, wind: '30° starboard' }, vs: true, then: 'It rises above the weight, by about 11% instead of a loss of 10%. The hull stands across the wind, and the air climbs over it. The fluctuation is almost three times as large.' },
        { name: 'A turbulent wind', ask: 'The wind from ahead now brings gusts of its own, 10% of its speed at the inlet. The fluctuations at a point above the deck hardly change. And the thrust?', pick: ['It hardly changes, too', 'It fluctuates more than twice as much'], right: 1, from: ONE, set: { ...ONE, wind: 'from ahead, turbulent' }, vs: true, then: 'It fluctuates more than twice as much, 2.2% instead of 1.0% of the weight. The eddies of the wind are larger than the rotor, so they are not averaged away.' },
        { name: 'Beside the deck', ask: 'In the turbulent wind the helicopter waits on the port side, away from the wake of the hangar. Is it calmer there?', pick: ['Yes, it is outside the wake', 'No, the thrust fluctuates more'], right: 1, from: { ...ONE, wind: 'from ahead, turbulent' }, set: { ...ONE, wind: 'from ahead, turbulent', y: 'port, beside the deck' }, vs: true, then: 'No. The thrust fluctuates by 4.0% instead of 2.2%. The large gusts of the wind reach this place undisturbed. In a steady wind the answer would be yes.' },
        { name: 'A tighter control', ask: 'With wind from 30° the pilot doubles the bandwidth to hold the height better. What does it cost?', pick: ['Nothing', 'About twice the corrections', 'Ten times the corrections'], right: 1, from: { ...ONE, wind: '30° starboard' }, set: { ...ONE, wind: '30° starboard', wc: 2 }, vs: true, then: 'About twice the corrections, 3.4% instead of 1.6% of the weight. The height deviates by 4 cm instead of 7 cm rms. For a landing a few centimeters are not worth this work.' },
        { name: 'A lighter helicopter', ask: 'We take a helicopter of 6 t with the same rotor. How large is the change of thrust, in percent of its weight?', pick: ['Smaller', 'The same', 'Larger'], right: 2, from: ONE, set: { ...ONE, m: 6 }, vs: true, then: 'Larger, 16% instead of 10%. The rotor and the wind are the same, so the force is the same, but the weight is smaller. A rotor with a low disk loading feels gusts more.' }
      ],
      lesson: [
        { say: 'Wind from ahead with 15 knots. The air behind the hangar sinks, and the rotor loses about 5% of its thrust.', set: { ...ONE, U: 15 } },
        { say: 'At 40 knots the loss is about 13%. The mean and the fluctuations grow with the wind speed.', set: { ...ONE, U: 40 } },
        { say: 'With wind from starboard the mean change is upward, and the signal is restless. The green curve shows how the pilot answers.', set: { ...ONE, wind: '30° starboard' } },
        { say: 'A slow pilot lets the helicopter drift by half a meter, with small corrections.', set: { ...ONE, wind: '30° starboard', wc: 0.3 } },
        { say: 'In a rough sea the deck moves much more than the helicopter. It rises with up to 2 m/s here, and the pilot waits for a quiet moment.', set: { ...ONE, s: 1.5 } }
      ]
    },
    make(f, v) {
      const q = solve(v), Q = v.ref && solve(v.ref), T = [0, 6, 12, 18, 24, 30, 36], top = f.reach(1, max(12, ...q.P.map(p => 1.15 * abs(p[1])))), hi = f.reach(1, max(0.6, 1.1 * q.far, ...q.deck.map(p => 1.1 * abs(p[1])))), cm = f.reach(1, max(3, ...q.P.map(p => 1.15 * abs(p[3])))), tick = m => { const s = Play.kit.nice(m / 2); return range(5, i => (i - 2) * s).filter(a => abs(a) <= m); };
      const ax = (x, y, m) => f.axes({ x, y, w: 640, h: 220, xr: [0, END], yr: [-m, m], xt: T, yt: tick(m), dx: 0, dy: m < 1 ? 2 : m < 5 ? 1 : 0, xl: '', yl: '' }), A = ax(120, 70, top), B = ax(120, 400, hi), C = ax(900, 70, cm), zero = P => f.line([P(0, 0), P(END, 0)], { c: GRAY, w: 2, dash: 'dash' }), clip = (x, m) => max(-m, min(m, x)); [A, B, C].forEach(zero);
      f.text(120, 28, 'Thrust at fixed controls, % of the weight', { at: 0, size: 26 }).text(120, 358, 'Height, m: helicopter and deck', { at: 0, size: 26 }).text(900, 28, 'Correction by the pilot, % of the weight', { at: 0, size: 26 }).text(440, 672, 'time, s', { size: 24 }).text(1220, 342, 'time, s', { size: 24 });
      if (Q) f.line(Q.P.map(p => A(p[0], clip(p[1], top))), OLD).line(Q.P.map(p => B(p[0], clip(p[2], hi))), OLD).line(Q.P.map(p => C(p[0], clip(p[3], cm))), OLD);
      f.line(q.P.map(p => A(p[0], clip(p[1], top))), { c: BLUE, w: 3.5 }); if (v.s > 0) f.line(q.deck.filter((_, i) => i % 2 === 0).map(p => B(p[0], clip(p[1], hi))), { c: K, w: 3 }); f.line(q.P.map(p => B(p[0], clip(p[2], hi))), { c: ORANGE, w: 4.5 }).line(q.P.map(p => C(p[0], clip(p[3], cm))), { c: GREEN, w: 3.5 });
      f.text(760, 358, 'deck', { at: 2, size: 24 }).text(690, 358, 'helicopter', { at: 2, size: 24, c: ORANGE });
      const facts = q => [['Mean change of thrust', fx(q.mean, 1) + '%', BLUE], ['Fluctuation of the thrust, rms', fx(q.gust, 1) + '%', BLUE], ['Height, rms', fx(q.h, 2) + ' m', ORANGE], ['Correction by the pilot, rms', fx(q.work, 1) + '%', GREEN], ['Power', fx(q.power / 1000, 2) + ' MW'], ['   far from the ship', fx(q.out / 1000, 2) + ' MW']]; rows(f, 900, 420, facts(q), v, Q && facts(Q)); rows(f, 120, 730, [['Fastest rise of the deck', fx(v.s ? q.up : 0, 1) + ' m/s']], v, Q && [['Fastest rise of the deck', fx(v.ref.s ? Q.up : 0, 1) + ' m/s']]);
      f.tip = (px, py) => {
        if (px < 780 && py < 300) return { title: 'Thrust at fixed controls', tex: tx`\frac{\Delta T}{mg}=\frac{k\,w_r}{mg},\quad k=${n(S.gain() / 1000, 2)}\ \frac{\text{kN}}{\text{m/s}}`, say: 'The vertical wind averaged over the rotor disk, from the simulation.' };
        if (px < 780 && py < 640) return { title: 'Height', tex: tx`m\ddot h=k\,(w_r'-\dot h)+F_p`, say: 'Only the fluctuation of the wind acts, because the pilot has trimmed the mean away.' };
        if (px > 880 && py < 300) return { title: 'Correction', tex: tx`F_p=-m\,(\omega_c^2h+2\zeta\omega_c\dot h)`, say: 'The pilot sees height and climb rate 0.2 s late. The damping is 0.7.' }; return null;
      };
      terms(f, 'motion up and down only, gusts from our simulations of a simple ship, hangar 6.1 m, one-way coupling, no ground effect, waves of 9 s.');
      return `In this record the height changes by up to ${fx(q.far, 2)} m, and the pilot model corrects the thrust by ${fx(q.work, 1)}% of the weight rms. This is not a limit for a landing.`;
    }
  });
})();
