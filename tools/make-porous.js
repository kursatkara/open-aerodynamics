#!/usr/bin/env node
/* Growth of waves on a porous plate at Mach 6, insulated (w = 1) and with a cold wall (w = 0.2 of the recovery temperature), written to src/shared/porous.js: node tools/make-porous.js (some seconds on four
   cores). The pores have a fixed size: u_e r/nu_e = 1000 and u_e h/nu_e = 10000, that is r = 50 and h = 500 micrometers at 20 million per
   meter. Rows as in growth.js: for w, the open share phi of the wall and R, the growth -al_i delta (times 10⁴) against s = omega delta/u_e. */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), path = require('path'), fs = require('fs');
const PHI = [0, 0.1, 0.2, 0.3, 0.4], RS = [600, 800, 1000, 1300, 1600, 2000, 2500, 3000], S = Array.from({ length: 31 }, (_, i) => +(1 + 0.1 * i).toFixed(1)), r = 1000, h = 10000, WALLS = [1, 0.2];
if (isMainThread) {
  const jobs = WALLS.flatMap(w => PHI.flatMap(p => RS.map(R => [w, p, R]))), out = {}; let k = 0, left = 4;
  for (let i = 0; i < 4; i++) { const w = new Worker(__filename), next = () => (k < jobs.length ? w.postMessage(jobs[k++]) : (w.terminate(), --left || done())); w.on('message', ([w, p, R, row]) => { out[[w, p, R]] = row; next(); }); next(); }
  const done = () => { const MACK = require('../src/shared/mack.js'), g = Object.fromEntries(WALLS.map(w => [w, { d: +MACK.layer({ M: 6, tw: w < 1 ? w : null }).delta.toFixed(3), g: PHI.map(p => RS.map(R => out[[w, p, R]])) }])), o = { phi: PHI, R: RS, s: S, r, h, set: g }; require('./seal.js').write(path.join(__dirname, '../src/shared/porous.js'), `/* Written by tools/make-porous.js, not by hand. Growth of waves at Mach 6 on a wall with pores of a fixed size, r = u_e r/nu_e and h = u_e h/nu_e,\n   for the wall temperature w (part of the recovery temperature): set[w].g[phi][R][s] = -al_i delta times 10⁴, null where no wave of this kind was found. */\nconst POROUS = ${JSON.stringify(o)};\nif (typeof module !== 'undefined') module.exports = POROUS;\n`); for (const w of WALLS) g[w].g.forEach((q, i) => console.log(w, PHI[i], q[5].join(' '))); };
} else {
  const MACK = require('../src/shared/mack.js');
  parentPort.on('message', ([w, phi, R]) => {
    const L = MACK.layer({ M: 6, tw: w < 1 ? w : null }), d = L.delta;
    // from the middle of the peak outward in small steps, each guess by extrapolation; at the start the open share is raised step by step
    const q = om => ({ R, om, ...(phi ? { por: { phi, r: r / R, h: h / R } } : {}) }), s0 = w < 1 ? 1.8 : 2.3; let a0 = MACK.space(L, { R, om: s0 / d }, [s0 / d / 0.925, w < 1 ? -0.007 : -0.0035]); for (let p = 0.05; p <= phi + 1e-9; p += 0.05) a0 = MACK.space(L, { R, om: s0 / d, por: { phi: p, r: r / R, h: h / R } }, a0);
    const row = Object.fromEntries([[s0.toFixed(1), a0]]); for (const way of [1, -1]) { let a = a0, b = null; for (let i = 1; i <= 110; i++) { const s = s0 + way * 0.02 * i; if (s > 4.01 || s < 0.99) break; const g = b ? [2 * a[0] - b[0], 2 * a[1] - b[1]] : [a[0] * s / (s - way * 0.02), a[1]], n = MACK.space(L, q(s / d), g); if (!n || !isFinite(n[0]) || Math.hypot(n[0] - g[0], n[1] - g[1]) > 0.004) break; b = a; a = n; if (i % 5 === 0) row[s.toFixed(1)] = a; } }
    parentPort.postMessage([w, phi, R, S.map(s => (row[s.toFixed(1)] ? Math.round(-row[s.toFixed(1)][1] * d * 1e4) : null))]);
  });
}
