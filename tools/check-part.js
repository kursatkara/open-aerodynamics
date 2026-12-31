#!/usr/bin/env node
/* Runs one part of the checks: node tools/check-part.js <part>. The parts together are "npm run check"; .github/workflows/check.yml runs them at the
   same time. use-1 to use-3 and ink-1 to ink-3 divide the sections and playgrounds. "built" builds the pages again and compares: docs/ has to belong to src/. */
const { execFileSync } = require('child_process'), path = require('path'), run = (f, ...a) => execFileSync(process.execPath, [path.join(__dirname, f), ...a], { stdio: 'inherit' });
const third = (l, k) => l.filter((_, i) => i % 3 === k - 1), part = process.argv[2] || '', m = /^(use|ink)-([123])$/.exec(part);
const PARTS = { text: ['check-references.js', 'check-numbers.js', 'check-answers.js', 'check-notebooks.js', 'check-search.js', 'check-keep.js'], pages: ['check-pages.js', 'check-finding.js', 'check-home.js', 'check-tools.js'], playgrounds: ['check-playgrounds.js'], toolbox: ['check-toolbox.js'] };
if (m) { const { site, sections, begins, reviews } = require('./build.js'), l = m[1] === 'use' ? [...sections, ...reviews, ...site.playgrounds] : [...sections, ...begins, ...reviews]; run(`check-${m[1]}.js`, ...third(l.map(o => o.slug), +m[2])); }
else if (part === 'built') {
  run('build.js'); const git = (...a) => execFileSync('git', a, { cwd: path.join(__dirname, '..'), encoding: 'utf8' }), l = git('status', '--porcelain', '--', 'docs').trim();
  if (l) { console.error('docs/ was not built from src/. Run "npm run build" and commit docs/ too:\n' + l.split('\n').slice(0, 30).join('\n')); process.exit(1); } console.log('docs/ belongs to src/');
} else if (PARTS[part]) PARTS[part].forEach(f => run(f)); else { console.error(`parts: built, ${Object.keys(PARTS).join(', ')}, use-1 to use-3, ink-1 to ink-3`); process.exit(1); }
