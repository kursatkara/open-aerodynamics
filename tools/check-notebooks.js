#!/usr/bin/env node
/* Checks the results that the published notebooks show: every cell was run, none stopped with an error or a warning, and no table holds nan or inf. A value
   that does not exist needs words that say why. The notebook on the flight deck solves the flow over a step: its lengths are compared with those of the site. */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../notebooks'), bad = []; let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); };
const text = o => [o.text, o.data && o.data['text/plain']].flat(2).filter(Boolean).join(''), out = {};
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.ipynb'))) { let n = 0; out[f] = '';
  for (const c of JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).cells) for (const o of c.outputs || []) { const t = text(o); n++; out[f] += t + '\n'; ok(o.output_type !== 'error', `${f}: a cell stopped with ${o.ename}`); ok(o.name !== 'stderr', `${f}: a warning: ${t.slice(0, 120)}`); const l = t.split('\n').find(l => /(^|[^A-Za-z])(nan|inf)(?![A-Za-z])/i.test(l)); ok(!l, `${f}: a result without a value: ${l}`); }
  ok(n, `${f}: no cell was run`); }
{ const SHIP = new Function('atob', fs.readFileSync(path.join(__dirname, '../src/shared/ship.js'), 'utf8') + ';return SHIP')(atob), t = out['flow-over-a-flight-deck.ipynb'], m = /\{(25: [\d.]+(?:, \d+: [\d.]+)+)\}/.exec(t); ok(m, 'no lengths of the bubble in the notebook on the flight deck');
  if (m) for (const [Re, x] of m[1].split(', ').map(s => s.split(': ').map(Number))) ok(Math.abs(x / SHIP.reattach(Re) - 1) < 0.08, `bubble at Re = ${Re}: ${x} in the notebook, ${SHIP.reattach(Re)} on the site`); ok(/converged: False/.test(t), 'the notebook on the flight deck does not show how an unfinished solution looks'); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-notebooks: ${done} checks passed`);
