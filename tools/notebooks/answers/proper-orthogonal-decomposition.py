# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
F1 = X.reshape(33, 81, 2, M)
odd = {}
for c, name in enumerate("uv"):                                 # 1: each component alone
    Q = F1[:, :, c].reshape(-1, M); U1, s1, _ = np.linalg.svd(Q, full_matrices=False)
    m1 = U1[:, :6].T.reshape(6, 33, 81); sym = [float(np.sum(m * m[::-1])) for m in m1]; print(name, np.round(sym, 3), (100 * s1[:6]**2 / np.sum(s1**2)).round(1))
    odd[name] = sym; V["one." + name] = f"{100 * np.sum(s1[:2]**2) / np.sum(s1**2):.0f}"
assert max(odd["u"][:2]) < -0.99 and min(odd["u"][2:4]) > 0.99 and min(odd["v"][:2]) > 0.99 and max(odd["v"][2:4]) < -0.99
g2 = np.random.default_rng(6)
for M2 in (10, 40, 160):                                        # 2: noise as strong as the fluctuation
    X2 = fluctuation(np.arange(M2) * 2 / St / M2).reshape(M2, -1).T; rms2 = np.sqrt(np.mean(X2**2)); agree = []
    for _ in range(5):
        U2 = np.linalg.svd(X2 + rms2 * g2.standard_normal(X2.shape), full_matrices=False)[0][:, :2]
        agree.append(np.linalg.svd(U2.T @ U[:, :2], compute_uv=False)[-1])
    V[f"two.{M2}"] = f"{np.mean(agree):.2f}"
X3 = fluctuation(np.arange(40) / 39 / 4 / St).reshape(40, -1).T; own = X3 - X3.mean(1, keepdims=True)      # 3: a quarter of a period
for key, Z in (("a", X3), ("b", own)):
    U3, s3, _ = np.linalg.svd(Z, full_matrices=False)
    if key == "a": V["three.a"] = f"{100 * s3[0]**2 / np.sum(s3**2):.0f}"
    V[f"three.{key}all"] = f"{100 * np.linalg.norm(U3[:, :2].T @ X)**2 / np.linalg.norm(X)**2:.0f}"; print("three", key, (100 * s3[:3]**2 / np.sum(s3**2)).round(1))


def model(nu_, r, extra):                                       # 4: error of the model with an eddy viscosity
    full = lambda u: -u * d(u) + nu_ * d(u, 2)
    if nu_ not in runs4: runs4[nu_] = rk4(full, 1 + 0.5 * np.sin(xb), dt, 2000, 20).T
    Y = runs4[nu_]; m = Y.mean(1); p = np.linalg.svd(Y - m[:, None], full_matrices=False)[0][:, :r]; dp, ddp = d(p), d(p, 2)
    C = p.T @ full(m); L = p.T @ (-m[:, None] * dp - d(m)[:, None] * p + (nu_ + extra) * ddp); Q = -np.einsum("ni,nj,nk->ijk", p, p, dp)
    A_ = rk4(lambda a: C + L @ a + np.einsum("ijk,j,k->i", Q, a, a), p.T @ (Y[:, 0] - m), dt, 2000, 20).T
    return np.linalg.norm(Y - m[:, None] - p @ A_) / np.linalg.norm(Y - m[:, None])


runs4, tries = {}, np.arange(0, 0.0401, 0.001)
for nu_, key in ((0.01, "a"), (0.005, "b")):
    e4 = np.array([model(nu_, 4, q) for q in tries]); V[f"four.{key}0"], V[f"four.{key}1"], V[f"four.{key}nu"] = f"{100 * e4[0]:.1f}", f"{100 * e4.min():.1f}", f"{tries[e4.argmin()]:.3f}"; print(e4.round(4))
for Nf5 in (32, 64, 128, 512):                                  # 5: length of the blocks, at f = 6/64
    fr, la, mo, nb = spectral_pod(q, Nf5); m5 = int(round(f1 * Nf5)); wave = np.exp(-2j * np.pi * xs) / np.sqrt(Lx)
    print(Nf5, nb, la[m5, :2], abs(np.vdot(wave, mo[m5][:, 0])))
    if Nf5 != 64: V[f"five.{Nf5}"] = f"{float(f'{la[m5, 0]:.2g}'):.0f} | {la[m5, 1]:.1f} | {abs(np.vdot(wave, mo[m5][:, 0])):.3f} | {nb}"
