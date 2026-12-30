/* Playgrounds: the figure engine. A playground is a figure of 1600 x 900 units (y down) made anew from its values each time one
   changes; shared/playground.js puts it on the page as SVG. The engine and the first six playgrounds come from Slide Writer
   (github.com/kursatkara/slide-writer, js/aero.js and js/play.js), by the same author; the gas dynamics here is that of
   core.js and quasi1d.js with gamma = 1.4, so tools/check-tables.js covers it.

   A figure is a list of marks:
     { pts, c, w, dash, fill, area }   a line through points; area = only its inside, in a flat color; c = a token of style.css or a CSS color
     { arrow: [from, to], c, w }       { x, y, text, size, c }

   Play.add({ id, params, play, make }) registers a playground. params: num(name, label, value, lo, hi, step, [slider lo, hi, step]),
   { name, label, v, of: [...] } for a choice, { name, label, v: true } for a switch, hidden: true for what has no control.
   make(f, v) draws on the Fig f with the values v and returns a sentence about the result. It throws an Error with
   theory = true where the theory has no answer. play:
     about    one sentence on what can be done
     steps    questions: { name, ask, pick, right, wrong, from, set, then, vs }; pick = the guesses, right = the number of the right one,
              wrong = { number: words }, the reply to each other guess: when it would be right, or which idea leads to it. The words of then follow it,
              from = the values it begins with, set = the values that show the answer, vs = true to keep the first values as case A
     draw     curves that the reader draws before seeing them: { name, ask, set, x, y, up, curve, given, look, then }; set = the values of the case, so that the
              figure shows the same curve afterward, x and y = [from, to, name with unit, ticks], where a tick is a number or [number, text] and from may be the larger
              one, up = true when x is a height and runs upward, curve(v) = [[x, y], ...] from the model, with rising x and all inside the axes,
              given = [[x, text, side, up or down]] the points that are shown beforehand, look = two or three sentences { say, ok(g, t) } that are true for
              the computed curve; ok() tests the drawing g (at(x), max, maxAt, min, minAt, mean(a, b); t = the same of the computed curve),
              generously, since nobody draws to scale, then = the explanation, words or (t, v) => words with computed numbers; before(v) = a curve that is shown at the start, dashed
     measured published measurements to compare with: { data, set, like, ask, then }; data = an entry of measured.js: { id, who, link, what, read, cols, rows },
              set = the values that belong to the test, like = the names of those that have to stay, since the points hold for them alone; the others are free,
              so that the reader can look for what brings the curve closer. ask = where to look, then(v, f) = what the comparison shows, with computed
              numbers. The page puts the points on the figure in the mode "Measured points". The values then hold test = the number of the comparison, and
              make() finds the entry in f.test as long as the values fit, and draws it with f.points()
     lesson   the steps of the tutorial: { say, set, from, vs }
     runs     what the buttons play: { name, path(v) } gives [{ set, s }], values to go to and in how many seconds
     glide    the only values that a question or the tutorial changes little by little; the others are then set at once
     carry    (v, was) => v, for what depends on the values before, such as whether a tunnel has started
     still    true when there are no moving tracers
     path     (v, set) => [{ set, s }], how a question or the tutorial goes from the values v to the values set, in place of glide
     parts    the name of the number that is the strength of the chosen part, when the reader can add parts (f.parts)
     challenge  goals to reach: { ask, given, from, goals, hint, solution, then }; ask = the task in words, given = the names of the values that stay as they
              are, from = the values it begins with, where they differ from the first ones, goals(v, f) => [{ say, is, ok }] = each goal, the present
              value as text, and whether it is reached (from the numbers in f.out, never from the printed ones), hint = one step toward the method,
              solution = [set, ...], values to go to one after the other, then = the explanation. The goals are not reached at the beginning
              and are reached with the solution; tools/check-playgrounds.js tests both
   limits: [{ when(v, f), say }] beside params holds the warnings that depend on the state. when() sees the values and the Fig after make(),
   so make() may leave results in f.out for it. say is a text or (v, f) => text. The page shows them under the result, and warn in the result
   of build() holds them. src/playgrounds/text.json holds what the model line leaves out and what the results were compared with.
   and make() may set
     f.flow = { at(x, y), inlet: [x, top, bottom], out }   the velocity in units per second, for the moving tracers; null outside the
              flow. With box: [x0, y0, x1, y1] instead of inlet and out they start anywhere in it and live a few seconds
     f.handles = [{ name, x, y, to(x, y) }]      points to drag: to() gives the new value of the parameter,
              or an object with the new values of several. Everything that it changes needs a visible control
     f.fields = [{ name, label, value, lo, hi, step, set(x) }]   number fields for what has no control of its own, such as the place of a point
              that is dragged; name is that of the hidden parameter, and the rest is taken from it unless given
              tap = the values that a click on it sets, on = true for the chosen one
     f.parts = { title, add, over, full, fullSays, list, none, items }     parts that the reader adds, chooses in the figure and deletes. add = [{ name, to(at) }]: the
              new values, at the point at or at a free place; over(x, y) = whether a part can be there; full = no more can be added; items = [{ name, says, where,
              label, on, at, value, lo, hi, step, set(x), pick, remove }] = each part, its strength as text and as a number, its place, and the values that choose or delete it
     f.fact(name, value)     a result for the table under the figure; rows() does it for its lines, and terms() keeps the model line
     f.tip = (x, y) => ({ title, tex, say, at })  the equation behind a point of the figure, with its numbers; null for nothing.
              shared/texmath.js sets tex, and knows the commands listed there
     f.save(name, label, cols, rows, about)     a table that the reader can save as a CSV file, besides the settings and results that every playground
              offers by itself: label = the text of the button, cols = the names of the columns with their units (u_m_s, T_K; none for a ratio, as in x_over_c),
              rows() = the numbers, one list for each row, about = a sentence or a list of them on symbols and signs, where the names do not say it.
              The file is <id>-<name>.csv. The name of the playground, the values of the case, the model line and the address of the case stand at the top,
              each after a #. Values are written with eight figures. A curve belongs in it as it is calculated, not as it is cut at the limits of an axis
     f.points(P, points, { key: [x, y, text], size, c })     measured values as open circles on the axes P; those outside the axes are left out. key = the place of the
              words that name them, 'Measured' unless given. Use it for measurements only, never for values of a model. A curve and its points share one scale
     f.data = [{ name, label, file, about, cols, rows }]   the same where a playground writes its own file name and first lines
     v.ref = the values of a second case, drawn in gray behind the one of v, with v.tag = 'A' or 'B' for the one of v

   Scales and limits (the block "keys and limits" below); tools/check-playgrounds.js asks for them:
     f.colorKey(x, y, colors, labels, { w, h, title })   the colors of a field, from low to high, as a bar with its upper left corner at (x, y).
              labels = [[i, text], ...] stand above it; i counts the borders between the colors from 0, and i + 0.5 is the middle of color i.
              The title, quantity and unit, stands to its left. Every filled field needs a key with at least three labels
     f.machKey(x, y)     the same for the colors that tint() gives to a Mach number
     f.arrowKey(x, y, length, text, o)     an arrow as long as the text says, such as '1 m/s'. Every set of arrows needs one, and one scale.
              o = the look of these arrows; up: 1 for an upright one, up: -1 for one that points down
     f.steps(most, room, [a, b, c])        for quantities of very different size: { unit, k }, the first of the units a, b, c with which `most` fits
              in the length `room`; k = length for 1. The scale then changes in a few steps, and the key says it
     f.heads(points, o, [0.2, 0.7])        heads on a closed loop, at these parts of its length, that show its direction
     f.within(P, points, lo, hi, o, say)   a curve through values, cut at the limits lo and hi of the axes P. Where it leaves them there is an arrowhead,
              and at the farthest value say(y) as text. Never cut a curve to a flat line at a limit
     f.beyond(p, up, text, o)              such an arrowhead by itself at the point p of a limit, for a single value */
