# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
X1 = fluctuation(0.5 * np.arange(25)).reshape(25, -1).T
l1, w1, _ = dmd(X1[:, :-1], X1[:, 1:], 5, 0.5); print(np.abs(w1.imag) / 2 / np.pi, w1.real)
lone = int(np.argmin(np.abs(l1.imag))); V["one.l"] = f"{l1[lone].real:.2f}"; V["one.St"] = ", ".join(f"{v:.3f}" for v in np.unique((np.abs(np.delete(w1, lone).imag) / 2 / np.pi).round(3)))
X2 = X1 + mean.reshape(-1, 1); l2 = dmd(X2[:, :-1], X2[:, 1:], 7, 0.5)[0]; near1 = l2[np.argmin(abs(l2 - 1))]; print(l2); assert abs(near1 - 1) < 1e-3
g2 = np.random.default_rng(1); k2 = np.arange(7); Z = sum(np.outer(g2.standard_normal(10), 0.8**k2 * f(w * k2)) for w in (0.7, 1.5, 2.3) for f in (np.cos, np.sin))
raw = dmd(Z[:, :-1], Z[:, 1:], 6, 1)[0]; Z = Z - Z.mean(1, keepdims=True); l3 = dmd(Z[:, :-1], Z[:, 1:], 6, 1)[0]; print("raw", abs(raw), "mean out", l3, abs(l3)); assert np.allclose(l3**7, 1, atol=1e-5)
V["two.raw"] = f"{np.abs(raw).max():.2f}"
t3 = np.random.default_rng(2).uniform(0, 100, 24); P1, P2 = (fluctuation(t3 + s).reshape(24, -1).T for s in (0, 0.5))
w3 = dmd(P1, P2, 6, 0.5)[1]; V["three.St"] = ", ".join(f"{v:.3f}" for v in np.unique((np.abs(w3.imag) / 2 / np.pi).round(3)))
from scipy.integrate import solve_ivp
g4 = np.random.default_rng(3); a, b = [], []
for _ in range(200):
    s = solve_ivp(lambda t, z: [-0.5 * z[0], -2 * (z[1] - z[0]**2)], (0, 5), g4.uniform(-1, 1, 2), t_eval=0.1 * np.arange(51), rtol=1e-10, atol=1e-12).y; a.append(s[:, :-1]); b.append(s[:, 1:])
a, b = np.hstack(a), np.hstack(b); lift = lambda z: np.vstack([z, z[:1]**2])
for key, f, n in (("a", lambda z: z, 2), ("b", lift, 3)): V["four." + key] = ", ".join(f"{v:.2f}" for v in np.sort(dmd(f(a), f(b), n, 0.1)[1].real)[::-1])
# 5: three free pairs (growth rate, frequency), six POD coefficients of the noisy field
tt5 = 0.5 * np.arange(41); clean5 = fluctuation(tt5).reshape(41, -1); g5 = np.random.default_rng(4); out5 = []
for _ in range(10):
    N5 = clean5 + noise * g5.standard_normal(clean5.shape); Us, ss, _ = np.linalg.svd(N5, full_matrices=False); D = torch.tensor(Us[:, :6] * ss[:6]); T5 = torch.tensor(tt5)
    p = torch.tensor([[0, 0.16], [0, 0.33], [0, 0.49]], dtype=torch.float64, requires_grad=True); opt = torch.optim.LBFGS([p], lr=1, max_iter=60, line_search_fn="strong_wolfe")
    def loss():
        opt.zero_grad(); B = torch.cat([torch.exp(g * T5)[:, None] * torch.stack([torch.cos(2 * np.pi * f * T5), torch.sin(2 * np.pi * f * T5)], 1) for g, f in p], 1)
        L = ((D - B @ torch.linalg.solve(B.T @ B, B.T @ D))**2).mean(); L.backward(); return L
    opt.step(loss); out5.append(p.detach().numpy())
out5 = np.array(out5); print(out5.mean(0), out5.std(0)); V["five.St"] = ", ".join(f"{v:.3f}" for v in out5[:, :, 1].mean(0)); V["five.g"] = f"{np.abs(out5[:, :, 0]).max():.3f}"; V["true"] = ", ".join(f"{St * i:.3f}" for i in (1, 2, 3))
