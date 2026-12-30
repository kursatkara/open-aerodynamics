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

/* ---------- numerical methods for the sections on data: least squares, eigenvalues, the SVD, dynamic mode decomposition ----------
   Matrices are lists of rows, snapshots are lists of long arrays. Parts of it come from Slide Writer (js/learn.js) by the same author.
     NU.random(seed), NU.normal(seed)   numbers that are the same each time: uniform in 0..1, normal with mean 0 and variance 1
     NU.mul, NU.t, NU.mv, NU.dot        products and the transpose
     NU.qr(A)                { Q, R } by Gram-Schmidt done twice; NU.lsq(A, b, lam) = the least-squares solution { x, r, ss, C }, C = (A^T A + lam I)^-1
     NU.chol(A), NU.cholSolve(L, b)     for symmetric positive definite matrices
     NU.symmetric(A)         eigenvalues l, largest first, and vectors in the columns of V
     NU.svd(A)               { U, s, V } of a small matrix, U and V as lists of columns, by one-sided Jacobi rotations
     NU.snapshots(X), NU.dmd(X, G, r, dt), NU.eig(A)      see below
     NU.pivots(rows, p)      the p rows that a QR factorization with column pivoting of the transpose picks first
     NU.bands(g, nx, ny, put, level)    the outline of g > level as SVG path data, put(i, j) = a grid point in units of the figure
     NU.field(g, nx, ny, put, lim)      colored bands of a field, red above zero and blue below, as SVG text */
