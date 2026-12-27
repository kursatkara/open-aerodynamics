(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, cos, sin, tan, log, log10, PI } = Math, L = 1, made = {};
  /* ---------- a cone of 5° and 1 m length: the edge of the layer from the mass balance, N factors from the table (nose.js) ---------- */
  function solve(v) {
    const id = [v.M, v.r, v.U].join(), q = NOSE.flow({ M: v.M }), Re = v.U * 1e6, o = made[id] || (made[id] = (() => { const l = NOSE.along(q, v.r * 1e-3 * Re, L * Re, 160), w = NOSE.waves(l, NOSE.FS), env = l.map((e, i) => [e.X / Re, w.reduce((m, c) => max(m, c[i]), 0)]); return { l, w, env }; })()), N = max(0, log(0.1 / 4) - v.e * log(10)), at = NOSE.reach(o.l, NOSE.FS, o.w, N), sw = v.r > 0 ? o.l.find(e => e.M > 0.86 * q.sharp.M) : null; return { ...o, q, N, Re, Rn: v.r * 1e-3 * Re, x: at && at.X / Re, i: at && at.i, F: at && at.F, xs: sw && sw.X / Re };
  }
  const A = { M: 6, r: 0, U: 20, e: -6 }, B = { ...A, r: 1 };
  Play.add({
    id: 'blunt-cone', name: 'Blunt cone', theory: { solve },
    params: [num('r', 'Nose radius, mm', 1, 0, 5, 0.05), num('M', 'Mach number', 6, 5, 8, 0.5), num('U', 'Unit Reynolds number, 10⁶ per m', 20, 5, 40, 1), num('e', 'Noise of the stream, power of ten', -6, -7, -3, 0.25)],
    play: {
      about: 'Round the nose of a cone of 5° and 1 m length. The dot marks where transition is likely.', still: true, glide: ['r', 'e', 'U'],
      runs: [{ name: 'Round the nose', path: v => [{ set: { r: 0 }, s: 0 }, { set: { r: 3 }, s: 6 }, { set: { r: v.r }, s: 0.5 }] }, { name: 'Raise the noise', path: v => [{ set: { e: -7 }, s: 0 }, { set: { e: -3 }, s: 6 }, { set: { e: v.e }, s: 0.5 }] }],
      steps: [
        { name: 'A small radius', ask: 'The sharp tip gets a radius of 1 mm. The cone is 1000 mm long. What happens to transition?', pick: ['Nothing that could be measured', 'It moves back', 'It moves forward'], right: 1, from: A, set: { ...A, r: 1.5 }, vs: true, then: 'It moves back, with 1.5 mm from 0.48 to 0.66 m. The gas that crossed the strong part of the shock flows along the cone in a thin layer, and the boundary layer needs a long way to swallow it.' },
        { name: 'Why', ask: 'What does the boundary layer find at its edge close behind the blunt nose?', pick: ['A higher Mach number', 'About Mach 3 and a low unit Reynolds number', 'The same as on the sharp cone'], right: 1, from: A, set: { ...A, r: 3 }, vs: true, then: 'About Mach 2.9. In such a layer there is no second mode, and with the low unit Reynolds number the layer is also slow to become unstable.' },
        { name: 'Noise', ask: 'The noise of the stream becomes 100 times stronger. Transition on the sharp cone moves', pick: ['to about 1% of the distance', 'to about 40% of the distance', 'not at all'], right: 1, from: A, set: { ...A, e: -4 }, vs: true, then: 'to about 40%. The needed N falls by ln 100 = 4.6, from 10.1 to 5.5.' },
        { name: 'Same nose Reynolds number', ask: 'The unit Reynolds number is doubled and the nose radius is halved. Does the swallowing distance stay the same?', pick: ['Yes', 'No, it is halved', 'No, it is doubled'], right: 1, from: { ...A, r: 2, U: 15 }, set: { ...A, r: 1, U: 30 }, vs: true, then: 'It is halved. The distance in nose radii depends only on the nose Reynolds number, which is the same. The radius is half as large.' }
      ],
      lesson: [
        { say: 'A sharp cone at Mach 6. The strongest wave grows along the cone, and transition is likely where N reaches 10.', set: A },
        { say: 'Now the nose is round. Its bow shock is normal in the middle. The gas from there has lost most of its total pressure: the entropy layer, drawn in red.', set: { ...A, r: 1 } },
        { say: 'The middle figure shows the Mach number at the edge of the boundary layer. It begins near 2.9 and rises slowly, as the layer swallows the entropy layer.', set: { ...A, r: 2 } },
        { say: 'As long as the Mach number at the edge is low, the waves do not grow. The curve of N starts late.', set: { ...A, r: 3 } },
        { say: 'The theory promises more delay for each larger nose. Experiments find a reversal at nose Reynolds numbers between 120 000 and 900 000. This figure does not contain it.', set: { ...A, r: 5, U: 30 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), x0 = 130, wide = 900, X = x => x0 + wide * x / L;
      // the nose, enlarged: the picture is 10 nose radii long, at most 20 mm
      const k = v.r > 0 ? min(46, 26 * v.r) / v.r : 26, r = v.r, th = Z.q.th, xa = 210, y0 = 285, P = (x, y) => [xa + k * x, y0 - k * y], xt = r * (1 - sin(th)), yt = r * cos(th), xe = (x0 + wide - xa) / k; f.text(40, 42, v.r > 0 ? `The nose, enlarged. Radius ${fx(v.r, 2)} mm` : 'The tip, enlarged. Sharp', { at: 0, size: 28 });
      const body = [...range(20, i => { const a = i / 19 * (PI / 2 - th); return P(r * (1 - cos(a)), r * sin(a)); }), P(xe, yt + (xe - xt) * tan(th)), P(xe, 0)], shock = r > 0 ? range(90, i => { const y = 4.6 * r * i / 89; return P(r * Z.q.xs(y / r), y); }) : [P(0, 0), P(200 / k / tan(Z.q.b), 200 / k)], inside = shock.filter(p => p[1] > 70 && p[0] < x0 + wide);
      if (r > 0) { const ring = (y, x) => { let s = 0; for (let t = 0.05; t < y; t += 0.1) { const e = Z.q.edge(t); s += t * 0.1 / (e.rho * e.u); } const rb = yt / r + (x - xt / r) * tan(th); return Math.sqrt(rb * rb + 2 * s); }; [[2, 14], [1.3, 24], [0.7, 40]].forEach(([y, o]) => { const top = [P(-70 / k, y * r), P(r * Z.q.xs(y), y * r), ...range(20, i => { const x = 3 + (xe / r - 3) * i / 19; return P(r * x, r * ring(y, x)); })]; f.line([P(-70 / k, 0), ...top, P(xe, 0)], { c: `color-mix(in srgb, var(--comp) ${o}%, transparent)`, w: 0, area: true }); }); }
      if (r > 0) f.text(1120, 462, 'Red: gas that came from this distance off the axis', { at: 0, size: 22 }).colorKey(1300, 500, [61, 35, 14].map(o => `color-mix(in srgb, var(--comp) ${o}%, transparent)`), [[0, '0'], [1, '0.7'], [2, '1.3'], [3, '2']], { w: 180, title: 'in nose radii' });
      f.line(body, { c: 'body', w: 0, area: true }).line(inside, { c: RED, w: 4 }).arrow([40, 230], [112, 230], { c: GREEN, w: 4 });
      // Mach number at the edge
      const S = f.axes({ x: x0, y: 350, w: wide, h: 160, xr: [0, L], yr: [2, 8], xt: [], yt: [2, 4, 6, 8], dx: 0, dy: 0, xl: '', yl: '', base: 2 }), T = f.axes({ x: x0, y: 580, w: wide, h: 220, xr: [0, L], yr: [0, 20], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 5, 10, 15, 20], dx: 1, dy: 0, xl: '', yl: '' }), me = Z => Z.l.filter(e => e.X <= Z.Re * 1.001).map(e => [e.X / Z.Re, e.M]), en = (Z, o, say) => f.within(T, Z.env, 0, 20, o, say);
      f.text(150, 334, 'Mach number at the edge of the boundary layer', { at: 0, size: 28 }).text(150, 562, 'N factor of the strongest wave', { at: 0, size: 28 }).text(x0 + wide, 850, 'distance from the nose, m', { at: 1, size: 24, c: GRAY });
      if (G) { f.within(S, me(G), 0, 8, OLD); en(G, OLD); } f.within(S, me(Z), 0, 8, { c: BLUE, w: 5 }, y => fx(y, 1)).line([T(0, min(20, Z.N)), T(L, min(20, Z.N))], { c: RED, w: 3, dash: 'dash' }); en(Z, { c: ORANGE, w: 5 }, y => fx(y, 0)); f.text(x0 + wide - 8, T(0, min(20, Z.N))[1] - 12, 'needed', { at: 1, size: 24, c: RED });
      if (Z.x) { const p = T(Z.x, min(20, Z.N)); f.line(range(25, i => [p[0] + 9 * cos(i * PI / 12), p[1] + 9 * sin(i * PI / 12)]), { c: ORANGE, w: 0, area: true }).line([[p[0], p[1]], [p[0], 800]], { c: ORANGE, w: 2, dash: 'dash' }); }
      const facts = Z => [['Nose Reynolds number', fx(Z.Rn / 1000, 1) + ' × 10³'], ['Edge at 0.1 m', 'M ' + fx((Z.l.find(e => e.X >= 0.1 * Z.Re) || Z.q.sharp).M, 2), BLUE], ['Sharp cone', 'M ' + fx(Z.q.sharp.M, 2)], ['Swallowed at', Z.Rn ? (Z.xs ? fx(Z.xs, 2) + ' m' : 'beyond 1 m') : '—', BLUE], ['Needed N', fx(Z.N, 1), RED], ['Transition at', Z.x ? fx(Z.x, 2) + ' m' : 'beyond 1 m', ORANGE], ['Reₓ there', Z.x ? fx(Z.x * Z.Re / 1e6, 1) + ' × 10⁶' : '—', ORANGE], ['Wave there', Z.x ? fx(Z.F * 1e4, 2) + ' × 10⁻⁴' : '—']]; rows(f, 1120, 120, facts(Z), v, G && facts(G));
      ['Swallowed: the edge has reached 86% of', 'the Mach number on the sharp cone.', 'Wave: frequency F of the strongest one.', ...(Z.Rn > 1.2e5 ? ['', 'Experiments find a reversal from nose', 'Reynolds numbers of 120 to 900 × 10³.'] : [])].forEach((t, i) => f.text(1120, 560 + 36 * i, t, { at: 0, size: 24, c: GRAY }));
      f.tip = (x, y) => { if (y < 300) return Z.Rn ? { title: 'Total pressure behind the bow shock', tex: tx`\frac{p_{02}}{p_{01}}=${n(NOSE.loss(v.M ** 2), 4)}`, say: 'On the axis, where the shock is normal. The shades of red show gas from 0.7, 1.3 and 2 nose radii in the stream.' } : null; if (x < x0 || x > x0 + wide) return null; const q = (x - x0) / wide, e = Z.l.find(e => e.X >= q * Z.Re) || Z.l[Z.l.length - 1]; if (y < 540) return { title: `Edge at ${fx(q, 2)} m`, tex: tx`M_e=${n(e.M, 2)}`, say: `Temperature ${fx(e.T, 0)} K. The unit Reynolds number is ${fx(e.re, 2)} times that of the stream.${Z.Rn ? ` The layer has taken in the gas from ${fx(e.y, 1)} nose radii.` : ''}` }; return { title: 'Needed N', tex: tx`N=\ln\frac{0.1}{4\,\varepsilon}=${n(Z.N, 1)}`, say: `The envelope is at ${fx((Z.env.find(e => e[0] >= q) || [0, 0])[1], 1)} here. The same coefficient 4 is used for every nose. For a blunt one the published value for plane sound is much smaller.` }; };
      terms(f, 'insulated cone of 5°, pressure of the sharp cone, local layer, waves of linear theory, transition at an amplitude of 0.1.');
      return Z.x ? `Transition is likely at ${fx(Z.x, 2)} m.` : 'The waves do not become large enough on this cone.';
    }
  });
})();
