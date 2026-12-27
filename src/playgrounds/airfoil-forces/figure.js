(function () {
  const C = Play.calc, { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, stream, cut, num, terms, rows, OLD, tx, n } = Play.kit;
  const { sin, cos, sqrt, abs, min, max, hypot, atan2, PI } = Math;
  /* ---------- an airfoil of the NACA 4-digit family and the force on it, as areas between pressure curves ---------- */
  /* Lengths are in chords. The flow is the vortex panel method of shared/figures.js. c_n and c_a are the integrals of C_p over x and
     over z, and the moment can be taken about any point xr of the chord, positive nose-up. */
  const made = {};
  function solve(v) {
    const key = [v.m, v.p, v.t].join('|'), old = Object.keys(made); if (old.length > 12) delete made[old[0]]; const F = AF.naca(v.m / 100, v.p, v.t / 100), W = made[key] || (made[key] = { foil: { panels: 140, outline: k => F.outline(k) }, F });
    const P = C.panels('', rad(v.a), W.foil), al = rad(v.a); let cn = 0, ca = 0, m0 = 0; P.pts.forEach(q => { const dx = q.s * cos(q.th), dz = q.s * sin(q.th); cn -= q.cp * dx; ca += q.cp * dz; m0 += q.cp * (q.x * dx + q.y * dz); });      // m0 about the leading edge
    return { F, P, al, cn, ca, m0, cl: cn * cos(al) - ca * sin(al), cd: cn * sin(al) + ca * cos(al), cm: m0 + cn * v.xr, c4: m0 + cn / 4, xcp: abs(cn) < 0.03 ? null : -m0 / cn };
  }
  Play.add({
    id: 'airfoil-forces', name: 'Airfoil forces', theory: { solve },
    params: [num('a', 'α, degrees', 4, -6, 12, 0.5), num('m', 'Camber m, % of the chord', 2, 0, 6, 0.1), num('p', 'Position of the highest point, p', 0.4, 0.2, 0.7, 0.01), num('t', 'Thickness t, % of the chord', 12, 6, 21, 1), num('xr', 'Moment taken about x/c', 0.25, 0, 1, 0.01)],
    play: {
      about: 'Shape an airfoil and read its forces as areas. Drag the orange point along the chord to take the moment about another place.',
      runs: [
        { name: 'Sweep α', path: v => [{ set: { a: -4 }, s: 1 }, { set: { a: 12 }, s: 6 }, { set: { a: v.a }, s: 1.5 }] },
        { name: 'Move the moment point', path: v => [{ set: { xr: 0 }, s: 1 }, { set: { xr: 1 }, s: 6 }, { set: { xr: v.xr }, s: 1.5 }] }
      ],
      steps: [
        { name: 'The moment point', ask: 'A NACA 2412 goes from α = 0° to 8°. We take the moment about the quarter chord. What happens to it?', pick: ['It hardly changes', 'Much more nose-down', 'Much more nose-up'], right: 0, from: { a: 0, m: 2, p: 0.4, t: 12, xr: 0.25 }, set: { a: 8, m: 2, p: 0.4, t: 12, xr: 0.25 }, vs: true, then: 'It hardly changes, from −0.055 to −0.068, while the lift grows fivefold. The quarter chord is close to the aerodynamic center.' },
        { name: 'About midchord', ask: 'The same change of α, but the moment is taken about midchord. What happens now?', pick: ['It hardly changes', 'More nose-down', 'More nose-up'], right: 2, from: { a: 0, m: 2, p: 0.4, t: 12, xr: 0.5 }, set: { a: 8, m: 2, p: 0.4, t: 12, xr: 0.5 }, vs: true, then: 'More nose-up, from 0.01 to 0.23. The added lift acts near the quarter chord, ahead of this point. An airfoil held at midchord wants to pitch up further.' },
        { name: 'The axial force', ask: 'A symmetric airfoil at α = 8° in inviscid flow. Its normal force leans back by 8°. Which way does its axial force point?', pick: ['Backward', 'Forward', 'It is zero'], right: 1, from: { a: 0, m: 0, p: 0.4, t: 12, xr: 0.25 }, set: { a: 8, m: 0, p: 0.4, t: 12, xr: 0.25 }, then: 'Forward: c_a = −0.13. The suction on the front of the nose pulls the airfoil ahead and cancels the drag part of the normal force. Without friction the drag is zero.' },
        { name: 'A thicker airfoil', ask: 'We go from 8% to 18% thickness at α = 8°. What happens to the suction peak at the nose?', pick: ['It grows', 'It stays', 'It becomes much lower'], right: 2, from: { a: 8, m: 0, p: 0.4, t: 8, xr: 0.25 }, set: { a: 8, m: 0, p: 0.4, t: 18, xr: 0.25 }, vs: true, then: 'It becomes much lower: the lowest C_p goes from about −7 to −2.8. The nose is five times as blunt, so the air turns around it more gently. The lift grows a little.' }
      ],
      lesson: [
        { say: 'The air pushes on the surface where the arrows are red and pulls where they are blue, compared with the pressure far away.', set: { a: 4, m: 2, p: 0.4, t: 12, xr: 0.25 } },
        { say: 'Plot the pressure over x. The area between the two curves is the normal force coefficient.', set: { a: 8, m: 2, p: 0.4, t: 12, xr: 0.25 } },
        { say: 'Plot the same pressure over the height z. Now the area is the axial force. The suction on the front of the nose makes it negative: the force points forward.', set: { a: 8, m: 0, p: 0.4, t: 12, xr: 0.25 } },
        { say: 'The moment depends on the point. About the leading edge the lift pushes the nose down.', set: { a: 4, m: 2, p: 0.4, t: 12, xr: 0 } },
        { say: 'About the center of pressure the moment is zero. Drag the orange point until the moment vanishes, then change α. The place moves.', set: { a: 4, m: 2, p: 0.4, t: 12, xr: 0.37 } },
        { say: 'About the quarter chord the moment stays nearly the same at every α. This is why data are given there.', from: { a: 0, m: 2, p: 0.4, t: 12, xr: 0.25 }, set: { a: 8, m: 2, p: 0.4, t: 12, xr: 0.25 }, vs: true }
      ]
    },
    make(f, v) {
      const S = solve(v), old = v.ref && solve(v.ref), { P, F, al } = S, c = 700, X0 = 190, Yc = 245, put = ([x, y], a = al) => [X0 + c * (0.25 + (x - 0.25) * cos(a) + y * sin(a)), Yc - c * (y * cos(a) - (x - 0.25) * sin(a))], back = (x, y) => { const p = (x - X0) / c - 0.25, q = (Yc - y) / c; return [0.25 + p * cos(al) - q * sin(al), p * sin(al) + q * cos(al)]; };
      const inside = (x, y) => { const [p, q] = back(x, y); if (!(p > 0 && p < 1)) return false; return q < F.zc(p) + F.half(p) && q > F.zc(p) - F.half(p); }, vel = (x, y) => { const [u, w] = P.at(...back(x, y)); return [u * cos(al) + w * sin(al), -(w * cos(al) - u * sin(al))]; };
      range(9, i => 75 + i * 42).forEach(y => { const l = stream(vel, [40, y], q => q[0] > 1010, 12, inside); if (l[l.length - 1][0] > 1000) f.line(cut(l, 2), { w: 1.6, c: 'line' }); });
      if (old) f.line(old.F.outline(100).map(q => put(q, rad(v.ref.a))), OLD); f.line([put([0, 0]), put([1, 0])], { w: 2, c: GRAY, dash: 'dash' }).line(F.outline(140).map(q => put(q)), BODY);
      const top = max(...P.pts.map(q => abs(q.cp))), { unit, k } = f.steps(top, 150, [2.5, 5, 12.5, 25]); f.arrowKey(620, 28, 60, `C_p = ±${fx(0.4 * unit, 0)}`, { c: BLUE, w: 2.5 }).arrowKey(830, 28, 70, 'c_l = 1', { c: ORANGE, w: 7 }); P.pts.forEach((q, i) => { const L = abs(q.cp) * k; if (i % 4 || L < 4) return; const p = put([q.x, q.y]), e = put([q.x - sin(q.th), q.y + cos(q.th)]), d = [(e[0] - p[0]) / c, (e[1] - p[1]) / c], a = [p[0] + 5 * d[0], p[1] + 5 * d[1]], b = [p[0] + (L + 5) * d[0], p[1] + (L + 5) * d[1]]; if (q.cp < 0) f.arrow(a, b, { c: BLUE, w: 2.5 }); else f.arrow(b, a, { c: RED, w: 2.5 }); });
      if (S.xcp != null && S.xcp > -0.15 && S.xcp < 1.15) { const q = put([S.xcp, 0]), L = 70 * S.cl; f.arrow(q, [q[0], q[1] - L], { c: ORANGE, w: 7 }).text(q[0] + 16, q[1] - L * 0.92, 'L′', { at: 0, c: ORANGE, halo: true }); }
      const mp = put([v.xr, 0]); f.dot(mp, { c: ORANGE, w: 13 }); if (abs(S.cm) > 0.004) { const s = S.cm > 0 ? -1 : 1, r = 46, a0 = s > 0 ? 2.6 : 0.55, a1 = a0 - s * min(2.4, 1.3 + 4 * abs(S.cm)), arc = range(13, i => { const t = a0 + (a1 - a0) * i / 12; return [mp[0] + r * cos(t), mp[1] - r * sin(t)]; }); f.line(arc.slice(0, 12), { c: ORANGE, w: 4 }).arrow(arc[10], arc[12], { c: ORANGE, w: 4 }); }
      f.text(40, 28, `Airfoil with m = ${fx(v.m, 1)}%, p = ${fx(v.p, 2)}, t = ${fx(v.t, 0)}%`, { at: 0, size: 26 });
      // pressure over x and over z
      const most = max(1, ...P.pts.map(q => -q.cp), ...(old ? old.P.pts.map(q => -q.cp) : [])), hi = f.reach(0, Math.ceil(most * 2 + 0.2) / 2), st = hi > 8 ? 4 : hi > 4 ? 2 : hi > 2 ? 1 : 0.5, up = P.pts.filter(q => q.up), lo = P.pts.filter(q => !q.up);
      const Q = f.axes({ x: 120, y: 520, w: 500, h: 265, xr: [0, 1], yr: [-1, hi], xt: [0, 0.25, 0.5, 0.75, 1], yt: [], dx: 2, xl: '', yl: '', zero: true }), zs = P.pts.map(q => q.y), z0 = Math.floor(min(...zs) * 20 - 0.1) / 20, z1 = Math.ceil(max(...zs) * 20 + 0.1) / 20, R = f.axes({ x: 730, y: 520, w: 300, h: 265, xr: [z0, z1], yr: [-1, hi], xt: [z0, 0, z1], yt: [], dx: 2, xl: '', yl: '', zero: true });
      for (let y = -1; y <= hi + 1e-9; y += st) [Q(0, y), R(z0, y)].forEach(q => f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], fx(-y, 1), { size: 22, at: 1 }));
      f.text(136, 492, `C_p over x/c: area c_n = ${fx(S.cn, 3)}`, { at: 0, size: 26 }).text(746, 492, `C_p over z/c: area c_a = ${fx(S.ca, 3)}`, { at: 0, size: 26 }).text(620, 838, 'x/c', { at: 1, size: 24 }).text(1030, 838, 'z/c', { at: 1, size: 24 });
      f.line(P.pts.map(q => Q(q.x, -q.cp)), { c: 'soft', w: 0.1, area: true }).line(P.pts.map(q => R(q.y, -q.cp)), { c: 'soft', w: 0.1, area: true });
      if (old) { f.line(old.P.pts.map(q => Q(q.x, -q.cp)), OLD); f.line(old.P.pts.filter(q => q.y >= z0 && q.y <= z1).map(q => R(q.y, -q.cp)), OLD); }
      f.line(up.map(q => Q(q.x, -q.cp)), { c: BLUE }).line(lo.map(q => Q(q.x, -q.cp)), { c: RED }).line(up.map(q => R(q.y, -q.cp)), { c: BLUE }).line(lo.map(q => R(q.y, -q.cp)), { c: RED });
      f.text(610, 535, 'Upper side', { at: 1, size: 24, c: BLUE, halo: true }).text(610, 568, 'Lower side', { at: 1, size: 24, c: RED, halo: true });
      const facts = (S, v) => [['Normal force c_n', fx(S.cn, 3)], ['Axial force c_a', fx(S.ca, 3)], ['Lift c_l', fx(S.cl, 3), ORANGE], ['Drag c_d (inviscid)', fx(S.cd, 3)], [`Moment about ${fx(v.xr, 2)} c`, fx(S.cm, 3), ORANGE], ['Moment about 0.25 c', fx(S.c4, 3)], ['Center of pressure, x/c', S.xcp == null ? '–' : fx(S.xcp, 2)], ['Lowest C_p', fx(min(...S.P.pts.map(q => q.cp)), 2), BLUE], ['Nose radius, % of c', fx(100 * S.F.nose, 2)]];
      rows(f, 1120, 70, facts(S, v), v, old && facts(old, v.ref));
      // c_m about the chosen point against c_l: its slope is the distance from the aerodynamic center
      const line = [-4, 12].map(a => { const q = solve({ ...v, a }); return [q.cl, q.cm]; }), sl = (line[1][1] - line[0][1]) / (line[1][0] - line[0][0]), D = f.axes({ x: 1190, y: 520, w: 320, h: 265, xr: [-0.5, 2], yr: [-0.6, 0.6], xt: [0, 1, 2], yt: [-0.5, 0, 0.5], dx: 0, dy: 1, xl: '', yl: '', zero: true }), fit = range(41, i => i / 40).map(s => [line[0][0] + s * (line[1][0] - line[0][0]), line[0][1] + s * (line[1][1] - line[0][1])]).filter(q => q[0] <= 2 && abs(q[1]) <= 0.6);
      f.line(fit.map(q => D(...q)), { c: ORANGE }).text(1206, 492, `c_m about ${fx(v.xr, 2)} c`, { at: 0, size: 26 }).text(1510, 838, 'c_l', { at: 1, size: 26 }); if (abs(S.cm) < 0.6) f.dot(D(S.cl, S.cm), { c: ORANGE, w: 12 });
      f.flow = { inlet: [40, 60, 430], out: 1010, at: (x, y) => { if (y < 45 || y > 450 || inside(x, y)) return null; const q = vel(x, y); return [q[0] * 200, q[1] * 200]; } };
      const half = x => Math.round(2 * x) / 2, tail = put([1.04, 0]); f.handles = [{ name: 'xr', x: mp[0], y: mp[1], to: (x, y) => +max(0, min(1, back(x, y)[0])).toFixed(2) }, { name: 'a', x: tail[0], y: tail[1], to: (x, y) => max(-6, min(12, half(deg(atan2(y - Yc, x - X0 - c / 4))))) }];
      // what a tap explains
      const N = x => n(x, 3), skin = q => ({ title: `${q.up ? 'Upper' : 'Lower'} side, x/c = ${fx(q.x, 2)}`, tex: tx`C_p=\frac{p-p_\infty}{\frac12\rho V_\infty^2}=1-\left(\frac{V}{V_\infty}\right)^2=1-${n(sqrt(max(0, 1 - q.cp)), 2)}^2=${n(q.cp, 2)}`, say: q.cp < 0 ? 'The air is faster than the free stream here, so the pressure is lower.' : 'The air is slower than the free stream here, so the pressure is higher.' });
      const tN = () => ({ title: 'Normal force', tex: tx`c_n=\int_0^1(C_{p,l}-C_{p,u})\,\mathrm d\left(\frac xc\right)=${N(S.cn)}`, say: 'The area between the two curves. It is at right angles to the chord.' }), tA = () => ({ title: 'Axial force', tex: tx`c_a=\oint C_p\,\mathrm d\left(\frac zc\right)=${N(S.ca)}`, say: 'The area of the loop, along the chord and positive to the rear. Suction on the front of the nose makes it negative.' });
      const tL = () => ({ title: 'Lift', tex: tx`c_l=c_n\cos\alpha-c_a\sin\alpha=${N(S.cn)}\cos(${n(v.a, 1)}^\circ)-(${N(S.ca)})\sin(${n(v.a, 1)}^\circ)=${N(S.cl)}`, say: 'At right angles to the free stream, not to the chord.' }), tD = () => ({ title: 'Drag', tex: tx`c_d=c_n\sin\alpha+c_a\cos\alpha=${N(S.cn * sin(al))}+(${N(S.ca * cos(al))})=${N(S.cd)}`, say: 'Two parts of nearly equal size cancel. In inviscid flow the exact value is zero (d’Alembert); what is left is the error of the panels.' });
      const tM = () => ({ title: `Moment about x/c = ${fx(v.xr, 2)}`, tex: tx`c_{m,x_r}=c_{m,\mathrm{LE}}+c_n\frac{x_r}{c}=${N(S.m0)}+${N(S.cn)}(${n(v.xr, 2)})=${N(S.cm)}`, say: 'Nose-up is positive. Moving the point back puts more of the lift ahead of it.' }), tQ = () => ({ title: 'Moment about the quarter chord', tex: tx`c_{m,c/4}=c_{m,\mathrm{LE}}+\frac{c_n}{4}=${N(S.c4)}`, say: 'Nearly the same at every α. Thin airfoil theory gives a value without α.' });
      const tC = () => ({ title: 'Center of pressure', tex: S.xcp == null ? tx`\frac{x_{cp}}{c}=-\frac{c_{m,\mathrm{LE}}}{c_n},\qquad c_n\rightarrow0` : tx`\frac{x_{cp}}{c}=-\frac{c_{m,\mathrm{LE}}}{c_n}=-\frac{${N(S.m0)}}{${N(S.cn)}}=${n(S.xcp, 2)}`, say: 'The point about which the moment is zero. It runs away when the lift goes to zero.' }), tR = () => ({ title: 'Nose radius', tex: tx`\frac rc=1.1019\,t^2=1.1019(${n(v.t / 100, 2)})^2=${n(S.F.nose, 4)}`, say: 'For the whole NACA 4-digit family.' }), least = () => skin(P.pts.reduce((a, b) => (b.cp < a.cp ? b : a)));
      const slope = () => ({ title: 'Aerodynamic center', tex: tx`\frac{x_{ac}}{c}=\frac{x_r}{c}-\frac{\mathrm dc_m}{\mathrm dc_l}=${n(v.xr, 2)}-(${N(sl)})=${N(v.xr - sl)}`, say: 'The slope of this line is the distance from the aerodynamic center to the chosen point. The line is level when both coincide.' }), table = [tN, tA, tL, tD, tM, tQ, tC, least, tR];
      f.tip = (x, y) => {
        if (x > 1105 && y > 48 && y < 415) return table[max(0, min(8, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 470 && y < 850) return slope(); if (y > 475 && y < 510) return x < 640 ? tN() : tA();
        if (y > 510 && y < 850) { const T = x < 640 ? q => Q(q.x, -q.cp) : q => R(q.y, -q.cp), b = P.pts.reduce((a, q) => { const e = T(q), d = hypot(e[0] - x, e[1] - y); return d < a[0] ? [d, q, e] : a; }, [1e9]); return b[0] < 60 ? { ...skin(b[1]), at: b[2] } : x < 640 ? tN() : tA(); }
        if (y > 450 || x > 1060) return null; if (hypot(x - mp[0], y - mp[1]) < 30) return tM(); const b = P.pts.reduce((a, q) => { const e = put([q.x, q.y]), d = hypot(e[0] - x, e[1] - y); return d < a[0] ? [d, q, e] : a; }, [1e9]); return b[0] < 40 ? { ...skin(b[1]), at: b[2] } : null;
      };
      terms(f, 'inviscid and incompressible, vortex panel method with 140 panels. No friction and no stall.');
      return `cl = ${fx(S.cl, 3)}, and the moment about ${fx(v.xr, 2)} c is ${fx(S.cm, 3)}.${S.xcp != null ? ` The lift acts at x/c = ${fx(S.xcp, 2)}.` : ''}`;
    }
  });
})();
