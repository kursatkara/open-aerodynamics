/* Lift-to-drag ratio of the NACA 4412 with free transition, computed with the coupled method of viscous.js (tools/make-polars.js) at whole degrees:
   Re = 6 million is the expensive source, Re = 3 million the cheap one. Used by the section on Gaussian processes and its playground.
     GLIDE.dear = [[α in degrees, L/D], ...] from -6 to 12, GLIDE.cheap = the same from -8 to 15; GLIDE.low(a) = the cheap source as a function
     GLIDE.y(a) = L/D of the expensive source at a whole degree
     GLIDE.one(X, fixed), GLIDE.two(X, fixed) = models after runs at the angles X, with the largest likelihood; fixed = { l, s } or one of them */
if (typeof module !== 'undefined' && module.exports) globalThis.GP = require('./gauss.js');
const GLIDE = (() => {
  const dear = [[-6,-29.4], [-5,-12.6], [-4,5.5], [-3,24.4], [-2,43.8], [-1,63.6], [0,83.9], [1,104], [2,122.9], [3,141.4], [4,155.5], [5,151.4], [6,139.5], [7,132.9], [8,129.7], [9,127], [10,124], [11,120.5], [12,116.4]], cheap = [[-8,-49.8], [-7,-38.7], [-6,-25.9], [-5,-11], [-4,5.5], [-3,22.8], [-2,40.6], [-1,58.9], [0,77], [1,97.4], [2,118.6], [3,147.1], [4,153.4], [5,146.6], [6,133.5], [7,121], [8,114.7], [9,111.3], [10,107.9], [11,104.2], [12,100], [13,93.3], [14,89.3], [15,81]];
  const E = 1, y = a => dear.find(q => q[0] === a)[1], spline = GP.fit(cheap.map(q => q[0]), cheap.map(q => q[1]), { l: 1.5, s: 50, e: 0.05, mean: 80 }), low = a => spline.at(a).m, steps = (a, b, n) => Array.from({ length: n }, (_, i) => a * (b / a) ** (i / (n - 1))), seen = {};
  const keep = (key, f) => seen[key] || (seen[key] = f());
  const one = (X, { l, s } = {}) => keep(['one', X, l, s].join('|'), () => { const v = X.map(y); return GP.best(X, v, { l: l ? [l] : steps(1.5, 15, 40), s: s ? [s] : steps(10, 200, 40) }, { e: E, mean: v.reduce((a, b) => a + b, 0) / v.length }); });
  const two = (X, { l, s } = {}) => keep(['two', X, l, s].join('|'), () => { const v = X.map(y); let b = null; for (const a of l ? [l] : steps(1.5, 15, 30)) for (const c of s ? [s] : steps(2, 40, 30)) { const t = Object.assign(GP.two(X, v, low, { l: a, s: c, e: E }), { l: a, s: c }); if (!b || t.lml > b.lml) b = t; } return b; });
  function test(h, X) { const R = dear.filter(q => !X.includes(q[0])), d = R.map(q => { const { m, v } = h.at(q[0]); return [m - q[1], Math.sqrt(v + E * E)]; }); return { n: R.length, rms: Math.sqrt(d.reduce((s, q) => s + q[0] ** 2, 0) / R.length), hit: d.filter(q => Math.abs(q[0]) < 2 * q[1]).length }; }
  return { dear, cheap, y, low, one, two, test, E };
})();
if (typeof module !== 'undefined') module.exports = GLIDE;
