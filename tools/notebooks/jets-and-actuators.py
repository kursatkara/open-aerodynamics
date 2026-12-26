md(r"""
# Jets and actuators, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/jets-and-actuators.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/jet-flap.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Momentum and power of a jet
2. The jet flap with vortices
3. The flow around it
4. Graduate: weak jets
5. An oscillator: from a signal to frequency and momentum coefficient
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq
from scipy.signal import welch
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. Momentum and power

$$c_\mu=\frac{\dot m'U_j}{\tfrac12\rho V_\infty^2c},\qquad c_P=\frac{\dot m'U_j^2/2}{\eta\,\tfrac12\rho V_\infty^3c}=\frac{c_\mu}{2\eta}\frac{U_j}{V_\infty}$$

$\dot m'$ is the mass flow per span, $U_j$ the speed of the jet, $c$ the chord. The same momentum can come from a fast jet with little air or from a slow jet with much.
""")
code(r'''
rho, V, c, eta = 1.2, 60.0, 1.0, 0.7
Uj = np.linspace(80, 300, 100); q = rho * V**2 / 2
fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for cmu, col in ((0.01, BLUE), (0.02, ORANGE), (0.04, RED)):
    m = cmu * q * c / Uj; ax[0].plot(Uj, 1000 * m, color=col, label=rf"$c_\mu={cmu}$"); ax[1].plot(Uj, m * Uj**2 / 2 / eta / 1000, color=col)
ax[0].set(xlabel="speed of the jet, m/s", ylabel="mass flow, g/(s m)"); ax[1].set(xlabel="speed of the jet, m/s", ylabel="power, kW/m"); ax[0].legend(); plt.show()
''')
md(r"""
## 2. The jet flap

**Intuition first.** The stream bends the jet, so there is a pressure difference across it. For the outer flow the jet is then a vortex sheet, like the airfoil itself, but free to move.

In linear theory, with the slope $z'$ of the jet and its strength $\gamma$:

$$\frac{\gamma}{V_\infty}=\frac{c_\mu c}{2}z''(x),\qquad \alpha-z'(x)=\frac{1}{2\pi V_\infty}\int_0^\infty\frac{\gamma(\xi)}{x-\xi}d\xi,\qquad z'(c^+)=-\delta$$

We put one vortex at a quarter of each piece and ask for the condition at three quarters. The slope at a point of the jet is $-\delta$ plus the sum of all $2\Gamma/c_\mu$ before it.
""")
code(r'''
def jet_flap(cmu, N=80, M=140, far=60.0):
    """Lift for unit alpha and unit delta, strengths of the vortices, and the edges of the pieces."""
    plate = (1 - np.cos(np.pi * np.arange(N + 1) / N)) / 2; d = plate[-1] - plate[-2]
    g = brentq(lambda g: d * (g**M - 1) / (g - 1) - far, 1.0001, 2)
    ed = np.concatenate([plate, 1 + d * (g**np.arange(1, M + 1) - 1) / (g - 1)]); w = np.diff(ed); xb, xc = ed[:-1] + w / 4, ed[:-1] + 3 * w / 4
    A = 1 / (2 * np.pi * (xc[:, None] - xb[None, :])); n = N + M
    J = np.zeros((n, n)); J[N:, N:] = np.tril(np.ones((M, M)), -1) + 0.75 * np.eye(M)
    rhs = np.column_stack([np.ones(n), (np.arange(n) >= N).astype(float)])          # alpha everywhere, delta on the jet
    G = np.linalg.solve(A + 2 / cmu * J, rhs)
    return 2 * G[:N].sum(axis=0) + cmu, G, ed, xb


spence = lambda c: (2 * np.pi * (1 + 0.151 * np.sqrt(c) + 0.219 * c), 2 * np.sqrt(np.pi * c) * np.sqrt(1 + 0.151 * np.sqrt(c) + 0.139 * c))
print("c_mu   cl_alpha  Spence   cl_delta  Spence")
for cm in (0.1, 0.5, 1, 2, 4):
    (a, d), *_ = jet_flap(cm); s = spence(cm); print(f"{cm:4.1f}   {a:7.3f}  {s[0]:7.3f}   {d:7.3f}  {s[1]:7.3f}")
    if cm >= 0.5: assert abs(a / s[0] - 1) < 0.02 and abs(d / s[1] - 1) < 0.02

cm = np.linspace(0.05, 4, 40); delta = np.radians(45); cl = np.array([jet_flap(q)[0][1] for q in cm]) * delta
plt.plot(cm, cl, color=ORANGE, label="lift"); plt.plot(cm, cm * delta, color=BLUE, label="reaction of the jet"); plt.xlabel(r"$c_\mu$"); plt.ylabel(r"$c_l$, $\delta=45°$"); plt.legend(); plt.show()
''')
md(r"""
## 3. The flow around it
""")
code(r'''
cmu, alpha, delta = 1.0, np.radians(2), np.radians(40)
(la, ld), G, ed, xb = jet_flap(cmu); N = 80; gam = G @ np.array([alpha, delta])
slope = -delta + np.concatenate([[0], 2 / cmu * np.cumsum(gam[N:])]); zj = np.concatenate([[0], np.cumsum((slope[1:] + slope[:-1]) / 2 * np.diff(ed[N:]))])
zb = np.concatenate([np.zeros(N), np.interp(xb[N:], ed[N:], zj)])
X, Z = np.meshgrid(np.linspace(-1, 3, 220), np.linspace(-1.3, 0.9, 130)); u, w = np.cos(alpha) + 0 * X, np.sin(alpha) + 0 * X
for x0, z0, g in zip(xb, zb, gam):
    r2 = (X - x0)**2 + (Z - z0)**2 + 6e-4; u += g * (Z - z0) / (2 * np.pi * r2); w -= g * (X - x0) / (2 * np.pi * r2)
plt.figure(figsize=(9, 5)); plt.streamplot(X, Z, u, w, color=BLUE, linewidth=0.8, density=1.4); plt.plot([0, 1], [0, 0], "k", lw=4); k = ed[N:] < 3; plt.plot(ed[N:][k], zj[k], color=ORANGE, lw=3)
plt.gca().set_aspect("equal"); plt.xlim(-1, 3); plt.ylim(-1.3, 0.9); plt.xlabel("x / c, along the chord"); plt.show()
print("slope of the jet far away:", round(slope[-1], 3), " angle of attack:", round(alpha, 3))
''')
md(r"""
Far downstream the jet is nearly parallel to the stream. It approaches this direction slowly, because the whole circulation still turns the flow there.

## 4. Graduate: weak jets

For $c_\mu\to0$ the theory gives $c_{l\delta}\to2\sqrt{\pi c_\mu}$. We look at the exponent and at the length in which the jet bends.
""")
code(r'''
cm = np.logspace(-1.5, 0.5, 9); ld = np.array([jet_flap(q, N=120, M=200)[0][1] for q in cm])
plt.loglog(cm, ld, "o", color="k", label="computed"); plt.loglog(cm, 2 * np.sqrt(np.pi * cm), "--", color=GRAY, label=r"$2\sqrt{\pi c_\mu}$"); plt.loglog(cm, spence(cm)[1], color=ORANGE, label="Spence")
plt.xlabel(r"$c_\mu$"); plt.ylabel(r"$c_{l\delta}$"); plt.legend(); plt.show()
print("local exponent:", np.gradient(np.log(ld), np.log(cm)).round(2))
for q in (0.1, 0.4, 1.6):
    _, G, ed, _ = jet_flap(q, N=120, M=200); s = 1 - 2 / q * np.cumsum(G[120:, 1]); L = ed[121:][np.argmax(s < 0.5)] - 1; print(f"c_mu = {q}: half of the angle is gone after {L:.3f} c = {L / q:.2f} c_mu c")
''')
md(r"""
## 5. An oscillator: from a signal to numbers

A sweeping jet passes a fixed probe twice in each cycle, if the probe is on the center line. A probe at the side sees it once. We make such signals (synthetic, not measured) and find frequency and momentum. The example shows two typical errors.
""")
code(r'''
rng = np.random.default_rng(1); f0, U0, h = 263.5, 110.0, 6.35e-3; fs = 20000; t = np.arange(0, 2, 1 / fs)
angle = np.radians(35) * np.tanh(2.5 * np.sin(2 * np.pi * f0 * t)) / np.tanh(2.5)       # the jet stays a while at each side
probe = lambda y, x=5 * h, b=1.2 * h: U0 * np.exp(-((y - x * np.tan(angle)) / b)**2) * (1 + 0.05 * rng.normal(size=t.size))
for y, name, col in ((0, "center", ORANGE), (3 * h, "side", BLUE)):
    f, S = welch(probe(y) - probe(y).mean(), fs, nperseg=4096); plt.semilogy(f, S, color=col, label=f"{name}: largest at {f[np.argmax(S)]:.0f} Hz")
plt.xlim(0, 1500); plt.xlabel("Hz"); plt.ylabel("power spectral density"); plt.legend(); plt.show()

# momentum: the mean of the square is not the square of the mean
y = np.linspace(-8 * h, 8 * h, 161); prof = np.array([U0 * np.exp(-((q - 5 * h * np.tan(angle[::7])) / (1.2 * h))**2) for q in y]); dy = y[1] - y[0]
true, naive = (prof**2).mean(axis=1).sum() * dy, (prof.mean(axis=1)**2).sum() * dy
print(f"momentum from the mean of u^2: {true:.2f}, from the mean velocity: {naive:.2f}  ({100 * naive / true:.0f}%)")
''')
md(r"""
1. The probe on the center line shows twice the frequency. Always use a probe at the side, or two.
2. A time-averaged velocity profile gives a momentum coefficient that is too small.

## 6. Exercises

1. In section 1 mark the region where the jet is slower than the stream. Why is it useless for filling a boundary layer?
2. Compute the pressure loading $\Delta c_p=2\gamma/V_\infty$ of the plate for $\alpha=0$ and $\delta=30°$. Which angle of attack removes the peak at the leading edge?
3. Find the pitching moment about the quarter chord as a function of $c_\mu$.
4. *Graduate.* Add a small flap in front of the jet, with the same angle. How much jet is saved for the same lift?
5. *Graduate.* In section 5 let the jet dwell longer on the sides (change the number 2.5). How does the ratio of the two momenta change?
""")
