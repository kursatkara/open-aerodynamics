(function () {
  const { K, BLUE, ORANGE, RED, GRAY, BODY, range, fx, num, whole, terms, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, round, floor, exp, PI } = Math, DT = 0.5, REC = 240, U = 10;
  /* ---------- how long to average ---------- */
  /* A velocity record with a correlation exp(-t/ts), repeated 240 times. Each record gives one mean or one standard deviation. */
  const cache = {};
  function solve(v) {
    // two values per time scale, and at least 16 in the record: a short record is divided more finely, not made longer
    const N = max(16, round(v.T / v.ts / DT)), dt = v.T / N, R0 = exp(-dt / v.ts), key = [N, R0, v.stat, v.rec].join('|'); if (cache[key]) return cache[key];
    const std = v.stat !== 'Mean', z = TURB.normal(4242), all = []; let own = null;
    for (let q = 1; q <= REC; q++) { const l = q === v.rec ? [] : null; let u = z(), m = 0, s = 0; for (let i = 0; i < N; i++) { if (l) l.push(u); m += u; s += u * u; u = R0 * u + sqrt(1 - R0 * R0) * z(); } all.push(std ? sqrt(max(0, s / N - (m / N) ** 2)) - 1 : m / N); if (l) own = l; }
    // the running value of the chosen record
    const run = []; let m = 0, s = 0; own.forEach((u, i) => { m += u; s += u * u; run.push(std ? sqrt(max(0, s / (i + 1) - (m / (i + 1)) ** 2)) - 1 : m / (i + 1)); });
    const av = all.reduce((a, b) => a + b) / REC, sd = sqrt(all.reduce((a, b) => a + (b - av) ** 2, 0) / REC), W = { N, dt, all, own, run, sd, av }; if (Object.keys(cache).length > 60) delete cache[Object.keys(cache)[0]]; return (cache[key] = W);
  }
  // the standard deviation of the result in units of the standard deviation of the record, for a long time
  const theory = v => (v.stat === 'Mean' ? sqrt(2 * v.ts / v.T) : sqrt(2 * v.ts / v.T) / 2);
  const BASE = { stat: 'Mean', T: 60, ts: 1, I: 15, rec: 1 };
  Play.add({
    id: 'how-long-to-average', name: 'How long to average', theory: { solve, theory },
    params: [{ name: 'stat', label: 'What you want to know', v: 'Mean', of: ['Mean', 'Standard deviation'] }, num('T', 'Averaging time, s', 60, 5, 600, 5), num('ts', 'Integral time scale, s', 1, 0.5, 20, 0.5), num('I', 'Turbulence intensity, percent', 15, 2, 40, 1), whole(num('rec', 'Record number', 1, 1, 240, 1))],
    play: {
      about: 'Measure a turbulent wind of 10 m/s again and again, and see how well each record knows the answer.', still: true, glide: ['T', 'ts', 'I'],
      carry: v => ({ ...v, rec: round(v.rec) }),
      runs: [{ name: 'Measure longer', path: () => [{ set: { T: 10 }, s: 0 }, { set: { T: 600 }, s: 9 }] }, { name: 'One record after the other', path: () => [{ set: { rec: 1 }, s: 0 }, { set: { rec: 40 }, s: 10 }] }],
      steps: [
        { name: 'Four times longer', ask: 'The averaging time rises from 60 to 240 s. What happens to the scatter of the means?', pick: ['One quarter', 'One half', 'No change'], right: 1, wrong: { 0: 'That would need sixteen times as long an average.', 2: 'The scatter is there because each record holds other eddies. A longer record holds more of them.' }, from: BASE, set: { ...BASE, T: 240 }, vs: true, then: 'It falls to one half, from 0.29 to 0.14 m/s. The error falls with the square root of the time. To halve it costs four times as much.' },
        { name: 'Larger eddies', ask: 'The same wind speed and intensity, but the eddies are four times as large. The averaging time stays at 60 s. The scatter?', pick: ['The same', 'Twice as large', 'Half as large'], right: 1, wrong: { 0: 'The wind looks the same in its mean and its intensity. But large eddies take longer to pass.', 2: 'There are fewer eddies in the record, not more.' }, from: BASE, set: { ...BASE, ts: 4 }, vs: true, then: 'About twice as large, 0.52 m/s. The record now holds only 7.5 independent values instead of 30. A faster sensor does not help.' },
        { name: 'Calmer air', ask: 'The turbulence intensity falls from 15% to 5%. How much shorter can the record be for the same scatter in m/s?', pick: ['3 times', '9 times'], right: 1, wrong: { 0: 'The error falls only with the root of the time. So the time counts with the square of the intensity.' }, from: BASE, set: { ...BASE, I: 5 }, vs: true, then: '9 times. The scatter is proportional to the intensity, and the time to its square. The scatter is now one third.' },
        { name: 'The second moment', ask: 'You want the standard deviation of the wind instead of its mean, both relative to their own value. Which needs a longer record?', pick: ['The mean', 'The standard deviation', 'Both the same'], right: 1, wrong: { 0: 'The mean has the smaller relative error, because the wind speed is large compared with its fluctuation.', 2: 'Both need independent values, but the standard deviation needs more of them.' }, from: BASE, set: { ...BASE, stat: 'Standard deviation' }, then: 'The standard deviation. After 60 s the theory gives 2.7% for the mean and 9% for the standard deviation. An intensity needs far more patience than a mean.' },
        { name: 'A slow flow', ask: 'The time scale is 20 s and the averaging time 60 s. Can you trust the standard deviation?', pick: ['Yes', 'No, it is too low', 'No, it is too high'], right: 1, wrong: { 0: 'The record is only three time scales long, so it holds one or two independent values.', 2: 'The slow part of the motion is missing, so something is lost and nothing added.' }, from: { ...BASE, stat: 'Standard deviation' }, set: { ...BASE, stat: 'Standard deviation', ts: 20 }, then: 'It is too low in most records. The slow eddies did not have time to show themselves, and the short record takes them for a part of the mean.' }
      ],
      lesson: [
        { say: 'Top: one record. The orange line below is its mean, taken from the start up to each moment. The gray band is one standard deviation of the theory.', set: BASE },
        { say: 'Right: the same measurement done 240 times. Each one gives another mean. The curve is the normal distribution with the width of the theory.', set: BASE },
        { say: 'Another record of the same flow. Its running mean goes another way.', set: { ...BASE, rec: 17 } },
        { say: 'Ten times longer. The histogram becomes narrow by the square root of ten.', from: BASE, set: { ...BASE, T: 600 }, vs: true },
        { say: 'Now drag the end of the averaging window. How long do you need until two of three records are within 1% of 10 m/s?', set: BASE }
      ]
    },
    make(f, v) {      // the axis of time is a little longer than the record, so that its end can be dragged both ways
      const W = solve(v), O = v.ref && solve(v.ref), std = v.stat !== 'Mean', s0 = U * v.I / 100, base = std ? s0 : U, th = theory(v) * s0, D = max(0.1, min(4, 3.2 * max(th, W.sd * s0))), lim = f.reach(0, D), tl = v.T, ta = f.reach(1, 1.15 * tl), P = f.axes({ x: 120, y: 90, w: 880, h: 250, xr: [0, ta], yr: [U - 3.2 * s0, U + 3.2 * s0], xt: range(5, i => ta * i / 4), yt: [U - 2 * s0, U, U + 2 * s0], dx: ta % 4 ? 1 : 0, dy: 1, xl: '', yl: '', grid: true });
      const step = max(1, floor(W.N / 700)), dt = W.dt; f.text(120, 40, `Record ${v.rec}: wind speed, m/s`, { at: 0, size: 28 }).text(1000, 392, 'time, s', { at: 1, size: 24 });
      f.line(W.own.filter((_, i) => i % step === 0).map((u, i) => P(min(tl, i * step * dt), U + s0 * max(-3.2, min(3.2, u)))), { c: BLUE, w: 2 }).line([P(0, U), P(tl, U)], { c: GRAY, w: 2, dash: 'dash' });
      // the running value and the band
      const Q = f.axes({ x: 120, y: 480, w: 880, h: 300, xr: [0, ta], yr: [base - lim, base + lim], xt: range(5, i => ta * i / 4), yt: [base - lim, base, base + lim], dx: ta % 4 ? 1 : 0, dy: 2, xl: '', yl: '', grid: true }), k = std ? 0.5 : 1, e = t => min(lim, k * s0 * sqrt(2 * v.ts / t)), ts = range(121, i => tl * max(0.004, (i / 120) ** 2));
      f.line([...ts.map(t => Q(t, base + e(t))), ...ts.slice().reverse().map(t => Q(t, base - e(t)))], { c: 'line', area: true }).line([Q(0, base), Q(tl, base)], { c: GRAY, w: 2, dash: 'dash' }).text(120, 436, std ? 'Standard deviation up to this time, m/s' : 'Mean up to this time, m/s', { at: 0, size: 28 });
      f.within(Q, W.run.filter((_, i) => i % step === 0 || i === W.N - 1).map((u, i, l) => [i === l.length - 1 ? tl : i * step * dt, base + s0 * u]), base - lim, base + lim, { c: ORANGE, w: 4 }, y => fx(y, 1));
      const end = Q(tl, base + max(-lim, min(lim, s0 * W.run[W.N - 1]))); f.dot(end, { c: ORANGE }); f.handles = [{ name: 'averaging time', x: end[0], y: end[1], to: x => ({ T: max(5, min(600, 5 * round((x - 120) / 880 * ta / 5))) }) }];
      // the histogram of all records
      const nb = 24, H = w => { const h = new Array(nb).fill(0); w.all.forEach(a => { const j = floor((a * (w === W ? s0 : U * v.ref.I / 100) + lim) / (2 * lim) * nb); if (j >= 0 && j < nb) h[j]++; }); return h; }, h = H(W), top = max(...h, REC * 2 * lim / nb / (th * sqrt(2 * PI))) * 1.08, G = (c, y) => [1130 + 380 * c / top, 780 - (y + lim) / (2 * lim) * 300];
      f.text(1130, 436, `The result of ${REC} records`, { at: 0, size: 28 }).line([[1130, 780], [1130, 470]], { w: 3 }).line([[1130, G(0, 0)[1]], [1530, G(0, 0)[1]]], { c: GRAY, w: 2, dash: 'dash' });
      h.forEach((c, j) => { if (c) { const y = -lim + 2 * lim * j / nb, z = y + 2 * lim / nb; f.line([G(0, y), G(c, y), G(c, z), G(0, z)], { c: ORANGE, w: 2 }); } }); if (O && (v.ref.stat === v.stat)) { const g = H(O); f.line(g.flatMap((c, j) => { const y = -lim + 2 * lim * j / nb, z = y + 2 * lim / nb; return [G(c, y), G(c, z)]; }), OLD); }
      f.line(range(81, i => { const y = -lim + 2 * lim * i / 80; return G(REC * 2 * lim / nb / th / sqrt(2 * PI) * exp(-y * y / 2 / th / th), y); }), { c: K, w: 3, dash: 'dash' });
      const near = W.all.filter(a => abs(a * s0) <= 0.01 * base).length / REC, x = 1130; f.text(x, 40, 'Independent values, T/(2 time scales)', { at: 0, size: 24 }).text(1530, 84, fx(v.T / 2 / v.ts, 1), { at: 1, size: 34 }).text(x, 140, 'Scatter of the records', { at: 0, size: 24 }).text(1530, 184, `${fx(W.sd * s0, 2)} m/s`, { at: 1, size: 34, c: ORANGE }).text(x, 240, 'Theory for long records', { at: 0, size: 24 }).text(1530, 284, `${fx(th, 2)} m/s`, { at: 1, size: 34, c: GRAY }).text(x, 340, 'Records within 1% of the truth', { at: 0, size: 24 }).text(1530, 384, `${fx(100 * near, 0)}%`, { at: 1, size: 34, c: near > 0.9 ? BLUE : K }).fact('Independent values, T/(2 time scales)', fx(v.T / 2 / v.ts, 1)).fact('Scatter of the records', `${fx(W.sd * s0, 2)} m/s`).fact('Theory for long records', `${fx(th, 2)} m/s`).fact('Records within 1% of the truth', `${fx(100 * near, 0)}%`);
      f.tip = (a, b) => {
        if (a > 120 && a < 1000 && b > 470 && b < 790) { const t = max(dt, min(tl, (a - 120) / 880 * ta)); return { title: `After ${fx(t, 0)} s`, tex: std ? tx`\sigma_{\sigma}=\sigma_u\sqrt{\frac{T_i}{2T}}=${n(k * s0 * sqrt(2 * v.ts / t), 2)}` : tx`\sigma_{mean}=\sigma_u\sqrt{\frac{2T_i}{T}}=${n(s0 * sqrt(2 * v.ts / t), 2)}`, say: 'In m/s. Two of three records lie inside the band.', at: Q(t, base + e(t)) }; }
        if (a > 1120 && b > 470 && b < 790) return { title: 'The histogram', tex: tx`${n(th, 2)}\ \rightarrow\ ${n(W.sd * s0, 2)}`, say: `Width in m/s: theory, then the ${REC} records.`, at: G(0.6 * top, 0) };
        if (a > 120 && a < 1000 && b < 350 && b > 90) return { title: 'The record', tex: tx`\rho=e^{-\tau/T_i},\ T_i=${n(v.ts, 1)}`, say: 'Two values lose their likeness after a few integral time scales, in s.', at: P(tl / 2, U) }; return null;
      };
      f.save('record', 'Record and running value', ['t_s', 'velocity_m_s', 'running_value_m_s'], () => W.own.map((u, i) => [i * dt, U + s0 * u, base + s0 * W.run[i]]), 'running value = the mean, or the rms value, from the beginning up to this time. An artificial record');
      terms(f, 'normal distribution, correlation exp(−t/time scale), at least two values per time scale. Mean 10 m/s.');
      return `${std ? 'The standard deviation' : 'The mean'} from ${fx(v.T, 0)} s scatters by ${fx(W.sd * s0, 2)} m/s.${v.T < 10 * v.ts ? ' The record is shorter than ten time scales, too short for the formula.' : ''}`;
    }
  });
})();
