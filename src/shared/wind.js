/* Wind near the ground, in the browser and in Node. z in m, speeds in m/s, kappa = 0.40.
   GROUND                 kinds of ground: [name, z0]
   speed(z, o)            mean speed at z from the speed U at the height zr: o = { U, zr, z0, L }; L = Obukhov length, Infinity for a neutral wind
   psi(s)                 correction of the logarithm at s = z/L: Dyer's functions with 5 and 16
   phi(s)                 the slope (kappa z / u*) dU/dz
   alpha(z, z0)           local power-law exponent of the neutral profile = turbulence intensity in EN 1991-1-4 for flat ground
   inner(x, z0)           height of the layer that knows the new ground z0, x behind the change (D. H. Wood, 1982)
   kaimal(n)              f S / u*^2 of the wind along the mean direction, n = f z / U (J. C. Kaimal et al., 1972)
   peak(T, nu)            mean of the largest value of a Gaussian record in units of its rms value (A. G. Davenport, 1964)
   above(x, m, k)         share of the time with more than x, for a Weibull distribution with the mean m and the shape k; cube(k) = <U^3>/<U>^3 */
const WIND = (() => {
  const { log, exp, sqrt, atan, PI } = Math, K = 0.4, GROUND = [['open water', 0.0002], ['short grass', 0.01], ['farmland', 0.05], ['suburb', 0.5], ['city', 1.5]];
  const psi = s => { if (!s) return 0; if (s > 0) return -5 * s; const x = (1 - 16 * s) ** 0.25; return 2 * log((1 + x) / 2) + log((1 + x * x) / 2) - 2 * atan(x) + PI / 2; }, phi = s => (s >= 0 ? 1 + 5 * s : (1 - 16 * s) ** -0.25);
  const shape = (z, z0, L) => log(z / z0) - psi(z / L) + psi(z0 / L), speed = (z, { U = 10, zr = 10, z0 = 0.05, L = Infinity } = {}) => (z <= z0 ? 0 : U * shape(z, z0, L) / shape(zr, z0, L));
  const friction = ({ U = 10, zr = 10, z0 = 0.05, L = Infinity } = {}) => K * U / shape(zr, z0, L), alpha = (z, z0) => 1 / log(z / z0), inner = (x, z0) => 0.28 * z0 * (x / z0) ** 0.8, kaimal = n => 105 * n / (1 + 33 * n) ** (5 / 3), peak = (T, nu) => { const a = sqrt(2 * log(nu * T)); return a + 0.5772 / a; };
  function gamma(x) { if (x < 0.5) return PI / (Math.sin(PI * x) * gamma(1 - x)); x -= 1; const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; let a = g[0]; for (let i = 1; i < 9; i++) a += g[i] / (x + i); const t = x + 7.5; return sqrt(2 * PI) * t ** (x + 0.5) * exp(-t) * a; }
  const scale = (m, k) => m / gamma(1 + 1 / k), above = (x, m, k = 2) => exp(-((x / scale(m, k)) ** k)), density = (x, m, k = 2) => { const c = scale(m, k); return k / c * (x / c) ** (k - 1) * exp(-((x / c) ** k)); }, cube = k => gamma(1 + 3 / k) / gamma(1 + 1 / k) ** 3;
  return { K, GROUND, psi, phi, speed, friction, alpha, inner, kaimal, peak, gamma, above, density, cube };
})();
if (typeof module !== 'undefined') module.exports = WIND;
