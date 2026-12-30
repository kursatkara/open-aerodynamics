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

/* An autoencoder with two codes for the flow behind a cylinder at Reynolds number 100 while vortex shedding begins, from our own lattice
   Boltzmann computation. Snapshots every dt = 0.5 D/U from t0 = 50; the even ones were used for training, the odd ones for the test.
     A          the first r = 12 POD coefficients of each snapshot (mean and modes from the even snapshots), rest = squared norm outside of them
     W1 ... b4  the network: z = W2 tanh(W1 a / sc + b1) + b2, a = sc (W4 tanh(W3 z + b3) + b4)
     modes, mean    the cross-flow velocity v/U of the modes (times 10000) and of the mean flow (times 1000) on nx x ny points, D/4 apart, x = -1..9
     runs       error on training and test snapshots of five trainings with 1, 2 and 3 codes; early: two trainings with t < tE only, and the
                error at all later times. The notebook autoencoders.ipynb trains such networks again.
   The value is strict JSON, so that the notebook can read it. */
const CODE = {"t0":50,"dt":0.5,"r":12,"sc":8.801345,"W1":[[0.3742,-0.2898,0.1809,0.0472,0.1122,0.216,0.271,0.0014,0.1477,0.0124,0.1134,-0.0766],[-0.0613,-0.2646,0.0447,-0.0096,0.0805,0.0446,0.1948,-0.3286,0.0992,0.0455,-0.0495,0.0835],[0.1505,-0.0988,0.0217,-0.0991,-0.1735,-0.0446,0.3525,0.124,-0.1885,-0.0073,0.0732,-0.071],[-0.4587,-0.0061,-0.0914,-0.1472,0.1982,-0.2024,0.3204,-0.1029,-0.0871,0.0612,-0.1533,-0.1339],[-0.5094,-0.5441,0.1348,-0.1238,-0.2347,0.0319,-0.0855,-0.059,-0.1725,-0.1794,-0.1048,-0.3822],[-0.2889,-0.4751,0.1579,-0.3173,-0.1992,0.4906,-0.1001,-0.1074,-0.1289,-0.6528,0.1055,0.0911],[0.0743,-0.2794,-0.065,0.0225,-0.014,-0.0387,-0.075,-0.1674,-0.0249,0.2022,0.1487,0.0926],[-0.1119,-0.3867,-0.1944,-0.0071,0.2975,0.1821,0.1995,-0.1027,0.0796,0.0667,-0.119,0.2434],[-0.2772,-0.031,0.0226,0.0353,0.0286,0.0026,0.117,-0.2123,-0.0795,0.0775,-0.1491,-0.1141],[-0.0955,-0.4049,0.3847,0.0006,-0.0443,0.1037,0.0343,-0.1373,0.136,-0.0589,0.1179,-0.1522],[-0.3417,-0.0025,-0.0229,0.0008,0.0639,-0.1653,0.0963,-0.1317,0.041,-0.0117,-0.0802,-0.1555],[-0.3037,-0.3069,0.1262,0.1523,0.0149,0.01,0.4102,-0.2156,0.0347,-0.0535,-0.0511,-0.0297],[-0.4187,0.5143,-0.086,0.0805,-0.1979,0.3959,-0.3775,-0.3029,0.0473,0.1355,0.0015,0.1502],[-0.0371,0.503,0.3066,-0.0022,-0.0921,0.1999,-0.1882,0.1843,0.1251,0.272,-0.13,-0.1162],[0.0714,-0.2051,-0.1784,0.249,-0.1634,0.1152,-0.2179,0.021,-0.5673,0.2521,-0.2564,0.2746],[-0.1034,-0.57,0.029,0.0256,-0.2779,0.0933,0.0475,-0.4975,-0.0146,0.0378,0.0385,-0.2048]],"b1":[-0.3564,-0.1639,0.3388,-0.0721,0.0638,-0.1544,-0.2212,0.3677,-0.1826,-0.8832,-0.093,-0.1467,-0.1136,-0.3341,0.7281,0.5743],"W2":[[0.302,0.319,-0.0748,-0.1356,0.4066,-0.1825,0.2855,0.4836,0.1314,0.5484,-0.0863,0.3612,-0.1839,-0.3688,0.3124,0.1162],[-0.369,0.0657,-0.0424,0.439,0.3341,0.2364,-0.014,-0.1708,0.263,-0.2772,0.3481,0.3017,0.6239,0.1064,-0.3957,0.3863]],"b2":[0.0808,0.0948],"W3":[[0.5323,0.7863],[-0.313,-0.3308],[-0.8836,0.3716],[-0.9215,-0.2232],[0.5586,-0.4745],[-0.2933,-0.8976],[0.0357,-0.8966],[-0.0482,0.865],[0.9643,-0.5613],[-0.4181,0.4066],[0.8714,0.1056],[0.7721,0.937],[0.573,-1.4616],[0.8166,0.1592],[0.8177,-0.6064],[-0.8878,-1.0062]],"b3":[0.529,0.1123,1.3041,-1.6144,-0.7714,-1.2543,0.3799,0.1531,2.0434,-0.7877,-0.3341,-1.8255,-2.5248,0.1475,-1.9479,1.1003],"W4":[[0.0159,0.2999,0.7624,0.3428,0.9915,0.3905,0.4829,-0.6342,-0.5108,0.0251,0.0093,-0.0084,-0.1833,0.4217,-0.3139,0.2121],[-0.5949,0.3518,-0.2559,-0.2987,-0.8125,-0.616,-0.273,-0.5672,-0.0215,0.9412,-0.1765,0.4768,-0.3097,-0.5215,0.0649,0.1836],[0.1386,-1.3333,-0.8149,1.3059,-0.0219,0.9855,-0.4379,-0.9394,-0.9074,0.9567,0.5615,0.8691,1.0298,-0.843,-0.0197,-0.1664],[-0.191,-0.8621,-0.4749,0.0914,-0.3081,0.091,0.84,0.5365,0.2954,0.4315,0.926,-0.1578,0.0696,-0.8806,-0.8809,0.1014],[-0.4007,-0.3489,0.0969,-0.6562,-1.087,0.6602,0.4154,0.3934,-0.553,-0.509,0.2391,-0.0735,-0.1182,0.0369,0.7132,-0.2086],[-0.0817,-0.0265,-0.0291,0.0754,-1.0048,0.0815,0.1732,-0.534,0.4599,1.1201,0.3408,0.0231,-0.1291,0.5091,0.6464,0.119],[-1.0821,0.3772,-1.408,-1.8913,-0.8789,-0.9199,-0.2159,-0.0354,0.31,0.0403,-0.2032,1.1192,-0.4554,-0.5683,0.7583,0.2752],[-0.4877,-0.0958,-0.9054,-0.1051,-0.9219,1.071,-0.0562,1.7215,1.4938,-0.104,0.1052,-0.6277,0.1502,-0.0887,1.7765,0.3205],[2.0104,-0.6886,-0.6078,1.101,-2.1279,0.9088,1.9915,0.233,-2.5167,-1.9761,-2.521,1.8284,1.4494,1.4474,0.9963,0.1363],[-0.6993,0.4099,0.0729,0.2713,0.2022,-0.6834,-0.4595,0.2515,0.0101,-0.3596,0.0886,0.2115,0.3144,0.4081,-0.2031,0.2739],[-0.8856,-0.6064,-0.9248,-0.1385,-1.6319,-0.2845,-0.8041,-0.4274,-1.5861,-1.9281,-0.9753,-0.4708,-0.0953,0.9852,0.9426,-0.1215],[2.0242,1.3918,1.0488,1.0579,0.4479,-2.1586,-0.7041,-2.377,0.2592,-1.1836,0.3792,-0.3516,2.0726,-1.9302,-1.4193,-1.4365]],"b4":[0.2911,0.0099,5.5372,-0.4156,0.1305,0.3253,-0.4758,0.5243,3.6008,-0.0234,0.4971,-1.1229],"A":[[0.027,1.077,-11.67,-0.032,0.032,-0.013,0.765,-0.02,1.614,-0.038,-0.016,0.232],[-0.444,1.176,-11.672,-0.03,0.014,-0.048,0.754,0.304,1.603,-0.024,-0.042,0.155],[-0.952,1.098,-11.669,-0.042,-0.004,-0.078,0.619,0.626,1.585,-0.005,-0.063,0.028],[-1.422,0.831,-11.663,-0.065,-0.011,-0.098,0.365,0.894,1.561,0.016,-0.067,-0.132],[-1.773,0.39,-11.655,-0.089,0.003,-0.103,0.015,1.058,1.534,0.036,-0.047,-0.297],[-1.933,-0.178,-11.647,-0.098,0.034,-0.09,-0.388,1.077,1.51,0.054,-0.012,-0.435],[-1.85,-0.802,-11.64,-0.079,0.07,-0.061,-0.788,0.929,1.496,0.066,0.019,-0.52],[-1.502,-1.391,-11.636,-0.036,0.09,-0.017,-1.122,0.614,1.492,0.066,0.023,-0.536],[-0.908,-1.846,-11.632,0.015,0.077,0.037,-1.327,0.157,1.495,0.053,-0.01,-0.481],[-0.127,-2.076,-11.626,0.045,0.03,0.096,-1.353,-0.389,1.493,0.029,-0.07,-0.365],[0.744,-2.013,-11.613,0.031,-0.029,0.151,-1.169,-0.949,1.474,-0.001,-0.122,-0.2],[1.576,-1.627,-11.592,-0.029,-0.068,0.191,-0.777,-1.436,1.432,-0.03,-0.128,-0.003],[2.233,-0.936,-11.561,-0.108,-0.057,0.208,-0.213,-1.759,1.369,-0.06,-0.068,0.213],[2.587,-0.007,-11.522,-0.162,0.009,0.196,0.455,-1.847,1.3,-0.089,0.042,0.432],[2.54,1.045,-11.478,-0.149,0.099,0.157,1.134,-1.655,1.239,-0.112,0.148,0.633],[2.045,2.069,-11.431,-0.064,0.156,0.092,1.718,-1.18,1.195,-0.117,0.181,0.782],[1.121,2.897,-11.377,0.054,0.133,0.001,2.104,-0.463,1.16,-0.094,0.103,0.826],[-0.143,3.369,-11.31,0.131,0.018,-0.111,2.2,0.414,1.112,-0.05,-0.067,0.709],[-1.589,3.362,-11.223,0.099,-0.139,-0.221,1.951,1.326,1.026,-0.007,-0.241,0.411],[-3.004,2.815,-11.113,-0.054,-0.248,-0.295,1.356,2.123,0.888,0.022,-0.308,-0.025],[-4.155,1.749,-10.984,-0.263,-0.221,-0.31,0.479,2.657,0.712,0.048,-0.197,-0.48],[-4.824,0.272,-10.849,-0.405,-0.037,-0.27,-0.561,2.813,0.539,0.093,0.061,-0.816],[-4.846,-1.431,-10.72,-0.369,0.226,-0.199,-1.611,2.533,0.418,0.15,0.333,-0.945],[-4.137,-3.116,-10.606,-0.128,0.422,-0.113,-2.513,1.824,0.369,0.175,0.447,-0.872],[-2.718,-4.504,-10.499,0.217,0.409,-0.002,-3.109,0.754,0.369,0.127,0.295,-0.669],[-0.73,-5.326,-10.384,0.473,0.144,0.153,-3.264,-0.545,0.36,0.028,-0.081,-0.426],[1.562,-5.374,-10.24,0.453,-0.257,0.325,-2.891,-1.88,0.277,-0.04,-0.476,-0.209],[3.804,-4.556,-10.053,0.107,-0.556,0.443,-2.001,-3.012,0.084,-0.026,-0.614,-0.044],[5.61,-2.921,-9.826,-0.398,-0.531,0.45,-0.722,-3.71,-0.195,0.014,-0.336,0.084],[6.638,-0.657,-9.581,-0.755,-0.139,0.369,0.733,-3.822,-0.472,-0.03,0.243,0.233],[6.645,1.935,-9.341,-0.701,0.417,0.282,2.129,-3.316,-0.653,-0.169,0.786,0.48],[5.528,4.46,-9.113,-0.202,0.79,0.211,3.26,-2.261,-0.717,-0.252,0.944,0.818],[3.344,6.477,-8.881,0.485,0.686,0.074,3.928,-0.796,-0.729,-0.131,0.555,1.084],[0.351,7.564,-8.615,0.917,0.078,-0.212,3.955,0.862,-0.795,0.101,-0.212,1.034],[-2.996,7.43,-8.293,0.725,-0.71,-0.551,3.26,2.416,-0.991,0.159,-0.874,0.56],[-6.11,6.009,-7.913,-0.07,-1.152,-0.694,1.946,3.545,-1.322,-0.055,-0.93,-0.133],[-8.406,3.473,-7.506,-0.989,-0.875,-0.511,0.298,4.004,-1.682,-0.247,-0.279,-0.602],[-9.443,0.183,-7.128,-1.393,0.038,-0.191,-1.345,3.728,-1.904,-0.08,0.661,-0.528],[-8.974,-3.377,-6.818,-0.938,1.038,-0.056,-2.738,2.822,-1.897,0.3,1.265,-0.035],[-6.954,-6.617,-6.569,0.192,1.448,-0.14,-3.71,1.442,-1.742,0.375,1.128,0.496],[-3.577,-8.89,-6.338,1.329,0.89,-0.099,-4.066,-0.211,-1.599,-0.041,0.268,0.743],[0.656,-9.651,-6.081,1.647,-0.373,0.306,-3.642,-1.845,-1.595,-0.428,-0.813,0.558],[4.959,-8.655,-5.765,0.796,-1.49,0.755,-2.474,-3.111,-1.77,-0.18,-1.288,0.043],[8.461,-6.045,-5.394,-0.689,-1.588,0.707,-0.866,-3.719,-2.041,0.452,-0.707,-0.561],[10.471,-2.265,-5.017,-1.732,-0.502,0.201,0.763,-3.57,-2.225,0.549,0.414,-0.964],[10.616,2.091,-4.686,-1.55,1.018,-0.092,2.127,-2.785,-2.194,-0.134,1.193,-0.894],[8.791,6.304,-4.395,-0.185,1.859,0.17,3.107,-1.555,-2.028,-0.64,1.19,-0.41],[5.152,9.515,-4.104,1.473,1.332,0.394,3.525,-0.095,-1.903,-0.126,0.352,0.088],[0.256,10.928,-3.778,2.115,-0.275,-0.148,3.177,1.282,-1.927,0.705,-0.819,0.216],[-4.914,10.134,-3.39,1.089,-1.799,-1.015,2.089,2.271,-2.103,0.456,-1.309,-0.041],[-9.199,7.307,-2.958,-0.834,-2.009,-1.005,0.63,2.686,-2.313,-0.642,-0.679,-0.271],[-11.691,3.045,-2.554,-2.131,-0.631,-0.015,-0.722,2.502,-2.366,-0.871,0.378,-0.014],[-11.97,-1.923,-2.251,-1.818,1.314,0.602,-1.744,1.844,-2.189,0.198,0.995,0.681],[-9.946,-6.747,-2.049,-0.037,2.332,0.023,-2.433,0.851,-1.919,0.909,0.919,1.242],[-5.809,-10.372,-1.905,1.971,1.572,-0.668,-2.66,-0.271,-1.736,0.062,0.119,1.211],[-0.261,-11.829,-1.761,2.507,-0.487,-0.075,-2.249,-1.221,-1.712,-1.042,-0.948,0.64],[5.465,-10.688,-1.558,1.012,-2.21,1.048,-1.268,-1.806,-1.81,-0.462,-1.177,-0.11],[9.962,-7.281,-1.29,-1.237,-2.047,0.864,-0.11,-1.968,-1.893,1.014,-0.358,-0.81],[12.259,-2.389,-1.022,-2.406,-0.066,-0.388,0.818,-1.723,-1.829,0.957,0.434,-1.162],[12.012,3.124,-0.805,-1.571,2.002,-0.674,1.456,-1.119,-1.636,-0.596,0.679,-0.986],[9.199,8.199,-0.623,0.73,2.41,0.444,1.837,-0.293,-1.471,-1.049,0.453,-0.563],[4.19,11.566,-0.439,2.562,0.825,0.86,1.793,0.461,-1.415,0.455,-0.352,-0.202],[-2.001,12.232,-0.207,2.12,-1.485,-0.523,1.222,0.893,-1.457,1.276,-1.003,-0.064],[-7.816,10.025,0.099,-0.174,-2.541,-1.5,0.337,1.04,-1.528,-0.196,-0.633,-0.085],[-11.757,5.633,0.416,-2.216,-1.319,-0.294,-0.401,1.012,-1.502,-1.423,0.074,0.04],[-13.067,0.016,0.646,-2.374,1.121,1.189,-0.805,0.763,-1.333,-0.259,0.352,0.522],[-11.574,-5.8,0.755,-0.458,2.636,0.507,-1.037,0.277,-1.133,1.26,0.412,0.955],[-7.422,-10.488,0.777,2.036,1.95,-1.072,-1.1,-0.257,-1.02,0.455,0.068,0.801],[-1.357,-12.708,0.782,2.749,-0.445,-0.588,-0.863,-0.539,-1.003,-1.311,-0.671,0.336],[5.165,-11.769,0.858,0.98,-2.489,1.154,-0.329,-0.578,-1.034,-0.757,-0.705,-0.062],[10.334,-8.048,1.017,-1.533,-2.144,0.948,0.206,-0.583,-1.022,1.232,-0.09,-0.478],[12.919,-2.551,1.182,-2.646,0.302,-0.856,0.458,-0.523,-0.917,1.076,0.136,-0.674],[12.533,3.63,1.297,-1.371,2.428,-0.981,0.554,-0.233,-0.787,-0.955,0.183,-0.551],[9.203,9.164,1.379,1.335,2.332,0.818,0.599,0.157,-0.715,-1.162,0.163,-0.369],[3.484,12.519,1.476,2.82,0.18,1.075,0.481,0.305,-0.686,0.891,-0.362,-0.144],[-3.315,12.63,1.647,1.527,-2.164,-0.924,0.139,0.149,-0.679,1.298,-0.559,0.006],[-9.283,9.551,1.898,-1.101,-2.482,-1.468,-0.231,0.049,-0.668,-0.772,-0.1,-0.009],[-12.818,4.266,2.125,-2.655,-0.404,0.573,-0.305,0.097,-0.597,-1.422,0.028,0.068],[-13.285,-2.047,2.233,-1.841,2.036,1.559,-0.192,0.013,-0.485,0.524,0.022,0.409],[-10.631,-8.068,2.214,0.781,2.614,-0.294,-0.12,-0.204,-0.414,1.441,0.191,0.493],[-5.282,-12.198,2.135,2.73,0.844,-1.493,-0.069,-0.25,-0.39,-0.43,-0.143,0.196],[1.587,-13.13,2.097,2.003,-1.805,0.231,0.058,0.007,-0.389,-1.563,-0.454,0.069],[8.064,-10.623,2.165,-0.529,-2.718,1.473,0.239,0.189,-0.378,0.285,-0.081,-0.059],[12.29,-5.554,2.28,-2.495,-0.841,-0.163,0.205,0.108,-0.322,1.605,0.019,-0.245],[13.39,0.831,2.359,-2.175,1.824,-1.522,0.006,0.1,-0.253,-0.113,-0.095,-0.231],[11.228,7.171,2.383,0.355,2.629,0.06,-0.116,0.251,-0.226,-1.597,0.127,-0.225],[6.169,11.813,2.407,2.608,0.987,1.536,-0.166,0.236,-0.205,0.04,-0.026,-0.153],[-0.691,13.296,2.5,2.141,-1.612,-0.095,-0.238,-0.142,-0.166,1.615,-0.31,0.026],[-7.459,11.185,2.697,-0.381,-2.702,-1.686,-0.338,-0.453,-0.135,0.014,-0.009,0.034],[-12.131,6.29,2.907,-2.447,-1.118,-0.069,-0.197,-0.381,-0.1,-1.592,0.007,-0.062],[-13.664,-0.104,3.015,-2.278,1.512,1.774,0.139,-0.273,-0.049,-0.119,-0.164,0.094],[-11.85,-6.611,2.976,0.131,2.645,0.344,0.373,-0.314,-0.026,1.58,0.108,0.221],[-7.012,-11.573,2.856,2.478,1.322,-1.619,0.429,-0.232,-0.021,0.191,0.053,0.007],[-0.181,-13.44,2.76,2.298,-1.369,-0.355,0.394,0.193,-0.017,-1.628,-0.244,0.002],[6.774,-11.633,2.774,-0.063,-2.787,1.484,0.367,0.549,-0.003,-0.268,0.03,0.071],[11.75,-6.869,2.856,-2.285,-1.298,0.241,0.16,0.483,0.032,1.6,0.044,-0.017],[13.575,-0.451,2.912,-2.395,1.469,-1.609,-0.206,0.347,0.067,0.324,-0.194,-0.005],[11.979,6.189,2.909,-0.057,2.633,-0.356,-0.453,0.374,0.061,-1.612,0.06,-0.069],[7.267,11.362,2.899,2.424,1.258,1.582,-0.518,0.268,0.067,-0.369,0.087,-0.108],[0.451,13.45,2.954,2.307,-1.359,0.29,-0.489,-0.226,0.115,1.598,-0.16,0.044],[-6.606,11.799,3.121,-0.1,-2.719,-1.667,-0.446,-0.668,0.156,0.356,0.089,0.06],[-11.753,7.103,3.316,-2.314,-1.362,-0.341,-0.183,-0.626,0.177,-1.556,0.039,-0.1],[-13.747,0.685,3.414,-2.387,1.288,1.798,0.272,-0.443,0.197,-0.38,-0.228,-0.046],[-12.285,-6.01,3.364,-0.093,2.601,0.606,0.597,-0.403,0.189,1.569,0.057,0.066],[-7.655,-11.295,3.225,2.357,1.45,-1.614,0.674,-0.252,0.179,0.429,0.112,-0.117],[-0.847,-13.524,3.105,2.357,-1.218,-0.57,0.577,0.259,0.181,-1.599,-0.14,-0.063],[6.281,-11.987,3.096,0.078,-2.782,1.457,0.451,0.705,0.195,-0.459,0.113,0.103],[11.538,-7.332,3.158,-2.201,-1.425,0.374,0.152,0.658,0.219,1.565,0.073,0.085],[13.629,-0.888,3.197,-2.435,1.354,-1.631,-0.298,0.475,0.235,0.46,-0.228,0.115],[12.223,5.872,3.178,-0.161,2.608,-0.49,-0.606,0.447,0.209,-1.603,0.032,0.02],[7.613,11.227,3.15,2.363,1.305,1.589,-0.682,0.29,0.205,-0.489,0.12,-0.07],[0.792,13.504,3.192,2.324,-1.305,0.397,-0.611,-0.265,0.256,1.582,-0.089,0.061],[-6.367,11.982,3.347,-0.048,-2.714,-1.66,-0.502,-0.764,0.301,0.442,0.154,0.073],[-11.659,7.323,3.531,-2.281,-1.399,-0.396,-0.173,-0.732,0.315,-1.542,0.056,-0.116],[-13.779,0.871,3.618,-2.391,1.247,1.819,0.339,-0.523,0.319,-0.432,-0.25,-0.103],[-12.392,-5.898,3.555,-0.111,2.574,0.654,0.702,-0.448,0.296,1.573,0.042,-0.012],[-7.785,-11.268,3.404,2.339,1.44,-1.629,0.785,-0.257,0.277,0.468,0.126,-0.187],[-0.95,-13.565,3.275,2.337,-1.223,-0.598,0.659,0.3,0.279,-1.599,-0.092,-0.097],[6.233,-12.055,3.258,0.065,-2.78,1.465,0.487,0.778,0.291,-0.475,0.166,0.111],[11.541,-7.384,3.311,-2.203,-1.407,0.368,0.139,0.733,0.311,1.569,0.083,0.13],[13.659,-0.898,3.339,-2.417,1.369,-1.66,-0.351,0.534,0.317,0.453,-0.241,0.175],[12.246,5.904,3.308,-0.122,2.592,-0.481,-0.68,0.483,0.281,-1.619,0.03,0.062],[7.602,11.278,3.273,2.379,1.259,1.611,-0.757,0.293,0.275,-0.472,0.127,-0.047],[0.739,13.539,3.31,2.286,-1.351,0.371,-0.666,-0.3,0.327,1.594,-0.055,0.075],[-6.444,11.972,3.462,-0.103,-2.712,-1.676,-0.524,-0.813,0.373,0.41,0.193,0.076],[-11.725,7.26,3.64,-2.306,-1.345,-0.345,-0.156,-0.775,0.383,-1.556,0.056,-0.128],[-13.805,0.76,3.717,-2.355,1.296,1.852,0.383,-0.557,0.379,-0.387,-0.258,-0.126],[-12.352,-6.03,3.644,-0.034,2.565,0.599,0.757,-0.469,0.348,1.595,0.047,-0.052],[-7.673,-11.373,3.486,2.373,1.37,-1.661,0.835,-0.25,0.326,0.414,0.125,-0.224],[-0.784,-13.596,3.355,2.286,-1.3,-0.536,0.693,0.337,0.328,-1.62,-0.069,-0.106],[6.401,-11.992,3.338,-0.018,-2.782,1.49,0.498,0.818,0.34,-0.409,0.198,0.116],[11.655,-7.24,3.387,-2.246,-1.323,0.294,0.12,0.761,0.357,1.591,0.076,0.152],[13.684,-0.702,3.408,-2.372,1.445,-1.692,-0.388,0.558,0.357,0.377,-0.246,0.204],[12.166,6.105,3.371,-0.016,2.58,-0.4,-0.72,0.499,0.316,-1.646,0.041,0.077],[7.422,11.42,3.332,2.428,1.169,1.639,-0.791,0.282,0.31,-0.388,0.124,-0.035],[0.497,13.564,3.371,2.22,-1.442,0.28,-0.688,-0.336,0.364,1.616,-0.037,0.086],[-6.671,11.869,3.524,-0.208,-2.709,-1.699,-0.526,-0.842,0.408,0.32,0.218,0.073],[-11.866,7.058,3.697,-2.354,-1.246,-0.241,-0.133,-0.788,0.416,-1.579,0.042,-0.138],[-13.824,0.505,3.766,-2.297,1.386,1.886,0.419,-0.569,0.408,-0.292,-0.261,-0.133],[-12.239,-6.278,3.684,0.088,2.559,0.491,0.789,-0.475,0.372,1.622,0.06,-0.073],[-7.441,-11.538,3.522,2.427,1.27,-1.697,0.855,-0.233,0.35,0.313,0.117,-0.245],[-0.486,-13.616,3.393,2.215,-1.41,-0.431,0.703,0.374,0.351,-1.645,-0.055,-0.102],[6.671,-11.859,3.379,-0.135,-2.779,1.517,0.494,0.842,0.363,-0.302,0.22,0.122],[11.816,-6.996,3.425,-2.306,-1.204,0.183,0.096,0.766,0.379,1.617,0.059,0.164],[13.699,-0.405,3.442,-2.309,1.547,-1.72,-0.419,0.566,0.375,0.264,-0.248,0.217],[12.029,6.386,3.4,0.121,2.565,-0.283,-0.744,0.504,0.331,-1.672,0.056,0.077],[7.154,11.599,3.361,2.486,1.055,1.663,-0.804,0.264,0.328,-0.27,0.115,-0.028],[0.162,13.577,3.403,2.136,-1.552,0.158,-0.693,-0.373,0.382,1.638,-0.025,0.094],[-6.968,11.713,3.56,-0.336,-2.7,-1.717,-0.52,-0.861,0.425,0.203,0.233,0.066],[-12.038,6.785,3.729,-2.411,-1.123,-0.108,-0.105,-0.786,0.431,-1.599,0.022,-0.148],[-13.833,0.18,3.789,-2.224,1.491,1.913,0.45,-0.57,0.42,-0.173,-0.259,-0.132],[-12.083,-6.58,3.7,0.23,2.55,0.356,0.81,-0.475,0.383,1.643,0.077,-0.087],[-7.147,-11.727,3.535,2.486,1.151,-1.727,0.862,-0.211,0.36,0.187,0.105,-0.256],[-0.124,-13.623,3.409,2.13,-1.534,-0.303,0.701,0.411,0.362,-1.664,-0.044,-0.091],[6.987,-11.688,3.399,-0.268,-2.77,1.537,0.484,0.857,0.375,-0.174,0.235,0.127],[11.994,-6.702,3.445,-2.369,-1.066,0.054,0.069,0.761,0.39,1.636,0.038,0.171],[13.703,-0.058,3.457,-2.233,1.658,-1.737,-0.446,0.566,0.382,0.133,-0.247,0.223],[11.858,6.704,3.413,0.274,2.543,-0.147,-0.761,0.503,0.337,-1.691,0.074,0.071],[6.841,11.792,3.375,2.544,0.927,1.677,-0.808,0.24,0.337,-0.136,0.104,-0.022],[-0.218,13.577,3.423,2.039,-1.669,0.019,-0.691,-0.411,0.393,1.65,-0.015,0.101],[-7.294,11.527,3.583,-0.475,-2.682,-1.725,-0.508,-0.874,0.434,0.071,0.244,0.057],[-12.218,6.475,3.748,-2.467,-0.987,0.039,-0.076,-0.777,0.438,-1.609,-0.002,-0.156],[-13.831,-0.181,3.8,-2.139,1.602,1.929,0.479,-0.566,0.425,-0.04,-0.255,-0.127],[-11.901,-6.906,3.703,0.384,2.535,0.206,0.825,-0.471,0.386,1.654,0.094,-0.098],[-6.819,-11.92,3.536,2.542,1.02,-1.746,0.861,-0.186,0.365,0.049,0.092,-0.262],[0.269,-13.618,3.415,2.035,-1.662,-0.164,0.694,0.448,0.368,-1.673,-0.034,-0.077],[7.321,-11.491,3.41,-0.409,-2.75,1.546,0.469,0.867,0.38,-0.036,0.245,0.132],[12.175,-6.379,3.456,-2.431,-0.917,-0.085,0.04,0.752,0.395,1.644,0.013,0.177],[13.696,0.314,3.464,-2.146,1.77,-1.743,-0.473,0.563,0.385,-0.008,-0.242,0.224],[11.666,7.036,3.417,0.435,2.513,-0.002,-0.773,0.5,0.339,-1.697,0.091,0.062],[6.5,11.985,3.382,2.597,0.79,1.679,-0.807,0.213,0.343,0.008,0.092,-0.018],[-0.62,13.564,3.436,1.932,-1.787,-0.127,-0.686,-0.449,0.4,1.651,-0.004,0.106],[-7.632,11.321,3.6,-0.619,-2.655,-1.721,-0.493,-0.884,0.438,-0.069,0.251,0.047],[-12.397,6.143,3.761,-2.518,-0.843,0.193,-0.045,-0.765,0.441,-1.609,-0.028,-0.164],[-13.818,-0.56,3.804,-2.044,1.713,1.931,0.508,-0.56,0.427,0.1,-0.247,-0.121],[-11.7,-7.242,3.7,0.541,2.512,0.049,0.837,-0.465,0.387,1.654,0.111,-0.108],[-6.469,-12.111,3.532,2.591,0.882,-1.753,0.858,-0.158,0.368,-0.095,0.077,-0.265],[0.678,-13.599,3.416,1.931,-1.79,-0.019,0.685,0.484,0.371,-1.67,-0.022,-0.061],[7.661,-11.278,3.417,-0.553,-2.72,1.543,0.453,0.875,0.384,0.107,0.252,0.136],[12.352,-6.039,3.462,-2.487,-0.76,-0.229,0.01,0.739,0.398,1.641,-0.012,0.182],[13.677,0.699,3.466,-2.049,1.879,-1.736,-0.498,0.559,0.385,-0.153,-0.235,0.222],[11.456,7.374,3.418,0.598,2.474,0.148,-0.783,0.494,0.339,-1.691,0.108,0.052],[6.143,12.172,3.386,2.642,0.647,1.667,-0.805,0.183,0.347,0.156,0.078,-0.012],[-1.033,13.538,3.446,1.817,-1.902,-0.277,-0.679,-0.487,0.405,1.639,0.009,0.111],[-7.971,11.099,3.613,-0.763,-2.618,-1.702,-0.476,-0.891,0.441,-0.21,0.254,0.035],[-12.569,5.797,3.77,-2.563,-0.692,0.35,-0.013,-0.752,0.442,-1.596,-0.054,-0.17],[-13.793,-0.947,3.804,-1.939,1.82,1.919,0.535,-0.554,0.426,0.242,-0.237,-0.114],[-11.484,-7.578,3.693,0.7,2.481,-0.111,0.848,-0.457,0.387,1.641,0.127,-0.118],[-6.106,-12.295,3.526,2.631,0.737,-1.745,0.852,-0.128,0.369,-0.242,0.061,-0.265],[1.095,-13.568,3.416,1.819,-1.913,0.128,0.675,0.52,0.373,-1.654,-0.009,-0.044],[7.999,-11.05,3.422,-0.698,-2.68,1.527,0.434,0.88,0.386,0.252,0.257,0.14],[12.52,-5.688,3.466,-2.536,-0.599,-0.374,-0.021,0.726,0.4,1.624,-0.039,0.186],[13.645,1.091,3.467,-1.942,1.982,-1.714,-0.522,0.555,0.383,-0.3,-0.225,0.219],[11.233,7.71,3.417,0.762,2.428,0.298,-0.792,0.488,0.339,-1.672,0.123,0.041],[5.774,12.35,3.388,2.677,0.499,1.641,-0.8,0.152,0.351,0.304,0.064,-0.007],[-1.452,13.498,3.455,1.694,-2.012,-0.426,-0.672,-0.524,0.409,1.614,0.022,0.115],[-8.307,10.865,3.625,-0.907,-2.572,-1.67,-0.458,-0.896,0.442,-0.352,0.255,0.023],[-12.733,5.442,3.778,-2.6,-0.539,0.508,0.02,-0.738,0.443,-1.57,-0.08,-0.176],[-13.755,-1.34,3.803,-1.826,1.921,1.892,0.561,-0.548,0.425,0.384,-0.224,-0.107],[-11.255,-7.913,3.686,0.859,2.441,-0.271,0.857,-0.449,0.385,1.615,0.141,-0.129],[-5.732,-12.469,3.518,2.663,0.588,-1.724,0.845,-0.096,0.369,-0.388,0.046,-0.263],[1.516,-13.523,3.414,1.7,-2.031,0.274,0.665,0.555,0.374,-1.624,0.006,-0.027],[8.333,-10.811,3.425,-0.841,-2.629,1.498,0.415,0.882,0.387,0.396,0.258,0.143],[12.679,-5.329,3.469,-2.577,-0.434,-0.518,-0.051,0.713,0.4,1.594,-0.065,0.191],[13.602,1.485,3.466,-1.827,2.078,-1.68,-0.545,0.551,0.381,-0.446,-0.213,0.215],[10.998,8.043,3.415,0.924,2.372,0.448,-0.799,0.48,0.338,-1.639,0.136,0.031],[5.396,12.519,3.389,2.701,0.348,1.602,-0.795,0.119,0.354,0.451,0.05,-0.001],[-1.873,13.446,3.463,1.566,-2.116,-0.574,-0.664,-0.56,0.413,1.576,0.037,0.118],[-8.637,10.62,3.636,-1.048,-2.516,-1.625,-0.438,-0.898,0.443,-0.492,0.252,0.01],[-12.886,5.08,3.784,-2.629,-0.382,0.663,0.053,-0.724,0.443,-1.531,-0.106,-0.18],[-13.706,-1.734,3.8,-1.706,2.017,1.852,0.586,-0.543,0.423,0.525,-0.208,-0.1],[-11.015,-8.243,3.677,1.014,2.394,-0.429,0.864,-0.439,0.384,1.576,0.153,-0.14],[-5.351,-12.632,3.51,2.684,0.434,-1.688,0.837,-0.063,0.37,-0.532,0.03,-0.259],[1.937,-13.465,3.413,1.575,-2.143,0.418,0.654,0.588,0.375,-1.582,0.022,-0.011],[8.66,-10.561,3.429,-0.982,-2.568,1.456,0.395,0.883,0.389,0.537,0.257,0.146],[12.828,-4.964,3.471,-2.61,-0.268,-0.66,-0.082,0.699,0.401,1.551,-0.09,0.195],[13.547,1.881,3.464,-1.705,2.167,-1.632,-0.567,0.547,0.379,-0.589,-0.198,0.209],[10.752,8.371,3.412,1.083,2.309,0.594,-0.806,0.471,0.337,-1.593,0.147,0.021],[5.01,12.676,3.39,2.716,0.195,1.549,-0.789,0.084,0.357,0.594,0.036,0.006],[-2.294,13.38,3.471,1.431,-2.213,-0.717,-0.655,-0.595,0.416,1.524,0.054,0.12]],"rest":[0.417,0.42,0.425,0.41,0.364,0.303,0.265,0.284,0.369,0.492,0.618,0.728,0.795,0.769,0.632,0.469,0.436,0.605,0.88,1.066,1.031,0.831,0.699,0.896,1.405,1.766,1.661,1.552,1.867,2.002,1.44,0.867,1.022,1.332,1.255,1.359,1.725,1.666,1.021,1.23,2.128,1.602,0.959,1.689,1.538,0.881,1.493,2.987,2.036,1.301,2.197,2.703,1.741,0.707,1.537,1.329,1.663,1.654,1.211,1.205,2.163,2.039,1.313,1.691,1.847,1.586,0.861,1.195,0.919,1.305,0.879,1.007,0.747,1.34,0.597,1.106,0.545,1.264,0.359,1.138,0.295,1.06,0.273,1.001,0.191,1.062,0.167,0.966,0.143,1.124,0.106,1.187,0.127,1.082,0.114,1.058,0.095,1.047,0.121,1.011,0.117,1.189,0.104,1.247,0.133,1.172,0.125,1.152,0.108,1.105,0.154,1.104,0.134,1.299,0.125,1.324,0.135,1.267,0.129,1.247,0.105,1.176,0.163,1.193,0.129,1.398,0.118,1.397,0.115,1.349,0.112,1.326,0.082,1.241,0.152,1.263,0.111,1.473,0.094,1.454,0.089,1.407,0.087,1.382,0.054,1.287,0.135,1.308,0.093,1.52,0.074,1.489,0.071,1.441,0.07,1.412,0.035,1.314,0.126,1.331,0.089,1.54,0.067,1.5,0.068,1.45,0.068,1.419,0.033,1.32,0.131,1.332,0.102,1.535,0.079,1.486,0.086,1.436,0.085,1.403,0.049,1.305,0.153,1.312,0.135,1.506,0.113,1.449,0.125,1.4,0.123,1.364,0.086,1.27,0.192,1.272,0.189,1.453,0.169,1.39,0.183,1.343,0.181,1.305,0.141,1.217,0.249,1.213,0.262,1.379,0.245,1.311,0.261,1.266,0.257,1.227,0.215,1.147,0.321,1.137],"nx":41,"ny":17,"modes":[[-2,-3,-5,-7,-9,-11,-13,-14,-14,-12,-7,1,12,26,39,51,59,60,55,43,24,1,-24,-50,-72,-90,-100,-101,-94,-78,-54,-25,7,39,68,94,113,124,123,113,95,-2,-3,-5,-7,-10,-13,-16,-20,-22,-21,-16,-6,10,29,50,68,80,85,79,63,39,7,-27,-62,-93,-117,-130,-132,-123,-105,-77,-39,3,44,81,114,141,158,160,148,124,-1,-2,-4,-7,-11,-15,-21,-26,-31,-34,-30,-18,3,32,62,90,111,119,112,92,58,17,-28,-73,-113,-146,-166,-170,-160,-140,-109,-65,-8,48,96,138,173,197,202,188,158,0,-1,-3,-6,-11,-17,-24,-33,-44,-53,-53,-40,-11,30,76,118,148,161,155,129,88,37,-19,-74,-127,-176,-210,-221,-211,-186,-148,-94,-26,48,114,166,208,238,247,230,194,2,1,0,-4,-10,-17,-25,-37,-56,-77,-87,-77,-41,15,80,139,182,206,206,185,142,79,4,-68,-140,-207,-256,-278,-270,-239,-189,-124,-44,47,130,194,244,280,290,270,227,4,5,4,1,-5,-10,-11,-19,-47,-94,-135,-145,-113,-43,46,135,213,261,279,268,220,137,42,-57,-154,-235,-299,-333,-328,-289,-229,-154,-60,46,142,217,276,317,328,304,256,7,9,11,10,0,-2,14,26,-16,-100,-188,-237,-218,-138,-18,124,245,325,361,354,296,198,81,-47,-163,-259,-335,-378,-375,-330,-264,-178,-72,45,150,235,301,345,356,330,279,9,12,15,0,0,0,39,69,7,-100,-222,-304,-305,-217,-63,110,266,380,430,413,348,247,109,-39,-168,-275,-358,-408,-405,-357,-287,-195,-79,44,155,246,317,363,373,346,293,9,14,0,0,0,0,0,88,18,-98,-234,-332,-340,-242,-79,101,272,400,458,435,367,266,119,-36,-170,-281,-366,-418,-416,-366,-295,-200,-81,43,156,250,322,370,379,352,298,9,12,15,0,0,0,39,69,7,-101,-223,-305,-307,-219,-65,108,265,379,430,414,348,248,109,-39,-169,-275,-358,-407,-404,-356,-287,-195,-78,44,154,246,317,364,373,346,294,7,9,11,10,0,-2,13,25,-17,-101,-190,-240,-221,-142,-22,121,244,325,362,354,296,199,81,-47,-164,-259,-334,-377,-374,-329,-263,-178,-70,45,150,235,302,346,356,331,280,4,5,4,1,-5,-10,-12,-20,-49,-96,-138,-148,-116,-46,43,132,211,260,279,268,221,137,41,-58,-154,-235,-298,-331,-326,-288,-228,-153,-59,46,142,217,276,317,328,305,258,2,1,-1,-4,-10,-18,-26,-39,-58,-79,-90,-80,-43,13,78,137,181,205,206,185,143,79,3,-69,-140,-207,-255,-276,-268,-237,-187,-123,-43,47,130,194,244,281,291,271,228,0,-1,-3,-7,-12,-18,-26,-35,-46,-55,-56,-42,-13,28,74,117,147,160,154,129,88,36,-20,-75,-127,-176,-209,-219,-209,-184,-147,-93,-25,48,114,166,209,240,248,232,195,-2,-3,-5,-8,-12,-16,-22,-28,-33,-36,-32,-20,1,30,61,89,110,118,112,92,58,16,-28,-73,-113,-145,-165,-169,-159,-139,-108,-64,-8,48,96,138,174,198,203,189,160,-2,-4,-5,-8,-11,-14,-18,-21,-23,-23,-18,-8,8,28,48,67,80,84,78,63,38,7,-28,-62,-93,-117,-130,-131,-122,-104,-76,-39,4,44,81,114,142,159,161,149,125,-3,-4,-5,-7,-9,-12,-14,-15,-16,-14,-9,-1,11,24,38,50,58,60,55,42,24,1,-24,-50,-72,-90,-99,-101,-93,-78,-54,-24,8,39,69,94,114,124,124,114,95],[1,0,0,-1,-2,-3,-6,-10,-15,-21,-27,-33,-36,-34,-27,-15,2,22,43,62,77,85,86,78,62,39,10,-21,-51,-79,-100,-114,-119,-115,-100,-76,-45,-13,22,57,89,1,1,1,1,0,-2,-4,-8,-15,-24,-34,-44,-51,-51,-44,-28,-4,24,54,81,102,115,117,106,85,56,19,-22,-62,-97,-125,-143,-152,-150,-134,-105,-65,-22,21,65,108,2,2,2,2,2,1,0,-4,-12,-25,-42,-59,-73,-77,-69,-48,-16,24,66,104,134,152,155,142,115,79,36,-13,-67,-117,-155,-179,-193,-193,-176,-142,-92,-34,22,76,128,3,3,4,4,5,6,6,3,-5,-22,-48,-78,-102,-114,-106,-79,-35,19,75,124,163,189,199,191,161,115,63,4,-66,-135,-189,-223,-240,-241,-222,-182,-121,-48,23,89,152,4,4,5,6,7,10,14,17,13,-7,-45,-94,-137,-161,-157,-127,-73,-6,64,133,189,230,257,257,225,168,100,22,-63,-149,-222,-269,-289,-290,-269,-221,-149,-63,23,102,176,5,5,6,6,8,12,20,37,52,42,-6,-82,-160,-215,-232,-209,-152,-70,32,132,215,281,321,328,295,229,140,41,-59,-161,-252,-309,-334,-335,-312,-256,-173,-76,21,113,197,6,7,7,2,0,5,13,64,116,126,72,-37,-166,-275,-328,-317,-259,-150,-9,123,241,330,378,389,358,282,175,59,-56,-172,-274,-341,-369,-372,-346,-283,-191,-87,19,121,213,6,8,7,0,0,0,9,110,172,192,136,1,-171,-325,-413,-417,-341,-209,-51,114,261,364,418,430,402,318,198,73,-54,-180,-288,-360,-392,-395,-368,-300,-203,-95,18,126,222,7,9,0,0,0,0,0,132,194,219,160,12,-175,-341,-448,-461,-369,-231,-70,111,268,377,432,445,418,331,205,78,-53,-182,-292,-366,-399,-403,-375,-305,-207,-98,17,127,225,6,8,7,0,0,0,9,110,172,192,136,2,-171,-323,-412,-416,-343,-211,-53,114,262,366,419,431,403,318,196,72,-54,-180,-288,-359,-390,-395,-367,-299,-203,-96,17,125,222,6,7,7,2,0,5,13,64,115,125,72,-37,-165,-273,-326,-317,-261,-154,-12,123,243,333,380,390,358,282,172,56,-58,-173,-273,-339,-368,-371,-345,-282,-192,-89,18,120,212,5,5,6,6,8,12,20,37,52,41,-6,-82,-159,-213,-231,-210,-154,-73,30,132,218,284,324,330,295,228,137,37,-62,-161,-250,-307,-332,-334,-311,-256,-173,-78,19,112,196,4,4,5,6,7,10,14,17,13,-7,-45,-93,-136,-160,-157,-127,-74,-8,63,133,191,233,259,259,225,167,97,19,-65,-149,-220,-266,-287,-289,-268,-221,-150,-65,20,100,175,3,3,4,4,5,6,6,3,-5,-22,-48,-78,-102,-114,-106,-79,-36,19,75,125,165,191,201,192,160,113,60,1,-68,-135,-187,-221,-238,-240,-221,-182,-122,-50,21,87,152,2,2,2,2,2,1,0,-4,-12,-25,-42,-59,-73,-77,-69,-48,-16,24,66,104,135,153,156,142,114,77,34,-15,-68,-117,-153,-177,-191,-192,-176,-142,-93,-36,20,74,128,1,1,1,1,0,-2,-4,-8,-15,-24,-34,-44,-51,-52,-44,-28,-4,24,54,81,103,116,117,106,85,55,18,-22,-62,-97,-124,-142,-151,-149,-134,-105,-66,-24,19,64,108,1,0,0,-1,-2,-3,-6,-10,-15,-21,-27,-33,-36,-34,-27,-15,2,22,43,63,77,86,86,78,61,38,10,-21,-52,-78,-99,-113,-118,-114,-100,-76,-46,-14,20,56,89],[19,22,26,31,36,42,48,54,59,63,65,66,64,60,55,48,41,33,26,19,12,6,1,-4,-8,-11,-14,-17,-19,-20,-22,-22,-23,-24,-24,-24,-24,-25,-26,-25,-24,17,21,25,30,37,45,53,60,67,73,76,76,74,69,62,54,45,36,27,18,11,5,-1,-6,-9,-13,-16,-17,-19,-21,-23,-23,-23,-24,-26,-27,-26,-27,-29,-29,-27,15,18,23,29,37,47,57,68,77,84,89,89,86,80,71,60,49,37,27,18,10,4,-2,-6,-8,-12,-16,-19,-20,-22,-26,-28,-27,-27,-30,-32,-32,-30,-32,-34,-32,12,15,19,25,35,48,62,75,88,98,104,104,99,91,79,65,52,39,28,19,12,6,0,-6,-10,-13,-19,-24,-27,-27,-30,-34,-34,-31,-34,-37,-37,-36,-36,-37,-37,8,9,12,19,31,47,63,77,91,103,111,113,109,100,87,74,60,47,35,22,12,5,-3,-10,-16,-19,-22,-30,-33,-32,-34,-38,-38,-37,-37,-39,-40,-39,-37,-38,-39,4,3,2,6,14,25,37,52,71,94,112,122,123,115,104,89,70,55,38,20,9,0,-5,-12,-20,-21,-24,-30,-32,-33,-35,-36,-36,-37,-36,-36,-39,-38,-34,-36,-37,0,-4,-13,-25,0,6,14,20,37,64,93,115,123,119,107,87,67,47,32,19,3,-3,-3,-12,-16,-15,-20,-24,-25,-27,-29,-27,-29,-31,-29,-30,-32,-30,-28,-29,-29,-1,-6,-20,0,0,0,-3,-11,3,28,55,74,83,80,66,55,43,22,17,12,-2,-4,-2,-7,-8,-7,-10,-12,-12,-14,-15,-14,-16,-18,-17,-18,-19,-18,-17,-17,-17,0,0,0,0,0,0,0,-1,0,2,4,5,5,3,1,-2,-5,-6,-6,-5,-4,-3,-2,1,2,4,4,4,3,3,3,2,1,-1,-3,-3,-3,-3,-3,-2,-2,1,5,20,0,0,0,2,10,-3,-24,-48,-66,-75,-75,-65,-59,-51,-33,-27,-21,-6,-3,-1,8,13,14,18,20,19,21,21,19,18,17,13,12,13,11,11,12,12,-1,3,12,25,0,-6,-14,-21,-36,-61,-88,-109,-117,-116,-107,-91,-75,-56,-41,-28,-10,-2,1,13,21,22,28,32,32,34,35,33,32,30,25,24,25,23,21,23,23,-4,-3,-2,-6,-14,-25,-36,-51,-70,-91,-108,-118,-120,-115,-106,-93,-76,-62,-45,-27,-15,-3,4,14,24,27,31,38,40,40,42,41,39,37,33,31,33,31,28,29,30,-8,-9,-12,-19,-31,-47,-62,-76,-89,-101,-109,-112,-108,-101,-90,-78,-65,-53,-40,-27,-16,-7,3,12,20,25,29,36,40,39,41,43,41,36,34,34,34,32,30,31,33,-12,-14,-19,-25,-35,-47,-61,-74,-87,-97,-102,-103,-99,-92,-81,-69,-56,-44,-32,-23,-14,-7,1,8,13,18,24,30,32,32,35,38,36,31,31,33,32,29,29,31,31,-15,-18,-23,-29,-37,-46,-56,-67,-76,-83,-88,-89,-87,-81,-73,-63,-52,-41,-30,-20,-12,-4,2,7,11,15,20,23,24,27,30,31,28,26,27,29,27,25,27,29,28,-17,-20,-25,-30,-37,-44,-52,-60,-67,-72,-75,-76,-74,-70,-64,-56,-47,-38,-29,-20,-12,-5,2,7,12,16,19,21,23,24,26,25,23,24,25,24,23,23,24,25,24,-19,-22,-26,-30,-36,-42,-48,-54,-59,-63,-65,-66,-64,-61,-56,-49,-42,-35,-27,-20,-13,-6,0,5,10,14,17,20,22,23,24,23,23,23,23,22,21,22,22,22,21],[1,1,1,1,1,1,1,1,0,0,-1,0,2,6,12,18,20,14,0,-20,-40,-51,-44,-19,18,55,79,83,64,25,-28,-84,-124,-128,-89,-17,61,117,137,123,81,1,1,1,1,1,1,1,1,0,-1,-3,-4,-2,5,16,29,37,32,10,-26,-65,-90,-85,-45,18,80,120,130,115,73,0,-96,-182,-218,-179,-71,67,172,208,183,121,1,1,1,1,1,2,2,2,0,-2,-6,-10,-10,-2,17,44,66,66,36,-22,-91,-146,-159,-110,-14,90,170,209,199,141,43,-88,-228,-313,-282,-137,59,216,270,237,162,0,1,1,1,2,2,3,3,2,-1,-7,-18,-26,-22,7,56,101,117,98,39,-68,-196,-277,-256,-125,74,248,321,287,197,79,-73,-249,-377,-358,-188,41,229,307,280,200,0,0,1,1,2,3,4,4,4,4,3,-9,-37,-63,-54,2,89,187,244,184,10,-210,-392,-439,-271,37,306,396,340,233,107,-57,-248,-392,-388,-216,18,216,313,300,222,0,0,0,0,1,1,2,2,2,13,42,48,-17,-124,-200,-158,49,301,392,296,90,-172,-430,-526,-349,-1,290,393,339,235,119,-39,-220,-357,-364,-215,-2,185,287,285,215,0,0,0,-1,0,0,2,14,32,44,56,57,-25,-197,-313,-212,79,327,386,296,129,-117,-364,-459,-317,-21,217,310,272,194,106,-21,-163,-274,-284,-176,-14,138,225,229,170,0,0,-1,0,0,0,7,24,45,51,51,40,-41,-193,-257,-127,78,209,238,183,94,-63,-210,-267,-184,-14,115,164,145,109,66,-4,-84,-149,-157,-102,-12,77,130,132,94,0,0,0,0,0,0,0,0,1,3,3,3,3,3,-2,-9,-9,0,9,8,-1,-10,-11,-4,8,12,1,-13,-16,-4,9,13,8,1,-4,-6,-1,9,14,10,-1,0,0,0,0,0,0,-8,-24,-42,-45,-44,-35,42,195,255,116,-91,-210,-223,-169,-98,42,190,264,199,33,-115,-187,-173,-117,-49,30,101,150,146,90,11,-61,-103,-113,-96,0,0,0,1,0,0,-2,-13,-29,-39,-51,-56,21,194,313,211,-82,-328,-381,-291,-135,99,349,462,334,33,-221,-327,-292,-201,-92,48,183,275,270,163,14,-122,-202,-213,-172,0,0,0,0,0,0,-1,-1,0,-10,-40,-48,14,120,197,159,-46,-301,-396,-303,-98,163,425,532,363,8,-297,-407,-350,-237,-107,63,239,358,349,201,4,-171,-268,-274,-216,0,0,0,-1,-1,-2,-3,-3,-3,-3,-2,9,36,61,52,-2,-88,-187,-250,-195,-20,207,396,446,278,-36,-313,-406,-344,-227,-93,75,263,393,376,204,-18,-204,-299,-291,-224,0,0,-1,-1,-1,-2,-2,-2,-1,2,8,18,26,21,-8,-57,-102,-120,-103,-46,63,195,281,262,127,-78,-254,-325,-285,-187,-64,86,257,377,351,179,-43,-221,-295,-274,-203,0,-1,-1,-1,-1,-1,-1,-1,0,2,6,10,10,2,-18,-45,-68,-69,-40,19,89,146,160,111,13,-94,-174,-209,-194,-130,-31,97,231,312,278,133,-60,-211,-262,-235,-168,0,-1,-1,-1,-1,-1,-1,0,0,2,3,4,2,-5,-17,-30,-38,-34,-13,24,64,90,85,45,-19,-81,-120,-128,-110,-65,8,101,184,216,176,70,-65,-168,-204,-183,-127,0,-1,-1,-1,-1,-1,-1,0,0,1,1,0,-2,-7,-13,-19,-21,-16,-2,19,39,50,44,19,-18,-55,-78,-80,-60,-20,32,87,125,128,88,17,-59,-114,-137,-125,-87],[-1,-1,-1,-1,-1,-1,-2,-2,-1,-1,1,3,6,8,6,0,-11,-23,-32,-31,-18,6,36,61,72,60,23,-29,-79,-107,-101,-64,-11,43,90,123,131,103,37,-52,-132,-1,-1,-1,-1,-1,-2,-2,-3,-3,-2,0,4,10,15,16,8,-10,-35,-55,-60,-41,-2,49,95,121,114,67,-17,-110,-173,-180,-131,-45,46,122,174,195,168,85,-41,-168,0,-1,-1,-1,-1,-2,-3,-4,-4,-5,-3,2,13,27,35,27,-3,-49,-92,-108,-83,-26,43,113,178,209,171,52,-114,-256,-306,-243,-99,53,160,222,251,227,127,-31,-189,0,0,-1,-1,-1,-2,-3,-5,-7,-9,-10,-5,11,39,65,67,31,-42,-125,-172,-164,-110,-15,115,243,318,301,165,-75,-321,-428,-347,-155,46,184,258,293,270,157,-23,-195,0,0,0,-1,-1,-2,-3,-4,-6,-8,-15,-24,-20,12,74,138,148,61,-93,-251,-335,-270,-77,135,285,377,391,255,-26,-330,-481,-405,-195,22,181,272,311,288,171,-11,-185,0,0,0,0,0,0,1,1,4,11,2,-51,-123,-110,47,244,324,236,-15,-330,-498,-379,-106,132,276,370,399,285,9,-287,-451,-397,-206,-2,159,254,293,269,162,2,-158,0,0,1,1,0,0,10,17,11,-6,-35,-101,-172,-143,37,263,406,336,36,-332,-490,-362,-99,97,216,292,324,244,27,-208,-349,-320,-177,-14,121,202,232,208,126,8,-115,0,0,1,0,0,0,25,24,4,-24,-66,-111,-104,-58,16,161,284,257,30,-210,-300,-213,-54,49,109,153,181,147,27,-107,-193,-184,-107,-11,73,120,131,109,63,5,-58,0,0,0,0,0,0,0,2,3,3,1,-3,-8,-9,-3,8,11,1,-13,-12,2,18,17,-2,-22,-21,-2,16,18,6,-9,-16,-11,4,19,21,7,-11,-17,-7,7,0,0,0,0,0,0,-25,-20,0,28,67,109,98,45,-25,-152,-267,-256,-50,190,308,246,82,-54,-148,-191,-186,-117,8,119,174,150,86,20,-36,-81,-118,-130,-96,-20,70,0,0,0,-1,0,0,-10,-16,-9,5,32,101,174,140,-46,-267,-403,-336,-44,326,501,387,114,-108,-244,-318,-327,-219,8,221,328,284,158,27,-87,-168,-221,-225,-156,-26,123,0,0,0,0,0,0,0,0,-4,-12,-4,49,122,111,-48,-250,-331,-239,18,339,510,391,107,-147,-296,-380,-394,-263,17,297,431,365,190,15,-129,-227,-285,-283,-189,-21,162,0,0,1,1,1,2,3,4,5,7,13,22,19,-12,-74,-141,-154,-64,99,264,345,269,67,-147,-295,-376,-377,-236,41,332,465,381,182,-11,-156,-252,-306,-300,-193,-7,185,0,1,1,1,1,2,3,4,6,8,9,4,-13,-41,-67,-69,-32,43,129,179,168,107,5,-124,-244,-309,-286,-151,80,314,415,334,149,-38,-165,-243,-292,-283,-174,10,194,1,1,1,1,1,2,3,3,4,4,2,-3,-14,-28,-36,-28,3,51,94,110,83,23,-47,-116,-175,-201,-160,-44,114,248,296,237,101,-45,-149,-214,-253,-239,-140,23,189,1,1,1,1,1,2,2,2,2,2,0,-5,-10,-16,-17,-9,11,36,56,60,41,0,-50,-94,-118,-110,-62,20,109,168,175,129,49,-38,-115,-173,-199,-177,-94,36,169,1,1,1,1,1,1,1,1,1,0,-1,-4,-7,-8,-7,-1,11,23,32,32,18,-6,-35,-60,-70,-57,-21,30,78,105,99,64,14,-39,-88,-125,-136,-109,-42,50,133],[1,1,1,2,2,3,3,3,3,3,2,1,-1,-2,-5,-9,-14,-17,-16,-10,-1,5,4,-5,-14,-14,-1,23,46,56,42,8,-29,-45,-26,19,62,70,34,-30,-89,1,1,1,2,2,3,4,4,5,4,3,2,1,-1,-4,-11,-19,-27,-27,-16,3,18,17,-1,-27,-43,-34,10,72,114,102,35,-49,-96,-78,-8,73,114,88,6,-93,0,1,1,2,3,4,5,6,7,6,5,3,2,1,-1,-8,-24,-43,-50,-35,-1,39,63,42,-27,-101,-114,-41,80,172,180,103,-21,-124,-146,-79,44,151,162,66,-85,0,0,1,2,3,4,6,8,9,10,8,4,2,3,4,1,-13,-44,-88,-111,-60,58,154,137,13,-123,-179,-126,7,159,246,213,65,-126,-231,-174,5,196,252,129,-90,0,0,0,1,3,4,6,9,13,16,14,10,-1,-16,-15,27,63,5,-135,-218,-149,18,164,206,135,-17,-175,-239,-143,83,301,339,163,-127,-321,-269,-18,252,340,177,-111,-1,-1,-1,0,2,3,4,6,16,30,32,7,-30,-44,0,77,92,14,-88,-168,-201,-148,11,217,303,168,-127,-351,-307,-5,340,452,242,-138,-399,-341,-24,308,410,206,-138,-2,-2,-3,-2,0,1,-3,-4,17,55,56,-23,-73,6,84,21,-57,9,108,37,-212,-359,-205,181,447,341,-69,-435,-442,-80,364,533,293,-152,-457,-386,-20,354,456,220,-162,-2,-3,-4,0,0,0,-9,-12,1,26,49,40,58,113,30,-193,-247,30,324,245,-184,-517,-374,130,534,454,-25,-485,-525,-127,380,579,320,-165,-493,-410,-14,382,479,224,-175,-2,-3,0,0,0,0,0,-22,-15,7,41,100,173,166,-35,-324,-337,33,418,337,-156,-571,-439,101,558,489,-11,-504,-552,-138,392,598,330,-172,-509,-421,-14,391,485,225,-177,-2,-3,-4,0,0,0,-10,-12,3,30,55,47,61,108,20,-205,-262,20,331,267,-157,-504,-381,112,518,444,-31,-490,-521,-113,398,591,323,-172,-506,-422,-21,379,477,227,-167,-2,-2,-3,-3,0,1,-4,-5,18,57,60,-15,-64,7,70,-2,-80,-1,122,73,-172,-339,-215,153,419,322,-81,-439,-433,-56,395,555,297,-166,-481,-408,-33,349,455,225,-147,-1,-1,-1,0,2,3,4,6,15,29,33,12,-22,-41,-11,55,74,11,-70,-132,-164,-132,0,187,271,143,-142,-353,-292,25,377,478,246,-156,-429,-369,-41,301,410,215,-119,0,0,0,1,3,5,7,10,13,16,15,11,0,-19,-21,18,57,9,-119,-194,-128,25,152,181,107,-41,-191,-239,-123,118,338,364,165,-147,-352,-297,-38,243,342,188,-91,0,0,1,2,3,4,6,8,10,10,8,4,1,0,1,-1,-11,-36,-76,-98,-53,57,144,120,-7,-141,-190,-124,26,192,278,231,63,-146,-259,-200,-13,188,255,141,-69,0,1,1,2,3,4,5,6,7,7,5,3,1,0,-2,-8,-21,-36,-42,-29,0,35,54,31,-39,-111,-118,-35,97,196,202,113,-27,-142,-168,-98,30,144,164,79,-65,1,1,1,2,3,3,4,5,5,4,3,2,0,-2,-4,-10,-17,-23,-23,-13,3,14,11,-9,-34,-47,-32,17,84,128,113,37,-56,-109,-93,-21,64,109,89,17,-75,1,1,1,2,2,3,3,3,3,3,2,1,-1,-3,-5,-9,-12,-15,-14,-8,-1,3,0,-9,-18,-16,1,29,54,63,47,7,-34,-54,-36,11,56,68,37,-21,-75],[-1,0,1,3,5,7,11,17,23,30,37,42,44,42,37,28,18,6,-8,-21,-36,-50,-65,-78,-88,-95,-97,-91,-80,-63,-43,-19,10,42,72,96,116,131,139,132,115,-2,-2,-1,1,2,5,10,16,25,35,46,54,58,57,50,38,25,10,-6,-22,-39,-57,-76,-93,-108,-121,-129,-126,-111,-89,-62,-32,4,49,93,122,139,154,164,157,135,-4,-3,-3,-2,-1,2,6,13,24,40,58,72,79,77,67,51,33,14,-5,-21,-38,-59,-83,-105,-128,-152,-171,-174,-151,-111,-71,-36,1,48,97,132,149,156,164,166,148,-6,-6,-5,-5,-4,-3,-1,5,20,44,73,98,110,106,88,63,38,15,-3,-14,-28,-50,-84,-125,-154,-169,-189,-200,-174,-122,-75,-41,-10,22,60,101,124,125,136,153,146,-8,-8,-8,-8,-8,-10,-12,-10,5,44,96,142,160,146,109,70,36,10,-7,-29,-44,-55,-86,-126,-141,-139,-151,-164,-156,-125,-82,-57,-47,-40,-15,26,49,58,83,113,123,-10,-11,-12,-11,-11,-14,-24,-42,-44,3,93,182,225,209,158,94,33,-8,-55,-87,-85,-72,-70,-71,-58,-55,-60,-77,-109,-112,-90,-87,-111,-127,-113,-85,-62,-32,8,51,84,-12,-15,-16,-6,0,-8,-22,-106,-164,-126,5,166,282,325,275,152,56,-34,-112,-131,-119,-82,-28,23,48,55,58,17,-53,-90,-96,-125,-185,-217,-215,-207,-178,-128,-73,-13,43,-14,-18,-17,0,0,0,-25,-214,-293,-266,-106,134,347,442,393,248,73,-65,-129,-147,-137,-86,21,109,131,152,153,84,-9,-71,-101,-159,-244,-286,-296,-299,-265,-205,-136,-58,14,-15,-20,0,0,0,0,0,-270,-353,-332,-149,138,385,480,446,301,71,-80,-129,-149,-140,-84,42,141,167,190,183,108,10,-65,-108,-170,-260,-316,-331,-328,-298,-239,-160,-73,4,-14,-18,-17,0,0,0,-25,-215,-293,-265,-105,135,348,445,395,246,68,-70,-130,-145,-134,-80,23,107,137,152,141,80,-5,-71,-107,-153,-232,-292,-302,-290,-266,-215,-139,-55,16,-12,-15,-16,-6,0,-8,-22,-106,-164,-126,5,166,284,328,276,150,49,-42,-115,-128,-115,-77,-20,27,47,54,47,7,-52,-88,-97,-119,-174,-219,-219,-199,-180,-142,-80,-10,45,-10,-11,-12,-11,-11,-14,-24,-43,-44,3,92,182,226,211,159,92,29,-13,-58,-85,-79,-66,-64,-64,-60,-64,-67,-86,-113,-109,-83,-82,-106,-123,-112,-85,-66,-44,0,50,83,-8,-8,-8,-8,-8,-10,-12,-11,5,44,96,142,161,146,108,68,33,7,-8,-28,-40,-49,-81,-123,-142,-148,-161,-168,-160,-122,-74,-51,-45,-34,-10,22,43,53,76,108,121,-6,-6,-6,-5,-4,-4,-1,5,20,44,73,98,110,105,87,62,37,15,-2,-13,-25,-46,-81,-124,-157,-175,-196,-204,-173,-119,-70,-35,-7,25,64,98,116,121,133,149,147,-4,-4,-3,-2,-1,2,6,13,24,40,57,72,78,76,66,50,32,14,-4,-20,-36,-57,-82,-107,-131,-156,-175,-176,-151,-108,-68,-33,5,50,97,130,143,150,161,165,151,-2,-2,-1,1,2,5,10,16,25,35,46,54,58,56,49,38,24,10,-5,-21,-38,-57,-76,-94,-110,-123,-131,-126,-110,-87,-59,-30,6,50,92,120,135,149,160,157,137,-1,0,1,2,4,7,11,16,23,30,37,42,44,42,36,28,18,6,-7,-21,-35,-50,-65,-78,-90,-97,-98,-92,-79,-62,-42,-17,11,43,71,94,113,129,137,132,117],[-4,-6,-9,-12,-15,-19,-22,-24,-24,-21,-14,-4,9,23,37,48,57,63,66,67,65,58,47,31,10,-12,-34,-55,-76,-96,-114,-125,-130,-127,-111,-83,-47,-12,14,32,50,-4,-6,-9,-13,-18,-23,-29,-33,-35,-32,-24,-11,7,27,45,60,71,78,82,84,83,78,66,47,21,-9,-37,-61,-85,-114,-144,-165,-171,-166,-149,-113,-62,-11,25,45,55,-2,-5,-8,-13,-20,-28,-36,-44,-50,-50,-41,-22,4,32,58,78,90,97,100,103,104,103,99,84,50,3,-45,-78,-100,-129,-172,-202,-204,-193,-176,-139,-82,-20,24,44,42,0,-2,-6,-12,-21,-31,-43,-57,-70,-76,-67,-40,-1,43,80,105,116,116,113,112,118,132,138,121,80,11,-61,-106,-122,-135,-162,-190,-203,-198,-182,-156,-106,-42,4,13,-7,3,2,-1,-8,-19,-33,-49,-69,-96,-116,-109,-68,-4,61,113,143,149,137,116,106,119,127,117,109,81,21,-53,-102,-113,-103,-92,-115,-152,-168,-169,-163,-129,-73,-37,-51,-89,8,8,7,1,-12,-24,-32,-52,-104,-164,-186,-143,-53,51,135,185,204,179,134,107,83,44,36,52,59,42,-10,-56,-59,-15,24,-1,-57,-104,-141,-162,-146,-106,-98,-139,-189,12,16,20,19,0,-6,18,26,-67,-202,-300,-303,-191,-18,130,235,273,244,181,114,15,-60,-59,-19,36,72,52,7,23,103,149,120,52,-29,-107,-157,-158,-140,-168,-230,-290,16,23,28,0,0,0,76,106,-32,-229,-393,-429,-308,-85,134,256,302,306,251,109,-47,-128,-134,-74,24,101,104,63,101,200,244,216,138,29,-77,-150,-170,-171,-220,-300,-371,17,26,0,0,0,0,0,144,-16,-239,-432,-480,-353,-99,138,257,302,330,287,105,-69,-149,-161,-90,24,110,124,91,131,233,285,256,168,49,-63,-145,-178,-187,-237,-326,-405,16,23,29,0,0,0,76,107,-33,-232,-399,-437,-314,-87,135,256,301,307,254,112,-39,-120,-129,-65,32,98,101,72,100,191,252,224,135,28,-70,-144,-176,-179,-215,-300,-379,12,16,21,20,0,-6,17,24,-70,-209,-309,-312,-199,-22,130,236,272,244,185,120,23,-46,-47,-8,46,75,48,9,26,98,152,130,53,-28,-97,-151,-166,-148,-163,-232,-302,7,8,7,0,-13,-25,-34,-56,-109,-171,-194,-151,-58,49,136,186,205,179,135,114,92,54,51,64,66,45,-11,-61,-58,-11,24,4,-52,-100,-135,-161,-150,-110,-99,-143,-197,3,2,-2,-9,-21,-36,-52,-74,-102,-122,-115,-73,-7,60,113,144,150,139,118,110,126,135,127,118,85,20,-55,-105,-115,-98,-89,-114,-145,-160,-168,-165,-131,-76,-43,-56,-90,-1,-3,-7,-13,-22,-34,-47,-61,-75,-81,-71,-44,-3,41,80,106,118,118,116,116,123,138,143,125,81,8,-65,-109,-123,-135,-159,-187,-198,-191,-181,-159,-110,-47,-3,8,-5,-3,-5,-9,-15,-22,-30,-39,-47,-53,-53,-44,-25,2,31,58,78,91,99,103,106,107,106,102,85,48,0,-48,-81,-102,-131,-171,-199,-201,-191,-174,-141,-87,-27,18,39,41,-5,-7,-10,-14,-20,-25,-31,-36,-38,-35,-27,-13,6,26,45,61,72,80,85,87,86,80,68,48,20,-11,-39,-63,-87,-115,-144,-164,-171,-166,-150,-115,-66,-17,21,41,52,-5,-7,-10,-13,-17,-21,-24,-26,-26,-23,-16,-6,8,22,36,48,58,64,68,69,66,60,48,31,10,-14,-36,-57,-77,-97,-114,-126,-131,-128,-114,-87,-52,-17,10,29,47],[14,17,20,24,28,32,36,38,39,37,32,25,15,4,-7,-17,-25,-31,-34,-34,-32,-28,-22,-15,-7,0,7,14,20,25,30,36,42,45,48,51,51,49,45,43,39,14,16,20,25,30,36,42,47,49,47,42,32,19,4,-11,-24,-35,-42,-46,-46,-42,-36,-28,-18,-8,1,10,18,24,26,27,32,38,39,38,39,42,41,35,31,30,12,15,19,25,33,41,50,58,62,62,56,43,25,5,-16,-34,-48,-57,-60,-59,-52,-44,-33,-21,-8,2,5,9,15,15,8,6,12,21,20,17,24,31,27,23,22,10,13,17,24,34,46,59,71,81,84,77,61,36,7,-21,-46,-62,-71,-74,-71,-64,-54,-49,-45,-34,-24,-22,-20,-15,-7,-11,-24,-18,-1,1,1,10,21,27,25,21,7,9,12,19,32,49,68,87,104,114,111,91,58,19,-20,-52,-73,-87,-93,-102,-101,-97,-97,-92,-86,-71,-52,-46,-38,-23,-28,-38,-32,-23,-11,-3,1,17,35,31,27,4,4,4,9,20,34,51,75,107,139,154,142,108,59,9,-38,-86,-108,-130,-147,-149,-151,-140,-130,-124,-97,-72,-61,-39,-31,-40,-36,-36,-34,-12,-1,-1,20,41,35,35,1,-2,-8,-19,0,7,18,28,65,123,173,192,167,114,48,-28,-84,-129,-144,-146,-167,-160,-135,-137,-122,-88,-75,-55,-29,-34,-37,-27,-32,-29,-6,2,2,20,37,36,35,-1,-4,-14,0,0,0,-6,-26,11,73,132,154,139,96,27,-16,-53,-102,-96,-91,-114,-99,-81,-89,-75,-56,-48,-31,-21,-22,-21,-20,-19,-12,-3,4,7,10,22,30,24,-1,-1,0,0,0,0,0,-5,1,8,14,15,10,2,-5,-8,-10,-11,-9,-3,3,7,3,1,-2,-7,0,1,-9,-3,-2,-11,0,7,0,6,10,-2,2,15,8,0,2,12,0,0,0,1,19,-8,-57,-105,-126,-120,-93,-37,0,33,82,80,86,117,107,89,88,71,49,42,33,13,11,13,6,16,21,9,8,8,-9,-14,-3,-6,-2,0,6,17,0,-6,-19,-30,-60,-109,-153,-172,-155,-114,-57,12,67,114,133,140,168,161,138,135,115,87,72,56,35,22,23,26,28,29,18,9,6,-10,-23,-18,-14,-5,-4,-5,-9,-19,-32,-49,-71,-100,-128,-141,-133,-105,-63,-18,26,73,97,122,139,144,149,134,127,119,94,78,64,45,31,29,38,40,32,22,12,3,-10,-27,-27,-15,-8,-9,-12,-19,-31,-47,-64,-82,-97,-106,-103,-86,-58,-23,13,42,63,78,85,94,92,88,89,84,83,71,57,55,43,28,31,42,42,29,18,13,1,-13,-27,-28,-15,-10,-13,-17,-23,-32,-43,-56,-67,-76,-78,-73,-58,-36,-10,16,39,55,64,67,63,56,44,39,38,30,26,27,27,22,13,22,34,28,15,10,7,-4,-20,-27,-24,-18,-12,-15,-19,-24,-31,-39,-47,-55,-59,-59,-53,-42,-25,-7,12,29,42,50,53,51,45,36,26,16,5,-1,-1,-4,-9,-7,3,7,0,-8,-7,-8,-18,-29,-29,-24,-23,-13,-16,-20,-24,-29,-35,-40,-44,-46,-45,-40,-31,-20,-6,8,20,30,37,40,40,36,31,24,16,7,0,-8,-14,-19,-19,-17,-21,-26,-28,-28,-31,-38,-39,-35,-32,-32,-14,-16,-19,-23,-27,-31,-34,-37,-37,-36,-31,-24,-16,-6,5,14,22,27,30,30,28,24,19,13,7,1,-5,-10,-15,-18,-22,-28,-33,-36,-40,-45,-48,-47,-45,-44,-41],[0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,-1,-4,-7,-8,-6,-1,5,6,0,-10,-16,-10,9,31,45,39,11,-28,-57,-52,-5,55,87,67,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,1,2,0,-4,-11,-16,-13,-2,12,17,9,-11,-32,-39,-18,33,88,105,55,-40,-117,-124,-50,59,132,127,50,0,0,0,1,1,1,1,2,2,2,1,0,0,0,2,5,6,-1,-14,-27,-30,-17,10,43,55,20,-51,-107,-88,16,136,182,121,-15,-140,-184,-132,-2,137,193,140,0,0,0,0,1,1,2,2,3,3,2,0,-1,-2,0,5,12,18,9,-28,-79,-88,-17,92,142,79,-56,-155,-148,-40,102,193,196,97,-79,-222,-245,-118,106,263,249,0,0,0,0,1,1,2,3,4,4,3,1,2,0,-13,-21,11,69,71,-24,-136,-148,-46,88,154,122,22,-90,-162,-163,-47,148,291,267,36,-242,-365,-241,64,323,353,0,0,0,0,0,1,1,2,4,8,15,13,-7,-31,-36,-3,50,72,35,-20,-57,-83,-95,-66,37,156,204,71,-167,-331,-237,90,397,441,158,-246,-463,-344,25,366,436,-1,-1,-1,-1,0,0,-1,-3,-1,12,39,37,-31,-83,-19,71,51,-51,-56,69,151,35,-201,-312,-130,214,413,243,-177,-484,-397,45,485,584,260,-237,-527,-419,-6,393,495,-1,-1,-1,0,0,0,-4,-6,1,7,15,13,-18,-10,60,68,-90,-206,-78,231,362,109,-329,-522,-249,272,560,356,-183,-575,-493,16,535,672,329,-219,-560,-469,-33,406,535,-1,-1,0,0,0,0,0,-7,-2,1,1,-13,-6,54,124,38,-178,-294,-60,326,455,113,-399,-595,-274,299,598,382,-182,-589,-513,5,537,694,357,-201,-565,-491,-51,406,555,-1,-1,-1,0,0,0,-4,-6,1,7,16,11,-25,-11,71,81,-99,-227,-71,264,376,77,-363,-515,-213,287,530,321,-181,-534,-461,10,500,647,337,-192,-545,-483,-59,396,554,-1,-1,-1,-1,0,0,-1,-3,-1,12,38,36,-32,-84,-14,78,47,-64,-55,93,170,17,-240,-324,-97,241,389,195,-184,-433,-343,41,433,539,267,-194,-499,-440,-51,374,526,0,0,0,0,1,1,2,2,4,8,14,13,-5,-28,-37,-6,52,77,37,-21,-54,-79,-108,-87,39,180,208,41,-187,-300,-181,102,350,383,153,-201,-424,-359,-26,339,468,0,0,0,0,1,1,2,3,4,5,3,1,3,2,-12,-22,11,74,76,-27,-144,-150,-43,86,147,124,30,-95,-175,-153,-12,168,262,213,17,-208,-323,-243,18,290,377,0,0,0,1,1,1,2,3,3,3,3,1,-1,-1,1,5,12,18,10,-30,-85,-94,-16,101,147,72,-65,-152,-135,-29,110,195,180,68,-95,-206,-217,-114,76,234,265,0,0,0,1,1,1,2,2,2,2,2,1,0,0,3,6,6,-1,-15,-29,-33,-19,11,46,57,16,-57,-105,-72,30,132,164,107,-18,-136,-178,-128,-6,125,185,154,0,0,0,1,1,1,1,2,2,2,1,1,1,1,2,2,1,-4,-12,-17,-14,-2,12,18,8,-12,-31,-35,-11,37,84,93,45,-38,-106,-118,-58,47,129,139,70,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,-1,-4,-8,-9,-7,-1,5,6,0,-10,-14,-7,10,30,42,35,8,-28,-53,-50,-10,48,87,80,17],[2,2,3,3,4,4,4,4,2,0,-3,-7,-11,-11,-6,3,15,25,26,18,1,-19,-36,-47,-51,-45,-27,3,38,66,73,62,47,39,26,-6,-56,-107,-132,-116,-69,2,2,3,4,4,5,6,6,5,2,-3,-11,-18,-21,-16,0,23,44,50,37,7,-26,-52,-66,-74,-81,-75,-32,45,114,135,104,56,30,31,35,2,-79,-164,-190,-147,2,2,3,4,5,7,8,9,9,6,-1,-14,-30,-41,-36,-10,33,76,94,76,25,-34,-68,-76,-95,-134,-149,-92,25,135,179,133,32,-18,49,148,150,26,-141,-240,-249,2,2,3,4,6,8,11,14,16,15,7,-13,-46,-76,-78,-39,30,109,171,172,86,-33,-119,-151,-135,-98,-89,-100,-65,48,127,74,-38,-54,106,295,320,162,-65,-249,-339,1,2,2,3,6,9,13,17,22,27,29,12,-38,-103,-145,-139,-58,110,272,305,193,-33,-252,-291,-105,101,102,-69,-168,-91,-12,-61,-125,-49,171,393,432,278,27,-229,-376,1,1,1,2,3,5,6,10,11,19,54,100,97,-19,-237,-357,-203,72,250,332,268,-15,-315,-315,20,308,236,-51,-212,-197,-148,-178,-172,-27,198,407,457,329,78,-190,-337,1,0,-1,-2,0,1,-9,-8,15,48,107,205,211,9,-276,-371,-261,-106,66,252,265,22,-253,-201,123,358,240,-31,-194,-231,-199,-199,-149,-22,163,346,395,284,64,-135,-238,0,0,-1,0,0,0,-27,-15,23,73,151,213,113,-90,-176,-165,-178,-189,-41,125,170,18,-120,-70,101,219,158,7,-125,-176,-142,-107,-82,-36,79,214,251,154,15,-74,-112,0,1,0,0,0,0,0,4,2,-3,-7,-8,-3,5,8,4,-2,-8,3,12,-2,-12,6,10,-16,-20,22,36,-6,-35,-9,29,0,-37,-23,23,38,-12,-37,-13,19,0,1,2,0,0,0,30,21,-21,-79,-163,-227,-122,94,188,175,179,185,43,-112,-163,-32,107,75,-102,-228,-145,30,126,140,126,130,85,-9,-109,-182,-199,-169,-74,51,142,0,0,1,3,0,-1,9,9,-16,-54,-114,-213,-219,-11,280,377,266,117,-59,-258,-264,-15,229,179,-95,-319,-254,0,208,251,186,168,154,39,-162,-347,-391,-280,-86,116,243,-1,-1,-1,-2,-4,-6,-8,-12,-15,-25,-60,-103,-99,17,237,359,208,-63,-238,-335,-279,16,317,300,-7,-266,-233,3,200,228,147,142,172,78,-175,-431,-482,-314,-64,171,313,-1,-2,-2,-4,-6,-10,-14,-20,-25,-31,-33,-15,37,103,145,140,62,-106,-270,-302,-195,26,256,305,111,-92,-91,55,136,84,22,60,128,82,-144,-410,-461,-273,-1,221,346,-2,-2,-3,-4,-6,-9,-12,-16,-18,-18,-10,11,45,76,79,41,-28,-106,-170,-172,-84,35,125,163,145,98,87,99,46,-75,-125,-51,51,58,-95,-295,-341,-178,77,266,334,-2,-2,-3,-4,-6,-8,-9,-11,-11,-8,0,13,29,41,37,11,-32,-74,-93,-75,-22,39,74,83,101,136,143,84,-31,-143,-183,-124,-19,20,-53,-151,-165,-49,137,266,272,-2,-3,-3,-4,-5,-6,-7,-7,-6,-3,2,10,18,21,16,0,-22,-42,-49,-35,-5,30,56,70,76,81,72,27,-49,-114,-134,-104,-53,-28,-38,-46,-13,70,161,200,163,-2,-2,-3,-4,-4,-5,-5,-5,-3,-1,3,7,10,11,7,-3,-14,-23,-25,-16,1,21,38,49,52,45,26,-5,-40,-66,-73,-62,-48,-41,-32,-3,49,107,136,118,68],[-3,-5,-7,-10,-13,-16,-19,-22,-24,-24,-22,-19,-17,-14,-11,-6,2,16,33,51,66,73,69,52,29,6,-12,-24,-35,-44,-45,-32,-12,1,0,-12,-26,-41,-58,-78,-104,-2,-4,-6,-9,-14,-18,-23,-27,-30,-30,-28,-23,-19,-18,-17,-15,-6,11,37,65,91,106,103,79,41,5,-17,-30,-50,-76,-87,-63,-15,21,33,32,24,11,-1,-21,-72,0,-2,-5,-9,-14,-20,-27,-34,-39,-40,-35,-27,-20,-19,-26,-31,-25,-2,35,77,114,148,169,148,79,-2,-61,-84,-85,-94,-112,-103,-44,33,85,102,93,92,102,73,-24,3,1,-2,-7,-13,-22,-31,-42,-52,-56,-48,-29,-11,-11,-31,-58,-67,-40,11,61,123,203,256,235,120,-54,-170,-162,-81,-28,-58,-110,-87,27,126,138,137,174,202,157,26,6,5,3,-2,-11,-22,-34,-50,-72,-92,-85,-42,15,41,5,-75,-131,-123,-64,59,186,232,229,216,111,-79,-199,-134,19,87,15,-104,-121,-3,95,101,134,200,234,193,69,10,11,10,5,-4,-14,-20,-33,-79,-153,-195,-131,26,148,135,23,-112,-208,-113,93,184,114,81,111,82,-16,-83,-9,145,170,32,-121,-144,-63,-14,6,61,134,188,181,98,15,18,22,17,0,0,11,40,-24,-163,-278,-260,-64,173,283,229,-10,-160,-86,49,29,-67,-73,-2,74,98,82,113,199,167,-9,-153,-168,-140,-132,-112,-71,6,93,136,104,18,25,28,0,0,0,47,166,87,-95,-284,-347,-211,99,353,313,129,1,-27,-59,-124,-144,-158,-83,77,187,194,150,143,92,-61,-166,-174,-180,-194,-206,-201,-125,-15,66,73,20,28,0,0,0,0,0,262,188,-16,-269,-403,-321,-40,208,293,288,185,23,-136,-165,-120,-151,-110,60,201,211,106,23,-7,-80,-128,-112,-120,-165,-235,-264,-205,-110,-31,-1,18,25,27,0,0,0,72,214,156,-24,-236,-343,-307,-194,9,260,392,302,61,-129,-133,-76,-92,-89,24,147,155,36,-82,-97,-67,-31,28,38,-52,-183,-243,-215,-171,-142,-105,15,18,22,15,0,0,19,68,28,-94,-203,-232,-206,-169,-56,183,349,302,97,-81,-97,-38,-26,-59,2,95,86,-26,-152,-162,-56,89,196,207,97,-68,-160,-170,-190,-228,-209,10,11,11,6,-3,-12,-16,-28,-69,-121,-139,-124,-106,-60,13,92,181,199,97,-28,-68,-29,5,-18,2,78,56,-65,-185,-192,-57,157,306,306,196,48,-55,-102,-173,-263,-274,7,6,4,-1,-9,-18,-28,-43,-67,-90,-97,-83,-53,-10,44,82,87,75,52,17,-19,-34,-17,19,43,76,65,-49,-165,-180,-55,143,286,291,193,88,21,-33,-131,-246,-282,3,2,-1,-5,-11,-18,-27,-38,-51,-62,-65,-56,-34,-1,35,62,65,45,26,19,4,-19,-17,31,85,98,79,16,-77,-114,-47,74,155,156,91,37,30,16,-74,-192,-240,1,-1,-3,-7,-12,-18,-25,-32,-39,-44,-44,-36,-21,0,22,38,44,39,27,14,5,4,15,42,80,101,90,58,17,-18,-19,5,13,-17,-54,-51,-2,26,-31,-122,-169,-1,-2,-5,-8,-12,-16,-21,-26,-30,-32,-30,-24,-13,0,14,25,30,29,24,17,13,16,28,45,61,71,69,55,40,27,11,-16,-57,-106,-131,-102,-41,-7,-29,-73,-97,-2,-3,-5,-8,-11,-14,-18,-21,-23,-23,-21,-16,-9,0,9,17,21,22,20,18,18,21,28,38,46,49,46,37,26,15,2,-23,-60,-96,-110,-95,-67,-52,-54,-59,-50]],"mean":[-115,-122,-124,-121,-112,-99,-83,-65,-46,-29,-13,0,12,21,28,32,35,37,37,37,36,35,33,31,29,27,25,24,22,21,19,19,18,17,16,16,15,14,13,12,11,-132,-143,-148,-145,-133,-115,-94,-70,-48,-26,-8,8,21,31,37,42,44,45,44,43,41,39,37,35,33,31,29,28,26,24,22,22,21,20,18,17,17,17,14,12,12,-152,-170,-180,-177,-161,-136,-106,-76,-47,-21,1,19,34,44,50,54,55,54,53,51,49,46,44,42,41,38,35,33,32,29,26,23,23,23,20,17,18,18,16,13,12,-174,-204,-224,-223,-198,-159,-118,-80,-44,-12,15,36,51,62,67,70,70,69,67,65,62,60,56,51,49,46,41,36,33,32,28,23,22,23,21,17,17,18,17,14,11,-197,-248,-290,-294,-249,-184,-125,-74,-29,10,42,66,82,91,94,95,94,91,87,81,76,71,63,57,51,47,43,35,31,30,27,23,21,21,20,18,16,17,17,14,10,-211,-299,-395,-422,-295,-140,-63,-22,14,48,78,100,113,119,120,117,110,104,95,84,76,67,61,53,45,43,38,31,27,25,23,20,18,17,18,16,14,15,16,13,9,-198,-331,-556,-385,0,3,-24,-26,-3,30,64,92,108,115,114,107,99,89,80,73,59,53,50,40,34,33,27,22,20,17,15,15,14,12,13,13,11,12,13,11,8,-129,-256,-454,0,0,0,-42,-61,-30,1,30,52,65,70,66,65,62,50,48,46,34,30,29,22,18,17,13,9,9,7,6,7,7,6,8,8,7,9,9,7,6,0,0,0,0,0,0,0,2,1,-1,-3,-4,-5,-4,-2,0,2,4,6,6,5,3,2,0,-1,-2,-3,-5,-5,-4,-4,-2,-1,0,1,2,2,4,4,4,3,129,257,455,0,0,0,43,63,31,-3,-35,-60,-74,-77,-69,-64,-57,-41,-38,-35,-25,-24,-26,-21,-19,-21,-19,-18,-18,-16,-13,-12,-9,-7,-6,-5,-2,-1,-1,0,1,198,331,556,385,0,-3,24,27,3,-33,-69,-98,-115,-120,-116,-105,-94,-81,-71,-64,-52,-47,-47,-39,-35,-37,-33,-30,-29,-26,-22,-20,-16,-13,-13,-10,-6,-5,-5,-3,-1,212,299,395,422,295,140,63,21,-15,-50,-81,-104,-117,-121,-120,-114,-105,-98,-88,-77,-70,-63,-59,-52,-46,-46,-44,-38,-36,-33,-28,-25,-21,-18,-17,-14,-9,-8,-8,-5,-3,197,249,290,294,249,184,124,73,28,-12,-45,-69,-83,-91,-93,-92,-90,-86,-82,-76,-71,-67,-61,-56,-52,-50,-48,-42,-38,-37,-33,-26,-24,-22,-19,-15,-12,-11,-10,-7,-4,174,204,224,223,198,159,118,79,43,11,-16,-37,-52,-61,-66,-67,-67,-65,-63,-61,-59,-58,-55,-52,-51,-49,-45,-41,-38,-37,-32,-26,-24,-24,-20,-15,-13,-13,-11,-8,-6,152,170,179,177,161,135,105,75,46,20,-2,-20,-34,-43,-49,-52,-52,-51,-50,-48,-47,-45,-44,-43,-42,-41,-39,-37,-36,-33,-29,-26,-25,-23,-19,-15,-15,-14,-11,-8,-7,132,143,148,145,133,115,93,70,47,26,7,-9,-21,-30,-37,-40,-42,-43,-42,-41,-40,-38,-37,-36,-34,-33,-32,-31,-30,-27,-25,-24,-23,-20,-17,-15,-15,-13,-10,-8,-9,115,122,124,121,112,99,82,64,46,29,13,-1,-12,-20,-27,-31,-34,-35,-36,-35,-35,-34,-33,-32,-30,-29,-28,-26,-25,-23,-21,-20,-19,-17,-15,-14,-13,-11,-10,-9,-9],"runs":{"1":[[0.157,0.847],[0.179,0.835],[0.149,0.868],[0.171,0.528],[0.194,1.027]],"2":[[0.054,0.108],[0.056,0.098],[0.054,0.103],[0.055,0.111],[0.056,0.109]],"3":[[0.052,0.084],[0.052,0.084],[0.051,0.084],[0.051,0.083],[0.052,0.084]]},"early":[[0.087,0.319],[0.087,0.473]],"tE":80};

