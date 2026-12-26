/* ---------- thin airfoil in unsteady flow: Theodorsen, Sears, Wagner and Küssner functions, motions in time, dynamic stall ---------- */
/* Lengths in half chords b = c/2, s = V t / b is the distance traveled in half chords, k = ω b / V the reduced frequency. The lift is
   positive up, h is the height of the airfoil (positive up), α positive nose up, a = place of the pitch axis in half chords behind midchord.
   Complex numbers are [re, im], for quantities ~ exp(iks). Circulation is positive clockwise. Needs no other script. */
const UN = (() => {
  const { PI, sin, cos, sqrt, log, exp, abs, max, min, hypot, atan2, sign } = Math;
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, abs2 = a => hypot(...a), arg = a => atan2(a[1], a[0]);
  // Bessel functions of order 0 and 1: power series up to 12, asymptotic series beyond
  function bessel(x) {
    const EU = 0.5772156649015329;
    if (x < 12) {
      const q = -x * x / 4; let t = 1, J0 = 1, J1 = 1, S0 = 0, S1 = 1, H = 0, u = 1;            // S0 and S1: the sums in Y0 and Y1
      for (let n = 1; n < 60; n++) { t *= q / (n * n); H += 1 / n; J0 += t; S0 -= H * t; u *= q / (n * (n + 1)); J1 += u; S1 += u * (2 * H + 1 / (n + 1)); }
      J1 *= x / 2; const L = log(x / 2) + EU; return { J0, J1, Y0: 2 / PI * (L * J0 + S0), Y1: 2 / PI * L * J1 - 2 / (PI * x) - x / (2 * PI) * S1 };
    }
    const one = m => { let P = 1, Q = 0, a = 1; for (let n = 1; n < 12; n++) { a *= (4 * m * m - (2 * n - 1) ** 2) / (n * 8 * x); if (n % 2) Q += (n % 4 === 1 ? 1 : -1) * a; else P += (n % 4 === 2 ? -1 : 1) * a; } const z = x - m * PI / 2 - PI / 4, A = sqrt(2 / (PI * x)); return [A * (P * cos(z) - Q * sin(z)), A * (P * sin(z) + Q * cos(z))]; };
    const [J0, Y0] = one(0), [J1, Y1] = one(1); return { J0, J1, Y0, Y1 };
  }
  // C(k) = H1 / (H1 + i H0) with the Hankel functions of the second kind, H = J - iY
  function theodorsen(k) { if (k < 1e-9) return [1, 0]; const { J0, J1, Y0, Y1 } = bessel(k), H1 = [J1, -Y1]; return div(H1, add(H1, [Y0, J0])); }
  // lift due to a sinusoidal gust, relative to 2πρVb w0. Phase from the gust at midchord; le = true: from the gust at the leading edge
  function sears(k, le) { if (k < 1e-9) return [1, 0]; const { J0, J1 } = bessel(k), S = add(mul(theodorsen(k), [J0, -J1]), [0, J1]); return le ? mul(S, [cos(k), -sin(k)]) : S; }
  // from the response to oscillations to the response to a step: (2/π) ∫ Re G(k) sin(ks)/k dk; the tail beyond K is added with G -> g8
  function step(G, s, g8, K = 60, n = 6000) {
    if (s <= 0) return 0; let a = 0; for (let i = 0; i < n; i++) { const y = (i + 0.5) / n, k = K * y * y, dk = 2 * K * y / n; a += (G(k)[0] - g8) * sin(k * s) / k * dk; } return g8 + 2 / PI * a;
  }
  const wagnerExact = s => (s <= 0 ? 0.5 : step(theodorsen, s, 0.5)), kussnerExact = s => (s <= 0 ? 0 : step(k => sears(k, true), s, 0, 400, 24000));
  // sums of exponentials by R. T. Jones (Wagner) and by Sears and Sparks (Küssner)
  const W = [[0.165, 0.0455], [0.335, 0.3]], KU = [[0.5, 0.13], [0.5, 1]], wagner = s => (s < 0 ? 0 : 1 - W.reduce((a, [A, b]) => a + A * exp(-b * s), 0)), kussner = s => (s <= 0 ? 0 : 1 - KU.reduce((a, [A, b]) => a + A * exp(-b * s), 0));

  /* Lift coefficient of an oscillation α = α0 e^(iks), h/b = h0 e^(iks) (α0, h0 complex): the part with circulation, the part of the added mass
     and their sum. Q is the upwash angle at 3/4 chord. */
  function oscillate(k, al, h, a = -0.5) {
    const ik = [0, k], v = mul(ik, al), Q = add(add(al, mul([-1, 0], mul(ik, h))), mul([0.5 - a, 0], v)), C = theodorsen(k), circ = mul([2 * PI, 0], mul(C, Q)), quasi = mul([2 * PI, 0], Q);
    const am = mul([PI, 0], add(add(v, mul([k * k, 0], h)), mul([a * k * k, 0], al)));      // π [α̇ - ḧ - a α̈]
    return { Q, C, circ, quasi, am, cl: add(circ, am) };
  }
  // strength over V of the wake sheet of an oscillation, γw/V = Re[shed e^(i(ks - kξ))], ξ in half chords behind midchord; from the Kutta condition
  function shed(k, Q) { const { J0, J1, Y0, Y1 } = bessel(k); return div(mul([4, 0], Q), [J1 + Y0, J0 - Y1]); }
  // lift for any upwash Q(s) at 3/4 chord (an angle): two states follow Q behind; ds = step
  function follow(terms, Q, ds) { const x = terms.map(() => 0); let q = 0; return Q.map(v => { const d = v - q; q = v; let y = v; terms.forEach(([A, b], i) => { x[i] = x[i] * exp(-b * ds) + A * d * exp(-b * ds / 2); y -= x[i]; }); return y; }); }

  /* An airfoil flies into a gust: g(s) = w/V at its leading edge, s in half chords. mu = m'/(πρb²) per span; Infinity: it is held. It is free to rise,
     without pitching. Lift from Küssner's and Wagner's functions and added mass. Returns [s, cl, dh/dt / V] */
  function encounter({ g, mu = Infinity, S = 60, ds = 0.05, tau = KU }) {
    const x = tau.map(() => 0), z = W.map(() => 0), out = [[0, 0, 0]]; let was = 0, v = 0, v0 = 0;
    for (let i = 1; i <= Math.round(S / ds); i++) {
      const s = i * ds, now = g(s), d = now - was; was = now; let y = now, q = -v; tau.forEach(([A, b], j) => { x[j] = x[j] * exp(-b * ds) + A * d * exp(-b * ds / 2); y -= x[j]; }); W.forEach(([A, b], j) => { z[j] = z[j] * exp(-b * ds) - A * (v - v0) * exp(-b * ds / 2); q -= z[j]; }); v0 = v;
      const c = 2 * PI * (y + q), a = isFinite(mu) ? c / (PI * (mu + 1)) : 0; out.push([s, c - PI * a, v]); v += a * ds;
    } return out;
  }

  /* Flat plate from x = 0 to 1 in a stream V = 1 along x, with N bound vortices, and a wake of free vortices. up(x, t) = upwash at the plate
     from motion and gust. free = [{ x, y, g }] are vortices that drift in the stream and meet the plate. Time in c/V.
     Returns t, cl and, for the last moment, the wake. */
  function plate({ up = () => 0, free = [], N = 24, dt = 0.05, T = 6, roll = true, core = 0.02, keep = 0 }) {
    const xb = [], xc = []; for (let j = 0; j < N; j++) { xb.push((j + 0.25) / N); xc.push((j + 0.75) / N); }
    const M = xc.map(x => [...xb.map(y => -1 / (2 * PI * (x - y))), 0]), off = 0.3 * dt; M.forEach((r, i) => { r[N] = -1 / (2 * PI * (xc[i] - 1 - off)); }); M.push(Array(N + 1).fill(1));
    const n = N + 1, P = [...Array(n).keys()]; for (let c = 0; c < n; c++) { let b = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[b][c])) b = r; [M[c], M[b]] = [M[b], M[c]];[P[c], P[b]] = [P[b], P[c]]; for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; M[r][c] = f; for (let j = c + 1; j < n; j++) M[r][j] -= f * M[c][j]; } }
    const solve = z => { const y = P.map(i => z[i]); for (let r = 0; r < n; r++) for (let j = 0; j < r; j++) y[r] -= M[r][j] * y[j]; for (let r = n - 1; r >= 0; r--) { for (let j = r + 1; j < n; j++) y[r] -= M[r][j] * y[j]; y[r] /= M[r][r]; } return y; };
    const F = free.map(q => ({ ...q })), wake = [], t = [], cl = [], shots = [], e2 = core * core, vel = (x, y, l, skip) => { let u = 0, v = 0; for (const q of l) if (q !== skip) { const X = x - q.x, Y = y - q.y, r = q.g / (2 * PI * (X * X + Y * Y + e2)); u += r * Y; v -= r * X; } return [u, v]; };
    let was = 0, wasL = 0, bound = xb.map(x => ({ x, y: 0, g: 0 })); const steps = Math.round(T / dt);
    for (let i = 1; i <= steps; i++) {
      const now = i * dt, rhs = xc.map(x => -(up(x, now) + vel(x, 0, wake)[1] + vel(x, 0, F)[1])); rhs.push(-wake.reduce((s, q) => s + q.g, 0));
      const g = solve(rhs); bound = xb.map((x, j) => ({ x, y: 0, g: g[j] })); const w = { x: 1 + off, y: 0, g: g[N] }; wake.push(w);
      let I = 0, L = 0; bound.forEach(q => { I += q.g * (1 - q.x); L += q.g * (1 + vel(q.x, 0, wake)[0] + vel(q.x, 0, F)[0]); }); t.push(now - dt / 2); cl.push(2 * ((i > 1 ? (L + wasL) / 2 : L) + (I - was) / dt)); was = I; wasL = L;
      const all = [...wake, ...F], go = all.map(q => { if (!roll && !F.includes(q)) return [1, 0]; const a = vel(q.x, q.y, bound), b = vel(q.x, q.y, wake, q), c = vel(q.x, q.y, F, q); return [1 + a[0] + b[0] + c[0], a[1] + b[1] + c[1]]; }); all.forEach((q, j) => { q.x += go[j][0] * dt; q.y += go[j][1] * dt; });
      if (keep && i % keep === 0) shots.push({ t: now, wake: wake.map(q => ({ ...q })), free: F.map(q => ({ ...q })) });
    }
    return { t, cl, wake, free: F, bound, shots };
  }

  /* ---------- dynamic stall ---------- */
  // place of separation in steady flow, 1 = attached, 0 = at the leading edge, with the constants of a NACA 0012 at low speed. α in degrees
  const FOIL = { a1: 15.25, S1: 3, S2: 2.3, K0: 0.0025, K1: -0.135, K2: 0.04, cn1: 1.45, Tp: 1.7, Tf: 3, Tv: 6, Tvl: 7, slope: 2 * PI };
  const sep = (al, p = FOIL) => { const a = abs(al); return a <= p.a1 ? 1 - 0.3 * exp((a - p.a1) / p.S1) : 0.04 + 0.66 * exp((p.a1 - a) / p.S2); }, kirch = X => ((1 + sqrt(X)) / 2) ** 2, RD = PI / 180;
  const steady = al => 2 * PI * sin(al * RD) * kirch(sep(al)), arm = X => FOIL.K0 + FOIL.K1 * (1 - X) + FOIL.K2 * sin(PI * X * X), steadyM = al => steady(al) * arm(sep(al));
  // Goman and Khrabrov: τ1 dX/dt + X = X0(α - τ2 dα/dt), times in c/V. mean, amp in degrees. The last of the cycles, n points
  function goman({ mean, amp, k, t1 = 0.5, t2 = 4, n = 360, cycles = 4 }) {
    const w = 2 * k, dt = 2 * PI / w / n; let X = sep(mean), out = []; const e = exp(-dt / max(t1, 1e-6));
    for (let c = 0; c < cycles; c++) { out = []; for (let i = 0; i < n; i++) { const p = 2 * PI * (i + 1) / n, al = mean + amp * sin(p), X0 = sep(al - t2 * amp * w * cos(p - PI / n)); X = X0 + (X - X0) * e; out.push({ p, al, X, cl: 2 * PI * sin(al * RD) * kirch(X), rate: amp * w * cos(p) }); } } return out;
  }
  /* The model of Leishman and Beddoes for low speed, in a short form: attached lift with Jones' approximation, a delay of the pressure (Tp) and of
     the boundary layer (Tf), and a leading-edge vortex that grows from cn1 on, travels to the trailing edge in Tvl half chords and dies out (Tv). */
  function beddoes({ mean, amp, k, n = 720, cycles = 4, vortex = true, foil = {} }) {
    const p = { ...FOIL, ...foil }, ds = 2 * PI / k / n, x = [0, 0]; let q0 = mean * RD, Dp = 0, cnp = p.slope * q0, X = sep(mean, p), Cv0 = 0, cv = 0, tv = -1, over = false, out = [];
    for (let c = 0; c < cycles; c++) {
      out = []; for (let i = 0; i < n; i++) {
        const ph = 2 * PI * (i + 1) / n, al = (mean + amp * sin(ph)) * RD, ad = amp * RD * k * cos(ph), Q = al + ad, d = Q - q0; q0 = Q;      // upwash at 3/4 chord, axis at 1/4 chord
        W.forEach(([A, b], j) => { x[j] = x[j] * exp(-b * ds) + A * d * exp(-b * ds / 2); }); const aE = Q - x[0] - x[1], att = p.slope * aE, am = PI * ad + PI * 0.5 * (-amp * RD * k * k * sin(ph));
        cnp += (att + am - cnp) * (1 - exp(-ds / p.Tp)); const Xs = sep(cnp / p.slope / RD, p); X += (Xs - X) * (1 - exp(-ds / p.Tf));
        if (cnp > p.cn1 && !over && ad > 0) { over = true; tv = 0; } if (cnp < p.cn1) over = false; if (tv >= 0) tv += ds;
        const Cv = att * (1 - kirch(X)), dC = Cv - Cv0; Cv0 = Cv; cv = cv * exp(-ds / p.Tv) + (vortex && tv >= 0 && tv < p.Tvl && dC > 0 ? dC * exp(-ds / p.Tv / 2) : 0); if (tv > 2 * p.Tvl) tv = -1;
        const cf = att * kirch(X) + am, place = 0.2 * (1 - cos(PI * min(max(tv, 0) / p.Tvl, 1))), cm = att * kirch(X) * arm(X) - PI / 2 * (ad - 0.375 * amp * RD * k * k * sin(ph)) - place * cv;
        out.push({ p: ph, al: al / RD, X, cn: cf + cv, cm, cv, tv: tv >= 0 && tv < p.Tvl ? tv / p.Tvl : -1, ad });
      }
    } return out;
  }
  // work of the moment on the airfoil in one cycle, ∮ cm dα (radians): positive = the air feeds the oscillation
  const work = l => l.reduce((s, q, i) => { const r = l[(i + l.length - 1) % l.length]; return s + (q.cm + r.cm) / 2 * (q.al - r.al) * RD; }, 0);
  return { mul, add, div, abs: abs2, arg, bessel, theodorsen, sears, step, wagnerExact, kussnerExact, wagner, kussner, W, KU, oscillate, shed, follow, encounter, plate, FOIL, sep, kirch, steady, steadyM, goman, beddoes, work };
})();
if (typeof module !== 'undefined') module.exports = UN;
