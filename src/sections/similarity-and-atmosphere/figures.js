/* Figures of the section on similarity and the atmosphere. Uses fig.js (FIG), airfoil.js (AF) and atmosphere.js (ATM). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add, DASHED } = FIG, { PI, sin, cos, sqrt, log10, min, max, hypot, abs } = Math, mid = { at: 'middle' };

  /* ---------- a large and a small airfoil in similar flows ---------- */
  add('scale', { w: 704, h: 236, label: 'Two airfoils of the same shape and at the same angle of attack, a large one for the airplane and a small one for the model. The streamlines around them have the same shape.', draw() {
    const a = 6 * PI / 180, F = AF.naca(0.02, 0.4, 0.12), P = AF.panels(F.outline(60)).at(a), turn = ([x, y]) => [(x - 0.4) * cos(a) + y * sin(a), y * cos(a) - (x - 0.4) * sin(a)], back = ([x, y]) => [0.4 + x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)], lines = [];
    // velocity in coordinates with a level stream
    const vel = p => { const [u, v] = P.vel(...back(p)); return [u * cos(a) + v * sin(a), v * cos(a) - u * sin(a)]; };
    for (let i = 0; i < 9; i++) { let p = [-0.75, 0.42 - 0.1 * i - 0.03]; const l = [p]; while (p[0] < 0.95 && l.length < 90) { const u = vel(p), s = hypot(...u), q = [p[0] + 0.0125 * u[0] / s, p[1] + 0.0125 * u[1] / s], w = vel(q), t = hypot(...w); p = [p[0] + 0.025 * w[0] / t, p[1] + 0.025 * w[1] / t]; l.push(p); } lines.push(l); }
    const body = F.outline(60).map(turn), one = (o, k) => { const to = ([x, y]) => [o[0] + k * x, o[1] - k * y]; return lines.map(l => poly(l.map(to), 'stream', 1.4)).join('') + area(body.map(to), 'soft', 'body', 2.2); };
    return one([200, 100], 240) + one([575, 100], 96) + text([190, 218], 'airplane: V, c, ρ, μ, a', mid) + text([575, 172], 'model: other V, c, ρ, μ, a', mid) + text([575, 192], 'same shape, same α', { cls: 'tick', at: 'middle' }) + text([575, 218], 'Re and M equal: same coefficients', { at: 'middle', c: 'accent' }); } });

  /* ---------- a slice of air at rest ---------- */
  add('slice', { w: 340, h: 214, label: 'A flat slice of air of height dh. The pressure p pushes up on its lower side, p plus dp pushes down on its upper side, and its weight per area rho g dh acts down.', draw() {
    let s = area([[70, 82], [250, 82], [250, 132], [70, 132]], 'soft', 'body', 2); [100, 160, 220].forEach(x => { s += arrow([x, 174], [x, 136], 'comp', 2.4) + arrow([x, 46], [x, 78], 'exp', 2.4); });
    return s + text([160, 194], 'p', { c: 'comp', at: 'middle' }) + text([160, 36], 'p + dp', { c: 'exp', at: 'middle' }) + arrow([160, 96], [160, 124], 'accent', 2.6) + text([170, 114], 'ρg₀ dh', { c: 'accent' }) + line([264, 82], [280, 82], 'mach', 1.2) + line([264, 132], [280, 132], 'mach', 1.2) + arrow([272, 112], [272, 83], 'ink', 1.4, 7) + arrow([272, 102], [272, 131], 'ink', 1.4, 7) + text([284, 112], 'dh') + arrow([30, 180], [30, 40], 'mach', 1.8) + text([38, 48], 'h'); } });

  /* ---------- the profiles ---------- */
  add('atmos', { w: 704, h: 300, label: 'The standard atmosphere up to 25 kilometers. Temperature falls from 288 to 217 kelvin at 11 km, stays constant to 20 km and then rises slowly. Pressure and density fall to about a tenth at 17 to 18 km. Speed of sound and viscosity follow the temperature.', draw() {
    const H = range(0, 25, 0.5), base = ATM.at(0), g = (x0, xmin, xmax, xt, xlab, yl) => frame({ x0, y0: 12, w: 270, h: 236, xmin, xmax, ymin: 0, ymax: 25, xt, yt: range(0, 25, 5), xlab, ylab: yl, dx: 32 });
    const A = g(52, 200, 300, [200, 220, 240, 260, 280, 300], 'temperature T, K', 'altitude h, km'), B = g(410, 0, 1.2, [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], 'ratio to the sea-level value', ''); let s = A.svg + B.svg;
    s += poly(H.map(h => [A.X(ATM.at(1000 * h).T), A.Y(h)]), 'accent', 2.8) + line([A.X(200), A.Y(11)], [A.X(300), A.Y(11)], 'mach', 1.2, '5 4') + text([A.X(298), A.Y(11) - 6], 'tropopause, 11 km', { at: 'end', cls: 'tick', halo: true }) + text([A.X(298), A.Y(5)], '−6.5 K per km', { at: 'end', c: 'accent', halo: true }) + text([A.X(222), A.Y(15.5)], 'constant', { c: 'accent', halo: true });
    for (const [k, c, d] of [['p', 'exp', ''], ['rho', 'comp', ''], ['a', 'accent', ''], ['mu', 'stream', '7 4']]) s += poly(H.map(h => [B.X(ATM.at(1000 * h)[k] / base[k]), B.Y(h)]), c, 2.6, d);
    return s + text([B.X(0.37), B.Y(11.2)], 'density', { c: 'comp', halo: true }) + text([B.X(0.03), B.Y(4)], 'pressure', { c: 'exp', halo: true }) + text([B.X(0.78), B.Y(17)], 'viscosity', { c: 'stream', at: 'end', halo: true }) + text([B.X(0.89), B.Y(21)], 'speed of sound', { c: 'accent', halo: true }); } });

  /* ---------- the layers up to 85 km ---------- */
  add('upper', { w: 704, h: 264, label: 'The standard atmosphere up to 85 kilometers. The temperature falls from 288 to 217 kelvin at 11 km, is constant to 20 km, rises to 271 kelvin at 47 km, is constant to 51 km and falls to 187 kelvin at the top. On a scale in powers of ten, pressure and density fall almost along a straight line, to a few millionths of their values at sea level.', draw() {
    const H = [...range(0, 84, 1), ATM.TOP / 1000], base = ATM.at(0), g = (x0, w, xmin, xmax, xt, xlab, yl, fx) => frame({ x0, y0: 12, w, h: 200, xmin, xmax, ymin: 0, ymax: 90, xt, yt: range(0, 90, 10), xlab, ylab: yl, dx: 32, fx });
    const A = g(52, 320, 180, 300, [180, 200, 220, 240, 260, 280, 300], 'temperature T, K', 'altitude h, km'), B = g(420, 270, -6, 0, [-6, -5, -4, -3, -2, -1, 0], 'ratio to the sea-level value', '', e => ['10⁻⁶', '10⁻⁵', '10⁻⁴', '10⁻³', '10⁻²', '10⁻¹', '1'][e + 6]); let s = A.svg + B.svg;
    [11, 20, 32, 47, 51, 71].forEach(h => { s += line([A.X(180), A.Y(h)], [A.X(300), A.Y(h)], 'mach', 1.1, '5 4'); });
    s += poly(H.map(h => [A.X(ATM.at(1000 * h).T), A.Y(h)]), 'accent', 3); for (const [k, c] of [['p', 'exp'], ['rho', 'comp']]) s += poly(H.map(h => [B.X(log10(ATM.at(1000 * h)[k] / base[k])), B.Y(h)]), c, 2.6);
    [[3, 'troposphere', 182, 'start'], [27, 'stratosphere', 298, 'end'], [60, 'mesosphere', 298, 'end']].forEach(([h, t, x, at]) => { s += text([A.X(x) + (at === 'start' ? 4 : -4), A.Y(h)], t, { at, halo: true }); });
    return s + text([A.X(182) + 4, A.Y(42)], 'ozone absorbs', { cls: 'tick', halo: true, c: 'accent' }) + text([A.X(182) + 4, A.Y(34.5)], 'ultraviolet light', { cls: 'tick', halo: true, c: 'accent' }) + text([B.X(-2.9), B.Y(38)], 'pressure', { c: 'exp', at: 'end', halo: true }) + text([B.X(-2.1), B.Y(38)], 'density', { c: 'comp', halo: true }); } });

  /* ---------- live: flight and model in the plane of Re and M ---------- */
  add('live', { w: 704, h: 366, label: 'Mach number against Reynolds number on a logarithmic scale, with one point for the airplane in flight and one for its model in a sea-level tunnel at the same speed.',
    specs: [{ k: 'h', label: 'Altitude', unit: 'km', min: 0, max: 20, step: 0.5, v: 9, dec: 1 }, { k: 'V', label: 'Speed', unit: 'm/s', min: 20, max: 280, step: 5, v: 200, dec: 0 }, { k: 'n', label: 'Model scale 1 :', unit: '', min: 1, max: 50, step: 1, v: 20, dec: 0 }],
    draw(S) {
      const c = 4, A = ATM.at(1000 * S.h), B = ATM.at(0), Re = S.V * c / A.nu, M = S.V / A.a, rm = S.V * c / S.n / B.nu, mm = S.V / B.a, X = r => log10(r), G = frame({ x0: 56, y0: 12, w: 380, h: 296, xmin: 4.5, xmax: 8.5, ymin: 0, ymax: 1, xt: [5, 6, 7, 8], fx: v => ['10⁵', '10⁶', '10⁷', '10⁸'][v - 5], yt: [0, 0.2, 0.4, 0.6, 0.8, 1], fy: v => f(v, 1), xlab: 'Reynolds number Re', ylab: 'Mach number M', dx: 38 });
      let s = G.svg + area([[G.X(4.5), G.Y(0.3)], [G.X(8.5), G.Y(0.3)], [G.X(8.5), G.Y(0)], [G.X(4.5), G.Y(0)]], 'soft') + text([G.X(4.56), G.Y(0.02)], 'incompressible', { cls: 'tick' });
      s += poly(range(20, 280, 10).map(V => [G.X(X(V * c / A.nu)), G.Y(V / A.a)]), 'accent', 1.8, '6 4') + poly(range(20, 280, 10).filter(V => X(V * c / S.n / B.nu) > 4.5).map(V => [G.X(X(V * c / S.n / B.nu)), G.Y(V / B.a)]), 'exp', 1.8, '6 4');
      const p = [G.X(X(Re)), G.Y(M)], q = [G.X(max(4.5, X(rm))), G.Y(mm)]; s += dot(q, 'exp', 7) + dot(p, 'accent', 7) + text([p[0] + 8, p[1] - 12], 'flight', { c: 'accent', halo: true, at: p[0] > 380 ? 'end' : 'start' }) + text([q[0] + 8, q[1] + 22], 'model', { c: 'exp', halo: true, at: q[0] > 380 ? 'end' : 'start' });
      const e = x => (x >= 1e7 ? f(x / 1e6, 0) : x >= 1e6 ? f(x / 1e6, 1) : f(x / 1e6, 2)) + ' million';
      return s + rows(470, 32, 220, [['air: T', f(A.T, 1) + ' K'], ['density ρ', f(A.rho, 3) + ' kg/m³'], ['speed of sound a', f(A.a, 0) + ' m/s'], ['flight: Re', e(Re), 'accent'], ['flight: M', f(M, 2), 'accent'], ['model: Re', e(rm), 'exp'], ['model: M', f(mm, 2), 'exp'], ['Re of the model / Re in flight', f(rm / Re, rm / Re < 0.1 ? 3 : 2)]], 30) + text([470, 296], 'Chord of the airplane: 4 m.', { cls: 'tick' }) + text([470, 314], 'Tunnel: sea-level air, same speed.', { cls: 'tick' }); } });

  /* ---------- what cold gas does ---------- */
  const n2 = T => 1.663e-5 * (T / 273) ** 1.5 * 380 / (T + 107);
  add('cryo', { w: 704, h: 250, label: 'Change of density, viscosity, speed, Reynolds number and drive power when nitrogen is cooled from 300 kelvin at constant pressure and Mach number. At 100 kelvin the Reynolds number is about 4.6 times as large, and the dynamic pressure is unchanged.', draw() {
    const G = frame({ x0: 60, y0: 12, w: 400, h: 190, xmin: 100, xmax: 300, ymin: 0, ymax: 6, xt: [100, 150, 200, 250, 300], yt: [0, 1, 2, 3, 4, 5, 6], xlab: 'temperature of the gas T, K', ylab: 'ratio to the value at 300 K', dx: 34 }), T = range(100, 300, 5), l = fn => T.map(t => [t, fn(t)]);
    let s = G.svg + G.curve(l(t => 300 / t), 'comp', 2, DASHED) + G.curve(l(t => n2(t) / n2(300)), 'stream', 2) + G.curve(l(t => sqrt(t / 300)), 'exp', 2, '7 4') + G.curve(l(t => (300 / t) * sqrt(t / 300) * n2(300) / n2(t)), 'accent', 3.2);
    [['Reynolds number', 'accent', '1/(μ√T)'], ['density', 'comp', '1/T'], ['dynamic pressure', 'mach', 'constant'], ['speed, drive power', 'exp', '√T'], ['viscosity', 'stream', '≈ T^0.9']].forEach(([a, c, b], i) => { s += line([490, 40 + 34 * i], [518, 40 + 34 * i], c, 3, c === 'comp' ? DASHED : c === 'exp' ? '7 4' : '') + text([526, 45 + 34 * i], a) + text([700, 45 + 34 * i], b, { cls: 'tick', at: 'end' }); });
    return s + line([G.X(100), G.Y(1)], [G.X(300), G.Y(1)], 'mach', 1.6); } });
  FIG.cryo = { n2 };
})();
