(function () {
  const C = Play.calc, { BLUE, RED, ORANGE, GRAY, BODY, rad, deg, range, fx, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, min, max, abs, hypot, atan2, floor, ceil } = Math;
  /* ---------- airfoils with their boundary layers: solutions of the coupled equations, from polars.js ---------- */
  /* The solutions exist for whole degrees. Between two of them the values are interpolated, so that a sweep moves smoothly. */
  const FOILS = { 'NACA 0012': [0, '0012'], 'NACA 2412': [0.02, '2412'], 'NACA 4412': [0.04, '4412'] }, RE = { '1 million': 1, '3 million': 3, '6 million': 6 }, TRIP = { Free: 'free', 'Tripped at 5%': 'trip' }, X = POLARS.x, lists = {}, flat = {};
  const list = key => lists[key] || (lists[key] = Object.entries(POLARS.data[key]).map(([a, q]) => ({ a: +a.slice(1), ...q })).sort((p, q) => p.a - q.a));
  const mix = (p, q, t) => (Array.isArray(p) ? p.map((v, i) => mix(v, q[i], t)) : typeof p === 'number' ? p + t * (q - p) : p);
  function solve(v) {
    const [m, code] = FOILS[v.foil], L = list([code, RE[v.re], TRIP[v.tr]].join(' ')), lo = L[0].a, hi = L[L.length - 1].a;
    if (v.a < lo - 1e-9 || v.a > hi + 1e-9) { const e = new Error(`No converged solution here. For this case they exist from ${lo}° to ${hi}°.`.replace('-', '−')); e.theory = true; throw e; }
    const i = min(L.length - 2, floor(v.a - lo)), p = L[i], q = L[i + 1], r = Object.fromEntries(Object.keys(p).map(k => [k, mix(p[k], q[k], v.a - p.a)])), F = AF.naca(m, 0.4, 0.12), W = flat[code] || (flat[code] = { panels: 140, outline: k => F.outline(k) }), P = C.panels('', rad(v.a), W);
    return { ...r, F, P, L, from: lo, to: hi, m, cl0: slope0(m)(v.a), ds: [r.up, r.lo].map(s => s[1].map((t, k) => t * 1e-4 * s[2][k])) };
  }
  const line0 = {}, slope0 = m => line0[m] || (line0[m] = (() => { const A = AF.panels(AF.naca(m, 0.4, 0.12).outline(140)); return a => A.at(rad(a)).cl; })());
  Play.add({
    id: 'viscous-airfoil', name: 'Viscous airfoil', theory: { solve },
    params: [{ name: 'foil', label: 'Airfoil', v: 'NACA 2412', of: Object.keys(FOILS) }, num('a', 'α, degrees', 6, -8, 18, 1), { name: 're', label: 'Reynolds number', v: '1 million', of: Object.keys(RE) }, { name: 'tr', label: 'Transition', v: 'Free', of: Object.keys(TRIP) }],
    limits: [{ when: (v, f) => f.out.off.length > 0, say: (v, f) => `The turbulent layer has separated on the ${f.out.off.join(' and the ')} side: its shape factor H at the trailing edge is above 3. The calculation tends to separate too late, so the lift is probably too high. Read this as a trend, not as a maximum lift for a design.` }],
    play: {
      about: 'Give an airfoil its boundary layers and read lift, drag and transition from the coupled solution. Drag the trailing edge to change the angle.',
      glide: ['a'], still: () => true,
      runs: [
        { name: 'Sweep α', path: v => { const q = list([FOILS[v.foil][1], RE[v.re], TRIP[v.tr]].join(' ')); return [{ set: { a: max(-4, q[0].a) }, s: 1 }, { set: { a: q[q.length - 1].a }, s: 7 }, { set: { a: v.a }, s: 1.5 }]; } }
      ],
      steps: [
        { name: 'Drag at a higher Reynolds number', ask: 'A NACA 2412 at α = 8° goes from Re = 1 million to 6 million. What happens to its drag coefficient?', pick: ['It falls by about 30%', 'It stays the same', 'It grows sixfold'], right: 0, from: { foil: 'NACA 2412', a: 8, re: '1 million', tr: 'Free' }, set: { foil: 'NACA 2412', a: 8, re: '6 million', tr: 'Free' }, vs: true, then: 'It falls by about 30%, from 0.0128 to 0.0091. The layers are thinner, and friction falls with Re. The lift grows a little, because less of it is lost to the layers.' },
        { name: 'Dirt on the nose', ask: 'A clean NACA 2412 at α = 1° and Re = 6 million collects insects near its nose. Both layers are now turbulent from 5% of the chord. How much does the drag grow?', pick: ['By about 5%', 'By about 50%', 'It triples'], right: 1, from: { foil: 'NACA 2412', a: 1, re: '6 million', tr: 'Free' }, set: { foil: 'NACA 2412', a: 1, re: '6 million', tr: 'Tripped at 5%' }, vs: true, then: 'By about 50%, from 0.0054 to 0.0083. Laminar flow had covered the first 40% of the upper and 37% of the lower side.' },
        { name: 'Camber for the same lift', ask: 'A NACA 0012 at α = 8° has a lift coefficient of 0.85. A NACA 4412 needs only 4° for 0.90. Which one has less drag at Re = 1 million?', pick: ['The symmetric one', 'The cambered one', 'Both the same'], right: 1, from: { foil: 'NACA 0012', a: 8, re: '1 million', tr: 'Free' }, set: { foil: 'NACA 4412', a: 4, re: '1 million', tr: 'Free' }, vs: true, then: 'The cambered one: 0.0073 against 0.0118. It has no suction peak at the nose, so its upper layer stays laminar over 44% of the chord instead of 4%.' },
        { name: 'Toward the stall', ask: 'The NACA 2412 goes from α = 8° to 16° at Re = 1 million. Lift grows by 62%. What happens to the drag?', pick: ['It grows by 62%', 'It nearly triples', 'It stays the same'], right: 1, from: { foil: 'NACA 2412', a: 8, re: '1 million', tr: 'Free' }, set: { foil: 'NACA 2412', a: 16, re: '1 million', tr: 'Free' }, vs: true, then: 'It nearly triples, from 0.0128 to 0.0353, although friction falls. H at the trailing edge has gone from 2.2 to 4.2: the upper layer has separated there, and pressure drag dominates.' }
      ],
      lesson: [
        { say: 'The dashed line is the pressure without boundary layers, the solid one with them. They differ most near the trailing edge and at the suction peak.', set: { foil: 'NACA 2412', a: 6, re: '1 million', tr: 'Free' } },
        { say: 'The layers displace the outer flow. On the airfoil they are drawn three times too thick. The upper one is much thicker at the rear, so the airfoil loses camber and lift.', set: { foil: 'NACA 2412', a: 10, re: '1 million', tr: 'Free' } },
        { say: 'The dots mark transition. On the upper side it moves toward the nose as α grows, because the suction peak comes with a steep rise of pressure behind it.', from: { foil: 'NACA 2412', a: 2, re: '1 million', tr: 'Free' }, set: { foil: 'NACA 2412', a: 8, re: '1 million', tr: 'Free' }, vs: true },
        { say: 'In the polar, drag is lowest where both sides are laminar over a long part. Trip the layers and this low part disappears.', from: { foil: 'NACA 2412', a: 2, re: '6 million', tr: 'Free' }, set: { foil: 'NACA 2412', a: 2, re: '6 million', tr: 'Tripped at 5%' }, vs: true },
        { say: 'At high angles H at the trailing edge passes 3: the turbulent layer separates. The lift curve bends. Read this as a trend, because the calculation tends to stall too late.', set: { foil: 'NACA 2412', a: 17, re: '1 million', tr: 'Free' } }
      ]
    },
    make(f, v) {
      const S = solve(v), old = v.ref && solve(v.ref); f.out = { off: ['upper', 'lower'].filter((s, k) => [S.up, S.lo][k][2][25] > 3 && S.xt[k] < 0.95) }; const al = rad(v.a), c = 760, X0 = 170, Yc = 230, put = ([x, y], a = al) => [X0 + c * (0.25 + (x - 0.25) * cos(a) + y * sin(a)), Yc - c * (y * cos(a) - (x - 0.25) * sin(a))], thick = 3;
      f.text(40, 28, `${v.foil}, Re = ${v.re}`, { at: 0, size: 26 }).text(1060, 28, 'δ* drawn three times too thick', { at: 1, size: 22, c: GRAY }); f.arrow([30, 120], [110, 120], { c: 'stream', w: 5 }).text(30, 90, 'V∞', { at: 0, size: 26, c: 'stream' });
      if (old) f.line(old.F.outline(100).map(q => put(q, rad(v.ref.a))), OLD);
      // the layers: displacement thickness along both sides, laminar up to transition
      [0, 1].forEach(k => { const s = k ? -1 : 1, xs = range(121, i => (1 - cos(Math.PI * i / 120)) / 2), at = x => { let j = X.findIndex(q => q >= x); if (j < 1) j = 1; const t = (x - X[j - 1]) / (X[j] - X[j - 1]); return S.ds[k][j - 1] + t * (S.ds[k][j] - S.ds[k][j - 1]); }, P = xs.map((x, i) => { const p = S.F.side(x, s), a = S.F.side(xs[max(0, i - 1)], s), b = S.F.side(xs[min(120, i + 1)], s), h = hypot(b[0] - a[0], b[1] - a[1]), d = thick * at(x); return { x, p, e: [p[0] - s * (b[1] - a[1]) / h * d, p[1] + s * (b[0] - a[0]) / h * d] }; });
        for (const lam of [true, false]) { const q = P.filter(o => (lam ? o.x <= S.xt[k] + 0.01 : o.x >= S.xt[k] - 0.01)); if (q.length < 2) continue; f.line([...q.map(o => put(o.p)), ...q.slice().reverse().map(o => put(o.e))], { c: lam ? 'laminar' : 'turbulent', w: 0.1, area: true }).line(q.map(o => put(o.e)), { c: lam ? BLUE : 'turbulent-ink', w: 2 }); } });
      f.line(S.F.outline(140).map(q => put(q)), BODY);
      const spots = [0, 1].map(k => put(S.F.side(max(0.002, S.xt[k]), k ? -1 : 1))); spots.forEach((p, k) => f.dot(p, { c: ORANGE, w: 13 })); { const p = spots[0]; f.text(p[0] + 4, p[1] - 38, 'transition', { at: 0, size: 24, c: ORANGE, halo: true }); }
      // pressures
      const cp0 = S.P.pts.map(q => -q.cp), hi = f.reach(0, max(1, ceil(max(...cp0) + 0.1))), st = hi > 8 ? 4 : hi > 4 ? 2 : 1, Q = f.axes({ x: 110, y: 500, w: 400, h: 300, xr: [0, 1], yr: [-1, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: [], dx: 2, xl: '', yl: '', zero: true });
      for (let y = 0; y <= hi + 1e-9; y += st) { const q = Q(0, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], fx(-y, 0), { size: 22, at: 1 }); } f.text(126, 472, 'C_p over x/c', { at: 0, size: 26 });
      if (old) for (const s of [old.up, old.lo]) f.within(Q, X.map((x, i) => [x, s[0][i] ** 2 - 1]), -1, hi, OLD); else for (const u of [true, false]) f.line(S.P.pts.filter(q => q.up === u).map(q => Q(q.x, -q.cp)), { c: GRAY, dash: 'dash', w: 3 });
      f.line(X.map((x, i) => Q(x, S.up[0][i] ** 2 - 1)), { c: BLUE }).line(X.map((x, i) => Q(x, S.lo[0][i] ** 2 - 1)), { c: RED }); f.text(500, 520, 'Upper side', { at: 1, size: 24, c: BLUE, halo: true }).text(500, 552, 'Lower side', { at: 1, size: 24, c: RED, halo: true }); if (!old) f.text(500, 584, 'dashed: inviscid', { at: 1, size: 24, c: GRAY, halo: true });
      // the polar and the lift curve
      const top = max(S.cd, old ? old.cd : 0) > 0.03 ? 0.09 : 0.03, D = f.axes({ x: 640, y: 500, w: 400, h: 300, xr: [-1, 2], yr: [0, top], xt: [-1, 0, 1, 2], yt: [0, 1, 2, 3].map(i => i * top / 3), dx: 0, dy: 2, xl: '', yl: '' }), A = f.axes({ x: 1160, y: 500, w: 380, h: 300, xr: [-8, 18], yr: [-1, 2.5], xt: [-5, 0, 5, 10, 15], yt: [-1, 0, 1, 2], dx: 0, dy: 0, xl: '', yl: '', zero: true }), pol = o => o.L.map(q => [q.cl, q.cd]), lift = o => o.L.map(q => A(q.a, q.cl));
      f.text(656, 472, 'Drag c_d over c_l', { at: 0, size: 26 }).text(1176, 472, 'Lift c_l over α, degrees', { at: 0, size: 26 });
      if (old) f.within(D, pol(old), 0, top, OLD).line(lift(old), OLD); f.within(D, pol(S), 0, top, { c: ORANGE }); const g = slope0(S.m); if (!old) f.line([-8, 18].map(a => [a, g(a)]).map(q => A(...q)), { c: GRAY, dash: 'dash', w: 3 }).text(1370, 520, 'dashed: inviscid', { at: 1, size: 24, c: GRAY, halo: true }); f.line(lift(S), { c: ORANGE }); if (S.cd <= top) f.dot(D(S.cl, S.cd), { c: ORANGE, w: 13 }); f.dot(A(v.a, S.cl), { c: ORANGE, w: 13 });
      const lost = S => (abs(S.cl0) < 0.05 ? null : 1 - S.cl / S.cl0), facts = S => [['Lift c_l', fx(S.cl, 3), ORANGE], ['Lift, inviscid', fx(S.cl0, 3)], ['Lift lost', lost(S) == null ? '–' : fx(100 * lost(S), 1) + '%'], ['Drag c_d', fx(S.cd, 4), ORANGE], ['Friction part', fx(100 * S.cf / S.cd, 0) + '%'], ['Lift over drag', fx(S.cl / S.cd, 0)], ['Moment about c/4', fx(S.cm, 3)], ['Transition, upper x/c', fx(S.xt[0], 2), BLUE], ['Transition, lower x/c', fx(S.xt[1], 2), RED], ['H at the end, upper', fx(S.up[2][25], 2)]];
      rows(f, 1120, 62, facts(S), v, old && facts(old));
      const tail = put([1.03, 0]); f.handles = [{ name: 'a', x: tail[0], y: tail[1], to: (x, y) => max(S.from, min(S.to, Math.round(deg(atan2(y - Yc, x - X0 - c / 4))))) }];
      // what a tap explains
      const N = x => n(x, 3), te = [S.up, S.lo].map(s => ({ u: s[0][25], t: s[1][25] * 1e-4, H: s[2][25] }));
      const tL = () => ({ title: 'Lift', tex: tx`c_l=\oint\text{pressures}=${N(S.cl)}`, say: 'From the pressures of the coupled solution. The layers take away camber near the trailing edge.' }), t0 = () => ({ title: 'Inviscid lift', tex: tx`c_l=${N(S.cl0)}`, say: 'The same airfoil in a vortex panel method, without layers.' });
      const tX = () => (lost(S) == null ? null : { title: 'Lift lost', tex: tx`1-\frac{${N(S.cl)}}{${N(S.cl0)}}=${N(1 - S.cl / S.cl0)}`, say: 'It grows toward the stall, and it is smaller at a higher Reynolds number.' }), tD = () => ({ title: 'Drag', tex: tx`c_d=\frac{2\theta_\infty}{c}=${n(S.cd, 4)}`, say: 'From the momentum that is missing in the wake far downstream.' }), tF = () => ({ title: 'Friction', tex: tx`\frac{c_{d,f}}{c_d}=\frac{${n(S.cf, 4)}}{${n(S.cd, 4)}}=${n(S.cf / S.cd, 2)}`, say: 'The rest is pressure drag. It appears because the pressure at the rear does not recover fully.' });
      const tR = () => ({ title: 'Lift over drag', tex: tx`\frac{c_l}{c_d}=\frac{${N(S.cl)}}{${n(S.cd, 4)}}=${n(S.cl / S.cd, 0)}`, say: 'Of the section alone. A wing has induced drag as well.' }), tM = () => ({ title: 'Moment', tex: tx`c_{m,c/4}=${N(S.cm)}`, say: 'Nose-up is positive. The layers make it less nose-down, because the lost lift was near the trailing edge.' }), tT = k => ({ title: `Transition, ${k ? 'lower' : 'upper'} side`, tex: tx`n=N=9\quad\Rightarrow\quad\frac xc=${n(S.xt[k], 2)}`, say: v.tr === 'Free' ? 'The strongest wave in the laminar layer has grown by the factor e⁹, about 8100. Close to the trailing edge the layer is tripped in the calculation.' : 'The layer is tripped at 5% of the chord, or turns turbulent ahead of it.' });
      const tH = () => ({ title: 'Shape factor at the trailing edge', tex: tx`H=\frac{\delta^*}{\theta}=${n(te[0].H, 2)}`, say: te[0].H > 3 ? 'Above about 3 a turbulent layer has separated.' : 'A turbulent layer separates at about 3.' }), table = [tL, t0, tX, tD, tF, tR, tM, () => tT(0), () => tT(1), tH];
      f.tip = (x, y) => {
        if (x > 1105 && y > 40 && y < 445) return table[max(0, min(9, Math.round((y - 62) / 40)))](); if (y > 490 && y < 815) { if (x < 540) { const j = X.reduce((b, q, i) => (abs(Q(q, 0)[0] - x) < abs(Q(X[b], 0)[0] - x) ? i : b), 0), u = [S.up, S.lo].map(s => s[0][j]), k = abs(Q(0, u[0] ** 2 - 1)[1] - y) < abs(Q(0, u[1] ** 2 - 1)[1] - y) ? 0 : 1; return { title: `${k ? 'Lower' : 'Upper'} side, x/c = ${fx(X[j], 2)}`, tex: tx`C_p=1-\left(\frac{u_e}{V_\infty}\right)^2=1-${n(u[k], 2)}^2=${n(1 - u[k] ** 2, 2)}`, say: 'The speed at the edge of the layer, from the coupled solution.', at: Q(X[j], u[k] ** 2 - 1) }; } return x < 1080 ? tD() : tL(); }
        const k = spots.findIndex(p => hypot(p[0] - x, p[1] - y) < 26); return k < 0 ? null : tT(k);
      };
      terms(f, 'coupled panel method and integral boundary layers, transition at N = 9. Interpolated between solutions at whole degrees.');
      return `cl = ${fx(S.cl, 3)} and cd = ${fx(S.cd, 4)}. Transition is at x/c = ${fx(S.xt[0], 2)} on the upper and ${fx(S.xt[1], 2)} on the lower side.`;
    }
  });
})();