const Play = (function () {
  const { sin, cos, tan, asin, atan, atan2, sqrt, abs, PI, log, hypot, min, max } = Math;
  const G = 1.4, rad = d => d * PI / 180, deg = r => r * 180 / PI;
  // Colors of the figures: names of the tokens in style.css
  const K = 'ink', BLUE = 'exp', RED = 'comp', GREEN = 'stream', ORANGE = 'accent', GRAY = 'mach';
  const no = m => { throw new Error(m); }, beyond = m => { throw Object.assign(new Error(m), { theory: true }); };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const fx = (v, d) => (abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
  function solve(f, a, b) {            // the root between a and b, by bisection
    let fa = f(a); for (let i = 0; i < 80; i++) { const m = (a + b) / 2, v = f(m); if ((v > 0) === (fa > 0)) { a = m; fa = v; } else b = m; }
    return (a + b) / 2;
  }

  /* ---------- gas dynamics: core.js and quasi1d.js for gamma = 1.4, angles in radians ---------- */
  const T0 = M => T0T(M, G), p0 = M => p0p(M, G);                                                  // total to static
  const areaRatio = M => AoAs(M, G), machOf = (A, sup) => Mfromarea(A, G, sup);                    // A/A*
  const pShock = Mn => nsFromMn(Mn, G).p21, mShock = Mn => nsFromMn(Mn, G).Mn2, p0Shock = Mn => nsFromMn(Mn, G).p0r;
  const turnOf = (M, b) => thetaOf(M, b, G), mu = M => asin(1 / M), betaOf = M => betaMax(M, G), nuOf = M => nu(M, G);
  function shock(M, th) {              // the weak oblique shock: { b, M, p, p0 }, p = p2/p1; null when it is detached or the flow is subsonic
    if (M <= 1) return null; if (th < 1e-9) return { b: mu(M), M, p: 1, p0: 1 };
    const w = oblique(M, th, G, false); return w.type === 'shock' ? { b: w.beta, M: w.M2, p: w.p21, p0: w.p0r } : null;
  }
  function fan(M, th) {                // Prandtl-Meyer expansion through th
    const w = pm(M, th, G); return w.type === 'exp' && w.nu2 < numax(G) - 0.02 ? { M: w.M2, p: w.p21, p0: 1 } : null;
  }
  const wave = (M, th) => (th >= 0 ? shock(M, th) : fan(M, -th));     // th > 0 turns the flow into itself
  const needFan = (M, th) => fan(M, th) || beyond('The flow cannot expand through such a large angle.');

  /* Shock-expansion theory for a diamond (half angle e; e = 0 is a flat plate) at angle of attack a. */
  function diamond(M, a, e) {
    const one = (th, name) => { const w = wave(M, th) || (th > 0 ? beyond(`The shock on the ${name} side is detached. Raise the Mach number or lower the angles.`) : beyond('The expansion is too strong.')); return w; };
    const f1 = one(e - a, 'upper'), f3 = one(e + a, 'lower');
    if (min(f1.M, f3.M) <= 1.0001) beyond('The flow behind the shock is subsonic, so shock-expansion theory does not apply.');
    const e2 = needFan(f1.M, 2 * e), e4 = needFan(f3.M, 2 * e);
    const f2 = { M: e2.M, p: f1.p * e2.p }, f4 = { M: e4.M, p: f3.p * e4.p };
    // Behind the trailing edge both sides have one direction, d (up is positive), and one pressure.
    const up = -a - e, lo = -a + e;    // directions of the rear faces
    const pu = d => { const w = wave(f2.M, d - up); return w ? f2.p * w.p : Infinity; }, pl = d => { const w = wave(f4.M, lo - d); return w ? f4.p * w.p : Infinity; };
    const d = solve(x => { const u = pu(x), l = pl(x); return u === Infinity ? 1 : l === Infinity ? -1 : u - l; }, -0.8, 0.8);
    if (!(abs(pu(d) - pl(d)) < 1e-6 * (pu(d) + pl(d)))) beyond('The shock at the trailing edge is detached. Raise the Mach number or lower the angles.');
    const t = tan(e), q = G / 2 * M * M;
    const cn = ((f3.p - f1.p) + (f4.p - f2.p)) / 2 / q, ca = (f1.p + f3.p - f2.p - f4.p) * t / 2 / q;
    return { f: [f1, f2, f3, f4], d, up, lo, cp: [f1, f2, f3, f4].map(v => (v.p - 1) / q), cl: cn * cos(a) - ca * sin(a), cd: cn * sin(a) + ca * cos(a) };
  }

  /* ---------- airfoils ---------- */
  // NACA 5-digit camber lines at a design lift coefficient of 0.3 (Jacobs and Pinkerton): [m, k1, k2/k1], by the second and third digits
  const FIVE = { 10: [0.058, 361.4], 20: [0.126, 51.64], 30: [0.2025, 15.957], 40: [0.29, 6.643], 50: [0.391, 3.23], 21: [0.13, 51.99, 0.000764], 31: [0.217, 15.793, 0.00677], 41: [0.318, 6.52, 0.0303], 51: [0.441, 3.191, 0.1355] };
  function camber(code) {              // [height, slope] of the camber line, as functions of x
    if (code.length === 4) {
      const m = +code[0] / 100, p = +code[1] / 10;
      if (!m) return [() => 0, () => 0];
      if (!p) no('A cambered airfoil needs a camber position: the second digit cannot be 0.');
      return [x => (x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x)), x => (x < p ? 2 * m / (p * p) * (p - x) : 2 * m / ((1 - p) ** 2) * (p - x))];
    }
    const c = FIVE[+code.slice(1, 3)]; if (!c || !+code[0]) no('This five-digit number is not in the series. The first digit is 1 to 9, and the next two are 10, 20, 30, 40 or 50, or 21, 31, 41 or 51 for a reflexed camber line. Example: 23012.');
    const [m, k1, q] = c, k = k1 / 6 * +code[0] / 2, z = q ? q * (1 - m) ** 3 : 0;
    if (q) return [x => k * ((x < m ? 1 : q) * (x - m) ** 3 - z * x - m ** 3 * x + m ** 3), x => k * ((x < m ? 3 : 3 * q) * (x - m) ** 2 - z - m ** 3)];
    return [x => (x < m ? k * (x ** 3 - 3 * m * x * x + m * m * (3 - m) * x) : k * m ** 3 * (1 - x)), x => (x < m ? k * (3 * x * x - 6 * m * x + m * m * (3 - m)) : -k * m ** 3)];
  }
  function naca(code) {
    if (!/^\d{4,5}$/.test(code)) no('Type a NACA number with four or five digits, such as 2412 or 23012.');
    const t = +code.slice(-2) / 100; if (t < 0.01 || t > 0.4) no('Choose a thickness, the last two digits, from 01 to 40.');
    const [yc, dy] = camber(code), yt = x => 5 * t * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const side = (x, s) => { const a = atan(dy(x)); return [x - s * yt(x) * sin(a), yc(x) + s * yt(x) * cos(a)]; };
    // from the trailing edge along the lower side to the nose and back along the upper side
    const outline = n => { const X = range(n / 2 + 1, i => (1 + cos(2 * PI * i / n)) / 2); return [...X.map(x => side(x, -1)), ...X.slice(0, -1).reverse().map(x => side(x, 1))]; };
    return about({ label: 'NACA ' + code, yc, side, outline, t, tx: 0.3 });
  }
  function about(n) {                  // the largest camber and where it is
    n.m = 0; n.p = 0; for (let i = 1; i < 400; i++) { const y = n.yc(i / 400); if (abs(y) > abs(n.m)) { n.m = y; n.p = i / 400; } }
    if (abs(n.m) < 2e-4) n.m = 0;
    return n;
  }

  const foil = naca;
  /* The panel strengths are linear in the free stream, so an airfoil is solved once, for a stream along x and one along y.
     Any angle of attack is then a sum of the two, which is quick enough to follow a slider. */
  const cache = {}, bases = {};
  const few = (o, n) => { const k = Object.keys(o); if (k.length > n) delete o[k[0]]; };
  function basis(airfoil) {
    const N = airfoil.panels || 140, P = airfoil.outline(N), X = P.map(q => q[0]), Y = P.map(q => q[1]), mid = [];
    for (let j = 0; j < N; j++) { const dx = X[j + 1] - X[j], dy = Y[j + 1] - Y[j], th = atan2(dy, dx); mid.push({ x: (X[j] + X[j + 1]) / 2, y: (Y[j] + Y[j + 1]) / 2, s: hypot(dx, dy), th, c: cos(th), n: sin(th), c2: cos(2 * th), n2: sin(2 * th) }); }
    // influence of panel j on a point (x, y), on the direction th: [n1, n2, t1, t2] for the strengths at its two ends
    const act = (x, y, th, j) => {
      const { s: S, th: tj } = mid[j], dx = x - X[j], dy = y - Y[j];
      const A = -dx * cos(tj) - dy * sin(tj), B = dx * dx + dy * dy, C = sin(th - tj), D = cos(th - tj), E = dx * sin(tj) - dy * cos(tj);
      const F = log(1 + S * (S + 2 * A) / B), g = atan2(E * S, B + A * S), P1 = dx * sin(th - 2 * tj) + dy * cos(th - 2 * tj), Q = dx * cos(th - 2 * tj) - dy * sin(th - 2 * tj);
      const n2 = D + 0.5 * Q * F / S - (A * C + D * E) * g / S, t2 = C + 0.5 * P1 * F / S + (A * D - C * E) * g / S;
      return [0.5 * D * F + C * g - n2, n2, 0.5 * C * F - D * g - t2, t2];
    };
    const M = range(N + 1, () => new Float64Array(N + 3)), T = range(N, () => new Float64Array(N + 1));
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) { const v = i === j ? [-1, 1, PI / 2, PI / 2] : act(mid[i].x, mid[i].y, mid[i].th, j); M[i][j] += v[0]; M[i][j + 1] += v[1]; T[i][j] += v[2]; T[i][j + 1] += v[3]; }
      M[i][N + 1] = mid[i].n; M[i][N + 2] = -mid[i].c;
    }
    M[N][0] = M[N][N] = 1;             // Kutta condition
    for (let c = 0; c <= N; c++) {     // Gauss elimination with pivoting
      let b = c; for (let r = c + 1; r <= N; r++) if (abs(M[r][c]) > abs(M[b][c])) b = r;
      [M[c], M[b]] = [M[b], M[c]];
      for (let r = c + 1; r <= N; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= N + 2; k++) M[r][k] -= f * M[c][k]; }
    }
    const G = [1, 2].map(m => {        // the strengths for each stream
      const g = new Float64Array(N + 1);
      for (let r = N; r >= 0; r--) { let s = M[r][N + m]; for (let k = r + 1; k <= N; k++) s -= M[r][k] * g[k]; g[r] = s / M[r][r]; }
      return g;
    });
    const V = G.map((g, m) => mid.map((q, i) => { let v = m ? q.n : q.c; for (let j = 0; j <= N; j++) v += T[i][j] * g[j]; return v; }));   // along each panel
    return { N, P, X, Y, mid, G, V };
  }
  function panels(code, alpha, given) {   // alpha in radians
    const key = code + '|' + alpha; if (!given && cache[key]) return cache[key];
    let b = !given && bases[code]; if (given) b = given.base; if (!b) { b = basis(given || foil(code)); if (given) given.base = b; else { bases[code] = b; few(bases, 12); } }
    const { N, X, Y, mid, G, V } = b, ca = cos(alpha), sa = sin(alpha), g = G[0].map((q, j) => q * ca + G[1][j] * sa);
    const pts = mid.map((m, i) => { const v = V[0][i] * ca + V[1][i] * sa; return { x: m.x, y: m.y, th: m.th, s: m.s, cp: 1 - v * v, up: i >= N / 2 }; });
    let cx = 0, cy = 0; pts.forEach(q => { cx += q.cp * q.s * sin(q.th); cy -= q.cp * q.s * cos(q.th); });
    let gam = 0; mid.forEach((m, j) => { gam += (g[j] + g[j + 1]) / 2 * m.s; });
    const at = (x, y) => {             // the velocity at a point: act() for th = 0 and th = 90 degrees, tangential parts only
      let u = ca, v = sa;
      for (let j = 0; j < N; j++) {
        const { s: S, c, n, c2, n2 } = mid[j], dx = x - X[j], dy = y - Y[j], A = -dx * c - dy * n, B = dx * dx + dy * dy, E = dx * n - dy * c;
        const F = log(1 + S * (S + 2 * A) / B) / 2, h = atan2(E * S, B + A * S), p = dx * c2 + dy * n2, q = dy * c2 - dx * n2;
        const u2 = -n + (q * F + (A * c + n * E) * h) / S, v2 = c + (p * F + (A * n - c * E) * h) / S;
        u += (-n * F - c * h - u2) * g[j] + u2 * g[j + 1]; v += (c * F - n * h - v2) * g[j] + v2 * g[j + 1];
      }
      return [u, v];
    };
    const out = { pts, at, outline: b.P, cl: cy * ca - cx * sa, clGamma: 4 * PI * gam }; if (given) return out;
    cache[key] = out; few(cache, 20); return out;
  }

  /* ---------- drawing ---------- */
  let measure = (t, size) => t.length * size * 0.55;
  class Fig {
    constructor(held) { this.m = []; this.facts = []; this.data = []; this.held = held; this.next = held ? held.slice() : []; }
    save(name, label, cols, rows, about = []) { this.data.push({ name, label, cols, rows, more: [].concat(about) }); return this; }
    fact(name, value, other) { this.facts.push([name, value, other]); return this; }
    // The end of an axis. While values are changed the axis must not follow every step, or the curve would seem to
    // stand still: it then changes only when the curve no longer fits or has become small. held[i] is how far axis i reached before.
    reach(i, x) { if (!this.held) return x; const h = this.held[i]; return (this.next[i] = h != null && h >= x - 1e-9 && x > h / 3 ? h : level(x)); }
    line(pts, o) { if (pts.length > 1) this.m.push({ pts: pts.map(q => [q[0], q[1]]), c: K, w: 4.5, ...o }); return this; }
    arrow(a, b, o) { if (hypot(b[0] - a[0], b[1] - a[1]) > 3) this.m.push({ arrow: [a, b], c: K, w: 4.5, ...o }); return this; }
    double(a, b, o) { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return this.arrow(c, a, o).arrow(c, b, o); }
    dot(p, o) { return this.line(range(13, i => [p[0] + 3.5 * cos(i * PI / 6), p[1] + 3.5 * sin(i * PI / 6)]), { w: 8, ...o }); }
    // text centered on y; at = 0 left, 0.5 centered, 1 right; halo: true keeps it readable over lines. "C_p" and "p_{0,1}" have subscripts.
    text(x, y, t, o = {}) {
      const size = o.size || 30, c = o.c || K, parts = t.split(/(_\{[^}]*\}|_.)/).filter(Boolean).map(s => (s[0] === '_' && s.length > 1 ? { s: s[1] === '{' ? s.slice(2, -1) : s[1], z: size * 0.7, d: size * 0.32 } : { s, z: size, d: 0 }));
      const w = parts.map(p => measure(p.s, p.z)); let at = x - (o.at == null ? 0.5 : o.at) * w.reduce((a, b) => a + b, 0);
      parts.forEach((p, i) => { this.m.push({ x: at, y: y - size * 0.62 + p.d + (size - p.z) * 0.6, text: p.s, size: p.z, c, halo: o.halo }); at += w[i]; });
      return this;
    }
    arc(c, r, a, b, o) { const n = max(8, Math.ceil(abs(b - a) * 18)); return this.line(range(n + 1, i => { const t = a + (b - a) * i / n; return [c[0] + r * cos(t), c[1] - r * sin(t)]; }), { w: 2.5, ...o }); }   // angles counterclockwise
    wall(a, b, o) {                    // a wall from a to b with hatching on its right-hand side, seen along a-b
      const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.floor(l / 26), s = o && o.flip ? -1 : 1;
      this.line([a, b], { w: 7 }); const h = [];
      for (let i = 0; i < n; i++) { const p = [a[0] + u[0] * (i + 0.6) * 26, a[1] + u[1] * (i + 0.6) * 26]; h.push([p, [p[0] - u[0] * 14 - s * u[1] * 16, p[1] - u[1] * 14 + s * u[0] * 16]]); }
      h.forEach(q => this.line(q, { w: 2.5, c: GRAY })); return this;
    }
    key(x, y, rows) { rows.forEach(([t, o], i) => this.line([[x, y + i * 40], [x + 56, y + i * 40]], o).text(x + 70, y + i * 40, t, { at: 0, size: 26, c: o.c })); return this; }
    // measured values: open circles, the same in every figure. They lie over the curves
    points(P, l, { key, size = 8, c = K } = {}) {
      const [x, y, w, h] = P.box, put = q => { const p = range(17, i => [q[0] + size * cos(i * PI / 8), q[1] + size * sin(i * PI / 8)]); this.m.push({ pts: p, c: 'bg', w: 0.1, area: true, key: 'measured' }, { pts: p, c, w: 3, key: 'measured', at: q }); };
      l.map(q => P(...q)).filter(q => q[0] > x - 1 && q[0] < x + w + 1 && q[1] > y - 1 && q[1] < y + h + 1).forEach(put); if (key) { put([key[0], key[1]]); delete this.m[this.m.length - 1].at; this.text(key[0] + size + 10, key[1], key[2] || 'Measured', { at: 0, size: 24, c, halo: true }); } return this;
    }
    box(p, o) { return this.line([...p, p[0]], { w: 3, dash: 'dash', c: ORANGE, ...o }); }   // a control volume
    // axes with ticks; returns the function from values to slide units
    axes({ x, y, w, h, xr, yr, xt = [], yt = [], xl, yl, dx = 1, dy = 1, zero, grid, base }) {
      const P = (a, b) => [x + (a - xr[0]) / (xr[1] - xr[0]) * w, y + h - (b - yr[0]) / (yr[1] - yr[0]) * h], floor = base == null ? yr[0] : base, y0 = P(0, floor)[1];
      if (grid) { xt.forEach(v => this.line([P(v, yr[0]), P(v, yr[1])], { w: 1.2, c: 'line' })); yt.forEach(v => this.line([P(xr[0], v), P(xr[1], v)], { w: 1.2, c: 'line' })); }
      this.arrow([x, y0], [x + w + 34, y0], { w: 3 }).arrow([x, y + h], [x, y - 34], { w: 3 });
      if (zero) this.line([P(xr[0], 0), P(xr[1], 0)], { w: 2, c: GRAY, dash: 'dash' });
      xt.forEach(v => { const q = P(v, floor); this.line([q, [q[0], q[1] + 9]], { w: 3 }); if (!(base != null && v === xr[0])) this.text(q[0], q[1] + 28, fx(v, dx), { size: 24 }); });
      yt.forEach(v => { const q = P(xr[0], v); this.line([q, [q[0] - 9, q[1]]], { w: 3 }); this.text(q[0] - 16, q[1], fx(v, dy), { size: 24, at: 1 }); });
      if (xl) this.text(x + w + 44, y0, xl, { at: 0 }); if (yl) this.text(x, y - 56, yl);
      P.box = [x, y, w, h]; return P;
    }
  }
  const level = x => { const k = 10 ** Math.floor(Math.log10(x)); return +(k * [1, 1.5, 2, 3, 4, 6, 8, 10].find(m => m * k >= x - 1e-9)).toPrecision(3); };
  const nice = x => { const k = 10 ** Math.floor(Math.log10(x)), m = x / k; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * k; };
  const ticks = (a, b, st) => range(Math.floor((b - a) / st + 1e-6) + 1, i => +(a + i * st).toFixed(6));
  const cut = (p, step) => p.filter((q, i) => i % step === 0 || i === p.length - 1);
  const poly = (p, c, a, s) => p.map(([x, y]) => [c[0] + s * (x * cos(a) + y * sin(a)), c[1] - s * (y * cos(a) - x * sin(a))]);   // airfoil units, turned nose up by a
  const BODY = { fill: true, w: 5 };
  // Streamlines by a second-order Runge-Kutta march; vel gives [u, v], inside says when to stop.
  function stream(vel, p, end, h, inside) {
    const out = [p]; let q = p;
    for (let i = 0; i < 1500; i++) {
      const a = vel(...q), l = hypot(...a) || 1e-9, m = [q[0] + h / 2 * a[0] / l, q[1] + h / 2 * a[1] / l], b = vel(...m), k = hypot(...b) || 1e-9;
      q = [q[0] + h * b[0] / k, q[1] + h * b[1] / k]; if (inside && inside(...q)) break; out.push(q); if (end(q)) break;
    }
    return out;
  }

  /* ---------- text ---------- */
  // Symbols in running text as HTML: p₀, C_p, Cp, pB, Ae/At, V_∞ and the like get real subscripts
  const DIGIT = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', 'ₓ': 'x', 'ₛ': 's', 'ₙ': 'n' }, SUB = t => `<sub>${t}</sub>`;
  const words = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/_\{([^}]*)\}|_(\d+|[\wα-ωΑ-Ω∞]+)/g, (m, a, b) => SUB(a || b)).replace(/[₀-₉ₓₛₙ]+(?:,[₀-₉ₓₛₙ]+)*/g, s => SUB([...s].map(c => DIGIT[c] || c).join(''))).replace(/\bV∞/g, 'V<sub>∞</sub>')
    .replace(/\b[Cc][pldf]\b|\bC(?:L|Di?)\b|\bp[Be]\b|\bAe\b|\bAt(?=<sub>)|(?<=\/)At\b|\bc[tr]\b/g, m => m[0] + SUB(m.slice(1))).replace(/<\/sub><sub>/g, '');

  const num = (name, label, v, lo, hi, step, slide) => ({ name, label, v, lo, hi, step, slide });   // slide = [from, to, step] of its slider, where that differs
  const whole = p => ({ ...p, whole: true });      // for a number of things: a typed fraction goes to the nearest step
  const CODE = { name: 'code', label: 'NACA airfoil, 4 or 5 digits', v: '2412', text: true };
  const stalls = v => (abs(v.a) > 12 ? ' At such an angle most real airfoils have stalled, which inviscid theory cannot show.' : '');
  const list = [];

  // One value as a parameter takes it, from a text or a number: { x }, or { say } with the reason why it cannot be used, and then x = the nearest one
  const plain = x => String(x).replace('-', '−'), span = p => `${plain(p.lo)} to ${plain(p.hi)}`;
  function value(p, x) {
    if (p.lo != null) {
      const y = typeof x === 'string' && !x.trim() ? NaN : Number(x); if (!isFinite(y)) return { say: `${p.label}: type a number from ${span(p)}.` };
      const z = min(p.hi, max(p.lo, y)), w = p.whole ? +min(p.hi, p.lo + p.step * Math.round((z - p.lo) / p.step)).toFixed(9) : z;
      return z !== y ? { x: w, say: `${p.label}: the range here is ${span(p)}. It is set to ${plain(w)}.` } : w !== z ? { x: w, say: `${p.label}: only ${p.step === 1 ? 'whole numbers' : `steps of ${p.step}`}. It is set to ${plain(w)}.` } : { x: w };
    }
    if (p.of) { const o = p.of.find(o => String(o) === String(x)); return o !== undefined ? { x: o } : { say: `${p.label}: there is no choice “${x}”.` }; }
    if (p.text) return /^\d{4,5}$/.test(String(x).trim()) ? { x: String(x).trim() } : { say: `${p.label}: type four or five digits.` };
    if (typeof p.v === 'boolean') return x === true || x === '1' ? { x: true } : x === false || x === '0' ? { x: false } : { say: `${p.label}: 0 or 1.` };
    return typeof x === 'string' && x.length < 40 ? { x } : { say: `${p.label || p.name}: not known.` };
  }

  /* ---------- files with commas ---------- */
  // Text for a file in plain ASCII, which every program reads alike: Greek letters and signs as words, raised and lowered figures as figures
  const GREEK = Object.fromEntries('α alpha β beta γ gamma δ delta ε epsilon ζ zeta η eta θ theta κ kappa λ lambda μ mu ν nu ξ xi π pi ρ rho σ sigma τ tau φ phi χ chi ψ psi ω omega Γ Gamma Δ Delta Θ Theta Λ Lambda Φ Phi Ω Omega'.split(' ').reduce((l, q, i, a) => (i % 2 ? l : [...l, [q, a[i + 1]]]), []));
  const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹', LOWERED = '₀₁₂₃₄₅₆₇₈₉', SIGNS = { '−': '-', '–': '-', '’': "'", '‘': "'", '“': '"', '”': '"', '×': 'x', '·': ' ', '…': '...', '∞': 'inf', '√': 'sqrt ', '±': '+-', '≥': '>=', '≤': '<=', 'ₓ': 'x', 'ₛ': 's', 'ₑ': 'e', 'ᵢ': 'i', 'ₙ': 'n', '′': "'", '∂': 'd', 'á': 'a', 'é': 'e', 'ö': 'o', 'ü': 'u', 'ℓ': 'l', 'µ': 'u', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ' };
  const ascii = t => String(t).replace(/ ?°C/g, ' deg C').replace(/(\d) ?°/g, '$1 degrees').replace(/°/g, 'degrees').replace(/([A-Za-z0-9)]?)([α-ωΑ-Ω])(?=(.?))/g, (m, a, g, b) => a + (a ? ' ' : '') + (GREEK[g] || g) + (/[A-Za-zα-ωΑ-Ω]/.test(b) ? ' ' : ''))
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|⁺/g, q => (q === '⁺' ? '+' : '^' + [...q].map(c => (c === '⁻' ? '-' : RAISED.indexOf(c))).join(''))).replace(/[₀-₉]/g, c => LOWERED.indexOf(c)).replace(/[^\x20-\x7e]/g, c => SIGNS[c] ?? '?').replace(/ {2,}/g, ' ').trim();
  // A result as the page shows it, taken apart: [number, unit]; a text without one number stays as it is
  function parted(t) {
    const m = String(t).trim().match(/^([−-]?\d[\d,]*(?:[ \u00a0\u202f]\d{3})*(?:\.\d+)?)(?: ?[×x] ?10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?: ?([^\d\s,.±–−/=<>][^\d,±=]*))?$/); if (!m || /^(of|and|to)\b/.test(m[3] || '')) return [String(t).trim(), ''];
    const x = Number(m[1].replace(/[, \u00a0\u202f]/g, '').replace('−', '-')), e = m[2] ? Number(ascii(m[2]).slice(1)) : 0; return [m[1] === '10' && !m[2] && /^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/.test(m[3] || '') ? 10 ** Number(ascii(m[3]).slice(1)) : Number(`${x}e${e}`), m[3] && !/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+$/.test(m[3]) ? m[3] : ''];
  }
  const UNIT = /, ((?:10[⁻⁰-⁹¹²³]+ )?(?:%|percent|degrees|Pa|kPa|K|kg|t|N|kN|m|mm|km|s|chords|periods|knots|m\/s|km\/s|rad\/s|m²|m²\/s|kg\/m[²³]|N\/m²|1\/rad|D\/U|per m|m rms)(?: (?:of|per) .+)?)(?: \([^)]*\))?$/;
  const settings = (t, v) => t.params.filter(p => !p.hidden).map(p => { const x = v[p.name], u = p.lo != null && p.label.match(UNIT); return [u ? p.label.replace(', ' + u[1], '') : p.label, typeof x === 'boolean' ? (x ? 'yes' : 'no') : typeof x === 'number' ? Number(x.toPrecision(8)) : x, u ? u[1] : '']; });
  const warned = f => (f.warn || []).map(w => 'Warning: ' + w);
  const head = (t, v, f) => [`Playground: ${t.name}`, `Settings: ${settings(t, v).map(([n, x, u]) => `${n} = ${x}${u ? ' ' + u : ''}`).join('; ')}`, ...(f.model ? ['Model: ' + f.model] : []), ...warned(f)];
  // The values and results of the case, or of both cases that are compared: one line for each
  function results(t, v, f) {
    const all = v.ref ? [[v.tag, v, f], [v.tag === 'A' ? 'B' : 'A', v.ref, null]].sort((a, b) => (a[0] < b[0] ? -1 : 1)) : [['A', v, f]];
    return { name: 'results', label: 'Settings and results', file: `${t.id}-results`, about: [`Playground: ${t.name}`, ...(f.model ? ['Model: ' + f.model] : []), ...warned(f), `The results are rounded as on the page.${v.ref ? ' The address below is that of case ' + v.tag + '.' : ''}`], cols: ['case', 'kind', 'name', 'value', 'unit'],
      rows: () => all.flatMap(([k, v, f]) => { let g = f; if (!g) { g = new Fig(); const w = { ...v }; t.make(g, w); } return [...settings(t, v).map(q => [k, 'setting', ...q]), ...g.facts.map(([n, x]) => [k, 'result', n.trim(), ...parted(x)])]; }) };
  }

  // The points of a test as a file, with their source and without the values of the model
  const tested = (t, d) => ({ name: 'measured', label: 'Measured points', file: `${t.id}-measured-${d.id}`, about: [`Playground: ${t.name}`, `Measured: ${d.who}`, `Test: ${d.what}`, d.read, `Source: ${d.link}`], cols: d.cols, rows: () => d.rows });

  // held: how far the axes reached before, see reach(). Gives the marks, a note, the values used and how far the axes reach now.
  function build(id, values, widthOf, held) {
    if (widthOf) measure = widthOf;
    const t = list.find(x => x.id === id), read = from => {
      const v = {}; t.params.forEach(p => {
        let x = from && from[p.name] != null ? from[p.name] : p.v;
        if (p.lo != null) { x = Number(x); if (!isFinite(x) || x < p.lo || x > p.hi) no(`${p.label} must be from ${p.lo} to ${p.hi}.`.replace(/-/g, '−')); if (p.whole) x = Math.min(p.hi, p.lo + p.step * Math.round((x - p.lo) / p.step)); }
        v[p.name] = typeof x === 'string' ? x.trim() : x;
      }); return v;
    }, v = read(values);
    if (t.play && values && values.ref) { v.ref = read(values.ref); v.tag = values.tag === 'A' ? 'A' : 'B'; }      // a second case, to compare with
    // the test whose points belong on the figure: f.test. off = the labels of the values that no longer fit it
    const test = t.play && t.play.measured && values && t.play.measured[values.test - 1], off = test ? test.like.filter(k => (typeof v[k] === 'number' ? abs(v[k] - test.set[k]) > 1e-6 : v[k] !== test.set[k])) : []; if (test) v.test = values.test;
    const f = new Fig(held); f.test = test && !off.length ? test : null; const note = t.make(f, v), warn = (t.limits || []).filter(l => l.when(v, f)).map(l => (typeof l.say === 'function' ? l.say(v, f) : l.say)); f.warn = warn;
    const fields = (f.fields || []).map(q => { const p = t.params.find(p => p.name === q.name); return { lo: p.lo, hi: p.hi, step: p.step, whole: p.whole, value: v[q.name], set: x => ({ [q.name]: x }), ...q }; });
    return { marks: f.m, note, v, held: f.next, flow: f.flow, tip: f.tip, handles: f.handles, facts: f.facts, model: f.model, warn, goals: t.play && t.play.challenge ? t.play.challenge.goals(v, f) : [], fields, data: [results(t, v, f), ...f.data.map(d => ({ file: `${id}-${d.name}`, about: [...head(t, v, f), ...(d.more || [])], ...d })), ...(f.test ? [tested(t, f.test.data)] : [])], parts: f.parts,
      test: test ? { off: off.map(k => t.params.find(p => p.name === k)).map(p => (p.hidden ? 'the shape' : p.label.replace(/,.*| \(.*/, ''))).filter((x, i, l) => l.indexOf(x) === i), then: () => test.then(v, f) } : null };
  }
  // In place of a figure whose values the theory does not cover: a frame as large as the usual figure, with the values and the reason.
  function refuse(id, values, message, widthOf) {
    const t = list.find(x => x.id === id), b = [Infinity, Infinity, -Infinity, -Infinity], f = new Fig(), see = (x, y) => { b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y); };
    build(id, {}, widthOf).marks.forEach(m => (m.pts || m.arrow || [[m.x, m.y], [m.x + measure(m.text, m.size), m.y + m.size]]).forEach(q => see(...q)));
    const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, wide = (b[2] - b[0]) * 0.86, lines = [''];
    message.split(' ').forEach(w => { const l = lines[lines.length - 1], n = l ? l + ' ' + w : w; if (l && measure(n, 30) > wide) lines.push(w); else lines[lines.length - 1] = n; });
    const set = t.params.filter(p => p.lo != null).map(p => p.label.replace(', degrees', '') + ' = ' + String(values[p.name] != null ? values[p.name] : p.v).replace('-', '−') + (/degrees/.test(p.label) ? '°' : '')).join(', ');
    f.box([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], { c: GRAY });
    const top = y - (lines.length * 40 + 50) / 2 + 20; f.text(x, top, set, { size: 30 }); lines.forEach((l, i) => f.text(x, top + 56 + i * 40, l, { c: RED }));
    return f.m;
  }
  /* ---------- parts that the playgrounds share ---------- */
  const ease = t => (1 - cos(PI * max(0, min(1, t)))) / 2, slope = (t, l) => (t > 0 && t < 1 ? PI * sin(PI * t) / 2 / l : 0);
  const terms = (f, t) => { f.model = t; return f.text(30, 880, 'Model: ' + t, { at: 0, size: 20, c: 'muted' }); };      // what is left out stays on the figure
  // The table of values, a line every 40 units: [name, value, color]. With a second case there are two columns, A and B.
  const rows = (f, x, y, list, v, other) => {
    const two = !!other, size = two ? 22 : 26, far = x + 460, near = x + 330, mine = !two || v.tag === 'B' ? far : near;
    if (two) f.text(near, y - 36, 'A', { at: 1, size: 26, c: v.tag === 'A' ? BLUE : GRAY }).text(far, y - 36, 'B', { at: 1, size: 26, c: v.tag === 'B' ? BLUE : GRAY });
    list.forEach(([name, value, c], i) => { f.fact(name, value).text(x, y + i * 40, name, { at: 0, size, c: c || K }); f.text(mine, y + i * 40, value, { at: 1, size, c: c || K }); if (two) f.text(mine === far ? near : far, y + i * 40, other[i][1], { at: 1, size, c: GRAY }); });
  };
  const OLD = { c: GRAY, dash: 'dash', w: 3 };             // the lines of the second case
  const tx = String.raw, n = (x, d) => (abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d), sci = x => { const e = Math.floor(Math.log10(abs(x))); return `${n(x / 10 ** e, 2)}\\times10^{${e}}`; };      // numbers for the equations
  const wrap = (f, x, y, words, o) => words.forEach((t, i) => f.text(x, y + i * 34, t, { at: 0, size: 26, ...o }));
  // the color of the flow by its Mach number: blue below 1, orange above
  const mix = (k, from, to) => `color-mix(in srgb, var(--${to}) ${(100 * max(0, min(1, k || 0))).toFixed(1)}%, var(--${from}))`;
  const tint = M => (M <= 1 ? mix(M, 'flow-slow', 'flow-sub') : mix((M - 1) / 3, 'flow-super', 'flow-fast'));

  /* ---------- keys and limits: the scale of colors and arrows, and curves that leave their axes ---------- */
  Object.assign(Fig.prototype, {
    colorKey(x, y, colors, labels, { w = 200, h = 14, title, size = 20 } = {}) {
      const d = w / colors.length; colors.forEach((c, i) => this.m.push({ pts: [[x + i * d, y], [x + (i + 1) * d + 0.4, y], [x + (i + 1) * d + 0.4, y + h], [x + i * d, y + h]], c, w: 0.1, area: true, key: 'color' }));
      this.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], { c: GRAY, w: 1.5 }); labels.forEach(([i, t]) => { this.text(x + i * d, y - 0.62 * size, t, { size }); this.m[this.m.length - 1].key = 'color'; });
      if (title) this.text(x - 14, y + h / 2, title, { at: 1, size: size + 2 }); return this;
    },
    // the colors of tint(): Mach number 0 to 4
    machKey(x, y, o) { return this.colorKey(x, y, range(16, i => tint((i + 0.5) / 4)), [[0, '0'], [4, '1'], [8, '2'], [16, '4']], { w: 200, title: 'M', ...o }); },
    arrowKey(x, y, length, text, o = {}) {
      const { up, size = 22, ...look } = o; this.m.push({ arrow: up ? [[x, y + up * length / 2], [x, y - up * length / 2]] : [[x, y], [x + length, y]], c: K, w: 4, ...look, key: 'arrow' });
      return this.text(x + (up ? 0 : length) + 14, y, text, { at: 0, size, c: look.c });
    },
    heads(l, o = {}, at = [0.2, 0.7]) {
      const d = [0]; l.forEach((q, i) => { if (i) d.push(d[i - 1] + hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1])); }); const all = d[d.length - 1], s = 1.2 * 22; if (all < 60) return this;
      at.forEach(k => { const i = max(1, d.findIndex(x => x >= k * all)), j = max(0, d.findIndex(x => x >= d[i] - s * 0.6) - 1), b = l[i], a = l[j], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; this.m.push({ pts: [[b[0] + 4 * u[0], b[1] + 4 * u[1]], [b[0] - s * u[0] - 0.4 * s * u[1], b[1] - s * u[1] + 0.4 * s * u[0]], [b[0] - s * u[0] + 0.4 * s * u[1], b[1] - s * u[1] - 0.4 * s * u[0]]], c: ORANGE, w: 0.1, ...o, area: true, key: 'head' }); }); return this;
    },
    steps(most, room, units) { const unit = units.find(u => most <= u * 1.0001) || units[units.length - 1]; return { unit, k: room / unit }; },
    beyond(p, up, text, { c = K, side = 0, size = 20 } = {}) {
      const s = up ? 1 : -1; this.m.push({ pts: [[p[0], p[1] + 2 * s], [p[0] - 9, p[1] + 20 * s], [p[0] + 9, p[1] + 20 * s]], c, w: 0.1, area: true, key: 'limit' });
      if (text) this.text(p[0] + 16 * side, p[1] + (side ? 13 : 34) * s, text, { at: side > 0 ? 0 : side < 0 ? 1 : 0.5, size, c, halo: true }); return this;
    },
    within(P, points, lo, hi, o = {}, say) {
      const l = points.filter(q => !Number.isNaN(q[1])), far = 0.004 * (hi - lo), off = q => (q[1] > hi + far ? 1 : q[1] < lo - far ? -1 : 0), left = [], cross = (a, b, y) => (isFinite(a[1]) && isFinite(b[1]) ? a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) : isFinite(a[1]) ? a[0] : b[0]);
      let part = [], now = null; const put = () => { this.line(part, o); part = []; };
      l.forEach((q, i) => {
        const s = off(q), p = l[i - 1], was = p ? off(p) : 0, Y = k => (k > 0 ? hi : lo);
        if (p && s !== was) { if (was) { const x = cross(p, q, Y(was)); now.b = x; now = null; part = [P(x, Y(was))]; } if (s) { const x = cross(p, q, Y(s)); part.push(P(x, Y(s))); put(); now = { s, a: x, y: q[1] }; left.push(now); } }
        else if (!p && s) left.push(now = { s, y: q[1] });
        if (s) { if (s * q[1] > s * now.y) now.y = q[1]; } else part.push(P(...q));
      }); put();
      const [x0, x1] = l.length ? [P(l[0][0], hi)[0], P(l[l.length - 1][0], hi)[0]] : [0, 0], box = P.box || [Math.min(x0, x1), 0, Math.abs(x1 - x0), 0];
      const flip = l.length && P(l[0][0], hi)[1] > P(l[0][0], lo)[1]; [1, -1].forEach(s => { const g = left.filter(e => e.s === s), top = g.reduce((a, e) => (!a || s * e.y > s * a.y ? e : a), null);
        g.forEach((e, i) => { if (e !== top && (g.length > 9 && i % Math.ceil(g.length / 9))) return;
          const whole = e.a == null && e.b == null, x = whole ? (l[0][0] + l[l.length - 1][0]) / 2 : e.a == null ? e.b : e.a, p = P(x, s > 0 ? hi : lo), t = e === top && say ? say(e.y) : '', w = t ? 24 + t.length * 11 : 0, right = box[0] + box[2] - p[0], left = p[0] - box[0], go = whole ? 0 : e.a == null ? -1 : 1;
          this.beyond(p, flip ? s < 0 : s > 0, t, { c: o.c, side: whole ? 0 : go > 0 ? (right > w ? 1 : -1) : left > w ? -1 : 1 }); }); });
      return this;
    }
  });

  const kit = { G, nice, K, BLUE, RED, GREEN, ORANGE, GRAY, BODY, rad, deg, range, fx, solve, stream, cut, stalls, num, whole, CODE, T0, p0, ease, slope, terms, rows, OLD, tx, n, sci, wrap, mix, tint, beyond };
  // a table of f.data as the text of a CSV file; a text with a comma or a quotation mark stands in quotation marks
  const cell = x => { if (typeof x === 'number') return isFinite(x) ? String(Number(x.toPrecision(8))) : ''; const t = ascii(x); return /[",]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const csv = (d, address) => [...d.about.map(ascii), ...(address ? ['case: ' + address] : []), 'Open Aerodynamics, K. Kara, Oklahoma State University. CC BY 4.0'].map(t => '# ' + t).concat(d.cols.join(','), d.rows().map(r => r.map(cell).join(','))).join('\n') + '\n';
  const calc = { foil, shock, fan, nu: nuOf, mu, diamond, panels, machOf, areaRatio, pShock, mShock, p0Shock, turn: turnOf, betaMax: betaOf };
  const ANY = 'Select any part of the figure for the equation behind it.';      // the last sentence of the box above the figure
  return { ANY, kit, calc, list, build, csv, refuse, value, words, add: t => list.push(t) };
})();

/* ---------- airfoils in incompressible flow: NACA 4-digit geometry, thin airfoil theory, a vortex panel method, the Joukowski airfoil ---------- */
/* Lengths are in chords, speeds in units of V∞ and angles in radians. A circulation is positive clockwise, a moment positive nose-up.
   The panel method is written apart from the one in figures.js, and tools/check-tables.js compares the two. Needs no other script. */
const AF=(()=>{
  const PI=Math.PI,{sin,cos,tan,atan,atan2,acos,asin,sqrt,hypot,log,abs,min,max}=Math;
  /* NACA 4-digit series: largest camber m at x = p, thickness t (all as fractions of the chord), with a closed trailing edge */
  function naca(m,p,t){
    const zc=x=>!m?0:x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)**2)*(1-2*p+2*p*x-x*x), slope=x=>!m?0:2*m/(x<p?p*p:(1-p)**2)*(p-x);
    const half=x=>5*t*(0.2969*sqrt(x)-0.126*x-0.3516*x*x+0.2843*x**3-0.1036*x**4);
    const side=(x,s)=>{const a=atan(slope(x)),y=half(x);return [x-s*y*sin(a),zc(x)+s*y*cos(a)];};
    /* n panels (even), closer together at both edges: from the trailing edge along the lower side to the nose and back along the upper side */
    const outline=n=>{const o=[];for(let i=0;i<=n;i++)o.push(side((1+cos(2*PI*i/n))/2,i<=n/2?-1:1));return o;};
    return {m,p,t,zc,slope,half,side,outline,nose:1.1019*t*t};}
  /* thin airfoil theory for the same camber lines. With x = (1 - cos θ)/2 the slope is a + b cos θ on each of the two arcs, so the
     integrals for A0, A1, A2, ... are exact. */
  function thin(alpha,m,p,terms=60){
    const tp=m?acos(1-2*p):PI,arc=(k,t0,t1)=>[k*(p-0.5),k/2,t0,t1],arcs=m?[arc(2*m/(p*p),0,tp),arc(2*m/((1-p)**2),tp,PI)]:[];
    const S=(k,t)=>k?sin(k*t)/k:t,I=n=>arcs.reduce((s,[a,b,u,v])=>s+a*(S(n,v)-S(n,u))+b/2*(S(n-1,v)-S(n-1,u)+S(n+1,v)-S(n+1,u)),0);   // ∫ (dz/dx) cos nθ dθ
    const A=[alpha-I(0)/PI];for(let n=1;n<=terms;n++)A.push(2/PI*I(n));
    const cl=PI*(2*A[0]+A[1]),cm=PI/4*(A[2]-A[1]);
    const first=t=>2*A[0]*(1+cos(t))/sin(t),rest=t=>{let s=0;for(let n=1;n<=terms;n++)s+=A[n]*sin(n*t);return 2*s;};       // the two parts of γ/V∞
    return {A,tp,cl,cm,cmle:cm-cl/4,a0:(I(0)-I(1))/PI,first,rest,gamma:t=>first(t)+rest(t),xcp:0.25-cm/cl};}
  /* vortex panel method: straight panels whose strength γ varies linearly between their ends, no flow through the N midpoints, and
     the Kutta condition that the strengths at the two ends of the outline add up to zero. pts = outline as above. */
  function panels(pts){
    const N=pts.length-1,P=[];for(let j=0;j<N;j++){const [x,y]=pts[j],dx=pts[j+1][0]-x,dy=pts[j+1][1]-y,s=hypot(dx,dy);P.push({x0:x,y0:y,s,c:dx/s,n:dy/s,x:x+dx/2,y:y+dy/2});}
    /* velocity at (x, y) for unit strength at the first and at the second end of panel q: [u1, v1, u2, v2] */
    const unit=(q,x,y,self)=>{const dx=x-q.x0,dy=y-q.y0,a=dx*q.c+dy*q.n,b=self?0:dy*q.c-dx*q.n,r1=a*a+b*b,B=self?PI:atan2(b*q.s,r1-a*q.s),L=self?0:0.5*log(r1/((a-q.s)**2+b*b));
      const u2=(a*B-b*L)/q.s,v2=-(a*L-q.s+b*B)/q.s,u1=B-u2,v1=-L-v2,k=1/(2*PI),t=(u,v)=>[k*(u*q.c-v*q.n),k*(u*q.n+v*q.c)];return [...t(u1,v1),...t(u2,v2)];};
    const M=[];for(let i=0;i<N;i++){const r=new Float64Array(N+3),e=P[i];P.forEach((q,j)=>{const w=unit(q,e.x,e.y,i===j);r[j]+=-w[0]*e.n+w[1]*e.c;r[j+1]+=-w[2]*e.n+w[3]*e.c;});r[N+1]=e.n;r[N+2]=-e.c;M.push(r);}
    const K=new Float64Array(N+3);K[0]=K[N]=1;M.push(K);const raw=M.slice(0,2).map(r=>Array.from(r));
    for(let c=0;c<=N;c++){let b=c;for(let r=c+1;r<=N;r++)if(abs(M[r][c])>abs(M[b][c]))b=r;[M[c],M[b]]=[M[b],M[c]];for(let r=c+1;r<=N;r++){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=N+2;k++)M[r][k]-=f*M[c][k];}}
    const G=[1,2].map(m=>{const g=new Float64Array(N+1);for(let r=N;r>=0;r--){let s=M[r][N+m];for(let k=r+1;k<=N;k++)s-=M[r][k]*g[k];g[r]=s/M[r][r];}return g;});
    /* the strengths are linear in the free stream, so any angle of attack is a sum of the two solutions */
    const at=alpha=>{const ca=cos(alpha),sa=sin(alpha),g=G[0].map((v,i)=>v*ca+G[1][i]*sa);
      const vel=(x,y,k=-1)=>{let u=ca,v=sa;for(let j=0;j<N;j++){const w=unit(P[j],x,y,j===k);u+=w[0]*g[j]+w[2]*g[j+1];v+=w[1]*g[j]+w[3]*g[j+1];}return [u,v];};
      const mid=P.map((q,i)=>{const [u,v]=vel(q.x,q.y,i),w=u*q.c+v*q.n;return {x:q.x,y:q.y,s:q.s,c:q.c,n:q.n,cp:1-w*w,up:i>=N/2,leak:-u*q.n+v*q.c};});
      let cn=0,ca2=0,cm=0;mid.forEach(q=>{const fx=q.cp*q.s*q.n,fy=-q.cp*q.s*q.c;ca2+=fx;cn+=fy;cm-=(q.x-0.25)*fy-q.y*fx;});
      let circ=0;P.forEach((q,j)=>{circ+=(g[j]+g[j+1])/2*q.s;});
      return {g,vel,mid,circ,cl:2*circ,clp:cn*ca-ca2*sa,cd:ca2*ca+cn*sa,cm};};
    return {N,P,at};}
  /* Joukowski airfoil z = ζ + 1/ζ of a circle through ζ = 1 with its center at (-e, h), with the fraction k of the Kutta circulation.
     circle: the lifting cylinder in coordinates X at its center with the stream along the real axis; place(X): the point of the airfoil,
     turned so that the stream is level, in chords from the quarter chord. */
  function joukowski(e,h,alpha,k,cylinder){
    const a=hypot(1+e,h),beta=asin(h/a),map=(x,y)=>{const q=x*x+y*y;return [x+x/q,y-y/q];},circ=4*PI*a*sin(alpha+beta)*k,C=cylinder(1,a,circ);
    let lo=9,hi=-9;for(let i=0;i<=1440;i++){const t=2*PI*i/1440,x=map(-e+a*cos(t),h+a*sin(t))[0];lo=min(lo,x);hi=max(hi,x);}const c=hi-lo;
    const zeta=(x,y)=>[-e+x*cos(alpha)-y*sin(alpha),h+x*sin(alpha)+y*cos(alpha)],foil=(x,y)=>{const [u,v]=map(...zeta(x,y));return [(u-lo)/c,v/c];};
    const place=(x,y)=>{const [u,v]=foil(x,y),d=u-0.25;return [d*cos(alpha)+v*sin(alpha),v*cos(alpha)-d*sin(alpha)];};
    const te=-(alpha+beta),edge=abs(k-1)<1e-9||abs(sin(alpha+beta))<1e-12?cos(alpha+beta)/a:Infinity;      // angle of the trailing edge on the circle, and the speed there
    const speed=t=>{const [x,y]=zeta(a*cos(t),a*sin(t)),q=x*x+y*y,w=hypot(1-(x*x-y*y)/(q*q),2*x*y/(q*q));return w<1e-6?edge:abs(C.vt(t))/w;};
    return {a,beta,c,circ:circ/c,cl:2*circ/c,C,foil,place,te,edge,speed,stag:[PI+asin(min(1,C.g)),-asin(min(1,C.g))]};}
  return {naca,thin,panels,joukowski};
})();

