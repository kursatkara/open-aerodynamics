/* ---------- finite wings in incompressible, inviscid flow: vortex filaments, Prandtl's lifting line, a vortex lattice ---------- */
/* Lengths are fractions of the span b and speeds of V∞, so Γ is over bV∞. y = -cos(θ)/2 runs from the left tip (θ = 0) to the right
   tip (θ = π). Angles are in radians from zero lift. Needs no other script. Checked in tools/numbers. */
const WG = (() => {
  const { PI, sin, cos, abs, sqrt, hypot } = Math;
  /* Gauss elimination with pivoting; every row of m holds the matrix row and k right-hand sides. Returns k solutions. */
  function gauss(m, k = 1) {
    const n = m.length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (abs(m[r][i]) > abs(m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]];
      for (let r = i + 1; r < n; r++) { const q = m[r][i] / m[i][i]; if (q) for (let c = i; c < n + k; c++) m[r][c] -= q * m[i][c]; }
    }
    return Array.from({ length: k }, (_, s) => { const x = Array(n); for (let i = n - 1; i >= 0; i--) { let v = m[i][n + s]; for (let c = i + 1; c < n; c++) v -= m[i][c] * x[c]; x[i] = v / m[i][i]; } return x; });
  }
  /* ---------- lifting line ---------- */
  /* Γ = 2bV∞ Σ An sin nθ with the N odd n, satisfied at N points of the half span. AR = b²/S; taper = tip chord / root chord;
     twist = tip angle minus root angle, linear in y; a0 = lift slope of the sections. The solution is linear in the root angle:
     at(α) and, for a given lift coefficient, lift(CL). */
  function wing({ AR, taper = 1, twist = 0, elliptic = false, a0 = 2 * PI, N = 24 }) {
    const chord = t => (elliptic ? 4 / (PI * AR) * sin(t) : 2 / (AR * (1 + taper)) * (1 - (1 - taper) * abs(cos(t))));
    const rows = Array.from({ length: N }, (_, i) => { const t = (i + 1) * PI / (2 * N), c = chord(t), s = sin(t); return [...Array.from({ length: N }, (_, j) => { const n = 2 * j + 1; return sin(n * t) * (4 * s / (a0 * c) + n); }), s, s * abs(cos(t))]; });
    const [p, q] = gauss(rows, 2), slope = PI * AR * p[0];
    const at = al => {
      const A = p.map((v, i) => v * al + q[i] * twist), sum = (t, w) => A.reduce((s, v, i) => s + w(2 * i + 1) * v * sin((2 * i + 1) * t), 0);
      const CL = PI * AR * A[0], CDi = PI * AR * A.reduce((s, v, i) => s + (2 * i + 1) * v * v, 0), delta = A.reduce((s, v, i) => s + (i ? (2 * i + 1) * (v / A[0]) ** 2 : 0), 0);
      const gamma = t => 2 * sum(t, () => 1), ai = t => (sin(t) < 1e-7 ? A.reduce((s, v, i) => s + (2 * i + 1) ** 2 * v, 0) : sum(t, n => n) / sin(t));
      return { al, A, CL, CDi, delta, e: 1 / (1 + delta), gamma, ai, cl: t => 2 * gamma(t) / chord(t), local: t => al + twist * abs(cos(t)) };
    };
    return { AR, chord, slope, at, lift: CL => at((CL / (PI * AR) - twist * q[0]) / p[0]), tau: (a0 / slope - 1) * PI * AR / a0 - 1 };
  }
  /* ---------- n horseshoe vortices that approximate the elliptic loading Γ0 = 1 ---------- */
  /* The trailing vortices leave at the n + 1 points y_j = -cos(jπ/n)/2; between two of them Γ is constant. w is positive upward. */
  function horseshoes(n) {
    const Y = Array.from({ length: n + 1 }, (_, j) => -cos(j * PI / n) / 2), G = Array.from({ length: n }, (_, j) => sin((j + 0.5) * PI / n)), mid = G.map((_, j) => -cos((j + 0.5) * PI / n) / 2);
    const D = Y.map((_, j) => (G[j] || 0) - (G[j - 1] || 0));      // the step of Γ, which trails downstream
    const w = y => -D.reduce((s, d, j) => s + d / (4 * PI * (y - Y[j])), 0);
    return { Y, G, D, mid, w };
  }
  /* ---------- Biot-Savart: speed at the distance h from a straight filament of strength Γ seen under the angles A and B ---------- */
  const filament = (G, h, A = 0, B = PI) => G / (4 * PI * h) * (cos(A) - cos(B));
  /* upward velocity in the plane of the wing at (x, y) due to a vortex segment of strength 1 from (xa, ya) to (xb, yb); x is downstream */
  function segment(x, y, xa, ya, xb, yb) {
    const lx = xb - xa, ly = yb - ya, ax = x - xa, ay = y - ya, bx = x - xb, by = y - yb, k = lx * ay - ly * ax, l = lx * lx + ly * ly; if (k * k < 1e-20 * l) return 0;
    return ((lx * ax + ly * ay) / hypot(ax, ay) - (lx * bx + ly * by) / hypot(bx, by)) / (4 * PI * k);
  }
  /* ---------- vortex lattice for a flat tapered wing with a straight quarter-chord line ---------- */
  /* nx panels along the chord, ny along each half span, narrower at the tip. The bound vortex is on the first quarter of each panel and
     the control point on the third. Returns the lift slope dCL/dα per radian. */
  function lattice({ AR, taper = 1, nx = 6, ny = 12 }) {
    const c = y => 2 / (AR * (1 + taper)) * (1 - (1 - taper) * 2 * y), Y = Array.from({ length: ny + 1 }, (_, j) => sin(j * PI / (2 * ny)) / 2), X = (y, f) => c(y) * (f - 0.25), P = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const ym = sin((j + 0.5) * PI / (2 * ny)) / 2; P.push({ a: Y[j], b: Y[j + 1], xa: X(Y[j], (i + 0.25) / nx), xb: X(Y[j + 1], (i + 0.25) / nx), x: X(ym, (i + 0.75) / nx), y: ym }); }
    const far = (x, y, x0, y0) => (1 + (x - x0) / hypot(x - x0, y - y0)) / (4 * PI * (y - y0));      // a leg from (x0, y0) downstream, strength 1 along +x
    const shoe = (x, y, p) => segment(x, y, p.xa, p.a, p.xb, p.b) + far(x, y, p.xb, p.b) - far(x, y, p.xa, p.a);
    const [g] = gauss(P.map(q => [...P.map(p => shoe(q.x, q.y, p) + shoe(q.x, -q.y, p)), -1]));
    return 4 * AR * P.reduce((s, p, i) => s + g[i] * (p.b - p.a), 0);
  }
  /* ---------- closed forms ---------- */
  const elliptic = (AR, a0 = 2 * PI) => a0 / (1 + a0 / (PI * AR)), helmbold = (AR, a0 = 2 * PI) => { const k = a0 / (PI * AR); return a0 / (sqrt(1 + k * k) + k); };
  /* ---------- vortex lattice for a flat swept and tapered wing, with the load along the span ---------- */
  /* sweep = angle of the quarter-chord line in radians. All results are per radian of the angle of attack: slope = dCL/dα, k = CDi/CL²
     from the wake far behind the wing, gamma[j] and cl[j] at the middle y[j] of each strip of the right half, xac = distance of the
     center of lift behind the quarter chord of the root, mac = mean aerodynamic chord, xq = its quarter point on the same scale. */
  function swept({ AR, taper = 1, sweep = 0, nx = 4, ny = 14 }) {
    const T = Math.tan(sweep), cr = 2 / (AR * (1 + taper)), c = y => cr * (1 - (1 - taper) * 2 * y), Y = Array.from({ length: ny + 1 }, (_, j) => sin(j * PI / (2 * ny)) / 2), M = Array.from({ length: ny }, (_, j) => sin((j + 0.5) * PI / (2 * ny)) / 2);
    const X = (y, f) => y * T + c(y) * (f - 0.25), P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push({ j, a: Y[j], b: Y[j + 1], xa: X(Y[j], (i + 0.25) / nx), xb: X(Y[j + 1], (i + 0.25) / nx), x: X(M[j], (i + 0.75) / nx), y: M[j] });
    const far = (x, y, x0, y0) => (1 + (x - x0) / hypot(x - x0, y - y0)) / (4 * PI * (y - y0)), shoe = (x, y, p) => segment(x, y, p.xa, p.a, p.xb, p.b) + far(x, y, p.xb, p.b) - far(x, y, p.xa, p.a);
    const [g] = gauss(P.map(q => [...P.map(p => shoe(q.x, q.y, p) + shoe(q.x, -q.y, p)), -1])), gamma = Array(ny).fill(0); let L = 0, m = 0;
    P.forEach((p, i) => { gamma[p.j] += g[i]; const l = g[i] * (p.b - p.a); L += l; m += l * (p.xa + p.xb) / 2; });
    const D = Y.map((_, j) => (j < ny ? gamma[j] : 0) - (j ? gamma[j - 1] : gamma[0])), down = y => D.reduce((s, d, j) => s + (j ? d / (2 * PI) * (1 / (y - Y[j]) - 1 / (y + Y[j])) : 0), 0);   // downwash far behind
    const slope = 4 * AR * L, CDi = 2 * AR * M.reduce((s, y, j) => s + gamma[j] * down(y) * (Y[j + 1] - Y[j]), 0), mac = 2 * cr / 3 * (1 + taper + taper * taper) / (1 + taper);
    return { slope, k: CDi / slope ** 2, e: slope ** 2 / (PI * AR * CDi), y: M, Y, gamma, cl: gamma.map((v, j) => 2 * v / c(M[j])), chord: c, X, P, g, xac: m / L, mac, xq: (1 + 2 * taper) / (6 * (1 + taper)) * T };
  }
  /* ---------- the wake of an elliptic lift distribution, far behind the wing, not rolled up ---------- */
  /* Lengths in half-spans, velocities over the downwash 2 w0 in the wake. wake(y, z) = [v, w] with w = -1 on the wake itself.
     mutual(Y, Z) = drag that one such wing adds to a second one with the same span and lift at the lateral distance Y and height Z (in
     half-spans), over the induced drag of one wing alone. The two wings may be at any distance along the flight direction, if the sum
     of both drags is counted (Munk). */
  function wake(y, z) {
    const a = y * y - z * z - 1, b = 2 * y * z, r = hypot(a, b); let p = sqrt((r + a) / 2), q = sqrt(Math.max(0, r - a) / 2); if (b < 0) q = -q; if (y * p + z * q < 0) { p = -p; q = -q; }     // root of ζ² - 1 with ζ/root → 1 far away
    const n = p * p + q * q || 1e-30, re = (y * p + z * q) / n, im = (z * p - y * q) / n; return [im, re - 1];
  }
  function mutual(Y, Z, n = 400) { let s = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * PI / n; s -= sin(t) ** 2 * wake(Y - cos(t), Z)[1]; } return s * 2 / n; }
  return { wing, horseshoes, filament, segment, lattice, swept, wake, mutual, slope: { elliptic, helmbold } };
})();
if (typeof module !== 'undefined') module.exports = WG;
