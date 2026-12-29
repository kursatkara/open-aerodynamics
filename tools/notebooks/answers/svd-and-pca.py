# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
# 1: NACA 0012, symmetric angles, no mean subtracted
mid0, V0, *_ = panel_speeds(naca4(0, 0.4, 0.12)); al0 = np.deg2rad(np.arange(-8, 9))
C0 = 1 - (V0 @ np.array([np.cos(al0), np.sin(al0)]))**2; U0, s0, _ = np.linalg.svd(C0, full_matrices=False)
even = [float(U0[:, j] @ U0[::-1, j]) for j in range(3)]; print("symmetry", np.round(even, 6), "share", 100 * s0[:3]**2 / np.sum(s0**2))
assert np.allclose(np.abs(even), 1)
V["one.same"] = " and ".join(str(j + 1) for j in range(3) if even[j] > 0); V["one.opp"] = " and ".join(str(j + 1) for j in range(3) if even[j] < 0)
V["one.share"] = f"{100 * s0[[j for j in range(3) if even[j] < 0][0]]**2 / np.sum(s0**2):.0f}"
# 2: modes from -4 to 4 degrees, tested on 5 to 12
low, high = Cp[:, :9], Cp[:, 9:]; Ul = np.linalg.svd(low, full_matrices=False)[0]
err = [np.linalg.norm(high - Ul[:, :r] @ (Ul[:, :r].T @ high)) / np.linalg.norm(high) for r in (2, 3)]; print(err); assert err[1] < 1e-8
V["two.a"] = f"{100 * err[0]:.0f}"
# 3: the reference pressure wrong by 0.1 in the run at 4 degrees
Cb = Cp.copy(); Cb[:, 8] += 0.1; s3 = np.linalg.svd(Cb, compute_uv=False); print(s3[:6]); V["three.a"] = f"{s3[3]:.2f}"; assert s3[4] < 1e-9
# 4: noise averaged over five neighbors, scaled to the same standard deviation
g4 = np.random.default_rng(4); top, topw = [], []
for _ in range(300):
    N = g4.standard_normal((104, 17)); F = sum(N[i:i + 100] for i in range(5)) / np.sqrt(5)
    top.append(np.linalg.norm(F, 2)); topw.append(np.linalg.norm(N[:100], 2))
V["four.a"], V["four.b"], V["four.c"] = f"{10 + np.sqrt(17):.1f}", f"{np.mean(topw):.1f}", f"{np.mean(top):.1f}"
# 5: a sharp front, 1000 points, 500 positions
xx = (np.arange(1000) + 0.5) / 1000; F5 = (xx[:, None] > 0.2 + 0.6 * (np.arange(500) + 0.5) / 500).astype(float); F5 -= F5.mean(1, keepdims=True)
s5 = np.linalg.svd(F5, compute_uv=False); j5 = np.arange(1, 31); V["five.q"] = f"{-np.polyfit(np.log(j5[2:]), np.log(s5[2:30]), 1)[0]:.2f}"
