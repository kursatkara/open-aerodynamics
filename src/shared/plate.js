/* ---------- laminar layer on a flat plate: constant density with heat transfer, and compressible flow ---------- */
/* Similar solutions of the boundary-layer equations with a constant outer flow. Lengths in l = sqrt(nu_e x/u_e), so y/l = (y/x) sqrt(Re_x).
   cold(Pr)       constant density and properties. The velocity of Blasius, eta = y/l, and the temperature share (T - Te)/(Tw - Te) of E. Pohlhausen,
                  without friction heating. f''(0) comes from one integration and a scaling (K. Toepfer), without a guess.
   hot(o)         compressible: o = { M, Te, tw, Pr, S, w }. tw = Tw/Te, or null for an insulated wall. Viscosity of Sutherland with the constant S in K,
                  or the power law mu ~ T^w when w is given. low = true: mu ~ T below the temperature S. Calorically perfect gas, gamma = 1.4, constant Pr.
                  (C f'')' + f f'' = 0,  (C T'/Pr)' + f T' + (gamma - 1) M^2 C f''^2 = 0,  C = rho mu/(rho_e mu_e),  d eta = rho dy/(rho_e l sqrt 2)
   march(o)       marches the equations with constant density along the plate, on a grid of equal cells with their centers off the wall, as in a common
                  finite-volume code: o.N = cells in the layer at the end of the plate, o.ue(x) = speed of the outer flow (x from 0 to 1), o.from = step at
                  which the exact profile is given (0: a uniform stream at the leading edge). Returns the
                  points [x, c_f sqrt(Re_x)], with c_f from the first cell: 2 u1/(h/2). For the pages on grids and on the domain.
   Both cold and hot return y (y/l), u, T and v (v/ue sqrt(Re_x)) at the points of eta and the results in the same units: cf = c_f sqrt(Re_x), st = St sqrt(Re_x), q = heat flux into the wall,
   d99, dT, ds, th. at(y) gives the profile at any height.
   uy, Ty (hot): the derivatives d/d(y/l).
   tools/numbers/flat-plate-*.js solve the equations a second time with other methods. */
