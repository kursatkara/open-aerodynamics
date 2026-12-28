# Cells of notebooks/airplane-drag.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# The drag of a whole airplane in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/airplane-drag.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/climb-cruise-glide.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes add up the drag of a light airplane from its parts. Here we do the sum in a table, ask how uncertain it is, find the drag polar from simulated glide tests, and compute the trim drag.

1. The sum over the parts
2. How uncertain is the sum?
3. The polar from glide tests
4. Trim drag from the wake
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The sum over the parts

**Intuition first.** Each part is a flat plate with the same wetted area, times a factor for its thickness. The drag areas $f=D/q_\infty$ add up:

$$f=\sum_i C_{f,i}F_iS_{\text{wet},i}+f_\text{gear}+f_\text{rest},\qquad C_f=\frac{0.455}{(\log_{10}Re)^{2.58}}.$$

$S_\text{wet}$ is the area that the air touches, and $F$ the form factor of S. F. Hoerner. The airplane is made up. It has four seats and a fixed landing gear.
""")

code(r'''
def cf(Re):
    """Mean friction coefficient of one side of a smooth plate with a turbulent layer (Schlichting)."""
    return 0.455 / np.log10(Re) ** 2.58


def F_wing(t):
    return 1 + 2 * t + 60 * t**4


def F_body(r):
    return 1 + 1.5 * r**1.5 + 7 * r**3


W, S, b, e0 = 10500.0, 16.2, 11.0, 0.78          # weight N, wing area m2, span m, efficiency of the airplane
V, rho, nu = 55.0, 1.225, 1.461e-5                 # flight at sea level
parts = {                                          # length for Re, wetted area, form factor
    "wing": (S / b, 29.6, F_wing(0.12)),
    "fuselage": (7.2, 21.0, F_body(1.25 / 7.2)),
    "horizontal tail": (1.0, 6.9, F_wing(0.09)),
    "vertical tail": (1.1, 3.5, F_wing(0.09)),
}
gear, leak = 0.12, 0.40                            # drag area of the gear in m2, share for gaps, cooling and joints

clean = 0.0
print(f"{'part':16s}{'Swet':>7s}{'Re/1e6':>8s}{'Cf':>9s}{'F':>7s}{'f, m2':>8s}")
for name, (l, A, F) in parts.items():
    Re = V * l / nu
    f = cf(Re) * F * A
    clean += f
    print(f"{name:16s}{A:7.1f}{Re/1e6:8.1f}{cf(Re):9.5f}{F:7.3f}{f:8.3f}")
f0 = clean * (1 + leak) + gear
wet = sum(p[1] for p in parts.values())
CD0 = f0 / S
print(f"\nsmooth {clean:.3f}, gear {gear:.3f}, gaps and cooling {leak*clean:.3f}, sum {f0:.3f} m2")
print(f"CD0 = {CD0:.4f}, equivalent friction coefficient {f0/wet:.4f}")
AR = b**2 / S
print(f"best L/D = {0.5*np.sqrt(np.pi*e0*AR/CD0):.1f}")
assert abs(CD0 - 0.0271) < 2e-4
''')

md(r"""
## 2. How uncertain is the sum?

The friction formula is good to a few percent. The landing gear and the 40% for details are guesses. We draw many samples of the uncertain inputs and look at the scatter of $C_{D,0}$. The widths below are assumptions, not measured values. Change them to your own judgment.
""")

code(r'''
rng = np.random.default_rng(1)
n = 100_000
base = np.array([cf(V * l / nu) * F * A for l, A, F in parts.values()])
friction = rng.normal(1, 0.03, n)                   # friction formula
form = rng.normal(1, 0.05, n)                       # form factors and wetted areas
g = rng.normal(0.12, 0.025, n)                      # landing gear
m = rng.normal(0.40, 0.10, n)                       # details
sample = (base.sum() * friction * form * (1 + m) + g) / S
print(f"CD0 = {sample.mean():.4f}, standard deviation {sample.std():.4f} ({100*sample.std()/sample.mean():.0f}%)")

shares = {}
for name, x in (("friction", friction), ("form and area", form), ("gear", g), ("details", m)):
    shares[name] = np.corrcoef(x, sample)[0, 1] ** 2      # share of the variance: the sum is nearly linear in each input
for k, s in shares.items():
    print(f"{k:14s} {100*s:4.0f}% of the variance")

fig, ax = plt.subplots(1, 2, figsize=(10, 3.6))
ax[0].hist(sample, 80, color=BLUE, alpha=0.8, density=True)
ax[0].axvline(CD0, color=ORANGE, lw=2.5)
ax[0].set(xlabel=r"$C_{D,0}$", ylabel="density")
ax[1].barh(list(shares), [100 * s for s in shares.values()], color=ORANGE)
ax[1].set(xlabel="share of the variance, %")
plt.tight_layout(); plt.show()
''')

md(r"""
The parts that we know least decide the uncertainty: the details and the wheels. A finer friction formula would not help here.