const NU = (() => {
  const { abs, sqrt, hypot, max, min, exp, log, cos, PI } = Math;
  const random = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const normal = seed => { const r = random(seed); return () => sqrt(-2 * log(1 - r())) * cos(2 * PI * r()); };

  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const mix = (X, w) => { const o = new Float64Array(X[0].length); w.forEach((k, j) => { if (k) { const x = X[j]; for (let i = 0; i < o.length; i++) o[i] += k * x[i]; } }); return o; };

  /* ---------- matrices ---------- */
  const t = A => A[0].map((_, j) => A.map(r => r[j])), mv = (A, x) => A.map(r => r.reduce((s, v, j) => s + v * x[j], 0)), mul = (A, B) => { const C = t(B); return A.map(r => C.map(c => r.reduce((s, v, j) => s + v * c[j], 0))); };
  function qr(A) {
    const n = A[0].length, Q = [], R = Array.from({ length: n }, () => new Array(n).fill(0));
    t(A).forEach((v, j) => { v = v.slice(); for (let k = 0; k < 2; k++) for (let i = 0; i < j; i++) { const s = dot(Q[i], v); R[i][j] += s; v = v.map((x, q) => x - s * Q[i][q]); } const l = sqrt(dot(v, v)); R[j][j] = l; Q.push(v.map(x => (l ? x / l : 0))); });
    return { Q, R };                   // Q as a list of columns
  }
  const up = (R, b) => { const n = b.length, x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j]; x[i] = s / R[i][i]; } return x; };
  function lsq(A, b, lam = 0) {        // with lam > 0: ridge regression, as least squares with extra rows
    const n = A[0].length, I = i => Array.from({ length: n }, (_, j) => +(i === j)), M = lam ? [...A, ...A[0].map((_, i) => I(i).map(v => v * sqrt(lam)))] : A, d = lam ? [...b, ...A[0].map(() => 0)] : b, { Q, R } = qr(M), x = up(R, Q.map(q => dot(q, d)));
    const r = b.map((v, i) => v - dot(A[i], x)), W = A[0].map((_, i) => up(R, I(i))), C = W.map((_, i) => W.map((__, j) => W.reduce((s, w) => s + w[i] * w[j], 0)));      // columns of R^-1
    return { x, r, ss: dot(r, r), C };
  }
  function chol(A) { const n = A.length, L = A.map(() => new Float64Array(n)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) throw new Error('not positive definite'); L[i][i] = sqrt(s); } else L[i][j] = s / L[j][j]; } return L; }
  const low = (L, b) => { const y = new Float64Array(b.length); for (let i = 0; i < b.length; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; };
  const cholSolve = (L, b) => { const n = b.length, x = low(L, b); for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; };
  function svd(A) {                    // turns pairs of columns until all are at right angles
    const flip = A.length < A[0].length, U = flip ? A.map(r => Float64Array.from(r)) : t(A).map(r => Float64Array.from(r)), n = U.length, V = U.map((_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
    for (let turn = 0; turn < 40; turn++) {
      let off = 0; for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        const a = dot(U[p], U[p]), b = dot(U[q], U[q]), c = dot(U[p], U[q]); if (abs(c) <= 1e-15 * sqrt(a * b) || !c) continue; off = max(off, abs(c) / sqrt(a * b));
        const z = (b - a) / (2 * c), h = (z < 0 ? -1 : 1) / (abs(z) + sqrt(1 + z * z)), k = 1 / sqrt(1 + h * h), s = h * k; for (const M of [U, V]) { const x = M[p], y = M[q]; for (let i = 0; i < x.length; i++) { const u = x[i], w = y[i]; x[i] = k * u - s * w; y[i] = s * u + k * w; } }
      }
      if (off < 1e-14) break;
    }
    const s = U.map(u => sqrt(dot(u, u))), o = s.map((_, i) => i).sort((i, j) => s[j] - s[i]), L = o.map(i => U[i].map(x => (s[i] ? x / s[i] : 0))), R = o.map(i => V[i]); return { U: flip ? R : L, s: o.map(i => s[i]), V: flip ? L : R };
  }
  function pivots(rows, p) {           // takes the longest row, removes its direction from all others, and so on
    const M = rows.map(r => Float64Array.from(r)), out = []; for (let k = 0; k < p; k++) { let b = -1, big = -1; M.forEach((r, i) => { const l = dot(r, r); if (l > big && !out.includes(i)) { big = l; b = i; } }); out.push(b); if (big < 1e-20) continue; const q = M[b].map(x => x / sqrt(big)); M.forEach(r => { const s = dot(r, q); for (let j = 0; j < r.length; j++) r[j] -= s * q[j]; }); } return out;
  }

  /* ---------- eigenvalues ---------- */
  // Eigenvalues (largest first) and vectors of a symmetric matrix, by Jacobi rotations. A = rows; vectors in the columns of V.
  function symmetric(A) {
    const n = A.length, a = A.map(r => Float64Array.from(r)), V = a.map((_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
    for (let turn = 0; turn < 30; turn++) {
      let off = 0, all = 0; for (let i = 0; i < n; i++) { all += a[i][i] ** 2; for (let j = 0; j < i; j++) off += a[i][j] ** 2; } if (off <= 1e-30 * all) break;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        const h = a[p][q]; if (abs(h) < 1e-300) continue; const z = (a[q][q] - a[p][p]) / (2 * h), t = (z < 0 ? -1 : 1) / (abs(z) + sqrt(z * z + 1)), c = 1 / sqrt(t * t + 1), s = t * c, ap = a[p], aq = a[q];
        for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = ap[k], y = aq[k]; ap[k] = c * x - s * y; aq[k] = s * x + c * y; const v = V[k], u = v[p], w = v[q]; v[p] = c * u - s * w; v[q] = s * u + c * w; }
      }
    }
    const o = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]); return { l: o.map(i => max(0, a[i][i])), V: V.map(r => o.map(i => r[i])) };
  }
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], over = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, less = (a, b) => [a[0] - b[0], a[1] - b[1]];      // complex numbers [re, im]
  function csolve(A, b) {              // a complex linear system, with row exchanges
    const n = b.length, m = A.map((r, i) => [...r.map(z => z.slice()), b[i].slice()]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (hypot(...m[r][i]) > hypot(...m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]]; if (hypot(...m[i][i]) < 1e-300) m[i][i] = [1e-300, 0];
      for (let r = i + 1; r < n; r++) { const q = over(m[r][i], m[i][i]); if (q[0] || q[1]) for (let c = i; c <= n; c++) m[r][c] = less(m[r][c], cmul(q, m[i][c])); }
    }
    const x = []; for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let c = i + 1; c < n; c++) s = less(s, cmul(m[i][c], x[c])); x[i] = over(s, m[i][i]); } return x;
  }
  // Eigenvalues of a real square matrix by the QR algorithm with shifts, in complex numbers; the vectors by inverse iteration.
  function eig(A) {
    const n = A.length, size = max(1e-300, ...A.map(r => hypot(...r))); let H = A.map(r => r.map(x => [x, 0])), k = n; const out = [];
    for (let turn = 0; k > 0; turn++) {
      if (k === 1 || H[k - 1].slice(0, k - 1).reduce((s, z) => s + hypot(...z), 0) < 1e-13 * size) { out.push(H[--k][k]); H = H.slice(0, k).map(r => r.slice(0, k)); turn = 0; continue; }
      if (turn > 500) throw new Error('eig did not converge');
      const [a, b, c, d] = [H[k - 2][k - 2], H[k - 2][k - 1], H[k - 1][k - 2], H[k - 1][k - 1]], half = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], e = less(cmul(half, half), less(cmul(a, d), cmul(b, c))), R = sqrt(hypot(...e)), th = Math.atan2(e[1], e[0]) / 2, root = [R * cos(th), R * Math.sin(th)], one = [half[0] + root[0], half[1] + root[1]], two = less(half, root);
      const mu = turn % 11 === 10 ? [d[0] + 0.4 * size * cos(turn), d[1] + 0.4 * size * cos(3 * turn)] : hypot(...less(one, d)) < hypot(...less(two, d)) ? one : two, Q = [], S = H.map((r, i) => r.map((z, j) => (i === j ? less(z, mu) : z)));      // Q = columns, by Gram-Schmidt done twice
      const Rm = H.map(() => H.map(() => [0, 0]));
      for (let j = 0; j < k; j++) { let v = S.map(r => r[j]); for (let again = 0; again < 2; again++) for (let i = 0; i < j; i++) { let s = [0, 0]; for (let r = 0; r < k; r++) { const z = cmul([Q[i][r][0], -Q[i][r][1]], v[r]); s[0] += z[0]; s[1] += z[1]; } Rm[i][j] = [Rm[i][j][0] + s[0], Rm[i][j][1] + s[1]]; v = v.map((z, r) => less(z, cmul(s, Q[i][r]))); } let l = hypot(...v.flat()); if (l < 1e-15 * size) { l = 0; v = v.map((_, r) => [+(r === j), 0]); for (let i = 0; i < j; i++) { let s = [0, 0]; for (let r = 0; r < k; r++) { const z = cmul([Q[i][r][0], -Q[i][r][1]], v[r]); s[0] += z[0]; s[1] += z[1]; } v = v.map((z, r) => less(z, cmul(s, Q[i][r]))); } const w = hypot(...v.flat()) || 1; v = v.map(z => [z[0] / w, z[1] / w]); } else v = v.map(z => [z[0] / l, z[1] / l]); Rm[j][j] = [l, 0]; Q.push(v); }
      H = Rm.map((r, i) => H.map((_, j) => { const s = i === j ? mu.slice() : [0, 0]; for (let q = i; q < k; q++) { const z = cmul(r[q], Q[j][q]); s[0] += z[0]; s[1] += z[1]; } return s; }));
    }
    const start = random(5), first = A.map(() => [start() - 0.5, start() - 0.5]);
    return out.map((l, i) => { const near = [l[0] + 1e-9 * size * (1 + i), l[1] + 0.7e-9 * size * (1 + i)], M = A.map((r, a) => r.map((x, b) => (a === b ? less([x, 0], near) : [x, 0]))); let v = first; for (let j = 0; j < 3; j++) { v = csolve(M, v); const s = hypot(...v.flat()); v = v.map(z => [z[0] / s, z[1] / s]); } return { l, v }; });
  }

  /* ---------- snapshots ---------- */
  // Snapshots x_0 ... x_(m-1), arrays of n numbers a time dt apart. SVD of all of them, through the m x m matrix X^T X.
  function snapshots(X) {
    const m = X.length, G = X.map(() => new Float64Array(m)); for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) G[i][j] = G[j][i] = dot(X[i], X[j]);
    const { l, V } = symmetric(G), s = l.map(sqrt), modes = []; return { G, s, V, U: j => modes[j] || (modes[j] = mix(X, V.map(r => r[j] / s[j]))) };
  }
  /* Dynamic mode decomposition: the r x r matrix A = U^T X2 V S^-1 that takes one snapshot to the next in the first r left
     singular vectors U of X1 = [x_0 ... x_(m-2)], with X2 = [x_1 ... x_(m-1)]. Eigenvalues l and modes U w. The amplitudes b
     fit all the snapshots by least squares: sum over k of |U^T x_k - W L^k b|^2 is smallest. tls = true: total least squares, which
     treats errors in X1 and X2 alike (Hemati et al. 2017). */
  function dmd(X, G, r, dt, tls) {
    const m = X.length - 1, G1 = G.slice(0, m).map(q => Array.from(q.slice(0, m))); let pick = null;
    if (tls) { r = min(r, m - 1); const E = symmetric(G1.map((q, i) => q.map((x, j) => x + G[i + 1][j + 1]))).V.map(q => q.slice(0, r)); pick = mul(E, t(E)); }      // onto the r right singular vectors of X1 and X2 together
    const { l, V } = symmetric(tls ? mul(mul(pick, G1), pick) : G1), s = l.map(sqrt); r = min(r, s.filter(x => x > 1e-7 * s[0]).length);
    const R = [...Array(r).keys()], C = R.map(j => { const c = V.map(q => q[j] / s[j]); return tls ? mv(pick, c) : c; });      // U = X1 C
    const A = R.map(i => R.map(j => { let z = 0; for (let p = 0; p < m; p++) { let y = 0; for (let q = 0; q < m; q++) y += G[p][q + 1] * C[j][q]; z += C[i][p] * y; } return z; })), e = eig(A);
    const c = X.map((_, k) => R.map(i => { let z = 0; for (let p = 0; p < m; p++) z += C[i][p] * G[p][k]; return z; }));      // U^T x_k
    const M = R.map(() => R.map(() => [0, 0])), h = R.map(() => [0, 0]), pw = e.map(() => [1, 0]), in_ = e.map(p => e.map(q => p.v.reduce((a, z, i) => { const y = cmul([z[0], -z[1]], q.v[i]); return [a[0] + y[0], a[1] + y[1]]; }, [0, 0])));
    c.forEach(x => { R.forEach(p => { let y = [0, 0]; e[p].v.forEach((z, i) => { y[0] += z[0] * x[i]; y[1] -= z[1] * x[i]; }); const d = [pw[p][0], -pw[p][1]]; y = cmul(d, y); h[p][0] += y[0]; h[p][1] += y[1]; R.forEach(q => { const z = cmul(cmul(d, pw[q]), in_[p][q]); M[p][q][0] += z[0]; M[p][q][1] += z[1]; }); }); e.forEach((q, i) => { pw[i] = cmul(pw[i], q.l); }); });
    const b = csolve(M, h), basis = R.map(j => null), U = j => basis[j] || (basis[j] = mix(X.slice(0, m), C[j]));
    const list = e.map((q, i) => ({ l: q.l, v: q.v, b: b[i], a: hypot(...b[i]), grow: log(max(1e-300, hypot(...q.l))) / dt, f: Math.atan2(q.l[1], q.l[0]) / (2 * PI * dt) })).sort((p, q) => +q.a.toPrecision(6) - +p.a.toPrecision(6) || q.f - p.f);
    return { r, A, list, U, s, at: t => R.map(i => list.reduce((z, q) => { const g = exp(q.grow * t), th = 2 * PI * q.f * t, y = cmul(cmul(q.b, q.v[i]), [g * cos(th), g * Math.sin(th)]); return z + y[0]; }, 0)), mode: (q, part) => mix(R.map(U), q.v.map(z => z[part])) };      // at(t) = the coefficients of the real field in U
  }

  /* ---------- fields ---------- */
  function rings(g, nx, ny, level) {   // closed lines around the places where g > level, in grid units; marching squares with a rim of low values
    const W = nx + 1, val = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1e30 : g[j * nx + i]), next = new Map(), id = (a, b, h) => 2 * ((b + 1) * (W + 1) + a + 1) + h;
    const where = e => { const h = e % 2, q = (e - h) / 2, i = q % (W + 1) - 1, j = Math.floor(q / (W + 1)) - 1, a = val(i, j), b = h ? val(i, j + 1) : val(i + 1, j), s = a < -1e29 ? 1 : b < -1e29 ? 0 : (level - a) / (b - a); return h ? [i, j + s] : [i + s, j]; };
    for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
      const v = [val(i, j), val(i + 1, j), val(i + 1, j + 1), val(i, j + 1)], on = v.map(x => x > level), n = on[0] + on[1] + on[2] + on[3]; if (n === 0 || n === 4) continue;
      const e = [id(i, j, 0), id(i + 1, j, 1), id(i, j + 1, 0), id(i, j, 1)], out = [], into = []; for (let q = 0; q < 4; q++) { const a = on[q], b = on[(q + 1) % 4]; if (a && !b) out.push(q); else if (!a && b) into.push(q); }
      if (out.length === 1) next.set(e[out[0]], e[into[0]]); else { const mid = (v[0] + v[1] + v[2] + v[3]) / 4 > level; out.forEach(q => next.set(e[q], e[(q + (mid ? 1 : 3)) % 4])); }
    }
    const all = []; while (next.size) { const s = next.keys().next().value; let e = s; const l = []; do { l.push(where(e)); const k = next.get(e); next.delete(e); e = k; } while (e !== s && e != null && next.has(e)); all.push(l); } return all;
  }
  const n1 = v => String(+v.toFixed(1)), bands = (g, nx, ny, put, level) => rings(g, nx, ny, level).map(l => 'M' + l.map(q => put(q[0], q[1]).map(n1).join(' ')).join('L') + 'Z').join('');
  const LEVELS = [0.1, 0.3, 0.5, 0.7, 0.9], SHADE = [16, 36, 56, 78, 100], neg = g => g.map(x => -x);
  const field = (g, nx, ny, put, lim) => [['comp', g], ['exp', neg(g)]].map(([c, h]) => LEVELS.map((k, i) => { const d = bands(h, nx, ny, put, k * lim); return d && `<path d="${d}" style="fill:color-mix(in srgb,var(--${c}) ${SHADE[i]}%,var(--paper));stroke:none"/>`; }).join('')).join('');
  // the colors of field and paint from the lowest to the highest, for a key: LEVELS times lim are the borders between them, and no color in the middle
  const tones = (base = 'paper') => [...LEVELS.map((_, i) => ['exp', SHADE[i]]).reverse(), null, ...LEVELS.map((_, i) => ['comp', SHADE[i]])].map(q => (q ? `color-mix(in srgb,var(--${q[0]}) ${q[1]}%,var(--${base}))` : `var(--${base})`));
  // the same for a playground: joins the outlines of a level to one line, the ways between them are walked twice and leave no trace
  function paint(f, g, nx, ny, put, lim) {
    for (const [c, h] of [['comp', g], ['exp', neg(g)]]) LEVELS.forEach((k, i) => { const line = []; let first = null; rings(h, nx, ny, k * lim).forEach(l => { const p = [...l, l[0]].map(q => put(q[0], q[1])); line.push(...p); if (first) line.push(first); else first = p[0]; }); if (line.length > 3) f.line(line, { c: `color-mix(in srgb,var(--${c}) ${SHADE[i]}%,var(--bg))`, w: 0.1, area: true }); });
  }

  return { random, normal, t, mv, mul, dot, mix, qr, lsq, chol, low, cholSolve, symmetric, svd, snapshots, eig, csolve, dmd, pivots, rings, bands, field, paint, tones };
})();

