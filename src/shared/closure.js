/* Turbulent channel flow with an eddy viscosity, in wall units (friction velocity 1, viscosity 1, half height Re), and small networks that learn the eddy
   viscosity. Used by the section on learned closures and its playground.
     CLO.cess(Re)          eddy viscosity as a function of y+ after Cess (1958) with the constants of Reynolds and Tiederman (1967): the reference here
     CLO.flow(Re, nut)     [{ y, U, g, nt }] from (1 + nut) dU/dy = 1 - y / Re; g is the slope of U
     CLO.explicit(Re, s)   the same with a given stress s(y) in place of an eddy viscosity
     CLO.learn(kind, Res, h, seed)   network for the eddy viscosity, trained on the reference at the Reynolds numbers Res. kind: 'raw' takes y / h and
                           ln Re and gives ln(1 + nut); 'wall' takes ln y+ and gives nut / (kappa y+ (1 - y / h)); 'both' takes ln y+ and y / h; 'inputs' takes the
                           inputs of 'both' with the output of 'raw', 'law' the inputs of 'raw' with the output of 'both'
     CLO.mixing(Re)        eddy viscosity of the mixing length kappa y+ with van Driest's damping, at most 0.09 Re
     CLO.error(A, B)       root mean square of the difference in U over the height, relative to the bulk velocity of B */
if (typeof module !== 'undefined' && module.exports) { globalThis.NU = require('./numerics.js'); globalThis.MLP = require('./mlp.js'); }
const CLO = (() => {
  const { exp, log, sqrt, max, min } = Math, K = 0.426, A = 25.4, M = 160, KAP = 0.41;
  const grid = Re => { const b = 5 / Math.asinh(1), o = []; for (let i = 0; i <= M; i++) { const s = i / M; o.push(Re * Math.sinh(s * 6) / Math.sinh(6)); } return o; };
  const cess = Re => y => { const e = 1 - y / Re, w = K * Re / 3 * (1 - e * e) * (1 + 2 * e * e) * (1 - exp(-y / A)); return 0.5 * sqrt(1 + w * w) - 0.5; };
  const sum = (Re, slope) => { const Y = grid(Re), o = [{ y: 0, U: 0, g: slope(0) }]; for (let i = 1; i <= M; i++) { const a = Y[i - 1], b = Y[i]; o.push({ y: b, g: slope(b), U: o[i - 1].U + (b - a) / 6 * (slope(a) + 4 * slope((a + b) / 2) + slope(b)) }); } return o; };
  const flow = (Re, nut) => sum(Re, y => (1 - y / Re) / (1 + max(0, nut(y)))).map(q => ({ ...q, nt: max(0, nut(q.y)) })), explicit = (Re, s) => sum(Re, y => 1 - y / Re - s(y));
  const mean = P => P.slice(1).reduce((s, q, i) => s + (q.y - P[i].y) * (q.U + P[i].U) / 2, 0) / P[P.length - 1].y, error = (P, Q) => sqrt(P.slice(1).reduce((s, q, i) => s + (q.y - P[i].y) * ((q.U - Q[i + 1].U) ** 2 + (P[i].U - Q[i].U) ** 2) / 2, 0) / P[P.length - 1].y) / mean(Q);
  const X = { raw: (y, Re) => [2 * y / Re - 1, (log(Re) - 6) / 0.6], wall: y => [(log(max(y, 0.5)) - 3) / 2], both: (y, Re) => [(log(max(y, 0.5)) - 3) / 2, 2 * y / Re - 1] };
  const out = { raw: (y, Re, n) => log(1 + n), wall: (y, Re, n) => n / (KAP * y * (1 - y / Re)), both: (y, Re, n) => n / (KAP * y * (1 - y / Re)) }, back = { raw: (y, Re, z) => exp(min(12, z)) - 1, wall: (y, Re, z) => z * KAP * y * (1 - y / Re), both: (y, Re, z) => z * KAP * y * (1 - y / Re) };
  X.inputs = X.both; out.inputs = out.raw; back.inputs = back.raw; X.law = X.raw; out.law = out.both; back.law = back.both;      // only one of the two changes
  const mixing = Re => y => { const l = min(KAP * y, 0.09 * Re) * (1 - exp(-y / 26)), s = 1 - y / Re; return s <= 0 ? 0 : (sqrt(1 + 4 * l * l * s) - 1) / 2; };
  const memo = {};
  function learn(kind, Res, h = 5, seed = 1) { const key = [kind, Res, h, seed].join(); if (memo[key]) return memo[key]; const I = [], T = []; Res.forEach(Re => { const t = cess(Re); for (let i = 1; i < 30; i++) { const y = 0.6 * (Re * 0.97 / 0.6) ** (i / 29); I.push(X[kind](y, Re)); T.push([out[kind](y, Re, t(y))]); } }); const m = MLP.make([I[0].length, h, 1], seed); MLP.fit(m, I, T, 300, 1e-6); const f = Re => y => (y < 0.5 ? 0 : back[kind](y, Re, MLP.run(m, X[kind](y, Re))[0])); f.miss = sqrt(MLP.loss(m, I, T)); f.m = m; return (memo[key] = f); }
  return { cess, mixing, flow, explicit, learn, error, mean, grid, KAPPA: KAP };
})();
if (typeof module !== 'undefined') module.exports = CLO;
