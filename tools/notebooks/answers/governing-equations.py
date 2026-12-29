# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
words = lambda C, names=NAMES: ["$\\dot " + "xy"[j] + "=" + "".join(f"{c:+.2f}\\," + (n if n != "1" else "") for c, n in zip(C[:, j], names) if c).replace("+", "", 1 if [c for c in C[:, j] if c][:1] > [0] else 0) + "$" if C[:, j].any() else "$\\dot " + "xy"[j] + "=0$" for j in (0, 1)]
scaled = lambda A_: np.linalg.cond(A_ / np.linalg.norm(A_, axis=0))
solve = lambda f, u0: solve_ivp(f, (0, t[-1]), u0, t_eval=t, rtol=1e-10, atol=1e-10).y.T
g0 = np.random.default_rng(11); loop0 = solve(capsule, [0.65, 0])                                       # 1: on the closed loop
u1 = loop0 + 0.01 * g0.standard_normal(loop0.shape); v1, d1 = with_window(u1, 5); C1 = sparse(library(v1), d1, 0.05); print(C1.round(3)); V["one.x"], V["one.y"] = words(C1); V["one.k"], V["one.k0"] = f"{scaled(library(u1)):.0f}", f"{scaled(library(data)):.0f}"
right = [sum(np.array_equal(sparse(library(v), dv, 0.05) != 0, TRUE != 0) for v, dv in (with_window(loop0 + 0.01 * g0.standard_normal(loop0.shape), 5) for _ in range(50)))]; V["one.n"] = str(right[0])


def angle_only(u, k):                                           # 2: y and its derivative from the angle
    f = lambda n: savgol_filter(u, 2*k + 1, 3, deriv=n, delta=h)[k:-k]; return np.column_stack([f(0), f(1)]), f(2)[:, None]


rate2 = {}
for noise2 in (0.001, 0.002, 0.005, 0.01, 0.02, 0.05):
    ok = np.zeros((2, 3))
    for _ in range(40):
        u = clean + noise2 * g0.standard_normal(clean.shape)
        for i, k in enumerate((5, 10, 15)):
            v, dv = angle_only(u[:, 0], k); ok[0, i] += np.array_equal(sparse(library(v), dv, 0.05)[:, 0] != 0, TRUE[:, 1] != 0); v, dv = with_window(u, k); ok[1, i] += np.array_equal(sparse(library(v), dv, 0.05)[:, 1] != 0, TRUE[:, 1] != 0)
    rate2[noise2] = ok.max(1) / 40; print(noise2, ok / 40)
V["two.a"], V["two.b"] = (f"{100 * max(n for n in rate2 if rate2[n][i] >= 0.8):g}" for i in (0, 1))
second, third = solve(capsule, [0.05, 0]), solve(capsule, [3, 0]); err = {k: [] for k in "abcd"}                                        # 3: two starts, noise 5%
for _ in range(40):
    A1, A1b, B1, D1 = (with_window(c + 0.05 * g0.standard_normal(c.shape), 5) for c in (clean, clean, second, third))
    for key, sets in (("a", [A1]), ("b", [A1, A1b]), ("c", [A1, B1]), ("d", [A1, D1])): err[key].append(np.linalg.norm(sparse(np.vstack([library(s[0]) for s in sets]), np.vstack([s[1] for s in sets]), 0.05) - TRUE))
for key in err: V["three." + key] = f"{np.median(err[key]):.2f}"
NAMES4 = NAMES + ["\\sin x", "\\sin 2x"]; lib4 = lambda u: np.column_stack([library(u), np.sin(u[:, 0]), np.sin(2 * u[:, 0])]); pend = lambda s, z: [z[1], -0.5 * np.sin(2 * z[0]) - 0.05 * z[1]]      # 4
P4 = solve(pend, [1.2, 0]); sines = [2, 10, 11]; count = np.zeros(2); big = []
for i in range(50):
    v, dv = with_window(P4 + 0.01 * g0.standard_normal(P4.shape), 5); D4 = sparse(lib4(v), dv, 0.04)[:, 1]; big.append(np.abs(D4).max()); count[0] += set(np.flatnonzero(D4)) == {2, 11}
    E4 = sparse(lib4(v)[:, sines], dv, 0.04)[:, 1]; count[1] += set(np.flatnonzero(E4)) == {0, 2}
    if i == 0: print(D4.round(2), E4.round(3))
V["four.a"], V["four.b"], V["four.big"] = str(int(count[0])), str(int(count[1])), f"{float(f'{np.median(big):.1g}'):.0f}"; V["four.k"] = f"{scaled(lib4(v)):.0e}".replace("e+0", "\\times10^").replace("1\\times", ""); print(scaled(lib4(v)), scaled(lib4(v)[:, sines]))
early = A2 < 0.2**2; V["five.n"] = str(early.sum()); V["five.all"] = f"{A[-1]:.3f}"                       # 5: early growth only
for n in (2, 3):
    c = np.linalg.lstsq(np.vander(A2[early], n, increasing=True), growth[early], rcond=None)[0]; roots = np.roots(c[::-1]); roots = roots[(abs(roots.imag) < 1e-9) & (roots.real > 0)].real; print(n, c, np.sqrt(roots))
    if n == 2: V["five.2"] = f"{np.sqrt(roots.min()):.2f}"
    else: assert not len(roots)
