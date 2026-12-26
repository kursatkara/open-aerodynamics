md(r"""
# Dynamic stall, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/dynamic-stall.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/dynamic-stall.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. From a steady lift curve to the point of separation
2. The model of Goman and Khrabrov: one equation
3. The model of Leishman and Beddoes, in a short form
4. A map of the damping: where does the air feed a vibration?
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. $s$ is the distance in half chords, $k=\omega c/(2V_\infty)$, and $\alpha=\bar\alpha+\alpha_1\sin ks$.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import curve_fit
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#2e7d4f", "#7d8894"
""")
md(r"""
## 1. From a lift curve to the point of separation

**Intuition first.** A stalled airfoil has a zone of slow air above its rear part. The farther forward this zone begins, the less lift is left. Kirchhoff's formula turns this into numbers:

$$c_l=2\pi\sin\alpha\left(\frac{1+\sqrt X}{2}\right)^2\quad\Longleftrightarrow\quad X=\left(2\sqrt{\frac{c_l}{2\pi\sin\alpha}}-1\right)^2$$

Below is a lift curve that we made up for practice: the published curve for a NACA 0012 at $M=0.3$ with random errors added. We find $X$ from it and fit two exponentials that meet at $\alpha_1$.
""")
code(r'''
def kirchhoff(X):
    return ((1 + np.sqrt(X)) / 2)**2


def X_steady(alpha, a1=15.25, S1=3.0, S2=2.3):
    """Steady point of separation, alpha in degrees."""
    a = np.abs(alpha)
    return np.where(a <= a1, 1 - 0.3 * np.exp((np.minimum(a, a1) - a1) / S1), 0.04 + 0.66 * np.exp((a1 - np.maximum(a, a1)) / S2))


rng = np.random.default_rng(3)
alpha = np.arange(2, 27, 1.0)
attached = 2 * np.pi * np.sin(np.radians(alpha))
cl = attached * kirchhoff(X_steady(alpha)) * (1 + 0.01 * rng.normal(size=alpha.size))      # "measured"

X = np.clip(2 * np.sqrt(np.clip(cl / attached, 0.25, 1)) - 1, 0, 1)**2
fit, _ = curve_fit(X_steady, alpha, X, p0=(14, 2, 2))
print("fitted a1, S1, S2:", fit.round(2), "  true: 15.25, 3.0, 2.3")

fig, ax = plt.subplots(1, 2, figsize=(11, 3.8)); a = np.linspace(0, 26, 300)
ax[0].plot(alpha, cl, "o", color=ORANGE); ax[0].plot(a, 2 * np.pi * np.sin(np.radians(a)) * kirchhoff(X_steady(a, *fit)), color=BLUE); ax[0].set(xlabel=r"$\alpha$, degrees", ylabel="$c_l$")
ax[1].plot(alpha, X, "o", color=ORANGE, label="from the data"); ax[1].plot(a, X_steady(a, *fit), color=BLUE, label="fit"); ax[1].set(xlabel=r"$\alpha$, degrees", ylabel="$X$"); ax[1].legend(); plt.show()
''')
md(r"""
## 2. One equation

$$\tau_1\frac{dX}{dt}+X=X_0(\alpha-\tau_2\dot\alpha)$$

Times are in $c/V_\infty$. We let `solve_ivp` march it until the cycles repeat.
""")
code(r'''
def goman(mean, amp, k, tau1=0.5, tau2=4.0, cycles=3, n=400):
    w = 2 * k                                                       # rad per c/V
    al = lambda t: mean + amp * np.sin(w * t)
    rate = lambda t: amp * w * np.cos(w * t)
    T = 2 * np.pi / w; t = np.linspace((cycles - 1) * T, cycles * T, n)
    sol = solve_ivp(lambda t, X: (X_steady(al(t) - tau2 * rate(t)) - X) / tau1, (0, cycles * T), [float(X_steady(mean))], t_eval=t, max_step=T / 400, rtol=1e-6)
    return al(t), sol.y[0], 2 * np.pi * np.sin(np.radians(al(t))) * kirchhoff(np.clip(sol.y[0], 0, 1))


a = np.linspace(0, 26, 300)
plt.plot(a, 2 * np.pi * np.sin(np.radians(a)) * kirchhoff(X_steady(a)), "--", color=GRAY, label="steady")
for k, c in ((0.02, BLUE), (0.05, GREEN), (0.1, ORANGE)):
    al, X, cl = goman(15, 10, k); plt.plot(al, cl, color=c, label=f"k = {k}"); print(f"k = {k}: largest lift {cl.max():.2f} at {al[cl.argmax()]:.1f} deg")
plt.xlabel(r"$\alpha$, degrees"); plt.ylabel("$c_l$"); plt.legend(); plt.show()
''')
code(r'''
# the stall delay of deep stall (Ayancik and Mulleners, 2022); r = alpha_dot c / (2 V), in radians
delay = lambda r: 0.0815 * r**(-7 / 9) + 4.24

c, V, rate = 0.3, 12.0, 100.0                                       # example 3
r = np.radians(rate) * c / 2 / V
dt = delay(r) * c / V
display(Math(rf"r={r:.4f},\quad\Delta t_{{ds}}={delay(r):.2f}\,c/V_\infty={dt:.3f}\ \text{{s}},\quad\dot\alpha\,\Delta t_{{ds}}={rate * dt:.1f}^\circ"))
''')
md(r"""
## 3. Delays and a vortex

The steps in each small interval $\Delta s$:

1. attached flow: angle at three quarters of the chord, Wagner's function, added mass,
2. first delay ($T_p$) gives $c_n'$; the steady curve gives a point of separation for it; second delay ($T_f$) gives $X$,
3. when $c_n'$ exceeds 1.45 a vortex starts; it stores the lift lost by separation, and fades with $T_v$,
4. the moment: separated flow and vortex have their centers of pressure farther back.
""")
code(r'''
A, B = np.array([0.165, 0.335]), np.array([0.0455, 0.3])
TP, TF, TV, TVL, CRIT = 1.7, 3.0, 6.0, 7.0, 1.45


def arm(X):
    """Moment about c/4 over the circulatory normal force."""
    return 0.0025 - 0.135 * (1 - X) + 0.04 * np.sin(np.pi * X**2)


def beddoes(mean, amp, k, cycles=4, n=720, vortex=True):
    ds = 2 * np.pi / k / n; R = np.pi / 180
    x, q_old, cnp, X = np.zeros(2), mean * R, 2 * np.pi * mean * R, float(X_steady(mean))
    lost, cv, tv, started, rows = 0.0, 0.0, -1.0, False, []
    for i in range(cycles * n):
        ph = 2 * np.pi * (i + 1) / n
        al, d, dd = (mean + amp * np.sin(ph)) * R, amp * R * k * np.cos(ph), -amp * R * k**2 * np.sin(ph)
        q = al + d; x = x * np.exp(-B * ds) + A * (q - q_old) * np.exp(-B * ds / 2); q_old = q
        att, mass = 2 * np.pi * (q - x.sum()), np.pi * d + np.pi / 2 * dd
        cnp += (att + mass - cnp) * (1 - np.exp(-ds / TP))
        X += (float(X_steady(np.degrees(cnp / 2 / np.pi))) - X) * (1 - np.exp(-ds / TF))
        if cnp > CRIT and not started and d > 0: started, tv = True, 0.0
        if cnp < CRIT: started = False
        if tv >= 0: tv += ds
        new = att * (1 - kirchhoff(X)); grow = new - lost; lost = new
        cv = cv * np.exp(-ds / TV) + (grow * np.exp(-ds / TV / 2) if vortex and 0 <= tv < TVL and grow > 0 else 0)
        if tv > 2 * TVL: tv = -1.0
        place = 0.2 * (1 - np.cos(np.pi * min(max(tv, 0) / TVL, 1)))
        cn = att * kirchhoff(X) + mass + cv
        cm = att * kirchhoff(X) * arm(X) - np.pi / 2 * (d + 0.375 * dd) - place * cv
        rows.append((np.degrees(al), cn, cm, X, cv))
    return np.array(rows[-n:]).T


def damping(al, cm, amp):
    a = np.radians(al); da = np.roll(a, -1) - np.roll(a, 1)
    return -np.sum(cm * da / 2) / (np.pi * np.radians(amp)**2)


fig, ax = plt.subplots(1, 2, figsize=(12, 4.2)); a = np.linspace(0, 26, 300); st = 2 * np.pi * np.sin(np.radians(a)) * kirchhoff(X_steady(a))
al, cn, cm, X, cv = beddoes(15, 10, 0.1); print(f"largest normal force {cn.max():.2f} at {al[cn.argmax()]:.1f} deg, smallest moment {cm.min():.3f}")
none = beddoes(15, 10, 0.1, vortex=False)
for x, y, z, s, t in ((ax[0], cn, none[1], st, "$c_n$"), (ax[1], cm, none[2], st * arm(X_steady(a)), "$c_m$")):
    x.plot(a, s, "--", color=GRAY, label="steady"); x.plot(al, z, color=BLUE, lw=1.5, label="no vortex"); x.plot(al, y, color=ORANGE, lw=2.5, label="with vortex"); x.set(xlabel=r"$\alpha$, degrees", ylabel=t)
ax[0].legend(); plt.show()
''')
md(r"""
## 4. A map of the damping

$$\zeta_a=-\frac1{\pi\alpha_1^2}\oint c_m\,d\alpha$$

First a test: without stall the model must give $\pi k/2$. Then the map for an amplitude of 3°. Blue is damped, red is fed by the air.
""")
code(r'''
for k in (0.05, 0.1, 0.2):
    al, cn, cm, *_ = beddoes(2, 2, k, n=360); z = damping(al, cm, 2)
    print(f"k = {k}: damping {z:.3f}, linear theory {np.pi * k / 2:.3f}"); assert abs(z - np.pi * k / 2) < 0.02

means, ks = np.arange(6, 22.1, 1.0), np.linspace(0.03, 0.24, 8)
Z = np.array([[damping(r[0], r[2], 3) for r in [beddoes(m, 3, k, cycles=3, n=240)]][0] for k in ks for m in means]).reshape(len(ks), len(means))
im = plt.pcolormesh(means, ks, Z, cmap="RdBu", vmin=-0.5, vmax=0.5, shading="gouraud"); plt.contour(means, ks, Z, [0], colors="k"); plt.colorbar(im, label=r"$\zeta_a$")
plt.xlabel("mean angle, degrees"); plt.ylabel("$k$"); plt.title("amplitude 3°, model"); plt.grid(False); plt.show()
''')
md(r"""
## 5. Exercises

1. In section 1, raise the random errors to 3%. Which of the three constants suffers most?
2. Set $\tau_1=4.24$ and $\tau_2$ from the delay relation. How do the loops of section 2 change?
3. Find the smallest amplitude at a mean angle of 12° and $k=0.1$ for which a vortex forms.
4. Repeat the map for an amplitude of 8°. Where did the region of negative damping go, and why?
5. *Graduate.* Give the angle of attack a random part with the Dryden spectrum of the section on gusts. How do single loops differ from the average over 50 cycles?
""")
