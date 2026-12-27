#!/usr/bin/env node
/* Phase speed and growth of the modes S and F along an insulated plate at Mach 6 for one frequency, written to src/shared/modes.js:
   node tools/make-modes.js (a few seconds). The section on receptivity draws them. */
const fs = require('fs'), path = require('path'), MACK = require('../src/shared/mack.js'), F = 1e-4, L = MACK.layer({ M: 6 }), d = L.delta;
// one mode from R0 with the guess a0 along the places Rs, each guess by extrapolation from the two places before
function follow(a0, R0, Rs) {
  let a = MACK.space(L, { R: R0, om: F * R0 }, a0), p = R0, b = null, q = 0; const out = [[R0, a]];
  for (const R of Rs) { const g = b ? [0, 1].map(i => a[i] + (a[i] - b[i]) * (R - p) / (p - q)) : [a[0] * R / p, a[1]], n = MACK.space(L, { R, om: F * R }, g); if (!n || !isFinite(n[0]) || Math.abs(n[0] - g[0]) > 0.02 * g[0]) break; b = a; q = p; a = n; p = R; out.push([R, n]); } return out;
}
const up = (a, b) => Array.from({ length: Math.floor((b - a) / 10) }, (_, i) => a + 10 * (i + 1)), down = (a, b) => up(b - 10, a - 10).reverse();
const both = (a, R0) => [...follow(a, R0, down(R0, 150)).slice(1).reverse(), ...follow(a, R0, up(R0, 2200))].map(([R, a]) => [R, +(F * R / a[0]).toFixed(4), +(-a[1] * d * 1e4).toFixed(0)]);
const S = both([0.12 / 0.92, -0.003], 1230), Q = both([0.0512 / 1.1446, 0.0002], 510);
console.log('S', S[0], S.at(-1), 'F', Q[0], Q.at(-1), 'closest', S.map(s => { const f = Q.find(q => q[0] === s[0]); return f ? [s[0], +Math.abs(s[1] - f[1]).toFixed(4), s[1]] : [0, 9]; }).sort((a, b) => a[1] - b[1])[0]);
require('./seal.js').write(path.join(__dirname, '../src/shared/modes.js'), `/* Written by tools/make-modes.js, not by hand. The modes S and F of the layer on an insulated plate at Mach 6 for the frequency F = 1e-4:\n   [R, phase speed/u_e, growth -al_i delta times 10⁴]. d = delta/l. */\nconst MODES = ${JSON.stringify({ M: 6, F, d: +d.toFixed(3), S, Q })};\nif (typeof module !== 'undefined') module.exports = MODES;\n`);