/* The flow behind a circular cylinder at Re = 100, computed by us (github.com/kursatkara/slide-writer, tools/wake.c): two-dimensional lattice Boltzmann (D2Q9, two
   relaxation times, interpolated bounce-back), 32 cells over the diameter D, a domain of 42 D x 40 D, uniform flow U at M = 0.14
   around it and layers at its edges that absorb sound. St = 0.168, mean drag coefficient 1.37, amplitude of the lift coefficient
   0.34; with 20 cells over D the first harmonic changes by 3%, at half the Mach number by 1%.
   Kept: u/U and v/U on 81 x 33 points D/8 apart, x = -1..9, y = -2..2, once the vortex street repeats itself, as the mean and
   six harmonics of the shedding frequency f = St U/D. Leaving out the others changes the fluctuation by 0.2%.
   The street is the same after half a period with y turned around, so only y <= 0 is stored: for each of the 13 fields
   (mean, cos 1, sin 1, ... cos 6, sin 6) 17 x 81 pairs of 16-bit numbers times its scale. */
/* WAKE.H = the harmonics cos 1, sin 1, ... cos 6, sin 6 with u and v in turn at every point, WAKE.mean the same for the mean flow,
   WAKE.at(t) = the fluctuation at the time t in D/U, WAKE.rms = its root mean square over time, points and both components. */
