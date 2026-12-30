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

/* ---------- gas dynamics core (calorically perfect gas) ---------- */
const D=Math.PI/180, R=180/Math.PI;
function thetaOf(M,b,g){const s=Math.sin(b);return Math.atan(2/Math.tan(b)*(M*M*s*s-1)/(M*M*(g+Math.cos(2*b))+2));}
function betaMax(M,g){const m2=M*M;const s2=((g+1)*m2/4-1+Math.sqrt((g+1)*((g+1)*m2*m2/16+(g-1)*m2/2+1)))/(g*m2);return Math.asin(Math.min(1,Math.sqrt(s2)));}
function thetaMax(M,g){return thetaOf(M,betaMax(M,g),g);}
function betaSonic(M,g){ // beta where M2 = 1 (between mu and betaMax)
  let lo=Math.asin(1/M), hi=Math.PI/2;
  for(let i=0;i<80;i++){const m=(lo+hi)/2; const r=nsFromMn(M*Math.sin(m),g); const M2=r.Mn2/Math.sin(m-thetaOf(M,m,g)); if(M2>1) lo=m; else hi=m;}
  return (lo+hi)/2;}
function nsFromMn(Mn1,g){
  const s=Mn1*Mn1;
  const p21=1+2*g/(g+1)*(s-1);
  const r21=(g+1)*s/(2+(g-1)*s);
  const T21=p21/r21;
  const Mn2=Math.sqrt((1+(g-1)/2*s)/(g*s-(g-1)/2));
  const p0r=Math.pow(r21,g/(g-1))*Math.pow((g+1)/(2*g*s-(g-1)),1/(g-1));
  return {Mn1,Mn2,p21,r21,T21,p0r};
}
function shockFromBeta(M,b,g){const th=thetaOf(M,b,g);const n=nsFromMn(M*Math.sin(b),g);return Object.assign({type:'shock',M1:M,beta:b,theta:th,M2:n.Mn2/Math.sin(b-th)},n);}
function oblique(M,th,g,strong){
  const bm=betaMax(M,g), tm=thetaOf(M,bm,g);
  if(th>tm+1e-12) return {type:'detached',M1:M,theta:th,thmax:tm,betamax:bm};
  let lo,hi;
  if(!strong){lo=Math.asin(1/M);hi=bm;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(thetaOf(M,m,g)<th)lo=m;else hi=m;}}
  else{lo=bm;hi=Math.PI/2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(thetaOf(M,m,g)>th)lo=m;else hi=m;}}
  const r=shockFromBeta(M,(lo+hi)/2,g); r.thmax=tm; r.betamax=bm; r.theta=th; r.M2=r.Mn2/Math.sin(r.beta-th); return r;
}
/* closed-form solution of the theta-beta-M relation (Rudd & Lewis, J. Aircraft 35(4), 1998): tan(beta) is a root
   of a cubic, written with c = tan^2(mu); the three roots are n = 0, 1, 2. The physical ones lie between mu and 90 deg:
   the smaller is the weak solution, the larger the strong one. Undefined at theta = 0 (a = 0). Checked against
   oblique() in tools/check-tables.js. */
function obliqueClosed(M,th,g){
  const mu=Math.asin(1/M),c=Math.tan(mu)**2,t=Math.tan(th);
  const a=((g-1)/2+(g+1)/2*c)*t,b=((g+1)/2+(g+3)/2*c)*t,k=27*a*a*c+9*a*b-2;
  const d=Math.sqrt(4*Math.pow(1-3*a*b,3)/(k*k)-1);
  const roots=[0,1,2].map(n=>{const x=(b+9*a*c)/(2*(1-3*a*b))-d*k/(6*a*(1-3*a*b))*Math.tan(n*Math.PI/3+Math.atan(1/d)/3);
    let beta=Math.atan(x);if(beta<0)beta+=Math.PI;
    return {n,tanb:x,beta,physical:isFinite(beta)&&beta>=mu-1e-9&&beta<=Math.PI/2+1e-9};});
  const ph=roots.filter(r=>r.physical).map(r=>r.beta).sort((u,v)=>u-v);
  return {mu,c,a,b,d,roots,weak:ph.length===2?ph[0]:NaN,strong:ph.length===2?ph[1]:NaN};
}
const T0T=(M,g)=>1+(g-1)/2*M*M;
const p0p=(M,g)=>Math.pow(T0T(M,g),g/(g-1));
const Ag=g=>Math.sqrt((g+1)/(g-1));
function nu(M,g){if(M<=1)return 0;const a=Ag(g);return a*Math.atan(Math.sqrt((M*M-1)/(a*a)))-Math.atan(Math.sqrt(M*M-1));}
const numax=g=>Math.PI/2*(Ag(g)-1);
function Mofnu(v,g){if(v<=0)return 1;let lo=1,hi=2;while(nu(hi,g)<v&&hi<1e8)hi*=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(nu(m,g)<v)lo=m;else hi=m;}return (lo+hi)/2;}
function pm(M,dth,g){ // isentropic turn: dth>0 expansion, dth<0 isentropic compression
  const n1=nu(M,g), n2=n1+dth;
  if(n2>=numax(g)*0.99999) return {type:'vacuum',M1:M,dth};
  if(n2<=0) return {type:'sonic',M1:M,dth};
  const M2=Mofnu(n2,g);
  const T21=T0T(M,g)/T0T(M2,g), p21=Math.pow(T21,g/(g-1)), r21=Math.pow(T21,1/(g-1));
  return {type:dth>=0?'exp':'isen',M1:M,M2,dth,nu1:n1,nu2:n2,mu1:Math.asin(1/M),mu2:Math.asin(1/M2),T21,p21,r21,p0r:1};
}
/* signed turn: th>0 compression (shock), th<0 expansion */
function turn(M,th,g){
  if(Math.abs(th)<1e-10) return {type:'none',M1:M,M2:M,theta:0,p21:1,T21:1,r21:1,p0r:1,mu1:Math.asin(1/M)};
  if(th>0) return oblique(M,th,g,false);
  const e=pm(M,-th,g); e.theta=th; return e;
}
const valid=w=>w&&(w.type==='shock'||w.type==='exp'||w.type==='none'||w.type==='isen');
/* two adjacent streams (upper stream direction phiU, lower phiL, radians, ccw+) meeting downstream:
   find common direction phi with equal pressure. Upper stream turned by phi-phiU (ccw => compression),
   lower stream turned by phiL-phi (cw => compression). Pressures relative to common reference. */
function slip(MU,pU,phiU,ML,pL,phiL,g){
  const pu=phi=>{const w=turn(MU,phi-phiU,g);return valid(w)?pU*w.p21:NaN;};
  const pl=phi=>{const w=turn(ML,phiL-phi,g);return valid(w)?pL*w.p21:NaN;};
  // bracket: search phi in a range around
  let lo=Math.min(phiU,phiL)-60*D, hi=Math.max(phiU,phiL)+60*D;
  const F=phi=>pu(phi)-pl(phi);
  // shrink to valid region: scan
  const N=600;let prev=null,pphi=null,root=null;
  for(let i=0;i<=N;i++){const phi=lo+(hi-lo)*i/N;const v=F(phi);if(isFinite(v)){if(prev!==null&&prev<=0&&v>=0){root=[pphi,phi];break;}prev=v;pphi=phi;}else{prev=null;}}
  if(!root) return null;
  let [a,b]=root;for(let i=0;i<80;i++){const m=(a+b)/2;if(F(m)<0)a=m;else b=m;}
  const phi=(a+b)/2;
  return {phi,wU:turn(MU,phi-phiU,g),wL:turn(ML,phiL-phi,g),p:pu(phi)};
}

/* ---------- quasi-one-dimensional isentropic flow and nozzle solver ---------- */
const AoAs=(M,g)=>Math.pow(2/(g+1)*(1+(g-1)/2*M*M),(g+1)/(2*(g-1)))/M;
function Mfromarea(ar,g,sup){ // ar=A/A* >=1; a smaller area has no isentropic flow, and gives no number
  if(!(ar>=1-1e-9)) return NaN;
  if(ar<=1) return 1;
  let lo,hi;
  if(sup){lo=1;hi=2;while(AoAs(hi,g)<ar)hi*=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(AoAs(m,g)<ar)lo=m;else hi=m;}}
  else{lo=1e-9;hi=1;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(AoAs(m,g)>ar)lo=m;else hi=m;}}
  return (lo+hi)/2;}
const pp0=(M,g)=>Math.pow(1+(g-1)/2*M*M,-g/(g-1));
const TT0=(M,g)=>1/(1+(g-1)/2*M*M);
const rr0=(M,g)=>Math.pow(1+(g-1)/2*M*M,-1/(g-1));
const Mfromp=(r,g)=>Math.sqrt(Math.max(0,2/(g-1)*(Math.pow(r,-(g-1)/g)-1))); // r=p/p0
/* normal shock at Mach M. Below Mach 1 the entropy would fall: no numbers */
function NS(M,g){if(!(M>=1-1e-9))return {M2:NaN,p21:NaN,T21:NaN,r21:NaN,p0r:NaN};const n=nsFromMn(M,g);return {M2:n.Mn2,p21:n.p21,T21:n.T21,r21:n.r21,p0r:n.p0r};}
/* Pitot reading p_Pitot/p1: isentropic below M = 1, Rayleigh Pitot formula (Anderson Eq. 8.80) above */
function pitot(M,g){if(M<=1)return 1/pp0(M,g);const s=M*M;return Math.pow((g+1)*(g+1)*s/(4*g*s-2*(g-1)),g/(g-1))*(1-g+2*g*s)/(g+1);}
const Mstar=(M,g)=>Math.sqrt((g+1)*M*M/(2+(g-1)*M*M));
/* critical back pressures for a CD nozzle with exit/throat area ratio Ae (A_t = A*) */
function critical(Ae,g){
  const Msub=Mfromarea(Ae,g,false), Msup=Mfromarea(Ae,g,true);
  const p1=pp0(Msub,g), p6=pp0(Msup,g), p5=p6*NS(Msup,g).p21;
  return {Msub,Msup,p1,p6,p5};}
/* full nozzle state for back pressure pb (=pb/p0), exit area ratio Ae=Ae/At.
   Returns regime and a function M(A, branch) along the nozzle. */
function nozzle(Ae,pb,g){
  const c=critical(Ae,g), r={Ae,pb,c};
  if(pb>=1){r.regime='none';return r;}
  if(pb>c.p1+1e-12){ // subsonic, not choked
    r.regime='subsonic'; const Me=Mfromp(pb,g); r.Me=Me; r.Astar=Ae/AoAs(Me,g); // A*/At <1? no: A* < At
    r.Mt=Mfromarea(1/r.Astar,g,false); r.mdot=r.Astar; // mdot relative to choked value (A*/At)
    r.pe=pb; return r;}
  r.mdot=1;
  if(pb>c.p5+1e-12){ // shock inside diverging section (or choked subsonic if pb==p1)
    // find shock area As in (1,Ae): exit pressure with shock increases as As decreases
    const pexit=As=>{const Ms=Mfromarea(As,g,true),n=NS(Ms,g),A2s=1/n.p0r,Me=Mfromarea(Ae/A2s,g,false);return n.p0r*pp0(Me,g);};
    let lo=1+1e-9,hi=Ae;
    for(let i=0;i<100;i++){const m=(lo+hi)/2;if(pexit(m)>pb)lo=m;else hi=m;}
    const As=(lo+hi)/2, Ms=Mfromarea(As,g,true), n=NS(Ms,g), A2s=1/n.p0r, Me=Mfromarea(Ae/A2s,g,false);
    Object.assign(r,{regime:As<1+1e-6?'choked-subsonic':'shock-inside',As,Ms,ns:n,A2s,Me,pe:pb,p02:n.p0r});
    return r;}
  r.Me=c.Msup; r.pe=c.p6;
  if(Math.abs(pb-c.p5)<=1e-12){r.regime='shock-exit';return r;}
  if(pb>c.p6+1e-9){ // overexpanded: oblique shocks at the lips
    r.regime='overexpanded';
    const pr=pb/c.p6, Mn=Math.sqrt(1+(g+1)/(2*g)*(pr-1)), b=Math.asin(Math.min(1,Mn/c.Msup));
    r.ob={beta:b,theta:thetaOf(c.Msup,b,g),Mn,pr}; return r;}
  if(pb>=c.p6-1e-9){r.regime='design';return r;}
  r.regime='underexpanded';
  const Mj=Mfromp(pb,g); r.ex={Mj,dnu:nu(Mj,g)-nu(c.Msup,g),mu1:Math.asin(1/c.Msup),mu2:Math.asin(1/Mj)}; return r;
}

/* Written by tools/make-growth.js, not by hand. Growth of waves in laminar layers on a plate: g = -al_i delta (times 10⁴) of the wave along the stream that
   grows most, for the Mach number M, the wall temperature w (part of the recovery temperature), R = sqrt(Re_x) and s = omega delta/u_e; Te = 60 K, Pr = 0.72.
   d, D: thickness and displacement thickness, T: wall temperature/T_e. mach: largest growth at R = 1500 against M: [g, s, angle].
   cone: N factors on a sharp cone for the frequencies F (times 10⁴), R from the first value in equal steps; there Re_x = 3 R². */
