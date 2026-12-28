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
