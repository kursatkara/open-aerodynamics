# Cells of notebooks/subgrid-models.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Subgrid models in Python: filter a direct simulation, test three models, run an LES

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/subgrid-models.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/what-the-grid-sees.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A spectral code for isotropic turbulence in 60 lines
2. A direct simulation with $96^3$ points
3. Filters, the subgrid stress, and the transfer of energy
4. Test 1: correlation of two models with the exact stress
5. The dynamic procedure
6. Test 2: LES with $32^3$ points
7. Exercises

The whole notebook runs on a CPU in a few minutes. The figures of the notes come from the same method with $192^3$ points.
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import scipy.fft as sf
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, RED, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#b3261e", "#2e6f4e"
""")

md(r"""
## 1. A spectral code

**Intuition first.** In a periodic box every field is a sum of waves. A derivative is a multiplication with $i\kappa_j$, and the pressure only removes the part of the acceleration that points along $\boldsymbol\kappa$ (it would change the volume of a fluid element).

$$\frac{\partial\hat u_i}{\partial t}=\left(\delta_{ij}-\frac{\kappa_i\kappa_j}{\kappa^2}\right)\left(\widehat{\mathbf u\times\boldsymbol\omega}-i\kappa_l\hat\tau_{jl}\right)_j-\nu\kappa^2\hat u_i$$

