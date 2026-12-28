/* The drawing that the two flat-plate playgrounds share, and their tables for the button "Save the data". Needs plate.js.
   draw(f, v, z, o): z(x) = the layer at the distance x from the leading edge in m: { S, l, u(e), T(e), y9, yT }, S = a solution of plate.js, l = the
   length sqrt(nu x/u) in m, u and T at the height e = y/l. o holds what differs between the two. */
(function () {
  const { BLUE, RED, GRAY, GREEN, K, BODY, nice, range, fx, OLD } = Play.kit, { min, max, abs, floor, log10 } = Math;
  // a value with three figures, and a length in a unit that fits
  const sig = (x, d = 3) => { if (!isFinite(x)) return '–'; if (!x) return '0'; const e = floor(log10(abs(x)) + 1e-9); return e >= d ? Number(x.toPrecision(d)).toLocaleString('en-US').replace('-', '−') : fx(x, max(0, d - 1 - e)); };
  const big = x => { const e = floor(log10(abs(x)) + 1e-9); return e < 4 ? sig(x) : `${fx(x / 10 ** e, 2)} × 10${String(e).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}`; };
  const mm = x => sig(x * 1000) + ' mm';
  const STEPS = range(54, i => [1, 1.5, 2, 3, 5, 7][i % 6] * 10 ** floor(i / 6));
  const X0 = 90, W = 920, WALL = 344, ROOM = 196;
  function draw(f, v, z, o) {
    const { L } = v, x = v.s * L, e = z(L), h = z(x), thick = max(e.y9, isFinite(e.yT) ? e.yT : 0), k = STEPS.filter(q => q * thick / L * W <= ROOM).pop() || 1, up = m => WALL - m / L * W * k, X = q => X0 + W * q / L;
    const grid = range(61, i => L * (i / 60) ** 2), at9 = z(L).y9 / Math.sqrt(L), atT = e.yT / Math.sqrt(L), edge = c => grid.map(q => [X(q), up(c * Math.sqrt(q))]);
    f.line([...edge(at9), [X(L), WALL]], { c: 'laminar', w: 0.1, area: true }).line(edge(at9), { c: BLUE, w: 3.5 }); if (isFinite(atT)) f.line(edge(atT), { c: RED, w: 3, dash: 'dash' });
    f.line([[X0, WALL + 5], [X0 + W, WALL + 5]], { w: 9, c: o.wall || K }); f.text(50, 34, `The layer, drawn ${k > 1 ? `${k.toLocaleString('en-US')} times as thick` : 'to scale'}`, { at: 0, size: 26 });
    f.line([[620, 34], [664, 34]], { c: BLUE, w: 3.5 }).text(674, 34, 'velocity', { at: 0, size: 24, c: BLUE }); if (isFinite(atT)) f.line([[800, 34], [844, 34]], { c: RED, w: 3, dash: 'dash' }).text(854, 34, 'temperature', { at: 0, size: 24, c: RED });
    // the profile at the station, as arrows
    const top = 1.12 * max(h.y9, 0.02 * L / k), U = 92, at = X(x) + U > X0 + W + 20 ? X(x) - U : X(x), n = up(top) < WALL - 70 ? 6 : up(top) < WALL - 34 ? 3 : 0;
    f.line([[at, WALL], [at, up(top)]], { w: 2, c: GRAY }).line(range(31, i => [at + U * h.u(top * i / 30 / h.l), up(top * i / 30)]), { c: BLUE, w: 3 }); range(n, i => { const y = top * (i + 1) / n; f.arrow([at, up(y)], [at + U * h.u(y / h.l), up(y)], { c: BLUE, w: 2.5 }); });
    f.text(X0, WALL + 34, 'leading edge', { at: 0, size: 22, c: GRAY }); const say = `x = ${sig(x)} m`; if (X(x) > X0 + 230) f.text(min(X(x), X0 + W - 60), WALL + 34, say, { size: 24 }); else f.text(X0 + 250, WALL + 34, say, { size: 24 });
    f.handles = [{ name: 's', x: X(x), y: WALL + 5, to: q => max(0.02, min(1, +((q - X0) / W).toFixed(3))) }];
    f.flow = { inlet: [X0 - 45, 74, WALL - 2], out: X0 + W, at: (px, y) => { if (y > WALL || y < 60) return null; const q = (px - X0) / W * L; if (q <= L * 1e-3) return [220, 0]; const c = z(q), g = c.S.at((WALL - y) / W * L / k / c.l); return [220 * g[0] + 3, -220 * k * g[2] * c.l / q]; } };
    // the profiles at the station: height in mm
    const reach = max(h.y9, isFinite(h.yT) ? h.yT : 0) * 1.3 * 1000, hi = f.reach(0, reach), st = nice(hi / 5), yt = range(floor(hi / st + 1e-9) + 1, i => i * st), dy = max(0, -floor(log10(st) + 1e-9)), ax = (x, more) => f.axes({ x, y: 510, w: 380, h: 300, yr: [0, hi], yt, dy, yl: '', xl: '', grid: true, ...more }), ys = range(101, i => hi * i / 100);
    const A = ax(130, { xr: [0, 1], xt: [0, 0.25, 0.5, 0.75, 1], dx: 2 }), [t0, t1, tt, dx] = o.span(f), B = ax(620, { xr: [t0, t1], xt: tt, dx }); f.text(130, 452, `y, mm`, { at: 0.5, size: 24 }).text(320, 452, o.first || 'Velocity u/u_e', { at: 0.5, size: 26, c: BLUE }).text(810, 452, o.second, { at: 0.5, size: 26, c: RED });
    const curve = (c, look) => { f.line(ys.map(y => A(c.u(y / 1000 / c.l), y)), { c: BLUE, w: 5, ...look }); f.line(ys.map(y => B(o.temp(c, y / 1000 / c.l), y)), { c: RED, w: 5, ...look }); };
    if (o.old) curve(o.old, OLD); if (o.more) o.more(A, B, ys); curve(h); f.line([A(0, h.y9 * 1000), A(1, h.y9 * 1000)], { c: BLUE, w: 2, dash: 'dot' }).text(140, A(0, h.y9 * 1000)[1] - 18, 'δ', { at: 0, size: 26, c: BLUE }); if (isFinite(h.yT)) f.line([B(t0, h.yT * 1000), B(t1, h.yT * 1000)], { c: RED, w: 2, dash: 'dot' }).text(992, B(t0, h.yT * 1000)[1] - 18, 'δ_T', { at: 1, size: 26, c: RED });
    // along the plate
    const { name, c = BLUE } = o.along, l = range(120, i => L * (0.004 + 0.996 * (i / 119) ** 2)), least = 1e-6, none = abs(o.along.val(e)) < least, from = none && o.oldAlong ? o.oldAlong : z, size = q => abs(o.along.val(from(q)));
    // where nothing flows the axis goes from 0 to 1, and a very small value gets the smaller unit, so that the axis never shows rounding errors or rows of zeros
    const fine = o.along.fine && size(L) >= least && size(L) < 0.02 ? o.along.fine : null, unit = fine ? fine[0] : o.along.unit, val = q => o.along.val(q) * (fine ? fine[1] : 1), far = val(from(L)), rise = size(L / 4) < size(L), most = size(L) < least ? 1 : abs(val(from(rise ? L : L * 0.03))) * (rise ? 1.08 : 1), sgn = far < 0 && size(L) >= least ? -1 : 1, H = f.reach(1, max(most, 1e-9)), q0 = nice(H / 3.5), q = H / q0 < 2 ? nice(q0 / 2.5) : q0, yr = sgn > 0 ? [0, H] : [-H, 0], num = range(floor(H / q + 1e-9) + 1, i => sgn * i * q), P = f.axes({ x: 1180, y: 580, w: 330, h: 215, xr: [0, L], yr, xt: [0, L / 2, L], yt: num, dx: max(0, 1 - floor(log10(L) + 1e-9) + (L / 2 * 10 ** (1 - floor(log10(L) + 1e-9)) % 1 ? 1 : 0)), dy: max(0, -floor(log10(q) + 1e-9)), xl: '', yl: '', base: yr[0], zero: sgn < 0 });
    f.text(1120, 530, `${name}${unit ? ', ' + unit : ''}`, { at: 0, size: 26, c }).text(1345, 854, 'x, m', { size: 24 });
    if (o.oldAlong) f.within(P, l.map(x => [x, val(o.oldAlong(x))]), yr[0], yr[1], OLD); f.within(P, l.map(q => [q, val(z(q))]), yr[0], yr[1], { c, w: 4 }); if (none && o.along.none) f.text(1345, 690, o.along.none, { at: 0.5, size: 22, c: GRAY }); const y = val(h); if (y >= yr[0] && y <= yr[1]) f.dot(P(x, y), { c, w: 11 });
    return { x, h, e, k, X, axes: P, unit: fine ? fine[1] : 1, place: (px, y) => (y < WALL + 60 && px > X0 - 30 && px < X0 + W + 30 ? 'plate' : px < 560 && y > 430 ? 'velocity' : px < 1060 && y > 430 ? 'temperature' : px > 1105 && y > 515 ? 'along' : px > 1105 && y > 40 && y < 500 ? 'table' : ''), row: (y, y0) => Math.round((y - y0) / 40) };
  }
  Play.plates = { draw, sig, big, mm };
})();
