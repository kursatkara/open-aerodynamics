/* ---------- walls that delay transition: cooled strips, and strips with pores that absorb sound ---------- */
/* Uses waves.js (WAVES) and porous.js (POROUS), Mach 6 at the edge, waves along the stream. The wall is described by { w, phi, strips }: the
   temperature w (part of the recovery temperature) and the open share phi of the whole wall, and strips [{ a, b, w, phi }] between the
   Reynolds numbers a and b of the cone (values at the edge). The layer is taken to follow the wall temperature at once. */
if (typeof module !== 'undefined' && module.exports) globalThis.WAVES = globalThis.WAVES || require('./waves.js'), globalThis.POROUS = globalThis.POROUS || require('./porous.js');
const QUIET = (() => {
  const { log, min, max, floor, sqrt } = Math, P = POROUS, FAR = -300;
  // growth per thickness on a porous wall, linear in phi and s and in log R
  function g(w, phi, R, s) {
    const T = P.set[w < 0.5 ? 0.2 : 1].g, k = min(P.phi.length - 2, floor(phi * 10 + 1e-9)), u = phi * 10 - k, r = min(P.R[P.R.length - 1], max(P.R[0], R)); let i = 0; while (i < P.R.length - 2 && P.R[i + 1] < r) i++; const t = log(r / P.R[i]) / log(P.R[i + 1] / P.R[i]), j = (s - P.s[0]) * 10; if (j < 0) return 0; if (j >= P.s.length - 1) return FAR / 1e4;
    const q = floor(j), v = (row, n) => (row[n] != null ? row[n] : n < 8 ? -100 : FAR), at = (m, i) => v(T[m][i], q) + (j - q) * (v(T[m][i], q + 1) - v(T[m][i], q)); return ((1 - u) * ((1 - t) * at(k, i) + t * at(k, i + 1)) + u * ((1 - t) * at(k + 1, i) + t * at(k + 1, i + 1))) / 1e4;
  }
  const here = (wall, x) => { const s = (wall.strips || []).find(q => x >= q.a && x < q.b); return { w: s && s.w != null ? s.w : wall.w || 1, phi: s && s.phi != null ? s.phi : wall.phi || 0 }; };
  // N factor of the frequency F = omega nu_e/u_e² along the cone: [[Re_x, N], ...]
  const run = (F, wall, n = 260) => WAVES.run({ M: 6, w: x => here(wall, x).w, F, n, gain: (a, x, s, d) => { const h = here(wall, x); return h.phi > 0 ? g(h.w, h.phi, sqrt(x / 3), s) / d : a; } });
  const FS = Array.from({ length: 46 }, (_, i) => 0.35e-4 * 1.055 ** i);
  const envelope = wall => { const l = FS.map(F => run(F, wall)); return l[0].map((q, i) => { let b = 0; l.forEach((r, j) => { if (r[i][1] > l[b][i][1]) b = j; }); return [q[0], l[b][i][1], FS[b]]; }); };
  const reach = (env, N) => { const i = env.findIndex(q => q[1] >= N); if (i < 1) return null; const a = env[i - 1], b = env[i]; return a[0] + (N - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); };
  return { g, run, envelope, reach, here, FS };
})();
if (typeof module !== 'undefined') module.exports = QUIET;