/* Our large-eddy simulations of five long streets across the wind, written by tools/les/streetsout.py from runs of tools/les/les.c. Buildings of the
   height h = 16 cells and the width h, layer of the depth 4 h. Lengths in units of h, velocities in units of the mean speed at 2 h. For each street:
   w = width, k = speed at 2 h in friction velocities, we = rms value of the vertical velocity at the roof, lines = mean streamlines [[x, z], ...],
   U, V, s = mean velocity across the street, upward, and rms value of all fluctuations: one row for each height in Z, values at equal steps over the width */
const STREETS = (() => { const Z = [0.03125, 0.09375, 0.15625, 0.28125, 0.46875, 0.65625, 0.84375, 0.96875, 1.03125, 1.21875, 1.46875], D = [{"w":0.5,"k":19.8,"we":0.0245,"U":[[-0.016,-0.04,-0.053,-0.059,-0.059,-0.053,-0.038,-0.014],[-0.008,-0.023,-0.034,-0.04,-0.041,-0.037,-0.027,-0.01],[-0.006,-0.016,-0.023,-0.028,-0.03,-0.028,-0.021,-0.008],[-0.003,-0.006,-0.009,-0.01,-0.011,-0.011,-0.01,-0.004],[0.001,0.003,0.003,0.002,0.001,-0.001,-0.003,-0.002],[0.0,0.001,0.003,0.005,0.004,0.002,-0.002,-0.002],[0.01,0.023,0.025,0.025,0.024,0.02,0.014,0.005],[0.036,0.075,0.096,0.107,0.117,0.119,0.114,0.064],[0.652,0.652,0.653,0.653,0.652,0.651,0.646,0.643],[0.815,0.814,0.813,0.812,0.812,0.812,0.813,0.814],[0.905,0.904,0.904,0.904,0.904,0.904,0.904,0.904]],"V":[[0.016,0.008,0.005,0.002,-0.001,-0.005,-0.01,-0.014],[0.039,0.023,0.013,0.005,-0.003,-0.014,-0.026,-0.039],[0.053,0.034,0.021,0.009,-0.004,-0.019,-0.037,-0.058],[0.068,0.046,0.029,0.014,-0.003,-0.024,-0.049,-0.082],[0.071,0.048,0.032,0.016,-0.0,-0.022,-0.048,-0.098],[0.064,0.045,0.03,0.017,0.005,-0.015,-0.037,-0.11],[0.043,0.036,0.025,0.012,0.013,-0.009,-0.012,-0.112],[-0.004,0.026,-0.013,0.021,-0.016,0.017,-0.026,-0.012],[-0.03,0.014,-0.023,0.019,-0.022,0.022,-0.022,0.036],[-0.004,-0.003,-0.003,-0.001,-0.0,0.002,0.003,0.005],[-0.001,-0.001,-0.001,-0.0,0.0,0.001,0.001,0.001]],"s":[[0.037,0.041,0.044,0.046,0.047,0.048,0.047,0.046],[0.039,0.04,0.04,0.041,0.042,0.043,0.044,0.049],[0.038,0.038,0.039,0.041,0.043,0.045,0.047,0.052],[0.038,0.039,0.04,0.042,0.045,0.048,0.05,0.053],[0.039,0.041,0.041,0.041,0.045,0.051,0.056,0.057],[0.035,0.035,0.034,0.037,0.042,0.05,0.058,0.059],[0.03,0.029,0.03,0.032,0.037,0.043,0.058,0.065],[0.038,0.045,0.059,0.068,0.078,0.082,0.093,0.077],[0.123,0.122,0.124,0.124,0.127,0.127,0.131,0.13],[0.114,0.114,0.114,0.115,0.115,0.114,0.114,0.114],[0.104,0.104,0.104,0.104,0.104,0.104,0.104,0.104]],"lines":[[[0.219,0.29],[0.209,0.312],[0.198,0.375],[0.194,0.438],[0.206,0.562],[0.219,0.613],[0.252,0.688],[0.281,0.72],[0.344,0.697],[0.347,0.688],[0.355,0.562],[0.353,0.438],[0.347,0.375],[0.344,0.355],[0.325,0.312],[0.281,0.26],[0.219,0.29]],[[0.219,0.167],[0.185,0.188],[0.156,0.222],[0.145,0.25],[0.132,0.312],[0.126,0.438],[0.132,0.562],[0.142,0.625],[0.147,0.688],[0.156,0.716],[0.174,0.75],[0.196,0.812],[0.219,0.83],[0.281,0.863],[0.344,0.873],[0.406,0.837],[0.411,0.812],[0.415,0.687],[0.413,0.562],[0.406,0.399],[0.393,0.312],[0.376,0.25],[0.344,0.188],[0.281,0.161],[0.219,0.167]],[[0.156,0.12],[0.15,0.125],[0.104,0.188],[0.094,0.223],[0.083,0.312],[0.08,0.438],[0.083,0.562],[0.089,0.625],[0.09,0.688],[0.108,0.75],[0.113,0.812],[0.156,0.867],[0.219,0.917],[0.281,0.936],[0.315,0.938],[0.349,0.938],[0.406,0.925],[0.434,0.875],[0.443,0.812],[0.444,0.688],[0.437,0.438],[0.43,0.312],[0.423,0.25],[0.409,0.188],[0.406,0.181],[0.358,0.125],[0.344,0.115],[0.281,0.1],[0.219,0.102],[0.156,0.12]],[[0.156,0.06],[0.144,0.062],[0.094,0.091],[0.074,0.125],[0.057,0.188],[0.051,0.25],[0.047,0.312],[0.045,0.438],[0.051,0.688],[0.06,0.75],[0.062,0.812],[0.093,0.875],[0.094,0.938],[0.156,0.948],[0.219,0.953],[0.344,0.955],[0.406,0.952],[0.444,0.938],[0.47,0.875],[0.472,0.75],[0.466,0.438],[0.461,0.312],[0.456,0.25],[0.448,0.188],[0.429,0.125],[0.406,0.091],[0.354,0.062],[0.281,0.053],[0.219,0.053],[0.156,0.06]],[[0.094,0.032],[0.042,0.062],[0.031,0.095],[0.026,0.125],[0.021,0.188],[0.017,0.438],[0.019,0.688],[0.022,0.812],[0.035,0.875],[0.032,0.938],[0.094,0.963],[0.156,0.968],[0.219,0.97],[0.344,0.971],[0.406,0.969],[0.469,0.95],[0.481,0.938],[0.488,0.875],[0.489,0.812],[0.483,0.25],[0.481,0.188],[0.474,0.125],[0.469,0.1],[0.453,0.062],[0.406,0.033],[0.344,0.024],[0.281,0.021],[0.156,0.024],[0.094,0.032]],[[0.0,1.074],[0.344,1.072],[0.5,1.075]],[[0.0,1.167],[0.5,1.168]],[[0.0,1.289],[0.5,1.29]]]},{"w":1.0,"k":15.49,"we":0.0465,"U":[[-0.017,-0.053,-0.091,-0.127,-0.157,-0.182,-0.202,-0.216,-0.223,-0.224,-0.219,-0.206,-0.185,-0.154,-0.109,-0.04],[-0.02,-0.057,-0.09,-0.121,-0.147,-0.169,-0.185,-0.195,-0.199,-0.196,-0.187,-0.171,-0.148,-0.116,-0.078,-0.029],[-0.018,-0.051,-0.08,-0.106,-0.128,-0.146,-0.159,-0.167,-0.169,-0.165,-0.156,-0.141,-0.12,-0.092,-0.06,-0.022],[-0.011,-0.033,-0.053,-0.07,-0.085,-0.096,-0.103,-0.106,-0.106,-0.103,-0.096,-0.086,-0.073,-0.056,-0.036,-0.013],[-0.001,-0.004,-0.006,-0.008,-0.01,-0.011,-0.012,-0.013,-0.013,-0.013,-0.013,-0.012,-0.011,-0.011,-0.01,-0.005],[0.008,0.024,0.039,0.053,0.064,0.072,0.077,0.079,0.079,0.075,0.069,0.06,0.047,0.031,0.014,0.003],[0.017,0.049,0.079,0.103,0.124,0.14,0.152,0.158,0.16,0.155,0.146,0.131,0.112,0.088,0.06,0.024],[0.036,0.087,0.124,0.151,0.174,0.193,0.211,0.225,0.237,0.245,0.253,0.255,0.258,0.247,0.224,0.12],[0.617,0.616,0.618,0.62,0.621,0.622,0.621,0.622,0.62,0.619,0.616,0.613,0.606,0.6,0.584,0.586],[0.751,0.75,0.75,0.75,0.751,0.752,0.753,0.753,0.753,0.752,0.751,0.75,0.749,0.748,0.748,0.75],[0.863,0.863,0.863,0.863,0.863,0.863,0.863,0.863,0.863,0.863,0.862,0.862,0.862,0.863,0.863,0.863]],"V":[[0.016,0.02,0.019,0.017,0.014,0.011,0.008,0.005,0.002,-0.001,-0.005,-0.008,-0.013,-0.018,-0.027,-0.042],[0.052,0.057,0.054,0.047,0.04,0.032,0.023,0.014,0.005,-0.005,-0.015,-0.027,-0.039,-0.054,-0.073,-0.114],[0.088,0.09,0.084,0.074,0.062,0.049,0.035,0.02,0.005,-0.011,-0.028,-0.046,-0.065,-0.088,-0.109,-0.166],[0.146,0.142,0.131,0.115,0.095,0.074,0.05,0.027,0.002,-0.023,-0.049,-0.076,-0.104,-0.139,-0.161,-0.234],[0.185,0.178,0.162,0.142,0.116,0.089,0.059,0.029,-0.001,-0.032,-0.062,-0.096,-0.126,-0.167,-0.196,-0.283],[0.165,0.158,0.143,0.126,0.104,0.081,0.056,0.028,0.003,-0.025,-0.051,-0.081,-0.105,-0.141,-0.174,-0.286],[0.088,0.091,0.076,0.072,0.057,0.051,0.033,0.025,0.005,-0.003,-0.022,-0.03,-0.048,-0.065,-0.109,-0.223],[-0.017,0.05,-0.013,0.049,-0.015,0.047,-0.023,0.041,-0.034,0.034,-0.047,0.027,-0.06,0.019,-0.082,0.012],[-0.041,0.025,-0.026,0.034,-0.024,0.036,-0.029,0.033,-0.038,0.03,-0.048,0.028,-0.057,0.034,-0.059,0.091],[-0.006,-0.001,-0.003,0.001,-0.001,0.002,-0.001,0.002,-0.002,0.0,-0.003,0.0,-0.002,0.003,0.003,0.01],[-0.002,-0.001,-0.001,-0.001,-0.001,-0.0,-0.0,0.0,-0.0,0.0,0.0,0.001,0.001,0.002,0.002,0.002]],"s":[[0.062,0.066,0.07,0.071,0.073,0.075,0.078,0.082,0.085,0.088,0.092,0.095,0.098,0.101,0.101,0.098],[0.063,0.064,0.068,0.071,0.072,0.073,0.074,0.076,0.077,0.079,0.082,0.084,0.087,0.091,0.095,0.112],[0.063,0.062,0.065,0.067,0.069,0.071,0.072,0.073,0.074,0.075,0.077,0.08,0.084,0.09,0.099,0.117],[0.062,0.06,0.064,0.066,0.066,0.066,0.065,0.064,0.064,0.063,0.063,0.065,0.071,0.08,0.098,0.114],[0.059,0.058,0.061,0.063,0.064,0.064,0.065,0.066,0.065,0.063,0.061,0.059,0.063,0.071,0.09,0.115],[0.055,0.054,0.055,0.056,0.058,0.059,0.06,0.061,0.061,0.06,0.059,0.057,0.06,0.068,0.089,0.128],[0.056,0.049,0.054,0.05,0.054,0.053,0.056,0.056,0.057,0.059,0.061,0.066,0.072,0.081,0.102,0.146],[0.08,0.069,0.092,0.087,0.104,0.101,0.115,0.114,0.127,0.129,0.143,0.147,0.164,0.16,0.178,0.146],[0.185,0.181,0.187,0.185,0.191,0.19,0.196,0.196,0.203,0.203,0.21,0.211,0.218,0.215,0.219,0.21],[0.165,0.165,0.164,0.164,0.164,0.164,0.164,0.163,0.163,0.163,0.163,0.163,0.163,0.162,0.162,0.161],[0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147,0.147]],"lines":[[[0.469,0.354],[0.431,0.375],[0.406,0.4],[0.385,0.438],[0.374,0.5],[0.389,0.562],[0.406,0.589],[0.446,0.625],[0.469,0.638],[0.531,0.65],[0.594,0.64],[0.621,0.625],[0.656,0.59],[0.671,0.562],[0.682,0.5],[0.672,0.438],[0.656,0.406],[0.628,0.375],[0.594,0.354],[0.531,0.342],[0.469,0.354]],[[0.406,0.25],[0.344,0.288],[0.317,0.312],[0.277,0.375],[0.26,0.438],[0.255,0.5],[0.262,0.562],[0.282,0.625],[0.327,0.688],[0.344,0.702],[0.406,0.74],[0.469,0.759],[0.531,0.767],[0.594,0.765],[0.656,0.752],[0.719,0.718],[0.748,0.688],[0.781,0.626],[0.794,0.562],[0.797,0.5],[0.792,0.438],[0.777,0.375],[0.744,0.312],[0.719,0.284],[0.668,0.25],[0.656,0.245],[0.594,0.23],[0.531,0.227],[0.469,0.233],[0.406,0.25]],[[0.344,0.182],[0.281,0.217],[0.245,0.25],[0.219,0.286],[0.205,0.312],[0.184,0.375],[0.174,0.438],[0.171,0.5],[0.175,0.562],[0.187,0.625],[0.209,0.688],[0.219,0.704],[0.254,0.75],[0.281,0.774],[0.344,0.811],[0.406,0.831],[0.469,0.843],[0.531,0.848],[0.594,0.849],[0.656,0.844],[0.719,0.832],[0.781,0.807],[0.835,0.75],[0.844,0.732],[0.857,0.688],[0.868,0.625],[0.872,0.562],[0.872,0.5],[0.869,0.438],[0.86,0.375],[0.844,0.306],[0.816,0.25],[0.781,0.208],[0.752,0.188],[0.719,0.172],[0.656,0.156],[0.594,0.149],[0.531,0.148],[0.469,0.152],[0.406,0.163],[0.344,0.182]],[[0.281,0.119],[0.266,0.125],[0.219,0.15],[0.175,0.188],[0.156,0.214],[0.137,0.25],[0.117,0.312],[0.106,0.375],[0.1,0.438],[0.099,0.5],[0.101,0.562],[0.107,0.625],[0.119,0.688],[0.14,0.75],[0.156,0.78],[0.181,0.812],[0.219,0.845],[0.281,0.877],[0.344,0.894],[0.406,0.905],[0.469,0.912],[0.594,0.917],[0.719,0.911],[0.781,0.903],[0.844,0.888],[0.869,0.875],[0.906,0.83],[0.912,0.812],[0.922,0.75],[0.93,0.625],[0.931,0.5],[0.929,0.438],[0.918,0.312],[0.906,0.246],[0.883,0.188],[0.844,0.139],[0.824,0.125],[0.781,0.107],[0.719,0.093],[0.656,0.086],[0.594,0.083],[0.469,0.086],[0.406,0.092],[0.344,0.102],[0.281,0.119]],[[0.219,0.057],[0.156,0.08],[0.099,0.125],[0.068,0.188],[0.053,0.25],[0.046,0.312],[0.039,0.438],[0.04,0.562],[0.047,0.688],[0.054,0.75],[0.068,0.812],[0.094,0.866],[0.1,0.875],[0.156,0.92],[0.203,0.938],[0.281,0.951],[0.344,0.958],[0.469,0.965],[0.656,0.964],[0.781,0.958],[0.844,0.952],[0.906,0.942],[0.918,0.938],[0.962,0.875],[0.969,0.831],[0.974,0.688],[0.975,0.5],[0.97,0.312],[0.966,0.25],[0.959,0.188],[0.944,0.125],[0.906,0.068],[0.897,0.062],[0.844,0.047],[0.781,0.039],[0.656,0.033],[0.531,0.032],[0.406,0.036],[0.281,0.046],[0.219,0.057]],[[0.0,1.079],[0.156,1.077],[0.531,1.078],[0.906,1.075],[0.969,1.076],[1.0,1.08]],[[0.0,1.179],[0.844,1.178],[1.0,1.181]],[[0.0,1.31],[0.781,1.309],[1.0,1.311]]]},{"w":2.0,"k":9.91,"we":0.1056,"U":[[0.02,0.037,0.021,-0.011,-0.051,-0.094,-0.137,-0.176,-0.21,-0.239,-0.263,-0.282,-0.298,-0.311,-0.323,-0.333,-0.343,-0.353,-0.362,-0.37,-0.378,-0.384,-0.389,-0.392,-0.392,-0.388,-0.378,-0.358,-0.326,-0.274,-0.193,-0.069],[-0.014,-0.036,-0.059,-0.089,-0.123,-0.158,-0.19,-0.218,-0.241,-0.259,-0.272,-0.283,-0.291,-0.297,-0.303,-0.307,-0.311,-0.315,-0.318,-0.321,-0.322,-0.323,-0.322,-0.32,-0.315,-0.306,-0.292,-0.271,-0.241,-0.198,-0.138,-0.05],[-0.018,-0.051,-0.08,-0.107,-0.133,-0.156,-0.176,-0.192,-0.203,-0.211,-0.216,-0.219,-0.221,-0.222,-0.222,-0.223,-0.223,-0.224,-0.224,-0.224,-0.225,-0.225,-0.224,-0.222,-0.218,-0.212,-0.201,-0.185,-0.162,-0.13,-0.088,-0.032],[-0.015,-0.044,-0.067,-0.084,-0.096,-0.106,-0.112,-0.116,-0.119,-0.119,-0.119,-0.118,-0.116,-0.114,-0.112,-0.109,-0.107,-0.105,-0.104,-0.103,-0.103,-0.102,-0.102,-0.101,-0.099,-0.097,-0.092,-0.085,-0.074,-0.059,-0.039,-0.014],[-0.006,-0.014,-0.017,-0.016,-0.013,-0.008,-0.004,-0.002,-0.0,-0.0,-0.001,-0.002,-0.003,-0.005,-0.006,-0.007,-0.008,-0.009,-0.01,-0.011,-0.012,-0.012,-0.012,-0.012,-0.012,-0.012,-0.011,-0.01,-0.008,-0.006,-0.004,-0.002],[0.006,0.016,0.027,0.039,0.051,0.062,0.072,0.079,0.083,0.085,0.085,0.083,0.08,0.077,0.074,0.071,0.068,0.066,0.064,0.063,0.062,0.063,0.063,0.064,0.065,0.065,0.065,0.063,0.058,0.049,0.034,0.012],[0.011,0.033,0.052,0.07,0.085,0.099,0.111,0.121,0.129,0.136,0.141,0.145,0.149,0.152,0.156,0.16,0.164,0.169,0.175,0.18,0.187,0.193,0.199,0.204,0.209,0.211,0.209,0.202,0.186,0.159,0.114,0.046],[0.022,0.061,0.093,0.119,0.144,0.167,0.189,0.209,0.228,0.246,0.262,0.276,0.289,0.301,0.312,0.322,0.331,0.339,0.348,0.354,0.362,0.367,0.372,0.374,0.377,0.374,0.372,0.357,0.346,0.307,0.272,0.149],[0.482,0.483,0.483,0.482,0.48,0.478,0.476,0.475,0.474,0.475,0.475,0.476,0.476,0.478,0.478,0.479,0.48,0.481,0.481,0.482,0.481,0.482,0.48,0.479,0.476,0.472,0.465,0.456,0.443,0.431,0.411,0.435],[0.65,0.652,0.655,0.658,0.662,0.665,0.669,0.672,0.674,0.676,0.678,0.678,0.679,0.678,0.677,0.676,0.675,0.673,0.67,0.668,0.665,0.662,0.658,0.654,0.649,0.644,0.639,0.633,0.628,0.624,0.624,0.627],[0.787,0.788,0.788,0.789,0.79,0.791,0.792,0.793,0.795,0.796,0.797,0.799,0.8,0.801,0.802,0.803,0.803,0.804,0.804,0.804,0.804,0.803,0.802,0.802,0.8,0.799,0.798,0.796,0.795,0.794,0.794,0.794]],"V":[[-0.02,0.004,0.013,0.019,0.021,0.022,0.021,0.019,0.016,0.013,0.01,0.009,0.007,0.006,0.006,0.005,0.005,0.005,0.004,0.004,0.003,0.003,0.002,0.001,-0.001,-0.003,-0.007,-0.012,-0.02,-0.032,-0.05,-0.074],[-0.027,0.016,0.039,0.054,0.06,0.061,0.057,0.05,0.042,0.034,0.027,0.022,0.018,0.016,0.013,0.013,0.011,0.011,0.01,0.009,0.008,0.006,0.003,0.0,-0.005,-0.012,-0.022,-0.037,-0.058,-0.089,-0.135,-0.2],[0.005,0.039,0.067,0.084,0.091,0.089,0.081,0.069,0.057,0.044,0.035,0.028,0.022,0.019,0.016,0.015,0.013,0.013,0.011,0.011,0.008,0.006,0.002,-0.003,-0.011,-0.022,-0.037,-0.059,-0.089,-0.132,-0.195,-0.285],[0.079,0.097,0.114,0.124,0.125,0.117,0.103,0.084,0.066,0.05,0.036,0.027,0.02,0.016,0.013,0.012,0.011,0.011,0.01,0.01,0.008,0.005,0.001,-0.007,-0.018,-0.033,-0.054,-0.085,-0.128,-0.185,-0.264,-0.374],[0.145,0.144,0.143,0.141,0.134,0.122,0.105,0.086,0.066,0.05,0.036,0.026,0.018,0.014,0.011,0.011,0.01,0.01,0.01,0.01,0.008,0.005,-0.0,-0.008,-0.021,-0.038,-0.064,-0.099,-0.149,-0.213,-0.299,-0.413],[0.146,0.136,0.124,0.117,0.107,0.099,0.086,0.074,0.061,0.051,0.039,0.033,0.025,0.023,0.018,0.018,0.015,0.017,0.013,0.014,0.009,0.007,-0.001,-0.008,-0.022,-0.038,-0.065,-0.097,-0.143,-0.2,-0.276,-0.381],[0.095,0.091,0.075,0.075,0.064,0.066,0.053,0.057,0.042,0.047,0.031,0.039,0.021,0.032,0.014,0.027,0.007,0.023,0.0,0.016,-0.009,0.007,-0.02,-0.007,-0.038,-0.032,-0.067,-0.07,-0.109,-0.127,-0.175,-0.232],[0.022,0.042,0.023,0.04,0.021,0.039,0.017,0.037,0.012,0.034,0.005,0.03,-0.003,0.027,-0.011,0.024,-0.02,0.021,-0.029,0.018,-0.039,0.014,-0.052,0.007,-0.068,-0.001,-0.087,-0.009,-0.106,-0.003,-0.106,0.084],[0.002,0.023,0.011,0.027,0.012,0.027,0.009,0.026,0.005,0.023,-0.0,0.02,-0.006,0.017,-0.013,0.014,-0.02,0.012,-0.028,0.009,-0.037,0.007,-0.049,0.003,-0.063,0.002,-0.081,0.007,-0.097,0.04,-0.094,0.171],[0.002,0.009,0.008,0.014,0.012,0.017,0.014,0.018,0.013,0.017,0.011,0.014,0.008,0.011,0.004,0.006,-0.001,0.002,-0.005,-0.003,-0.011,-0.008,-0.016,-0.012,-0.02,-0.015,-0.022,-0.013,-0.018,-0.005,-0.005,0.009],[0.0,0.002,0.003,0.004,0.005,0.006,0.006,0.007,0.007,0.007,0.007,0.007,0.006,0.006,0.004,0.004,0.003,0.002,0.0,-0.0,-0.002,-0.002,-0.004,-0.004,-0.005,-0.005,-0.005,-0.004,-0.004,-0.003,-0.002,-0.001]],"s":[[0.116,0.127,0.14,0.151,0.157,0.16,0.16,0.158,0.156,0.155,0.155,0.158,0.161,0.165,0.169,0.173,0.177,0.182,0.186,0.191,0.197,0.202,0.208,0.214,0.221,0.227,0.233,0.238,0.241,0.243,0.242,0.237],[0.13,0.14,0.148,0.155,0.159,0.162,0.165,0.168,0.172,0.176,0.181,0.186,0.192,0.196,0.2,0.203,0.206,0.208,0.21,0.212,0.213,0.214,0.215,0.216,0.217,0.218,0.219,0.221,0.223,0.226,0.234,0.253],[0.137,0.143,0.149,0.152,0.154,0.158,0.163,0.168,0.173,0.178,0.183,0.188,0.193,0.198,0.203,0.206,0.209,0.211,0.212,0.212,0.211,0.21,0.209,0.207,0.206,0.206,0.206,0.207,0.211,0.218,0.231,0.261],[0.148,0.144,0.147,0.149,0.153,0.159,0.165,0.17,0.173,0.177,0.18,0.184,0.187,0.191,0.194,0.198,0.201,0.204,0.205,0.206,0.206,0.207,0.205,0.203,0.201,0.2,0.2,0.203,0.209,0.22,0.24,0.276],[0.149,0.144,0.144,0.148,0.155,0.163,0.171,0.177,0.182,0.185,0.188,0.19,0.191,0.191,0.191,0.19,0.19,0.19,0.191,0.191,0.191,0.192,0.192,0.192,0.191,0.192,0.195,0.201,0.21,0.225,0.249,0.294],[0.148,0.145,0.145,0.148,0.155,0.161,0.17,0.176,0.183,0.187,0.192,0.193,0.196,0.195,0.197,0.194,0.196,0.192,0.193,0.19,0.191,0.19,0.192,0.194,0.197,0.2,0.206,0.212,0.221,0.233,0.253,0.302],[0.148,0.149,0.152,0.156,0.162,0.166,0.174,0.178,0.186,0.189,0.196,0.199,0.206,0.207,0.215,0.215,0.223,0.221,0.231,0.227,0.237,0.233,0.243,0.24,0.248,0.245,0.252,0.248,0.253,0.249,0.254,0.285],[0.14,0.16,0.163,0.179,0.178,0.193,0.193,0.206,0.209,0.221,0.226,0.236,0.243,0.25,0.258,0.263,0.272,0.274,0.284,0.282,0.292,0.286,0.297,0.288,0.301,0.287,0.303,0.281,0.3,0.267,0.286,0.253],[0.239,0.236,0.243,0.246,0.254,0.259,0.266,0.271,0.278,0.282,0.288,0.292,0.297,0.3,0.305,0.306,0.31,0.309,0.314,0.311,0.315,0.311,0.315,0.309,0.314,0.303,0.311,0.296,0.305,0.289,0.293,0.311],[0.27,0.268,0.267,0.266,0.265,0.264,0.263,0.263,0.263,0.263,0.264,0.265,0.266,0.268,0.27,0.272,0.274,0.276,0.277,0.279,0.28,0.281,0.281,0.282,0.282,0.281,0.28,0.28,0.278,0.278,0.277,0.278],[0.262,0.262,0.262,0.262,0.262,0.262,0.261,0.261,0.26,0.26,0.259,0.259,0.258,0.258,0.257,0.257,0.256,0.256,0.255,0.255,0.255,0.254,0.254,0.254,0.254,0.254,0.254,0.254,0.254,0.254,0.254,0.255]],"lines":[[[1.281,0.309],[1.219,0.315],[0.969,0.35],[0.821,0.375],[0.781,0.392],[0.719,0.428],[0.708,0.438],[0.704,0.5],[0.719,0.515],[0.781,0.564],[0.953,0.625],[1.156,0.673],[1.223,0.688],[1.344,0.7],[1.406,0.701],[1.469,0.698],[1.532,0.688],[1.594,0.658],[1.636,0.625],[1.656,0.596],[1.67,0.562],[1.679,0.5],[1.671,0.438],[1.656,0.401],[1.639,0.375],[1.594,0.34],[1.531,0.313],[1.469,0.305],[1.406,0.303],[1.281,0.309]],[[1.281,0.185],[1.219,0.188],[1.031,0.202],[0.781,0.227],[0.656,0.249],[0.594,0.271],[0.531,0.301],[0.514,0.312],[0.469,0.357],[0.454,0.375],[0.43,0.438],[0.428,0.5],[0.448,0.562],[0.469,0.596],[0.492,0.625],[0.531,0.658],[0.594,0.697],[0.656,0.725],[0.725,0.75],[0.781,0.764],[0.906,0.79],[1.031,0.811],[1.094,0.818],[1.219,0.826],[1.344,0.828],[1.469,0.823],[1.531,0.816],[1.594,0.804],[1.656,0.783],[1.72,0.75],[1.772,0.688],[1.781,0.669],[1.796,0.625],[1.806,0.562],[1.81,0.5],[1.808,0.438],[1.8,0.375],[1.781,0.31],[1.737,0.25],[1.719,0.236],[1.656,0.207],[1.594,0.192],[1.531,0.185],[1.406,0.182],[1.281,0.185]],[[1.031,0.125],[0.781,0.143],[0.656,0.159],[0.594,0.171],[0.53,0.188],[0.469,0.214],[0.406,0.251],[0.345,0.312],[0.31,0.375],[0.292,0.438],[0.286,0.5],[0.293,0.562],[0.312,0.625],[0.349,0.688],[0.41,0.75],[0.469,0.786],[0.531,0.815],[0.594,0.837],[0.656,0.855],[0.747,0.875],[0.844,0.887],[0.969,0.897],[1.094,0.903],[1.219,0.904],[1.344,0.902],[1.469,0.895],[1.594,0.882],[1.656,0.87],[1.719,0.849],[1.781,0.82],[1.791,0.812],[1.844,0.751],[1.865,0.688],[1.876,0.625],[1.881,0.562],[1.884,0.5],[1.879,0.375],[1.87,0.312],[1.856,0.25],[1.844,0.222],[1.819,0.188],[1.781,0.158],[1.719,0.133],[1.656,0.122],[1.594,0.117],[1.469,0.114],[1.344,0.115],[1.031,0.125]],[[1.531,0.062],[1.344,0.064],[1.094,0.07],[0.844,0.08],[0.719,0.087],[0.594,0.099],[0.531,0.11],[0.469,0.124],[0.406,0.148],[0.334,0.187],[0.262,0.25],[0.218,0.312],[0.19,0.375],[0.175,0.438],[0.167,0.5],[0.168,0.562],[0.174,0.625],[0.191,0.688],[0.216,0.75],[0.268,0.812],[0.281,0.824],[0.357,0.875],[0.406,0.893],[0.469,0.912],[0.531,0.926],[0.594,0.938],[0.719,0.949],[0.906,0.958],[1.094,0.961],[1.281,0.958],[1.469,0.949],[1.594,0.938],[1.656,0.928],[1.719,0.915],[1.781,0.898],[1.839,0.875],[1.898,0.812],[1.906,0.795],[1.919,0.75],[1.928,0.688],[1.935,0.562],[1.934,0.375],[1.924,0.25],[1.912,0.188],[1.906,0.169],[1.879,0.125],[1.844,0.1],[1.781,0.08],[1.719,0.07],[1.656,0.066],[1.531,0.062]],[[0.469,0.056],[0.406,0.069],[0.344,0.087],[0.281,0.116],[0.219,0.158],[0.184,0.188],[0.128,0.25],[0.098,0.312],[0.094,0.325],[0.079,0.375],[0.071,0.438],[0.066,0.5],[0.067,0.625],[0.079,0.75],[0.096,0.812],[0.124,0.875],[0.156,0.907],[0.207,0.938],[0.281,0.96],[0.344,0.972],[0.469,0.988],[0.594,0.997],[0.719,1.001],[0.906,1.003],[1.239,1.0],[1.469,0.988],[1.594,0.977],[1.719,0.962],[1.781,0.951],[1.844,0.938],[1.906,0.911],[1.943,0.875],[1.962,0.812],[1.97,0.75],[1.973,0.688],[1.976,0.5],[1.972,0.25],[1.967,0.188],[1.958,0.125],[1.924,0.062],[1.906,0.051],[1.844,0.036],[1.781,0.03],[1.656,0.026],[1.406,0.025],[0.969,0.029],[0.719,0.035],[0.594,0.041],[0.531,0.047],[0.469,0.056]],[[0.0,1.097],[0.656,1.116],[0.969,1.12],[1.344,1.115],[1.531,1.107],[1.781,1.093],[1.906,1.089],[1.969,1.091],[2.0,1.1]],[[0.0,1.212],[0.219,1.215],[0.781,1.227],[1.031,1.229],[1.344,1.227],[1.844,1.215],[1.969,1.215],[2.0,1.218]],[[0.0,1.358],[1.094,1.368],[1.906,1.362],[2.0,1.364]]]},{"w":4.0,"k":7.31,"we":0.1571,"U":[[0.026,0.055,0.062,0.054,0.037,0.017,-0.005,-0.028,-0.052,-0.077,-0.103,-0.129,-0.154,-0.178,-0.198,-0.214,-0.228,-0.239,-0.249,-0.258,-0.267,-0.276,-0.285,-0.296,-0.308,-0.32,-0.329,-0.334,-0.33,-0.306,-0.245,-0.106],[0.011,0.026,0.028,0.019,0.004,-0.015,-0.037,-0.062,-0.088,-0.115,-0.141,-0.166,-0.188,-0.206,-0.221,-0.233,-0.242,-0.249,-0.254,-0.257,-0.258,-0.259,-0.26,-0.262,-0.263,-0.263,-0.263,-0.26,-0.248,-0.221,-0.169,-0.07],[0.004,0.007,0.004,-0.005,-0.018,-0.034,-0.054,-0.076,-0.1,-0.125,-0.147,-0.166,-0.182,-0.194,-0.204,-0.212,-0.217,-0.22,-0.22,-0.219,-0.217,-0.214,-0.21,-0.206,-0.201,-0.196,-0.191,-0.184,-0.172,-0.149,-0.109,-0.042],[-0.005,-0.015,-0.023,-0.033,-0.043,-0.055,-0.07,-0.086,-0.102,-0.117,-0.129,-0.139,-0.148,-0.154,-0.157,-0.158,-0.156,-0.152,-0.147,-0.141,-0.134,-0.127,-0.119,-0.111,-0.102,-0.094,-0.086,-0.077,-0.068,-0.057,-0.04,-0.014],[-0.01,-0.025,-0.036,-0.044,-0.051,-0.058,-0.065,-0.07,-0.073,-0.074,-0.074,-0.074,-0.073,-0.07,-0.064,-0.057,-0.049,-0.041,-0.033,-0.024,-0.014,-0.005,0.005,0.013,0.02,0.026,0.032,0.036,0.038,0.034,0.026,0.01],[-0.005,-0.018,-0.028,-0.033,-0.036,-0.035,-0.03,-0.022,-0.011,0.0,0.012,0.026,0.04,0.054,0.066,0.076,0.086,0.095,0.104,0.114,0.122,0.129,0.134,0.138,0.142,0.146,0.147,0.146,0.141,0.125,0.092,0.037],[-0.002,-0.01,-0.009,0.002,0.023,0.049,0.078,0.107,0.135,0.16,0.184,0.204,0.221,0.234,0.244,0.252,0.259,0.265,0.27,0.272,0.274,0.275,0.276,0.278,0.278,0.278,0.276,0.271,0.26,0.239,0.192,0.092],[0.024,0.078,0.129,0.175,0.215,0.249,0.277,0.301,0.321,0.337,0.351,0.362,0.371,0.378,0.382,0.385,0.386,0.386,0.385,0.384,0.382,0.38,0.378,0.376,0.374,0.373,0.371,0.368,0.359,0.343,0.308,0.225],[0.429,0.435,0.436,0.435,0.435,0.436,0.438,0.441,0.444,0.448,0.452,0.455,0.457,0.457,0.457,0.456,0.454,0.45,0.446,0.443,0.439,0.435,0.432,0.428,0.425,0.421,0.418,0.415,0.411,0.406,0.403,0.444],[0.641,0.645,0.648,0.649,0.649,0.648,0.647,0.644,0.642,0.639,0.637,0.633,0.63,0.627,0.623,0.619,0.614,0.608,0.601,0.595,0.588,0.582,0.576,0.571,0.567,0.562,0.558,0.555,0.553,0.555,0.565,0.59],[0.766,0.766,0.768,0.77,0.772,0.775,0.777,0.78,0.781,0.783,0.784,0.784,0.783,0.782,0.78,0.778,0.775,0.771,0.767,0.762,0.757,0.753,0.748,0.743,0.738,0.734,0.731,0.728,0.728,0.729,0.735,0.744]],"V":[[-0.011,-0.004,0.0,0.003,0.005,0.005,0.006,0.006,0.006,0.006,0.006,0.006,0.006,0.006,0.005,0.004,0.003,0.003,0.002,0.002,0.002,0.002,0.003,0.003,0.003,0.003,0.002,0.0,-0.003,-0.009,-0.022,-0.05],[-0.028,-0.01,0.002,0.01,0.014,0.016,0.017,0.018,0.019,0.02,0.02,0.019,0.017,0.015,0.012,0.01,0.008,0.007,0.006,0.005,0.005,0.004,0.005,0.006,0.006,0.006,0.004,-0.001,-0.011,-0.028,-0.061,-0.134],[-0.034,-0.012,0.004,0.015,0.022,0.026,0.028,0.03,0.032,0.032,0.031,0.029,0.026,0.022,0.018,0.014,0.011,0.009,0.007,0.005,0.004,0.004,0.004,0.006,0.005,0.005,0.002,-0.004,-0.019,-0.045,-0.092,-0.188],[-0.03,-0.008,0.012,0.026,0.035,0.041,0.046,0.051,0.053,0.051,0.047,0.042,0.036,0.03,0.023,0.017,0.011,0.007,0.004,0.001,-0.001,-0.002,-0.003,-0.001,-0.002,-0.002,-0.005,-0.013,-0.032,-0.065,-0.128,-0.243],[-0.007,0.01,0.026,0.039,0.049,0.056,0.062,0.066,0.065,0.061,0.055,0.049,0.041,0.03,0.02,0.011,0.003,-0.003,-0.007,-0.012,-0.014,-0.016,-0.016,-0.015,-0.013,-0.014,-0.016,-0.022,-0.038,-0.071,-0.134,-0.249],[0.018,0.028,0.039,0.048,0.056,0.061,0.063,0.063,0.058,0.053,0.047,0.038,0.027,0.016,0.006,-0.003,-0.01,-0.016,-0.021,-0.026,-0.028,-0.028,-0.026,-0.024,-0.022,-0.02,-0.02,-0.022,-0.031,-0.05,-0.093,-0.186],[0.034,0.041,0.042,0.042,0.042,0.04,0.037,0.033,0.029,0.024,0.019,0.012,0.004,-0.003,-0.01,-0.017,-0.023,-0.028,-0.032,-0.033,-0.034,-0.033,-0.03,-0.028,-0.026,-0.022,-0.017,-0.013,-0.011,-0.009,-0.009,-0.033],[0.024,0.019,0.015,0.011,0.009,0.008,0.007,0.006,0.005,0.003,0.001,-0.003,-0.007,-0.011,-0.017,-0.022,-0.026,-0.031,-0.033,-0.034,-0.034,-0.032,-0.03,-0.027,-0.024,-0.02,-0.013,-0.006,0.004,0.021,0.057,0.161],[0.008,0.005,0.003,0.001,0.0,-0.0,-0.0,-0.0,-0.0,-0.001,-0.004,-0.006,-0.009,-0.013,-0.017,-0.022,-0.026,-0.03,-0.032,-0.032,-0.032,-0.03,-0.028,-0.026,-0.023,-0.018,-0.011,-0.003,0.01,0.031,0.075,0.178],[-0.001,0.003,0.004,0.005,0.005,0.004,0.004,0.002,0.001,-0.0,-0.003,-0.005,-0.008,-0.01,-0.013,-0.017,-0.02,-0.022,-0.024,-0.024,-0.024,-0.023,-0.021,-0.02,-0.017,-0.013,-0.008,-0.0,0.01,0.025,0.045,0.065],[-0.004,-0.003,-0.002,-0.0,0.001,0.002,0.002,0.002,0.002,0.001,-0.0,-0.002,-0.003,-0.005,-0.007,-0.008,-0.01,-0.011,-0.012,-0.013,-0.013,-0.012,-0.011,-0.01,-0.008,-0.005,-0.001,0.004,0.009,0.016,0.022,0.026]],"s":[[0.079,0.084,0.084,0.087,0.094,0.104,0.116,0.127,0.139,0.149,0.159,0.169,0.177,0.183,0.188,0.194,0.199,0.205,0.211,0.219,0.227,0.236,0.244,0.254,0.265,0.275,0.284,0.292,0.3,0.308,0.313,0.305],[0.092,0.091,0.096,0.104,0.114,0.126,0.139,0.151,0.162,0.172,0.183,0.193,0.202,0.21,0.217,0.224,0.231,0.237,0.244,0.252,0.261,0.271,0.28,0.289,0.299,0.308,0.315,0.319,0.322,0.325,0.327,0.336],[0.096,0.096,0.103,0.112,0.122,0.135,0.148,0.159,0.17,0.18,0.19,0.201,0.211,0.221,0.229,0.235,0.243,0.25,0.256,0.262,0.269,0.277,0.284,0.291,0.297,0.302,0.306,0.309,0.312,0.312,0.316,0.335],[0.104,0.105,0.113,0.123,0.134,0.146,0.158,0.17,0.181,0.191,0.201,0.212,0.225,0.237,0.247,0.255,0.265,0.273,0.279,0.285,0.291,0.297,0.302,0.306,0.308,0.309,0.309,0.31,0.31,0.313,0.321,0.351],[0.112,0.113,0.121,0.131,0.142,0.153,0.164,0.177,0.189,0.202,0.216,0.231,0.246,0.26,0.273,0.286,0.297,0.306,0.313,0.319,0.324,0.328,0.333,0.337,0.337,0.336,0.334,0.33,0.326,0.326,0.336,0.373],[0.117,0.117,0.124,0.135,0.147,0.161,0.176,0.193,0.211,0.228,0.244,0.263,0.28,0.296,0.312,0.323,0.333,0.341,0.347,0.353,0.357,0.359,0.361,0.364,0.365,0.364,0.362,0.358,0.352,0.345,0.347,0.383],[0.122,0.129,0.142,0.158,0.179,0.202,0.225,0.246,0.266,0.284,0.299,0.313,0.325,0.337,0.349,0.359,0.367,0.372,0.376,0.379,0.381,0.382,0.383,0.384,0.384,0.382,0.379,0.374,0.367,0.359,0.356,0.379],[0.138,0.171,0.203,0.232,0.259,0.281,0.299,0.313,0.325,0.336,0.345,0.351,0.356,0.36,0.366,0.371,0.376,0.38,0.382,0.384,0.385,0.387,0.389,0.391,0.391,0.39,0.387,0.383,0.379,0.373,0.365,0.384],[0.288,0.296,0.311,0.324,0.335,0.343,0.348,0.351,0.355,0.358,0.36,0.362,0.365,0.368,0.371,0.374,0.377,0.381,0.383,0.384,0.386,0.389,0.391,0.392,0.393,0.393,0.391,0.387,0.383,0.38,0.379,0.401],[0.336,0.333,0.332,0.332,0.333,0.335,0.337,0.339,0.342,0.344,0.347,0.35,0.352,0.354,0.357,0.359,0.363,0.366,0.37,0.373,0.376,0.379,0.382,0.384,0.386,0.387,0.387,0.386,0.382,0.377,0.37,0.363],[0.344,0.342,0.34,0.338,0.336,0.334,0.333,0.332,0.332,0.331,0.331,0.332,0.333,0.334,0.335,0.337,0.339,0.341,0.344,0.346,0.349,0.352,0.355,0.358,0.36,0.363,0.364,0.365,0.365,0.365,0.364,0.361]],"lines":[[[1.781,0.432],[1.719,0.454],[1.617,0.5],[1.547,0.562],[1.533,0.625],[1.594,0.668],[1.641,0.688],[1.719,0.697],[1.844,0.702],[1.906,0.701],[2.031,0.693],[2.094,0.687],[2.281,0.654],[2.424,0.625],[2.531,0.588],[2.616,0.562],[2.656,0.538],[2.733,0.5],[2.725,0.438],[2.656,0.419],[2.594,0.406],[2.531,0.395],[2.406,0.382],[2.344,0.379],[2.219,0.378],[2.094,0.384],[1.969,0.397],[1.906,0.406],[1.781,0.432]],[[2.406,0.249],[2.219,0.255],[2.094,0.262],[1.969,0.272],[1.844,0.287],[1.719,0.307],[1.656,0.321],[1.594,0.338],[1.482,0.375],[1.359,0.438],[1.275,0.5],[1.216,0.562],[1.183,0.625],[1.183,0.688],[1.219,0.728],[1.245,0.75],[1.281,0.763],[1.344,0.78],[1.406,0.792],[1.469,0.801],[1.594,0.811],[1.719,0.812],[1.844,0.808],[1.969,0.799],[2.094,0.787],[2.39,0.75],[2.735,0.688],[2.906,0.654],[3.09,0.625],[3.344,0.579],[3.426,0.562],[3.469,0.549],[3.531,0.525],[3.578,0.5],[3.594,0.484],[3.627,0.438],[3.634,0.375],[3.6,0.312],[3.531,0.278],[3.469,0.261],[3.406,0.252],[3.344,0.248],[3.156,0.246],[2.406,0.249]],[[1.969,0.183],[1.844,0.194],[1.719,0.209],[1.594,0.229],[1.469,0.256],[1.344,0.295],[1.281,0.32],[1.173,0.375],[1.083,0.438],[1.013,0.5],[0.959,0.562],[0.918,0.625],[0.895,0.688],[0.895,0.75],[0.906,0.764],[0.956,0.812],[1.031,0.835],[1.094,0.849],[1.156,0.859],[1.308,0.875],[1.531,0.881],[1.781,0.878],[1.969,0.867],[2.156,0.849],[2.469,0.813],[2.719,0.776],[3.031,0.734],[3.469,0.684],[3.594,0.66],[3.656,0.642],[3.696,0.625],[3.719,0.611],[3.767,0.562],[3.781,0.539],[3.797,0.5],[3.81,0.438],[3.813,0.375],[3.805,0.312],[3.781,0.245],[3.718,0.188],[3.656,0.167],[3.594,0.155],[3.531,0.148],[3.469,0.145],[3.281,0.144],[2.344,0.166],[2.156,0.172],[1.969,0.183]],[[1.719,0.124],[1.531,0.146],[1.406,0.166],[1.311,0.188],[1.219,0.214],[1.12,0.25],[1.031,0.294],[0.969,0.332],[0.907,0.375],[0.831,0.438],[0.766,0.5],[0.711,0.562],[0.663,0.625],[0.625,0.688],[0.597,0.75],[0.592,0.812],[0.644,0.875],[0.719,0.893],[0.781,0.903],[0.906,0.918],[1.031,0.927],[1.156,0.932],[1.469,0.937],[1.656,0.934],[1.781,0.93],[1.969,0.919],[2.219,0.898],[2.45,0.875],[2.781,0.835],[3.156,0.795],[3.594,0.758],[3.661,0.75],[3.719,0.738],[3.781,0.717],[3.828,0.688],[3.844,0.672],[3.87,0.625],[3.89,0.562],[3.901,0.5],[3.906,0.438],[3.907,0.375],[3.905,0.312],[3.897,0.25],[3.878,0.188],[3.844,0.135],[3.832,0.125],[3.781,0.104],[3.719,0.09],[3.656,0.083],[3.531,0.077],[3.281,0.077],[2.156,0.101],[1.906,0.111],[1.719,0.124]],[[1.594,0.061],[1.406,0.076],[1.281,0.09],[1.156,0.112],[1.094,0.127],[1.031,0.145],[0.969,0.167],[0.922,0.188],[0.844,0.227],[0.781,0.265],[0.719,0.31],[0.656,0.358],[0.564,0.438],[0.499,0.5],[0.385,0.625],[0.3,0.75],[0.276,0.812],[0.259,0.875],[0.281,0.911],[0.306,0.938],[0.406,0.953],[0.594,0.966],[0.844,0.973],[1.156,0.978],[1.406,0.978],[1.656,0.974],[1.844,0.967],[2.094,0.952],[2.274,0.938],[2.719,0.892],[3.156,0.85],[3.344,0.837],[3.656,0.821],[3.781,0.812],[3.844,0.801],[3.906,0.77],[3.921,0.75],[3.943,0.688],[3.953,0.625],[3.962,0.5],[3.963,0.312],[3.961,0.25],[3.956,0.188],[3.945,0.125],[3.906,0.062],[3.844,0.044],[3.781,0.037],[3.656,0.031],[3.219,0.03],[2.031,0.043],[1.781,0.051],[1.594,0.061]],[[0.0,1.069],[0.531,1.072],[1.156,1.071],[1.469,1.068],[1.752,1.062],[1.969,1.053],[2.219,1.039],[3.156,0.971],[3.344,0.962],[3.531,0.958],[3.656,0.96],[3.719,0.964],[3.781,0.969],[3.844,0.982],[3.906,1.0],[3.969,1.028],[4.0,1.061]],[[0.0,1.106],[1.094,1.11],[1.406,1.108],[1.719,1.102],[1.969,1.094],[2.219,1.081],[3.156,1.022],[3.406,1.013],[3.531,1.012],[3.656,1.015],[3.781,1.025],[3.906,1.049],[3.969,1.069],[4.0,1.095]],[[0.0,1.223],[0.219,1.222],[1.156,1.228],[1.719,1.223],[2.156,1.211],[3.094,1.173],[3.406,1.165],[3.531,1.165],[3.656,1.168],[3.781,1.176],[3.969,1.198],[4.0,1.21]],[[0.0,1.37],[0.344,1.369],[1.281,1.372],[1.719,1.37],[2.156,1.363],[3.031,1.342],[3.406,1.338],[3.594,1.339],[3.781,1.345],[3.969,1.355],[4.0,1.362]]]},{"w":8.0,"k":5.37,"we":0.2027,"U":[[0.052,0.079,0.039,-0.033,-0.109,-0.172,-0.215,-0.242,-0.256,-0.257,-0.25,-0.236,-0.208,-0.17,-0.138,-0.104,-0.067,-0.037,-0.009,0.019,0.04,0.057,0.072,0.078,0.082,0.076,0.049,-0.014,-0.128,-0.247,-0.284,-0.169],[0.023,0.029,-0.015,-0.083,-0.151,-0.208,-0.247,-0.265,-0.271,-0.265,-0.25,-0.227,-0.195,-0.155,-0.116,-0.08,-0.041,-0.01,0.02,0.053,0.079,0.098,0.11,0.12,0.125,0.121,0.101,0.052,-0.029,-0.114,-0.15,-0.081],[0.004,-0.007,-0.047,-0.105,-0.16,-0.206,-0.239,-0.25,-0.251,-0.242,-0.223,-0.199,-0.166,-0.128,-0.09,-0.056,-0.023,0.007,0.041,0.073,0.097,0.115,0.126,0.135,0.14,0.14,0.126,0.095,0.048,-0.007,-0.048,-0.03],[-0.017,-0.046,-0.081,-0.121,-0.155,-0.183,-0.203,-0.206,-0.198,-0.183,-0.162,-0.132,-0.097,-0.063,-0.03,-0.001,0.025,0.055,0.087,0.116,0.137,0.152,0.167,0.176,0.184,0.186,0.184,0.174,0.157,0.126,0.078,0.027],[-0.021,-0.059,-0.083,-0.1,-0.113,-0.118,-0.114,-0.104,-0.086,-0.064,-0.039,-0.007,0.023,0.047,0.073,0.1,0.126,0.151,0.173,0.188,0.203,0.222,0.238,0.249,0.255,0.256,0.255,0.255,0.252,0.234,0.179,0.071],[-0.022,-0.053,-0.06,-0.049,-0.029,-0.002,0.024,0.046,0.069,0.095,0.121,0.147,0.165,0.184,0.205,0.227,0.247,0.266,0.277,0.289,0.306,0.32,0.328,0.334,0.337,0.338,0.334,0.333,0.333,0.318,0.26,0.114],[-0.017,-0.018,0.018,0.076,0.135,0.185,0.227,0.256,0.276,0.296,0.314,0.327,0.338,0.351,0.363,0.374,0.384,0.39,0.399,0.41,0.419,0.425,0.431,0.435,0.436,0.432,0.429,0.425,0.421,0.41,0.362,0.209],[0.031,0.123,0.204,0.274,0.33,0.371,0.401,0.423,0.438,0.446,0.451,0.454,0.455,0.462,0.467,0.471,0.477,0.484,0.49,0.493,0.496,0.5,0.503,0.502,0.5,0.499,0.498,0.496,0.492,0.485,0.462,0.363],[0.244,0.308,0.359,0.405,0.443,0.471,0.492,0.507,0.513,0.515,0.516,0.515,0.514,0.517,0.521,0.524,0.525,0.53,0.532,0.534,0.534,0.535,0.535,0.534,0.532,0.53,0.53,0.529,0.528,0.525,0.52,0.579],[0.699,0.711,0.716,0.721,0.725,0.728,0.727,0.725,0.721,0.715,0.704,0.694,0.685,0.671,0.665,0.662,0.658,0.653,0.648,0.642,0.636,0.631,0.629,0.628,0.626,0.624,0.623,0.623,0.628,0.64,0.667,0.748],[0.926,0.917,0.917,0.919,0.919,0.918,0.913,0.908,0.9,0.89,0.878,0.865,0.851,0.837,0.824,0.81,0.797,0.786,0.775,0.765,0.755,0.746,0.739,0.733,0.731,0.73,0.729,0.732,0.741,0.758,0.792,0.855]],"V":[[-0.01,0.002,0.008,0.01,0.009,0.007,0.004,0.002,0.001,-0.001,-0.001,-0.003,-0.005,-0.004,-0.004,-0.005,-0.004,-0.003,-0.003,-0.003,-0.002,-0.002,-0.001,-0.001,0.0,0.002,0.005,0.011,0.016,0.011,-0.003,-0.034],[-0.024,0.006,0.023,0.029,0.026,0.019,0.012,0.006,0.002,-0.003,-0.005,-0.008,-0.014,-0.014,-0.012,-0.014,-0.013,-0.01,-0.011,-0.01,-0.007,-0.006,-0.004,-0.002,-0.0,0.005,0.015,0.031,0.044,0.032,-0.006,-0.085],[-0.028,0.012,0.037,0.045,0.04,0.031,0.018,0.008,0.002,-0.006,-0.01,-0.015,-0.023,-0.024,-0.021,-0.024,-0.021,-0.018,-0.02,-0.018,-0.012,-0.01,-0.007,-0.004,-0.001,0.007,0.022,0.044,0.062,0.048,-0.005,-0.11],[-0.019,0.026,0.06,0.069,0.06,0.047,0.027,0.008,-0.002,-0.014,-0.021,-0.031,-0.041,-0.043,-0.038,-0.038,-0.036,-0.034,-0.037,-0.032,-0.022,-0.017,-0.012,-0.008,-0.003,0.008,0.029,0.056,0.08,0.071,0.014,-0.11],[0.012,0.049,0.082,0.088,0.076,0.056,0.031,0.0,-0.016,-0.029,-0.042,-0.056,-0.064,-0.064,-0.059,-0.057,-0.058,-0.056,-0.055,-0.045,-0.034,-0.03,-0.022,-0.015,-0.006,0.008,0.028,0.061,0.09,0.097,0.067,-0.042],[0.045,0.068,0.088,0.088,0.071,0.046,0.019,-0.013,-0.034,-0.048,-0.064,-0.077,-0.08,-0.08,-0.078,-0.077,-0.074,-0.07,-0.064,-0.056,-0.049,-0.041,-0.029,-0.02,-0.008,0.008,0.03,0.061,0.095,0.121,0.132,0.08],[0.072,0.07,0.071,0.059,0.041,0.018,-0.006,-0.031,-0.051,-0.065,-0.079,-0.09,-0.092,-0.092,-0.09,-0.088,-0.086,-0.078,-0.072,-0.066,-0.058,-0.046,-0.034,-0.023,-0.008,0.01,0.033,0.062,0.098,0.141,0.199,0.265],[0.064,0.044,0.036,0.027,0.014,-0.004,-0.021,-0.041,-0.058,-0.073,-0.085,-0.093,-0.096,-0.097,-0.093,-0.092,-0.089,-0.081,-0.077,-0.069,-0.06,-0.048,-0.036,-0.023,-0.008,0.011,0.035,0.064,0.1,0.15,0.23,0.444],[0.042,0.027,0.02,0.014,0.004,-0.012,-0.026,-0.045,-0.06,-0.073,-0.085,-0.093,-0.096,-0.099,-0.094,-0.093,-0.09,-0.083,-0.077,-0.07,-0.061,-0.049,-0.036,-0.022,-0.007,0.012,0.035,0.065,0.101,0.153,0.24,0.458],[0.005,0.01,0.007,0.0,-0.008,-0.02,-0.033,-0.047,-0.059,-0.07,-0.08,-0.087,-0.093,-0.096,-0.094,-0.092,-0.089,-0.082,-0.076,-0.068,-0.058,-0.047,-0.035,-0.021,-0.005,0.013,0.036,0.064,0.1,0.148,0.216,0.295],[0.011,0.008,0.005,-0.001,-0.009,-0.018,-0.029,-0.04,-0.05,-0.06,-0.069,-0.075,-0.08,-0.082,-0.084,-0.084,-0.081,-0.075,-0.068,-0.06,-0.051,-0.041,-0.03,-0.019,-0.003,0.014,0.034,0.059,0.089,0.125,0.165,0.198]],"s":[[0.107,0.108,0.121,0.149,0.167,0.182,0.197,0.211,0.227,0.237,0.239,0.244,0.255,0.264,0.268,0.277,0.286,0.286,0.277,0.269,0.264,0.259,0.256,0.259,0.262,0.265,0.273,0.293,0.317,0.33,0.346,0.352],[0.115,0.12,0.148,0.176,0.195,0.212,0.227,0.245,0.264,0.278,0.28,0.281,0.289,0.294,0.296,0.301,0.311,0.31,0.307,0.302,0.297,0.29,0.289,0.292,0.297,0.302,0.311,0.329,0.349,0.367,0.379,0.39],[0.117,0.13,0.159,0.182,0.203,0.222,0.239,0.259,0.278,0.294,0.3,0.302,0.308,0.312,0.315,0.319,0.321,0.317,0.316,0.314,0.307,0.301,0.299,0.301,0.306,0.313,0.322,0.339,0.354,0.37,0.376,0.387],[0.126,0.145,0.168,0.189,0.213,0.236,0.262,0.285,0.303,0.321,0.334,0.343,0.356,0.357,0.357,0.355,0.349,0.344,0.343,0.34,0.331,0.324,0.322,0.326,0.331,0.339,0.348,0.361,0.37,0.374,0.38,0.405],[0.134,0.152,0.174,0.199,0.231,0.264,0.299,0.331,0.35,0.369,0.387,0.396,0.408,0.412,0.407,0.398,0.392,0.388,0.383,0.375,0.369,0.367,0.366,0.364,0.361,0.362,0.369,0.379,0.387,0.389,0.386,0.426],[0.143,0.158,0.187,0.225,0.267,0.309,0.348,0.378,0.397,0.414,0.428,0.438,0.445,0.444,0.439,0.432,0.426,0.419,0.414,0.407,0.401,0.395,0.391,0.388,0.385,0.384,0.391,0.399,0.404,0.405,0.403,0.447],[0.154,0.186,0.238,0.291,0.338,0.372,0.403,0.426,0.443,0.454,0.462,0.468,0.468,0.459,0.455,0.451,0.443,0.436,0.429,0.425,0.419,0.414,0.409,0.405,0.403,0.406,0.411,0.419,0.425,0.423,0.421,0.449],[0.204,0.267,0.327,0.37,0.4,0.422,0.44,0.451,0.46,0.465,0.47,0.473,0.473,0.468,0.463,0.454,0.447,0.44,0.434,0.43,0.424,0.422,0.42,0.414,0.412,0.413,0.418,0.426,0.432,0.434,0.435,0.468],[0.352,0.373,0.401,0.42,0.435,0.444,0.453,0.458,0.462,0.465,0.47,0.473,0.473,0.469,0.463,0.454,0.447,0.44,0.434,0.429,0.425,0.423,0.421,0.415,0.414,0.414,0.418,0.426,0.435,0.44,0.447,0.499],[0.494,0.472,0.464,0.459,0.456,0.454,0.452,0.45,0.45,0.452,0.456,0.455,0.453,0.453,0.45,0.442,0.437,0.433,0.429,0.425,0.423,0.422,0.421,0.418,0.417,0.417,0.419,0.424,0.431,0.44,0.445,0.447],[0.431,0.427,0.42,0.415,0.412,0.411,0.411,0.411,0.411,0.411,0.411,0.41,0.41,0.409,0.411,0.413,0.415,0.414,0.413,0.412,0.41,0.409,0.408,0.409,0.409,0.409,0.41,0.412,0.417,0.423,0.427,0.426]],"lines":[[[1.594,0.486],[1.555,0.5],[1.442,0.562],[1.384,0.625],[1.382,0.688],[1.406,0.707],[1.469,0.743],[1.487,0.75],[1.531,0.757],[1.594,0.763],[1.656,0.765],[1.781,0.761],[1.89,0.75],[1.969,0.732],[2.138,0.688],[2.263,0.625],[2.312,0.562],[2.281,0.522],[2.259,0.5],[2.219,0.486],[2.156,0.471],[2.094,0.46],[2.031,0.453],[1.906,0.446],[1.781,0.45],[1.719,0.457],[1.656,0.469],[1.594,0.486]],[[1.906,0.312],[1.781,0.317],[1.719,0.322],[1.594,0.34],[1.531,0.353],[1.45,0.375],[1.344,0.414],[1.289,0.438],[1.181,0.5],[1.106,0.562],[1.056,0.625],[1.026,0.688],[1.024,0.75],[1.031,0.761],[1.078,0.812],[1.156,0.84],[1.219,0.854],[1.281,0.864],[1.406,0.875],[1.531,0.877],[1.613,0.875],[1.719,0.869],[1.844,0.857],[1.969,0.841],[2.141,0.812],[2.389,0.75],[2.563,0.688],[2.681,0.625],[2.756,0.562],[2.788,0.5],[2.764,0.438],[2.719,0.409],[2.646,0.375],[2.531,0.349],[2.406,0.33],[2.219,0.312],[2.094,0.309],[1.906,0.312]],[[1.531,0.241],[1.406,0.265],[1.281,0.3],[1.219,0.321],[1.098,0.375],[0.998,0.438],[0.921,0.5],[0.86,0.562],[0.811,0.625],[0.774,0.688],[0.749,0.75],[0.746,0.812],[0.781,0.862],[0.794,0.875],[0.844,0.893],[0.906,0.91],[0.969,0.923],[1.067,0.938],[1.219,0.946],[1.406,0.948],[1.594,0.943],[1.781,0.932],[1.969,0.911],[2.211,0.875],[2.497,0.812],[2.704,0.75],[2.859,0.688],[2.98,0.625],[3.068,0.562],[3.125,0.5],[3.149,0.438],[3.131,0.375],[3.094,0.342],[3.052,0.312],[2.969,0.283],[2.906,0.267],[2.844,0.254],[2.781,0.245],[2.656,0.232],[2.469,0.218],[2.344,0.212],[2.156,0.208],[1.969,0.21],[1.781,0.217],[1.656,0.226],[1.531,0.241]],[[1.969,0.124],[1.781,0.129],[1.594,0.14],[1.469,0.152],[1.344,0.17],[1.254,0.188],[1.156,0.213],[1.048,0.25],[0.969,0.286],[0.906,0.32],[0.844,0.361],[0.781,0.41],[0.749,0.438],[0.685,0.5],[0.629,0.562],[0.578,0.625],[0.534,0.688],[0.495,0.75],[0.467,0.813],[0.457,0.875],[0.469,0.892],[0.51,0.938],[0.531,0.943],[0.594,0.958],[0.719,0.979],[0.906,0.996],[1.094,1.004],[1.344,1.005],[1.594,0.997],[1.844,0.979],[2.031,0.958],[2.191,0.938],[2.469,0.887],[2.527,0.875],[2.594,0.858],[2.771,0.812],[2.96,0.75],[3.121,0.688],[3.254,0.625],[3.362,0.562],[3.442,0.5],[3.497,0.438],[3.524,0.375],[3.512,0.312],[3.469,0.274],[3.437,0.25],[3.406,0.238],[3.344,0.215],[3.281,0.196],[3.219,0.181],[3.094,0.161],[2.906,0.142],[2.719,0.132],[2.469,0.124],[2.219,0.121],[1.969,0.124]],[[1.594,0.061],[1.406,0.07],[1.219,0.087],[1.094,0.108],[0.969,0.141],[0.906,0.164],[0.844,0.193],[0.781,0.227],[0.719,0.267],[0.658,0.312],[0.58,0.375],[0.438,0.5],[0.373,0.562],[0.315,0.625],[0.267,0.688],[0.229,0.75],[0.202,0.813],[0.182,0.875],[0.176,0.938],[0.219,0.981],[0.253,1.0],[0.344,1.011],[0.469,1.023],[0.594,1.031],[0.781,1.04],[1.094,1.048],[1.281,1.047],[1.406,1.044],[1.719,1.029],[1.844,1.02],[2.031,1.002],[2.219,0.977],[2.469,0.938],[2.719,0.884],[2.76,0.875],[2.987,0.812],[3.184,0.75],[3.355,0.688],[3.501,0.625],[3.63,0.562],[3.747,0.5],[3.847,0.438],[3.924,0.375],[3.973,0.312],[3.99,0.25],[3.969,0.211],[3.953,0.188],[3.906,0.162],[3.844,0.137],[3.806,0.125],[3.719,0.11],[3.594,0.095],[3.469,0.084],[3.151,0.062],[2.781,0.053],[2.094,0.05],[1.781,0.054],[1.594,0.061]],[[7.281,0.061],[7.272,0.062],[7.219,0.09],[7.18,0.125],[7.212,0.188],[7.289,0.25],[7.397,0.312],[7.531,0.372],[7.594,0.393],[7.719,0.43],[7.781,0.44],[7.844,0.435],[7.901,0.375],[7.906,0.363],[7.916,0.312],[7.924,0.25],[7.923,0.188],[7.915,0.125],[7.906,0.108],[7.853,0.062],[7.781,0.051],[7.719,0.047],[7.594,0.044],[7.406,0.049],[7.281,0.061]],[[0.0,1.108],[0.031,1.107],[0.469,1.122],[0.719,1.127],[1.031,1.128],[1.344,1.124],[1.594,1.114],[1.844,1.099],[2.156,1.07],[2.344,1.047],[2.648,1.0],[2.96,0.938],[3.223,0.875],[3.461,0.812],[3.678,0.75],[3.882,0.688],[4.269,0.562],[4.719,0.411],[4.906,0.358],[4.969,0.343],[5.094,0.32],[5.219,0.301],[5.344,0.284],[5.469,0.271],[5.719,0.253],[5.969,0.243],[6.156,0.238],[6.344,0.24],[6.469,0.247],[6.594,0.26],[6.656,0.27],[6.781,0.296],[6.906,0.331],[7.094,0.398],[7.531,0.576],[7.656,0.635],[7.719,0.669],[7.781,0.711],[7.844,0.764],[7.906,0.841],[7.927,0.875],[7.949,0.938],[7.969,0.976],[7.974,1.0],[8.0,1.05]],[[0.0,1.148],[0.031,1.146],[0.531,1.156],[0.844,1.16],[1.156,1.159],[1.406,1.153],[1.656,1.143],[1.937,1.125],[2.219,1.097],[2.469,1.067],[2.656,1.037],[2.871,1.0],[3.17,0.938],[3.437,0.875],[3.685,0.812],[3.917,0.75],[4.719,0.523],[4.844,0.491],[4.969,0.462],[5.156,0.429],[5.281,0.409],[5.531,0.38],[5.781,0.36],[6.031,0.347],[6.156,0.344],[6.344,0.345],[6.469,0.35],[6.594,0.362],[6.719,0.381],[6.781,0.393],[6.906,0.423],[7.031,0.46],[7.219,0.526],[7.406,0.597],[7.531,0.65],[7.656,0.712],[7.719,0.751],[7.781,0.796],[7.844,0.854],[7.861,0.875],[7.906,0.937],[7.946,1.0],[7.969,1.02],[8.0,1.078]],[[0.0,1.255],[0.156,1.254],[0.906,1.259],[1.156,1.258],[1.406,1.253],[1.656,1.244],[1.906,1.229],[2.156,1.21],[2.403,1.188],[2.656,1.157],[2.889,1.125],[3.265,1.062],[3.915,0.938],[4.344,0.848],[4.656,0.787],[4.969,0.731],[5.156,0.701],[5.406,0.666],[5.656,0.641],[5.969,0.62],[6.219,0.612],[6.406,0.614],[6.531,0.621],[6.656,0.631],[6.781,0.646],[6.906,0.667],[7.031,0.694],[7.156,0.725],[7.281,0.763],[7.344,0.783],[7.469,0.829],[7.531,0.856],[7.656,0.917],[7.719,0.954],[7.877,1.062],[7.969,1.117],[8.0,1.161]],[[0.0,1.377],[0.906,1.381],[1.406,1.375],[1.656,1.368],[1.906,1.356],[2.156,1.341],[2.406,1.322],[2.781,1.285],[3.156,1.24],[3.525,1.188],[4.594,1.023],[4.906,0.978],[5.156,0.946],[5.406,0.918],[5.656,0.897],[5.906,0.882],[6.156,0.874],[6.281,0.874],[6.469,0.878],[6.594,0.885],[6.719,0.895],[6.906,0.917],[7.031,0.938],[7.156,0.962],[7.281,0.991],[7.406,1.026],[7.531,1.068],[7.594,1.091],[7.656,1.115],[7.906,1.221],[7.969,1.245],[8.0,1.276]]]}];
  // value of a field q at x (0 to w) and z (0 to 1.47): linear between the stored points
  const at = (d, q, x, z) => { const n = d[q][0].length, s = Math.max(0, Math.min(n - 1, x / d.w * n - 0.5)), i = Math.min(n - 2, Math.floor(s)), a = s - i; let j = 0; while (j < Z.length - 2 && z > Z[j + 1]) j++; const b = Math.max(0, Math.min(1, (z - Z[j]) / (Z[j + 1] - Z[j]))), r = k => d[q][k][i] * (1 - a) + d[q][k][i + 1] * a; return r(j) * (1 - b) + r(j + 1) * b; };
  return { Z, D, at }; })();

