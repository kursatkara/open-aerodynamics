(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, tan, atan, hypot } = Math, D = DRONE, RD = PI / 180, dt = 0.02, N = 4500;
  /* ---------- a multirotor that holds its place in artificial turbulence ---------- */
  const kept = new Map(), rms = l => { const m = l.reduce((a, b) => a + b, 0) / l.length; return sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); };
  const wind = v => { const s = v.I / 100 * v.U, T = v.L / max(v.U, 0.5), a = D.gusts(s, T, dt, N, 4), b = D.gusts(0.8 * s, T, dt, N, 64); return a.map((x, i) => [v.U + x, b[i]]); };
  function solve(v) {
    const key = ['U', 'I', 'L', 'm', 'f', 'w', 'a'].map(k => v[k]).join(); if (kept.has(key)) return kept.get(key);
    const r = D.hold({ m: v.m, f: v.f, wc: v.w, tilt: v.a * RD }, wind(v), dt), S = { r, x: rms(r.map(p => p[1])), y: rms(r.map(p => p[2])), far: max(...r.map(p => hypot(p[1], p[2]))), mean: r.reduce((a, p) => a + p[3], 0) / r.length / RD, tilt: max(...r.map(p => p[3])) / RD, lim: 100 * r.reduce((a, p) => a + p[6], 0) / r.length, most: D.most(v.m, v.f, v.a * RD) };
    if (kept.size > 60) kept.clear(); kept.set(key, S); return S;
  }
  const ONE = { U: 8, I: 25, L: 20, m: 1.5, f: 0.03, w: 1.5, a: 35 };
  Play.add({
    id: 'hover-in-gusts', name: 'Hover in gusts', theory: { solve },
    params: [num('U', 'Mean wind, m/s', 8, 0, 25, 0.5), num('I', 'Turbulence, % of the mean', 25, 0, 60, 1), num('L', 'Eddy length, m', 20, 2, 100, 1), num('m', 'Mass, kg', 1.5, 0.3, 10, 0.1), num('f', 'Drag area, m²', 0.03, 0.005, 0.2, 0.005), num('w', 'Controller bandwidth, rad/s', 1.5, 0.5, 4, 0.1), num('a', 'Largest tilt, degrees', 35, 10, 60, 1)],
    play: {
      about: 'Let a drone hold its place for a minute in gusty wind and see how far it is pushed away.', still: true, glide: ['U', 'I', 'w'],
      runs: [{ name: 'More wind', path: v => [{ set: { U: 0 }, s: 0 }, { set: { U: 20 }, s: 8 }, { set: { U: v.U }, s: 0.5 }] }, { name: 'Faster control', path: v => [{ set: { w: 0.5 }, s: 0 }, { set: { w: 4 }, s: 6 }, { set: { w: v.w }, s: 0.5 }] }],
      steps: [
        { name: 'Twice the wind', ask: 'The mean wind doubles from 8 to 16 m/s, and the gusts grow with it. By how much does the deviation from the place grow?', pick: ['It doubles', 'It becomes about four times as large', 'It stays'], right: 1, wrong: { 0: 'That would be so if the drag went with the wind speed. It goes with the square.', 2: 'The controller holds the place, but it reacts only after the drone has moved. Stronger changes of the force move it farther.' }, from: ONE, set: { ...ONE, U: 16 }, vs: true, then: 'It becomes about four times as large, 0.77 m instead of 0.17 m rms. The drag grows with the square of the wind, and so do its changes. For short times the drone even reaches its largest tilt.' },
        { name: 'Faster control', ask: 'We double the bandwidth of the controller. What happens to the deviation?', pick: ['It stays', 'It halves', 'It falls to less than a third'], right: 2, wrong: { 0: 'The gusts stay, but a faster controller answers them sooner.', 1: 'That would be so if the bandwidth counted once.' }, from: ONE, set: { ...ONE, w: 3 }, vs: true, then: 'It falls to less than a third, from 0.17 m to 0.04 m. For slow gusts the deviation is ΔD/(m ω²), so the bandwidth counts squared.' },
        { name: 'A heavy drone', ask: 'The drone now weighs four times as much with the same drag area. What changes?', pick: ['It is pushed away less', 'It is pushed away more', 'Nothing'], right: 0, wrong: { 1: 'A heavier drone needs more thrust, but the wind does not push it harder.', 2: 'The force of the wind is the same, but the acceleration is the force divided by the mass.' }, from: ONE, set: { ...ONE, m: 6 }, vs: true, then: 'It is pushed away less, 0.04 m instead of 0.17 m. The same force moves four times the mass. The mean tilt falls from 4.7° to 1.2°.' },
        { name: 'Small eddies', ask: 'The gusts keep their strength, but the eddies are only 2 m long. What happens to the deviation?', pick: ['It grows', 'It falls to about a half', 'It stays'], right: 1, wrong: { 0: 'Smaller eddies change faster. That makes them harder to answer, but also less able to move the drone.', 2: 'The force is as strong as before, but it changes its direction before the drone has moved far.' }, from: ONE, set: { ...ONE, L: 2 }, vs: true, then: 'It falls to about 0.10 m. The small eddies pass in a quarter of a second, and the drone is too slow to follow them.' },
        { name: 'Too much wind', ask: 'The mean wind rises to 20 m/s. This is less than the 24 m/s that the drone can hold in steady wind. Does it stay in place?', pick: ['Yes', 'No, gusts carry it away'], right: 1, wrong: { 0: '24 m/s is the limit in steady wind. The gusts come on top of the mean.' }, from: ONE, set: { ...ONE, U: 20 }, then: 'No. Gusts above the limit occur again and again. The drone is at its largest tilt for almost half of the time and is pushed away by up to 13 m in this signal. Other signals of the same kind give 5 to 24 m.' }
      ],
      lesson: [
        { say: 'A calm day with 4 m/s. The drone tilts by one or two degrees and moves only a few centimeters.', set: { ...ONE, U: 4 } },
        { say: 'With 8 m/s the tilt follows the gusts. The path is longer along the wind than across it.', set: ONE },
        { say: 'The drag grows with the square of the wind. In 14 m/s the deviations are several times as large.', set: { ...ONE, U: 14 } },
        { say: 'A faster controller holds the place better. It needs motors that can follow.', set: { ...ONE, U: 14, w: 3 } },
        { say: 'With a small limit for the tilt the thrust cannot balance strong gusts. The red parts show where the drone is at its limit.', set: { ...ONE, U: 14, a: 20 } }
      ]
    },
    make(f, v) {
      const S = solve(v), Q = v.ref && solve(v.ref), r = S.r, pick = (l, k) => l.filter((_, i) => i % k === 0);
      const wt = f.reach(1, max(6, ...r.map(p => 1.1 * hypot(p[4], p[5])))), A = f.axes({ x: 130, y: 70, w: 720, h: 200, xr: [0, 60], yr: [0, wt], xt: [0, 15, 30, 45, 60], yt: range(6, i => i * Play.kit.nice(wt / 3)).filter(a => a <= wt), dx: 0, dy: 0, xl: '', yl: '' }), B = f.axes({ x: 130, y: 360, w: 720, h: 170, xr: [0, 60], yr: [0, 60], xt: [0, 15, 30, 45, 60], yt: [0, 20, 40, 60], dx: 0, dy: 0, xl: '', yl: '' });
      f.text(130, 26, 'Wind at the drone, m/s, over one minute', { at: 0, size: 26 }).text(130, 320, 'Tilt, degrees', { at: 0, size: 26 }); if (Q) f.line(pick(Q.r, 8).map(p => B(p[0], p[3] / RD)), OLD); f.line(pick(r, 5).map(p => A(p[0], hypot(p[4], p[5]))), { c: BLUE, w: 3 }).line(pick(r, 5).map(p => B(p[0], p[3] / RD)), { c: ORANGE, w: 3.5 }).line([B(0, v.a), B(60, v.a)], { c: RED, w: 2, dash: 'dash' });
      if (S.most <= wt) f.line([A(0, S.most), A(60, S.most)], { c: RED, w: 2, dash: 'dash' }); const C = [1220, 270], far = Math.max(0.25, S.far, Q ? Q.far : 0), step = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100].find(a => a >= far * 0.95) || 100, k = 205 / step, P = p => [C[0] + k * max(-1.5 * step, min(1.5 * step, p[1])), C[1] - k * max(-1.15 * step, min(1.15 * step, p[2]))]; f.text(C[0], 26, `From above, circle ${step} m`, { size: 26 }).arc(C, 205, 0, 2 * PI, { c: GRAY, w: 2, dash: 'dash' }).arc(C, 102, 0, 2 * PI, { c: GRAY, w: 1.5, dash: 'dash' });
      if (Q) f.line(pick(Q.r, 5).map(P), OLD); f.line(pick(r, 3).map(P), { c: ORANGE, w: 3 }); let part = []; pick(r, 3).concat([[0, 0, 0, 0, 0, 0, 0]]).forEach(p => { if (p[6]) part.push(P(p)); else { if (part.length > 1) f.line(part, { c: RED, w: 4.5 }); part = []; } }); f.dot(C, { w: 14 }).arrow([940, 60], [1010, 60], { c: BLUE, w: 4 }).text(975, 92, 'mean wind', { size: 22, c: BLUE });
      const facts = S => [['Deviation along the wind, rms', fx(S.x, 2) + ' m', ORANGE], ['Deviation across, rms', fx(S.y, 2) + ' m'], ['Farthest from its place', fx(S.far, 2) + ' m'], ['Mean tilt', fx(S.mean, 1) + '°'], ['Largest tilt', fx(S.tilt, 0) + '°']], more = S => [['Largest steady wind', fx(S.most, 0) + ' m/s', RED], ['Time at the limit', fx(S.lim, 0) + '%', S.lim > 0.5 ? RED : ''], ['Eddy passes in', fx(v.L / max(v.U, 0.5), 1) + ' s']];
      rows(f, 130, 610, facts(S), v, Q && facts(Q)); rows(f, 900, 610, more(S), v, Q && more(Q));
      f.tip = (px, py) => {
        if (px > 990 && py < 520) return { title: 'Deviation after a lasting change', tex: tx`\delta x=\frac{\Delta D}{m\,\omega_c^2}`, say: 'The drone behaves like a mass on a spring, with the controller as the spring.' };
        if (px < 900 && py < 300) return { title: 'Largest steady wind', tex: tx`W_\text{max}=\sqrt{\frac{2mg\tan\theta_\text{max}}{\rho f}}=${n(S.most, 1)}\text{ m/s}`, say: 'The red line, if it lies in the plot. Gusts above it push the drone away.' };
        if (px < 900 && py < 560) return { title: 'Tilt', tex: tx`\tan\theta=\frac{\rho fW^2}{2mg}`, say: 'The horizontal part of the thrust balances the drag.' }; return null;
      };
      f.save('record', 'Record of the flight', ['t_s', 'x_m', 'y_m', 'tilt_deg', 'wind_x_m_s', 'wind_y_m_s'], () => r.filter((p, i) => i % 5 === 0).map(p => [p[0], p[1], p[2], p[3] / RD, p[4], p[5]]), 'x = along the mean wind, y = across. Distance from the place to hold');
      terms(f, 'drag with constant drag area, position controller with damping 0.8 and a slow integral part, tilt follows within 0.12 s, artificial turbulence. Height is held.');
      return S.lim > 0.5 ? `The drone is at its largest tilt for ${fx(S.lim, 0)}% of the time and is pushed up to ${fx(S.far, 1)} m away.` : `In this one minute of wind the drone moves up to ${fx(S.far, 2)} m from its place. Another minute gives another distance: this is not a safe distance to a wall.`;
    }
  });
})();
