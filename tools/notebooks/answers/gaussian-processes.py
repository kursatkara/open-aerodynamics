# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
from scipy.optimize import minimize
SE, MA = lambda r, l: np.exp(-r**2 / 2 / l**2), lambda r, l: (1 + np.sqrt(3) * r / l) * np.exp(-np.sqrt(3) * r / l)
dist = lambda a, b: np.abs(np.subtract.outer(a, b)).astype(float)


def best_fit(corr, X, Y):                                       # 1: likelihood on a fine grid
    d = Y - Y.mean(); top = (-1e9,)
    for l_ in np.geomspace(1.5, 15, 120):
        for s_ in np.geomspace(10, 200, 120):
            K = s_**2 * corr(dist(X, X), l_) + np.eye(len(X)); v = -0.5 * d @ np.linalg.solve(K, d) - 0.5 * np.linalg.slogdet(K)[1] - 0.5 * len(X) * np.log(2 * np.pi)
            if v > top[0]: top = v, l_, s_
    v, l_, s_ = top; K = s_**2 * corr(dist(X, X), l_) + np.eye(len(X)); k = s_**2 * corr(dist(X, t), l_)
    return v, l_, s_, np.sqrt(s_**2 - np.sum(k * np.linalg.solve(K, k), 0)).mean()


for key, c in (("a", SE), ("b", MA)): v, l_, s_, wid = best_fit(c, X, Y); V |= {f"one.{key}v": f"{v:.2f}", f"one.{key}w": f"{wid:.0f}"}; print(v, l_, s_, wid)
# 2: leave one out, l, s and the mean kept
m0 = Y5.mean(); K = kernel(X5, X5, l1, s1) + np.eye(5); Ki = np.linalg.inv(K); short = Ki @ (Y5 - m0) / np.diag(Ki); loop = []
for i in range(5): j = np.arange(5) != i; loop.append(Y5[i] - gp(X5[j], Y5[j], X5[i:i + 1], l1, s1, m0=m0)[0][0])
assert np.allclose(short, loop, atol=1e-6); V["two"] = ", ".join(f"{e:.0f}" for e in loop); V["two.s"] = ", ".join(f"{e:.0f}" for e in 1 / np.sqrt(np.diag(Ki)))


def search(start):                                              # 3
    r = list(start)
    while len(r) < 19:
        v = [y_of[a] for a in r]; l_, s_, _ = fit(r, v); rest = np.array([a for a in alpha if a not in r])
        G = expected_gain(*gp(np.array(r, float), np.array(v), rest.astype(float), l_, s_), max(v))
        if G.max() < 0.1: break
        r.append(int(rest[G.argmax()]))
    return r


r3 = search([-6, 12]); print(r3); V["three.n"] = str(len(r3)); V["three.ok"] = "finds" if max(r3, key=y_of.get) == 4 else "misses"
fails = []
for a in range(-6, 13, 2):
    for b in range(a + 2, 13, 2):
        r = search([a, b])
        if max(r, key=y_of.get) != 4: fails.append((a, b, len(r), max(r, key=y_of.get)))
print("fails", fails); V["three.f"], V["three.all"] = str(len(fails)), str(45)
# 4: the cheap curve in the search
Xf = np.array(X, float); lb, sb = max(((a, b) for a in np.geomspace(1.5, 15, 30) for b in np.geomspace(2, 40, 30)), key=lambda q: gp_two(Xf, Y, t[:1], *q)[2])
rest = np.array([a for a in alpha if a not in X]); mm, ss, _ = gp_two(Xf, Y, rest.astype(float), lb, sb); G = expected_gain(mm, ss, Y.max()); print(lb, sb, G.round(1)); V["four"] = str(rest[G.argmax()]); V["four.y"] = f"{y_of[rest[G.argmax()]]:.1f}"
# 5: every third point of the cheap source, both levels as Gaussian processes
xc5, yc5 = alpha_c[::3].astype(float), cheap[::3]; xe5 = X5.astype(float); nc = len(xc5); data5 = np.r_[yc5, Y5]


def joint(p, xt=None):
    lc, sc, ld, sd_ = np.exp(p[:4]); rho_ = p[4]; kc = lambda a, b: kernel(a, b, lc, sc); kd = lambda a, b: kernel(a, b, ld, sd_)
    K = np.block([[kc(xc5, xc5), rho_ * kc(xc5, xe5)], [rho_ * kc(xe5, xc5), rho_**2 * kc(xe5, xe5) + kd(xe5, xe5)]]) + np.eye(nc + 5)
    mc_ = yc5.mean(); d = data5 - np.r_[np.full(nc, mc_), np.full(5, rho_ * mc_)]
    if xt is None: return 0.5 * d @ np.linalg.solve(K, d) + 0.5 * np.linalg.slogdet(K)[1]
    k = np.vstack([rho_ * kc(xc5, xt), rho_**2 * kc(xe5, xt) + kd(xe5, xt)]); W_ = np.linalg.solve(K, k)
    return rho_ * mc_ + W_.T @ d, np.sqrt(np.maximum(rho_**2 * sc**2 + sd_**2 - np.sum(k * W_, 0), 0))


box = [(np.log(1.5), np.log(15)), (np.log(10), np.log(200)), (np.log(1.5), np.log(15)), (np.log(2), np.log(40)), (0.3, 2)]
p5 = min((minimize(joint, [np.log(a), np.log(70), np.log(b), np.log(8), 1.0], bounds=box, method="L-BFGS-B") for a in (2, 5) for b in (2, 6)), key=lambda q: q.fun).x
print(np.exp(p5[:4]), p5[4]); err5 = lambda m_: f"{np.sqrt(np.mean((m_ - dear)[~np.isin(alpha, X5)]**2)):.1f}"
V |= {"five.one": err5(gp(X5, Y5, alpha, l1, s1)[0]), "five.full": err5(gp_two(X5, Y5, alpha, l2, s2)[0]), "five.gaps": err5(joint(p5, alpha.astype(float))[0])}
