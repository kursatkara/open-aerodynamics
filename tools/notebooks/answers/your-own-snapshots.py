# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
C1 = cylinder(); Xc = C1["q"].reshape(len(C1["q"]), -1).astype(float); Wc = np.repeat(areas(C1["xy"], triangles(C1["xy"])), 2); mc = Xc[:84].mean(0)
pc, lc, ac = pod(Xc[:84] - mc, Wc); V["one.e"] = f"{100 * captured(pc, Xc[85:] - mc, Wc)[1]:.0f}"
wc = np.log(np.linalg.eigvals(rule(ac, 6)).astype(complex)) / 0.5; V["one.f"] = f"{np.sort(np.abs(wc.imag))[0] / 2 / np.pi:.3f}"
later = X[test]
def share_of_later(Z, r=60): mz = Z.mean(0); return 100 * captured(pod(Z - mz, W)[0], later - mz, W)[r - 1]
V["two.a"], V["two.b"], V["two.c"] = (f"{share_of_later(Z):.0f}" for Z in (X[train][::4], X[train][:len(train[::4])], X[train]))
yy = S["xy"][::42, 1]; G = X[train].reshape(len(train), 42, 42, 3)
from scipy.interpolate import interp1d
mirror = interp1d(yy, G, axis=1, fill_value="extrapolate")(-yy) * [1, -1, 1]
V["three.a"] = f"{share_of_later(np.vstack([X[train], mirror.reshape(len(train), -1)])):.0f}"
N0 = np.random.default_rng(5).standard_normal(X.shape); pn = pod(N0[train], W)[0]
V["four.a"], V["four.b"] = (f"{100 * captured(pn, N0[k], W)[199]:.0f}" for k in (train, test))
b = (Xt * W) @ phi[:, :20]; full = np.sum(Xt * W * Xt, 1); a20 = a[:, :20]
A1 = rule(a, 20); A2 = np.linalg.lstsq(np.hstack([a20[1:-1], a20[:-2]]), a20[2:], rcond=None)[0].T
def after(step5):
    z1, z0 = b[1:-5], b[:-6]
    for _ in range(5): z1, z0 = step5(z1, z0), z1
    t5 = b[6:]; return 100 * np.sqrt(np.mean(full[6:] - 2 * np.sum(t5 * z1, 1) + np.sum(z1**2, 1)) / np.mean(full[6:]))
e1, e2 = after(lambda p, o: p @ A1.T), after(lambda p, o: np.hstack([p, o]) @ A2.T)
V["five.a"], V["five.b"] = f"{e1:.0f}", f"{e2:.0f}"
V["five.say"] = "The memory helps." if e2 < e1 - 3 else "The memory hardly matters." if e2 < e1 + 3 else "The memory makes it worse: twice as many coefficients to find from the same record."