const PLATE = (() => {
  const { sqrt, exp, abs, min, max } = Math, R2 = Math.SQRT2, G = 1.4;
  /* the height where the list a passes the value c for the last time, by interpolation */
  const last = (y, a, c) => { let i = a.length - 1; while (i > 0 && a[i] <= c) i--; return i === a.length - 1 ? NaN : y[i] + (a[i] - c) / (a[i] - a[i + 1]) * (y[i + 1] - y[i]); };
  const area = (y, g) => { let s = 0; for (let i = 1; i < y.length; i++) s += (y[i] - y[i - 1]) * (g(i) + g(i - 1)) / 2; return s; };
  /* cubic interpolation between the points of the list, with the derivatives d */
  const cubic = (x, a, d, i, z) => { const h = x[i + 1] - x[i], t = (z - x[i]) / h; return (1 + 2 * t) * (1 - t) ** 2 * a[i] + t * (1 - t) ** 2 * h * d[i] + t * t * (3 - 2 * t) * a[i + 1] + t * t * (t - 1) * h * d[i + 1]; };
  const looker = (y, sets, end) => z => { if (z >= y[y.length - 1]) return end(z); let lo = 0, hi = y.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (y[m] <= z) lo = m; else hi = m; } return sets.map(([a, d]) => cubic(y, a, d, lo, z)); };

  /* ---------- constant density ---------- */
  /* f''' + f f''/2 = 0 from the wall with f''(0) = s, by the fourth-order method of Runge and Kutta: lists of f, f', f'' */
  function blasius(s, end, n) {
    const h = end / n, F = [0], U = [0], W = [s]; let f = 0, u = 0, w = s;
    for (let i = 0; i < n; i++) {
      const a1 = u, b1 = w, c1 = -f * w / 2, a2 = u + h / 2 * b1, b2 = w + h / 2 * c1, c2 = -(f + h / 2 * a1) * b2 / 2, a3 = u + h / 2 * b2, b3 = w + h / 2 * c2, c3 = -(f + h / 2 * a2) * b3 / 2, a4 = u + h * b3, b4 = w + h * c3, c4 = -(f + h * a3) * b4 / 2;
      f += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4); u += h / 6 * (b1 + 2 * b2 + 2 * b3 + b4); w += h / 6 * (c1 + 2 * c2 + 2 * c3 + c4); F.push(f); U.push(u); W.push(w);
    }
    return { h, F, U, W };
  }
  const FW = blasius(1, 14, 5600).U[5600] ** -1.5, memo = {};      // if F solves the equation, so does a F(a eta): one integration gives f''(0)
  function cold(Pr = 0.71) {
    const id = 'c' + Pr; if (memo[id]) return memo[id];
    const end = max(10, 1.73 + 11 / sqrt(Pr)), n = 40 * Math.ceil(max(end * 2.5, 25 * min(4, max(1, Pr ** (1 / 3))))), { h, F, U, W } = blasius(FW, end, n), eta = F.map((q, i) => i * h);
    // T' ~ exp(-Pr/2 integral of f) = (f''/f''(0))^Pr. Far out f'' is lost in rounding, so the integral of f is used
    const I = [0]; for (let i = 1; i <= n; i++) I.push(I[i - 1] + h * (F[i] + F[i - 1]) / 2 - h * h / 12 * (U[i] - U[i - 1])); const g = I.map(q => exp(-Pr / 2 * q)), J = [0];
    for (let i = 1; i <= n; i++) J.push(J[i - 1] + h * (g[i] + g[i - 1]) / 2 + h * h / 12 * Pr / 2 * (F[i] * g[i] - F[i - 1] * g[i - 1])); const K = J[n], T = J.map(q => 1 - q / K), dT = g.map(q => -q / K), v = F.map((q, i) => (eta[i] * U[i] - q) / 2);
    const look = looker(eta, [[U, W], [T, dT], [v, W.map((q, i) => eta[i] * q / 2)]], () => [1, 0, v[n]]);
    const beta = eta[n] - F[n], th = 2 * FW;
    return (memo[id] = { Pr, fw: FW, eta, y: eta, f: F, u: U, w: W, T, dT, v, at: look, cf: 2 * FW, nu: 1 / K, st: 1 / K / Pr, d99: last(eta, U.map(q => 1 - q), 0.01), dT99: last(eta, T, 0.01), ds: beta, th, H: beta / th, vinf: v[n] });
  }

  /* backward differences of second order in sqrt(x), central differences in y, Picard iteration, and Thomas' algorithm for each step */
  function march({ N = 20, nx = 200, top = 2.5, ue = () => 1, from = 0 } = {}) {
    const h = 4.91 / N, ny = Math.ceil(top * N), ds = 1 / nx, cf = [], at = i => p.map((q, j) => (i > 0 ? cold().at((j + 0.5) * h / (i * ds))[0] : ue(0))); let p = Array(ny).fill(0); let pp = at(from - 1); p = at(from);
    for (let i = from + 1; i <= nx; i++) {
      const s = i * ds, k = 1 / (2 * s * ds), [c0, c1, c2] = i > 1 ? [1.5, -2, 0.5] : [1, -1, 0], e = ue(s * s), de = e * k * (c0 * e + c1 * ue((s - ds) ** 2) + c2 * ue((s - 2 * ds) ** 2)), old = p.map((q, j) => c1 * q + c2 * pp[j]), w = 1 / h / h; let u = p.slice();
      for (let it = 0, err = 1; it < 400 && err > 1e-10; it++) {
        const B = [], C = [], D = [], z = []; let v = 0; err = 0;
        for (let j = 0; j < ny; j++) {
          const vn = v - h * k * (c0 * u[j] + old[j]), m = v / h / 2, q = vn / h / 2; let c = q - w, b = k * c0 * u[j] + (j ? 2 * w + m : 3 * w) - q, d = de - k * u[j] * old[j];
          if (j === ny - 1) { d -= c * e; c = 0; } if (j) { const g = (-w - m) / B[j - 1]; b -= g * C[j - 1]; d -= g * D[j - 1]; } B.push(b); C.push(c); D.push(d); v = vn;
        }
        for (let j = ny - 1; j >= 0; j--) { z[j] = (D[j] - (j < ny - 1 ? C[j] * z[j + 1] : 0)) / B[j]; err = max(err, abs(z[j] - u[j])); } u = z;
      }
      pp = p; p = u; cf.push([s * s, 4 * u[0] / h * s]);
    }
    return cf;
  }

  /* ---------- compressible ---------- */
  function hot({ M = 0, Te = 220, tw = null, Pr = 0.72, S = 110.4, w = null, low = false, n = 1200, end = 8 }) {
    const id = [M, Te, tw, Pr, S, w, low, n].join(); if (memo[id]) return memo[id]; const s = S / Te, e = (G - 1) * M * M, h = end / n;
    const visc = t => (low && t < S ? t * sqrt(S) / (2 * S) : t ** 1.5 / (t + S)), C = low ? T => visc(T * Te) / visc(Te) / T : w == null ? T => sqrt(T) * (1 + s) / (T + s) : T => T ** (w - 1);      // rho mu/(rho_e mu_e)
    /* unknowns f, u = f', A = C f'', T, Q = C T'/Pr. keep: the lists, else only u and T at the end */
    const march = (A0, T0, Q0, keep) => {
      let f = 0, u = 0, A = A0, T = T0, Q = Q0, y = 0; const o = keep && { f: [0], u: [0], A: [A0], T: [T0], Q: [Q0], y: [0] }, k = [0, 0, 0, 0, 0, 0], sum = [0, 0, 0, 0, 0, 0];
      const rate = (f, u, A, T, Q) => { const z = max(0.02, T), c = C(z), r = A / c; k[0] = u; k[1] = r; k[2] = -f * r; k[3] = Pr * Q / c; k[4] = -f * k[3] - e * A * r; k[5] = R2 * z; };
      for (let i = 0; i < n; i++) {
        rate(f, u, A, T, Q); for (let j = 0; j < 6; j++) sum[j] = k[j];
        for (let q = 0; q < 3; q++) { const d = q < 2 ? h / 2 : h; rate(f + d * k[0], u + d * k[1], A + d * k[2], T + d * k[3], Q + d * k[4]); for (let j = 0; j < 6; j++) sum[j] += (q < 2 ? 2 : 1) * k[j]; }
        f += h / 6 * sum[0]; u += h / 6 * sum[1]; A += h / 6 * sum[2]; T += h / 6 * sum[3]; Q += h / 6 * sum[4]; y += h / 6 * sum[5];
        if (keep) { o.f.push(f); o.u.push(u); o.A.push(A); o.T.push(T); o.Q.push(Q); o.y.push(y); }
      }
      return keep ? o : [u - 1, T - 1];
    };
    const r = sqrt(Pr), guess = 1 + r * e / 2, Tad = tw == null ? null : hot({ M, Te, Pr, S, w, low, n, end }).Tw, start = (a, b, keep) => (tw == null ? march(a, b, 0, keep) : march(a, tw, b, keep));
    // Newton's method for the two unknown values at the wall: the shear, and the temperature or the heat flux. The derivatives come from two more runs
    let a = 0.47, b = tw == null ? guess : 0.47 * (Tad - tw), done = false;
    for (let i = 0; i < 80 && !done; i++) {
      const d = 1e-6, q = start(a, b), qa = start(a + d, b), qb = start(a, b + d), j = [(qa[0] - q[0]) / d, (qb[0] - q[0]) / d, (qa[1] - q[1]) / d, (qb[1] - q[1]) / d], D = j[0] * j[3] - j[1] * j[2], da = (q[0] * j[3] - q[1] * j[1]) / D, db = (q[1] * j[0] - q[0] * j[2]) / D, k = min(1, 0.15 / max(1e-12, abs(da)), 0.25 * max(1, abs(b)) / max(1e-12, abs(db)));
      a = max(0.02, a - k * da); b -= k * db; done = abs(da) + abs(db) < 1e-11 * max(1, abs(b)); if (!isFinite(a + b)) break;
    }
    if (!isFinite(a + b) || Math.hypot(...start(a, b)) > 1e-7) throw new Error(`plate: no solution for M = ${M}, Tw/Te = ${tw}`);
    const { f, u, A, T, Q, y } = start(a, b, true), Tw = T[0], eta = f.map((q, i) => i * h), c = T.map(C), up = A.map((q, i) => q / c[i]), Tp = Q.map((q, i) => Pr * q / c[i]), v = f.map((q, i) => u[i] * y[i] / 2 - T[i] * q / R2), top = Tad == null ? Tw : Tad, big = max(...T.map(q => abs(q - 1)));
    const uy = up.map((q, i) => q / (R2 * T[i])), Ty = Tp.map((q, i) => q / (R2 * T[i])), vy = v.map((q, i) => (uy[i] * y[i] - Ty[i] * R2 * f[i]) / 2 );
    return (memo[id] = { M, Te, Pr, tw, e, eta, f, u, T, v, y, up, Tp, uy, Ty, C: c, Tw, Tad: top, r: e ? (top - 1) / (e / 2) : r, cf: R2 * a, q: tw == null ? 0 : Q[0] / R2, st: tw == null || abs(top - tw) < 1e-9 ? NaN : Q[0] / R2 / (top - tw), fw: up[0], Cw: c[0],
      d99: last(y, u.map(q => 1 - q), 0.01), dT99: big < 1e-6 ? NaN : last(y, T.map(q => abs(q - 1) / big), 0.01), ds: R2 * h * (area(eta, i => T[i] - u[i]) / h), th: R2 * area(eta, i => u[i] * (1 - u[i])), vinf: v[n], at: looker(y, [[u, uy], [T, Ty], [v, vy]], () => [1, 1, v[n]]) });
  }
  /* Sutherland's law in SI units; the properties of the edge from Mach number, temperature and Reynolds number per meter */
  const RA = 287.05, CP = 3.5 * RA, mu = T => 1.458e-6 * T ** 1.5 / (T + 110.4);
  const edge = (M, Te, Re1) => { const ue = M * sqrt(G * RA * Te), rho = Re1 * mu(Te) / ue; return { ue, rho, mu: mu(Te), p: rho * RA * Te, T0: Te * (1 + 0.2 * M * M) }; };
  /* air and water at 20 °C and 1 atm: density, kinematic viscosity, heat capacity, Prandtl number */
  const FLUID = { air: { rho: 1.204, nu: 1.506e-5, cp: 1006, Pr: 0.713 }, water: { rho: 998.2, nu: 1.004e-6, cp: 4182, Pr: 7.01 } };
  /* the friction of a layer with constant density at the temperature T* of Eckert, as c_f sqrt(Re_x) with values of the edge */
  const star = ({ M, Te, tw, Pr = 0.72, S = 110.4 }) => { const Ta = 1 + sqrt(Pr) * 0.2 * M * M, T = 0.5 * (1 + (tw == null ? Ta : tw)) + 0.22 * (Ta - 1), s = S / Te; return { T, cf: 2 * FW * sqrt(sqrt(T) * (1 + s) / (T + s)) }; };
  return { G, RA, CP, FW, blasius, cold, march, hot, mu, edge, FLUID, star, last };
})();
if (typeof module !== 'undefined') module.exports = PLATE;
