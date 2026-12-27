(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, round, hypot, atan2, tanh, PI, cos, sin } = Math, C = CODE, N = C.A.length;
  /* ---------- a wake from two numbers ---------- */
  /* The autoencoder of the section: 12 POD coefficients -> 16 -> 2 codes -> 16 -> 12, trained on every second snapshot of a wake that begins to
     shed vortices. The error is that of both velocity components on the full grid, in parts of the fluctuation at that time. */
  const layer = (W, b, x) => W.map((r, i) => NU.dot(r, x) + b[i]), encode = a => layer(C.W2, C.b2, layer(C.W1, C.b1, a.map(v => v / C.sc)).map(tanh)), decode = z => layer(C.W4, C.b4, layer(C.W3, C.b3, z).map(tanh)).map(v => v * C.sc);
  const field = a => C.mean.map((v, q) => { let s = v / 1000; for (let j = 0; j < C.r; j++) s += a[j] * C.modes[j][q] / 1e4; return s; }), Z = C.A.map(encode), B = Z.map(decode), miss = (i, b) => { let e = C.rest[i], s = C.rest[i]; C.A[i].forEach((v, j) => { e += (v - b[j]) ** 2; s += v * v; }); return sqrt(e / s); }, cut = (a, k) => a.map((v, j) => (j < k ? v : 0));
  const AE = Z.map((_, i) => miss(i, B[i])), POD = range(12, k => C.A.map((a, i) => miss(i, cut(a, k + 1)))), RING = Z.slice(150).reduce((s, z) => s + hypot(...z), 0) / (N - 150), at = v => max(0, min(N - 1, round((v.t - C.t0) / C.dt))), code = v => (v.free ? [v.x, v.y] : Z[at(v)]), near = z => { let j = 0, d = 1e9; Z.forEach((q, i) => { const e = hypot(q[0] - z[0], q[1] - z[1]); if (i % 2 === 0 && e < d) { d = e; j = i; } }); return { j, d }; };
  const pc = x => fx(100 * x, 0) + '%', polar = (r, a) => ({ free: true, x: round(100 * r * RING * cos(a * PI / 180)) / 100, y: round(100 * r * RING * sin(a * PI / 180)) / 100 });
  const BASE = { t: 85.5, k: 2, free: false, x: 1.5, y: 0 };
  Play.add({
    id: 'two-numbers', name: 'A wake from two numbers', theory: { encode, decode, field, Z, AE, POD, RING, near, miss, cut },
    params: [num('t', 'Time tU/D', 85.5, 50, 159.5, 0.5), whole(num('k', 'POD modes, to compare', 2, 1, 12, 1)), { name: 'free', label: 'Choose the codes by hand', v: false }, num('x', 'Code z₁, by hand', 1.5, -3.5, 3.5, 0.01), num('y', 'Code z₂, by hand', 0, -3.5, 3.5, 0.01)],
    play: {
      about: 'An autoencoder describes a wake by two numbers. Move them, and see which flow the decoder makes.', still: true, glide: ['t', 'x', 'y'],
      carry: v => ({ ...v, t: round(2 * v.t) / 2, k: round(v.k) }),
      runs: [{ name: 'Shedding begins', path: () => [{ set: { t: 50, free: false }, s: 0 }, { set: { t: 110 }, s: 14 }] }, { name: 'Cross the code plane', path: () => [{ set: { free: true, x: -3, y: 0 }, s: 0 }, { set: { x: 3, y: 0 }, s: 9 }] }],
      steps: [
        { name: 'How many modes?', ask: 'The two codes give this flow with an error of 8%. How many POD modes are needed for about the same?', pick: ['4', '10', 'More than 12'], right: 1, from: BASE, set: { ...BASE, k: 10 }, vs: true, then: 'Ten modes give 9%, two modes 27%. The vortices move and change their shape, and a sum of fixed pictures needs many terms for that.' },
        { name: 'Half a turn', ask: 'We move the code to the opposite side of the ring. What happens to the flow?', pick: ['The vortices change sign', 'The vortices get weaker', 'The flow turns around'], right: 0, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(1, 180) }, vs: true, then: 'Red and blue change places: half a period later. The angle in the code plane is the phase of the shedding. The network was never told that there is a phase.' },
        { name: 'Toward the center', ask: 'Now the radius falls to a third. And the flow?', pick: ['Same flow, another phase', 'Weaker vortices'], right: 1, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(0.33, 0) }, vs: true, then: 'The vortices are weaker, most of all close to the cylinder. The radius is the strength of the shedding, and the center is the flow before it began.' },
        { name: 'Outside the ring', ask: 'What does the decoder give at twice the radius of the ring?', pick: ['A wake with twice the strength', 'A flow that never existed'], right: 1, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(2, 0) }, vs: true, then: 'No snapshot has such a code. The decoder still draws a picture, and it does not say that it is a guess. Always check how far a code is from the training codes.' },
        { name: 'Half a step later', ask: 'In the regular wake the error is 2% at tU/D = 110. What is it half a time unit later?', pick: ['About the same', 'Much larger'], right: 1, from: { ...BASE, t: 110 }, set: { ...BASE, t: 110.5 }, vs: true, then: '9%. A period lasts about six time units, and the training snapshots are one unit apart. So the network has seen the regular wake in only six phases, again and again, and has to guess between them.' }
      ],
      lesson: [
        { say: 'Top left: the computed flow. Below it: the same flow from two codes, and from two POD modes. Red moves up, blue down.', set: BASE },
        { say: 'Top right: the plane of the two codes. Each dot is a snapshot. The flow starts near the center and spirals out to a ring.', set: { ...BASE, t: 60 } },
        { say: 'The regular wake runs around the ring, once in a period of shedding.', set: { ...BASE, t: 140 } },
        { say: 'Drag the orange point. Now you choose the codes, and the decoder draws the flow for them.', set: { ...BASE, ...polar(0.7, 60) } },
        { say: 'The error over time, for two codes and for four modes. The orange line jumps up and down, because every second snapshot was not used for training.', set: { ...BASE, k: 4 } },
        { say: 'Now move the time through the growth. Where do strong vortices appear first, near the cylinder or far behind it?', set: BASE }
      ]
    },
    make(f, v) {
      const i = at(v), z = code(v), b = decode(z), G = v.ref, h = near(z), X0 = 60, k = 60, Y = [62, 346, 630], put = y0 => (a, c) => [X0 + a * k / 4, y0 + (C.ny - 1 - c) * k / 4 * 0.95], out = h.d > 0.35;
      const pic = (g, y0, title, c) => { f.text(X0, y0 - 24, title, { at: 0, size: 26, c }); NU.paint(f, g, C.nx, C.ny, put(y0), 0.7); f.colorKey(500, y0 - 20, NU.tones('bg'), [[1, fx(-0.9 * (0.7), 2)], [5.5, '0'], [10, fx(0.9 * (0.7), 2)]], { w: 160, h: 12, size: 18 }); const body = range(33, q => [X0 + k + k / 2 * cos(q * PI / 16), y0 + 1.9 * k - 0.475 * k * sin(q * PI / 16)]); f.line(body, { c: 'bg', w: 0.1, area: true }).line(body, { c: K, w: 3 }).line([[X0, y0], [X0 + 10 * k, y0], [X0 + 10 * k, y0 + 3.8 * k], [X0, y0 + 3.8 * k], [X0, y0]], { c: GRAY, w: 2 }); };
      pic(field(C.A[i]), Y[0], `The flow at tU/D = ${fx(C.t0 + i * C.dt, 1)}`); pic(field(b), Y[1], v.free ? 'Decoded from the codes you chose' : 'Decoded from two codes', ORANGE); pic(field(cut(C.A[i], v.k)), Y[2], `The flow from ${v.k} POD mode${v.k > 1 ? 's' : ''}`, BLUE);
      const P = f.axes({ x: 830, y: 62, w: 400, h: 400, xr: [-3.5, 3.5], yr: [-3.5, 3.5], xt: [-2, 0, 2], yt: [-2, 0, 2], dx: 0, dy: 0, xl: '', yl: '', grid: true }); f.text(850, 38, 'The codes z₁ and z₂', { at: 0, size: 26 });
      f.line(Z.map(q => P(...q)), { c: GRAY, w: 1 }); Z.forEach((q, j) => { if (j % 2 === 0) { const p = P(...q); f.line([p, [p[0] + 0.1, p[1]]], { c: GRAY, w: 5 }); } });
      if (G) { const p = P(...code(G)); f.arc(p[0], p[1], 11, 0, 360, OLD); } const H = P(max(-3.5, min(3.5, z[0])), max(-3.5, min(3.5, z[1]))); f.line([P(0, 0), H], { c: ORANGE, w: 2, dash: 'dash' }).line([H, [H[0] + 0.1, H[1]]], { c: ORANGE, w: 20 });
      f.handles = [{ name: 'codes', x: H[0], y: H[1], to: (x, y) => ({ free: true, x: max(-3.5, min(3.5, round((x - 1030) / 400 * 700) / 100)), y: max(-3.5, min(3.5, round((262 - y) / 400 * 700) / 100)) }) }];
      f.text(1260, 90, 'radius', { at: 0, size: 24, c: GRAY }).text(1260, 124, fx(hypot(...z), 2), { at: 0, size: 32 }).text(1260, 176, 'angle', { at: 0, size: 24, c: GRAY }).text(1260, 210, `${fx((atan2(z[1], z[0]) * 180 / PI + 360) % 360, 0)}°`, { at: 0, size: 32 }).text(1260, 262, 'nearest training code', { at: 0, size: 24, c: GRAY }).text(1260, 296, fx(h.d, 2), { at: 0, size: 32, c: out ? RED : K }); if (out) f.text(1260, 334, 'no such flow in the data', { at: 0, size: 24, c: RED });
      const A = f.axes({ x: 830, y: 552, w: 700, h: 160, xr: [50, 160], yr: [0, 1], xt: [60, 80, 100, 120, 140, 160], yt: [0, 0.5, 1], dx: 0, dy: 1, xl: '', yl: '', grid: true }), T = L => L.map((e, j) => A(C.t0 + j * C.dt, min(1, e))); f.text(850, 526, 'Error over time tU/D:', { at: 0, size: 26 }).text(1130, 526, 'two codes', { at: 0, size: 26, c: ORANGE }).text(1270, 526, `${v.k} POD mode${v.k > 1 ? 's' : ''}`, { at: 0, size: 26, c: BLUE });
      if (G && G.k !== v.k) f.line(T(POD[G.k - 1]), OLD); f.line(T(POD[v.k - 1]), { c: BLUE, w: 3 }).line(T(AE), { c: ORANGE, w: 3 }); const t = C.t0 + i * C.dt; f.line([A(t, 0), A(t, 1)], { c: K, w: 2, dash: 'dash' });
      const facts = q => [['Error now, two codes', q.free ? 'by hand' : pc(AE[at(q)]), ORANGE], [`Error now, POD`, pc(POD[q.k - 1][at(q)]), BLUE]]; rows(f, 830, 796, facts(v), v, G && facts(G));
      f.tip = (x, y) => {
        if (x > 830 && x < 1230 && y > 62 && y < 462) { const q = [(x - 1030) / 400 * 7, (262 - y) / 400 * 7], m = near(q); return m.d < 0.25 ? { title: `Snapshot at tU/D = ${fx(C.t0 + m.j * C.dt, 0)}`, tex: tx`z_{1}=${n(Z[m.j][0], 2)}\\ z_{2}=${n(Z[m.j][1], 2)}`, say: 'A training snapshot. Its codes come from the encoder.', at: P(...Z[m.j]) } : { title: 'No snapshot here', tex: tx`r=${n(hypot(...q), 2)}`, say: `The ring has the radius ${fx(RING, 2)}. Codes away from the spiral belong to no flow of the data.`, at: [x, y] }; }
        if (x > 830 && x < 1530 && y > 542 && y < 722) { const j = max(0, min(N - 1, round((x - 830) / 700 * 110 / C.dt))); return { title: `tU/D = ${fx(C.t0 + j * C.dt, 1)}, ${j % 2 ? 'test' : 'training'}`, tex: tx`e_{codes}=${n(AE[j], 3)}\\ e_{POD}=${n(POD[v.k - 1][j], 3)}`, say: 'Error of the velocity field, divided by its distance from the mean flow.', at: A(C.t0 + j * C.dt, min(1, AE[j])) }; }
        return null;
      };
      terms(f, 'cylinder at Re = 100, own computation. Colors: velocity across the flow. Even snapshots for training, odd ones for the test.');
      return v.free ? `Codes ${fx(z[0], 2)} and ${fx(z[1], 2)}, ${out ? 'far from all training codes' : 'close to the training codes'}.` : `Two codes: error ${pc(AE[i])}. ${v.k} POD mode${v.k > 1 ? 's' : ''}: error ${pc(POD[v.k - 1][i])}.`;
    }
  });
})();