const WAKE = (() => {
  const Z = { nx: 81, ny: 33, x0: -1, y0: -2, h: 0.125, K: 6, St: 0.16751, CD: 1.366, CL: 0.338, scale: [3.885e-05, 1.96466e-05, 2.00455e-05, 3.98753e-06, 4.07934e-06, 3.23333e-06, 3.21331e-06, 9.81388e-07, 9.5172e-07, 5.09701e-07, 4.79646e-07, 2.19585e-07, 1.96198e-07], data: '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' };
  const raw = atob(Z.data), n = Z.nx * Z.ny, half = (Z.ny + 1) / 2, { cos, sin, PI, floor, ceil, sqrt } = Math;
  const all = Z.scale.map((k, q) => {
    const o = new Float64Array(2 * n), s = ceil(q / 2) % 2 ? -1 : 1;       // u of an even harmonic is the same above and below, v has the other sign; for an odd one it is the reverse
    for (let j = 0; j < half; j++) for (let i = 0; i < Z.nx; i++) for (let c = 0; c < 2; c++) { const b = 2 * (2 * ((q * half + j) * Z.nx + i) + c), z = raw.charCodeAt(b) | raw.charCodeAt(b + 1) << 8, x = (z > 32767 ? z - 65536 : z) * k; o[2 * (j * Z.nx + i) + c] = x; o[2 * ((Z.ny - 1 - j) * Z.nx + i) + c] = c ? -s * x : s * x; if (j === half - 1 && (c ? s > 0 : s < 0)) o[2 * (j * Z.nx + i) + c] = 0; }
    return o;
  }), H = all.slice(1); delete Z.data;
  const at = t => { const o = new Float64Array(2 * n); H.forEach((h, q) => { const w = (q % 2 ? sin : cos)(2 * PI * (floor(q / 2) + 1) * Z.St * t); for (let i = 0; i < o.length; i++) o[i] += w * h[i]; }); return o; };
  return { ...Z, n, mean: all[0], H, at, rms: sqrt(H.reduce((s, h) => s + h.reduce((a, x) => a + x * x, 0), 0) / 2 / (2 * n)), part: (x, c) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = x[2 * i + c]; return o; } };      // part: 0 = u, 1 = v
})();

/* The wake of wake.js from a few sensors. A sensor gives v' at one point of the grid. The basis is the proper orthogonal decomposition of
   one period, which has 12 modes: the mean and six harmonics were kept. Used by the section on sensors and its playground.
     SENS.modes, SENS.var      the modes (unit length) and the variance of the coefficient of each
     SENS.at(t)                the 12 coefficients at the time t in D/U
     SENS.rows(P, r)           the matrix from r coefficients to the sensors at P = [[i, j], ...]
     SENS.gain(P, r, s, prior) the matrix K from the values of the sensors to the coefficients: least squares, or with prior = true
                               weighted with the variances and the noise s (in U)
     SENS.error(P, r, s, K)    the error of the rebuilt field over a period, over all noise, as a fraction of the rms fluctuation. No random
                               numbers: the mean square of a linear estimate is known exactly
     SENS.step(dt)             the matrix that takes the 12 coefficients a time dt further
     SENS.pivots(p, r)         p places (at most 12) by a QR factorization with column pivoting of the first r modes, or of p modes if p is
                               larger: after as many places as modes nothing is left to decide by */
