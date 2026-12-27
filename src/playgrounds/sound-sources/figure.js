(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, hypot, atan2, log10, round } = Math, RD = PI / 180;
  /* ---------- point sources; lengths in wavelengths, k = 2π ---------- */
  const KIND = ['One source', 'Two in phase', 'Two opposite (dipole)', 'Four alternating (quadrupole)'], set = v => { const h = v.d / 2; return v.kind === KIND[0] ? [{ x: 0, y: 0, q: 1 }] : v.kind === KIND[1] ? [{ x: -h, y: 0, q: 1 }, { x: h, y: 0, q: 1 }] : v.kind === KIND[2] ? [{ x: -h, y: 0, q: 1 }, { x: h, y: 0, q: -1 }] : [{ x: -h, y: -h, q: 1 }, { x: h, y: -h, q: -1 }, { x: h, y: h, q: 1 }, { x: -h, y: h, q: -1 }]; };
  const far = (S, th) => { let a = 0, b = 0; S.forEach(s => { const p = -2 * PI * (s.x * cos(th) + s.y * sin(th)); a += s.q * cos(p); b += s.q * sin(p); }); return hypot(a, b); }, solve = v => { const S = set(v); return { S, W: SN.power(S, 2 * PI), D: far(S, v.th * RD), at: t => far(S, t) }; }, db = q => (q > 1e-4 ? 20 * log10(q) : -80);
  const A = { kind: KIND[2], d: 0.1, th: 30, t: 0 };
  Play.add({
    id: 'sound-sources', name: 'Sound sources', theory: { solve },
    params: [{ name: 'kind', label: 'Sources', v: KIND[2], of: KIND }, num('d', 'Distance / wavelength', 0.1, 0.02, 3, 0.02), num('th', 'Direction of the listener, degrees', 30, 0, 180, 5), num('t', 'Time, periods', 0, 0, 2, 0.05)],
    play: {
      about: 'Place sources of sound and see the waves they send, where it is loud, and how opposite sources cancel.', still: true, glide: ['d', 't', 'th'],
      runs: [{ name: 'Run two periods', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: 2 }, s: 5 }] }, { name: 'Move the sources apart', path: v => [{ set: { d: 0.02 }, s: 0 }, { set: { d: 2 }, s: 9 }, { set: { d: v.d }, s: 0.5 }] }],
      steps: [
        { name: 'Two instead of one', ask: 'Two equal sources in phase stand very close together. How much power do they send compared with one alone?', pick: ['The same', 'Twice as much', 'Four times as much'], right: 2, from: { ...A, kind: KIND[0] }, set: { ...A, kind: KIND[1], d: 0.02 }, then: 'Four times as much, +6 dB. The pressures add, and the power grows with the square. Each source works against the pressure of the other.' },
        { name: 'Opposite signs', ask: 'Now one of the two blows while the other sucks. What is left?', pick: ['Nothing at all', 'A little, along the line through both', 'A little, across the line'], right: 1, from: { ...A, kind: KIND[1], d: 0.06 }, set: { ...A, d: 0.06, th: 0 }, vs: true, then: 'A little, along the line. There the two waves do not arrive at exactly the same time and cancel only in part. Across the line they cancel fully.' },
        { name: 'Half the frequency', ask: 'We halve the frequency of a dipole, so the distance in wavelengths halves. By how much does its power fall?', pick: ['3 dB', '6 dB', '12 dB'], right: 1, from: { ...A, d: 0.12 }, set: { ...A, d: 0.06 }, vs: true, then: '6 dB: for a small distance the power of the pair relative to one source grows with the square of the distance over the wavelength. This is the factor M² between monopole and dipole.' },
        { name: 'Four sources', ask: 'Four sources of alternating sign, 0.1 wavelengths apart. How do they compare with a dipole of the same distance?', pick: ['Louder', 'About the same', 'Much weaker'], right: 2, from: A, set: { ...A, kind: KIND[3], th: 45 }, vs: true, then: 'Much weaker: −20 dB against −9 dB for one source as reference. This is why free turbulence is a weak radiator in slow flow.' },
        { name: 'Far apart', ask: 'We pull the two opposite sources three wavelengths apart. What happens to the power?', pick: ['It goes to zero', 'It comes close to twice that of one source', 'It grows without limit'], right: 1, from: A, set: { ...A, d: 3 }, then: 'It comes close to twice that of one source. Sources far apart no longer disturb each other. The pattern has many lobes, and the average is that of two sources.' }
      ],
      lesson: [
        { say: 'One small source. The map shows the pressure at one moment: red is higher, blue is lower. The waves are equal in all directions.', set: { ...A, kind: KIND[0] } },
        { say: 'Two sources of opposite sign, a tenth of a wavelength apart. The colors have opposite signs on the two sides. Above and below there is silence.', set: { ...A, th: 0 } },
        { say: 'The orange curve gives the pressure in each direction. The gray circle is one source alone.', set: { ...A, th: 30 } },
        { say: 'Four sources of alternating sign: four lobes, and even less sound. The curve is drawn again to its own scale, and the numbers tell the size.', set: { ...A, kind: KIND[3], d: 0.2, th: 45 } },
        { say: 'Pull the pair apart. At half a wavelength the two waves along the line arrive in phase and add.', set: { ...A, d: 0.5, th: 0 } },
        { say: 'In a flow the distance is the size of the eddies, L, and L/λ is about the Mach number. Slow flow means small distances and strong cancellation.', set: { ...A, d: 0.06, th: 20 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), S = Z.S, X0 = 60, Y0 = 70, C = 16, NX = 50, NY = 48, U = 160, cx = X0 + C * NX / 2, cy = Y0 + C * NY / 2, big = max(...range(72, i => Z.at(i * 5 * RD)));
      f.text(60, 42, 'Pressure × distance now', { at: 0, size: 28 });
      f.colorKey(640, 42, range(9, i => (i === 4 ? 'var(--paper)' : `color-mix(in srgb, var(--${i > 4 ? 'comp' : 'exp'}) ${17 * abs(i - 4)}%, var(--paper))`)), [[1, fx(-0.875 * big, big < 0.1 ? 3 : 2)], [4.5, '0'], [8, fx(0.875 * big, big < 0.1 ? 3 : 2)]], { w: 220, title: 'one source = 1' });
      ['The colors cover 5 by 4.8 wavelengths. They show', 'the pressure times the distance, which keeps its size', 'outward. The pressure itself falls as 1 / distance.'].forEach((t, i) => f.text(930, 762 + 30 * i, t, { at: 0, size: 22, c: GRAY }));
      // the pressure times the distance, so that the waves keep their color outward; cells of one color in a row are one mark
      const cell = (i, j) => { const x = (X0 + (i + 0.5) * C - cx) / U, y = (cy - Y0 - (j + 0.5) * C) / U, [a, b] = SN.field(S, 2 * PI, x, y), r = max(hypot(x, y), 0.12), p = (a * cos(2 * PI * v.t) + b * sin(2 * PI * v.t)) * r / big; return max(-4, min(4, round(4 * p))); };
      for (let j = 0; j < NY; j++) { let i = 0; while (i < NX) { const q = cell(i, j); let e = i + 1; while (e < NX && cell(e, j) === q) e++; if (q) f.line([[X0 + i * C, Y0 + j * C], [X0 + e * C, Y0 + j * C], [X0 + e * C, Y0 + (j + 1) * C], [X0 + i * C, Y0 + (j + 1) * C]], { c: q > 0 ? `color-mix(in srgb, var(--comp) ${q * 17}%, var(--paper))` : `color-mix(in srgb, var(--exp) ${-q * 17}%, var(--paper))`, w: 0, area: true }); i = e; } }
      f.line([[X0, Y0], [X0 + C * NX, Y0], [X0 + C * NX, Y0 + C * NY], [X0, Y0 + C * NY], [X0, Y0]], { c: 'line', w: 2 }); S.forEach(s => f.dot([cx + U * s.x, cy - U * s.y], { c: K, w: 11 }).dot([cx + U * s.x, cy - U * s.y], { c: s.q > 0 ? RED : BLUE, w: 8 })); const t = v.th * RD, e = 330; f.arrow([cx + 60 * cos(t), cy - 60 * sin(t)], [cx + e * cos(t), cy - e * sin(t)], { c: ORANGE, w: 4 });
      // pattern
      const px = 1130, py = 270, R = 165, top = max(big, 1e-6), scale = max(1, top) === 1 && top < 0.5 ? top : max(top, 1), P = (Q, o) => f.line(range(181, i => { const a = 2 * i * RD, r = R * Q.at(a) / scale; return [px + r * cos(a), py - r * sin(a)]; }), o); f.text(920, 42, 'Pressure in each direction', { at: 0, size: 28 }).line([[px - R - 20, py], [px + R + 20, py]], { c: 'line', w: 2 }).line([[px, py - R - 20], [px, py + R + 20]], { c: 'line', w: 2 });
      if (1 / scale <= 1.01) f.line(range(91, i => [px + R / scale * cos(4 * i * RD), py - R / scale * sin(4 * i * RD)]), { c: GRAY, w: 3, dash: 'dash' }); else f.text(1330, 420, `drawn ${fx(1 / scale, scale < 0.1 ? 0 : 1)} times larger`, { at: 0, size: 24, c: GRAY }); if (G) P(G, OLD); P(Z, { c: ORANGE, w: 5 }).arrow([px, py], [px + R * Z.D / scale * cos(t), py - R * Z.D / scale * sin(t)], { c: ORANGE, w: 5 });
      f.key(1330, 90, [['one source', { c: GRAY, w: 3, dash: 'dash' }], [v.kind === KIND[0] ? 'this source' : 'these sources', { c: ORANGE, w: 5 }]]);
      const facts = (Z, v) => [['Power / one source', fx(Z.W, Z.W < 0.1 ? 4 : 2), ORANGE], ['as a level', Z.W > 1e-8 ? fx(10 * log10(Z.W), 1) + ' dB' : 'none', ORANGE], ['Pressure at the listener / one source', fx(Z.D, 3)], ['as a level', Z.D > 1e-4 ? fx(db(Z.D), 1) + ' dB' : 'silent'], ['Distance in degrees of phase', fx(360 * v.d, 0) + '°']]; rows(f, 930, 540, facts(Z, v), v, G && facts(G, v.ref));
      f.tip = (x, y) => {
        if (x < 880 && y > 60 && y < 840) { const a = (x - cx) / U, b = (cy - y) / U, [p, q] = SN.field(S, 2 * PI, a, b), r = hypot(a, b); return { title: `${fx(r, 2)} wavelengths from the middle`, tex: tx`p'=\frac Ar\cos(\omega t-kr),\quad k=\frac{2\pi}\lambda`, say: `Each source sends such a wave. Here the sum has the amplitude ${fx(hypot(p, q) * max(r, 0.01), 2)} A/r.` }; }
        if (x > 900 && y < 480) { const a = atan2(py - y, x - px), q = Z.at(a); return { title: `In the direction ${fx(a / RD, 0)}°`, tex: v.kind === KIND[2] ? tx`D=2\left|\sin\left(\frac{\pi d}\lambda\cos\theta\right)\right|=${n(q, 3)}` : v.kind === KIND[1] ? tx`D=2\left|\cos\left(\frac{\pi d}\lambda\cos\theta\right)\right|=${n(q, 3)}` : v.kind === KIND[3] ? tx`D=4\left|\sin\left(\frac{\pi d}\lambda\cos\theta\right)\sin\left(\frac{\pi d}\lambda\sin\theta\right)\right|=${n(q, 3)}` : tx`D=1`, say: 'Far away, as a multiple of the pressure of one source.' }; }
        if (x > 900) return { title: 'Radiated power', tex: v.kind === KIND[3] ? tx`\frac P{P_1}=4-8\frac{\sin kd}{kd}+4\frac{\sin\sqrt2kd}{\sqrt2kd}=${n(Z.W, 4)}` : v.kind === KIND[0] ? tx`P_1=\frac{4\pi A^2}{2\rho_0c_0}` : tx`\frac P{P_1}=2\left(1${v.kind === KIND[1] ? '+' : '-'}\frac{\sin kd}{kd}\right)=${n(Z.W, 4)}`, say: 'The sum over all directions.' };
        return null;
      };
      terms(f, 'point sources of one frequency in air at rest, without walls. Closer than 0.12 wavelengths to the center the distance is taken as 0.12.');
      return v.kind === KIND[0] ? 'One source sends the same sound in all directions.' : `Together they send ${fx(Z.W, Z.W < 0.1 ? 3 : 2)} times the power of one source, ${fx(10 * log10(Z.W), 1)} dB.`;
    }
  });
})();
