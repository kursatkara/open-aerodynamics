(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, PI, sin, cos, hypot } = Math, RD = PI / 180;
  /* ---------- wake as an oscillator: dA/dt = (σ + iω)A - l|A|²A + u, u = -K Re[e^{iφ}A(t - τ)], |u| ≤ umax; ω = 1, l = 0.1, feedback from t = 40 on ---------- */
  const ON = 40, END = 160, L = 0.1, memo = new Map(), rate = (v, d = v.d) => { const g = CT.growth({ sg: v.s, K: v.K, phi: v.p * RD, tau: 2 * PI * d }); return isFinite(g) ? g : v.s - v.K / 2 * cos(2 * PI * d - v.p * RD); };
  const solve = v => { const k = [v.s, v.K, v.p, v.d, v.u].map(q => q.toFixed(3)).join(); if (memo.has(k)) return memo.get(k); const l = CT.wake({ sg: v.s, l: L, K: v.K, phi: v.p * RD, tau: 2 * PI * v.d, umax: v.u, T: END, dt: 0.1, on: ON, A0: [sqrt(v.s / L), 0] }), tail = l.slice(-130), Z = { l, g: rate(v), end: max(...tail.map(q => hypot(q[1], q[2]))), act: max(...tail.map(q => abs(q[3]))), first: max(...l.map(q => abs(q[3]))), free: sqrt(v.s / L), curve: range(41, i => [i / 80, rate(v, i / 80)]) }; if (memo.size > 60) memo.clear(); memo.set(k, Z); return Z; };
  const A = { s: 0.1, K: 0.4, p: 0, d: 0, u: 1 };
  Play.add({
    id: 'wake-control', name: 'Wake control', theory: { solve },
    params: [num('s', 'Growth rate σ', 0.1, 0.02, 0.3, 0.01), num('K', 'Gain K', 0.4, 0, 1.5, 0.05), num('d', 'Delay, periods', 0, 0, 0.5, 0.01), num('p', 'Phase φ, degrees', 0, -90, 180, 5), num('u', 'Largest action', 1, 0.05, 1, 0.05)],
    play: {
      about: 'A wake sheds vortices by itself. Close the loop at time 40 and try to calm it, with little gain and with a signal that comes late.', still: true, glide: ['K', 'd', 'p'],
      runs: [{ name: 'Raise the gain', path: v => [{ set: { K: 0 }, s: 0 }, { set: { K: 0.8 }, s: 6 }, { set: { K: v.K }, s: 0.5 }] }, { name: 'Delay the signal', path: v => [{ set: { d: 0 }, s: 0 }, { set: { d: 0.5 }, s: 7 }, { set: { d: v.d }, s: 0.5 }] }],
      steps: [
        { name: 'Enough gain', ask: 'Small disturbances grow with the rate 0.1. The force acts on one of the two components. Which gain is just enough?', pick: ['0.1', '0.2', '1.0'], right: 1, from: { ...A, K: 0 }, set: { ...A, K: 0.25 }, then: 'Just above 0.2, twice the growth rate. With 0.25 the oscillation dies slowly.' },
        { name: 'A late signal', ask: 'The gain is 0.4, and the signal now comes a quarter of a period late. What happens?', pick: ['The wake calms down more slowly', 'Nothing changes', 'The oscillation becomes stronger than without control'], right: 2, from: A, set: { ...A, d: 0.25 }, vs: true, then: 'It becomes stronger. The force now pushes with the motion during a part of the cycle and feeds it.' },
        { name: 'More gain?', ask: 'The delay is 0.17 periods, and the gain 0.4 is not enough. Does a gain of 1.2 help?', pick: ['Yes', 'No, it makes things worse'], right: 1, from: { ...A, d: 0.17 }, set: { ...A, d: 0.17, K: 1.2 }, vs: true, then: 'It makes things worse. The curve below shows it: the higher the gain, the smaller the range of delays with a negative growth rate.' },
        { name: 'Turn the phase', ask: 'The delay is a quarter of a period. Which phase corrects it?', pick: ['0°', '45°', '90°'], right: 2, from: { ...A, d: 0.25 }, set: { ...A, d: 0.25, p: 90 }, vs: true, then: '90°, a quarter of a turn. The law now predicts the present state from the late one. This works as long as the frequency is known.' },
        { name: 'A weak actuator', ask: 'The action may be at most 0.05. The gain is 0.4, without delay. Does the wake calm down?', pick: ['Yes, only later', 'No'], right: 1, from: A, set: { ...A, u: 0.05 }, vs: true, then: 'No. The full oscillation is too strong for this actuator. The same actuator could hold the wake steady if it started from small disturbances.' }
      ],
      lesson: [
        { say: 'Without control the wake oscillates with a constant amplitude. The blue curve is the state x over time.', set: { ...A, K: 0 } },
        { say: 'At time 40 the loop is closed. The action, in orange, is large at first and fades with the oscillation. To hold the wake steady costs almost nothing.', set: A },
        { say: 'On the right the same motion as a path. It starts on the circle and spirals into the middle, the steady wake.', set: A },
        { say: 'The signal comes 0.1 periods late. Control still works. The curve at the lower left shows how much more delay is allowed.', set: { ...A, d: 0.1 } },
        { say: 'At 0.2 periods the growth rate is above zero. The amplitude is larger than without control.', set: { ...A, d: 0.2 } },
        { say: 'A phase of 70° corrects the delay, and the wake is calm again.', set: { ...A, d: 0.2, p: 70 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), top = max(1.2, 1.12 * max(...Z.l.map(q => max(abs(q[1]), abs(q[3]))), ...(G ? G.l.map(q => abs(q[1])) : [0]))), X = t => 90 + 850 * t / END, Y = q => 215 - 135 * q / top, thin = (l, k) => l.filter((q, i) => i % k === 0);
      f.text(60, 42, 'State x and action u over time', { at: 0, size: 28 }).line([[X(0), Y(0)], [X(END), Y(0)]], { c: 'line', w: 2 }).line([[X(ON), 66], [X(ON), 362]], { c: GRAY, w: 3, dash: 'dash' }).text(X(ON) + 10, 386, 'loop closed', { at: 0, size: 24, c: GRAY }); if (G) f.line(thin(G.l, 5).map(q => [X(q[0]), Y(q[1])]), OLD); f.line(thin(Z.l, 2).map(q => [X(q[0]), Y(q[1])]), { c: BLUE, w: 3 }).line(thin(Z.l, 2).filter(q => q[0] >= ON - 1).map(q => [X(q[0]), Y(q[3])]), { c: ORANGE, w: 3 }); f.key(640, 386, [['x', { c: BLUE, w: 4 }]]).key(760, 386, [['u', { c: ORANGE, w: 4 }]]);
      // path in the plane of the state
      const cx = 1250, cy = 225, R = 150 / top; f.text(1060, 42, 'Path of the state', { at: 0, size: 28 }).line([[cx - 165, cy], [cx + 165, cy]], { c: 'line', w: 2 }).line([[cx, cy - 165], [cx, cy + 165]], { c: 'line', w: 2 }).text(cx + 172, cy + 8, 'x', { at: 0, size: 26, it: true }).text(cx + 12, cy - 160, 'y', { at: 0, size: 26, it: true }).line(range(61, i => [cx + R * Z.free * cos(6 * i * RD), cy - R * Z.free * sin(6 * i * RD)]), { c: GRAY, w: 3, dash: 'dash' }).line(thin(Z.l.filter(q => q[0] >= ON), 1).map(q => [cx + R * q[1], cy - R * q[2]]), { c: BLUE, w: 3 }); const e = Z.l[Z.l.length - 1]; f.dot([cx + R * e[1], cy - R * e[2]], { c: ORANGE, w: 11 });
      // growth rate over the delay
      const D = f.axes({ x: 120, y: 500, w: 720, h: 310, xr: [0, 0.5], yr: [-0.6, 0.6], xt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yt: [-0.6, -0.3, 0, 0.3, 0.6], dx: 1, dy: 1, zero: true, xl: '', yl: '' }), C = (l, o, say) => f.within(D, l, -0.6, 0.6, o, say); f.text(145, 472, 'Growth rate over the delay in periods', { at: 0, size: 26 }).line([D(0, v.s), D(0.5, v.s)], { c: GRAY, w: 3, dash: 'dash' }).text(...D(0.5, v.s).map((q, i) => q - (i ? 26 : 0)), 'no control', { at: 1, size: 22, c: GRAY }); if (G) C(G.curve, OLD); C(Z.curve, { c: GREEN, w: 5 }, y => fx(y, 1)); const now = D(v.d, max(-0.6, min(0.6, Z.g))); if (abs(Z.g) <= 0.6) f.dot(now, { c: ORANGE, w: 12 }); else f.beyond(now, Z.g > 0, '', { c: ORANGE });
      const facts = Z => [['Growth rate with feedback', fx(Z.g, 3), GREEN], ['Amplitude without control', fx(Z.free, 2)], ['Amplitude at the end', Z.end < 0.005 ? '0' : fx(Z.end, 2), BLUE], ['Largest action', fx(Z.first, 2)], ['Action at the end', Z.act < 0.005 ? '0' : fx(Z.act, 2), ORANGE]]; rows(f, 960, 560, facts(Z), v, G && facts(G));
      f.tip = (x, y) => {
        if (y < 420 && x < 960 && x > 80) { const t = max(0, min(END, (x - 90) / 850 * END)), q = Z.l[Math.round(t / 0.1)] || e; return { title: `Time ${fx(t, 0)}`, tex: tx`u=-K\,\mathrm{Re}\left[e^{i\varphi}A(t-\tau)\right]`, say: `x = ${fx(q[1], 2)}, y = ${fx(q[2], 2)}, u = ${fx(q[3], 2)}.` }; }
        if (y < 420 && x > 1060) return { title: 'Plane of the state', tex: tx`\frac{dA}{dt}=(\sigma+i\omega)A-l|A|^2A+u`, say: 'Dashed: the circle on which the wake stays without control. The middle is the steady wake.' };
        if (x < 880 && y > 440) { const d = max(0, min(0.5, (x - 120) / 720 / 2)); return { title: `Delay of ${fx(d, 2)} periods`, tex: tx`\sigma_c\approx\sigma-\frac K2\cos(\omega\tau-\varphi)=${n(v.s - v.K / 2 * cos(2 * PI * d - v.p * RD), 3)}`, say: `This is the estimate. The curve is exact for small disturbances: ${fx(rate(v, d), 3)}.` }; }
        if (x > 920 && y > 520) return { title: 'Final amplitude without control', tex: tx`|A|_\infty=\sqrt{\frac\sigma l}=${n(Z.free, 2)}`, say: 'With l = 0.1. In the other rows: the largest values in the last two periods, and over the whole time.' };
        return null;
      };
      terms(f, 'Stuart–Landau oscillator with ω = 1 (one period is 2π) and l = 0.1, force on x. It describes a wake just above its first instability.');
      return v.K === 0 ? 'No feedback: the wake keeps its amplitude.' : Z.end < 0.02 ? 'The feedback calms the wake.' : Z.end < 0.97 * Z.free ? (Z.g < 0 ? 'The oscillation is weaker and still falling, or the actuator is too weak to stop it.' : 'The oscillation is weaker, but does not stop.') : Z.end > 1.03 * Z.free ? 'The feedback feeds the oscillation: it is stronger than without control.' : 'The feedback changes the amplitude very little.';
    }
  });
})();
