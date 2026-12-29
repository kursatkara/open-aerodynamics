# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
use = alpha < 12.5; x, y = cl[use], counts[use]


def ls(A, y):
    c = np.linalg.lstsq(A, y, rcond=None)[0]; r = y - A @ c; s2 = r @ r / (len(y) - A.shape[1])
    return c, np.sqrt(np.diag(s2 * np.linalg.inv(A.T @ A))), np.sqrt(s2)


# 1: with and without the linear term
c3, e3, s3 = ls(np.column_stack([np.ones_like(x), x**2, x]), y); c2, e2, s2 = ls(np.column_stack([np.ones_like(x), x**2]), y)
V |= {"one.a": f"{c3[0]:.1f} \\pm {e3[0]:.1f}", "one.b": f"{c3[1]:.1f} \\pm {e3[1]:.1f}", "one.c": f"{c2[0]:.1f} \\pm {e2[0]:.1f}", "one.d": f"{c2[1]:.1f} \\pm {e2[1]:.1f}", "one.e": f"{c3[2]:.1f} \\pm {e3[2]:.1f}"}
# 2: all points
loo = np.array([fit(cl, counts, d)[2] for d in range(9)]); print("loo", loo.round(1))
V["two.d"], V["two.e"], V["two.p"] = str(loo.argmin()), f"{loo.min():.1f}", f"{loo[2]:.1f}"
res = counts - fit(cl, counts, 2)[0](cl); print("residuals", np.c_[cl, res].round(2))
# 3: errors in alpha
xa, ya = alpha[alpha < 8.2], cl[alpha < 8.2]; g3 = np.random.default_rng(2)
k3 = np.array([np.polyfit(xa + 0.3 * g3.standard_normal(xa.size), ya, 1)[0] for _ in range(5000)]); k0 = np.polyfit(xa, ya, 1)[0]
V["three.a"], V["three.b"], V["three.c"] = f"{k3.mean() / k0:.4f}", f"{1 / (1 + 0.3**2 / xa.var()):.4f}", f"{100 * k3.std() / k0:.1f}"
# 4: 60 counts too much at 6.01 degrees, Huber
bad = y.copy(); at = int(np.argmin(np.abs(alpha[use] - 6))); bad[at] += 60
A4 = np.column_stack([np.ones_like(x), x, x**2]); good = A4 @ np.linalg.lstsq(A4, y, rcond=None)[0]; w = np.ones_like(x)
for _ in range(200):
    c = np.linalg.solve(A4.T @ (w[:, None] * A4), A4.T @ (w * bad)); r = bad - A4 @ c
    scale = max(1.4826 * np.median(np.abs(r)), 1e-9); w = np.minimum(1, 1.345 * scale / np.maximum(np.abs(r), 1e-12))
V["four.a"], V["four.b"], V["four.w"] = f"{np.abs(A4 @ np.linalg.lstsq(A4, bad, rcond=None)[0] - good).max():.0f}", f"{np.abs(A4 @ c - good).max():.0f}", f"{w[at]:.2f}"
# 5: ridge in singular directions, degree 7, lambda = 1
a5, b5 = (x.max() + x.min()) / 2, np.ptp(x) / 2; A5 = np.vander((x - a5) / b5, 8, increasing=True); U5, sv, Vt5 = np.linalg.svd(A5, full_matrices=False)
one5 = Vt5.T @ (sv**2 / (sv**2 + 0.01) * (U5.T @ y) / sv); two5 = np.linalg.solve(A5.T @ A5 + 0.01 * np.eye(8), A5.T @ y); assert np.allclose(one5, two5, rtol=1e-7)
f5 = sv**2 / (sv**2 + 0.01); V["five.a"], V["five.b"] = f"{f5[0]:.4f}", f"{f5[-1]:.4f}"; V["five.c"] = f"{np.linalg.norm(two5):.0f}"; V["five.d"] = f"{np.linalg.norm(np.linalg.lstsq(A5, y, rcond=None)[0]):.0f}"
