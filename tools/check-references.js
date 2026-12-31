#!/usr/bin/env node
/* Run without a build: node tools/check-references.js */
const assert = require('node:assert/strict'), onePaper = require('./references.js');
const section = { slug: 'test-section' }, bullet = t => `<ul class="refs"><li>${t}</li></ul>`;
let checks = 0;
function check(src, valid) {
  const run = () => onePaper(section, src);
  if (valid) assert.doesNotThrow(run, src);
  else assert.throws(run, /^Error: test-section: a reference needs a bullet of its own and a title: .+/, src);
  checks++;
}

const a = 'K. Kara et al., AIAA Paper 2020-0771, 2020.';
const b = 'R. A. Mitcheltree et al., AIAA Paper 97-3658, 1997.';
const paper = 'K. Kara et al., “Hover predictions using a high-order discontinuous Galerkin off-body discretization,” AIAA Paper 2020-0771, 2020.';
const journal = 'A. Kassem et al., “Bayesian framework for estimating dynamic stability derivatives in 6-DoF blunt-body entry vehicles,” <i>Aerospace Science and Technology</i> 167, 110646, 2025.';
const preprint = 'D. Jennings et al., “An end-to-end quantum algorithm for nonlinear fluid dynamics with bounded quantum advantage,” arXiv:2512.03758, 2025';
const published = preprint + '; published in <i>PRX Quantum</i> 7, 033060, 2026.';
const extra = 'B. Author, <i>Another Journal</i> 7, 10, 2020.';
for (const t of [
  paper, journal, preprint + '.', published, journal + ' Conference version: AIAA Paper 2025-0677.',
  'A. Author, <i>Volume I; Theory, Examples and Data</i>, Springer, 2001.',
  'C. Sanavio and S. Succi, “Lattice Boltzmann–Carleman quantum algorithm and circuit for fluid flows at moderate Reynolds number,” <i>AVS Quantum Science</i> 6, 023802, 2024. <a href="https://arxiv.org/abs/2310.17973">arXiv:2310.17973</a>.',
  'A. Author, “Which model?” <i>Soaring</i> 18(2), 8, 1954. See the page “Flight”.',
  'A. Author, “AIAA Paper 97-3658 revisited; Part II, results,” <a href="paper">AIAA Paper 2005-5</a>, 2005.',
  'A. Author, “Test,” <i>International Conference on Machine Learning</i>, 2024.',
  'A. Author, “Test,” 39th European Rotorcraft Forum, paper 90, 2013.',
  'D. Hummel, “On the vortex formation over a slender wing at large angles of incidence,” AGARD CP-247, paper 15, 1979.',
  'A. Author, “Test,” <a href="report">NASA TN D-3767</a>, 1966.',
  'A. Author, “Test,” NACA Report 824, 1945.',
  'A. Author, “Test,” in <i>Collected Papers</i>, Springer, 2011.',
  'J. D. Anderson, <i>Fundamentals of Aerodynamics</i>, McGraw-Hill.',
  'K. Parcero et al., <i>Planetary Mission Entry Vehicles Quick Reference Guide</i>, version 4.1, NASA/SP-20230010341, 2023.',
  '<b>Playground:</b> <a href="lesson">Build a flow</a>.',
  '<a href="other">Another lesson</a>: more about wind.'
]) check(bullet(t), true);

for (const t of [
  'A. Author, “Test,” AIAA Papers 2020-0771 and 97-3658.',
  a, b, a + '; ' + b, paper + '; ' + b, b + '; ' + paper, paper + ' and AIAA Paper 97-3658',
  journal + ' ' + a, a + ' ' + journal, paper + ' ' + journal, journal + ' ' + extra,
  extra, 'A. Author, arXiv:2512.03758, 2025.', preprint + ' and arXiv:2511.13072.',
  published + ' ' + extra, published + ' ' + a, journal + ' Conference version: AIAA Paper 2025-0677. ' + b,
  'A. Author, <a href="paper">AIAA&nbsp;Paper\n2007-945</a>, 2007.',
  'A. Author, “ ,” AIAA Paper 2020-0771.', 'A. Author, Missing opening quote,” AIAA Paper 97-3658.',
  'A. Author, NASA TM 4074, 1988.', 'A. Author, <a href="report">NACA Report 824</a>, 1945.',
  'A. Author, <i>International Conference on Learning Representations</i>, 2015.',
  'A. Author, in W. Editor (ed.), <i>Collected Papers</i>, 2011.',
  'A. Author, “First,” “Second,” AIAA Paper 2020-0771.'
]) check(bullet(t), false);
check(`<ul class="other"><li>${a}</li></ul><ul class="refs"><li>${paper}</li><li>${journal}</li></ul>`, true);
check(bullet(journal) + `<ul id="more" class='compact refs'><li id="next">${b}</li></ul>`, false);
console.log(`check-references: ${checks} checks passed`);
