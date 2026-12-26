/* Checks of the section on POD: the wake as six harmonics gives the energies from a 12 x 12 matrix, without any snapshot. */
module.exports = ({ NU, WAKE, near, shown, answers, FIG }) => {
  const { sqrt, PI } = Math, H = WAKE.H, w = WAKE.h ** 2, l = NU.symmetric(H.map(a => H.map(b => NU.dot(a, b) * w / 2))).l, all = l.reduce((a, b) => a + b, 0), c = r => l.slice(0, r).reduce((a, b) => a + b, 0) / all;
  l.slice(0, 6).forEach((x, j) => shown('s' + (j + 1), 100 * x / all)); [2, 4, 6].forEach(r => { shown('c' + r, 100 * c(r)); shown('e' + r, 100 * sqrt(1 - c(r))); }); shown('l1', l[0]); shown('l2', l[1]); shown('all', all); shown('tke', all / 2); shown('area', WAKE.rms ** 2); shown('T', 1 / WAKE.St); shown('amp', sqrt(2 * l[0]));
  // example 1: three snapshots at two points with cells of the sizes 1 and 4
  { const X = [[2, -2, 0], [1, 1, -2]], W = [1, 4], C = [0, 1, 2].map(i => [0, 1, 2].map(j => W.reduce((s, q, p) => s + q * X[p][i] * X[p][j], 0))), e = NU.symmetric(C).l; near(e[0], 24, 1e-12, 'example 1'); near(e[1], 8, 1e-12, 'example 1'); near(e[2], 0, 1e-9, 'example 1'); }
  // example 2: the mean over time and the integral over one wavelength pair, by sums
  { let s = 0; const N = 400; for (let i = 0; i < N; i++) s += (0.3 * Math.sin(2 * PI * (i + 0.5) / N)) ** 2 * 2 / N; shown('x1', s / 2); } shown('x.n', 800);
  { const k = 5 * PI; shown('g.k', k); shown('g.s', -k * k / 50); shown('g.f', 20); }
  { const Z = FIG.pod.waves(), t = Z.pod.reduce((a, b) => a + b, 0); near(t / 32, 2 + 0.09, 0.4, 'variance of the two waves and the noise'); shown('sp.1', Z.lam[5][1] / Z.lam[5][2]); shown('sp.2', Z.lam[13][1] / Z.lam[13][2]); shown('sp.B', 63); shown('sp.f1', 0.09375); shown('sp.f2', 0.21875); }
  shown('p2', 0.03); shown('p4.t', 72); shown('p5.k', 12.566); shown('p5.s', -0.16 * PI * PI); shown('p6.f', 3.90625); shown('p6.b', 79);
  answers([[6, 60], [0.03, 2], [90], [72, 2], [-1.579, 20], [3.906, 79]], 2e-3);
};