const SENS = (() => {
  const Z = WAKE, { sqrt, PI, cos, sin, floor, hypot } = Math, R = 12, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // POD of a whole period: X = H c(t) with c = cos, sin of the harmonics, whose mean squares are 1/2 and which are not correlated
  const G = range(R, i => range(R, j => NU.dot(Z.H[i], Z.H[j]) / 2)), E = NU.symmetric(G), lam = E.l;
  const modes = range(R, k => { const x = NU.mix(Z.H, range(R, i => E.V[i][k])), l = sqrt(NU.dot(x, x)); return x.map(v => v / l); }), va = range(R, k => lam[k]);
  const B = range(R, k => range(R, i => NU.dot(modes[k], Z.H[i]))), at = t => { const c = range(R, q => (q % 2 ? sin : cos)(2 * PI * (floor(q / 2) + 1) * Z.St * t)); return NU.mv(B, c); };
  const place = ([i, j]) => 2 * (j * Z.nx + i) + 1, all = va.reduce((a, b) => a + b, 0), rows = (P, r, from = 0) => P.map(q => range(r - from, k => modes[from + k][place(q)]));
  function gain(P, r, s = 0, prior = false) {
    const M = rows(P, r); if (prior) { const L = NU.t(M).map((q, k) => q.map(v => v * va[k])), C = NU.chol(NU.mul(M, L).map((q, i) => q.map((v, j) => v + (i === j ? s * s + 1e-9 * va[0] / Z.n : 0)))); return L.map(l => Array.from(NU.cholSolve(C, l))); }
    const { U, s: sv, V } = NU.svd(M), keep = sv.filter(x => x > 1e-9 * sv[0]).length; return range(r, k => range(P.length, i => { let z = 0; for (let q = 0; q < keep; q++) z += V[q][k] * U[q][i] / sv[q]; return z; }));      // the smallest solution if the sensors do not fix all coefficients
  }
  function parts(P, r, s, K) {          // mean squares: modes left out, coefficients that the sensors do not see or see wrongly, noise
    const A = NU.mul(K, rows(P, R)); let left = 0, wrong = 0, noise = 0; for (let k = r; k < R; k++) left += va[k]; A.forEach((q, i) => q.forEach((v, k) => { wrong += (v - (i === k ? 1 : 0)) ** 2 * va[k]; })); K.forEach(q => q.forEach(v => { noise += v * v * s * s; })); return { left: left / all, wrong: wrong / all, noise: noise / all };
  }
  const error = (P, r, s, K = gain(P, r, s)) => { const e = parts(P, r, s, K); return sqrt(e.left + e.wrong + e.noise); };
  function step(dt) {                 // c turns by the angle k w dt, a = B c, and B B' / 2 is the diagonal matrix of the variances
    const c = range(R, () => range(R, () => 0)); for (let k = 0; k < 6; k++) { const w = 2 * PI * (k + 1) * Z.St * dt; c[2 * k][2 * k] = c[2 * k + 1][2 * k + 1] = cos(w); c[2 * k][2 * k + 1] = -sin(w); c[2 * k + 1][2 * k] = sin(w); }
    return NU.mul(NU.mul(B, c), range(R, i => range(R, k => B[k][i] / 2 / va[k])));
  }
  const solid = ([i, j]) => hypot(Z.x0 + i * Z.h, Z.y0 + j * Z.h) < 0.55, free = range(Z.n, q => [q % Z.nx, floor(q / Z.nx)]).filter(q => !solid(q)), pivots = (p, r) => NU.pivots(rows(free, Math.min(R, Math.max(p, r))), Math.min(p, R)).map(i => free[i]);
  /* Kalman filter: the coefficients of r modes from the values y[n] at the times n dt of the sensors P with the noise s. The model may be
     wrong by q times the standard deviation of each coefficient in every step. trust[n] = the root of the expected mean square error. */
  function filter(P, r, s, dt, y, q = 0.01) {
    const A = step(dt).slice(0, r).map(a => a.slice(0, r)), At = NU.t(A), M = rows(P, r), Mt = NU.t(M), eye = range(r, i => range(r, j => +(i === j))), out = [], trust = []; let a = new Array(r).fill(0), C = eye.map((e, i) => e.map(v => v * va[i]));
    y.forEach((z, n) => {
      if (n) { a = NU.mv(A, a); C = NU.mul(NU.mul(A, C), At).map((c, i) => c.map((v, j) => v + (i === j ? q * q * va[i] : 0))); }
      const CM = NU.mul(C, Mt), L = NU.chol(NU.mul(M, CM).map((c, i) => c.map((v, j) => v + (i === j ? s * s : 0)))), K = CM.map(c => Array.from(NU.cholSolve(L, c))), e = NU.mv(M, a).map((v, i) => z[i] - v);
      a = a.map((v, k) => v + K[k].reduce((b, w, i) => b + w * e[i], 0)); C = NU.mul(eye.map((c, i) => c.map((v, j) => v - K[i].reduce((b, w, m) => b + w * M[m][j], 0))), C); out.push(a); trust.push(sqrt(C.reduce((b, c, i) => b + c[i], 0) / all));
    }); return { a: out, trust };
  }
  const miss = (a, t) => { const x = at(t); return sqrt(x.reduce((s, v, k) => s + (v - (a[k] || 0)) ** 2, 0) / all); };      // error of one estimate at one time
  return { modes, filter, miss, var: va, all, at, rows, gain, parts, error, step, pivots, place, free, solid, R };
})();

