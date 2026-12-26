/* A small CFD case for the section on agents: the drag of a flat plate from the laminar boundary layer equations, marched in x with an implicit scheme on a
   uniform grid in y. TASK is the right setup. SLIPS are setups with one mistake each; every one of them runs without an error message. */
const AG = (() => {
  const { sqrt, abs, log10 } = Math, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const TASK = { U: 5, L: 1, nu: 1.5e-5, rho: 1.2, sides: 2, H: 0.02, ny: 80, nx: 200 };
  const SLIPS = [
    { id: 'none', name: 'no mistake', set: {} },
    { id: 'unit', name: 'viscosity 10 times too large', set: { nu: 1.5e-4 } },
    { id: 'side', name: 'only one side of the plate', set: { sides: 1 } },
    { id: 'length', name: 'plate of 0.1 m, not 1 m', set: { L: 0.1 } },
    { id: 'grid', name: 'only 5 cells in height', set: { ny: 5 } },
    { id: 'box', name: 'top boundary too near', set: { H: 0.002 } },
    { id: 'physics', name: 'laminar at 30 m/s', task: { U: 30 }, set: { U: 30, H: 0.01 } }];
  // returns the profile at the end of the plate, the drag per unit width, and the largest change left in the last iteration of each step
  function plate(o = {}) {
    const p = { ...TASK, ...o }, { U, L, nu, rho, sides, H, ny, nx } = p, h = H / ny, n = ny + 1; let u = range(n, j => (j ? U : 0)), v = range(n, () => 0), F = 0, res = 0, tau = 0; const wall = u => nu * rho * (ny > 1 ? (4 * u[1] - u[2]) / (2 * h) : u[1] / h);
    for (let i = 1; i <= nx; i++) { const x0 = L * ((i - 1) / nx) ** 2, dx = L * (i / nx) ** 2 - x0, old = u; let w = u.slice(), z = v.slice();
      for (let k = 0; k < 30; k++) { const c = new Float64Array(n), d = new Float64Array(n); d[0] = 0; for (let j = 1; j < ny; j++) { const a = -z[j] / (2 * h) - nu / h / h, b = w[j] / dx + 2 * nu / h / h, e = z[j] / (2 * h) - nu / h / h, r = w[j] * old[j] / dx, m = b - a * c[j - 1]; c[j] = e / m; d[j] = (r - a * d[j - 1]) / m; } const q = new Array(n); q[ny] = U; for (let j = ny - 1; j >= 0; j--) q[j] = d[j] - c[j] * q[j + 1]; let ch = 0; for (let j = 0; j < n; j++) ch = Math.max(ch, abs(q[j] - w[j]) / U); w = q; z = [0]; for (let j = 1; j < n; j++) z[j] = z[j - 1] - h / 2 * ((w[j] - old[j]) + (w[j - 1] - old[j - 1])) / dx; res = ch; if (ch < 1e-10) break; }
      u = w; v = z; tau = wall(u); F += tau * dx; }
    const D = sides * F; return { ...p, y: range(n, j => j * h), u, D, res, Re: U * L / nu, tau, cf: F / (0.5 * rho * U * U * L) };
  }
  const blasius = o => { const p = { ...TASK, ...o }; return 1.328 / sqrt(p.U * p.L / p.nu) * 0.5 * p.rho * p.U ** 2 * p.L * p.sides; };
  // fully turbulent plate, one-fifth power law
  const turbulent = o => { const p = { ...TASK, ...o }; return 0.074 / (p.U * p.L / p.nu) ** 0.2 * 0.5 * p.rho * p.U ** 2 * p.L * p.sides; };
  /* Each check for one setup. The Reynolds number and the formula use the values of the task, as a person would who reads the request. */
  function review(s) {
    const t = { ...TASK, ...s.task }, r = plate(s.set), ny = r.ny, g = plate({ ...s.set, ny: 2 * ny }), b = plate({ ...s.set, H: 2 * r.H, ny: 2 * ny }), Re = t.U * t.L / t.nu, truth = Re > 5e5 ? turbulent(s.task) : blasius(s.task), hand = blasius(s.task);
    return { ...s, r, truth, hand, ratio: r.D / truth, grid: g.D / r.D - 1, box: b.D / r.D - 1, reAsked: Re, found: { residual: r.res > 1e-8, grid: abs(g.D / r.D - 1) > 0.05, box: abs(b.D / r.D - 1) > 0.05, reynolds: abs(r.Re / Re - 1) > 0.05 || Re > 5e5, hand: abs(r.D / hand - 1) > 0.05 } };
  }
  // chance that a result is right after k independent checks: base = share of right results, keep = right ones that pass, slip = wrong ones that pass
  const trust = (base, keep, slip, k) => { const a = base * keep ** k, b = (1 - base) * slip ** k; return { right: a / (a + b), pass: a + b }; };
  // a chain of n steps, each right with probability p; each mistake is found with probability c and then repaired with probability p
  const chain = (p, n, c = 0) => (p + (1 - p) * c * p) ** n;
  return { turbulent, review, TASK, SLIPS, plate, blasius, trust, chain, range };
})();
if (typeof module !== 'undefined') module.exports = AG;
