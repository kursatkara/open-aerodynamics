/* Start here: the numbers of the five pages, calculated in another way than in src/start/start.js. */
module.exports = ({ AF, near, shown, mid, extra }) => {
  const { PI, sin, cos } = Math, r = PI / 180, half = 1.225 / 2; shown('f.T', 833.33); shown('f.glide', 12);
  shown('p.q30', half * 900); near(parseFloat(extra('p.q60').replace(',', '')), half * 3600, 0.5, 'dynamic pressure at 60 m/s'); shown('p.q%', half * 900 / 1013.25); shown('p.ton', 101325 / 9806.65); shown('p.hand', half * 27.7778 ** 2); shown('p.F', half * 27.7778 ** 2 / 50); shown('p.duct', half * (60 ** 2 - 30 ** 2));
  // the wing section with twice the panels: the share of the upper side, from the pressure over x
  const F = AF.panels(AF.naca(0.02, 0.4, 0.12).outline(240)), m = F.at(4 * r).mid, add = up => m.filter(q => q.up === up).reduce((s, q) => s - q.cp * q.c * q.s, 0); shown('w.up', 100 * add(true) / (add(true) + add(false))); near(parseFloat(extra('w.cl')), F.at(8 * r).cl, 0.02, 'lift at 8 degrees');
  near(parseFloat(extra('c.q').replace(',', '')), half * 3025, 0.5, 'dynamic pressure at 55 m/s'); shown('c.S', 16.2); shown('c.cl', 10500 / 16.2 / half / 3025); shown('c.slow', 4 * 10500 / 16.2 / half / 3025); shown('c.max', 1.6347); shown('c.amax', 17.24); shown('c.cd', 0.00811); shown('c.ld', 87.4);
  shown('m.rad', mid(() => 1, 0, 5 * r)); shown('m.cl', 0.5483); shown('m.sin', mid(cos, 0, 5 * r)); shown('m.cos', 1 - mid(sin, 0, 5 * r)); shown('m.err', 100 * (10 * r / mid(cos, 0, 10 * r) - 1)); shown('m.L', 996.19); shown('m.D', 87.16);
};
