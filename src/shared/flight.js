/* ---------- the whole airplane in steady flight: drag from its parts, glide, climb, ceiling, range ---------- */
/* SI units, angles in radians. An airplane is { W, S, b, CD0, e0, CLmax, P, eta, d }: weight, wing area, span, drag at zero lift, span efficiency
   of the airplane, largest lift coefficient, shaft power at sea level, efficiency of the propeller without its ideal loss, its diameter.
   Needs atmosphere.js (ATM) before it. */
if (typeof module !== 'undefined' && module.exports) globalThis.ATM = require('./atmosphere.js');
const FLY = (() => {
  const { PI, sqrt, log10, log, max } = Math, G0 = 9.80665, FUEL = 43e6;      // energy of a kilogram of fuel, J
  /* ---------- drag from the parts ---------- */
  // friction of a flat plate, one side: turbulent (Schlichting), and laminar up to the share xt of the length (Prandtl)
  const cf = Re => 0.455 / log10(Re) ** 2.58, mixed = (Re, xt) => (xt > 0 ? cf(Re) - xt * (cf(Re * xt) - 1.328 / sqrt(Re * xt)) : cf(Re));
  // form factors after Hoerner: t = thickness over chord, r = diameter over length
  const lifting = t => 1 + 2 * t + 60 * t ** 4, body = r => 1 + 1.5 * r ** 1.5 + 7 * r ** 3;
  // our airplane: four seats, a fixed landing gear, one propeller. l = length for the Reynolds number, wet = wetted area
  const CAR = { W: 10500, S: 16.2, b: 11, CD0: 0.027, e0: 0.78, CLmax: 1.5, P: 120e3, eta: 0.85, d: 1.9 };
  const PARTS = [{ name: 'Wing', l: 16.2 / 11, wet: 29.6, t: 0.12 }, { name: 'Fuselage', l: 7.2, wet: 21, r: 1.25 / 7.2 }, { name: 'Horizontal tail', l: 1, wet: 6.9, t: 0.09 }, { name: 'Vertical tail', l: 1.1, wet: 3.5, t: 0.09 }];
  const GEAR = 0.12, LEAK = 0.4;      // drag area of the landing gear in m², and everything else as a share of friction and form
  // drag areas in m² at the speed V: friction, and what the form factor adds
  function build({ V = 55, h = 0, xt = 0, gear = 1, leak = LEAK, wet = 1 } = {}) {
    const nu = ATM.at(h).nu, parts = PARTS.map(p => { const Re = V * p.l / nu, c = mixed(Re, p.t && p.name === 'Wing' ? xt : 0), F = p.t ? lifting(p.t) : body(p.r), w = p.wet * (p.r ? wet : 1); return { ...p, wet: w, Re, cf: c, F, f: c * F * w }; });
    const clean = parts.reduce((s, p) => s + p.f, 0), g = GEAR * gear, m = leak * clean, f = clean + g + m, area = parts.reduce((s, p) => s + p.wet, 0); return { parts, clean, gear: g, leak: m, f, wet: area, CD0: f / CAR.S, Cfe: f / area };
  }
  /* ---------- the polar ---------- */
  const AR = p => p.b * p.b / p.S, K = p => 1 / (PI * p.e0 * AR(p)), CD = (p, CL) => p.CD0 + K(p) * CL * CL;
  const speed = (p, CL, rho = 1.225, W = p.W) => sqrt(2 * W / (rho * p.S * CL)), lift = (p, V, rho = 1.225, W = p.W) => 2 * W / (rho * p.S * V * V);
  const drag = (p, V, rho = 1.225, W = p.W) => { const q = 0.5 * rho * V * V; return q * p.S * p.CD0 + K(p) * W * W / (q * p.S); };
  // best glide, and least sink (three times the lift-dependent drag). Small angles: sink = V D/W
  const best = p => { const CL = sqrt(p.CD0 / K(p)); return { CL, E: CL / (2 * p.CD0) }; }, slow = p => { const CL = sqrt(3 * p.CD0 / K(p)); return { CL, E: CL / (4 * p.CD0) }; };
  const stall = (p, rho = 1.225, W = p.W) => speed(p, p.CLmax, rho, W);
  // the speed over the ground with a tailwind w and rising air u: the flattest path. By search
  const top = (f, a, b) => { for (let i = 0; i < 90; i++) { const c = a + 0.382 * (b - a), d = a + 0.618 * (b - a); if (f(c) > f(d)) b = d; else a = c; } return (a + b) / 2; };
  const sink = (p, V, rho = 1.225, W = p.W) => V * drag(p, V, rho, W) / W, glide = (p, w = 0, u = 0, rho = 1.225) => { const V = top(V => -(sink(p, V, rho) - u) / (V + w), max(stall(p, rho), 1 - w), 140); return { V, E: (V + w) / (sink(p, V, rho) - u) }; };
  /* ---------- propeller and climb ---------- */
  // the power that a piston engine without a turbocharger keeps at the density ratio s (Gagg and Farrar), and the ideal efficiency of the propeller disk
  const lapse = s => max(0, 1.132 * s - 0.132), ideal = (P, V, A, rho) => { let a = 0, b = 60; for (let i = 0; i < 60; i++) { const v = (a + b) / 2; if (v * (V + v) ** 2 > P / (2 * rho * A)) b = v; else a = v; } return V / (V + a); };
  const power = (p, V, h = 0, set = 1) => { const { rho } = ATM.at(h), P = p.P * set * lapse(rho / 1.225) * p.eta; return P > 0 ? P * ideal(P, V, PI * p.d * p.d / 4, rho) : 0; };
  const climb = (p, V, h = 0, set = 1) => { const { rho } = ATM.at(h); return (power(p, V, h, set) - V * drag(p, V, rho)) / p.W; };
  // fastest climb (y), steepest climb (x), and the fastest level flight (max) at the altitude h
  function envelope(p, h = 0) {
    const { rho } = ATM.at(h), Vs = stall(p, rho), y = top(V => climb(p, V, h), Vs, 110), x = top(V => climb(p, V, h) / V, Vs, 110); let a = y, b = 140; if (climb(p, y, h) < 0) return { Vs, y, x, w: climb(p, y, h), max: null };
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (climb(p, c, h) > 0) a = c; else b = c; } return { Vs, y, x, w: climb(p, y, h), g: climb(p, x, h) / x, max: a };
  }
  const ceiling = (p, w = 0) => { let a = 0, b = 15000; const f = h => { const { rho } = ATM.at(h), V = top(V => climb(p, V, h), stall(p, rho), 140); return climb(p, V, h); }; if (f(0) < w) return 0; for (let i = 0; i < 44; i++) { const c = (a + b) / 2; if (f(c) > w) a = c; else b = c; } return a; };
  const climbTime = (p, h, n = 200) => { let t = 0; for (let i = 0; i < n; i++) { const z = (i + 0.5) * h / n, { rho } = ATM.at(z), V = top(V => climb(p, V, z), stall(p, rho), 140); t += h / n / climb(p, V, z); } return t; };
  /* ---------- range ---------- */
  const breguet = (eta, E, m0, m1, e = FUEL) => eta * e / G0 * E * log(m0 / m1), electric = (eta, E, share, e) => eta * e / G0 * E * share;
  /* ---------- an airliner in cruise: parabolic polar with the wave drag of Korn and Lock ---------- */
  const JET = { m: 70000, S: 125, b: 34.5, CD0: 0.018, e0: 0.8, kappa: 0.95, sweep: 25 * PI / 180, t: 0.11 };
  const wave = (p, M, CL) => { const c = Math.cos(p.sweep), Mcr = p.kappa / c - p.t / c ** 2 - CL / (10 * c ** 3) - (0.1 / 80) ** (1 / 3); return M > Mcr ? 20 * (M - Mcr) ** 4 : 0; };
  const jet = (p, M, h, m = p.m) => { const a = ATM.at(h), q = 0.7 * a.p * M * M, CL = m * G0 / (q * p.S), w = wave(p, M, CL), D = CD(p, CL) + w; return { CL, CD: D, wave: w, E: CL / D, V: M * a.a }; };
  return { G0, FUEL, cf, mixed, lifting, body, CAR, PARTS, GEAR, LEAK, build, AR, K, CD, speed, lift, drag, best, slow, stall, sink, glide, top, lapse, ideal, power, climb, envelope, ceiling, climbTime, breguet, electric, JET, wave, jet };
})();
if (typeof module !== 'undefined') module.exports = FLY;
