(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, OLD, tx, n, sci } = Play.kit, { sqrt, max, min, abs, round, log10, PI, cos, sin, log } = Math;
  /* ---------- what the grid sees ---------- */
  /* A field of eddies with the model spectrum, seen through a grid with N cells per length L of the large eddies. The field is a stream function made
     of waves in many directions, so it has no divergence. Its energy per band is that of the spectrum; the phases are random. */
  const Q0 = 0.6, WAVES = (() => { const r = TURB.random(2024), o = []; for (let i = 0; i < 30; i++) r(); let q = Q0; while (q < 420) { const b = q * 1.09; for (let i = 0; i < 2; i++) { const a = PI * r(), k = q + (b - q) * r(); o.push([k * cos(a), k * sin(a), 2 * PI * r(), k, q, b]); } q = b; } return o; })(), LX = 6, NX = 176, NY = 92, cache = {};
  const spec = R => TURB.spectrum(10 ** R), MODES = ['DNS', 'LES', 'RANS'];
  // speed fluctuation u at the pixels, with the waves up to the limit of the grid
  function field(R, lim) { const key = R + '|' + lim.toFixed(2); if (cache[key]) return cache[key]; const s = spec(R), g = new Float64Array(NX * NY); for (const [a, b, p, k, q0, q1] of WAVES) { if (k > lim) continue; const A = sqrt(2 * s.E(sqrt(q0 * q1)) * (q1 - q0) / 2) * b / k, ca = new Float64Array(NX), sa = new Float64Array(NX); for (let i = 0; i < NX; i++) { ca[i] = cos(a * i * LX / NX + p); sa[i] = sin(a * i * LX / NX + p); } for (let j = 0; j < NY; j++) { const c = A * cos(b * j * LX / NX), d = A * sin(b * j * LX / NX); for (let i = 0; i < NX; i++) g[j * NX + i] += ca[i] * c - sa[i] * d; } } const l = Object.keys(cache); if (l.length > 24) delete cache[l[0]]; return (cache[key] = g); }
  const limit = v => (v.how === 'RANS' ? 0 : v.how === 'DNS' ? 1 / spec(v.R).eta * PI / 2 : PI * v.N);
  const BASE = { how: 'LES', N: 12, R: 5 }, big = x => (x < 1e5 ? fx(x, 0) : fx(x / 10 ** Math.floor(log10(x)), 1) + ' × 10' + String(Math.floor(log10(x))).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''));
  Play.add({
    id: 'what-the-grid-sees', name: 'What the grid sees', theory: { spec, limit },
    params: [{ name: 'how', label: 'Method', v: 'LES', of: MODES }, num('N', 'Cells per length L', 12, 1, 100, 1), num('R', 'log₁₀ of the Reynolds number', 5, 3, 7, 0.25)],
    play: {
      about: 'Look at the same turbulent flow with DNS, LES and RANS, and choose the grid.', still: true, glide: ['N', 'R'],
      carry: v => ({ ...v, N: round(v.N) }),
      runs: [{ name: 'Refine the grid', path: () => [{ set: { how: 'LES', N: 1 }, s: 0 }, { set: { N: 60 }, s: 9 }] }, { name: 'Raise the Reynolds number', path: () => [{ set: { how: 'LES', R: 3 }, s: 0 }, { set: { R: 7 }, s: 8 }] }],
      steps: [
        { name: 'The energy on the grid', ask: 'Twelve cells per length L. How much of the kinetic energy of the turbulence is on the grid?', pick: ['About 40%', 'About 60%', 'About 80%'], right: 2, from: { ...BASE, N: 4 }, set: BASE, then: 'About 80%. The energy is in the large eddies, and those are easy to hold.' },
        { name: 'And the dissipation', ask: 'How much of the dissipation is on this grid, at a Reynolds number of 100 000?', pick: ['About 80%', 'About 40%', 'Almost nothing'], right: 2, from: BASE, set: BASE, then: 'Less than 1%. Energy is lost in the smallest eddies, which are not on the grid. The model has to take the energy out in their place. This is its main task.' },
        { name: 'A higher Reynolds number', ask: 'The Reynolds number rises a hundred times, to 10 million. Does the LES need a finer grid?', pick: ['Yes, much finer', 'No'], right: 1, from: BASE, set: { ...BASE, R: 7 }, vs: true, then: 'No. The large eddies and their share stay the same. Only the tail of the spectrum becomes longer. For DNS the number of cells rises from 2 × 10¹⁰ to 7 × 10¹⁴. Near a wall the answer would be different.' },
        { name: 'The last ten percent', ask: 'From 80% to 90%: how many more cells in three dimensions?', pick: ['1.4 times', '5 times', '23 times'], right: 2, from: BASE, set: { ...BASE, N: 34 }, vs: true, then: 'About 23 times. The number of cells per L rises from 12 to 34. And the time step falls as well.' },
        { name: 'Average it all', ask: 'The same flow with RANS. What is left in the picture?', pick: ['The large eddies', 'Nothing but the mean'], right: 1, from: BASE, set: { ...BASE, how: 'RANS' }, then: 'Nothing but the mean, here zero. RANS gives one number for the strength of all eddies, k, and it comes from a model.' }
      ],
      lesson: [
        { say: 'Left: the velocity along the stream in a box of 6 L by 3 L. Red is faster than the mean, blue slower. The grid shows only waves longer than two cells.', set: BASE },
        { say: 'Right: the energy per decade of the wavenumber. The shaded part is on the grid. Drag its edge.', set: BASE },
        { say: 'DNS: every eddy is there. The picture gains fine detail and little energy.', from: BASE, set: { ...BASE, how: 'DNS' }, vs: true },
        { say: 'Two cells per L. The picture still looks like a flow, and only 40% of the energy is left.', from: BASE, set: { ...BASE, N: 2 }, vs: true },
        { say: 'Now find the grid that holds 50% of the energy. How many cells per L is that?', set: BASE }
      ]
    },
    make(f, v) {
      const s = spec(v.R), lim = limit(v), g = v.how === 'RANS' ? null : field(v.R, min(lim, 420)), W = 880, X0 = 60, Y0 = 90, px = W / NX, H = NY * px;
      f.text(X0, 40, v.how === 'RANS' ? 'What RANS computes: the mean' : `What ${v.how} computes: velocity along the stream`, { at: 0, size: 28 });
      if (g) f.colorKey(655, 62, [50, 30, 14, 0, 14, 30, 50].map((o, i) => (o ? `color-mix(in srgb, var(--${i < 3 ? 'exp' : 'comp'}) ${o}%, var(--paper))` : 'var(--paper)')), [[1, '−1.3'], [2, '−0.7'], [3.5, '±0.25'], [5, '0.7'], [6, '1.3']], { w: 285, title: 'u / rms' });
      if (g) { const lv = [[-9, -1.3, 0.5], [-1.3, -0.7, 0.3], [-0.7, -0.25, 0.14], [0.25, 0.7, 0.14], [0.7, 1.3, 0.3], [1.3, 9, 0.5]]; lv.forEach(([a, b, o]) => { const c = `color-mix(in srgb, var(--${a < 0 ? 'exp' : 'comp'}) ${100 * o}%, var(--paper))`; for (let j = 0; j < NY; j++) { let st = -1; for (let i = 0; i <= NX; i++) { const z = i < NX ? g[j * NX + i] / 0.8165 : 99, on = z >= a && z < b; if (on && st < 0) st = i; if (!on && st >= 0) { f.line([[X0 + st * px, Y0 + (j + 0.5) * px], [X0 + i * px, Y0 + (j + 0.5) * px]], { c, w: px + 0.6 }); st = -1; } } } }); }
      f.line([[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H], [X0, Y0]], { c: GRAY, w: 2 }); const L = W / LX; f.double([X0 + 20, Y0 + H + 34], [X0 + 20 + L, Y0 + H + 34], { w: 3 }).text(X0 + 40 + L, Y0 + H + 34, 'L', { at: 0, size: 28 });
      if (v.how === 'LES' && v.N <= 16) { const h = L / v.N; for (let i = 0; i <= 4; i++) f.line([[X0 + W - 20 - i * h, Y0 + H + 16], [X0 + W - 20 - i * h, Y0 + H + 52]], { w: 2.5 }); f.line([[X0 + W - 20 - 4 * h, Y0 + H + 34], [X0 + W - 20, Y0 + H + 34]], { w: 2.5 }).text(...(W - 4 * h - 60 - L < 180 ? [X0 + W - 20 - 2 * h, Y0 + H + 74, 'four cells', { size: 24 }] : [X0 + W - 40 - 4 * h, Y0 + H + 34, 'four cells', { at: 1, size: 24 }])); }
      // the spectrum
      const A = f.axes({ x: 1040, y: 110, w: 480, h: 290, xr: [-0.5, 5.5], yr: [0, 1.5], xt: [], yt: [0, 0.5, 1, 1.5], dy: 1, xl: '', yl: '' }), e = (R, z) => log(10) * 10 ** z * spec(R).E(10 ** z), d = z => log(10) * 2 * s.nu * 10 ** (3 * z) * s.E(10 ** z), x = range(121, i => -0.5 + i / 20), c = max(-0.5, min(5.5, lim > 0 ? log10(lim) : -0.5));
      if (lim > 0) f.line([A(-0.5, 0), ...x.filter(z => z < c).map(z => A(z, e(v.R, z))), A(c, e(v.R, c)), A(c, 0)], { c: `color-mix(in srgb, var(--accent) 22%, var(--paper))`, area: true }); if (v.ref) f.line(x.map(z => A(z, e(v.ref.R, z))), OLD); f.within(A, x.map(z => [z, d(z)]), 0, 1.5, { c: RED, w: 3, dash: 'dash' }, y => fx(y, 1)).line(x.map(z => A(z, e(v.R, z))), { c: ORANGE, w: 5 }); if (lim > 0) f.line([A(c, 0), A(c, 1.45)], { w: 3 });
      [0, 1, 2, 3, 4, 5].forEach(z => { f.line([A(z, 0), [A(z, 0)[0], 409]], { w: 3 }).text(A(z, 0)[0], 430, z ? (z === 1 ? '10' : '10' + '⁰¹²³⁴⁵'[z]) : '1', { size: 24 }); }); f.text(1040, 40, 'Per decade of the wavenumber', { at: 0, size: 26 }).text(1280, 470, 'wavenumber times L', { size: 24 }).text(1150, 84, 'energy', { size: 24, c: ORANGE }).text(1440, 84, 'dissipation, dashed', { size: 24, c: RED });
      if (v.how === 'LES') { const p = A(c, 0.6); f.dot(p, { c: K }); f.handles = [{ name: 'grid', x: p[0], y: p[1], to: X => ({ N: max(1, min(100, round(10 ** (-0.5 + (X - 1040) / 80) / PI))) }) }]; }
      const up = v.how === 'RANS' ? 0 : v.how === 'DNS' ? 1 : s.upTo(lim), lost = v.how === 'RANS' ? 0 : v.how === 'DNS' ? 1 : 1 - s.lost(lim), cells = v.how === 'LES' ? big(v.N ** 3) : v.how === 'DNS' ? big((1 / 2 / s.eta) ** 3) : 'few'; let y = 545; [['Energy that is computed', `${fx(100 * up, 0)}%`, ORANGE], ['Dissipation that is computed', `${lost > 0 && lost < 0.01 ? 'below 1' : fx(100 * lost, 0)}%`, RED], ['Cells in a cube with the side L', cells, K], ['Smallest eddies, L/η', big(1 / s.eta), GRAY]].forEach(([a, b, q]) => { f.fact(a, b).text(1040, y, a, { at: 0, size: 25 }).text(1520, y, b, { at: 1, size: 32, c: q }); y += 66; });
      f.text(X0, 690, v.how === 'RANS' ? 'All of the energy k comes from the model.' : v.how === 'DNS' ? 'No model for the turbulence.' : `${fx(100 * (1 - up), 0)}% of the energy is modeled.`, { at: 0, size: 28 }).text(X0, 740, v.how === 'LES' ? `Shortest wave on the grid: ${fx(2 / v.N, 2)} L` : '', { at: 0, size: 26, c: GRAY });
      f.tip = (a, b) => {
        if (a > 1040 && a < 1520 && b > 90 && b < 410) { const z = -0.5 + (a - 1040) / 80, q = 10 ** z; return { title: `Waves of the length ${fx(2 * PI / q, q > 30 ? 3 : 2)} L`, tex: tx`\frac{1}{k}\int_0^{\kappa}E\,d\kappa=${n(s.upTo(q), 2)}`, say: 'Share of the energy in longer waves.', at: A(z, min(1.1, e(v.R, z))) }; }
        if (a > X0 && a < X0 + W && b > Y0 && b < Y0 + H && g) { const i = min(NX - 1, Math.floor((a - X0) / px)), j = min(NY - 1, Math.floor((b - Y0) / px)); return { title: 'One point of the field', tex: tx`\frac{u}{u_{rms}}=${n(g[j * NX + i] / 0.8165, 2)}`, say: 'Computed velocity against the rms value of the complete flow.', at: [a, b] }; } return null;
      };
      terms(f, 'isotropic turbulence with the model spectrum of S. B. Pope, random phases. A grid shows waves longer than 2h. DNS: h = 2η, drawn up to the size of the pixels.');
      return v.how === 'LES' ? `${fx(100 * up, 0)}% of the energy is on the grid.` : v.how === 'DNS' ? 'All eddies are computed.' : 'Only the mean is computed.';
    }
  });
})();
