(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n, nice } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, asin, ceil } = Math;
  /* ---------- a light airplane in steady flight: the model of flight.js, with the values of the section on performance ---------- */
  const TOP = 80, ENGINE = 0.3, kept = new Map();      // ENGINE = share of the energy of the fuel that reaches the shaft
  const craft = v => ({ ...FLY.CAR, W: v.W * 1000, b: v.b, CD0: v.C });
  function solve(v) {
    const key = [v.V, v.h, v.p, v.W, v.b, v.C, v.u].join(); if (kept.has(key)) return kept.get(key);
    const p = craft(v), h = v.h * 1000, { rho } = ATM.at(h), set = v.p / 100, pa = V => FLY.power(p, V, h, set), need = V => V * FLY.drag(p, V, rho), w = V => (pa(V) - need(V)) / p.W, Vs = FLY.stall(p, rho);
    const now = { CL: FLY.lift(p, v.V, rho), D: FLY.drag(p, v.V, rho), R: need(v.V), A: pa(v.V), w: w(v.V) }, l = range(121, i => Vs + (TOP - Vs) * i / 120).map(V => ({ V, R: need(V), A: pa(V), w: w(V) }));
    const Vy = FLY.top(w, Vs, 110), up = w(Vy) > 0, flat = FLY.top(V => w(V) / (V + v.u), max(Vs, 1 - v.u), 110);      // the best path over the ground; eta = the propeller when its thrust is the drag
    const eta = 0.85 * 2 / (1 + sqrt(1 + 2 * now.D / (rho * PI * p.d * p.d / 4 * v.V * v.V))), S = { p, rho, now, l, Vs, Vy, wy: w(Vy), flat, wf: w(flat), up, stalled: v.V < Vs, E: now.CL / FLY.CD(p, now.CL), fuel: now.D * 1e5 / (eta * ENGINE * FLY.FUEL), g: asin(max(-1, min(1, now.w / v.V))), top: up ? FLY.ceiling({ ...p, P: p.P * set }) : 0 };
    if (kept.size > 90) kept.clear(); kept.set(key, S); return S;
  }
  const OUT = [[2.3, -0.1], [1.95, 0.36], [0.85, 0.5], [0.2, 0.98], [-1, 0.93], [-1.9, 0.45], [-4.7, 0.27], [-4.8, 0.02], [-1.7, -0.38], [1.3, -0.42], [2.3, -0.1]], FIN = [[-3.9, 0.3], [-4.45, 1.25], [-4.85, 1.25], [-4.8, 0.2]];
  const CAR = { V: 39, h: 0, p: 100, W: 10.5, b: 11, C: 0.027, u: 0 }, GLIDE = { ...CAR, p: 0 };
  Play.add({
    id: 'climb-cruise-glide', name: 'Climb, cruise and glide', theory: { solve },
    params: [num('V', 'Flight speed, m/s', 39, 20, TOP, 0.5), num('p', 'Engine setting, %', 100, 0, 100, 5, [0, 100, 1]), num('h', 'Altitude, km', 0, 0, 8, 0.1), num('W', 'Weight, kN', 10.5, 7, 13, 0.1), num('b', 'Span, m', 11, 8, 18, 0.1), num('C', 'Drag at zero lift CD,0', 0.027, 0.012, 0.045, 0.001), num('u', 'Tailwind, m/s', 0, -20, 20, 1)],
    limits: [{ when: (v, f) => f.out.stalled, say: (v, f) => `The airplane cannot fly this slowly. It would need CL = ${fx(f.out.CL, 2)}, and its wing gives at most 1.5. The slowest speed here is ${fx(f.out.Vs, 1)} m/s.` }],
    play: {
      about: 'Choose the speed and the engine setting, load the airplane, take it high, or stop the engine, and see it climb, cruise or glide.', still: true, glide: ['V', 'h', 'p', 'W'],
      runs: [{ name: 'Speed up', path: () => [{ set: { V: 27 }, s: 0 }, { set: { V: 78 }, s: 8 }] }, { name: 'Take it high', path: v => [{ set: { h: 0, V: 45, p: 100 }, s: 0 }, { set: { h: 7 }, s: 8 }, { set: { h: v.h, V: v.V, p: v.p }, s: 1 }] }],
      steps: [
        { name: 'The engine stops', ask: 'The airplane climbs at 39 m/s when the engine stops. The pilot keeps the speed. On which path does the airplane go on?', pick: ['It falls steeply', 'About 1 m down for each 13 m forward', 'It stays level for a while'], right: 1, wrong: { 0: 'The wings carry the airplane as long as it flies fast enough, with or without the engine. The engine only balances the drag.', 2: 'Without thrust nothing balances the drag in level flight, so the speed would fall at once.' }, from: CAR, set: GLIDE, vs: true, then: 'It glides with the ratio L/D = 13. A part of the weight along the path now does the work of the propeller.' },
        { name: 'A heavy load', ask: 'The airplane glides at its best speed. The same airplane with 13 kN in place of 10.5 kN also glides at its best speed. What changes?', pick: ['The glide ratio', 'Only the speed', 'Nothing'], right: 1, wrong: { 0: 'The glide ratio is the best L/D, and the weight does not enter it.', 2: 'The path stays the same, but the heavier airplane needs more lift, and it gets it from more speed.' }, from: GLIDE, set: { ...GLIDE, W: 13, V: 43 }, vs: true, then: 'Only the speed: 43 m/s in place of 39. The best L/D belongs to one lift coefficient, and more weight at the same coefficient needs more speed.' },
        { name: 'Half the power', ask: 'The pilot sets the engine to 50% at 39 m/s. How does the rate of climb change?', pick: ['It falls to a half', 'It falls to less than a third', 'It stays'], right: 1, wrong: { 0: 'That would be so without drag. Only the power that is left after the drag makes the airplane climb.', 2: 'The speed stays, but the power for climbing comes from the engine.' }, from: CAR, set: { ...CAR, p: 50 }, vs: true, then: 'It falls from 5.2 to 1.5 m/s. The drag still takes its 31 kW, so the surplus falls much more than the power.' },
        { name: 'High up', ask: 'The airplane flies at 5 km with full power. What is left of its fastest climb of 5.2 m/s?', pick: ['About 1.3 m/s', 'About 3 m/s', 'All of it, the air has less drag'], right: 0, wrong: { 1: 'That is too much. The drag takes its share of the power first, so what is left for climbing falls much more than the power of the engine.', 2: 'At the best lift coefficient the drag is the same at every altitude. But it flies faster, so it takes more power, and the engine has less.' }, from: CAR, set: { ...CAR, h: 5, V: 43 }, vs: true, then: 'About 1.3 m/s. The engine gets less air and has lost almost half of its power, and the airplane has to fly faster to carry its weight.' },
        { name: 'Against the wind', ask: 'The engine is off, and the wind blows with 15 m/s against the airplane. Should it glide faster or slower than in calm air to get far?', pick: ['Slower, to stay up longer', 'The same', 'Faster'], right: 2, wrong: { 0: 'A slower airplane stays up longer, but it also gives the wind more time to carry it back.', 1: 'The best speed is for the longest way through the air. Now the way over the ground counts.' }, from: { ...GLIDE, u: -15 }, set: { ...GLIDE, u: -15, V: 44 }, vs: true, then: 'Faster, at 44 m/s. The gain is small, 8.3 against 8.1 km for each kilometer of height. The wind itself costs a third of the distance.' }
      ],
      draw: [
        { name: 'Power against speed', ask: 'A heavy light airplane with short wings, 13 kN and a span of 8 m, flies level near the ground. Draw the power that this takes, from the stall to 80 m/s. The dot is the value just above the stall.', set: { V: 39, p: 100, h: 0, W: 13, b: 8, C: 0.027, u: 0 },
          x: [25, 80, 'Flight speed, m/s', [30, 40, 50, 60, 70, 80]], y: [0, 180, 'Power needed, kW', [0, 40, 80, 120, 160]], given: [[29.6, 'stall', 0.4, -1]], curve: v => solve(v).l.map(q => [q.V, q.R / 1000]),
          look: [{ say: 'The least power is not at the lowest speed.', ok: g => { const a = g.at(30); return g.min < 0.98 * a && g.minAt > 31 && g.minAt < 55; } }, { say: 'At first the power hardly changes.', ok: g => abs(g.at(45) - g.at(31)) < 25 && g.at(80) > 1.4 * g.at(40) }, { say: 'At high speed it rises more and more steeply.', ok: g => g.at(80) - g.at(65) > 1.3 * (g.at(60) - g.at(45)) && g.at(80) > g.at(60) }],
          then: t => `Slow flight needs a large lift coefficient, and with it comes a large induced drag. Fast flight has little of it, but the friction and the pressure drag grow with V², and the power with V³. Between the two the power is least: ${fx(t.min, 0)} kW at ${fx(t.minAt, 0)} m/s, against ${fx(t.at(80), 0)} kW at 80 m/s. Below that speed, flying more slowly takes more power.` }
      ],
      lesson: [
        { say: 'Steady climb with full power at 39 m/s. The thrust is much larger than the drag, and the rest of it carries a part of the weight.', set: CAR },
        { say: 'At 69 m/s the two power curves meet. All of the power goes into drag, and the airplane flies level at its top speed.', set: { ...CAR, V: 69 } },
        { say: 'At 50% of the power and 39 m/s the climb is slow. Level flight at this speed needs still less.', set: { ...CAR, p: 50 } },
        { say: 'The engine is off. The curve at the bottom now shows how fast the airplane sinks. The dashed line from the origin touches it at the best glide.', set: GLIDE },
        { say: 'At 29.5 m/s the airplane sinks most slowly. It stays up longer but does not get as far.', set: { ...GLIDE, V: 29.5 } },
        { say: 'Full power again, at 6 km. Stall speed and top speed come closer to each other, and the climb is almost gone.', set: { ...CAR, h: 6, V: 45 } }
      ]
    },
    make(f, v) {
      const S = solve(v), Q = v.ref && solve(v.ref), q = S.now, cx = 430, cy = 285, m = 34, g = S.stalled ? 0 : S.g; f.out = { stalled: S.stalled, CL: q.CL, Vs: S.Vs };
      // the airplane on its path. The nose stands above the path by the angle of attack, from the slope of a wing with this aspect ratio
      const al = min(q.CL, 1.5) / (2 * PI / (1 + 2 / FLY.AR(S.p))) - 0.07, th = g + al, P = ([x, y], a = th, k = m) => [cx + k * (x * cos(a) - y * sin(a)), cy - k * (x * sin(a) + y * cos(a))];
      f.text(60, 40, S.stalled ? 'Below the stall speed' : abs(q.w) < 0.05 ? 'Level flight' : q.w > 0 ? 'Steady climb' : v.p ? 'Steady descent' : 'Glide', { at: 0, size: 30, c: S.stalled ? RED : K });
      f.line([P([-10.4, 0], g), P([10.4, 0], g)], { c: GRAY, w: 2.5, dash: 'dash' }).line([P([4.9, 0], 0), P([10.4, 0], 0)], { c: GRAY, w: 1.5 });
      if (!S.stalled && abs(g) > 0.02) f.text(cx + 11 * m, cy - 5.6 * m * sin(g), `${fx(abs(g) * 180 / PI, 1)}°`, { at: 0, size: 26 });
      f.line(FIN.map(a => P(a)), BODY).line(OUT.map(a => P(a)), BODY).line([P([0.6, -0.18]), P([-0.85, -0.28])], { w: 9, c: K }).line([P([-3.9, 0.12]), P([-4.85, 0.1])], { w: 7, c: K }).line([P([2.35, 0.95]), P([2.35, -0.95])], { w: 4, c: GRAY });
      const big = 14 / 1000, small = 56 / 1000, along = (d, a, l) => [cx + (d * m) * cos(g) + l * cos(a), cy - (d * m) * sin(g) - l * sin(a)];      // lift and weight in one scale, thrust and drag in another
      if (!S.stalled) {
        const L = S.p.W * cos(g) * big, W = S.p.W * big, T = q.A / v.V * small, D = q.D * small, a = [cx, cy], up = along(0, g + PI / 2, L);
        f.arrow(a, up, { c: BLUE, w: 6 }).arrow(a, [cx, cy + W], { c: RED, w: 6 }).arrow(along(-1.2, g, 0), along(-1.2, g + PI, D), { c: ORANGE, w: 6 }); if (T > 4) f.arrow(along(2.6, g, 0), along(2.6, g, T), { c: GREEN, w: 6 });
        f.text(up[0] + 18, up[1] + 6, 'L', { at: 0, c: BLUE }).text(cx + 18, cy + W - 6, 'W', { at: 0, c: RED }); const d = along(-1.2, g + PI, D), t = along(2.6, g, T); f.text(min(d[0], P([-4.8, 0])[0]) - 14, d[1] + (g > 0 ? 34 : -30), 'D', { at: 1, c: ORANGE }); if (T > 4) f.text(t[0], t[1] - 34, 'T', { at: 0.5, c: GREEN });
      }
      f.arrowKey(500, 40, 70, 'L, W: 5 kN', { c: BLUE, w: 5 }).arrowKey(500, 74, 56, 'T, D: 1 kN', { c: ORANGE, w: 5 });
      f.text(60, 500, `V = ${fx(v.V, 1)} m/s, ρ = ${fx(S.rho, 3)} kg/m³`, { at: 0, size: 26 });
      // vertical speed over flight speed, with the line that touches at the flattest path over the ground
      const hi = f.reach(0, max(2, S.wy * 1.12, Q ? Q.wy * 1.12 : 0)), lo = -6, st = nice((hi - lo) / 4), H = f.axes({ x: 110, y: 590, w: 640, h: 215, xr: [0, TOP], yr: [lo, hi], xt: range(5, i => 20 * i), yt: range(40, i => ceil(lo / st) * st + i * st).filter(a => a <= hi), dx: 0, dy: st < 1 ? 1 : 0, xl: '', yl: '', zero: true });
      f.text(136, 556, 'Climb (+) and sink (−), m/s, over the speed, m/s', { at: 0, size: 26 }); if (Q) f.within(H, Q.l.map(a => [a.V, a.w]), lo, hi, OLD);
      { const k = S.wf / (S.flat + v.u), x0 = max(0, -v.u), e = min(TOP, k > 0 ? hi / k - v.u : k < 0 ? lo / k - v.u : TOP), a = x0 + v.u; f.line([H(x0, k * a), H(e, k * (e + v.u))], { c: GREEN, w: 2.5, dash: 'dash' }); }
      f.within(H, S.l.map(a => [a.V, a.w]), lo, hi, { c: BLUE, w: 5 }); if (S.flat <= TOP && S.wf > lo) f.dot(H(S.flat, S.wf), { c: GREEN, w: 10 }); if (!S.stalled && q.w >= lo) f.dot(H(v.V, q.w), { c: ORANGE, w: 14 });
      // power
      const lim = f.reach(1, 140), B = f.axes({ x: 910, y: 80, w: 600, h: 320, xr: [0, TOP], yr: [0, lim], xt: range(9, i => 10 * i), yt: range(8, i => 20 * i), dx: 0, dy: 0, xl: '', yl: '' }), C = (l, k, o) => f.within(B, l.map(a => [a.V, a[k] / 1000]), 0, lim, o);
      f.text(910, 30, 'Power, kW, over the flight speed, m/s', { at: 0, size: 28 }).line([B(S.Vs, 0), B(S.Vs, lim)], { c: RED, w: 2.5, dash: 'dash' }).text(B(S.Vs, 0)[0] - 10, 100, 'stall', { at: 1, size: 24, c: RED });
      if (Q) { C(Q.l, 'R', OLD); C(Q.l, 'A', OLD); } if (v.p) C(S.l, 'A', { c: GREEN, w: 5 }); C(S.l, 'R', { c: ORANGE, w: 5.5 });
      const at = B(v.V, min(lim, q.R / 1000)); if (!S.stalled) { if (v.p && abs(q.A - q.R) > 4000 && q.R < lim * 1000) f.arrow(at, B(v.V, min(lim, q.A / 1000)), { c: BLUE, w: 4 }); f.dot(at, { c: ORANGE, w: 14 }); }
      f.text(1500, B(0, 14)[1], 'needed, DV', { at: 1, size: 24, c: ORANGE, halo: true }); f.text(1500, B(0, 32)[1], 'of the propeller, TV', { at: 1, size: 24, c: GREEN, halo: true });
      f.handles = [{ name: 'V', x: at[0], y: at[1], to: x => max(20, min(TOP, (x - 910) / 600 * TOP)) }];
      const none = '–', ground = (S, v) => (S.stalled || abs(S.now.w) < 0.05 ? none : `${fx(abs((v.V + v.u) / S.now.w), 1)} km`), facts = (S, v) => [['Lift coefficient C_L', fx(S.now.CL, 2), S.stalled ? RED : undefined], ['L/D', S.stalled ? none : fx(S.E, 1)], ['Power needed', S.stalled ? none : fx(S.now.R / 1000, 1) + ' kW', ORANGE], ['Power of the propeller', fx(S.now.A / 1000, 1) + ' kW', GREEN], [S.now.w < 0 ? 'Sink speed' : 'Rate of climb', S.stalled ? none : fx(abs(S.now.w), 2) + ' m/s', BLUE], ['Over ground, per km of height', ground(S, v)], ['Fuel for 100 km of level flight', S.stalled ? none : fx(S.fuel, 1) + ' kg'], [S.up ? 'Fastest climb here' : 'Least sink here', `${fx(abs(S.wy), 1)} m/s at ${fx(S.Vy, 0)} m/s`]];
      rows(f, 960, 500, facts(S, v), v, Q && facts(Q, v.ref));
      f.tip = (x, y) => {
        if (x < 880 && y < 520) return { title: 'Forces along and across the path', tex: tx`L=W\cos\gamma=${n(S.p.W * cos(g) / 1000, 2)}\,\text{kN}\\ T-D=W\sin\gamma=${n(S.p.W * sin(g), 0)}\,\text{N}`, say: 'Thrust and drag are drawn four times as large as lift and weight. The drag is computed with L = W. The nose stands above the path by the angle of attack.' };
        if (x < 880) return { title: 'Vertical speed', tex: tx`w=\frac{P_A-P_R}{W}=\frac{${n(q.A / 1000, 1)}-${n(q.R / 1000, 1)}}{${n(v.W, 1)}}=${n(q.w, 2)}\,\text{m/s}`, say: `The dashed line touches where the path over the ground is ${S.up ? 'steepest' : 'flattest'}, at ${fx(S.flat, 1)} m/s. It starts at the speed of the headwind.` };
        if (y < 440) { const V = max(S.Vs, min(TOP, (x - 910) / 600 * TOP)), D = FLY.drag(S.p, V, S.rho); return { title: `Power at ${fx(V, 1)} m/s`, tex: tx`P_R=DV=${n(D, 0)}\cdot${n(V, 1)}=${n(D * V / 1000, 1)}\,\text{kW}\\ P_A=${n(FLY.power(S.p, V, v.h * 1000, v.p / 100) / 1000, 1)}\,\text{kW}`, say: 'The propeller loses more at low speed, because it has to accelerate slow air.' }; }
        if (y > 620 && y < 760) return { title: 'Path and fuel', tex: tx`\frac{\text{distance}}{\text{height}}=\frac{V+u_w}{|w|},\qquad m_f=\frac{D\,x}{\eta_oe_f}`, say: `30% of the energy of the fuel (43 MJ/kg) reaches the shaft, and the propeller passes on ${fx(100 * q.D * 1e5 / (S.fuel * ENGINE * FLY.FUEL), 0)}% of it.` };
        return { title: 'Drag polar', tex: tx`C_D=${n(v.C, 3)}+\frac{C_L^2}{\pi e_0A\!R}=${n(FLY.CD(S.p, q.CL), 4)},\qquad A\!R=${n(FLY.AR(S.p), 2)}`, say: 'e0 = 0.78 for each span. A longer wing would be heavier; the weight here does not follow it.' };
      };
      f.save('performance', 'Power and climb against speed', ['speed_m_s', 'power_needed_W', 'power_available_W', 'climb_speed_m_s'], () => S.l.map(q => [q.V, q.R, q.A, q.w]), 'True airspeed, from the stall speed on. A negative climb speed is a sink rate');
      terms(f, 'steady flight, parabolic polar with e0 = 0.78, S = 16.2 m², CL,max = 1.5; 120 kW at sea level, falling with the density; propeller from momentum theory × 0.85.');
      if (S.stalled) return `Below the stall speed of ${fx(S.Vs, 1)} m/s. The wing cannot carry the weight.`;
      const best = S.up ? `The fastest climb is at ${fx(S.Vy, 0)} m/s, and the ceiling at this engine setting is ${fx(S.top / 1000, 1)} km.` : `The least sink is at ${fx(S.Vy, 0)} m/s, the ${v.u ? 'flattest path over the ground' : 'flattest glide'} at ${fx(S.flat, 0)} m/s.`;
      return abs(q.w) < 0.05 ? `Level flight: the propeller gives just what the drag needs. ${best}` : q.w > 0 ? `The airplane climbs with ${fx(q.w, 1)} m/s. ${best}` : `The airplane sinks with ${fx(-q.w, 1)} m/s${S.up ? ' at this speed' : ''}. ${best}`;
    }
  });
})();
