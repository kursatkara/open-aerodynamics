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

/* ---------- incompressible boundary layers: similar solutions, flat-plate results, and integral methods along a body ---------- */
/* Used by the boundary-layer lesson and by layers.js (playgrounds). Needs no other script. Checked in tools/check-tables.js. */
const BL = (() => {
  const { sqrt, exp, log10, min, max, hypot, abs, floor } = Math;
  /* ---------- similar solutions ---------- */
  /* Falkner-Skan flows ue = C x^m: f''' + (m+1)/2 f f'' + m(1 - f'^2) = 0, with η = y sqrt(ue/(νx)) and u/ue = f'. m = 0 is the
     Blasius equation. integrate(m, s): Runge-Kutta from the wall with the guess f''(0) = s; it stops when the profile runs away. */
  const SEP = -0.0904;                 // m of the profile with zero wall friction
  const reach = m => (m < 0 ? 12 : 10 - 4 * min(1, m));
  function integrate(m, s, end = reach(m), n = 400) {
    const h = end / n, a = (m + 1) / 2, d = ([f, u, w]) => [u, w, -a * f * w - m * (1 - u * u)], go = (y, k, c) => [y[0] + c * k[0], y[1] + c * k[1], y[2] + c * k[2]];
    let y = [0, 0, s]; const out = [[0, ...y]];
    for (let i = 1; i <= n; i++) {
      const p = d(y), q = d(go(y, p, h / 2)), r = d(go(y, q, h / 2)), t = d(go(y, r, h)); y = y.map((v, j) => v + h / 6 * (p[j] + 2 * q[j] + 2 * r[j] + t[j])); out.push([i * h, ...y]);
      if (abs(y[1]) > 3) break;
    }
    return out;                        // [η, f, f', f'']
  }
  /* the solution with f' = 1 at the edge, found by bisection on f''(0), and its thicknesses in units of sqrt(νx/ue) */
  function similar(m) {
    /* a guess is too small if f' ends below 1. For m > 0 a wrong profile can turn back, so what counts is whether it first passes 1 or its maximum. */
    const small = s => { const y = integrate(m, s); if (m > 0) for (const q of y) { if (q[2] > 1) return false; if (q[3] < 0) return true; } return y[y.length - 1][2] < 1; };
    let lo = 0, hi = 2; for (let i = 0; i < 52; i++) { const s = (lo + hi) / 2; if (small(s)) lo = s; else hi = s; }
    const w = (lo + hi) / 2, y = integrate(m, w), h = y[1][0]; let ds = 0, th = 0, d99 = NaN;
    for (let i = 1; i < y.length; i++) { const a = min(1, y[i - 1][2]), b = min(1, y[i][2]); ds += h * (2 - a - b) / 2; th += h * (a * (1 - a) + b * (1 - b)) / 2; if (isNaN(d99) && b >= 0.99) d99 = y[i - 1][0] + h * (0.99 - a) / (b - a); }
    const u = e => { const q = e / h, i = floor(q); return i >= y.length - 1 ? 1 : min(1, y[i][2] + (q - i) * (y[i + 1][2] - y[i][2])); };
    return { m, beta: 2 * m / (m + 1), fw: w, y, ds, th, H: ds / th, d99, u };
  }
  /* ---------- flat plate, by the Reynolds number ---------- */
  const lam = { delta: 4.91, ds: 1.721, th: 0.664, cf: Re => 0.664 / sqrt(Re), CF: Re => 1.328 / sqrt(Re) };      // Blasius
  const tur = { delta: Re => 0.37 * Re ** -0.2, cf: Re => 0.0592 * Re ** -0.2, CF: Re => 0.074 * Re ** -0.2 };    // fifth-root formulas; delta over x
  const schlichting = Re => 0.455 / log10(Re) ** 2.58;                                                             // turbulent from the leading edge, to Re of 10^9
  const mixed = (Re, cr) => (Re <= cr ? lam.CF(Re) : tur.CF(Re) - cr / Re * (tur.CF(cr) - lam.CF(cr)));
  /* the same plate with θ continuous at transition; 0.037 is θ/x·Re^(1/5) of the fifth-root formula */
  const joined = (Re, cr) => (Re <= cr ? lam.CF(Re) : 2 * ((0.664 * sqrt(cr) / Re) ** 1.25 + 0.037 ** 1.25 * Re ** -0.25 * (1 - cr / Re)) ** 0.8);
  /* law of the wall in one formula (Spalding): y+ for a given u+ */
  const KAPPA = 0.41, B = 5.0, spalding = u => u + exp(-KAPPA * B) * (exp(KAPPA * u) - 1 - KAPPA * u - (KAPPA * u) ** 2 / 2 - (KAPPA * u) ** 3 / 6);
  /* ---------- a boundary layer ---------- */
  /* Along a surface with the outer speed ue(s) of inviscid flow; lengths over L, c or D and speeds over V. Laminar: Thwaites, with
     the fits of Cebeci and Bradshaw. Transition: Michel's criterion, a trip, or a laminar separation bubble. Turbulent: Head's
     entrainment method with the Ludwieg-Tillmann friction law; separation at H = 2.4. After laminar separation the layer is taken
     to reattach as a turbulent one when Re_delta* is above 500 there (Owen and Klanfer), else it stays off. On an airfoil the march ends
     at x/c = 0.975, before the inviscid stagnation point of the trailing edge, where the method means nothing. */
  const H1of = H => (H <= 1.6 ? 3.3 + 0.8234 * (H - 1.1) ** -1.287 : 3.3 + 1.5501 * (H - 0.6778) ** -3.064), Hof = h => (h <= 3.32 ? 3 : h >= H1of(1.6) ? 1.1 + (0.8234 / (h - 3.3)) ** (1 / 1.287) : 0.6778 + (1.5501 / (h - 3.3)) ** (1 / 3.064));
  const drag2 = (H, Rt) => 0.246 * 10 ** (-0.678 * H) * max(Rt, 20) ** -0.268;
  /* 99% thickness of a laminar layer over θ, from the similar solutions with the same λ = θ²u'/ν: 7.39 on a flat plate (δ = 4.91 x/√Re) */
  const EDGE = [[-0.068, 8.1], [-0.055, 7.49], [-0.028, 7.34], [0, 7.394], [0.048, 7.72], [0.0855, 8.14]], edge = l => { const i = EDGE.findIndex(q => q[0] >= l); if (i <= 0) return EDGE[i ? EDGE.length - 1 : 0][1]; const [a, b] = [EDGE[i - 1], EDGE[i]]; return a[1] + (b[1] - a[1]) * (l - a[0]) / (b[0] - a[0]); };
  function march(line, Re, trip) {     // line = [{ s, x, y, u }] from the start, x = the coordinate that is shown (0 to 1)
    const N = line.length, du = line.map((q, i) => { const a = line[max(0, i - 1)], b = line[min(N - 1, i + 1)]; if (!i || i === N - 1) return (b.u - a.u) / (b.s - a.s); const h = q.s - a.s, k = b.s - q.s; return ((q.u - a.u) / h * k + (b.u - q.u) / k * h) / (h + k); });
    const out = [], nu = 1 / Re, SUB = 6; let I = 0, turn = null, how = '', off = null, bubble = null, t = 0, H = 0, h1 = 0, lam = true;
    const turbulent = (q, why) => { lam = false; turn = q.x; how = why; H = 1.4; h1 = H1of(H); };
    const note = (q, d) => { const Rt = q.u * t * Re; let cf, l = 0; if (lam) { l = max(-0.09, min(0.25, t * t * d * Re)); cf = 2 * (l >= 0 ? 0.22 + 1.57 * l - 1.8 * l * l : 0.22 + 1.402 * l + 0.018 * l / (0.107 + l)) / max(Rt, 1e-9); H = l >= 0 ? 2.61 - 3.75 * l + 5.24 * l * l : 2.088 + 0.0731 / (0.14 + l); } else cf = drag2(H, Rt);
      const L = l < 0 ? 12 * l / 0.09 : 12 * min(1, l / 0.095), full = lam ? t / (37 / 315 - L / 945 - L * L / 9072) : t * (h1 + H), d99 = lam ? t * edge(l) : full; out.push({ ...q, d, t, H, cf: max(0, cf), lam, l, L, Rt, Rx: q.u * q.s * Re, d99, full }); };      // full = where Pohlhausen's quartic ends
    const flat = line[0].u > 0.5; t = flat ? 0 : sqrt(0.075 * nu / du[0]); note(line[0], du[0]);
    for (let i = 1; i < N && off == null; i++) {
      const a = line[i - 1], b = line[i], ds = (b.s - a.s) / SUB;
      for (let j = 1; j <= SUB; j++) {
        const f = j / SUB, q = { s: a.s + (b.s - a.s) * f, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, u: a.u + (b.u - a.u) * f }, d = du[i - 1] + (du[i] - du[i - 1]) * f, um = q.u - (b.u - a.u) / SUB / 2;
        if (lam) {
          I += um ** 5 * ds; t = sqrt(0.45 * nu * I / q.u ** 6); if (!flat && i < 2) t = max(t, sqrt(0.075 * nu / du[0])); const Rt = q.u * t * Re, Rx = q.u * q.s * Re;
          if (trip < 1 && q.x >= trip) turbulent(q, 'trip'); else if (t * t * d * Re < -0.09) { if (Rt * 3.55 > 500) { bubble = q.x; turbulent(q, 'bubble'); } else { off = q.x; note(q, d); break; } } else if (Rt > 1.174 * (1 + 22400 / Rx) * Rx ** 0.46 && Rx > 1e4) turbulent(q, 'natural');
        } else {                       // Head, by the midpoint rule
          const go = (t, e, u) => { const h = Hof(e / (u * t)); return [drag2(h, u * t * Re) / 2 - (h + 2) * t / u * d, u * 0.0306 * max(0.02, e / (u * t) - 3) ** -0.6169]; };
          const u0 = q.u - (b.u - a.u) / SUB, e = h1 * u0 * t, k = go(t, e, u0), m = go(t + k[0] * ds / 2, e + k[1] * ds / 2, um), T = t + m[0] * ds; h1 = (e + m[1] * ds) / (q.u * T); t = T; H = Hof(h1); if (H >= 2.4) { off = q.x; note(q, d); break; }
        }
      }
      if (off == null) note(b, du[i]);
    }
    return { out, turn, how, off, bubble, end: out[out.length - 1] };
  }
  function around(P, Re, trip) {      // the layers on the upper and the lower side of an airfoil
    const p = P.pts, n = p.length; let z = -1; p.forEach((q, i) => { if (q.x < 0.3 && (z < 0 || q.cp > p[z].cp)) z = i; });
    return [1, -1].map(k => { const l = []; let s = 0; for (let i = z + k; i >= 0 && i < n; i += k) { const q = p[i], b = p[i - k]; s += hypot(q.x - b.x, q.y - b.y); l.push({ s, x: q.x, y: q.y, u: sqrt(max(0, 1 - q.cp)) }); } const o = l[0].s - l[0].u * (l[1].s - l[0].s) / (l[1].u - l[0].u); l.forEach(q => { q.s -= o; }); return march([{ s: 0, x: p[z].x, y: p[z].y, u: 0 }, ...l.filter(q => q.x < 0.975 || q.s < 0.5)], Re, trip); });
  }
  /* drag coefficient of an airfoil from its two layers (Squire and Young); null after separation */
  const wake = q => 2 * q.end.t * q.end.u ** ((q.end.H + 5) / 2), drag = (top, low) => (top.off == null && low.off == null ? wake(top) + wake(low) : null);
  /* Thwaites' method for ue = U(1 - x/L), with x in units of L: θ²U/(νL), λ, and the place where λ = -0.09 */
  const howarth = { theta2: x => 0.075 * ((1 - x) ** -6 - 1), lambda: x => -0.075 * ((1 - x) ** -6 - 1), sep: 1 - (1 + 0.09 / 0.075) ** (-1 / 6) };
  return { SEP, reach, integrate, similar, lam, tur, schlichting, mixed, joined, KAPPA, B, spalding, march, around, drag, howarth, edge };
})();

