# Cells of notebooks/turbulent-boundary-layers.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Turbulent boundary layers in Python: law of the wall, plate, wall model

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/turbulent-boundary-layers.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A formula of one line for the mixing length gives the profile, the friction of a plate, and a model for the wall in large eddy simulations.

1. The law of the wall by integration
2. Friction of a plate from the profile
3. Roughness
4. A wall model for LES
5. Exercises
#setup
from scipy.optimize import brentq
#endsetup
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The law of the wall

Near the wall the total stress is constant and equal to $\tau_w$. It has a viscous and a turbulent part. With the mixing length of Prandtl and the damping of van Driest:

$$1=\frac{du^+}{dy^+}+(l^+)^2\left(\frac{du^+}{dy^+}\right)^2,\qquad l^+=\kappa y^+\left(1-e^{-y^+/26}\right)$$

**Intuition first.** At the wall there is no room for eddies, $l^+\to0$, and the slope is 1. Far from the wall the eddies carry all of the stress and the slope is $1/(\kappa y^+)$. Integration connects the two.
""")

code(r'''
K, A = 0.41, 26.0
yp = np.r_[0, np.geomspace(0.01, 1e7, 6000)]


def law(yp, K=K, A=A):
    l = K * yp * (1 - np.exp(-yp / A))
    slope = 2 / (1 + np.sqrt(1 + 4 * l**2))              # the root written without a difference of large numbers
    return np.r_[0, np.cumsum(0.5 * np.diff(yp) * (slope[1:] + slope[:-1]))]


up = law(yp)
B = np.interp(1000, yp, up) - np.log(1000) / K
print(f"the constant of the logarithmic law: B = {B:.2f}")
fig, ax = plt.subplots()
i = yp > 0.5
ax.semilogx(yp[i], up[i], color=ORANGE, lw=3, label="mixing length")
s = np.geomspace(0.5, 15, 50)
ax.semilogx(s, s, "--", color=BLUE, label="$u^+=y^+$")
s = np.geomspace(5, 1e4, 50)
ax.semilogx(s, np.log(s) / K + 5, "--", color=GRAY, label=r"$u^+=\ln y^+/0.41+5$")
ax.set(xlabel="$y^+$", ylabel="$u^+$", xlim=(0.5, 1e4), ylim=(0, 30))
ax.legend()
plt.show()
''')

md(r"""
**The difference at small Reynolds numbers.** The logarithm is a limit. It holds from about $y^+=30$ (some say 100) to $y=0.15\,\delta$. This range exists only if $\delta^+=Re_\tau$ is much larger than 200.

## 2. Friction of a plate

The outer part of the layer is described with the wake function of Coles:

$$u^+=\text{law}(y^+)+\frac{2\Pi}\kappa\sin^2\!\left(\frac{\pi y}{2\delta}\right),\qquad\Pi\approx0.55$$

For a chosen $Re_\tau=\delta u_\tau/\nu$ this gives $c_f=2/(u_e^+)^2$ and $\theta$. The momentum equation $dRe_\theta/dRe_x=c_f/2$ then gives the place on the plate.
""")

code(r'''
def layer(Rt, Pi=0.55):
    y = np.linspace(0, 1, 6001) ** 3                      # y/delta, dense at the wall
    u = np.interp(y * Rt, yp, up) + 2 * Pi / K * np.sin(np.pi * y / 2) ** 2
    ue = u[-1]
    ds = np.trapezoid(1 - u / ue, y)
    th = np.trapezoid(u / ue * (1 - u / ue), y)
    return 2 / ue**2, th * Rt * ue, ds / th               # cf, Re_theta, H


Rt = np.geomspace(150, 1e6, 80)
cf, Rth, H = np.array([layer(r) for r in Rt]).T
start = Rth[0] / (cf[0] / 2) * 0.8                        # the layer begins turbulent: a small estimate for the first station
Rx = start + np.r_[0, np.cumsum(np.diff(Rth) * 0.5 * (2 / cf[1:] + 2 / cf[:-1]))]
CF = 2 * Rth / Rx                                         # mean friction from the momentum thickness

fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].loglog(Rx, cf * 1000, color=ORANGE, lw=3, label="from the profile")
ax[0].loglog(Rx, 1000 * 0.0592 * Rx**-0.2, "--", color=GRAY, label=r"$0.0592\,Re_x^{-1/5}$")
ax[0].set(xlabel="$Re_x$", ylabel="$c_f$ x 1000")
ax[0].legend()
ax[1].semilogx(Rx, CF * 1000, color=ORANGE, lw=3, label="from the profile")
ax[1].semilogx(Rx, 1000 * 0.455 / np.log10(Rx) ** 2.58, "--", color=BLUE, label="Schlichting")
ax[1].semilogx(Rx, 1000 * 0.074 * Rx**-0.2, ":", color=GRAY, lw=2, label=r"$0.074\,Re_L^{-1/5}$")
ax[1].set(xlabel="$Re_L$", ylabel="$C_f$ x 1000", ylim=(1, 6))
ax[1].legend()
plt.tight_layout()
plt.show()
for r in (1e6, 1e7, 1e8, 1e9):
    print(f"Re_L = {r:.0e}: profile {np.interp(r, Rx, CF)*1e3:.2f}, Schlichting {455/np.log10(r)**2.58:.2f}, power law {74*r**-0.2:.2f}   H = {np.interp(r, Rx, H):.2f}")
''')

md(r"""
One profile law gives the friction at all Reynolds numbers. It agrees with Schlichting's formula within a few percent above $10^7$. At $10^6$ it is about 7% lower, because the wake of the profile is weaker there than the constant $\Pi$ says. The simple power law is good up to some $10^7$ and too low above.

