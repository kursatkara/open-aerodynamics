# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
g1 = lambda v: f"{100 * v:.0f}"
# 1: one of the four chosen sensors away, four modes; then five sensors
for key, p in (("a", 4), ("b", 5)):
    full = choose(p); drop = [error(full[:i] + full[i + 1:], 4, 0.05) for i in range(p)]; k1 = int(np.argmax(drop)); print(full, np.round(drop, 3))
    V[f"one.{key}"], V[f"one.{key}w"], V[f"one.{key}x"] = g1(error(full, 4, 0.05)), g1(drop[k1]), f"{x[full[k1][0]]:.1f},\\ {y[full[k1][1]]:.1f}"
# 2: modes weighted with their variances, sensors of section 1
P1 = [(24, 20), (32, 12), (40, 20), (48, 12)]; both = []
for r in range(1, 13):
    M2 = Phi[index(P1), :r]; K2 = (var[:r, None] * M2.T) @ np.linalg.inv(M2 @ (var[:r, None] * M2.T) + 0.05**2 * np.eye(4)); both.append([error(P1, r, 0.05), error(P1, r, 0.05, K2)])
both = np.array(both); print(both.round(3)); V["two.best"], V["two.r"], V["two.worst"] = g1(both[:, 0].min()), str(both[:, 0].argmin() + 1), g1(both[:, 0].max()); V["two.w"] = g1(both[-1, 1])
# 3: the hole grows from the left edge of section 4 upstream and over the whole height
clean3, g3 = fluctuation(3.0)[0], np.random.default_rng(3); rows3 = []
for x1 in range(60, 82):
    hole3 = (cols > 28) & (cols < x1); known3 = np.repeat(~hole3.ravel(), 2)
    smin = np.linalg.svd(Phi[known3, :6], compute_uv=False)[-1]; e3 = []
    for _ in range(20):
        f3 = clean3 + 0.1 * g3.standard_normal(clean3.shape); a3 = np.linalg.lstsq(Phi[known3, :6], f3.ravel()[known3], rcond=None)[0]
        e3.append(np.linalg.norm(((Phi[:, :6] @ a3).reshape(clean3.shape) - clean3)[hole3]) / np.linalg.norm(clean3[hole3]))
    rows3.append([100 * hole3.mean(), smin, 100 * np.mean(e3)])
rows3 = np.array(rows3); print(rows3.round(3))
for key, i in (("a", 0), ("b", 12), ("c", -1)): V[f"three.{key}h"], V[f"three.{key}s"], V[f"three.{key}e"] = f"{rows3[i, 0]:.0f}", f"{rows3[i, 1]:.2f}", f"{rows3[i, 2]:.1f}"
# 4: a filter whose rule turns 3% too fast
wrong = Phi.T @ fluctuation(1.03 * tk).reshape(len(tk), -1).T; Aw = wrong[:, 1:] @ np.linalg.pinv(wrong[:, :-1])


def run(A_, q, seed):
    z4 = (M @ coef)[0] + sigma * np.random.default_rng(seed).standard_normal(len(tk)); a_, P_ = np.zeros(12), np.diag(var); e, nu = [], []
    for k, z in enumerate(z4):
        if k: a_, P_ = A_ @ a_, A_ @ P_ @ A_.T + q**2 * np.diag(var)
        S = M[0] @ P_ @ M[0] + sigma**2; K = P_ @ M[0] / S; nu.append((z - M[0] @ a_) / np.sqrt(S)); a_ = a_ + K * (z - M[0] @ a_); P_ = P_ - np.outer(K, M[0] @ P_); e.append(np.sum((a_ - coef[:, k])**2) / rms**2)
    nu = np.array(nu[40:]); return np.mean(e[40:]), nu.std(), np.corrcoef(nu[1:], nu[:-1])[0, 1]


qs = np.array([0.01, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5]); T4 = np.array([np.mean([run(Aw, q, s) for s in range(20)], axis=0) for q in qs]); T4[:, 0] = np.sqrt(T4[:, 0]); print(np.c_[qs, T4].round(3)); b4 = int(T4[:, 0].argmin())
V |= {"four.q": f"{qs[b4]:g}", "four.e": g1(T4[b4, 0]), "four.e0": g1(T4[0, 0]), "four.s0": f"{T4[0, 1]:.1f}", "four.c0": f"{T4[0, 2]:.1f}", "four.s": f"{T4[b4, 1]:.1f}", "four.c": f"{T4[b4, 2]:.1f}", "four.right": g1(np.sqrt(np.mean([run(A, 0.01, s)[0] for s in range(20)])))}


def train5(noise5, seed):                                       # 5: the network, trained with and without noise
    torch.manual_seed(seed); g5 = np.random.default_rng(seed); X5 = fluctuation(g5.uniform(0, 1 / St, 3000)).reshape(3000, -1)
    y5, a5 = torch.tensor(X5[:, idx] + noise5 * g5.standard_normal((3000, 2))), torch.tensor(X5 @ Phi)
    n5 = nn.Sequential(nn.Linear(2, 32), nn.Tanh(), nn.Linear(32, 32), nn.Tanh(), nn.Linear(32, 12)); o5 = torch.optim.Adam(n5.parameters(), lr=5e-3); c5 = torch.optim.lr_scheduler.CosineAnnealingLR(o5, 2000)
    for _ in range(2000):
        o5.zero_grad(); ((((n5(3 * y5) * w - a5)**2).sum(1).mean()) / rms**2).backward(); o5.step(); c5.step()
    X6 = fluctuation(g5.uniform(0, 1 / St, 2000)).reshape(2000, -1); a6 = X6 @ Phi; clean5, dirty5 = X6[:, idx], X6[:, idx] + 0.1 * g5.standard_normal((2000, 2))
    with torch.no_grad(): return [np.sqrt(np.mean(np.sum(((n5(3 * torch.tensor(Y)) * w).numpy() - a6)**2, 1))) / rms for Y in (clean5, dirty5)]


R5 = {n: np.array([train5(n, s) for s in range(3)]) for n in (0.0, 0.1)}; print(R5)
V["five.a"], V["five.b"], V["five.c"], V["five.d"] = f"{100 * R5[0.0][:, 0].mean():.1f}", g1(R5[0.0][:, 1].mean()), g1(R5[0.1][:, 0].mean()), g1(R5[0.1][:, 1].mean())
