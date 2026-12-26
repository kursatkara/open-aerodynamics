md(r"""
# Blade elements and tip loss, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/blade-element-theory.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/blade-design.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A blade element program
2. Twist
3. Comparison with a measured rotor
4. The figure of merit and the blade loading
5. A gust under the rotor
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. $x=r/R$, and all coefficients use the tip speed $\Omega R$ and the disk area $A$.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
""")
md(r"""
## 1. A blade element program

**Intuition first.** Each ring of the disk gives two answers for its thrust. The blade says: *more inflow, less angle of attack, less thrust*. The momentum law says: *more inflow, more thrust*. One value of the inflow satisfies both.

$$\underbrace{\tfrac{\sigma}{2}(x^2+\lambda^2)(c_l\cos\phi-c_d\sin\phi)}_{\text{blade}}=\underbrace{4F\lambda(\lambda-\lambda_c)\,x}_{\text{momentum}},\qquad F=\frac2\pi\arccos e^{-f},\quad f=\frac B2\,\frac{1-x}{x\sin\phi}$$

with $\phi=\arctan(\lambda/x)$ and $c_l=a(\theta-\phi)$. The left side falls with $\lambda$ and the right side rises, so a bracketing solver always finds the answer.
""")
code(r'''
def bemt(pitch, chord, B=2, a=5.7, cd=lambda cl: 0.012 + 0.012 * cl**2, lc=0.0, root=0.15, n=80, loss=True):
    """Rotor in hover or climb. pitch(x) in radians, chord(x) = c/R, lc = climb speed / tip speed."""
    x = root + (1 - root) * (np.arange(n) + 0.5) / n; dx = (1 - root) / n
    out = np.zeros((n, 5))                                   # inflow, dCT/dx, dCPi/dx, dCP0/dx, angle of attack
    for i, xi in enumerate(x):
        s = B * chord(xi) / np.pi

        def blade(l):
            phi = np.arctan2(l, xi); al = pitch(xi) - phi; cl = a * al; q = s / 2 * (xi**2 + l**2)
            return q * (cl * np.cos(phi) - cd(cl) * np.sin(phi)), q * cl * np.sin(phi) * xi, q * cd(cl) * np.cos(phi) * xi, al

        def F(l):
            return 2 / np.pi * np.arccos(np.exp(-B / 2 * (1 - xi) / (xi * np.sin(np.arctan2(l, xi))))) if loss else 1.0

        balance = lambda l: blade(l)[0] - 4 * F(l) * l * (l - lc) * xi
        lo = lc + 1e-7
        l = brentq(balance, lo, lc + 1) if balance(lo) > 0 else lo
        out[i] = (l, *blade(l))
    CT, CPi, CP0 = out[:, 1:4].sum(axis=0) * dx
    return dict(x=x, l=out[:, 0], dT=out[:, 1], al=out[:, 4], CT=CT, CPi=CPi, CP0=CP0, FM=max(CT, 0)**1.5 / np.sqrt(2) / (CPi + CP0))


r = bemt(lambda x: np.radians(10), lambda x: 0.12)
display(Math(rf"C_T={r['CT']:.4f},\quad C_P={r['CPi'] + r['CP0']:.5f},\quad \mathrm{{FM}}={r['FM']:.2f}"))
''')
md(r"""
## 2. Twist

The same thrust from blades with different twist. We choose the pitch at $0.75R$ so that $C_T=0.006$.
""")
code(r'''
def trimmed(twist, CT=0.006, chord=lambda x: 0.12, **kw):
    """Rotor with linear twist (degrees from hub to tip) and the wanted thrust."""
    run = lambda t: bemt(lambda x: np.radians(t - twist * (x - 0.75)), chord, **kw)
    return run(brentq(lambda t: run(t)["CT"] - CT, 1, 25, xtol=1e-3))


fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for tw, c in ((0, BLUE), (10, GREEN), (20, ORANGE)):
    r = trimmed(tw); k = r["CPi"] / (r["CT"]**1.5 / np.sqrt(2))
    ax[0].plot(r["x"], r["l"], color=c, lw=2.5, label=f"twist {tw}°"); ax[1].plot(r["x"], r["dT"], color=c, lw=2.5)
    print(f"twist {tw:2d}°: kappa = {k:.3f}, FM = {r['FM']:.3f}")
ax[0].set(xlabel="$r/R$", ylabel=r"$\lambda$"); ax[0].legend(); ax[1].set(xlabel="$r/R$", ylabel="$dC_T/dx$"); plt.show()
''')
md(r"""
## 3. Comparison with a measured rotor

F. X. Caradonna and C. Tung (NASA TM 81232, 1981): two untwisted blades, NACA 0012, $c/R=1/6$. The measured values are rounded and hold for low tip Mach numbers.
""")
code(r'''
data = {5: 0.0021, 8: 0.0046, 12: 0.0080}
th = np.linspace(1, 13, 25); rotor = dict(chord=lambda x: 1 / 6, root=0.17, cd=lambda cl: 0.011 + 0.01 * cl**2)
for loss, c, lab in ((False, GRAY, "without tip loss"), (True, BLUE, "with tip loss")):
    plt.plot(th, [bemt(lambda x: np.radians(t), loss=loss, **rotor)["CT"] for t in th], color=c, lw=2.5, label=lab)
plt.plot(list(data), list(data.values()), "o", color=ORANGE, ms=9, label="measured"); plt.xlabel("pitch, degrees"); plt.ylabel("$C_T$"); plt.legend(); plt.show()
for t, m in data.items():
    c = bemt(lambda x: np.radians(t), **rotor)["CT"]; print(f"{t:2d}°: computed {c:.4f}, measured {m:.4f}, {100 * (c / m - 1):+.0f}%")
''')
md(r"""
The theory gives too much thrust. The blades are short, and the tip vortex of one blade passes close below the next. Neither is part of the model. Compare rotors at the same thrust, not at the same pitch.

## 4. The figure of merit and the blade loading
""")
code(r'''
def merit(CTs, sigma=0.1, cd=0.012, kappa=1.15):
    CT = CTs * sigma; ideal = CT**1.5 / np.sqrt(2)
    return ideal / (kappa * ideal + sigma * cd / 8)


z = np.linspace(1e-3, 0.15, 200)
for cd, c in ((0.008, GREEN), (0.012, BLUE), (0.03, ORANGE)):
    plt.plot(z, merit(z, cd=cd), color=c, lw=2.5, label=f"$c_d$ = {cd}")
plt.xlabel(r"$C_T/\sigma$"); plt.ylabel("figure of merit"); plt.ylim(0, 0.9); plt.legend(); plt.show()
print("at 0.08:", [round(merit(0.08, cd=c), 2) for c in (0.008, 0.012, 0.03)])
''')
md(r"""
## 5. A gust under the rotor

A helicopter of 5000 kg hovers. An upward gust $w$ meets the disk. Two answers: the induced velocity has no time to change (fast gust), or it follows the momentum law $C_T=2\lambda_i(\lambda_i-w/\Omega R)$ (slow gust). We solve both without linearizing and compare with the formulas of the notes.
""")
code(r'''
rho, R, vt, W = 1.225, 7.5, 210.0, 5000 * 9.81
A = np.pi * R**2; sa = 4 * 0.45 / (np.pi * R) * 5.7; CT0 = W / (rho * A * vt**2); lh = np.sqrt(CT0 / 2)
th = 3 * (2 * CT0 / sa + lh / 2)
CT = lambda l: sa / 2 * (th / 3 - l / 2)
w = np.linspace(-5, 5, 41)
fast = np.array([CT(lh - q / vt) for q in w])
slow = np.array([CT(brentq(lambda li: CT(li - q / vt) - 2 * li * (li - q / vt), max(q / vt, 0) + 1e-9, 0.3) - q / vt) for q in w])
kN = rho * A * vt**2 / 1000
plt.plot(w, (fast - CT0) * kN, color=ORANGE, lw=3, label="fast gust"); plt.plot(w, (slow - CT0) * kN, color=BLUE, lw=3, label="slow gust")
f1, s1 = rho * A * vt * sa / 4 / 1000, rho * A * vt * 2 * sa * lh / (16 * lh + sa) / 1000
plt.plot(w, f1 * w, ":", color=GRAY); plt.plot(w, s1 * w, ":", color=GRAY); plt.xlabel("upward gust, m/s"); plt.ylabel("change of thrust, kN"); plt.legend(); plt.show()
print(f"per 1 m/s: fast {f1:.1f} kN, slow {s1:.1f} kN; the weight is {W / 1000:.0f} kN")
assert np.isclose(np.gradient((slow - CT0) * kN, w)[20], s1, rtol=0.01)
''')
md(r"""
## 6. Exercises

1. Replace the constant lift slope by a table with stall at $c_l=1.2$. At which $C_T/\sigma$ does the figure of merit begin to fall?
2. Build the optimum rotor: $c(x)=c_\text{tip}/x$ and $\theta(x)=\alpha_\text{best}+\lambda/x$. Compare its figure of merit with $[1+\frac{2}{3\lambda}\,c_d/c_l^*]^{-1}$. What does the tip loss cost?
3. Compare two blades with $c/R=0.2$ and four with $0.1$ at the same thrust.
4. A propeller of a drone flies along its axis with $\lambda_c=0.1$. Find the linear twist with the least power at $C_T=0.004$.
5. *Graduate.* Add the lag of the inflow, $\tau=\frac{2}{3\pi}R/v_h$, to part 5 and find the thrust in the gust $w=\sin\omega t$. Between which frequencies does the answer change from slow to fast?
""")
