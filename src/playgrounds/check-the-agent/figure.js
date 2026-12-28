(function () {
  const { K, BLUE, ORANGE, RED, GRAY, range, fx, num, terms, rows, OLD, tx, n } = Play.kit, { max, min, round, abs, sqrt } = Math;
  /* ---------- check the agent ---------- */
  /* Each agent computes the drag of a flat plate with the boundary layer equations (agent.js). Six of seven made one mistake. */
  const ORDER = { A: 'grid', B: 'unit', C: 'none', D: 'box', E: 'length', F: 'side', G: 'physics' }, CHECK = ['none', 'twice the cells', 'twice the height', 'Reynolds number', 'formula on paper'], memo = {}, load = id => memo[id] || (memo[id] = AG.review(AG.SLIPS.find(s => s.id === id)));
  const NAME = { none: 'no mistake', unit: 'the viscosity is ten times too large', side: 'only one side of the plate', length: 'the plate is 0.1 m long, not 1 m', grid: 'only 5 cells in height', box: 'the top boundary is too near', physics: 'laminar model, but the flow is turbulent' };
  const state = v => { const id = ORDER[v.agent.slice(-1)], c = load(id), set = { ...c.set }, t = { ...AG.TASK, ...c.task }; const again = v.check === CHECK[1] ? AG.plate({ ...set, ny: 2 * c.r.ny }) : v.check === CHECK[2] ? AG.plate({ ...set, H: 2 * c.r.H, ny: 2 * c.r.ny }) : null; return { id, c, t, again }; }, BASE = { agent: 'agent A', check: 'none', show: 'hidden' };
  Play.add({
    id: 'check-the-agent', name: 'Check the agent', theory: { state, ORDER },
    params: [{ name: 'agent', label: 'Whose result?', v: 'agent A', of: Object.keys(ORDER).map(k => 'agent ' + k) }, { name: 'check', label: 'Check', v: 'none', of: CHECK }, { name: 'show', label: 'The mistake', v: 'hidden', of: ['hidden', 'shown'] }],
    play: {
      about: 'Seven agents were asked for the drag of a flat plate. All report success. Check them before you sign.', still: true, carry: v => v,
      runs: [{ name: 'Show all checks', path: () => CHECK.map((c, i) => ({ set: { check: c }, s: i ? 1.5 : 0 })) }],
      steps: [
        { name: 'A smooth curve', ask: 'Agent A shows a converged solution. We compute again with twice the cells. Will the drag stay?', pick: ['It stays within 5%', 'It changes by much more'], right: 1, wrong: { 0: 'A small residual means that the equations on this grid are solved. It does not say that the grid is fine enough.' }, from: BASE, set: { ...BASE, check: 'twice the cells' }, vs: true, then: 'It rises by 29%. Five cells cannot hold a boundary layer. The residual did not say so.' },
        { name: 'Units', ask: 'Agent B has a fine grid and a large box. The formula on paper gives 0.069 N/m. What does the agent report?', pick: ['About the same', 'Three times as much'], right: 1, wrong: { 0: 'A fine grid gives the right solution of the problem that was set up. Here the problem itself is a different one.' }, from: { ...BASE, agent: 'agent B' }, set: { ...BASE, agent: 'agent B', check: 'formula on paper' }, vs: true, then: 'Three times as much. Its Reynolds number is 33 000 in place of 333 000: the viscosity is ten times too large. No finer grid would show this.' },
        { name: 'The hard one', ask: 'Agent G was asked for 30 m/s. The formula for laminar flow agrees with it within 2%. Would you sign?', pick: ['Yes', 'No'], right: 1, wrong: { 0: 'Two results that agree are a good sign only if they do not share the same assumption.' }, from: { ...BASE, agent: 'agent G', check: 'formula on paper' }, set: { ...BASE, agent: 'agent G', check: 'Reynolds number' }, vs: true, then: 'No. The Reynolds number is 2 million, and the layer is normally turbulent. The formula and the agent share the same wrong assumption. With a turbulent layer the real drag is three to four times higher.' }
      ],
      lesson: [
        { say: 'Left: the velocity over the height at the end of the plate, as the agent reports it.', set: BASE },
        { say: 'Choose a check on the left side of the page. Dashed: the computation with the finer grid or the larger box.', set: { ...BASE, check: 'twice the cells' } },
        { say: 'The bars compare the drag of the agent with the result of the check.', set: { ...BASE, agent: 'agent D', check: 'twice the height' } },
        { say: 'Some checks need no computer: read the Reynolds number.', set: { ...BASE, agent: 'agent E', check: 'Reynolds number' } },
        { say: 'One agent made no mistake. Find it, then show the solution.', set: { ...BASE, agent: 'agent C', check: 'formula on paper' } }
      ]
    },
    make(f, v) {
      const q = state(v), r = q.c.r, U = r.U, top = max(0.006, min(0.02, r.H)), A = f.axes({ x: 110, y: 90, w: 640, h: 600, xr: [0, 1.05], yr: [0, top * 1000], xt: [0, 0.5, 1], yt: range(5, i => top * 1000 * i / 4), dx: 1, dy: top < 0.01 ? 1 : 0, xl: '', yl: '', grid: true, base: 0 }), prof = p => p.y.map((y, j) => [y, p.u[j]]).filter(z => z[0] <= top + 1e-9).map(z => A(z[1] / p.U, z[0] * 1000));
      f.text(130, 45, 'Height in mm over velocity u/U, at the end of the plate', { at: 0, size: 26 }); f.line(prof(r), { c: ORANGE, w: 5 }); if (r.ny < 20) prof(r).forEach(p => f.dot(p, { c: ORANGE, w: 10 })); if (q.again) f.line(prof(q.again), { c: BLUE, w: 4, dash: '10 8' });
      const other = q.again ? q.again.D : v.check === CHECK[4] ? q.c.hand : null, big = max(r.D, other || 0, q.c.hand) * 1.15, bar = (y, D, c, t) => { f.text(860, y - 20, t, { at: 0, size: 26 }); f.line([[860, y], [860 + 560 * D / big, y], [860 + 560 * D / big, y + 44], [860, y + 44]], { c, w: 0.1, area: true }); f.text(876 + 560 * D / big, y + 32, fx(D, 3), { at: 0, size: 26, c }); };
      f.text(860, 45, `Request: plate of 1 m in air at ${fx(q.t.U, 0)} m/s, both sides`, { at: 0, size: 26 }); bar(120, r.D, ORANGE, 'Drag from the agent, N/m'); if (other !== null) bar(230, other, BLUE, v.check === CHECK[4] ? 'Laminar formula, with the values of the request' : 'The same run again, with ' + v.check);
      const d = other !== null ? abs(other / r.D - 1) : null, alarm = d !== null ? d > 0.05 : v.check === CHECK[3] ? q.c.found.reynolds : false, th = x => String(round(x / 1000)) + ' 000', L = [['Messages from the solver', 'none', K], ['Residual', 'converged', K]]; if (v.check === CHECK[3]) { L.push(['Reynolds number of the agent', th(r.Re), alarm ? RED : BLUE], ['of the request', th(q.t.U * q.t.L / q.t.nu), K]); } if (d !== null) L.push(['Difference', `${fx(100 * d, 0)}%`, alarm ? RED : BLUE]); rows(f, 860, 350, L, v, null);
      f.text(860, 590, v.check === 'none' ? 'No check yet.' : alarm ? 'This check gives an alarm.' : 'This check finds nothing.', { at: 0, size: 30, c: v.check === 'none' ? GRAY : alarm ? RED : BLUE }); if (v.show === 'shown') { f.text(860, 645, `Solution: ${NAME[q.id]}.`, { at: 0, size: 28, c: K }); f.text(860, 690, `Drag over the true drag: ${fx(q.c.ratio, 2)}`, { at: 0, size: 28, c: K }); }
      f.tip = (x, y) => { if (x > 110 && x < 750 && y > 80 && y < 700) { const h = (690 - y) / 600 * top, j = max(0, min(r.y.length - 1, round(h / r.H * r.ny))); return { title: `Height ${fx(r.y[j] * 1000, 1)} mm`, tex: tx`u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}=\nu\frac{\partial^2u}{\partial y^2}\\u=${n(r.u[j], 2)}\text{ m/s}`, say: `The grid of the agent has ${r.ny} cells over ${fx(r.H * 1000, 0)} mm.`, at: A(r.u[j] / U, min(top, r.y[j]) * 1000) }; } if (x > 850 && y > 80 && y < 280) return { title: 'Laminar formula', tex: tx`D'=2\cdot\frac{1.328}{\sqrt{Re}}\cdot\frac12\rho U^2L=${n(q.c.hand, 3)}\text{ N/m}`, say: 'With the values of the request.', at: [900, 140] }; return null; };
      terms(f, 'Laminar boundary layer equations, solved step by step along the plate. Truth for agent G: turbulent plate with 0.074/Re^0.2.');
      return `The agent reports a drag of ${fx(r.D, 3)} N/m. ${v.check === 'none' ? 'No check yet.' : alarm ? 'The check gives an alarm.' : 'The check finds nothing.'}`;
    }
  });
})();
