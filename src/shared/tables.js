/* The tables of the page "Gas Tables" (docs/tables.html and docs/gas-tables.pdf): isentropic flow, normal shocks and the Prandtl–Meyer function for a
   perfect gas with γ = 1.4, from gas.js. TABLES.list = [{ id, title, eq: [TeX, ...], columns: [[TeX, function of M, how it is written]], sheets: [[Mach numbers of
   one block, ...], ...], what }]: a sheet is one printed page, its blocks stand side by side. Only the build and the checks use this file. */
const GAS = require('./gas.js'), G = 1.4, DEG = 180 / Math.PI;
const run = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(4));
const blocks = (l, n) => { const out = []; for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n)); return out; }, sheets = (l, rows, wide) => blocks(blocks(l, rows), wide);
// four digits, and a power of ten below 0.001
const digits = x => { if (!isFinite(x)) return '∞'; if (x === 0) return '0'; if (x === 1) return '1'; if (Math.abs(x) < 1e-3) { const e = Math.floor(Math.log10(x)), m = (x / 10 ** e).toFixed(3); return `${m}×10<sup>−${-e}</sup>`; } return x.toPrecision(4); };
const angle = x => x.toFixed(2), mach = M => (M < 5 ? M.toFixed(2) : M.toFixed(1));
const slow = run(0, 1, 0.02), fast = [...run(1.02, 2, 0.02), ...run(2.05, 3, 0.05), ...run(3.1, 5, 0.1), 6, 7, 8, 10], shock = [...run(1, 3, 0.02), ...run(3.1, 5, 0.1), 6, 7, 8, 10];
const list = [
  { id: 'isentropic', title: 'Isentropic flow', what: 'Static over total values at the Mach number \\(M\\), and the area over the area where \\(M=1\\).', eq: ['\\dfrac{T}{T_0}=\\left(1+\\dfrac{\\gamma-1}{2}M^2\\right)^{-1}', '\\dfrac{p}{p_0}=\\left(\\dfrac{T}{T_0}\\right)^{\\gamma/(\\gamma-1)}', '\\dfrac{\\rho}{\\rho_0}=\\left(\\dfrac{T}{T_0}\\right)^{1/(\\gamma-1)}', '\\dfrac{A}{A^*}=\\dfrac1M\\left[\\dfrac{2}{\\gamma+1}\\left(1+\\dfrac{\\gamma-1}{2}M^2\\right)\\right]^{\\frac{\\gamma+1}{2(\\gamma-1)}}'],
    columns: [['M', M => M, mach], ['p/p_0', M => GAS.pp0(M, G), digits], ['\\rho/\\rho_0', M => GAS.rr0(M, G), digits], ['T/T_0', M => GAS.TT0(M, G), digits], ['A/A^*', M => (M ? GAS.AoAs(M, G) : Infinity), digits]], sheets: [blocks(slow, 26), ...sheets(fast, 47, 2)] },
  { id: 'normal-shock', title: 'Normal shock waves', what: 'Values behind the shock (2) over values ahead of it (1), for the Mach number \\(M_1\\) ahead of the shock. The last column is the pressure at the nose of a Pitot tube over the static pressure ahead of the shock.', eq: ['\\dfrac{p_2}{p_1}=1+\\dfrac{2\\gamma}{\\gamma+1}\\left(M_1^2-1\\right)', '\\dfrac{\\rho_2}{\\rho_1}=\\dfrac{(\\gamma+1)M_1^2}{2+(\\gamma-1)M_1^2}', ' M_2^2=\\dfrac{1+\\frac{\\gamma-1}{2}M_1^2}{\\gamma M_1^2-\\frac{\\gamma-1}{2}}'],
    columns: [['M_1', M => M, mach], ['M_2', M => GAS.nsFromMn(M, G).Mn2, digits], ['p_2/p_1', M => GAS.nsFromMn(M, G).p21, digits], ['\\rho_2/\\rho_1', M => GAS.nsFromMn(M, G).r21, digits], ['T_2/T_1', M => GAS.nsFromMn(M, G).T21, digits], ['p_{0,2}/p_{0,1}', M => GAS.nsFromMn(M, G).p0r, digits], ['p_{0,2}/p_1', M => GAS.nsFromMn(M, G).p0r / GAS.pp0(M, G), digits]], sheets: sheets(shock, 32, 2) },
  { id: 'prandtl-meyer', title: 'Prandtl–Meyer function and Mach angle', what: 'The Prandtl–Meyer function \\(\\nu(M)\\) and the Mach angle \\(\\mu\\), in degrees.', eq: ['\\nu(M)=\\sqrt{\\dfrac{\\gamma+1}{\\gamma-1}}\\,\\arctan\\sqrt{\\dfrac{\\gamma-1}{\\gamma+1}\\left(M^2-1\\right)}-\\arctan\\sqrt{M^2-1}', '\\mu=\\arcsin\\dfrac1M'],
    columns: [['M', M => M, mach], ['\\nu\\,(^\\circ)', M => GAS.nu(M, G) * DEG, angle], ['\\mu\\,(^\\circ)', M => Math.asin(1 / M) * DEG, angle]], sheets: sheets(shock, 42, 3) },
];
module.exports = { list, G };
