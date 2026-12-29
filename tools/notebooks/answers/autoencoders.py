# solutions of the exercises: V holds the expected numbers, computed after the last cell of the notebook, in the same kernel
V = {}
late, pc = t > 120, lambda v: f"{100 * v:.1f}"
for h1 in (4, 8, 16, 32):                                       # 1: size of the hidden layers, better of two starts by the training error
    o1_ = min((fit(autoencoder(2, h1, s), train) for s in range(2)), key=lambda o: error(o, train)); V[f"one.{h1}"] = pc(error(o1_, test)); print(h1, error(o1_, train), error(o1_, test))
    if h1 == 16: base = o1_
third = np.arange(0, len(A), 3); other = np.setdiff1d(np.arange(len(A)), third); period = 2 * np.pi / omega      # 2: every third snapshot
o2 = min((fit(autoencoder(2, seed=s), third) for s in range(2)), key=lambda o: error(o, third)); V["two.p"] = f"{period:.2f}"; V["two.n"] = f"{period / data['dt'] / 3:.1f}"; V["two.t"] = f"{period / data['dt'] / 2:.1f}"
in_late = lambda i: i[late[i]]; V["two.a"], V["two.b"] = pc(error(base, in_late(test))), pc(error(o2, in_late(other))); print("third", error(o2, third), error(o2, other), V["two.a"], V["two.b"])
torch.manual_seed(5); net3 = autoencoder(2, seed=0); T3 = X[train].repeat(30, 1); N3 = T3 + 0.1 * torch.randn_like(T3); opt3 = torch.optim.LBFGS(net3.parameters(), max_iter=250, history_size=50, line_search_fn="strong_wolfe")      # 3: noise in the input


def closure3():
    opt3.zero_grad(); L = ((net3(N3) - T3)**2).sum(1).mean() + 1e-6 * sum((p**2).sum() for p in net3.parameters()); L.backward(); return L


opt3.step(closure3); Q3 = X[test].repeat(20, 1); D3 = Q3 + 0.1 * torch.randn_like(Q3)
with torch.no_grad(): V["three.in"], V["three.out"], V["three.old"] = (f"{torch.sqrt(((o - Q3)**2).sum(1).mean()):.2f}" for o in (D3, net3(D3), runs[2, best][0](D3)))
V["three.two"] = f"{0.1 * np.sqrt(2):.2f}"


class Circle(nn.Module):                                        # 4: two outputs, divided by their length: a point on the circle, given by its angle
    def __init__(self, seed):
        super().__init__(); torch.manual_seed(seed); self.e, self.d = nn.Sequential(nn.Linear(12, 16), nn.Tanh(), nn.Linear(16, 2)), nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 12))

    def forward(self, v): z = self.e(v); return self.d(z / torch.linalg.norm(z, dim=1, keepdim=True))


tr4, te4 = in_late(train), in_late(test); o4 = min((fit(Circle(s), tr4) for s in range(3)), key=lambda o: error(o, tr4)); o4b = min((fit(autoencoder(1, seed=s), tr4) for s in range(3)), key=lambda o: error(o, tr4))
V["four.a"], V["four.b"], V["four.c"] = pc(error(o4, te4)), pc(error(o4b, te4)), pc(error(pod(2), te4)); print("noise", V["three.out"], V["three.old"], "circle", V["four.a"], V["four.b"], V["four.c"])
n5 = round(period / data['dt']); smooth = np.convolve(rho, np.ones(n5) / n5, 'valid'); r5, dr5 = smooth[1:-1], (smooth[2:] - smooth[:-2]) / (2 * data['dt']); L5 = np.column_stack([r5**i for i in (1, 3, 5, 7)])      # 5: law of the radius, averaged over one period
for n in (2, 3, 4):
    c5 = np.linalg.lstsq(L5[:, :n], dr5, rcond=None)[0]; print(n, c5, np.linalg.norm(L5[:, :n] @ c5 - dr5) / np.linalg.norm(dr5)); V[f"five.{n}"] = f"{100 * np.linalg.norm(L5[:, :n] @ c5 - dr5) / np.linalg.norm(dr5):.0f}"
    if n == 2: V["five.g"], V["five.end"] = f"{c5[0]:.3f}", f"{np.sqrt(-c5[0] / c5[1]):.2f}"