(function () {
  const C = Play.calc, { rad, range, n } = Play.kit;
  const { sin, PI } = Math;
  const { march, around, drag } = BL;      // the methods are in boundary.js
  const airs = {};
  function layer(v) {                  // { top, low, cd, place(x, up) } for a plate, an airfoil or a cylinder
    const key = [v.body, v.code, v.a, v.Re, v.trip].join('|'); if (airs[key]) return airs[key]; const Re = 10 ** v.Re; let top, low = null, cd = null, P = null;
    if (v.body === 'Flat plate') { top = march(range(121, i => { const x = (i / 120) ** 2; return { s: x, x, y: 0, u: 1 }; }), Re, v.trip); cd = 2 * top.end.t; }
    else if (v.body === 'Cylinder') top = march(range(181, i => ({ s: i * PI / 360, x: i / 180, y: 0, u: 2 * sin(i * PI / 180) || 0 })).slice(0, 180), Re, v.trip);
    else {
      P = C.panels(v.code, rad(v.a)); [top, low] = around(P, Re, v.trip); cd = drag(top, low);      // Squire and Young
    }
    const old = Object.keys(airs); if (old.length > 60) delete airs[old[0]]; return (airs[key] = { top, low, cd, P, Re });
  }
  const quartic = (e, L) => 2 * e - 2 * e ** 3 + e ** 4 + L / 6 * e * (1 - e) ** 3, profile = (q, e) => (e >= 1 ? 1 : q.lam ? quartic(e * q.d99 / q.full, q.L) : e ** ((q.H - 1) / 2));      // u/ue at y/delta: Pohlhausen's quartic, or a power law
  const ALONG = { 'Skin friction': ['τ_w/q_∞', q => q.cf * q.u * q.u], 'Shape factor H': ['H', q => q.H], 'Thickness δ': ['δ', q => q.d99], 'Edge speed': ['u_e/V_∞', q => q.u] }, HOWS = { trip: 'by the trip', natural: 'natural', bubble: 'in a bubble' };
  Play.layers = { march, around, layer, profile, ALONG, HOWS };
})();

/* Published measurements that the playgrounds draw over their computed curves (play.measured, see figures.js). Each entry: who = the report, link =
   where it can be read, what = the test and its conditions, read = how the numbers got here, cols = the names of the columns, rows = the numbers.
   Never round, smooth or shift a value here. What a value was read from, a table or a printed graph, belongs in read, because it decides how far it can be trusted. */
