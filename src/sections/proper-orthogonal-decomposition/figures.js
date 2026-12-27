/* Figures of the section on proper orthogonal decomposition. Uses fig.js (FIG), numerics.js (NU) and wake.js (WAKE). */
(() => {
  const { f, range, line, poly, text, dot, frame, rows, add, fieldKey } = FIG, { sqrt, max, min, abs, PI, sin, cos, log10 } = Math, T = 1 / WAKE.St, M = 36, W = WAKE.h ** 2;
  const X = Array.from({ length: M }, (_, k) => WAKE.at(k * 2 * T / M)), S = NU.snapshots(X), LAM = S.s.map(x => x * x * W / M), ALL = LAM.reduce((a, b) => a + b, 0), share = r => LAM.slice(0, r).reduce((a, b) => a + b, 0) / ALL;      // 36 snapshots over two periods
  // signs: every mode is positive in v (u for the even harmonics) at one point, so that two programs draw the same picture
  const sgn = j => { const u = S.U(j), i = 2 * (16 * WAKE.nx + 34) + 1; return (abs(u[i]) > 1e-3 ? u[i] : u[i - 2 * 5 * WAKE.nx - 1]) < 0 ? -1 : 1; }, phi = j => { const s = sgn(j) / sqrt(W); return S.U(j).map(x => x * s); }, coef = (j, t) => sgn(j) * sqrt(W) * NU.dot(S.U(j), WAKE.at(t));
  // a field in the window x = -1..9, y = -2..2; k = units for one diameter
  const field = (x0, y0, k, g, lim, peak) => { const w = 10 * k, h = 4 * k; return fieldKey([x0 + (w < 250 ? w + 130 : w), y0 + (w < 250 ? 30 : 0)], NU.tones(), peak ? 1 : lim, peak ? 'v/peak' : '', peak ? 84 : 100) + NU.field(g, WAKE.nx, WAKE.ny, (i, j) => [x0 + i * WAKE.h * k, y0 + h - j * WAKE.h * k], lim) + `<circle cx="${x0 + k}" cy="${y0 + 2 * k}" r="${k / 2}" style="fill:var(--paper);stroke:var(--ink)" stroke-width="1.4"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" style="fill:none;stroke:var(--muted)" stroke-width="1"/>`; };
  const sup = n => String(n).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]), pow = v => (v ? '10' + sup(v) : '1'), big = g => g.reduce((a, b) => max(a, abs(b)), 1e-12);

  add('split', { w: 704, h: 340, label: 'Flow behind a cylinder at a Reynolds number of 100: the streamwise velocity at one moment is the sum of its mean over time and a fluctuation with rows of alternating vortices.', draw() {
    const m = WAKE.part(WAKE.mean, 0), u = WAKE.part(WAKE.at(1), 0), v = WAKE.part(WAKE.at(1), 1), all = m.map((x, i) => 1 - x - u[i]), k = 32; return text([14, 20], 'One moment: 1 − u/U', { cls: 'state' }) + field(14, 30, k, all, 1.2) + text([370, 20], 'Mean: 1 − ū/U', { cls: 'state' }) + field(370, 30, k, m.map(x => 1 - x), 1.2) + text([14, 190], 'Fluctuation u′/U', { cls: 'state' }) + field(14, 200, k, u, 0.45) + text([370, 190], 'Fluctuation v′/U', { cls: 'state' }) + field(370, 200, k, v, 0.6); } });

  add('modes', { w: 704, h: 470, label: 'The first four modes of the cylinder wake, each as the crosswise velocity, and their coefficients over two shedding periods. Modes 1 and 2 look alike, shifted along the flow, and oscillate a quarter period apart. Modes 3 and 4 have half the wavelength and twice the frequency.', draw() {
    let s = ''; [0, 1, 2, 3].forEach(j => { const x = j % 2 ? 370 : 14, y = j < 2 ? 30 : 190, g = WAKE.part(phi(j), 1); s += text([x, y - 10], `Mode ${j + 1}, v component: ${f(100 * LAM[j] / ALL, 1)}%`, { cls: 'state' }) + field(x, y, 32, g, big(g), true); });
    [[0, 1, 40], [2, 3, 396]].forEach(([a, b, x]) => { const A = a ? 0.4 : 2, F = frame({ x0: x, y0: 346, w: 294, h: 80, xmin: 0, xmax: 2 * T, ymin: -A, ymax: A, xt: [0, 4, 8], yt: [-A, 0, A], fy: v => f(v, a ? 1 : 0), xlab: 'tU/D', dx: 30 }), t = range(0, 90, 1).map(i => i * 2 * T / 90); s += F.svg + F.curve(t.map(q => [q, coef(a, q)]), 'accent', 2.2) + F.curve(t.map(q => [q, coef(b, q)]), 'exp', 2.2) + text([x + 262, 340], `a${'₁₃'[a / 2]}`, { c: 'accent' }) + text([x + 280, 340], `a${'₂₄'[a / 2]}`, { c: 'exp' }); }); return s; } });

  add('energy', { w: 340, h: 250, label: 'Share of the kinetic energy in each mode of the cylinder wake on a logarithmic scale. The points come in pairs, each pair far below the one before it.', draw() {
    const F = frame({ x0: 48, y0: 14, w: 280, h: 190, xmin: 0, xmax: 12.7, ymin: -6, ymax: 0, xt: range(1, 12, 1), yt: [-6, -4, -2, 0], fy: pow, xlab: 'mode j', ylab: 'share of the energy', dx: 40 }); let s = F.svg; LAM.slice(0, 12).forEach((l, j) => { s += dot([F.X(j + 1), F.Y(log10(l / ALL))], j < 2 ? 'accent' : j < 6 ? 'exp' : 'mach', 5); }); return s; } });

  add('rebuild', { w: 704, h: 420, label: 'The crosswise velocity of the cylinder wake at a chosen time, the same flow rebuilt from a chosen number of modes, their difference, and the path of the first two coefficients, a circle.',
    specs: [{ k: 'r', label: 'Modes r', unit: '', min: 0, max: 8, step: 1, v: 2, dec: 0 }, { k: 't', label: 'Time tU/D', unit: '', min: 0, max: 12, step: 0.25, v: 1, dec: 2 }],
    draw(S0) {
      const x = WAKE.at(S0.t), R = range(0, S0.r - 1, 1), a = R.map(j => NU.dot(S.U(j), x)), y = R.length ? NU.mix(R.map(S.U), a) : x.map(() => 0), d = x.map((v, i) => v - y[i]), k = 31, e = sqrt(NU.dot(d, d) / NU.dot(x, x));
      let s = text([14, 20], 'v′/U', { cls: 'state' }) + field(14, 28, k, WAKE.part(x, 1), 0.6) + text([14, 176 - 6], `rebuilt from ${S0.r} mode${S0.r === 1 ? '' : 's'}`, { cls: 'state' }) + field(14, 178, k, WAKE.part(y, 1), 0.6) + text([14, 322], 'what is missing, colors 5 times stronger', { cls: 'state' });
      s += field(14, 330, 20, WAKE.part(d, 1), 0.12); const F = frame({ x0: 440, y0: 28, w: 226, h: 226, xmin: -2.2, xmax: 2.2, ymin: -2.2, ymax: 2.2, xt: [-2, -1, 0, 1, 2], yt: [-2, -1, 0, 1, 2], fx: v => f(v, 0), fy: v => f(v, 0), xlab: 'a₁', ylab: 'a₂', dx: 30 });
      s += F.svg + F.curve(range(0, 60, 1).map(i => [coef(0, i * T / 60), coef(1, i * T / 60)]), 'mach', 1.8) + dot([F.X(coef(0, S0.t)), F.Y(coef(1, S0.t))], 'accent', 6);
      return s + rows(416, 326, 262, [['Energy in r modes', f(100 * share(S0.r), 2) + '%', 'accent'], ['Error at this moment', f(100 * e, 1) + '%'], ['Numbers for one snapshot', S0.r ? `${S0.r}, not ${2 * WAKE.n}` : '0']], 30);
    } });

  /* ---------- spectral POD of two waves with noise ---------- */
  let spod = null; const F1 = 6 / 64, F2 = 14 / 64;
  function waves() {
    if (spod) return spod; const n = 32, N = 2048, L = 64, g = NU.normal(5), Q = Array.from({ length: N }, () => new Float64Array(n)), amp = [[0, 0], [0, 0]], keep = 0.97, kick = sqrt(1 - keep * keep) * 0.7071;
    for (let b = -200; b < N; b++) { amp.forEach(a => { a[0] = keep * a[0] + kick * g(); a[1] = keep * a[1] + kick * g(); }); if (b < 0) continue; for (let i = 0; i < n; i++) { let v = 0.3 * g(); [[F1, 1], [F2, 1.7]].forEach(([fr, k], q) => { const th = 2 * PI * (k * i / n - fr * b); v += sqrt(2) * (amp[q][0] * cos(th) - amp[q][1] * sin(th)); }); Q[b][i] = v; } }
    const B = 2 * N / L - 1, win = Array.from({ length: L }, (_, i) => sin(PI * (i + 0.5) / L) ** 2), norm = win.reduce((a, x) => a + x * x, 0), psd = [], lam = [];
    const C = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => Q.reduce((s, q) => s + q[i] * q[j], 0) / N)), E = NU.symmetric(C), a1 = Q.map(q => q.reduce((s, v, i) => s + v * E.V[i][0], 0));
    for (let m = 1; m < L / 2; m++) {
      const c = win.map((w, i) => w * cos(2 * PI * m * i / L)), s = win.map((w, i) => -w * sin(2 * PI * m * i / L)), P = [], R = Array.from({ length: 2 * n }, () => new Float64Array(2 * n)); let one = 0;
      for (let b = 0; b < B; b++) { const o = b * L / 2, re = new Float64Array(n), im = new Float64Array(n); let ar = 0, ai = 0; for (let i = 0; i < L; i++) { const q = Q[o + i]; for (let j = 0; j < n; j++) { re[j] += c[i] * q[j]; im[j] += s[i] * q[j]; } ar += c[i] * a1[o + i]; ai += s[i] * a1[o + i]; } P.push([re, im]); one += ar * ar + ai * ai; }
      P.forEach(([re, im]) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = re[i] * re[j] + im[i] * im[j], q = im[i] * re[j] - re[i] * im[j]; R[i][j] += p; R[i + n][j + n] += p; R[i + n][j] += q; R[i][j + n] -= q; } });      // a complex Hermitian matrix as a real one of twice the size: every eigenvalue appears twice
      const l = NU.symmetric(R).l.map(x => 2 * x / (B * norm)); lam.push([m / L, l[0], l[2]]); psd.push([m / L, 2 * one / (B * norm)]);
    }
    return (spod = { lam, psd, pod: E.l, B });
  }
  add('spod', { w: 704, h: 270, label: 'Two waves of different frequency in noise. Left: the spectrum of the first coefficient of ordinary POD has two peaks. Right: the first eigenvalue of spectral POD against frequency has a peak at each frequency, and the second one stays low.', draw() {
    const Z = waves(), one = (x0, title) => frame({ x0, y0: 30, w: 270, h: 184, xmin: 0, xmax: 0.5, ymin: -1, ymax: 3, xt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yt: [-1, 0, 1, 2, 3], fx: v => f(v, 1), fy: pow, xlab: 'frequency', dx: 40 }), A = one(50), B = one(416), lg = l => l.map(q => [q[0], max(-1, log10(q[1]))]);
    return text([50, 20], 'Spectrum of a₁, ordinary POD', { cls: 'state' }) + A.svg + A.curve(lg(Z.psd), 'mach', 2.4) + text([416, 20], 'Eigenvalues of spectral POD', { cls: 'state' }) + B.svg + B.curve(lg(Z.lam), 'accent', 2.6) + B.curve(lg(Z.lam.map(q => [q[0], q[2]])), 'exp', 2) + text([B.X(0.27), B.Y(2.4)], 'first', { c: 'accent' }) + text([B.X(0.33), B.Y(-0.75)], 'second', { c: 'exp' }) + text([A.X(0.06), A.Y(2.75)], 'both waves in one mode', { c: 'mach' }); } });

  // the largest velocity error at any point over one period, with r modes; r = 0 gives the largest fluctuation. center = the largest u' on the centerline
  const local = { peak: r => { let e = 0; for (let k = 0; k < 48; k++) { const x = WAKE.at(k * T / 48), R = range(0, r - 1, 1), y = r ? NU.mix(R.map(S.U), R.map(j => NU.dot(S.U(j), x))) : x.map(() => 0); for (let i = 0; i < x.length; i += 2) e = max(e, Math.hypot(x[i] - y[i], x[i + 1] - y[i + 1])); } return e; }, get center() { let e = 0; for (let k = 0; k < 48; k++) { const x = WAKE.at(k * T / 48); for (let i = 0; i < WAKE.nx; i++) e = max(e, abs(x[2 * ((WAKE.ny - 1) / 2 * WAKE.nx + i)])); } return e; } };
  FIG.pod = { local, LAM, ALL, share, coef, waves, T, M, W, F1, F2 };
})();