(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, tx, n } = Play.kit, { max, min, abs, round, hypot } = Math, D = STREETS.D;
  /* ---------- a street in the wind ---------- */
  /* Mean flow and fluctuations in five long streets from our large-eddy simulation, scaled with the wind at twice the height of the buildings. */
  const WIDE = ['Half the height', 'As wide as high', 'Twice the height', '4 times the height', '8 times the height'], of = v => D[WIDE.indexOf(v.w)], BASE = { w: WIDE[1], h: 20, U: 5, x: 50, z: 2 };
  function solve(v) {
    const d = of(v), z = min(1.4, v.z / v.h), x = v.x / 100 * d.w, u = STREETS.at(d, 'U', x, z) * v.U, w = STREETS.at(d, 'V', x, z) * v.U, s = STREETS.at(d, 's', x, z) * v.U, we = d.we * v.U / Math.sqrt(2 * Math.PI);
    return { d, u, w, s, V: hypot(u, w), we, time: v.h / we / 60 };
  }
  Play.add({
    id: 'a-street-in-the-wind', name: 'A street in the wind', theory: { solve },
    params: [{ name: 'w', label: 'Width of the street', v: BASE.w, of: WIDE }, num('h', 'Height of the buildings, m', 20, 5, 60, 1), num('U', 'Wind at twice this height, m/s', 5, 1, 20, 0.5), num('x', 'Your place across the street, percent', 50, 3, 97, 1), num('z', 'Your height, m', 2, 1, 80, 0.5)],
    play: {
      about: 'Walk through a street, or fly through it. The wind above blows from the left.', still: true, glide: ['h', 'U', 'x', 'z'], carry: v => ({ ...v, z: min(v.z, round(1.4 * v.h * 2) / 2) }),
      runs: [{ name: 'Cross the street', path: () => [{ set: { x: 3, z: 2 }, s: 0 }, { set: { x: 97, z: 2 }, s: 8 }] }, { name: 'Rise from the street', path: () => [{ set: { z: 1 }, s: 0 }, { set: { z: 28 }, s: 8 }] }],
      steps: [
        { name: 'On the sidewalk', ask: 'The wind above the roofs blows from left to right with 5 m/s. The street is as wide as high. In its middle, 2 m above the ground, the mean wind blows', pick: ['to the right, 3 m/s', 'to the left, 1 m/s', 'not at all'], right: 1, wrong: { 0: 'That is the direction above the roofs. The air at the ground is the return side of a vortex.', 2: 'The street is sheltered, but the wind above keeps the air in it moving.' }, from: { ...BASE, z: 28 }, set: BASE, then: 'To the left, with 1 m/s. The air above drives one large vortex in the street, and at the ground it turns back.' },
        { name: 'A narrow street', ask: 'The street is only half as wide as high. The mean wind at 2 m is', pick: ['the same', 'stronger, as in a nozzle', 'five times weaker'], right: 2, wrong: { 0: 'The vortex no longer reaches the ground with the same strength.', 1: 'A nozzle works along the street. This wind blows across it.' }, from: BASE, set: { ...BASE, w: WIDE[0] }, then: 'Five times weaker, 0.2 m/s. The vortex turns in the upper half. The air at the ground hardly moves.' },
        { name: 'A wider street', ask: 'Now the street is twice as wide as high. Compared with the square street, the wind at 2 m is', pick: ['weaker', 'stronger, still to the left', 'to the right'], right: 1, wrong: { 0: 'That is the case of the narrow street. A wider one is less sheltered.', 2: 'For that the flow must come down to the ground behind the first building. This street is still too narrow for it.' }, from: BASE, set: { ...BASE, w: WIDE[2] }, then: 'Stronger, 1.5 m/s, and still to the left. More of the fast air from above reaches the front of the next building and goes down.' },
        { name: 'Very wide', ask: 'The street is 8 times as wide as high. You stand at 70% of the width. The mean wind at 2 m blows', pick: ['to the left', 'to the right', 'there is none'], right: 1, wrong: { 0: 'That is so close behind the first building. You stand farther back.', 2: 'In a street this wide the wind reaches the ground.' }, from: { ...BASE, w: WIDE[4], x: 25 }, set: { ...BASE, w: WIDE[4], x: 70 }, then: 'To the right. The flow has come down to the ground and follows the wind above. Close behind the first building it still blows to the left.' },
        { name: 'Fresh air', ask: 'Which street renews its air faster: the narrow one (half the height) or the one that is twice as wide as high?', pick: ['The narrow one', 'Both take the same time', 'The wide one, four times faster'], right: 2, wrong: { 0: 'It has less air to renew, but its opening at the roof is smaller too.', 1: 'The width cancels, that is right. But the eddies at the roof are not equally strong.' }, from: { ...BASE, w: WIDE[0] }, set: { ...BASE, w: WIDE[2] }, then: 'The wide one, more than four times faster. Its eddies at the roof are stronger. The width itself cancels: a wider street has more air to renew and a larger opening.' }
      ],
      lesson: [
        { say: 'You look along a street. The wind above the roofs blows from the left. The lines show the mean flow of our simulation.', set: BASE },
        { say: 'The circle is you. The arrow is your mean wind. Drag the circle across the street.', set: { ...BASE, x: 80 } },
        { say: 'Along the right wall the air sinks, along the left wall it rises. Exhaust from cars collects on the left.', set: { ...BASE, x: 6, z: 8 } },
        { say: 'At the roof the wind changes within a few meters. A drone that leaves the street meets it all at once.', set: { ...BASE, z: 21 } },
        { say: 'The fluctuations are often as strong as the mean. Compare the two numbers at your height for each street.', set: { ...BASE, w: WIDE[3], z: 2, x: 60 } }
      ]
    },
    make(f, v) {
      const S = solve(v), d = S.d, s = min(330, 880 / (d.w + 0.5)), x0 = 60 + (960 - s * d.w) / 2, Y0 = 600, X = x => x0 + s * x, Y = z => Y0 - s * z, b = min(0.9, (x0 - 50) / s), wall = (a, e) => f.line([[X(a), Y0], [X(a), Y(1)], [X(e), Y(1)], [X(e), Y0], [X(a), Y0]], { fill: 'soft', c: K, w: 5 });
      const long = 300; f.arrowKey(60, 60, long, `wind at ${fx(2 * v.h, 0)} m: ${fx(v.U, 1)} m/s, the scale of all arrows`, { c: GRAY, w: 6, size: 28 });
      d.lines.forEach(l => f.line(l.map(q => [X(q[0]), Y(q[1])]), { c: max(...l.map(q => q[1])) > 1.1 ? GRAY : BLUE, w: 3 })); wall(-b, 0); wall(d.w, d.w + b); f.line([[X(-b), Y0], [X(d.w + b), Y0]], { w: 6 });
      const m = max(3, min(9, round(3 * d.w))); for (let i = 0; i < m; i++) { const x = (i + 0.5) / m * d.w, u = STREETS.at(d, 'U', x, 0.1), a = u * long / 2; f.arrow([X(x) - a, Y(0.1)], [X(x) + a, Y(0.1)], { c: u < 0 ? RED : ORANGE, w: 4 }); }
      const p = [X(v.x / 100 * d.w), Y(min(1.4, v.z / v.h))], g = long / v.U, q = [p[0] + S.u * g, p[1] - S.w * g]; f.arrow(p, q, { c: ORANGE, w: 7 }).dot(p, { c: K, r: 11 });
      f.handles = [{ name: 'your place', x: p[0], y: p[1], to: (a, c) => ({ x: max(3, min(97, round((a - x0) / s / d.w * 100))), z: max(1, min(80, 1.4 * v.h, round((Y0 - c) / s * v.h * 2) / 2)) }) }];
      f.text(X(d.w / 2), 650, `W = ${fx(d.w * v.h, 0)} m`, { size: 28 }).text(X(-b / 2), Y(0.5), 'h', { size: 30 });
      let y = 110; const row = (a, c, col = K) => { f.fact(a, c).text(1090, y, a, { at: 0, size: 26 }).text(1560, y, c, { at: 1, size: 34, c: col }); y += 72; };
      row('Mean wind at your place', `${fx(S.V, 1)} m/s`, ORANGE); row(S.u < 0 ? 'across, against the wind above' : 'across, with the wind above', `${fx(abs(S.u), 1)} m/s`, S.u < 0 ? RED : ORANGE); row(S.w < 0 ? 'down' : 'up', `${fx(abs(S.w), 1)} m/s`); row('Fluctuations, rms value', `${fx(S.s, 1)} m/s`, BLUE); y += 24; row('Exchange velocity at the roof', `${fx(S.we, 3)} m/s`); row('Time to renew the air', `${fx(S.time, 1)} min`); f.text(1090, y - 24, 'at least', { at: 0, size: 22 });
      f.tip = (a, c) => { const x = (a - x0) / s, z = (Y0 - c) / s; if (x < 0 || x > d.w || z < 0 || z > 1.4) return null; const u = STREETS.at(d, 'U', x, z) * v.U; return { title: `${fx(z * v.h, 0)} m above the ground`, tex: tx`\frac{U}{U_{2h}}=${n(u / v.U, 2)}`, say: `Mean wind across the street ${fx(abs(u), 1)} m/s, ${u < 0 ? 'against' : 'with'} the wind above.`, at: [a, c] }; };
      terms(f, 'long equal buildings across a neutral wind. Large-eddy simulation with 16 cells for the height, layer 4 h deep, roughness of the street 0.002 h, no traffic, no heat.');
      return `The mean wind at your place is ${fx(S.V, 1)} m/s.`;
    }
  });
})();

