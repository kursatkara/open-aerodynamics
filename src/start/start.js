/* The figures and the numbers of the pages "Start here", drawn and computed once by build.js. AF: airfoil.js, FIG: the drawing functions
   of fig.js, FORCE: the measured lift and drag of the NACA 0012 (Ladson, NASA TM 4074) from the section on airfoil shapes and forces.
   tools/numbers/start.js compares the numbers with independent calculations. */
module.exports = ({ AF, FIG, FORCE }) => {
  const { f, range, line, poly, area, text, dot, arrow, frame } = FIG, { PI, sin, cos, hypot, sqrt } = Math, D = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, big = x => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ',');
  put('f.T', 10000 / 12, 0); put('f.glide', 12, 0);
  const q = V => 0.5 * 1.225 * V * V; put('p.q30', q(30), 0); v['p.q60'] = big(q(60)); put('p.q%', 100 * q(30) / 101325, 1); put('p.ton', 101325 / 9.80665 / 1000, 1); put('p.hand', q(100 / 3.6), 0); put('p.F', q(100 / 3.6) * 0.02, 0); put('p.duct', 3 * q(30), 0);
  const foil = AF.naca(0.02, 0.4, 0.12), P = AF.panels(foil.outline(120)), W = P.at(4 * D);
  { const up = W.mid.filter(q => q.up).reduce((s, q) => s - q.cp * q.s * Math.abs(q.c), 0), low = W.mid.filter(q => !q.up).reduce((s, q) => s + q.cp * q.s * Math.abs(q.c), 0); put('w.up', 100 * up / (up + low), 0); }
  // how long the air takes from 1 chord ahead to 1 chord behind, just above and just below the airfoil
  const inside = (x, y) => x > 0 && x < 1 && y < foil.zc(x) + foil.half(x) && y > foil.zc(x) - foil.half(x);
  const path = (F, x, y, end, dt = 0.004) => { const l = [[x, y]]; let t = 0; while (x < end && l.length < 4000) { const [a, b] = F.vel(x, y), [c, d] = F.vel(x + a * dt / 2, y + b * dt / 2); x += c * dt; y += d * dt; t += dt; if (inside(x, y)) break; l.push([x, y]); } return { l, t }; };
  const S = 8 * D, E = P.at(S), turn = ([x, y]) => [0.25 + (x - 0.25) * cos(S) + y * sin(S), y * cos(S) - (x - 0.25) * sin(S)], back = (x, y) => [0.25 + (x - 0.25) * cos(S) - y * sin(S), y * cos(S) + (x - 0.25) * sin(S)];
  // two particles that start together, just above and just below the streamline that ends at the airfoil
  const meets = h => { const r = path(E, ...back(-1, h), 1.02); return r; };
  let lo = -0.6, hi = 0.2; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, l = meets(m).l, at = l.find(p => p[0] > 0.4) || l[l.length - 1]; if (at[1] > foil.zc(Math.min(1, Math.max(0, at[0])))) hi = m; else lo = m; } const split = (lo + hi) / 2;
  const above = meets(split + 0.02), below = meets(split - 0.02); put('w.lead', 100 * (below.t - above.t) / 1, 0); put('w.cl', E.cl, 2);
  put('c.S', 16.2, 1); { const Q = q(55), W = 10500; v['c.q'] = big(Q); put('c.cl', W / (Q * 16.2), 2); put('c.slow', W / (q(27.5) * 16.2), 2); }
  const top = FORCE.reduce((a, b) => (b[1] > a[1] ? b : a)); put('c.max', top[1], 1); put('c.amax', top[0], 0); put('c.cd', FORCE[2][2], 3); put('c.ld', 0.8701 / 0.00995, 0);
  put('m.rad', 5 * D, 4); put('m.cl', 2 * PI * 5 * D, 2); put('m.sin', sin(5 * D), 4); put('m.cos', cos(5 * D), 3); put('m.err', 100 * (10 * D / sin(10 * D) - 1), 1); put('m.L', 1000 * cos(5 * D), 0); put('m.D', 1000 * sin(5 * D), 0);
  const fig = {};
  const add = (k, w, h, label, s) => { fig[k] = `<figure><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${s}</svg></figure>`; };

  /* ---------- the four forces ---------- */
  { // a light airplane from the side, nose to the left; weight acts at the center of gravity, lift on the wing straight above it (a third of the chord
    // behind the nose of the wing), thrust and drag on the line through the center of gravity, so nothing turns
    const x = 314, y = 150, top = 98, up = 94, along = 58, sym = (word, letter) => `${word} <tspan font-style="italic">${letter}</tspan>`;
    const shape = (d, fill, stroke = 'body', w = 2) => `<path d="${d}" style="fill:${fill ? `var(--${fill})` : 'none'};stroke:${stroke ? `var(--${stroke})` : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const wheel = (a, b, r) => dot([a, b], 'body', r) + dot([a, b], 'paper', r * 0.38);
    let s = line([20, y], [640, y], 'mach', 1.2, '6 6') + text([20, y + 18], 'flight path', { cls: 'axlab' });
    s += shape('M246 176L240 193M350 175L366 194', '', 'body', 3) + wheel(239, 197, 7) + wheel(368, 198, 8.5);
    s += shape('M436 138C452 134 462 112 472 90Q474 86 479 86L497 86Q502 86 502 91L507 146Z', 'soft') + shape('M489 87L494 143', '', 'body', 1.3);
    s += shape('M218 139C232 132 250 130 268 129L296 105L372 105C392 112 412 128 436 134L506 142Q513 146 506 151C460 160 420 172 380 176C340 180 280 180 246 177C228 175 220 170 217 163Z', 'soft', 'body', 2.2);
    s += shape('M277 129L298 111L315 111L315 131L277 131ZM329 111L352 111L352 131L329 131ZM360 111L371 111C382 115 392 121 402 129L360 131Z', 'paper', 'body', 1.5);
    s += shape('M266 131C264 146 264 162 266 177', '', 'body', 1.2) + shape('M224 160L240 160', '', 'body', 1.6);
    s += shape('M452 141C452 137 462 136 472 137L512 141L472 144C462 145 452 144 452 141Z', 'paper', 'body', 1.6);
    s += shape('M278 102C278 95 292 92.5 308 92.5C334 92.5 360 98 384 105C356 107 330 108 304 108C288 108 278 107 278 102Z', 'paper', 'body', 2.2);
    s += shape('M218 139C208 141 202 146 201 151C202 156 208 161 217 163Z', 'body') + shape('M211 104C206 116 206 134 209 150C206 166 206 184 211 196C215 184 215 166 213 150C215 134 215 116 211 104Z', 'body', '', 0);
    s += arrow([x, top], [x, top - up], 'accent', 4.5) + arrow([x, y], [x, y + up], 'ink', 4.5) + arrow([198, y], [198 - along, y], 'stream', 4.5) + arrow([516, y], [516 + along, y], 'comp', 4.5);
    s += dot([x, top], 'accent', 4.5) + dot([x, y], 'paper', 9) + shape(`M${x} ${y}V${y - 8}A8 8 0 0 1 ${x + 8} ${y}ZM${x} ${y}V${y + 8}A8 8 0 0 1 ${x - 8} ${y}Z`, 'ink', '', 0) + `<circle cx="${x}" cy="${y}" r="8" style="fill:none;stroke:var(--ink)" stroke-width="1.8"/>` + text([x + 13, y + 8], 'center of gravity', { cls: 'axlab' });
    s += text([x + 14, 22], sym('Lift', 'L'), { c: 'accent' }) + text([x + 14, 240], sym('Weight', 'W')) + text([126, 134], sym('Thrust', 'T'), { c: 'stream' }) + text([522, 176], sym('Drag', 'D'), { c: 'comp' });
    add('forces', 660, 290, 'A light airplane with a high wing in level flight to the left, seen from the side, with four arrows. Lift points up from the wing. Weight points down from the center of gravity, which is marked in the cabin straight below that point, and it is as long as lift. Thrust points forward from the propeller and drag points backward behind the tail, equally long and shorter than the other two.', `<g transform="translate(0 12)">${s}</g>`); }

  /* ---------- a duct with a throat ---------- */
  { const X = x => 60 + 560 * x, A = x => 1 - 0.25 * (1 - cos(2 * PI * Math.min(1, Math.max(0, (x - 0.15) / 0.7)))), xs = range(0, 1, 0.01), Y = 78; let s = '';
    range(-3, 3, 1).forEach(k => { s += poly(xs.map(x => [X(x), Y - k * 16 * A(x)]), 'stream', 1.3); }); [1, -1].forEach(k => { s += poly(xs.map(x => [X(x), Y - k * 60 * A(x)]), 'body', 4); });
    s += arrow([X(0.02), Y], [X(0.02) + 28, Y], 'stream', 3) + arrow([X(0.5) - 28, Y], [X(0.5) + 28, Y], 'stream', 3) + text([X(0), 158], 'wide: slow, high pressure', { c: 'comp' }) + text([X(0.5) + 6, 158], 'throat: fast, low pressure', { c: 'exp' });
    const G = frame({ x0: 60, y0: 178, w: 560, h: 110, xmin: 0, xmax: 1, ymin: -4, ymax: 5, xt: [], yt: [-3, 0, 4], fy: y => ({ '-3': '−3', 0: '0', 4: '4' })[y], xlab: '', ylab: '' }); s += G.svg.replace(/^/, '') + G.curve(xs.map(x => [x, A(x) ** -2]), 'stream') + G.curve(xs.map(x => [x, 1 - A(x) ** -2]), 'exp') + text([612, 200], 'speed squared, V²/V₁²', { at: 'end', c: 'stream' }) + text([612, 280], 'pressure, (p − p₁)/½ρV₁²', { at: 'end', c: 'exp' });
    add('duct', 660, 300, 'A duct that narrows to half its area and widens again, with streamlines that come closer in the throat. Below it the square of the speed rises from 1 to 4 and the pressure falls by three dynamic pressures in the throat.', s); }

  /* ---------- the air around a wing section ---------- */
  { const Q = ([x, y]) => { const [a, b] = turn([x, y]); return [190 + 270 * a, 165 - 270 * b]; }; let s = '';
    range(-0.55, 0.5, 0.075).forEach(y => { const l = path(E, ...back(-0.72, y), 1.72, 0.01).l; if (l[l.length - 1][0] > 1.3) s += poly(l.map(Q).filter(p => p[0] > 6 && p[0] < 654 && p[1] > 6 && p[1] < 314), 'stream', 1.3); });
    s += area(foil.outline(100).map(Q), 'soft', 'body', 2.4);
    E.mid.forEach((m, i) => { const L = Math.min(62, Math.abs(m.cp) * 24); if (i % 5 || L < 5) return; const n = [-m.n, m.c], a = Q([m.x + 0.012 * n[0], m.y + 0.012 * n[1]]), b = Q([m.x + (0.012 + L / 270) * n[0], m.y + (0.012 + L / 270) * n[1]]); s += m.cp < 0 ? arrow(a, b, 'exp', 2) : arrow(b, a, 'comp', 2); });
    s += text([16, 26], 'air comes in level', { c: 'stream', halo: true }) + text([646, 300], 'air leaves downward', { c: 'stream', at: 'end', halo: true });
    add('wing', 660, 320, 'Computed streamlines around a wing section at 8 degrees. The air rises a little ahead of it and leaves downward behind it. Blue arrows show low pressure on the upper side, longest near the nose, and red arrows higher pressure on the lower side.', s); }

  /* ---------- two plots that every aerodynamicist reads ---------- */
  { const A = frame({ x0: 52, y0: 16, w: 250, h: 220, xmin: -4, xmax: 20, ymin: -0.5, ymax: 2, xt: [0, 5, 10, 15, 20], yt: [0, 0.5, 1, 1.5, 2], xlab: 'angle of attack α, degrees', ylab: 'lift coefficient', dx: 38 }), B = frame({ x0: 392, y0: 16, w: 250, h: 220, xmin: 0, xmax: 0.025, ymin: -0.5, ymax: 2, xt: [0, 0.01, 0.02], yt: [0, 0.5, 1, 1.5, 2], xlab: 'drag coefficient', ylab: 'lift coefficient', dx: 38 });
    const s = A.svg + A.curve(FORCE.map(q => [q[0], q[1]]), 'accent') + FORCE.map(q => dot([A.X(q[0]), A.Y(q[1])], 'ink', 3.4, true)).join('') + text([A.X(6), A.Y(0.42)], 'steady rise', {}) + text([A.X(15.6), A.Y(1.75)], 'stall', { at: 'middle', c: 'comp' }) + B.svg + B.curve(FORCE.filter(q => q[0] < 17).map(q => [q[2], q[1]]), 'accent') + FORCE.filter(q => q[0] < 17).map(q => dot([B.X(q[2]), B.Y(q[1])], 'ink', 3.4, true)).join('') + text([B.X(0.0103), B.Y(0.3)], 'little drag', {}) + text([B.X(0.0118), B.Y(0.06)], 'at small angles', {});
    add('plots', 660, 284, 'Two measured plots of the NACA 0012. Left: the lift coefficient rises steadily with the angle of attack to 1.6 near 17 degrees, then falls suddenly to 1.2. Right: lift coefficient over drag coefficient, with a drag coefficient near 0.008 at small angles that grows at large lift.', s); }

  /* ---------- slope and area ---------- */
  { const g = x => 0.35 + 1.5 * x * Math.exp(-1.6 * x) + 0.08 * x, d = x => 1.5 * (1 - 1.6 * x) * Math.exp(-1.6 * x) + 0.08, X = x => 40 + 90 * x, Y = y => 190 - 150 * y, xs = range(0, 3, 0.03), a = 0.25; let s = '';
    const axes = o => arrow([o + 40, 190], [o + 330, 190], 'mach', 1.4) + arrow([o + 40, 190], [o + 40, 16], 'mach', 1.4) + text([o + 326, 210], 'x', { at: 'end', cls: 'axlab' }) + text([o + 50, 26], 'f(x)', { cls: 'axlab' }), at = o => p => [p[0] + o, p[1]];
    s += axes(0) + poly(xs.map(x => [X(x), Y(g(x))]), 'exp', 2.8) + line([X(a - 0.25), Y(g(a) - 0.25 * d(a))], [X(a + 0.42), Y(g(a) + 0.42 * d(a))], 'accent', 2.6) + dot([X(a), Y(g(a))], 'accent', 5) + text([X(a) + 48, Y(g(a)) - 62], 'slope = derivative', { c: 'accent' });
    s += axes(330) + area([[X(0.5), 190], ...xs.filter(x => x >= 0.5 && x <= 2.5).map(x => [X(x), Y(g(x))]), [X(2.5), 190]].map(at(330)), 'soft', '', 0) + poly(xs.map(x => [X(x), Y(g(x))]).map(at(330)), 'exp', 2.8) + text([330 + X(1.5), 150], 'area = integral', { c: 'accent', at: 'middle' });
    add('calculus', 670, 220, 'Left: a curve with a straight line that touches it at one point; the slope of the line is the derivative. Right: the same curve with the area under a part of it shaded; the area is the integral.', s); }
  return { v, fig, times: { above: above.t, below: below.t, split } };
};
