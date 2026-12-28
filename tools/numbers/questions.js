/* The numbers typed in the questions "Before you read" (concepts.json), calculated a second time from closed forms.
   Each line: the words that stand in the questions, the calculated value, the typed one and the tolerance. */
const { sqrt, exp, PI } = Math, G = 1.4, STP = 9.80665 / 287.05287;
const p = h => (h <= 11 ? (1 - 6.5 * h / 288.15) ** (STP / 0.0065) : (216.65 / 288.15) ** (STP / 0.0065) * exp(-STP * 1000 * (h - 11) / 216.65)), T0 = M => 216.65 * 0.2 * M * M; // standard atmosphere, stagnation rise at 11 km
const rho = M => (G + 1) * M * M / (2 + (G - 1) * M * M), pg = M => 1 / sqrt(1 - M * M);
const bayes = (P, hit, fa) => ({ t: 1000 * P * hit, f: 1000 * (1 - P) * fa });
module.exports = {
  'similarity-and-atmosphere': [['It falls to about one half', p(5.5), 0.5, 0.01], ['near 16 km', p(16), 0.1, 0.004], ['needs a little more height to halve', p(6.6) / (1 - 6.5 * 6.6 / 288.15), 0.5, 0.01]],
  'wind-tunnels-and-measurement': [['about 40%', 100 * (sqrt(2) - 1), 40, 2], ['It is halved', sqrt(25 / 100), 0.5, 0]],
  'thin-airfoil-theory': [['0.11 per degree', 2 * PI * PI / 180, 0.11, 0.001]],
  'isentropic-flow': [['almost 30 degrees', T0(0.8), 28, 0.5]],
  'normal-shock-waves': [['about six times', rho(1e4), 6, 1e-3], ['near Mach 1.6', rho(1.6), 2, 0.05]],
  'transonic-flow': [['about a fifth', pg(0.6) / pg(0.3) - 1, 0.2, 0.01]],
  'dynamic-mode-decomposition': [['20 Hz', Math.abs(120 - 100 * Math.round(120 / 100)), 20, 0], ['more than a hundred times', 1.1 ** 50 > 100, true, 0]],
  'bayesian-estimation': [['4 to 1', (10 / 5) ** 2, 4, 0], ['19 are true alarms', bayes(0.02, 0.95, 0.05).t, 19, 1e-9], ['49 are false ones', bayes(0.02, 0.95, 0.05).f, 49, 1e-9], ['more than one in four', 19 / (19 + 49), 0.28, 0.005]],
  'airplane-drag': [['0.0275 with all details and 0.0166 without', 100 * (1 - 166 / 275), 40, 1], ['25% less drag', 100 * (1 - 0.018 / 0.024), 25, 1e-9], ['About a fifth', 10500 ** 2 / (PI * 0.78 * 121 * (0.6125 * 55 * 55) ** 2) / 0.547, 0.2, 0.01]],
  'airplane-performance': [['which is 13 for the airplane', sqrt(PI * 0.78 * 121 / 16.2 / 0.027) / 2, 13, 0.05], ['about 60 times', 43 / 0.72, 60, 0.5], ['down to about 24', 43 * 0.3 / 0.72 / 0.75, 24, 0.2], ['The formula gives 68%', 100 * 9.81e6 / (0.8 * 9e5 * 20), 68, 0.2], ['about 50 times smaller', 43 / 0.9, 48, 2]],
  'flat-plate-incompressible': [['is twice as thick', sqrt(40 / 10), 2, 0], ['14% above Blasius', 410 / (10 * 4.91 / 1.7208), 14, 0.5], ['seven times as fast', 1.004e-6 * 998.2 * 4182 / 0.598, 7, 0.05], ['0.4696', sqrt(2) * 0.332057, 0.4696, 5e-5]],
  'flat-plate-compressible': [['About 273 K', 61.584 * (1 + 0.846 * 4.05), 273, 0.5], ['311 K, the stagnation', 61.584 * 5.05, 311, 0.05], ['about 1550 K', 220 * (1 + 0.837 * 7.2), 1550, 5], ['gives 3.4% here', 0.14 * 20.25 / sqrt(19.25) * 10.495 / 2, 3.4, 0.05]],
  'data-assimilation': [['16 to 9', 0.4 ** 2 / 0.3 ** 2, 16 / 9, 1e-9]],
};