## 3. Roughness

Sand of the height $k_s$ shifts the logarithm down. A formula by C. F. Colebrook joins the smooth and the rough wall:

$$\Delta u^+=\frac1\kappa\ln\left(1+0.3\,k_s^+\right)$$
""")

code(r'''
def cf_rough(Re_tau, ks_plus):
    ue = np.log(Re_tau) / K + 5 + 2 * 0.55 / K - np.log(1 + 0.3 * ks_plus) / K
    return 2 / ue**2


u_e, nu, delta = 240.0, 3.5e-5, 0.10                      # a wing in cruise
for ks in (0, 5e-6, 20e-6, 100e-6, 500e-6):
    f = lambda c: cf_rough(delta * u_e * np.sqrt(c / 2) / nu, ks * u_e * np.sqrt(c / 2) / nu) - c
    c = brentq(f, 5e-4, 2e-2)
    print(f"k_s = {ks*1e6:5.0f} um, k_s+ = {ks*u_e*np.sqrt(c/2)/nu:6.1f}: c_f = {c:.5f}")
''')

md(r"""
## 4. A wall model

A large eddy simulation at a high Reynolds number cannot resolve the streaks near the wall. It gives the velocity $\overline u$ at a point $y_m$ and needs the stress $\tau_w$. The logarithmic law is solved for $u_\tau$ with Newton's method.
""")

code(r'''
def wall_model(u, y, nu, ut=None, B=5.0, steps=6):
    ut = np.sqrt(nu * u / y) if ut is None else ut        # start: the sublayer
    history = [ut]
    for _ in range(steps):
        L = np.log(np.maximum(y * ut / nu, 11.0)) / K + B
        ut = ut - (ut * L - u) / (L + 1 / K)
        history.append(ut)
    return ut, history


ut, h = wall_model(30.0, 2e-3, 1.5e-5, ut=1.2)
print("example 7 of the notes:", np.round(h[:4], 4), " y+ =", round(2e-3 * ut / 1.5e-5))
''')

md(r"""
**A source of error that is easy to miss.** The first grid point of an LES is wrong itself, because the eddies there are as large as the grid. The model then receives a velocity that is too high and returns too much stress. This is called the *log-layer mismatch*. Taking the velocity from the third to fifth cell helps (S. Kawai and J. Larsson, 2012).

What happens if $y_m$ is not in the logarithmic layer? We feed the model with the exact profile from section 1.
""")

code(r'''
fig, ax = plt.subplots()
ym = np.geomspace(2, 3000, 60)
true = np.interp(ym, yp, up)                              # u+ for u_tau = 1 and nu = 1
for damp, c, name in ((False, BLUE, "logarithmic law"), (True, ORANGE, "integrated mixing length")):
    if damp:
        est = [brentq(lambda t: t * np.interp(t * y, yp, up) - u, 0.05, 20) for y, u in zip(ym, true)]
    else:
        est = [brentq(lambda t: t * (np.log(max(t * y, 1e-3)) / K + B) - u, np.exp(-K * B) / y * 1.0001, 50) for y, u in zip(ym, true)]
    ax.semilogx(ym, 100 * (np.array(est) ** 2 - 1), color=c, lw=2.5, label=name)
ax.set(xlabel="$y_m^+$ of the point that feeds the model", ylabel=r"error of $\tau_w$, %", ylim=(-60, 60))
ax.legend()
plt.show()
''')

md(r"""
Between $y^+=5$ and 30 the logarithm alone gives a stress that is too low. The integrated law is exact here by construction, at every height. In a real flow both fail near separation, because they know nothing about the pressure gradient.

**How many cells?** Resolving the wall costs cells in proportion to the area in wall units. A model needs cells in proportion to $\delta$.
""")

code(r'''
for Rc in (1e6, 1e7, 1e8):
    x = np.linspace(0.02, 1, 400)
    c = np.interp(x * Rc, Rx, cf, left=cf[0])
    d = 0.37 * x * (x * Rc) ** -0.2
    plus = Rc * np.sqrt(c / 2)                            # one chord in wall units
    resolved = np.trapezoid(plus**2 / (50 * 20), x) * 30  # 30 layers of cells near the wall, for a span of one chord
    modeled = np.trapezoid(20 * 20 / d**2, x) * 20        # 20 cells per delta in each direction
    print(f"Re_c = {Rc:.0e}: near the wall resolved {resolved:.1e} cells, with a wall model {modeled:.1e} cells")
''')

md(r"""
At $10^6$ the model saves nothing. At $10^8$ it saves a factor of about 200. The counts depend on the chosen cells and on where the turbulent layer begins, but the growth with $Re_c$ does not.

## 5. Exercises

**1. The constant of van Driest.** For which $A^+$ is $B=5.5$? What is the effect on $c_f$ at $Re_x=10^7$?

**2. A wrong $\kappa$.** Fit $\kappa$ to the profile between $y^+=30$ and 200, and between 200 and 2000. How far off is the first value? What does this say about simulations at low Reynolds number?

**3. A pressure gradient in the wall model.** Add $\frac{\nu}{\rho u_\tau^3}\frac{dp}{dx}\,y^+$ to the total stress in section 1. How does the profile change for a value of 0.005 of the factor?
""")
