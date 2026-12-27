#!/usr/bin/env node
/* Checks the rank of the search (src/shared/find.js) on questions as readers write them, against the built list of pages.
   The questions in search-questions.json come from an outside review of the site; each names the page that answers it. */
const fs = require('fs'), path = require('path'), vm = require('vm'), Find = require('../src/shared/find.js'), OUT = path.join(__dirname, '../docs/assets/'), box = { window: {} };
for (const f of ['search.js', 'search-text.js']) vm.runInNewContext(fs.readFileSync(OUT + f, 'utf8'), box);
const list = Find.prepare(box.window.OASEARCH), texts = {}; for (const k in box.window.OATEXT) texts[k] = Find.clean(box.window.OATEXT[k]);
const { long, short } = JSON.parse(fs.readFileSync(path.join(__dirname, 'search-questions.json'), 'utf8')), page = u => u.replace('.html', '').split('#')[0], bad = []; let n = 0;
const ok = (c, t) => { n++; if (!c) bad.push(t); }, places = long.map(([q, u]) => { const l = Find.find(q, list, texts).hits.map(o => page(o.r[1])); return [q, l.indexOf(page(u)), l.length]; });
const near = places.filter(p => p[1] >= 0 && p[1] < 3).length, none = places.filter(p => !p[2]).length;
ok(near >= Math.round(0.85 * long.length), `only ${near} of ${long.length} questions have their page among the first three`); ok(!none, `${none} questions find nothing`);
for (const [q, u] of short) { const r = Find.find(q, list, texts).hits[0]; ok(r && r.r[1].replace('.html', '') === u, `the search for “${q}” leads to ${r ? r.r[1] : 'nothing'}, not to ${u}`); }
ok(!Find.find('zzzz', list, texts).hits.length, 'the search finds a word that is not there'); ok(Find.find('reynolds nubmer', list, texts).mean === 'reynolds number', 'a misspelled word is not corrected');
bad.forEach(t => console.log('✗ ' + t)); console.log(bad.length ? `check-search: ${bad.length} of ${n} failed` : `check-search: ${n} checks passed (${near} of ${long.length} questions in the first three)`); process.exit(bad.length ? 1 : 0);