## 3. The polar from glide tests

**Intuition first.** In a steady glide without power the airplane sinks with $w_s=DV/W$. So each glide gives one point of the drag polar: $C_L=2W/(\rho SV^2)$ and $C_D=C_L\,w_s/V$ for small angles. The points should lie on a line over $C_L^2$.

We simulate a test: 12 glides, an error of the sink speed of 0.1 m/s, and in the second case also air that rises with 0.2 m/s during the slow glides.
""")

code(r'''
def polar_fit(V, ws):
    CL = 2 * W / (rho * S * V**2)
    CD = CL * ws / V
    M = np.column_stack([np.ones_like(CL), CL**2])
    (c0, K), *_ = np.linalg.lstsq(M, CD, rcond=None)
    return CL, CD, c0, 1 / (np.pi * AR * K)


speeds = np.linspace(28, 62, 12)
CL = 2 * W / (rho * S * speeds**2)
true = speeds * (0.027 + CL**2 / (np.pi * e0 * AR)) / CL
noise = rng.normal(0, 0.1, speeds.size)
fig, ax = plt.subplots()
for label, up, c in (("calm air", 0 * speeds, BLUE), ("rising air in the slow glides", np.where(speeds < 40, 0.2, 0), ORANGE)):
    x, y, c0, e = polar_fit(speeds, true + noise - up)
    print(f"{label:32s} CD0 = {c0:.4f}, e0 = {e:.2f}   (true: 0.0270, 0.78)")
    ax.plot(x**2, y, "o", color=c, label=label)
    s = np.linspace(0, 1.8, 50)
    ax.plot(s, c0 + s / (np.pi * e * AR), color=c, lw=2)
ax.set(xlabel=r"$C_L^2$", ylabel=r"$C_D$"); ax.legend(); plt.show()
''')

md(r"""
An error that is the same in all slow glides does not average out. It looks like a better $e_0$. This is why such tests are flown early in the morning, in calm air, and in both directions.

## 4. Trim drag from the wake

The notes give $\Delta D=\dfrac{L_t^2}{\pi q_\infty}\Big(\dfrac1{b_t^2}-\dfrac1{b^2}\Big)$ for a wing and a tail in one plane, each with an elliptic load. We check it with the wake far behind the airplane. There the loads of both add up to one distribution $\Gamma(y)$, and

$$D_i=\frac{\rho}{2}\int\Gamma(y)\,w(y)\,dy,\qquad w(y)=\frac1{2\pi}\int\frac{d\Gamma/dy'}{y-y'}\,dy'.$$

$w$ is the downwash far behind the wing. We cut the wake into pieces of constant $\Gamma$.
""")

code(r'''
def induced_drag(loads, V=55.0, n=4000):
    """Induced drag in N of elliptic loads [(lift, span), ...] in one plane, from the wake far downstream."""
    half = max(sp for _, sp in loads) / 2
    y = -half * np.cos(np.pi * np.arange(n + 1) / n)     # edges of the pieces, dense near the tips
    ym = 0.5 * (y[1:] + y[:-1])
    G = np.zeros(n)
    for L, sp in loads:
        G += 4 * L / (np.pi * rho * V * sp) * np.sqrt(np.maximum(1 - (2 * ym / sp) ** 2, 0))
    jump = np.diff(np.concatenate([[0], G, [0]]))         # vortices that trail from the edges
    w = np.array([(jump / (p - y)).sum() for p in ym]) / (2 * np.pi)
    return rho / 2 * (G * w * np.diff(y)).sum()


bt, V0 = 3.4, 55.0
q = rho / 2 * V0**2
alone = induced_drag([(W, b)])
print(f"wing alone: {alone:.1f} N, exact {W**2/(np.pi*q*b**2):.1f} N")
print(" tail force   from the wake     formula")
for Lt in (-1000, -520, 0, 520, 1000):
    d = induced_drag([(W - Lt, b), (Lt, bt)]) - alone
    f = Lt**2 / (np.pi * q) * (1 / bt**2 - 1 / b**2)
    print(f"{Lt:8d} N {d:13.2f} N {f:11.2f} N")
    assert abs(d - f) < 0.02 * f + 0.05
''')

md(r"""
Both agree, and the sign of the tail force does not matter.

## 5. Exercises

1. Retract the landing gear and set the details to 10%. Which $C_{D,0}$ and which best $L/D$ do you get? Which part is now the largest?
2. Repeat section 2 with your own estimate of the uncertainties. How well must the drag of the gear be known so that $C_{D,0}$ is known to 5%?
3. Add a constant term to the fit in section 3, $C_D=C_{D,\min}+K(C_L-C_{L,m})^2$. How many glides do you need until $C_{L,m}$ can be told from zero?
4. In section 4 give the tail half of the span of the wing. Then make it as long as the wing. What does the formula say, and why?
""")