/* ---------- TeX to MathML, for equations whose numbers change on the page ----------
   The build sets the fixed equations of a page with MathJax. Those of the playgrounds carry the current numbers, so they are set
   here, in the browser, as MathML. Only the commands below are known; any other throws, and tools/check-playgrounds.js reads
   the equations of every playground at many points. A line break \\ starts a new row. */
const texToMathML = (function () {
  const SYMBOL = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', varepsilon: 'ε', zeta: 'ζ', theta: 'θ', lambda: 'λ', mu: 'μ', nu: 'ν', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', kappa: 'κ', omega: 'ω', Gamma: 'Γ', Lambda: 'Λ', Delta: 'Δ', Sigma: 'Σ', infty: '∞' };
  const OPERATOR = { times: '×', cdot: '⋅', Rightarrow: '⇒', rightarrow: '→', ge: '≥', le: '≤', ne: '≠', approx: '≈', propto: '∝', circ: '∘', dots: '…', '%': '%', '{': '{', '}': '}' };
  const SPACE = { ',': 0.167, ':': 0.222, ';': 0.278, '!': -0.167, ' ': 0.25, quad: 1, qquad: 2 };
  const BIG = { sum: '∑', int: '∫', oint: '∮' }, WORD = ['sin', 'cos', 'tan', 'cot', 'ln', 'max', 'min'];
  const ACCENT = { dot: '˙', hat: '^', tilde: '~', overline: '¯' };
  const STYLE = { mathrm: 'normal', mathbf: 'bold', boldsymbol: 'bold' };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const mo = (s, more = '') => `<mo${more}>${esc(s)}</mo>`, row = l => (l.length === 1 ? l[0] : `<mrow>${l.join('')}</mrow>`);
  const PRIMES = ['', '′', '″', '‴'];
  return function (tex) {
    const t = tex.match(/\\text\{[^}]*\}|\\[a-zA-Z]+|\\[\s\S]|\d+(?:\.\d+)?|\s+|[\s\S]/g).filter(x => x.trim() || x[0] === '\\'); let i = 0;
    const fail = m => { throw new Error(`${m} in the equation ${tex}`); };
    const raw = () => { if (t[i++] !== '{') fail('A { is missing'); let s = '', d = 1; for (; i < t.length; i++) { if (t[i] === '{') d++; if (t[i] === '}' && !--d) { i++; return s; } s += t[i]; } return fail('A } is missing'); };
    const delim = () => { const x = t[i++]; return x === '.' ? '' : x === '\\{' ? '{' : x === '\\}' ? '}' : x; };
    const arg = () => { if (t[i] !== '{') return atom(); i++; const l = list(x => x === '}'); if (t[i++] !== '}') fail('A } is missing'); return row(l); };
    function atom() {
      const x = t[i++]; if (x == null) fail('Something is missing');
      if (x === '{') { i--; return arg(); }
      if (/^\d/.test(x)) return `<mn>${x}</mn>`;
      if (/^[a-zA-ZͰ-Ͽ]$/.test(x)) return `<mi>${x}</mi>`;
      if (x[0] !== '\\') return x === '-' ? mo('−') : '()[]|'.includes(x) ? mo(x, ' stretchy="false"') : /^[=+/<>,.:;'−–*]$/.test(x) ? mo(x) : fail(`${x} is not known`);
      const c = x.slice(1);
      if (SYMBOL[c]) return `<mi${/[A-Z]/.test(c) ? ' mathvariant="normal"' : ''}>${SYMBOL[c]}</mi>`;
      if (OPERATOR[c]) return mo(OPERATOR[c]); if (c in SPACE) return `<mspace width="${SPACE[c]}em"></mspace>`;
      if (BIG[c]) return mo(BIG[c], ' largeop="true"'); if (WORD.includes(c)) return `<mi>${c}</mi>`;
      if (c === 'dd') return '<mi mathvariant="normal">d</mi>';
      if (c === 'frac') { const a = arg(); return `<mfrac>${a}${arg()}</mfrac>`; }
      if (c === 'tfrac') { const a = arg(); return `<mstyle displaystyle="false" scriptlevel="0"><mfrac>${a}${arg()}</mfrac></mstyle>`; }
      if (c === 'sqrt') return `<msqrt>${arg()}</msqrt>`;
      if (c.startsWith('text{')) return `<mtext>${esc(c.slice(5, -1)).replace(/^ | $/g, '\u00a0')}</mtext>`;
      if (ACCENT[c]) return `<mover accent="true">${arg()}<mo${c === 'overline' ? ' stretchy="true"' : ''}>${ACCENT[c]}</mo></mover>`;
      if (STYLE[c]) { const s = t[i] === '{' ? raw() : t[i++]; return s.length === 1 && c === 'mathrm' ? `<mi mathvariant="normal">${s}</mi>` : `<mi style="font-weight:${STYLE[c]};font-style:normal">${esc(SYMBOL[s.slice(1)] || s)}</mi>`; }
      if (c === 'left') { const a = delim(), l = list(q => q === '\\right'); if (t[i++] !== '\\right') fail('A \\right is missing'); const b = delim(), side = (d, f) => (d ? mo(d, ` stretchy="true" form="${f}"`) : ''); return `<mrow>${side(a, 'prefix')}${l.join('')}${side(b, 'postfix')}</mrow>`; }
      if (c === 'bigg') return mo(delim(), ' stretchy="true" minsize="2.4em"');
      return fail(`${x} is not known`);
    }
    function list(end) {
      const out = [];
      while (i < t.length && !end(t[i])) {
        const at = t[i], under = at === '\\sum' || at === '\\max' || at === '\\min'; let base = atom(), sub = null, sup = null, prime = 0;
        while (t[i] === '_' || t[i] === '^' || t[i] === "'") { if (t[i] === "'") { prime++; i++; } else if (t[i++] === '_') sub = arg(); else sup = arg(); }
        if (prime) sup = row([mo(PRIMES[prime]), ...(sup ? [sup] : [])]);
        const k = under ? ['munder', 'mover', 'munderover'] : ['msub', 'msup', 'msubsup'];
        if (sub || sup) base = `<${k[sub ? (sup ? 2 : 0) : 1]}>${base}${sub || ''}${sup || ''}</${k[sub ? (sup ? 2 : 0) : 1]}>`; out.push(base);
      }
      return out;
    }
    const lines = []; while (i < t.length) { lines.push(row(list(x => x === '\\\\'))); i++; }
    return `<math display="block">${lines.length > 1 ? `<mtable displaystyle="true" columnalign="left" rowspacing="0.6em">${lines.map(l => `<mtr><mtd style="text-align:left">${l}</mtd></mtr>`).join('')}</mtable>` : lines[0]}</math>`;
  };
})();