(function () {
  const { K, BLUE, RED, ORANGE, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, abs, round, log10 } = Math;
  /* ---------- the wake from a few sensors ---------- */
  /* Each sensor gives v' at one point of the grid with a random error. The readings of a sensor at a time stay the same when something
     else changes. The Kalman filter has listened since t = 0, every 0.25 D/U. */
  const Z = WAKE, S = SENS, MOST = 8, END = 24, DT = 0.25, STEPS = END / DT + 1, E = range(MOST, i => { const g = NU.normal(300 + i); return range(STEPS, () => g()); }), cache = {}, METHODS = ['Least squares', 'With variances', 'Kalman filter'], xy = i => ['x' + i, 'y' + i];
  const START = [[24, 20], [32, 12], [40, 20], [48, 12], [56, 20], [64, 12], [70, 20], [76, 12]];
  const placed = v => (v.place === 'Chosen by QR' ? S.pivots(v.p, v.r) : v.place === 'On the center line' ? range(v.p, i => [24 + round(48 * i / max(1, v.p - 1)), 16]) : v.place === 'In a column' ? range(v.p, i => [44, v.p > 1 ? 5 + round(22 * i / (v.p - 1)) : 20]) : range(v.p, i => [v['x' + i], v['y' + i]]));
  function solve(v) {
    const P = placed(v), key = JSON.stringify([P, v.r, v.s, v.how]); if (cache[key]) return cache[key]; const s = v.s / 100, kalman = v.how === METHODS[2], y = range(STEPS, q => { const x = Z.at(q * DT); return P.map((o, i) => x[S.place(o)] + s * E[i][q]); }), K = S.gain(P, v.r, max(s, 1e-4), v.how !== METHODS[0]), F = kalman && S.filter(P, v.r, max(s, 1e-3), DT, y), a = kalman ? F.a : y.map(z => NU.mv(K, z)), sv = NU.svd(S.rows(P, v.r)).s;
    const W = { P, y, a, K, s, miss: a.map((q, i) => S.miss(q, i * DT)), trust: F && F.trust, mean: S.error(P, v.r, s, K), amp: sqrt(sv.reduce((b, x) => b + (x > 1e-9 * sv[0] ? 1 / x / x : 0), 0)), blind: v.p < v.r || sv[sv.length - 1] < 1e-6 * sv[0], by: range(12, k => S.error(P, k + 1, s, S.gain(P, k + 1, max(s, 1e-4), v.how !== METHODS[0]))) };
    if (Object.keys(cache).length > 30) Object.keys(cache).slice(0, 15).forEach(k => delete cache[k]); return (cache[key] = W);
  }
  const BASE = { p: 4, r: 4, s: 2, t: 9, place: 'Chosen by QR', how: METHODS[0] }, pc = e => (e > 9.99 ? '> 999%' : `${fx(100 * e, 0)}%`);
  Play.add({
    id: 'few-sensors', name: 'Few sensors', theory: { solve },
    params: [whole(num('p', 'Sensors p', 4, 1, MOST, 1)), whole(num('r', 'Modes r', 4, 1, 12, 1)), num('s', 'Noise of a sensor, % of U', 2, 0, 20, 1), num('t', 'Time tU/D', 9, 0, END, DT), { name: 'place', label: 'Places', v: 'Chosen by QR', of: ['Chosen by QR', 'On the center line', 'In a column', 'By hand'] }, { name: 'pick', label: 'Sensor to move', v: 'Sensor 1', of: range(MOST, i => `Sensor ${i + 1}`) }, { name: 'how', label: 'Method', v: METHODS[0], of: METHODS }, ...START.flatMap(([x, y], i) => [{ ...num('x' + i, '', x, 0, 80, 1), hidden: true }, { ...num('y' + i, '', y, 0, 32, 1), hidden: true }])],
    play: {
      about: 'Drag the sensors in the wake of a cylinder, or choose one and type its place, and watch how well the whole flow is rebuilt from their few readings.', still: true, glide: ['t', 's'],
      fields: 'pick', carry: v => ({ ...v, p: round(v.p), r: round(v.r), t: round(v.t / DT) * DT, pick: +v.pick.slice(-1) > round(v.p) ? `Sensor ${round(v.p)}` : v.pick }),
      runs: [{ name: 'Let time run', path: () => [{ set: { t: 0 }, s: 0 }, { set: { t: END }, s: 12 }] }, { name: 'Add noise', path: v => [{ set: { s: 0 }, s: 0 }, { set: { s: 20 }, s: 6 }, { set: { s: v.s }, s: 0.5 }] }],
      challenge: {
        ask: 'Four sensors with 5% noise stand at poor places. Move them until they rebuild the wake with a mean error of 30% or less.',
        given: ['p', 'r', 's', 'place', 'how'], from: { p: 4, r: 4, s: 5, place: 'By hand', how: METHODS[0] },
        goals: (v, f) => [{ say: 'Mean error at most 30%', is: pc(f.out.mean), ok: f.out.mean <= 0.3 }],
        hint: 'Watch the amplification of the noise. It is large when two sensors tell nearly the same. Modes 1 and 2 are strong on the center line, modes 3 and 4 above and below it.',
        solution: [{ x0: 30, y0: 10, x1: 34, y1: 22, x2: 40, y2: 16, x3: 46, y3: 10 }],
        then: 'Good places see all four modes, and see them differently: at different distances from the center line, and at different phases of the wave. Most of the error then comes from the modes left out, and not from the noise. The choice “Chosen by QR” finds such places by calculation.'
      },
      steps: [
        { name: 'How many sensors?', ask: 'Two modes hold 95% of the energy. We rebuild with these two. How many sensors are needed at least?', pick: ['1', '2', '20'], right: 1, wrong: { 0: 'One reading cannot fix two unknown coefficients.', 2: 'That is ten times more than needed without noise. More sensors help when the readings are noisy.' }, from: { ...BASE, p: 1, r: 2 }, set: { ...BASE, p: 2, r: 2 }, vs: true, then: 'Two, one for each unknown coefficient. The error falls from 74% to 26% on average, and the two modes left out are the reason that it is not lower.' },
        { name: 'A blind spot', ask: 'Eight sensors on the center line, four modes, no noise. The error with two modes is 23%. What do modes 3 and 4 add?', pick: ['Much less error', 'Nothing'], right: 1, wrong: { 0: 'More modes help only if the sensors can see them.' }, from: { ...BASE, p: 8, r: 2, s: 0, place: 'On the center line' }, set: { ...BASE, p: 8, r: 4, s: 0, place: 'On the center line' }, vs: true, then: 'Nothing. On the center line v′ of modes 3 and 4 is zero, for reasons of symmetry. Sensors off the line see them.' },
        { name: 'Too many modes', ask: 'Four sensors in two rows, noise 5%. With two modes the mean error is 29%. What does it become with four modes?', pick: ['Smaller', 'The same', 'Much larger'], right: 2, wrong: { 0: 'That would be so with sensors at good places. Here the added modes are hard to see.', 1: 'The two added modes hold little energy. But their coefficients come out wrong, and by a lot.' }, from: { ...BASE, r: 2, s: 5, place: 'By hand' }, set: { ...BASE, s: 5, place: 'By hand' }, vs: true, then: 'Much larger, 82%. Four modes describe the flow better, but these four places hardly tell modes 3 and 4 apart, so the noise in their coefficients is huge.' },
        { name: 'Use the variances', ask: 'The same four modes, but now weighted with their variances. What happens to the error?', pick: ['It falls', 'It stays', 'It grows'], right: 0, wrong: { 1: 'The sensors stay, but the estimate now has more to go on: it knows how large each coefficient usually is.', 2: 'Small weights do not lose much here, because modes 3 and 4 are weak anyway.' }, from: { ...BASE, s: 5, place: 'By hand' }, set: { ...BASE, s: 5, place: 'By hand', how: METHODS[1] }, vs: true, then: 'It falls to 24%, below the 29% of two modes. The estimate knows that modes 3 and 4 are weak and does not believe large values.' },
        { name: 'One sensor', ask: 'One sensor, noise 10%, all 12 modes. A Kalman filter uses all readings since t = 0. How large is the error after 24 D/U?', pick: ['About 75%', 'About 40%', 'About 10%'], right: 2, wrong: { 0: 'That is the error with one reading alone. The filter also uses all the readings before it.', 1: 'That is better than one reading alone can do. After four periods the filter gets much further.' }, from: { ...BASE, p: 1, r: 12, s: 10, t: 24, place: 'By hand', how: METHODS[1] }, set: { ...BASE, p: 1, r: 12, s: 10, t: 24, place: 'By hand', how: METHODS[2] }, vs: true, then: 'About 10%. The filter knows how the modes change in time, so readings at different times count like different sensors.' }
      ],
      lesson: [
        { say: 'Top left: the flow and four sensors. Each measures v′ at its place. Below: the flow rebuilt from these four numbers, and the difference.', set: BASE },
        { say: 'The numbers are the coefficients of four modes. Move the time: the sensors read new values, and the rebuilt flow follows.', set: { ...BASE, t: 12 } },
        { say: 'Now the places are up to you. Drag a sensor next to another one. The amplification of the noise grows, because the two then say the same.', set: { ...BASE, place: 'By hand', x0: 32, y0: 13, x1: 33, y1: 12, x2: 40, y2: 20, x3: 48, y3: 12 } },
        { say: 'Lower right: the error for every number of modes. The orange dot is the present choice. With least squares it is easy to take too many.', set: { ...BASE, p: 6, r: 6, s: 5 } },
        { say: 'All sensors in one column. They see the wave pass, but at one instant they cannot tell which way it runs.', set: { ...BASE, place: 'In a column' } },
        { say: 'A Kalman filter with the same column. After one or two periods the error is small: the filter has seen the wave pass. It expects even less, because it knows nothing of the modes left out.', from: { ...BASE, place: 'In a column', t: 20 }, set: { ...BASE, place: 'In a column', how: METHODS[2], t: 20 }, vs: true }
      ]
    },
    make(f, v) {
      const W = solve(v), G = v.ref && solve(v.ref), q = round(v.t / DT), k = 60, X0 = 60, Y = [62, 346, 630], x = Z.at(q * DT), y = NU.mix(S.modes.slice(0, v.r), W.a[q]), put = y0 => (a, b) => [X0 + a * Z.h * k, y0 + (Z.ny - 1 - b) * Z.h * k * 0.95];
      f.out = { mean: W.mean };
      const field = (g, y0, title) => { f.text(X0, y0 - 24, title, { at: 0, size: 26 }); NU.paint(f, g, Z.nx, Z.ny, put(y0), 0.6); f.colorKey(500, y0 - 20, NU.tones('bg'), [[1, fx(-0.9 * (0.6), 2)], [5.5, '0'], [10, fx(0.9 * (0.6), 2)]], { w: 160, h: 12, size: 18 }); const body = range(33, i => [X0 + k + k / 2 * Math.cos(i * Math.PI / 16), y0 + 1.9 * k - 0.475 * k * Math.sin(i * Math.PI / 16)]); f.line(body, { c: 'bg', w: 0.1, area: true }).line(body, { c: K, w: 3 }); f.line([[X0, y0], [X0 + 10 * k, y0], [X0 + 10 * k, y0 + 3.8 * k], [X0, y0 + 3.8 * k], [X0, y0]], { c: GRAY, w: 2 }); };
      field(Z.part(x, 1), Y[0], `The flow at tU/D = ${fx(v.t, 2)}, and ${v.p} sensor${v.p > 1 ? 's' : ''}`); field(Z.part(y, 1), Y[1], `Rebuilt with ${v.r} mode${v.r > 1 ? 's' : ''}`); field(Z.part(x.map((z, i) => y[i] - z), 1), Y[2], 'Rebuilt minus flow');
      if (G && JSON.stringify(G.P) !== JSON.stringify(W.P)) G.P.forEach(o => f.arc(put(Y[0])(...o), 12, 0, 6.2832, { c: GRAY, w: 3 })); W.P.forEach((o, i) => { const q = put(Y[0])(...o); f.dot(q, { c: K, w: 10 }).text(q[0] + 16, q[1] - 20, String(i + 1), { at: 0, size: 24, halo: true }); });
      const moved = (i, c) => { const o = { place: 'By hand', pick: `Sensor ${i + 1}` }; W.P.forEach((w, j) => { [o['x' + j], o['y' + j]] = j === i ? c : w; }); return o; };      // all sensors stay, and sensor i goes to c
      f.handles = W.P.map(([a, b], i) => ({ name: 's' + i, x: put(Y[0])(a, b)[0], y: put(Y[0])(a, b)[1], to: (px, py) => { let c = [max(0, min(80, round((px - X0) / k / Z.h))), max(0, min(32, 32 - round((py - Y[0]) / (0.95 * k) / Z.h)))]; if (S.solid(c)) c = [a, b]; return moved(i, c); } }));
      { const i = min(v.p, +v.pick.slice(-1)) - 1, [a, b] = W.P[i], go = c => (S.solid(c) ? { say: 'This place lies inside the cylinder. The sensor stays where it was.' } : moved(i, c)); f.fields = [{ name: 'x' + i, label: `Sensor ${i + 1}: place x/D`, value: a * Z.h - 1, lo: -1, hi: 80 * Z.h - 1, step: Z.h, set: x => go([round((x + 1) / Z.h), b]) }, { name: 'y' + i, label: `Sensor ${i + 1}: place y/D`, value: b * Z.h - 2, lo: -2, hi: 32 * Z.h - 2, step: Z.h, set: y => go([a, round((y + 2) / Z.h)]) }]; }
      // error over time
      const lg = z => max(-2, min(1, log10(max(z, 1e-9)))), T = ['1%', '10%', '100%', '1000%'], ticks = A => range(4, i => { const o = A(A.x0, i - 2); f.line([o, [o[0] - 9, o[1]]], { w: 3 }).text(o[0] - 14, o[1], T[i], { at: 1, size: 22 }); });
      const A = f.axes({ x: 830, y: 70, w: 700, h: 210, xr: [0, END], yr: [-2, 1], xt: range(5, i => 6 * i), yt: [], dx: 0, xl: '', yl: '' }); A.x0 = 0; ticks(A); f.text(840, 36, 'Error of the field over time tU/D', { at: 0, size: 26 }); const line = (l, o, say) => f.within(A, Array.from(l, (z, i) => [i * DT, max(-2, log10(max(z, 1e-9)))]), -2, 1, o, say); if (G) line(G.miss, OLD); if (W.trust) { line(W.trust, { c: BLUE, w: 3, dash: 'dash' }); f.text(1530, 36, 'dashed: expected by the filter', { at: 1, size: 22, c: BLUE }); } line(W.miss, { c: ORANGE, w: 5 }, y => pc(10 ** y)); f.line([A(v.t, -2), A(v.t, 1)], { c: RED, w: 3 });
      // error against the number of modes
      const B = f.axes({ x: 830, y: 400, w: 700, h: 190, xr: [0.4, 12.6], yr: [-2, 1], xt: range(12, i => i + 1), yt: [], dx: 0, xl: '', yl: '' }); B.x0 = 0.4; ticks(B); f.text(840, 366, `Error against the number of modes${v.how === METHODS[2] ? ', one reading at a time' : ''}`, { at: 0, size: 26 }); if (G) G.by.forEach((z, i) => f.arc(B(i + 1, lg(z)), 10, 0, 6.2832, { c: GRAY, w: 3 })); W.by.forEach((z, i) => f.dot(B(i + 1, lg(z)), { c: i + 1 === v.r ? ORANGE : K, w: i + 1 === v.r ? 13 : 7 }));
      const facts = (W, v) => [['Error of the field now', pc(W.miss[round(v.t / DT)]), ORANGE], ['Mean error, one reading', pc(W.mean)], ['Amplification of noise', W.blind ? 'no answer' : fx(W.amp, 1)], ['Unknown / measured', `${v.r} / ${v.p}`]]; rows(f, 790, 690, facts(W, v), v, G && facts(G, v.ref));
      if (W.blind) f.text(1310, 690, v.p < v.r ? 'Fewer sensors than modes:' : 'The sensors do not see', { at: 0, size: 22, c: RED }).text(1310, 722, v.p < v.r ? (v.how === METHODS[0] ? 'smallest solution taken' : 'the variances fill the gap') : 'some of the modes', { at: 0, size: 22, c: RED });
      f.tip = (px, py) => {
        if (px >= X0 && px <= X0 + 10 * k) { const i = Y.findIndex(y0 => py >= y0 && py <= y0 + 3.8 * k); if (i < 0) return null; const near = W.P.map((o, j) => [Math.hypot(put(Y[0])(...o)[0] - px, put(Y[0])(...o)[1] - py), j]).sort((a, b) => a[0] - b[0])[0];
          if (i === 0 && near[0] < 26) { const j = near[1], o = W.P[j], m = S.rows([o], min(v.r, 3))[0]; return { title: `Sensor ${j + 1} at x/D = ${fx(o[0] * Z.h - 1, 2)}, y/D = ${fx(o[1] * Z.h - 2, 2)}`, tex: tx`y_{${j + 1}}=v'+e=${n(x[S.place(o)], 3)}${W.y[q][j] - x[S.place(o)] < 0 ? '-' : '+'}${n(abs(W.y[q][j] - x[S.place(o)]), 3)}=${n(W.y[q][j], 3)}`, say: `Its row of M begins with ${m.map(z => fx(z, 3)).join(', ')}: the modes at this place.`, at: put(Y[0])(...o) }; }
          const a = max(0, min(80, round((px - X0) / k / Z.h))), b = max(0, min(32, 32 - round((py - Y[i]) / (0.95 * k) / Z.h))), w = S.place([a, b]); return i === 1 ? { title: 'The rebuilt flow', tex: tx`\hat{v}'=\sum_{j=1}^{${v.r}}\hat{a}_j\phi_j=${n(y[w], 3)},\qquad v'=${n(x[w], 3)}`, say: v.how === METHODS[2] ? 'The coefficients come from all readings since t = 0.' : `The coefficients come from ${v.p} reading${v.p > 1 ? 's' : ''} at this time.` } : { title: i ? 'The error at this point' : 'The flow', tex: i ? tx`\hat{v}'-v'=${n(y[w] - x[w], 3)}` : tx`\frac{v'}{U}=${n(x[w], 3)}`, say: i ? 'In units of U, with the same colors as above.' : 'Drag a sensor to another place.' }; }
        if (px > 780 && py < 330) { const i = max(0, min(STEPS - 1, round((px - 830) / 700 * END / DT))); return { title: `At tU/D = ${fx(i * DT, 2)}`, tex: tx`\varepsilon=\frac{|\hat{\boldsymbol{x}}-\boldsymbol{x}|}{\text{rms of }|\boldsymbol{x}|}=${n(100 * W.miss[i], 1)}\%`, say: W.trust ? `The filter itself expects ${pc(W.trust[i])}, from its covariance.` : 'Every instant is rebuilt on its own.', at: A(i * DT, lg(W.miss[i])) }; }
        if (px > 780 && py > 350 && py < 640) { const r = max(1, min(12, round(0.4 + (px - 830) / 700 * 12.2))), e = S.parts(W.P, r, W.s, S.gain(W.P, r, max(W.s, 1e-4), v.how !== METHODS[0])); return { title: `With ${r} mode${r > 1 ? 's' : ''}`, tex: tx`\varepsilon^2=\text{left out}+\text{confused}+\text{noise}\\ =${n(e.left, 4)}+${e.wrong > 99 ? tx`\text{large}` : n(e.wrong, 4)}+${e.noise > 99 ? tx`\text{large}` : n(e.noise, 4)}`, say: `Together an error of ${pc(W.by[r - 1])}, averaged over a period and over the noise.`, at: B(r, lg(W.by[r - 1])) }; }
        if (px > 780 && py > 660) return { title: 'How noise grows', tex: tx`|\hat{\boldsymbol{a}}-\boldsymbol{a}|_{\text{rms}}=\sigma\sqrt{\sum_j\frac{1}{s_j^2}}=${n(W.s, 2)}U(${n(W.amp, 1)})`, say: 's are the singular values of M. The number is large also because each mode has length one, spread over 5346 values.' };
        return null;
      };
      f.save('error', 'Error over time', ['t_U_over_D', 'relative_error'], () => Array.from(W.miss, (z, i) => [i * DT, z]));
      terms(f, `cylinder at Re = 100, our own computation. Modes from the same flow. Sensors measure v′ with independent errors.`);
      return `${v.p} sensor${v.p > 1 ? 's' : ''}, ${v.r} mode${v.r > 1 ? 's' : ''}: the error of the field is ${pc(W.miss[q])} now${v.how === METHODS[2] ? '' : ` and ${pc(W.mean)} on average`}.`;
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
