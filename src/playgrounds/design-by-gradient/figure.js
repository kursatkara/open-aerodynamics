(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, whole, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, log10, PI } = Math;
  /* ---------- design by gradient ---------- */
  /* A camber line of sine waves is changed until its loading is the wanted one (adjoint.js). J is the mean squared distance of the two loadings, halved. */
  const lin = a => (l, x) => l * (x < a ? 1 : (1 - x) / (1 - a)), GOAL = { 'constant': (l, x) => l, 'constant to 0.5, then falling': lin(0.5), 'falling from the front': lin(0.02), 'more at the rear': (l, x) => l * min(1, x / 0.6) }, WAY = ['adjoint', 'differences'], memo = {}, keys = [];
  const design = v => { const k = [v.goal, v.l, round(v.m)].join('|'); if (!memo[k]) { if (keys.length > 80) delete memo[keys.shift()]; keys.push(k); const D = ADJ.design(round(v.m), x => GOAL[v.goal](v.l, x)); memo[k] = { D, H: D.descend(10) }; } return memo[k]; }, runs = (v, i) => (v.way === 'adjoint' ? 2 + 3 * i : round(v.m) + 2 + i * (round(v.m) + 3)), state = v => { const { D, H } = design(v), i = min(round(v.s), H.length - 1), h = H[i]; return { D, H, i, h, J: h.J, runs: runs(v, i), cl: D.cl(h.g), top: max(...range(51, j => D.camber(h.p)(j / 50))) }; };
  const BASE = { goal: 'constant', l: 0.5, m: 12, s: 0, way: 'adjoint' };
  Play.add({
    id: 'design-by-gradient', name: 'Design by gradient', theory: { state, design },
    params: [{ name: 'goal', label: 'Wanted loading', v: 'constant', of: Object.keys(GOAL) }, num('l', 'Largest loading', 0.5, 0.1, 1, 0.1), whole(num('m', 'Shape functions', 12, 1, 20, 1)), whole(num('s', 'Steps', 2, 0, 10, 1)), { name: 'way', label: 'Derivatives from', v: 'adjoint', of: WAY }],
    play: {
      about: 'Choose the load that an airfoil should carry along its chord. A descent bends the camber line until it does.', still: true, glide: ['l'], carry: v => ({ ...v, s: round(v.s), m: round(v.m) }),
      runs: [{ name: 'Descend', path: () => [{ set: { s: 0 }, s: 0 }, { set: { s: 10 }, s: 7 }] }],
      steps: [
        { name: 'One step', ask: 'We start with a flat plate at zero angle of attack. The goal is a constant load. After one step, does the airfoil carry about the right lift?', pick: ['Yes, but with a wrong distribution', 'No, almost none'], right: 0, wrong: { 1: 'The first step goes along the gradient, and most of what is missing at the beginning is lift.' }, from: BASE, set: { ...BASE, s: 1 }, vs: true, then: 'The lift is already 87% of the goal after one step, but there is too much load at the front and too little further back. The next steps move it.' },
        { name: 'The bill', ask: 'Three steps with 12 shape functions. How many more flow solutions do differences need than the adjoint?', pick: ['About 5 times as many', 'About the same'], right: 0, wrong: { 1: 'That would be so with a single shape function. The cost of differences grows with their number.' }, from: { ...BASE, s: 3 }, set: { ...BASE, s: 3, way: 'differences' }, vs: true, then: 'About 5 times as many, 59 in place of 11. Differences need one flow for each function in every step. The adjoint needs one more solution, for any number of functions.' },
        { name: 'One function', ask: 'Now only one sine wave and the angle of attack. Can the descent reach the goal, if we give it more steps?', pick: ['Yes, with patience', 'No'], right: 1, wrong: { 0: 'The steps still go downhill, but these functions cannot make the shape that is needed.' }, from: { ...BASE, s: 10 }, set: { ...BASE, m: 1, s: 10 }, vs: true, then: 'No. After two steps nothing changes. The best shape that these functions can make is found, and it is not good enough.' },
        { name: 'More load', ask: 'We double the wanted load. What happens to the camber?', pick: ['It doubles', 'It grows four times'], right: 0, wrong: { 1: 'The square belongs to the drag of a wing. Here load and camber are in proportion.' }, from: { ...BASE, s: 6 }, set: { ...BASE, l: 1, s: 6 }, vs: true, then: 'It doubles. Thin airfoil theory is linear. A viscous flow would separate at some point, and this simple flow model does not know that.' }
      ],
      lesson: [
        { say: 'Top left: the camber line, drawn more than twice too high. Below it: the loading. Black is the goal, orange what we have.', set: BASE },
        { say: 'Each step uses the derivative of the distance to the goal with respect to all shape functions.', set: { ...BASE, s: 1 } },
        { say: 'On the right: this distance against the number of flow solutions. This is the real cost.', set: { ...BASE, s: 4 } },
        { say: 'Another goal: constant to the middle, then falling to zero at the trailing edge.', set: { ...BASE, goal: 'constant to 0.5, then falling', s: 6 } },
        { say: 'At the trailing edge the loading always misses a constant goal. With a smooth camber line the load falls to zero there.', set: { ...BASE, m: 20, s: 8 } }
      ]
    },
    make(f, v) {
      const q = state(v), G = v.ref, Q = G && state(G), Z = f.axes({ x: 100, y: 90, w: 820, h: 200, xr: [0, 1], yr: [0, 0.1], xt: [0, 0.5, 1], yt: [0, 0.05, 0.1], dx: 1, dy: 2, xl: '', yl: '', grid: true, base: 0 }), L = f.axes({ x: 100, y: 380, w: 820, h: 330, xr: [0, 1], yr: [-0.5, 2], xt: [0, 0.5, 1], yt: [0, 1, 2], dx: 1, dy: 0, xl: '', yl: '', grid: true, base: 0 }), cam = (s, o, say) => f.within(Z, range(81, i => [i / 80, s.D.camber(s.h.p)(i / 80)]), -0.02, 0.1, o, say), load = (s, o, say) => f.within(L, Array.from(s.D.load(s.h.g), (y, j) => [s.D.xv[j], y]), -0.5, 2, o, say);
      f.text(120, 50, 'Camber line z/c over x/c', { at: 0, size: 26 }); if (Q) cam(Q, OLD); cam(q, { c: ORANGE, w: 5 }, y => fx(y, 2));
      f.text(120, 345, 'Loading Δcₚ. Black: the goal', { at: 0, size: 26 }); f.line(range(81, i => L(i / 80, GOAL[v.goal](v.l, i / 80))), { c: K, w: 5 }); if (Q) load(Q, OLD); load(q, { c: ORANGE, w: 4 }, y => fx(y, 1));
      const top = max(60, runs(v, q.H.length - 1), Q ? runs(G, Q.H.length - 1) : 0), lg = J => max(-5, min(0, log10(max(1e-5, J)))), C = f.axes({ x: 1060, y: 90, w: 460, h: 420, xr: [0, top], yr: [-5, 0], xt: [0, round(top / 2), top], yt: [-4, -2, 0], dx: 0, dy: 0, xl: '', yl: '', grid: true, base: -5 }), hist = (s, u) => s.H.map((h, i) => C(runs(u, i), lg(h.J))); f.text(1060, 50, 'Distance J (power of 10) over flow solutions', { at: 0, size: 24 }); if (Q) f.line(hist(Q, G), OLD); f.line(hist(q, v), { c: v.way === 'adjoint' ? BLUE : RED, w: 4 }); f.dot(C(q.runs, lg(q.J)), { c: ORANGE, w: 14 });
      const line = s => [['Flow solutions', fx(s.runs, 0), v.way === 'adjoint' ? BLUE : RED], ['Distance J', fx(s.J, 5), ORANGE], ['Lift coefficient', fx(s.cl, 2), K], ['Largest camber', `${fx(100 * s.top, 1)}% c`, K]]; rows(f, 1060, 610, line(q), v, Q && line(Q));
      f.tip = (x, y) => { if (x > 100 && x < 920 && y > 370 && y < 720) { const j = max(0, min(39, round((x - 100) / 820 * 40 - 0.25))), l = q.D.load(q.h.g)[j], X = q.D.xv[j]; return { title: `Loading at x/c = ${fx(X, 2)}`, tex: tx`\Delta c_p=2N\gamma_j=${n(l, 2)}\\\Delta c_p^{\text{goal}}=${n(GOAL[v.goal](v.l, X), 2)}`, say: 'The difference, squared and averaged over the chord, is 2J.', at: L(X, max(-0.5, min(2, l))) }; } if (x > 100 && x < 920 && y > 80 && y < 300) { const X = (x - 100) / 820, z = q.D.camber(q.h.p)(X); return { title: 'Camber line', tex: tx`z=\sum_{k=1}^{${round(v.m)}}\frac{p_k}{k}\sin k\pi x=${n(z, 4)}`, say: `Angle of attack: ${fx(q.h.p[0] * 180 / PI, 2)}°.`, at: Z(X, max(-0.02, z)) }; } return null; };
      f.save('camber', 'Camber line', ['x_over_c', 'z_over_c'], () => range(81, i => [i / 80, q.D.camber(q.h.p)(i / 80)]));
      f.save('steps', 'Distance over the steps', ['step', 'flow_solutions', 'J'], () => q.H.map((h, i) => [i, runs(v, i), h.J]));
      terms(f, 'Thin airfoil, 40 vortices, incompressible flow without friction. Conjugate gradients. An adjoint counts as one flow solution.');
      return `After ${q.i} steps and ${q.runs} flow solutions the distance J is ${fx(q.J, 5)}, the lift coefficient ${fx(q.cl, 2)}.`;
    }
  });
})();
