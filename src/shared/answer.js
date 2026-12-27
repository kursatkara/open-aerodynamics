/* Reads what a reader typed as the answer of a problem. No DOM, so that tools/check-answers.js can test it.
   Answer.read(text, unit) gives { v: [every sensible reading] } or { why: 'number' | 'unit' }. "10,819" is read as 10819 and as 10.819, because
   both are usual; the answer counts if one reading is right. The unit of the field may stand behind the number, any other text may not. */
const Answer = (() => {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', { abs, PI } = Math, plain = s => s.replace(/[⁰¹²³⁴-⁹]/g, c => SUP.indexOf(c)).replace(/⁻/g, '-').replace(/⁺/g, '');
  const same = u => plain(u).replace(/[−–—]/g, '-').replace(/\\cdot|\\[()]|[\s{}^*·⋅×.]/g, '').replace(/μ/g, 'µ').replace(/^(deg|degrees?)$/, '°').replace(/^percent$/, '%');
  const power = u => { const q = /10\^?(-?\d+)/.exec(plain(u).replace(/[{}\s]/g, '')); return q ? 10 ** q[1] : 1; };      // of a unit such as "× 10⁻³"
  // digits with separators: the numbers they can mean
  function digits(s) {
    const group = c => new RegExp(`^[1-9]\\d{0,2}([${c}]\\d{3})+$`), out = []; let t = s;
    if (/[ ']/.test(t)) { const [a, ...r] = t.split(/(?=[.,])/); if (r.length > 1 || !group(" '").test(a) || /[ ']/.test(r.join(''))) return []; t = a.replace(/[ ']/g, '') + r.join(''); }
    if (/^(\d+[.,]?\d*|[.,]\d+)$/.test(t)) out.push(+t.replace(',', '.'));
    if (group(',').test(t) || (group('.').test(t) && t.split('.').length > 2)) out.push(+t.replace(/[.,]/g, ''));
    const q = /^(.*)([.,])(\d*)$/.exec(t); if (q && q[1].includes(q[2] === '.' ? ',' : '.') && group(q[2] === '.' ? ',' : '.').test(q[1])) out.push(+`${q[1].replace(/[.,]/g, '')}.${q[3]}`);
    return out;
  }
  const NUM = "([-+]?)\\s*((?:\\d|[.,](?=\\d))(?:[\\d.,]|[ '](?=\\d))*)(?:e([-+]?\\d+))?", ONE = new RegExp(`^${NUM}$`, 'i'), TWO = new RegExp(`^${NUM}\\s*/\\s*${NUM}$`, 'i'), HEAD = new RegExp(`^${NUM}`, 'i');
  const value = ([sign, d, e]) => digits(d.trim()).map(x => (sign === '-' ? -1 : 1) * x * 10 ** (e || 0));
  function number(t) {
    let q = ONE.exec(t); if (q) return value(q.slice(1, 4)); q = TWO.exec(t); if (!q) return [];
    const a = value(q.slice(1, 4)), b = value(q.slice(4, 7)).filter(x => x); return a.flatMap(x => b.map(y => x / y));
  }
  function read(text, unit = '') {
    let t = text.replace(/[−–—]/g, '-').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/’/g, "'").trim(), part = 1; const u = same(unit);
    if (u) { for (let i = 1; i < t.length; i++) if (same(t.slice(i)) === u && (!/^[\d.,-]/.test(t.slice(i)) || t[i - 1] === ' ') && t.slice(0, i).trim()) { const v = read(t.slice(0, i)); if (v.v) return v; } } else if (/%$/.test(t)) { t = t.slice(0, -1).trim(); part = 0.01; }
    t = t.replace(/10([⁻⁺]?[⁰¹²³⁴-⁹]+)/g, (m, e) => `10^${plain(e)}`).replace(/(\d[.,]?)\s*[×x*·⋅]\s*10\s*(?:\^|\*\*)\s*\(?\s*([-+]?\d+)\s*\)?/i, '$1e$2').replace(/^([-+]?)\s*10\s*(?:\^|\*\*)\s*\(?\s*([-+]?\d+)\s*\)?/, '$11e$2').replace(/(\d)\s+(e[-+]?\d)/i, '$1$2');
    const v = number(t).filter(isFinite).map(x => x * part), p = power(unit); if (v.length) return { v: p !== 1 && /\de/i.test(t) ? [...v, ...v.map(x => x / p)] : v };
    const h = HEAD.exec(t), rest = h ? t.slice(h[0].length).trim() : ''; return { why: h && value(h.slice(1, 4)).length && /^[a-zµΩ°%√/]/i.test(rest) && !/^(e|x)[-+\d]*$/i.test(rest) && !/^\/\s*[-+\d]/.test(rest) ? 'unit' : 'number' };
  }
  const near = (x, a, tol) => abs(x - a) <= abs(a) * tol, right = (v, a, tol) => v.some(x => near(x, a, tol));
  // the usual slips, by name; '' if it is none of them
  function slip(v, a, tol, unit = '') {
    if (!a) return ''; if (right(v.map(x => -x), a, tol)) return 'The size is right. Check the sign.';
    const by = k => right(v.map(x => x / k), a, tol), D = 180 / PI; if (by(D)) return 'Too large by a factor of 57.3. Check degrees and radians.'; if (by(1 / D)) return unit === '°' ? 'This looks like radians. The answer is asked in degrees.' : 'Too small by a factor of 57.3. Check degrees and radians.';
    for (let e = 1; e < 10; e++) for (const s of [e, -e]) if (by(10 ** s)) return `The digits are right, but the number is too ${s > 0 ? 'large' : 'small'} by a factor of ${e > 3 ? '10' + [...String(e)].map(c => SUP[c]).join('') : 10 ** e}. Check ${e === 2 ? 'the units, and percent or fraction' : 'the units'}.`;
    return '';
  }
  return { read, right, slip };
})();
if (typeof module !== 'undefined') module.exports = Answer;
