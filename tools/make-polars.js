#!/usr/bin/env node
/* Solves the coupled equations of src/shared/viscous.js for the airfoils of the section on viscous-inviscid coupling and writes the
   results into src/shared/polars.js, from which the figures and the playground draw. A solution takes about a second, too long for a
   slider. Only converged solutions are written: where the method finds none, the polar ends.
     node tools/make-polars.js      about two minutes on four cores; run it after a change to viscous.js */
const path = require('path'), fs = require('fs'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
const VI = require('../src/shared/viscous.js'), AF = require('../src/shared/airfoil.js'), D = Math.PI / 180;
const FOILS = { '0012': [0, 0.4, 0.12, 0, 18], '2412': [0.02, 0.4, 0.12, -6, 18], '4412': [0.04, 0.4, 0.12, -8, 18] }, RE = [1e6, 3e6, 6e6], TRIPS = { free: [1, 1], trip: [0.05, 0.05] }, NODES = [160, 140, 180, 120, 200];
const X = Array.from({ length: 26 }, (_, i) => +((1 - Math.cos(Math.PI * i / 25)) / 2).toFixed(4));      // where the distributions are kept
// a side begins at the stagnation point, which can lie on the other side of the nose: look only behind the foremost point
const at = (l, k) => X.map(x => { const nose = l.reduce((m, q, i) => (q.x < l[m].x ? i : m), 0), j = l.findIndex((q, i) => i >= nose && q.x >= x && q.s > 0.004); if (j < 0) return l[l.length - 1][k]; if (!j) return l[0][k]; const a = l[j - 1], b = l[j]; if (b.x - a.x < 1e-9) return b[k]; const f = Math.max(0, (x - a.x) / (b.x - a.x)); return a[k] + f * (b[k] - a[k]); });
const tidy = (l, d) => l.map(x => +x.toFixed(d));
const keep = r => ({ cl: +r.cl.toFixed(4), cm: +r.cm.toFixed(4), cd: +r.cd.toFixed(5), cf: +r.cdf.toFixed(5), xt: tidy(r.xt, 3), up: [tidy(at(r.upper, 'u'), 3), tidy(at(r.upper, 't').map(t => t * 1e4), 2), tidy(at(r.upper, 'H'), 2)], lo: [tidy(at(r.lower, 'u'), 3), tidy(at(r.lower, 't').map(t => t * 1e4), 2), tidy(at(r.lower, 'H'), 2)] });

function polar({ code, Re, trip }) {
  const [m, p, t, a0, a1] = FOILS[code], out = {}, opt = { trips: TRIPS[trip] };
  for (const n of NODES) {
    const A = VI.airfoil(VI.outline(AF.naca(m, p, t), n)), seen = {}; let first = null;
    for (const a of [0, 2, 4, 1, -2]) { const r = A.solve(a * D, Re, opt); if (r.ok) { first = [a, r]; break; } } if (!first) continue;
    for (const dir of [1, -1]) {
      let [a, r] = first; seen[a] = r;
      while (dir > 0 ? a < a1 : a > a0) {      // to the next whole degree, in steps that are halved where the iteration fails
        const goal = Math.round(a + dir); let b = a, q = r, h = 0.5, tries = 0;
        while (Math.abs(goal - b) > 1e-9 && tries < 40) { const c = b + dir * Math.min(h, Math.abs(goal - b)), w = A.solve(c * D, Re, { ...opt, start: q.state }); tries++; if (w.ok && Math.abs(w.cl - q.cl) < 0.25 * Math.max(0.5, Math.abs(c - b)) ) { b = c; q = w; h = Math.min(0.5, 2 * h); } else if ((h /= 2) < 0.03) break; }
        if (Math.abs(goal - b) > 1e-9) { const w = A.solve(goal * D, Re, opt); if (!w.ok) break; q = w; }
        a = goal; r = q; seen[a] = r;
      }
    }
    for (const a in seen) if (+a >= a0 && +a <= a1 && !out[a]) out[a] = keep(seen[a]);
    if (Object.keys(out).length === a1 - a0 + 1) break;
  }
  return out;
}

if (!isMainThread) parentPort.on('message', job => parentPort.postMessage({ job, out: polar(job) }));
else if (process.argv[2] === 'one') { const [, , , code, Re, trip] = process.argv, o = polar({ code, Re: +Re, trip }); for (const a of Object.keys(o).map(Number).sort((a, b) => a - b)) console.log(a, o[a].cl, o[a].cd, o[a].cm, o[a].xt.join(' ')); }
else {
  const jobs = Object.keys(FOILS).flatMap(code => RE.flatMap(Re => Object.keys(TRIPS).map(trip => ({ code, Re, trip })))), data = {}; let left = jobs.length;
  for (let i = 0; i < Math.min(os.cpus().length, jobs.length); i++) {
    const w = new Worker(__filename); const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate(); };
    w.on('error', e => { console.error(e); process.exit(1); });
    w.on('message', ({ job, out }) => { const l = Object.keys(out).map(Number).sort((a, b) => a - b); data[[job.code, job.Re / 1e6, job.trip].join(' ')] = Object.fromEntries(l.map(a => ['a' + a, out[a]])); const miss = []; for (let a = l[0]; a <= l[l.length - 1]; a++) if (!out[a]) miss.push(a); console.log(job.code, job.Re, job.trip, 'from', l[0], 'to', l[l.length - 1], miss.length ? 'without ' + miss : ''); next(); if (!--left) done(); }); next();
  }
  const done = () => { const keys = Object.keys(data).sort(); require('./seal.js').write(path.join(__dirname, '../src/shared/polars.js'), `/* Written by tools/make-polars.js with viscous.js: solutions of the coupled equations. Do not edit.
   POLARS.data['2412 3 free'].a4 = NACA 2412, Re = 3 million, free transition, α = 4°: cl, cm (quarter chord), cd (Squire and Young), cf (friction
   drag), xt = transition on the upper and the lower side, and for each side the speed ue, 10⁴ θ/c and H at the places POLARS.x. */
const POLARS = { x: ${JSON.stringify(X)}, data: {\n${keys.map(k => JSON.stringify(k) + ':' + JSON.stringify(data[k])).join(',\n')}\n} };
if (typeof module !== 'undefined') module.exports = POLARS;\n`); console.log('src/shared/polars.js written'); };
}
