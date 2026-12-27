#!/usr/bin/env node
/* Checks the reading of typed answers (src/shared/answer.js): every answer of every problem in the usual ways to write a number, the usual
   slips by name, and entries that are no number. */
const fs = require('fs'), path = require('path'), A = require('../src/shared/answer.js'), SRC = path.join(__dirname, '../src');
const bad = []; let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); }, says = (t, u) => JSON.stringify(A.read(t, u));
const group = (s, c) => { const [, m, a, b] = /^(-?)(\d+)(.*)$/.exec(s); return m + a.replace(/\B(?=(\d{3})+$)/g, c) + b; };
for (const kind of ['sections', 'reviews']) for (const slug of fs.readdirSync(path.join(SRC, kind))) JSON.parse(fs.readFileSync(path.join(SRC, kind, slug, 'practice.json'), 'utf8')).forEach((p, i) => p.parts.forEach((q, j) => {
  const at = `${slug}: problem ${i + 1}, part ${j + 1}: `, { ans: a, tol, unit = '' } = q, s = String(a), [m, e] = a.toExponential().split('e'), sup = [...String(+e)].map(c => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('');
  const ways = [s, s.replace('-', '−'), group(s, ','), group(s, ' '), group(s, '\u202f'), `${m}e${+e}`, `${m}*10^${+e}`, `${m} × 10${sup}`, `${m}x10^(${+e})`, s.replace('.', ','), ` ${s} `, ...(unit ? [`${s} ${unit.replace(/\\\(|\\\)|\\cdot|[{}]/g, '')}`] : [])];
  for (const w of ways) { const r = A.read(w, unit); ok(r.v && A.right(r.v, a, tol), at + `“${w}” is not accepted for ${a} ${unit}: ${says(w, unit)}`); }
  if (!a) return; const wrong = (x, want) => { const r = A.read(String(x), unit), t = r.v && !A.right(r.v, a, tol) ? A.slip(r.v, a, tol, unit) : 'accepted'; ok(want.test(t), at + `${x} for ${a} gives “${t}”`); };
  wrong(-a, /sign/); wrong(a * 180 / Math.PI, /degrees/); wrong(a * Math.PI / 180, /degrees/); wrong(a * 100, /percent/); wrong(a / 100, /percent/); wrong(a * 1000, /1000/); wrong(a / 1000, /1000/); wrong(a * 1e6, /10⁶/);
}));
const reads = [['0,125', '', [0.125]], ['10,819', 'N', [10.819, 10819]], ['1,234,567.5', '', [1234567.5]], ['1.234.567,5', '', [1234567.5]], ['.5', '', [0.5]], ['773.8/2', '', [386.9]], ['386.9/-2', '', [-193.45]], ['-3 / 4', '', [-0.75]], ['1.5E3', '', [1500]], ['10^4', '', [10000]], ['-10^-3', '', [-0.001]], ['5%', '', [0.05]], ['5 %', '%', [5]], ['3 degrees', '°', [3]], ['12 1/s', '1/s', [12]], ['4 m2', 'm²', [4]], ['1.2 × 10⁻³', '× 10⁻³', [1.2]], ['1.2e-3', '× 10⁻³', [0.0012, 1.2]], ['+7', '', [7]], ['386.9 N / m', 'N/m', [386.9]]];
for (const [t, u, want] of reads) { const r = A.read(t, u); ok(r.v && r.v.length === want.length && want.every(w => r.v.some(x => Math.abs(x - w) < 1e-12 * Math.max(1, Math.abs(w)))), `“${t}” [${u}] is read as ${JSON.stringify(r)}`); }
for (const [t, u, why] of [['387 kN/m', 'N/m', 'unit'], ['10 kg', '', 'unit'], ['386.9+100', '', 'number'], ['386.9+3e5', '', 'number'], ['386.9e', '', 'number'], ['386.9e-', '', 'number'], ['386.9/0', '', 'number'], ['60.9*2', '', 'number'], ['60.9.1', '', 'number'], ['1,23,4', '', 'number'], ['12 34', '', 'number'], ['abc', '', 'number'], ['-', '', 'number'], ['2.1/s', '1/s', 'unit'], ['1/2/3', '', 'number'], ['<b>', '', 'number']]) ok(A.read(t, u).why === why, `“${t}” [${u}] gives ${says(t, u)}, not “${why}”`);
if (bad.length) { console.error(bad.slice(0, 40).join('\n') + `\n${bad.length} of ${done}`); process.exit(1); } console.log(`check-answers: ${done} checks passed`);