/* What a reader has done, kept in this browser only: { <slug>: { p: [numbers of the solved problems], done: true } } under "oa-progress".
   A page shows it in every element with data-progress="<slug>" and data-of="<number of problems>" (data-grad = the numbers of those for graduate students, which are counted apart), and sums it up in data-total="<slug> <slug> ...". */
const Progress = (() => {
  const KEY = 'oa-progress', plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return plain(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
  const of = slug => { const r = plain(all()[slug]); return { p: Array.isArray(r.p) ? [...new Set(r.p.filter(n => Number.isInteger(n) && n > 0))] : [], done: r.done === true }; };
  const keep = (slug, r) => { const o = all(); if (r.p.length || r.done) o[slug] = r; else delete o[slug]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* no room or not allowed: the page works without it */ } paint(); };
  const solve = (slug, n) => { const r = of(slug); if (!r.p.includes(n)) { r.p.push(n); keep(slug, r); } }, finish = (slug, on) => keep(slug, { ...of(slug), done: on });
  // solved and all problems of an element with data-of: [core, all core, graduate, all graduate]
  const count = e => { const g = (e.dataset.grad || '').split(' ').filter(Boolean).map(Number), p = of(e.dataset.progress).p, k = p.filter(n => g.includes(n)).length; return [p.length - k, e.dataset.of - g.length, k, g.length]; };
  const words = ([a, b, c, d]) => (d ? [b ? `${a} of ${b} core problems` : '', `${c} of ${d} graduate problems`].filter(Boolean).join(' and ') : `${a} of ${b} problems`) + ' solved';
  function paint() {
    document.querySelectorAll('[data-progress]').forEach(e => { const r = of(e.dataset.progress), l = [r.done ? '✓ marked as read' : '', r.p.length ? words(count(e)) : ''].filter(Boolean); e.textContent = l.join(', '); e.hidden = !l.length; });
    document.querySelectorAll('[data-total]').forEach(e => { const l = e.dataset.total.split(' '), n = l.filter(s => of(s).done).length; const m = l.reduce((s, k) => s + of(k).p.length, 0), all = [...document.querySelectorAll('[data-progress]')].filter(q => l.includes(q.dataset.progress)).map(count).reduce((s, q) => s.map((x, i) => x + q[i]), [0, 0, 0, 0]), to = l.find(s => !of(s).done), a = to && document.querySelector(`li a[href$="learn/${to}.html"]`);
      e.replaceChildren(); e.hidden = !n && !m; if (e.hidden) return; e.append(`${n} of ${l.length} sections marked as read, ${words(all)}.`); if (a) { const q = document.createElement('a'); q.href = a.href; q.className = 'inl'; q.textContent = a.textContent; e.append(' Next: ', q); } });
  }
  // the page read last, under "oa-last": the home page offers to continue there. The path that a reader follows, under "oa-path": the links below a section go along it
  const read = k => { try { return plain(JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return {}; } }, write = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { /* not kept */ } };
  const last = (S, id, page) => { clearTimeout(last.t); last.t = setTimeout(() => { const n = document.querySelector('.beside .next'); write('oa-last', { slug: S.slug, title: S.title, url: S.url + '#' + id, page, next: n ? [n.lastChild.textContent, new URL(n.getAttribute('href'), 'https://x/' + S.url).pathname.slice(1)] : null }); }, 400); };
  const follow = slug => write('oa-path', { slug });
  function goOn() {
    const e = document.getElementById('goOn'); if (!e) return; const o = read('oa-last'), text = s => typeof s === 'string' && s, ok = u => typeof u === 'string' && /^(learn|start|paths)\/[\w-]+\.html(#[\w-]+)?$/.test(u); e.hidden = true; if (!text(o.title) || !ok(o.url)) return;
    const done = of(o.slug).done && Array.isArray(o.next) && text(o.next[0]) && ok(o.next[1]), a = document.createElement('a'); a.href = done ? o.next[1] : o.url; a.textContent = done ? o.next[0] : o.title; const b = document.createElement('b'); b.textContent = done ? 'Go on:' : 'Continue:';
    e.replaceChildren(b, ' ', a, done ? `. You marked “${o.title}” as read.` : text(o.page) ? `, at “${o.page}”.` : '.'); e.hidden = false;
  }
  function along() {
    const at = document.querySelector('[data-way]'); if (at) follow(at.dataset.way); const e = document.querySelector('.beside[data-ways]'); if (!e) return;
    document.querySelectorAll('.inpath[data-path] a').forEach(a => a.addEventListener('click', () => follow(a.closest('.inpath').dataset.path)));
    const w = JSON.parse(e.dataset.ways), l = w[read('oa-path').slug]; if (l) e.querySelectorAll('a').forEach((a, i) => { a.href = l[i].url; a.firstChild.textContent = l[i].what; a.lastChild.textContent = l[i].title; });
  }
  addEventListener('pageshow', goOn); along(); goOn();
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) paint(); }); addEventListener('pageshow', paint); paint();
  return { of, solve, finish, paint, last };
})();

/* The rank of the pages for a question. Only calculation, so that it can be tested without a page (tools/check-search.js).
   An entry is [title, address, kind, where, theme, more words or the definition, other names]. A word of the question has to be in the
   title, the entry or the text of the page, at the beginning of a word. When no page has all the words, those with the rarest of them
   come first, and the reader is told so. */
const Find = (() => {
  const KIND = { Definition: 6, 'Start here': 6, Topic: 5, Section: 4, Playground: 3, Review: 3, Path: 2, Tool: 2, Notebook: 0, Page: 1 };
  const SMALL = new Set('a an and are as at be between by calculate can compute could derive did difference do does explain find for formula from function get give has have how i in interactive is it its large many mean means me most much my of off on one or really should so solve some step that the their there this to vs versus was what when where which why will with would you your'.split(' '));
  // other spellings and other words for the same thing
  const ALSO = { aerofoil: 'airfoil', aeroplane: 'airplane', airliner: 'airplane', aircraft: 'airplane', swept: 'sweep', centre: 'center', modelling: 'modeling', vapour: 'vapor', colour: 'color', metre: 'meter', optimisation: 'optimization', linearised: 'linearized', discretisation: 'discretization', behaviour: 'behavior', komega: 'k-ω', kω: 'k-ω', minimise: 'minimize', maximise: 'maximize', rho: 'density', yplus: 'y+', delays: 'delay' };
  const flat = s => s.replace(/Γ/g, ' gammacap ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘']/g, '').toLowerCase();
  const clean = s => ' ' + flat(s).replace(/[^a-z0-9α-ω+]+/g, ' ').trim() + ' ', stem = x => (x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x), start = x => (x.length > 1 ? ' ' + x : ` ${x} `);
  const root = x => (x.length > 6 ? x.replace(/(ations?|ating|ated|ing|ers?|ed|ly|es?)$/, '') : x);      // only for the closest pages
  function prepare(rows) {
    let list = rows.map(r => ({ r, title: clean(r[0]), names: (r[6] || []).map(clean), all: clean(r.slice(0, 6).concat(r[6] || []).join(' ')), text: /^(Page|Start here|Tool)$/.test(r[2]) ? r[1] : '' }));
    const at = new Map(list.filter(o => o.r[2] === 'Section').map(o => [o.r[1], o]));      // the first page of a section is the section
    return list.filter(o => { const s = o.text && at.get(o.r[1].split('#')[0]); if (!s || s.title !== o.title) return true; s.text = o.text; return false; });
  }
  const kept = ask => { const every = ask.trim().split(' ').filter(Boolean), some = every.filter(x => !SMALL.has(x)); return some.length ? some : every; }, words = ask => kept(ask).map(stem);
  function score(o, ask, w, inText) {
    const phrase = ' ' + w.join(' ');
    return (o.title === ask ? 40 : 0) + (o.names.includes(ask) ? 40 : 0) + (o.title.startsWith(phrase) ? 12 : 0) + (w.length > 1 && [o.title, ...o.names].some(m => m.includes(phrase)) ? 6 : 0) + (w.length > 1 && inText(o, w.join(' ')) ? 4 : 0) + w.reduce((n, x) => n + (o.title.includes(start(x)) ? 10 : o.names.some(m => m.startsWith(' ' + x)) ? 5 : o.all.includes(start(x)) ? 1 : 0), 0) + KIND[o.r[2]];
  }
  // the number of changed letters, up to 2; two letters in the wrong order are one change
  function far(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3; const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  let known = null, from = null;
  function vocabulary(list, texts) { if (from === texts && known) return known; known = new Map(); from = texts; const add = (s, k) => { for (const x of s.split(' ')) if (x.length > 3 && /^[a-z]+$/.test(x)) known.set(x, (known.get(x) || 0) + k); }; for (const o of list) { add(o.title, 5); o.names.forEach(n => add(n, 5)); } for (const k in texts || {}) add(texts[k], 1); return known; }
  function spelled(w, list, texts) {      // the question with the nearest known words in place of the unknown ones
    const V = vocabulary(list, texts); let changed = false; const all = [...V.keys()].map(k => ' ' + k).join('');
    const l = w.map(x => { const y = stem(x); if (x.length < 5 || !/^[a-z]+$/.test(x) || all.includes(' ' + y)) return x; const most = x.length > 8 ? 2 : 1; let best = null, b = [3, 0]; for (const [k, n] of V) { if (n < 2 || k[0] !== x[0]) continue; const f = far(x, k); if (f <= most && (f < b[0] || (f === b[0] && n > b[1]))) { best = k; b = [f, n]; } } if (!best) return x; changed = true; return best; });
    return changed ? l.join(' ') : '';
  }
  // "a plane" is an airplane, but "plane flow" and "the plane of symmetry" are not
  const airplane = q => q.replace(/\b(an?|the|my|your|do|does|can|how|why|are|is|big|small|large|heavy|paper)(\s+)(planes?)\b(?!\s+(?:flows?|waves?|walls?|jets?|shocks?|sheets?|surfaces?|stress|strain|mixing|couette|poiseuille|channel|of|through|at|normal|parallel))/gi, (m, a, s, p) => `${/^an?$/i.test(a) ? 'an' : a}${s}air${p.toLowerCase()}`).replace(/\bplanes?(?=\s+(?:fl(?:y|ies|ying)|stalls?|lands?|landing|takes?|taking|wings?|crash|turns?|climbs?)\b)/gi, m => 'air' + m.toLowerCase());
  const other = s => s.trim().split(' ').map(x => clean(ALSO[x] || ALSO[stem(x)] || x).trim()).join(' ');
  /* texts is null until the text of the pages is loaded. → { hits: [entry …], near: the last ones have only some of the words, all: how many have all of them, mean: the spelling that was used } */
  function find(question, list, texts) {
    question = airplane(question); let ask = clean(question.replace(/\bk[\s-]*omega\b/gi, 'k-ω').replace(/\by\s*plus\b/gi, 'y+').replace(/\brans\b/gi, 'rans')); if (!ask.trim()) return { hits: [], near: false, mean: '', all: 0 };
    const inText = (o, x) => !!texts && !!texts[o.text] && texts[o.text].includes(start(x)), strict = a => { const w = words(a); return list.filter(o => w.every(x => o.all.includes(start(x)) || inText(o, x))).map(o => [score(o, a, w, inText), o]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
    // a term and the page that explains it are one result, at the better place of the two: the term, since it has the sentence
    const once = l => { const term = new Map(); l.forEach(o => { if (o.r[2] === 'Definition' && !term.has(o.r[1])) term.set(o.r[1], o); }); return [...new Set(l.map(o => (o.r[2] === 'Page' && term.get(o.r[1])) || o))]; };
    let hits = strict(ask), mean = ''; if (!hits.length) { const b = ` ${other(ask)} `; if (b !== ask) { ask = b; hits = strict(ask); } }
    if (!hits.length && texts) { const s = spelled(kept(ask), list, texts); if (s) { mean = s; ask = ` ${s} `; hits = strict(ask); } }
    hits = once(hits); const all = hits.length; if (!texts || all > 3 || (all && words(ask).length < 4)) return { hits, near: false, mean, all };
    const w = [...new Set(words(ask).map(root))].filter(x => x.length > 1 || /[α-ω]/.test(x)), pages = list.filter(o => o.r[2] !== 'Notebook' && o.r[2] !== 'Topic');
    const N = Object.keys(texts).length, weight = w.map(x => { const n = Object.keys(texts).reduce((n, k) => n + (texts[k].includes(start(x)) ? 1 : 0), 0); return n ? Math.log(1 + N / n) : 0; }), sum = weight.reduce((a, b) => a + b, 0);
    const pts = o => { let s = 0, had = 0; const t = texts[o.text] || '', long = Math.sqrt(300 / Math.max(300, t.length / 6)); w.forEach((x, i) => { const n = t ? t.split(start(x)).length - 1 : 0, title = o.title.includes(start(x)), name = o.all.includes(start(x)); if (n || title || name) had += weight[i]; s += weight[i] * ((title ? 1 : name ? 0.5 : 0) + (n ? 1 + 0.6 * long * Math.log(n) : 0)); }); for (let i = 1; i < w.length; i++) if (t.includes(`${start(w[i - 1])}`) && new RegExp(` ${w[i - 1].replace(/\+/g, '\\+')}[a-z]* ${w[i].replace(/\+/g, '\\+')}`).test(t + o.all)) s += 0.5 * (weight[i] + weight[i - 1]); return [s * had / sum + 0.1 * KIND[o.r[2]], had / sum]; };
    const more = !sum ? [] : pages.filter(o => !hits.includes(o)).map(o => [...pts(o), o]).filter(x => x[1] > 0.34).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[2]); return { hits: once(hits.concat(more)), near: more.length > 0, mean, all };
  }
  return { prepare, find, clean, words };
})();

/* Finding the way, on every page: the list of all topics under the bar, the search, and on the home page the place in the menu. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, root = document.querySelector('meta[name=root]').content, bMenu = $('bMenu'), map = $('sitemap'), find = $('find'), q = $('q'), hits = $('hits');
  if (body.dataset.part) { const a = map.querySelector(`[data-part="${body.dataset.part}"]`); if (a) a.setAttribute('aria-current', 'true'); }

  /* ---------- the list of topics ---------- */
  const menu = (on, back) => { map.hidden = !on; bMenu.setAttribute('aria-expanded', on); if (on) { const a = map.querySelector('[data-part][aria-current]'); if (a) a.scrollIntoView({ block: 'nearest' }); } else if (back) bMenu.focus(); };
  bMenu.onclick = () => menu(map.hidden); map.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('pointerdown', e => { if (!map.hidden && !map.contains(e.target) && !bMenu.contains(e.target)) menu(false); });
  map.addEventListener('focusout', e => { if (e.relatedTarget && !map.contains(e.relatedTarget) && e.relatedTarget !== bMenu) menu(false); });

  /* ---------- who made the site: the box behind the logo of the university ---------- */
  const who = $('who'), bWho = $('bWho'), box = (on, back) => { who.hidden = !on; bWho.setAttribute('aria-expanded', on); if (on) who.querySelector('a').focus({ preventScroll: true }); else if (back) bWho.focus({ preventScroll: true }); };
  bWho.onclick = () => box(who.hidden); document.addEventListener('pointerdown', e => { if (!who.hidden && !who.contains(e.target) && !bWho.contains(e.target)) box(false); });
  who.addEventListener('focusout', e => { if (e.relatedTarget && !who.contains(e.relatedTarget) && e.relatedTarget !== bWho) box(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden) box(false, true); });

  const noKeys = () => { try { return JSON.parse(localStorage.getItem('oa-look') || '{}').keys === false; } catch (e) { return false; } };      // the switch in Appearance
  /* ---------- search: the titles and terms are loaded when it is opened for the first time, then the text of all pages. find.js ranks them ---------- */
  let list = null, texts = null, lost = false; const script = (src, done, fail) => { const s = document.createElement('script'); s.src = root + src; s.onload = done; s.onerror = () => { s.remove(); fail(); }; document.head.append(s); };
  function load() {
    if (list) return; list = []; lost = false; look();
    script(body.dataset.search, () => { list = Find.prepare(window.OASEARCH); look(); full(); }, () => { list = null; lost = true; look(); });
  }
  const full = () => { lost = false; script(body.dataset.words, () => { texts = {}; for (const k in window.OATEXT) texts[k] = Find.clean(window.OATEXT[k]); look(); }, () => { lost = true; look(); }); };
  // what could not be loaded is said, with a button to try it again
  const retry = t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Try again'; b.onclick = () => { if (list) { full(); look(); } else load(); q.focus(); }; $('found').append(t, ' ', b); };
  // a piece of the text around the first of the words
  function piece(u, w, title) { const all = window.OATEXT[u], t = all.startsWith(title + ' ') ? all.slice(title.length + 1) : all, at = w.map(x => { const m = new RegExp('(^|[^a-z0-9])' + x.replace(/[+]/g, '\\+'), 'i').exec(t); return m ? m.index : -1; }).filter(i => i >= 0), i = Math.min(...at); if (!at.length) return ''; const a = i < 50 ? 0 : t.indexOf(' ', i - 50) + 1; return (a ? '… ' : '') + t.slice(a, a + 130).replace(/\s+\S*$/, '') + ' …'; }
  function look() {
    hits.replaceChildren(); $('found').textContent = ''; if (lost && !list) { retry('The search could not be loaded.'); return; } const w = Find.words(Find.clean(q.value)); if (!w.length || !list || !list.length) return;
    const { hits: l, near, mean, all } = Find.find(q.value, list, texts), used = mean ? Find.words(Find.clean(mean)) : w, n = near ? all : l.length;
    $('found').textContent = (mean ? `Shown for “${mean}”. ` : '') + (near ? `${n ? (n === 1 ? 'One page has all these words' : `${n} pages have all these words`) : 'No page has all of these words'}. ${n ? 'After it, the' : 'The'} closest pages:` : n > 30 ? `The first 30 of ${n} results` : n === 1 ? '1 result' : n ? `${n} results` : texts ? 'Nothing found. Try another word.' : lost ? 'No title has these words.' : 'Searching …'); if (lost) retry(' Only titles and terms were searched: the text of the pages could not be loaded.');
    for (const { r: [t, u, kind, where, cls, says], text } of l.slice(0, 30)) { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), more = kind === 'Definition' ? says : texts && window.OATEXT[text] ? piece(text, used, t) : ''; a.href = /^https?:/.test(u) ? u : root + u; a.className = cls; b.textContent = t; s.textContent = where ? `${kind} · ${where}` : kind; a.append(b, s); if (more) { const p = document.createElement('small'); p.textContent = more; a.append(p); } a.onclick = () => find.close(); li.append(a); hits.append(li); }
  }
  const search = () => { menu(false); load(); find.showModal(); q.focus(); q.select(); }; $('bSearch').onclick = search; q.oninput = look;
  find.addEventListener('click', e => { if (e.target === find) find.close(); });
  find.addEventListener('keydown', e => { const l = [...hits.querySelectorAll('a')], i = l.indexOf(document.activeElement), to = e.key === 'ArrowDown' ? l[i + 1] : e.key === 'ArrowUp' ? l[i - 1] || q : null; if (to) { e.preventDefault(); to.focus(); } else if (e.key === 'Enter' && e.target === q) { e.preventDefault(); if (l[0]) l[0].click(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !map.hidden) menu(false, true); if (e.key === '/' && !noKeys() && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,select,textarea,[contenteditable],dialog')) { e.preventDefault(); search(); } });

  /* ---------- on the home page: which part of it is on the screen ---------- */
  const parts = document.querySelector('.front') ? ['learn', 'playgrounds', 'paths', 'tools', 'reference'].map($) : [];
  if (parts.length) { let wait = 0; const spy = () => { wait = 0; const end = innerHeight + scrollY > document.documentElement.scrollHeight - 4, s = end ? parts[parts.length - 1] : parts.filter(e => e.getBoundingClientRect().top < innerHeight * 0.4).pop(), id = s && s.id; bMenu.classList.toggle('on', id === 'learn'); document.querySelectorAll('.menu a').forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(spy); }, { passive: true }); spy(); }
})();

/* The offline copy, new versions and questions, on every page. */
(() => {
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage({ page: location.pathname })).catch(() => {});
  // a page that stays open asks from time to time whether the site has a newer one, and offers to reload; it never reloads by itself
  const home = new URL(document.querySelector('meta[name=root]').content, location.href), mine = document.querySelector('meta[name=build]'), name = location.pathname.slice(home.pathname.length) || 'index.html';
  if (mine && mine.content && /^https?:/.test(location.protocol)) {
    let last = 0, later = '', note = null; const MIN = 60000;
    const offer = v => {
      if (note) note.remove(); note = document.createElement('div'); note.className = 'toast fresh'; note.setAttribute('role', 'status'); document.body.append(note);
      const button = (t, f) => { const q = document.createElement('button'); q.type = 'button'; q.className = 'btn'; q.textContent = t; q.onclick = f; return q; };
      note.append(`A new version of this page is available.${document.body.classList.contains('reader') ? ' Your marks stay.' : ''}`, button('Reload', () => location.reload()), button('Later', () => { later = v; note.remove(); note = null; }));
    };
    const ask = async () => {
      if (document.hidden || document.fullscreenElement || note || Date.now() - last < 10 * MIN) return; last = Date.now();
      try { const r = await fetch(`${home.href}pages.json?t=${last}`, { cache: 'no-store' }), v = r.ok && (await r.json())[name]; if (v && v !== mine.content && v !== later && !document.fullscreenElement) offer(v); } catch (e) { /* no connection: ask again later */ }
    };
    setTimeout(ask, 4000); setInterval(ask, 15 * MIN); document.addEventListener('visibilitychange', ask); addEventListener('pageshow', e => { if (e.persisted) ask(); });
  }
  // questions and errors: the panel is loaded when it is opened, or when a reader comes back from signing in on GitHub
  const panel = document.body.dataset.panel, talk = by => { if (window.Ask) window.Ask.open(by); else { const s = document.createElement('script'); s.src = panel; s.onload = () => window.Ask.open(by); s.onerror = () => { if (by) location.href = by.href; }; document.body.append(s); } };
  if (panel) { document.addEventListener('click', e => { const a = e.target.closest('a[data-ask]'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); talk(a); } }); if (new URLSearchParams(location.search).has('giscus')) (window.Reader ? window.Reader.ready : Promise.resolve()).then(() => talk()); }
  // the page about the site: keep all of it on this device, or only what was opened
  const w = document.getElementById('bWhole'), says = document.getElementById('wholeSays');
  if (w && 'serviceWorker' in navigator) {
    let whole = false; const send = m => navigator.serviceWorker.ready.then(r => r.active.postMessage({ offline: m }));
    navigator.serviceWorker.addEventListener('message', e => { const m = e.data && e.data.offline; if (!m) return; if (m.failed) { w.disabled = false; says.textContent = 'The download stopped. Check the connection and the free space, and try again: what has arrived is kept.'; return; } if (m.of) { w.disabled = true; says.textContent = `${Math.round(100 * m.done / m.of)}%`; return; }
      whole = m.whole; w.hidden = false; w.disabled = false; w.textContent = whole ? 'Keep only what I open' : `Keep the whole site on this device (${m.size} MB)`; says.textContent = whole ? 'All pages are on this device. The PDFs of a section are added when you open it.' : ''; });
    w.onclick = () => { w.disabled = true; says.textContent = whole ? 'Removing …' : 'Starting …'; send(whole ? 'less' : 'whole'); }; send('ask');
  }
})();

