/* Buildings and other bodies with sharp or round edges in the wind, in the browser and in Node. Units: m, s, kg, N. Air density 1.25 kg/m3.
   SHAPES                 cross sections: name -> { cd, st } = drag coefficient and Strouhal number of a long body across a steady wind
   first(h)               lowest natural frequency of a tall building, 46/h (EN 1991-1-4, annex F)
   base(o)                force and moment at the foot from the wind over the height: o = { h, b, U, a, cf }: U at the roof, exponent a, force coefficient
   sway(o)                a building as one oscillator that is pushed across the wind by the vortices:
                          o = { h, b, U, zeta, rhob, st, cl }: damping ratio, mean density of the building, force coefficient of the vortices.
                          Returns f1, fs (shedding), Uc (critical speed), Sc = 4 pi zeta m/(rho b^2), y (amplitude), acc = (2 pi fs)^2 y, peak = y at U = Uc
     lean(o)                how far the roof of the same building moves downwind in the mean wind, m: o = { h, b, U, a, rhob, cf }, a wind with the
                          exponent a and a motion that grows linearly with the height
   All are first estimates: the same force at all heights, no feedback of the motion on the vortices. */
const BLUFF = (() => {
  const { PI, sqrt } = Math, RHO = 1.25, SHAPES = { square: { cd: 2.1, st: 0.12, cf: 1.3 }, round: { cd: 1.2, st: 0.2, cf: 0.7 } }, first = h => 46 / h;
  const base = ({ h, b, U, a, cf }) => { const F = 0.5 * RHO * U * U * b * h * cf / (1 + 2 * a); return { F, M: F * h * (1 + 2 * a) / (2 + 2 * a) }; };
  function sway({ h, b, U, zeta = 0.01, rhob = 200, st = 0.12, cl = 0.3, f1 = first(h) }) {
    const m = rhob * b * b, at = u => { const fs = st * u / b, r = fs / f1; return 0.5 * RHO * u * u * b * cl / (m * (2 * PI * f1) ** 2) / sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2); }, fs = st * U / b, Uc = f1 * b / st, y = at(U);
    return { f1, fs, Uc, Sc: 4 * PI * zeta * m / (RHO * b * b), y, acc: (2 * PI * fs) ** 2 * y, peak: at(Uc), at };
  }
  function lean({ h, b, U, a = 0.2, rhob = 200, cf = 1.3, f1 = first(h) }) { return 0.5 * RHO * U * U * cf * b * h / (2 + 2 * a) / (rhob * b * b * h / 3 * (2 * PI * f1) ** 2); }
  return { RHO, SHAPES, first, base, sway, lean };
})();
if (typeof module !== 'undefined') module.exports = BLUFF;