(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { sqrt, max, min, round, hypot, atan2, tanh, PI, cos, sin } = Math, C = CODE, N = C.A.length;
  /* ---------- a wake from two numbers ---------- */
  /* The autoencoder of the section: 12 POD coefficients -> 16 -> 2 codes -> 16 -> 12, trained on every second snapshot of a wake that begins to
     shed vortices. The error is that of both velocity components on the full grid, in parts of the fluctuation at that time. */
  const layer = (W, b, x) => W.map((r, i) => NU.dot(r, x) + b[i]), encode = a => layer(C.W2, C.b2, layer(C.W1, C.b1, a.map(v => v / C.sc)).map(tanh)), decode = z => layer(C.W4, C.b4, layer(C.W3, C.b3, z).map(tanh)).map(v => v * C.sc);
  const field = a => C.mean.map((v, q) => { let s = v / 1000; for (let j = 0; j < C.r; j++) s += a[j] * C.modes[j][q] / 1e4; return s; }), Z = C.A.map(encode), B = Z.map(decode), miss = (i, b) => { let e = C.rest[i], s = C.rest[i]; C.A[i].forEach((v, j) => { e += (v - b[j]) ** 2; s += v * v; }); return sqrt(e / s); }, cut = (a, k) => a.map((v, j) => (j < k ? v : 0));
  const AE = Z.map((_, i) => miss(i, B[i])), POD = range(12, k => C.A.map((a, i) => miss(i, cut(a, k + 1)))), RING = Z.slice(150).reduce((s, z) => s + hypot(...z), 0) / (N - 150), at = v => max(0, min(N - 1, round((v.t - C.t0) / C.dt))), code = v => (v.free ? [v.x, v.y] : Z[at(v)]), near = z => { let j = 0, d = 1e9; Z.forEach((q, i) => { const e = hypot(q[0] - z[0], q[1] - z[1]); if (i % 2 === 0 && e < d) { d = e; j = i; } }); return { j, d }; };
  const pc = x => fx(100 * x, 0) + '%', polar = (r, a) => ({ free: true, x: round(100 * r * RING * cos(a * PI / 180)) / 100, y: round(100 * r * RING * sin(a * PI / 180)) / 100 });
  const BASE = { t: 85.5, k: 2, free: false, x: 1.5, y: 0 };
  Play.add({
    id: 'two-numbers', name: 'A wake from two numbers', theory: { encode, decode, field, Z, AE, POD, RING, near, miss, cut },
    params: [num('t', 'Time tU/D', 85.5, 50, 159.5, 0.5), whole(num('k', 'POD modes, to compare', 2, 1, 12, 1)), { name: 'free', label: 'Choose the codes by hand', v: false }, num('x', 'Code z₁, by hand', 1.5, -3.5, 3.5, 0.01), num('y', 'Code z₂, by hand', 0, -3.5, 3.5, 0.01)],
    play: {
      about: 'An autoencoder describes a wake by two numbers. Move them, and see which flow the decoder makes.', still: true, glide: ['t', 'x', 'y'],
      carry: v => ({ ...v, t: round(2 * v.t) / 2, k: round(v.k) }),
      runs: [{ name: 'Shedding begins', path: () => [{ set: { t: 50, free: false }, s: 0 }, { set: { t: 110 }, s: 14 }] }, { name: 'Cross the code plane', path: () => [{ set: { free: true, x: -3, y: 0 }, s: 0 }, { set: { x: 3, y: 0 }, s: 9 }] }],
      steps: [
        { name: 'How many modes?', ask: 'The two codes give this flow with an error of 8%. How many POD modes are needed for about the same?', pick: ['4', '10', 'More than 12'], right: 1, wrong: { 0: 'Four modes are better than two, but the vortices also change their shape on the way.', 2: 'With all of them the error would be smaller than 8%.' }, from: BASE, set: { ...BASE, k: 10 }, vs: true, then: 'Ten modes give 9%, two modes 27%. The vortices move and change their shape, and a sum of fixed pictures needs many terms for that.' },
        { name: 'Half a turn', ask: 'We move the code to the opposite side of the ring. What happens to the flow?', pick: ['The vortices change sign', 'The vortices get weaker', 'The flow turns around'], right: 0, wrong: { 1: 'The strength is the radius, and that stays the same.', 2: 'The stream still comes from the left. Only the place of the vortices changes.' }, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(1, 180) }, vs: true, then: 'Red and blue change places: half a period later. The angle in the code plane is the phase of the shedding. The network was never told that there is a phase.' },
        { name: 'Toward the center', ask: 'Now the radius falls to a third. And the flow?', pick: ['Same flow, another phase', 'Weaker vortices'], right: 1, wrong: { 0: 'The phase is the angle in the plane, and that stays the same.' }, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(0.33, 0) }, vs: true, then: 'The vortices are weaker, most of all close to the cylinder. The radius is the strength of the shedding, and the center is the flow before it began.' },
        { name: 'Outside the ring', ask: 'What does the decoder give at twice the radius of the ring?', pick: ['A wake with twice the strength', 'A flow that never existed'], right: 1, wrong: { 0: 'The network has learned only the codes near the ring and within it. Outside it does not know how strength goes on.' }, from: { ...BASE, ...polar(1, 0) }, set: { ...BASE, ...polar(2, 0) }, vs: true, then: 'No snapshot has such a code. The decoder still draws a picture, and it does not say that it is a guess. Always check how far a code is from the training codes.' },
        { name: 'Half a step later', ask: 'In the regular wake the error is 2% at tU/D = 110. What is it half a time unit later?', pick: ['About the same', 'Much larger'], right: 1, wrong: { 0: 'The network was trained at whole time units only. Between them nobody has shown it the flow.' }, from: { ...BASE, t: 110 }, set: { ...BASE, t: 110.5 }, vs: true, then: '9%. A period lasts about six time units, and the training snapshots are one unit apart. So the network has seen the regular wake in only six phases, again and again, and has to guess between them.' }
      ],
      lesson: [
        { say: 'Top left: the computed flow. Below it: the same flow from two codes, and from two POD modes. Red moves up, blue down.', set: BASE },
        { say: 'Top right: the plane of the two codes. Each dot is a snapshot. The flow starts near the center and spirals out to a ring.', set: { ...BASE, t: 60 } },
        { say: 'The regular wake runs around the ring, once in a period of shedding.', set: { ...BASE, t: 140 } },
        { say: 'Drag the orange point. Now you choose the codes, and the decoder draws the flow for them.', set: { ...BASE, ...polar(0.7, 60) } },
        { say: 'The error over time, for two codes and for four modes. The orange line jumps up and down, because every second snapshot was not used for training.', set: { ...BASE, k: 4 } },
        { say: 'Now move the time through the growth. Where do strong vortices appear first, near the cylinder or far behind it?', set: BASE }
      ]
    },
    make(f, v) {
      const i = at(v), z = code(v), b = decode(z), G = v.ref, h = near(z), X0 = 60, k = 60, Y = [62, 346, 630], put = y0 => (a, c) => [X0 + a * k / 4, y0 + (C.ny - 1 - c) * k / 4 * 0.95], out = h.d > 0.35;
      const pic = (g, y0, title, c) => { f.text(X0, y0 - 24, title, { at: 0, size: 26, c }); NU.paint(f, g, C.nx, C.ny, put(y0), 0.7); f.colorKey(500, y0 - 20, NU.tones('bg'), [[1, fx(-0.9 * (0.7), 2)], [5.5, '0'], [10, fx(0.9 * (0.7), 2)]], { w: 160, h: 12, size: 18 }); const body = range(33, q => [X0 + k + k / 2 * cos(q * PI / 16), y0 + 1.9 * k - 0.475 * k * sin(q * PI / 16)]); f.line(body, { c: 'bg', w: 0.1, area: true }).line(body, { c: K, w: 3 }).line([[X0, y0], [X0 + 10 * k, y0], [X0 + 10 * k, y0 + 3.8 * k], [X0, y0 + 3.8 * k], [X0, y0]], { c: GRAY, w: 2 }); };
      pic(field(C.A[i]), Y[0], `The flow at tU/D = ${fx(C.t0 + i * C.dt, 1)}`); pic(field(b), Y[1], v.free ? 'Decoded from the codes you chose' : 'Decoded from two codes', ORANGE); pic(field(cut(C.A[i], v.k)), Y[2], `The flow from ${v.k} POD mode${v.k > 1 ? 's' : ''}`, BLUE);
      const P = f.axes({ x: 830, y: 62, w: 400, h: 400, xr: [-3.5, 3.5], yr: [-3.5, 3.5], xt: [-2, 0, 2], yt: [-2, 0, 2], dx: 0, dy: 0, xl: '', yl: '', grid: true }); f.text(850, 38, 'The codes z₁ and z₂', { at: 0, size: 26 });
      f.line(Z.map(q => P(...q)), { c: GRAY, w: 1 }); Z.forEach((q, j) => { if (j % 2 === 0) { const p = P(...q); f.line([p, [p[0] + 0.1, p[1]]], { c: GRAY, w: 5 }); } });
      if (G) { const p = P(...code(G)); f.arc(p[0], p[1], 11, 0, 360, OLD); } const H = P(max(-3.5, min(3.5, z[0])), max(-3.5, min(3.5, z[1]))); f.line([P(0, 0), H], { c: ORANGE, w: 2, dash: 'dash' }).line([H, [H[0] + 0.1, H[1]]], { c: ORANGE, w: 20 });
      f.handles = [{ name: 'codes', x: H[0], y: H[1], to: (x, y) => ({ free: true, x: max(-3.5, min(3.5, round((x - 1030) / 400 * 700) / 100)), y: max(-3.5, min(3.5, round((262 - y) / 400 * 700) / 100)) }) }];
      f.text(1260, 90, 'radius', { at: 0, size: 24, c: GRAY }).text(1260, 124, fx(hypot(...z), 2), { at: 0, size: 32 }).text(1260, 176, 'angle', { at: 0, size: 24, c: GRAY }).text(1260, 210, `${fx((atan2(z[1], z[0]) * 180 / PI + 360) % 360, 0)}°`, { at: 0, size: 32 }).text(1260, 262, 'nearest training code', { at: 0, size: 24, c: GRAY }).text(1260, 296, fx(h.d, 2), { at: 0, size: 32, c: out ? RED : K }); if (out) f.text(1260, 334, 'no such flow in the data', { at: 0, size: 24, c: RED });
      const A = f.axes({ x: 830, y: 552, w: 700, h: 160, xr: [50, 160], yr: [0, 1], xt: [60, 80, 100, 120, 140, 160], yt: [0, 0.5, 1], dx: 0, dy: 1, xl: '', yl: '', grid: true }), T = L => L.map((e, j) => A(C.t0 + j * C.dt, min(1, e))); f.text(850, 526, 'Error over time tU/D:', { at: 0, size: 26 }).text(1130, 526, 'two codes', { at: 0, size: 26, c: ORANGE }).text(1270, 526, `${v.k} POD mode${v.k > 1 ? 's' : ''}`, { at: 0, size: 26, c: BLUE });
      if (G && G.k !== v.k) f.line(T(POD[G.k - 1]), OLD); f.line(T(POD[v.k - 1]), { c: BLUE, w: 3 }).line(T(AE), { c: ORANGE, w: 3 }); const t = C.t0 + i * C.dt; f.line([A(t, 0), A(t, 1)], { c: K, w: 2, dash: 'dash' });
      const facts = q => [['Error now, two codes', q.free ? 'by hand' : pc(AE[at(q)]), ORANGE], [`Error now, POD`, pc(POD[q.k - 1][at(q)]), BLUE]]; rows(f, 830, 796, facts(v), v, G && facts(G));
      f.tip = (x, y) => {
        if (x > 830 && x < 1230 && y > 62 && y < 462) { const q = [(x - 1030) / 400 * 7, (262 - y) / 400 * 7], m = near(q); return m.d < 0.25 ? { title: `Snapshot at tU/D = ${fx(C.t0 + m.j * C.dt, 0)}`, tex: tx`z_{1}=${n(Z[m.j][0], 2)}\\ z_{2}=${n(Z[m.j][1], 2)}`, say: 'A training snapshot. Its codes come from the encoder.', at: P(...Z[m.j]) } : { title: 'No snapshot here', tex: tx`r=${n(hypot(...q), 2)}`, say: `The ring has the radius ${fx(RING, 2)}. Codes away from the spiral belong to no flow of the data.`, at: [x, y] }; }
        if (x > 830 && x < 1530 && y > 542 && y < 722) { const j = max(0, min(N - 1, round((x - 830) / 700 * 110 / C.dt))); return { title: `tU/D = ${fx(C.t0 + j * C.dt, 1)}, ${j % 2 ? 'test' : 'training'}`, tex: tx`e_{codes}=${n(AE[j], 3)}\\ e_{POD}=${n(POD[v.k - 1][j], 3)}`, say: 'Error of the velocity field, divided by its distance from the mean flow.', at: A(C.t0 + j * C.dt, min(1, AE[j])) }; }
        return null;
      };
      f.save('error', 'Error over time', ['t_U_over_D', 'error_two_codes', 'error_pod'], () => AE.map((e, j) => [C.t0 + j * C.dt, e, POD[v.k - 1][j]]), 'Relative error of the velocity field');
      terms(f, 'cylinder at Re = 100, own computation. Colors: velocity across the flow. Even snapshots for training, odd ones for the test.');
      return v.free ? `Codes ${fx(z[0], 2)} and ${fx(z[1], 2)}, ${out ? 'far from all training codes' : 'close to the training codes'}.` : `Two codes: error ${pc(AE[i])}. ${v.k} POD mode${v.k > 1 ? 's' : ''}: error ${pc(POD[v.k - 1][i])}.`;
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