const GROWTH = {"M":[3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8],"w":[0.2,0.4,0.6,0.8,1],"R":[400,600,800,1000,1300,1600,2000,2500,3000],"s":[0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1,1.1,1.2,1.3,1.4,1.5,1.6,1.7,1.8,1.9,2,2.1,2.2,2.3,2.4,2.5,2.6,2.7,2.8,2.9,3,3.1,3.2,3.3,3.4,3.5,3.6,3.7,3.8,3.9,4,4.1,4.2,4.3,4.4,4.5,4.6],"low":-0.08,"set":{
"3,0.2":{"d":4.966,"D":1.777,"T":0.505,"g":[[-79,-192,-322,-453,-800,-713,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-519,-500,-448,-404,-393,-417,-472,-550,-645,-751,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-76,-183,-306,-432,-560,-688,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-343,-286,-234,-209,-215,-248,-304,-374,-454,-540,-629,-721,-800,-800,-800,-800,-800,-800],[-74,-178,-298,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-261,-201,-145,-112,-108,-131,-175,-232,-299,-371,-446,-522,-600,-678,-758,-800,-800,-800],[-73,-175,-293,-800,-542,-667,-792,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-211,-149,-89,-51,-42,-58,-94,-144,-202,-265,-331,-398,-800,-800,-800,-800,-800,-800],[-800,-800,-289,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-196,-162,-98,-36,6,21,12,-17,-59,-109,-164,-221,-800,-800,-800,-800,-800,-800,-800],[-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-166,-130,-66,-1,44,63,57,33,-4,-49,-98,-150,-800,-800,-800,-800,-800,-800,-800],[-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-139,-102,-36,31,78,100,99,79,46,6,-38,-85,-800,-800,-800,-800,-800,-800,-800],[-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-117,-78,-11,57,106,131,133,117,88,52,12,-800,-800,-800,-800,-800,-800,-800,-800],[-800,-800,-281,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-101,-62,6,75,126,153,157,143,117,84,46,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3,0.4":{"d":6.005,"D":2.812,"T":1.011,"g":[[-55,-130,-219,-308,-398,-490,-586,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-603,-520,-522,-598,-736,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-52,-123,-202,-285,-372,-463,-800,-800,-750,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-408,-315,-292,-336,-435,-572,-728,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-51,-117,-192,-274,-360,-800,-800,-636,-733,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-302,-204,-169,-196,-275,-389,-522,-661,-797,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-50,-113,-187,-268,-353,-800,-800,-627,-723,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-349,-234,-134,-91,-107,-173,-274,-392,-516,-639,-756,-800,-800,-800,-800,-800,-800,-800,-800],[-48,-109,-182,-262,-346,-800,-525,-618,-713,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-280,-168,-66,-15,-21,-74,-162,-266,-377,-485,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-46,-107,-179,-258,-800,-800,-519,-612,-708,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-234,-124,-20,35,36,-9,-88,-183,-284,-384,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-45,-105,-177,-255,-800,-425,-515,-608,-702,-799,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-192,-84,21,81,88,50,-20,-107,-200,-291,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-44,-104,-175,-253,-800,-422,-511,-604,-698,-795,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-157,-50,56,119,132,100,37,-43,-129,-213,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-44,-103,-173,-251,-800,-420,-509,-601,-696,-792,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-132,-26,81,147,163,136,77,2,-79,-158,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3,0.6":{"d":7.036,"D":3.838,"T":1.516,"g":[[-33,-79,-138,-200,-262,-327,-395,-468,-544,-624,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-705,-730,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-30,-74,-124,-176,-234,-296,-364,-435,-510,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-735,-800,-780,-587,-472,-460,-540,-698,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-30,-69,-113,-163,-220,-282,-349,-419,-492,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-594,-659,-800,-463,-343,-313,-368,-495,-671,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-28,-64,-106,-156,-212,-274,-339,-408,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-506,-559,-800,-380,-259,-219,-258,-366,-520,-693,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-27,-59,-101,-150,-205,-266,-330,-400,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-422,-463,-800,-298,-177,-127,-151,-240,-373,-526,-675,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-25,-57,-98,-146,-201,-261,-325,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-367,-401,-800,-242,-121,-65,-80,-156,-276,-415,-552,-678,-800,-800,-800,-800,-800,-800,-800,-800],[-23,-54,-95,-143,-197,-256,-320,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-316,-344,-800,-191,-70,-8,-15,-80,-187,-314,-440,-556,-800,-800,-800,-800,-800,-800,-800,-800],[-22,-53,-93,-140,-194,-253,-316,-800,-459,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-274,-296,-800,-146,-26,40,41,-15,-112,-229,-345,-452,-800,-800,-800,-800,-800,-800,-800,-800],[-22,-52,-91,-138,-192,-251,-800,-800,-453,-528,-605,-685,-767,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-262,-225,-114,5,74,81,31,-59,-168,-278,-379,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3,0.8":{"d":8.036,"D":4.842,"T":2.021,"g":[[-14,-34,-70,-111,-153,-197,-245,-297,-354,-415,-480,-548,-618,-691,-765,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-31,-59,-89,-123,-164,-210,-262,-318,-377,-440,-506,-575,-644,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-691,-695,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-27,-48,-74,-108,-148,-194,-244,-299,-357,-419,-485,-551,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-546,-525,-602,-767,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-22,-41,-66,-99,-139,-184,-233,-288,-346,-407,-471,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-449,-414,-471,-609,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-17,-34,-59,-92,-130,-174,-223,-277,-335,-395,-459,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-351,-304,-342,-454,-621,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-14,-30,-55,-87,-125,-169,-217,-270,-328,-388,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-284,-230,-255,-351,-499,-666,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-11,-27,-51,-82,-120,-164,-212,-265,-322,-384,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-343,-221,-162,-176,-257,-387,-538,-677,-800,-800,-800,-800,-800,-800,-800],[-2,-9,-25,-48,-79,-116,-160,-208,-260,-317,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-285,-167,-103,-108,-176,-293,-430,-560,-672,-800,-800,-800,-800,-800,-800],[-1,-8,-23,-46,-77,-114,-157,-205,-258,-314,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-243,-128,-60,-59,-120,-226,-353,-475,-581,-800,-800,-800,-800,-800,-800]]},
"3,1":{"d":9.009,"D":5.822,"T":2.526,"g":[[3,5,-10,-34,-61,-89,-121,-158,-198,-244,-294,-348,-405,-464,-527,-591,-658,-726,-797,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[10,8,-2,-14,-31,-54,-83,-118,-159,-203,-252,-304,-359,-418,-478,-541,-607,-673,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[10,11,8,1,-14,-36,-65,-100,-139,-183,-230,-282,-336,-393,-453,-516,-579,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[10,15,16,10,-4,-26,-54,-88,-127,-170,-217,-268,-322,-379,-438,-501,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[11,20,24,18,4,-17,-44,-78,-116,-158,-205,-255,-309,-365,-424,-484,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-765,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[13,24,28,23,9,-11,-38,-71,-109,-151,-197,-247,-300,-357,-415,-477,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-664,-709,-703,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[15,27,32,27,14,-6,-33,-65,-103,-145,-191,-240,-293,-349,-408,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-573,-608,-599,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[16,29,34,30,18,-2,-28,-61,-98,-140,-185,-235,-288,-344,-397,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[18,31,36,32,20,1,-26,-58,-95,-136,-182,-231,-284,-340,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3.5,0.2":{"d":5.584,"D":2.39,"T":0.615,"g":[[-50,-121,-204,-290,-377,-466,-800,-800,-740,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-362,-196,-125,-138,-223,-360,-528,-704,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-47,-111,-188,-269,-354,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-220,-55,32,41,-15,-119,-251,-391,-530,-663,-793,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-44,-106,-180,-259,-342,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-144,19,114,136,94,7,-106,-228,-347,-461,-571,-678,-784,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-43,-102,-175,-253,-334,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-232,-97,66,165,194,163,86,-16,-125,-233,-336,-434,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-41,-99,-170,-247,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-183,-52,110,215,251,228,161,71,-28,-124,-215,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-40,-97,-167,-244,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-151,-22,139,246,287,270,211,127,36,-53,-137,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-39,-96,-165,-240,-800,-402,-486,-572,-659,-748,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-123,4,165,275,320,309,255,178,94,11,-66,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-39,-94,-163,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-99,26,187,299,348,341,292,221,142,65,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-38,-93,-162,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-83,42,202,316,367,363,318,250,175,102,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3.5,0.4":{"d":6.843,"D":3.648,"T":1.231,"g":[[-36,-84,-140,-199,-258,-319,-383,-449,-518,-588,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-271,-137,-145,-277,-532,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-32,-75,-124,-176,-231,-291,-352,-417,-483,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-142,22,50,-38,-234,-506,-788,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-30,-69,-114,-164,-218,-276,-337,-400,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-69,108,155,90,-74,-308,-555,-771,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-28,-64,-108,-157,-210,-267,-327,-388,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-21,162,221,172,27,-184,-408,-606,-775,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-26,-60,-103,-151,-203,-259,-318,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-260,26,215,285,251,125,-64,-267,-447,-599,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-25,-58,-100,-147,-198,-254,-312,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-214,58,250,328,303,190,15,-174,-342,-483,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-24,-56,-97,-143,-194,-249,-307,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-173,87,282,366,351,249,87,-89,-247,-378,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-23,-54,-94,-140,-191,-246,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-138,112,309,399,391,299,148,-18,-166,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-22,-53,-93,-139,-189,-243,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-114,130,328,422,420,334,191,32,-110,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3.5,0.6":{"d":8.073,"D":4.878,"T":1.846,"g":[[-24,-53,-90,-130,-170,-211,-255,-303,-353,-406,-461,-519,-578,-638,-697,-800,-800,-800,-800,-800,-800,-800,-800,-648,-321,-211,-245,-418,-764,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-19,-45,-75,-106,-140,-179,-221,-267,-316,-367,-421,-477,-535,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-210,-46,-33,-153,-421,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-18,-39,-64,-92,-126,-163,-204,-249,-297,-347,-400,-455,-510,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-147,45,83,-6,-231,-593,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-34,-57,-84,-117,-154,-194,-238,-285,-335,-388,-442,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-104,103,158,88,-109,-429,-771,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-30,-51,-77,-109,-144,-184,-228,-274,-324,-376,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-60,160,231,180,10,-270,-576,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-27,-47,-73,-104,-139,-178,-221,-267,-316,-368,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-28,198,279,242,90,-166,-449,-667,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-24,-44,-69,-99,-134,-173,-215,-261,-310,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,3,233,324,298,162,-72,-333,-539,-688,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-22,-41,-66,-96,-130,-169,-211,-257,-305,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,30,263,361,346,224,9,-236,-431,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-21,-39,-64,-93,-127,-166,-208,-253,-304,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,50,284,388,380,268,65,-167,-354,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3.5,0.8":{"d":9.261,"D":6.073,"T":2.461,"g":[[-13,-25,-46,-72,-97,-124,-153,-186,-221,-260,-302,-347,-394,-443,-493,-545,-597,-650,-702,-752,-800,-800,-800,-800,-760,-521,-362,-333,-422,-638,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-18,-33,-48,-67,-89,-116,-147,-181,-219,-260,-303,-349,-396,-446,-497,-549,-602,-800,-800,-800,-800,-800,-800,-800,-526,-244,-150,-188,-356,-697,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-13,-22,-33,-50,-71,-97,-127,-161,-198,-237,-280,-325,-372,-421,-472,-524,-800,-800,-800,-800,-800,-800,-800,-800,-800,-183,-49,-55,-190,-485,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-14,-24,-40,-61,-86,-115,-148,-184,-224,-266,-310,-357,-406,-456,-505,-800,-800,-800,-800,-800,-800,-800,-800,-800,-143,16,31,-81,-341,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,-3,-7,-16,-31,-51,-75,-104,-136,-172,-211,-253,-297,-343,-392,-447,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-103,81,116,29,-196,-596,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,1,-3,-11,-26,-45,-69,-97,-129,-164,-203,-244,-288,-335,-383,-435,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-74,124,173,102,-99,-452,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,4,1,-7,-21,-39,-63,-91,-122,-158,-196,-237,-281,-327,-375,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-45,164,226,170,-9,-324,-653,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,6,4,-3,-17,-35,-58,-86,-117,-152,-190,-232,-275,-321,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-18,198,271,228,68,-216,-525,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[4,7,6,-1,-14,-32,-55,-83,-114,-149,-187,-228,-271,-317,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,2,223,303,270,122,-141,-432,-618,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"3.5,1":{"d":10.408,"D":7.232,"T":3.076,"g":[[-3,0,-7,-19,-34,-50,-68,-89,-113,-140,-171,-205,-241,-280,-321,-364,-408,-454,-500,-546,-592,-636,-677,-710,-730,-723,-663,-553,-471,-466,-546,-710,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[4,7,5,2,-4,-13,-28,-46,-69,-95,-125,-158,-193,-231,-271,-313,-356,-401,-447,-495,-542,-589,-635,-682,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,11,15,17,14,6,-7,-25,-47,-72,-101,-133,-168,-205,-244,-286,-329,-374,-420,-467,-515,-565,-608,-800,-800,-800,-800,-800,-342,-206,-197,-301,-533,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[7,15,23,27,25,18,5,-12,-33,-58,-87,-118,-152,-189,-228,-269,-312,-357,-403,-451,-498,-541,-800,-800,-800,-800,-800,-800,-331,-148,-113,-195,-406,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[9,21,32,37,35,28,17,0,-21,-45,-73,-104,-137,-174,-213,-254,-296,-341,-387,-436,-800,-800,-800,-800,-800,-800,-791,-800,-328,-92,-29,-86,-269,-632,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[11,25,37,42,42,35,24,8,-13,-37,-64,-95,-128,-164,-203,-244,-287,-331,-378,-424,-466,-800,-800,-800,-800,-800,-680,-781,-329,-54,28,-11,-174,-515,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[13,29,41,47,47,41,30,14,-6,-29,-57,-87,-120,-156,-195,-235,-278,-323,-369,-416,-800,-800,-800,-800,-800,-800,-580,-647,-324,-18,81,58,-84,-386,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[15,31,44,51,51,46,35,20,0,-24,-51,-81,-114,-150,-188,-229,-271,-316,-362,-800,-800,-800,-800,-800,-800,-800,-498,-542,-304,13,127,118,-5,-273,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[16,33,46,53,54,49,39,23,4,-20,-47,-77,-110,-146,-184,-224,-267,-312,-359,-800,-800,-800,-800,-800,-800,-800,-441,-471,-277,36,160,161,51,-194,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4,0.2":{"d":6.292,"D":3.098,"T":0.742,"g":[[-36,-85,-143,-203,-264,-327,-390,-456,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-168,49,114,56,-118,-384,-673,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-32,-76,-127,-182,-240,-299,-361,-424,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-68,166,255,228,95,-118,-353,-563,-746,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-30,-70,-118,-171,-227,-285,-345,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-12,227,329,318,207,21,-185,-370,-529,-673,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-28,-66,-113,-165,-219,-277,-335,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,24,266,376,375,277,108,-81,-250,-394,-524,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-26,-63,-108,-158,-212,-269,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,60,303,420,430,345,192,19,-135,-265,-380,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-25,-61,-105,-154,-208,-263,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-166,83,327,449,465,389,246,84,-61,-181,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-24,-59,-102,-151,-204,-259,-800,-377,-438,-501,-566,-631,-697,-764,-800,-800,-800,-800,-800,-135,105,349,475,497,429,295,142,6,-106,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-23,-57,-100,-148,-200,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-109,123,367,497,524,462,336,191,62,-43,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-23,-56,-99,-146,-198,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-92,135,379,512,543,485,365,225,101,1,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4,0.4":{"d":7.794,"D":4.601,"T":1.484,"g":[[-27,-61,-101,-142,-183,-225,-269,-314,-362,-411,-461,-512,-563,-612,-800,-800,-800,-800,-800,-474,-48,127,145,13,-307,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-23,-52,-84,-118,-155,-194,-236,-280,-326,-373,-422,-472,-800,-800,-800,-800,-800,-800,-800,-800,23,246,303,215,-43,-515,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-21,-45,-74,-106,-141,-179,-219,-262,-307,-353,-401,-800,-800,-800,-800,-800,-800,-800,-800,-800,61,310,389,326,103,-301,-724,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-19,-41,-68,-98,-132,-169,-209,-251,-295,-341,-389,-800,-800,-800,-800,-800,-800,-800,-800,-800,86,351,443,396,197,-166,-552,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-17,-37,-62,-91,-124,-160,-199,-240,-284,-330,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,112,390,496,465,289,-37,-388,-624,-791,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-34,-58,-87,-119,-154,-193,-234,-277,-323,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,130,416,531,511,350,48,-281,-504,-660,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-32,-55,-83,-115,-149,-187,-228,-271,-317,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,147,439,562,552,406,125,-183,-396,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-30,-53,-80,-111,-145,-183,-223,-266,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,162,459,589,588,453,190,-102,-305,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-29,-51,-78,-108,-143,-180,-220,-263,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,172,472,608,612,486,236,-44,-241,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4,0.6":{"d":9.236,"D":6.056,"T":2.226,"g":[[-20,-41,-67,-95,-122,-150,-179,-210,-244,-279,-317,-356,-395,-436,-476,-514,-549,-575,-583,-534,-318,-38,99,102,-28,-316,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-32,-51,-70,-92,-116,-143,-172,-204,-239,-275,-313,-352,-393,-433,-474,-513,-546,-800,-800,-395,12,216,266,178,-75,-612,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-26,-40,-56,-76,-98,-124,-153,-184,-217,-253,-290,-329,-370,-411,-452,-800,-800,-800,-800,-800,31,278,356,294,71,-425,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-21,-33,-48,-66,-88,-113,-140,-171,-204,-239,-276,-315,-355,-397,-437,-800,-800,-800,-800,-730,41,317,413,369,168,-285,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-16,-26,-40,-57,-78,-102,-129,-159,-191,-226,-263,-302,-342,-384,-800,-800,-800,-800,-800,-573,48,355,469,444,266,-141,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-13,-22,-35,-51,-71,-95,-122,-151,-184,-218,-255,-293,-334,-374,-800,-800,-800,-800,-800,-478,53,379,506,494,332,-42,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-10,-18,-30,-46,-66,-89,-115,-145,-177,-211,-248,-286,-327,-366,-800,-800,-800,-800,-800,-397,59,402,540,540,394,49,-488,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-15,-27,-42,-61,-84,-110,-139,-171,-205,-242,-281,-322,-800,-800,-800,-800,-800,-800,-333,65,420,569,579,447,127,-365,-621,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-6,-13,-24,-39,-58,-81,-107,-136,-168,-202,-238,-277,-316,-800,-800,-800,-800,-800,-800,-290,71,434,589,606,484,182,-280,-535,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4,0.8":{"d":10.627,"D":7.457,"T":2.968,"g":[[-13,-22,-37,-54,-71,-88,-106,-127,-149,-174,-201,-230,-261,-293,-326,-358,-390,-418,-440,-448,-423,-324,-144,-2,42,-14,-170,-421,-708,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-14,-22,-30,-40,-52,-67,-85,-106,-130,-156,-184,-214,-246,-278,-312,-345,-378,-407,-428,-430,-371,-155,76,181,168,40,-218,-586,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-11,-15,-22,-32,-46,-63,-84,-106,-132,-159,-189,-220,-253,-287,-321,-356,-388,-416,-431,-404,-194,109,255,271,165,-83,-504,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,-3,-5,-11,-20,-34,-50,-70,-92,-117,-144,-173,-204,-237,-271,-307,-342,-376,-408,-431,-424,-243,125,301,338,250,15,-435,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,2,5,4,-1,-9,-22,-38,-56,-78,-103,-130,-159,-190,-223,-257,-292,-329,-365,-400,-430,-800,-318,137,346,404,335,118,-342,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,6,10,10,6,-2,-14,-30,-48,-70,-94,-120,-149,-180,-213,-248,-284,-320,-358,-394,-800,-800,-800,143,375,449,394,192,-260,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,9,14,15,11,4,-8,-23,-41,-62,-86,-112,-141,-172,-205,-240,-276,-313,-352,-800,-800,-800,-800,147,402,489,448,262,-168,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,12,17,19,16,9,-2,-17,-35,-56,-80,-106,-135,-166,-199,-233,-270,-307,-347,-800,-800,-800,-800,149,424,524,495,323,-81,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,13,19,21,19,12,1,-13,-31,-52,-76,-102,-131,-162,-194,-229,-266,-304,-800,-800,-800,-800,-800,151,439,548,528,367,-15,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4,1":{"d":11.963,"D":8.81,"T":3.71,"g":[[-7,-5,-9,-16,-25,-34,-44,-56,-70,-86,-104,-125,-148,-173,-199,-226,-253,-280,-305,-325,-338,-335,-301,-222,-119,-50,-46,-110,-237,-407,-583,-733,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,3,4,5,5,3,-2,-11,-23,-38,-55,-75,-97,-121,-147,-174,-202,-231,-259,-285,-307,-318,-308,-245,-104,34,95,68,-42,-227,-446,-630,-760,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,8,15,21,25,25,20,13,2,-13,-29,-49,-70,-94,-119,-146,-175,-204,-233,-262,-288,-308,-312,-273,-126,66,169,172,78,-108,-360,-578,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,13,23,32,37,37,34,27,17,3,-13,-32,-53,-76,-102,-129,-157,-187,-217,-247,-276,-300,-314,-293,-157,79,215,239,162,-21,-297,-547,-654,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[7,19,32,42,48,50,47,41,31,18,2,-16,-37,-60,-85,-112,-141,-171,-202,-233,-264,-293,-314,-313,-208,82,258,307,247,74,-223,-524,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[8,23,38,49,55,57,55,49,40,27,12,-6,-27,-50,-75,-102,-131,-161,-192,-224,-257,-288,-314,-325,-253,77,285,352,307,143,-165,-506,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[10,27,42,54,61,64,62,57,48,36,20,2,-18,-41,-66,-93,-122,-152,-184,-217,-250,-283,-314,-335,-300,66,309,394,363,210,-101,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[12,30,46,59,66,69,68,63,54,42,27,9,-11,-34,-59,-86,-114,-145,-177,-211,-245,-280,-314,-343,-341,52,328,430,411,271,-37,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[14,32,49,62,70,73,72,67,59,47,32,14,-6,-29,-54,-81,-110,-140,-173,-206,-242,-278,-314,-346,-800,37,341,455,446,315,15,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4.5,0.2":{"d":7.091,"D":3.898,"T":0.885,"g":[[-29,-66,-109,-153,-198,-243,-290,-337,-385,-434,-483,-530,-800,-800,-800,-800,-800,-407,65,242,265,136,-179,-673,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-25,-56,-93,-132,-172,-215,-259,-304,-351,-398,-800,-800,-800,-800,-800,-800,-800,-800,138,348,400,309,51,-340,-668,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-22,-50,-84,-120,-159,-200,-243,-287,-333,-380,-800,-800,-800,-800,-800,-800,-800,-800,178,404,473,401,176,-167,-458,-671,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-20,-46,-78,-113,-151,-191,-233,-277,-322,-800,-800,-800,-800,-800,-800,-800,-800,-800,203,438,518,459,254,-60,-329,-525,-684,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-18,-43,-73,-107,-143,-182,-224,-266,-312,-800,-800,-800,-800,-800,-800,-800,-800,-800,228,472,561,516,329,43,-204,-385,-532,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-17,-40,-69,-102,-138,-177,-218,-260,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,244,493,589,553,379,110,-124,-293,-434,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-38,-66,-99,-134,-172,-212,-255,-800,-800,-800,-800,-800,-800,-800,-800,-800,-149,259,513,615,586,424,170,-51,-210,-346,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-37,-64,-96,-131,-168,-208,-250,-800,-800,-800,-800,-800,-800,-800,-800,-800,-119,271,529,636,614,461,220,9,-140,-273,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-35,-62,-94,-128,-166,-205,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-98,280,540,651,633,487,255,51,-92,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4.5,0.4":{"d":8.846,"D":5.666,"T":1.771,"g":[[-23,-49,-80,-111,-141,-171,-202,-234,-267,-301,-336,-371,-405,-435,-460,-468,-430,-204,127,292,310,176,-158,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-18,-40,-63,-87,-112,-139,-167,-198,-230,-263,-297,-332,-366,-400,-429,-450,-444,-277,173,392,450,355,56,-737,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-33,-53,-74,-97,-122,-149,-179,-210,-242,-276,-311,-345,-380,-412,-800,-800,-800,194,446,527,455,184,-513,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-29,-46,-65,-87,-112,-138,-167,-197,-229,-263,-297,-332,-368,-800,-800,-800,-800,206,479,575,519,270,-350,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-24,-40,-58,-79,-102,-128,-155,-185,-217,-250,-285,-320,-355,-800,-800,-800,-800,216,511,623,583,357,-192,-717,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-21,-36,-53,-73,-96,-121,-148,-178,-209,-243,-277,-312,-800,-800,-800,-800,-370,223,532,654,625,415,-89,-586,-772,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-19,-32,-49,-68,-90,-115,-142,-171,-203,-236,-270,-306,-800,-800,-800,-800,-800,229,551,682,664,469,3,-466,-647,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-17,-29,-45,-64,-86,-110,-137,-166,-197,-230,-265,-800,-800,-800,-800,-800,-800,234,566,705,697,515,81,-366,-542,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-15,-27,-43,-61,-83,-107,-134,-163,-194,-226,-261,-800,-800,-800,-800,-800,-800,238,577,722,720,547,135,-295,-469,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4.5,0.6":{"d":10.525,"D":7.36,"T":2.656,"g":[[-18,-35,-56,-77,-97,-117,-137,-158,-180,-204,-230,-255,-281,-306,-327,-340,-335,-280,-102,134,270,288,188,-37,-359,-634,-793,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-26,-40,-53,-66,-81,-98,-118,-139,-162,-186,-212,-238,-264,-289,-310,-320,-299,-154,164,366,429,362,149,-226,-582,-742,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-20,-28,-38,-49,-62,-78,-97,-117,-139,-163,-188,-215,-242,-268,-292,-309,-305,-202,169,415,506,461,264,-135,-566,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-15,-21,-28,-38,-51,-66,-83,-103,-125,-148,-173,-200,-227,-255,-280,-302,-308,-239,166,445,555,527,344,-63,-565,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-10,-14,-20,-28,-40,-54,-71,-90,-111,-134,-159,-186,-214,-242,-269,-294,-309,-275,157,473,602,592,425,21,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-6,-9,-14,-22,-33,-46,-63,-81,-102,-126,-151,-177,-205,-234,-262,-289,-310,-296,146,491,634,635,481,87,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,-5,-9,-16,-27,-40,-56,-74,-95,-118,-143,-169,-197,-226,-256,-285,-310,-800,134,506,662,676,534,153,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,-1,-2,-5,-12,-22,-34,-50,-68,-89,-112,-136,-163,-191,-221,-251,-282,-309,-800,120,519,686,710,580,215,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,1,1,-2,-9,-18,-31,-46,-64,-85,-107,-132,-159,-187,-217,-248,-280,-800,-800,109,528,703,734,613,261,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4.5,0.8":{"d":12.132,"D":8.982,"T":3.541,"g":[[-14,-22,-34,-46,-59,-71,-83,-96,-110,-126,-143,-162,-181,-200,-219,-234,-244,-239,-202,-101,61,192,242,203,82,-102,-301,-466,-588,-681,-758,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-13,-19,-23,-28,-34,-42,-52,-64,-79,-96,-114,-133,-153,-174,-193,-209,-217,-205,-134,55,257,361,360,258,63,-180,-380,-512,-604,-678,-743,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-7,-8,-8,-9,-13,-20,-29,-40,-54,-70,-88,-107,-127,-148,-169,-189,-203,-203,-159,27,282,424,449,364,168,-107,-337,-475,-567,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-2,1,3,3,0,-6,-14,-25,-38,-54,-71,-90,-111,-132,-154,-175,-193,-201,-175,-5,293,462,507,436,243,-55,-312,-455,-545,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,9,13,14,12,7,0,-11,-23,-38,-55,-74,-95,-117,-140,-163,-183,-198,-189,-52,298,499,565,509,323,2,-291,-439,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,7,14,19,21,20,16,9,-1,-14,-29,-45,-64,-85,-107,-130,-154,-177,-196,-198,-92,298,523,603,559,381,46,-280,-429,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,11,19,25,27,27,23,16,7,-5,-20,-37,-56,-76,-99,-122,-147,-171,-193,-204,-135,295,543,637,606,437,92,-271,-423,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,14,23,29,33,32,29,23,13,2,-13,-30,-48,-69,-92,-116,-141,-167,-192,-209,-173,289,560,667,647,486,137,-266,-418,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,16,25,32,36,36,33,27,18,6,-8,-25,-44,-65,-87,-112,-137,-164,-190,-213,-198,283,571,688,676,523,173,-264,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"4.5,1":{"d":13.673,"D":10.541,"T":4.427,"g":[[-11,-10,-13,-18,-24,-30,-36,-43,-50,-59,-70,-82,-96,-110,-125,-139,-152,-159,-158,-139,-89,1,103,169,176,123,21,-109,-241,-358,-454,-535,-605,-668,-726,-781,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,0,1,3,6,7,7,4,-1,-8,-18,-30,-43,-58,-73,-89,-105,-118,-127,-124,-96,-14,126,250,303,281,190,47,-112,-250,-357,-441,-510,-571,-627,-679,-729,-800,-800,-800,-800,-800,-800,-800,-800],[1,5,12,19,26,30,31,30,25,19,10,-1,-14,-29,-45,-61,-78,-94,-107,-113,-100,-37,117,283,371,373,293,144,-35,-191,-307,-393,-462,-522,-576,-626,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,10,20,31,39,44,46,45,42,36,27,17,4,-10,-26,-43,-61,-79,-94,-105,-101,-56,98,297,413,434,364,214,19,-155,-277,-365,-434,-492,-544,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,15,29,42,51,58,61,61,58,52,44,34,22,7,-9,-26,-45,-63,-82,-96,-102,-75,64,305,453,494,438,289,76,-119,-250,-339,-407,-466,-517,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,20,35,49,59,66,70,70,68,63,55,45,33,19,3,-15,-34,-54,-73,-91,-101,-88,32,304,477,534,490,344,118,-96,-234,-324,-391,-450,-496,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[8,24,40,55,66,74,78,79,77,72,65,55,43,28,12,-5,-25,-45,-66,-86,-101,-99,-6,299,498,572,538,398,160,-76,-221,-311,-378,-433,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[10,27,45,60,72,80,85,86,84,80,72,63,51,36,20,2,-17,-38,-60,-81,-100,-108,-43,289,515,603,581,447,201,-58,-211,-301,-367,-420,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[11,29,47,63,76,84,89,91,89,85,77,68,56,42,26,8,-12,-33,-56,-78,-100,-113,-71,279,526,625,611,483,232,-46,-205,-295,-361,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5,0.2":{"d":7.965,"D":4.784,"T":1.045,"g":[[-25,-55,-89,-124,-158,-192,-226,-261,-297,-332,-367,-400,-429,-450,-446,-331,75,302,365,269,-44,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-20,-45,-73,-102,-132,-163,-195,-228,-262,-297,-331,-365,-397,-423,-800,-800,109,386,481,419,149,-494,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-18,-39,-63,-90,-118,-147,-178,-210,-243,-277,-312,-346,-379,-800,-800,-800,125,431,544,501,259,-288,-702,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-35,-57,-82,-109,-137,-168,-199,-232,-265,-300,-334,-800,-800,-800,-800,136,458,583,553,330,-164,-551,-759,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-31,-52,-75,-101,-128,-157,-188,-221,-254,-288,-800,-800,-800,-800,-800,146,485,621,603,400,-46,-405,-608,-729,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-28,-48,-71,-95,-122,-151,-182,-213,-247,-281,-800,-800,-800,-800,-800,153,502,645,636,446,31,-310,-510,-621,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-26,-45,-67,-91,-117,-145,-176,-207,-240,-274,-800,-800,-800,-800,-800,160,517,667,666,488,99,-225,-422,-524,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-24,-42,-63,-87,-113,-141,-171,-202,-235,-800,-800,-800,-800,-800,-800,167,529,685,691,523,156,-153,-349,-443,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-23,-40,-61,-84,-110,-138,-168,-199,-232,-800,-800,-800,-800,-800,-800,172,538,698,708,548,195,-103,-299,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5,0.4":{"d":9.999,"D":6.833,"T":2.091,"g":[[-21,-43,-68,-93,-116,-139,-162,-185,-209,-233,-256,-278,-296,-305,-290,-193,79,309,401,358,162,-198,-547,-711,-798,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-33,-52,-69,-87,-106,-126,-148,-170,-193,-217,-240,-262,-278,-280,-228,65,373,510,502,330,-67,-522,-671,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-27,-41,-55,-71,-88,-107,-127,-149,-172,-195,-219,-242,-262,-272,-245,39,404,569,583,429,24,-524,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-22,-34,-47,-61,-77,-95,-115,-136,-158,-182,-206,-229,-251,-266,-254,11,423,606,635,495,94,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-18,-27,-38,-52,-67,-84,-102,-123,-145,-169,-193,-217,-240,-259,-260,-31,440,642,686,562,173,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-14,-23,-33,-45,-60,-76,-95,-115,-137,-160,-184,-209,-234,-255,-263,-73,450,665,720,608,231,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-12,-19,-28,-40,-54,-70,-88,-108,-130,-153,-177,-202,-228,-251,-266,-129,459,685,751,650,289,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-10,-16,-24,-35,-49,-64,-82,-102,-124,-147,-171,-197,-223,-248,-267,-800,466,703,777,686,340,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-14,-22,-32,-45,-61,-78,-98,-120,-143,-167,-193,-220,-246,-800,-800,471,715,795,711,377,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5,0.6":{"d":11.929,"D":8.779,"T":3.136,"g":[[-18,-33,-50,-68,-84,-99,-114,-129,-144,-160,-176,-192,-207,-216,-215,-188,-93,108,292,379,359,235,26,-202,-375,-491,-576,-644,-703,-758,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-23,-34,-44,-53,-63,-74,-87,-101,-116,-132,-149,-165,-180,-188,-181,-123,87,344,483,500,396,172,-108,-309,-428,-509,-573,-628,-685,-715,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-17,-23,-29,-35,-43,-53,-64,-77,-92,-108,-125,-142,-158,-171,-173,-139,55,366,538,580,492,264,-55,-279,-398,-476,-537,-591,-632,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-12,-15,-19,-24,-31,-39,-50,-62,-77,-92,-109,-127,-144,-159,-167,-148,22,375,573,631,556,330,-19,-263,-382,-456,-518,-563,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-7,-8,-9,-13,-19,-26,-36,-48,-62,-77,-94,-112,-130,-148,-160,-154,-21,381,605,682,622,400,19,-250,-367,-439,-491,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,-3,-3,-6,-11,-18,-27,-39,-52,-68,-85,-103,-122,-140,-156,-157,-56,383,626,716,666,450,46,-244,-359,-428,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,0,2,2,0,-4,-11,-20,-31,-44,-59,-76,-94,-114,-134,-151,-160,-91,383,645,746,708,500,74,-240,-353,-420,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,3,5,7,5,2,-5,-13,-24,-37,-52,-69,-88,-108,-128,-148,-162,-121,381,660,772,743,543,101,-239,-349,-415,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,4,8,10,9,5,0,-9,-20,-33,-48,-65,-83,-103,-125,-146,-163,-141,379,670,790,769,575,123,-239,-346,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5,0.8":{"d":13.756,"D":10.634,"T":4.181,"g":[[-16,-23,-34,-45,-55,-64,-73,-82,-91,-101,-111,-122,-133,-141,-146,-142,-119,-53,77,226,320,337,278,157,6,-139,-256,-347,-421,-484,-540,-592,-641,-688,-734,-779,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-13,-18,-22,-24,-27,-31,-36,-43,-52,-62,-73,-85,-96,-106,-111,-104,-66,52,250,403,463,430,313,140,-34,-168,-265,-340,-401,-454,-503,-549,-594,-637,-680,-721,-751,-800,-800,-800,-800,-800,-800,-800],[-5,-8,-8,-6,-5,-5,-7,-11,-17,-25,-35,-46,-58,-70,-82,-91,-92,-71,23,247,442,532,519,409,222,24,-123,-224,-298,-358,-409,-457,-501,-544,-587,-623,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,1,5,8,9,8,5,-1,-8,-17,-28,-40,-53,-66,-77,-84,-73,0,236,464,576,578,475,281,63,-96,-199,-273,-331,-382,-428,-472,-514,-555,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,9,16,20,22,22,20,15,8,-1,-11,-23,-37,-51,-64,-74,-73,-24,213,482,618,637,544,343,102,-71,-177,-250,-307,-357,-402,-444,-483,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,7,15,22,28,31,31,29,25,19,10,0,-12,-26,-41,-55,-68,-72,-40,190,492,645,678,592,389,128,-56,-164,-236,-292,-341,-385,-427,-465,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,10,20,28,35,39,40,38,34,28,20,9,-3,-17,-32,-47,-62,-71,-54,160,499,670,715,638,434,154,-44,-152,-224,-279,-327,-370,-414,-447,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[4,13,24,34,41,45,46,45,42,36,28,17,5,-9,-24,-41,-57,-70,-64,125,504,690,746,679,476,177,-34,-144,-215,-269,-316,-359,-401,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,16,27,37,44,49,51,50,47,41,33,22,10,-4,-20,-37,-54,-70,-71,94,505,704,768,708,507,194,-28,-139,-209,-263,-309,-352,-390,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5,1":{"d":15.512,"D":12.412,"T":5.226,"g":[[-14,-15,-18,-22,-28,-32,-36,-40,-44,-49,-55,-61,-68,-74,-80,-82,-78,-61,-20,57,160,248,288,274,211,117,11,-90,-176,-250,-314,-370,-421,-469,-515,-558,-601,-643,-684,-725,-766,-800,-800,-800,-800],[-5,-4,-3,-1,2,5,7,8,7,4,-1,-7,-14,-22,-30,-37,-40,-36,-15,45,162,299,387,408,363,267,145,27,-72,-152,-217,-273,-323,-369,-413,-454,-494,-534,-573,-612,-650,-688,-726,-752,-800],[-1,2,7,15,22,29,33,35,35,33,29,23,16,8,-1,-9,-16,-18,-8,33,145,312,436,483,454,359,226,93,-16,-100,-167,-223,-272,-317,-359,-399,-438,-476,-514,-551,-589,-622,-800,-800,-800],[1,6,15,26,36,44,49,52,53,51,48,43,36,27,18,9,0,-6,-3,26,124,311,464,531,515,424,283,137,19,-69,-136,-192,-241,-285,-326,-365,-403,-441,-477,-513,-800,-800,-800,-800,-800],[3,12,25,38,49,58,65,69,70,69,66,61,55,46,37,26,16,7,4,20,97,300,487,578,577,492,344,181,53,-39,-108,-163,-211,-254,-295,-333,-371,-407,-443,-478,-800,-800,-800,-800,-800],[4,16,31,46,58,68,75,79,81,81,78,73,67,58,49,38,26,16,9,16,76,285,500,609,620,541,387,212,74,-21,-90,-145,-193,-235,-275,-313,-350,-386,-422,-457,-488,-800,-800,-800,-800],[6,20,37,52,66,76,84,89,91,91,89,84,78,69,59,48,36,23,14,14,56,264,509,636,660,587,430,241,93,-5,-75,-130,-177,-219,-258,-295,-332,-367,-402,-800,-800,-800,-800,-800,-800],[8,24,41,58,72,83,91,97,99,100,97,93,86,78,68,56,43,30,18,12,39,237,515,659,694,628,470,267,109,8,-63,-117,-164,-205,-244,-281,-317,-800,-800,-800,-800,-800,-800,-800,-800],[9,26,45,62,76,88,96,102,105,105,103,99,92,84,74,62,48,34,20,11,27,213,517,675,718,659,499,287,120,16,-55,-109,-155,-196,-235,-272,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5.5,0.2":{"d":8.926,"D":5.751,"T":1.222,"g":[[-22,-48,-77,-106,-133,-159,-186,-212,-239,-264,-287,-306,-314,-289,-114,211,380,399,250,-147,-667,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-18,-38,-61,-83,-106,-129,-154,-178,-203,-229,-253,-275,-291,-287,-168,251,466,518,398,-1,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-32,-51,-71,-92,-113,-136,-160,-184,-209,-234,-257,-276,-283,-208,271,512,583,481,99,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-28,-45,-63,-82,-103,-125,-148,-172,-197,-221,-245,-267,-279,-234,282,540,624,535,171,-706,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-24,-39,-55,-73,-93,-114,-137,-160,-185,-210,-234,-257,-274,-256,293,567,663,588,246,-532,-748,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-21,-35,-50,-68,-87,-107,-129,-153,-177,-202,-227,-251,-270,-257,299,585,689,624,297,-417,-645,-751,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-19,-31,-46,-63,-81,-101,-123,-146,-170,-195,-220,-245,-267,-211,305,601,712,656,346,-315,-552,-650,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-17,-29,-43,-59,-76,-96,-118,-141,-165,-190,-215,-241,-800,-175,310,613,732,683,387,-230,-475,-566,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-15,-27,-40,-56,-73,-93,-114,-137,-161,-186,-212,-800,-800,-151,313,622,745,702,417,-172,-422,-508,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5.5,0.4":{"d":11.246,"D":8.096,"T":2.443,"g":[[-20,-40,-62,-83,-103,-121,-138,-155,-172,-189,-203,-214,-215,-190,-83,161,360,437,387,205,-72,-305,-440,-526,-591,-646,-695,-742,-790,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-15,-30,-45,-60,-73,-87,-101,-117,-133,-149,-165,-179,-188,-181,-115,155,423,543,525,352,26,-257,-393,-472,-531,-580,-627,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-24,-35,-45,-56,-68,-81,-96,-111,-127,-143,-158,-170,-172,-132,137,453,601,604,441,87,-237,-371,-445,-499,-545,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-19,-27,-36,-46,-56,-69,-82,-97,-112,-129,-145,-159,-166,-141,117,471,638,654,502,131,-228,-359,-428,-482,-800,-800,-800,-800,-800,-800,-800,251,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-14,-20,-27,-35,-45,-56,-69,-83,-99,-115,-132,-147,-158,-147,86,487,673,705,565,180,-223,-349,-413,-458,-800,-800,-800,-800,-800,-800,-800,164,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-11,-16,-21,-29,-38,-48,-60,-74,-90,-106,-123,-140,-153,-150,58,497,695,738,608,217,-223,-343,-404,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-8,-12,-16,-23,-31,-41,-53,-67,-82,-98,-116,-133,-149,-152,23,505,716,769,648,256,-224,-339,-395,-800,-800,-800,-800,-800,-800,-800,-709,-754,-792,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-5,-8,-12,-18,-26,-35,-47,-60,-75,-92,-109,-128,-145,-154,-17,512,733,795,684,294,-228,-337,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-4,-6,-9,-14,-22,-31,-43,-56,-71,-87,-105,-124,-142,-155,-52,516,745,813,709,323,-232,-335,-800,-800,-800,-800,-800,-800,-621,-657,-695,-733,-772,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5.5,0.6":{"d":13.429,"D":10.306,"T":3.665,"g":[[-18,-32,-48,-64,-78,-91,-102,-113,-124,-134,-144,-152,-155,-147,-113,-14,172,337,415,397,289,120,-52,-186,-284,-358,-418,-470,-517,-562,-604,-645,-686,-726,-765,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-22,-32,-41,-48,-54,-61,-70,-79,-89,-99,-109,-117,-120,-105,-40,158,388,515,530,436,249,40,-114,-216,-288,-345,-394,-439,-480,-520,-559,-598,-635,-672,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-16,-21,-25,-29,-33,-39,-46,-54,-64,-74,-85,-95,-101,-97,-54,133,409,569,607,525,329,92,-78,-181,-252,-308,-355,-397,-437,-476,-513,-550,-582,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-11,-14,-15,-17,-20,-25,-31,-38,-47,-58,-69,-80,-88,-89,-62,107,419,602,657,585,385,126,-56,-161,-231,-285,-330,-372,-411,-448,-485,-519,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-6,-5,-5,-5,-7,-11,-16,-23,-32,-42,-53,-65,-75,-81,-67,72,425,634,706,646,445,160,-37,-143,-211,-263,-308,-348,-386,-423,-457,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-2,0,2,2,1,-1,-6,-13,-21,-31,-43,-55,-67,-76,-69,43,426,654,738,688,488,184,-26,-132,-199,-250,-293,-333,-370,-407,-439,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,1,5,8,9,9,7,2,-4,-12,-22,-34,-46,-59,-70,-71,13,425,672,768,728,531,206,-16,-123,-188,-238,-281,-319,-356,-391,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,4,9,13,15,15,13,9,3,-5,-15,-26,-39,-53,-66,-72,-13,423,686,793,762,569,226,-10,-116,-180,-229,-271,-309,-345,-379,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,6,11,16,19,19,18,14,8,0,-10,-21,-34,-49,-63,-72,-31,420,696,811,787,597,241,-6,-112,-175,-223,-264,-302,-338,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5.5,0.8":{"d":15.498,"D":12.404,"T":4.887,"g":[[-17,-26,-35,-45,-55,-63,-70,-77,-83,-88,-94,-99,-103,-102,-91,-61,12,140,278,363,379,328,228,107,-7,-102,-178,-240,-294,-342,-386,-427,-467,-505,-543,-580,-617,-653,-689,-726,-762,-798,-800,-800,-800],[-9,-15,-20,-23,-25,-26,-28,-30,-33,-38,-44,-50,-56,-60,-59,-46,0,121,306,445,499,471,371,231,96,-12,-93,-156,-209,-255,-297,-336,-373,-409,-445,-479,-514,-548,-582,-616,-651,-683,-718,-800,-800],[-6,-9,-9,-8,-5,-3,-3,-4,-6,-10,-15,-22,-28,-34,-38,-33,-5,97,306,484,567,555,459,307,154,36,-48,-112,-164,-209,-249,-287,-323,-358,-392,-426,-459,-492,-525,-558,-595,-623,-646,-681,-800],[-4,-4,-1,4,8,12,13,13,11,8,3,-3,-10,-17,-23,-23,-5,76,298,506,609,612,520,359,192,66,-21,-85,-137,-181,-220,-257,-292,-326,-360,-392,-425,-457,-490,-524,-550,-800,-800,-800,-800],[-2,1,8,15,21,26,29,29,28,25,21,15,7,-1,-8,-12,-4,54,281,525,651,669,584,415,230,94,4,-60,-111,-154,-193,-228,-263,-296,-329,-361,-392,-424,-457,-800,-800,-800,-800,-800,-800],[0,5,14,22,30,35,39,40,40,37,33,27,19,11,2,-5,-2,40,263,535,678,707,628,455,256,112,20,-44,-94,-137,-175,-210,-244,-277,-309,-340,-372,-404,-434,-800,-800,-800,-800,-800,-800],[2,9,19,29,37,44,48,50,50,47,43,37,29,21,11,2,0,27,239,542,702,743,671,494,280,127,33,-31,-80,-122,-160,-194,-228,-260,-292,-323,-354,-386,-414,-800,-800,-800,-800,-800,-800],[3,12,24,34,44,51,55,58,58,56,52,46,38,29,18,8,2,17,211,546,722,774,709,529,301,140,44,-20,-69,-110,-147,-182,-214,-246,-277,-309,-339,-370,-397,-800,-800,-800,-800,-800,-800],[4,15,27,38,48,55,60,63,63,61,57,52,44,34,23,12,3,11,187,548,735,795,736,556,317,148,51,-13,-62,-103,-139,-173,-206,-237,-268,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"5.5,1":{"d":17.473,"D":14.41,"T":6.109,"g":[[-17,-20,-23,-28,-32,-37,-40,-43,-46,-48,-50,-52,-54,-54,-51,-40,-15,34,118,220,302,337,323,269,190,104,24,-47,-108,-161,-208,-251,-291,-329,-366,-401,-436,-471,-505,-539,-573,-607,-640,-674,-708],[-7,-8,-8,-7,-4,-1,2,5,6,6,5,3,0,-2,-4,-2,9,39,108,230,357,436,453,412,330,231,137,57,-8,-63,-110,-152,-191,-227,-261,-295,-328,-360,-392,-424,-455,-487,-518,-550,-582],[-3,-2,2,9,16,23,29,34,36,37,36,34,31,28,25,23,27,45,97,217,375,487,527,498,416,307,201,114,45,-11,-58,-99,-137,-172,-206,-238,-270,-301,-331,-362,-392,-423,-453,-484,-514],[-1,3,10,20,31,39,47,52,55,57,56,55,52,48,44,40,41,51,89,201,380,517,575,557,475,359,244,150,78,22,-26,-67,-104,-138,-171,-202,-233,-264,-294,-324,-353,-383,-413,-442,-472],[1,8,20,33,45,55,63,70,74,76,76,75,72,68,63,58,55,58,83,177,375,543,622,617,539,414,287,185,110,52,5,-36,-72,-106,-138,-169,-199,-800,-800,-800,-800,-800,-800,-800,-800],[3,12,26,41,54,65,74,81,86,88,89,88,85,81,75,69,64,64,80,157,366,557,653,658,583,453,316,208,130,71,24,-16,-52,-85,-117,-147,-800,-800,-800,-800,-800,-800,-800,-800,-800],[4,17,32,48,63,75,84,92,97,100,101,100,97,92,87,80,73,69,78,137,351,569,681,697,626,491,344,229,148,88,41,1,-34,-67,-98,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,20,37,54,69,82,93,100,106,109,110,109,107,102,96,88,81,74,76,119,332,576,704,730,665,526,368,245,162,102,55,15,-20,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[8,23,41,59,74,88,98,106,112,115,117,116,113,108,102,94,86,78,76,106,314,580,720,754,693,551,385,257,172,111,64,24,-11,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6,0.2":{"d":9.949,"D":6.794,"T":1.415,"g":[[-21,-45,-70,-95,-117,-139,-160,-180,-199,-217,-230,-232,-203,-48,235,395,413,269,-62,-384,-519,-590,-643,-687,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-35,-54,-72,-90,-108,-127,-146,-164,-182,-198,-208,-199,-90,268,477,527,405,35,-369,-484,-542,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-28,-44,-59,-75,-91,-109,-126,-144,-162,-179,-193,-193,-120,283,520,590,484,99,-369,-467,-520,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-24,-37,-51,-65,-81,-97,-114,-132,-150,-167,-182,-188,-139,290,547,630,536,148,-374,-458,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-10,-20,-31,-43,-56,-70,-85,-102,-119,-137,-155,-172,-182,-155,297,573,669,587,204,-383,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-8,-17,-27,-38,-50,-63,-78,-94,-111,-129,-148,-165,-178,-164,300,589,695,622,246,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-14,-23,-33,-44,-57,-72,-87,-104,-122,-141,-159,-174,-171,302,604,718,654,288,-800,-800,-800,-800,-800,-571,-608,-644,-680,-716,-753,-790,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-12,-20,-29,-40,-52,-66,-82,-98,-116,-135,-154,-171,-176,304,616,737,681,327,-800,-800,-800,-800,-532,-565,-599,-634,-670,-706,-742,-779,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-11,-18,-26,-37,-49,-63,-78,-94,-112,-131,-150,-168,-179,305,624,750,700,355,-800,-800,-800,-495,-526,-559,-593,-628,-663,-699,-735,-772,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6,0.4":{"d":12.571,"D":9.447,"T":2.829,"g":[[-19,-38,-59,-78,-95,-111,-125,-138,-150,-160,-167,-165,-142,-56,151,348,438,412,272,59,-129,-252,-334,-395,-446,-490,-531,-570,-608,-644,-680,-716,-751,-773,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-14,-28,-42,-55,-66,-76,-87,-98,-109,-120,-130,-135,-128,-77,135,398,535,540,406,157,-69,-199,-278,-335,-381,-423,-461,-497,-533,-567,-602,-641,-249,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-22,-32,-40,-48,-57,-66,-76,-87,-98,-108,-116,-116,-85,110,422,587,613,489,217,-40,-174,-249,-303,-347,-386,-423,-458,-492,-526,-557,-584,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-17,-24,-30,-37,-44,-52,-62,-72,-83,-94,-103,-107,-88,85,434,620,661,545,259,-23,-159,-232,-284,-326,-364,-400,-434,-468,-497,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-12,-17,-21,-26,-32,-39,-48,-58,-68,-80,-90,-98,-89,52,444,652,708,602,304,-9,-146,-216,-265,-306,-343,-377,-411,-448,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-9,-12,-15,-19,-24,-31,-39,-48,-59,-70,-82,-91,-88,26,450,672,739,642,336,-2,-138,-206,-254,-294,-329,-363,-396,-423,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-6,-7,-9,-12,-17,-23,-30,-40,-50,-62,-74,-85,-87,-2,454,690,768,680,369,4,-132,-198,-244,-283,-318,-351,-386,-410,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,-4,-5,-7,-11,-16,-24,-33,-43,-55,-68,-80,-86,-27,456,705,792,712,400,8,-128,-192,-236,-274,-308,-341,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,-2,-1,-2,-3,-7,-12,-19,-28,-38,-50,-63,-76,-85,-43,457,715,809,735,423,10,-125,-187,-231,-268,-302,-333,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6,0.6":{"d":15.024,"D":11.932,"T":4.244,"g":[[-19,-33,-48,-63,-76,-87,-97,-105,-113,-119,-124,-124,-115,-85,-2,159,323,413,415,338,206,66,-50,-137,-204,-258,-305,-346,-385,-421,-456,-490,-523,-556,-588,-620,-652,-683,-713,-743,-771,-799,-800,-800,-800],[-12,-22,-32,-40,-46,-51,-56,-61,-67,-74,-80,-84,-84,-71,-19,140,361,501,538,475,331,162,28,-65,-133,-185,-229,-268,-304,-339,-371,-403,-435,-466,-496,-527,-557,-587,-617,-644,-672,-800,-800,-800,-800],[-9,-16,-22,-25,-27,-29,-32,-36,-42,-48,-54,-60,-63,-58,-25,114,373,548,609,558,408,218,69,-28,-95,-147,-189,-227,-261,-294,-326,-357,-387,-417,-447,-476,-506,-535,-565,-593,-800,-800,-800,-800,-800],[-7,-12,-14,-14,-14,-15,-17,-20,-25,-31,-37,-43,-49,-48,-26,91,376,576,654,614,462,255,95,-5,-72,-123,-164,-201,-234,-266,-297,-327,-357,-386,-416,-445,-474,-502,-800,-800,-800,-800,-800,-800,-800],[-5,-6,-5,-3,-2,-1,-2,-5,-8,-14,-20,-27,-34,-37,-26,64,373,603,699,671,519,293,118,15,-51,-100,-140,-176,-209,-240,-270,-299,-328,-357,-386,-416,-443,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-3,0,4,6,8,8,6,2,-3,-9,-16,-24,-29,-24,44,368,619,729,711,559,319,133,28,-38,-86,-125,-160,-192,-223,-253,-282,-310,-339,-367,-395,-423,-450,-800,-800,-800,-800,-800,-800,-800],[-2,1,6,10,14,16,16,15,12,7,1,-7,-15,-22,-22,27,360,633,756,747,598,345,146,39,-26,-73,-112,-147,-178,-208,-237,-266,-294,-322,-351,-378,-408,-800,-800,-800,-800,-800,-800,-800,-800],[0,4,10,15,20,23,24,23,20,15,9,1,-8,-16,-20,13,351,645,779,779,634,367,156,48,-17,-64,-102,-135,-166,-196,-225,-253,-281,-309,-337,-364,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,6,13,19,24,27,29,28,25,21,15,7,-3,-12,-19,3,342,652,795,802,659,384,163,53,-11,-57,-95,-128,-159,-188,-217,-245,-272,-300,-328,-355,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6,0.8":{"d":17.336,"D":14.282,"T":5.659,"g":[[-19,-28,-38,-48,-57,-65,-71,-76,-81,-84,-86,-87,-83,-71,-42,23,139,271,362,391,359,281,183,88,7,-60,-115,-162,-204,-242,-277,-311,-343,-375,-406,-436,-467,-497,-527,-556,-586,-616,-645,-674,-703],[-11,-17,-22,-26,-28,-29,-29,-30,-31,-33,-35,-38,-39,-36,-22,18,121,290,433,501,492,417,306,193,100,28,-29,-76,-116,-153,-186,-218,-248,-278,-307,-335,-364,-392,-420,-448,-476,-503,-531,-558,-585],[-7,-10,-12,-11,-8,-5,-3,-2,-3,-4,-6,-9,-12,-12,-6,19,101,285,465,562,571,501,380,254,151,75,17,-30,-69,-104,-137,-167,-197,-225,-253,-280,-308,-335,-362,-389,-416,-443,-470,-496,-523],[-5,-6,-4,1,6,10,14,15,16,15,13,10,7,4,7,23,87,274,482,600,623,559,432,294,183,104,45,-1,-40,-74,-106,-136,-164,-192,-219,-246,-273,-299,-326,-352,-379,-405,-432,-459,-485],[-3,-1,5,12,20,25,30,33,34,34,32,29,25,21,20,28,73,253,495,637,676,619,487,334,215,132,72,26,-12,-46,-77,-106,-133,-160,-187,-213,-239,-265,-291,-317,-343,-369,-396,-422,-446],[-1,3,11,20,29,35,41,44,46,46,45,42,37,33,29,33,65,232,501,661,712,661,525,362,235,149,89,44,6,-27,-58,-86,-114,-140,-166,-192,-218,-243,-269,-295,-320,-346,-372,-399,-425],[1,7,17,27,37,45,51,55,57,57,56,53,48,43,38,37,58,207,504,682,745,702,563,388,253,165,104,59,21,-11,-41,-69,-96,-122,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,11,22,33,44,52,59,63,66,67,65,62,58,52,45,41,53,180,504,699,773,737,597,411,268,177,116,71,34,2,-28,-55,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[4,13,25,37,48,57,64,69,72,73,72,69,64,57,50,44,51,158,502,711,793,762,622,428,278,185,124,79,42,10,-19,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6,1":{"d":19.544,"D":16.527,"T":7.073,"g":[[-20,-24,-28,-33,-38,-42,-46,-49,-50,-51,-51,-51,-48,-42,-29,-4,45,125,224,306,348,345,305,241,171,103,43,-10,-55,-96,-133,-167,-200,-231,-261,-290,-319,-348,-376,-404,-433,-461,-489,-517,-546],[-9,-11,-12,-12,-11,-8,-5,-1,1,3,4,5,5,7,12,24,53,118,231,355,439,466,439,375,294,216,147,91,43,2,-34,-67,-98,-127,-155,-182,-209,-236,-262,-288,-314,-341,-367,-393,-419],[-5,-5,-2,3,9,16,23,28,32,35,36,37,37,37,39,45,63,111,219,370,485,535,521,458,370,281,206,146,97,56,20,-12,-42,-70,-97,-124,-150,-175,-200,-225,-250,-276,-301,-326,-351],[-2,0,6,14,24,33,41,47,52,56,58,58,58,57,57,60,72,107,205,372,512,580,577,515,421,325,244,181,131,89,54,22,-7,-35,-61,-87,-112,-800,-800,-800,-800,-800,-800,-800,-800],[0,5,15,27,39,50,59,66,72,76,79,80,79,78,77,77,82,105,185,365,534,623,634,576,475,369,282,215,163,122,86,55,26,-1,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,9,22,35,49,61,71,79,85,90,93,94,93,92,90,88,90,105,170,353,546,652,673,618,514,400,306,237,184,142,107,76,47,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,13,28,43,58,71,81,90,97,102,105,106,106,104,101,98,97,106,155,337,554,677,709,659,551,428,328,256,202,160,125,94,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,17,33,50,65,79,90,100,107,112,116,117,117,115,111,107,104,108,142,317,559,698,740,696,584,453,347,272,217,175,140,109,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[6,20,37,54,70,85,97,106,114,119,123,124,124,122,118,113,109,109,134,298,561,712,763,722,609,471,360,282,227,185,150,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6.5,0.2":{"d":11.047,"D":7.909,"T":1.624,"g":[[-20,-42,-66,-88,-108,-126,-143,-159,-172,-182,-184,-163,-58,190,370,417,318,73,-186,-326,-404,-458,-503,-542,-579,-615,-649,-682,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-16,-32,-49,-65,-80,-95,-109,-124,-138,-150,-158,-152,-86,203,439,522,444,170,-151,-290,-358,-406,-446,-482,-517,-551,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-13,-26,-39,-52,-65,-77,-91,-104,-117,-130,-140,-142,-100,203,476,580,517,231,-139,-272,-334,-378,-415,-450,-483,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-22,-33,-43,-55,-66,-78,-91,-104,-117,-129,-134,-107,199,499,617,565,274,-134,-262,-319,-361,-396,-429,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-17,-26,-35,-45,-55,-66,-78,-91,-105,-117,-125,-112,191,520,653,614,322,-134,-253,-306,-344,-378,-406,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-14,-22,-29,-38,-48,-58,-70,-83,-96,-109,-120,-114,183,534,676,646,356,-136,-248,-297,-334,-366,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-12,-18,-24,-32,-41,-51,-63,-75,-89,-102,-114,-114,174,546,697,676,391,-140,-244,-289,-324,-355,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-9,-14,-20,-27,-36,-46,-57,-69,-82,-96,-109,-115,164,556,715,701,422,-145,-241,-283,-317,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-12,-17,-24,-32,-42,-53,-65,-78,-92,-106,-114,156,562,727,719,444,-150,-239,-280,-311,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6.5,0.4":{"d":13.981,"D":10.88,"T":3.248,"g":[[-19,-38,-57,-76,-92,-105,-117,-127,-136,-141,-140,-124,-66,90,290,410,424,333,170,6,-113,-194,-253,-301,-341,-378,-412,-444,-475,-505,-534,-561,-588,-614,-637,-658,-675,-690,-702,-716,-738,-773,-800,-800,-800],[-14,-28,-41,-53,-62,-71,-79,-87,-95,-102,-106,-102,-71,62,319,490,539,462,276,77,-55,-136,-193,-237,-275,-309,-341,-371,-400,-429,-457,-484,-510,-536,-559,-580,-596,-610,-609,-603,-595,-606,-648,-800,-800],[-11,-22,-30,-38,-44,-50,-57,-64,-72,-79,-85,-86,-68,36,327,533,605,539,341,115,-26,-107,-161,-203,-239,-272,-302,-331,-360,-388,-415,-442,-468,-494,-517,-546,-554,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-17,-23,-28,-32,-37,-43,-49,-57,-64,-71,-74,-64,17,328,559,647,592,387,138,-8,-88,-141,-182,-217,-248,-278,-306,-334,-361,-389,-415,-441,-466,-493,-507,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-12,-15,-18,-21,-24,-29,-35,-41,-49,-56,-62,-59,-2,325,584,689,646,436,161,7,-72,-123,-162,-195,-226,-255,-282,-310,-336,-363,-390,-416,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-8,-10,-11,-13,-16,-20,-25,-31,-39,-47,-54,-54,-13,321,599,717,683,471,175,16,-61,-111,-149,-182,-211,-240,-267,-294,-320,-347,-373,-401,-421,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-5,-5,-5,-6,-8,-11,-16,-22,-30,-38,-46,-50,-22,314,613,742,717,505,188,24,-52,-101,-138,-170,-199,-226,-253,-280,-306,-332,-360,-383,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-2,-1,0,0,-2,-5,-9,-15,-22,-30,-39,-46,-29,306,624,763,746,536,198,29,-45,-92,-129,-160,-189,-216,-242,-269,-295,-321,-346,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,0,1,3,3,3,0,-4,-10,-17,-25,-35,-43,-33,299,631,778,767,559,205,33,-41,-87,-123,-153,-182,-209,-235,-261,-287,-313,-337,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6.5,0.6":{"d":16.704,"D":13.649,"T":4.872,"g":[[-20,-34,-49,-63,-76,-87,-95,-102,-108,-111,-111,-104,-81,-21,108,269,380,413,370,271,154,50,-31,-94,-144,-187,-224,-258,-289,-319,-348,-376,-403,-430,-456,-482,-507,-531,-554,-577,-599,-620,-641,-664,-690],[-13,-23,-33,-41,-47,-51,-55,-58,-62,-66,-68,-67,-58,-24,84,286,450,522,499,396,257,135,44,-21,-71,-112,-147,-179,-208,-236,-263,-289,-315,-340,-365,-390,-414,-437,-459,-480,-499,-516,-531,-543,-555],[-10,-17,-23,-26,-27,-29,-30,-33,-36,-39,-42,-44,-41,-20,63,283,485,583,576,474,319,181,85,18,-31,-71,-105,-135,-164,-191,-217,-242,-267,-291,-316,-340,-363,-386,-409,-430,-449,-466,-479,-487,-489],[-8,-12,-15,-15,-14,-14,-14,-16,-18,-21,-25,-28,-27,-15,49,274,505,623,628,528,361,211,110,43,-6,-45,-78,-108,-136,-162,-187,-212,-236,-260,-284,-308,-332,-355,-377,-399,-419,-436,-450,-456,-455],[-5,-7,-6,-4,-1,1,1,1,-1,-4,-7,-11,-13,-7,37,257,522,661,681,584,405,239,133,65,17,-21,-53,-82,-109,-134,-159,-183,-207,-231,-254,-278,-301,-324,-347,-369,-389,-408,-423,-434,-427],[-4,-3,0,4,7,10,12,12,11,8,4,0,-4,-2,30,240,532,686,717,624,435,258,148,80,32,-5,-37,-65,-91,-116,-141,-165,-188,-211,-235,-258,-281,-304,-327,-350,-371,-390,-408,-417,-419],[-2,0,5,10,15,19,21,22,21,19,15,10,5,4,24,219,540,709,750,662,465,275,161,92,45,8,-23,-50,-76,-101,-125,-148,-171,-194,-218,-241,-264,-287,-310,-332,-354,-375,-398,-405,-421],[0,3,10,16,22,26,29,30,30,28,24,19,13,9,21,196,545,728,779,696,492,289,171,102,56,20,-11,-38,-64,-88,-111,-135,-158,-181,-203,-226,-249,-272,-295,-319,-340,-363,-380,-800,-800],[1,6,13,20,26,31,35,36,36,34,30,24,18,12,19,175,548,741,799,720,511,299,178,109,63,27,-3,-30,-55,-79,-103,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6.5,0.8":{"d":19.274,"D":16.262,"T":6.497,"g":[[-21,-30,-40,-50,-60,-68,-74,-79,-82,-84,-83,-80,-69,-45,6,102,228,330,379,371,317,239,157,85,24,-26,-69,-106,-140,-171,-200,-227,-254,-280,-306,-331,-356,-381,-406,-430,-455,-479,-503,-527,-551],[-12,-18,-25,-29,-32,-33,-33,-33,-33,-33,-33,-32,-29,-18,12,87,231,383,474,493,448,361,265,181,114,61,18,-19,-51,-80,-107,-133,-158,-183,-207,-230,-253,-277,-299,-322,-345,-367,-389,-411,-432],[-8,-12,-15,-14,-12,-9,-7,-5,-3,-3,-3,-4,-3,3,21,76,219,403,525,565,528,437,330,236,164,109,65,29,-2,-31,-57,-82,-106,-129,-152,-175,-197,-219,-241,-264,-285,-307,-329,-350,-370],[-6,-8,-7,-3,2,7,11,14,16,17,16,16,16,18,29,71,203,411,556,612,584,490,373,271,195,139,95,59,29,1,-25,-49,-72,-95,-117,-139,-161,-183,-205,-226,-248,-269,-291,-311,-332],[-3,-3,2,9,16,23,28,32,35,36,36,36,34,34,40,67,180,413,586,660,641,546,418,306,225,168,124,88,58,31,6,-17,-40,-62,-84,-105,-127,-148,-169,-191,-212,-233,-254,-275,-295],[-2,1,9,17,26,33,40,45,48,50,50,49,47,46,48,66,161,410,604,691,681,586,449,329,245,186,142,107,77,51,26,3,-19,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,5,15,25,34,43,50,56,60,62,62,61,59,56,56,67,141,403,619,720,718,624,478,350,262,202,158,123,94,68,44,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,9,20,31,42,51,59,65,69,72,72,71,69,65,63,68,124,394,631,745,751,658,505,368,276,215,171,137,108,82,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,11,23,35,47,57,65,71,76,79,79,78,75,71,67,69,112,385,638,762,775,683,524,380,286,224,180,146,117,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"6.5,1":{"d":21.723,"D":18.753,"T":8.121,"g":[[-22,-28,-33,-38,-43,-48,-52,-55,-56,-57,-55,-52,-46,-34,-11,31,101,194,281,334,346,322,274,216,157,104,58,17,-19,-51,-81,-109,-136,-161,-186,-211,-235,-259,-283,-307,-330,-354,-378,-401,-425],[-11,-14,-16,-18,-17,-15,-13,-9,-6,-3,-1,2,5,11,22,47,99,195,316,411,455,449,404,338,271,210,159,116,80,48,19,-8,-33,-57,-80,-103,-125,-147,-169,-190,-212,-234,-255,-277,-299],[-6,-7,-7,-3,2,8,15,21,25,29,32,35,37,40,46,62,98,184,322,448,517,525,484,414,339,272,216,172,134,102,74,48,24,1,-21,-43,-64,-85,-800,-800,-800,-800,-800,-800,-800],[-4,-3,1,8,17,26,34,41,46,51,54,56,58,60,64,74,101,173,318,467,556,577,540,467,384,312,253,207,169,137,109,84,60,38,16,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,2,10,21,32,43,53,61,67,72,76,79,80,81,83,88,105,160,304,481,593,630,599,522,431,352,289,241,203,171,143,118,95,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,6,17,30,43,55,65,74,81,87,91,94,95,96,96,99,110,152,289,487,617,665,640,561,464,379,313,263,225,193,165,140,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,10,23,38,52,65,77,86,94,100,105,107,109,109,108,109,115,145,270,488,638,698,679,599,495,403,334,283,244,212,184,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,14,29,45,60,74,86,96,105,111,116,119,120,120,119,117,120,140,248,486,654,727,714,633,522,424,352,299,260,228,200,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[5,17,33,50,66,80,93,104,112,119,124,127,128,128,126,123,123,137,230,482,665,746,739,658,542,439,364,310,270,238,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7,0.2":{"d":12.209,"D":9.091,"T":1.85,"g":[[-19,-41,-63,-84,-102,-118,-132,-144,-153,-156,-144,-85,103,308,400,360,190,-30,-178,-264,-320,-364,-401,-434,-465,-494,-522,-548,-572,-594,-611,-623,-627,-623,-617,-624,-661,-730,-800,-800,-800,-800,-800,-800,-800],[-15,-31,-47,-61,-74,-87,-98,-109,-119,-126,-125,-93,86,357,491,477,296,23,-139,-219,-270,-309,-343,-374,-403,-431,-458,-484,-509,-531,-552,-565,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-12,-25,-37,-48,-58,-69,-79,-89,-99,-108,-111,-93,63,382,541,545,362,49,-121,-196,-243,-280,-312,-341,-369,-396,-423,-449,-474,-494,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-11,-21,-30,-39,-48,-57,-66,-76,-86,-95,-100,-91,42,397,573,589,408,63,-110,-182,-226,-261,-292,-320,-348,-374,247,-427,-447,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-9,-16,-23,-30,-37,-45,-54,-63,-72,-82,-89,-87,16,410,604,633,456,75,-101,-168,-210,-243,-273,-300,-327,-353,-379,-409,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-13,-19,-24,-31,-37,-45,-54,-63,-73,-82,-83,-4,417,624,663,490,82,-96,-160,-200,-232,-260,-287,-314,-340,-367,-386,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-10,-14,-19,-24,-30,-38,-46,-55,-65,-75,-79,-23,424,642,689,523,87,-93,-153,-191,-222,-250,-276,-302,-327,-353,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-8,-11,-15,-19,-25,-31,-40,-49,-59,-69,-76,-39,429,656,712,551,90,-90,-147,-184,-214,-241,-267,-292,-317,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-6,-8,-11,-15,-21,-27,-35,-44,-54,-65,-73,-48,432,666,728,572,91,-88,-144,-179,-208,-235,-261,-286,-313,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7,0.4":{"d":15.456,"D":12.39,"T":3.7,"g":[[-19,-38,-57,-75,-90,-103,-113,-121,-127,-127,-118,-83,18,200,351,410,371,253,111,-5,-88,-148,-194,-232,-265,-295,-323,-350,-375,-399,-422,-443,-463,-480,-495,-508,-519,-530,-544,-567,-601,-644,-693,-743,-794],[-14,-28,-41,-52,-61,-68,-75,-81,-87,-90,-89,-73,-4,199,408,508,492,367,194,59,-29,-88,-131,-167,-198,-226,-253,-278,-302,-325,-347,-368,-388,-406,-420,-431,-435,-432,-426,-426,-444,-486,-544,-606,-666],[-11,-22,-30,-37,-43,-48,-53,-58,-63,-68,-69,-61,-15,186,436,564,565,438,242,92,2,-55,-97,-132,-161,-188,-213,-238,-261,-284,-306,-327,-347,-366,-382,-394,-398,-391,-371,-347,-346,-384,-454,-531,-607],[-9,-17,-23,-27,-30,-34,-38,-43,-47,-52,-55,-52,-19,171,452,599,613,487,274,113,21,-35,-76,-109,-138,-164,-188,-212,-235,-257,-279,-301,-321,-341,-358,-372,-378,-372,-344,-300,-277,-309,-390,-484,-548],[-7,-12,-15,-17,-18,-21,-23,-27,-32,-36,-41,-41,-21,149,466,634,662,539,307,131,39,-16,-56,-87,-115,-140,-164,-187,-210,-232,-254,-275,-296,-317,-335,-351,-361,-358,-328,-259,-203,-223,-320,-439,-507],[-6,-8,-9,-10,-10,-12,-14,-17,-21,-26,-31,-33,-21,128,474,656,695,576,329,143,50,-4,-43,-74,-101,-125,-149,-171,-194,-216,-237,-259,-280,-301,-320,-337,-350,-352,-326,-239,-151,-158,-267,-410,-800],[-4,-5,-4,-4,-3,-3,-5,-7,-11,-16,-22,-26,-19,105,480,676,726,611,351,153,60,6,-31,-61,-88,-112,-135,-157,-179,-201,-223,-244,-266,-286,-307,-325,-341,-349,-329,-230,-100,-90,-211,-388,-800],[-3,-2,0,2,3,4,3,1,-3,-8,-14,-20,-18,82,484,693,752,643,369,161,67,15,-22,-51,-77,-101,-124,-146,-168,-189,-211,-232,-254,-275,-296,-316,-332,-344,-334,-232,-56,-27,-157,-375,-800],[-2,0,3,5,7,8,8,6,2,-3,-9,-15,-16,64,486,704,770,665,383,166,72,21,-16,-45,-70,-94,-116,-138,-160,-181,-203,-224,-246,-267,-288,-310,-328,-338,-800,-800,-800,-800,-800,-800,-800]]},
"7,0.6":{"d":18.469,"D":15.451,"T":5.55,"g":[[-20,-35,-50,-64,-77,-88,-96,-102,-106,-107,-102,-87,-47,43,188,319,386,381,316,221,127,49,-12,-61,-101,-136,-166,-194,-220,-245,-268,-291,-313,-335,-356,-376,-396,-414,-433,-450,-468,-486,-507,-530,-557],[-13,-24,-34,-43,-49,-53,-56,-59,-61,-62,-62,-56,-35,27,181,364,476,498,440,331,218,128,63,13,-26,-59,-88,-114,-138,-161,-184,-205,-226,-247,-267,-286,-304,-322,-338,-352,-364,-374,-384,-395,-411],[-10,-18,-24,-28,-29,-30,-31,-32,-34,-35,-36,-34,-23,20,164,382,525,568,517,399,271,172,104,54,15,-17,-44,-70,-93,-115,-137,-157,-178,-198,-217,-236,-255,-272,-288,-302,-314,-321,-324,-326,-330],[-8,-13,-16,-17,-16,-15,-15,-15,-16,-17,-19,-18,-12,18,146,389,556,615,571,446,306,200,129,79,41,10,-17,-41,-64,-86,-106,-127,-147,-166,-186,-205,-223,-241,-258,-272,-284,-291,-292,-286,-279],[-6,-8,-8,-5,-2,0,2,3,2,1,-1,-2,1,20,124,392,585,661,626,496,341,227,154,104,66,36,10,-14,-36,-57,-77,-97,-117,-136,-155,-174,-193,-211,-228,-244,-257,-266,-266,-255,-234],[-4,-4,-2,2,7,10,13,14,15,14,12,10,10,22,106,391,603,692,664,531,365,244,170,120,83,53,27,4,-18,-38,-58,-78,-97,-116,-135,-154,-173,-191,-209,-226,-240,-250,-253,-241,-209],[-3,-1,4,10,15,20,23,25,26,25,23,20,18,25,89,387,619,721,701,565,387,260,183,133,97,68,42,20,-2,-22,-41,-61,-80,-99,-118,-137,-155,-174,-192,-209,-225,-238,-243,-233,-193],[-1,3,9,15,22,27,32,34,35,35,32,29,26,28,75,381,632,745,732,596,406,272,194,145,109,80,55,33,12,-8,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,5,12,20,27,33,37,40,42,41,39,35,31,31,66,374,640,762,755,619,420,281,202,152,116,88,63,41,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7,0.8":{"d":21.305,"D":18.335,"T":7.4,"g":[[-22,-33,-43,-53,-63,-71,-77,-82,-85,-85,-83,-75,-58,-20,52,163,274,345,363,334,276,207,141,85,37,-3,-37,-67,-95,-120,-145,-168,-190,-212,-233,-254,-275,-295,-316,-336,-356,-376,-396,-416,-437],[-13,-20,-27,-33,-36,-38,-38,-38,-37,-36,-34,-31,-22,-2,47,154,303,419,470,458,398,318,241,177,126,85,50,21,-5,-29,-52,-73,-94,-114,-134,-153,-172,-191,-210,-228,-247,-264,-282,-298,-315],[-9,-14,-17,-18,-17,-15,-12,-9,-7,-6,-4,-3,2,14,47,139,308,457,533,534,476,387,300,229,175,133,99,70,45,21,0,-21,-40,-60,-79,-97,-116,-134,-152,-170,-187,-204,-221,-237,-252],[-6,-10,-10,-7,-3,2,6,10,13,15,16,17,19,27,50,127,304,478,573,586,529,434,339,263,207,164,130,102,77,54,33,13,-6,-25,-43,-61,-79,-97,-115,-132,-150,-167,-183,-199,-214],[-4,-5,-1,5,12,19,24,29,33,35,37,37,38,42,57,113,291,495,613,639,586,483,378,297,238,194,160,132,108,86,65,46,27,9,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-1,6,14,22,30,37,42,46,49,51,51,51,53,62,105,277,505,638,676,626,518,405,319,258,214,180,152,128,106,86,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,12,21,31,40,48,54,59,62,64,64,64,63,68,99,259,511,661,710,664,552,430,338,276,231,197,169,146,124,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,7,17,28,39,49,57,64,69,73,75,75,74,73,74,94,238,514,680,739,698,582,452,355,290,245,211,184,160,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,10,21,33,44,55,64,71,77,80,82,83,81,79,78,92,220,515,693,759,723,604,467,366,300,255,221,194,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7,1":{"d":24.002,"D":21.082,"T":9.25,"g":[[-25,-32,-37,-43,-49,-54,-58,-61,-63,-63,-61,-56,-46,-28,6,62,145,233,300,330,323,291,244,194,146,104,67,34,5,-22,-46,-69,-92,-113,-134,-155,-175,-195,-215,-235,-255,-275,-296,-316,-336],[-13,-17,-20,-23,-23,-23,-21,-18,-15,-11,-8,-4,2,12,31,69,143,253,358,423,439,415,366,308,254,206,166,133,103,78,54,32,11,-8,-28,-46,-65,-83,-101,-119,-137,-155,-173,-191,-209],[-8,-10,-10,-9,-5,0,6,12,17,22,26,29,33,39,51,77,136,250,382,474,509,493,442,378,317,266,223,188,159,133,110,89,69,50,32,14,-3,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-5,-3,2,10,18,26,33,39,44,48,51,55,59,67,85,132,241,391,505,555,547,496,427,360,305,260,224,195,169,147,126,107,88,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-1,6,15,25,36,45,54,61,66,71,75,77,80,85,96,129,225,394,533,602,603,552,477,403,343,296,260,230,204,182,162,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,12,24,36,48,58,68,75,82,87,90,93,95,98,105,129,211,390,550,633,642,592,512,433,369,320,283,252,227,205,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,7,19,33,46,59,71,81,89,96,101,105,107,109,110,114,130,196,381,563,661,679,631,546,461,392,342,303,273,248,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,11,25,40,55,69,81,92,101,108,113,117,119,120,121,122,132,183,369,572,684,711,666,576,484,412,359,320,290,264,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[3,14,29,45,61,75,88,99,108,116,122,126,128,129,128,128,134,174,357,577,700,734,691,598,501,426,371,332,301,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7.5,0.2":{"d":13.424,"D":10.335,"T":2.092,"g":[[-19,-40,-62,-82,-99,-113,-125,-135,-139,-135,-104,7,211,351,374,275,96,-57,-153,-214,-258,-294,-325,-352,-378,-401,-423,-442,-458,-470,-477,-477,-473,-471,-485,-521,-578,-646,-712,-770,-800,-800,-800,-800,-800],[-15,-31,-46,-60,-71,-82,-92,-100,-107,-109,-96,-17,230,423,479,387,170,-12,-109,-166,-206,-239,-267,-293,-317,-340,-362,-382,-399,-413,-421,-418,-400,-367,-343,-360,-425,-518,-605,-659,-800,-800,-800,-800,-800],[-12,-24,-36,-46,-55,-63,-72,-80,-87,-91,-86,-32,234,461,539,456,213,9,-86,-140,-178,-208,-235,-260,-284,-306,-328,-348,-367,-383,-393,-394,-374,-321,-260,-253,-324,-445,-557,-800,-800,-800,-800,-800,-800],[-10,-20,-29,-37,-44,-51,-59,-66,-73,-79,-78,-39,232,485,579,502,242,22,-73,-124,-160,-189,-215,-239,-262,-284,-306,-326,-346,-363,-376,-380,-364,-302,-207,-175,-247,-396,-800,-800,-800,-800,-800,-800,-800],[-8,-15,-22,-27,-33,-39,-45,-52,-59,-66,-68,-45,228,508,617,551,271,32,-60,-108,-142,-170,-195,-218,-241,-263,-284,-305,-325,-344,-359,-368,-360,-295,-155,-90,-160,-349,-800,-800,-800,-800,-800,-800,-800],[-7,-12,-17,-21,-26,-31,-37,-43,-50,-57,-61,-46,222,523,642,583,292,37,-52,-98,-131,-158,-182,-205,-227,-249,-270,-291,-312,-332,-348,-358,-357,-301,-122,-28,-94,-316,-800,-800,-800,-800,-800,-800,-800],[-5,-9,-12,-16,-19,-23,-29,-35,-42,-49,-55,-47,215,536,665,614,312,42,-45,-89,-121,-147,-171,-193,-215,-237,-258,-279,-300,-320,-340,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-7,-9,-11,-14,-17,-22,-28,-35,-42,-49,-46,206,546,684,641,330,44,-40,-82,-113,-138,-161,-184,-205,-227,-248,-269,-290,-310,-327,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-5,-6,-8,-10,-13,-17,-23,-30,-37,-45,-46,199,553,697,660,344,46,-36,-78,-107,-132,-155,-177,-198,-220,-241,-262,-284,-306,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7.5,0.4":{"d":17.003,"D":13.972,"T":4.185,"g":[[-20,-38,-57,-75,-90,-102,-112,-118,-121,-117,-98,-41,93,260,364,379,311,195,82,-4,-66,-113,-150,-182,-209,-234,-257,-279,-299,-318,-335,-350,-364,-375,-385,-393,-403,-417,-438,-467,-503,-543,-585,-627,-800],[-14,-28,-41,-53,-61,-68,-74,-79,-82,-83,-75,-43,71,286,440,488,428,292,155,59,-5,-51,-87,-116,-142,-165,-187,-207,-227,-245,-262,-278,-292,-302,-308,-309,-305,-300,-303,-321,-355,-401,-451,-499,-542],[-11,-22,-31,-38,-43,-47,-51,-55,-59,-61,-58,-39,52,292,481,551,500,351,196,92,27,-17,-51,-79,-104,-126,-147,-167,-186,-205,-222,-238,-253,-264,-272,-272,-262,-243,-226,-229,-262,-315,-375,-430,-477],[-9,-17,-23,-27,-30,-33,-36,-39,-42,-45,-45,-33,38,292,506,593,550,393,222,113,48,4,-29,-56,-80,-101,-122,-141,-160,-179,-196,-213,-228,-241,-250,-251,-241,-213,-178,-165,-193,-255,-326,-388,-438],[-7,-12,-15,-17,-18,-19,-21,-23,-26,-29,-31,-25,25,287,530,635,602,437,247,132,68,25,-7,-33,-56,-77,-97,-116,-135,-153,-171,-188,-204,-218,-229,-234,-226,-193,-135,-96,-117,-190,-279,-350,-402],[-6,-9,-10,-10,-9,-10,-10,-12,-15,-18,-21,-18,18,280,545,663,638,468,263,145,80,38,7,-18,-41,-61,-81,-100,-118,-136,-154,-171,-188,-203,-216,-224,-219,-187,-111,-47,-59,-143,-248,-327,-381],[-4,-5,-5,-3,-2,-1,-1,-2,-5,-8,-11,-12,13,271,558,688,672,498,278,155,91,50,20,-5,-27,-47,-66,-85,-103,-121,-139,-157,-174,-190,-204,-215,-215,-187,-96,0,1,-95,-222,-308,-362],[-3,-2,0,2,5,7,7,6,4,1,-3,-6,10,260,568,709,701,525,290,164,100,60,30,6,-16,-36,-55,-73,-91,-109,-127,-144,-162,-179,-194,-207,-212,-192,-90,42,57,-49,-201,-295,-348],[-2,0,3,6,9,12,13,12,10,7,2,-2,9,250,575,724,722,545,299,169,106,66,37,13,-8,-28,-47,-65,-83,-101,-118,-136,-154,-171,-188,-202,-210,-198,-92,72,99,-13,-188,-287,-340]]},
"7.5,0.6":{"d":20.314,"D":17.334,"T":6.277,"g":[[-21,-36,-52,-66,-79,-89,-98,-103,-106,-105,-96,-72,-15,97,234,332,367,339,269,186,111,50,2,-38,-70,-99,-124,-147,-169,-190,-209,-228,-246,-263,-280,-296,-311,-326,-340,-355,-371,-389,-409,-433,-459],[-14,-25,-36,-45,-52,-56,-59,-61,-62,-62,-58,-47,-13,80,249,397,468,457,384,285,196,128,77,37,5,-22,-46,-67,-88,-107,-125,-143,-160,-176,-192,-206,-220,-232,-243,-252,-260,-268,-278,-292,-313],[-11,-19,-26,-30,-32,-33,-34,-34,-35,-35,-34,-28,-7,65,246,429,526,531,457,345,245,171,118,79,48,22,-1,-22,-42,-60,-78,-95,-111,-127,-143,-158,-171,-184,-194,-201,-206,-207,-208,-213,-226],[-8,-14,-18,-19,-19,-18,-17,-16,-16,-16,-16,-13,1,56,237,447,564,581,507,386,277,199,145,106,75,50,27,7,-12,-30,-47,-64,-80,-96,-112,-126,-140,-153,-164,-172,-175,-173,-167,-162,-167],[-6,-9,-10,-8,-5,-2,0,2,3,3,2,3,11,49,221,463,601,632,561,429,308,226,171,132,102,77,55,35,17,0,-17,-33,-49,-65,-81,-96,-110,-124,-136,-145,-149,-146,-133,-115,-106],[-5,-6,-3,0,5,9,12,14,15,16,15,15,19,46,205,471,625,667,599,459,329,243,187,149,119,94,73,54,36,19,3,-13,-29,-45,-61,-76,-91,-105,-117,-128,-134,-132,-116,-88,-64],[-3,-2,2,8,13,19,23,26,27,28,27,26,27,45,185,476,647,699,635,488,348,259,202,164,134,110,90,71,53,37,20,4,-11,-27,-42,-58,-73,-87,-101,-113,-121,-121,-106,-68,-26],[-1,2,7,14,21,27,32,35,37,38,37,35,34,45,164,480,665,727,668,514,365,271,214,176,147,123,103,84,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,4,11,19,26,33,38,42,44,45,44,42,40,46,147,481,677,747,691,533,376,280,222,184,155,132,112,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7.5,0.8":{"d":23.415,"D":20.497,"T":8.369,"g":[[-24,-36,-46,-57,-66,-74,-81,-86,-88,-88,-83,-72,-47,4,91,200,290,335,333,296,240,182,128,83,45,13,-16,-41,-64,-85,-106,-125,-144,-162,-180,-197,-214,-231,-248,-265,-282,-299,-316,-333,-352],[-14,-22,-30,-36,-41,-43,-44,-44,-43,-41,-38,-32,-18,12,82,208,340,423,446,416,354,285,223,173,133,99,72,47,26,6,-13,-31,-48,-65,-81,-97,-113,-128,-143,-158,-172,-186,-200,-213,-226],[-10,-16,-20,-22,-22,-20,-18,-15,-12,-10,-8,-4,4,23,75,199,360,472,514,492,426,348,279,225,182,149,121,97,76,57,39,22,6,-10,-26,-41,-56,-71,-85,-100,-113,-127,-139,-151,-162],[-7,-11,-13,-11,-8,-3,1,5,8,11,13,15,20,33,73,186,367,503,560,545,477,391,316,258,215,181,153,130,109,91,73,57,41,26,11,-4,-19,-34,-48,-62,-76,-89,-101,-113,-123],[-5,-6,-4,1,7,14,20,25,29,32,34,36,39,47,73,169,369,531,606,600,530,436,353,291,246,212,185,162,142,124,107,91,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-2,2,10,18,25,32,38,43,46,49,50,52,57,75,155,366,548,637,638,568,467,378,313,267,232,205,183,163,145,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,2,9,18,27,36,44,51,56,60,63,64,65,67,79,141,358,562,666,675,605,497,401,333,285,251,224,201,182,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,5,14,25,36,45,54,62,67,72,74,75,76,76,83,129,348,573,690,707,638,523,421,349,301,266,239,217,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,8,18,30,41,52,61,69,75,80,82,83,83,82,86,121,338,580,706,730,662,542,434,361,311,276,249,227,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"7.5,1":{"d":26.367,"D":23.509,"T":10.462,"g":[[-27,-35,-42,-48,-53,-59,-63,-67,-68,-68,-65,-59,-45,-21,22,90,174,249,296,309,293,259,217,174,136,101,71,44,20,-3,-23,-43,-62,-80,-98,-115,-132,-150,-167,-184,-201,-218,-235,-252,-270],[-15,-20,-24,-27,-29,-30,-28,-26,-23,-20,-16,-10,-2,12,39,91,181,288,371,412,410,378,331,282,238,200,168,141,117,96,76,58,41,24,8,-7,-23,-38,-53,-68,-84,-99,-114,-128,-143],[-9,-12,-14,-14,-11,-7,-2,3,8,13,17,22,28,37,54,92,174,297,408,471,483,454,403,349,300,259,225,197,173,152,133,116,100,84,69,54,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-6,-8,-7,-3,3,10,17,24,30,36,40,45,49,55,68,96,166,295,428,510,533,508,454,394,341,297,262,234,210,189,171,154,138,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-3,2,9,19,28,38,46,53,59,64,68,72,76,84,103,157,286,444,547,584,564,508,441,382,336,299,270,246,226,207,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,1,8,19,30,41,51,60,68,75,80,85,88,91,97,110,151,275,450,571,620,604,545,474,411,361,324,294,270,249,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,5,15,27,40,53,64,74,83,90,96,100,103,106,109,117,147,259,453,592,652,642,582,505,437,385,346,315,291,271,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,9,21,35,49,63,75,86,95,103,109,113,116,118,120,124,145,242,451,609,680,676,615,532,459,404,364,333,309,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[2,12,25,40,56,70,83,94,103,111,118,122,125,127,127,130,145,227,448,620,700,700,639,552,475,418,376,345,321,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"8,0.2":{"d":14.698,"D":11.639,"T":2.351,"g":[[-19,-40,-61,-81,-97,-111,-121,-128,-128,-115,-61,90,266,351,324,199,49,-59,-128,-176,-212,-241,-267,-290,-310,-328,-344,-357,-365,-369,-368,-364,-365,-377,-408,-453,-507,-561,-612,-657,-697,-736,-767,-791,-800],[-15,-30,-46,-59,-70,-79,-88,-94,-98,-94,-65,73,308,438,433,293,107,-13,-81,-126,-159,-186,-210,-231,-251,-270,-286,-300,-310,-314,-309,-291,-264,-247,-261,-311,-382,-452,-510,-558,-598,-800,-800,-800,-800],[-12,-24,-35,-45,-53,-60,-67,-74,-79,-79,-62,54,329,486,499,353,138,10,-56,-98,-129,-155,-178,-198,-218,-236,-253,-268,-280,-287,-284,-263,-218,-170,-165,-218,-308,-395,-460,-508,-800,-800,-800,-800,-800],[-10,-20,-28,-35,-42,-48,-54,-60,-65,-67,-57,38,340,518,543,394,156,24,-41,-80,-110,-135,-157,-177,-196,-215,-232,-248,-261,-270,-271,-252,-196,-121,-95,-149,-258,-361,-431,-483,-506,-800,-800,-800,-800],[-8,-15,-21,-26,-31,-35,-40,-46,-51,-55,-50,20,350,548,587,438,173,37,-26,-63,-92,-115,-136,-156,-175,-193,-211,-227,-242,-254,-259,-245,-186,-73,-18,-71,-208,-333,-405,-800,-800,-800,-800,-800,-800],[-7,-12,-16,-20,-23,-27,-31,-36,-41,-46,-45,8,355,567,617,469,184,44,-16,-52,-79,-102,-123,-142,-161,-179,-197,-214,-230,-243,-251,-244,-187,-43,38,-12,-173,-318,-391,-800,-800,-800,-800,-800,-800],[-5,-9,-11,-14,-16,-19,-23,-27,-32,-38,-39,-2,359,585,644,499,192,51,-8,-42,-69,-91,-111,-130,-149,-167,-184,-202,-218,-233,-244,-243,-195,-18,92,47,-140,-308,-380,-800,-800,-800,-800,-800,-800],[-4,-6,-8,-9,-10,-12,-15,-20,-25,-31,-34,-10,362,599,667,526,199,56,-1,-34,-60,-81,-101,-120,-138,-156,-174,-192,-209,-225,-238,-242,-207,2,141,102,-111,-304,-800,-800,-800,-800,-800,-800,-800],[-3,-4,-5,-5,-6,-8,-11,-15,-20,-26,-30,-14,363,609,683,545,204,59,4,-29,-54,-75,-95,-113,-131,-149,-167,-185,-202,-219,-234,-242,-219,14,176,144,-88,-303,-800,-800,-800,-800,-800,-800,-800]]},
"8,0.4":{"d":18.618,"D":15.621,"T":4.702,"g":[[-20,-39,-58,-75,-90,-102,-111,-117,-117,-109,-79,0,146,285,352,337,258,156,67,1,-49,-87,-118,-144,-167,-188,-207,-224,-240,-254,-267,-278,-287,-294,-301,-309,-321,-339,-363,-392,-426,-461,-800,-800,-800],[-15,-29,-42,-54,-63,-70,-75,-79,-80,-78,-63,-12,139,330,441,449,365,241,136,63,12,-25,-54,-79,-100,-120,-138,-154,-170,-184,-197,-207,-215,-219,-218,-214,-210,-211,-225,-252,-289,-329,-369,-800,-800],[-12,-22,-32,-39,-44,-48,-52,-54,-57,-57,-49,-15,123,351,490,517,434,292,174,97,47,11,-18,-41,-62,-81,-98,-114,-130,-144,-157,-169,-178,-182,-180,-171,-154,-140,-141,-164,-205,-253,-299,-340,-800],[-10,-18,-24,-29,-31,-34,-36,-38,-40,-41,-37,-14,107,361,523,563,482,327,198,118,68,33,6,-17,-37,-55,-72,-88,-104,-118,-132,-144,-154,-160,-160,-149,-124,-95,-82,-100,-146,-202,-255,-299,-800],[-8,-13,-16,-18,-18,-19,-20,-22,-23,-25,-24,-10,88,369,554,610,532,362,221,139,89,55,29,7,-12,-30,-47,-63,-78,-93,-107,-120,-131,-139,-142,-132,-103,-55,-20,-29,-82,-151,-213,-261,-800],[-6,-9,-10,-10,-10,-9,-9,-10,-12,-14,-14,-5,73,371,574,641,568,387,236,152,103,69,44,22,4,-14,-30,-46,-61,-76,-90,-104,-116,-126,-130,-124,-95,-33,24,24,-35,-117,-186,-237,-800],[-4,-6,-5,-3,-2,0,1,0,-1,-3,-5,0,59,372,592,671,602,411,249,164,115,82,57,36,18,1,-15,-30,-46,-60,-75,-89,-102,-113,-121,-119,-93,-19,65,78,13,-86,-164,-217,-800],[-3,-3,-1,2,5,8,9,9,8,6,3,5,48,371,606,695,632,432,260,173,125,93,68,48,30,13,-2,-18,-33,-48,-62,-77,-91,-103,-113,-115,-95,-13,101,128,57,-60,-147,-202,-800],[-2,-1,3,6,10,13,15,16,15,12,9,9,40,370,616,713,654,447,267,179,131,100,76,56,38,22,6,-9,-24,-39,-54,-69,-83,-96,-107,-113,-99,-15,126,166,91,-42,-137,-192,-800]]},
"8,0.6":{"d":22.226,"D":19.292,"T":7.053,"g":[[-22,-38,-53,-68,-80,-91,-99,-105,-107,-103,-90,-56,17,136,254,325,336,297,230,160,99,50,11,-22,-49,-73,-94,-114,-132,-149,-165,-180,-195,-209,-222,-234,-246,-258,-271,-285,-300,-318,-338,-800,-800],[-15,-26,-38,-47,-55,-59,-63,-64,-65,-63,-57,-39,10,128,288,403,442,412,336,251,180,126,85,53,27,4,-16,-34,-51,-67,-82,-96,-110,-123,-135,-145,-155,-163,-170,-176,-182,-191,-203,-220,-242],[-11,-20,-28,-33,-36,-37,-37,-38,-37,-36,-33,-23,10,112,299,445,507,484,403,306,227,170,128,96,70,48,29,11,-5,-20,-34,-48,-62,-75,-86,-97,-107,-114,-119,-122,-122,-122,-126,-137,-156],[-9,-16,-20,-22,-22,-21,-20,-19,-19,-18,-16,-10,13,99,300,471,549,535,450,344,258,198,155,124,98,77,58,41,26,11,-3,-17,-30,-43,-55,-66,-76,-84,-90,-91,-88,-82,-77,-81,-96],[-7,-11,-12,-10,-8,-5,-2,0,1,2,2,6,20,85,296,495,592,588,500,382,289,225,182,151,126,105,87,71,56,41,27,14,1,-12,-24,-36,-47,-56,-62,-64,-60,-48,-32,-23,-33],[-5,-7,-5,-2,2,6,10,12,14,15,16,17,26,76,289,510,621,625,536,409,309,243,200,168,144,124,106,90,75,61,48,34,21,8,-4,-16,-27,-37,-45,-48,-44,-29,-5,16,14],[-4,-3,1,6,11,16,21,24,27,28,28,28,33,69,278,522,648,661,570,434,327,259,216,184,160,141,123,108,93,79,66,53,40,27,14,2,-10,-20,-29,-35,-33,-18,16,52,60],[-2,0,6,12,19,25,31,35,37,39,38,38,40,64,264,531,670,691,601,455,342,273,229,198,174,154,138,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,9,17,25,31,37,42,45,46,46,45,45,62,252,537,685,713,623,471,353,282,237,206,183,164,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"8,0.8":{"d":25.614,"D":22.743,"T":9.404,"g":[[-25,-38,-49,-60,-69,-78,-84,-89,-91,-90,-84,-68,-36,26,119,217,286,313,300,260,211,161,118,80,49,22,-2,-23,-43,-61,-78,-94,-110,-125,-140,-155,-169,-184,-198,-212,-226,-241,-256,-272,-289],[-16,-24,-32,-39,-45,-48,-50,-50,-49,-46,-42,-33,-15,27,114,241,351,409,413,375,317,259,209,168,135,108,85,64,46,29,14,-1,-16,-29,-43,-56,-69,-81,-93,-105,-117,-128,-138,-149,-160],[-11,-17,-23,-26,-27,-26,-24,-21,-19,-16,-13,-7,4,32,104,242,382,465,483,448,385,319,263,220,185,158,135,115,98,82,67,53,39,26,13,0,-12,-24,-36,-47,-57,-67,-76,-85,-93],[-8,-13,-15,-15,-13,-9,-5,-1,2,5,8,12,20,39,96,236,399,502,532,500,432,360,299,253,218,191,168,149,131,116,101,88,75,62,49,37,25,13,2,-9,-20,-29,-38,-46,-52],[-6,-8,-7,-3,3,9,14,19,24,27,30,33,37,50,91,222,411,537,582,555,483,402,336,287,251,223,200,181,165,150,136,123,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-4,-4,0,6,13,21,27,33,38,42,45,47,51,59,89,208,416,560,617,594,518,431,360,309,272,244,222,203,187,172,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-2,0,6,14,23,32,40,47,52,56,59,61,63,68,89,192,418,581,649,632,552,458,382,329,292,264,241,223,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,12,22,32,41,50,58,64,69,72,74,75,77,90,175,417,597,677,665,583,482,401,346,308,279,257,239,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,6,16,27,38,48,58,66,72,77,80,82,82,83,92,162,414,608,696,689,605,499,414,358,319,290,268,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]},
"8,1":{"d":28.829,"D":26.027,"T":11.755,"g":[[-29,-39,-46,-52,-58,-63,-68,-71,-73,-73,-69,-61,-44,-14,37,109,188,249,281,283,262,229,193,157,125,96,71,48,28,9,-9,-26,-42,-57,-72,-87,-102,-117,-131,-146,-161,-176,-191,-206,-221],[-17,-22,-27,-31,-34,-36,-36,-34,-32,-28,-24,-17,-7,12,47,111,207,302,366,389,377,343,301,260,224,193,167,144,124,106,90,75,60,46,33,19,6,-6,-19,-32,-45,-57,-70,-82,-95],[-11,-14,-17,-18,-17,-14,-10,-5,-1,4,9,14,21,33,57,108,204,322,411,453,450,416,370,324,284,251,223,200,181,163,147,133,119,106,93,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-7,-10,-10,-8,-3,3,9,16,22,27,32,37,42,51,68,108,197,329,439,496,501,468,418,367,324,289,261,238,218,201,185,171,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-5,-5,-2,4,12,21,30,38,45,51,56,61,65,71,82,110,186,330,464,540,555,523,469,413,365,328,298,275,255,238,223,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-3,-1,5,13,24,34,44,53,61,67,73,78,82,86,94,114,177,325,478,569,592,563,505,444,393,354,323,300,280,263,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[-1,3,11,22,34,46,57,67,76,83,89,94,97,101,106,119,168,315,489,595,628,601,539,473,419,377,346,322,302,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[0,6,17,30,44,57,69,79,88,96,103,107,111,113,116,125,161,301,496,617,659,635,570,499,440,397,365,341,321,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800],[1,9,22,36,50,64,77,88,98,106,112,117,120,122,124,130,157,288,499,631,681,659,592,517,456,411,378,353,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800,-800]]}},"mach":[{"M":1.3,"Te":232.4,"delta":5.566,"first":[0.01841,0.12,52.91],"flat":[0.01295,0.12],"sec":[0,0]},{"M":1.6,"Te":205.7,"delta":5.91,"first":[0.01701,0.12,55.11],"flat":[0.005997,0.12],"sec":[0,0]},{"M":2,"Te":172.8,"delta":6.487,"first":[0.01636,0.12,64.17],"flat":[0.001553,0.1],"sec":[0,0]},{"M":2.5,"Te":138.2,"delta":7.404,"first":[0.01672,0.12,66.55],"flat":[0.000462,0.12],"sec":[0,0]},{"M":3,"Te":111.1,"delta":8.561,"first":[0.01735,0.14,69],"flat":[0.001058,0.32],"sec":[0,0]},{"M":3.5,"Te":90.14,"delta":9.974,"first":[0.0182,0.16,70.81],"flat":[0.002591,0.46],"sec":[0,0]},{"M":4,"Te":74.05,"delta":11.65,"first":[0.02045,0.36,63.89],"flat":[0.004508,0.64],"sec":[0.02951,2.92]},{"M":4.5,"Te":61.58,"delta":13.62,"first":[0.02271,0.42,65.04],"flat":[0.006626,0.86],"sec":[0.05174,2.7]},{"M":5,"Te":51.83,"delta":15.89,"first":[0.0248,0.58,61.18],"flat":[0.008692,1.08],"sec":[0.06397,2.54]},{"M":5.5,"Te":50,"delta":18.06,"first":[0.02526,0.64,61.8],"flat":[0.009645,1.24],"sec":[0.06812,2.44]},{"M":6,"Te":50,"delta":20.26,"first":[0.02496,0.68,62.24],"flat":[0.009987,1.34],"sec":[0.06862,2.36]},{"M":7,"Te":50,"delta":24.99,"first":[0.02453,1.14,53.7],"flat":[0.009326,1.34],"sec":[0.06507,2.24]},{"M":8,"Te":50,"delta":30.13,"first":[0.02327,1.28,54.2],"flat":[0.007767,1.34],"sec":[0.05919,2.18]},{"M":9,"Te":50,"delta":35.63,"first":[0.0214,1.4,54.56],"flat":[0.005955,1.34],"sec":[0.05274,2.12]},{"M":10,"Te":50,"delta":41.46,"first":[0.01927,1.5,54.83],"flat":[0.004192,1.34],"sec":[0.0465,2.1]}],"cone":{"M":5.585,"Te":72,"Pr":0.7,"d":17.169,"F":[0.5,0.6,0.64,0.68,0.7,0.72,0.74,0.76,0.78,0.8,0.85,0.9,1,1.1,1.2,1.35,1.5,1.75,2],"R":[300,20,111],"N":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.03,0.04,0.05,0.06,0.08,0.1,0.12,0.14,0.16,0.18,0.21,0.23,0.26,0.29,0.32,0.35,0.38,0.41,0.45,0.48,0.52,0.55,0.59,0.63,0.66,0.7,0.74,0.78,0.82,0.86,0.9,0.94,0.98,1.02,1.06,1.1,1.14,1.18,1.22,1.26,1.31,1.35,1.39,1.43,1.47,1.51,1.54,1.58,1.62,1.66,1.7,1.73,1.77,1.81,1.84,1.88,1.91,1.94,1.98,2.01,2.04,2.07,2.1,2.13,2.16,2.18,2.21,2.24,2.26,2.29,2.31,2.34,2.36,2.39,2.42,2.44,2.47,2.5,2.54,2.57,2.62,2.67,2.73,2.81,2.91],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.02,0.03,0.05,0.06,0.08,0.09,0.11,0.13,0.16,0.18,0.2,0.23,0.25,0.28,0.31,0.34,0.37,0.4,0.43,0.46,0.49,0.52,0.55,0.59,0.62,0.65,0.69,0.72,0.75,0.79,0.82,0.85,0.88,0.92,0.95,0.98,1.01,1.04,1.07,1.1,1.13,1.16,1.19,1.21,1.24,1.27,1.29,1.32,1.34,1.36,1.39,1.41,1.43,1.46,1.48,1.5,1.53,1.55,1.58,1.61,1.65,1.69,1.74,1.81,1.89,2,2.14,2.32,2.53,2.78,3.07,3.4,3.75,4.13,4.53,4.95,5.39,5.84,6.3,6.77,7.25,7.73,8.2,8.68,9.15,9.61,10.05],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.03,0.04,0.05,0.07,0.08,0.1,0.12,0.14,0.16,0.19,0.21,0.24,0.26,0.29,0.31,0.34,0.37,0.4,0.43,0.46,0.49,0.52,0.55,0.58,0.61,0.64,0.67,0.7,0.73,0.76,0.79,0.81,0.84,0.87,0.9,0.92,0.95,0.98,1,1.03,1.05,1.07,1.09,1.12,1.14,1.16,1.18,1.2,1.22,1.25,1.27,1.3,1.33,1.36,1.4,1.44,1.5,1.58,1.68,1.8,1.97,2.17,2.42,2.7,3.02,3.37,3.74,4.14,4.56,5,5.45,5.91,6.38,6.85,7.32,7.79,8.25,8.71,9.15,9.58,9.99,10.38,10.75,11.09,11.41,11.7,11.97],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.03,0.04,0.06,0.07,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.24,0.26,0.29,0.31,0.34,0.37,0.39,0.42,0.45,0.47,0.5,0.53,0.56,0.58,0.61,0.64,0.66,0.69,0.71,0.74,0.76,0.78,0.81,0.83,0.85,0.87,0.89,0.91,0.93,0.95,0.97,0.99,1.02,1.04,1.06,1.09,1.12,1.15,1.2,1.25,1.32,1.42,1.54,1.71,1.91,2.15,2.43,2.75,3.1,3.48,3.88,4.3,4.74,5.19,5.65,6.11,6.58,7.04,7.5,7.95,8.39,8.81,9.22,9.6,9.96,10.29,10.6,10.87,11.12,11.35,11.55,11.72,11.87,12.01,12.12,12.22],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.03,0.05,0.06,0.07,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.24,0.26,0.28,0.31,0.33,0.36,0.39,0.41,0.44,0.46,0.49,0.51,0.54,0.56,0.59,0.61,0.64,0.66,0.68,0.71,0.73,0.75,0.77,0.79,0.81,0.83,0.85,0.87,0.89,0.91,0.93,0.95,0.98,1,1.04,1.08,1.13,1.19,1.28,1.39,1.54,1.73,1.96,2.24,2.55,2.89,3.26,3.66,4.07,4.51,4.96,5.41,5.87,6.34,6.8,7.25,7.7,8.13,8.55,8.94,9.32,9.67,9.99,10.28,10.55,10.79,11,11.18,11.34,11.49,11.61,11.72,11.81,11.88,11.95,12],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.02,0.03,0.05,0.06,0.08,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.23,0.26,0.28,0.3,0.33,0.35,0.38,0.4,0.43,0.45,0.47,0.5,0.52,0.54,0.57,0.59,0.61,0.63,0.65,0.67,0.69,0.71,0.73,0.75,0.77,0.79,0.81,0.83,0.85,0.87,0.89,0.92,0.96,1,1.06,1.14,1.24,1.37,1.54,1.75,2.01,2.3,2.63,2.99,3.38,3.79,4.22,4.66,5.11,5.57,6.03,6.49,6.94,7.39,7.82,8.23,8.62,8.99,9.33,9.65,9.94,10.2,10.43,10.63,10.81,10.96,11.1,11.21,11.31,11.4,11.47,11.52,11.57,11.61,11.63,11.65],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.03,0.04,0.05,0.06,0.08,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.23,0.25,0.27,0.3,0.32,0.34,0.37,0.39,0.41,0.43,0.46,0.48,0.5,0.52,0.54,0.56,0.58,0.6,0.62,0.64,0.66,0.67,0.69,0.71,0.73,0.75,0.77,0.79,0.82,0.85,0.89,0.93,1,1.08,1.19,1.34,1.53,1.76,2.03,2.34,2.69,3.06,3.46,3.88,4.32,4.76,5.21,5.67,6.13,6.58,7.02,7.45,7.86,8.26,8.63,8.97,9.28,9.57,9.82,10.05,10.25,10.43,10.58,10.71,10.82,10.92,11,11.06,11.12,11.16,11.19,11.21,11.22,11.23,11.22,11.21],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.03,0.04,0.05,0.06,0.08,0.09,0.11,0.13,0.14,0.16,0.18,0.2,0.22,0.25,0.27,0.29,0.31,0.33,0.35,0.37,0.4,0.42,0.44,0.46,0.48,0.5,0.51,0.53,0.55,0.57,0.59,0.6,0.62,0.64,0.65,0.67,0.69,0.72,0.74,0.77,0.81,0.86,0.93,1.02,1.14,1.3,1.5,1.75,2.03,2.35,2.71,3.09,3.5,3.92,4.36,4.81,5.26,5.72,6.17,6.61,7.04,7.46,7.85,8.22,8.57,8.89,9.18,9.44,9.67,9.87,10.04,10.19,10.32,10.44,10.53,10.61,10.67,10.72,10.76,10.79,10.81,10.82,10.82,10.81,10.8,10.77,10.74,10.71],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.03,0.04,0.05,0.06,0.08,0.09,0.11,0.12,0.14,0.16,0.18,0.2,0.22,0.24,0.26,0.28,0.3,0.32,0.34,0.36,0.38,0.4,0.42,0.43,0.45,0.47,0.49,0.5,0.52,0.54,0.55,0.57,0.58,0.6,0.62,0.64,0.67,0.7,0.74,0.79,0.86,0.96,1.08,1.25,1.46,1.71,2,2.33,2.69,3.08,3.49,3.92,4.36,4.81,5.26,5.71,6.15,6.59,7.01,7.41,7.79,8.14,8.47,8.77,9.03,9.27,9.48,9.65,9.81,9.94,10.06,10.15,10.23,10.29,10.35,10.38,10.41,10.43,10.44,10.44,10.43,10.41,10.39,10.35,10.31,10.27,10.21,10.16],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.03,0.04,0.05,0.06,0.07,0.09,0.1,0.12,0.14,0.15,0.17,0.19,0.21,0.23,0.25,0.27,0.28,0.3,0.32,0.34,0.36,0.37,0.39,0.41,0.42,0.44,0.46,0.47,0.49,0.5,0.52,0.54,0.55,0.58,0.6,0.63,0.67,0.72,0.79,0.89,1.01,1.18,1.39,1.65,1.95,2.28,2.64,3.04,3.45,3.88,4.32,4.76,5.21,5.66,6.09,6.52,6.93,7.32,7.69,8.02,8.33,8.61,8.86,9.07,9.26,9.42,9.56,9.68,9.78,9.86,9.93,9.98,10.02,10.05,10.07,10.08,10.08,10.07,10.05,10.02,9.99,9.95,9.9,9.85,9.78,9.72,9.64,9.56],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.02,0.03,0.04,0.05,0.07,0.08,0.09,0.11,0.12,0.14,0.15,0.17,0.18,0.2,0.22,0.23,0.25,0.26,0.27,0.29,0.3,0.32,0.33,0.34,0.35,0.37,0.38,0.4,0.42,0.44,0.47,0.5,0.54,0.6,0.69,0.8,0.96,1.16,1.4,1.69,2.02,2.38,2.77,3.17,3.6,4.03,4.47,4.92,5.35,5.78,6.19,6.58,6.95,7.29,7.6,7.87,8.12,8.33,8.52,8.68,8.81,8.92,9.01,9.09,9.15,9.19,9.22,9.24,9.25,9.25,9.24,9.23,9.2,9.16,9.12,9.07,9.01,8.95,8.88,8.8,8.72,8.63,8.53,8.43,8.32,8.2,8.08,7.96],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.03,0.04,0.05,0.06,0.07,0.08,0.09,0.1,0.12,0.13,0.14,0.15,0.16,0.18,0.19,0.2,0.21,0.22,0.23,0.24,0.25,0.27,0.28,0.3,0.32,0.34,0.38,0.42,0.48,0.57,0.69,0.85,1.06,1.32,1.62,1.95,2.32,2.71,3.12,3.55,3.98,4.42,4.85,5.27,5.67,6.06,6.42,6.75,7.05,7.32,7.55,7.75,7.92,8.07,8.19,8.28,8.36,8.43,8.47,8.51,8.53,8.53,8.53,8.52,8.5,8.47,8.43,8.38,8.33,8.27,8.2,8.12,8.04,7.95,7.85,7.75,7.64,7.52,7.4,7.27,7.14,7,6.85,6.7,6.54,6.38,6.21],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.02,0.02,0.03,0.03,0.04,0.05,0.05,0.06,0.06,0.07,0.08,0.08,0.09,0.1,0.11,0.12,0.13,0.16,0.18,0.22,0.28,0.37,0.49,0.66,0.87,1.14,1.45,1.79,2.16,2.56,2.97,3.39,3.81,4.23,4.63,5.02,5.38,5.71,6.01,6.27,6.5,6.69,6.85,6.98,7.09,7.18,7.24,7.29,7.32,7.34,7.34,7.34,7.32,7.29,7.25,7.2,7.15,7.08,7.01,6.93,6.84,6.74,6.64,6.53,6.41,6.29,6.16,6.02,5.87,5.72,5.56,5.4,5.23,5.05,4.86,4.67,4.48,4.27,4.06,3.84,3.62,3.39,3.15,2.91,2.66,2.4],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.01,0.01,0.02,0.03,0.04,0.06,0.1,0.15,0.22,0.33,0.49,0.69,0.95,1.25,1.6,1.97,2.36,2.76,3.17,3.58,3.97,4.35,4.7,5.01,5.3,5.54,5.75,5.92,6.06,6.18,6.26,6.33,6.37,6.4,6.41,6.41,6.39,6.37,6.33,6.28,6.22,6.16,6.08,6,5.9,5.8,5.69,5.57,5.45,5.31,5.17,5.03,4.87,4.71,4.54,4.36,4.18,3.98,3.78,3.58,3.37,3.15,2.92,2.68,2.44,2.19,1.94,1.67,1.4,1.13,0.84,0.55,0.26,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.03,0.05,0.09,0.16,0.26,0.4,0.6,0.85,1.15,1.49,1.85,2.24,2.63,3.03,3.42,3.79,4.13,4.45,4.72,4.96,5.15,5.31,5.44,5.54,5.61,5.66,5.69,5.7,5.69,5.68,5.65,5.6,5.55,5.48,5.41,5.32,5.23,5.13,5.01,4.89,4.77,4.63,4.48,4.33,4.17,4,3.82,3.63,3.44,3.24,3.03,2.81,2.59,2.36,2.11,1.87,1.61,1.35,1.08,0.8,0.51,0.22,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.02,0.05,0.11,0.2,0.33,0.53,0.77,1.07,1.4,1.76,2.14,2.52,2.89,3.24,3.57,3.86,4.11,4.32,4.49,4.62,4.71,4.78,4.82,4.84,4.84,4.83,4.8,4.75,4.7,4.63,4.54,4.45,4.35,4.24,4.11,3.98,3.84,3.69,3.53,3.36,3.18,2.99,2.8,2.59,2.38,2.16,1.92,1.68,1.44,1.18,0.91,0.64,0.35,0.06,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.02,0.06,0.13,0.25,0.42,0.66,0.94,1.26,1.61,1.97,2.33,2.68,3,3.29,3.54,3.74,3.89,4.01,4.09,4.14,4.17,4.17,4.16,4.12,4.07,4.01,3.93,3.84,3.74,3.62,3.5,3.36,3.22,3.06,2.89,2.72,2.53,2.33,2.13,1.91,1.68,1.45,1.2,0.95,0.68,0.41,0.12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.01,0.03,0.1,0.21,0.38,0.61,0.89,1.21,1.54,1.88,2.2,2.49,2.74,2.94,3.1,3.21,3.28,3.31,3.32,3.3,3.26,3.2,3.13,3.04,2.93,2.82,2.68,2.54,2.38,2.21,2.03,1.84,1.64,1.42,1.19,0.95,0.7,0.44,0.17,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.03,0.11,0.25,0.45,0.7,1,1.31,1.62,1.91,2.16,2.36,2.51,2.61,2.67,2.69,2.68,2.64,2.58,2.5,2.4,2.28,2.15,2.01,1.85,1.67,1.48,1.28,1.07,0.84,0.6,0.18,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]]}};
// sealed 952ac16a590831c2

/* ---------- growth of second-mode waves from the table in growth.js: interpolation, N factors, cooled and porous strips ---------- */
/* M and w are taken at the nearest value of the table. R = sqrt(Re_x) of the plate; on a sharp cone Re_x = 3 R² (Mangler). F = omega nu_e/u_e² */
const WAVES = (() => {
  const { log, exp, sqrt, min, max, abs, floor } = Math, G = GROWTH, near = (l, v) => l.reduce((a, b) => (abs(b - v) < abs(a - v) ? b : a));
  const set = (M, w) => G.set[`${near(G.M, M)},${near(G.w, w)}`], lR = G.R.map(R => log(R));
  // growth per thickness, -al_i delta
  function g(M, w, R, s) {
    const q = set(M, w).g, x = min(lR[lR.length - 1], max(lR[0], log(R))); let i = 0; while (i < lR.length - 2 && lR[i + 1] < x) i++; const t = (x - lR[i]) / (lR[i + 1] - lR[i]), k = (s - G.s[0]) / (G.s[1] - G.s[0]); if (k < 0) return 0; if (k >= G.s.length - 1) return G.low;
    const j = floor(k), u = k - j, at = r => r[j] + u * (r[j + 1] - r[j]); return ((1 - t) * at(q[i]) + t * at(q[i + 1])) / 1e4;
  }
  /* N factor of one frequency along the body: [[Re_x, N], ...]. wall(Re_x) gives the wall temperature at each place, a number or a function;
     the layer follows the local wall temperature at once. The wave starts where it first grows; where it has shrunk below its first amplitude the count starts again from there */
  function run({ M, w, F, cone = true, Rmax = 3000, n = 260, gain }) {
    const R0 = 300, out = [], k = cone ? 6 : 2, c = cone ? 3 : 1, wAt = typeof w === 'function' ? w : () => w; let N = 0, was = null, on = false; for (let i = 0; i <= n; i++) { const R = R0 + (Rmax - R0) * i / n, x = c * R * R, q = wAt(x), d = set(M, q).d; let a = g(M, q, R, F * R * d) / d; if (gain) a = gain(a, x, F * R * d, d); if (a > 0) on = true; const v = k * a; if (on && was != null) N = max(0, N + (v + was) / 2 * (Rmax - R0) / n); if (!on) N = 0; was = v; out.push([x, N]); } return out;
  }
  // the envelope over a list of frequencies and the place where it first reaches Ncr
  function envelope(o, Fs) { const l = Fs.map(F => run({ ...o, F })), e = l[0].map((q, i) => { let b = [-9, 0]; l.forEach((r, j) => { if (r[i][1] > b[0]) b = [r[i][1], Fs[j]]; }); return [q[0], b[0], b[1]]; }); return { curves: l, env: e }; }
  const reach = (env, Ncr) => { const i = env.findIndex(q => q[1] >= Ncr); if (i < 1) return null; const a = env[i - 1], b = env[i], t = (Ncr - a[1]) / (b[1] - a[1]); return { x: a[0] + t * (b[0] - a[0]), F: b[2] }; };
  return { set, g, run, envelope, reach, near: (M, w) => [near(G.M, M), near(G.w, w)] };
})();

/* ---------- a blunt cone at high Mach number: bow shock, entropy layer, edge of the boundary layer, N factors ---------- */
/* Lengths in nose radii or as Reynolds numbers of the free stream (x u_inf/nu_inf), angles in radians, a perfect gas with gamma = 1.4.
   A simple model in three steps. (1) The bow shock is a hyperbola after Billig (1967) that ends as the shock of the sharp cone. (2) The boundary
   layer at x has taken in a stream tube of the radius y. The gas at its edge crossed the shock at this height, so its loss of total
   pressure is known. With the pressure of the sharp cone this gives the Mach number at the edge. (3) The growth of waves is taken from the
   table for an insulated wall (waves.js) at the local Mach number and Reynolds number. Not included: the higher pressure near the nose, waves
   of the entropy layer, growth without modes. */
const NOSE = (() => {
  const { sqrt, tan, sin, cos, atan, asin, exp, PI, max, min, floor } = Math, S = 110.4, mu = T => T ** 1.5 / (T + S), memo = {}, G1 = 3.5;
  const loss = m2 => (m2 <= 1 ? 1 : (2.4 * m2 / (2 + 0.4 * m2)) ** 3.5 * (2.4 / (2.8 * m2 - 0.4)) ** 2.5);      // p02/p01 across a shock with the normal Mach number squared m2
  // behind the conical shock b: the cone angle and the Mach number on the cone (Taylor and Maccoll)
  function shock(M, b) {
    const s = M * sin(b), r = 2.4 * s * s / (2 + 0.4 * s * s), d = b - atan(tan(b) / r), M2 = sqrt((1 + 0.2 * s * s) / (1.4 * s * s - 0.2)) / sin(b - d), V = sqrt(0.2 * M2 * M2 / (1 + 0.2 * M2 * M2)), h = -5e-4, f = (a, x, t) => { const c = 0.2 * (1 - x * x - t * t); return [t, (t * t * x - c * (2 * x + t / tan(a))) / (c - t * t)]; };
    let a = b, x = V * cos(b - d), t = -V * sin(b - d), A = a, X = x, U = t; while (t < 0 && a > 0.002) { const k = f(a, x, t), m = f(a + h / 2, x + h / 2 * k[0], t + h / 2 * k[1]); [A, X, U] = [a, x, t]; x += h * m[0]; t += h * m[1]; a += h; } const w = U / (U - t), q = X + w * (x - X); return { th: A + w * (a - A), M: sqrt(5 * q * q / (1 - q * q)) };
  }
  function flow({ M = 6, th = 5, T = 63.3 } = {}) {
    const id = [M, th, T].join(); if (memo[id]) return memo[id]; const t = th * PI / 180; let lo = asin(1 / M) + 1e-3, hi = 0.8; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; if (shock(M, m).th > t) hi = m; else lo = m; }
    const b = (lo + hi) / 2, Ms = shock(M, b).M, T0 = T * (1 + 0.2 * M * M), pc = loss((M * sin(b)) ** 2) * (1 + 0.2 * Ms * Ms) ** -G1, p = pc * (1 + 0.2 * M * M) ** G1;      // pc: cone pressure/total pressure of the stream, p: /its static pressure
    const at = l => { const m = sqrt(5 * ((l / pc) ** (1 / G1) - 1)), Te = T0 / (1 + 0.2 * m * m), u = m * sqrt(Te) / (M * sqrt(T)), rho = p * T / Te; return { M: m, T: Te, u, rho, re: rho * u * mu(T) / mu(Te), nu: mu(Te) / mu(T) / rho }; };
    // Billig: distance of the shock from a sphere and radius of curvature of its nose, for a sphere-cone
    const gap = 0.143 * exp(3.24 / (M * M)), Rc = 1.143 * exp(0.54 / (M - 1) ** 1.2), k = tan(b) / Rc, angle = y => atan(Rc * sqrt(1 + (y * k) ** 2) / max(1e-9, y)), xs = y => -gap + Rc / tan(b) ** 2 * (sqrt(1 + (y * k) ** 2) - 1);
    return (memo[id] = { M, th: t, b, T, T0, p, gap, Rc, angle, xs, sharp: at(loss((M * sin(b)) ** 2)), blunt: at(loss(M * M)), edge: y => at(loss((M * sin(angle(y))) ** 2)) });
  }
  const FLOW = 4.32;      // the mass that a laminar layer carries, integral of rho u/(rho_e u_e) dy/l up to u = 0.999 u_e; nearly the same from Mach 3 to 6
  /* the edge along the cone, from the nose to the Reynolds number Rx, for the nose Reynolds number Rn = u_inf r/nu_inf (0: sharp).
     The mass in the layer, 2 pi r_c rho_e u_e l FLOW, equals that of the stream tube, rho_inf u_inf pi y² */
  function along(q, Rn, Rx, n = 240) {
    const out = [], x0 = Rn ? max(2e4, 1.5 * Rn) : 2e4; let y = 0.05; for (let i = 0; i <= n; i++) { const X = x0 * (Rx / x0) ** (i / n); let e = q.sharp; if (Rn) for (let k = 0; k < 60; k++) { e = q.edge(y); const x = X / Rn, l = sqrt(x / (3 * Rn * e.re)), z = sqrt(2 * (cos(q.th) + x * sin(q.th)) * e.rho * e.u * l * FLOW), d = z - y; y += 0.6 * d; if (Math.abs(d) < 1e-4 * y) break; } out.push({ X, y: Rn ? y : Infinity, ...e }); } return out;
  }
  // growth per l between the Mach numbers of the table. The peak of the second mode moves with the Mach number, so the two neighbors are read at the same distance from their peaks
  const top = m => (memo['top' + m] = memo['top' + m] || (m < 4 ? 2.9 : GROWTH.s.reduce((a, s) => (s > 1.9 && s < 3.4 && WAVES.g(m, 1, 1600, s) > WAVES.g(m, 1, 1600, a) ? s : a), 2.4)));
  const growth = (M, R, F) => { const m = min(8, max(3, M)), i = min(9, floor((m - 3) * 2)), t = (m - 3) * 2 - i, a = 3 + i / 2, b = a + 0.5, mix = f => (1 - t) * f(a) + t * f(b), d = mix(k => WAVES.set(k, 1).d), s = F * R * d, p = mix(top); return mix(k => WAVES.g(k, 1, R, s * top(k) / p)) / d; };
  // N factors of the frequencies Fs = omega nu_inf/u_inf² along the places l from along(): dN = 3 R (-al_i l) dx/x
  const waves = (l, Fs) => Fs.map(F => { let N = 0, was = null; return l.map((e, i) => { const R = sqrt(e.X * e.re / 3), v = 3 * R * growth(e.M, R, F * e.nu / (e.u * e.u)); if (was != null) N = max(0, N + (v + was) / 2 * Math.log(e.X / l[i - 1].X)); was = v; return N; }); });
  // the first place where any of them reaches Ncr: { X, F }
  const reach = (l, Fs, N, Ncr) => { for (let i = 1; i < l.length; i++) { let b = 0; N.forEach((c, j) => { if (c[i] > N[b][i]) b = j; }); if (N[b][i] >= Ncr) { const p = N[b][i - 1], t = (Ncr - p) / (N[b][i] - p); return { i, X: l[i - 1].X * (l[i].X / l[i - 1].X) ** min(1, max(0, t)), F: Fs[b] }; } } return null; };
  const FS = Array.from({ length: 78 }, (_, i) => 0.2e-4 * 1.045 ** i);
  return { flow, along, waves, reach, FS, FLOW, loss, mu };
})();

(function () {
  const { K, BLUE, RED, GREEN, ORANGE, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, cos, sin, tan, log, log10, PI } = Math, L = 1, made = {};
  /* ---------- a cone of 5° and 1 m length: the edge of the layer from the mass balance, N factors from the table (nose.js) ---------- */
  function solve(v) {
    const id = [v.M, v.r, v.U].join(), q = NOSE.flow({ M: v.M }), Re = v.U * 1e6, o = made[id] || (made[id] = (() => { const l = NOSE.along(q, v.r * 1e-3 * Re, L * Re, 160), w = NOSE.waves(l, NOSE.FS), env = l.map((e, i) => [e.X / Re, w.reduce((m, c) => max(m, c[i]), 0)]); return { l, w, env }; })()), N = max(0, log(0.1 / 4) - v.e * log(10)), at = NOSE.reach(o.l, NOSE.FS, o.w, N), sw = v.r > 0 ? o.l.find(e => e.M > 0.86 * q.sharp.M) : null; return { ...o, q, N, Re, Rn: v.r * 1e-3 * Re, x: at && at.X / Re, i: at && at.i, F: at && at.F, xs: sw && sw.X / Re };
  }
  const A = { M: 6, r: 0, U: 20, e: -6 }, B = { ...A, r: 1 };
  Play.add({
    id: 'blunt-cone', name: 'Blunt cone', theory: { solve },
    params: [num('r', 'Nose radius, mm', 1, 0, 5, 0.05), num('M', 'Mach number', 6, 5, 8, 0.5), num('U', 'Unit Reynolds number, 10⁶ per m', 20, 5, 40, 1), num('e', 'Noise of the stream, power of ten', -6, -7, -3, 0.25)],
    limits: [{ when: (v, f) => f.out.Rn > 1.2e5, say: 'Experiments find that transition moves forward again from nose Reynolds numbers of 120 000 to 900 000. This figure does not contain it. Oblique waves, which are left out, are here about as strong as the waves shown.' }],
    play: {
      about: 'Round the nose of a cone of 5° and 1 m length. The dot marks where transition is likely.', still: true, glide: ['r', 'e', 'U'],
      runs: [{ name: 'Round the nose', path: v => [{ set: { r: 0 }, s: 0 }, { set: { r: 3 }, s: 6 }, { set: { r: v.r }, s: 0.5 }] }, { name: 'Raise the noise', path: v => [{ set: { e: -7 }, s: 0 }, { set: { e: -3 }, s: 6 }, { set: { e: v.e }, s: 0.5 }] }],
      steps: [
        { name: 'A small radius', ask: 'The sharp tip gets a radius of 1 mm. The cone is 1000 mm long. What happens to transition?', pick: ['Nothing that could be measured', 'It moves back', 'It moves forward'], right: 1, wrong: { 0: 'One millimeter is little against the length of the cone, but it is much against the thickness of the boundary layer.', 2: 'A much blunter nose can do that, and the reason is still being studied. At a small radius the strong shock at the tip has the opposite effect.' }, from: A, set: { ...A, r: 1.5 }, vs: true, then: 'It moves back, with 1.5 mm from 0.48 to 0.66 m. The gas that crossed the strong part of the shock flows along the cone in a thin layer, and the boundary layer needs a long way to swallow it.' },
        { name: 'Why', ask: 'What does the boundary layer find at its edge close behind the blunt nose?', pick: ['A higher Mach number', 'About Mach 3 and a low unit Reynolds number', 'The same as on the sharp cone'], right: 1, wrong: { 0: 'The strong shock at the nose slows the gas down much more than the weak shock of the sharp cone.', 2: 'The pressure soon is, but not the gas. It has crossed the strong part of the shock and lost total pressure.' }, from: A, set: { ...A, r: 3 }, vs: true, then: 'About Mach 2.9. In such a layer there is no second mode, and with the low unit Reynolds number the layer is also slow to become unstable.' },
        { name: 'Noise', ask: 'The noise of the stream becomes 100 times stronger. Transition on the sharp cone moves', pick: ['to about 1% of the distance', 'to about 40% of the distance', 'not at all'], right: 1, wrong: { 0: 'The amplitude grows exponentially along the cone. A factor of 100 is only a few steps in N.', 2: 'A wave that starts larger needs less growth to reach the size at which the layer breaks down.' }, from: A, set: { ...A, e: -4 }, vs: true, then: 'to about 40%. The needed N falls by ln 100 = 4.6, from 10.1 to 5.5.' },
        { name: 'Same nose Reynolds number', ask: 'The unit Reynolds number is doubled and the nose radius is halved. Does the swallowing distance stay the same?', pick: ['Yes', 'No, it is halved', 'No, it is doubled'], right: 1, wrong: { 0: 'The nose Reynolds number stays, but it gives the distance in nose radii, not in meters.', 2: 'That would be so if the radius had been doubled at the same nose Reynolds number.' }, from: { ...A, r: 2, U: 15 }, set: { ...A, r: 1, U: 30 }, vs: true, then: 'It is halved. The distance in nose radii depends only on the nose Reynolds number, which is the same. The radius is half as large.' }
      ],
      lesson: [
        { say: 'A sharp cone at Mach 6. The strongest wave grows along the cone, and transition is likely where N reaches 10.', set: A },
        { say: 'Now the nose is round. Its bow shock is normal in the middle. The gas from there has lost most of its total pressure: the entropy layer, drawn in red.', set: { ...A, r: 1 } },
        { say: 'The middle figure shows the Mach number at the edge of the boundary layer. It begins near 2.9 and rises slowly, as the layer swallows the entropy layer.', set: { ...A, r: 2 } },
        { say: 'As long as the Mach number at the edge is low, the second mode does not grow. The curve of N starts late. Oblique waves of the first mode start earlier. They are not in this figure.', set: { ...A, r: 3 } },
        { say: 'The theory promises more delay for each larger nose. Experiments find a reversal at nose Reynolds numbers between 120 000 and 900 000. This figure does not contain it.', set: { ...A, r: 5, U: 30 } }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), x0 = 130, wide = 900, X = x => x0 + wide * x / L; f.out = { Rn: Z.Rn };
      // the nose, enlarged: the picture is 10 nose radii long, at most 20 mm
      const k = v.r > 0 ? min(46, 26 * v.r) / v.r : 26, r = v.r, th = Z.q.th, xa = 210, y0 = 285, P = (x, y) => [xa + k * x, y0 - k * y], xt = r * (1 - sin(th)), yt = r * cos(th), xe = (x0 + wide - xa) / k; f.text(40, 42, v.r > 0 ? `The nose, enlarged. Radius ${fx(v.r, 2)} mm` : 'The tip, enlarged. Sharp', { at: 0, size: 28 });
      const body = [...range(20, i => { const a = i / 19 * (PI / 2 - th); return P(r * (1 - cos(a)), r * sin(a)); }), P(xe, yt + (xe - xt) * tan(th)), P(xe, 0)], shock = r > 0 ? range(90, i => { const y = 4.6 * r * i / 89; return P(r * Z.q.xs(y / r), y); }) : [P(0, 0), P(200 / k / tan(Z.q.b), 200 / k)], inside = shock.filter(p => p[1] > 70 && p[0] < x0 + wide);
      if (r > 0) { const ring = (y, x) => { let s = 0; for (let t = 0.05; t < y; t += 0.1) { const e = Z.q.edge(t); s += t * 0.1 / (e.rho * e.u); } const rb = yt / r + (x - xt / r) * tan(th); return Math.sqrt(rb * rb + 2 * s); }; [[2, 14], [1.3, 24], [0.7, 40]].forEach(([y, o]) => { const top = [P(-70 / k, y * r), P(r * Z.q.xs(y), y * r), ...range(20, i => { const x = 3 + (xe / r - 3) * i / 19; return P(r * x, r * ring(y, x)); })]; f.line([P(-70 / k, 0), ...top, P(xe, 0)], { c: `color-mix(in srgb, var(--comp) ${o}%, transparent)`, w: 0, area: true }); }); }
      if (r > 0) f.text(1120, 462, 'Red: gas that came from this distance off the axis', { at: 0, size: 22 }).colorKey(1300, 500, [61, 35, 14].map(o => `color-mix(in srgb, var(--comp) ${o}%, transparent)`), [[0, '0'], [1, '0.7'], [2, '1.3'], [3, '2']], { w: 180, title: 'in nose radii' });
      f.line(body, { c: 'body', w: 0, area: true }).line(inside, { c: RED, w: 4 }).arrow([40, 230], [112, 230], { c: GREEN, w: 4 });
      // Mach number at the edge
      const S = f.axes({ x: x0, y: 350, w: wide, h: 160, xr: [0, L], yr: [2, 8], xt: [], yt: [2, 4, 6, 8], dx: 0, dy: 0, xl: '', yl: '', base: 2 }), T = f.axes({ x: x0, y: 580, w: wide, h: 220, xr: [0, L], yr: [0, 20], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 5, 10, 15, 20], dx: 1, dy: 0, xl: '', yl: '' }), me = Z => Z.l.filter(e => e.X <= Z.Re * 1.001).map(e => [e.X / Z.Re, e.M]), en = (Z, o, say) => f.within(T, Z.env, 0, 20, o, say);
      f.text(150, 334, 'Mach number at the edge of the boundary layer', { at: 0, size: 28 }).text(150, 562, 'N factor of the strongest wave', { at: 0, size: 28 }).text(x0 + wide, 850, 'distance from the nose, m', { at: 1, size: 24, c: GRAY });
      if (G) { f.within(S, me(G), 0, 8, OLD); en(G, OLD); } f.within(S, me(Z), 0, 8, { c: BLUE, w: 5 }, y => fx(y, 1)).line([T(0, min(20, Z.N)), T(L, min(20, Z.N))], { c: RED, w: 3, dash: 'dash' }); en(Z, { c: ORANGE, w: 5 }, y => fx(y, 0)); f.text(x0 + wide - 8, T(0, min(20, Z.N))[1] - 12, 'needed', { at: 1, size: 24, c: RED });
      if (Z.x) { const p = T(Z.x, min(20, Z.N)); f.line(range(25, i => [p[0] + 9 * cos(i * PI / 12), p[1] + 9 * sin(i * PI / 12)]), { c: ORANGE, w: 0, area: true }).line([[p[0], p[1]], [p[0], 800]], { c: ORANGE, w: 2, dash: 'dash' }); }
      const facts = Z => [['Nose Reynolds number', fx(Z.Rn / 1000, 1) + ' × 10³'], ['Edge at 0.1 m', 'M ' + fx((Z.l.find(e => e.X >= 0.1 * Z.Re) || Z.q.sharp).M, 2), BLUE], ['Sharp cone', 'M ' + fx(Z.q.sharp.M, 2)], ['Swallowed at', Z.Rn ? (Z.xs ? fx(Z.xs, 2) + ' m' : 'beyond 1 m') : '—', BLUE], ['Needed N', fx(Z.N, 1), RED], ['Transition at', Z.x ? fx(Z.x, 2) + ' m' : 'beyond 1 m', ORANGE], ['Reₓ there', Z.x ? fx(Z.x * Z.Re / 1e6, 1) + ' × 10⁶' : '—', ORANGE], ['Wave there', Z.x ? fx(Z.F * 1e4, 2) + ' × 10⁻⁴' : '—']]; rows(f, 1120, 120, facts(Z), v, G && facts(G));
      ['Swallowed: the edge has reached 86% of', 'the Mach number on the sharp cone.', 'Wave: frequency F of the strongest one.', ...(Z.Rn ? ['', 'The needed N is that of the sharp tip.', 'Behind a blunt nose plane sound makes', 'larger first waves: it is then smaller.'] : [])].forEach((t, i) => f.text(1120, 560 + 36 * i, t, { at: 0, size: 24, c: GRAY }));
      f.tip = (x, y) => { if (y < 300) return Z.Rn ? { title: 'Total pressure behind the bow shock', tex: tx`\frac{p_{02}}{p_{01}}=${n(NOSE.loss(v.M ** 2), 4)}`, say: 'On the axis, where the shock is normal. The shades of red show gas from 0.7, 1.3 and 2 nose radii in the stream.' } : null; if (x < x0 || x > x0 + wide) return null; const q = (x - x0) / wide, e = Z.l.find(e => e.X >= q * Z.Re) || Z.l[Z.l.length - 1]; if (y < 540) return { title: `Edge at ${fx(q, 2)} m`, tex: tx`M_e=${n(e.M, 2)}`, say: `Temperature ${fx(e.T, 0)} K. The unit Reynolds number is ${fx(e.re, 2)} times that of the stream.${Z.Rn ? ` The layer has taken in the gas from ${fx(e.y, 1)} nose radii.` : ''}` }; return { title: 'Needed N', tex: tx`N=\ln\frac{0.1}{4\,\varepsilon}=${n(Z.N, 1)}`, say: `The envelope is at ${fx((Z.env.find(e => e[0] >= q) || [0, 0])[1], 1)} here. The same coefficient 4 is used for every nose. For a blunt one the published value for plane sound is much smaller.` }; };
      f.save('cone', 'Along the cone', ['x_m', 'edge_mach', 'N_envelope'], () => Z.l.map((e, i) => [e.X / Z.Re, e.M, Z.env[i][1]]), 'edge_mach = Mach number at the edge of the boundary layer, N_envelope = largest N factor of all frequencies');
      terms(f, 'insulated cone of 5°, pressure of the sharp cone, local layer, waves along the stream, linear theory, transition at an amplitude of 0.1. Oblique waves are left out.');
      return Z.x ? `Transition is likely at ${fx(Z.x, 2)} m.` : 'The waves do not become large enough on this cone.';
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
