md(r"""
# Gusts, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/gusts.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/gust-encounter.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Küssner's function from Wagner's function
2. An airplane that rises in the gust, and Pratt's formula
3. Sears' function from an integral over the chord
4. Graduate: lift in random turbulence, from spectra and from a time signal
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. Lengths are in half chords $b$, and $s=V_\infty t/b$. The upwash $w$ is positive up.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.special import hankel2, jv
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. Entering a sharp gust

**Intuition first.** While the airfoil enters the gust, only a part of the chord meets the rising air. In thin airfoil theory a strip at $x$ (from $-1$ to 1) contributes to the circulation with the weight $\frac1\pi\sqrt{(1+x)/(1-x)}$, so the rear of the airfoil counts most. The strip at $x$ enters at $s=1+x$. From then on its part of the lift grows like Wagner's function:

$$\Psi(s)=\frac1\pi\int_{-1}^{\min(s-1,\,1)}\sqrt{\frac{1+x}{1-x}}\;\Phi(s-1-x)\,dx+\text{added mass},\qquad\text{added mass}=\frac1{\pi}\sqrt{1-(s-1)^2}\ \text{ for }s<2$$

The added mass acts only while the edge of the gust is on the airfoil.
""")
code(r'''
def wagner(s):
    return 1 - 0.165 * np.exp(-0.0455 * s) - 0.335 * np.exp(-0.3 * s)


def kussner(s):
    """The common approximation with two exponentials."""
    return 1 - 0.5 * np.exp(-0.13 * s) - 0.5 * np.exp(-s)


def kussner_integral(s, n=2000):
    t = np.pi * (np.arange(n) + 0.5) / n; x = -np.cos(t)          # dx = sin t dt removes the singularity at x = 1
    inside = 1 + x < s
    out = np.sum((1 + x[inside]) * wagner(s - 1 - x[inside])) / n
    return out + (np.sqrt(1 - (s - 1)**2) / np.pi if s < 2 else 0)


s = np.linspace(0.01, 30, 400)
psi = np.array([kussner_integral(q) for q in s])
plt.plot(s, wagner(s), color=GRAY, label=r"$\Phi$, sudden change of angle"); plt.plot(s, psi, color=ORANGE, lw=3, label=r"$\Psi$, from the integral"); plt.plot(s, kussner(s), "--", color=BLUE, label=r"$\Psi$, two exponentials")
plt.xlabel("$s$, half chords"); plt.ylabel("lift / steady lift"); plt.ylim(0, 1); plt.legend(); plt.show()
for q in (1, 2, 5, 10, 20):
    print(f"s = {q:2d}   integral {kussner_integral(q):.3f}   two exponentials {kussner(q):.3f}")
''')
md(r"""
## 2. The airplane gives way

With $u=\dot h/V_\infty$, the mass ratio $\mu_g$ and the lift slope $2\pi$, Newton's law in half chords is

$$(4\mu_g+1)\,\frac{du}{ds}=\frac{c_{l,\text{circ}}}{\pi},\qquad \frac{c_{l,\text{circ}}}{2\pi}=\underbrace{(g-z_1-z_2)}_{\text{gust, Küssner}}-\underbrace{(u-y_1-y_2)}_{\text{motion, Wagner}}$$

The 1 beside $4\mu_g$ is the added mass of the air. Each $z$ and $y$ follows $z'=-\beta z+A\,(\ldots)'$, as in the last section.
""")
code(r'''
A_G, B_G = np.array([0.5, 0.5]), np.array([0.13, 1.0])
A_W, B_W = np.array([0.165, 0.335]), np.array([0.0455, 0.3])


def encounter(gust, mu, S=80.0, ds=0.02):
    """Load over the steady gust load, and climb speed over the gust speed, for a gust g(s) with the peak 1."""
    n = int(S / ds); s = np.arange(n) * ds; g = gust(s)
    z, y, u, old, load, climb = np.zeros(2), np.zeros(2), 0.0, 0.0, np.zeros(n), np.zeros(n)
    eg, ew = np.exp(-B_G * ds), np.exp(-B_W * ds)
    for i in range(n):
        z = z * eg + A_G * (g[i] - old) * np.sqrt(eg); old = g[i]
        circ = (g[i] - z.sum()) - (u - y.sum())
        du = 2 * circ / (4 * mu + 1) * ds
        load[i], climb[i] = circ * 4 * mu / (4 * mu + 1), u          # force on the airplane, added mass included
        u += du; y = y * ew + A_W * du * np.sqrt(ew)
    return s, load, climb


smooth = lambda s: np.where(s < 50, (1 - np.cos(2 * np.pi * s / 50)) / 2, 0)      # 25 chords long
pratt = lambda mu: 0.88 * mu / (5.3 + mu)

fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for mu, c in ((5, BLUE), (20, ORANGE), (200, RED)):
    s, load, _ = encounter(smooth, mu); ax[0].plot(s / 2, load, color=c, label=rf"$\mu_g={mu}$")
ax[0].plot(s / 2, smooth(s), "--", color=GRAY, label="gust"); ax[0].set(xlabel="distance in chords", ylabel="load / steady gust load"); ax[0].legend()
mus = np.array([3, 5, 10, 20, 40, 70, 100]); K = np.array([encounter(smooth, m)[1].max() for m in mus])
ax[1].plot(mus, K, "o", color=ORANGE, label="computed"); m = np.linspace(1, 100, 200); ax[1].plot(m, pratt(m), color=GRAY, label="Pratt's formula"); ax[1].set(xlabel=r"$\mu_g$", ylabel="$K_g$", ylim=(0, 1)); ax[1].legend(); plt.show()
print("largest difference from the formula:", np.abs(K - pratt(mus)).max().round(3))
assert np.abs(K - pratt(mus)).max() < 0.03
''')
code(r'''
# example 2: the light airplane
rho, V, a, WS, c, w = 1.10, 55, 4.8, 800, 1.5, 10
mu = 2 * WS / (rho * c * a * 9.81); sharp = rho * V * a * w / (2 * WS)
display(Math(rf"\mu_g={mu:.1f},\quad K_g={pratt(mu):.2f},\quad\Delta n={pratt(mu) * sharp:.2f}\ \text{{(formula)}},\quad{encounter(smooth, mu)[1].max() * sharp:.2f}\ \text{{(computed)}}"))
''')
md(r"""
## 3. Periodic gusts

For the upwash $e^{-ikx}$ on the chord, thin airfoil theory needs two integrals: one for the quasi-steady circulation, one for the added mass.

$$S(k)=C(k)\,\frac1\pi\int_{-1}^1\sqrt{\frac{1+x}{1-x}}\,e^{-ikx}dx+\frac{ik}\pi\int_{-1}^1\sqrt{1-x^2}\,e^{-ikx}dx$$

Sears found the closed form $S=C(J_0-iJ_1)+iJ_1$. We compare both, and Liepmann's estimate $|S|^2\approx1/(1+2\pi k)$.
""")
code(r'''
def C(k):
    return hankel2(1, k) / (hankel2(1, k) + 1j * hankel2(0, k))


def sears(k):
    return C(k) * (jv(0, k) - 1j * jv(1, k)) + 1j * jv(1, k)


def sears_integral(k, n=2000):
    t = np.pi * (np.arange(n) + 0.5) / n; x = -np.cos(t); e = np.exp(-1j * k * x)
    return C(k) * np.mean((1 + x) * e) + 1j * k * np.mean((1 - x**2) * e)


for k in (0.1, 0.5, 1.0, 2.0):
    assert abs(sears(k) - sears_integral(k)) < 1e-8
k = np.linspace(0.005, 3, 300)
plt.plot(k, np.abs(C(k)), color=GRAY, label="Theodorsen $|C|$"); plt.plot(k, np.abs(sears(k)), color=ORANGE, lw=3, label="Sears $|S|$"); plt.plot(k, (1 + 2 * np.pi * k)**-0.5, "--", color=BLUE, label="Liepmann")
plt.xlabel("$k$"); plt.ylabel("part of the steady lift"); plt.ylim(0, 1); plt.legend(); plt.show()
''')
md(r"""
## 4. Graduate: turbulence

The spectrum of the lift is $(2\pi/V_\infty)^2|S(k)|^2\Phi_w(k)$. We take Dryden's spectrum, find the rms lift by integration, and then test it: we make a random upwash with this spectrum and send it through Küssner's function.
""")
code(r'''
def dryden(k, ell):
    """One-sided spectrum of w for sigma_w = 1; ell = L_w / b."""
    x = ell * k
    return ell / np.pi * (1 + 3 * x**2) / (1 + x**2)**2


def rms_ratio(ell):
    """rms lift over its quasi-steady value."""
    k = np.logspace(-6, 2, 20000)
    return np.sqrt(np.trapezoid(np.abs(sears(k))**2 * dryden(k, ell) * k, np.log(k)))


for L in (1, 5, 20, 100):
    print(f"L_w = {L:3d} c   rms lift / quasi-steady = {rms_ratio(2 * L):.3f}")

rng = np.random.default_rng(1)
ell, ds, n = 10.0, 0.05, 2**19                                  # L_w = 5 c
k = 2 * np.pi * np.fft.rfftfreq(n, ds); dk = k[1]
wave = np.sqrt(dryden(k, ell)) * (rng.normal(size=k.size) + 1j * rng.normal(size=k.size)); wave[0] = 0
w = np.fft.irfft(wave, n); w /= w.std()                         # random phases and sizes, then sigma_w = 1
lift = np.zeros(n); z, old = np.zeros(2), 0.0; eg = np.exp(-B_G * ds); root = np.sqrt(eg)
for i in range(n):
    z = z * eg + A_G * (w[i] - old) * root; old = w[i]; lift[i] = w[i] - z.sum()
print(f"\nrandom signal: rms w = {w.std():.3f}, rms lift / quasi-steady = {lift.std() / w.std():.3f};  from the spectrum {rms_ratio(ell):.3f}")

fig, ax = plt.subplots(figsize=(10, 3.4)); i = slice(0, 6000); s = np.arange(n) * ds
ax.plot(s[i] / 2, w[i], color=BLUE, lw=1, label="upwash (quasi-steady lift)"); ax.plot(s[i] / 2, lift[i], color=ORANGE, lw=2, label="lift"); ax.set(xlabel="distance in chords", ylabel=r"in units of $\sigma_w$"); ax.legend(); plt.show()
''')
md(r"""
## 5. Exercises

1. Which gust length gives the largest load for $\mu_g=10$ and a smooth gust? Plot the largest load over the length from 2 to 60 chords.
2. Replace the smooth gust with one that has sharp edges and the same length. By how much does the largest load grow?
3. Two smooth gusts follow each other, the second one down. For which distance between them is the load on the airplane the largest?
4. In section 4 the lift from the random signal uses the approximation with two exponentials. Compute $\int_0^\infty\Psi'(s)e^{-iks}ds$ for it and compare its size with $|S(k)|$.
5. *Graduate.* Let the airplane rise in the turbulence. Find the transfer function from $w$ to the load, and the rms load factor for the light airplane in $\sigma_w=1.5$ m/s and $L_w=300$ m.
""")
