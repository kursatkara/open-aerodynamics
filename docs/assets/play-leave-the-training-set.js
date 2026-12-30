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

/* Weights and errors of the neural operators of tools/make-operator.py. Written by that script; do not edit. */
const OPDATA = {"weights":[[0.8474497199058533,"2PrnVgGAYIhwvGUUtv/dfbvm+xphzMnr"],[0.7048247456550598,"ZoAXn8O/IgAvPjBKWZrcvT8o/3/F3cVs"],[0.47673121094703674,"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"],[1.0440709590911865,"Dyb1J2Xtft8I98DnNgXiLanluQRX+wETy9VFJr7+V8Jh/QwNZQLuMYTvLf0Sz6wdh+P55JIpKyAxHuMZM+Jh7cT/Oh5d/539vhIcH6/gtNXW4+QOvR9vId4R9w3n75j1jBZj9zof5SswKc8JpPZf3Yz2WvLPLVQo5PBcLNnxz+wR/JfjaO4XDoPsmRD/82XZJ+gqbIgEosQBgBLqGyZ4SbHoPhFi+5kBUODWEVEoRR32H8P1Yu0G6t/rXADAIo4NkvlEHMHSZdlZ0VErgtksIrAUK/7B7tEXJe9d91z+yvVX1AL67B5pMWb4YA4J9C3ytBAMDmD05xkm46/rTuM1B5vfdRQV6nAEEhpUDq0+RST9F78KKfpm0GwsOOPOSO4O"],[0.22760459780693054,"rhYHQQ5FwnJBjyVGvJUBgJWVos9uYkqG"],[1.4642589092254639,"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"],[0.4472023546695709,"dw88yAGA57H9yNbXFN19KiSBRSvnqEjd263HoNKmk8fJyUfS4Bx2oXTAh0pf7EfBwSOM02H0Ejk00NU73iN5EzU0oUB6CEoELkHnEfX2OfiA02Ate9RSxkAZ8hnRDzjkwsFq0NxgksTk2yvrJBdpO3f/TeQouY7u4xGQnK+u6MEvMgfhZkuaRAbNA0et62wG9CFYr6cWGDb37pX4xOs0paUHljyUGkQzHhBIWfzKW/0bpdrWC/bozwscbtYc/LoEXsK4R/OXm8ar+UlCtvI8AMvA7Swn+vXaWBE8LE+5fQFD45NLTM8RHaUBXS/yx6a8ruUF+lgLok4nzNovzNGfEjC4Or3fJa+/qqlYvd0UIhz7XMPIUk6k7m2/x95M6zJh"],[0.41659092903137207,"kutP5OUoa/g1HD8lEPQ7Qc6o4iarI/9/"],[2.638925075531006,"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"],[0.6903854012489319,"KMQ+5nv4q/kHMFTfYdR14fPNFcmmFvcmHSN5BZn/S9+5CXMNHuYSx3fYyeBSzAfRScjYGOULX/f3uBDmAC7gLfE4QRf8Hj/KTePhV50l+faV0Dm6sif50M7j9vfs27ivPs3/f8/tFRNMqfjlmk9c3twoSgYHCwvRt17K4pD3usyHyG/lO/gG/U8I/ABz6KLdtEOZTZnrJs20yE3xgdumv3IPjaXSx4eko3ZJRvLJVOJC4jAtTuIo0kzvHCHd+sLSHcw/SFw0+BK62MjcIjBcK/Xp0hmfF5msntLaJ+wh19zJCxgh9xbUJ9EJIgnmE27Sc+hxMgDrDByaykThsikXEAQ0juv33b/nrSEnDo0Yr9Tt++5MsPDnrcTPPsuG7iIw"],[0.4057302176952362,"TvmdzvUJPctOv/fAAYA14sb6bvHj9tjT"],[0.6847614049911499,"RrqgQ+EOkpCLg5vX8LARu3mpmvABgLaYXMcWSzH/auk884XAHzSo2hO69acFCdUo0t4i90sZlzAoDmIAdvR0zrEG48ey0QLSvxFXDDzTXOGDJCzT7ttF2PoZJiBfzH7okQ70HUYe9Dq+84zVut4v1OrE4Rv/GpbInfI28WrltadkM4XOMwZkAiseL/68rVTLquSSGd7yq+zQGoT5s49VScrCh/CUABzGAPSaKWffZwHD2fxxP1NDCy3GttcL+00pJgcw+0HwFQbU2T3txNhZAvHjc71S/CsTgsyR1mkycg1XBGTdRxmECUE+6B9wTLvSJrfMC7Emj/75zQDO6NZ9yvv5qBZfHubIJwvpDt35d7x0CjPIb8ZSsqoKjgMU7LsJ"],[0.3191036283969879,"eukk8alz8PnXahI8p63DPH7xtOb/f9DE"],[0.3022718131542206,"bxSnrzJVtgogMXFI7MePzAGAJTxSaqEV"],[0.14496487379074097,"AYA="]],"errors":{"main":{"test":0.00485,"size 0.25":0.13904,"size 0.75":0.19785,"size 1":0.38073},"few":{"test":0.01458,"size 0.25":0.19139,"size 0.75":0.23542,"size 1":0.42883},"wide":{"test":0.00613,"size 0.25":0.00283,"size 0.75":0.01233,"size 1":0.03561}},"linear":0.5806,"shapes":[[5,0.42879],[10,0.22124],[20,0.07814],[30,0.02923],[40,0.01164]]};

