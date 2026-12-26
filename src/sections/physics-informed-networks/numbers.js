/* Every number quoted in this section, written as {{v:name}}. tools/numbers/physics-informed-networks.js checks them by another route. */
module.exports = ({ FIG }) => {
  const { f, pi } = FIG, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, ten = x => { const e = Math.floor(Math.log10(x)); return `${f(x / 10 ** e, 0)}\\cdot10^{${e}}`; };
  put('h.ex', pi.exact(0.5, 0.5), 3); put('b.err', pi.bad().err, 2); v['b.loss'] = ten(pi.bad().loss); { const M = pi.MISS(); put('m.45', M.find(q => q.n === 45).err, 3); }
  { const c = pi.cost(); v['c.err'] = ten(c.err); put('c.N', c.N, 0); put('c.fd30', c.fd30, 3); v['c.fd'] = ten(c.fd); v['c.pinn'] = ten(c.pinn); put('c.r', Math.round(c.pinn / c.fd / 100) * 100, 0); }
  { const t = pi.trials(); ['zeta', 'direct'].forEach(k => { put(`t.${k}`, t[k][0], 3); put(`t.${k}s`, t[k][1], 3); }); }
  { const w = pi.weight(); put('w.lo', w.find(q => q[0] === -4)[1], 2); put('w.hi', w.find(q => q[0] === 6)[1], 2); }
  return v;
};
