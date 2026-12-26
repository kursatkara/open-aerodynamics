/* Every number quoted in this section, written as {{v:name}}. tools/numbers/ai-agents.js checks them by another route. */
module.exports = ({ FIG, AG }) => {
  const { f, ag } = FIG, v = {}, C = Object.fromEntries(ag.cases().map(c => [c.id, c])), T = k => AG.trust(0.34, 0.95, 0.3, k), p = x => f(100 * x, 0);
  v.D = f(C.none.r.D, 3); v.hand = f(C.none.hand, 3); v.Re = '333\\,000'; v['r.box'] = f(C.box.ratio, 1); v['r.grid'] = p(1 - C.grid.ratio); v['r.phys'] = f(1 / C.physics.ratio, 1); v['r.late'] = f((0.074 / 2e6 ** 0.2 - 1742 / 2e6) / (1.328 / Math.sqrt(2e6)), 1); v['g.grid'] = p(C.grid.grid);
  v['c.20'] = p(AG.chain(0.98, 20)); v['c.30'] = p(AG.chain(0.98, 30)); v['c.90'] = p(AG.chain(0.9, 20)); v['c.80'] = p(AG.chain(0.9, 20, 0.8)); v['c.95'] = p(AG.chain(0.9, 20, 0.95)); v['t.1'] = p(T(1).right); v['t.2'] = p(T(2).right); v['t.3'] = p(T(3).right);
  return v;
};
