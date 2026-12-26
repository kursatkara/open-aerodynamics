/* ---------- the U.S. Standard Atmosphere, 1976, up to 32 km, and the properties of air ---------- */
/* h = geopotential altitude in m. T in K, p in Pa, rho in kg/m³, a = speed of sound in m/s, mu in Pa·s (Sutherland). Needs no other script. */
const ATM = (() => {
  const G0 = 9.80665, R = 287.053, GAM = 1.4, { sqrt, exp } = Math, LAYERS = [[0, 288.15, -0.0065], [11000, 216.65, 0], [20000, 216.65, 0.001]], BASE = [101325];
  const law = (i, h) => { const [h0, T0, L] = LAYERS[i], d = h - h0; return L ? (1 + L * d / T0) ** (-G0 / (R * L)) : exp(-G0 * d / (R * T0)); };
  for (let i = 1; i < LAYERS.length; i++) BASE[i] = BASE[i - 1] * law(i - 1, LAYERS[i][0]);
  const mu = T => 1.458e-6 * T ** 1.5 / (T + 110.4), sound = T => sqrt(GAM * R * T);
  function at(h) { let i = 0; while (i < LAYERS.length - 1 && h > LAYERS[i + 1][0]) i++; const [h0, T0, L] = LAYERS[i], T = T0 + L * (h - h0), p = BASE[i] * law(i, h), rho = p / (R * T); return { h, T, p, rho, a: sound(T), mu: mu(T), nu: mu(T) / rho }; }
  // the altitude of the standard atmosphere with a given pressure or density
  const where = (k, x) => { let a = -2000, b = 32000; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (at(c)[k] > x) a = c; else b = c; } return a; };
  return { G0, R, GAM, at, mu, sound, where, geometric: h => 6356766 * h / (6356766 - h) };
})();
if (typeof module !== 'undefined') module.exports = ATM;
