/* ---------- rotors: momentum theory, blade elements, wakes of vortex rings ---------- */
/* SI units, angles in radians. x = r/R. Coefficients in the helicopter convention: CT = T/(ρA(ΩR)²), CP = P/(ρA(ΩR)³). Needs no other script. */
const ROTOR = (() => {
  const { PI, sqrt, abs, sin, cos, tan, atan, atan2, acos, exp, max, min, hypot, log } = Math, RHO = 1.225, G0 = 9.81;
  /* ---------- momentum theory ---------- */
  const hover = (T, A, rho = RHO) => sqrt(T / (2 * rho * A));                                   // induced velocity at the disk
  // vertical flight: induced velocity over its hover value for the climb speed c = Vc/vh. Between -2 and 0 momentum theory has no answer: polynomial fit to measurements (Leishman)
  const climb = c => (c >= 0 ? -c / 2 + sqrt(c * c / 4 + 1) : c <= -2 ? -c / 2 - sqrt(c * c / 4 - 1) : 1 - 1.125 * c - 1.372 * c * c - 1.718 * c ** 3 - 0.655 * c ** 4);
  // Vortex ring state in units of vh (Johnson, NASA/TP-2005-213477, Table 4). first: descent at which his model leaves the baseline curve (point D).
  // from, to: stability boundary in vertical descent, where d(Vz + v)/dVz = 0 (points N and X). V: forward speed above which there is no unstable range (point M).
  // Rough running has been measured from 0.62 to 1.53 (Drees, 1949, in the same report). The limits come from helicopters, not from small drones.
  const VRS = { first: 0.2, from: 0.45, to: 1.5, V: 0.95 };
  // Glauert: v = vh²/sqrt((V cos α)² + (V sin α + v)²), α = angle of the disk to the stream, positive when it is tilted forward
  function glauert(vh, V, al = 0) { let a = 0, b = vh * 1.0001 + 1e-9; const g = v => v - vh * vh / hypot(V * cos(al), V * sin(al) + v); if (vh <= 0) return 0; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (g(m) > 0) b = m; else a = m; } return (a + b) / 2; }
  /* Power of a multirotor or helicopter in level flight. m mass, n rotors of radius R, f = drag area D/q, vt = tip speed, s = solidity,
     cd0 = drag of the blade section, k = induced power factor. Returns the parts in W. The disk tilts so that thrust balances weight and drag. */
  function level({ m, n, R, f, vt, s, cd0, k = 1.15, rho = RHO }, V) {
    const W = m * G0, D = 0.5 * rho * V * V * f, T = hypot(W, D), al = atan2(D, W), A = n * PI * R * R, vh = hover(T, A, rho), v = glauert(vh, V, al), mu = V * cos(al) / vt;
    const ind = k * T * v, prof = rho * A * vt ** 3 * s * cd0 / 8 * (1 + 4.65 * mu * mu), par = D * V; return { T, al, v, vh, ind, prof, par, P: ind + prof + par };
  }
  /* ---------- blade elements with momentum theory in rings, axial flight ----------
     B blades, pitch(x) and chord(x)/R, section lift slope a (per radian) with a limit clm, drag cd0 + cd2·cl². lc = climb speed/(ΩR). Prandtl's tip loss. */
  function bemt({ B, pitch, chord, a = 5.7, clm = 1.2, cd0 = 0.01, cd2 = 0.01, lc = 0, n = 60, root = 0.15, loss = true, cl: polar, cd: drag }) {
    const el = []; let CT = 0, CPi = 0, CP0 = 0; const cl = polar || (al => { const c = a * al; return abs(c) < clm ? c : Math.sign(al) * max(0.4, clm - 1.5 * (abs(al) - clm / a)); }), cdf = drag || ((c, al) => cd0 + cd2 * c * c + 1.6 * max(0, abs(al) - clm / a) ** 1.5);
    for (let i = 0; i < n; i++) {
      const x = root + (1 - root) * (i + 0.5) / n, dx = (1 - root) / n, s = B * chord(x) / PI, th = pitch(x);
      const F = p => { if (!loss) return 1; const q = B / 2 * (1 - x) / max(x * abs(sin(p)), 1e-6); return max(1e-4, 2 / PI * acos(exp(-q))); };
      // thrust of the ring from the section and from momentum, as functions of the inflow l = λ
      const sect = l => { const p = atan2(l, x), al = th - p, c = cl(al), d = cdf(c, al), w = x * x + l * l; return { p, al, c, d, dT: s / 2 * w * (c * cos(p) - d * sin(p)), dPi: s / 2 * w * c * sin(p) * x, dP0: s / 2 * w * d * cos(p) * x }; };
      const g = l => sect(l).dT - 4 * F(atan2(l, x)) * l * (l - lc) * x; let lo = max(lc, 0) + 1e-7, hi = lo + 1; if (g(lo) <= 0) { hi = lo; } else for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; }
      const l = (lo + hi) / 2, q = sect(l); CT += q.dT * dx; CPi += q.dPi * dx; CP0 += q.dP0 * dx; el.push({ x, l, F: F(q.p), ...q });
    }
    const CP = CPi + CP0; return { CT, CP, CPi, CP0, FM: CT > 0 ? CT ** 1.5 / Math.SQRT2 / CP : 0, el };
  }
  // the pitch that gives a wanted thrust coefficient: shape(x) + θ0
  function trim(o, CT, shape = () => 0) { let a = -0.1, b = 0.45; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (bemt({ ...o, pitch: x => m + shape(x) }).CT < CT) a = m; else b = m; } return (a + b) / 2; }
  /* ---------- vortex rings ---------- */
  // complete elliptic integrals K and E of the parameter m = k², by the arithmetic-geometric mean
  function KE(m) { let a = 1, b = sqrt(max(1e-15, 1 - m)), c = sqrt(m), s = c * c / 2, p = 0.5; for (let i = 0; i < 40 && abs(c) > 1e-14; i++) { const t = (a + b) / 2; c = (a - b) / 2; b = sqrt(a * b); a = t; p *= 2; s += p * c * c; } const K = PI / 2 / a; return [K, K * (1 - s)]; }
  // velocity [radial, axial] at (r, z) of a ring of radius a at z = 0 with the circulation 1, up along the axis
  function ring(a, r, z) { r = max(r, 1e-9); const p = (a + r) ** 2 + z * z, q = (a - r) ** 2 + z * z + 1e-12, m = 4 * a * r / p, [K, E] = KE(m), c = 1 / (2 * PI * sqrt(p)); return [c * z / r * (-K + (a * a + r * r + z * z) / q * E), c * (K + (a * a - r * r - z * z) / q * E)]; }
  /* Wake of a hovering rotor as a cylinder of rings with the sheet strength g (per length), from the disk at z = 0 down to -L, radius rad(s) at the distance s below.
     Velocities downward positive, in units of the induced velocity vi for g = 2vi. */
  const wakeAt = (r, z, { L = 12, n = 240, rad = () => 1 } = {}) => { let u = 0, w = 0; const h = L / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) * h, q = ring(rad(s), r, z + s); u += q[0]; w += q[1]; } return [-2 * u * h, 2 * w * h]; };
  /* ---------- two equal rotors with parallel disks ----------
     The wake of a rotor is a stack of vortex rings that starts at the disk, is carried along with the stream and with the induced velocity, and narrows as the
     flow in it speeds up. Lengths in units of R, velocities in units of vh. V = horizontal speed (the stream goes to +x), v = own induced velocity, u = the whole
     downward velocity at the disk. Returns the downward velocity, over v, averaged over a disk of the same size at [x, y, z] from the center. The strength of the rings is set so that
     the rotor finds the average v at its own disk in hover. */
  function felt(V, u, v, [x, y, z], { L = 14, n = 170, m = 4 } = {}) {
    const P = [], J = 3 * m, U0 = hypot(V, u), e = 0.5 * (u / U0) ** 2; let X = 0, Z = 0, w = 0; for (let i = 0; i < m; i++) for (let j = 0; j < J; j++) { const r = sqrt((i + 0.5) / m), a = 2 * PI * (j + 0.5) / J; P.push([x + r * cos(a), y + r * sin(a)]); }
    for (let i = 0; i < n; i++) { const s0 = L * (i / n) ** 2, ds = L * ((i + 1) / n) ** 2 - s0, s = s0 + ds / 2, k = 1 + s / sqrt(1 + s * s), dn = u - v + v * k, U = hypot(V, dn), r = sqrt(U0 / U), cx = X + V / U * ds / 2, cz = Z - dn / U * ds / 2, g = 2 * ds * (2 / k) ** e; X += V / U * ds; Z -= dn / U * ds; for (const q of P) w += g * ring(r, hypot(q[0] - cx, q[1]), z - cz)[1]; }
    return w / P.length;
  }
  // both rotors carry the same thrust. Rotor 2 is at d = [x behind, y beside, z above] rotor 1. a, b: own induced velocities, wa, wb: what comes from the other one. k: induced power over that of two rotors alone
  function pair(V, d, o) {
    const v0 = glauert(1, V), own = w => { let a = 0, b = 2; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (m * hypot(V, m + w) > 1) b = m; else a = m; } return a; }, back = d.map(t => -t); let a = v0, b = v0, wa = 0, wb = 0;
    for (let i = 0; i < 6; i++) { const A = b * felt(V, max(b + wb, 0.02), b, back, o), B = a * felt(V, max(a + wa, 0.02), a, d, o); wa = i ? (wa + A) / 2 : A; wb = i ? (wb + B) / 2 : B; a = own(wa); b = own(wb); }
    return { v0, a, b, wa, wb, Pa: a + wa, Pb: b + wb, k: (a + wa + b + wb) / 2 / v0 };
  }
  return { RHO, G0, VRS, hover, climb, glauert, level, bemt, trim, KE, ring, wakeAt, felt, pair };
})();
if (typeof module !== 'undefined') module.exports = ROTOR;
