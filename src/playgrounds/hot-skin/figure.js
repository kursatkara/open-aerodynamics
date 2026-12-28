(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n, mix, beyond } = Play.kit, { tan, max, min, PI } = Math, RD = PI / 180, EPS = 0.85, L = 6;
  const MAT = [[450, 'aluminum'], [870, 'titanium'], [1300, 'nickel alloys'], [1900, 'coated carbon']];
  /* ---------- skin and nose in equilibrium with radiation; reference temperature on the lower side, Sutton and Graves at the nose ---------- */
  const made = {};
  function solve(v) {
    const id = [v.M, v.h, v.R, v.t].join(); if (made[id]) return made[id]; const e = HYP.edge(v.M, v.h * 1000, v.t * RD); if (!e) beyond('The shock is detached from the nose. Raise the Mach number or lower the angle.');
    const skin = (x, turb) => HYP.glow(T => HYP.panel(e, x, T, { turb }).q, EPS), q = (x, turb) => EPS * HYP.SB * skin(x, turb) ** 4, xs = range(40, i => 0.05 * (L / 0.05) ** (i / 39)), g = GAS.oblique(v.M, v.t * RD, 1.4, false);
    return (made[id] = { e, skin, q, lam: xs.map(x => [x, skin(x, false)]), tur: xs.map(x => [x, skin(x, true)]), nose: HYP.glow(T => HYP.nose(e.a, e.V, v.R / 1000, T), EPS), beta: v.t > 0 ? g.beta : Math.asin(1 / v.M), p: 0.7 * e.a.p * v.M ** 2 / 1000 });
  }
  // the air at rest behind a normal shock: T0 with constant specific heats, Teq in chemical equilibrium
  function rest(e) { const a = e.a, V = e.V, p = 0.92 * a.rho * V * V + a.p; return { T0: a.T + V * V / 2 / HYP.CP, Teq: HYP.T_of(HYP.mix(a.T, a.p).h + V * V / 2, p) }; }
  const A = { M: 7, h: 28, R: 5, t: 5, x: 2 };
  Play.add({
    id: 'hot-skin', name: 'Hot skin', theory: { solve },
    params: [num('M', 'Mach number', 7, 4, 15, 0.1), num('h', 'Altitude, km', 28, 15, 55, 1), num('R', 'Nose radius, mm', 5, 1, 100, 1), num('t', 'Surface angle, degrees', 5, 0, 15, 0.5), num('x', 'Transition, m from the nose', 2, 0.2, 6, 0.1)],
    play: {
      about: 'Fly a pointed vehicle and see how hot its nose and its lower side become, and what the point of transition decides.', still: true, glide: ['M', 'h', 'R', 't', 'x'],
      runs: [{ name: 'Accelerate', path: v => [{ set: { M: 4 }, s: 0 }, { set: { M: 12 }, s: 7 }, { set: { M: v.M }, s: 0.5 }] }, { name: 'Move transition', path: v => [{ set: { x: 6 }, s: 0 }, { set: { x: 0.2 }, s: 6 }, { set: { x: v.x }, s: 0.5 }] }],
      steps: [
        { name: 'Transition', ask: 'Transition moves from 2 m to 0.5 m. What happens to the skin 1 m behind the nose?', pick: ['It stays the same', 'It becomes about 50 K hotter', 'It becomes about 300 K hotter'], right: 2, wrong: { 0: 'The layer at 1 m is now turbulent. It brings much more heat to the wall than a laminar one.', 1: 'The heat flux does not grow by a few percent only. It grows several times.' }, from: A, set: { ...A, x: 0.5 }, vs: true, then: 'About 300 K hotter: 1091 K in place of 783 K. The heat flux grows almost four times. Titanium could carry the laminar skin, the turbulent one needs nickel.' },
        { name: 'A blunter nose', ask: 'The nose radius grows ten times, from 5 to 50 mm. By how much does the temperature of the nose fall?', pick: ['By about 15%', 'By about half', 'By a factor of ten'], right: 0, wrong: { 1: 'The heat flux goes with the root of the radius, and the temperature reacts even more weakly.', 2: 'The temperature does not go with 1/r. Radiation grows with T⁴, so a small change of T balances a large change of heat.' }, from: A, set: { ...A, R: 50 }, vs: true, then: 'By 15%, from 1953 to 1655 K. The heat flux to a cold wall falls by the root of ten, and the temperature with its fourth root. That alone would give a quarter. But a cooler nose takes up more heat, so the gain is smaller.' },
        { name: 'Climb', ask: 'The vehicle climbs from 28 to 40 km at Mach 7. The air becomes six times thinner. What does the turbulent skin at 4 m do?', pick: ['It stays hot, because the Mach number is the same', 'It cools by about 220 K', 'It cools to a sixth'], right: 1, wrong: { 0: 'The Mach number sets the recovery temperature. But how much heat arrives depends on the density.', 2: 'The heat flux falls strongly, but radiation goes with T⁴, so the temperature falls much less.' }, from: A, set: { ...A, h: 40 }, vs: true, then: 'It cools from 1035 to 811 K. The recovery temperature even grows a little, but thin air carries less heat. Radiation then balances it at a lower temperature.' },
        { name: 'From Mach 7 to 10', ask: 'What happens to the nose, if the vehicle accelerates to Mach 10 at the same altitude?', pick: ['2400 K', '3000 K', '4000 K'], right: 1, wrong: { 0: 'That is a gain of less than a quarter. The heat flux grows with more than the third power of the speed, so even its fourth root rises by more.', 2: 'That would come close to the temperature of the air behind the shock. The nose radiates much heat away, so it stays well below.' }, from: A, set: { ...A, M: 10 }, vs: true, then: 'About 3000 K. This is above all materials in the figure. In reality the gas dissociates at such temperatures, and the nose needs cooling or a material that wears off.' },
        { name: 'Angle', ask: 'The surface angle grows from 5 to 15 degrees. Which number at the edge of the layer drives the heating up?', pick: ['The Mach number', 'The density', 'The speed'], right: 1, wrong: { 0: 'It falls, because a stronger shock slows the flow down more.', 2: 'It falls a little. The recovery temperature hardly changes.' }, from: A, set: { ...A, t: 15 }, vs: true, then: 'The density. The shock is stronger, and pressure and density grow. Mach number and speed at the edge fall.' }
      ],
      draw: [
        { name: 'Temperature of the skin', ask: 'A pointed vehicle flies at Mach 7 at 28 km. Its skin takes heat from the air and radiates it away. The boundary layer is laminar at first and becomes turbulent 2 m behind the nose. Draw the temperature of the skin along the lower side.', set: { M: 7, h: 28, R: 5, t: 5, x: 2 },
          x: [0, 6, 'Distance from the nose, m', [0, 1, [2, 'transition'], 3, 4, 5, 6]], y: [500, 1400, 'Temperature of the skin, K', [600, 800, 1000, 1200, 1400]], curve: v => { const s = solve(v); return [...range(40, i => 0.05 + (v.x - 0.05) * (i / 39) ** 2).map(x => [x, s.skin(x, false)]), ...range(20, i => v.x + (6 - v.x) * i / 19).map(x => [x, s.skin(x, true)])]; },
          look: [{ say: 'Behind the nose the skin becomes cooler.', ok: g => g.at(0.2) > 1.08 * g.at(1.7) }, { say: 'At transition it becomes much hotter.', ok: g => max(g.at(2.2), g.at(2.5)) > 1.15 * g.at(1.8) }, { say: 'The turbulent part stays hot up to the end.', ok: g => g.at(5.8) > 1.1 * g.at(1.8) && g.at(5.8) > 0.85 * g.at(2.4) }],
          then: t => `The laminar layer becomes thicker and brings less heat to the wall, so the skin cools down to ${fx(t.at(1.95), 0)} K. The turbulent layer brings several times more heat. The skin then has to radiate more, and since radiation grows with T⁴ it settles at ${fx(t.at(2.05), 0)} K. Titanium could carry most of the laminar part. The turbulent part needs a nickel alloy.` }
      ],
      lesson: [
        { say: 'A pointed vehicle at Mach 7 and 28 km. Its lower side is inclined by 5 degrees. The colors show the temperature at which the skin radiates as much heat as the air brings.', set: A },
        { say: 'Below, the temperature along the lower side. The blue line is a laminar layer, the orange one a turbulent layer. The thick line jumps from one to the other at the point of transition.', set: A },
        { say: 'Transition far back. Most of the skin stays below the limit of titanium.', set: { ...A, x: 6 } },
        { say: 'Transition near the nose. The same vehicle in the same flight now needs another material.', set: { ...A, x: 0.3 } },
        { say: 'Slower, at Mach 4. Now titanium is enough with any boundary layer, except close to the nose.', set: { ...A, M: 4, x: 0.3 } },
        { say: 'Mach 12 at 40 km. The nose is far too hot to survive by radiation alone. Make it blunter and see how little this helps.', set: { ...A, M: 12, h: 40 } }
      ]
    },
    // above about 2500 K oxygen dissociates, and the formulas with constant specific heats give temperatures that are too high
    limits: [{ when: (v, f) => max(f.out.Taw, f.out.nose) > 2500, say: (v, f) => `Real air dissociates at these temperatures, and this figure leaves that out. With constant specific heats the air would come to rest at ${fx(f.out.T0, 0)} K, real air in equilibrium at about ${fx(f.out.Teq / 100, 0)}00 K. ${f.out.nose > f.out.Teq ? 'The nose shown is hotter than this gas, which is impossible.' : 'The temperatures shown are too high.'} Use them only to compare cases.` }],
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), x0 = 130, wide = 900, X = x => x0 + wide * x / L, y0 = 120, k = tan(v.t * RD), hot = T => mix((T - 350) / 1750, 'flow-slow', 'comp'), at = (Z, x, xt) => Z.skin(x, x >= xt);
      f.out = { nose: Z.nose, Taw: HYP.panel(Z.e, 1, 500, { turb: true }).Taw, ...rest(Z.e) };
      // the vehicle
      f.text(40, 42, 'Temperature of the skin', { at: 0, size: 28 }).colorKey(700, 34, range(14, i => hot(350 + 125 * (i + 0.5))), [[0, '350'], [6, '1100'], [14, '2100 or more']], { w: 260, title: 'T, K' }); f.line([[x0, y0], [x0 + 260, y0 - 26], [X(L), y0 - 26], [X(L), y0 + wide * k + 8], [x0, y0]], { c: 'body', w: 0, area: true });
      const far = min(X(L), x0 + (370 - y0) / tan(Z.beta)); f.line([[x0 - 6, y0], [far, y0 + (far - x0) * tan(Z.beta)]], { c: GRAY, w: 3 });
      const N = 48; range(N, i => { const a = L * i / N, b = L * (i + 1) / N, T = at(Z, max(0.05, (a + b) / 2), v.x); f.line([[X(a), y0 + wide * a / L * k], [X(b) + 1, y0 + wide * b / L * k], [X(b) + 1, y0 + wide * b / L * k + 15], [X(a), y0 + wide * a / L * k + 15]], { c: hot(T), w: 0, area: true }); });
      f.line(range(25, i => [x0 + 11 * Math.cos(2 * PI * i / 24), y0 + 4 + 11 * Math.sin(2 * PI * i / 24)]), { c: hot(Z.nose), w: 0, area: true }).arrow([40, y0 + 4], [100, y0 + 4], { c: GREEN, w: 4 }); f.line([[X(v.x), y0 - 34], [X(v.x), y0 + wide * v.x / L * k + 22]], { c: ORANGE, w: 3 }).text(min(X(v.x), X(L) - 40), y0 - 54, 'transition', { size: 24, c: ORANGE });
      // along the skin
      const hottest = max(...[Z, G].filter(Boolean).flatMap(q => q.tur.map(p => p[1]))), top = [2100, 3000, 4500].find(q => hottest <= q) || 4500, st = top === 2100 ? 300 : top === 3000 ? 450 : 700, S = f.axes({ x: x0, y: 470, w: wide, h: 320, xr: [0, L], yr: [300, top], xt: [0, 1, 2, 3, 4, 5, 6], yt: range(7, i => 300 + i * st), dx: 0, dy: 0, xl: '', yl: '' }); f.text(40, 412, 'Along the lower side, K', { at: 0, size: 28 }).text(x0 + wide, 842, 'distance from the nose, m', { at: 1, size: 24, c: GRAY });
      MAT.forEach(([T, s]) => f.line([S(0, T), S(L, T)], { c: 'line', w: 2 }).text(X(L) + 10, min(772, S(0, T)[1]), s, { at: 0, size: 22, c: GRAY }));
      const whole = (Z, xt) => [...Z.lam.filter(q => q[0] < xt), [xt, Z.skin(xt, false)], [xt, Z.skin(xt, true)], ...Z.tur.filter(q => q[0] > xt)], put = (l, o, say) => f.within(S, l, 300, top, o, say);
      put(Z.lam, { c: BLUE, w: 2.5 }); put(Z.tur, { c: ORANGE, w: 2.5 }, T => `up to ${fx(T, 0)} K`); if (G) put(whole(G, v.ref.x), OLD); put(whole(Z, v.x), { c: K, w: 6 });
      const near = S(v.x, 300); f.handles = [{ name: 'x', x: near[0], y: near[1], to: x => (x - x0) / wide * L }];
      const facts = (Z, w) => [['Nose', fx(Z.nose, 0) + ' K', RED], ['1 m, laminar', fx(Z.skin(1, false), 0) + ' K', BLUE], ['1 m, turbulent', fx(Z.skin(1, true), 0) + ' K', ORANGE], ['4 m, laminar', fx(Z.skin(4, false), 0) + ' K', BLUE], ['4 m, turbulent', fx(Z.skin(4, true), 0) + ' K', ORANGE], ['Edge Mach number', fx(Z.e.M, 2)], ['Recovery, turbulent', fx(HYP.panel(Z.e, 1, 500, { turb: true }).Taw, 0) + ' K'], ['Re at 1 m', fx(Z.e.p / (HYP.RA * Z.e.T) * Z.e.u / HYP.mu(Z.e.T) / 1e6, 2) + ' × 10⁶'], ['Dynamic pressure', fx(Z.p, 0) + ' kPa']]; rows(f, 1120, 120, facts(Z), v, G && facts(G));
      const area = (Z, xt) => { let s = 0; const M = 60; for (let i = 0; i < M; i++) { const x = L * ((i + 0.5) / M) ** 2; s += EPS * HYP.SB * at(Z, x, xt) ** 4 * 2 * L * (i + 0.5) / (M * M); } return s / 1000; }, power = (Z, xt) => { const q = area(Z, xt); return q < 1000 ? fx(q, 0) + ' kW per m width' : fx(q / 1000, 1) + ' MW per m'; }; f.text(1120, 550, 'Heat to the lower side', { at: 0, size: 26 }).text(1580, 550, power(Z, v.x), { at: 1, size: 26 }); if (G) f.text(1580, 590, `${v.tag === 'B' ? 'A' : 'B'}: ${power(G, v.ref.x)}`, { at: 1, size: 24, c: GRAY });
      ['The skin has the emissivity 0.85.', 'Drag the point on the lower axis', 'to move transition.'].forEach((t, i) => f.text(1220, 660 + 34 * i, t, { at: 0, size: 24, c: GRAY }));
      f.tip = (x, y) => {
        if ((x - x0) ** 2 + (y - y0) ** 2 < 900) return { title: 'Nose', tex: tx`1.74\times10^{-4}\sqrt{\frac{\rho_\infty}R}\,V_\infty^3\left(1-\frac{h_w}{h_0}\right)=\varepsilon\sigma T_w^4`, say: `The balance gives ${fx(Z.nose, 0)} K.` };
        if (x > x0 && x < X(L) && y > 60 && y < 800) { const s = max(0.05, (x - x0) / wide * L), t = s >= v.x, T = Z.skin(s, t), P = HYP.panel(Z.e, s, T, { turb: t }); return { title: `${fx(s, 1)} m from the nose, ${t ? 'turbulent' : 'laminar'}`, tex: t ? tx`St^*=\frac{0.0296}{(Re_x^*)^{1/5}Pr^{2/3}}=${n(1000 * P.St, 2)}\times10^{-3}` : tx`St^*=\frac{0.332}{\sqrt{Re_x^*}\,Pr^{2/3}}=${n(1000 * P.St, 2)}\times10^{-3}`, say: `Skin ${fx(T, 0)} K, reference temperature ${fx(P.Ts, 0)} K, heat flux ${fx(P.q / 1000, 1)} kW/m².` }; }
        return null;
      };
      f.save('skin', 'Temperature of the skin', ['x_m', 'T_laminar_K', 'T_turbulent_K'], () => Z.lam.map((q, i) => [q[0], q[1], Z.tur[i][1]]), 'On the lower side, if the layer were laminar or turbulent from the nose on');
      terms(f, 'air with constant specific heats, reference temperature, sudden transition, radiation only. The entropy layer of the nose is left out.');
      return `The nose is at ${fx(Z.nose, 0)} K. The skin ${v.x < L ? `rises from ${fx(Z.skin(v.x, false), 0)} to ${fx(Z.skin(v.x, true), 0)} K at transition` : 'is laminar along its whole length'}.`;
    }
  });
})();
