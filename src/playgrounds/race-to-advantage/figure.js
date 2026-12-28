(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, rows, OLD, tx } = Play.kit, { max, min, round, log10, floor, log2 } = Math;
  /* ---------- race to advantage ---------- */
  /* Ordinary computer: N evaluations of 33 ns, shared by the cores. Quantum computer: runs x (calls x time per call + loading of N values at 1 microsecond each). */
  const SPEED = { quadratic: 2, cubic: 3, quartic: 4, exponential: 0 }, ANSWER = { 'yes or no': () => 0, 'one number to 1%': () => 4, 'the whole field to 1%': x => x + log10(2500) }, TC = -log10(3e7), LOAD = -6, plus = (a, b) => max(a, b) + log10(1 + 10 ** -Math.abs(a - b));
  const cl = (v, x) => x + TC - v.cores, qu = (v, x) => { const calls = SPEED[v.speed] ? x / SPEED[v.speed] : log10(max(1, x * log2(10))), one = calls + v.tq; return ANSWER[v.answer](x) + (v.load === 'every value' ? plus(one, x + LOAD) : one); };
  const state = v => { let x = 0; while (x < 60 && cl(v, x) < qu(v, x)) x += 0.1; if (x > 0 && x < 60) { let a = x - 0.1; for (let i = 0; i < 40; i++) { const m = (a + x) / 2; if (cl(v, m) < qu(v, m)) a = m; else x = m; } } return x >= 59.9 ? { x: Infinity, t: Infinity } : { x, t: cl(v, x) }; };
  const up = q => String(q).split('').map(c => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join(''), pow = q => (q === Infinity ? 'never' : '10' + up(round(q))), span = q => { if (q === Infinity) return 'never'; const t = 10 ** q; return t < 1e-6 ? `${fx(t * 1e9, 0)} ns` : t < 1e-3 ? `${fx(t * 1e6, 0)} µs` : t < 1 ? `${fx(t * 1e3, 0)} ms` : t < 100 ? `${fx(t, 0)} s` : t < 7200 ? `${fx(t / 60, 0)} min` : t < 172800 ? `${fx(t / 3600, 1)} h` : t < 6.3e7 ? `${fx(t / 86400, 0)} days` : t < 3e11 ? `${fx(t / 3.156e7, 0)} years` : `10${up(round(q - 7.5))} years`; };
  const BASE = { speed: 'quadratic', tq: -2, cores: 0, answer: 'yes or no', load: 'nothing' };
  Play.add({
    id: 'race-to-advantage', name: 'Race to advantage', theory: { state },
    params: [{ name: 'speed', label: 'Speedup', v: 'quadratic', of: Object.keys(SPEED) }, num('tq', 'Time per quantum call, power of 10', -2, -6, 0, 0.5), num('cores', 'Ordinary cores, power of 10', 0, 0, 6, 1), { name: 'answer', label: 'Answer', v: 'yes or no', of: Object.keys(ANSWER) }, { name: 'load', label: 'Data to load', v: 'nothing', of: ['nothing', 'every value'] }],
    play: {
      about: 'The quantum computer needs fewer calls, but each call takes much longer. Where do the lines cross?', still: true, glide: ['tq'], carry: v => ({ ...v, cores: round(v.cores) }),
      runs: [{ name: 'Make the calls faster', path: () => [{ set: { tq: 0 }, s: 0 }, { set: { tq: -6 }, s: 6 }] }],
      steps: [
        { name: 'A better method', ask: 'Quadratic speedup, 10 ms per call, against one core. When does the quantum computer begin to win?', pick: ['At once', 'After about an hour', 'After a year'], right: 1, wrong: { 0: 'The method needs fewer steps, but each of them takes far longer.', 2: 'That would need slower calls or a faster ordinary computer.' }, from: { ...BASE, tq: -6 }, set: BASE, vs: true, then: 'After 50 minutes. All smaller problems are solved faster by the ordinary computer.' },
        { name: 'A thousand cores', ask: 'Now the ordinary computer has 1000 cores. When is the break-even?', pick: ['Still after an hour', 'After about a month'], right: 1, wrong: { 0: 'The quantum computer is as fast as before. But its opponent is now a thousand times faster.' }, from: BASE, set: { ...BASE, cores: 3 }, vs: true, then: 'After 35 days. For a quadratic speedup the time grows in proportion to the number of cores.' },
        { name: 'A number to read', ask: 'The answer is one number with 1% error. That takes 10,000 runs. What happens to the break-even against one core?', pick: ['10,000 times later', '10⁸ times later'], right: 1, wrong: { 0: 'Each run costs its time once. But the problem must also be larger before the speedup makes up for it.' }, from: BASE, set: { ...BASE, answer: 'one number to 1%' }, vs: true, then: '10⁸ times later: about 10,000 years. The factor enters squared. In terms of evaluations it is even 10¹⁶.' },
        { name: 'An exponential speedup', ask: 'An exponential speedup, but all values have to be loaded, at 1 µs each. Who wins against one core for large problems?', pick: ['The quantum computer', 'The ordinary computer'], right: 1, wrong: { 0: 'The speedup counts only after the loading, and loading takes longer than the whole work of the ordinary computer.' }, from: { ...BASE, speed: 'exponential' }, set: { ...BASE, speed: 'exponential', load: 'every value' }, vs: true, then: 'The ordinary computer, always. It needs 33 ns per value, and loading alone needs 1 µs per value.' }
      ],
      lesson: [
        { say: 'Black: the ordinary computer. Ten times the work takes ten times as long.', set: { ...BASE, cores: 0 } },
        { say: 'Orange: the quantum computer. It starts far above, but its line is flatter.', set: BASE },
        { say: 'A cubic speedup makes it flatter still. The crossing moves to seconds.', set: { ...BASE, speed: 'cubic' } },
        { say: 'Reading the whole field makes the line steeper than the black one. They never cross.', set: { ...BASE, speed: 'cubic', answer: 'the whole field to 1%' } },
        { say: 'Exponential, no data, a yes or no: the dream case. Few flow problems look like this.', set: { ...BASE, speed: 'exponential' } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), lo = -9, hi = 18, P = f.axes({ x: 170, y: 90, w: 800, h: 600, xr: [0, 24], yr: [lo, hi], xt: [], yt: [], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: lo }), clip = F => { const o = []; for (let i = 0; i <= 480; i++) { const x = i / 20, y = F(x); if (y >= lo && y <= hi) o.push(P(x, y)); } return o; };
      f.text(190, 50, 'Time, against the size N of the problem', { at: 0, size: 26 }); [[-6, '1 µs'], [0, '1 s'], [log10(86400), '1 day'], [7.5, '1 year'], [10.5, '1000 years'], [17.64, 'age of the universe']].forEach(([y, t], i) => { f.line([P(0, y), P(24, y)], { c: GRAY, w: 1.5 }); f.text(i === 5 ? P(0, y)[0] + 14 : 160, P(0, y)[1] + (i === 5 ? 32 : 8), t, { at: i === 5 ? 0 : 1, size: 24 }); });
      [0, 6, 12, 18, 24].forEach(x => { if (x) f.line([P(x, lo), P(x, hi)], { c: GRAY, w: 1 }); f.text(P(x, lo)[0], 726, '10' + up(x), { size: 24 }); });
      const draw = (F, o) => { const l = clip(F); if (l.length > 1) f.line(l, o); }; if (Q) { draw(x => cl(G, x), OLD); draw(x => qu(G, x), OLD); } draw(x => cl(v, x), { c: K, w: 5 }); draw(x => qu(v, x), { c: ORANGE, w: 6 }); if (q.x <= 24 && q.t <= hi) f.dot(P(q.x, q.t), { c: ORANGE, w: 18 });
      f.line([[1060, 122], [1110, 122]], { c: K, w: 5 }); f.text(1126, 130, 'ordinary computer', { at: 0, size: 26 }); f.line([[1060, 172], [1110, 172]], { c: ORANGE, w: 6 }); f.text(1126, 180, 'quantum computer', { at: 0, size: 26, c: ORANGE });
      const list = (V, s) => [['Break-even after', span(s.t), ORANGE], ['Size at break-even', pow(s.x), K], ['Runs for the answer', V.answer === 'yes or no' ? '1' : V.answer === 'one number to 1%' ? '10⁴' : '2500 N', K], ['One quantum call', span(V.tq), K]]; rows(f, 1060, 300, list(v, q), v, Q && list(G, Q));
      f.tip = (x, y) => { if (x < 170 || x > 970 || y < 80 || y > 700) return null; const s = (x - 170) / 800 * 24, a = cl(v, s), b = qu(v, s), on = Math.abs(P(s, a)[1] - y) < Math.abs(P(s, b)[1] - y), t = on ? a : b; return { title: `N = 10^${fx(s, 1)}`, tex: on ? tx`t=\frac{N\,t_c}{\text{cores}}` : SPEED[v.speed] ? tx`t=R\left(N^{1/${String(SPEED[v.speed])}}\,t_q+t_{\text{load}}\right)` : tx`t=R\left(\log_2N\;t_q+t_{\text{load}}\right)`, say: `${on ? 'Ordinary' : 'Quantum'} computer: ${span(t)}.`, at: P(s, max(lo, min(hi, t))) }; };
      terms(f, 'Ordinary computer: 33 ns per evaluation and core, perfectly parallel. Loading: 1 µs per value. No errors, one quantum computer.');
      return q.x === Infinity ? 'With these values the quantum computer never catches up.' : `The quantum computer wins for problems that take the ordinary one longer than ${span(q.t)}.`;
    }
  });
})();
