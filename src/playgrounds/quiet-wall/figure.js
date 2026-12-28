(function () {
  const { K, BLUE, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, sqrt, exp } = Math, XM = 24, WALLS = ['insulated', 'cold, 20%'], made = {}, waves = {}, m = x => x * 1e6;
  /* ---------- a cone wall with a strip of another temperature and a strip with pores: N factors from quiet.js ---------- */
  const wallOf = v => ({ w: v.wall === WALLS[0] ? 1 : 0.2, phi: 0, strips: [...(v.lc > 0 ? [{ a: max(0, m(v.c - v.lc / 2)), b: m(v.c + v.lc / 2), w: v.tw }] : []), ...(v.lp > 0 ? [{ a: max(0, m(v.p - v.lp / 2)), b: m(v.p + v.lp / 2), phi: v.phi }] : [])] });
  function solve(v) {
    const wall = wallOf(v), id = JSON.stringify(wall), F = v.F * 1e-4, env = made[id] || (made[id] = QUIET.envelope(wall)), iw = id + F, l = waves[iw] || (waves[iw] = QUIET.run(F, wall)), d = x => WAVES.set(6, QUIET.here(wall, x).w).d;
    const growth = x => { const h = QUIET.here(wall, x), R = sqrt(x / 3), s = F * R * d(x); return (h.phi > 0 ? QUIET.g(h.w, h.phi, R, s) : WAVES.g(6, h.w, R, s)) / d(x); }, at = (c, x) => { const i = max(1, c.findIndex(q => q[0] >= x)), a = c[i - 1], b = c[i]; return a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); };
    return { wall, env, l, d, growth, F, top: l.reduce((a, b) => (b[1] > a[1] ? b : a)), N: x => at(l, x), E: x => at(env, x), reach: k => QUIET.reach(env, k) };
  }
  const A = { wall: WALLS[0], F: 1, c: 3.5, lc: 0, tw: 0.6, p: 4.5, lp: 0, phi: 0.3 }, C = { ...A, wall: WALLS[1], phi: 0.2 };
  Play.add({
    id: 'quiet-wall', name: 'Quiet wall', theory: { solve },
    params: [{ name: 'wall', label: 'Wall outside the strips', v: WALLS[0], of: WALLS }, num('F', 'Frequency of the wave F, 10⁻⁴', 1, 0.4, 3, 0.05), num('lc', 'Strip 1: length, millions', 1.5, 0, 24, 0.5), num('c', 'Strip 1: middle, Reₓ, millions', 3.5, 0.5, 20, 0.1), num('tw', 'Strip 1: wall / recovery temperature', 0.6, 0.2, 1, 0.2), num('lp', 'Strip 2 with pores: length, millions', 0, 0, 24, 0.5), num('p', 'Strip 2: middle, Reₓ, millions', 5.5, 0.5, 20, 0.1), num('phi', 'Strip 2: open share of the wall', 0.3, 0.1, 0.4, 0.1)],
    play: {
      about: 'Cool a strip of the wall, or give it pores, and see what happens to one wave and to all waves together.', still: true, glide: ['c', 'p', 'F'],
      runs: [{ name: 'Move the cooled strip', path: v => [{ set: { lc: v.lc || 1.5, c: 1 }, s: 0 }, { set: { c: 10 }, s: 7 }, { set: { c: v.c, lc: v.lc }, s: 0.5 }] }, { name: 'Move the pores', path: v => [{ set: { lp: v.lp || 1.5, p: 1 }, s: 0 }, { set: { p: 10 }, s: 7 }, { set: { p: v.p, lp: v.lp }, s: 0.5 }] }],
      challenge: {
        ask: 'You may give pores to a strip of at most 3 million in length. Place it so that no wave reaches N = 10 before Reₓ = 12.5 million.',
        given: ['wall', 'lc', 'c', 'tw', 'phi'], from: { lc: 0, lp: 3, p: 5.5, phi: 0.3 },
        goals: (v, f) => [{ say: 'N = 10 at Reₓ of at least 12.5 million', is: f.out.ten ? `${fx(f.out.ten / 1e6, 1)} million` : 'not reached', ok: !f.out.ten || f.out.ten >= 12.5e6 }, { say: 'Strip at most 3 million long', is: `${fx(v.lp, 1)} million`, ok: v.lp <= 3 }],
        hint: 'Without a strip N = 10 comes at 11 million. Which frequency reaches it first, and where does this wave grow? At 5.5 million the strip brings the transition forward instead.',
        solution: [{ p: 9 }],
        then: 'Pores take energy from a wave where it is of the second mode. They work where the wave that would reach N = 10 first is growing fast. At 5.5 million the strip acts too early for this wave, and N = 10 comes sooner than without any strip. The best place depends on the frequencies that are present, so it belongs to one flow only.'
      },
      steps: [
        { name: 'A cooled strip', ask: 'A strip from 2.75 to 4.25 million is cooled to 60%, just ahead of the strongest growth of this wave. What happens to its largest N?', pick: ['It rises', 'It stays', 'It falls'], right: 2, from: A, set: { ...A, lc: 1.5 }, vs: true, then: 'It falls from 8.0 to 5.8. The layer over the strip is thinner, so the wave is out of tune with it just where it would begin to grow fast.' },
        { name: 'All waves', ask: 'The same strip: look at the envelope of all frequencies. Where is N = 5 reached now?', pick: ['Closer to the nose', 'At the same place', 'Further back'], right: 0, from: { ...A, lc: 1.5 }, set: { ...A, lc: 1.5, F: 1.6 }, then: 'Closer to the nose: at 3.1 instead of 4.0 million. For higher frequencies, such as 1.6 × 10⁻⁴, the same strip lies behind the strongest growth. It brings them back into tune. N = 10 moves back, from 11.0 to 12.2 million.' },
        { name: 'The wrong place', ask: 'We move the strip back, to 5.25 to 6.75 million. Where does the envelope reach N = 10?', pick: ['At 7.2 million', 'At 11 million as without a strip', 'At 14 million'], right: 0, from: A, set: { ...A, lc: 1.5, c: 6 }, vs: true, then: 'At 7.2 instead of 11.0 million. The strip lies where the wave with F = 1 × 10⁻⁴ would soon fade, and keeps it growing: its N rises to 10.6.' },
        { name: 'Pores on a cold wall', ask: 'The whole wall is cold, and N = 10 comes at 6.8 million. Now 20% of all its area are pores. Where does N = 10 come?', pick: ['At about 7 million', 'At about 10 million', 'At about 24 million'], right: 2, from: C, set: { ...C, lp: 24, p: 12 }, vs: true, then: 'At about 24 million. The air in the pores of a cold wall is dense, and they take up much of the sound.' },
        { name: 'Where pores are needed', ask: 'The first 5 million of the cold wall get no pores, the rest does. Is N = 10 reached much sooner than with pores everywhere?', pick: ['Yes, near 7 million', 'No, at the same place', 'Yes, near 14 million'], right: 1, from: { ...C, lp: 24, p: 12 }, set: { ...C, lp: 19, p: 14.5 }, vs: true, then: 'At the same place. The waves that grow near the nose have high frequencies and fade over the pores. N = 5 is reached much sooner, though, at 2.3 instead of 8.0 million: in a noisy stream the first part matters.' }
      ],
      lesson: [
        { say: 'A sharp cone at Mach 6 with an insulated wall. The upper picture shows the wall and the boundary layer on it, enlarged. The orange lines belong to one wave, F = 1 × 10⁻⁴.', set: { ...A } },
        { say: 'A strip is cooled to 60%. The layer over it is thinner.', set: { ...A, lc: 1.5 }, from: A, vs: true },
        { say: 'The middle figure shows why it helps: over the strip the wave hardly grows, because it does not fit the thinner layer.', set: { ...A, lc: 1.5, c: 3.5 } },
        { say: 'Further back the same strip makes the wave larger. There the layer had become too thick for it, and cooling tunes it again.', set: { ...A, lc: 1.5, c: 6 } },
        { say: 'Now pores instead: 30% of the area in the strip. They lower the peak of the growth.', set: { ...A, lp: 1.5, p: 4.5 } },
        { say: 'Both together: a cooled strip ahead, and pores behind it. N of this wave falls to 4.6. The blue envelope shows that other waves take over.', set: { ...A, lc: 1.5, lp: 2, p: 5.3 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), plain = { ...v, lc: 0, lp: 0 }, G = v.ref ? solve(v.ref) : solve(plain), bare = solve(plain), x0 = 130, wide = 900, X = x => x0 + wide * x / 1e6 / XM, S = Z.wall.strips;
      f.out = { ten: Z.reach(10) };
      // the wall and the layer on it
      f.text(40, 42, 'Boundary layer along the cone, enlarged', { at: 0, size: 28 }); const y0 = 210, H = (Z, x) => 130 * sqrt(x / m(XM)) * Z.d(x) / 19.5, xs = range(401, i => m(XM) * i / 400), edge = Z => xs.map(x => [X(x), y0 - H(Z, x)]);
      f.line([...edge(Z), [x0 + wide, y0], [x0, y0]], { c: 'color-mix(in srgb, var(--mach) 14%, transparent)', w: 0, area: true }); if (v.ref) f.line(edge(G), OLD); f.line(edge(Z), { c: K, w: 3 }).arrow([40, y0 - 60], [112, y0 - 60], { c: GREEN, w: 4 });
      const box = (a, b, c) => f.line([[X(a), y0], [X(b), y0], [X(b), y0 + 34], [X(a), y0 + 34]], { c, w: 0, area: true }); box(0, m(XM), 'mach');
      S.slice().reverse().forEach(s => { const b = min(s.b, m(XM)); if (s.phi) { box(s.a, b, 'body'); const step = 14, c = max(1, Math.floor((X(b) - X(s.a)) / step)); for (let i = 0; i < c; i++) { const q = X(s.a) + (i + 0.5) * (X(b) - X(s.a)) / c, h = 1 + 9 * s.phi; f.line([[q - h, y0 - 1], [q + h, y0 - 1], [q + h, y0 + 24], [q - h, y0 + 24]], { c: 'paper', w: 0, area: true }); } } else box(s.a, b, s.w < Z.wall.w ? BLUE : s.w > Z.wall.w ? 'comp' : 'mach'); });
      // growth of the wave
      const yg = [-0.004, 0.01], T1 = f.axes({ x: x0, y: 330, w: wide, h: 170, xr: [0, XM], yr: yg, xt: [], yt: [0, 0.005, 0.01], dx: 0, dy: 3, xl: '', yl: '', zero: true, base: -0.004 }), ds = xs.slice(5), cut = (Z, o, say) => f.within(T1, ds.map(x => [x / 1e6, Z.growth(x)]), ...yg, o, say);
      f.text(150, 292, 'Growth of this wave, −αᵢℓ', { at: 0, size: 28 }); cut(G, OLD); cut(Z, { c: ORANGE, w: 5 }, y => (y > 0 ? fx(y, 3) : 'damped'));
      // N factors
      const top = 16, T = f.axes({ x: x0, y: 580, w: wide, h: 220, xr: [0, XM], yr: [0, top], xt: [0, 4, 8, 12, 16, 20, 24], yt: [0, 5, 10, 15], dx: 0, dy: 0, xl: '', yl: '' }), curve = (l, o, say) => f.within(T, l.filter(q => q[0] <= m(XM) && q[1] >= 0).map(q => [q[0] / 1e6, q[1]]), 0, top, o, say); f.text(150, 548, 'N factor of this wave, and the envelope over all frequencies', { at: 0, size: 28 }).text(x0 + wide, 850, 'Reₓ along the cone, millions', { at: 1, size: 24, c: GRAY });
      [5, 10].forEach(k => f.line([T(0, k), T(XM, k)], { c: 'line', w: 2 })); curve(G.env, { ...OLD, w: 2 }); curve(G.l, OLD); curve(Z.env, { c: BLUE, w: 4 }, y => fx(y, 1)); curve(Z.l, { c: ORANGE, w: 5 });
      f.handles = [...(v.lc > 0 ? [{ name: 'c', x: X(m(v.c)), y: y0 + 17, to: x => (x - x0) / wide * XM }] : []), ...(v.lp > 0 ? [{ name: 'p', x: X(m(v.p)), y: y0 + 17, to: x => (x - x0) / wide * XM }] : [])];
      const mm = q => (q && q <= 24.5e6 ? fx(q / 1e6, 1) + ' × 10⁶' : 'not reached'), facts = Z => [['This wave: largest N', fx(max(0, Z.top[1]), 1), ORANGE], ['at Reₓ', fx(Z.top[0] / 1e6, 1) + ' × 10⁶'], ['Change of N', fx(Z.top[1] - bare.top[1], 1).replace('-', '−'), ORANGE], ['Amplitude ratio', '× ' + (exp(Z.top[1] - bare.top[1]) >= 10 ? fx(exp(Z.top[1] - bare.top[1]), 0) : (+exp(Z.top[1] - bare.top[1]).toPrecision(2)).toString())], ['All waves: N = 5', mm(Z.reach(5)), BLUE], ['N = 10', mm(Z.reach(10)), BLUE], ['without strips', mm(bare.reach(10))]]; rows(f, 1120, 120, facts(Z), v, v.ref && facts(G));
      ['Orange: this wave. Blue: envelope.', v.ref ? 'Gray: the other case.' : 'Gray: the wall without strips.', 'Drag a strip along the wall.', 'Values at the edge of the layer.'].forEach((t, i) => f.text(1120, 560 + 36 * i, t, { at: 0, size: 24, c: GRAY }));
      f.tip = (x, y) => { if (x < x0 || x > x0 + wide) return null; const q = max(0.4, (x - x0) / wide * XM) * 1e6, h = QUIET.here(Z.wall, q), R = sqrt(q / 3), d = Z.d(q); if (y > 60 && y < 260) return { title: h.phi ? 'Porous strip' : h.w < 1 ? 'Cooled wall' : 'Insulated wall', tex: tx`\frac{\omega\delta}{u_e}=F\,R\,\frac\delta\ell=${n(Z.F * R * d, 2)}`, say: `δ/ℓ = ${fx(d, 1)} here. The second mode grows most at about ${{ 1: 2.4, 0.8: 2.2, 0.6: 2, 0.4: 1.9, 0.2: 1.8 }[Math.round(h.w * 10) / 10]}.` }; if (y > 290 && y < 520) return { title: 'Growth', tex: tx`-\alpha_i\ell=${Z.growth(q) * d < -0.05 ? '<0' : n(Z.growth(q), 4)}`, say: h.phi ? 'From linear stability theory with the condition of a wall with pores.' : 'From linear stability theory for a smooth wall of this temperature.' }; if (y > 540) return { title: 'N factor', tex: tx`N=6\int-\alpha_i\ell\,dR=${n(max(0, Z.N(q)), 1)}`, say: `The envelope is at ${fx(max(0, Z.E(q)), 1)} here.` }; return null; };
      terms(f, 'linear theory, waves along the stream. The layer follows the wall at once. Pores: 50 µm radius, 0.5 mm deep at 20 million per meter.');
      const r = Z.reach(10), r0 = bare.reach(10), late = m(24.5); return r && r < late ? (r0 && Math.abs(r - r0) > 5e4 ? `The envelope reaches N = 10 at ${fx(r / 1e6, 1)} instead of ${fx(r0 / 1e6, 1)} million.` : `The envelope reaches N = 10 at ${fx(r / 1e6, 1)} million.`) : 'The envelope does not reach N = 10 on this cone.';
    }
  });
})();
