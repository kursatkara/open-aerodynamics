# Cells of notebooks/turbulent-inflow.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Turbulent inflow with Python: a digital filter, its stresses and spectrum, and the decay

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/turbulent-inflow.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/wind-from-the-ground-up.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Target: the wind over a suburb
2. A digital filter for one plane
3. The memory in time
4. Check: stresses, sizes and spectrum
5. What a grid does to random numbers
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.ndimage import convolve1d
from scipy.signal import welch

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
rng = np.random.default_rng(5)
""")

md(r"""
## 1. Target: the wind over a suburb

A neutral wind with $z_0=0.5$ m and $u_*=0.6$ m/s. The rms values are $\sigma_u=2.5\,u_*$, $\sigma_v=2.0\,u_*$, $\sigma_w=1.25\,u_*$, and $\overline{u'w'}=-u_*^2$, all constant with the height. This holds for the lowest part of a deep layer.

The matrix $a$ with $a\,a^{\mathsf T}=R$ is the Cholesky factor.
""")

code(r'''
KAPPA, ustar, z0 = 0.40, 0.6, 0.5
dy = dz = 4.0
y = np.arange(48) * dy
z = (np.arange(32) + 0.5) * dz
U = ustar / KAPPA * np.log(np.maximum(z, 2 * z0) / z0)
R = ustar**2 * np.array([[2.5**2, 0, -1.0], [0, 2.0**2, 0], [-1.0, 0, 1.25**2]])
a = np.linalg.cholesky(R)
print("Cholesky factor in m/s:")
print(np.round(a, 3))
''')

md(r"""
## 2. A digital filter for one plane

$$\psi_k=\sum_n b_n\,r_{k+n},\qquad b_n\propto e^{-\pi|n|/N},\qquad N=L/\Delta,\qquad\sum b_n^2=1$$

We filter across the wind and over the height, one direction after the other.
""")

code(r'''
def weights(L, delta):
    N = max(1, round(L / delta))
    n = np.arange(-2 * N, 2 * N + 1)
    b = np.exp(-np.pi * np.abs(n) / N)
    return b / np.sqrt(np.sum(b**2))


def plane(L, rng=rng):
    """One field on (z, y) with zero mean, variance 1 and eddies of the size L."""
    b = weights(L, dz)
    m = len(b) // 2
    r = rng.standard_normal((len(z) + 2 * m, len(y)))
    r = convolve1d(r, b, axis=0, mode="constant")[m:-m]
    return convolve1d(r, b, axis=1, mode="wrap")


fig, ax = plt.subplots(1, 2, figsize=(9, 3), constrained_layout=True)
for x, L in zip(ax, (4.0, 40.0)):
    x.imshow(plane(L), origin="lower", extent=(0, y[-1], 0, z[-1]), cmap="RdBu_r", vmin=-3, vmax=3, aspect="equal")
    x.set(title=f"L = {L:.0f} m", xlabel="y, m", ylabel="z, m")
    x.grid(False)
plt.show()
''')

md(r"""
## 3. The memory in time

$$\psi(t+\Delta t)=c\,\psi(t)+\sqrt{1-c^2}\;\psi_{\text{new}},\qquad c=e^{-\pi\Delta t/(2T_L)},\qquad T_L=L_x/U$$
""")

code(r'''
def inflow(steps, dt, L=40.0, Lx=120.0, rng=rng):
    c = np.exp(-np.pi * dt * U / (2 * Lx))[:, None]
    psi = np.stack([plane(L, rng) for _ in range(3)])
    out = np.empty((steps, 3, len(z), len(y)), np.float32)
    for n in range(steps):
        out[n] = np.einsum("ij,jkl->ikl", a, psi)
        out[n, 0] += U[:, None]
        psi = c * psi + np.sqrt(1 - c**2) * np.stack([plane(L, rng) for _ in range(3)])
    return out


dt = 0.5
u = inflow(4000, dt)
print(f"{u.shape[0] * dt / 60:.0f} minutes of wind, {u.nbytes / 1e6:.0f} MB")
''')

md(r"""
## 4. Check: stresses, sizes and spectrum
""")

code(r'''
k = 10
d = u[:, :, k] - u[:, :, k].mean((0, 2), keepdims=True)
found = np.einsum("tiy,tjy->ij", d, d) / (d.shape[0] * d.shape[2])
print(f"stresses at z = {z[k]:.0f} m, target:")
print(np.round(R, 2))
print("found:")
print(np.round(found, 2))

lag = np.arange(16)
corr = [np.mean(d[:, 0] * np.roll(d[:, 0], -s, axis=1)) / np.mean(d[:, 0] ** 2) for s in lag]
print(f"integral length across the wind: {dy * (np.sum(corr) - 0.5):.0f} m")

f, S = welch(d[:, 0], fs=1 / dt, nperseg=512, axis=0)
S = S.mean(1)
n = f[1:] * z[k] / U[k]
fig, ax = plt.subplots()
ax.loglog(n, f[1:] * S[1:] / ustar**2, color=ORANGE, lw=2.5, label="digital filter")
ax.loglog(n, 105 * n / (1 + 33 * n) ** (5 / 3), color="k", ls="--", label="Kansas")
ax.set(xlabel="n = f z / U", ylabel="$f S/u_*^2$", ylim=(1e-3, 3))
ax.legend()
plt.show()
''')

md(r"""
The stresses are right. With these weights the integral length across the wind is $2L/\pi$, about 0.6 $L$. The spectrum is not that of the wind: an exponential memory gives $f^{-2}$ at high frequency instead of $f^{-5/3}$, and the peak depends on the $L_x$ that we chose. In an LES the eddies find their own spectrum after some distance.

## 5. What a grid does to random numbers

Eddies as small as the cells lose their energy after some ten cells. The curve is

$$\overline{u'^2}/\overline{u_0'^2}=\left(1+\tfrac13C_\varepsilon I\,x/L\right)^{-2}$$
""")

code(r'''
x = np.linspace(0, 1000, 400)
fig, ax = plt.subplots()
for L, color in ((5, RED), (20, ORANGE), (100, GREEN), (200, BLUE)):
    ax.plot(x, (1 + 0.15 * x / 3 / L) ** -2, color=color, lw=2.5, label=f"L = {L} m")
    print(f"L = {L:3d} m: half of the variance after {3 * (2**0.5 - 1) * L / 0.15:5.0f} m")
ax.set(xlabel="distance from the inlet, m", ylabel="variance / inlet")
ax.legend()
plt.show()
''')

md(r"""
## 6. Exercises

**1. Sizes that change with the height.** Large eddies do not fit near the ground. Let $L$ grow with $z$. How do you filter rows with different $N$?

**2. Divergence.** Take three planes that follow each other, use $x=Ut$, and compute $\nabla\cdot\mathbf u$ by central differences. How large is it, compared with $u'/L$? What will the pressure solver do with it?

**3. A better spectrum.** Add two or three filters with different sizes, so that the sum follows the Kansas curve. Keep the total variance.

**4. Your own code.** Send this plane through an empty domain of your LES solver. Plot the variance over the distance. Where would you put a building?
""")
