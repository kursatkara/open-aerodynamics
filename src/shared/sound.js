/* ---------- sound: levels, simple sources, tone of a cylinder, noise of a rotor ---------- */
/* SI units. Pressures of tones are complex, [re, im], for quantities ~ exp(-iωt). Needs no other script. */
const SN = (() => {
  const { PI, sin, cos, sqrt, log10, abs, max, min, hypot, atan2, acos } = Math, P0 = 2e-5;
  const spl = rms => 20 * log10(rms / P0), rmsOf = L => P0 * 10 ** (L / 20), sum = l => 10 * log10(l.reduce((s, L) => s + 10 ** (L / 10), 0));
  // the A-weighting of IEC 61672 in dB
  const aw = f => { const q = f * f, R = f => { const q = f * f; return 12194 ** 2 * q * q / ((q + 20.6 ** 2) * sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2)); }; return q ? 20 * log10(R(f) / R(1000)) : -Infinity; };
  /* point sources in a plane through them: each { x, y, q } with strength q sends q e^{ikr}/r. Returns the complex sum at (x, y) */
  const field = (src, k, x, y) => { let a = 0, b = 0; for (const s of src) { const r = max(hypot(x - s.x, y - s.y), 1e-6); a += s.q * cos(k * r) / r; b += s.q * sin(k * r) / r; } return [a, b]; };
  // power of point sources, relative to one alone of strength 1: Σ Σ qi qj sin(kr)/(kr)
  const power = (src, k) => { let W = 0; for (const a of src) for (const b of src) { const z = k * hypot(a.x - b.x, a.y - b.y); W += a.q * b.q * (z < 1e-9 ? 1 : sin(z) / z); } return W; };
  const J = (n, x) => { const N = 200 + 4 * Math.ceil(abs(x) + n); let s = 0; for (let i = 0; i < N; i++) { const t = PI * (i + 0.5) / N; s += cos(n * t - x * sin(t)); } return s / N; };      // Bessel function of integer order, midpoint rule on its integral

  /* Tones of a rotor with B blades and steady thrust T and torque Q, replaced by forces on a circle of radius a = part R (Gutin). th = angle from the
     axis on the side to which the air is blown... see angle(): θ = 0 is ahead, where the thrust points. r = distance. Returns the rms pressure of the harmonic m. */
  function gutin({ B, T, Q, R, om, r, th, m = 1, c = 343, part = 0.8 }) { const a = part * R, n = m * B, M = om * a / c; return n * om / (2 * sqrt(2) * PI * c * r) * abs((T * cos(th) - Q * c / (om * a * a)) * J(n, n * M * sin(th))); }
  /* The same rotor in time: B forces that move on the circle, far field, retarded time. p(t) for one passage of a blade, n points.
     Force on the air: -T/B along the axis (θ = 0 is the direction of the thrust), Q/(a B) along the motion. */
  function passage({ B, T, Q, R, om, r, th, c = 343, part = 0.8, n = 256 }) {
    const a = part * R, M = om * a / c, st = sin(th), ct = cos(th), per = 2 * PI / om / B, N = 4096;
    // one blade over a turn: at emission angle φ, n·motion = -sinφ sinθ, arrival time t = φ/ω - (a/c) sinθ cosφ
    const g = f => { const Mr = -M * st * sin(f); return (-T / B * ct + Q / (a * B) * -sin(f) * st) / (1 - Mr); }, h = 2 * PI / N, t = [], p = [];
    for (let i = 0; i < N; i++) { const f = i * h, Mr = -M * st * sin(f); t.push(f / om - a / c * st * cos(f)); p.push(om * (g(f + h / 2) - g(f - h / 2)) / h / (1 - Mr) / (4 * PI * c * r)); }
    const at = x => { const T0 = 2 * PI / om; x = ((x - t[0]) % T0 + T0) % T0 + t[0]; let lo = 0, hi = N; while (hi - lo > 1) { const q = (lo + hi) >> 1; if (t[q] <= x) lo = q; else hi = q; } const t1 = lo + 1 < N ? t[lo + 1] : t[0] + T0, u = (x - t[lo]) / (t1 - t[lo]); return p[lo] * (1 - u) + p[(lo + 1) % N] * u; };
    return Array.from({ length: n }, (_, i) => { const x = i / n * per; let s = 0; for (let b = 0; b < B; b++) s += at(x + b * per); return [x, s]; });
  }
  const harmonic = (l, m) => { let a = 0, b = 0; l.forEach(([, p], i) => { a += p * cos(2 * PI * m * i / l.length); b += p * sin(2 * PI * m * i / l.length); }); return sqrt(2) * hypot(a, b) / l.length; };
  // tone of a cylinder in a stream (Curle): lift with rms coefficient cl over the length l, in phase over the length lc
  const aeolian = ({ V, d, l, cl, lc, r, th = PI / 2, St = 0.2, rho = 1.2, c = 343 }) => { const f = St * V / d, F = 0.5 * rho * V * V * d * cl * sqrt(l * min(lc, l)); return { f, F, p: 2 * PI * f * F * sin(th) / (4 * PI * c * r) }; };
  return { P0, spl, rmsOf, sum, aw, field, power, J, gutin, passage, harmonic, aeolian };
})();
if (typeof module !== 'undefined') module.exports = SN;
