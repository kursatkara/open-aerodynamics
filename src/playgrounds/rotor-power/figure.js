(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, cos, sin, atan2, hypot, round } = Math, RHO = 1.225, G0 = 9.81, SOUND = 340.3;
  /* ---------- a drone with v.n rotors in steady flight with the speed V and the climb speed C: momentum theory after Glauert ---------- */
  const KAP = 1.2, SIG = 0.1, CD = 0.025, CL = 0.71, kept = new Map();      // CL = mean lift coefficient of the blades in hover: it sets the tip speed
  function point(v, V, C) {
    const A = v.n * PI * v.R * v.R, W = v.m * G0, D = 0.5 * RHO * V * V * v.f, T = hypot(W, D), al = atan2(D, W), vh = sqrt(T / 2 / RHO / A), vt = sqrt(6 * W / (RHO * A * SIG * CL)), X = V * cos(al) - C * sin(al), N = V * sin(al) + C * cos(al);
    const gl = () => { let a = 0, b = 3 * vh; for (let i = 0; i < 50; i++) { const q = (a + b) / 2; if (q - vh * vh / hypot(X, N + q) > 0) b = q; else a = q; } return (a + b) / 2; }, q = min(1, V / vh), vi = C >= 0 ? gl() : (1 - q) * vh * ROTOR.climb(C / vh) + (q ? q * gl() : 0);
    const ind = KAP * T * vi, prof = RHO * A * vt ** 3 * SIG * CD / 8 * (1 + 4.65 * (X / vt) ** 2), par = D * V, up = W * C, P = ind + prof + par + up; return { V, T, al, vh, vt, vi, N, X, ind, prof, par, up, P, DL: T / A, ring: -C / vh >= ROTOR.VRS.from && -C / vh <= ROTOR.VRS.to && V < ROTOR.VRS.V * vh };
  }
  function solve(v) {
    const key = [v.V, v.C, v.m, v.R, v.n, v.f, v.b].join(); if (kept.has(key)) return kept.get(key); const l = range(126, i => point(v, i / 5, v.C)), level = v.C ? range(126, i => point(v, i / 5, 0)) : l, h = point(v, 0, 0), now = point(v, v.V, v.C), end = level.reduce((a, b) => (b.P < a.P ? b : a)), far = level.slice(3).reduce((a, b) => (b.P / b.V < a.P / a.V ? b : a)), E = v.b / 100 * v.m * 200 * 3600 * 0.7;
    const S = { l, h, now, end, far, E, t: v.C || now.P <= 0 ? null : E / now.P };      // a battery is emptied in level flight: a climb or descent ends much earlier
    if (kept.size > 90) kept.clear(); kept.set(key, S); return S;
  }
  const CAM = { V: 0, C: 0, m: 1.5, R: 0.12, n: 4, f: 0.015, b: 30 };
  Play.add({
    id: 'rotor-power', name: 'Rotor power', theory: { solve, point },
    params: [num('V', 'Forward speed, m/s', 0, 0, 25, 0.5), num('C', 'Climb speed, m/s', 0, -8, 8, 0.5), num('m', 'Mass, kg', 1.5, 0.5, 8, 0.1), num('R', 'Radius of a rotor, m', 0.12, 0.08, 0.35, 0.01), whole(num('n', 'Number of rotors', 4, 1, 8, 1)), num('f', 'Drag area, m²', 0.015, 0.002, 0.05, 0.001), num('b', 'Battery, % of the mass', 30, 10, 60, 1)],
    play: {
      about: 'Fly a drone from hover to cruise, see where its power goes and how long the battery lasts.', still: true, glide: ['V', 'C', 'm', 'R'],
      runs: [{ name: 'Speed up', path: () => [{ set: { V: 0 }, s: 0 }, { set: { V: 25 }, s: 9 }] }, { name: 'Sink into the wake', path: () => [{ set: { V: 0, C: 0 }, s: 0 }, { set: { C: -8 }, s: 7 }, { set: { C: 0 }, s: 1 }] }],
      challenge: {
        ask: 'A drone of 1.5 kg with four rotors hovers for less than half an hour. It has to watch a site for 45 minutes and pass through a door. Change the rotors and the battery.',
        given: ['V', 'C', 'm', 'n', 'f'],
        goals: (v, f) => [{ say: 'Hover for at least 45 min', is: `${fx(f.out.min, 0)} min`, ok: f.out.min >= 45 }, { say: 'Battery at most 38% of the mass', is: `${fx(v.b, 0)}%`, ok: v.b <= 38 }, { say: 'Rotor radius at most 0.16 m', is: `${fx(v.R, 2)} m`, ok: v.R <= 0.16 }],
        hint: 'Two changes are allowed, and neither is enough alone. How does the power in hover depend on the radius when the weight stays the same?',
        solution: [{ R: 0.16, b: 38 }],
        then: 'The total mass is fixed here, so the time grows in proportion to the battery. The induced power falls like one over the radius, because a large rotor moves more air more slowly. This is why drones for long flights have large rotors that turn slowly.'
      },
      steps: [
        { name: 'Larger rotors', ask: 'We double the radius of the rotors of this drone and keep its mass. What happens to the power in hover?', pick: ['It doubles', 'It stays the same', 'It falls to about half'], right: 2, wrong: { 0: 'A larger rotor may seem to need more power. But it moves more air, and moves it more slowly.', 1: 'The thrust stays, but the power is thrust times the speed of the air through the disk.' }, from: CAM, set: { ...CAM, R: 0.24 }, vs: true, then: 'It falls from 130 W to 65 W, exactly half. The disk area is four times as large, so the induced velocity halves. The tip speed halves too, and with it the profile power.' },
        { name: 'More weight', ask: 'The drone picks up a load that doubles its mass. By which factor does the power in hover grow?', pick: ['1.4', '2', '2.8'], right: 2, wrong: { 0: 'That is the factor of the induced velocity alone.', 1: 'That is the factor of the thrust alone. The induced velocity grows too.' }, from: CAM, set: { ...CAM, m: 3 }, vs: true, then: 'By 2.8, which is 2 to the power 3/2. The thrust doubles, and the induced velocity grows with the square root of 2.' },
        { name: 'Hover or fly', ask: 'You want the drone to stay in the air as long as possible. What should it do?', pick: ['Hover', 'Fly slowly forward', 'Fly as fast as it can'], right: 1, wrong: { 0: 'In hover the rotor has to make all of its downwash itself. That costs the most.', 2: 'At high speed the drag of the body takes most of the power.' }, from: CAM, set: { ...CAM, V: 11 }, vs: true, then: 'Fly at about 11 m/s. The power is 27% lower than in hover, because the rotors meet more air and need less induced velocity. Beyond this speed the drag of the body takes over.' },
        { name: 'Down through the wake', ask: 'The drone sinks vertically at 5 m/s. What is the risk?', pick: ['None, it saves power', 'The rotor sinks into its own wake', 'The rotor turns backward'], right: 1, wrong: { 0: 'At 5 m/s the sink rate is close to the speed of the air through the rotor, and the wake cannot get away.', 2: 'The motor still drives the rotor. A rotor driven by the air alone needs a much faster descent.' }, from: CAM, set: { ...CAM, C: -5 }, then: 'The tip vortices stay around the rotor and form a ring. Thrust fluctuates. The induced velocity is now much larger than in hover, so little power is saved. Flying forward ends it.' },
        { name: 'Drag', ask: 'We halve the drag area. Which of the two best speeds moves more?', pick: ['The one for the longest flight', 'The one for the longest range', 'Neither moves'], right: 1, wrong: { 0: 'That speed is low, and there the drag of the body is only a small part of the power.', 2: 'Both contain the drag of the body, so both move.' }, from: { ...CAM, V: 17 }, set: { ...CAM, V: 21, f: 0.0075 }, vs: true, then: 'The one for the longest range, from 17 to 21 m/s. The one for the longest flight goes from 11 to 13 m/s. At high speed the drag of the body matters most.' }
      ],
      draw: [
        { name: 'Power of a drone', ask: 'A drone of 1.5 kg with four rotors hovers. Now it flies forward, faster and faster, up to 25 m/s. Draw the power that it needs. The dot is the value in hover.', set: { V: 0, C: 0, m: 1.5, R: 0.12, n: 4, f: 0.015, b: 30 },
          x: [0, 25, 'Forward speed, m/s', [[0, 'hover'], 5, 10, 15, 20, 25]], y: [0, 240, 'Power, W', [0, 50, 100, 150, 200]], given: [[0, 'hover', 0.8, -1]], curve: v => solve(v).l.map(q => [q.V, q.P]),
          look: [{ say: 'At first the power falls.', ok: g => g.at(9) < 0.93 * g.at(0.3) }, { say: 'It is least at a moderate speed.', ok: g => g.minAt > 5 && g.minAt < 18 && g.min < 0.93 * g.at(0.3) }, { say: 'At high speed it is above the power in hover.', ok: g => g.at(25) > 1.1 * g.at(0.3) }],
          then: t => `In hover the rotors have to push the same air down again and again. In forward flight they meet fresh air all the time, and the same thrust costs less. So the power falls from ${fx(t.at(0), 0)} W to ${fx(t.min, 0)} W at ${fx(t.minAt, 0)} m/s. Then the drag of the body takes over, and it grows with V³. A drone that has to wait uses less energy when it flies slowly than when it hovers.` }
      ],
      lesson: [
        { say: 'Hover. The rotors draw air from above and push it down. The jet below is twice as fast as the air at the disk.', set: CAM },
        { say: 'Most of the power is induced power, the price for moving air down. The rest is drag of the blades.', set: CAM },
        { say: 'At 6 m/s the wake is blown back. The rotors now meet more air and move it down more slowly.', set: { ...CAM, V: 6 } },
        { say: 'At 11 m/s the power is lowest. This speed gives the longest time in the air.', set: { ...CAM, V: 11 } },
        { say: 'At 17 m/s the power per distance is lowest: the tangent from the origin touches the curve. This speed gives the longest range.', set: { ...CAM, V: 17 } },
        { say: 'At 24 m/s the drag of the body takes most of the power, and the drone leans forward.', set: { ...CAM, V: 24 } }
      ]
    },
    // the tip of the blade that advances into the wind; above about Mach 0.7 shocks begin to form there
    limits: [{ when: (v, f) => f.out.M > 0.7, say: (v, f) => `To carry this weight the blade tips would have to move at ${fx(f.out.vt, 0)} m/s, ${f.out.M > 1 ? 'faster than sound' : `up to Mach ${fx(f.out.M, 2)}`}. ${f.out.M > 1 ? 'No propeller works like this.' : 'Shocks and noise begin there.'} The model leaves out the compressibility of the air, so the power is too low and the flight time too long. Take larger rotors, more of them, or less mass.` },
      { when: (v, f) => f.out.mu > 0.5, say: (v, f) => `The drone flies at ${fx(100 * f.out.mu, 0)}% of the speed of its blade tips, which is only ${fx(f.out.vt, 0)} m/s. On a large part of each disk the air then meets the blades from behind, and they cannot give this thrust. ${f.out.drag > 1 ? `The drag of the body is ${fx(f.out.drag, 1)} times the weight. ` : ''}A real drone of this kind does not reach this speed.` },
      { when: (v, f) => f.out.vt < 25 && f.out.mu <= 0.5, say: (v, f) => `The rotors are very large for this weight: the blade tips move at only ${fx(f.out.vt, 0)} m/s. The figure counts no extra mass for large blades and gives slow blades the same drag coefficient as fast ones, so the power is too low and the flight time too long.` },
      { when: (v, f) => f.out.ring, say: 'The drone sinks into its own wake: vortex ring state. The thrust becomes unsteady, momentum theory fails, and the numbers are only a rough guide.' }],
    make(f, v) {
      const S = solve(v), Q = v.ref && solve(v.ref), q = S.now; f.out = { vt: q.vt, M: (q.vt + abs(q.X)) / SOUND, mu: v.V / q.vt, drag: 0.5 * RHO * v.V * v.V * v.f / (v.m * G0), ring: q.ring && q.P > 0, min: S.t === null ? 0 : S.t / 60 }; const cx = 350, cy = 250, L = 150, al = q.al, co = cos(al), si = sin(al), P = (a, b) => [cx + a * co - b * si, cy - a * si - b * co];      // a along the disk (to the rear), b along the thrust
      f.text(60, 40, 'One rotor from the side, flight to the left', { at: 0, size: 28 });
      // slipstream: velocities relative to the drone, air comes from the left with V and from above with C
      const u0 = q.X, vh = q.vh, path = a => { let x = a, z = 0; const o = [[a, 0]], down = q.N + q.vi, h = 0.03; for (let i = 0; i < 90; i++) { const s = i * h, g = 1 + s / sqrt(1 + s * s), w = q.N + q.vi * g, sp = hypot(u0, w) || 1e-6; const c = a / sqrt(abs(g) || 1); x = c + (u0 / (abs(w) < 0.15 * vh ? 0.15 * vh : w)) * -z; z -= h * w / max(sp, 0.3 * vh); o.push([x, z]); if (z < -2.2 || x > 3.4 || z > 1.3) break; } return o; };
      const up = a => { const o = []; for (let i = 60; i >= 0; i--) { const s = i * 0.025, g = 1 - s / sqrt(1 + s * s), w = q.N + q.vi * g, r = a * sqrt((q.N + q.vi) / max(w, 0.12 * vh)); o.push([max(-3, min(3, r)) - s * u0 / max(w, 0.12 * vh), s]); } return o.filter(p => p[0] > -1.9 && p[0] < 2.4 && p[1] < 1.2); };
      const map = l => l.map(([a, b]) => P(a * L, b * L)).filter(p => p[1] < 560 && p[0] < 850);
      if (!q.ring) { const e1 = map(path(-1)), e2 = map(path(1)); f.line([...e1, ...e2.slice().reverse()], { area: true, fill: true, c: 'soft', w: 0 }); [-1, 1].forEach(a => f.line(map(path(a)), { c: BLUE, w: 4 })); [-0.5, 0, 0.5].forEach(a => f.line(map(path(a)), { c: BLUE, w: 2, dash: 'dash' })); if (q.N + q.vi > 0) [-1, -0.5, 0, 0.5, 1].forEach(a => f.line(map(up(a)), { c: BLUE, w: abs(a) === 1 ? 3 : 2, dash: 'dash' })); }
      else [-1, 1].forEach(s => { const c = P(s * 1.25 * L, 6); [36, 62].forEach(r => f.arc(c, r, 0.4, 5.9, { c: RED, w: 3.5 })); });
      f.line([P(-L, 0), P(L, 0)], { w: 10, c: K }).line([P(0, 0), P(0, -34)], { w: 6, c: 'body' }).line([P(-46, -34), P(46, -34), P(36, -62), P(-36, -62), P(-46, -34)], { ...BODY, w: 3 }).arrow(P(0, 6), P(0, 130), { c: ORANGE, w: 7 }).text(P(0, 142)[0] + 22, P(0, 142)[1], 'T', { at: 0, c: ORANGE, halo: true });
      f.text(60, 600, `v_i = ${fx(q.vi, 1)} m/s, tilt ${fx(al * 180 / PI, 0)}°`, { at: 0, size: 26, c: BLUE });
      // where the power goes: a bar
      const parts = [['induced', q.ind, BLUE], ['blade drag', q.prof, GRAY], ['body drag', q.par, RED], ['climb', max(0, q.up), GREEN]], sum = parts.reduce((s, p) => s + p[1], 0); let x = 60; parts.forEach(([t, p, c]) => { const w = 680 * p / sum; if (w > 3) f.line([[x, 640], [x + w, 640], [x + w, 690], [x, 690], [x, 640]], { area: true, fill: true, c, w: 0 }); x += w; });
      parts.forEach(([t, p, c], i) => f.text(60 + 176 * i, 722, t, { at: 0, size: 24, c }).text(60 + 176 * i, 754, `${fx(p, 0)} W`, { at: 0, size: 24, c }));
      if (q.up < 0) f.text(60, 800, `The descent gives back ${fx(-q.up, 0)} W.`, { at: 0, size: 24, c: GREEN });
      // power curve
      const lim = f.reach(1, max(1.35 * S.h.P, 1.15 * max(0, q.P), Q ? 1.35 * Q.h.P : 0)), t = Play.kit.nice(lim / 5), B = f.axes({ x: 910, y: 80, w: 600, h: 320, xr: [0, 25], yr: [0, lim], xt: [0, 5, 10, 15, 20, 25], yt: range(12, i => i * t).filter(a => a <= lim), dx: 0, dy: 0, xl: '', yl: '' }), C = (l, g, o) => f.within(B, l.map(a => [a.V, g(a)]), 0, lim, o);
      f.text(910, 30, 'Power, W, over the speed, m/s', { at: 0, size: 28 }); if (v.C === 0) { const k = S.far.P / S.far.V, e = min(25, lim / k); f.line([B(0, 0), B(e, e * k)], { c: GREEN, w: 2.5, dash: 'dash' }); } if (Q) C(Q.l, a => a.P, OLD);
      C(S.l, a => a.ind, { c: BLUE, w: 3 }); C(S.l, a => a.prof, { c: GRAY, w: 3 }); C(S.l, a => a.par, { c: RED, w: 3, dash: 'dash' }); C(S.l, a => a.P, { c: ORANGE, w: 5.5 }); if (v.C === 0) f.dot(B(S.far.V, S.far.P), { c: GREEN, w: 10 }); if (q.P >= 0 && q.P <= lim) f.dot(B(v.V, q.P), { c: ORANGE, w: 14 });
      const min_ = s => (s === null ? 'level flight only' : fx(s / 60, 0) + ' min'), facts = S => [['Disk loading, N/m²', fx(S.now.DL, 0)], ['Blade tip speed', `${fx(S.now.vt, 0)} m/s, Mach ${fx(S.now.vt / SOUND, 2)}`], ['Power now', S.now.P > 0 ? fx(S.now.P, 0) + ' W' : 'none, windmill', ORANGE], ['Power in hover', fx(S.h.P, 0) + ' W'], ['Flight time now', min_(S.t), ORANGE], ['Longest level flight', `${fx(S.end.V, 0)} m/s, ${min_(S.E / S.end.P)}`], ['Longest level range', `${fx(S.far.V, 0)} m/s, ${fx(S.E / S.far.P * S.far.V / 1000, 0)} km`, GREEN]]; rows(f, 960, 516, facts(S), v, Q && facts(Q));
      f.tip = (px, py) => {
        if (px < 880 && py < 610) return { title: 'Induced velocity', tex: tx`v_h=\sqrt{\frac{T}{2\rho A}}=${n(q.vh, 2)}\,\text{m/s}\\ v_i=${n(q.vi, 2)}\,\text{m/s}`, say: q.ring ? 'Momentum theory does not hold here. The value comes from a fit to measurements.' : 'In forward flight v follows from Glauert’s formula.' };
        if (px < 880) return { title: 'Parts of the power', tex: tx`P=\kappa Tv_i+P_0(1+4.65\mu^2)+Dv`, say: `With a climb, the weight times the climb speed is added: ${fx(q.up, 0)} W.` };
        if (py < 440) { const V = max(0, min(25, (px - 910) / 24)), a = point(v, V, v.C); return { title: `At ${fx(V, 1)} m/s`, tex: tx`P=${n(a.ind, 0)}+${n(a.prof, 0)}+${n(a.par, 0)}${a.up ? (a.up > 0 ? '+' : '') + n(a.up, 0) : ''}=${n(a.P, 0)}\,\text{W}`, say: 'Induced, blade drag, body drag' + (a.up ? ', climb.' : '.') }; }
        return { title: 'Energy of the battery', tex: tx`E=${n(v.b / 100 * v.m, 2)}\,\text{kg}\cdot200\,\text{Wh/kg}\cdot0.7=${n(S.E / 3600, 0)}\,\text{Wh}`, say: '70% of the energy reaches the shafts, and the battery is emptied completely.' };
      };
      f.save('power', 'Power against speed', ['speed_m_s', 'power_W', 'induced_W', 'profile_W', 'parasite_W', 'climb_W', 'tilt_deg'], () => S.l.map(q => [q.V, q.P, q.ind, q.prof, q.par, q.up, q.al * 180 / PI]), 'At the chosen climb speed. All rotors together');
      terms(f, 'momentum theory with Glauert’s formula, κ = 1.2, solidity 0.1, blade drag 0.025. Rotors do not disturb each other, air without compressibility. Slow descent: fit to measurements.');
      return q.P <= 0 ? 'The air that streams up drives the rotors: windmill state. They take no power. The makers of drones set much lower limits for the descent.' : q.ring ? 'The drone sinks into its own wake: vortex ring state. The numbers are only a rough guide here.' : `The drone needs ${fx(q.P, 0)} W, ${fx(100 * q.P / S.h.P, 0)}% of the power in hover.`;
    }
  });
})();
