/* ---------- an airfoil with its boundary layers: viscous-inviscid coupling ---------- */
/* Lengths in chords, speeds in units of V∞, angles in radians. The outer flow is a vortex panel method (strength linear on each panel, γ
   at a node = speed at the surface there) with sources for the displacement of the layers and the wake. The layers follow from two
   integral equations, for the momentum thickness θ and for the kinetic-energy shape parameter H*, with the closure relations of M. Drela
   and M. B. Giles (AIAA Journal 25(10), 1987) for incompressible flow. The shear stress is that of an equilibrium layer: their lag
   equation is left out. Transition: their envelope form of the e^N method, or a trip.
   The outer flow and both layers are one system of nonlinear equations, solved by Newton's method with all unknowns together, as Drela and
   Giles do. The first guess comes from the quasi-simultaneous method of A. E. P. Veldman (AIAA Journal 19(1), 1981): at each station ue is
   an unknown beside θ and δ*, tied to the local mass defect ue δ* by the diagonal of the influence matrix.
   Needs no other script. Compared with measurements in tools/check-numbers.js. */
const VI = (() => {
  const { PI, sin, cos, sqrt, hypot, log, log10, exp, tanh, atan2, abs, min, max } = Math;
  /* ---------- closure relations: H = δ* / θ, Rt = ue θ / ν ---------- */
  const lam = {
    Hs: H => (H < 4 ? 1.515 + 0.076 * (4 - H) ** 2 / H : 1.515 + 0.04 * (H - 4) ** 2 / H),
    cf2: (H, Rt) => (H < 7.4 ? -0.067 + 0.01977 * (7.4 - H) ** 2 / (H - 1) : -0.067 + 0.022 * (1 - 1.4 / (H - 6)) ** 2) / Rt,          // cf / 2
    di: (H, Rt) => (H < 4 ? 0.207 + 0.00205 * (4 - H) ** 5.5 : 0.207 - 0.003 * (H - 4) ** 2 / (1 + 0.02 * (H - 4) ** 2)) / Rt };       // 2 CD / H*
  const tur = {
    Hs(H, Rt) { const R = max(Rt, 200), H0 = R > 400 ? 3 + 400 / R : 4, b = 1.505 + 4 / R; if (H < H0) return b + (0.165 - 1.6 / sqrt(R)) * (H0 - H) ** 1.6 / H; const l = log(R), d = H - H0; return b + d * d * (0.04 / H + 0.007 * l / (d + 4 / l) ** 2); },
    cf2(H, Rt) { return (0.3 * exp(-1.33 * H) * log10(max(Rt, 20)) ** (-1.74 - 0.31 * H) + 0.00011 * (tanh(4 - H / 0.875) - 1)) / 2; },
    di(H, Rt, wake) { const Hs = tur.Hs(H, Rt), Us = min(0.95, Hs / 2 * (1 - 4 / 3 * (H - 1) / H)), Ct = Hs * 0.015 / (1 - Us) * (H - 1) ** 3 / H ** 3; return wake ? 4 * Ct * (1 - Us) / Hs : 2 * (tur.cf2(H, Rt) * Us + Ct * (1 - Us)) / Hs; } };
  /* growth of the most amplified wave: dn/ds, zero below the critical Reynolds number */
  function growth(H, Rt, th) { const h = 1 / (H - 1), crit = (1.415 * h - 0.489) * tanh(20 * h - 12.9) + 3.295 * h + 0.44; if (log10(max(Rt, 1)) < crit) return 0;
    const slope = 0.01 * sqrt((2.4 * H - 3.7 + 2.5 * tanh(1.5 * H - 4.65)) ** 2 + 0.25), l = (6.54 * H - 14.07) / (H * H), m = (0.058 * (H - 4) ** 2 / (H - 1) - 0.068) / l; return slope * (m + 1) / 2 * l / th; }

  /* one step of the two equations from station a to b, over the length ds. With the interaction law ue = U + D (ue δ*); D = 0 is the
     direct method, with ue given. Unknowns ln θ and H, by Newton's method. */
  function step(a, U, D, ds, nu, kind) {      // a.s = distance from the stagnation point
    const C = kind === 'lam' ? lam : tur, w = kind === 'wake', ua = a.u, ca = w ? 0 : C.cf2(a.H, ua * a.t / nu), ea = C.di(a.H, ua * a.t / nu, w), ha = log(C.Hs(a.H, ua * a.t / nu));
    const ue = (t, H) => { const k = 1 - D * H * t; return k > 0.05 ? U / k : U / 0.05; };
    const F = (y, H) => { const t = exp(y), u = max(1e-4, ue(t, H)), Rt = u * t / nu, g = log(u / ua), cb = w ? 0 : C.cf2(H, Rt), eb = C.di(H, Rt, w), l = log(1 + ds / a.s) / 2, q = l * a.s / a.t, r = l * (a.s + ds) / t, Hm = (a.H + H) / 2;
      return [y - log(a.t) + (Hm + 2) * g - ca * q - cb * r, log(C.Hs(H, Rt)) - ha + (1 - H) * g + (cb - eb) * 2 * r]; };
    let y = log(a.t), H = a.H, ok = false; const top = kind === 'lam' ? 12 : 10;
    for (let i = 0; i < 30; i++) { const f = F(y, H), h = 1e-6, p = F(y + h, H), q = F(y, H + h), a1 = (p[0] - f[0]) / h, b1 = (q[0] - f[0]) / h, a2 = (p[1] - f[1]) / h, b2 = (q[1] - f[1]) / h, d = a1 * b2 - a2 * b1; let dy = -(f[0] * b2 - f[1] * b1) / d, dH = -(a1 * f[1] - a2 * f[0]) / d;
      if (!isFinite(dy + dH)) break; const k = min(1, 0.3 / max(1e-12, abs(dy)), 0.4 / max(1e-12, abs(dH))); y += k * dy; H = min(top, max(1.02, H + k * dH)); if (abs(dy) + abs(dH) < 1e-8) { ok = true; break; } }
    const t = exp(y); return { t, H, u: max(1e-4, ue(t, H)), ok };
  }

  /* velocity at (x, y) of a panel from p to q: sources of strength 1, and vortices (clockwise) that fall from 1 to 0 and grow from 0 to 1 */
  function unit(p, x, y, self) { const dx = x - p.x, dy = y - p.y, a = dx * p.c + dy * p.n, b = self ? 0 : dy * p.c - dx * p.n, r1 = a * a + b * b, B = self ? PI : atan2(b * p.s, r1 - a * p.s), L = self ? 0 : 0.5 * log(r1 / ((a - p.s) ** 2 + b * b)), k = 1 / (2 * PI), t = (u, v) => [k * (u * p.c - v * p.n), k * (u * p.n + v * p.c)], u2 = (a * B - b * L) / p.s, v2 = -(a * L - p.s + b * B) / p.s;
    return { src: t(L, B), v1: t(B - u2, -L - v2), v2: t(u2, v2) }; }
  const panel = (a, b) => { const s = hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0], y: a[1], s, c: (b[0] - a[0]) / s, n: (b[1] - a[1]) / s, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
  function factor(M) { const n = M.length, P = []; for (let c = 0; c < n; c++) { let b = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[b][c])) b = r; P.push(b); [M[c], M[b]] = [M[b], M[c]]; for (let r = c + 1; r < n; r++) { const f = (M[r][c] /= M[c][c]); if (f) for (let k = c + 1; k < n; k++) M[r][k] -= f * M[c][k]; } }
    return v => { const x = Float64Array.from(v); for (let c = 0; c < n; c++) { const t = x[P[c]]; x[P[c]] = x[c]; x[c] = t; } for (let r = 1; r < n; r++) { let s = x[r]; for (let k = 0; k < r; k++) s -= M[r][k] * x[k]; x[r] = s; } for (let r = n - 1; r >= 0; r--) { let s = x[r]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; } return x; }; }

  const linear = (M, b) => { const n = b.length; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r; if (p !== c) { [M[c], M[p]] = [M[p], M[c]]; const t = b[c]; b[c] = b[p]; b[p] = t; } const Mc = M[c]; for (let r = c + 1; r < n; r++) { const Mr = M[r], f = Mr[c] / Mc[c]; if (f) { for (let k = c + 1; k < n; k++) Mr[k] -= f * Mc[k]; b[r] -= f * b[c]; } } } for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= M[r][k] * b[k]; b[r] = s / M[r][r]; } return b; };

  /* pts = the outline from the trailing edge along the lower side to the nose and back along the upper side, closed (AF.naca(...).outline) */
  function airfoil(pts) {
    const N = pts.length - 1, P = []; for (let j = 0; j < N; j++) P.push(panel(pts[j], pts[j + 1]));
    // no flow through the inside of each panel, and γ = 0 in sum at the trailing edge
    const M = P.map((e, i) => { const r = new Float64Array(N + 1); P.forEach((q, j) => { const w = unit(q, e.mx, e.my, i === j); r[j] += -w.v1[0] * e.n + w.v1[1] * e.c; r[j + 1] += -w.v2[0] * e.n + w.v2[1] * e.c; }); return r; }), K = new Float64Array(N + 1); K[0] = K[N] = 1; M.push(K); const solve = factor(M);
    const g0 = solve([...P.map(e => e.n), 0]), g1 = solve([...P.map(e => -e.c), 0]);
    // γ at the nodes for sources of strength 1 on panel j: inside, the source on the panel itself blows inward with 1/2
    const Gs = P.map((q, j) => solve([...P.map((e, i) => { if (i === j) return 0.5 * 1; const w = unit(q, e.mx, e.my).src; return w[0] * e.n - w[1] * e.c; }), 0]));
    const inviscid = al => { const g = g0.map((v, i) => v * cos(al) + g1[i] * sin(al)); return g; };
    const force = (g, al) => { let cx = 0, cy = 0, cm = 0; P.forEach((q, i) => { const cp = 1 - (g[i] ** 2 + g[i + 1] ** 2) / 2, fx = cp * q.s * q.n, fy = -cp * q.s * q.c; cx += fx; cy += fy; cm -= (q.mx - 0.25) * fy - q.my * fx; }); return { cl: cy * cos(al) - cx * sin(al), cm }; };

    /* α, Reynolds number, options: trip (x/c on both sides, 1 = none) or trips [upper, lower], ncrit, sweeps, mode 'coupled' or 'direct' */
    function solveAt(al, Re, { trips = [1, 1], ncrit = 9, iters = 45, tol = 1e-4, start = null } = {}) {
      trips = trips.map(x => min(x, 0.96)); const nu = 1 / Re, g = inviscid(al), ca = cos(al), sa = sin(al);
      // the wake: a streamline of the inviscid flow from the trailing edge, with panels that grow
      const vel = (x, y) => { let u = ca, v = sa; P.forEach((q, j) => { const w = unit(q, x, y); u += w.v1[0] * g[j] + w.v2[0] * g[j + 1]; v += w.v1[1] * g[j] + w.v2[1] * g[j + 1]; }); return [u, v]; };
      const NW = 24, wk = [[pts[0][0] , pts[0][1]]]; { const a = P[0], b = P[N - 1]; let dx = b.c - a.c, dy = b.n - a.n, L = hypot(dx, dy); dx /= L; dy /= L; let h = max(0.004, P[0].s); for (let k = 0; k < NW; k++) { const o = wk[k]; if (k) { const m = [o[0] + dx * h / 2, o[1] + dy * h / 2], w = vel(...m), s = hypot(...w); dx = w[0] / s; dy = w[1] / s; } wk.push([o[0] + dx * h, o[1] + dy * h]); h *= 1.17; } }
      const W = wk.slice(1).map((q, k) => panel(wk[k], q)), all = [...P, ...W], NP = all.length;
      // γ from the sources in the wake, and the speed along the wake from everything
      const Gw = W.map(q => solve([...P.map(e => { const w = unit(q, e.mx, e.my).src; return w[0] * e.n - w[1] * e.c; }), 0])), G = [...Gs, ...Gw];
      const rowW = W.map((e, k) => { const r = new Float64Array(N + 1), s = new Float64Array(NP); all.forEach((q, j) => { const w = unit(q, e.mx, e.my, j === N + k); if (j < N) { r[j] += w.v1[0] * e.c + w.v1[1] * e.n; r[j + 1] += w.v2[0] * e.c + w.v2[1] * e.n; } s[j] = j === N + k ? 0 : w.src[0] * e.c + w.src[1] * e.n; }); return { r, s, u: ca * e.c + sa * e.n }; });
      // stations: the nodes 0..N of the airfoil, then the ends of the wake panels. ue = Uo + Σ B σ, σ of a panel = change of the mass defect
      const NS = N + 1 + W.length, Uo = new Float64Array(NS), B = []; for (let i = 0; i <= N; i++) { Uo[i] = g[i]; B.push(Float64Array.from(G, c => c[i])); }
      const half = rowW.map(o => { let u = o.u; for (let i = 0; i <= N; i++) u += o.r[i] * g[i]; const b = new Float64Array(NP); for (let j = 0; j < NP; j++) { let s = o.s[j]; for (let i = 0; i <= N; i++) s += o.r[i] * G[j][i]; b[j] = s; } return { u, b }; });
      for (let k = 0; k < W.length; k++) { const a = half[k], b = half[k + 1] || a; Uo[N + 1 + k] = (a.u + b.u) / 2; B.push(a.b.map((v, j) => (v + b.b[j]) / 2)); }
      // the influence of the mass defects m = ue δ* on the speeds, for the stagnation point between the nodes z and z + 1
      const arc = [0]; P.forEach((q, i) => arc.push(arc[i] + q.s)); let z = N >> 2; while (z < N - (N >> 2) && g[z + 1] < 0) z++;
      const side = i => (i > N ? 1 : i <= z ? -1 : 1), pts2 = [...pts, ...wk.slice(1)]; let D, U0;
      const dsig = i => { const o = []; if (i <= N) { if (i > 0) o.push([i - 1, (i - 1 === z ? 1 : side(i)) / P[i - 1].s]); if (i < N) o.push([i, (i === z ? 1 : -side(i)) / P[i].s]); if (i === 0 || i === N) o.push([N, -1 / W[0].s]); } else { const k = i - N - 1; o.push([N + k, 1 / W[k].s]); if (k + 1 < W.length) o.push([N + k + 1, -1 / W[k + 1].s]); } return o; };
      const influence = () => { U0 = Uo.map((v, i) => v * side(i)); const l = Array.from({ length: NS }, (_, k) => dsig(k)); D = B.map((b, i) => { const r = new Float64Array(NS), s = side(i); for (let k = 0; k < NS; k++) { let v = 0; for (const [j, c] of l[k]) v += b[j] * c; r[k] = s * v; } return r; }); };
      const T = new Float64Array(NS), m = new Float64Array(NS), u = new Float64Array(NS), xt = [1, 1], nn = new Float64Array(NS), tr = [null, null], history = []; let s0 = 0;
      const speeds = () => { for (let i = 0; i < NS; i++) { let v = U0[i]; const d = D[i]; for (let k = 0; k < NS; k++) v += d[k] * m[k]; u[i] = max(v, 1e-3); } };
      const nose = () => { s0 = arc[z] + P[z].s * max(0.02, min(0.98, u[z] / (u[z] + u[z + 1]))); }, S = i => abs(arc[i] - s0), run = e => { const o = []; for (let i = e ? z : z + 1; i >= 0 && i <= N; i += e ? -1 : 1) o.push(i); return o; };
      influence();
      // the stagnation point goes to where the speed changes sign; the nodes that change sides take over the layer beside them
      const settle = () => { const raw = i => { let v = U0[i]; const d = D[i]; for (let k = 0; k < NS; k++) v += d[k] * m[k]; return v * side(i); }; let zz = z; if (raw(z) > 0.02) while (zz > 1 && raw(zz) > 0) zz--; else if (raw(z + 1) < -0.02) while (zz < N - 2 && raw(zz + 1) < 0) zz++; if (zz === z) return false;
        const from = zz < z ? z + 1 : z, was = z, list = []; for (let i = min(zz, was) + 1; i <= max(zz, was); i++) list.push(i); z = zz; list.forEach(i => { T[i] = T[from]; }); influence(); speeds(); list.forEach(i => { m[i] = 2.2 * T[i] * u[i]; }); speeds(); return true; };
      if (start && start.T.length === NS) { T.set(start.T); if (start.z !== z) { z = start.z; influence(); } m.set(start.m); speeds(); settle(); }
      else {
      // first guess: one sweep of the quasi-simultaneous method, with the mass defect of a flat plate downstream
      for (let i = 0; i <= N; i++) m[i] = 0.05 * Re ** -0.2 * abs(arc[i] - arc[z]) ** 0.8; for (let i = N + 1; i < NS; i++) m[i] = 0.9 * (m[0] + m[N]); speeds(); nose();
      const known = i => { let v = U0[i]; const d = D[i]; for (let k = 0; k < NS; k++) if (k !== i) v += d[k] * m[k]; return v; };
      const h0 = new Float64Array(NS); for (const e of [0, 1]) { let a = null, n = 0, turb = false; for (const i of run(e)) { const s = S(i); let q; if (!a) { q = { t: 0.2923 * sqrt(nu * s / u[i]), H: 2.216, u: u[i] }; } else { const ds = s - a.s, U = max(0.02, known(i)); q = step(a, U, D[i][i], ds, nu, turb ? 'tur' : 'lam'); if (!turb) { n += (growth(a.H, a.u * a.t / nu, a.t) + growth(q.H, q.u * q.t / nu, q.t)) / 2 * ds; if (n >= ncrit || pts[i][0] >= trips[e] || q.H > 5) { turb = true; q = step(a, U, D[i][i], ds, nu, 'tur'); } } if (!q.ok || q.H > 4) q = { t: a.t, H: min(a.H, 2.5), u: max(0.05, u[i]) }; } a = { ...q, s }; T[i] = q.t; h0[i] = q.H; m[i] = q.t * q.H * q.u; } }
      { let a = { t: T[0] + T[N], u: (u[0] + u[N]) / 2 }; a.H = 1.5; for (let i = N + 1; i < NS; i++) { T[i] = a.t; h0[i] = 1.3; m[i] = a.t * 1.3 * u[i]; } }
      for (let k = 0; k < 4; k++) { speeds(); for (let i = 0; i < NS; i++) m[i] = T[i] * h0[i] * u[i]; }      // the speeds of the guess and its mass defects agree
      speeds();
      }
      // both equations of one interval, integrated by the trapezoidal rule in logarithms. a, b = [θ, δ*, ue]
      const rate = (C, q, w) => { const H = max(1.02, q[1] / q[0]), Rt = q[2] * q[0] / nu, c = w ? 0 : C.cf2(H, Rt); return [H, c / q[0], C.di(H, Rt, w) / q[0], log(C.Hs(H, Rt))]; };
      const pair = (a, b, s, ds, kind) => { const w = kind === 'wake', C = kind === 'lam' ? lam : tur, p = rate(C, a, w), q = rate(C, b, w), g = log(b[2] / a[2]), h = (p[0] + q[0]) / 2, l = log(1 + ds / s), c = (p[1] * s + q[1] * (s + ds)) * l / 2; return [log(b[0] / a[0]) + (h + 2) * g - c, q[3] - p[3] + (1 - q[0]) * g + (q[1] - q[2]) * (s + ds) * l]; };
      const both = (a, b, s, ds, f) => { const c = a.map((v, k) => v + f * (b[k] - v)), p = pair(a, c, s, f * ds, 'lam'), q = pair(c, b, s + f * ds, (1 - f) * ds, 'tur'); return [p[0] + q[0], p[1] + q[1]]; };
      // (the growth over an interval follows from the two stations ahead of it, so it does not jump when the station behind turns turbulent)
      // where the layers turn turbulent, for the present state; tr = [first node behind it, fraction of the interval ahead of it]
      let iter = 0; const was = start && start.was ? start.was.slice() : [12, 12]; let free = true; const transition = () => { free = true; const hold = iter >= 28;      // if it still wanders between two nodes then, it stays where it is
        for (const e of [0, 1]) { const l = run(e); let n = 0, G1 = 0; tr[e] = null; xt[e] = 1; nn[l[0]] = 0; for (let k = 1; k < l.length; k++) { const i = l[k], p = l[k - 1], G = o => growth(max(1.05, m[o] / u[o] / T[o]), u[o] * T[o] / nu, T[o]), ds = S(i) - S(p), G0 = G(p), dn = max(0, 1.5 * G0 - 0.5 * G1) * ds; G1 = G0; let f = 2; if (n + dn >= ncrit) f = max(0, (ncrit - n) / dn); if (trips[e] < 1 && pts[i][0] >= trips[e]) f = min(f, max(0, (trips[e] - pts[p][0]) / (pts[i][0] - pts[p][0]))); n += dn; nn[i] = min(n, ncrit); if (f <= 1 && l.length > 3) { tr[e] = [max(2, k), max(1e-4, min(0.9999, f))]; break; } }
        // from one iteration to the next it goes a part of the way, by at most three nodes
        const w = was[e], d = (tr[e] ? tr[e][0] + tr[e][1] : l.length - 0.5) - w; free = free && (hold || abs(d) < 0.05); if (hold || abs(d) > 1e-4) { const t = hold ? w : w + max(-3, min(3, d * (iter < 14 ? 0.5 : 0.25))), k = Math.floor(t); tr[e] = k < l.length ? [max(2, k), max(1e-4, min(0.9999, t - k))] : null; }
        was[e] = tr[e] ? tr[e][0] + tr[e][1] : l.length - 0.5; if (tr[e] && !(tr[e][0] < l.length)) tr[e] = null; if (tr[e]) { const k = tr[e][0], a = pts[l[k - 1]][0]; xt[e] = a + tr[e][1] * (pts[l[k]][0] - a); } } };
      let err = 1; const val = i => [T[i], m[i] / u[i], u[i]];
      for (; iter < iters; iter++) {
        for (let k = 0; k < 3 && settle(); k++);
        nose(); transition();
        const n2 = 2 * NS, J = [], R = new Float64Array(n2), eq = (r, list, F) => { const base = list.map(q => q.v), f = F(...base); [0, 1].forEach(c => { const row = new Float64Array(n2); J[r + c] = row; R[r + c] = -f[c]; });
          list.forEach((q, a) => [0, 1, 2].forEach(k => { const h = 1e-6 * max(abs(q.v[k]), 1e-9), x = base.map(v => v.slice()); x[a][k] += h; const g = F(...x), d = [(g[0] - f[0]) / h, (g[1] - f[1]) / h]; q.d[k].forEach(([type, i, c]) => { for (let e = 0; e < 2; e++) { const t = d[e] * c; if (type === 't') J[r + e][i] += t; else if (type === 'm') J[r + e][NS + i] += t; else { const D0 = D[i], ro = J[r + e]; for (let j = 0; j < NS; j++) ro[NS + j] += t * D0[j]; } } }); })); };
        // a station with the derivatives of θ, δ* = m / ue and ue
        const st = i => ({ v: val(i), d: [[['t', i, 1]], [['m', i, 1 / u[i]], ['u', i, -m[i] / u[i] ** 2]], [['u', i, 1]]] });
        for (const e of [0, 1]) { const l = run(e), i0 = l[0]; // the first two stations have the layer of plane stagnation flow, in which ue grows by u(z) + u(z + 1) over panel z
          for (const i of [i0, l[1]]) eq(2 * i, [st(i), st(z), st(z + 1)], (q, o, p) => [log(q[0]) - 0.5 * log(0.2923 ** 2 * nu * P[z].s / (o[2] + p[2])), log(q[1] / q[0] / 2.216)]);
          for (let k = 2; k < l.length; k++) { const t = tr[e], s1 = S(l[k - 1]), ds = S(l[k]) - s1; eq(2 * l[k], [st(l[k - 1]), st(l[k])], t && t[0] === k ? (a, b) => both(a, b, s1, ds, t[1]) : (a, b) => pair(a, b, s1, ds, t && k > t[0] ? 'tur' : 'lam')); } }
        { const a = st(0), b = st(N), te = { v: [T[0] + T[N], a.v[1] + b.v[1], (u[0] + u[N]) / 2], d: [[...a.d[0], ...b.d[0]], [...a.d[1], ...b.d[1]], [['u', 0, 0.5], ['u', N, 0.5]]] }; let sw = 1; for (let k = 0; k < W.length; k++) { const s1 = sw; eq(2 * (N + 1 + k), [k ? st(N + k) : te, st(N + 1 + k)], (p, q) => pair(p, q, s1, W[k].s, 'wake')); sw += W[k].s; } }
        const dx = linear(J, R), du = new Float64Array(NS); for (let i = 0; i < NS; i++) { let v = 0; const d = D[i]; for (let k = 0; k < NS; k++) v += d[k] * dx[NS + k]; du[i] = v; }
        let k = 1; err = 0; for (let i = 0; i < NS; i++) { const a = dx[i] / T[i], b = u[i] < 0.05 ? 0 : dx[NS + i] / m[i] - du[i] / max(u[i], 0.05), c = du[i] / max(u[i], 0.25); err = max(err, abs(a), abs(b), abs(c)); for (const [x, lo, hi] of [[a, -0.3, 0.3], [b, -0.3, 0.3], [c, -0.3, 0.3]]) { if (x < lo) k = min(k, lo / x); if (x > hi) k = min(k, hi / x); } }
        if (!isFinite(err)) break; for (let i = 0; i < NS; i++) { T[i] = max(1e-9, T[i] + k * dx[i]); m[i] += k * dx[NS + i]; } speeds(); for (let i = 0; i < NS; i++) m[i] = max(m[i], 1.02 * T[i] * u[i]); history.push(err); if (err < tol && free) break;
      }
      nose(); const sg = new Float64Array(N + 1); for (let i = 0; i <= N; i++) sg[i] = u[i] * side(i);
      const list = e => { const t = tr[e]; return run(e).map((i, k) => { const turb = !!t && k >= t[0], H = m[i] / u[i] / T[i], Rt = u[i] * T[i] / nu; return { i, x: pts[i][0], y: pts[i][1], s: S(i), u: u[i], t: T[i], ds: T[i] * H, H, Rt, turb, n: nn[i], cf: 2 * (turb ? tur : lam).cf2(H, Rt) * u[i] ** 2 }; }); };
      const upper = list(0), lower = list(1), wake = W.map((w, k) => { const i = N + 1 + k; return { x: wk[k + 1][0], y: wk[k + 1][1], u: u[i], t: T[i], ds: m[i] / u[i], H: m[i] / u[i] / T[i] }; }), w = wake[wake.length - 1], f = force(sg, al);
      const rub = [upper, lower].reduce((s, l) => s + l.reduce((c, q, k) => (k ? c + (q.cf + l[k - 1].cf) / 2 * abs(q.x - l[k - 1].x) : 0), 0), 0), off = l => { const q = l.find(q => q.turb && q.cf < 0); return q ? q.x : null; };
      return { ok: err < 1e-3, state: { T, m, z, was }, err, iter, history, cl: f.cl, cm: f.cm, cd: 2 * w.t * w.u ** ((w.H + 5) / 2), cdf: rub, xt: xt.slice(), upper, lower, wake, sep: [off(upper), off(lower)], inv: { g, ...force(g, al) } };
    }
    /* the solution at one angle, reached from α0 in steps of at most 2 degrees, each begun with the solution before it */
    function reach(al, Re, o = {}, from = 0, stepsize = 2 * PI / 180) { let r = solveAt(from, Re, o), a = from; while (r.ok && abs(al - a) > 1e-9) { let d = max(-stepsize, min(stepsize, al - a)), q; for (let k = 0; k < 4; k++) { q = solveAt(a + d, Re, { ...o, start: r.state }); if (q.ok) break; d /= 2; } if (!q.ok) return { ...q, last: r, reached: a }; a += d; r = q; } return r; }
    return { N, pts, P, inviscid, force, solve: solveAt, reach };
  }
  /* outline of a NACA 4-digit airfoil F = AF.naca(...) with n panels, close together at the nose and less so at the trailing edge */
  const outline = (F, n, k = 0.88) => { const o = []; for (let i = 0; i <= n; i++) { const b = abs(1 - 2 * i / n) * PI * k, x = (1 - cos(b)) / (1 - cos(PI * k)); o.push(F.side(x, i <= n / 2 ? -1 : 1)); } return o; };
  return { lam, tur, growth, step, airfoil, outline };
})();
if (typeof module !== 'undefined') module.exports = VI;
