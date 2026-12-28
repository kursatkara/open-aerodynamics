(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, OLD, tx, n } = Play.kit, { max, min, log, round } = Math, ZB = 100, TOP = 120;
  /* ---------- wind from the ground up ---------- */
  /* A station measures at 10 m. The profile over its ground goes up to 100 m, where station and site feel the same wind, and the profile over
     the ground of the site goes down from there. Gusts only for a neutral wind: u = U (1 + 3 / ln(z / z0)). */
  const NAMES = WIND.GROUND.map(g => g[0]), z0of = q => WIND.GROUND[NAMES.indexOf(q)][1], SKY = ['Sunny day', 'Strong wind or clouds', 'Clear night'], LEN = [-30, Infinity, 100], cap = q => q[0].toUpperCase() + q.slice(1);
  function solve(v) {
    const a = z0of(v.a), b = z0of(v.b), L = LEN[SKY.indexOf(v.sky)], st = z => WIND.speed(z, { U: v.U, zr: 10, z0: a, L }), UB = st(ZB), si = z => WIND.speed(z, { U: UB, zr: ZB, z0: b, L }), I = z0 => 1 / log(max(v.z, 2.5 * z0) / z0), u = si(v.z);
    return { a, b, L, st, si, UB, u, I: I(b), gust: u * (1 + 3 * I(b)), I0: 1 / log(10 / a), gust0: v.U * (1 + 3 / log(10 / a)), low: v.z < 20 * b };
  }
  const BASE = { a: 'short grass', b: 'short grass', U: 6, z: 10, sky: SKY[1] };
  Play.add({
    id: 'wind-from-the-ground-up', name: 'Wind from the ground up', theory: { solve },
    params: [{ name: 'a', label: 'Ground at the station', v: BASE.a, of: NAMES }, { name: 'b', label: 'Ground at the site', v: BASE.b, of: NAMES }, num('U', 'Station: speed at 10 m, m/s', 6, 1, 20, 0.5), num('z', 'Site: height, m', 10, 2, 120, 1), { name: 'sky', label: 'Weather', v: SKY[1], of: SKY }],
    play: {
      about: 'Carry a measured wind to another place and another height.', still: true, glide: ['U', 'z'],
      runs: [{ name: 'Climb from 5 m to 120 m', path: () => [{ set: { z: 5 }, s: 0 }, { set: { z: 120 }, s: 9 }] }],
      steps: [
        { name: 'From the airport to the suburb', ask: 'The station on short grass shows 6 m/s at 10 m. The site is in a suburb. How fast is the mean wind at 10 m there?', pick: ['6 m/s', '4.5 m/s', '2 m/s'], right: 1, wrong: { 0: 'The wind high above is the same. But near the ground the houses take more of it away.', 2: 'That is about the wind at 2 m above the ground there.' }, from: BASE, set: { ...BASE, b: 'suburb' }, vs: true, then: '4.5 m/s. Both places feel 8 m/s at 100 m, and the rougher ground takes more of it away on the way down.' },
        { name: 'And the gust?', ask: 'The mean wind falls by a quarter from the station to the suburb. What does the gust over three seconds do, at 10 m?', pick: ['It falls by a quarter too', 'It stays nearly the same', 'It doubles'], right: 1, wrong: { 0: 'That would be so if the turbulence were the same at both places.', 2: 'The houses make the wind more turbulent, but they also take away a part of the mean.' }, from: BASE, set: { ...BASE, b: 'suburb' }, vs: true, then: 'It stays nearly the same: 8.6 m/s at the station, 9.0 m/s in the suburb. The mean is lower, but the turbulence is 33% instead of 14%.' },
        { name: 'Up to the hub', ask: 'Short grass at both places. How fast is the wind at 80 m?', pick: ['7.8 m/s', '12 m/s', '48 m/s'], right: 0, wrong: { 1: 'The wind does not grow that fast. Most of its growth lies close to the ground.', 2: 'That would be in proportion to the height. The law is a logarithm.' }, from: BASE, set: { ...BASE, z: 80 }, then: '7.8 m/s. The logarithm grows slowly: eight times the height gives 1.3 times the speed. The power is more than twice as large.' },
        { name: 'A clear night', ask: 'The same 6 m/s at 10 m, but in a clear night. The wind at 80 m?', pick: ['Weaker, 5 m/s', 'The same, 7.8 m/s', 'Stronger, 10.5 m/s'], right: 2, wrong: { 0: 'The wind near the ground is weak in a clear night. But this station already shows 6 m/s, so there is more above.', 1: 'That is the value for a well mixed layer. At night the cold air near the ground hardly mixes.' }, from: { ...BASE, z: 80 }, set: { ...BASE, z: 80, sky: SKY[2] }, vs: true, then: '10.5 m/s. The cold air near the ground does not mix with the air above, so the speed grows faster with the height.' },
        { name: 'Out to the lake', ask: 'The station stands in a suburb and shows 4 m/s at 10 m. How fast is the wind at 10 m over open water?', pick: ['3 m/s', '4 m/s', '5.8 m/s'], right: 2, wrong: { 0: 'That would be so if water were rougher than a suburb. It is much smoother.', 1: 'The wind high above is the same at both places, but the suburb takes more of it away.' }, from: { ...BASE, a: 'suburb', b: 'suburb', U: 4 }, set: { ...BASE, a: 'suburb', b: 'open water', U: 4 }, vs: true, then: '5.8 m/s, almost half as much again. Sailors know this wind. A forecast for the town does not show it.' }
      ],
      draw: [
        { name: 'Wind above a suburb', ask: 'At a height of 100 m the mean wind is 8 m/s, marked by the dot. Below is a suburb. Draw the wind speed, to the right, at each height between 10 m and 100 m, upward.', set: { ...BASE, b: 'suburb' }, up: true,
          x: [0, 100, 'Height, m', [0, 20, 40, 60, 80, 100]], y: [0, 10, 'Mean wind, m/s', [0, 2, 4, 6, 8, 10]], given: [[100, '8 m/s', 1, 1]], curve: v => { const s = solve(v); return range(91, i => [10 + i, s.si(10 + i)]); },
          look: [{ say: 'The wind is weaker near the ground.', ok: g => g.at(12) < 0.8 * g.at(98) }, { say: 'It changes most in the lowest meters.', ok: g => g.at(30) - g.at(11) > 1.4 * (g.at(98) - g.at(79)) && g.at(98) > g.at(50) }, { say: 'At half the height it has more than 70% of its speed.', ok: g => g.at(50) > 0.7 * g.at(98) && g.at(12) < 0.8 * g.at(98) }],
          then: t => `The wind follows a logarithm of the height. From 10 to 20 m it grows as much as from 50 to 100 m, because the eddies near the ground are small and mix the air badly. At 50 m it has ${fx(100 * t.at(50) / t.at(100), 0)}% of its speed at 100 m, and at 10 m still ${fx(100 * t.at(10) / t.at(100), 0)}%. The roughness of the ground decides how much is lost.` }
      ],
      lesson: [
        { say: 'On the left is the weather station. It measures at 10 m, and the logarithmic law gives the wind above.', set: BASE },
        { say: 'At 100 m the ground below matters little. We take the same wind there over the site.', from: BASE, set: { ...BASE, b: 'farmland' } },
        { say: 'Now we go down again, with the roughness of the site. This is the wind that you look for.', set: { ...BASE, b: 'suburb', z: 20 } },
        { say: 'The thin red line is the gust over three seconds. Drag the point and watch the distance to the mean.', set: { ...BASE, b: 'suburb', z: 40 } },
        { say: 'Between the buildings of a city the law does not hold. There you need a wind tunnel or a simulation.', set: { ...BASE, b: 'city', z: 15 } }
      ]
    },
    make(f, v) {
      const S = solve(v), O = v.ref && solve(v.ref), neutral = S.L === Infinity, um = f.reach(1, max(S.UB, v.U, S.si(TOP), O ? O.UB : 0) * 1.45), tick = um > 24 ? 10 : um > 12 ? 5 : 2, xt = range(Math.floor(um / tick) + 1, i => i * tick), yt = range(7, i => 20 * i), box = x => f.axes({ x, y: 90, w: 440, h: 600, xr: [0, um], yr: [0, TOP], xt, yt: x < 200 ? yt : [], dx: 0, dy: 0, xl: '', yl: '' }), A = box(130), B = box(630), hs = z0 => range(121, i => z0 + (TOP - z0) * (i / 120) ** 2);
      f.text(130, 40, `Station: ${v.a}`, { at: 0, size: 30, c: BLUE }).text(630, 40, `Site: ${v.b}`, { at: 0, size: 30, c: ORANGE }).text(150, 74, 'height, m', { at: 0, size: 22 }).text(570, 762, 'mean wind speed, m/s', { at: 1, size: 24 }).text(1070, 762, 'mean wind speed, m/s', { at: 1, size: 24 });
      if (O) { f.line(hs(O.a).map(h => A(min(um, O.st(h)), h)), OLD); f.line(hs(O.b).map(h => B(min(um, O.si(h)), h)), OLD); }
      f.line([A(S.UB, ZB), B(S.UB, ZB)], { c: GRAY, w: 3, dash: 'dash' }).text(A(S.UB, ZB)[0] + 14, A(0, ZB)[1] - 24, `${fx(S.UB, 1)} m/s at both`, { at: 0, size: 24 });
      f.line(hs(S.a).map(h => A(S.st(h), h)), { c: BLUE, w: 5 }); f.line(hs(S.b).map(h => B(S.si(h), h)), { c: ORANGE, w: 5 });
      if (neutral) f.line(hs(S.b).filter(h => h > 12 * S.b).map(h => B(min(um, S.si(h) * (1 + 3 / log(h / S.b))), h)), { c: RED, w: 2, dash: 'dash' });
      const low = 20 * S.b; if (low > 4) f.line([B(0, low), B(um, low)], { c: GRAY, w: 2, dash: 'dot' });
      f.line([[120, 692], [580, 692]], { w: 6 }).line([[620, 692], [1080, 692]], { w: 6 }); const p = B(S.u, v.z), q = A(v.U, 10); f.line([B(0, v.z), p], { c: ORANGE, w: 2 }).dot(q, { c: BLUE, r: 10 }).dot(p, { c: K, r: 11 });
      f.handles = [{ name: 'height at the site', x: p[0], y: p[1], to: (X, Y) => ({ z: max(2, min(120, round((690 - Y) / 600 * TOP))) }) }];
      let y = 120; const row = (a, b, c = K) => { f.fact(a, b).text(1130, y, a, { at: 0, size: 25 }).text(1570, y, b, { at: 1, size: 34, c }); y += 74; };
      row(`Site, mean at ${fx(v.z, 0)} m`, `${fx(S.u, 1)} m/s`, ORANGE); if (neutral) { row('Turbulence there', `${fx(100 * S.I, 0)}%`); row('Gust there, 3 s', `${fx(S.gust, 1)} m/s`, RED); } y += 24;
      row('Station, mean at 10 m', `${fx(v.U, 1)} m/s`, BLUE); if (neutral) { row('Turbulence there', `${fx(100 * S.I0, 0)}%`); row('Gust there, 3 s', `${fx(S.gust0, 1)} m/s`, RED); } y += 10;
      if (!neutral) f.text(1130, y, 'The rule for gusts holds only', { at: 0, size: 25 }).text(1130, y + 34, 'for a neutral wind.', { at: 0, size: 25 }); if (S.low) f.text(1130, 640, 'Too close to houses and trees:', { at: 0, size: 25, c: RED }).text(1130, 674, 'the law does not hold here.', { at: 0, size: 25, c: RED });
      f.tip = (X, Y) => { const s = X > 600; if (Y < 90 || Y > 690 || X < 130 || X > 1070) return null; const h = (690 - Y) / 600 * TOP, z0 = s ? S.b : S.a, u = (s ? S.si : S.st)(h); if (h <= z0) return null; return { title: `${fx(h, 0)} m above the ${s ? 'site' : 'station'}`, tex: neutral ? tx`U=\frac{u_*}{\kappa}\ln\frac{z}{z_0}=${n(u, 1)}` : tx`U=\frac{u_*}{\kappa}\left(\ln\frac{z}{z_0}-\psi\right)=${n(u, 1)}`, say: `Mean wind in m/s. Roughness length ${z0} m.`, at: (s ? B : A)(u, h) }; };
      f.save('profiles', 'Wind profiles', ['height_m', 'station_m_s', 'site_m_s'], () => range(120, i => i + 1).filter(z => z > 1.5 * max(S.a, S.b)).map(z => [z, S.st(z), S.si(z)]), 'Mean wind speed');
      terms(f, `flat ground, logarithmic law with z₀ = ${S.a} m and ${S.b} m, the same wind at 100 m.${neutral ? ' Gust = mean + 3 rms values.' : ` Obukhov length ${S.L < 0 ? '−30' : '100'} m at both.`}`);
      return `The mean wind at the site is ${fx(S.u, 1)} m/s at ${fx(v.z, 0)} m.`;
    }
  });
})();
