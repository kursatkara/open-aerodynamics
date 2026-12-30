# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
from scipy.optimize import brentq
V = {}
# 1: reflexed camber line, for two values of k
cubic = lambda b, k=0.1: thin_airfoil(lambda X: k * (b - 2 * (1 + b) * X + 3 * X**2), 0.0, n_terms=2)
b1 = [brentq(lambda b: cubic(b, k)["cm"], 0.5, 1.2) for k in (0.05, 0.1)]; assert abs(b1[0] - b1[1]) < 1e-9
V["one.b"], V["one.a"], V["one.z"] = f"{b1[1]:.3f}", f"{np.rad2deg(cubic(b1[1])['alpha_L0']):.2f}", f"{cubic(0.5)['cm']:.4f}"


# 2: the control points in the middle of the panels
def at(N, place, alpha=0.1):
    edge = np.arange(N) / N; xv, xp = edge + 0.25 / N, edge + place / N
    return xv, np.linalg.solve(1 / (2 * np.pi * (xp[:, None] - xv[None, :])), np.full(N, alpha))


ratio = [2 * at(N, 0.5)[1].sum() / (2 * np.pi * 0.1) for N in (1, 10, 100)]; assert np.allclose(ratio, 0.5); V["two.r"] = f"{ratio[2]:.3f}"
# 3: share of the lift ahead of the quarter chord
share = lambda N: (lambda g: 100 * g[: N // 4].sum() / g.sum())(at(N, 0.75)[1]); exact = 100 * (np.pi / 3 + np.sin(np.pi / 3)) / np.pi
V["three.a"], V["three.b"], V["three.x"] = f"{share(40):.1f}", f"{share(400):.2f}", f"{exact:.2f}"
V["three.d"], V["three.e"] = f"{exact - share(40):.2f}", f"{exact - share(400):.2f}"


# 4: A0 from vortex k of N, relative to the true value: gamma = G N, and gamma = 2 A0 / sqrt(x)
def first(N, k):
    xv, g = at(N, 0.75); return g[k - 1] * N * np.sqrt(xv[k - 1]) / 2 / 0.1


V["four.a"], V["four.b"] = f"{first(40, 1):.3f}", f"{first(400, 1):.3f}"
V["four.c"], V["four.d"] = f"{first(400, 5):.3f}", f"{first(4000, 5):.3f}"; print({(N, k): round(first(N, k), 4) for N in (40, 400, 4000) for k in (1, 2, 3, 5, 10)})
# 5: constant load of size 0.4: camber line -(L/(4 pi)) [X ln X + (1 - X) ln(1 - X)], lift = L
L = 0.4; mean = lambda X: -L / (4 * np.pi) * (np.log(X) - np.log(1 - X)); r5 = thin_airfoil(mean, 0.0, n_terms=400)
assert abs(r5["cl"] - L) < 1e-4 and abs(r5["cm"] + L / 4) < 1e-4 and abs(r5["A"][0]) < 1e-9; tm = np.array([1.0, 1.5, 2.2]); print("load", 2 * gamma(r5["A"], tm))
V["five.l"], V["five.m"] = f"{r5['cl']:.2f}", f"{r5['cm']:.2f}"; V["five.h"] = f"{100 * L / (4 * np.pi) * np.log(2):.1f}"
V["five.s"] = f"{abs(mean(0.01)):.2f}"
