/* Figures of the section on thin airfoil theory. Uses fig.js (FIG) and airfoil.js (AF). Lengths in chords, speeds in V∞. */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, acos, sqrt, abs, min, max, sign, tan } = Math, RD = 180 / PI, mid = { at: 'middle' };

  /* ---------- thin airfoil theory with a plain flap, δ in radians, to first order in δ ---------- */
  const flapTheory = (alpha, xh, d) => { const t = acos(1 - 2 * xh), tau = 1 - (t - sin(t)) / PI, dcm = -d / 2 * sin(t) * (1 - cos(t));
    // γ/V∞ of the flap alone: its A0 term and the closed form of its sine series
    const A0 = d * (PI - t) / PI, g = q => 2 * (alpha + A0) * (1 + cos(q)) / sin(q) + 2 * d / PI * Math.log(max(1e-9, abs(sin((q + t) / 2))) / max(1e-9, abs(sin((q - t) / 2))));
    return { th: t, tau, cl: 2 * PI * (alpha + tau * d), dcl: 2 * PI * tau * d, dcm, gamma: g }; };

  /* ---------- the model ---------- */
  add('model', { w: 704, h: 250, label: 'Thin airfoil theory. A row of clockwise vortices on the chord line stands for the vortex sheet. The camber line lies above it. The freestream meets the chord at the angle alpha, and the velocity normal to the camber line is zero.', draw() {
    const z = x => 4 * 0.13 * x * (1 - x), P = x => [150 + 460 * x, 176 - 460 * z(x)], c = range(0, 1, 0.025).map(P); let s = '';
    s += line(P(0), P(1), 'mach', 1.4, '6 5') + poly(c, 'accent', 3);
    for (let i = 1; i < 16; i++) { const x = 150 + 460 * i / 16; s += ring([x, 176], 9, 'exp', 1.5) + arrow([x - 3, 167], [x + 5, 167], 'exp', 1.2, 6); }
    s += arrow([34, 214], [122, 186], 'stream', 2.6) + text([30, 238], 'V∞, at the angle α to the chord', { c: 'stream' });
    const q = P(0.28), d = 4 * 0.13 * (1 - 0.56), n = [-d / Math.hypot(1, d), -1 / Math.hypot(1, d)];
    s += arrow(q, [q[0] + 62 * n[0], q[1] + 62 * n[1]], 'ink', 2.2) + dot(q, 'ink', 4) + text([q[0] - 4, q[1] - 68], 'no flow through the camber line', mid);
    s += text([470, 98], 'camber line z(x)', { c: 'accent' }) + text([400, 212], 'vortex sheet γ(x) on the chord line', { c: 'exp', at: 'middle' }) + text([628, 181], 'x') + text([150, 202], '0', { cls: 'tick', at: 'middle' }) + text([612, 202], 'c', { cls: 'tick', at: 'middle' });
    return s; } });

  /* ---------- the jump across the sheet ---------- */
  add('sheet', { w: 340, h: 214, label: 'A short piece of the vortex sheet seen from its edge, inside a flat rectangle. The velocity just above it, u upper, is larger than the velocity just below it, u lower.', draw() {
    let s = ''; for (let i = 0; i < 9; i++) { const x = 34 + 34 * i; s += ring([x, 108], 10, 'exp', 1.6) + arrow([x - 3, 98], [x + 5, 98], 'exp', 1.3, 6); }
    s += `<rect x="92" y="78" width="156" height="60" style="fill:none;stroke:var(--ink)" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    s += arrow([110, 62], [236, 62], 'exp', 2.6) + text([170, 48], 'u upper, just above', { c: 'exp', at: 'middle' }) + arrow([110, 156], [176, 156], 'comp', 2.6) + text([170, 180], 'u lower, just below', { c: 'comp', at: 'middle' });
    return s + text([170, 206], 'Γ of the rectangle = γ ds', mid); } });

  /* ---------- x = c/2 (1 - cos θ) ---------- */
  add('theta', { w: 340, h: 214, label: 'A half circle over the chord. Equal steps of the angle theta along the half circle project to points on the chord that crowd together at both edges.', draw() {
    const R = 132, c = [170, 166], at = t => [c[0] - R * cos(t), c[1] - R * sin(t)]; let s = poly(range(0, 60, 1).map(i => at(PI * i / 60)), 'mach', 1.4);
    s += line([38, 166], [302, 166], 'body', 2.4); for (let i = 0; i <= 12; i++) { const p = at(PI * i / 12); s += line(p, [p[0], 166], 'line', 1.2) + dot(p, 'exp', 3) + dot([p[0], 166], 'accent', 3.6); }
    s += line(c, at(PI / 3), 'exp', 1.8) + poly(range(0, 12, 1).map(i => { const t = PI / 36 * i; return [c[0] - 34 * cos(t), c[1] - 34 * sin(t)]; }), 'exp', 1.8) + text([124, 146], 'θ', { c: 'exp', at: 'end', halo: true });
    s += text([38, 188], 'x = 0', mid) + text([302, 188], 'x = c', mid) + text([24, 154], 'θ = 0', { c: 'exp', at: 'middle' }) + text([318, 154], 'θ = π', { c: 'exp', at: 'middle' });
    return s + text([170, 208], 'equal steps of θ, unequal steps of x', mid); } });

  /* ---------- the camber line, its vortex sheet, the load and the lift curve ---------- */
  const angle = v => f(v, abs(2 * v - Math.round(2 * v)) < 1e-9 ? 1 : 2);      // the steps of the slider with one digit, the zero-lift angle with two
  add('load', { w: 704, h: 440, go: { label: 'Zero lift', title: 'Set the angle of attack at which this airfoil has no lift', to: S => ({ a: AF.thin(0, S.m / 100, S.p).a0 * RD }) }, label: 'A camber line at an angle of attack with circles for the strength of its vortex sheet and an arrow for the lift at the center of pressure; the load along the chord with its two parts; the lift curve beside that of a symmetric airfoil; and the coefficients.',
    specs: [{ k: 'a', label: 'Angle of attack α', unit: '°', min: -6, max: 12, step: 0.5, v: 4, show: v => angle(v) + '°' }, { k: 'm', label: 'Largest camber m', unit: '% of c', min: 0, max: 8, step: 0.1, v: 2, dec: 1 }, { k: 'p', label: 'Its position p', unit: 'x/c', min: 0.2, max: 0.8, step: 0.01, v: 0.4, dec: 2 }],
    draw(S) {
      const a = S.a / RD, m = S.m / 100, T = AF.thin(a, m, S.p), F = AF.naca(m, S.p, 0.1), ox = 130, c = 360, oy = 106, put = (x, z) => [ox + c * (0.25 + (x - 0.25) * cos(a) + z * sin(a)), oy - c * (z * cos(a) - (x - 0.25) * sin(a))];
      let s = line(put(0, 0), put(1, 0), 'mach', 1.4, '6 5') + poly(range(0, 60, 1).map(i => put(i / 60, F.zc(i / 60))), 'accent', 3.2);
      for (let i = 0; i < 18; i++) { const t = PI * (i + 0.5) / 18, x = (1 - cos(t)) / 2, g = T.gamma(t) * sin(t) / 2 * PI / 18, r = min(18, 32 * sqrt(abs(g))); if (r > 1.5) s += ring(put(x, F.zc(x)), r, g > 0 ? 'exp' : 'comp', 1.6); }
      s += arrow([14, oy], [76, oy], 'stream', 2.6) + text([14, oy - 12], 'V∞', { c: 'stream' });
      const lift = abs(T.cl) > 1e-9, on = lift && T.xcp > -0.1 && T.xcp < 1.1;
      if (on) { const q = put(T.xcp, 0), L = sign(T.cl) * min(76, 20 + 56 * abs(T.cl)); s += arrow(q, [q[0], q[1] - L], 'ink', 3) + text([q[0] + 9, q[1] - L + (L > 0 ? 6 : 4)], 'L′ at the center of pressure', { halo: true }); }
      else s += text([ox + c / 2, 24], lift ? `${abs(T.cl) < 0.05 ? 'Little lift: ' : ''}center of pressure ${T.xcp > 1 ? 'behind' : 'ahead of'} the airfoil` : abs(T.cm) > 1e-9 ? 'No lift: only a couple is left' : 'No lift and no moment, so no center of pressure', mid);
      s += text([14, 22], `α = ${angle(S.a)}°   m = ${f(S.m, 1)}%   p = ${f(S.p, 2)}`, { cls: 'state' });
      const P = frame({ x0: 50, y0: 194, w: 292, h: 200, xmin: 0, xmax: 1, ymin: -2, ymax: 6, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(-2, 6, 2), fy: v => f(v, 0), xlab: 'x/c', ylab: 'load 2γ/V∞', dx: 28 });
      const pts = fn => range(0, 200, 1).map(i => { const t = PI * (0.004 + 0.996 * i / 200); return [(1 - cos(t)) / 2, 2 * fn(min(t, PI - 1e-7))]; });
      s += P.svg + P.curve(pts(T.first), 'mach', 2, '6 5') + P.curve(pts(T.rest), 'exp', 2) + P.curve(pts(T.gamma), 'accent', 2.8);
      s += line([176, 210], [198, 210], 'accent', 2.8) + text([204, 214], 'total', { cls: 'axlab' }) + line([176, 228], [198, 228], 'mach', 2, '6 5') + text([204, 232], 'from A₀ (contains α)', { cls: 'axlab' }) + line([176, 246], [198, 246], 'exp', 2) + text([204, 250], 'from A₁, A₂, …', { cls: 'axlab' });
      const Q = frame({ x0: 394, y0: 194, w: 128, h: 200, xmin: -8, xmax: 12, ymin: -1, ymax: 2.5, xt: [-5, 0, 5, 10], yt: range(-1, 2.5, 0.5), fx: v => f(v, 0), fy: v => f(v, 1), xlab: 'α (degrees)', ylab: 'lift coefficient', dx: 34 }), curve = z => range(-8, 12, 0.5).map(d => [d, 2 * PI * (d / RD - z)]);
      s += Q.svg + line([Q.X(0), Q.Y(-1)], [Q.X(0), Q.Y(2.5)], 'mach', 1.2) + Q.curve(curve(0), 'mach', 1.6, '6 5') + Q.curve(curve(T.a0), 'accent', 2.6); if (T.a0 * RD > -8) s += dot([Q.X(T.a0 * RD), Q.Y(0)], 'accent', 4, true); s += dot([Q.X(S.a), Q.Y(T.cl)], 'accent', 5.5);
      return s + rows(544, 210, 150, [['A₀', f(T.A[0], 4)], ['A₁', f(T.A[1], 4)], ['A₂', f(T.A[2], 4)], ['cₗ', f(T.cl, 3), 'accent'], ['α at zero lift', f(T.a0 * RD, 2) + '°'], ['cₘ about c/4', f(T.cm, 3), 'accent'], ['x/c of the CP', lift ? f(T.xcp, abs(T.xcp) < 10 ? 3 : 0) : 'none']], 27);
    } });

  /* ---------- the flap ---------- */
  add('flap', { w: 704, h: 370, label: 'A symmetric airfoil with a plain flap, the load along the chord with a peak at the hinge, and the flap effectiveness tau against the size of the flap.',
    specs: [{ k: 'd', label: 'Flap angle δ, down', unit: '°', min: -10, max: 15, step: 0.5, v: 10, dec: 1 }, { k: 'E', label: 'Flap chord E', unit: '% of c', min: 5, max: 50, step: 1, v: 20, dec: 0 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: -4, max: 8, step: 0.5, v: 0, dec: 1 }],
    draw(S) {
      const d = S.d / RD, xh = 1 - S.E / 100, a = S.a / RD, T = flapTheory(a, xh, d), ox = 160, c = 360, oy = 82, put = (x, z) => [ox + c * (0.25 + (x - 0.25) * cos(a) + z * sin(a)), oy - c * (z * cos(a) - (x - 0.25) * sin(a))];
      const turn = (x, z) => (x <= xh ? [x, z] : [xh + (x - xh) * cos(d) + z * sin(d), z * cos(d) - (x - xh) * sin(d)]), F = AF.naca(0, 0.4, 0.1).outline(120).map(q => put(...turn(...q)));
      let s = area(F, 'soft', 'mach', 1.4) + line(put(0, 0), put(1, 0), 'mach', 1.2, '6 5') + poly([put(0, 0), put(xh, 0), put(...turn(1, 0))], 'accent', 3) + dot(put(xh, 0), 'accent', 5, true);
      s += arrow([24, oy], [100, oy], 'stream', 2.6) + text([24, oy - 12], 'V∞', { c: 'stream' }) + text([14, 22], `δ = ${f(S.d, 1)}°   E = ${f(S.E, 0)}%   α = ${f(S.a, 1)}°`, { cls: 'state' });
      const P = frame({ x0: 50, y0: 166, w: 292, h: 158, xmin: 0, xmax: 1, ymin: -2, ymax: 4, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(-2, 4, 1), fy: v => f(v, 0), xlab: 'x/c', ylab: 'load 2γ/V∞', dx: 28 });
      s += P.svg + P.curve(range(0, 300, 1).map(i => { const t = PI * (0.004 + 0.995 * i / 300); return [(1 - cos(t)) / 2, 2 * T.gamma(t)]; }), 'accent', 2.6) + line([P.X(xh), P.Y(-2)], [P.X(xh), P.Y(4)], 'mach', 1.2, '3 4') + text([P.X(xh) - 6, P.Y(4) + 16], 'hinge', { cls: 'axlab', at: 'end', halo: true });
      const Q = frame({ x0: 394, y0: 166, w: 128, h: 158, xmin: 0, xmax: 50, ymin: 0, ymax: 1, xt: [0, 25, 50], yt: range(0, 1, 0.25), fy: v => f(v, 2), xlab: 'E (% of c)', ylab: 'effectiveness τ', dx: 36 });
      s += Q.svg + Q.curve(range(0, 50, 1).map(e => [e, flapTheory(0, 1 - e / 100, 0).tau]), 'accent', 2.6) + Q.curve([[0, 0], [50, 0.5]], 'mach', 1.4, '6 5') + dot([Q.X(S.E), Q.Y(T.tau)], 'accent', 5.5) + text([Q.X(49), Q.Y(0.36)], 'τ = E', { cls: 'axlab', at: 'end', halo: true });
      return s + rows(544, 184, 150, [['Effectiveness τ', f(T.tau, 3), 'accent'], ['Δcₗ of the flap', f(T.dcl, 3)], ['cₗ', f(T.cl, 3), 'accent'], ['Δcₘ about c/4', f(T.dcm, 3), 'accent']], 30);
    } });

  /* ---------- measurement: NACA 0012 ---------- */
  /* C. L. Ladson, NASA TM 4074 (1988), Re = 6 million, M = 0.15, transition fixed with 120 grit: [α in degrees, cl, cd] */
  const FORCE = LADSON.all;
  let solved = {}; const panel = t => solved[t] || (solved[t] = AF.panels(AF.naca(0, 0.4, t / 100).outline(120)));
  add('data', { w: 704, h: 372, label: 'Lift coefficient of the NACA 0012 against the angle of attack from thin airfoil theory, a panel method and a wind-tunnel test that stalls near 17 degrees, and the lift slope of symmetric airfoils against their thickness.',
    specs: [{ k: 't', label: 'Thickness in the panel method', unit: '% of c', min: 2, max: 20, step: 1, v: 12, dec: 0 }],
    draw(S) {
      const B = panel(S.t), P = frame({ x0: 50, y0: 40, w: 400, h: 286, xmin: -6, xmax: 20, ymin: -0.8, ymax: 2.4, xt: [-5, 0, 5, 10, 15, 20], yt: range(-0.5, 2, 0.5), fx: v => f(v, 0), fy: v => f(v, 1), xlab: 'α (degrees)', ylab: 'lift coefficient', dx: 34 }), A = range(-6, 20, 0.5);
      let s = text([50, 24], 'NACA 0012: theory and measurement', { cls: 'state' }) + P.svg + P.curve(A.map(d => [d, 2 * PI * d / RD]), 'accent', 2.6) + P.curve(A.map(d => [d, B.at(d / RD).cl]), 'exp', 2.2, '7 5');
      FORCE.forEach(q => { s += dot([P.X(q[0]), P.Y(q[1])], 'ink', 4, true); }); s += text([P.X(18.6), P.Y(0.98)], 'stall', { at: 'middle', halo: true });
      s += line([66, 58], [90, 58], 'accent', 2.6) + text([96, 62], 'thin airfoil theory, 2πα', { cls: 'axlab', halo: true }) + line([66, 77], [90, 77], 'exp', 2.2, '7 5') + text([96, 81], `panel method, ${f(S.t, 0)}% thick`, { cls: 'axlab', halo: true }) + dot([78, 96], 'ink', 4, true) + text([96, 100], 'measured, 12% thick', { cls: 'axlab', halo: true });
      const slope = t => (panel(t).at(2 / RD).cl - panel(t).at(-2 / RD).cl) / 4, Q = frame({ x0: 516, y0: 40, w: 172, h: 130, xmin: 0, xmax: 20, ymin: 0.1, ymax: 0.14, xt: [0, 10, 20], yt: range(0.1, 0.14, 0.01), fy: v => f(v, 2), xlab: 'thickness (% of c)', ylab: 'slope per degree', dx: 42 });
      s += Q.svg + Q.curve([[0, 2 * PI / RD], [20, 2 * PI / RD]], 'accent', 2.4) + Q.curve([[0, 2 * PI / RD], ...[4, 8, 12, 16, 20].map(t => [t, slope(t)])], 'exp', 2.2, '7 5') + dot([Q.X(S.t), Q.Y(slope(S.t))], 'exp', 5) + line([Q.X(12), Q.Y(0.1)], [Q.X(12), Q.Y(MEASURED) + 5], 'mach', 1.2, '3 4') + dot([Q.X(12), Q.Y(MEASURED)], 'ink', 4, true) + text([Q.X(12) + 5, Q.Y(0.1025)], 'tested', { cls: 'axlab', halo: true });
      return s + rows(486, 240, 206, [['Theory, per degree', f(2 * PI / RD, 4), 'accent'], [`Panels, ${f(S.t, 0)}% thick`, f(slope(S.t), 4), 'exp'], ['Measured, 12% thick', f(MEASURED, 4)]], 30);
    } });
  // least-squares slope of the measured lift between −4° and 8°, per degree
  const LIN = FORCE.filter(q => q[0] > -4.1 && q[0] < 8.2), MEASURED = (() => { const n = LIN.length, x = LIN.reduce((s, q) => s + q[0], 0) / n, y = LIN.reduce((s, q) => s + q[1], 0) / n; return LIN.reduce((s, q) => s + (q[0] - x) * (q[1] - y), 0) / LIN.reduce((s, q) => s + (q[0] - x) ** 2, 0); })();

  /* ---------- leading-edge suction ---------- */
  add('suction', { w: 340, h: 216, label: 'A flat plate at an angle of attack. The pressure force N is normal to the plate and leans backward. The suction S at the leading edge points forward along the plate. Their sum L is normal to the freestream.', draw() {
    const a = 0.3, O = [128, 132], P = r => [O[0] + r * cos(a), O[1] + r * sin(a)], le = P(-82), te = P(180); let s = line(le, te, 'body', 5) + arrow([14, 190], [84, 190], 'stream', 2.6) + text([14, 210], 'V∞', { c: 'stream' });
    const N = 112, n = [O[0] + N * sin(a), O[1] - N * cos(a)], S = N * tan(a) * 1, u = [n[0] - S * cos(a), n[1] - S * sin(a)];
    s += arrow(O, n, 'comp', 2.6) + text([n[0] + 8, n[1] + 14], 'N, from the pressure', { c: 'comp' }) + arrow(n, u, 'exp', 2.6) + text([(n[0] + u[0]) / 2 + 4, u[1] - 6], 'S', { c: 'exp', at: 'middle' }) + arrow(O, [u[0], u[1]], 'ink', 3) + text([u[0] - 8, u[1] + 40], 'L′', { at: 'end' });
    s += arrow(le, [le[0] - 34 * cos(a), le[1] - 34 * sin(a)], 'exp', 2.6) + text([le[0] - 30, le[1] - 20], 'S', { c: 'exp', at: 'middle' }) + poly(range(0, 10, 1).map(i => [te[0] - 90 * cos(a) - 0 + 0, te[1] - 90 * sin(a)]).slice(0, 1).concat([[te[0], te[1] - 90 * sin(a)]]), 'mach', 1.2, '5 4') + text([te[0] - 26, te[1] - 32], 'α', mid);
    return s; } });

  FIG.thin = { flapTheory, FORCE, MEASURED, LIN };
})();