const MEASURED = (() => {
  const NTRS = 'https://ntrs.nasa.gov/citations/', TMR = 'https://tmbwg.github.io/turbmodels/naca0012_val.html';
  const digitized = 'The numbers were taken from the graph by NASA’s Turbulence Modeling Resource.';
  const gregory = (alpha, rows) => ({ id: `gregory-${alpha}`, who: 'N. Gregory and C. L. O’Reilly, ARC R&M 3726, 1970', link: TMR, what: `NACA 0012 at α = ${alpha}° in a wind tunnel, Reynolds number 2.88 million, upper surface`, read: digitized, cols: ['x_over_c', 'cp'], rows });
  // [Re_x / 1000, 1000 c_f]
  const dhawan = (id, what, rows) => ({ id, who: 'S. Dhawan, NACA Report 1121, 1953, figure 14', link: NTRS + '19930092157', what: `Air along a smooth flat plate, ${what}. A small piece of the wall sits on a balance, so the friction is measured directly`, read: 'We read the points from the printed graph, to about 2%.', cols: ['Re_x', 'c_f'], rows: rows.map(([a, b]) => [a * 1000, +(b / 1000).toFixed(5)]) });
  // C_p at the taps of nozzle B1, table III(a): x over the length of the diverging part, area over the throat area from the drawing of the nozzle, p/p0
  const TAPS = [[-0.209, 1.301], [-0.099, 1.124], [0.011, 1.002], [0.077, 1.053], [0.143, 1.107], [0.286, 1.222], [0.429, 1.338], [0.56, 1.444], [0.736, 1.586], [0.89, 1.711]];
  const mason = (npr, p) => ({ id: `mason-${String(npr).replace('.', '')}`, npr, who: 'M. L. Mason, L. E. Putnam and R. J. Re, NASA TP-1704, 1980, table III', link: NTRS + '19800020749', what: `Air at rest around a nozzle of rectangular section, exit area 1.80 times the throat area, reservoir pressure ${npr} times the pressure outside. Pressure along the middle of the curved wall`, read: 'The pressures are the numbers of the table. We calculated the area at each tap from the drawing of the nozzle.', cols: ['x_over_diverging_length', 'A_over_At', 'p_over_p0'], rows: TAPS.map(([x, A], i) => [x, A, p[i]]) });
  return {
    roshko: { id: 'roshko', who: 'A. Roshko, NACA TN 3169, 1954, figure 3', link: NTRS + '19930083869', what: 'Circular cylinder across an air stream, Reynolds number 14,500, one half of the surface', read: 'We read the points from the printed graph, to about 0.03.', cols: ['angle_from_front_deg', 'cp'],
      rows: [[0, 1], [10, 0.91], [20, 0.65], [30, 0.24], [40, -0.26], [50, -0.72], [60, -1.08], [65, -1.17], [70, -1.21], [75, -1.15], [80, -1.08], [85, -0.99], [90, -0.98], [100, -0.97], [120, -0.97], [140, -0.97], [150, -1.02], [160, -1.04], [180, -1.08]] },
    gregory0: gregory(0, [[0, 1], [0.00235, 0.848], [0.00496, 0.456], [0.0142, -0.044], [0.0209, -0.175], [0.0474, -0.373], [0.0779, -0.396], [0.0976, -0.419], [0.128, -0.419], [0.15, -0.411], [0.178, -0.403], [0.29, -0.367], [0.322, -0.347], [0.388, -0.308], [0.449, -0.268], [0.514, -0.229], [0.58, -0.19], [0.639, -0.159], [0.704, -0.115], [0.768, -0.065], [0.835, -0.026], [0.896, 0.035], [0.96, 0.098], [1, 0.174]]),
    gregory10: gregory(10, [[0, -3.664], [0.00218, -5.044], [0.00873, -5.241], [0.0131, -4.671], [0.0175, -4.321], [0.048, -2.743], [0.0742, -2.261], [0.0983, -1.954], [0.124, -1.735], [0.146, -1.559], [0.177, -1.361], [0.288, -1.008], [0.321, -0.942], [0.384, -0.787], [0.448, -0.654], [0.515, -0.543], [0.576, -0.433], [0.638, -0.344], [0.701, -0.255], [0.766, -0.166], [0.832, -0.099], [0.893, -0.01], [0.959, 0.079], [1, 0.124]]),
    // the rows are those of ladson.js
    ladson: { id: 'ladson', who: 'C. L. Ladson, NASA TM 4074, 1988', link: TMR, what: 'NACA 0012 in a wind tunnel, Reynolds number 6 million, Mach number 0.15, both boundary layers made turbulent by grit near the nose', read: 'The numbers are those that NASA’s Turbulence Modeling Resource gives.', cols: ['alpha_deg', 'cl', 'cd'] },
    laminar: dhawan('dhawan-laminar', 'laminar layer, 0.29 m and 0.56 m behind the leading edge', [[63, 2.50], [67, 2.72], [76, 2.20], [78, 2.12], [84, 2.10], [91, 2.27], [98, 2.16], [103, 2.00], [106, 1.76], [108, 2.13], [110, 1.75], [115, 2.13], [118, 1.82], [134, 1.81], [143, 1.63], [163, 1.62], [165, 1.79], [185, 1.52], [186, 1.44], [186, 1.75], [193, 1.53], [205, 1.53], [206, 1.44], [266, 1.33], [254, 1.33], [290, 1.23], [329, 1.20], [369, 1.11], [409, 1.11], [436, 1.07], [507, 0.89], [605, 0.87]]),
    turbulent: dhawan('dhawan-turbulent', 'layer made turbulent at the leading edge, 0.56 m behind it', [[225, 4.71], [254, 4.63], [282, 4.55], [308, 4.44], [363, 4.28], [401, 4.15], [432, 4.09], [462, 4.06], [504, 4.00], [595, 3.84], [637, 3.75], [693, 3.73]]),
    mason: [mason(8.91, [0.842, 0.743, 0.295, 0.256, 0.288, 0.273, 0.234, 0.187, 0.141, 0.112]), mason(2.94, [0.843, 0.746, 0.292, 0.258, 0.288, 0.276, 0.234, 0.188, 0.324, 0.327]), mason(1.97, [0.842, 0.746, 0.295, 0.258, 0.287, 0.276, 0.239, 0.388, 0.412, 0.475])],
    fire: { id: 'fire-2', who: 'J. H. Lewis Jr. and W. I. Scallion, NASA TN D-3569, 1966, table V', link: NTRS + '19660025567', what: 'Flight of Project Fire II on May 22, 1965: a blunt capsule of 87 kg and 0.67 m diameter, 11.35 km/s and 14.7° below the horizon at 122 km', read: 'The numbers are those of the table. NASA followed the capsule by radar before and after the radio blackout and calculated the part in between, with the density of the air that sounding rockets measured after the flight.', cols: ['altitude_km', 'speed_km_s', 'deceleration_g'],
      rows: [[71.700, 11.322, 3.167], [66.381, 11.236, 6.283], [62.456, 11.121, 10.130], [58.606, 10.936, 15.632], [54.858, 10.659, 22.901], [51.245, 10.264, 31.480], [47.809, 9.729, 42.002], [44.596, 9.029, 54.440], [41.664, 8.139, 67.139], [39.893, 7.452, 72.781], [38.283, 6.728, 74.317], [36.836, 6.012, 72.060], [35.545, 5.327, 67.764], [34.401, 4.689, 62.516]] },
    // cl of the section from its pressures at y/s = distance from the middle over the half span
    mcalister: { id: 'mcalister-takahashi', who: 'K. W. McAlister and R. K. Takahashi, NASA TP 3151, 1991, figure 21', link: 'https://apps.dtic.mil/sti/html/tr/ADA257317/index.html', what: 'Rectangular wing with the section NACA 0015 and square tips, aspect ratio 6.6, Reynolds number 1.5 million, α = 8°. Each point comes from the pressures around one section', read: 'The numbers are printed beside the graphs. The report gives them without a correction for the walls of the tunnel.', cols: ['y_over_half_span', 'cl'],
      rows: [[0.994, 0.45], [0.974, 0.41], [0.944, 0.40], [0.899, 0.47], [0.843, 0.57], [0.773, 0.63], [0.692, 0.65], [0.597, 0.72], [0.490, 0.77], [0.370, 0.77], [0.238, 0.78], [0.094, 0.81]] }
  };
})();

