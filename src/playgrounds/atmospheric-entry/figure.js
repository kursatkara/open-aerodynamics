(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { PLANET, rad, allen, path, peaks, density, altitude, heat } = ENTRY, { sin, cos, min, max, abs, sqrt, hypot, exp } = Math;
  /* ---------- a point mass in an exponential atmosphere, integrated, against the straight path of Allen and Eggers ---------- */
  const G0 = 9.81, SB = 5.670374e-8, made = {};
  function entry(v) {
    const id = [v.p, v.B, v.V, v.g, v.LD, v.Rn].join('|'); if (made[id]) return made[id]; const old = Object.keys(made); if (old.length > 6) delete made[old[0]];
    const P = PLANET[v.p], l = path(P, v.B, v.V * 1000, -v.g * rad, { LD: v.LD, dt: 0.25, tmax: 1500 }), k = peaks(P, v.Rn, l), e = l[l.length - 1], out = e[1] > 100e3, A = allen(P, v.B, v.V * 1000, v.g * rad);
    const at = h => { const i = l.findIndex(r => r[1] <= h); if (i < 1) return i ? null : l[0]; const a = l[i - 1], b = l[i], s = (a[1] - h) / (a[1] - b[1]); return a.map((q, j) => q + s * (b[j] - q)); };
    return (made[id] = { P, l, k, out, A, at, end: e, low: Math.min(...l.map(r => r[1])) });
  }
  const nice = x => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
  Play.add({
    id: 'atmospheric-entry', name: 'Atmospheric entry', theory: { entry },
    params: [{ name: 'p', label: 'Planet', v: 'Earth', of: ['Earth', 'Mars'] }, num('V', 'Entry speed, km/s', 11, 3, 14, 0.1), num('g', 'Entry angle below the horizon, degrees', 10, 3, 60, 0.5), num('B', 'Ballistic coefficient β, kg/m²', 100, 20, 1000, 5), num('LD', 'Lift/drag (+ up, − down)', 0, -0.5, 0.5, 0.05), num('Rn', 'Nose radius, m', 0.5, 0.1, 6, 0.1), num('h', 'Look at the altitude, km', 60, 0, 120, 1)],
    limits: [{ when: v => (v.V >= (v.p === 'Earth' ? 10 : 7) && v.Rn >= 1) || v.V >= 12, say: 'Radiation from the hot gas is left out. At this speed and nose size it can be as large as convection or larger, and it grows with the nose radius, so a blunter nose is not always the cooler one. For Apollo 4, at 10.7 km/s, NASA lists 219 W/cm² by convection and 317 W/cm² by radiation.' }],
    play: {
      still: true, glide: ['V', 'g', 'B', 'LD', 'Rn', 'h'],
      about: 'A capsule enters the atmosphere of the Earth or Mars. Drag the dot along its path, and change the angle, the mass and the lift.',
      runs: [
        { name: 'Follow the entry', path: () => [{ set: { h: 120 }, s: 0.5 }, { set: { h: 0 }, s: 9 }] },
        { name: 'Steeper', path: v => [{ set: { g: 5 }, s: 1 }, { set: { g: 40 }, s: 7 }, { set: { g: v.g }, s: 1.5 }] }
      ],
      challenge: {
        ask: 'A capsule comes back from the Moon at 11 km/s, with β = 350 kg/m². Choose its entry angle, nose and lift so that a crew can come home in it.',
        given: ['p', 'V', 'B'], from: { p: 'Earth', V: 11, B: 350, g: 10, Rn: 0.5, LD: 0 },
        goals: (v, f) => [{ say: 'It stays in the atmosphere', is: f.out.stays ? 'yes' : 'no', ok: f.out.stays }, { say: 'Largest deceleration at most 10 g', is: `${fx(f.out.g, 1)} g`, ok: f.out.stays && f.out.g <= 10 }, { say: 'Largest convective heating at most 300 W/cm²', is: `${fx(f.out.q, 0)} W/cm²`, ok: f.out.stays && f.out.q <= 300 }],
        hint: 'Two of the goals depend on the angle and hardly on the nose. Find the angle first. Then ask how the heating changes with the nose radius.',
        solution: [{ g: 6, Rn: 2, LD: 0 }],
        then: 'Without lift only a narrow range of angles works: a little steeper, and the load grows quickly; a little flatter, and the capsule leaves the atmosphere again. The convective heating falls like one over the root of the nose radius, so a blunt nose helps. Radiation from the hot gas grows with the radius and is not in this number.'
      },
      steps: [
        { name: 'A heavier capsule', ask: 'We double β from 100 to 200 kg/m². Entry speed and angle stay, 8 km/s and 20°. What happens to the largest deceleration?', pick: ['It doubles', 'It hardly changes', 'It halves'], right: 1, wrong: { 0: 'A heavier capsule goes deeper before it brakes, and there the air is denser. Mass and air grow together.', 2: 'It feels less drag for its mass at the same altitude. But it does not brake at the same altitude.' }, from: { p: 'Earth', V: 8, g: 20, B: 100, LD: 0, Rn: 0.5, h: 45 }, set: { p: 'Earth', V: 8, g: 20, B: 200, LD: 0, Rn: 0.5, h: 40 }, vs: true, then: 'It hardly changes, 59 g in both cases. The heavier capsule brakes 5 km lower, in air of twice the density.' },
        { name: 'A steeper path', ask: 'At 8 km/s the angle grows from 10° to 30°. What happens to the largest deceleration?', pick: ['It grows by 20%', 'It nearly triples', 'It stays'], right: 1, wrong: { 0: 'The angle matters much more: it decides how fast the capsule comes into dense air.', 2: 'The final slowdown is the same, but a steep path has less distance for it.' }, from: { p: 'Earth', V: 8, g: 10, B: 100, LD: 0, Rn: 0.5, h: 50 }, set: { p: 'Earth', V: 8, g: 30, B: 100, LD: 0, Rn: 0.5, h: 42 }, vs: true, then: 'It nearly triples, from 30 to 86 g. The theory has sin |γ| in it, and sin 30° is 2.9 times sin 10°.' },
        { name: 'What is first?', ask: 'Which peak does the capsule meet first?', pick: ['Heating', 'Deceleration', 'Both together'], right: 0, wrong: { 1: 'The deceleration needs dense air, and that lies lower.', 2: 'The heating goes with V³, the deceleration with V². So they do not peak at the same place.' }, from: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 100 }, set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 54 }, then: 'Heating. It grows with V³ but only with the square root of the density, so it peaks high up, while the capsule is still fast.' },
        { name: 'A blunter nose', ask: 'The nose radius grows from 0.5 m to 2 m. What happens to the heating at the nose?', pick: ['It halves', 'It stays', 'It doubles'], right: 0, wrong: { 1: 'The path stays, but the shape of the nose decides how steeply the temperature falls toward the wall.', 2: 'A larger nose may seem to catch more heat. But the layer of hot gas in front of it is thicker, and that protects the wall.' }, from: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 54 }, set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 2, h: 54 }, vs: true, then: 'It halves, because it goes with one over the square root of the radius. The path does not change, since β is the same. Radiation from the hot gas, left out here, would grow.' },
        { name: 'Lift', ask: 'We return from the Moon at 11 km/s and 7.5°. Now the capsule gets a lift of 0.3 times its drag, pointed up. What does it do to the deceleration?', pick: ['Nothing', 'It halves', 'It doubles'], right: 1, wrong: { 0: 'A lift of 0.3 times the drag seems small. But the path is shallow, so a small force bends it.', 2: 'Lift that points down would increase it. Here it points up.' }, from: { p: 'Earth', V: 11, g: 7.5, B: 300, LD: 0, Rn: 5, h: 50 }, set: { p: 'Earth', V: 11, g: 7.5, B: 300, LD: 0.3, Rn: 5, h: 55 }, vs: true, then: 'It halves, from 25 to 13 g. Lift holds the capsule longer in thin air. Make the path half a degree shallower now, and it leaves the atmosphere again.' }
      ],
      draw: [
        { name: 'Deceleration on the way down', ask: 'A capsule without lift enters the atmosphere of the Earth at 11 km/s, 10° below the horizon. Draw its deceleration, to the right, at each altitude, upward.', set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5 }, up: true,
          x: [20, 100, 'Altitude, km', [20, 40, 60, 80, 100]], y: [0, 60, 'Deceleration, g', [0, 10, 20, 30, 40, 50, 60]], curve: v => entry(v).l.map(r => [r[1] / 1000, r[4] / G0]).filter(q => q[0] >= 20 && q[0] <= 100).reverse(),
          look: [{ say: 'Above 80 km the air hardly slows it down.', ok: g => g.max > 4 && g.at(85) < 0.2 * g.max }, { say: 'The deceleration has one high peak at about 45 km.', ok: g => g.max > 10 && g.maxAt > 32 && g.maxAt < 62 }, { say: 'Below 30 km it is small again.', ok: g => g.max > 4 && g.at(26) < 0.25 * g.max }],
          then: t => `High up the capsule is fast, but the air is too thin. Low down the air is dense, but the capsule is already slow. The drag goes with ρV², and this product has its peak between the two: ${fx(t.max, 0)} g at ${fx(t.maxAt, 0)} km. That is far too much for a crew. Capsules with people enter at a flatter angle and use lift.` }
      ],
      lesson: [
        { say: 'Far up there is almost no air. The speed stays, and deceleration and heating are close to zero. Drag the orange dot down along the curve.', set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 100 } },
        { say: 'The heating comes first. Here the capsule has lost only a seventh of its speed.', set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 54 } },
        { say: 'Then the deceleration, at about 60% of the entry speed. Below this point the speed falls quickly.', set: { p: 'Earth', V: 11, g: 10, B: 100, LD: 0, Rn: 0.5, h: 46 } },
        { say: 'The dashed line is the straight path without gravity. Case B is a steeper entry, where the two agree better.', from: { p: 'Earth', V: 11, g: 8, B: 100, LD: 0, Rn: 0.5, h: 50 }, set: { p: 'Earth', V: 11, g: 30, B: 100, LD: 0, Rn: 0.5, h: 42 }, vs: true },
        { say: 'Mars has about 1/60 of our density at the ground. A capsule with β = 60 has slowed to 0.4 km/s at 10 km, in time for a parachute.', set: { p: 'Mars', V: 5.5, g: 15, B: 60, LD: 0, Rn: 0.7, h: 10 } },
        { say: 'With β = 200 it still flies at 1.7 km/s there, more than seven times the speed of sound. This is the difficulty of landing heavy loads on Mars.', set: { p: 'Mars', V: 5.5, g: 15, B: 200, LD: 0, Rn: 0.7, h: 10 } }
      ]
    },
    make(f, v) {
      const S = entry(v), T = v.ref && entry(v.ref), km = 1000, top = 120, every = Math.ceil(S.l.length / 420), thin = l => l.filter((r, i) => i % Math.ceil(l.length / 420) === 0 || i === l.length - 1), here = S.at(v.h * km) || S.end, look = max(0, min(top, here[1] / km)), q = r => heat(S.P, v.Rn, density(S.P, r[1]), r[2]);
      f.out = { stays: !S.out && !(S.end[1] <= 0 && S.end[2] > 1000), g: S.k.a / G0, q: S.k.q / 1e4 };
      // altitude and speed
      const W = f.axes({ x: 130, y: 80, w: 400, h: 690, xr: [0, 14], yr: [0, top], xt: [0, 2, 4, 6, 8, 10, 12, 14], yt: range(7, i => 20 * i), dx: 0, dy: 0, xl: '', yl: '' }), hs = range(121, i => i); f.text(130, 34, 'Altitude, km, against speed, km/s', { at: 0, size: 26 });
      const cut = (l, put) => { let part = []; const go = o => { if (part.length > 1) f.line(part, o); part = []; }; return o => { l.forEach(r => { const p = put(r); if (p) part.push(p); else go(o); }); go(o); }; };
      const inside = r => r[1] >= 0 && r[1] <= top * km; if (T) cut(thin(T.l), r => (inside(r) ? W(r[2] / km, r[1] / km) : null))({ c: GRAY, w: 3 });
      f.line(hs.map(h => W(S.A.Vof(density(S.P, h * km)) / km, h)), OLD); cut(thin(S.l), r => (inside(r) ? W(r[2] / km, r[1] / km) : null))({ c: ORANGE, w: 5 });
      // deceleration and heating against altitude, each on its own scale
      const amax = max(S.k.a, T ? T.k.a : 0) / G0, qmax = max(S.k.q, T ? T.k.q : 0) / 1e4, sa = nice(amax / 3.6), sq = nice(qmax / 3.6), D = f.axes({ x: 640, y: 80, w: 400, h: 690, xr: [0, 4], yr: [0, top], xt: [], yt: range(7, i => 20 * i), dx: 0, dy: 0, xl: '', yl: '' });
      f.text(640, 34, 'Deceleration, g', { at: 0, size: 26, c: BLUE }).text(1040, 34, 'Heating, W/cm²', { at: 1, size: 26, c: RED }); range(5, i => i).forEach(i => { const u = D(i, 0); f.text(u[0], u[1] + 24, n(i * sa, sa < 1 ? 1 : 0), { size: 22, c: BLUE }).text(u[0], u[1] + 52, n(i * sq, sq < 1 ? 1 : 0), { size: 22, c: RED }); });
      const load = (S, Rn, o1, o2) => { const l = thin(S.l), Q = r => heat(S.P, Rn, density(S.P, r[1]), r[2]) / 1e4 / sq; cut(l, r => (inside(r) ? D(r[4] / G0 / sa, r[1] / km) : null))(o1); cut(l, r => (inside(r) ? D(Q(r), r[1] / km) : null))(o2); };
      if (T) load(T, v.ref.Rn, { c: GRAY, w: 3 }, { c: GRAY, w: 3, dash: 'dash' }); f.line(hs.filter(h => S.A.aof(density(S.P, h * km)) / G0 / sa <= 4).map(h => D(S.A.aof(density(S.P, h * km)) / G0 / sa, h)), OLD); load(S, v.Rn, { c: BLUE, w: 5 }, { c: RED, w: 5 });
      // the chosen altitude
      f.line([W(0, look), W(14, look)], { c: GRAY, w: 1.5 }).line([D(0, look), D(4, look)], { c: GRAY, w: 1.5 }); const p = W(here[2] / km, look), E = W(v.V, top); f.dot(p, { c: ORANGE, w: 18 }).dot(D(here[4] / G0 / sa, look), { c: BLUE, w: 14 }).dot(D(q(here) / 1e4 / sq, look), { c: RED, w: 14 });
      // the table
      const state = (S, v) => (S.out ? 'leaves again' : S.end[1] <= 0 && S.end[2] > 1000 ? `ground at ${fx(S.end[2] / km, 1)} km/s` : 'stays'), facts = (S, v) => [['Largest deceleration', `${fx(S.k.a / G0, 1)} g`, BLUE], ['at altitude', S.k.ha > 0 ? `${fx(S.k.ha / km, 1)} km` : 'at the ground'], ['straight path', S.A.ha > 0 ? `${fx(S.A.amax / G0, 1)} g` : 'at the ground', GRAY], ['Largest heating', `${fx(S.k.q / 1e4, 0)} W/cm²`, RED], ['at altitude', S.k.hq > 0 ? `${fx(S.k.hq / km, 1)} km` : 'at the ground'], ['Heat load', `${fx(S.k.Q / 1e7, 1)} kJ/cm²`], ['The capsule', state(S, v)]];
      rows(f, 1130, 70, facts(S, v), v, T && facts(T, v.ref));
      // at the chosen altitude
      const now = [['Time from 125 km', `${fx(here[0], 0)} s`], ['Speed', `${fx(here[2] / km, 2)} km/s`, ORANGE], ['Angle to the horizon', `${fx(here[3] / rad, 1)}°`], ['Air density, g/m³', density(S.P, here[1]) * 1000 < 0.01 ? '< 0.01' : fx(density(S.P, here[1]) * 1000, 2)]]; f.text(1130, 415, `At ${fx(look, 0)} km`, { at: 0, size: 26, c: ORANGE }); now.forEach(([a, b, c], i) => f.text(1130, 455 + 38 * i, a, { at: 0, size: 24 }).text(1550, 455 + 38 * i, b, { at: 1, size: 24, c: c || K }));
      // altitude against the distance over the ground
      const far = max(...S.l.map(r => r[5])) / km, step = nice(far / 3), X = f.axes({ x: 1190, y: 640, w: 340, h: 150, xr: [0, max(far, step)], yr: [0, 125], xt: range(Math.floor(far / step) + 1, i => i * step), yt: [0, 50, 100], dx: 0, dy: 0, xl: '', yl: '' }); f.text(1206, 612, 'Path over the ground, km', { at: 0, size: 24 }).line(thin(S.l).filter(r => r[1] >= 0 && r[1] <= 125e3).map(r => X(r[5] / km, r[1] / km)), { c: ORANGE, w: 4 }).dot(X(here[5] / km, look), { c: ORANGE, w: 12 });
      f.handles = [{ name: 'h', x: p[0], y: p[1], to: (x, y) => Math.round(max(0, min(120, 120 * (770 - y) / 690))) }, { name: 'V', x: E[0], y: E[1] - 14, to: x => +max(3, min(14, 14 * (x - 130) / 400)).toFixed(1) }];
      // what a tap explains
      const sg = sin(v.g * rad), N = (x, d = 2) => n(x, d);
      const speed = r => ({ title: `Speed at ${fx(r[1] / km, 0)} km`, tex: tx`V=V_E\,e^{-\rho/(2\rho_*)},\qquad\rho_*=\frac{\beta\sin|\gamma_E|}{H}=${N(S.A.rs * 1000)}\ \text{g/m}^3\\ V=${N(S.A.Vof(density(S.P, r[1])) / km)}\ \text{km/s straight},\quad ${N(r[2] / km)}\ \text{integrated}`, say: 'The dashed line leaves out gravity and the curved horizon.' });
      const dec = () => ({ title: 'Largest deceleration', tex: tx`a_{max}=\frac{V_E^2\sin|\gamma_E|}{2eH}=\frac{${n(v.V * km, 0)}^2(${N(sg, 3)})}{2e(${n(S.P.H, 0)})}=${N(S.A.amax / G0, 1)}\ \text{g}`, say: `For the straight path. Neither mass nor size is in it. The integrated path gives ${fx(S.k.a / G0, 1)} g.` });
      const hot = () => ({ title: 'Largest heating at the nose', tex: tx`\dot q=k\sqrt{\frac{\rho}{R_n}}\,V^3,\qquad\dot q_{max}=${n(S.k.q / 1e4, 0)}\ \text{W/cm}^2`, say: `By convection only, for a nose radius of ${fx(v.Rn, 1)} m. A wall that radiates all of it away would have ${n((S.k.q / 0.85 / SB) ** 0.25, 0)} K.` });
      const height = () => ({ title: 'Where the peak lies', tex: tx`h_*=H\ln\frac{\rho_0H}{\beta\sin|\gamma_E|}=${N(S.A.ha / km, 1)}\ \text{km}`, say: S.A.ha > 0 ? 'Straight path. The heating peaks higher by H ln 3.' : 'Below the ground: the vehicle hits the surface before the deceleration has reached its peak.' });
      const total = () => ({ title: 'Heat load', tex: tx`Q=\int\dot q\,\mathrm dt=${N(S.k.Q / 1e7, 1)}\ \text{kJ/cm}^2`, say: 'The heat per area over the whole path. It decides the thickness of the heat shield. A shallow entry has more of it.' });
      const fate = () => ({ title: 'Gravity and the horizon', tex: tx`V\,\dot\gamma=\frac Lm-\left(g-\frac{V^2}{r}\right)\cos\gamma,\qquad\sqrt{gr}=${N(sqrt(S.P.g * S.P.R) / km, 1)}\ \text{km/s}`, say: S.out ? 'The path became level before the capsule had lost enough speed. It leaves the atmosphere.' : 'Faster than √(gr) the path becomes flatter on the way down, slower it becomes steeper.' });
      const table = [dec, height, dec, hot, height, total, fate];
      f.tip = (x, y) => {
        if (x > 1115 && y > 48 && y < 335) return table[max(0, min(6, Math.round((y - 70) / 40)))](); if (x > 1115 && y > 395 && y < 590) return speed(here); if (x > 1150 && y > 600) return fate(); if (y < 80 || y > 770) return null; const h = 120 * (770 - y) / 690, r = S.at(h * km);
        if (x > 130 && x < 530) return r ? { ...speed(r), at: W(r[2] / km, min(top, r[1] / km)) } : null; if (x > 640 && x < 1040) { if (!r) return null; const a = r[4] / G0 / sa, b = q(r) / 1e4 / sq, u = (x - 640) / 100; return abs(u - a) < abs(u - b) ? { title: `Deceleration at ${fx(h, 0)} km`, tex: tx`a=\frac{\rho V^2}{2\beta}${v.LD ? tx`\sqrt{1+(L/D)^2}` : ''}=${N(r[4] / G0, 1)}\ \text{g}`, say: 'What an instrument on board measures: drag and lift over mass, without gravity.', at: D(a, h) } : { title: `Heating at ${fx(h, 0)} km`, tex: tx`\dot q=k\sqrt{\frac{\rho}{R_n}}\,V^3=${N(q(r) / 1e4, 1)}\ \text{W/cm}^2`, say: 'The law of Sutton and Graves for the stagnation point.', at: D(b, h) }; } return null;
      };
      terms(f, `point mass, planet at rest, ${v.p === 'Earth' ? 'ρ = 1.225 exp(−h/7.2 km)' : 'ρ = 0.020 exp(−h/11.1 km)'} kg/m³, constant β. Heating by convection only. Dashed: straight path, no gravity.`);
      return S.out ? `The capsule leaves the atmosphere again. Its lowest altitude is ${fx(S.low / km, 0)} km and its largest deceleration ${fx(S.k.a / G0, 1)} g.` : S.k.ha <= 0 ? `The vehicle hits the ground at ${fx(S.end[2] / km, 1)} km/s, before the deceleration has reached its peak. It is ${fx(S.k.a / G0, 1)} g there.` : `The largest deceleration is ${fx(S.k.a / G0, 1)} g at ${fx(S.k.ha / km, 0)} km, and the largest heating ${fx(S.k.q / 1e4, 0)} W/cm² at ${fx(S.k.hq / km, 0)} km.`;
    }
  });
})();
