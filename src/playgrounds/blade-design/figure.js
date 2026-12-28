(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, hypot } = Math, RD = PI / 180;
  /* ---------- a rotor in axial flight: blade element momentum theory with tip loss ---------- */
  const kept = new Map(), A = 5.7, CLM = 1.2, chord = v => x => v.c * (1 - (1 - v.k) * (x - 0.75) / 0.85), sig = v => { let s = 0; for (let i = 0; i < 50; i++) { const x = 0.15 + 0.85 * (i + 0.5) / 50; s += 3 * chord(v)(x) * x * x * 0.85 / 50; } return v.B * s / PI; };      // solidity weighted with x²
  const run = (v, t = v.t) => ROTOR.bemt({ B: v.B, a: A, clm: CLM, cd0: v.d, cd2: 0.012, root: 0.15, lc: v.l, chord: chord(v), pitch: x => (t - v.w * (x - 0.75)) * RD });
  function solve(v) {
    const key = [v.t, v.w, v.c, v.k, v.B, v.d, v.l].join(); if (kept.has(key)) return kept.get(key); const q = run(v), s = sig(v), sweep = range(19, i => { const r = run(v, 2 + i); return [r.CT / s, r.FM]; }).filter(p => p[0] > 0), S = { q, s, sweep, top: q.el.reduce((a, b) => (b.al > a.al ? b : a)), stall: q.el.filter(e => e.al > CLM / A).map(e => e.x), k: q.CPi / (q.CT > 0 ? q.CT * (sqrt(q.CT / 2 + v.l * v.l / 4) + v.l / 2) : 1) };
    if (kept.size > 80) kept.clear(); kept.set(key, S); return S;
  }
  const ONE = { t: 10, w: 0, c: 0.12, k: 1, B: 2, d: 0.012, l: 0 };
  Play.add({
    id: 'blade-design', name: 'Blade design', theory: { solve },
    params: [num('t', 'Pitch at 0.75 R, degrees', 10, 2, 20, 0.5), num('w', 'Twist from hub to tip, degrees', 0, 0, 35, 1), num('c', 'Chord at 0.75 R, c/R', 0.12, 0.04, 0.25, 0.01), num('k', 'Taper: chord at the tip / hub side', 1, 0.3, 1, 0.05), whole(num('B', 'Number of blades', 2, 1, 6, 1)), num('d', 'Drag of the section c_d0', 0.012, 0.006, 0.04, 0.001), num('l', 'Climb speed / tip speed', 0, 0, 0.1, 0.005)],
    play: {
      about: 'Shape a rotor blade and look for the best figure of merit.', still: true, glide: ['t', 'w', 'c', 'l'],
      runs: [{ name: 'Raise the pitch', path: v => [{ set: { t: 2 }, s: 0 }, { set: { t: 20 }, s: 8 }, { set: { t: v.t }, s: 0.5 }] }, { name: 'Add twist', path: v => [{ set: { w: 0 }, s: 0 }, { set: { w: 35 }, s: 7 }, { set: { w: v.w }, s: 0.5 }] }],
      steps: [
        { name: 'Twist', ask: 'We give an untwisted blade 15° of twist and keep the pitch at three quarters of the radius. What changes most?', pick: ['The thrust', 'The induced power', 'The drag of the blades'], right: 1, wrong: { 0: 'The pitch at three quarters of the radius was kept, and this holds the thrust nearly constant.', 2: 'The drag of the sections depends little on the angle, as long as they do not stall.' }, from: ONE, set: { ...ONE, w: 15 }, vs: true, then: 'The induced power. Its factor κ falls from 1.19 to 1.08, because the inflow is more even, and the figure of merit rises from 0.62 to 0.68. The thrust and the drag hardly change.' },
        { name: 'More blades', ask: 'We replace two blades by four with half the chord. The solidity stays the same. What happens to the figure of merit?', pick: ['It rises', 'It stays the same', 'It falls'], right: 0, wrong: { 1: 'The blade area is the same, but the loss at the tips depends on the number of blades.', 2: 'More tips may seem to mean more losses. But each of them carries less, and the sheets are closer together.' }, from: ONE, set: { ...ONE, B: 4, c: 0.06 }, vs: true, then: 'It rises a little, from 0.62 to 0.65. The vortex sheets of four blades are closer together, so less air slips around the tips, and κ falls from 1.19 to 1.14.' },
        { name: 'A small drone', ask: 'The rotor is now very small, and the drag coefficient of its sections is 0.03 instead of 0.012. What figure of merit is left?', pick: ['About 0.6', 'About 0.5', 'About 0.3'], right: 1, wrong: { 0: 'That would be the figure of the large rotor.', 2: 'The drag of the blades grows 2.5 times. But it was the smaller part of the power before.' }, from: ONE, set: { ...ONE, d: 0.03 }, vs: true, then: 'About 0.47. The thrust and the induced power are the same, but the drag of the blades now takes 44% of the power. This is why small rotors are less efficient.' },
        { name: 'Stall', ask: 'We raise the pitch of the untwisted blade to 20°. Where does it stall first?', pick: ['Near the hub', 'In the outer half', 'Everywhere at once'], right: 1, wrong: { 0: 'The angle of attack is not the pitch: it is the pitch minus the inflow angle, and this is largest near the hub.', 2: 'That would need the same angle of attack along the whole blade. The inflow angle changes with the radius.' }, from: ONE, set: { ...ONE, t: 20 }, then: 'In the outer half, here from 0.6 to 0.9 of the radius. Near the hub the inflow angle is large and takes away much of the pitch, and at the tip the loss factor raises the inflow. With twist the stall begins near the hub.' },
        { name: 'Climb', ask: 'The rotor climbs with 5% of its tip speed, and the pitch stays the same. What happens to the thrust?', pick: ['It rises', 'It falls by about a tenth', 'It falls by about a third'], right: 2, wrong: { 0: 'The climb lets more air pass the rotor. But this air meets the blades from above, and that takes angle away.', 1: 'It takes more than that. 5% of the tip speed is almost as much as the inflow in hover.' }, from: ONE, set: { ...ONE, l: 0.05 }, vs: true, then: 'It falls by 35%, from C_T = 0.0062 to 0.0040. The climb adds to the inflow, so the angle of attack falls along the whole blade. The pilot has to raise the pitch.' }
      ],
      lesson: [
        { say: 'Two blades without twist. The thrust is concentrated in the outer part, because the speed is highest there.', set: ONE },
        { say: 'At the tip the thrust falls to zero. This is the tip loss: air slips around the end of the blade.', set: ONE },
        { say: 'The angle of attack is far below the pitch. The difference is the inflow angle.', set: ONE },
        { say: 'With 15° of twist the inner part of the blade works too, and the inflow is more even.', set: { ...ONE, w: 15 } },
        { say: 'Taper moves chord from the tip to the hub side. Together with twist it comes close to the optimum blade.', set: { ...ONE, w: 15, k: 0.5 } },
        { say: 'With a small chord the blades work at a high lift coefficient. The figure of merit rises until they stall.', set: { ...ONE, w: 15, k: 0.5, c: 0.08, t: 14 } }
      ]
    },
    make(f, v) {
      const S = solve(v), Q = v.ref && solve(v.ref), q = S.q, cx = 235, cy = 235, R = 180, ch = chord(v);
      f.text(60, 24, 'Rotor from above', { at: 0, size: 28 }).arc([cx, cy], R, 0, 2 * PI, { c: GRAY, w: 2.5, dash: 'dash' });
      for (let b = 0; b < v.B; b++) { const a = 0.5 + 2 * PI * b / v.B, e = (x, y) => [cx + R * (x * cos(a) - y * sin(a)), cy - R * (x * sin(a) + y * cos(a))]; f.line([e(0.15, ch(0.15) / 4), e(1, ch(1) / 4), e(1, -0.75 * ch(1)), e(0.15, -0.75 * ch(0.15)), e(0.15, ch(0.15) / 4)], { fill: true, w: 2.5, c: 'body' }); S.stall.forEach(x => f.line([e(x, ch(x) / 4), e(x, -0.75 * ch(x))], { c: RED, w: 2.6 })); f.line([e(0, 0), e(0.15, 0)], { w: 7, c: K }); }
      f.arc([cx, cy], R + 22, 1.9, 2.5, { w: 4, c: K }).arrow([cx + (R + 22) * cos(2.45), cy - (R + 22) * sin(2.45)], [cx + (R + 22) * cos(2.56), cy - (R + 22) * sin(2.56)], { w: 4 }).dot([cx, cy], { w: 14 });
      if (S.stall.length) f.text(cx, 444, 'red: stalled', { size: 24, c: RED });
      // figure of merit
      const F = f.axes({ x: 590, y: 70, w: 380, h: 320, xr: [0, 0.2], yr: [0, 0.9], xt: [0, 0.05, 0.1, 0.15, 0.2], yt: [0, 0.2, 0.4, 0.6, 0.8], dx: 2, dy: 1, xl: '', yl: '' }), inn = l => l.filter(p => p[0] <= 0.2 && p[1] >= 0).map(p => F(...p)); f.text(590, 24, v.l ? 'Figure of merit (hover only)' : 'Figure of merit over C_T/σ', { at: 0, size: 28 });
      if (!v.l) { if (Q && !v.ref.l) f.line(inn(Q.sweep), OLD); f.line(inn(S.sweep), { c: GREEN, w: 4.5 }); if (q.CT > 0 && q.CT / S.s < 0.2) f.dot(F(q.CT / S.s, q.FM), { c: ORANGE, w: 14 }); }
      // along the blade
      const t0 = f.reach(1, max(0.006, ...q.el.map(e => 1.1 * e.dT), ...(Q ? Q.q.el.map(e => 1.1 * e.dT) : []))), st = Play.kit.nice(t0 / 4), B = f.axes({ x: 140, y: 540, w: 420, h: 260, xr: [0, 1], yr: [0, t0], xt: [0, 0.25, 0.5, 0.75, 1], yt: range(9, i => i * st).filter(a => a <= t0), dx: 2, dy: 3, xl: '', yl: '' }), C = f.axes({ x: 690, y: 540, w: 300, h: 260, xr: [0, 1], yr: [0, 24], xt: [0, 0.5, 1], yt: [0, 6, 12, 18, 24], dx: 1, dy: 0, xl: '', yl: '' }), al = (S, g, o) => f.within(C, S.q.el.map(e => [e.x, g(e)]), 0, 24, o);
      f.text(140, 490, 'Thrust along the blade, dC_T/dx', { at: 0, size: 26 }).text(690, 490, 'Angles, degrees, over r/R', { at: 0, size: 26 });
      if (Q) { f.line(Q.q.el.map(e => B(e.x, max(0, e.dT))), OLD); al(Q, e => e.al / RD, OLD); } f.line(S.q.el.map(e => B(e.x, max(0, e.dT))), { c: ORANGE, w: 5 }); al(S, e => (e.al + e.p) / RD, { c: GRAY, w: 3 }); al(S, e => e.p / RD, { c: BLUE, w: 4 }); al(S, e => e.al / RD, { c: ORANGE, w: 5 }); f.line([C(0, CLM / A / RD), C(1, CLM / A / RD)], { c: RED, w: 2, dash: 'dash' });
      const facts = S => [['C_T', fx(S.q.CT, 4), ORANGE], ['Solidity σ', fx(S.s, 3)], ['C_T/σ', fx(S.q.CT / S.s, 3)], ['C_P', fx(S.q.CP, 5)], ['   induced', fx(S.q.CPi, 5), BLUE], ['   drag', fx(S.q.CP0, 5), RED], ['Factor κ', fx(S.k, 2)], ['Figure of merit', S.q.CT > 0 ? fx(S.q.FM, 2) : '—', GREEN]]; rows(f, 1080, 90, facts(S), v, Q && facts(Q));
      f.key(1080, 560, [['pitch', { c: GRAY, w: 4 }], ['inflow angle', { c: BLUE, w: 4 }], ['angle of attack', { c: ORANGE, w: 5 }], ['stall', { c: RED, w: 3, dash: 'dash' }]]);
      f.tip = (px, py) => {
        if (py > 520 && py < 830) { const x = px < 600 ? (px - 140) / 420 : (px - 690) / 300; if (x < 0.15 || x > 1 || px > 1000) return null; const e = q.el.reduce((a, b) => (abs(b.x - x) < abs(a.x - x) ? b : a)); return { title: `At ${fx(e.x, 2)} R`, tex: tx`\phi=\arctan\frac{\lambda}{x}=\arctan\frac{${n(e.l, 3)}}{${n(e.x, 2)}}=${n(e.p / RD, 1)}^\circ\\ \alpha=\theta-\phi=${n(e.al / RD, 1)}^\circ`, say: `Lift coefficient ${fx(e.c, 2)}, tip loss factor ${fx(e.F, 2)}.` }; }
        if (px > 580 && px < 1000 && py < 420) return { title: 'Figure of merit', tex: tx`\frac{C_T^{3/2}}{\sqrt{2}\,C_P}=${n(q.FM, 2)}`, say: v.l ? 'It is defined for hover. In a climb useful power is gained as well.' : 'The curve shows the same blades at other pitch angles.' };
        if (px > 1060 && py < 480) return { title: 'Solidity', tex: tx`\sigma=\frac{Bc}{\pi R}=${n(S.s, 3)}`, say: 'For a tapered blade the chord is averaged with x², as it enters the thrust.' };
        return null;
      };
      f.save('blade', 'Along the blade', ['r_over_R', 'chord_over_R', 'pitch_deg', 'inflow_angle_deg', 'alpha_deg', 'cl', 'dCT_dx'], () => S.q.el.map(q => [q.x, ch(q.x), (q.al + q.p) / RD, q.p / RD, q.al / RD, q.c, q.dT]), 'x = r/R. CT = T/(rho A (Omega R)^2)');
      if (!v.l) f.save('sweep', 'Figure of merit', ['CT_over_sigma', 'figure_of_merit'], () => S.sweep, 'In hover, for pitch angles from 2 to 20 degrees at 0.75 R');
      terms(f, `blade element momentum theory, Prandtl’s tip loss, lift slope 5.7, c_d = ${fx(v.d, 3)} + 0.012 c_l². Stall at c_l = 1.2, only a rough model beyond.`.replace(/_/g, ''));
      return S.stall.length ? `Part of the blade is stalled, from ${fx(S.stall[0], 2)} R to ${fx(S.stall[S.stall.length - 1], 2)} R. The model is only rough there.` : `C_T = ${fx(q.CT, 4)}, ${v.l ? 'in a climb' : 'figure of merit ' + fx(q.FM, 2)}.`.replace('_', '');
    }
  });
})();