/* Burgers' equation u_t + u u_x = nu u_xx on a periodic length 1, and a small Fourier neural operator that maps u(x, 0) to u(x, T). Used by the section on
   neural operators and its playground. The weights are in operator-data.js, written by tools/make-operator.py.
     OPER.initial(seed, kmax, size)   function of x: random sum of kmax waves with the root mean square value size
     OPER.solve(u, { nu, T, steps })  accurate solution on the points of u (a power of two), pseudo-spectral
     OPER.simple(u, { nu, T, steps }) central differences and three-stage Runge-Kutta steps, the cheap solver of the comparison
     OPER.net(u)                      the trained operator, for any number of points from 20 on
     OPER.sym(u)                      the same, with the mean velocity taken out before and put back after
     OPER.error(p, y)                 relative error in the root mean square */
const OPER = (() => {
  const { PI, cos, sin, exp, sqrt, abs, round } = Math, NUE = 0.005, TE = 0.25;
  function initial(seed, kmax = 4, size = 0.5) { const g = NU.normal(seed), a = Array.from({ length: kmax }, () => [g(), g()]), s = size / sqrt(a.reduce((q, [b, c]) => q + b * b + c * c, 0) / 2); return x => s * a.reduce((q, [b, c], i) => q + b * cos(2 * PI * (i + 1) * x) + c * sin(2 * PI * (i + 1) * x), 0); }
  const grid = (f, N) => Float64Array.from({ length: N }, (_, i) => f(i / N));
  const TURN = {}, turns = L => TURN[L] || (TURN[L] = Float64Array.from({ length: L }, (_, i) => (i % 2 ? sin : cos)(2 * PI / L * (i >> 1))));      // cos and sin of the angles of one stage
  function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let L = 2; L <= n; L <<= 1) { const t = turns(L), o = inv ? 1 : -1; for (let k = 0; k < L / 2; k++) { const c = t[2 * k], s = o * t[2 * k + 1]; for (let i = k; i < n; i += L) { const j = i + L / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
  function solve(u, { nu = NUE, T = TE, steps = 250 } = {}) {
    const N = u.length, h = T / steps, k = Array.from({ length: N }, (_, i) => 2 * PI * (i <= N / 2 ? i : i - N)), E = k.map(q => exp(-nu * q * q * h)), H = k.map(q => exp(-nu * q * q * h / 2)), z = () => new Float64Array(N), re = Float64Array.from(u), im = z(); fft(re, im);
    const p = z(), q = z(), f = (a, b, [x, y]) => { p.set(a); q.set(b); fft(p, q, true); for (let i = 0; i < N; i++) { p[i] = p[i] * p[i]; q[i] = 0; } fft(p, q); for (let i = 0; i < N; i++) if (abs(k[i]) < 2 * PI * N / 3 && i !== N / 2) { x[i] = 0.5 * h * k[i] * q[i]; y[i] = -0.5 * h * k[i] * p[i]; } };
    const V = [re, im], [a, b, c, d, m] = [0, 0, 0, 0, 0].map(() => [z(), z()]);      // the four stages, and the state at which the next one is taken
    for (let s = 0; s < steps; s++) {
      f(re, im, a); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = H[i] * (V[j][i] + a[j][i] / 2);
      f(m[0], m[1], b); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = H[i] * V[j][i] + b[j][i] / 2;
      f(m[0], m[1], c); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = E[i] * V[j][i] + H[i] * c[j][i];
      f(m[0], m[1], d); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) V[j][i] = E[i] * V[j][i] + (E[i] * a[j][i] + 2 * H[i] * (b[j][i] + c[j][i]) + d[j][i]) / 6;
    }
    fft(re, im, true); return re;
  }
  function simple(u, { nu = NUE, T = TE, steps = 32 } = {}) { const N = u.length, h = T / steps, a = N / 4, b = nu * N * N, f = v => v.map((q, i) => { const l = v[i ? i - 1 : N - 1], r = v[i + 1 < N ? i + 1 : 0]; return -a * (r * r - l * l) + b * (r - 2 * q + l); }); let v = Float64Array.from(u); for (let s = 0; s < steps; s++) { let k = f(v), w = v.map((q, i) => q + h / 3 * k[i]); k = f(w); w = v.map((q, i) => q + h / 2 * k[i]); k = f(w); v = v.map((q, i) => q + h * k[i]); } return v; }
  let W = null; const W12 = 12, MO = 10, gelu = x => 0.5 * x * (1 + erf(x / Math.SQRT2));
  function erf(x) { const t = 1 / (1 + 0.5 * abs(x)), r = t * exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? 1 - r : r - 1; }
  const load = () => W || (W = OPDATA.weights.map(([s, b]) => { const c = atob(b), o = new Float64Array(c.length / 2); for (let i = 0; i < o.length; i++) { let v = c.charCodeAt(2 * i) | (c.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; o[i] = v * s / 32767; } return o; }));
  function net(u) {
    const w = load(), N = u.length, C = W12; let v = Array.from({ length: C }, (_, c) => Float64Array.from(u, q => w[0][c] * q + w[1][c]));
    const cs = Array.from({ length: N }, (_, i) => cos(2 * PI * i / N)), sn = Array.from({ length: N }, (_, i) => sin(2 * PI * i / N)), mix = (A, b, x) => Array.from({ length: C }, (_, d) => { const o = new Float64Array(N).fill(b[d]); for (let c = 0; c < C; c++) { const a = A[d * C + c]; for (let i = 0; i < N; i++) o[i] += a * x[c][i]; } return o; });
    for (let L = 0; L < 3; L++) {
      const R = w[2 + 3 * L], F = v.map(x => Array.from({ length: MO }, (_, k) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const j = k * i % N; a += x[i] * cs[j]; b -= x[i] * sn[j]; } return [a / N, b / N]; })), o = mix(w[3 + 3 * L], w[4 + 3 * L], v);
      for (let d = 0; d < C; d++) for (let k = 0; k < MO; k++) { let a = 0, b = 0; for (let c = 0; c < C; c++) { const p = R[2 * ((k * C + c) * C + d)], q = R[2 * ((k * C + c) * C + d) + 1], [x, y] = F[c][k]; a += x * p - y * q; b += x * q + y * p; } const z = k ? 2 : 1; for (let i = 0; i < N; i++) { const j = k * i % N; o[d][i] += z * (a * cs[j] - b * sn[j]); } }
      v = o.map(x => x.map(gelu));
    }
    v = mix(w[11], w[12], v).map(x => x.map(gelu)); return Float64Array.from({ length: N }, (_, i) => v.reduce((s, x, c) => s + w[13][c] * x[i], w[14][0]));
  }
  // u - c moves with the velocity c: solve for zero mean, then shift by c T (interpolation by Fourier series)
  function shift(u, d) { const N = u.length, re = Float64Array.from(u), im = new Float64Array(N); fft(re, im); for (let i = 0; i < N; i++) { const k = i < N / 2 ? i : i - N, a = -2 * PI * k * d, c = cos(a), s = i === N / 2 ? 0 : sin(a), x = re[i]; re[i] = x * c - im[i] * s; im[i] = x * s + im[i] * c; } fft(re, im, true); return re; }
  function sym(u, T = TE) { const c = u.reduce((a, b) => a + b, 0) / u.length; return shift(net(u.map(q => q - c)), c * T).map(q => q + c); }
  const error = (p, y) => sqrt(p.reduce((s, q, i) => s + (q - y[i]) ** 2, 0) / y.reduce((s, q) => s + q * q, 0));
  return { initial, grid, solve, simple, net, sym, shift, error, nu: NUE, T: TE, width: W12, modes: MO, erf };
})();

