md(r"""
# Airfoils in unsteady motion, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/unsteady-airfoils.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/oscillating-airfoil.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Theodorsen's function and the lift of an oscillating airfoil
2. Any motion: Duhamel's integral as two differential equations
3. A vortex method in 40 lines, tested against both
4. Graduate: thrust from plunging
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. Lengths are in half chords $b$, and $s=V_\infty t/b$. The height $h$ is positive up, the angle $\alpha$ positive nose up.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.special import hankel2
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. Theodorsen's function

**Intuition first.** An airfoil whose lift changes leaves vortices behind. For a steady oscillation the wake is a wave, and its whole effect is one complex factor:

$$C(k)=\frac{H_1^{(2)}(k)}{H_1^{(2)}(k)+iH_0^{(2)}(k)},\qquad c_l=2\pi\,C(k)\,\alpha_{3/4}+c_{l,a}$$
""")
code(r'''
def C(k):
    """Theodorsen's function."""
    return hankel2(1, k) / (hankel2(1, k) + 1j * hankel2(0, k))


def lift(k, alpha, h, a=-0.5):
    """Complex amplitudes (circulation, added mass) for alpha e^{iks} and h/b e^{iks}; pitch axis a half chords behind midchord."""
    a34 = alpha - 1j * k * h + (0.5 - a) * 1j * k * alpha
    return 2 * np.pi * C(k) * a34, np.pi * (1j * k * alpha + k**2 * h + a * k**2 * alpha)


for k in (0.01, 0.05, 0.1, 0.2, 0.5, 1.0):
    print(f"k = {k:4.2f}   |C| = {abs(C(k)):.3f}   lag = {-np.degrees(np.angle(C(k))):4.1f} deg")

circ, mass = lift(0.2, np.radians(5), 0)                       # example 4
display(Math(rf"\hat c_l={circ + mass:.3f},\quad|\hat c_l|={abs(circ + mass):.3f},\quad\text{{phase }}{np.degrees(np.angle(circ + mass)):.1f}^\circ"))
''')
code(r"""
p = np.linspace(0, 2 * np.pi, 300)
fig, ax = plt.subplots(1, 3, figsize=(13, 3.8), sharey=True)
for x, k in zip(ax, (0.05, 0.2, 0.6)):
    cl = sum(lift(k, np.radians(5), 0))
    x.plot(5 * np.cos(p), 2 * np.pi * np.radians(5) * np.cos(p), "--", color=GRAY, label=r"$2\pi\alpha$")
    x.plot(5 * np.cos(p), np.real(cl * np.exp(1j * p)), color=ORANGE, label="unsteady"); x.set(title=f"k = {k}", xlabel=r"$\alpha$, degrees")
ax[0].set_ylabel("$c_l$"); ax[0].legend(); plt.show()
""")
md(r"""
## 2. Any motion

The response to a step is Wagner's function, $\Phi(s)\approx1-0.165e^{-0.0455s}-0.335e^{-0.3s}$. Because it is a sum of exponentials, Duhamel's integral becomes two first-order equations:

$$\frac{dz_i}{ds}=-b_iz_i+A_i\frac{d\alpha_{3/4}}{ds},\qquad c_{l,c}=2\pi(\alpha_{3/4}-z_1-z_2)$$

We march them with the exact solution over each step.
""")
code(r'''
A, B = np.array([0.165, 0.335]), np.array([0.0455, 0.300])


def phi(s):
    return 1 - np.exp(-np.outer(s, B)) @ A


def follow(a34, ds):
    """Lift due to circulation for the angle a34 at the times 0, ds, 2 ds, ...; before the first value it was zero."""
    z, old, out = np.zeros(2), 0.0, []
    for q in a34:
        z = z * np.exp(-B * ds) + A * (q - old) * np.exp(-B * ds / 2)
        old = q
        out.append(2 * np.pi * (q - z.sum()))
    return np.array(out)


# test: an oscillation, after a long time, must agree with Theodorsen
k, ds = 0.2, 0.02
s = np.arange(0, 12 * np.pi / k, ds)
y = follow(np.cos(k * s), ds)
last = s > 10 * np.pi / k
amp = 2 * np.mean(y[last] * np.exp(-1j * k * s[last]))
print("from the two equations:", np.round(amp / 2 / np.pi, 3), "   C(k):", np.round(C(k), 3))
assert abs(amp / 2 / np.pi - C(k)) < 0.02
''')
code(r"""
# a ramp of alpha within 4 half chords, pitching about the quarter chord
s = np.arange(0, 30, 0.02); T = 4.0
alpha = np.clip(s / T, 0, 1); rate = (s < T) / T
total = follow(alpha + rate, 0.02) / (2 * np.pi) + 0.5 * rate
plt.plot(s, alpha, "--", color=GRAY, label=r"$2\pi\alpha$"); plt.plot(s, alpha + rate, color=BLUE, label="quasi-steady"); plt.plot(s, total, color=ORANGE, lw=2.5, label="with wake and added mass")
plt.xlabel("$s$, half chords"); plt.ylabel("lift / steady lift"); plt.legend(); plt.show()
""")
md(r"""
## 3. A vortex method

Now without any formula for the wake. The plate carries $N$ vortices. In each time step

1. a new vortex appears behind the trailing edge,
2. the normal velocity is made zero at $N$ points, and the total circulation is kept zero,
3. the pressure gives the lift: $c_l=2\bigl[\sum\Gamma_j+\frac{d}{dt}\sum\Gamma_j(1-x_j)\bigr]$, in chords and with $V_\infty=1$,
4. every vortex in the wake moves with the flow.

Circulation is positive clockwise.
""")
code(r'''
def velocity(x, y, X, Y, G, core=1e-3):
    """Velocity at the points (x, y) from vortices G at (X, Y)."""
    dx, dy = np.subtract.outer(x, X), np.subtract.outer(y, Y)
    r = 1 / (2 * np.pi * (dx**2 + dy**2 + core**2))
    return (dy * r) @ G, -(dx * r) @ G


def vortex_method(upwash, T, dt=0.04, N=30, roll=True):
    """Lift history of a flat plate 0 < x < 1. upwash(x, t) = normal velocity of the air relative to the plate, over V."""
    xb, xc = (np.arange(N) + 0.25) / N, (np.arange(N) + 0.75) / N
    new = 1 + 0.3 * dt
    M = np.ones((N + 1, N + 1))
    M[:N, :N] = -1 / (2 * np.pi * np.subtract.outer(xc, xb)); M[:N, N] = -1 / (2 * np.pi * (xc - new))
    inv = np.linalg.inv(M)
    X, Y, G, times, cl, was, last = np.zeros(0), np.zeros(0), np.zeros(0), [], [], 0.0, None
    for i in range(1, int(round(T / dt)) + 1):
        w = velocity(xc, 0 * xc, X, Y, G)[1] if len(G) else 0
        g = inv @ np.append(-(upwash(xc, i * dt) + w), -G.sum())
        X, Y, G = np.append(X, new), np.append(Y, 0.0), np.append(G, g[N])
        impulse, circ = g[:N] @ (1 - xb), g[:N].sum()
        times.append((i - 0.5) * dt); cl.append(2 * ((circ if last is None else (circ + last) / 2) + (impulse - was) / dt)); was, last = impulse, circ
        u, v = velocity(X, Y, np.append(X, xb), np.append(Y, 0 * xb), np.append(G, g[:N]), core=0.02) if roll else (0, 0)
        X, Y = X + (1 + u) * dt, Y + v * dt
    return np.array(times), np.array(cl), X, Y, G


t, cl, *_ = vortex_method(lambda x, t: 0.05 + 0 * x, T=12, roll=False)       # a sudden start at a small angle
plt.plot(2 * t, cl / (2 * np.pi * 0.05), color=ORANGE, lw=3, label="vortex method"); plt.plot(2 * t, phi(2 * t), "--", color=BLUE, label=r"$\Phi(s)$, Jones")
plt.xlabel("$s$, half chords"); plt.ylabel("lift / final lift"); plt.ylim(0.4, 1); plt.legend(); plt.show()
i = t > 1; print("largest difference after one chord:", np.abs(cl[i] / (2 * np.pi * 0.05) - phi(2 * t[i])).max().round(3))
''')
code(r"""
# plunging at k = 0.6 with the wake free to roll up
k, h0 = 0.6, 0.3                                              # h = h0 b cos(2kt), upwash = -dh/dt = k h0 sin(2kt)
per = np.pi / k
t, cl, X, Y, G = vortex_method(lambda x, t: k * h0 * np.sin(2 * k * t) + 0 * x, T=3 * per, dt=per / 100)
last = t > 2 * per
amp = 2 * np.mean(cl[last] * np.exp(-2j * k * t[last])); exact = sum(lift(k, 0, h0))
print("amplitude of the lift coefficient: vortex method", abs(amp).round(3), "  Theodorsen", abs(exact).round(3))
assert abs(abs(amp) - abs(exact)) < 0.03 * abs(exact)

fig, ax = plt.subplots(2, 1, figsize=(10, 5.4), height_ratios=[1, 1.3])
m = np.abs(G).max(); ax[0].scatter(X, Y, c=G, cmap="RdBu", vmin=-m, vmax=m, s=14); ax[0].plot([0, 1], [0, 0], "k", lw=4); ax[0].set_aspect("equal"); ax[0].set(xlim=(-0.5, 11), ylim=(-1.2, 1.2), title="wake: blue clockwise, red counterclockwise")
ax[1].plot(t / per, cl, color=ORANGE, lw=3, label="vortex method"); ax[1].plot(t / per, np.real(exact * np.exp(2j * k * t)), "--", color=BLUE, label="Theodorsen"); ax[1].set(xlabel="periods", ylabel="$c_l$"); ax[1].legend(); plt.tight_layout(); plt.show()
""")
md(r"""
## 4. Graduate: thrust from plunging

$$\overline{c_t}=\pi(kh_0/b)^2|C|^2,\qquad\eta=\frac{F^2+G^2}{F}$$

We test the second formula with the power computed from the lift: $\overline{c_P}=-\overline{c_l\,\dot h}/V_\infty$.
""")
code(r"""
ks = np.linspace(0.01, 2, 200)
eta = np.abs(C(ks))**2 / C(ks).real
k, h0 = 0.3, 0.5
cl_hat = sum(lift(k, 0, h0)); p = np.linspace(0, 2 * np.pi, 2001)[:-1]
power = np.mean(np.real(cl_hat * np.exp(1j * p)) * k * h0 * np.sin(p))       # -dh/dt over V = k h0 sin
thrust = np.pi * (k * h0)**2 * abs(C(k))**2
print(f"thrust {thrust:.4f}, power {power:.4f}, efficiency {thrust/power:.3f}; from the formula {abs(C(k))**2/C(k).real:.3f}")
assert np.isclose(thrust / power, abs(C(k))**2 / C(k).real)
plt.plot(ks, eta, color=ORANGE, lw=2.5); plt.axhline(0.5, color=GRAY, ls="--"); plt.xlabel("$k$"); plt.ylabel(r"efficiency $\eta$"); plt.ylim(0, 1); plt.show()
""")
md(r"""
## 5. Exercises

1. Pitch by 5° about the quarter chord. Find the value of $k$ at which the lift is exactly in phase with $\alpha$.
2. Move the pitch axis to the three-quarter chord ($a=0.5$). Which term of the quasi-steady lift disappears? Test it with the vortex method.
3. Halve and double `dt` and `N` in the vortex method. Which of the two decides the error at the first moments of the sudden start?
4. Let the wake roll up at $h_0/b=1$ and $k=1$. By how much does the lift differ from the linear theory now?
5. *Graduate.* Fit three exponentials to $\Phi(s)$ from the vortex method and compare $C(k)$ from them with the exact function.
""")
