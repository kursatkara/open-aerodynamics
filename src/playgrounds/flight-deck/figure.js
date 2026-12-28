(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, abs, PI, sin, cos, sqrt, hypot } = Math, S = SHIP, CASE = { 0: 'a0', 30: 'a30', 45: 'a45' }, KN = 0.5144, R = 1.35;
  /* ---------- mean flow above the deck of a simple ship from three simulations; wind from port is the mirror image ---------- */
  const at = (v, q, x, y, up = 1) => { const c = CASE[abs(v.a)], s = v.a < 0 ? -1 : 1, z = S.plane(c, up, q, x, s * y); return q === 'v' ? s * z : z; };
  const reach = v => (abs(v.a) ? (v.a > 0 ? [-3.45, 2.9] : [-2.9, 3.45]) : [-2.9, 2.9]), kept = new Map();
  function solve(v) {
    const key = [v.a, v.x, v.y].join(); if (kept.has(key)) return kept.get(key); let W = 0, w = 0, k = 0, L = 0, G = 0, V = 0; const [lo, hi] = reach(v);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 24; j++) { const r = R * (i + 0.5) / 10, p = 2 * PI * (j + 0.5) / 24, x = max(-1.4, min(7.4, v.x + r * cos(p))), y = max(lo, min(hi, v.y + r * sin(p))), q = at(v, 'w', x, y), m = r; W += m; w += m * q; V += m * hypot(at(v, 'u', x, y), at(v, 'v', x, y)); L += r * r * q * sin(p); G += r * r * sin(p) ** 2 * r / R; k += r * at(v, 'k', x, y) / (R / 2); }
    const o = { w: w / W, V: V / W, roll: L / G, rms: sqrt(2 / 3 * k / 240) }; if (kept.size > 90) kept.clear(); kept.set(key, o); return o;
  }
  const maps = new Map();
  // the limits of the colors, in parts of the wind over the deck, and the color above them
  const LV = { Turbulence: [[0.05, 0.1, 0.15, 0.2, 0.25], 'accent', 'rms fluctuation / U'], 'Vertical wind': [[0.05, 0.1, 0.2, 0.3], 'comp', 'up (red) or down (blue) / U'], 'Lost wind speed': [[0.1, 0.25, 0.5, 0.75], 'exp', 'lost speed / U'] };
  function map(v) {
    const key = [v.a, v.show, v.z].join(); if (maps.has(key)) return maps.get(key); const [Y1, Y0] = reach(v), up = v.z === 'rotor' ? 1 : 0, box = [-1, 7, Y1, Y0], X = x => 60 + 104 * (x + 1), Y = y => 430 - 104 * y, solid = (x, y) => up === 0 && x < 0.02 && abs(y) < 1.12, get = (x, y) => (solid(x, y) ? 0 : v.show === 'Turbulence' ? sqrt(2 / 3 * max(0, at(v, 'k', x, y, up))) : v.show === 'Vertical wind' ? at(v, 'w', x, y, up) : 1 - hypot(at(v, 'u', x, y, up), at(v, 'v', x, y, up))), G = S.grid(get, box, 64, 50), o = [];
    const put = (H, l, c, p) => { const d = S.above(H, box, l, X, Y), pts = [[0, 0]]; d.split('Z').filter(Boolean).forEach(q => { let x = 0, y = 0, first = null; q.replace(/([MLHV])([^MLHV]*)/g, (_, t, a) => { const b = a.trim().split(' ').map(Number); if (t === 'H') x = b[0]; else if (t === 'V') y = b[0]; else [x, y] = b; pts.push([x, y]); first = first || [x, y]; return ''; }); pts.push(first, [0, 0]); }); if (pts.length > 1) o.push([pts, { area: true, c: `color-mix(in srgb,var(--${c}) ${p}%,var(--bg))` }]); };
    const [lv, c0] = LV[v.show], M = G.map(r => r.map(q => -q));
    lv.forEach((l, i) => { if (v.show === 'Vertical wind') { put(G, l, 'comp', 16 + 16 * i); put(M, l, 'exp', 16 + 16 * i); } else put(G, l, c0, 16 + 14 * i); }); if (maps.size > 24) maps.clear(); maps.set(key, o); return o;
  }
  const ONE = { a: 0, show: 'Turbulence', z: 'rotor', x: 2.25, y: 0, U: 30, H: 6 };
  Play.add({
    id: 'flight-deck', name: 'Flight deck', theory: { solve },
    params: [{ name: 'a', label: 'Wind from, degrees (+ starboard, − port)', v: 0, of: [-45, -30, 0, 30, 45] }, { name: 'show', label: 'Colors', v: 'Turbulence', of: ['Turbulence', 'Vertical wind', 'Lost wind speed'] }, { name: 'z', label: 'Height', v: 'rotor', of: ['rotor', 'half the hangar'] }, num('x', 'Helicopter, x/H aft of the hangar', 2.25, 0.5, 6, 0.05), num('y', 'Helicopter, y/H to starboard', 0, -2, 2, 0.05), num('U', 'Wind over the deck, knots', 30, 5, 50, 1), num('H', 'Hangar height, m', 6, 3, 10, 0.5)],
    play: {
      about: 'Choose the wind angle, look at the airwake from above and place a helicopter in it.', glide: ['x', 'y'],
      runs: [{ name: 'Fly in from port', path: v => [{ set: { y: -2, x: 2.25 }, s: 0 }, { set: { y: 0 }, s: 6 }, { set: { x: v.x, y: v.y }, s: 0.5 }] }, { name: 'Fly in from starboard', path: v => [{ set: { y: 2, x: 2.25 }, s: 0 }, { set: { y: 0 }, s: 6 }, { set: { x: v.x, y: v.y }, s: 0.5 }] }],
      steps: [
        { name: 'Turn the wind', ask: 'The wind turns from ahead to 30° starboard. Where does the wake of the hangar go?', pick: ['To starboard', 'To port', 'It stays in the middle'], right: 1, wrong: { 0: 'The wake lies on the side away from the wind, not on the side from which it comes.', 2: 'The wake follows the wind, and this now has a part across the ship.' }, from: ONE, set: { ...ONE, a: 30 }, vs: true, then: 'To port. The air crosses the superstructure and leaves it on the side away from the wind. The wake is wider and stronger, and its edge crosses the rotor.' },
        { name: 'Up or down?', ask: 'With wind from ahead the air sinks at the landing spot, with 1.4 m/s at 30 knots. And with wind from 30° starboard?', pick: ['It sinks faster', 'It rises'], right: 1, wrong: { 0: 'That would be so if the wake of the hangar decided alone. Now the side of the hull acts too.' }, from: { ...ONE, show: 'Vertical wind' }, set: { ...ONE, a: 30, show: 'Vertical wind' }, vs: true, then: 'It rises, with 1.5 m/s on average over the rotor. The hull stands across the wind, and the air has to climb over it.' },
        { name: 'The quiet side', ask: 'The wind comes from 30° starboard. The helicopter moves from the port side to the starboard side of the deck. How does the fluctuation change?', pick: ['It stays', 'It falls to about a half', 'It falls to less than a tenth'], right: 2, wrong: { 0: 'The two sides are no longer alike when the wind comes from one side.', 1: 'The wake does not fade slowly toward the windward side. It has an edge there.' }, from: { ...ONE, a: 30, y: -1.5 }, set: { ...ONE, a: 30, y: 1.5 }, vs: true, then: 'It falls to less than a tenth, from 3.3 to 0.3 m/s. On the windward side the air has not touched the ship above the deck. It rises faster there, though, with 2.6 m/s.' },
        { name: 'Wind from port', ask: 'The same helicopter waits on the starboard side, and the wind turns to 30° port. What does it feel?', pick: ['The same as before', 'The strong wake'], right: 1, wrong: { 0: 'The place on the deck is the same, but it now lies on the side away from the wind.' }, from: { ...ONE, a: 30, y: 1.5 }, set: { ...ONE, a: -30, y: 1.5 }, vs: true, then: 'The strong wake. The ship is symmetric, so the flow is the mirror image. Pilots choose the side of the approach by the direction of the wind.' },
        { name: 'A bigger ship', ask: 'The hangar is 9 m high instead of 6 m. What happens to the frequency of the gusts at the same wind?', pick: ['It rises', 'It stays', 'It falls'], right: 2, wrong: { 0: 'That would be so with smaller eddies or a faster wind.', 1: 'The wind is the same, but the eddies grow with the hangar.' }, from: ONE, set: { ...ONE, H: 9 }, vs: true, then: 'It falls from 0.51 to 0.34 Hz. Larger eddies pass more slowly. The velocities stay the same, but the rotor in this figure grows with the hangar.' }
      ],
      lesson: [
        { say: 'Wind from ahead. The wake of the hangar lies in the middle of the deck.', set: ONE },
        { say: 'The vertical wind: blue areas sink. The whole deck lies in sinking air.', set: { ...ONE, show: 'Vertical wind' } },
        { say: 'Closer to the deck, at half the height of the hangar, the air has lost much more of its speed. Behind the door it even flows back.', set: { ...ONE, show: 'Lost wind speed', z: 'half the hangar' } },
        { say: 'With wind from 30° starboard the wake moves to port and grows stronger.', set: { ...ONE, a: 30 } },
        { say: 'On the windward side the air rises. The two halves of the rotor feel different winds, and this tilts the helicopter.', set: { ...ONE, a: 30, show: 'Vertical wind' } }
      ]
    },
    make(f, v) {
      const q = solve(v), Q = v.ref && solve(v.ref), X = x => 60 + 104 * (x + 1), Y = y => 430 - 104 * y, U = v.U * KN, [Y1, Y0] = reach(v), up = v.z === 'rotor' ? 1 : 0;
      f.text(60, 28, `${v.show} ${up ? 'at the height of the rotor' : 'at half the height of the hangar'}, seen from above`, { at: 0, size: 26 }); map(v).forEach(([p, o]) => f.line(p, o)); const [lv, c0, what] = LV[v.show], both = v.show === 'Vertical wind', hue = (c, i) => `color-mix(in srgb,var(--${c}) ${16 + (both ? 16 : 14) * i}%,var(--bg))`, m = lv.length;
      f.colorKey(330, 838, [...(both ? lv.map((_, i) => hue('exp', m - 1 - i)) : []), 'var(--bg)', ...lv.map((_, i) => hue(c0, i))], [...(both ? lv.map((l, i) => [m - i, fx(-l, 2)]).filter((q, i) => i % 2) : []), ...(both ? [[m + 0.5, '0']] : [[0, '0']]), ...lv.map((l, i) => [(both ? m : 0) + 1 + i, fx(l, 2)]).filter((q, i) => !both || i % 2)], { w: both ? 450 : 330, title: what });
      f.line([[X(-1), Y(1.125)], [X(4.5), Y(1.125)], [X(4.5), Y(-1.125)], [X(-1), Y(-1.125)]], { w: 4 }).line([[X(0), Y(1.125)], [X(0), Y(-1.125)]], { w: 4 }).text(X(-0.5), Y(0), 'hangar', { size: 24 }).text(X(5.3), Y(1.0), 'deck', { size: 24 });
      if (Q) f.arc([X(v.ref.x), Y(v.ref.y)], 104 * R, 0, 2 * PI, OLD); f.arc([X(v.x), Y(v.y)], 104 * R, 0, 2 * PI, { c: K, w: 3.5, dash: 'dash' }).dot([X(v.x), Y(v.y)], { w: 14, c: ORANGE });
      const a = v.a * PI / 180, C = [1010, 170], e = [C[0] + 75 * cos(a), C[1] + 75 * sin(a)]; f.arrow([C[0] - 75 * cos(a), C[1] - 75 * sin(a)], e, { c: BLUE, w: 6 }).text(C[0], 62, 'wind', { c: BLUE, size: 26 });
      f.handles = [{ name: 'x', x: X(v.x), y: Y(v.y), to: (x, y) => ({ x: +max(0.5, min(6, (x - 60) / 104 - 1)).toFixed(2), y: +max(-2, min(2, (430 - y) / 104)).toFixed(2) }) }];
      f.flow = { box: [X(-1), Y(Y0) + 4, X(7), Y(Y1) - 4], at: (x, y) => { const p = (x - 60) / 104 - 1, r = (430 - y) / 104; if (p < -1 || p > 7 || r < Y1 || r > Y0 || (up === 0 && p < 0 && abs(r) < 1.125)) return null; return [at(v, 'u', p, r, up) * 150, -at(v, 'v', p, r, up) * 150]; } };
      const say = (q, u = U) => [['Wind through the rotor disk', fx(q.V * u, 1) + ' m/s', BLUE], ['Vertical wind, average', `${fx(q.w * u, 1)} m/s ${q.w > 0.005 ? 'up' : q.w < -0.005 ? 'down' : ''}`, q.w > 0 ? RED : BLUE], ['Starboard tip against port tip', fx(2 * q.roll * u, 1) + ' m/s'], ['Fluctuation, mean of the disk', fx(q.rms * u, 1) + ' m/s', ORANGE]]; rows(f, 960, 330, say(q), v, Q && say(Q, v.ref.U * KN));
      rows(f, 960, 560, [['Time scale H/U', fx(v.H / U, 2) + ' s'], ['Gusts with St = 0.2', fx(0.2 * U / v.H, 2) + ' Hz'], ['Rotor diameter for this H', fx(2 * R * v.H, 0) + ' m']], v);
      f.tip = (px, py) => {
        if (px < 900) { const x = (px - 60) / 104 - 1, y = (430 - py) / 104; if (x < -1 || x > 7 || y < Y1 || y > Y0) return null; return { title: `x = ${fx(x, 1)} H, y = ${fx(y, 1)} H`, tex: tx`\overline u=${n(at(v, 'u', x, y, up), 2)}\,U\\ \overline v=${n(at(v, 'v', x, y, up), 2)}\,U\\ \overline w=${n(at(v, 'w', x, y, up), 2)}\,U\\ \sigma=${n(sqrt(2 / 3 * max(0, at(v, 'k', x, y, up))), 2)}\,U`, say: 'Mean velocity aft, to starboard and up, and the fluctuation of one component on average.' }; }
        if (py > 520) return { title: 'Frequency of the gusts', tex: tx`f=St\,\frac UH=${n(0.2 * U / v.H, 2)}\text{ Hz}`, say: 'Pilots work hardest between 0.2 and 2 Hz.' }; return { title: 'What the rotor sees', tex: tx`w_r=\frac1A\int w\,dA`, say: 'A blade element at the radius r has a lift proportional to r times w, and it sweeps an area proportional to r. So the thrust follows the plain average over the disk.' };
      };
      terms(f, 'large-eddy simulation of a simple ship at a Reynolds number of 10 000 in steady wind, at 0, 30 and 45°. The helicopter does not change the flow.');
      return `The air ${abs(q.w) < 0.005 ? 'neither rises nor sinks' : q.w > 0 ? `rises with ${fx(q.w * U, 1)} m/s` : `sinks with ${fx(-q.w * U, 1)} m/s`} on average over the rotor, and the velocity fluctuates by ${fx(q.rms * U, 1)} m/s rms in each direction, as a mean over the disk and the three directions. Single points can have more.`;
    }
  });
})();