(function () {
  const C = Play.calc, { nice, BLUE, RED, GRAY, BODY, rad, range, fx, stream, num, CODE, terms, rows, OLD, tx, n, sci } = Play.kit;
  const { layer, profile, ALONG, HOWS } = Play.layers;
  const { sin, cos, sqrt, abs, PI, min, max, hypot } = Math;
  // the mean and the largest difference of measured friction from the curve, as parts of the curve
  const misses = (v, rows) => { const s = layer(v), l = s.top.out, d = rows.map(([R, c]) => { const x = R / s.Re; let i = 0; while (i < l.length - 2 && l[i + 1].x < x) i++; const [a, b] = [l[i], l[i + 1]]; return c / (a.cf + (x - a.x) / (b.x - a.x) * (b.cf - a.cf)) - 1; }); return [d.reduce((a, b) => a + b, 0) / d.length, Math.max(...d.map(abs))]; };
  Play.add({
    id: 'boundary-layer', name: 'Boundary layer',
    params: [{ name: 'body', label: 'Surface', v: 'Airfoil', of: ['Flat plate', 'Airfoil', 'Cylinder'] }, num('Re', 'log₁₀ of the Reynolds number', 6, 4, 7.5, 0.1, [4, 7.5, 0.02]), num('trip', 'Trip at (1 = no trip)', 1, 0.02, 1, 0.02, [0.02, 1, 0.01]), num('a', 'α, degrees (airfoil)', 4, -4, 14, 0.5), { ...CODE, v: '0012' }, { name: 'plot', label: 'Plot along the surface', v: 'Skin friction', of: Object.keys(ALONG) }],
    play: {
      about: 'Follow the layer along a plate, an airfoil or a cylinder: laminar, then turbulent, then perhaps separated. Trip it, or change the Reynolds number.',
      runs: [
        { name: 'Raise Re', path: v => [{ set: { Re: 4.5 }, s: 1 }, { set: { Re: 7.5 }, s: 8 }, { set: { Re: v.Re }, s: 1.5 }] },
        { name: 'Move the trip', path: v => [{ set: { trip: 0.99 }, s: 0.5 }, { set: { trip: 0.02 }, s: 6 }, { set: { trip: v.trip }, s: 1.5 }] }
      ],
      measured: [
        { data: MEASURED.laminar, set: { body: 'Flat plate', Re: 5.8, trip: 1, plot: 'Skin friction' }, like: ['body', 'trip', 'plot'], ask: 'The circles are friction on a flat plate, measured with a balance under a small piece of the wall. The layer is laminar. Does the computed curve go through them?',
          then: v => { const [m, s] = misses(v, MEASURED.laminar.rows); return `Yes. On average the measured friction differs from the curve by ${fx(100 * abs(m), 0)}%. Single points lie up to ${fx(100 * s, 0)}% away, which shows how hard this measurement is. In the test the balance stayed at its place and the speed changed. On a plate only Re_x counts, so each circle stands where this plate has the same Re_x. Change the Reynolds number, and the circles move along the curve.`; } },
        { data: MEASURED.turbulent, set: { body: 'Flat plate', Re: 5.85, trip: 0.02, plot: 'Skin friction' }, like: ['body', 'trip', 'plot'], ask: 'Here a trip at the leading edge makes the layer turbulent, in the test and in the calculation. How well does the turbulent method do?',
          then: v => { const [m, s] = misses(v, MEASURED.turbulent.rows), cf = (l, R) => l.reduce((a, q) => (abs(q[0] - R) < abs(a[0] - R) ? q : a))[1], R = MEASURED.turbulent.rows[4][0]; return `The measured friction is ${fx(100 * m, 0)}% higher on average and at most ${fx(100 * s, 0)}%. This method is not a solution of the flow equations: it rests on fits to other tests, so it had to be checked. Compare with the laminar test: near Re_x = ${R.toLocaleString('en-US')} the turbulent friction is ${fx(cf(MEASURED.turbulent.rows, R) / cf(MEASURED.laminar.rows, R), 1)} times as large.`; } }
      ],
      steps: [
        { name: 'Thickness', ask: 'A laminar layer on a flat plate. Re goes from 10⁴ to 10⁶. What happens to its thickness δ/L at the end?', pick: ['A tenth', 'A hundredth', 'It grows'], right: 0, wrong: { 1: 'That would need δ/L to go with 1/Re. Momentum spreads by diffusion, and that brings a square root.', 2: 'The layer grows along the plate. But a higher Reynolds number means less influence of the viscosity at the same place.' }, from: { body: 'Flat plate', Re: 4, trip: 1, plot: 'Thickness δ' }, set: { body: 'Flat plate', Re: 6, trip: 1, plot: 'Thickness δ' }, vs: true, then: 'A tenth: δ/L = 5/√Re for a laminar layer. The higher the Reynolds number, the thinner the layer.' },
        { name: 'Friction', ask: 'The same plate at Re = 10⁶, once laminar and once tripped at the front. How much friction does the turbulent layer make?', pick: ['Less', 'The same', 'About three times'], right: 2, wrong: { 0: 'Turbulence costs friction. What it can lower is the pressure drag of a blunt body.', 1: 'The stream is the same, but friction depends on the slope of the profile at the wall, and that is different.' }, from: { body: 'Flat plate', Re: 6, trip: 1, plot: 'Skin friction' }, set: { body: 'Flat plate', Re: 6, trip: 0.02, plot: 'Skin friction' }, vs: true, then: 'About three times. Mixing brings fast air close to the wall, so the profile is fuller and steeper there.' },
        { name: 'The golf ball', ask: 'A cylinder at Re = 5 × 10⁴. We trip the layer with a wire near the front. What does the separation point do?', pick: ['Moves forward', 'Stays', 'Moves back'], right: 2, wrong: { 0: 'One might expect the turbulent layer to give up earlier. But it has more momentum close to the wall.', 1: 'Where a layer separates depends on its profile, and the wire changes that.' }, from: { body: 'Cylinder', Re: 4.7, trip: 1, plot: 'Skin friction' }, set: { body: 'Cylinder', Re: 4.7, trip: 0.2, plot: 'Skin friction' }, vs: true, then: 'It moves back, here by 26°. The turbulent layer holds on longer against rising pressure, the wake narrows and pressure drag falls. Dimples do this.' },
        { name: 'Angle of attack', ask: 'An airfoil at Re = 10⁶ goes from α = 0 to 6°. What does transition on the upper side do?', pick: ['Moves forward', 'Stays', 'Moves back'], right: 0, wrong: { 1: 'The Reynolds number stays, but the pressure along the upper side changes a lot with α.', 2: 'That is what happens on the lower side.' }, from: { body: 'Airfoil', code: '0012', a: 0, Re: 6, trip: 1, plot: 'Edge speed' }, set: { body: 'Airfoil', code: '0012', a: 6, Re: 6, trip: 1, plot: 'Edge speed' }, vs: true, then: 'Forward, almost to the nose. The suction peak is followed by rising pressure, and that destabilizes the laminar layer.' },
        { name: 'A small drone', ask: 'The same airfoil at α = 4°, but Re falls from 10⁶ to 3 × 10⁴, as on a small drone. What happens on the upper side?', pick: ['Less friction, all is well', 'The layer separates early'], right: 1, wrong: { 0: 'At a lower Reynolds number the friction coefficient grows. And a laminar layer can follow only a small rise of pressure.' }, from: { body: 'Airfoil', code: '0012', a: 4, Re: 6, trip: 1, plot: 'Shape factor H' }, set: { body: 'Airfoil', code: '0012', a: 4, Re: 4.5, trip: 1, plot: 'Shape factor H' }, then: 'It separates early, still laminar, near x/c = 0.27, and does not come back. Small airfoils use trips or thin sections against this.' }
      ],
      draw: [
        { name: 'Friction behind a trip', ask: 'Air flows along a flat plate at a Reynolds number of 1 million. A thin wire at 30% of its length makes the laminar boundary layer turbulent. Draw the friction along the plate.', set: { body: 'Flat plate', Re: 6, trip: 0.3, plot: 'Skin friction' },
          x: [0, 1, 'Along the plate, x/c', [[0, 'front'], [0.3, 'wire'], 0.6, 0.8, 1]], y: [0, 0.008, 'Skin friction τ_w/q_∞', [0, 0.002, 0.004, 0.006, 0.008]], curve: v => layer(v).top.out.filter(q => q.x > 0.0065).map(q => [q.x, ALONG['Skin friction'][1](q)]),
          look: [{ say: 'The friction is high at the leading edge and falls behind it.', ok: g => g.at(0.02) > 1.3 * g.at(0.25) }, { say: 'It jumps up at the wire.', ok: g => max(g.at(0.34), g.at(0.4), g.at(0.45)) > 1.5 * g.at(0.27) }, { say: 'Behind the wire it falls again, but slowly.', ok: g => g.at(0.42) > 1.02 * g.at(0.95) && g.at(0.95) > 0.4 * g.at(0.42) }],
          then: t => `A thin layer has a steep velocity profile at the wall, so the friction is highest at the leading edge. As the layer grows the friction falls. Turbulence brings fast air down to the wall: the friction jumps to ${fx(t.at(0.33) / t.at(0.28), 1)} times its value. At the end of the plate it is still higher than anywhere on the laminar part behind x/c = 0.05.` }
      ],
      lesson: [
        { say: 'Air sticks to the wall. The speed grows from zero to its outer value in a thin layer. On this plate it is laminar, drawn blue, and grows like √x.', set: { body: 'Flat plate', Re: 6, trip: 1, plot: 'Thickness δ' } },
        { say: 'Trip the layer and it turns turbulent, drawn orange. It grows faster, and its profile is fuller. Compare the two profiles at the right.', set: { body: 'Flat plate', Re: 6, trip: 0.3, plot: 'Thickness δ' } },
        { say: 'The fuller profile is steeper at the wall, so the friction jumps up at transition.', set: { body: 'Flat plate', Re: 6, trip: 0.3, plot: 'Skin friction' } },
        { say: 'On a cylinder the outer flow speeds up to 90° and then slows. The rising pressure stops the slow air near the wall: the friction falls to zero and the layer separates.', set: { body: 'Cylinder', Re: 4.7, trip: 1, plot: 'Skin friction' } },
        { say: 'At a higher Reynolds number the layer turns turbulent as it leaves, comes back and stays on longer. This is the drag crisis: a narrower wake, less pressure drag. For a smooth cylinder it is measured near Re = 3 × 10⁵; this model has it too early.', from: { body: 'Cylinder', Re: 4.7, trip: 1, plot: 'Skin friction' }, set: { body: 'Cylinder', Re: 6, trip: 1, plot: 'Skin friction' }, vs: true },
        { say: 'An airfoil has it all: laminar at the nose, transition, and rising pressure toward the trailing edge. The shape factor H shows how close separation is.', set: { body: 'Airfoil', code: '0012', a: 4, Re: 6, trip: 1, plot: 'Shape factor H' } }
      ]
    },
    make(f, v) {
      const s = layer(v), old = v.ref && layer(v.ref), foil = v.body === 'Airfoil', round = v.body === 'Cylinder', L = 90, W = 920, unit = foil ? 860 : round ? 290 : W, { top } = s, a = foil ? rad(v.a) : 0, LAM = 'laminar', TUR = 'turbulent', T = 'turbulent-ink';
      const o = foil ? [110 + unit * 0.25, 262] : round ? [500, 242] : [L, 380], put = (q, k = 1) => (round ? [o[0] - unit / 2 * cos(q.x * PI), o[1] - k * unit / 2 * sin(q.x * PI)] : foil ? [o[0] + unit * ((q.x - 0.25) * cos(a) + q.y * sin(a)), o[1] - unit * (q.y * cos(a) - (q.x - 0.25) * sin(a))] : [L + W * q.x, o[1]]);
      const thick = max(...[s, ...(old && v.ref.body === v.body ? [old] : [])].flatMap(z => [z.top, z.low]).filter(Boolean).flatMap(z => z.out.map(q => q.d99))) * unit, k = [1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70].reduce((b, z) => (z * thick <= (round ? 42 : 105) ? z : b), 1);
      // the layer on one side: k = 1 above and -1 below
      const side = (run, up) => { const p = run.out.map(q => put(q, up)), nor = p.map((q, i) => { const b = p[max(0, i - 1)], c = p[min(p.length - 1, i + 1)], l = hypot(c[0] - b[0], c[1] - b[1]) || 1; return [up * (c[1] - b[1]) / l, -up * (c[0] - b[0]) / l]; }); return { run, up, p, nor, rim: p.map((q, i) => [q[0] + nor[i][0] * run.out[i].d99 * unit * k, q[1] + nor[i][1] * run.out[i].d99 * unit * k]) }; };
      const sides = [side(top, 1), ...(foil ? [side(s.low, -1)] : round ? [side(top, -1)] : [])], gone = [];
      sides.forEach(({ run, up, p, nor, rim }) => {
        const j = run.out.findIndex(q => !q.lam), cutAt = j < 0 ? p.length - 1 : j, both = (i0, i1) => [...p.slice(i0, i1 + 1), ...rim.slice(i0, i1 + 1).reverse()];
        if (cutAt > 0) f.line(both(0, cutAt), { c: LAM, w: 0.1, area: true }); if (j >= 0 && j < p.length - 1) f.line(both(j, p.length - 1), { c: TUR, w: 0.1, area: true });
        f.line(rim.slice(0, cutAt + 1), { c: BLUE, w: 2.5 }); if (j >= 0) f.line(rim.slice(j), { c: T, w: 2.5 });
        if (run.off != null) { const e = p.length - 1, t = [-up * nor[e][1], up * nor[e][0]], A = Math.atan2(-t[1], t[0]); let q = rim[e]; const l = [p[e], q]; for (let i = 1; i <= 24; i++) { const b = A * max(0, 1 - i / 14); q = [q[0] + 11 * cos(b), q[1] - 11 * sin(b)]; if (q[0] > 1040) break; l.push(q); } f.line(l, { c: RED, w: 3, dash: 'dash' }); gone.push({ up, l, at: p[e] }); }
      });
      if (round) f.line(range(73, i => [o[0] + unit / 2 * cos(i * PI / 36), o[1] + unit / 2 * sin(i * PI / 36)]), BODY); else if (foil) f.line(C.foil(v.code).outline(100).map(([x, y]) => put({ x, y })), BODY); else f.line([[L, o[1] + 4], [L + W, o[1] + 4]], { w: 8 });
      const S = sides[0], name = foil ? 'x/c' : round ? 'θ' : 'x/L', say = x => (round ? `${fx(x * 180, 0)}°` : fx(x, 2)), near = x => S.run.out.reduce((b, q, i) => (abs(q.x - x) < abs(S.run.out[b].x - x) ? i : b), 0);
      (round ? [0.2, 0.35, 0.5, 0.63] : [0.1, 0.25, 0.45, 0.65, 0.85]).forEach(x => { const i = near(x), q = S.run.out[i]; if (abs(q.x - x) > 0.04 || i < 2) return; const [m, c] = [S.nor[i], S.p[i]], t = [-m[1], m[0]], g = range(11, j => { const e = j / 10, h = e * q.d99 * unit * k, u = 46 * profile(q, e); return [c[0] + m[0] * h + t[0] * u, c[1] + m[1] * h + t[1] * u]; }); f.line([c, S.rim[i]], { w: 1.5, c: GRAY }).line(g, { w: 2.5, c: q.lam ? BLUE : T }); });
      const mark = (x, c) => { const i = near(x); f.dot(S.p[i], { c, w: 11 }); };
      if (top.turn != null) mark(top.turn, T); if (top.off != null) mark(top.off, RED);
      f.text(60, 26, { 'Flat plate': 'Flat plate', Airfoil: `NACA ${v.code}`.replace('NACA @', ''), Cylinder: 'Cylinder' }[v.body] + `, layer drawn ${k > 1 ? `${k} times as thick` : 'to scale'}`, { at: 0, size: 26 });
      const y9 = 455; f.dot([L + 6, y9], { c: BLUE, w: 9 }).text(L + 22, y9, 'Laminar', { at: 0, size: 24, c: BLUE }).dot([L + 146, y9], { c: T, w: 9 }).text(L + 162, y9, top.turn == null ? 'Turbulent: none here' : `Turbulent from ${name} = ${say(top.turn)}`, { at: 0, size: 24, c: T }).dot([L + 510, y9], { c: RED, w: 9 }).text(L + 526, y9, top.off == null ? 'Separation: none' : `Separation at ${name} = ${say(top.off)}`, { at: 0, size: 24, c: RED });
      // along the surface
      const [label, val] = ALONG[v.plot], shown = z => z.top.out.filter(q => q.x > 0.03 || v.plot === 'Edge speed').map(val), hi = f.reach(0, max(1e-4, ...shown(s), ...(old ? shown(old) : [])) * 1.05), st = nice(hi / 3.5), Q = f.axes({ x: L, y: 540, w: W, h: 235, xr: [0, 1], yr: [0, hi], xt: [], yt: range(Math.floor(hi / st + 1e-9) + 1, i => i * st), dy: max(0, -Math.floor(Math.log10(st) + 1e-9)), xl: name, yl: '' }), clip = q => Q(q.x, min(hi, val(q)));
      range(6, i => i / 5).forEach(x => { const q = Q(x, 0); f.line([q, [q[0], q[1] + 9]], { w: 3 }).text(q[0], q[1] + 28, round ? `${x * 180}°` : fx(x, 1), { size: 24 }); });
      f.text(L + 16, 518, label + (v.plot === 'Thickness δ' ? { Airfoil: '/c', Cylinder: '/D' }[v.body] || '/L' : '') + (foil ? ', upper surface' : ''), { at: 0, size: 26, c: BLUE });
      const curve = (run, look) => { let l = run.out.filter((q, i) => i > 0 || v.plot === 'Edge speed'); const over = l.reduce((m, q, i) => (q.x < 0.05 && val(q) > hi ? i : m), 0); l = l.slice(over); const j = l.findIndex(q => !q.lam); if (look) { f.line(l.map(clip), look); return; } if (j !== 0) f.line((j < 0 ? l : l.slice(0, j)).map(clip), { c: BLUE }); if (j > 0) f.line([clip(l[j - 1]), clip(l[j])], { c: T, w: 2.5, dash: 'dash' }); if (j >= 0) f.line(l.slice(j).map(clip), { c: T }); if (run.off != null) f.dot(clip(l[l.length - 1]), { c: RED, w: 11 }); };
      if (old) curve(old.top, OLD); curve(top); if (f.test) f.points(Q, f.test.data.rows.map(([Rx, cf]) => [Rx / s.Re, cf]), { key: [760, 518] });
      const facts = (s, v) => { const { top: t } = s, e = t.end, p = x => (v.body === 'Cylinder' ? `${fx(x * 180, 0)}°` : fx(x, 3)); return [['Reynolds number', Number(s.Re.toPrecision(3)).toLocaleString('en-US')], ['Transition at', t.turn == null ? 'none' : p(t.turn), T], ['Separation at', t.off == null ? 'none' : p(t.off), RED], ['δ at the end', `${fx(e.d99 * 100, 2)}%`], ['Re_θ at the end', fx(e.Rt, 0)], ['Shape factor H there', fx(e.H, 2)], [{ Airfoil: 'Profile drag c_d', Cylinder: 'Drag' }[v.body] || 'Friction C_F, one side', s.cd == null ? (v.body === 'Cylinder' ? '–' : 'separated') : fx(s.cd, 5), BLUE]]; };
      rows(f, 1120, 70, facts(s, v), v, old && facts(old, v.ref));
      // two profiles beside each other
      const R = f.axes({ x: 1170, y: 440, w: 310, h: 300, xr: [0, 1], yr: [0, 1], xt: [0, 0.5, 1], yt: [0, 0.5, 1], xl: 'u/u_e', yl: '' }), lastLam = [...top.out].reverse().find(q => q.lam && q.s > 0), firstT = top.out.filter(q => !q.lam), tq = firstT.length ? firstT[firstT.length - 1] : null, prof = q => range(41, i => { const e = (i / 40) ** 2; return R(profile(q, e), e); });
      f.text(1186, 418, 'y/δ', { at: 0, size: 24 }); if (lastLam) f.line(prof(lastLam), { c: BLUE }).text(1190, 462, `At ${say(lastLam.x)}, H = ${fx(lastLam.H, 2)}`, { at: 0, size: 24, c: BLUE }); if (tq) f.line(prof(tq), { c: T }).text(1190, 496, `At ${say(tq.x)}, H = ${fx(tq.H, 2)}`, { at: 0, size: 24, c: T });
      // specks
      const pts = sides.flatMap(z => z.p.map((q, i) => ({ q, n: z.nor[i], z, i }))), box = foil ? out => { let r = false; const l = shape; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > out[1]) !== (l[j][1] > out[1]) && out[0] < (l[j][0] - l[i][0]) * (out[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) r = !r; return r; } : null, shape = foil ? C.foil(v.code).outline(60).map(([x, y]) => put({ x, y })) : null;
      f.flow = { inlet: round || foil ? [50, 50, 425] : [L - 40, 60, 376], out: 1040, at: (x, y) => {
        if (y < 40 || y > 430) return null; let u, w; const V = 230;
        if (round) { const X = (x - o[0]) / unit * 2, Y = (o[1] - y) / unit * 2, r = X * X + Y * Y; if (r < 1) return null; u = 1 - (X * X - Y * Y) / (r * r); w = -2 * X * Y / (r * r); }
        else if (foil) { if (box([x, y])) return null; const X = (x - o[0]) / unit, Y = (o[1] - y) / unit, [p, q] = s.P.at(0.25 + X * cos(a) - Y * sin(a), X * sin(a) + Y * cos(a)); u = p * cos(a) + q * sin(a); w = q * cos(a) - p * sin(a); } else { if (y > o[1]) return null; u = 1; w = 0; }
        for (const g of gone) { const l = g.l, i = l.findIndex(q => q[0] >= x), yy = i < 0 ? l[l.length - 1][1] : l[i][1]; if (x > g.at[0] && (g.up > 0 ? y > yy && (y < o[1] || !round) && (round || y < g.at[1] + 200) && (round || y < yy + 70) : y < yy && (y > o[1] || !round) && (round || y > yy - 70))) return [14, 6 * sin(x / 23 + y / 9)]; }
        let b = null, d = 1e9; for (const q of pts) { const e = hypot(q.q[0] - x, q.q[1] - y); if (e < d) { d = e; b = q; } } const st = b.z.run.out[b.i], h = max(0, (x - b.q[0]) * b.n[0] + (y - b.q[1]) * b.n[1]), de = st.d99 * unit * k, m = b.i > 0 && b.i < b.z.p.length - 1 || !foil ? max(0.02, profile(st, de > 0 ? h / de : 1)) : 1; return [u * V * m, -w * V * m];
      } };
      // what a tap explains
      const lamTip = q => ({ title: `Laminar layer at ${name} = ${say(q.x)}`, tex: tx`\theta^2=\frac{0.45\,\nu}{u_e^6}\int_0^s u_e^5\,\mathrm ds\ \Rightarrow\ Re_\theta=${n(q.Rt, 0)}\\ \lambda=\frac{\theta^2}{\nu}\frac{\mathrm du_e}{\mathrm ds}=${n(q.l, 3)},\qquad H=${n(q.H, 2)},\qquad c_f=\frac{2\,l(\lambda)}{Re_\theta}=${n(q.cf, 5)}`, say: `Thwaites’ method. λ > 0 where the flow speeds up; at λ = −0.09 the friction is zero and the layer separates. δ is ${fx(q.d99 * 100, 2)}% of the length.` });
      const turTip = q => ({ title: `Turbulent layer at ${name} = ${say(q.x)}`, tex: tx`\frac{\mathrm d\theta}{\mathrm ds}=\frac{c_f}{2}-(H+2)\frac{\theta}{u_e}\frac{\mathrm du_e}{\mathrm ds},\qquad Re_\theta=${n(q.Rt, 0)}\\ c_f=0.246\times10^{-0.678H}Re_\theta^{-0.268}=${n(q.cf, 5)},\qquad H=${n(q.H, 2)}`, say: `Momentum balance with Head’s entrainment method for H. Separation is near H = 2.4. δ is ${fx(q.d99 * 100, 2)}% of the length.` });
      const turnTip = () => { if (top.turn == null) return { title: 'No transition', tex: tx`Re_\theta<1.174\left(1+\frac{22400}{Re_x}\right)Re_x^{0.46}`, say: 'Michel’s criterion is not reached before the end or before the layer separates.' }; const q = top.out[near(top.turn)]; return { trip: { title: 'Transition at the trip', tex: tx`Re_{\theta}=${n(q.Rt, 0)}`, say: 'A wire or a strip of roughness disturbs the layer. Here it is assumed to work at any Reynolds number; a real trip needs a high enough one.' }, natural: { title: 'Natural transition', tex: tx`Re_\theta\ge 1.174\left(1+\frac{22400}{Re_x}\right)Re_x^{0.46},\qquad Re_x=${sci(q.Rx)}`, say: 'Michel’s criterion, a fit to experiments in quiet air. Noise, roughness or turbulence in the stream bring transition forward.' }, bubble: { title: 'Transition in a separation bubble', tex: tx`\lambda=-0.09,\qquad Re_{\delta^*}>500`, say: 'The laminar layer separates, turns turbulent in the shear layer and reattaches. The bubble is short and is taken as a point here.' } }[top.how]; };
      const offTip = () => { if (top.off == null) return { title: 'No separation', tex: top.end.lam ? tx`\lambda=${n(top.end.l, 3)}>-0.09` : tx`H=${n(top.end.H, 2)}<2.4`, say: 'The layer still has enough momentum near the wall at the end.' }; const q = top.end; return { title: `${q.lam ? 'Laminar' : 'Turbulent'} separation at ${name} = ${say(q.x)}`, tex: q.lam ? tx`\lambda=\frac{\theta^2}{\nu}\frac{\mathrm du_e}{\mathrm ds}=-0.09\ \Rightarrow\ \tau_w=0` : tx`H=\frac{\delta^*}{\theta}\ge 2.4`, say: round ? 'Measured: near 80° for a laminar layer and 120° for a turbulent one. The real wake changes the outer flow; this inviscid one does not know about it.' : 'The slow air near the wall can no longer climb against the rising pressure. The dashed line behind it is only a sketch.' }; };
      const cdTip = () => (foil ? { title: 'Profile drag', tex: tx`c_d=\sum_{\text{up, low}}2\theta_{te}\,u_{e,te}^{(H_{te}+5)/2}${s.cd == null ? '' : `=${n(s.cd, 5)}`}`, say: s.cd == null ? 'The formula of Squire and Young needs an attached layer up to the trailing edge, on both sides.' : 'Squire and Young: the momentum missing far behind the airfoil, from the layers of both sides near the trailing edge.' } : round ? { title: 'Drag of the cylinder', tex: tx`C_D\approx1.2\ \text{(laminar separation)},\qquad C_D\approx0.3\ \text{(after the drag crisis)}`, say: 'Typical measured values. Most of it is pressure drag from the wake, which a boundary-layer method alone cannot give.' } : { title: 'Friction on one side', tex: tx`C_F=\frac{1}{L}\int_0^L c_f\,\mathrm dx=\frac{2\theta(L)}{L}=${n(s.cd, 5)},\qquad \frac{1.328}{\sqrt{Re}}=${n(1.328 / sqrt(s.Re), 5)}`, say: 'The second number is the laminar result of Blasius for this Reynolds number.' });
      const here = x => { const q = top.out[near(x)]; if (top.off != null && x > top.off - 0.012) return offTip(); if (top.turn != null && abs(x - top.turn) < 0.012) return turnTip(); return q.lam ? lamTip(q) : turTip(q); }, endTip = () => (top.end.lam ? lamTip(top.end) : turTip(top.end));
      const table = [() => ({ title: 'Reynolds number', tex: tx`Re=\frac{\rho V_\infty\,${foil ? 'c' : round ? 'D' : 'L'}}{\mu}=10^{${n(v.Re, 2)}}=${sci(s.Re)}`, say: 'Inertia against viscosity. A small drone flies near 10⁵, a light airplane near 5 × 10⁶, an airliner above 2 × 10⁷.' }), turnTip, offTip, endTip, endTip, () => ({ title: 'Shape factor', tex: tx`H=\frac{\delta^*}{\theta}=\frac{\int(1-u/u_e)\,\mathrm dy}{\int(u/u_e)(1-u/u_e)\,\mathrm dy}=${n(top.end.H, 2)}`, say: 'About 2.6 for a laminar layer on a plate and 1.4 for a turbulent one. It rises toward separation.' }), cdTip];
      f.tip = (x, y) => {
        if (x > 1105 && y > 48 && y < 335) return table[max(0, min(6, Math.round((y - 70) / 40)))](); if (x > 1130 && y > 400 && y < 780) return table[5](); if (x < L - 20 || x > 1050) return null;
        if (y > 435 && y < 475) return x < L + 140 ? lamTip(lastLam || top.out[1]) : x < L + 500 ? turnTip() : offTip(); if (y > 500 && y < 830) return here(max(0.004, min(1, (x - L) / W))); if (y > 435) return null;
        const b = S.p.reduce((m, q, i) => (hypot(q[0] - x, q[1] - y) < m[0] ? [hypot(q[0] - x, q[1] - y), i] : m), [1e9, 0]); if (b[0] < 130) return here(top.out[b[1]].x); const u = f.flow.at(x, y); return u ? { title: 'Outer flow', tex: tx`p+\tfrac12\rho u_e^2=\text{const},\qquad \frac{\mathrm dp}{\mathrm ds}=-\rho u_e\frac{\mathrm du_e}{\mathrm ds}`, say: 'Outside the layer friction does not matter. Where the outer flow slows down, the pressure rises and pushes against the layer.' } : null;
      };
      const REF = foil ? 'c' : round ? 'D' : 'L', LAYER = [round ? 'theta_deg' : 'x_over_' + REF, `delta_over_${REF}`, `delta_star_over_${REF}`, `momentum_thickness_over_${REF}`, 'H', 'tau_w_over_qinf', 'ue_over_Vinf', 'Re_theta', 'turbulent'], sheet = run => run.out.slice(1).map(q => [round ? 180 * q.x : q.x, q.d99, q.H * q.t, q.t, q.H, q.cf * q.u * q.u, q.u, q.Rt, +!q.lam]), told = `turbulent = 1 behind transition, 0 ahead of it. ${s.top.off != null || (foil && s.low.off != null) ? 'A side ends where its layer separates' : 'The layer is followed to the end'}`;
      f.save('layer', foil ? 'Layer, upper side' : 'Layer along the surface', LAYER, () => sheet(top), told);
      if (foil) f.save('layer-lower', 'Layer, lower side', LAYER, () => sheet(s.low), told);
      terms(f, `${foil ? 'outer flow from an inviscid panel method' : round ? 'outer flow of an ideal cylinder, u_e = 2V_∞ sin θ' : 'constant outer speed'}, not changed by the layer or its wake. Thwaites, Michel and Head methods. Wakes are sketched.`);
      return `${top.turn == null ? 'The layer stays laminar' : `Transition at ${name} = ${say(top.turn)}, ${HOWS[top.how]}`}${top.off == null ? ', and no separation' : `; ${top.end.lam ? 'laminar' : 'turbulent'} separation at ${name} = ${say(top.off)}`}.${round ? (v.Re > 4.75 && v.Re < 5.5 && v.trip > 0.99 && top.end && !top.end.lam ? ' In experiments a smooth cylinder is still laminar at this Reynolds number: separation near 80° and a drag coefficient near 1.2. The drag crisis comes near Re = 3 × 10⁵. This model lets the layer come back to the wall too early.' : ' Measured: near 80° laminar and 120° turbulent, because the real wake changes the outer flow.') : foil ? ' Stall is not predicted: that needs the layer to act back on the outer flow.' : ''}`;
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
   A curve drawn by the reader before the computed one is shown: play.draw of a playground (format at the top of figures.js).
   Play.sheet makes the axes in which the reader draws, with a mouse, a finger, a pen or the keys, and lays the curve of the model over
   the drawing. The page around it, the buttons and the words are in playground.js.
   ===================================================================== */
(function () {
  const { abs, min, max, round, floor } = Math, N = 120, SVG = 'http://www.w3.org/2000/svg', r1 = x => +x.toFixed(1), minus = t => String(t).replace('-', '−');
  /* What can be asked about a curve, the reader's or that of the model: its value at u, the highest and lowest value and where they are, and the mean from
     a to b. Outside the part that was drawn it keeps the last value. */
  function facts(l) {                  // l = [[u, w], ...] with rising u; two points with one u are a jump
    const at = u => { if (u <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (u <= l[i][0]) { const [a, b] = [l[i - 1], l[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return l[l.length - 1][1]; };
    const top = l.reduce((a, b) => (b[1] > a[1] ? b : a)), low = l.reduce((a, b) => (b[1] < a[1] ? b : a));
    return { at, max: top[1], maxAt: top[0], min: low[1], minAt: low[0], mean: (a, b) => { let s = 0; for (let i = 0; i < 40; i++) s += at(a + (b - a) * (i + 0.5) / 40); return s / 40; } };
  }
  // "c_l" and "C_{D,i}" with real subscripts, as text of an SVG
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), sub = (t, size) => t.split(/(_\{[^}]*\}|_.)/).filter(Boolean).map(s => (s[0] === '_' && s.length > 1 ? `<tspan dy="${r1(size * 0.22)}" font-size="${r1(size * 0.72)}">${esc(s[1] === '{' ? s.slice(2, -1) : s[1])}</tspan><tspan dy="${r1(-size * 0.22)}" font-size="${size}">\u200b</tspan>` : esc(s))).join('');
  // on a small sheet the numbers that would touch a word of the same axis are left out
  const roomy = (l, px, size) => { const taken = []; return l.map((q, i) => [q, i]).sort((a, b) => (b[0][1].length > 3) - (a[0][1].length > 3) || a[1] - b[1]).filter(([[v, t]]) => { const w = t.length * size * 0.5, e = v === l[0][0] && t.length > 3 ? 0 : v === l[l.length - 1][0] && t.length > 3 ? 1 : 0.5, a = px(v) - e * w, b = a + w; if (taken.some(([c, d]) => a < d + size * 0.4 && b > c - size * 0.4)) return false; taken.push([a, b]); return true; }).map(q => q[0]); };
  const ticksOf = a => (a[3] || [a[0], (a[0] + a[1]) / 2, a[1]]).map(t => (Array.isArray(t) ? t : [t, minus(+t.toFixed(6))]));

  /* box = the element to fill, q = the task, small = for a phone, changed = called when the drawing has changed. The free variable u of q.x runs to the right, or
     upward with q.up; the drawing is one value w of q.y for each of N + 1 values of u. */
  Play.sheet = function (box, q, small, changed) {
    const W = small ? 1000 : 1600, H = small ? 960 : 700, size = small ? 38 : 27, X0 = small ? 130 : 120, X1 = W - (small ? 40 : 60), Y0 = small ? 132 : 78, Y1 = H - (small ? 112 : 84), U = q.x, V = q.y, across = q.up ? V : U, upward = q.up ? U : V;
    const px = a => X0 + (X1 - X0) * (a - across[0]) / (across[1] - across[0]), py = b => Y1 - (Y1 - Y0) * (b - upward[0]) / (upward[1] - upward[0]), P = ([u, w]) => (q.up ? [px(w), py(u)] : [px(u), py(w)]), u_ = i => U[0] + (U[1] - U[0]) * i / N;
    const text = (x, y, t, at = 'middle', c = 'ink', cls = '') => `<text x="${r1(x)}" y="${r1(y + size * 0.35)}" text-anchor="${at}" font-size="${size}"${cls} style="fill:var(--${c})">${sub(t, size)}</text>`, line = (a, b, c, w, more = '') => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" style="stroke:var(--${c})" stroke-width="${w}"${more}/>`;
    const path = l => l.map(p => P(p).map(r1).join(',')).join(' '), svg = document.createElementNS(SVG, 'svg'), truth = q.curve(q.values);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'application'); svg.setAttribute('tabindex', '0'); svg.setAttribute('class', 'sheet-svg'); svg.style.setProperty('--shape', W / H);
    svg.setAttribute('aria-label', `Empty axes to draw in: ${q.y[2]} against ${q.x[2]}. ${q.up ? 'The up and down arrow keys move along the height, left and right change the value there.' : 'The left and right arrow keys move along the axis, up and down change the height of the curve there.'}`.replace(/_\{?([^}\s]*)\}?/g, ' $1'));
    const grid = ticksOf(across).map(([v]) => line([px(v), Y0], [px(v), Y1], 'line', 1.6)).join('') + roomy(ticksOf(across), px, size).map(([v, t]) => text(px(v), Y1 + size * 1.15, t, v === across[0] && t.length > 3 ? 'start' : v === across[1] && t.length > 3 ? 'end' : 'middle')).join('') + ticksOf(upward).map(([v, t]) => line([X0, py(v)], [X1, py(v)], 'line', 1.6) + text(X0 - 14, py(v), t, 'end')).join('');
    const zero = upward[0] * upward[1] < 0 ? line([X0, py(0)], [X1, py(0)], 'mach', 2.4) : '', side = across[0] * across[1] < 0 ? line([px(0), Y0], [px(0), Y1], 'mach', 2.4) : '';
    // a name of its own for each sheet, because the page may hold more than one after another
    svg.innerHTML = `<defs><clipPath id="pg_clip"><rect x="${X0 - 4}" y="${Y0 - 4}" width="${X1 - X0 + 8}" height="${Y1 - Y0 + 8}"/></clipPath></defs><rect class="paper" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/>${grid}${zero}${side}${line([X0, Y0], [X0, Y1], 'ink', 3)}${line([X0, Y1], [X1, Y1], 'ink', 3)}${text(small ? 14 : 24, size * 0.85, upward[2], 'start')}${text(X1, H - size * 0.8, across[2], 'end')}<g class="names"></g><g clip-path="url(#pg_clip)">${q.before ? `<polyline class="before" points="${path(q.before(q.values))}"/>` : ''}<g class="mine"></g><g class="model"></g></g><g class="given">${(q.given || []).map(([u, t, dx = 1, dy = -1]) => { const w = facts(truth).at(u), p = P([u, w]); return `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${small ? 13 : 10}" style="fill:var(--ink)"/><text class="halo" x="${r1(p[0] + dx * size * 0.7)}" y="${r1(p[1] + dy * size * 0.75 + size * 0.35)}" text-anchor="${dx < 0 ? 'end' : 'start'}" font-size="${size}">${sub(t, size)}</text>`; }).join('')}</g><g class="cursor"></g>`;
    const part = c => svg.querySelector('.' + c), said = document.createElement('p'); said.className = 'sr'; said.setAttribute('role', 'status'); box.replaceChildren(svg, said);
    let w = new Array(N + 1).fill(null), pen = null, last = null, key = null, held = null, done = false;
    const drawn = () => w.map((z, i) => (z === null ? null : [u_(i), z])).filter(Boolean), share = () => { const l = w.map((z, i) => (z === null ? -1 : i)).filter(i => i >= 0); return l.length ? (l[l.length - 1] - l[0]) / N : 0; };
    function paint() {                 // what is drawn as a full line, and the gaps between two parts dashed
      const parts = [], gaps = []; let now = null, end = null; w.forEach((z, i) => { if (z === null) { now = null; return; } const p = [u_(i), z]; if (!now) { if (end) gaps.push([end, p]); parts.push(now = []); } now.push(p); end = p; });
      part('mine').innerHTML = gaps.map(l => `<polyline points="${path(l)}" class="gap"/>`).join('') + parts.map(l => (l.length > 1 ? `<polyline points="${path(l)}"/>` : `<circle cx="${r1(P(l[0])[0])}" cy="${r1(P(l[0])[1])}" r="5"/>`)).join('');
    }
    const lo = min(V[0], V[1]), hi = max(V[0], V[1]), set = (i, z) => { w[i] = max(lo, min(hi, z)); };
    function to(i, z) { const a = last; if (a && a[0] !== i) { const d = i > a[0] ? 1 : -1; for (let j = a[0] + d; j !== i; j += d) set(j, a[1] + (z - a[1]) * (j - a[0]) / (i - a[0])); } set(i, z); last = [i, z]; }
    const place = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, a = across[0] + (x - X0) / (X1 - X0) * (across[1] - across[0]), c = upward[0] + (Y1 - y) / (Y1 - Y0) * (upward[1] - upward[0]), [u, z] = q.up ? [c, a] : [a, c]; return [max(0, min(N, round((u - U[0]) / (U[1] - U[0]) * N))), z]; };
    svg.addEventListener('pointerdown', e => { if (done || e.button || pen !== null) return; pen = e.pointerId; last = null; key = null; part('cursor').innerHTML = ''; svg.setPointerCapture(pen); to(...place(e)); paint(); changed(); svg.focus({ preventScroll: true }); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (e.pointerId !== pen) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(p => to(...place(p))); paint(); changed(); });
    ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, e => { if (e.pointerId === pen) { pen = null; last = null; } }));
    svg.addEventListener('touchstart', e => { if (!done) e.preventDefault(); }, { passive: false });      // a finger draws and does not move the page
    /* With the keys: a cursor in steps of 1/24 of the axis. Changing the value sets a point of the curve, and a straight line joins it to the point set before. */
    const STEP = N / 24, name = t => t.replace(/_\{?([^}\s]*)\}?/g, ' $1');
    svg.addEventListener('keydown', e => {
      if (done) return; const go = { [q.up ? 'ArrowUp' : 'ArrowRight']: 1, [q.up ? 'ArrowDown' : 'ArrowLeft']: -1 }[e.key], turn = q.up ? 1 : V[0] > V[1] ? -1 : 1, change = { [q.up ? 'ArrowRight' : 'ArrowUp']: turn, [q.up ? 'ArrowLeft' : 'ArrowDown']: -turn }[e.key]; if (!go && !change && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault();
      if (key === null) { key = 0; held = null; } else if (go) key = max(0, min(N, key + go * STEP));
      let z = w[key] !== null ? w[key] : last ? last[1] : (lo + hi) / 2; if (!go) { if (change) z = max(lo, min(hi, z + change * (hi - lo) / (e.shiftKey ? 10 : 40))); if (last && last[0] !== key) { held = last; } last = held && held[0] !== key ? held : null; to(key, z); paint(); changed(); }
      const p = P([u_(key), z]); part('cursor').innerHTML = `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${small ? 20 : 15}"/><path d="M${r1(p[0])} ${Y0}V${Y1}" ${q.up ? 'opacity="0"' : ''}/>`; said.textContent = `${name(U[2])}: ${minus(+u_(key).toPrecision(3))}. ${name(V[2])}: ${minus(+z.toPrecision(3))}${w[key] === null ? ', no point here yet' : ''}.`;
    });
    return {
      svg, truth: facts(truth), share, get drawn() { return drawn(); }, facts: () => { const l = drawn(); return l.length ? facts(l) : null; },
      clear() { w = w.map(() => null); last = key = held = null; done = false; svg.classList.remove('done'); ['mine', 'model', 'names', 'cursor'].forEach(c => { part(c).innerHTML = ''; }); said.textContent = ''; changed(); },
      put(l) { last = null; l.forEach(([u, z]) => to(max(0, min(N, round((u - U[0]) / (U[1] - U[0]) * N))), z)); last = null; paint(); changed(); },      // for the checks in tools/
      show(still) {                    // the curve of the model over the drawing
        done = true; svg.classList.add('done'); part('cursor').innerHTML = ''; const mine = drawn().length > 0, x = small ? 14 : X1, y = small ? size * 2.1 : size * 0.85, a = small ? 'start' : 'end';
        part('model').innerHTML = `<polyline points="${path(truth)}" pathLength="1"${still ? '' : ' class="runs"'}/>`;
        const curve = part('model').firstChild; curve.onanimationend = () => curve.removeAttribute('class');
        part('names').innerHTML = small ? `<text x="${x}" y="${r1(y + size * 0.35)}" font-size="${size}">${mine ? '<tspan style="fill:var(--exp)">your drawing</tspan><tspan dx="30" style="fill:var(--accent)">' : '<tspan style="fill:var(--accent)">'}computed</tspan></text>` : `<text x="${x}" y="${r1(y + size * 0.35)}" text-anchor="${a}" font-size="${size}">${mine ? '<tspan style="fill:var(--exp)">your drawing</tspan>' : ''}<tspan dx="${mine ? 34 : 0}" style="fill:var(--accent)">computed</tspan></text>`;
      }
    };
  };
  Play.sheet.facts = facts;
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
