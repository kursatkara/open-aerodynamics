(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, sin, cos, hypot, round } = Math, RD = PI / 180;
  /* ---------- plate with a jet sheet: strengths of the vortices from the linear theory, drawn on the true path; axes along the stream ---------- */
  const solve = v => {
    const a = v.a * RD, d = v.d * RD, F = CT.flapped(v.c, a, d), q = CT.jet(v.c), P = F.path, turn = (x, z) => [x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)], V = [];
    q.xb.forEach((x, j) => { let z = 0; if (j >= q.N) { const k = j - q.N, u = (x - q.ed[j]) / (q.ed[j + 1] - q.ed[j]); z = P[k][1] * (1 - u) + P[k + 1][1] * u; } if (x < 14) V.push([...turn(x, z), q.G[0][j] * a + q.G[1][j] * d]); });
    const vel = (x, y) => { let u = 1, w = 0; for (const [p, r, g] of V) { const dx = x - p, dy = y - r, s = 2 * PI * (dx * dx + dy * dy + 6e-4); u += g * dy / s; w -= g * dx / s; } return [u, w]; }, sp = CT.spence(v.c);
    return { ...F, press: F.cl - F.react, jet: P.map(p => turn(...p)), te: turn(1, 0), vel, sp: sp[0] * a + sp[1] * d, load: F.load };
  };
  const A = { c: 1, d: 45, a: 0 }, LIFT = range(31, i => 0.1 + i * 0.13);
  Play.add({
    id: 'jet-flap', name: 'Jet flap', theory: { solve },
    params: [num('c', 'Momentum coefficient', 1, 0.1, 4, 0.05), num('d', 'Jet angle, degrees', 45, 0, 60, 1), num('a', 'Angle of attack, degrees', 0, -5, 12, 0.5)],
    play: {
      about: 'Blow a thin jet from the trailing edge. See how it turns the flow and how the lift divides between the jet and the airfoil.', still: true, glide: ['c', 'd', 'a'],
      runs: [{ name: 'Open the valve', path: v => [{ set: { c: 0.1 }, s: 0 }, { set: { c: 3 }, s: 6 }, { set: { c: v.c }, s: 0.5 }] }, { name: 'Turn the jet', path: v => [{ set: { d: 0 }, s: 0 }, { set: { d: 60 }, s: 5 }, { set: { d: v.d }, s: 0.5 }] }],
      steps: [
        { name: 'More than its push', ask: 'A jet with a momentum coefficient of 1 leaves at 45°. Its own push is 0.79 in units of the lift coefficient. How large is the lift?', pick: ['0.79', 'About 1.6', 'About 3.2'], right: 2, wrong: { 0: 'That is only the push of the jet itself. It would be all if the airfoil did not feel the jet.', 1: 'The jet does more than double its own push.' }, from: { ...A, d: 0 }, set: A, then: 'About 3.2, four times the push of the jet. The rest is pressure on the airfoil, because the jet turns the whole flow.' },
        { name: 'Half the jet', ask: 'We halve the momentum coefficient. What happens to the lift?', pick: ['It halves', 'It falls by about a third', 'It stays'], right: 1, wrong: { 0: 'That would be so if the lift were in proportion to the momentum. It is so for the push alone.', 2: 'The jet bends the stream less when it is weaker.' }, from: A, set: { ...A, c: 0.5 }, vs: true, then: 'It falls by a third, from 3.15 to 2.11. For weak jets the lift grows like the root of the momentum. The first bit of air is the most useful.' },
        { name: 'Where the lift is', ask: 'Where on the plate is the load large, at zero angle of attack?', pick: ['Only at the trailing edge', 'At both edges', 'In the middle'], right: 1, wrong: { 0: 'There it is large. But the jet also changes the flow around the front of the plate.', 2: 'In the middle the load is smallest.' }, from: { ...A, c: 0.3 }, set: { ...A, c: 0.3 }, then: 'At both edges. At the trailing edge the jet bends the flow, as at the hinge of a flap. At the leading edge the flow comes from below, because the whole circulation has grown.' },
        { name: 'A jet along the chord', ask: 'The jet leaves along the chord, and the angle of attack is 8°. Does the jet add lift?', pick: ['No', 'Yes, only its push', 'Yes, more than its push'], right: 2, wrong: { 0: 'The jet has no angle to the chord, but the stream has one. So the jet is bent, and that makes a force.', 1: 'The push is a part of it. But the jet also holds the stream down behind the airfoil, as a flap would.' }, from: { c: 0.1, d: 0, a: 8 }, set: { c: 2, d: 0, a: 8 }, vs: true, then: 'Yes, more than its push. The jet leaves in the direction of the chord, and the stream has to bend it. The lift rises from 0.92 to 1.45, and the push grows by only 0.27.' }
      ],
      lesson: [
        { say: 'Air flows from left to right. A thin jet leaves the trailing edge 45° downward. The stream bends it to its own direction.', set: A },
        { say: 'To bend the jet, the pressure below it must be higher than above it. The same pressures act on the plate.', set: A },
        { say: 'A weak jet is bent quickly. It acts like a very short flap.', set: { ...A, c: 0.2 } },
        { say: 'A strong jet goes far down before it turns. The streamlines ahead of the airfoil rise more steeply.', set: { ...A, c: 3 } },
        { say: 'The figure below on the left divides the lift: the lower part is the push of the jet, the rest is pressure on the airfoil.', set: { ...A, c: 1.5 } },
        { say: 'The theory is linear and without friction. With such loads at the nose a real plate would stall. Real jet flaps have a thick, rounded nose, and often a slat.', set: { ...A, c: 1.5, a: 8 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), S = 330, X = x => 300 + S * x, Y = y => 215 - S * y, x0 = -0.72, x1 = 3.6, inb = p => Y(p[1]) > 62 && Y(p[1]) < 428;
      f.text(60, 42, 'Streamlines and path of the jet', { at: 0, size: 28 });
      const y0 = -0.13 * Z.cl; range(9, i => -0.55 + i * 0.145).forEach(q => { let x = x0, y = q + y0 * 0.6, l = [[x, y]]; const h = 0.045; for (let i = 0; i < 130 && x < x1; i++) { const a = Z.vel(x, y), m = hypot(...a), b = Z.vel(x + h / 2 * a[0] / m, y + h / 2 * a[1] / m), k = hypot(...b); x += h * b[0] / k; y += h * b[1] / k; l.push([x, y]); } const run = []; l.forEach(p => { if (inb(p)) (run.length ? run[run.length - 1] : run[run.push([]) - 1]).push([X(p[0]), Y(p[1])]); else if (run.length && run[run.length - 1].length) run.push([]); }); run.filter(r => r.length > 2).forEach(r => f.line(r, { c: BLUE, w: 2.5 })); });
      const path = l => l.filter(p => p[0] < x1 && inb(p)).map(p => [X(p[0]), Y(p[1])]); if (G) f.line(path(G.jet), OLD).line([[X(0), Y(0)], [X(G.te[0]), Y(G.te[1])]], { ...OLD, w: 5 }); f.line(path(Z.jet), { c: ORANGE, w: 6 }).line([[X(0), Y(0)], [X(Z.te[0]), Y(Z.te[1])]], { c: K, w: 9 });
      // lift over cμ, with the push of the jet
      const top = max(4, Math.ceil(1.05 * max(Z.cl, G ? G.cl : 0) / 2) * 2, Math.ceil((CT.jet(4).la * v.a + CT.jet(4).ld * v.d) * RD / 2) * 2), L = f.axes({ x: 110, y: 510, w: 420, h: 300, xr: [0, 4], yr: [0, top], xt: [0, 1, 2, 3, 4], yt: [0, top / 4, top / 2, 3 * top / 4, top], dx: 0, dy: top % 4 ? 1 : 0, xl: '', yl: '' }); f.text(135, 484, 'Lift coefficient over cμ', { at: 0, size: 26 });
      const push = range(41, i => i / 10).map(c => L(c, max(0, c * (v.a + v.d) * RD))); f.line([...push, L(4, 0), L(0, 0)], { c: 'laminar', w: 0, area: true }).line(push, { c: GREEN, w: 3 }).line(LIFT.map(c => { const s = CT.spence(c); return L(c, max(0, (s[0] * v.a + s[1] * v.d) * RD)); }), { c: ORANGE, w: 4 }); if (G) f.dot(L(v.ref.c, max(0, G.cl)), { c: GRAY, w: 10 }); f.dot(L(v.c, max(0, Z.cl)), { c: ORANGE, w: 11 }).text(L(3.95, 0)[0], L(0, max(0, 3.9 * (v.a + v.d) * RD * 0.4))[1] - 6, 'push of the jet', { at: 1, size: 24, c: GREEN });
      // loading
      const big = [2, 5, 10, 20, 40].find(q => q >= 0.9 * max(...[Z, ...(G ? [G] : [])].map(Q => Q.load.filter(p => p[0] > 0.04 && p[0] < 0.96).reduce((m, p) => max(m, abs(p[1])), 0)))) || 40, C = f.axes({ x: 640, y: 510, w: 300, h: 300, xr: [0, 1], yr: [-big / 4, big], xt: [0, 0.5, 1], yt: [0, big / 2, big], dx: 1, dy: big < 5 ? 0 : big % 2 ? 1 : 0, zero: true, xl: '', yl: '' }), cl = (Q, o, say) => f.within(C, Q.load, -big / 4, big, o, say); f.text(665, 484, 'Pressure difference Δcp over x / c', { at: 0, size: 26 }); if (G) cl(G, OLD); cl(Z, { c: RED, w: 4 }, y => fx(y, abs(y) < 10 ? 1 : 0));
      const facts = Z => [['Lift coefficient', fx(Z.cl, 2), ORANGE], ['with Spence’s formula', fx(Z.sp, 2)], ['Push of the jet', fx(Z.react, 2), GREEN], ['Pressure on the airfoil', fx(Z.press, 2), RED], ['Lift / push', Z.react > 0.005 ? fx(Z.cl / Z.react, 1) : '–']]; rows(f, 1035, 560, facts(Z), v, G && facts(G));
      f.tip = (x, y) => {
        if (y < 440 && y > 60) { const p = [(x - 300) / S, (215 - y) / S], j = Z.jet.reduce((m, q) => (hypot(q[0] - p[0], q[1] - p[1]) < hypot(m[0] - p[0], m[1] - p[1]) ? q : m)); if (hypot(j[0] - p[0], j[1] - p[1]) < 0.07) return { title: 'The jet', tex: tx`\Delta p=\frac{J'}R`, say: 'A pressure difference across the jet bends it. J′ is its momentum per meter of span, R its radius of curvature.' }; const [a, b] = Z.vel(...p); return { title: 'Flow outside', tex: tx`\frac V{V_\infty}=${n(hypot(a, b), 2)}`, say: `Direction ${fx(Math.atan2(b, a) / RD, 0)}° to the stream, from the vortices on the plate and on the jet.` }; }
        if (x < 560 && y > 460) return { title: 'Lift', tex: tx`c_l=c_{l\alpha}\alpha+c_{l\delta}\delta=${n(Z.sp, 2)}`, say: 'Curve: formula of Spence. Point: our calculation with vortices.' };
        if (x > 600 && x < 980 && y > 460) { const q = max(0, min(1, (x - 640) / 300)), p = Z.load.reduce((m, a) => (abs(a[0] - q) < abs(m[0] - q) ? a : m)); return { title: `Load at ${fx(q, 2)} c`, tex: tx`\Delta c_p=\frac{2\gamma}{V_\infty}=${n(p[1], 2)}`, say: 'Pressure below minus pressure above, over the dynamic pressure.' }; }
        if (x > 1000 && y > 520) return { title: 'Two parts of the lift', tex: tx`c_l=c_\mu(\alpha+\delta)+\int_0^1\Delta c_p\,\frac{dx}c`, say: 'The push of the jet, and the pressure on the plate. Angles in radians, small.' };
        return null;
      };
      f.save('loading', 'Pressure difference', ['x_over_c', 'delta_cp'], () => Z.load, 'delta_cp = pressure coefficient below minus above');
      terms(f, 'thin plate, jet without thickness and mixing, no friction, linear in the angles. The angles of the jet are drawn as slopes.');
      return `Lift coefficient ${fx(Z.cl, 2)}. The push of the jet is ${fx(Z.react, 2)}${Z.react > 0.005 && Z.cl > 0 ? `, so the lift is ${fx(Z.cl / Z.react, 1)} times as large` : ''}.`;
    }
  });
})();
