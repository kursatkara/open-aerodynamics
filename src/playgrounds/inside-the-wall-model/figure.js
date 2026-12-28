(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, round, log, log10 } = Math, NU = 1.5e-5, RHO = 1.2;
  /* ---------- inside the wall model ---------- */
  /* One velocity of an LES at the height y goes in, the wall stress comes out. Smooth wall: law of the wall or logarithmic law; rough wall: z0 = ks/30. */
  const LAWS = ['Law of the wall', 'Logarithmic law'];
  function solve(v) {
    const y = v.y / 1e3, z0 = v.ks > 0 ? v.ks / 30e3 : 0, full = v.law === LAWS[0], U = v.U * (1 + v.e / 100), one = q => { const u = WALLS.friction(q, y, { nu: NU, z0, full }); return { u, t: RHO * u * u }; }, a = one(U), b = one(v.U);
    const at = h => (z0 ? (h > z0 ? a.u * log(h / z0) / WALLS.K : 0) : a.u * (full ? WALLS.profile(h * a.u / NU) : (p => (p < 11.5 ? p : WALLS.law(p)))(h * a.u / NU)));
    return { U, u: a.u, t: a.t, true: b.t, yp: y * a.u / NU, kp: v.ks / 1e3 * a.u / NU, slope: RHO * NU * U / y, at, h: v.y / (v.c - 0.5) };
  }
  const BASE = { law: LAWS[0], U: 20, y: 10, c: 3, ks: 0, e: 0 };
  Play.add({
    id: 'inside-the-wall-model', name: 'Inside the wall model', theory: { solve },
    params: [{ name: 'law', label: 'Smooth wall', v: LAWS[0], of: LAWS }, num('U', 'True velocity at the point, m/s', 20, 1, 60, 0.5), num('y', 'Height of the point, mm', 10, 0.2, 50, 0.2), whole(num('c', 'Which cell feeds the model', 3, 1, 8, 1)), num('ks', 'Sand roughness, mm', 0, 0, 5, 0.1), num('e', 'Error of the LES velocity, percent', 0, -20, 20, 1)],
    play: {
      about: 'Give the wall model one velocity, and see the stress that it returns.', still: true, glide: ['U', 'y', 'e'],
      carry: v => ({ ...v, c: round(v.c) }),
      runs: [{ name: 'Move the point to the wall', path: () => [{ set: { ks: 0, e: 0, y: 30 }, s: 0 }, { set: { y: 0.2 }, s: 9 }] }, { name: 'Change the LES error', path: () => [{ set: { e: -20 }, s: 0 }, { set: { e: 20 }, s: 8 }] }],
      steps: [
        { name: 'Twice the speed', ask: 'The velocity at the point doubles from 20 to 40 m/s. What does the wall stress do?', pick: ['Two times', 'A little less than four times', 'Exactly four times'], right: 1, wrong: { 0: 'That would be so in a laminar layer, where the stress goes with the velocity.', 2: 'That would be so with a constant friction coefficient. It falls a little when the speed grows.' }, from: BASE, set: { ...BASE, U: 40 }, vs: true, then: 'A little less than four times: 1.09 Pa becomes 3.8 Pa. The logarithm grows with the speed, so the friction coefficient falls.' },
        { name: 'The slope on the grid', ask: 'A simple code takes the slope from the wall to the point instead of a model. Its stress is', pick: ['about right', 'about 30 times too low', 'about 30 times too high'], right: 1, wrong: { 0: 'The slope at the wall is far steeper than the straight line to the point.', 2: 'The straight line is much flatter than the profile at the wall, so the stress comes out too low.' }, from: BASE, set: { ...BASE, c: 1 }, then: 'About 30 times too low, 0.036 Pa. Almost all of the velocity rise lies in the lowest part of the cell, and the slope on the grid does not see it.' },
        { name: 'A wrong input', ask: 'The LES velocity at the point is 10% too high. The error of the stress?', pick: ['5%', '10%', '18%'], right: 2, wrong: { 0: 'The stress grows faster than the velocity, not more slowly.', 1: 'That would be so if the stress went with the velocity. It goes nearly with its square.' }, from: BASE, set: { ...BASE, e: 10 }, vs: true, then: '18%. The stress grows almost with the square of the velocity. A wall model cannot be better than its input.' },
        { name: 'A rough wall', ask: 'The wall gets a sand roughness of 1 mm. The velocity at the point stays the same. The stress?', pick: ['Rises by 20%', 'More than doubles', 'Rises ten times'], right: 1, wrong: { 0: 'The grains stand far above the viscous sublayer. They change the drag by much more than that.', 2: 'A rough wall costs much, but the velocity enters through a logarithm, and that keeps the change smaller.' }, from: BASE, set: { ...BASE, ks: 1 }, vs: true, then: 'It more than doubles, from 1.1 to 2.5 Pa. The drag now comes from the pressure on the grains. It depends on ks and no longer on the viscosity.' },
        { name: 'Too close to the wall', ask: 'The point is only 0.2 mm above the wall, with 9 m/s. The model uses the logarithmic law. Its stress is, compared with the law of the wall,', pick: ['the same', 'too low', 'too high'], right: 1, wrong: { 0: 'The two laws agree only from about y⁺ = 30 on. This point lies lower.', 2: 'There the logarithmic law gives too high a velocity for a given stress. So for the given velocity it finds too low a stress.' }, from: { ...BASE, y: 0.2, U: 9 }, set: { ...BASE, y: 0.2, U: 9, law: LAWS[1] }, vs: true, then: 'Too low, by about a quarter. The point lies near y⁺ = 13, where the logarithmic law gives too much velocity. Below y⁺ = 30 use the full law of the wall.' }
      ],
      lesson: [
        { say: 'The circle is the point where the LES gives its velocity. The orange line is the profile that the model draws from there to the wall. The LES does not see it.', set: BASE },
        { say: 'The horizontal lines are the cells. The third cell feeds the model here. The cells below are too large for the eddies at their height.', set: BASE },
        { say: 'Only the slope at the wall counts: it is the stress. The dashed line is the slope that the grid would give.', set: { ...BASE, c: 1 } },
        { say: 'On a rough wall the velocity is zero at the height z₀, and the profile is less full.', from: BASE, set: { ...BASE, ks: 3 }, vs: true },
        { say: 'Now drag the point. For which heights is it in the logarithmic layer, with y⁺ above 30?', set: BASE }
      ]
    },
    make(f, v) {
      const S = solve(v), O = v.ref && solve(v.ref), top = f.reach(1, v.y * 1.6), um = f.reach(1, max(v.U, S.U) * 1.25), A = f.axes({ x: 130, y: 80, w: 830, h: 620, xr: [0, um], yr: [0, top], xt: range(5, i => um * i / 4), yt: range(5, i => top * i / 4), dx: 1, dy: top < 4 ? 2 : 1, xl: '', yl: '' }), hs = range(161, i => top * (i / 160) ** 3);
      f.text(130, 34, 'Height above the wall, mm', { at: 0, size: 26 }).text(960, 768, 'velocity, m/s', { at: 1, size: 26 }); for (let k = 1; k * S.h < top; k++) f.line([A(0, k * S.h), A(um, k * S.h)], { c: 'line', w: 2 });
      if (O) f.line(range(161, i => v.ref.y * 1.6 * (i / 160) ** 3).filter(h => h < top).map(h => A(min(um, O.at(h / 1e3)), h)), OLD);
      f.line([A(0, 0), A(S.U, v.y)], { c: BLUE, w: 3, dash: 'dash' }).line(hs.map(h => A(min(um, S.at(h / 1e3)), h)), { c: ORANGE, w: 5 }); if (v.e) f.line([A(v.U, v.y), A(S.U, v.y)], { c: RED, w: 4 }).dot(A(v.U, v.y), { c: GRAY });
      const p = A(S.U, v.y); f.dot(p, { c: K, r: 10 }).text(p[0] + 18, p[1] + 30, 'LES', { at: 0, size: 26 }); const q = A(S.U * 0.3, v.y * 0.3); f.text(q[0] + 24, q[1] + 28, 'slope on the grid', { at: 0, size: 24, c: BLUE }); f.line([[120, 702], [970, 702]], { w: 6 });
      f.handles = [{ name: 'point', x: p[0], y: p[1], to: (X, Y) => ({ y: max(0.2, min(50, round((700 - Y) / 620 * top * 5) / 5)), U: max(1, min(60, round((X - 130) / 830 * um / (1 + v.e / 100) * 2) / 2)) }) }];
      let y = 110; const row = (a, b, c = K, s = 34) => { f.fact(a, b).text(1050, y, a, { at: 0, size: 26 }).text(1540, y, b, { at: 1, size: s, c }); y += 72; }, d = x => (x < 0.1 ? 3 : x < 10 ? 2 : 1);
      row('Wall stress of the model', `${fx(S.t, d(S.t))} Pa`, ORANGE); row('Stress from the slope', `${fx(S.slope, d(S.slope))} Pa`, BLUE); row('Friction velocity', `${fx(S.u, 2)} m/s`); if (v.e) row('Error of the stress', `${v.e > 0 ? '+' : '−'}${fx(abs(100 * (S.t / S.true - 1)), 0)}%`, RED); else row('Factor between both', fx(S.t / S.slope, 0)); y += 20; row('Height in wall units, y⁺', fx(S.yp, 0)); row('Cell size', `${fx(S.h, 1)} mm`); if (v.ks) row('Roughness in wall units', fx(S.kp, 0));
      const bad = v.ks ? (v.ks > v.y ? 'The point lies below the height ks.' : S.kp < 70 ? 'Not fully rough: the formula is too high.' : '') : S.yp < 30 ? 'Below the logarithmic layer.' : '', few = v.c < 3 ? 'Fewer than three cells below the point.' : ''; [bad, few].filter(Boolean).forEach((t, i) => f.text(1050, 660 + 40 * i, t, { at: 0, size: 26, c: RED }));
      f.tip = (a, b) => { if (a < 130 || a > 960 || b < 80 || b > 700) return null; const h = (700 - b) / 620 * top, u = S.at(h / 1e3); return { title: `${fx(h, 1)} mm above the wall`, tex: v.ks ? tx`U=\frac{u_\tau}{\kappa}\ln\frac{y}{z_0}=${n(u, 1)}` : tx`y^+=\frac{y\,u_\tau}{\nu}=${n(h / 1e3 * S.u / NU, 0)},\quad U=${n(u, 1)}`, say: 'Velocity of the model, in m/s.', at: A(min(um, u), h) }; };
      f.save('profile', 'Velocity near the wall', ['height_mm', 'velocity_m_s'], () => hs.filter(h => h > 0).map(h => [h, S.at(h / 1e3)]), 'The profile that the wall model assumes');
      terms(f, 'air, ν = 1.5 × 10⁻⁵ m²/s, ρ = 1.2 kg/m³. Equilibrium layer with κ = 0.41, B = 5.2. Rough wall: z₀ = ks/30, fully rough.');
      return `The wall stress is ${fx(S.t, d(S.t))} Pa.`;
    }
  });
})();
