/* The page "Which model may I use?": its table of units against values of standard references, which are given in both systems (U.S. Standard
   Atmosphere 1976: 0.0023769 slug/ft3, 2116.22 lb/ft2; standard atmosphere 14.6959 psi; NIST SP 811 for the rest). The numbers of the
   other tables are those of the sections; the build compares them. */
module.exports = ({ near }) => {
  const { UNITS, digits } = require('../../src/models/units.js'), k = (a, b) => UNITS.find(r => r[1] === a && r[2].startsWith(b))[3], same = (a, b, t) => near(a / b, 1, 3e-5, t);
  same(1.225 / k('kg/m³', 'slug'), 0.00237690, 'density in slug/ft³'); same(1.225 / k('kg/m³', 'lb'), 0.0764744, 'density in lb/ft³'); same(101325 / k('Pa', 'lb/in'), 14.6959, 'pressure in psi'); same(101325 / k('N/m²', 'lb/ft'), 2116.22, 'pressure in lb/ft²');
  same(k('kg/m²', 'lb/ft'), 4.88243, 'loading in kg/m²'); same(k('W/cm²', 'Btu'), 1.135653, 'heat flux'); same(k('m/s', 'knots'), 1.150779 * k('m/s', 'mph'), 'knots and mph'); same(k('m/s', 'mph'), 0.44704, 'mph'); same(k('m/s', 'ft/s'), 12 * 0.0254, 'ft/s');
  // a slug under one pound of force: 32.174 pounds of mass
  same(k('kg/m³', 'slug') / k('kg/m³', 'lb'), 32.17405, 'slug and pound');
  const D = { 0: '0.002377', 1: '0.07647', 2: '14.70', 3: '20.89', 4: '20.48', 5: '88.06', 6: '328.1', 7: '194.4', 8: '223.7' }; UNITS.forEach((r, i) => near(parseFloat(digits(r[4] / r[3], 4)), parseFloat(D[i]), 1e-9, `the example in ${r[2]}`));
};
