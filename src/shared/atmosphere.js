/* ---------- the U.S. Standard Atmosphere, 1976, up to 84.852 km (86 km geometric), and the properties of air ---------- */
/* h = geopotential altitude in m. T in K, p in Pa, rho in kg/m³, a = speed of sound in m/s, mu in Pa·s (Sutherland), path = mean free path in m.
   T is the molecular-scale temperature; above 80 km the kinetic one is lower by up to 0.04%, because the composition begins to change. Needs no other script. */
const ATM = (() => {
  const G0 = 9.80665, R = 287.053, GAM = 1.4, { sqrt, exp, PI } = Math, TOP = 84852;
  // base altitude, temperature there, temperature gradient in K/m
  const LAYERS = [[0, 288.15, -0.0065], [11000, 216.65, 0], [20000, 216.65, 0.001], [32000, 228.65, 0.0028], [47000, 270.65, 0], [51000, 270.65, -0.0028], [71000, 214.65, -0.002]];
  const mu = T => 1.458e-6 * T ** 1.5 / (T + 110.4), sound = T => sqrt(GAM * R * T), path = (T, p) => 8314.32 * T / (sqrt(2) * PI * 6.022169e26 * 3.65e-10 ** 2 * p);
  /* The air of a day that is warmer than the standard by d (in K) at every altitude, with the standard pressure at sea level: a function of h.
     The hydrostatic equation is solved with the warmer air, so the pressure at an altitude differs from the standard as well. */
  function day(d = 0) {
    const law = (i, h) => { const [h0, T0, L] = LAYERS[i], T = T0 + d; return L ? (1 + L * (h - h0) / T) ** (-G0 / (R * L)) : exp(-G0 * (h - h0) / (R * T)); }, base = [101325];
    for (let i = 1; i < LAYERS.length; i++) base[i] = base[i - 1] * law(i - 1, LAYERS[i][0]);
    return h => { let i = 0; while (i < LAYERS.length - 1 && h > LAYERS[i + 1][0]) i++; const [h0, T0, L] = LAYERS[i], T = T0 + d + L * (h - h0), p = base[i] * law(i, h), rho = p / (R * T); return { h, T, p, rho, a: sound(T), mu: mu(T), nu: mu(T) / rho, path: path(T, p), layer: i }; };
  }
  const at = day();
  // the altitude of the standard atmosphere with a given pressure or density; TOP or more means that there is none
  const where = (k, x) => { let a = -5000, b = TOP; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (at(c)[k] > x) a = c; else b = c; } return a; };
  return { G0, R, GAM, TOP, LAYERS, at, day, mu, sound, where, geometric: h => 6356766 * h / (6356766 - h) };
})();
if (typeof module !== 'undefined') module.exports = ATM;
