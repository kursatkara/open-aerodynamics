(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, OLD, tx, n } = Play.kit, { max, min, sin, cos, PI, round, abs } = Math;
  /* ---------- the tower that sways ---------- */
  /* A tower as one oscillator with the natural frequency 46/h. The vortices push it across the wind with the frequency St U/b (BLUFF.sway). */
  const FORM = { Square: 'square', Round: 'round' }, solve = v => BLUFF.sway({ h: v.h, b: v.b, U: v.U, zeta: v.z / 100, st: BLUFF.SHAPES[FORM[v.s]].st }), lean = v => BLUFF.lean({ h: v.h, b: v.b, U: v.U, cf: BLUFF.SHAPES[FORM[v.s]].cf }), BASE = { s: 'Square', h: 230, b: 24, U: 40, z: 1, t: 0.2 };
  Play.add({
    id: 'the-tower-that-sways', name: 'The tower that sways', theory: { solve, lean },
    params: [{ name: 's', label: 'Cross section', v: 'Square', of: Object.keys(FORM) }, num('h', 'Height, m', 230, 50, 500, 10), num('b', 'Width, m', 24, 10, 80, 1), num('U', 'Wind at the roof, m/s', 40, 1, 100, 1), num('z', 'Damping, percent of critical', 1, 0.5, 5, 0.1), num('t', 'Moment in the cycle', 0.2, 0, 1, 0.01)],
    play: {
      about: 'Find the wind that makes the tower sway.', still: true, glide: ['h', 'b', 'U', 'z', 't'],
      runs: [{ name: 'One cycle of the vortices', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 1 }, s: 5 }] }, { name: 'Raise the wind', path: () => [{ set: { U: 10 }, s: 0 }, { set: { U: 100 }, s: 9 }] }],
      steps: [
        { name: 'Twice as wide', ask: 'A square tower, 230 m high and 24 m wide, has the critical speed 40 m/s. It is built 48 m wide instead, with the same natural frequency. The critical speed?', pick: ['20 m/s', '40 m/s', '80 m/s'], right: 2, wrong: { 0: 'That would be so if a wide tower shed its vortices faster. It sheds them more slowly.', 1: 'The natural frequency stays, but the frequency of the vortices depends on the width.' }, from: BASE, set: { ...BASE, b: 48 }, vs: true, then: '80 m/s, a wind that never comes. The vortices of a wide tower leave more slowly, so more wind is needed to meet the natural frequency.' },
        { name: 'A damper', ask: 'A damper near the roof raises the damping from 1% to 3%. The wind is at the critical speed. The sway?', pick: ['Falls to a third', 'Falls to a ninth', 'Does not change'], right: 0, wrong: { 1: 'That would need the square of the damping. The motion falls with the damping itself.', 2: 'Away from resonance the damping hardly counts. But here the wind is at the critical speed.' }, from: BASE, set: { ...BASE, z: 3 }, vs: true, then: 'It falls to a third. At resonance only the damping limits the motion.' },
        { name: 'Round instead of square', ask: 'The same tower with a round cross section. Its critical speed is', pick: ['lower: 24 m/s', 'the same', 'higher: 67 m/s'], right: 0, wrong: { 1: 'The width is the same, but the shape decides how often a vortex leaves.', 2: 'That would be so if the circle shed more slowly than the square. It sheds faster.' }, from: BASE, set: { ...BASE, s: 'Round', U: 24 }, vs: true, then: '24 m/s. A circle sheds with St = 0.2 instead of 0.12, so the critical speed comes earlier, and such a wind is common at this height.' },
        { name: 'Higher', ask: 'The tower grows from 230 m to 460 m, with the same width. The critical speed?', pick: ['Rises to 80 m/s', 'Stays at 40 m/s', 'Falls to 20 m/s'], right: 2, wrong: { 0: 'That would be so if a higher tower swayed faster. It sways more slowly.', 1: 'The vortices do not change much, but the natural frequency does.' }, from: BASE, set: { ...BASE, h: 460, U: 20 }, vs: true, then: 'It falls to 20 m/s. A higher tower is softer: its natural frequency falls. Slender towers meet their vortices in ordinary storms.' },
        { name: 'More wind, more sway?', ask: 'The wind rises from the critical 40 m/s to 60 m/s. The sway across the wind?', pick: ['Grows with the square of the speed', 'Becomes much smaller', 'Stays the same'], right: 1, wrong: { 0: 'That is what the load along the wind does. The sway across it depends on the frequency of the vortices.', 2: 'The tower answers strongly only to a push that comes at its own frequency.' }, from: BASE, set: { ...BASE, U: 60 }, vs: true, then: 'It becomes much smaller, because the vortices now leave too fast for the tower. But the load along the wind keeps growing.' }
      ],
      draw: [
        { name: 'Sway against wind speed', ask: 'A square tower of 230 m sheds vortices to its two sides in turn. At a wind of 40 m/s they come with the natural frequency of the tower. Draw how far it sways across the wind, from 10 to 90 m/s.', set: BASE,
          x: [10, 90, 'Wind at the roof, m/s', [10, 20, 30, 40, 50, 60, 70, 80, 90]], y: [0, 2.5, 'Sway across the wind, m', [0, 0.5, 1, 1.5, 2, 2.5]], curve: v => { const s = solve(v); return range(401, i => [10 + i / 5, s.at(10 + i / 5)]); },
          look: [{ say: 'The sway has its peak at 40 m/s.', ok: g => g.maxAt > 35 && g.maxAt < 45 && g.max > 2 * g.at(12) }, { say: 'The peak is narrow.', ok: g => g.max > 0.2 && g.at(32) < 0.5 * g.max && g.at(50) < 0.5 * g.max }, { say: 'In a stronger wind the sway is much smaller.', ok: g => g.max > 0.2 && g.at(70) < 0.3 * g.max && g.at(88) < 0.3 * g.max }],
          then: t => `Only at its natural frequency does each push add to the motion of the one before. There the sway reaches ${fx(t.max, 1)} m and only the damping limits it. At 50 m/s it is ${fx(100 * t.at(50), 0)} cm, although the wind pushes harder. This estimate leaves out that a large motion organizes the vortices, which makes the peak wider and higher.` }
      ],
      lesson: [
        { say: 'On the left you look at the tower from above. The wind comes from the left, and vortices leave the two sides in turn.', set: BASE },
        { say: 'Each vortex pulls the tower to its side. Move the slider “Moment in the cycle” to see one full cycle. The motion is drawn larger than it is.', set: { ...BASE, t: 0.7 } },
        { say: 'On the right is the sway for all wind speeds. The peak is where the vortices have the natural frequency of the tower.', set: { ...BASE, U: 30 } },
        { say: 'Drag the point along the curve through the peak.', set: { ...BASE, U: 37 } },
        { say: 'Now choose a damping and a width that keep the acceleration below 0.1 m/s² for all winds up to 45 m/s. People feel less than this.', set: { ...BASE, U: 45, z: 2 } }
      ]
    },
    limits: [{ when: (v, f) => f.out.y > 0.03 * v.b && f.out.y >= f.out.lean, say: (v, f) => `The sway is ${fx(100 * f.out.y / v.b, 0)}% of the width. From a few percent on the motion organizes the vortices and they push harder: lock-in, which this estimate leaves out. The number says that this wind is dangerous for such a tower. It is not a value for a design.` },
      { when: (v, f) => f.out.lean > f.out.y, say: (v, f) => `At ${fx(v.U, 0)} m/s the vortices are not the main load. The mean wind alone pushes the roof ${fx(f.out.lean, 2)} m downwind, and gusts, which are left out, move it further. The sway of ${fx(f.out.y, f.out.y < 0.1 ? 3 : 2)} m is only the part across the wind.` }],
    make(f, v) {
      const S = solve(v), D = lean(v), O = v.ref && solve(v.ref), s = 56, cx = 190, cy = 330, st = BLUFF.SHAPES[FORM[v.s]].st, lam = 0.8 * s / st, off = min(46, 160 * S.y / v.b * 3) * sin(2 * PI * (v.t - 0.25)), top = cy + off;
      f.text(60, 40, 'From above', { at: 0, size: 30 }).text(60, 72, `the wind at the roof, ${fx(v.U, 0)} m/s`, { at: 0, size: 24 });
      for (const y of [200, 330, 460]) f.arrow([40, y], [110, y], { c: GRAY, w: 4 });
      for (let k = -1; k < 5; k++) for (const side of [0, 1]) { const x = cx + s * 0.9 + lam * (k + v.t + side / 2); if (x < cx + s * 0.9 || x > 720) continue; const g = min(1, 0.45 + (x - cx) / 420), r = 34 * g, y = cy + (side ? 1 : -1) * (40 + 14 * g), dir = side ? -1 : 1, c = side ? RED : BLUE; f.line(range(41, i => { const a = dir * (i / 40) * 3.4 * PI, q = r * (1 - i / 48); return [x + q * cos(a), y + q * sin(a)]; }), { c, w: 4 }); }
      const pts = v.s === 'Round' ? range(49, i => [cx + s / 2 * cos(i * PI / 24), top + s / 2 * sin(i * PI / 24)]) : [[cx - s / 2, top - s / 2], [cx + s / 2, top - s / 2], [cx + s / 2, top + s / 2], [cx - s / 2, top + s / 2], [cx - s / 2, top - s / 2]];
      f.line(pts, { fill: 'soft', c: K, w: 5 }); f.line([[cx - 70, cy], [cx + 70, cy]], { c: GRAY, w: 2, dash: 'dot' });
      const lim = f.reach(2, max(S.peak, O ? O.peak : 0, 0.05) * 1.15), dl = lim < 1 ? 3 : lim < 10 ? 2 : 1, A = f.axes({ x: 880, y: 110, w: 640, h: 430, xr: [0, 100], yr: [0, lim], xt: range(6, i => 20 * i), yt: range(5, i => lim * i / 4), dx: 0, dy: dl, xl: '', yl: '' }), us = range(401, i => 0.25 * i);
      f.text(880, 72, 'Sway across the wind, from the vortices, m', { at: 0, size: 26 }).text(1520, 610, 'wind at the roof, m/s', { at: 1, size: 26 });
      if (O) f.within(A, us.map(u => [u, O.at(u)]), 0, lim, OLD); f.within(A, us.map(u => [u, S.at(u)]), 0, lim, { c: ORANGE, w: 5 }, y => fx(y, dl)); if (S.Uc <= 100) f.line([A(S.Uc, 0), A(S.Uc, lim)], { c: GRAY, w: 2, dash: 'dash' }); const p = A(v.U, min(lim, S.y)); f.dot(p, { c: K, r: 11 });
      f.handles = [{ name: 'wind speed', x: p[0], y: p[1], to: X => ({ U: max(1, min(100, round((X - 880) / 6.4))) }) }];
      const row = (x, y, a, b, c = K) => f.fact(a, b).text(x, y, a, { at: 0, size: 26 }).text(x + 610, y, b, { at: 1, size: 34, c });
      row(60, 610, 'Natural frequency of the tower', `${fx(S.f1, 3)} Hz`); row(60, 676, 'Frequency of the vortices', `${fx(S.fs, 3)} Hz`, abs(S.fs / S.f1 - 1) < 0.05 ? RED : K); row(60, 742, 'Critical speed', `${fx(S.Uc, 0)} m/s`, BLUE);
      row(910, 676, 'Sway across the wind, vortices', `${fx(S.y, S.y < 0.1 ? 3 : 2)} m`, ORANGE); row(910, 742, 'Acceleration of this sway', `${fx(S.acc, S.acc < 0.1 ? 3 : 2)} m/s²`, S.acc > 0.1 ? RED : K); row(910, 808, 'Mean push along the wind', `${fx(D, D < 0.1 ? 3 : 2)} m`); f.out = { y: S.y, lean: D };
      f.tip = (a, b) => { if (a > 870 && a < 1525 && b > 100 && b < 545) { const u = max(0.5, (a - 880) / 6.4); return { title: `${fx(u, 0)} m/s`, tex: tx`f_s=St\,\frac{U}{b}=${n(st * u / v.b, 3)}`, say: `In Hz. The sway is ${fx(S.at(u), 2)} m.`, at: A(u, min(lim, S.at(u))) }; } if (a < 740 && b > 100 && b < 545) return { title: 'Critical speed', tex: tx`U_c=\frac{f_1\,b}{St}=${n(S.Uc, 0)}`, say: 'In m/s. The vortices then have the natural frequency of the tower.', at: [cx, top] }; return null; };
      f.save('sway', 'Sway against wind speed', ['wind_m_s', 'sway_m'], () => us.map(u => [u, S.at(u)]), 'Amplitude across the wind at the roof, by the vortices');
      terms(f, `f₁ = 46/h, 200 kg/m³, St = ${st}. Estimated force coefficients: 0.3 to the side at all heights, ${BLUFF.SHAPES[FORM[v.s]].cf} along a wind with the exponent 0.2. No lock-in, no gusts.`);
      return `The vortices sway the roof by ${fx(S.y, 2)} m across the wind. The mean wind pushes it ${fx(D, 2)} m along the wind. The critical speed is ${fx(S.Uc, 0)} m/s.`;
    }
  });
})();
