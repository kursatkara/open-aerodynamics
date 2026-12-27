(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, sqrt, PI } = Math;
  /* ---------- ice on the wing ---------- */
  /* An ensemble Kalman filter with 200 members estimates the lift slope a and the sensor error b from c = a α + b + noise, one reading per second (assim.js). */
  const ALLOW = { 'the wing': [0.03, 0], 'the sensor': [0, 0.003], 'both': [0.03, 0.003], 'nothing': [0, 0], 'the wing, very much': [0.3, 0] }, memo = {}, keys = [], run = v => { const k = [v.q, v.amp, v.sd, round(v.seed)].join('|'); if (!memo[k]) { if (keys.length > 60) delete memo[keys.shift()]; keys.push(k); memo[k] = DA.twin({ q: ALLOW[v.q][0], qb: ALLOW[v.q][1], amp: v.amp, sd: v.sd, seed: round(v.seed) }); } return memo[k]; };
  const state = v => { const M = run(v), i = max(0, min(599, round(v.t) - 1)), o = M.out[i], W = M.out.slice(max(0, i - 99), i + 1), k = W.reduce((s, w) => s + (w.d / w.s) ** 2, 0) / W.length, lo = max(1, o.a - 2 * o.sa); return { M, i, o, k, speed: 60 * sqrt(5 / lo), need: 60 * sqrt(5 / o.true) }; };
  const BASE = { q: 'the wing', amp: 0.5, sd: 0.02, t: 600, seed: 3 };
  Play.add({
    id: 'ice-on-the-wing', name: 'Ice on the wing', theory: { state, ALLOW },
    params: [{ name: 'q', label: 'What may change in the twin', v: 'the wing', of: Object.keys(ALLOW) }, num('amp', 'Motion of the aircraft, degrees', 0.5, 0, 3, 0.5), num('sd', 'Noise of the sensor', 0.02, 0.01, 0.06, 0.01), num('t', 'Time, s', 600, 10, 600, 10), whole(num('seed', 'Random start', 3, 1, 9, 1))],
    play: {
      about: 'Ice forms on a wing between 200 and 400 seconds. A digital twin has only noisy readings of the lift. Does it notice?', still: true, glide: ['t'], carry: v => ({ ...v, seed: round(v.seed) }),
      runs: [{ name: 'Fly', path: () => [{ set: { t: 10 }, s: 0 }, { set: { t: 600 }, s: 10 }] }],
      steps: [
        { name: 'Fly with ice', ask: 'In this twin the lift slope may change a little every second. Will it follow the falling lift slope?', pick: ['Yes, within its band', 'No'], right: 0, from: { ...BASE, t: 200 }, set: BASE, vs: true, then: 'Yes. The orange curve stays near the black one, and the band says how sure the twin is.' },
        { name: 'The wrong culprit', ask: 'Now the twin believes that a wing never changes, but that sensors drift. The lift falls all the same. Look at 400 s. What will the twin conclude?', pick: ['The sensor has drifted', 'There is ice'], right: 0, from: { ...BASE, t: 400 }, set: { ...BASE, q: 'the sensor', t: 400 }, vs: true, then: 'It blames the sensor. And its consistency is near 1: nothing warns us. It could not say anything else, because ice is not in its model.' },
        { name: 'Too nervous', ask: 'And if it may change very much every second?', pick: ['It becomes more accurate', 'It follows the noise'], right: 1, from: BASE, set: { ...BASE, q: 'the wing, very much' }, vs: true, then: 'It follows the noise. The band is wide, and the safe speed that follows from it jumps up and down.' },
        { name: 'Fly quietly', ask: 'Wing and sensor may both change. The aircraft stops all motion. Does the band become narrower or wider?', pick: ['Narrower, the flight is calm', 'Wider'], right: 1, from: { ...BASE, q: 'both', amp: 1 }, set: { ...BASE, q: 'both', amp: 0 }, vs: true, then: 'Much wider. At one angle of attack nobody can separate a lower lift slope from an error of the sensor. The motion makes the difference visible.' }
      ],
      lesson: [
        { say: 'Top: the lift slope of the wing. Black is the truth, orange what the twin believes, with its band of two standard deviations.', set: { ...BASE, t: 200 } },
        { say: 'Bottom left: the error of the sensor, which the twin also has to find.', set: { ...BASE, t: 400 } },
        { say: 'On the right: the consistency of the last 100 seconds. The surprises should be as large as the twin expects, so this number should be near 1.', set: BASE },
        { say: 'A twin in which nothing may change is wrong and sure. The number shows it, without knowing the truth.', set: { ...BASE, q: 'nothing', t: 400 } },
        { say: 'The safe speed uses the lower end of the band. Compare it with the speed that the wing really needs.', set: { ...BASE, sd: 0.04 } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), upto = s => s.M.out.slice(0, s.i + 1).filter((o, j) => j % 4 === 0 || j === s.i), A = f.axes({ x: 100, y: 90, w: 820, h: 330, xr: [0, 600], yr: [2.5, 6.5], xt: [0, 200, 400, 600], yt: [3, 4, 5, 6], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: 2.5 }), B = f.axes({ x: 100, y: 510, w: 820, h: 200, xr: [0, 600], yr: [-0.12, 0.08], xt: [0, 200, 400, 600], yt: [-0.1, -0.05, 0, 0.05], dx: 0, dy: 2, xl: '', yl: '', grid: true, base: -0.12 }), ca = y => max(2.5, min(6.5, y)), cb = y => max(-0.12, min(0.08, y));
      const L = upto(q), show = (P, c, m, s) => { f.line([...L.map(o => P(o.t, c(o[m] + 2 * o[s]))), ...L.slice().reverse().map(o => P(o.t, c(o[m] - 2 * o[s])))], { c: 'soft', w: 0.1, area: true }); if (Q) f.line(upto(Q).map(o => P(o.t, c(o[m]))), OLD); };
      f.text(120, 50, 'Lift slope a, per radian, over the time in s', { at: 0, size: 26 }); show(A, ca, 'a', 'sa'); f.line([A(0, 5), A(200, 5), A(400, 3.5), A(600, 3.5)], { c: K, w: 4 }); f.within(A, L.map(o => [o.t, o.a]), 2.5, 6.5, { c: ORANGE, w: 4 }, y => fx(y, 1));
      f.text(120, 475, 'Error of the sensor b. Black: the truth', { at: 0, size: 26 }); show(B, cb, 'b', 'sb'); f.line([B(0, 0.02), B(600, 0.02)], { c: K, w: 4 }); f.within(B, L.map(o => [o.t, o.b]), -0.12, 0.08, { c: ORANGE, w: 4 }, y => fx(y, 2));
      const top = 12, y = k => 420 - min(top, k) / top * 300; f.text(1060, 50, 'Consistency, should be 1', { at: 0, size: 26 }); f.line([[1060, 120], [1520, 120], [1520, 420], [1060, 420]], { c: 'soft', w: 0.1, area: true }); f.line([[1060, y(1)], [1520, y(1)]], { c: K, w: 3 }); if (Q) f.line([[1180, 420], [1240, 420], [1240, y(Q.k)], [1180, y(Q.k)]], { c: GRAY, w: 0.1, area: true }); f.line([[1270, 420], [1330, 420], [1330, y(q.k)], [1270, y(q.k)]], { c: q.k > 2 ? RED : BLUE, w: 0.1, area: true }); f.text(1360, max(150, y(q.k) - 14), fx(q.k, 1), { at: 0, size: 30, c: q.k > 2 ? RED : BLUE });
      const list = s => [['Lift slope', `${fx(s.o.a, 2)} ± ${fx(2 * s.o.sa, 2)}`, ORANGE], ['True lift slope', fx(s.o.true, 2), K], ['Safe speed from the twin', `${fx(s.speed, 0)} m/s`, ORANGE], ['Speed at stall', `${fx(s.need, 0)} m/s`, K]]; rows(f, 1060, 520, list(q), v, Q && list(Q));
      f.tip = (x, yy) => { if (x > 100 && x < 920 && yy > 80 && yy < 720) { const o = q.M.out[max(0, min(q.i, round((x - 100) / 820 * 600) - 1))], up = yy < 440; return { title: `At ${o.t} s`, tex: tx`c_l=a\,\alpha+b=${n(o.a, 2)}\cdot${n(o.al, 3)}+${n(o.b, 3)}=${n(o.a * o.al + o.b, 3)}`, say: `The sensor reads ${fx(o.y, 3)} at the angle of attack ${fx(o.al * 180 / PI, 1)}°.`, at: up ? A(o.t, ca(o.a)) : B(o.t, cb(o.b)) }; } if (x > 1050 && x < 1530 && yy > 110 && yy < 430) return { title: 'Consistency', tex: tx`\overline{\left(\frac{y-\bar h}{s}\right)^2}=${n(q.k, 2)}`, say: 'Difference between reading and prediction, over its expected size, squared, averaged over the last 100 s.', at: [1300, y(q.k)] }; return null; };
      terms(f, '± is two standard deviations. Linear lift, 200 members, one reading per second, sensor error 0.02. Stall at 60 m/s without ice, at a fixed angle of attack.');
      return `At ${round(v.t)} s the twin estimates the lift slope ${fx(q.o.a, 2)}, the truth is ${fx(q.o.true, 2)}, and the consistency is ${fx(q.k, 1)}.`;
    }
  });
})();