Viscosity is integrated exactly, the rest by Heun's method. Waves above $0.94\,N/2$ are removed.
""")

code(r'''
class Box:
    """Turbulence in a periodic box with the side 2 pi."""

    def __init__(self, N, nu):
        self.N, self.nu = N, nu
        k = np.fft.fftfreq(N, 1 / N).astype("f4")
        kz = np.arange(N // 2 + 1, dtype="f4")
        self.K = np.meshgrid(k, k, kz, indexing="ij")
        self.K2 = sum(q**2 for q in self.K)
        self.K2i = 1 / np.where(self.K2 == 0, 1, self.K2)
        self.keep = self.K2 < (0.94 * N / 2) ** 2
        self.weight = np.where(kz == 0, 1, 2) * np.ones_like(self.K2)      # half of the waves are not stored
        self.h = 2 * np.pi / N

    def to_waves(self, a):
        return sf.rfftn(a, workers=-1)

    def to_space(self, a):
        return sf.irfftn(a, s=(self.N,) * 3, workers=-1)

    def project(self, f):
        d = sum(k * a for k, a in zip(self.K, f)) * self.K2i
        return [a - k * d for k, a in zip(self.K, f)]

    def start(self, k0=3.0, seed=1):
        """A random field with u' = 1 and its energy near the wavenumber k0."""
        g = np.random.default_rng(seed)
        f = self.project([self.to_waves(g.standard_normal((self.N,) * 3, dtype="f4")) for _ in range(3)])
        shape = np.sqrt(self.K2) / k0 * np.exp(-self.K2 / k0**2) * self.keep
        f = [a * shape for a in f]
        rms = np.sqrt(sum(np.mean(self.to_space(a) ** 2) for a in f) / 3)
        return [a / rms for a in f]

    def strain(self, f):
        G = [[self.to_space(1j * self.K[j] * f[i]) for j in range(3)] for i in range(3)]
        S = {(i, j): 0.5 * (G[i][j] + G[j][i]) for i in range(3) for j in range(i, 3)}
        size = np.sqrt(2 * sum((1 if i == j else 2) * s**2 for (i, j), s in S.items()))
        return S, size, G

    def rate(self, f, Cs):
        K, f_ = self.K, f
        u = [self.to_space(a) for a in f]
        w = [self.to_space(1j * (K[(i + 1) % 3] * f_[(i + 2) % 3] - K[(i + 2) % 3] * f_[(i + 1) % 3])) for i in range(3)]
        n = [self.to_waves(u[(i + 1) % 3] * w[(i + 2) % 3] - u[(i + 2) % 3] * w[(i + 1) % 3]) for i in range(3)]
        if Cs:                                             # Smagorinsky model with the filter width h
            S, size, _ = self.strain(f)
            nu_s = (Cs * self.h) ** 2 * size
            t = {q: self.to_waves(2 * nu_s * s) for q, s in S.items()}
            n = [n[i] + 1j * sum(K[j] * t[min(i, j), max(i, j)] for j in range(3)) for i in range(3)]
        return self.project([a * self.keep for a in n]), max(np.abs(a).max() for a in u)

    def run(self, f, T, Cs=0.0):
        t = 0.0
        while t < T - 1e-9:
            n, top = self.rate(f, Cs)
            dt = min(0.55 * self.h / top, T - t)
            E = np.exp(-self.nu * self.K2 * dt)
            g = [(a + dt * b) * E for a, b in zip(f, n)]
            m, _ = self.rate(g, Cs)
            f = [(a + 0.5 * dt * b) * E + 0.5 * dt * c for a, b, c in zip(f, n, m)]
            t += dt
        return f

    def spectrum(self, f):
        e = 0.5 * sum(np.abs(a) ** 2 for a in f) * self.weight / self.N**6
        shell = np.rint(np.sqrt(self.K2)).astype(int)
        return np.bincount(shell.ravel(), e.ravel())[: self.N // 2]
''')

md(r"""
## 2. A direct simulation

The grid must resolve the smallest eddies: $\kappa_{\max}\eta$ should be about 1.5 or more.
""")

code(r'''
nu = 0.007
dns = Box(96, nu)
f0 = dns.run(dns.start(), 1.6)
E = dns.spectrum(f0)
k = np.arange(E.size)
energy, eps = E.sum(), (2 * nu * k**2 * E).sum()
eta = (nu**3 / eps) ** 0.25
print(f"energy {energy:.3f}, dissipation {eps:.3f}")
print(f"Re_lambda = {np.sqrt(20 / 3) * energy / np.sqrt(nu * eps):.0f}, k_max eta = {0.94 * 48 * eta:.2f}")
fig, ax = plt.subplots()
ax.loglog(k[1:], E[1:], "o-", color=ORANGE)
ax.set(xlabel=r"$\kappa$", ylabel="$E$")
plt.show()
''')

md(r"""
## 3. The subgrid stress

We filter with a Gaussian, $\hat G=e^{-\kappa^2\Delta^2/24}$, and compute the exact stress and transfer

$$\tau_{ij}=\overline{u_iu_j}-\overline u_i\,\overline u_j,\qquad\Pi=-\tau_{ij}\overline S_{ij}.$$
""")

code(r'''
def subgrid(box, f, D):
    """Exact subgrid stress without its trace, strain, |S| and gradient of the field filtered with the width D."""
    G = np.exp(-box.K2 * D**2 / 24)
    smooth = lambda a: box.to_space(box.to_waves(a) * G)
    u = [box.to_space(a) for a in f]
    fb = [a * G for a in f]
    ub = [box.to_space(a) for a in fb]
    S, size, g = box.strain(fb)
    tau = {(i, j): smooth(u[i] * u[j]) - ub[i] * ub[j] for (i, j) in S}
    trace = sum(tau[i, i] for i in range(3)) / 3
    tau = {(i, j): t - trace * (i == j) for (i, j), t in tau.items()}
    return tau, S, size, g, ub, 1.5 * trace.mean()


double = lambda a, b: sum((1 if i == j else 2) * a[i, j] * b[i, j] for (i, j) in a)      # a_ij b_ij

D = 8 * dns.h
tau, S, size, g, ub, k_r = subgrid(dns, f0, D)
Pi = -double(tau, S)
print(f"filter width {D / eta:.0f} eta, {100 * k_r / energy:.0f}% of the energy is below it")
print(f"mean transfer {Pi.mean():.3f}, dissipation {eps:.3f}, points with backscatter {100 * (Pi < 0).mean():.0f}%")
fig, ax = plt.subplots(1, 3, figsize=(12, 4))
u_raw = dns.to_space(f0[0])
for a, q, name, top in zip(ax, (u_raw, ub[0], Pi), ("$u$", r"$\overline{u}$", r"$\Pi$"), (2.5, 2.5, 3 * eps)):
    a.imshow(q[:, :, 0].T, origin="lower", cmap="RdBu_r", vmin=-top, vmax=top)
    a.set_title(name)
    a.axis("off")
plt.show()
''')

md(r"""
## 4. Test 1: compare with the exact stress

* Smagorinsky: $\tau_{ij}=-2(C_s\Delta)^2|\overline S|\overline S_{ij}$. The correlation does not depend on $C_s$. We find $C_s$ from the mean transfer.
* Gradient model: $\tau_{ij}=\dfrac{\Delta^2}{12}\dfrac{\partial\overline u_i}{\partial x_k}\dfrac{\partial\overline u_j}{\partial x_k}$.
""")

code(r'''
def correlation(a, b):
    return np.mean([np.corrcoef(a[q].ravel(), b[q].ravel())[0, 1] for q in a])


print(" width/eta   Smagorinsky   gradient   Cs from the transfer")
for m in (4, 6, 8, 12):
    D = m * dns.h
    tau, S, size, g, ub, _ = subgrid(dns, f0, D)
    smag = {q: -2 * D**2 * size * s for q, s in S.items()}
    grad = {(i, j): D**2 / 12 * sum(g[i][l] * g[j][l] for l in range(3)) for (i, j) in S}
    tr = sum(grad[i, i] for i in range(3)) / 3
    grad = {(i, j): t - tr * (i == j) for (i, j), t in grad.items()}
    Cs = np.sqrt(double(tau, S).mean() / double(smag, S).mean())
    print(f"{D / eta:9.0f} {correlation(tau, smag):12.2f} {correlation(tau, grad):11.2f} {Cs:14.3f}")
''')

md(r"""
The gradient model wins this test by far. Still nobody runs it alone: it does not take out enough energy and becomes unstable. **A high correlation is not the same as a good model.**

## 5. The dynamic procedure

A test filter of twice the width gives the stress between both filters, which is known on the LES grid. For Gaussian filters $\alpha^2=1+4=5$.
""")

code(r'''
def dynamic(box, f, D):
    G, G2 = np.exp(-box.K2 * D**2 / 24), np.exp(-box.K2 * (2 * D) ** 2 / 24)
    fb = [a * G for a in f]
    fh = [a * G2 for a in fb]
    test = lambda a: box.to_space(box.to_waves(a) * G2)
    ub, uh = [box.to_space(a) for a in fb], [box.to_space(a) for a in fh]
    S, s, _ = box.strain(fb)
    Sh, sh, _ = box.strain(fh)
    L = {(i, j): test(ub[i] * ub[j]) - uh[i] * uh[j] for (i, j) in S}
    tr = sum(L[i, i] for i in range(3)) / 3
    L = {(i, j): t - tr * (i == j) for (i, j), t in L.items()}
    M = {q: 2 * D**2 * (test(s * S[q]) - 5 * sh * Sh[q]) for q in S}
    return double(L, M), double(M, M)


for m in (4, 6, 8):
    LM, MM = dynamic(dns, f0, m * dns.h)
    print(f"width {m * dns.h / eta:4.0f} eta: Cs = {np.sqrt(LM.mean() / MM.mean()):.3f};"
          f"  negative at {100 * (LM < 0).mean():.0f}% of the points without the mean")
''')

md(r"""
## 6. Test 2: run an LES

We cut the direct simulation down to $32^3$ points, run it on with and without a model, and compare with the direct simulation at the same later time.
""")

code(r'''
def cut(f, box, M):
    """The waves that fit on M^3 points."""
    h = M // 2
    idx = np.r_[0:h, -h + 1:0]
    out = []
    for a in f:
        b = np.zeros((M, M, h + 1), dtype=a.dtype)
        b[np.ix_(idx, idx, np.arange(h))] = a[np.ix_(idx, idx, np.arange(h))]
        out.append(b * (M / box.N) ** 3)
    return out


T = 1.5
later = dns.run(f0, T)
les = Box(32, nu)
first = [a * les.keep for a in cut(f0, dns, 32)]
E_ref = les.spectrum([a * les.keep for a in cut(later, dns, 32)])
q = np.arange(1, 16)
fig, ax = plt.subplots()
ax.loglog(q, E_ref[1:], "ko", mfc="none", label="direct simulation, cut to $32^3$")
for Cs, col in ((0.0, BLUE), (0.10, GREEN), (0.17, ORANGE)):
    E_les = les.spectrum(les.run(first, T, Cs))
    ax.loglog(q, E_les[1:], color=col, lw=2.5, label="no model" if Cs == 0 else f"$C_s$ = {Cs:.2f}")
    print(f"Cs = {Cs:.2f}: energy {100 * E_les.sum() / E_ref.sum():.0f}% of the reference")
ax.set(xlabel=r"$\kappa$", ylabel="$E$")
ax.legend()
plt.show()
''')

md(r"""
At this low Reynolds number the viscosity does most of the work, so the best constant is below Lilly's 0.17. Look at the spectra, not only at the total energy: without a model the small waves hold too much. Lower $\nu$ and use more points in the direct simulation, and the best constant moves toward 0.17.

## 7. Exercises

**1. Another filter.** Replace the Gaussian by the sharp cut-off $\kappa<\pi/\Delta$. How does the share of points with backscatter change?

**2. A mixed model.** Add the gradient model to the Smagorinsky model with $C_s=0.1$. What is the correlation now?

**3. The gradient model alone.** Put it into `rate` and run section 6 again. Watch the energy at the largest wavenumber.

**4. A dynamic LES.** Compute $C_s$ with `dynamic` in each step (the LES field is already filtered, so think about which filters to apply) and use it. Does it find a better constant than your guess?

**5. Lilly's constant.** Compute $\langle|\overline S|^3\rangle/\langle|\overline S|^2\rangle^{3/2}$ of the filtered field. How much does it lower $C_s$?
""")
