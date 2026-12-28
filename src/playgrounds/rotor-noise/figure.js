(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, hypot, atan2, log10 } = Math, RD = PI / 180, C0 = 343, RHO = 1.2, FM = 0.6, DIST = 10, N = 6;
  /* ---------- a rotor in hover with the thrust T; power from the figure of merit, tones from Gutin's formula ---------- */
  const solve = v => { const om = v.M * C0 / v.R, P = v.T ** 1.5 / sqrt(2 * RHO * PI * v.R * v.R) / FM, o = { B: v.B, T: v.T, Q: P / om, R: v.R, om, r: DIST }, tone = (m, d) => SN.spl(max(SN.gutin({ ...o, m, th: d * RD }), 1e-9)), l = range(N, i => tone(i + 1, v.th)).slice(0, N), f1 = v.B * om / 2 / PI, all = SN.sum(l), A = SN.sum(l.map((q, i) => q + SN.aw((i + 1) * f1)));
    // chord that carries the thrust with a mean lift coefficient of 0.6: T = ρ B c R V²/6 cl
    return { o, om, P, tone, l, f1, all, A, V: v.M * C0, chord: 6 * v.T / (0.6 * RHO * v.B * v.R * (v.M * C0) ** 2) }; };
  const A = { T: 4, R: 0.12, M: 0.25, B: 2, th: 90 };
  Play.add({
    id: 'rotor-noise', name: 'Rotor noise', theory: { solve },
    params: [whole(num('B', 'Blades', 2, 2, 8, 1)), num('R', 'Radius, m', 0.12, 0.06, 0.4, 0.01), num('M', 'Tip Mach number', 0.25, 0.1, 0.85, 0.01), num('T', 'Thrust, N', 4, 1, 20, 1), num('th', 'Direction from the thrust, degrees', 90, 5, 175, 5)],
    limits: [
      { when: (v, f) => f.out.solid > 0.4, say: (v, f) => `The blades need a mean chord of ${fx(1000 * f.out.chord, 0)} mm, ${fx(f.out.chord / v.R, 1)} times the radius. Together they would cover ${fx(100 * f.out.solid, 0)}% of the disk${f.out.solid > 1 ? ', so this rotor cannot be built' : ', far more than on usual rotors'}. Choose a larger radius, faster tips or less thrust.` },
      { when: v => v.M > 0.6, say: 'Thickness noise, from the air that the blades push aside, is left out. It grows quickly with the tip speed, so at this tip Mach number the real rotor is louder than shown, most of all in its plane.' }],
    play: {
      about: 'Choose a rotor for a given thrust and see its tones, its direction of loudest sound, its power and the blades it needs.', still: true, glide: ['R', 'M', 'th'],
      runs: [{ name: 'Speed up the tips', path: v => [{ set: { M: 0.15 }, s: 0 }, { set: { M: 0.8 }, s: 7 }, { set: { M: v.M }, s: 0.5 }] }, { name: 'Walk around the rotor', path: v => [{ set: { th: 5 }, s: 0 }, { set: { th: 175 }, s: 7 }, { set: { th: v.th }, s: 0.5 }] }],
      steps: [
        { name: 'Tip speed', ask: 'We double the tip Mach number from 0.25 to 0.5 at the same thrust and radius. Which tones grow most in the plane of the rotor?', pick: ['All by the same amount', 'The first', 'The higher ones'], right: 2, from: A, set: { ...A, M: 0.5 }, vs: true, then: 'The higher ones. The first tone gains 6 dB, the second 17 dB and the third 29 dB. A rotor with fast tips sounds sharp, one with slow tips dull.' },
        { name: 'More blades', ask: 'Four blades instead of two carry the same thrust at the same tip speed. What happens to the tones?', pick: ['They stay', 'The first tone is higher and much weaker', 'The first tone is higher and stronger'], right: 1, from: A, set: { ...A, B: 4 }, vs: true, then: 'The first tone moves from 227 to 455 Hz and falls from 43 to 23 dB. It is exactly the second tone of the rotor with two blades: the first tones of the two pairs cancel, because the pairs are half a period apart.' },
        { name: 'On the axis', ask: 'Where is this rotor silent?', pick: ['In its plane', 'On its axis', 'Nowhere'], right: 1, from: A, set: { ...A, th: 5 }, then: 'On its axis. There all points of the circle have the same distance to the listener, and a steady force makes no sound. Real rotors are heard there as well, because their forces are not steady.' },
        { name: 'A larger rotor', ask: 'The radius grows by half, and the tip speed falls so that the blades keep their shape and lift coefficient. What does this bring?', pick: ['Less noise but more power', 'Less noise and less power', 'More noise'], right: 1, from: A, set: { ...A, R: 0.18, M: 0.17 }, vs: true, then: 'Less noise and less power. The first tone falls by 10 dB and the power from 40 to 27 W. The larger rotor moves more air more slowly.' },
        { name: 'The ear', ask: 'At a tip Mach number of 0.25, how many decibels does the A-weighting take from the first tone of the two-blade rotor?', pick: ['None', 'About 10 dB', 'About 40 dB'], right: 1, from: A, set: A, then: 'About 10 dB at 227 Hz. The first tone of a larger and slower rotor lies lower, and the ear takes away even more.' }
      ],
      lesson: [
        { say: 'A drone rotor with 4 N of thrust. The orange curve shows how strong its first tone is in each direction. The arrow points to the listener, 10 m away.', set: A },
        { say: 'Below, the sound pressure during one turn. Two blades give two equal waves. This is why the tones are multiples of the blade passing frequency.', set: A },
        { say: 'Walk below the rotor. Thrust and torque now add, and the tone becomes stronger.', set: { ...A, th: 115 } },
        { say: 'Above the rotor they cancel in one direction.', set: { ...A, th: 45 } },
        { say: 'Faster tips. The waves become sharp, and the higher tones catch up. At high speed the forces almost follow their own sound.', set: { ...A, M: 0.8, th: 100 } },
        { say: 'Slow tips and many blades are nearly silent in this model. But look at the last row: the blades must be very wide. And in a real rotor the broadband noise remains.', set: { ...A, M: 0.17, B: 5 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref); f.out = { chord: Z.chord, solid: v.B * Z.chord / (PI * v.R) }; const cx = 400, cy = 285, R0 = 215, ang = range(120, i => 1 + i * 178 / 119), top = max(...ang.map(d => Z.tone(1, d)), ...(G ? ang.map(d => G.tone(1, d)) : [])), hi = 20 * Math.ceil((top + 1) / 20), lo = hi - 60, rad = L => R0 * max(0, (L - lo) / 60);
      // directivity around the rotor, seen from the side
      f.text(60, 42, `First tone in each direction, ${lo} to ${hi} dB`, { at: 0, size: 28 }); [20, 40, 60].forEach(q => { f.line(range(91, i => [cx + R0 * q / 60 * cos(4 * i * RD), cy - R0 * q / 60 * sin(4 * i * RD)]), { c: 'line', w: 2 }).text(cx - R0 * q / 60 * cos(PI / 4) - 6, cy - R0 * q / 60 * sin(PI / 4) - 6, String(lo + q), { at: 1, size: 22, c: GRAY }); });
      const loop = (Q, o) => { const h = ang.map(d => [rad(Q.tone(1, d)) * sin(d * RD), rad(Q.tone(1, d)) * cos(d * RD)]); f.line([...h.map(p => [cx + p[0], cy - p[1]]), ...h.slice().reverse().map(p => [cx - p[0], cy - p[1]])], o); }; if (G) loop(G, OLD); loop(Z, { c: ORANGE, w: 5 });
      const w = 30 + 130 * v.R; f.line([[cx - w, cy], [cx + w, cy]], { c: BODY, w: 9 }).arrow([cx, cy - 6], [cx, cy - 90], { c: K, w: 4 }).text(cx - 12, cy - 78, 'T', { at: 1, size: 26, it: true }); const t = v.th * RD; f.arrow([cx + 40 * sin(t), cy - 40 * cos(t)], [cx + (R0 + 26) * sin(t), cy - (R0 + 26) * cos(t)], { c: GREEN, w: 4 }).text(cx + (R0 + 40) * sin(t), cy - (R0 + 40) * cos(t) + (v.th > 150 ? -4 : v.th < 30 ? 44 : 8), 'listener', { at: 0, size: 24, c: GREEN, halo: true });
      // pressure over one turn
      const l = SN.passage({ ...Z.o, th: t, n: 96 }), big = max(...l.map(q => abs(q[1])), 1e-12), e = Math.floor(log10(big)), u = 10 ** e, mx = Math.ceil(big / u), wave = (l, B) => range(B + 1, b => b).slice(0, B).flatMap(b => l.map((q, i) => [(b + i / l.length) / B, q[1]])); f.text(60, 560, 'Sound pressure during one turn', { at: 0, size: 28 });
      const X = q => 90 + 730 * q, Y = p => 690 - 95 * max(-1.15, min(1.15, p / (mx * u))); f.line([[X(0), Y(0)], [X(1), Y(0)]], { c: K, w: 2 }); if (G) { const g = SN.passage({ ...G.o, th: v.ref.th * RD, n: 96 }); f.line(wave(g, v.ref.B).map(q => [X(q[0]), Y(q[1])]), OLD); } f.line(wave(l, v.B).map(q => [X(q[0]), Y(q[1])]), { c: ORANGE, w: 5 }).text(X(1), 822, `largest value ${big < 0.001 ? fx(1000 * big, big < 1e-5 ? 4 : 2) + ' mPa' : fx(big, 3) + ' Pa'}`, { at: 1, size: 24, c: GRAY });
      // tones
      const S = f.axes({ x: 1010, y: 90, w: 520, h: 330, xr: [0.4, N + 0.6], yr: [0, 100], xt: [1, 2, 3, 4, 5, 6], yt: [0, 20, 40, 60, 80, 100], dx: 0, dy: 0, xl: '', yl: '' }); f.text(1010, 42, 'Level of the tones at the listener, dB', { at: 0, size: 28 }).text(1530, 480, 'number of the tone', { at: 1, size: 24, c: GRAY });
      const bar = (x, w, q, c) => f.line([S(x - w, 0), S(x + w, 0), S(x + w, q), S(x - w, q)], { c, w: 0, area: true }); Z.l.forEach((q, i) => { const g = G && G.l[i]; if (g > 0.5) bar(i + 0.68, 0.1, g, GRAY); if (q > 0.5) bar(i + 1.02, 0.17, min(q, 100), ORANGE); });
      const facts = Z => [['First tone', fx(Z.f1, 0) + ' Hz'], ['its level', Z.l[0] > 0 ? fx(Z.l[0], 1) + ' dB' : 'below 0 dB', ORANGE], ['all tones, A-weighted', Z.A > 0 ? fx(Z.A, 1) + ' dBA' : 'below 0 dBA', ORANGE], ['Tip speed', fx(Z.V, 0) + ' m/s'], ['Power in hover', fx(Z.P, 0) + ' W', BLUE], ['Mean chord needed', fx(1000 * Z.chord, 0) + ' mm']]; rows(f, 960, 540, facts(Z), v, G && facts(G));
      f.tip = (x, y) => {
        const d = hypot(x - cx, y - cy); if (y < 520 && d < 270 && d > 20) { const a = abs(atan2(x - cx, cy - y)) / RD, q = min(max(a, 1), 179); return { title: `${fx(q, 0)}° from the thrust`, tex: tx`p'_{rms}=\frac{mB\Omega}{2\sqrt2\pi c_0r}\left|\left(T\cos\theta-\frac{Qc_0}{\Omega R_e^2}\right)J_{mB}(mBM_e\sin\theta)\right|`, say: `The first tone has ${fx(Z.tone(1, q), 1)} dB there, at 10 m.` }; }
        if (x > 960 && y < 500) { const m = Math.round(0.4 + (x - 1010) / 520 * (N + 0.2)); if (m >= 1 && m <= N) return { title: `Tone ${m}`, tex: tx`f=\frac{mB\Omega}{2\pi}=${n(m * Z.f1, 0)}\,\mathrm{Hz}`, say: Z.l[m - 1] > 0 ? `Level ${fx(Z.l[m - 1], 1)} dB, with A-weighting ${fx(Z.l[m - 1] + SN.aw(m * Z.f1), 1)} dB.` : 'Below the threshold of 0 dB.' }; }
        if (x > 940 && y > 500) return y < 760 ? { title: 'Power', tex: tx`P=\frac1{0.6}\,\frac{T^{3/2}}{\sqrt{2\rho_0\pi R^2}}=${n(Z.P, 1)}\,\mathrm W`, say: 'Ideal power of a hovering rotor divided by a figure of merit of 0.6.' } : { title: 'Chord of the blades', tex: tx`c=\frac{6T}{\rho_0Bc_lR(\Omega R)^2}=${n(1000 * Z.chord, 1)}\,\mathrm{mm}`, say: 'For a constant chord and a mean lift coefficient of 0.6.' };
        if (y > 540 && x < 860) return { title: 'Forces that move on a circle', tex: tx`p'=\frac1{4\pi c_0r(1-M_r)}\,\frac{\partial}{\partial\tau}\left(\frac{F_r}{1-M_r}\right)`, say: 'Each blade carries a steady force. Its part toward the listener and its speed toward the listener change during the turn.' };
        return null;
      };
      terms(f, 'steady thrust and torque as forces on a circle at 0.8 R, far field, 10 m away. No thickness noise, no gusts, no broadband noise, no ground.');
      return Z.l[0] > 0 ? `The first tone is at ${fx(Z.f1, 0)} Hz with ${fx(Z.l[0], 0)} dB. The rotor needs ${fx(Z.P, 0)} W.` : `The tones of this rotor are below 0 dB at 10 m. What remains in reality is broadband noise.`;
    }
  });
})();