(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, sqrt, cos, sin, PI, log10 } = Math;
  /* ---------- leave the training set ---------- */
  /* A Fourier neural operator for Burgers' equation, trained on sums of four waves with the size 0.5 and no mean velocity (operator.js), against the
     pseudo-spectral solver of the same file. The operator can be applied up to five times, each time to its own output. */
  const O = OPER, N = 64, G = 128, memo = {}, pick = r => Float64Array.from({ length: N }, (_, i) => r[i * r.length / N]);
  function runs(v) { const key = [v.s, v.w, v.z, v.c, v.sym].join(); if (!memo[key]) { const g = O.initial(v.s, v.w, v.z), h = x => g(x) + v.c; let r = O.grid(h, G), p = O.grid(h, N); const R = [r], P = [p], E = [0]; for (let i = 0; i < 5; i++) { r = O.solve(r, { steps: 125 }); p = v.sym ? O.sym(p) : O.net(p); R.push(r); P.push(p); E.push(O.error(p, pick(r))); } const k = Object.keys(memo); if (k.length > 30) delete memo[k[0]]; memo[key] = { R, P, E }; } return memo[key]; }
  const spec = u => range(17, k => { let a = 0, b = 0; u.forEach((q, i) => { a += q * cos(2 * PI * k * i / u.length); b += q * sin(2 * PI * k * i / u.length); }); return (k ? 2 : 1) * sqrt(a * a + b * b) / u.length; });
  const BASE = { t: 1, s: 3, w: 4, z: 0.5, c: 0, sym: false }, same = v => v.w <= 4 && abs(v.z - 0.5) < 0.026 && (abs(v.c) < 0.001 || v.sym) && v.t === 1;
  Play.add({
    id: 'leave-the-training-set', name: 'Leave the training set', theory: { runs, spec, same },
    params: [whole(num('t', 'Applied how many times', 1, 0, 5, 1)), whole(num('s', 'Input function', 3, 1, 30, 1)), whole(num('w', 'Waves in the input', 4, 1, 8, 1)), num('z', 'Size of the input', 0.5, 0.1, 1, 0.05), num('c', 'Mean velocity', 0, -0.5, 0.5, 0.05), { name: 'sym', label: 'Take the mean out first', v: false }],
    play: {
      about: 'A neural operator predicts how waves steepen. It was trained on four waves of the size 0.5. Change the input until it fails.', still: true, glide: ['z', 'c'], carry: v => ({ ...v, t: round(v.t), s: round(v.s), w: round(v.w) }),
      runs: [{ name: 'Change the size', path: () => [{ set: { z: 0.1 }, s: 0 }, { set: { z: 1 }, s: 6 }] }],
      steps: [
        { name: 'Like the training', ask: 'A new input with four waves and the size 0.5. How large is the error after one application?', pick: ['Below 1%', 'About 10%', 'About 50%'], right: 0, wrong: { 1: 'That is far too much for an input of the same kind as the training data.', 2: 'That would be as bad as a guess. The operator has learned inputs like this one.' }, from: { ...BASE, t: 0 }, set: BASE, vs: true, then: 'Below 1%. The input is new, but of the same kind as the training data.' },
        { name: 'A small wind', ask: 'The whole fluid now moves with the velocity 0.25. For the solver this changes almost nothing. And for the operator?', pick: ['Also almost nothing', 'It fails'], right: 1, wrong: { 0: 'The solver contains the law, and the law is the same in a moving frame. The operator has only seen examples.' }, from: BASE, set: { ...BASE, c: 0.25 }, vs: true, then: 'It fails. All training inputs had the mean zero, so the operator never learned that a mean velocity carries the waves along.' },
        { name: 'A repair without data', ask: 'We take the mean out, apply the operator, put the mean back, and shift the result. Does this help?', pick: ['Yes, completely', 'Only a little'], right: 0, wrong: { 1: 'The mean was the only thing that was new for the operator. Without it the input is familiar.' }, from: { ...BASE, c: 0.25 }, set: { ...BASE, c: 0.25, sym: true }, vs: true, then: 'Completely. The error is again below 1%. In a frame that moves with the fluid the input is like the training data.' },
        { name: 'Twice in a row', ask: 'We apply the operator to its own output. The first error was below 1%. What is it after the second time?', pick: ['About 1%', 'About 10%'], right: 1, wrong: { 0: 'The error does not repeat itself. The second input is of another kind than the first.' }, from: BASE, set: { ...BASE, t: 2 }, vs: true, then: 'About 10%. The output of the first application has steep fronts and a smaller size. It is not like the training inputs any more.' }
      ],
      lesson: [
        { say: 'Left: the input as a dashed gray line, the solution at a later time in black, and the neural operator in orange.', set: BASE },
        { say: 'Choose other input functions. The orange line stays on the black one, although none of these inputs was in the training.', set: { ...BASE, s: 8 } },
        { say: 'Bottom right: the waves of the input. Now it has six. The operator never saw the last two.', set: { ...BASE, w: 6 } },
        { say: 'A larger size makes steeper fronts and faster waves.', set: { ...BASE, z: 0.9 } },
        { say: 'Top right: the error when the operator is applied again and again.', set: { ...BASE, t: 5 } }
      ]
    },
    make(f, v) {
      const q = runs(v), Q = v.ref && runs(v.ref), i = v.t, e = q.E[i], loop = u => [...Array.from(u, (y, j) => [j / u.length, y]), [1, u[0]]];
      const P = f.axes({ x: 100, y: 90, w: 760, h: 620, xr: [0, 1], yr: [-1.6, 1.6], xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], dx: 1, dy: 1, xl: '', yl: '', grid: true, base: -1.6 }), put = (u, o, say) => f.within(P, loop(u), -1.6, 1.6, o, say); f.text(120, 40, `Velocity u over x at the time ${fx(0.25 * i, 2)}`, { at: 0, size: 26 });
      put(q.P[0], { c: GRAY, w: 2, dash: 'dash' }); if (Q) put(Q.P[v.ref.t], OLD); put(q.R[i], { c: K, w: 3 }); put(q.P[i], { c: ORANGE, w: 5 }, y => fx(y, 1));
      const lo = x => max(0.1, min(1000, 100 * x)), R = f.axes({ x: 1000, y: 90, w: 510, h: 230, xr: [0, 5], yr: [-1, 3], xt: [1, 2, 3, 4, 5], yt: [-1, 0, 1, 2, 3], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -1 }); f.text(1000, 40, 'Error in %, as a power of 10, over the applications', { at: 0, size: 24 }); const tr = E => E.slice(1).map((x, j) => R(j + 1, log10(lo(x)))); if (Q) f.line(tr(Q.E), OLD); f.line(tr(q.E), { c: ORANGE, w: 4 }); tr(q.E).forEach((p, j) => f.dot(p, { c: ORANGE, w: j + 1 === i ? 16 : 9 }));
      const A = spec(q.P[0]), B = spec(q.R[i]), S = f.axes({ x: 1000, y: 450, w: 510, h: 200, xr: [-0.7, 16], yr: [0, 0.8], xt: [0, 4, 8, 12, 16], yt: [0, 0.4, 0.8], dx: 0, dy: 1, xl: '', yl: '', grid: true, base: 0 }); f.text(1000, 400, 'Strength of the waves:', { at: 0, size: 24 }).text(1250, 400, 'input', { at: 0, size: 24, c: GRAY }).text(1325, 400, 'solution', { at: 0, size: 24, c: BLUE }); A.forEach((a, k) => { if (a > 0.002) f.line([S(k - 0.15, 0), S(k - 0.15, min(0.8, a))], { c: GRAY, w: 7 }); if (B[k] > 0.002) f.line([S(k + 0.2, 0), S(k + 0.2, min(0.8, B[k]))], { c: BLUE, w: 7 }); });
      const pc = x => `${fx(100 * x, 100 * x < 10 ? 1 : 0)}%`; rows(f, 1000, 740, [['Error of the operator', pc(e), ORANGE]], v, Q && [['Error of the operator', pc(Q.E[v.ref.t]), ORANGE]]); f.text(1000, 800, i === 0 ? 'This is the input.' : same(v) ? 'Like the training data.' : 'Not like the training data.', { at: 0, size: 26, c: same(v) || i === 0 ? BLUE : RED });
      f.tip = (x, y) => { if (x > 100 && x < 860 && y > 90 && y < 710) { const j = round((x - 100) / 760 * N) % N, a = q.R[i][2 * j], b = q.P[i][j]; return { title: `x = ${fx(j / N, 2)}`, tex: tx`u=${n(a, 3)}\ \hat{u}=${n(b, 3)}`, say: 'Solver and neural operator.', at: P(j / N, cut(b)) }; } if (x > 1000 && x < 1510 && y > 450 && y < 650) { const k = max(0, min(16, round((x - 1000) / 510 * 16.7 - 0.7))); return { title: `Wave ${k}`, tex: tx`a_{0}=${n(A[k], 3)}\ a_{t}=${n(B[k], 3)}`, say: k < 10 ? 'The Fourier layers have weights for this wave.' : 'The Fourier layers leave this wave out. It can only come from the nonlinear parts.', at: S(k, min(0.8, B[k])) }; } return null; };
      f.save('velocity', 'Velocity', ['x', 'u_exact', 'u_operator'], () => Array.from(q.P[i], (u, j) => [j / q.P[i].length, q.R[i][2 * j], u]), 'One period, after the chosen number of applications');
      terms(f, `∂u/∂t + u ∂u/∂x = ν ∂²u/∂x², ν = 0.005, one application: 0.25 in time. Training: four waves, size 0.5, mean velocity 0.`);
      return `After ${i} application${i === 1 ? '' : 's'} the error of the operator is ${pc(e)}.`;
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
