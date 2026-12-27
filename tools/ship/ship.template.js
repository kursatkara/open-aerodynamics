/* ---------- flow over a step and over the deck of a ship ---------- */
/* Written by tools/ship/tojs.py from our own computations; edit ship.template.js there.
   STEP: steady laminar flow over a backward-facing step, expansion ratio 2, lengths in step heights h, Re = mean velocity * 2h / viscosity.
         psi = stream function (0 on the floor, 1 on the roof) on a grid with the spacing d; xr = reattachment length, extrapolated from three meshes (xr3).
   CASES: large-eddy simulations of a simple ship. Lengths in hangar heights H, velocities in units of the wind over deck U. x aft from the hangar
         door, y to starboard, z up from the deck. c = center plane, h = horizontal planes at z = 0.5 and 1.25, along and across = lines at z = 1.25
         with u, v, w and their standard deviations, cp = pressure coefficient on the deck at x = 0.1, 0.3, ..., fu and fw = frequency * spectrum
         of u and w above the landing spot at the multiples of df (in U/H), sway = difference of u between the two sides of the deck, means of five values, every 5 DT.
         rotor = means and standard deviations of what a rotor (radius 1.35 H, z = 1.25, y = 0, -0.5, ...) feels: T = w for the thrust, L and M = roll
         and pitch, V = wind speed in its plane, fT = frequency * spectrum of T, t = T every DT; point = fluctuation of w at one point.
         pod = modes of u and v at z = 0.75. a0, a15, a30, a45 = wind angle, t0 = turbulent wind, b0 = finer mesh. An angle means wind from starboard. */
