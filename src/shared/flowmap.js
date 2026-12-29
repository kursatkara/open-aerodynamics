/* The figure at the top of the home page: a table of contents in a flow. Every theme is a streamline around an airfoil, every part of
   the site a stop on it. The flow is computed: ideal flow around a Joukowski airfoil with the Kutta condition, in a frame in which the
   wind is horizontal and the airfoil turns. build.js draws the first picture with it, home.js the others. */
const FLOWMAP = (function () {
  const { PI, sin, cos, asin, hypot, log, sqrt, abs, max } = Math, W = 760, H = 508, X0 = 412, Y0 = 228, K = 61;     // K units of the figure for a quarter of the chord
  const m = [-0.1, 0.12], R = hypot(1 - m[0], m[1]), beta = asin(m[1] / R);
  const f1 = v => +v.toFixed(1);
  // a point outside the airfoil (its own frame) to the plane of the circle: of the two roots the one farther from the center
  function back(x, y) {
    const a = x * x - y * y - 4, b = 2 * x * y, r = hypot(a, b), p = sqrt(max(0, (r + a) / 2)), q = (b < 0 ? -1 : 1) * sqrt(max(0, (r - a) / 2));
    const u = [(x + p) / 2 - m[0], (y + q) / 2 - m[1]], v = [(x - p) / 2 - m[0], (y - q) / 2 - m[1]]; return hypot(...u) > hypot(...v) ? u : v;
  }
  // stream function, zero on the airfoil; far away the speed is 1
  function psi(X, Y, al) {
    const c = cos(al), s = sin(al), [x, y] = back(X * c - Y * s, X * s + Y * c), r2 = x * x + y * y, k = R * R / r2;
    return (y * c - x * s) - k * (y * c - x * s) + R * sin(al + beta) * log(r2 / R / R);
  }
  const speed = (X, Y, al) => (psi(X, Y + 1e-3, al) - psi(X, Y - 1e-3, al)) / 2e-3;     // horizontal
  // the streamline on which psi = q: heights at even steps in x, and the time to each of them
  function line(q, al, n = 110) {
    const pts = [], time = [0], dir = q > 0 ? 1 : -1, x0 = -X0 / K - 0.2, dx = (W / K + 0.4) / n; let Y = dir * 9;
    while (dir * psi(x0, Y, al) > dir * q && abs(Y) < 20) Y -= dir * 0.1;
    for (let i = 0; i <= n; i++) {
      const X = x0 + i * dx; for (let j = 0; j < 12; j++) { const d = (q - psi(X, Y, al)) / max(0.3, speed(X, Y, al)); Y += max(-0.4, Math.min(0.4, d)); if (abs(d) < 1e-6) break; }
      pts.push([X0 + K * X, Y0 - K * Y]); if (i) time.push(time[i - 1] + dx / max(0.15, speed(X - dx / 2, (Y + (Y0 - pts[i - 1][1]) / K) / 2, al)));
    }
    return { pts, time, at(x) { const s = max(0, Math.min(n - 1e-6, (x - pts[0][0]) / K / dx)), i = s | 0; return pts[i][1] + (s - i) * (pts[i + 1][1] - pts[i][1]); } };
  }
  function foil(al) {
    return Array.from({ length: 81 }, (_, i) => { const t = -beta + i * PI / 40, x = m[0] + R * cos(t), y = m[1] + R * sin(t), r = x * x + y * y, a = x + x / r, b = y - y / r; return [X0 + K * (a * cos(al) + b * sin(al)), Y0 - K * (b * cos(al) - a * sin(al))]; });
  }
  // the chord of this airfoil, from the outline as in the playground on the Joukowski airfoil, and the lift coefficient with it
  const CHORD = (() => { const x = Array.from({ length: 721 }, (_, i) => { const t = -beta + 2 * PI * i / 720, a = m[0] + R * cos(t), b = m[1] + R * sin(t); return a + a / (a * a + b * b); }); return max(...x) - Math.min(...x); })();
  const lift = al => 8 * PI * R * sin(al + beta) / CHORD;
  const ROWS = [2.72, 1.02, -1.02, -2.68], THIN = [3.75, 1.9, 0.36, -0.36, -1.85, -3.6];
  const path = l => 'M' + l.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
  /* everything for the angle al: the lines, and the place of each stop. themes: [{ parts: [...] }] */
  function state(al, themes) {
    const rows = ROWS.map(q => line(q, al)), thin = THIN.map(q => line(q, al));
    const stops = themes.map((g, r) => { const n = g.parts.length, a = 182, b = 706; return g.parts.map((p, i) => { const x = n > 3 ? a + (b - a) * i / (n - 1) : a + 60 + (b - a - 90) * i / (n - 1); return [x, rows[r].at(x)]; }); });
    return { rows, thin, stops, foil: foil(al) };
  }
  // a label of one or two lines, above the line of the stop in the upper rows and below it in the others
  const label = (t, up, size, x = 0) => { const l = t.split('|'), y0 = up ? -15 - (l.length - 1) * size * 1.12 : 14 + size * 0.8; return l.map((s, i) => `<tspan x="${x}" y="${f1(y0 + i * size * 1.12)}">${s}</tspan>`).join(''); };
  function svg(themes, al) {
    const S = state(al, themes);
    return `<g class="thin">${S.thin.map(l => `<path d="${path(l.pts)}"/>`).join('')}</g><g class="tr"></g><path class="foil" d="${path(S.foil)}Z"/>` +
      themes.map((g, r) => `<g class="row t${r + 1}"><path class="ln" d="${path(S.rows[r].pts)}"/><text class="tn" transform="translate(8 ${f1(S.rows[r].at(60))})">${label(g.name, r < 2, 15)}</text>` +
        g.parts.map((p, i) => `<a class="stop" href="#part-${p.n}" data-n="${p.n}" aria-label="${p.title}, ${p.count} sections" transform="translate(${f1(S.stops[r][i][0])} ${f1(S.stops[r][i][1])})"><rect class="hit" x="-46" y="${r < 2 ? -46 : -16}" width="92" height="62"/><circle class="halo" r="17"/><circle class="dot" r="8.5"/><text class="sn">${label(p.short, r < 2, 14)}</text></a>`).join('') + '</g>').join('');
  }
  return { W, H, m, state, svg, path, lift, psi, line };
})();
if (typeof module !== 'undefined') module.exports = FLOWMAP;
