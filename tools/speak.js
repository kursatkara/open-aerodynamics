/* TeX in words, for the names of the answer fields: a screen reader does not read the symbol beside a field, because it is a drawing.
   speak('\\(C_{D,i}\\)') gives "C sub D,i". Only the commands below are known; any other stops the build. */
const WORD = { Delta: 'Delta', Gamma: 'Gamma', Lambda: 'Lambda', Omega: 'Omega', Pi: 'Pi', varepsilon: 'epsilon', varphi: 'phi', partial: 'd', infty: 'infinity', int: 'integral of', arg: 'argument of', ln: 'log of', max: 'max', min: 'min', times: ' times ', cdot: ' times ', langle: 'mean ', rangle: '', circ: ' degrees', '%': '%', cos: 'cos', sin: 'sin' };
const GREEK = 'alpha beta gamma delta epsilon zeta eta theta kappa lambda mu nu xi pi rho sigma tau phi chi psi omega'.split(' '), AFTER = { dot: 'dot', bar: 'bar', overline: 'bar', hat: 'hat' }, PLAIN = ['text', 'mathrm', 'mathbf', 'boldsymbol', 'mathsf', 'mathcal'], SKIP = ['!', ',', 'left', 'right'];
const POWER = { 2: 'squared', 3: 'cubed', '*': 'star', '+': 'plus', '\\circ': 'degrees', "'": 'prime', T: 'transposed' };
function math(tex) {
  const t = tex.match(/\\[a-zA-Z]+|\\[\s\S]|\d+(?:\.\d+)?|[\s\S]/g); let i = 0;
  const group = () => { while (t[i] === ' ') i++; if (t[i] !== '{') return one(); i++; let s = ''; while (t[i] !== '}') { if (i >= t.length) throw new Error(`speak: a } is missing in ${tex}`); s += one(); } i++; return s; };
  const raw = () => { const a = i; group(); return t.slice(a, i).join('').replace(/^\{|\}$/g, ''); };
  function one() {
    const x = t[i++]; if (x === '_') return ` sub ${group().trim()}`; if (x === "'") return ' prime';
    if (x === '^') { const r = raw(); return ' ' + (POWER[r] || POWER[r.replace(/\\mathsf\s*/, '')] || 'to the ' + math(r)) + ' '; }
    if (x === '{') { i--; return group(); } if (x === '/') return ' over '; if (x === '-') return ' minus '; if (x === '=') return ' = '; if (x === '~') return ' ';
    if (x[0] !== '\\') return x; const c = x.slice(1);
    if (AFTER[c]) return ` ${group().trim()} ${AFTER[c]} `; if (PLAIN.includes(c)) return ` ${group().trim()} `; if (c === 'sqrt') return `root of ${group()}`; if (SKIP.includes(c)) return ''; if (c === 'lvert' || c === 'rvert') return '|';
    if (c in WORD) return ` ${WORD[c]} `; if (GREEK.includes(c)) return ` ${c} `; throw new Error(`speak: \\${c} is not known in ${tex}`);
  }
  let s = ''; while (i < t.length) s += one(); return s.replace(/\|([^|]*)\|/g, ' size of $1 ');
}
const speak = s => s.replace(/\\\(([\s\S]*?)\\\)/g, (m, x) => ` ${math(x)} `).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/ ([,.)])/g, '$1').trim();
module.exports = speak;
