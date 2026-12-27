#!/usr/bin/env node
/* Writes src/shared/growth.js: the growth of waves in laminar layers at high Mach number, from src/shared/mack.js. Run after a change there:
   node tools/make-growth.js (about ten minutes on four cores), or with the word cone only the part on the cone. The figures interpolate in it, because one point takes 20 to 50 ms. */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), path = require('path'), fs = require('fs'), M = require('../src/shared/mack.js');
const TE = 60, MS = Array.from({ length: 11 }, (_, i) => 3 + i / 2), WS = [0.2, 0.4, 0.6, 0.8, 1], RS = [400, 600, 800, 1000, 1300, 1600, 2000, 2500, 3000], SS = Array.from({ length: 45 }, (_, i) => +(0.2 + i / 10).toFixed(1)), LOW = -0.08;
// the wave that grows most at one frequency, from many first guesses; phase speeds above that of the stream belong to the fast sound waves
const fits = (L, om, a) => a && a[0] > 0 && om / a[0] > 0.2 && om / a[0] < 0.995 && Math.abs(a[1]) * L.delta < 0.12;
function best(L, q, seeds) { let b = null; for (const s of seeds) { const a = M.space(L, q, s); if (fits(L, q.om, a) && (!b || a[1] < b[1])) b = a; } return b; }
const guesses = (om, cs) => cs.flatMap(c => [-0.002, 0.002].map(i => [om / c, i]));
/* all waves of one layer over the frequency: roots at some frequencies, each followed up and down in small steps. Returns the largest growth at the
   frequencies ss (multiples of the step ds) and the complex wave numbers. oblique = tangent of the angle, for a phase speed of 0.8 */
function follow(L, R, starts, cs, ss, { oblique = 0, por, ds = 0.02 } = {}) {
  const top = Math.max(...ss), low = Math.min(...ss), n = s => Math.round(s / ds), g = {}, al = {}, seen = [], q = s => ({ R, om: s / L.delta, be: oblique * s / L.delta / 0.8, por });
  for (const s0 of starts) for (const z of guesses(s0 / L.delta, cs)) { const a = M.space(L, q(s0), z); if (!fits(L, s0 / L.delta, a)) continue; if (seen.some(t => t[n(s0)] && Math.hypot(t[n(s0)][0] - a[0], t[n(s0)][1] - a[1]) < 1e-4)) continue; const t = { [n(s0)]: a }; seen.push(t);
    for (const d of [1, -1]) { let i = n(s0), x = a, was = null; for (;;) { i += d; const s = i * ds; if (s > top + 1e-9 || s < low - 1e-9) break; const x1 = was ? [2 * x[0] - was[0], 2 * x[1] - was[1]] : [x[0] * i / (i - d), x[1]], y = M.space(L, q(s), x1); if (!fits(L, s / L.delta, y) || Math.hypot(y[0] - x1[0], y[1] - x1[1]) > 0.02 * x1[0]) break; t[i] = y; was = x; x = y; } } }
  for (const s of ss) for (const t of seen) { const a = t[n(s)]; if (a && !(-a[1] * L.delta <= g[s])) { g[s] = -a[1] * L.delta; al[s] = a; } } return { g, al };
}
function curve(L, R, por) { const { g } = follow(L, R, [0.4, 1, 1.6, 2.2, 2.8, 3.4], [0.6, 0.75, 0.86, 0.92], SS, { por }); return SS.map(s => (g[s] == null ? LOW : Math.max(LOW, g[s]))); }
/* the largest growth at R = 1500 against the Mach number, along the stream and for oblique waves; insulated wall, total temperature 311 K
   as long as the stream is above 50 K, as in the calculations of L. M. Mack */
