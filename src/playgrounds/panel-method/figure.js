(function () {
  const C = Play.calc, { G, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, stream, cut, num, whole, terms, rows, OLD, tx, n } = Play.kit;
  const { around } = Play.layers;
  const { sin, cos, sqrt, abs, PI, min, max, hypot } = Math;
  /* ---------- an airfoil to shape ---------- */
  /* Each side is y = sqrt(x) (1 - x) S(x), a round nose and a sharp trailing edge, with a parabola S through three points that can
     be dragged. A NACA airfoil has its exact outline until a handle moves. The flow is the linear-vortex panel method of shared/figures.js, with a choice of the number of panels. */
  const HX = [0.1, 0.4, 0.75], SIX = ['u1', 'u2', 'u3', 'l1', 'l2', 'l3'], shapeOf = x => sqrt(x) * (1 - x);
  const START = Object.fromEntries([...['0012', '2412', '4412', '0018'].map(c => { const o = C.foil(c).outline(2000), at = (l, x) => { const i = l.findIndex(q => q[0] >= x), [a, b] = [l[i - 1], l[i]]; return +(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])).toFixed(4); }; const lo = o.slice(0, 1001).reverse(), up = o.slice(1000); return [`NACA ${c}`, [...HX.map(x => at(up, x)), ...HX.map(x => at(lo, x))]]; }), ['Reflexed', [0.062, 0.084, 0.03, -0.036, -0.036, -0.024]], ['Flat top', [0.043, 0.076, 0.058, -0.03, -0.046, -0.02]]]);
  const six = name => ({ start: name, ...Object.fromEntries(SIX.map((k, i) => [k, START[name][i]])) });
  const sixOf = Object.entries(START).filter(q => /^NACA/.test(q[0])), madeOf = {};
  function exact(code) {               // the true outline of a NACA airfoil, as long as no handle has moved
    const { outline } = C.foil(code), o = outline(2000), at = l => x => { let a = 0, b = l.length - 1; while (b - a > 1) { const i = (a + b) >> 1; if (l[i][0] < x) a = i; else b = i; } return l[a][1] + (l[b][1] - l[a][1]) * max(0, min(1, (x - l[a][0]) / (l[b][0] - l[a][0]))); }; return { outline, up: at(o.slice(1000)), lo: at(o.slice(0, 1001).reverse()) };
  }
  function shaped(v) {                 // { foil, P(alpha) }
    const key = [...SIX.map(k => v[k]), v.N].join('|'); if (madeOf[key]) return madeOf[key];
    const side = k => { const y = HX.map((x, i) => v[k + (i + 1)] / shapeOf(x)); return x => shapeOf(max(0, x)) * HX.reduce((s, a, i) => s + y[i] * HX.reduce((p, b, j) => (i === j ? p : p * (x - b) / (a - b)), 1), 0); }, name = sixOf.find(q => SIX.every((k, i) => v[k] === q[1][i])), true4 = name && exact(name[0].slice(5)), up = true4 ? true4.up : side('u'), lo = true4 ? true4.lo : side('l');
    let t = 0, tx = 0, m = 0; for (let i = 1; i < 200; i++) { const x = i / 200, d = up(x) - lo(x), c = (up(x) + lo(x)) / 2; if (d < 0.002 * min(1, (1 - x) * 10)) { const e = new Error('The upper and lower sides touch or cross here. Move a point back.'); e.theory = true; throw e; } if (d > t) { t = d; tx = x; } if (abs(c) > abs(m)) m = c; }
    const outline = true4 ? true4.outline : n => { const X = range(n / 2 + 1, i => (1 + cos(2 * PI * i / n)) / 2); return [...X.map(x => [x, lo(x)]), ...X.slice(0, -1).reverse().map(x => [x, up(x)])]; };
    const foil = { panels: v.N, outline, up, lo, t, tx, m }, by = {}, old = Object.keys(madeOf); if (old.length > 12) delete madeOf[old[0]];
    return (madeOf[key] = { foil, P: a => { const k = a.toFixed(6), l = Object.keys(by); if (l.length > 6) delete by[l[0]]; return by[k] || (by[k] = C.panels('', a, foil)); } });
  }
  const moment = P => P.pts.reduce((s, q) => s - ((q.x - 0.25) * -q.cp * q.s * cos(q.th) - q.y * q.cp * q.s * sin(q.th)), 0);      // about c/4, nose up positive
  const critical = cp => (cp >= 0 ? null : solve(M => cp / sqrt(1 - M * M) - 2 / (G * M * M) * (((1 + 0.2 * M * M) / 1.2) ** 3.5 - 1), 0.999, 0.05));
  // the computed pressure on the upper side at x, and the largest difference of a test from it
  const curveAt = v => { const l = shaped(v).P(rad(v.a)).pts.filter(q => q.up); return x => { let i = 0; while (i < l.length - 2 && l[i + 1].x < x) i++; const [a, b] = [l[i], l[i + 1]], s = max(0, min(1, (x - a.x) / (b.x - a.x))); return a.cp + s * (b.cp - a.cp); }; }, off = (l, c) => max(...l.map(q => abs(q[1] - c(q[0]))));
  Play.add({
    id: 'panel-method', name: 'Panel method',
    params: [{ name: 'start', label: 'Start from', v: 'NACA 2412', of: [...Object.keys(START), 'Your own'] }, num('a', 'α, degrees', 4, -8, 14, 0.5), whole(num('N', 'Panels', 100, 10, 140, 2)), { name: 'field', label: 'Streamlines', v: true },
      ...SIX.map((k, i) => ({ ...num(k, k, START['NACA 2412'][i], i < 3 ? -0.05 : -0.22, i < 3 ? 0.22 : 0.08, 0.001), hidden: true }))],
    play: {
      fields: 'a',
      about: 'Drag the round handles or type numbers to shape an airfoil, and watch its Cp, lift, pitching moment and critical Mach number follow.',
      carry(v, was) { const o = { ...v }; o.N = 2 * Math.round(o.N / 2); if (was && o.start !== was.start && START[o.start]) return { ...o, ...six(o.start) }; if (START[o.start] && SIX.some((k, i) => o[k] !== START[o.start][i])) o.start = 'Your own'; return o; },
      runs: [
        { name: 'Sweep α', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 12 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] },
        { name: 'More panels', path: () => [{ set: { N: 10 }, s: 0 }, { set: { N: 140 }, s: 8 }] }
      ],
      measured: [
        { data: MEASURED.gregory0, set: { ...six('NACA 0012'), a: 0, N: 100, field: true }, like: ['start', ...SIX, 'a'], ask: 'The circles are pressures measured on the upper side of a NACA 0012 at α = 0. Where do they leave the computed curve?',
          then: v => { const c = curveAt(v), d = off(MEASURED.gregory0.rows.filter(q => q[0] > 0.01 && q[0] < 0.9), c), e = MEASURED.gregory0.rows.slice(-1)[0]; return `At the trailing edge. The ideal flow slows down there and its pressure rises steeply, to C_p = ${fx(c(1), 2)} at the last panel. The test has ${fx(e[1], 2)}, because the boundary layers fill the corner behind the airfoil. From 1% to 90% of the chord the difference is at most ${fx(d, 2)}. Without lift and without separation friction hardly changes the pressure.`; } },
        { data: MEASURED.gregory10, set: { ...six('NACA 0012'), a: 10, N: 100, field: true }, like: ['start', ...SIX, 'a'], ask: 'Now the airfoil stands at α = 10°. Is the measured suction on the upper side stronger or weaker than the computed one? Try fewer panels as well.',
          then: v => { const c = curveAt(v), l = MEASURED.gregory10.rows.filter(q => q[0] > 0.04 && q[0] < 0.9); return `Weaker, almost everywhere. Behind the first 4% of the chord the measured C_p is ${fx(l.reduce((s, q) => s + q[1] - c(q[0]), 0) / l.length, 2)} higher on average. The boundary layers take away some circulation, so the real airfoil has less lift than this ideal flow. The curve has the right shape, also at the suction peak near the nose. With 20 panels it would miss the peak: that is an error of the calculation and not of the theory.`; } }
      ],
      steps: [
        { name: 'Camber', ask: 'A NACA 0012 at α = 0 makes no lift. We bend it into a NACA 2412, still at α = 0. What is cl now?', pick: ['Still 0', 'About 0.26', 'About 1'], right: 1, wrong: { 0: 'That holds for the symmetric airfoil. The angle is measured from the chord, and the camber line is now bent.', 2: 'That would be the work of 8° or so. A camber of 2% is worth about 2°.' }, from: { ...six('NACA 0012'), a: 0, N: 100 }, set: { ...six('NACA 2412'), a: 0, N: 100 }, vs: true, then: 'About 0.26. Camber speeds up the flow over the top and slows it below, so the two Cp curves part although α is zero.' },
        { name: 'Where the angle acts', ask: 'α goes from 2° to 8°. Where does the pressure on the upper side change the most?', pick: ['Near the nose', 'At midchord', 'At the trailing edge'], right: 0, wrong: { 1: 'The suction grows there too, but only moderately.', 2: 'There it changes least: by the Kutta condition both sides meet at nearly the same pressure, close to that of the stream.' }, from: { ...six('NACA 0012'), a: 2, N: 100 }, set: { ...six('NACA 0012'), a: 8, N: 100 }, vs: true, then: 'Near the nose. The stagnation point moves under the nose and the air races around it: a suction peak, followed by steeply rising pressure.' },
        { name: 'Thickness and Mach number', ask: 'We go from 12% to 18% thickness at α = 0. What happens to the critical Mach number?', pick: ['It rises', 'It stays', 'It falls'], right: 2, wrong: { 0: 'That is what a thinner airfoil does.', 1: 'It depends on the lowest pressure on the surface, and a thicker airfoil makes that lower.' }, from: { ...six('NACA 0012'), a: 0, N: 100 }, set: { ...six('NACA 0018'), a: 0, N: 100 }, vs: true, then: 'It falls, from 0.745 to 0.685. The air must speed up more to pass a thicker body, so it reaches the speed of sound at a lower flight Mach number.' },
        { name: 'A flying wing', ask: 'We turn the rear of a cambered airfoil up. What happens to the pitching moment about the quarter chord?', pick: ['More nose-down', 'No change', 'Less nose-down'], right: 2, wrong: { 0: 'That is what a flap turned down does: it adds lift behind the quarter chord.', 1: 'The load on the rear changes, and it acts far behind the quarter chord. So the moment has to change.' }, from: { ...six('NACA 2412'), a: 4, N: 100 }, set: { ...six('Reflexed'), a: 4, N: 100 }, vs: true, then: 'Less nose-down, here even slightly nose-up. The rear carries a download. Tailless airplanes use such reflexed airfoils, and pay with some lift.' },
        { name: 'How many panels', ask: 'We solve the same airfoil with 10 panels and then with 100. How far off is the lift with 10?', pick: ['Less than 1%', 'Some percent', 'More than half'], right: 1, wrong: { 0: 'The lift is forgiving, but ten panels are only five on each side. They draw the round nose as a corner.', 2: 'That may happen to the suction peak, which is a value at one place. The lift is a sum over all panels, and is far more forgiving.' }, from: { ...six('NACA 2412'), a: 4, N: 10 }, set: { ...six('NACA 2412'), a: 4, N: 100 }, vs: true, then: 'Some percent. The lift comes out well early. The suction peak near the nose needs far more panels, so look there before you trust a solution.' }
      ],
      lesson: [
        { say: 'Cut the surface into flat panels and put a vortex sheet on each. Their strengths are the unknowns. Here are 20 panels; the dots are where they meet.', set: { ...six('NACA 0012'), a: 4, N: 20 } },
        { say: 'Two conditions fix them: no flow through any panel, and the Kutta condition, equal pressure on both sides at the trailing edge. That is one linear system.', set: { ...six('NACA 0012'), a: 4, N: 40 } },
        { say: 'With more panels the Cp curve settles. Blue is the upper side, red the lower. The area between them is the lift.', set: { ...six('NACA 0012'), a: 4, N: 100 } },
        { say: 'Now shape it. Drag a round handle on the surface: up on the top side gives more suction there. The handle at the trailing edge turns the airfoil.', set: { ...six('NACA 2412'), a: 2, N: 100 } },
        { say: 'Same lift, other shape: a suction plateau instead of a peak. The critical Mach number rises from 0.63 to 0.70. Case A is the NACA 2412.', from: { ...six('NACA 2412'), a: 2.2, N: 100 }, set: { ...six('Flat top'), a: 1.1, N: 100 }, vs: true },
        { say: 'Lift, but at what price? Watch the separation line in the table while you shape. Pressure that rises too fast makes the layer leave the surface.', set: { ...six('NACA 4412'), a: 10, N: 100 } }
      ]
    },
    make(f, v) {
      const a = rad(v.a), W = shaped(v), n0 = W.foil, P = W.P(a), old = v.ref && (o => ({ ...o, P: o.P(rad(v.ref.a)) }))(shaped(v.ref)), Yc = 250, c = 760, X0 = 130, put = ([x, y], b = a) => [X0 + c * (0.25 + (x - 0.25) * cos(b) + y * sin(b)), Yc - c * (y * cos(b) - (x - 0.25) * sin(b))], back = (x, y) => { const p = (x - X0) / c - 0.25, q = (Yc - y) / c; return [0.25 + p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)]; };
      const body = n0.outline(140).map(q => put(q)), inside = (x, y) => { const [p, q] = back(x, y); return p > 0 && p < 1 && q < n0.up(p) && q > n0.lo(p); };
      const vel = (x, y) => { const [u, w] = P.at(...back(x, y)); return [u * cos(a) + w * sin(a), -(w * cos(a) - u * sin(a))]; };
      if (v.field) range(9, i => 85 + i * 42).forEach(y => { const l = stream(vel, [40, y], q => q[0] > 1010, 12, inside); if (l[l.length - 1][0] > 1000) f.line(cut(l, 2), { w: 2, c: GREEN }); });
      if (old) f.line(old.foil.outline(100).map(q => put(q, rad(v.ref.a))), OLD); f.line(body, BODY);
      if (v.N <= 60) n0.outline(v.N).slice(0, -1).forEach(q => f.dot(put(q), { c: ORANGE, w: 5 }));
      f.text(60, 26, v.start === 'Your own' ? 'Your airfoil' : v.start, { at: 0, size: 26 });
      // pressures
      const up = P.pts.filter(q => q.up), lo = P.pts.filter(q => !q.up).reverse(), most = max(...P.pts.map(q => -q.cp), ...(old ? old.P.pts.map(q => -q.cp) : [])), hi = f.reach(0, max(1, Math.ceil(most * 2 + 0.2) / 2)), st = hi > 8 ? 4 : hi > 4 ? 2 : hi > 2 ? 1 : 0.5;
      const Q = f.axes({ x: X0, y: 520, w: c, h: 270, xr: [0, 1], yr: [-1, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: [], dx: 2, xl: 'x/c', yl: '', zero: true }); f.text(X0 + 16, 500, 'C_p', { at: 0, size: 28 });
      for (let y = -1; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 16, q[1], fx(-y, 1), { size: 24, at: 1 }); }
      if (old) [true, false].forEach(u => f.line(old.P.pts.filter(q => q.up === u).map(q => Q(q.x, -q.cp)), OLD));
      [[up, BLUE], [lo, RED]].forEach(([l, col]) => { f.line(l.map(q => Q(q.x, -q.cp)), { c: col }); if (v.N <= 60) l.forEach(q => f.dot(Q(q.x, -q.cp), { c: col, w: 5 })); });
      if (f.test) f.points(Q, f.test.data.rows.map(([x, c]) => [x, -c]), { key: [330, 500] });
      f.text(X0 + c, 500, 'Lower surface', { at: 1, size: 24, c: RED }).text(X0 + c - 180, 500, 'Upper surface', { at: 1, size: 24, c: BLUE });
      const look = (W, P) => { const least = min(...P.pts.map(q => q.cp)), t = P.look || (P.look = v.N >= 40 && P.pts.length >= 40 ? around(P, 3e6, 1)[0] : null); return { least, mc: critical(least), cm: moment(P), t }; };
      const facts = (W, P) => { const q = look(W, P); return [['Lift coefficient c_l', fx(P.clGamma, 3), BLUE], ['Moment about c/4, c_m', fx(q.cm, 3)], ['Lowest C_p', fx(q.least, 2)], ['Critical Mach number', q.mc ? fx(q.mc, 3) : '–', RED], ['Thickness', `${fx(W.foil.t * 100, 1)}%`], ['Largest camber', `${fx(W.foil.m * 100, 1)}%`], ['Transition, upper side', q.t ? (q.t.turn == null ? 'none' : fx(q.t.turn, 2)) : '–'], ['Separation, upper side', q.t ? (q.t.off == null ? 'none' : fx(q.t.off, 2)) : '–', ORANGE]]; };
      rows(f, 1120, 70, facts(W, P), v, old && facts(old, old.P)); f.text(1120, 392, 'The last two are for Re = 3 million.', { at: 0, size: 22, c: GRAY });
      f.flow = { inlet: [40, 60, 430], out: 1010, at: (x, y) => { if (y < 45 || y > 450 || inside(x, y)) return null; const q = vel(x, y); return [q[0] * 200, q[1] * 200]; } };
      const lim = (k, y) => +max(k[0] === 'u' ? -0.05 : -0.22, min(k[0] === 'u' ? 0.22 : 0.08, y)).toFixed(4);
      f.fields = SIX.map((k, i) => ({ name: k, label: `${i < 3 ? 'Upper' : 'Lower'} side, y/c at x/c = ${HX[i % 3]}`, step: 0.005 }));
      f.handles = [...SIX.map((k, i) => { const p = put([HX[i % 3], v[k]]); return { name: k, x: p[0], y: p[1], to: (x, y) => lim(k, back(x, y)[1]) }; }), (p => ({ name: 'a', x: p[0], y: p[1], to: (x, y) => +max(-8, min(14, deg(Math.atan2(y - Yc, x - X0 - c / 4)))).toFixed(1) }))(put([1.03, 0]))];
      // what a tap explains
      const skin = q => { const r = sqrt(max(0, 1 - q.cp)); return { title: `${q.up ? 'Upper' : 'Lower'} side, x/c = ${fx(q.x, 2)}`, tex: tx`C_p=1-\left(\frac{V}{V_\infty}\right)^2=1-${n2(r)}^2=${n2(q.cp)},\qquad |\gamma|=V=${n2(r)}\,V_\infty`, say: 'On the surface the strength of the vortex sheet is the speed of the flow along it.' }; }, n2 = x => (abs(x) < 0.005 ? 0 : x).toFixed(2), q = look(W, P);
      const system = () => ({ title: 'The linear system', tex: tx`\sum_{j=1}^{N+1}A_{ij}\,\gamma_j=-\mathbf V_\infty\cdot\mathbf n_i\quad(i=1,\dots,${v.N}),\qquad \gamma_1+\gamma_{${v.N + 1}}=0`, say: `No flow through the middle of each of the ${v.N} panels, and the Kutta condition: ${v.N + 1} equations for the ${v.N + 1} strengths at the panel ends.` });
      const table = [() => ({ title: 'Lift coefficient', tex: tx`c_l=\frac{2\Gamma}{V_\infty c}=\frac{2}{V_\infty c}\oint\gamma\,\mathrm ds=${P.clGamma.toFixed(3)},\qquad \text{from }C_p:\ ${P.cl.toFixed(3)}`, say: 'Kutta and Joukowski against the sum of the pressures. The two agree better with more panels, which is a good check.' }), () => ({ title: 'Pitching moment about the quarter chord', tex: tx`c_{m,c/4}=\frac{1}{c^2}\oint C_p\left[\left(x-\tfrac c4\right)\mathrm dx+y\,\mathrm dy\right]=${n(q.cm, 3)}`, say: 'Positive is nose-up; the integral runs around the airfoil from the trailing edge along the lower side. It hardly changes with α, because the quarter chord is near the aerodynamic center.' }),
        () => skin(P.pts.reduce((b, z) => (z.cp < b.cp ? z : b))), () => ({ title: 'Critical Mach number', tex: tx`\frac{C_{p,\min}}{\sqrt{1-M^2}}=\frac{2}{1.4M^2}\left[\left(\frac{1+0.2M^2}{1.2}\right)^{3.5}-1\right]\ \Rightarrow\ M_{cr}=${q.mc ? n(q.mc, 3) : '-'}`, say: 'At this flight Mach number the fastest point on the surface just reaches the speed of sound. The left side is the Prandtl-Glauert correction of the lowest Cp.' }),
        () => ({ title: 'Thickness', tex: tx`\left(\frac tc\right)_{\max}=${n(n0.t * 100, 1)}\%\quad\text{at}\quad\frac xc=${n(n0.tx, 2)}`, say: 'The distance between the two sides, straight up from the chord line.' }), () => ({ title: 'Camber', tex: tx`z(x)=\tfrac12\left[y_u(x)+y_l(x)\right],\qquad z_{\max}=${n(n0.m * 100, 1)}\%`, say: 'The middle line between the two sides. Its shape sets the angle of zero lift and the pitching moment.' }),
        () => ({ title: 'Transition', tex: tx`Re_\theta\ge1.174\left(1+\frac{22400}{Re_x}\right)Re_x^{0.46}`, say: 'Michel’s criterion with Thwaites’ method along the upper side, or the point where a laminar layer separates and reattaches. See the boundary layer playground.' }), () => ({ title: 'Separation', tex: tx`H=\frac{\delta^*}{\theta}\ge2.4\quad\text{(Head)}`, say: 'An estimate from this inviscid pressure. The real flow would change its pressures once the layer has left, so the lift shown is then too high.' })];
      f.tip = (x, y) => {
        if (x > 1105 && y > 48 && y < 375) return table[max(0, min(7, Math.round((y - 70) / 40)))](); if (x > 1060) return null;
        if (y > 480 && y < 830) { const k = max(0, min(1, (x - X0) / c)), near = l => l.reduce((a, b) => (abs(b.x - k) < abs(a.x - k) ? b : a)), A = near(up), B = near(lo), q = abs(Q(0, -A.cp)[1] - y) < abs(Q(0, -B.cp)[1] - y) ? A : B; return { ...skin(q), at: Q(q.x, -q.cp) }; }
        if (y > 440) return null; const near = P.pts.map(q => [q, put([q.x, q.y])]).reduce((a, b) => (hypot(b[1][0] - x, b[1][1] - y) < hypot(a[1][0] - x, a[1][1] - y) ? b : a)); if (hypot(near[1][0] - x, near[1][1] - y) < 26) return { ...skin(near[0]), at: near[1] }; if (inside(x, y)) return system();
        const q = vel(x, y), r = hypot(...q); return { title: 'In the flow', tex: tx`\frac{V}{V_\infty}=${n2(r)},\qquad C_p=1-${n2(r)}^2=${n2(1 - r * r)}`, say: 'The free stream plus what every panel’s vortex sheet adds here.' };
      };
      f.save('pressure', 'Pressure coefficient', ['x_over_c', 'y_over_c', 'cp', 'upper'], () => P.pts.map(q => [q.x, q.y, q.cp, +q.up]), 'One line for each panel. upper = 1 on the upper side, 0 on the lower side');
      terms(f, 'inviscid and incompressible, linear vortex panels. Transition and separation are estimates that do not act back on the flow.');
      return `cl = ${fx(P.clGamma, 3)} with ${v.N} panels. Drag the round handles to shape it, or the one at the trailing edge to turn it.${q.t && q.t.off != null ? ` The upper side separates near x/c = ${fx(q.t.off, 2)}, so the real lift is lower.` : ''}`;
    }
  });
})();