/* =====================================================================
   The page of a playground: controls, figure, moving tracers, the equation
   behind a point, two cases, tutorial, questions and challenge, the values in words
   and tables, the address of a case, and tables to save. The figure itself is made by the
   playground's figure.js; its format is in figures.js.
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id), W = 1600, H = 900, { abs, min, max, hypot } = Math;
  const game = Play.list[0], { runs = [], steps = [], lesson = [], draw = [], measured = [], glide, challenge } = game.play, SVG = 'http://www.w3.org/2000/svg';
  const svg = $('pg_svg'), stage = $('pg_stage'), scroller = $('pg_fig'), tip = $('pg_tip'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), rich = Play.words;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.innerHTML = rich(text); return e; };
  const button = (text, fn, cls = '') => { const b = make('button', ('mini ' + cls).trim(), text); b.type = 'button'; b.onclick = fn; return b; };

  /* ---------- the figure ---------- */
  const ruler = document.createElement('canvas').getContext('2d'), small = matchMedia('(max-width: 699px)'); let big = 1, tight = null;
  const widthOf = (t, size) => { ruler.font = `100px "Source Sans 3", system-ui, sans-serif`; return ruler.measureText(t).width * size * big / 100; };
  // On a phone the whole figure fits the screen. Its labels are then drawn larger where there is room: each run of text (a label with its
  // subscripts) takes its place from the figure laid out with larger text, unless it would meet another label or leave the figure.
  const LARGE = 1.45, plainWidth = m => widthOf(m.text, m.size), textBox = (m, k) => { const y = m.y + 0.62 * m.size, h = 0.4 * k * m.size; return [m.x, y - h, m.x + k * plainWidth(m), y + h]; };
  const meet = (a, b) => min(a[2], b[2]) - max(a[0], b[0]) > -3 && min(a[3], b[3]) - max(a[1], b[1]) > 1;
  function enlarge(marks, v, held) {
    if (!tight) return marks;
    let other; big = LARGE; try { other = Play.build(game.id, v, widthOf, held).marks.filter(m => m.text != null); } catch (e) { other = []; } big = 1;
    const own = marks.filter(m => m.text != null); if (other.length !== own.length || own.some((m, i) => m.text !== other[i].text)) return marks;
    const runs = []; own.forEach((m, i) => { const p = own[i - 1], next = p && abs(m.y - p.y) < p.size && abs(m.x - p.x - plainWidth(p)) < 0.3 * p.size; if (next) runs[runs.length - 1].push(i); else runs.push([i]); });
    const boxes = own.map(m => textBox(m, 1)), view = svg.viewBox.baseVal;
    runs.forEach((run, n) => {
      const l = run.map(i => textBox(other[i], LARGE)), out = l.some(b => b[0] < view.x + 4 || b[2] > view.x + view.width - 4 || b[1] < view.y || b[3] > view.y + view.height);
      if (tight.has(n) || out || l.some(b => boxes.some((c, j) => !run.includes(j) && meet(b, c)))) { tight.add(n); return; }      // small once, small until the figure is opened again: no flicker
      run.forEach((i, j) => { boxes[i] = l[j]; own[i].k = LARGE; own[i].x = other[i].x; own[i].y = other[i].y; });
    }); return marks;
  }
  const color = c => (/^[a-z-]+$/.test(c) ? `var(--${c})` : c), r1 = x => +x.toFixed(1), points = l => l.map(q => r1(q[0]) + ',' + r1(q[1])).join(' ');
  function mark(m) {
    const c = color(m.c);
    if (m.text != null) return `<text x="${r1(m.x)}" y="${r1(m.y + (0.62 + 0.35 * (m.k || 1)) * m.size)}" style="fill:${c};font-size:${r1(m.size * (m.k || 1))}px${m.halo ? ';paint-order:stroke;stroke:var(--bg);stroke-width:7px;stroke-linejoin:round' : ''}">${esc(m.text)}</text>`;
    const dash = m.dash === 'dash' ? ` stroke-dasharray="${r1(1.6 * m.w + 8)} ${r1(2.4 * m.w + 8)}"` : m.dash ? ` stroke-dasharray="0.01 ${r1(1.6 * m.w + 7)}"` : '';
    if (m.arrow) {
      const [a, b] = m.arrow, l = hypot(b[0] - a[0], b[1] - a[1]), h = min(0.5 * l, 8 + 2.8 * m.w), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [b[0] - 0.9 * h * u[0], b[1] - 0.9 * h * u[1]], s = 0.38 * h;
      return `<polyline points="${points([a, e])}" fill="none" style="stroke:${c}" stroke-width="${m.w}" stroke-linecap="butt"${dash}/><polygon points="${points([b, [b[0] - h * u[0] - s * u[1], b[1] - h * u[1] + s * u[0]], [b[0] - h * u[0] + s * u[1], b[1] - h * u[1] - s * u[0]]])}" style="fill:${c}"/>`;
    }
    if (m.area) return `<polygon points="${points(m.pts)}" style="fill:${c}"/>`;
    return `<polyline points="${points(m.pts)}" style="fill:${m.fill ? 'color-mix(in srgb,' + c + ' 14%,var(--bg))' : 'none'};stroke:${c}" stroke-width="${m.w}" stroke-linejoin="round" stroke-linecap="round"${dash}${m.key === 'measured' && m.at ? ' data-measured=""' : ''}/>`;
  }
  const first = Object.fromEntries(game.params.map(p => [p.name, p.v]));
  const now = { v: { ...first }, held: [], flow: null, tip: null, handles: [], fields: [], facts: [], warn: [], goals: [], bad: false };     // what is on the page
  let run = null, next = null, mode = 'explore', dragged = null, given = null, sheet = null;      // given = the values that a challenge does not let change

  const reach = () => max(11, 13 * W / (svg.getBoundingClientRect().width || W));      // a handle is taken within 13 CSS px of its middle
  function show(v, asIs) {             // draws the figure for the values v; false when they cannot be used
    if (given) v = { ...v, ...given }; if (game.play.carry && !asIs) v = game.play.carry(v, now.v);
    const held = now.held; let marks, note; $('pg_bad').hidden = true;
    try {
      const b = Play.build(game.id, v, widthOf, held); marks = enlarge(b.marks, v, held); note = b.note;
      Object.assign(now, { v: b.v, held: b.held, flow: b.flow || null, tip: b.tip || null, handles: b.handles || [], fields: b.fields, data: b.data, facts: b.facts, warn: b.warn, goals: b.goals, model: b.model, parts: b.parts, test: b.test, bad: false });
    } catch (e) {
      if (!e.theory) { $('pg_bad').innerHTML = rich(e.message + ' The figure is unchanged.'); $('pg_bad').hidden = false; return false; }
      marks = Play.refuse(game.id, v, e.message, widthOf); note = e.message; Object.assign(now, { v, flow: null, tip: null, data: [], facts: [], warn: [], goals: now.goals.map(q => ({ ...q, is: 'no result here', ok: false })), bad: true });      // the handles stay, to go back
    }
    svg.innerHTML = marks.map(mark).join('') + now.handles.map(h => `<circle class="reach" data-name="${h.name}" cx="${r1(h.x)}" cy="${r1(h.y)}" r="${r1(reach())}"/>`).join('') + now.handles.map(h => `<circle class="grip${dragged === h.name ? ' on' : ''}" data-name="${h.name}" cx="${r1(h.x)}" cy="${r1(h.y)}" r="11"/>`).join('');
    $('pg_note').innerHTML = rich(note); $('pg_note').classList.toggle('playbad', now.bad); now.note = note; tell(); sync(); goals(); fitting(); settle(); if (tipAt) explain(tipAt); showBar(); stir(); return true;
  }
  const plain = v => { const o = { ...v }; delete o.ref; delete o.tag; delete o.test; return o; };
  function set(name, x) {             // one value, or an object of several
     stop(); if (!next) requestAnimationFrame(() => { const v = next; next = null; if (v) show(v); }); next = { ...(next || now.v), ...(typeof name === 'object' ? name : { [name]: x }) }; }
  function jump(v) { next = null; show(v, true); }      // to values that are right as they are

  const fit = () => { const on = scroller.classList.contains('large'); tight = small.matches && !on ? new Set() : null; $('pg_large').setAttribute('aria-pressed', on); $('pg_large').textContent = on ? 'Fit the screen' : 'Larger figure'; };
  $('pg_large').onclick = () => { noTip(); scroller.classList.toggle('large'); fit(); show(now.v, true); }; small.addEventListener('change', () => { fit(); show(now.v, true); });

  /* ---------- the values in words: warnings, tables and what a screen reader hears ---------- */
  let shownWarn = '', heard = '', rest = 0, moved = false; const cells = { is: [...document.querySelectorAll('[data-is]')], out: $('pg_out') }, put = (e, t) => { if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = rich(t); } };
  const written = (p, x) => (typeof x === 'boolean' ? (x ? 'yes' : 'no') : typeof x === 'number' ? String(+x.toFixed(3)).replace('-', '−') : x);
  $('pg_text').classList.add('live'); document.querySelectorAll('#pg_text .now[hidden]').forEach(e => { e.hidden = false; });
  function tell() {
    const w = now.warn.join('\n'); if (w !== shownWarn) { shownWarn = w; $('pg_warn').replaceChildren(...now.warn.map(t => make('p', '', t))); $('pg_warn').hidden = !w || !!sheet; }
    cells.is.forEach(e => put(e, written(null, now.v[e.dataset.is]))); if (now.model) put($('pg_model'), now.model);
    // The names of the results can depend on the state. Each present value goes to the row with its name (the second of two equal names to the second
    // row); a result that the first values do not have gets a row of its own, below
    const seen = {}, key = t => { const k = t.trim(); seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; }, left = new Map(now.facts.map(q => [key(q[0]), q])); Object.keys(seen).forEach(k => delete seen[k]);
    [...cells.out.rows].filter(r => !r.dataset.more).forEach(r => { const k = key(r.dataset.name), q = left.get(k); put(r.cells[2], q ? q[1] : '–'); left.delete(k); });
    const more = [...cells.out.rows].filter(r => r.dataset.more), extra = [...left.values()];
    extra.forEach(([name, value], i) => { const r = more[i] || cells.out.appendChild(make('tr')); if (!more[i]) { r.dataset.more = '1'; const h = make('th'); h.scope = 'row'; r.append(h, make('td', '', '–'), make('td', 'now')); } put(r.cells[0], name.trim()); put(r.cells[2], value); });
    more.slice(extra.length).forEach(r => r.remove());
  }
  // After a pause, never while a value moves: the address of the case, and the result for a screen reader
  function settle() { clearTimeout(rest); rest = setTimeout(() => { if (run || dragged) { settle(); return; } if (sheet) { keep(); return; } const t = [now.note, ...now.warn, ...(given ? [reached() ? 'All goals are reached.' : `${now.goals.filter(q => q.ok).length} of ${now.goals.length} goals are reached.`] : [])].join(' '); if (moved && t !== heard) $('pg_said').innerHTML = rich(t); heard = t; moved = true; keep(); solved(); }, 700); }

  /* ---------- the address of a case: the values that differ from the first ones ---------- */
  const caseOf = v => { const q = new URLSearchParams(); game.params.forEach(p => { const x = v[p.name]; if (x !== first[p.name]) q.set(p.name, typeof x === 'boolean' ? +x : typeof x === 'number' ? +x.toPrecision(10) : x); }); return String(q); };
  const task = () => (sheet ? 'draw' : given ? 'challenge' : now.v.test && !now.test.off.length ? (now.v.test > 1 ? 'measured-' + now.v.test : 'measured') : ''), MEASURE = /^measured(?:-(\d))?$/;
  const address = () => { const c = given ? caseOf(now.v) : task() || caseOf(now.v); return location.href.split('#')[0] + (c ? '#' + c : ''); };
  function keep() { const c = task() || caseOf(now.v), h = location.hash.slice(1); if (h !== c && (c || h.includes('=') || h === 'challenge' || h === 'draw' || MEASURE.test(h))) try { history.replaceState(history.state, '', c ? '#' + c : location.pathname + location.search); } catch (e) { /* the case is then not in the address; the button still gives it */ } }
  function fromAddress() {           // the values in the address, each through the check of its range; null when it holds no case
    const h = location.hash.slice(1); if (!h.includes('=')) return null; const v = { ...first }, no = [];
    for (const [k, x] of new URLSearchParams(h)) { const p = game.params.find(q => q.name === k); if (!p) { no.push(`“${k.slice(0, 20)}” is not a value of this playground.`); continue; } const q = Play.value(p, x); if (q.x !== undefined) v[k] = q.x; if (q.say) no.push(p.hidden ? 'A place in the link is outside its range.' : q.say); }
    return { v, say: no.length ? `The link does not fit this playground everywhere. ${no.join(' ')}` : '' };
  }
  function open() { const c = fromAddress(); if (!c) return false; stop(); if (given || sheet || away) pick('explore'); now.held = []; jump(c.v); $('pg_link').textContent = c.say; return true; }
  const called = () => (challenge && location.hash === '#challenge' ? 'challenge' : draw.length && location.hash === '#draw' ? 'draw' : measured.length && MEASURE.test(location.hash.slice(1)) ? 'measured' : '');      // the task that the address names
  const testCalled = () => max(0, min(measured.length, +(MEASURE.exec(location.hash.slice(1)) || [])[1] || 1) - 1);
  addEventListener('hashchange', () => { if (called()) { if (mode !== called() || (mode === 'measured' && now.v.test !== testCalled() + 1)) pick(called()); } else if (location.hash.slice(1) !== caseOf(now.v)) open(); });
  // A link below the figure to its measured points: the address may already be this one, and the figure has to come into view
  if (measured.length) document.querySelectorAll('a[href]').forEach(a => { if (a.pathname === location.pathname && MEASURE.test(a.hash.slice(1))) a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); pick('measured'); $('pg_modes').scrollIntoView({ block: 'start' }); document.querySelector('#pg_modes [data-mode="measured"]').focus({ preventScroll: true }); }); });
  $('pg_copy').onclick = async () => {
    const a = address(), done = $('pg_link'); let ok = false; done.textContent = '';
    try { await navigator.clipboard.writeText(a); ok = true; } catch (e) { const t = make('textarea', 'sr'); t.value = a; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { /* shown below */ } t.remove(); $('pg_copy').focus(); }
    done.textContent = ok ? (sheet ? 'Copied. The link opens this drawing task.' : task().startsWith('measured') ? 'Copied. The link opens this comparison.' : `Copied. The link opens the playground with ${caseOf(now.v) ? 'these values' : 'the first values'}.`) : `Copy this address: ${a}`;
  };

  /* ---------- the numbers as files: the settings and results, and the tables of the figure ---------- */
  function files() {                   // one button for each table; they stay while values change
    const box = $('pg_save'), l = now.data || [], key = l.map(d => d.name).join(); if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(make('span', 'note', 'Save as CSV'), ...l.map(d => button(d.label, () => save(d.name)))); } box.hidden = !l.length;
  }
  function save(name) {
    const d = now.data.find(q => q.name === name), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Play.csv(d, address())], { type: 'text/csv;charset=utf-8' })); a.download = d.file + '.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $('pg_link').textContent = `Saved as ${d.file}.csv. The first lines name the case and the model.${now.v.ref ? (name === 'results' ? ' It holds both cases.' : ` It holds case ${now.v.tag}, the one you change.`) : ''}`;
  }

  /* ---------- controls ---------- */
  const syncs = [];
  /* Parts that the reader adds, such as sources and vortices: f.parts of the figure. Buttons above the figure add one (a click, or dragged to its place), a
     list among the controls names those that are there, and a small bar beside the chosen one changes its strength or deletes it. */
  let barOpen = false, showBar = () => {};
  function partsBox() {
    const strip = $('pg_add'), items = make('div', 'ctl partlist'), bar = make('div', 'partbar'), ghost = make('div', 'partghost'), chosen = () => now.parts.items.find(q => q.on), go = v => { stop(); next = null; show(v); };
    strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Add to the figure'); strip.append(make('span', 'note', now.parts.title));
    const adds = now.parts.add.map((a, i) => {
      const b = button('+ ' + a.name), add = at => { const to = now.parts.add[i].to(at); if (!to) return false; noTip(); go({ ...now.v, ...to }); return true; }; let from = null, held = '', skip = false; strip.append(b);
      b.onclick = () => { if (skip) { skip = false; return; } if (add()) { barOpen = true; showBar(); } };
      // dragged from the button: a label follows the pointer, and over the figure the new part itself
      b.addEventListener('pointerdown', e => { if (e.button || b.disabled) return; from = [e.clientX, e.clientY]; held = ''; skip = false; b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointermove', e => {
        if (!from || (!skip && hypot(e.clientX - from[0], e.clientY - from[1]) < 8)) return; skip = true; const [x, y] = place(e), over = x >= 0 && x <= W && y >= 0 && y <= H;
        if (!held && over && now.parts.over(x, y) && add([x, y])) { held = (now.handles.find(h => h.on) || {}).name; dragged = held; barOpen = false; showBar(); }
        const h = held && now.handles.find(q => q.name === held); if (h) set(h.to(x, y)); ghost.hidden = !!held; ghost.textContent = a.name; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
      });
      const end = () => { if (!from) return; from = null; ghost.hidden = true; if (held) { dragged = null; svg.querySelectorAll('.grip.on').forEach(c => c.classList.remove('on')); barOpen = true; showBar(); } setTimeout(() => { skip = false; }); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); return b;
    });
    ghost.hidden = true; document.body.append(ghost); bar.hidden = true; bar.setAttribute('role', 'group'); stage.append(bar);
    const name = make('b'), less = button('−', () => step(-1)), more = button('+', () => step(1)), slide = make('input'), value = make('span', 'num'), drop = button('Delete', () => remove());
    Object.assign(slide, { type: 'range' }); slide.oninput = () => { const q = chosen(); if (q) set(q.set(+slide.value)); }; slide.setAttribute('aria-label', 'Strength'); less.setAttribute('aria-label', 'Weaker'); more.setAttribute('aria-label', 'Stronger'); bar.append(name, less, slide, more, value, drop);
    const step = d => { const q = chosen(); if (q) go({ ...now.v, ...q.set(min(q.hi, max(q.lo, +(q.value + d * q.step).toFixed(6)))) }); };
    const remove = (q = chosen()) => { if (!q) return; barOpen = false; go({ ...now.v, ...q.remove }); stage.focus({ preventScroll: true }); };
    showBar = () => {
      const q = now.parts && chosen(); if (!barOpen || dragged || run || !q || now.bad) { bar.hidden = true; return; }
      put(name, q.name); put(value, q.says); Object.assign(slide, { min: q.lo, max: q.hi, step: q.step, value: q.value }); slide.setAttribute('aria-label', `Strength of the ${q.name.toLowerCase()}`); less.disabled = q.value <= q.lo; more.disabled = q.value >= q.hi; bar.hidden = false;
      const k = stage.clientWidth / W, w = bar.offsetWidth, h = bar.offsetHeight, x = q.at[0] * k, y = q.at[1] * k, left = scroller.scrollLeft; bar.style.left = max(left + 2, min(left + scroller.clientWidth - w - 2, x - w / 2)) + 'px'; bar.style.top = (y + 22 + h < stage.clientHeight - 30 * k ? y + 22 : y - h - 44 * k - 8) + 'px';
    };
    stage.addEventListener('keydown', e => { if (e.key === 'Escape') { barOpen = false; showBar(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && barOpen && e.target !== slide) { e.preventDefault(); remove(); } });
    addEventListener('resize', () => showBar());
    let key = ''; syncs.push(() => {
      const l = now.parts ? now.parts.items : []; adds.forEach(b => { b.disabled = !now.parts || now.parts.full; b.title = b.disabled ? now.parts.fullSays : ''; });
      const k = l.map(q => [q.name, q.says, q.where, q.on].join()).join('|') || '-'; if (k === key) return; key = k; const i = [...items.querySelectorAll('button')].indexOf(document.activeElement);
      items.replaceChildren(make('span', 'head', now.parts.list), ...(l.length ? l.map(q => { const row = make('div', 'part'), b = button(`${q.name} ${q.says}`, () => { barOpen = true; noTip(); go({ ...now.v, ...q.pick }); }), x = button('×', () => remove(q)); b.append(make('span', 'note', q.where)); b.setAttribute('aria-pressed', !!q.on); x.setAttribute('aria-label', `Delete the ${q.name.toLowerCase()} at ${q.where}`); row.append(b, x); return row; }) : [make('p', 'note', now.parts.none)])); if (i >= 0) { const b = items.querySelectorAll('button'); if (b.length) b[min(i, b.length - 1)].focus({ preventScroll: true }); }
    });
    return items;
  }
  // A field for a number. It is read on Enter or when it is left, so that 25 is not taken for 2, and it says what it had to change.
  function field(t, box, p, get, use) {
    const said = make('p', 'note playbad'); said.id = t.id + '_say'; said.setAttribute('role', 'status'); box.append(said); t.setAttribute('aria-describedby', said.id); let typing = false;
    const tellIt = m => { said.innerHTML = m ? rich(m) : ''; t.toggleAttribute('aria-invalid', false); }, step = p.step || 1, write = x => { t.value = +(+x).toFixed(3); };
    const read = () => { if (!typing) return; typing = false; if (!t.value.trim() && !(t.validity && t.validity.badInput)) { tellIt(''); write(get()); return; } const q = Play.value(p, t.value), r = q.x === undefined ? null : use(q.x); tellIt(q.say || (r && r.say)); write(q.x === undefined || (r && r.say) ? get() : q.x); };
    t.oninput = () => { typing = true; }; t.onchange = read; t.onblur = read;
    t.onkeydown = e => { if (e.key === 'Enter') { typing = true; read(); } const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); read(); const x = min(p.hi, max(p.lo, +(+t.value + d * step).toFixed(6))); tellIt(''); if (x !== +t.value) { const r = use(x); if (r && r.say) tellIt(r.say); else write(x); } } };
    return { sync() { if (!typing) write(get()); }, clear: () => tellIt('') };
  }
  function sync() { syncs.forEach(f => f()); files(); const ref = now.v.ref; $('pg_compare').setAttribute('aria-pressed', !!ref); $('pg_compare').textContent = ref ? 'Stop comparing' : 'Compare two cases'; $('pg_swap').hidden = !ref; if (ref) $('pg_swap').textContent = `Change case ${now.v.tag === 'A' ? 'B' : 'A'}`; }
  if (game.play.parts) now.parts = Play.build(game.id, now.v, widthOf, []).parts;
  game.params.filter(p => !p.hidden).forEach(p => {
    if (p.name === game.play.parts) $('pg_controls').append(partsBox());
    const id = 'pg_' + p.name, box = make('div', 'ctl'), label = make('label'); label.append(make('span', '', p.label)); label.htmlFor = id;
    if (p.lo != null) {
      const [a, b, st] = p.slide || [p.lo, p.hi, p.step], row = make('div', 'row'), r = make('input'), t = make('input');
      Object.assign(r, { type: 'range', min: a, max: b, step: st }); r.setAttribute('aria-label', p.label + ', slider'); Object.assign(t, { type: 'number', id, min: p.lo, max: p.hi, step: 'any' });
      box.append(label, row); const f = field(t, box, p, () => now.v[p.name], x => { if (x !== now.v[p.name]) set(p.name, x); }); r.oninput = () => { f.clear(); set(p.name, +r.value); };
      row.append(r, t); syncs.push(() => { r.value = now.v[p.name]; f.sync(); });
    } else if (p.of) {
      const s = make('select'); s.id = id; p.of.forEach(o => { const e = document.createElement('option'); e.textContent = e.value = o; s.append(e); }); s.onchange = () => set(p.name, p.of[s.selectedIndex]);
      box.append(label, s); syncs.push(() => { s.value = now.v[p.name]; });
    } else if (p.text) {
      const t = make('input'); Object.assign(t, { type: 'text', id, inputMode: 'numeric', maxLength: 5, autocomplete: 'off' }); t.oninput = () => { if (/^\d{4,5}$/.test(t.value.trim())) set(p.name, t.value.trim()); }; t.onchange = () => set(p.name, t.value.trim());
      box.append(label, t); syncs.push(() => { if (document.activeElement !== t) t.value = now.v[p.name]; });
    } else {
      const c = make('input'); c.type = 'checkbox'; c.id = id; box.className = 'check'; c.onchange = () => set(p.name, c.checked); box.append(c, label); syncs.push(() => { c.checked = !!now.v[p.name]; });
    }
    if (p.name === game.play.parts) syncs.push(() => { const q = now.parts && now.parts.items.find(q => q.on); box.hidden = !q; if (q) put(label.firstChild, q.label); });
    $('pg_controls').append(box); if (p.name === game.play.fields) $('pg_controls').append(make('div', 'fields'));
  });
  // number fields for what is dragged and has no control of its own: f.fields of the figure
  const extra = document.querySelector('.playctl .fields'); let shown = '', fields = [];
  if (extra) syncs.push(() => {
    const key = now.fields.map(q => [q.name, q.label, q.lo, q.hi]).join('|');
    if (key !== shown) {
      const had = document.activeElement && extra.contains(document.activeElement) ? document.activeElement.id : ''; shown = key; extra.replaceChildren();
      fields = now.fields.map((q, i) => { const box = make('div', 'ctl'), t = make('input'), label = make('label', '', q.label), mine = () => now.fields[i] || q; t.id = label.htmlFor = 'pg_' + q.name; Object.assign(t, { type: 'number', min: q.lo, max: q.hi, step: 'any' }); box.append(label, t); extra.append(box); return field(t, box, q, () => mine().value, x => { const o = mine().set(x); if (o.say) return o; set(o); }); }); if (had && $(had)) $(had).focus();
    }
    fields.forEach(f => f.sync());
  });
  $('pg_reset').onclick = () => { if (given) { attempt(); return; } if (sheet) { sheet.again(); return; } if (away) { compare(trial); return; } stop(); now.held = []; document.querySelectorAll('.playctl .playbad').forEach(e => { e.textContent = ''; }); jump({ ...first }); $('pg_link').textContent = ''; };

  /* ---------- runs: through [{ set, s }], to the values set in s seconds ---------- */
  function play(path, label) {
    stop(); next = null; const me = run = { label }; let i = 0, from = now.v, t0 = performance.now(); runButtons();
    const step = t => {
      if (run !== me) return; const { set: to, s } = path[i], k = s ? min(1, max(0, t - t0) / 1000 / s) : 1, v = { ...now.v };      // from the present values: what carry() has changed stays changed, or every second frame would show the old case
      for (const n in to) v[n] = k === 1 ? to[n] : typeof to[n] === 'number' ? from[n] + (to[n] - from[n]) * k : from[n];
      show(v, path[i].asIs); if (k === 1) { from = now.v; t0 = t; if (++i === path.length) { stop(); return; } } requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function stop() { if (run) { run = null; runButtons(); } }
  function runButtons() { [...$('pg_runs').children].forEach(b => { const on = !!run && run.label === b.dataset.name; b.textContent = on ? 'Stop' : b.dataset.name; b.setAttribute('aria-pressed', on); }); }
  runs.forEach(r => { const b = button(r.name, () => { if (run && run.label === r.name) stop(); else play(r.path(now.v), r.name); }); b.dataset.name = r.name; $('pg_runs').append(b); });

  /* ---------- two cases: the one shown is changed by the controls, the other stays behind it in gray ---------- */
  $('pg_compare').onclick = () => { stop(); const v = now.v; jump(v.ref ? plain(v) : { ...v, ref: v, tag: 'B' }); if (mode === 'explore') explore(v.ref ? '' : 'Case A is kept in gray. The controls now change case B.'); };
  $('pg_swap').onclick = () => { stop(); const v = now.v; jump({ ...v.ref, ref: plain(v), tag: v.tag === 'A' ? 'B' : 'A', ...(v.test ? { test: v.test } : {}) }); };
  // To the values of a question or a step of the tutorial. from = where it begins; vs = keep that beside the result, as case A.
  function toCase(q, begun) {
    let v = plain(now.v); if (q.from && !begun) v = { ...v, ...q.from };
    jump(q.vs ? { ...v, ref: v, tag: 'B' } : v); if (game.play.path) { play([...game.play.path(v, q.set).map(p => ({ ...p, asIs: true })), { set: q.set, s: 0, asIs: true }], ''); return; }
    const n = Object.fromEntries(Object.entries(q.set).filter(([k, x]) => typeof x === 'number' && x !== v[k] && (!glide || glide.includes(k))));
    play([...(Object.keys(n).length ? [{ set: n, s: 1.2 }] : []), { set: q.set, s: 0, asIs: !!glide }], '');
  }

  /* ---------- explore, tutorial, questions, challenge ---------- */
  const say = (text, acts) => { const l = [make('p', '', text)]; if (acts) { const a = make('div', 'acts'); a.append(...acts); l.push(a); } $('pg_say').replaceChildren(...l); };
  // The box above the figure is as high as its longest text from the beginning, so that the figure does not move at each step. l = [paragraphs, buttons] of each state
  function room(l) {
    const box = $('pg_say'); box.style.minHeight = ''; if (!l || !l.length) return; const t = box.cloneNode(false); t.removeAttribute('id'); t.removeAttribute('aria-live'); t.setAttribute('aria-hidden', 'true'); t.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${box.offsetWidth}px`; box.parentNode.append(t);
    const h = l.map(([texts, names]) => { const a = make('div', 'acts'); a.append(...names.map(n => button(n))); t.replaceChildren(...texts.map(q => make('p', '', q)), a); return t.offsetHeight; }); t.remove(); box.style.minHeight = max(...h) + 'px';
  }
  function explore(text) { say(text || `${game.play.about} ${Play.ANY}`); }
  function tutorial(i, focus) {
    room(lesson.map(q => [[q.say], ['Back', 'Finish']])); const q = lesson[i], back = button('Back', () => tutorial(i - 1, true)), go = i < lesson.length - 1 ? button('Next', () => tutorial(i + 1, true), 'go') : button('Finish', () => pick('explore'), 'go'); back.disabled = !i;
    say(q.say, [back, make('span', 'note num', `${i + 1} of ${lesson.length}`), go]); toCase(q); if (focus) go.focus({ preventScroll: true });
  }
  /* The order in which the choices are shown. As written, the right one is too often the second. Two choices, or three that run from less to more, are
     turned around for every other question; others change places with a neighbor. The order of a question is always the same. */
  const RUNS = /\d|\b(less|more|same|stays?|unchanged|smaller|larger|rises?|falls?|grows?|doubles|halves|up|down|upstream|downstream|before|after|earlier|later|left|right|never|always|slower|faster|closer|further|louder|mostly|completely|both|neither|nothing|nobody|none|wider|lower|higher|zero|most|least|near|not at all)\b/i;
  const order = Play.order = q => { let h = 7; for (const c of q.ask) h = (h * 31 + c.charCodeAt(0)) >>> 0; const l = q.pick.map((_, k) => k), odd = (h >>> 5) % 2; if (l.length === 2 || q.pick.filter(t => RUNS.test(t)).length > 1) return odd ? l.reverse() : l; if (q.right === 1 && l.length === 3) return odd ? [1, 0, 2] : [0, 2, 1]; return l; };
  function question(i, focus) {
    const q = steps[i], jumps = steps.map((s, j) => String(j + 1)); stop(); room(small.matches ? null : steps.flatMap(q => [[[q.ask], [...q.pick, 'Show the answer', 'Question', ...jumps]], [[q.ask, 'Not this one. ' + q.then], [...q.pick, 'Next question', 'Question', ...jumps]]])); jump({ ...plain(now.v), ...q.from });
    const others = steps.map((s, j) => { const b = button(String(j + 1), () => question(j, 'nav')); b.setAttribute('aria-label', `Question ${j + 1}: ${s.name}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; });
    const answer = k => {
      picks.forEach((b, j) => { b.disabled = true; if (j === q.right) b.classList.add('yes'); else if (j === k) b.classList.add('no'); }); see.remove();
      $('pg_say').append(...(k == null || k === q.right ? [] : [make('p', 'wrong', 'Not this one. ' + q.wrong[k])]), make('p', '', (k === q.right ? 'Right. ' : '') + q.then)); toCase(q, true);
      if (i < steps.length - 1) { const n = button('Next question', () => question(i + 1, 'pick'), 'go'); shown[shown.length - 1].after(n); n.focus({ preventScroll: true }); } else others[0].focus({ preventScroll: true });
    };
    const picks = q.pick.map((p, k) => button(p, () => answer(k))), shown = order(q).map(k => picks[k]), see = button('Show the answer', () => answer());
    const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Question'), ...others); say(q.ask, [...shown, see, nav]); if (focus) (focus === 'nav' ? others[i] : shown[0]).focus({ preventScroll: true });
  }
  /* A challenge: goals to reach with some of the values given. The marks in the list follow the figure; the explanation comes when all goals are met and
     the values rest, or with the solution. It stays then, so that the reader can go on and look for another way. */
  const reached = () => now.goals.length > 0 && now.goals.every(q => q.ok); let list = null, end = null;
  function goals() { if (list) list.replaceChildren(...now.goals.map(q => { const l = make('li', q.ok ? 'met' : ''); l.append(make('span', 'mark', q.ok ? '✓' : '○'), make('span', '', q.say), make('span', 'is', q.is)); l.firstChild.setAttribute('aria-label', q.ok ? 'reached' : 'not reached'); l.firstChild.setAttribute('role', 'img'); return l; })); }
  function solved() { if (given && end && !end.done && reached()) { end.done = true; const p = make('p', '', ' ' + challenge.then); p.prepend(make('b', '', end.shown ? 'One solution.' : 'All goals are reached.')); end.replaceChildren(p); } }
  function attempt() {
    stop(); given = null; moved = true; now.held = []; const start = { ...first, ...challenge.from }; given = Object.fromEntries(challenge.given.map(k => [k, start[k]])); list = make('ul', 'goals'); list.setAttribute('aria-live', 'off'); end = make('div', 'end');
    const help = button('Show a hint', () => { help.disabled = true; end.before(make('p', 'note', challenge.hint)); }), see = button('Show a solution', () => { end.shown = true; play(challenge.solution.map(set => ({ set, s: 1.5 })), ''); });
    say(challenge.ask, [help, see, button('Start again', attempt)]); $('pg_say').firstChild.after(list); $('pg_say').append(end); jump(start); lock();
  }
  function lock() { game.params.filter(p => !p.hidden).forEach(p => { const on = !!sheet || (!!given && p.name in given), box = $('pg_' + p.name).closest('.ctl,.check'); box.classList.toggle('given', on); box.querySelectorAll('input,select').forEach(e => { e.disabled = on; }); }); }
  /* A curve to draw before it is shown (draw.js). The axes take the place of the figure, and the values are fixed. The words come below the axes, so that these stay
     where they are when the curve appears. Each line of the list is true for the computed curve; its mark says whether it is true for the drawing. */
  const desk = make('div', 'desk'), told = make('div', 'told'), sheetBox = make('div'); if (draw.length) { desk.hidden = true; desk.append(sheetBox, told); told.setAttribute('aria-live', 'polite'); scroller.after(desk); }
  function drawing(i, focus) {
    const q = draw[i], still = matchMedia('(prefers-reduced-motion: reduce)').matches; stop(); now.held = []; jump({ ...first, ...q.set }); fixed(true); told.replaceChildren();
    const see = button('Show the curve', () => reveal(true), 'go'), again = button('Start again', () => sheet.again()), skip = button('Show it without a drawing', () => reveal(false)), hint = make('span', 'note'), acts = [see, again, skip, hint];
    if (draw.length > 1) { const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Drawing'), ...draw.map((s, j) => { const b = button(String(j + 1), () => drawing(j, true)); b.setAttribute('aria-label', `Drawing ${j + 1}: ${s.name}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; })); acts.push(nav); }
    const ready = () => { const k = sheet ? sheet.share() : 0; see.disabled = k < 0.8; again.disabled = !k; hint.textContent = !k ? 'Draw in the axes below.' : k < 0.8 ? 'Draw over the whole width.'.replace('width', q.up ? 'height' : 'width') : ''; };
    sheet = null; const s = Play.sheet(sheetBox, { ...q, values: now.v }, small.matches, () => { if (sheet) ready(); }); sheet = s; s.again = () => { s.clear(); told.replaceChildren(); skip.hidden = false; ready(); s.svg.focus({ preventScroll: true }); };
    function reveal(mine) {
      const g = mine && s.facts(); s.show(still); see.disabled = true; skip.hidden = true; again.disabled = false; hint.textContent = ''; const l = make('ul', 'goals');
      if (g) l.append(...q.look.map(k => { const on = k.ok(g, s.truth), e = make('li', on ? 'met' : ''), m = make('span', 'mark', on ? '✓' : '–'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', on ? 'as in your drawing' : 'not in your drawing'); e.append(m, make('span', '', k.say)); return e; }));
      const open = button('See it in the figure', () => pick('explore')), a = make('div', 'acts'); a.append(open, ...(i < draw.length - 1 ? [button('Next drawing', () => drawing(i + 1, true), 'go')] : []));
      told.replaceChildren(...(g ? [make('b', '', 'The computed curve. ✓ marks what your drawing has as well.'), l] : []), make('p', '', typeof q.then === 'function' ? q.then(s.truth, now.v) : q.then), a); open.focus({ preventScroll: true }); if (told.getBoundingClientRect().bottom > innerHeight) told.scrollIntoView({ block: 'end', behavior: still ? 'auto' : 'smooth' });
    }
    say(q.ask, acts); ready(); sheet.reveal = reveal; if (focus) s.svg.focus({ preventScroll: true }); keep();
  }
  // While the reader draws, the figure and what is said about it are away, and the values cannot be changed
  function fixed(on) { sheet = on ? sheet || {} : null; desk.hidden = !on; scroller.hidden = $('pg_note').hidden = on; $('pg_warn').hidden = on || !now.warn.length; document.querySelectorAll('.playrun').forEach(b => { b.hidden = on; }); lock(); }
  /* Published measurements over the computed curve. The points belong to the values of the test. When the reader leaves these, the points go, and a line says
     which values they need; the other values are free, to look for what brings the curve closer. */
  let away = null, trial = 0, results = null;
  function compare(i, focus) {
    const q = measured[i], d = q.data, back = () => { stop(); now.held = []; jump({ ...first, ...q.set, test: i + 1 }); }; trial = i; stop(); back(); results = results || measured.map((s, j) => Play.build(game.id, { ...first, ...s.set, test: j + 1 }, widthOf, []).test.then());
    const a = make('a', '', 'Source'), from = make('p', 'note source', `○ ${d.who}. ${d.what}. ${d.read} `), said = make('p', 'found', results[i]); a.href = d.link; a.rel = 'noopener'; from.append(a);
    const names = measured.map((s, j) => String(j + 1)), all = measured.map((s, j) => [[s.ask, results[j], `${s.data.who}. ${s.data.what}. ${s.data.read} Source`], ['What it shows', ...(names.length > 1 ? ['Test', ...names] : [])]]); room(small.matches ? null : all);
    const see = button('What it shows', () => { see.remove(); said.tabIndex = -1; from.before(said); said.focus({ preventScroll: true }); }, 'go'), acts = [see];
    if (measured.length > 1) { const nav = make('span', 'nav'); nav.append(make('span', 'note', 'Test'), ...measured.map((s, j) => { const b = button(String(j + 1), () => compare(j, true)); b.setAttribute('aria-label', `Test ${j + 1}: ${s.data.what}`); if (j === i) b.setAttribute('aria-current', 'true'); return b; })); acts.push(nav); }
    away = make('p', 'playbad'); away.hidden = true; const words = make('span'); away.append(words, ' ', button('Back to the test', () => { back(); stage.focus({ preventScroll: true }); })); away.words = words;
    say(q.ask, acts); $('pg_say').append(from, away); fitting(); if (focus) see.focus({ preventScroll: true });
  }
  function fitting() { if (!away) return; const off = now.bad ? null : now.test ? now.test.off : ['the case']; away.hidden = !!off && !off.length; if (!away.hidden) put(away.words, off ? `The circles are hidden: they belong to another value of ${off.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : 'The circles are hidden: there is no result for these values.'); }
  const extraMode = (name, text) => { const b = make('button', '', text); b.type = 'button'; b.dataset.mode = name; b.setAttribute('aria-pressed', 'false'); $('pg_modes').append(b); };
  if (measured.length) extraMode('measured', 'Measured points'); if (draw.length) extraMode('draw', 'Draw a guess'); if (challenge) extraMode('challenge', 'Challenge'); $('pg_modes').parentNode.classList.toggle('many', $('pg_modes').children.length > 5);
  function pick(m) {
    stop(); mode = m; room(); barOpen = false; away = null; if (now.v.test && m !== 'measured') { const v = { ...now.v }; delete v.test; jump(v); } if (given) { given = list = end = null; lock(); } if (sheet) { fixed(false); show(now.v, true); } document.querySelectorAll('#pg_modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); noTip();
    if (m === 'explore') { if (now.v.ref) jump(plain(now.v)); explore(); } else if (m === 'tutorial') tutorial(0); else if (m === 'challenge') attempt(); else if (m === 'draw') drawing(0); else if (m === 'measured') compare(testCalled()); else question(0);
  }
  document.querySelectorAll('#pg_modes button').forEach(b => { b.onclick = () => pick(b.dataset.mode); });

  /* ---------- the equation behind a point ---------- */
  let tipAt = null, cross = null;      // the point explained, and the crosshair of the keyboard
  const place = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  function noTip() { tipAt = null; tip.hidden = true; pointer(); }
  function pointer(p) {                // a ring at the point explained, and the crosshair
    svg.querySelectorAll('.spot').forEach(e => e.remove()); const g = document.createElementNS(SVG, 'g'); g.setAttribute('class', 'spot');
    g.innerHTML = (p ? `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="9" style="fill:none;stroke:var(--accent)" stroke-width="4"/>` : '') + (cross ? `<path d="M${cross[0] - 24} ${cross[1]}h48M${cross[0]} ${cross[1] - 24}v48" style="stroke:var(--accent)" stroke-width="3"/>` : ''); svg.append(g);
  }
  function explain(p) {
    const q = now.tip && now.tip(...p); if (!q) { noTip(); return; } tipAt = p;
    const eq = make('div', 'eq'); eq.innerHTML = texToMathML(q.tex); const shut = make('button', 'shut', '×'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close the explanation'); shut.onclick = e => { e.stopPropagation(); noTip(); };
    tip.replaceChildren(make('b', '', q.title), eq, make('p', '', q.say || ''), shut); tip.hidden = false; pointer(q.at || p);
    const k = stage.clientWidth / W, [x, y] = (q.at || p).map(z => z * k), left = scroller.scrollLeft, right = left + scroller.clientWidth; tip.style.left = tip.style.top = 0; tip.style.maxWidth = min(560, scroller.clientWidth - 12) + 'px';
    const w = tip.offsetWidth, h = tip.offsetHeight, end = stage.clientHeight, up = y - h - 16, down = y + 16;
    let a = max(left + 4, min(right - w - 4, x - w / 2)), b = up >= 4 ? up : down; if (up < 4 && down + h > end - 4) { b = max(4, end - h - 4); a = x > (left + right) / 2 ? max(left + 4, x - w - 18) : min(right - w - 4, x + 18); }
    tip.style.left = a + 'px'; tip.style.top = b + 'px';
  }
  stage.addEventListener('click', e => { if (tip.contains(e.target) || e.target.dataset.name || e.target.closest('.partbar')) return; if (grabbed) { grabbed = false; return; } barOpen = false; showBar(); cross = null; explain(place(e)); });
  stage.addEventListener('keydown', e => {
    if (e.target !== stage) { if (e.key === 'Escape') { noTip(); stage.focus(); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = e.shiftKey ? 80 : 20;
    if (d) { cross = cross ? [max(0, min(W, cross[0] + d[0] * s)), max(0, min(H, cross[1] + d[1] * s))] : [W / 3, H / 4]; pointer(); e.preventDefault(); } else if (e.key === 'Enter' && cross) explain(cross); else if (e.key === 'Escape') { cross = null; noTip(); }
  });
  stage.addEventListener('blur', () => { if (cross) { cross = null; pointer(tipAt); } });

  /* ---------- points to drag ---------- */
  let grabbed = false;                 // the click after a drag or a tap on a handle belongs to the handle
  // the handle nearest to the finger, where the areas of two of them overlap
  svg.addEventListener('pointerdown', e => { if (!(e.target.dataset && e.target.dataset.name)) return; const [x, y] = place(e), far = h => hypot(h.x - x, h.y - y), n = now.handles.slice().reverse().sort((a, b) => far(a) - far(b))[0].name; dragged = n; grabbed = true; stop(); noTip(); svg.setPointerCapture(e.pointerId); e.preventDefault(); const h = now.handles.find(q => q.name === n); if (h.tap) { set(h.tap); stage.focus({ preventScroll: true }); } });
  svg.addEventListener('pointermove', e => { const h = dragged && now.handles.find(q => q.name === dragged); if (!h) return; const q = h.to(...place(e)); set(...(typeof q === 'object' ? [q] : [h.name, q])); });
  ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, () => { if (dragged) { dragged = null; svg.querySelectorAll('.grip.on').forEach(c => c.classList.remove('on')); setTimeout(() => { grabbed = false; }); if (now.parts) { barOpen = true; showBar(); } } }));
  // A finger on a handle moves it, not the page
  svg.addEventListener('touchstart', e => { if (e.target.dataset.name) e.preventDefault(); }, { passive: false });

  /* ---------- tracers that move with the flow ---------- */
  const cv = $('pg_flow'), trace = $('pg_trace'); let specks = null, seen = true; trace.checked = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('pg_tracebox').hidden = !!game.play.still; trace.onchange = () => stir(); if (window.IntersectionObserver) new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; stir(); }).observe(cv);
  function stir() { if (!specks && now.flow && trace.checked && seen) { specks = { list: [], t: 0 }; requestAnimationFrame(drift); } }
  function drift(t) {
    const c = cv.getContext('2d'), f = now.flow; if (!f || !trace.checked || !seen) { cv.width = cv.width; specks = null; return; }
    requestAnimationFrame(drift); if (document.hidden) return;
    const w = Math.round(cv.clientWidth * min(2, window.devicePixelRatio || 1)), h = Math.round(w * H / W); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const dt = min(0.05, (t - specks.t) / 1000 || 0), [x0, y0, y1] = f.inlet || [], any = Math.random, born = f.box ? () => ({ x: f.box[0] + (f.box[2] - f.box[0]) * any(), y: f.box[1] + (f.box[3] - f.box[1]) * any(), on: 0, left: 1 + 4 * any() }) : () => ({ x: x0, y: y0 + (y1 - y0) * any(), on: any() * 0.2 }); specks.t = t;
    const go = (p, h) => { const a = f.at(p.x, p.y); if (!a) return false; const b = f.at(p.x + a[0] * h / 2, p.y + a[1] * h / 2) || a; p.u = b; p.x += b[0] * h; p.y += b[1] * h; return f.box ? (p.left -= h) > 0 : p.x < f.out; };
    if (!specks.list.length) for (let i = 0; i < 170; i++) { const p = born(), k = any() * 320; for (let j = 0; j < k; j++) if (!go(p, 0.05)) Object.assign(p, born()); specks.list.push(p); }
    c.setTransform(w / W, 0, 0, w / W, 0, 0); c.clearRect(0, 0, W, H); c.strokeStyle = getComputedStyle(cv).getPropertyValue('--stream'); c.lineWidth = 3.4; c.lineCap = 'round'; c.globalAlpha = 0.65; c.beginPath();
    for (const p of specks.list) { if (p.on > 0) { p.on -= dt; continue; } if (!go(p, dt)) { Object.assign(p, born()); continue; } c.moveTo(p.x - p.u[0] * 0.045, p.y - p.u[1] * 0.045); c.lineTo(p.x, p.y); }
    c.stroke();
  }

  /* ---------- first paint, and again once the font that sets the widths is there ---------- */
  fit(); explore(); if (!open()) show(now.v); if (called()) pick(called()); addEventListener('resize', () => svg.querySelectorAll('.reach').forEach(c => c.setAttribute('r', r1(reach())))); window.PlayPage = { game, now, show, pick, question, tutorial, explain, noTip, address, drawing, get sheet() { return sheet; } };      // for the checks in tools/
  if (document.fonts && document.fonts.load) document.fonts.load('100px "Source Sans 3"', 'ABab01θρ').then(() => { if (!run) show(now.v, true); });
})();
