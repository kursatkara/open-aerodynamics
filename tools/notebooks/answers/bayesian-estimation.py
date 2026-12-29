# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
g0 = np.random.default_rng(7)
for n in (10, 20, 40):                                          # 1: a prior of 5 +- 1 percent
    lp = lambda v: log_post(v, t[:n], y[:n]) - 0.5 * ((v[2] - 0.05) / 0.01)**2
    w1, _ = metropolis(lp, best, C, 3000, g0); c1, r1 = metropolis(lp, w1[-1], 2.4**2 / 3 * np.cov(w1[500:].T), 20000, g0); print(n, r1)
    V[f"one.{n}"] = f"{100 * c1[:, 2].mean():.1f} \\pm {100 * c1[:, 2].std():.1f}"
for key, f in (("a", 0.1), ("b", 1), ("c", 10)):                # 2: steps ten times smaller and larger
    c2, r2 = metropolis(lambda v: log_post(v, t, y), best, f**2 * 2.4**2 / 3 * C, 40000, g0); V["two." + key] = f"{100 * r2:.1f}" if r2 < 0.1 else f"{100 * r2:.0f}"; V["two.t" + key] = f"{float(f'{correlation_time(c2[:, 2]):.1g}'):.0f}"; print(r2, correlation_time(c2[:, 2]))


def lp3(v):                                                     # 3: the noise unknown too
    return -np.inf if v[3] <= 0 or v[0] <= 0 or abs(v[2]) >= 1 else -0.5 * np.sum((y - swing(v[:3], t))**2) / v[3]**2 - len(t) * np.log(v[3])


C3 = np.zeros((4, 4)); C3[:3, :3] = C; C3[3, 3] = 0.06**2; c3, r3 = metropolis(lp3, [*best, 0.5], 2.4**2 / 4 * C3, 30000, g0); print(r3); V["three"] = f"{c3[:, 3].mean():.2f} \\pm {c3[:, 3].std():.2f}"; V["three.z"] = f"{100 * c3[:, 2].std():.2f}"; V["three.z0"] = f"{100 * np.sqrt(C[2, 2]):.2f}"
hit = 0                                               # 4: errors with a memory, the same size
for k in range(400):
    e = g0.standard_normal(t.size + 4); e = sum(e[i:i + t.size] for i in range(5)) / np.sqrt(5); v, Ck, _ = normal_approximation(swing(TRUE, t) + SIGMA * e); hit += abs(v[2] - TRUE[2]) < 1.96 * np.sqrt(Ck[2, 2])
V["four.z"] = f"{100 * hit / 400:.0f}"
f5 = least_squares(lambda v: (capsule(v, T) - Y) / SIGMA, [9, 2, 0.0, 0.001], x_scale=[1, 0.01, 0.01, 0.001]); C5 = np.linalg.inv(f5.jac.T @ f5.jac)      # 5


def quick(v, T):                                                # the capsule model with fixed Runge-Kutta steps, many times faster than solve_ivp
    A_, f_, z0, z2 = v; w_ = 2 * np.pi * f_; h_ = DT / 4; th, om = A_, 0.0; out = [th]; F = lambda a, b: (b, -2 * w_ * (z0 + z2 * a * a) * b - w_ * w_ * a)
    for i in range(4 * (len(T) - 1)):
        k1 = F(th, om); k2 = F(th + h_/2*k1[0], om + h_/2*k1[1]); k3 = F(th + h_/2*k2[0], om + h_/2*k2[1]); k4 = F(th + h_*k3[0], om + h_*k3[1]); th += h_/6 * (k1[0] + 2*k2[0] + 2*k3[0] + k4[0]); om += h_/6 * (k1[1] + 2*k2[1] + 2*k3[1] + k4[1])
        if i % 4 == 3: out.append(th)
    return np.array(out)


print("quick model, largest difference", np.abs(quick(odd, T) - capsule(odd, T)).max())
c5, r5 = metropolis(lambda v: -0.5 * np.sum(((Y - quick(v, T)) / SIGMA)**2), f5.x, 2.4**2 / 4 * C5, 8000, g0); final = 2 * np.sqrt(np.maximum(-c5[500:, 2] / c5[500:, 3], 0)); print(r5, final.min(), correlation_time(final)); V["five"] = f"{final.mean():.1f} \\pm {final.std():.1f}"