const SHIP = (() => {
  const S = /*STEP*/, C = /*CASES*/, H = /*GRID*/, { floor, max, min } = Math;
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const kept = {}, i8 = (s, q) => kept[s] || (kept[s] = Float32Array.from(new Int8Array(bytes(s)), v => v / q)), i16 = (s, q) => kept[s] || (kept[s] = Float32Array.from(new Int16Array(bytes(s)), v => v / q));
  // value between the points of a table with nx columns
  const mix = (a, nx, ny, i, j) => { i = max(0, min(nx - 1.0001, i)); j = max(0, min(ny - 1.0001, j)); const p = floor(i), q = floor(j), s = i - p, t = j - q, k = q * nx + p; return (1 - t) * ((1 - s) * a[k] + s * a[k + 1]) + t * ((1 - s) * a[k + nx] + s * a[k + nx + 1]); };
  /* laminar step: stream function at (x, y) for any Re between 25 and 500 (between two computed flows the lengths are stretched) */
  const spot = Re => { Re = max(S.Re[0], min(S.Re[S.Re.length - 1], Re)); let i = 0; while (i < S.Re.length - 2 && Re > S.Re[i + 1]) i++; return [i, (Re - S.Re[i]) / (S.Re[i + 1] - S.Re[i])]; };
  const reattach = Re => { const [i, t] = spot(Re); return (1 - t) * S.xr[i] + t * S.xr[i + 1]; };
  const one = (i, x, y) => mix(i16(S.psi[i], 16000), S.ny, S.nx, y / S.d, (x - S.x0) / S.d);
  function psi(Re, x, y) { const [i, t] = spot(Re), L = reattach(Re), g = (k, w) => (w < 1e-6 ? 0 : w * one(k, x > 0 ? x * S.xr[k] / L : x, y)); return g(i, 1 - t) + g(i + 1, t); }
  // velocity in units of the mean velocity in the inlet channel, from the stream function
  const vel = (Re, x, y, e = 0.05) => { const a = max(0, y - e), b = min(2, y + e); return [(psi(Re, x, b) - psi(Re, x, a)) / (b - a), -(psi(Re, x + e, y) - psi(Re, x - e, y)) / (2 * e)]; };
  /* ship: a quantity q = u, v, w or k (turbulent kinetic energy) of a case, in the center plane or in a horizontal plane (number 0 or 1) */
  const Q = { u: 90, v: 90, w: 90, k: 800 };
  const center = (c, q, x, z) => mix(i8(C[c].c[q], Q[q]), H.nx, H.nz, (x - H.x0) / H.dx, (z - H.z0) / H.dx);
  const plane = (c, n, q, x, y) => mix(i8(C[c].h[n][q], Q[q]), H.nx, H.ny, (x - H.x0) / H.dx, (y - H.y0) / H.dx);
  const mode = (n, q, x, y) => { const p = C.a0.pod; return mix(i8(p[q][n], 120), p.nx, p.ny, (x - p.x0) / p.d, (y - p.y0) / p.d); };
  const DT = 0.2025;                   // time step of the series in H/U: 27 steps of 0.09/12, or 36 of 0.09/16
  const series = (c, y) => i8(C[c].rotor[y].t, 300);
  const inside = (x, z) => (x < 0 ? z < 1 : x < 4.5 ? z < 0 : false);       // the ship in the center plane
  const lines = (c, name, i, s) => { const l = C[c][name], k = (s - (name === 'along' ? -1 : -3.5)) / 0.25, p = max(0, min(l.length - 2, floor(k))), t = max(0, min(1, k - p)); return (1 - t) * l[p][i] + t * l[p + 1][i]; };
  /* a helicopter of ten tonnes above the deck. SI units, w = vertical wind (up is positive), V = wind in the plane of the rotor.
     gain = thrust per m/s of a fast vertical gust, vi = induced velocity, power = induced (factor 1.15) and profile power in watt */
  const HELO = { m: 9500, R: 8.2, s: 0.082, tip: 220, a: 5.7, cd: 0.01, rho: 1.225, g: 9.81 }, area = o => Math.PI * o.R ** 2, gain = (o = HELO) => o.rho * area(o) * o.tip * o.s * o.a / 4, vh = (o = HELO) => Math.sqrt(o.m * o.g / (2 * o.rho * area(o)));
  function vi(V, w = 0, o = HELO) { const h = vh(o); let a = 0, b = 60; for (let i = 0; i < 60; i++) { const v = (a + b) / 2; if (v * Math.hypot(V, v - w) < h * h) a = v; else b = v; } return a; }
  const power = (V, w = 0, o = HELO) => o.m * o.g * (1.15 * vi(V, w, o) - w) + o.rho * area(o) * o.tip ** 3 * o.s * o.cd / 8 * (1 + 4.65 * (V / o.tip) ** 2);
  /* height of the hovering helicopter: tau = m/gain, a pilot who acts like a spring and a damper with the frequency wc and the damping z. For a gust 1 at the
     frequency f (Hz): height, extra thrust from the wind and collective input, both in m/s² */
  function heave(f, wc, z = 0.7, tau = HELO.m / gain()) { const w = 2 * Math.PI * f, re = wc * wc - w * w, im = w * (1 / tau + 2 * z * wc), H = 1 / tau / Math.hypot(re, im); return { h: H, pilot: H * Math.hypot(wc * wc, 2 * z * wc * w), acc: H * w * w }; }
  // part of the amplitude of a wave (length lam, in rotor radii) that is left after averaging over the disk
  function left(lam) { const k = 2 * Math.PI / lam; let s = 0, n = 0; for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) { const r = (i + 0.5) / 60, p = Math.PI * (j + 0.5) / 60; s += r * Math.cos(k * r * Math.cos(p)); n += r; } return Math.abs(s / n); }
  /* vertical motion of the deck at the landing spot in a random sea: standard deviation of the displacement s (m), peak period T (s). Returns [time, height, velocity] */
  function deckMotion(s, T, n = 1201, dt = 0.1, seed = 5) { let a = seed; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, M = 40, c = Array.from({ length: M }, (_, i) => { const x = 0.6 + 0.9 * (i + r()) / M, e = Math.exp(-0.5 * ((x - 1) / 0.13) ** 2); return [2 * Math.PI * x / T, Math.sqrt(e), 2 * Math.PI * r()]; }), q = s / Math.sqrt(c.reduce((p, k) => p + k[1] ** 2 / 2, 0)); return Array.from({ length: n }, (_, i) => { const t = i * dt; let h = 0, v = 0; c.forEach(([w, b, p]) => { h += q * b * Math.cos(w * t + p); v -= q * b * w * Math.sin(w * t + p); }); return [t, h, v]; }); }
  /* for the figures. g(x, y) = a quantity, NaN outside the flow; the box [x0, x1, y0, y1] with nx by ny cells; X, Y turn values into units of the figure */
  const grid = (g, [x0, x1, y0, y1], nx, ny) => Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => g(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny)));
  // the area with g >= level, as the text of a path
  function above(G, [x0, x1, y0, y1], level, X, Y) {
    const ny = G.length - 1, nx = G[0].length - 1, px = i => X(x0 + (x1 - x0) * i / nx), py = j => Y(y0 + (y1 - y0) * j / ny), n = v => v.toFixed(1); let d = '';
    for (let j = 0; j < ny; j++) for (let i = 0, run = -1; i <= nx; i++) {
      const v = i < nx ? [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]] : null, all = v && v.every(q => q >= level); if (all) { if (run < 0) run = i; continue; }
      if (run >= 0) { d += `M${n(px(run))} ${n(py(j))}H${n(px(i))}V${n(py(j + 1))}H${n(px(run))}Z`; run = -1; } if (!v || !v.some(q => q >= level) || v.some(q => q !== q)) continue;
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = []; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4], P = c[k], Q = c[(k + 1) % 4]; if (a >= level) p.push(P); if ((a >= level) !== (b >= level)) { const t = (level - a) / (b - a); p.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); } }
      d += 'M' + p.map(q => n(px(q[0])) + ' ' + n(py(q[1]))).join('L') + 'Z';
    }
    return d;
  }
  // the lines g = level, as lists of points [x, y]
  function contour(G, [x0, x1, y0, y1], level) {
    const ny = G.length - 1, nx = G[0].length - 1, at = new Map(), seg = [], add = (k, s) => { (at.get(k) || at.set(k, []).get(k)).push(s); }, pt = {};
    const cut = (i, j, a, b, h) => { const t = (level - a) / (b - a), k = `${h}${i},${j}`; pt[k] = [x0 + (x1 - x0) * (i + (h ? t : 0)) / nx, y0 + (y1 - y0) * (j + (h ? 0 : t)) / ny]; return k; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i], e = []; if ([a, b, c, d].some(q => q !== q)) continue; const S = q => q >= level; if (S(a) !== S(b)) e.push(cut(i, j, a, b, 1)); if (S(b) !== S(c)) e.push(cut(i + 1, j, b, c, 0)); if (S(d) !== S(c)) e.push(cut(i, j + 1, d, c, 1)); if (S(a) !== S(d)) e.push(cut(i, j, a, d, 0)); for (let k = 0; k + 1 < e.length; k += 2) { const s = [e[k], e[k + 1], false]; seg.push(s); add(e[k], s); add(e[k + 1], s); } }
    const out = [], go = (k, l) => { for (;;) { const s = at.get(k).find(q => !q[2]); if (!s) return; s[2] = true; k = s[0] === k ? s[1] : s[0]; l.push(pt[k]); } };
    [...seg.filter(s => at.get(s[0]).length === 1 || at.get(s[1]).length === 1), ...seg].forEach(s => { if (s[2]) return; const k = at.get(s[0]).length === 1 ? s[0] : s[1], l = [pt[k]]; go(k, l); if (l.length > 2) out.push(l); }); return out;
  }
  // a line along the velocity f(x, y) = [u, v] from a point, forward (h > 0) or backward, until stop(x, y)
  function trace(f, x, y, h, n, stop) { const l = [[x, y]]; for (let i = 0; i < n; i++) { const a = f(x, y), q = Math.hypot(...a); if (q < 0.004) break; const b = f(x + h / 2 * a[0] / q, y + h / 2 * a[1] / q), r = Math.hypot(...b) || 1; x += h * b[0] / r; y += h * b[1] / r; if (stop(x, y)) break; l.push([x, y]); } return l; }
  return { DT, HELO, gain, vh, vi, power, heave, left, deckMotion, mode, series, grid, above, contour, trace, S, C, H, reattach, psi, vel, center, plane, inside, line: lines, deck: 4.5, beam: 2.25, high: 0.75 };
})();
if (typeof module !== 'undefined') module.exports = SHIP;