function mach(Mn) {
  const Te = Math.max(50, 311 / (1 + 0.2 * Mn * Mn)), L = M.layer({ M: Mn, Te }); let first = [0, 0, 0], flat = [0, 0], sec = [0, 0];
  const list = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(2));
  for (const p of [0, 40, 50, 60, 65, 70, 74, 78, 82]) { const r = follow(L, 1500, p ? [0.12, 0.4, 1] : [0.06, 0.4, 1, 1.8, 2.4, 3], p ? [0.35, 0.5, 0.65, 0.8] : [0.5, 0.75, 0.86, 0.92], p ? list(0.02, 1.5, 0.02) : list(0.02, 4, 0.02), { oblique: Math.tan(p * Math.PI / 180) }); for (const k in r.g) { const s = +k, g = r.g[k], ang = Math.atan(Math.tan(p * Math.PI / 180) * s / L.delta / 0.8 / r.al[k][0]) * 180 / Math.PI; if (!p && s > split(L)) { if (g > sec[0]) sec = [g, s]; } else { if (!p && g > flat[0]) flat = [g, s]; if (g > first[0]) first = [g, s, ang]; } } }
  return { M: Mn, Te, delta: L.delta, first, flat, sec };
}
// the first and the second mode are told apart by the frequency; the second begins where the wave is about twice as long as the layer is thick
const split = L => (L.M < 3.6 ? 9 : 1.35);
/* N factors on a sharp cone of 5 degrees at Mach 6, insulated: at the edge of the layer M = 5.585 and T = 72 K; Pr = 0.70. Steps of 20 in R */
function cone() {
  const L = M.layer({ M: 5.585, Te: 72, Pr: 0.7 }), Fs = [0.5, 0.6, 0.64, 0.68, 0.7, 0.72, 0.74, 0.76, 0.78, 0.8, 0.85, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.75, 2], Rs = Array.from({ length: 111 }, (_, i) => 300 + 20 * i), N = Fs.map(F => { let a = null, n = 0, was = 0; return Rs.map((R, i) => { const om = F * 1e-4 * R, b = best(L, { R, om }, [...(a ? [[a[0] * R / (R - 20), a[1]]] : []), ...(a && i % 5 ? [] : guesses(om, [0.6, 0.8, 0.9, 0.94]))]); a = b; const v = b ? -6 * b[1] : -0.03; if (n > 0 || v > 0) n = Math.max(0, n + 10 * (v + was)); was = v; return +n.toFixed(2); }); });
  return { M: 5.585, Te: 72, Pr: 0.7, d: +L.delta.toFixed(3), F: Fs, R: [Rs[0], 20, Rs.length], N };
}
if (process.argv[2] === 'cone') { const file = path.join(__dirname, '../src/shared/growth.js'), t = fs.readFileSync(file, 'utf8').replace(/,"cone":.*?\]\]\}/, ''); require('./seal.js').write(file, t.replace(/\};\nif \(typeof/, () => `,"cone":${JSON.stringify(cone())}};\nif (typeof`)); process.exit(0); }
if (!isMainThread) { parentPort.on('message', j => parentPort.postMessage({ j, r: j.mach ? mach(j.mach) : curve(M.layer({ M: j.M, Te: TE, tw: j.w === 1 ? null : j.w }), j.R) })); } else {
  const jobs = [...MS.flatMap(m => WS.flatMap(w => RS.map(R => ({ M: m, w, R })))), ...[1.3, 1.6, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10].map(m => ({ mach: m }))], total = jobs.length, G = {}, F = []; let done = 0;
  const end = () => { const S = {}; for (const m of MS) for (const w of WS) { const L = M.layer({ M: m, Te: TE, tw: w === 1 ? null : w }); S[`${m},${w}`] = { d: +L.delta.toFixed(3), D: +L.dstar.toFixed(3), T: +L.Tw.toFixed(3), g: RS.map(R => G[[m, w, R]].map(x => Math.round(x * 1e4))) }; } F.sort((a, b) => a.M - b.M);
    require('./seal.js').write(path.join(__dirname, '../src/shared/growth.js'), `/* Written by tools/make-growth.js, not by hand. Growth of waves in laminar layers on a plate: g = -al_i delta (times 10⁴) of the wave along the stream that\n   grows most, for the Mach number M, the wall temperature w (part of the recovery temperature), R = sqrt(Re_x) and s = omega delta/u_e; Te = 60 K, Pr = 0.72.\n   d, D: thickness and displacement thickness, T: wall temperature/T_e. mach: largest growth at R = 1500 against M: [g, s, angle].\n   cone: N factors on a sharp cone for the frequencies F (times 10⁴), R from the first value in equal steps; there Re_x = 3 R². */\nconst GROWTH = ${JSON.stringify({ M: MS, w: WS, R: RS, s: SS, low: LOW, set: S, mach: F.map(q => JSON.parse(JSON.stringify(q, (k, v) => (typeof v === 'number' ? +v.toPrecision(4) : v)))), cone: cone() }).replace(/"(\d[^"]*)":\{"d"/g, '\n"$1":{"d"')};\nif (typeof module !== 'undefined') module.exports = GROWTH;\n`); process.exit(0); };
  jobs.reverse(); for (let i = 0; i < Math.min(4, require('os').cpus().length); i++) { const w = new Worker(__filename), next = () => { const j = jobs.pop(); if (j) w.postMessage(j); }; w.on('message', ({ j, r }) => { if (j.mach) F.push(r); else G[[j.M, j.w, j.R]] = r; if (++done % 50 === 0) console.log(done, 'of', total); if (done === total) end(); else next(); }); w.on('error', e => { console.error(e); process.exit(1); }); next(); }
}
