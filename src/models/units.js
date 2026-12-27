/* The table of units on the page "Which model may I use?". The factors follow from the exact definitions of foot, pound, standard gravity, inch,
   nautical mile and Btu (International Table). tools/numbers/models.js calculates them in another way. */
const FT = 0.3048, LB = 0.45359237, G = 9.80665, LBF = LB * G, BTU = 1055.05585262, SLUG = LBF / FT;
const digits = (x, n) => { const s = Number(x.toPrecision(n)); return (Math.abs(s) >= 1e4 ? String(Math.round(s)).replace(/\B(?=(\d{3})+$)/g, ',') : s < 1e-4 ? s.toExponential() : s.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(s)))))); };
// [quantity, SI unit, US unit, SI value of one US unit, an example in SI, what it is, the page it comes from or '']
const UNITS = [
  ['Density', 'kg/m³', 'slug/ft³', SLUG / FT ** 3, 1.225, 'air at sea level', 'similarity-and-atmosphere#n-atmosphere'],
  ['Density', 'kg/m³', 'lb/ft³', LB / FT ** 3, 1.225, 'air at sea level', 'similarity-and-atmosphere#n-atmosphere'],
  ['Pressure', 'Pa', 'lb/in² (psi)', LBF / (FT / 12) ** 2, 101325, 'air at sea level', 'similarity-and-atmosphere#n-atmosphere'],
  ['Pressure, wing loading, disk loading', 'N/m²', 'lb/ft²', LBF / FT ** 2, 1000, '', ''],
  ['Wing loading as a mass', 'kg/m²', 'lb/ft²', LB / FT ** 2, 100, '', ''],
  ['Heat flux', 'W/cm²', 'Btu/(ft²·s)', BTU / FT ** 2 / 1e4, 100, '', ''],
  ['Speed', 'm/s', 'ft/s', FT, 100, '', ''],
  ['Speed', 'm/s', 'knots', 1852 / 3600, 100, '', ''],
  ['Speed', 'm/s', 'mph', 5280 * FT / 3600, 100, '', '']
];
module.exports = { UNITS, digits };
