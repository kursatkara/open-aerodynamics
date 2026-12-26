/* A city seen from above its roofs, in the browser and in Node.
   canopy(lp, lf, o)      displacement height d/h and roughness length z0/h from the plan and frontal area densities (R. W. Macdonald,
                          R. F. Griffiths and D. J. Hall, 1998): o = { A, beta, cd }, for staggered cubes 4.43, 1, 1.2
   renew(sw)              largest exchange velocity at a roof with the rms value sw of the vertical velocity: sw/sqrt(2 pi)
   rib(h, dT, T, U)       bulk Richardson number, positive when the surface is hotter than the air */
const URBAN = (() => {
  const canopy = (lp, lf, { A = 4.43, beta = 1, cd = 1.2 } = {}) => { const d = 1 + A ** -lp * (lp - 1); return { d, z0: lf > 0 ? (1 - d) * Math.exp(-1 / Math.sqrt(beta * cd / (2 * 0.16) * (1 - d) * lf)) : 0 }; };
  return { canopy, renew: sw => sw / Math.sqrt(2 * Math.PI), rib: (h, dT, T, U) => 9.81 * h * dT / (T * U * U) };
})();
if (typeof module !== 'undefined') module.exports = URBAN;
