(function () {
  const { num, range, fx, terms, rows, tx, n, sci, BLUE, RED, OLD } = Play.kit, { sig, big, mm, draw } = Play.plates, { sqrt, abs } = Math;
  const own = v => (v.fluid === 'Own values' ? { rho: v.rho, nu: v.nu * 1e-6, cp: v.cp, Pr: v.Pr } : v.fluid === 'Water at 20 °C' ? PLATE.FLUID.water : PLATE.FLUID.air);
  /* everything at the distance x from the leading edge, in SI units */
  function solve(v) {
    const g = own(v), S = PLATE.cold(g.Pr), k = g.rho * g.nu * g.cp / g.Pr, q0 = g.rho / 2 * v.V ** 2, warm = v.dT !== 0;
    const at = x => { const l = sqrt(g.nu * x / v.V), R = sqrt(v.V * x / g.nu), cf = S.cf / R, Nu = S.nu * R; return { S, x, l, R, Re: R * R, u: e => S.at(e)[0], T: e => S.at(e)[1], y9: S.d99 * l, yT: warm ? S.dT99 * l : NaN, ds: S.ds * l, th: S.th * l, cf, tau: cf * q0, Nu, St: Nu / R / R / g.Pr, q: warm ? k * v.dT / l * S.nu : 0 }; };
    const e = at(v.L); return { g, k, q0, S, at, drag: 4 * e.tau * v.L, end: e };
  }
  const ALONG = { 'Friction': { name: 'Friction τ_w', unit: 'Pa', val: z => z.tau }, 'Heat flux': { name: 'Heat from the wall q_w', unit: 'W/m²', val: z => z.q, none: 'zero: wall as warm as the stream', c: RED }, 'Thickness': { name: 'Thickness δ', unit: 'mm', val: z => z.y9 * 1000 } };
  const A = { fluid: 'Air at 20 °C', V: 10, L: 0.5, s: 0.5, dT: 20, plot: 'Friction' };
  const says = (v, Z) => { const { g } = Z; return ['Similar solution of the laminar boundary-layer equations with constant density and properties (H. Blasius 1908, E. Pohlhausen 1921).', 'No friction heating. The wall has one temperature from the leading edge on. The tip of the plate and the wake are left out.', `fluid = ${v.fluid.replace('°', 'deg ')}: rho = ${g.rho} kg/m3, nu = ${g.nu.toPrecision(6)} m2/s, cp = ${g.cp} J/(kg K), Pr = ${g.Pr}`, `Vinf = ${v.V} m/s, plate length L = ${v.L} m, Tw - Tinf = ${v.dT} K`]; };
  Play.add({
    id: 'flat-plate', name: 'Flat plate', theory: { solve },
    params: [{ name: 'fluid', label: 'Fluid', v: A.fluid, of: ['Air at 20 °C', 'Water at 20 °C', 'Own values'] }, num('V', 'Speed V_∞, m/s', 10, 0.01, 100, 0.1, [0.5, 50, 0.5]), num('L', 'Length of the plate, m', 0.5, 0.01, 10, 0.05, [0.05, 2, 0.05]), num('s', 'Station x/L', 0.5, 0.02, 1, 0.01), num('dT', 'Wall warmer than the stream by, K', 20, -50, 50, 1), { name: 'plot', label: 'Plot along the plate', v: A.plot, of: Object.keys(ALONG) },
      { ...num('nu', 'Kinematic viscosity, 10⁻⁶ m²/s', 15, 0.01, 1000, 1), hidden: true }, { ...num('Pr', 'Prandtl number', 0.71, 0.1, 100, 0.1), hidden: true }, { ...num('rho', 'Density, kg/m³', 1.2, 0.01, 20000, 0.1), hidden: true }, { ...num('cp', 'Heat capacity, J/(kg K)', 1006, 1, 20000, 10), hidden: true }],
    limits: [
      { when: (v, f) => f.out.h.Re > 5e5, say: 'Here Re_x is above 5 × 10⁵. On most plates the layer becomes turbulent near this value or before it, and only in a quiet stream over a smooth plate later. The results are those of the laminar solution.' },
      { when: (v, f) => f.out.h.Re < 1000, say: 'Here Re_x is below 1000. The boundary-layer equations need a large Re_x. So close to the leading edge a solution of the full equations differs from these values.' },
      { when: v => abs(v.dT) > (v.fluid === 'Water at 20 °C' ? 10 : 30) && v.fluid !== 'Own values', say: v => (v.fluid === 'Air at 20 °C' ? 'With this difference of temperature the density of air changes by more than 10% across the layer. Constant properties are then a rough model.' : 'The viscosity of water changes by about 2% per K. With this difference of temperature constant properties are a rough model.') }
    ],
    play: {
      about: 'Choose a stream and a plate, move the station along it, and save the exact laminar profiles to compare them with your own calculation.', fields: 'fluid', glide: ['V', 'L', 's', 'dT'],
      runs: [{ name: 'Walk along the plate', path: v => [{ set: { s: 0.02 }, s: 0.5 }, { set: { s: 1 }, s: 6 }, { set: { s: v.s }, s: 1 }] }, { name: 'Raise the speed', path: v => [{ set: { V: 2 }, s: 0.5 }, { set: { V: 40 }, s: 6 }, { set: { V: v.V }, s: 1 }] }],
      steps: [
        { name: 'Thickness', ask: 'The station moves from a quarter of the plate to its end. By how much does the thickness δ grow?', pick: ['It stays the same', 'It doubles', 'It becomes four times as large'], right: 1, from: { ...A, s: 0.25, plot: 'Thickness' }, set: { ...A, s: 1, plot: 'Thickness' }, vs: true, then: 'It doubles, from 2.13 to 4.26 mm, because δ grows like √x. In units of √(νx/V_∞) both profiles are the same curve.' },
        { name: 'Speed', ask: 'The speed doubles from 5 to 10 m/s. How much larger is the friction τ_w at the same place?', pick: ['2 times', '2.8 times', '4 times'], right: 1, from: { ...A, V: 5 }, set: { ...A, V: 10 }, vs: true, then: '2.8 times, from 0.0347 to 0.0981 Pa. The difference of speed across the layer doubles, and the layer becomes thinner by √2. The slope at the wall grows by 2 × 1.41 = 2.8.' },
        { name: 'Water', ask: 'Water in place of air, at the same speed of 0.5 m/s. Which layer of temperature is thinner than the layer of velocity?', pick: ['That in air', 'That in water', 'Both'], right: 1, from: { ...A, V: 0.5, dT: 5 }, set: { ...A, V: 0.5, dT: 5, fluid: 'Water at 20 °C' }, vs: true, then: 'That in water. Its Prandtl number is 7: momentum spreads seven times as fast as heat. In air both spread about equally fast, and the layer of temperature is a little thicker.' },
        { name: 'Heat', ask: 'The wall is 20 K warmer than the stream. Where does it lose most of its heat?', pick: ['Near the leading edge', 'Everywhere the same', 'Near the end'], right: 0, from: { ...A, plot: 'Friction' }, set: { ...A, plot: 'Heat flux' }, then: 'Near the leading edge, where the layer is thin and the temperature changes over a short distance. The heat flux falls like 1/√x, just like the friction. The first quarter of the plate gives half of the heat.' },
        { name: 'A longer plate', ask: 'The plate becomes twice as long. What happens to its drag?', pick: ['It grows by about 40%', 'It doubles', 'It becomes four times as large'], right: 0, from: { ...A, L: 0.25, s: 1 }, set: { ...A, L: 0.5, s: 1 }, vs: true, then: 'It grows by 41%, from 0.0981 to 0.139 N per meter of width. The rear half lies in air that the front half has already slowed down.' }
      ],
      lesson: [
        { say: 'Air flows along a plate at 10 m/s. The blue line is the edge of the layer, where the air has 99% of the speed of the stream. The drawing stretches the height, and the number above says how much.', set: A },
        { say: 'Walk toward the leading edge. The layer gets thin, the profile steep, and the friction large. The equations fail only in the last fraction of a millimeter.', set: { ...A, s: 0.05 } },
        { say: 'At the end of the plate the profile is wider, but it has the same shape. Every laminar plate at low speed has this profile.', set: { ...A, s: 1 } },
        { say: 'The wall is 20 K warmer than the air. The red line shows how far the heat has spread, and the right profile the temperature as a share of the 20 K.', set: { ...A, plot: 'Heat flux' } },
        { say: 'Now water at 0.5 m/s. Momentum spreads much faster than heat, so the layer of temperature is only half as thick.', set: { ...A, fluid: 'Water at 20 °C', V: 0.5, dT: 5, plot: 'Heat flux' } },
        { say: 'Use the buttons “Save the profile” and “Save along the plate” to take the numbers with you. Choose “Own values” for the properties of your calculation.', set: A }
      ]
    },
    make(f, v) {
      const Z = solve(v), G = v.ref && solve(v.ref), { S, g } = Z, x = v.s * v.L, warm = v.dT !== 0;
      const d = draw(f, v, Z.at, { along: ALONG[v.plot], span: () => [0, 1, [0, 0.25, 0.5, 0.75, 1], 2], first: 'Velocity u/V_∞', second: 'Temperature (T − T_∞)/(T_w − T_∞)', temp: (c, e) => c.T(e), old: G && G.at(v.ref.s * v.ref.L), oldAlong: G && (q => G.at(q)), wall: v.dT > 0 ? 'comp' : v.dT < 0 ? 'exp' : 'ink' }), h = d.h; f.out = { h };
      const facts = (Z, v) => { const h = Z.at(v.s * v.L); return [['Reynolds number Re_x', big(h.Re)], ['Thickness δ', mm(h.y9), BLUE], ['Displacement δ*', mm(h.ds)], ['Momentum thickness θ', mm(h.th)], ['Friction coefficient c_f', sig(h.cf * 1000) + ' × 10⁻³'], ['Friction τ_w', sig(h.tau) + ' Pa', BLUE], ['Thermal thickness δ_T', v.dT ? mm(h.yT) : 'no heat', RED], ['Nusselt number Nu_x', sig(h.Nu)], ['Heat flux q_w', sig(h.q) + ' W/m²', RED], ['Drag, both sides', sig(Z.drag) + ' N per m']]; };
      rows(f, 1120, 76, facts(Z, v), v, G && facts(G, v.ref));
      if (v.fluid === 'Own values') f.fields = ['nu', 'Pr', 'rho', 'cp'].map(name => ({ name, label: { nu: 'ν, 10⁻⁶ m²/s', Pr: 'Prandtl number', rho: 'ρ, kg/m³', cp: 'c_p, J/(kg K)' }[name].replace('_p', 'ₚ') }));
      f.tip = (px, y) => {
        const w = d.place(px, y); if (!w) return null; const r = w === 'table' ? d.row(y, 76) : -1;
        const tips = {
          velocity: () => ({ title: 'Velocity profile', tex: tx`f'''+\tfrac12ff''=0,\qquad\frac u{V_\infty}=f'(\eta)\\ \eta=y\sqrt{\frac{V_\infty}{\nu x}},\qquad f''(0)=${n(S.fw, 5)}`, say: `One curve for all plates. Here √(νx/V_∞) = ${mm(h.l)}, and 99% of the speed is reached at η = ${n(S.d99, 2)}.` }),
          temperature: () => ({ title: 'Temperature profile', tex: tx`\Theta''+\tfrac12Pr\,f\,\Theta'=0,\qquad\Theta=\frac{T-T_\infty}{T_w-T_\infty}\\ Pr=${n(g.Pr, 3)},\qquad-\Theta'(0)=${n(S.nu, 4)}`, say: 'The temperature is carried by the flow of Blasius but does not change it. For Pr = 1 the curve is the mirror image of the velocity.' }),
          thick: () => ({ title: 'Thickness of the layer', tex: tx`\delta=${n(S.d99, 2)}\sqrt{\frac{\nu x}{V_\infty}}=\frac{${n(S.d99, 2)}\,x}{\sqrt{Re_x}}=${sci(h.y9)}\ \text{m}`, say: 'The height with 99% of the speed. It is a matter of definition; displacement and momentum thickness are not.' }),
          re: () => ({ title: 'Local Reynolds number', tex: tx`Re_x=\frac{V_\infty x}{\nu}=\frac{${n(v.V, 2)}\times${n(x, 3)}}{${sci(g.nu)}}=${sci(h.Re)}`, say: 'All results depend on the place only through this number.' }),
          ds: () => ({ title: 'Displacement thickness', tex: tx`\delta^*=\int_0^\infty\left(1-\frac u{V_\infty}\right)\mathrm dy=${n(S.ds, 4)}\frac{x}{\sqrt{Re_x}}`, say: 'The stream outside is pushed away from the plate by this distance.' }),
          th: () => ({ title: 'Momentum thickness', tex: tx`\theta=\int_0^\infty\frac u{V_\infty}\left(1-\frac u{V_\infty}\right)\mathrm dy=${n(S.th, 4)}\frac{x}{\sqrt{Re_x}}`, say: 'It counts the friction from the leading edge to this place.' }),
          tau: () => ({ title: 'Friction', tex: tx`c_f=\frac{2f''(0)}{\sqrt{Re_x}}=\frac{${n(S.cf, 4)}}{${n(h.R, 0)}}\\ \tau_w=c_f\,\tfrac12\rho V_\infty^2=${sci(h.tau)}\ \text{Pa}`, say: 'The friction falls like 1/√x. The formula has no limit at the leading edge, where the equations do not hold.' }),
          heat: () => ({ title: 'Heat flux', tex: tx`Nu_x=\frac{q_w\,x}{k\,(T_w-T_\infty)}=${n(S.nu, 4)}\sqrt{Re_x}=${n(h.Nu, 1)}\\ q_w=${n(h.q, 1)}\ \text{W/m}^2,\qquad k=${n(Z.k, 4)}\ \text{W/(m K)}`, say: `The factor is close to 0.332 Pr^1/3 = ${fx(0.332 * g.Pr ** (1 / 3), 4)}. A negative value is heat that flows into the wall.` }),
          drag: () => ({ title: 'Drag of both sides', tex: tx`D'=2\cdot\frac{${n(2 * S.cf, 3)}}{\sqrt{Re_L}}\cdot\tfrac12\rho V_\infty^2L=${sci(Z.drag)}\ \text{N/m}`, say: 'The mean friction is twice the friction at the end. The trailing edge adds a little more, see the section.' })
        };
        return (w === 'plate' ? tips.thick : w === 'along' ? { 'Friction': tips.tau, 'Heat flux': tips.heat, 'Thickness': tips.thick }[v.plot] : w === 'table' ? [tips.re, tips.thick, tips.ds, tips.th, tips.tau, tips.tau, tips.temperature, tips.heat, tips.heat, tips.drag][Math.max(0, Math.min(9, r))] : tips[w])();
      };
      // the tables to save
      const head = says(v, Z), top = Math.max(8, 1.6 * S.dT99);
      f.data = [
        { name: 'profile', label: 'Save the profile at x (CSV)', file: `flat-plate-profile-Rex-${h.Re.toExponential(2).replace('+', '')}`, about: [...head, `station x = ${+x.toPrecision(7)} m, Re_x = ${h.Re.toPrecision(7)}`, `c_f = ${h.cf.toPrecision(6)}, tau_w = ${h.tau.toPrecision(6)} Pa, Nu_x = ${h.Nu.toPrecision(6)}, q_w = ${h.q.toPrecision(6)} W/m2`, `delta_99 = ${h.y9.toPrecision(6)} m, delta* = ${h.ds.toPrecision(6)} m, theta = ${h.th.toPrecision(6)} m, thermal thickness = ${(S.dT99 * h.l).toPrecision(6)} m`, 'eta = y sqrt(Vinf/(nu x)), f = stream function over sqrt(nu Vinf x), dudeta and dThetadeta = derivatives with respect to eta, v = velocity away from the wall, Theta = (T - Tinf)/(Tw - Tinf)'],
          cols: ['eta', 'y_m', 'y_over_delta99', 'u_over_Vinf', 'v_over_Vinf', 'Theta', 'f', 'dudeta', 'dThetadeta', 'u_m_s', 'v_m_s', 'T_minus_Tinf_K'], rows: () => range(161, i => { const k = Math.min(S.eta.length - 1, Math.round(top * i / 160 / S.eta[1])), e = S.eta[k], u = S.u[k], T = S.T[k], a = S.v[k] / h.R; return [e, e * h.l, e / S.d99, u, a, T, S.f[k], S.w[k], S.dT[k], u * v.V, a * v.V, T * v.dT]; }) },
        { name: 'plate', label: 'Save along the plate (CSV)', file: `flat-plate-along-x-ReL-${Z.end.Re.toExponential(2).replace('+', '')}`, about: [...head, `Re_L = ${Z.end.Re.toPrecision(7)}, drag of both sides per meter of width = ${Z.drag.toPrecision(6)} N/m`, 'Thicknesses in m. St = q_w/(rho Vinf cp (Tw - Tinf))'],
          cols: ['x_m', 'Re_x', 'delta99_m', 'delta_star_m', 'theta_m', 'delta_thermal_m', 'c_f', 'tau_w_Pa', 'Nu_x', 'St', 'q_w_W_m2'], rows: () => range(100, i => { const q = Z.at(v.L * (i + 1) / 100); return [q.x, q.Re, q.y9, q.ds, q.th, S.dT99 * q.l, q.cf, q.tau, q.Nu, q.St, q.q]; }) }
      ];
      terms(f, 'laminar layer with constant density and viscosity, constant speed outside, wall at one temperature. No friction heating, no transition.');
      return `At x = ${sig(x)} m the layer is ${mm(h.y9)} thick and the friction is ${sig(h.tau)} Pa. ${warm ? `Heat flows ${v.dT > 0 ? 'from the wall into the stream' : 'from the stream into the wall'}, ${sig(abs(h.q))} W/m² at this place.` : 'Wall and stream have the same temperature.'}`;
    }
  });
})();
