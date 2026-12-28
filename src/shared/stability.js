/* ---------- linear stability of a boundary layer: the Orr-Sommerfeld equation for Falkner-Skan profiles ---------- */
/* Needs boundary.js. Lengths in displacement thicknesses, speeds in ue, R = ue δ* / ν. A wave is φ(y) exp(i(αx - ωt)) with c = ω/α.
   Method of compound matrices: the six 2 x 2 minors of the two solutions that decay in the free stream are integrated to the wall,
   where φ = φ' = 0 asks for the first minor to vanish. Complex numbers are pairs [re, im]. */
if (typeof module !== 'undefined' && module.exports) globalThis.BL = require('./boundary.js');
const TS = (() => {
  const { sqrt, hypot, abs, log } = Math, memo = {};
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], plus = (a, b) => [a[0] + b[0], a[1] + b[1]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const root = z => { const r = hypot(...z), a = sqrt((r + z[0]) / 2), b = sqrt((r - z[0]) / 2); return [a, z[1] < 0 ? -b : b]; };
  /* U and U'' of the similar solution from the edge to the wall. The steps of its table are divided by FINE (cubic Hermite), because
     the wave has a layer of the thickness 1/sqrt(αR) at the wall. Beyond the edge the table has only rounding errors. */
  const fine = m => (m > 0.2 ? 8 : 4);
  function base(m) {
    if (memo[m]) return memo[m]; const FINE = fine(m), q = BL.similar(m), y = q.y, d = q.ds, g = y[1][0], U = [], W = [], third = ([, f, u, w]) => -(m + 1) / 2 * f * w - m * (1 - u * u), her = (a, b, da, db, t) => (1 + 2 * t) * (1 - t) ** 2 * a + t * (1 - t) ** 2 * g * da + t * t * (3 - 2 * t) * b + t * t * (t - 1) * g * db;
    let k = y.findIndex(v => 1 - v[2] < 1e-7 || (v[0] > 1 && v[3] <= 0)); if (k < 0) k = y.length - 1; const end = Math.ceil(Math.min(k + 20, y.length - 1) / 2) * 2;
    for (let i = end * FINE; i >= 0; i--) { const a = Math.min(end - 1, Math.floor(i / FINE)), t = i / FINE - a, p = y[a], r = y[a + 1]; if (a >= k || !r) { U.push(1); W.push(0); continue; } const v = [0, her(p[1], r[1], p[2], r[2], t), her(p[2], r[2], p[3], r[3], t), her(p[3], r[3], third(p), third(r), t)]; U.push(Math.min(1, v[2])); W.push(third(v) * d * d); }
    return (memo[m] = { U, W, h: g / FINE / d, ds: d, H: q.H });
  }
  /* first minor at the wall for complex α and ω */
  function wall(m, R, al, om) {
    const { U, W, h } = base(m), n = (U.length - 1) >> 1, a2 = mul(al, al), a4 = mul(a2, a2), iaR = [-al[1] * R, al[0] * R], iwR = [-om[1] * R, om[0] * R], [AR, AI, BR, BI] = [0, 0, 0, 0].map(() => new Float64Array(U.length));
    for (let j = 0; j < U.length; j++) { const q0 = iaR[0] * U[j] - iwR[0], q1 = iaR[1] * U[j] - iwR[1]; AR[j] = 2 * a2[0] + q0; AI[j] = 2 * a2[1] + q1; BR[j] = a4[0] + (a2[0] * q0 - a2[1] * q1) + iaR[0] * W[j]; BI[j] = a4[1] + (a2[0] * q1 + a2[1] * q0) + iaR[1] * W[j]; }
    const g = root(sub(plus(a2, iaR), iwR)), s = [-al[0] - g[0], -al[1] - g[1]], [s0, s1] = s, p = mul(al, g), ps = mul(p, s), s2 = sub(mul(s, s), p), p2 = mul(p, p);
    const y = Float64Array.from([1, 0, ...s, ...s2, ...p, ...ps, ...p2]), [k, l, q, t, z] = [0, 0, 0, 0, 0].map(() => new Float64Array(12)), H = 2 * h;
    const d = (y, j, o) => {
      const ar = AR[j], ai = AI[j], br = BR[j], bi = BI[j]; o[0] = y[2]; o[1] = y[3]; o[2] = y[4] + y[6]; o[3] = y[5] + y[7]; o[4] = y[8] + ar * y[2] - ai * y[3]; o[5] = y[9] + ar * y[3] + ai * y[2]; o[6] = y[8]; o[7] = y[9];
      o[8] = y[10] + ar * y[6] - ai * y[7] + br * y[0] - bi * y[1]; o[9] = y[11] + ar * y[7] + ai * y[6] + br * y[1] + bi * y[0]; o[10] = br * y[2] - bi * y[3]; o[11] = br * y[3] + bi * y[2];
      for (let k = 0; k < 12; k += 2) { const a = y[k], b = y[k + 1]; o[k] = -(o[k] - s0 * a + s1 * b); o[k + 1] = -(o[k + 1] - s0 * b - s1 * a); }
    }, go = (k, c) => { for (let i = 0; i < 12; i++) z[i] = y[i] + c * k[i]; return z; };
    for (let i = 0; i < n; i++) { d(y, 2 * i, k); d(go(k, H / 2), 2 * i + 1, l); d(go(l, H / 2), 2 * i + 1, q); d(go(q, H), 2 * i + 2, t); for (let j = 0; j < 12; j++) y[j] += H / 6 * (k[j] + 2 * l[j] + 2 * q[j] + t[j]); }
    return [y[0], y[1]];
  }
  /* zero of a complex function by the secant rule */
  function zero(F, z0, z1) { let a = z0, b = z1, fa = F(a), fb = F(b); for (let i = 0; i < 40; i++) { const d = mul(fb, div(sub(b, a), sub(fb, fa))), c = sub(b, d); if (!isFinite(c[0])) return null; a = b; fa = fb; b = c; if (hypot(...d) < 1e-9) return b; fb = F(b); } return null; }
  /* spatial waves: complex α for a real ω; temporal: complex c for a real α. guess is the first value */
  const spatial = (m, R, om, guess) => zero(a => wall(m, R, a, [om, 0]), guess, [guess[0] * 1.002, guess[1] + 1e-4]);
  const temporal = (m, R, al, guess) => zero(c => wall(m, R, [al, 0], [al * c[0], al * c[1]]), guess, [guess[0] * 1.002, guess[1] + 1e-4]);
  /* neutral wave: real α and real c for a given R, by Newton's method */
  function neutral(m, R, al, c) { for (let i = 0; i < 30; i++) { const F = (a, c) => wall(m, R, [a, 0], [a * c, 0]), f = F(al, c), e = 1e-5, p = F(al + e, c), q = F(al, c + e), a = (p[0] - f[0]) / e, b = (q[0] - f[0]) / e, g = (p[1] - f[1]) / e, k = (q[1] - f[1]) / e, D = a * k - b * g, x = (f[0] * k - b * f[1]) / D, y = (a * f[1] - g * f[0]) / D; al -= x; c -= y; if (!(abs(x) + abs(y) < 1)) return null; if (abs(x) + abs(y) < 1e-8) return { al, c, om: al * c }; } return null; }
  /* the critical wave: the largest c_i over α is zero at R = Rc. guess = { R, al, c } of a neighboring profile */
  const crit = {}, G0 = { R: 520, al: 0.302, c: 0.396 };
  function critical(m, guess = G0) {
    if (crit[m]) return crit[m]; let c = [guess.c, 0], al = guess.al;
    // c_i has its maximum over α where the parabola through three values has it
    const top = R => { for (let i = 0; i < 25; i++) { const d = 0.02 * al, v = [-d, 0, d].map(e => temporal(m, R, al + e, c)); if (v.some(q => !q || abs(q[0] - c[0]) > 0.15)) return null; const [p, q, r] = v.map(z => z[1]), s = Math.max(-0.1 * al, Math.min(0.1 * al, 0.5 * d * (p - r) / (p - 2 * q + r))); al += s; c = v[1]; if (abs(s) < 1e-4) break; } c = temporal(m, R, al, c); return c && c[1]; };
    const F = r => top(Math.exp(r)); let a = log(guess.R), b = a + 0.01, fa = F(a), fb = F(b); for (let i = 0; i < 20 && fa != null && fb != null; i++) { const d = Math.max(-0.2, Math.min(0.2, -fb * (b - a) / (fb - fa))); a = b; fa = fb; b += d; fb = F(b); if (abs(d) < 1e-6) return (crit[m] = { R: Math.exp(b), al, c: c[0] }); }
    return null;
  }
  /* the neutral curve: both branches from the critical wave to R1 */
  const curves = {};
  function curve(m, R1 = 8000, guess) {
    if (curves[m]) return curves[m]; const k = critical(m, guess), e = { ...k, om: k.al * k.c }, side = s => { let R = k.R * 1.004, al = k.al * (1 + s * 0.46 * sqrt(0.004)), z = temporal(m, R, al, [k.c, 0]), q = z && neutral(m, R, al, z[0]); if (!q) return [e]; const l = [e, { R, ...q }]; let g = 1.004;
      while (R < R1) { const p = l[l.length - 1], o = l[l.length - 2], n = R * g, w = l.length > 2 ? log(g) / log(p.R / o.R) : 0, v = neutral(m, n, p.al + w * (p.al - o.al), p.c + w * (p.c - o.c)); if (v && v.al > 0 && abs(v.al - p.al) < 0.02 && s * (v.al - k.al * (s < 0 ? 1 : 0)) > 0) { R = n; l.push({ R, ...v }); g = Math.min(1.04, 1 + 1.4 * (g - 1)); } else { g = 1 + (g - 1) / 2; if (g < 1.0002) break; } } return l; };
    return (curves[m] = { Rc: k.R, crit: e, up: side(1), low: side(-1) });
  }
  /* growth of a wave of the fixed frequency F = ω ν/ue² (ue constant, so for the plate), from the lower neutral branch: rows of R, Re_x,
     the growth rate -α_i and N = its integral over x/δ* */
  const grown = {};
  function amplify(F, R1 = 8000, dR = 25) {
    const key = [F, R1, dR].join(); if (grown[key]) return grown[key];
    const { low } = curve(0), i = low.findIndex(q => q.om / q.R < F); if (i < 1) return []; const a0 = low[i - 1], b0 = low[i], s = (log(F) - log(a0.om / a0.R)) / (log(b0.om / b0.R) - log(a0.om / a0.R)), Rs = a0.R * (b0.R / a0.R) ** s, q = base(0), out = []; let a = [a0.al + s * (b0.al - a0.al), 0], N = 0, was = false;
    for (let R = Rs; R <= R1; R += dR) { const z = spatial(0, R, F * R, a); if (!z || z[0] < 0 || hypot(z[0] - a[0], z[1] - a[1]) > 0.05) break; a = z; const g = -z[1], p = out[out.length - 1]; if (p) N += (p.g + g) / 2 * 2 / q.ds ** 2 * dR; if (g > 0) was = true; out.push({ R, Re: (R / q.ds) ** 2, g, N, al: z[0] }); if (g < -0.004 && was) break; }
    return (grown[key] = out);
  }
  return { base, wall, spatial, temporal, neutral, critical, curve, amplify, zero };
})();
if (typeof module !== 'undefined') module.exports = TS;
