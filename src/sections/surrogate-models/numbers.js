/* Every number quoted in this section, written as {{v:name}}. tools/numbers/surrogate-models.js checks them by another route. */
module.exports = ({ FIG, SURR }) => {
  const { f, su } = FIG, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('n', SURR.train.length, 0); put('nt', SURR.test.length, 0); put('lost', SURR.lost.length, 0);
  su.err().forEach(e => { put(`l.q${e.n}`, 1e3 * e.l.quad, 1); put(`l.n${e.n}`, 1e3 * e.l.net, 1); put(`d.q${e.n}`, e.d.quad, 1); put(`d.n${e.n}`, e.d.net, 1); if (e.n > 20) { put(`l.c${e.n}`, 1e3 * e.l.cubic, 1); put(`d.c${e.n}`, e.d.cubic, 1); } });
  { const F = SURR.foils['2412'].find(q => q[0] === 15), z = SURR.nets[SURR.train.length].d.map(N => su.net(N, [15, 0.02, 0.12])); put('o.s', F[2], 0); put('o.lo', Math.min(...z), 0); put('o.hi', Math.max(...z), 0); }
  [[20, 'in'], [40, 'in'], [80, 'out'], [317, 'out']].forEach(([n, w]) => { const o = su.opt(n, w); put(`w.${n}${w}`, o[2], 0); put(`s.${n}${w}`, o[6], 0); put(`a.${n}${w}`, o[3], 1); });
  { const l = SURR.loop; put('i.p', l[1][1], 0); put('i.s', l[1][5], 0); put('i.p2', l[3][1], 1); put('i.s2', l[3][5], 1); }
  { const s = su.split(); put('t.r', s.random[1], 1); put('t.f', s.foil[1], 1); put('t.flo', s.foil[0], 1); put('t.fhi', s.foil[2], 1); }
  return v;
};
