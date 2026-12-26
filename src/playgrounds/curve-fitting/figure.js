(function () {
  const { K, BLUE, RED, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n, wrap } = Play.kit, { sqrt, max, min, abs, log10, round } = Math;
  /* ---------- polynomials through the measured lift and drag of the NACA 0012 ---------- */
  /* x is mapped to z in -1..1 over the points used, and the columns are powers of z. The penalty leaves out the constant. The error of
     "leave one out" comes from the leverages. Drag in counts, 1 count = 0.0001. */
  const T = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12], cache = {};
  const data = v => LADSON.map((q, i) => ({ x: v.what === 'Lift' ? q[0] : q[1], y: (v.what === 'Lift' ? q[1] : 1e4 * q[2]) + (i === v.i ? v.dy * (v.what === 'Lift' ? 0.01 : 1) : 0), on: q[0] <= v.a + 1e-9 })).slice(0, 15);
  function fit(v, d = v.d) {
    const key = [v.what, d, v.a, v.lam, v.dy, v.i].join('|'); if (cache[key]) return cache[key];
    const D = data(v).filter(q => q.on), m = D.length, p = d + 1; if (m < p) return null; const xs = D.map(q => q.x), a = (max(...xs) + min(...xs)) / 2, b = (max(...xs) - min(...xs)) / 2, row = x => range(p, k => ((x - a) / b) ** k), lam = v.lam <= -6 ? 0 : 10 ** v.lam;
    const A = xs.map(row), more = lam ? range(d, k => range(p, j => (j === k + 1 ? sqrt(lam) : 0))) : [], R = NU.lsq([...A, ...more], [...D.map(q => q.y), ...more.map(() => 0)]), at = x => NU.dot(row(x), R.x), r = D.map(q => q.y - at(q.x)), ss = NU.dot(r, r), lev = A.map(q => NU.dot(q, NU.mv(R.C, q))), free = m - lev.reduce((s, q) => s + q, 0);
    const s = free > 1e-6 && m > p ? sqrt(ss / free) : 0, o = { D, m, p, c: R.x, at, r, lev, rms: sqrt(ss / m), s, a, b, loo: m > p ? sqrt(r.reduce((q, e, i) => q + (e / (1 - lev[i])) ** 2, 0) / m) : Infinity, se: x => s * sqrt(NU.dot(row(x), NU.mv(R.C, row(x)))), t: T[max(1, min(16, round(free)))] };
    if (Object.keys(cache).length > 400) Object.keys(cache).slice(0, 200).forEach(k => delete cache[k]); return (cache[key] = o);
  }
  const BASE = { what: 'Drag', d: 2, a: 12.5, lam: -6, i: 7, dy: 0 };
  Play.add({
    id: 'curve-fitting', name: 'Curve fitting', theory: { fit, data },
    params: [{ name: 'what', label: 'Quantity', v: 'Drag', of: ['Drag', 'Lift'] }, whole(num('d', 'Degree of the polynomial', 2, 0, 9, 1)), num('a', 'Largest α used, degrees', 12.5, 6.5, 15.5, 1), num('lam', 'Penalty λ, power of ten (−6 = none)', -6, -6, 2, 0.1), num('dy', 'Shift of the marked point (counts, or 0.01 in lift)', 0, -30, 30, 1), whole(num('i', 'Number of the marked point', 7, 0, 14, 1))],
    play: {
      about: 'Fit a polynomial to measured lift or drag. Change its degree, leave out points, move one of them, and compare the two errors.', still: true, glide: ['dy', 'lam'],
      carry: v => ({ ...v, d: round(v.d), i: round(v.i) }),
      runs: [{ name: 'Raise the degree', path: v => [{ set: { d: 0 }, s: 0 }, { set: { d: 9 }, s: 9 }, { set: { d: v.d }, s: 0.5 }] }, { name: 'Move one point', path: () => [{ set: { dy: -30 }, s: 2 }, { set: { dy: 30 }, s: 4 }, { set: { dy: 0 }, s: 2 }] }],
      steps: [
        { name: 'More terms', ask: 'A parabola fits the drag of ten points with an error of 3.2 counts. We go to degree 7. What happens to the error at these points?', pick: ['It grows', 'It falls', 'It stays'], right: 1, from: BASE, set: { ...BASE, d: 7 }, vs: true, then: 'It falls to 1.5 counts. Every added term can only reduce it. But the leave-one-out error jumps from 4.2 to 103 counts.' },
        { name: 'Outside the data', ask: 'The parabola was fitted up to α = 12°. The next points, up to 15.3°, were left out. Where do they lie?', pick: ['On the curve', 'Above it', 'Below it'], right: 1, from: BASE, set: { ...BASE, a: 12.5 }, then: 'Above it. Near stall the drag grows faster than the parabola: 179 counts at cl = 1.53, where the curve gives 152. The band is narrow and still wrong, because it assumes that the model is right.' },
        { name: 'One bad point', ask: 'We move one point at cl = 1.08 up by 30 counts and fit the parabola again. How far does the curve move at this point?', pick: ['Not at all', 'About 6 counts', 'All 30 counts'], right: 1, from: BASE, set: { ...BASE, dy: 30 }, vs: true, then: 'By 6.2 counts, a share of 0.21. This share is the leverage of the point. The points at the ends have more, up to 0.65.' },
        { name: 'The price of size', ask: 'Degree 7 again, now with a small penalty on the coefficients, λ = 0.004. What does the leave-one-out error do?', pick: ['Stays at 103', 'Falls to about 3', 'Doubles'], right: 1, from: { ...BASE, d: 7 }, set: { ...BASE, d: 7, lam: -2.4 }, vs: true, then: 'It falls to 3.1 counts, less than that of the parabola. The error at the points hardly grows, from 1.5 to 1.7 counts.' },
        { name: 'A straight lift curve', ask: 'Now the lift. A straight line is fitted up to 8°, then up to 15°. What happens to its slope?', pick: ['It falls', 'It stays', 'It grows'], right: 0, from: { ...BASE, what: 'Lift', d: 1, a: 8.5 }, set: { ...BASE, what: 'Lift', d: 1, a: 15.5 }, vs: true, then: 'It falls, from 0.109 to 0.104 per degree, because the lift curve bends before stall. The leave-one-out error grows more than tenfold. A line needs a range in which the flow is attached.' }
      ],
      lesson: [
        { say: 'The dots are measured drag coefficients in counts. The orange curve is the parabola with the smallest sum of squared residuals, the red lines.', set: BASE },
        { say: 'Degree 1: a line. The residuals show a pattern, positive at both ends and negative between. A pattern means that the model misses something.', set: { ...BASE, d: 1 } },
        { say: 'Degree 7: eight coefficients for ten points. The curve follows the scatter and swings between the points. This is overfitting.', set: { ...BASE, d: 7 } },
        { say: 'The plot on the right compares the errors. Blue: at the points used. Red: each point predicted without its own help. Trust the degree with the smallest red value.', set: BASE },
        { say: 'Move one point up. All residuals change, and the curve gives way by the leverage of this point times the shift. Drag the round handle.', from: BASE, set: { ...BASE, dy: 25 }, vs: true },
        { say: 'With all points up to 15.3° a parabola is no longer enough. The best degree is higher, but a polynomial does not know why the drag rises.', set: { ...BASE, a: 15.5, d: 4 } }
      ]
    },
    make(f, v) {
      const lift = v.what === 'Lift', F = fit(v) || Play.kit.beyond('There are more coefficients than points. Lower the degree or use more points.'), G = v.ref && v.ref.what === v.what && fit(v.ref), D = data(v), unit = lift ? '' : ' counts', dg = lift ? 4 : 1;
      const Q = f.axes({ x: 110, y: 90, w: 830, h: 650, xr: lift ? [-5, 16] : [-0.6, 1.7], yr: lift ? [-0.6, 1.8] : [60, 200], xt: lift ? [-5, 0, 5, 10, 15] : [-0.5, 0, 0.5, 1, 1.5], yt: lift ? [-0.5, 0, 0.5, 1, 1.5] : [60, 80, 100, 120, 140, 160, 180, 200], dx: lift ? 0 : 1, dy: lift ? 1 : 0, xl: '', yl: '', grid: true }), lim = lift ? [-0.6, 1.8] : [60, 200], X = range(231, i => (lift ? -5 + 21 * i / 230 : -0.6 + 2.3 * i / 230));
      f.text(126, 40, lift ? 'Lift coefficient c_l' : 'Drag c_d, counts', { at: 0, size: 28 }).text(940, 806, lift ? 'α, degrees' : 'lift coefficient c_l', { at: 1, size: 26 });
      const cl = y => max(lim[0], min(lim[1], y)), draw = (g, o) => { let l = []; const go = () => { f.line(l, o); l = []; }; X.forEach(x => { const y = g(x); if (y >= lim[0] && y <= lim[1]) l.push(Q(x, y)); else go(); }); go(); };
      if (F.s) f.line([...X.map(x => Q(x, cl(F.at(x) + F.t * F.se(x)))), ...X.slice().reverse().map(x => Q(x, cl(F.at(x) - F.t * F.se(x))))], { c: 'laminar', w: 0.1, area: true });
      if (G) draw(G.at, OLD); F.D.forEach(q => f.line([Q(q.x, cl(q.y)), Q(q.x, cl(F.at(q.x)))], { c: RED, w: 4 })); draw(F.at, { c: ORANGE, w: 5 });
      D.forEach((q, i) => { if (q.y < lim[0] || q.y > lim[1]) return; if (q.on) f.dot(Q(q.x, q.y), { c: K }); else f.arc(Q(q.x, q.y), 9, 0, 6.2832, { c: GRAY, w: 3 }); });
      const k = D[v.i], h = Q(k.x, cl(k.y)); f.handles = [{ name: 'dy', x: h[0], y: h[1], to: (x, y) => { const z = lim[0] + (740 - y) / 650 * (lim[1] - lim[0]), q = data({ ...v, dy: 0 })[v.i].y; return max(-30, min(30, round((z - q) / (lift ? 0.01 : 1)))); } }];
      // both errors against the degree
      const lo = lift ? -4 : -1, hi = lift ? 0 : 3, lg = y => max(lo, min(hi, log10(max(y, 1e-9)))), E = f.axes({ x: 1130, y: 90, w: 400, h: 280, xr: [-0.3, 9.4], yr: [lo, hi], xt: range(10, i => i), yt: [], dx: 0, xl: '', yl: '' }), sup = { '-4': '0.0001', '-3': '0.001', '-2': '0.01', '-1': '0.1', 0: '1', 1: '10', 2: '100', 3: '1000' };
      range(hi - lo + 1, i => lo + i).forEach(y => { const q = E(-0.3, y); f.line([q, [q[0] - 9, q[1]]], { w: 3 }).text(q[0] - 14, q[1], sup[y], { at: 1, size: 22 }); }); f.text(1146, 40, `Error${lift ? '' : ', counts'}`, { at: 0, size: 26 }).text(1330, 40, 'at the points', { at: 0, size: 22, c: BLUE }).text(1590, 40, 'leave one out', { at: 1, size: 22, c: RED }).text(1540, 438, 'degree', { at: 1, size: 24 });
      const all = range(min(10, F.m - 1), d => fit(v, d)); f.line(all.map((q, d) => E(d, lg(q.rms))), { c: BLUE, w: 4 }).line(all.map((q, d) => E(d, lg(q.loo))), { c: RED, w: 4, dash: 'dash' }); all.forEach((q, d) => { f.dot(E(d, lg(q.rms)), { c: BLUE, w: d === v.d ? 14 : 5 }).dot(E(d, lg(q.loo)), { c: RED, w: d === v.d ? 14 : 5 }); });
      const best = all.reduce((b, q, d) => (q.loo < all[b].loo ? d : b), 0), slope = F => (F.p > 1 ? F.c[1] / F.b : 0), facts = F => [['Points and coefficients', `${F.m} and ${F.p}`], ['Error at the points', fx(F.rms, dg) + unit, BLUE], ['Leave-one-out error', F.loo < 1e4 ? fx(F.loo, dg) + unit : 'none', RED], ['Standard deviation s', F.s ? fx(F.s, dg) + unit : '–'], [lift ? 'Slope at the middle, per degree' : 'Drag at c_l = 1', lift ? fx(slope(F), 4) : fx(F.at(1), 1), ORANGE], ['Leverage of the marked point', k.on ? fx(F.lev[F.D.findIndex(q => q.x === k.x)], 2) : '–'], ['Largest coefficient', fx(max(...F.c.slice(1).map(abs), 0), lift ? 3 : 0)]];
      rows(f, 1070, 530, facts(F), v, G && facts(G)); f.text(1070, 834, `Smallest leave-one-out error: degree ${best}`, { at: 0, size: 24, c: RED });
      const errs = d => ({ title: `Errors of degree ${d}`, tex: tx`e=\sqrt{\frac1m\sum r_i^2}=${n(all[d].rms, dg)}\\ e_{\text{LOO}}=\sqrt{\frac1m\sum\left(\frac{r_i}{1-h_i}\right)^2}=${all[d].loo < 1e4 ? n(all[d].loo, dg) : tx`\infty`}`, say: 'The first can only fall with the degree. The second tests each point with a curve that has not seen it.', at: E(d, lg(all[d].loo)) });
      f.tip = (x, y) => {
        if (x > 1090 && y > 70 && y < 420) return errs(max(0, min(all.length - 1, round((x - 1130) / 400 * 9.7 - 0.3)))); if (x > 1050 && y > 510 && y < 850) return { title: 'Uncertainty', tex: tx`s^2=\frac{\sum r_i^2}{m-p}=\left(${n(F.s, lift ? 5 : 2)}\right)^2\\ \text{cov}(\boldsymbol{c})=s^2(\mathbf{A^T A})^{-1}`, say: v.lam > -6 ? 'With a penalty, p is replaced by the sum of the leverages, the effective number of coefficients.' : 'The residuals give the scatter of the measurements, and the matrix turns it into the uncertainty of the coefficients.' };
        if (x < 100 || x > 950 || y > 760 || y < 80) return null; const i = F.D.map((q, i) => [Math.hypot(Q(q.x, q.y)[0] - x, Q(q.x, q.y)[1] - y), i]).sort((a, b) => a[0] - b[0])[0]; if (i[0] < 26) { const q = F.D[i[1]], r = F.r[i[1]], l = F.lev[i[1]]; return { title: 'A measured point', tex: tx`r_i=y_i-\hat{y}(x_i)=${n(q.y, dg)}-${n(F.at(q.x), dg)}=${n(r, dg)}\\ h_i=${n(l, 2)},\qquad \frac{r_i}{1-h_i}=${n(r / (1 - l), dg)}`, say: 'h is the leverage, the share of a shift of this point that the curve follows. The last value is the error of a curve fitted without the point.', at: Q(q.x, q.y) }; }
        const z = X[max(0, min(230, round((x - 110) / 830 * 230)))]; return { title: 'The fitted curve', tex: tx`\hat{y}=\sum_{j=0}^{${v.d}}c_jz^j=${n(F.at(z), dg)}\\ z=\frac{x-${n(F.a, 2)}}{${n(F.b, 2)}},\qquad s_{\hat{y}}=${n(F.se(z), dg)}`, say: `At x = ${fx(z, 2)}. The blue band is ± ${fx(F.t, 2)} standard errors, 95% confidence if the model is right.`, at: Q(z, cl(F.at(z))) };
      };
      terms(f, `independent errors of equal size. ${v.lam > -6 ? 'Penalty on all coefficients but the constant. ' : ''}Data: Ladson, NASA TM 4074, NACA 0012, Re = 6 million.`);
      return `Degree ${v.d} from ${F.m} points: error ${fx(F.rms, dg)}${unit} at the points and ${F.loo < 1e4 ? fx(F.loo, dg) + unit : 'no value'} when each point is left out.`;
    }
  });
})();
