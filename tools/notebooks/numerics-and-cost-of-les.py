# Cells of notebooks/numerics-and-cost-of-les.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Numerics and cost of LES with Python: waves on a grid, energy, time steps, the bill

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/numerics-and-cost-of-les.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/what-the-grid-sees.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The modified wavenumber of any difference formula
2. A wave packet that travels
3. Three forms of the convective term and their energy
4. The stable time step
5. The bill for a run, and a measured throughput
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import time

import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
""")

md(r"""
## 1. The modified wavenumber

**Intuition first.** A difference formula is a list of weights. Apply it to the wave $e^{ikx}$ and see which wavenumber comes out:

$$\frac{\partial u}{\partial x}\Big|_j\approx\frac1h\sum_ma_mu_{j+m},\qquad ik'h=\sum_ma_me^{imkh}.$$

The real part of $k'$ is the speed of the wave. A negative imaginary part damps it.
""")

code(r'''
SCHEMES = {
    "central, 2nd": {-1: -1 / 2, 1: 1 / 2},
    "central, 4th": {-2: 1 / 12, -1: -8 / 12, 1: 8 / 12, 2: -1 / 12},
    "upwind, 1st": {-1: -1, 0: 1},
    "upwind, 3rd": {-2: 1 / 6, -1: -1, 0: 1 / 2, 1: 1 / 3},
}


def modified(name, x):
    """k'h for x = kh. The compact scheme of Lele divides two sums."""
    x = np.asarray(x, dtype=float)
    if name == "compact, 6th":
        return (14 / 9 * np.sin(x) + np.sin(2 * x) / 18) / (1 + 2 / 3 * np.cos(x)) + 0j
    return sum(a * np.exp(1j * m * x) for m, a in SCHEMES[name].items()) / 1j


x = np.linspace(0, np.pi, 300)
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].plot(x, x, "--", color=GRAY, label="exact")
for name, c in (("central, 2nd", BLUE), ("central, 4th", GREEN), ("compact, 6th", ORANGE)):
    ax[0].plot(x, modified(name, x).real, color=c, lw=2.5, label=name)
for name, c in (("upwind, 1st", BLUE), ("upwind, 3rd", ORANGE)):
    ax[1].plot(x, -modified(name, x).imag, color=c, lw=2.5, label=name)
ax[0].set(xlabel="$kh$", ylabel="speed part of $k'h$")
ax[1].set(xlabel="$kh$", ylabel="damping part of $k'h$")
ax[0].legend()
ax[1].legend()
plt.show()

for name in ("central, 2nd", "central, 4th", "compact, 6th"):
    k = brentq(lambda q: modified(name, q).real / q - 0.99, 0.05, 2.5)
    print(f"{name}: {2 * np.pi / k:5.1f} cells per wave for a speed that is right to 1%")
''')

md(r"""
## 2. A wave packet that travels

Each Fourier mode moves with its own speed, so we can advance the packet exactly in time. What we see is the error in space alone.
""")

code(r'''
n, M, waves = 256, 8, 8
j = np.arange(n)
u0 = np.exp(-(((j - n / 2) / 14) ** 2) / 2) * np.cos(2 * np.pi * (j - n / 2) / M)
kh = 2 * np.pi * np.fft.rfftfreq(n)
L = waves * M                                             # distance in cells

fig, axes = plt.subplots(4, 1, figsize=(8, 8), sharex=True)
exact = np.fft.irfft(np.fft.rfft(u0) * np.exp(-1j * kh * L), n)
for ax, name in zip(axes, ("central, 2nd", "central, 4th", "compact, 6th", "upwind, 3rd")):
    u = np.fft.irfft(np.fft.rfft(u0) * np.exp(-1j * modified(name, kh) * L), n)
    ax.plot(j, exact, "--", color=GRAY, lw=1.2)
    ax.plot(j, u, color=ORANGE, lw=2)
    ax.set_title(f"{name}: largest value {u.max():.2f}", loc="left", fontsize=11)
axes[-1].set_xlabel("cell")
plt.tight_layout()
plt.show()
''')

md(r"""
## 3. Energy on the grid

The convective term of Burgers' equation is $u\,u_x$ or $(u^2/2)_x$. With $D=\sum u_j\,\delta_x(u^2/2)_j$ the energy $\sum u_j^2/2$ changes at the rate $+2D$ in the first form and $-D$ in the second. One third of the first plus two thirds of the second gives zero.
""")

code(r'''
def ddx(f, h):
    return (np.roll(f, -1) - np.roll(f, 1)) / (2 * h)


def burgers(advective, n=64, T=3.0, dt=0.01):
    """Central differences in space, four Runge-Kutta stages in time. advective = share of the form u u_x."""
    h = 2 * np.pi / n
    x = h * np.arange(n)
    u = np.sin(x) + 0.4 * np.sin(2 * x + 1)
    rhs = lambda u: -(advective * u * ddx(u, h) + (1 - advective) * ddx(u**2 / 2, h))
    energy = [np.sum(u**2)]
    for _ in range(round(T / dt)):
        a = rhs(u)
        b = rhs(u + dt / 2 * a)
        c = rhs(u + dt / 2 * b)
        d = rhs(u + dt * c)
        u = u + dt / 6 * (a + 2 * b + 2 * c + d)
        energy.append(np.sum(u**2))
        if energy[-1] > 10 * energy[0]:
            break
    return dt * np.arange(len(energy)), np.array(energy) / energy[0], x, u


fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for share, name, c in ((1, "$u\\,u_x$", RED), (0, "$(u^2/2)_x$", BLUE), (1 / 3, "skew-symmetric", ORANGE)):
    t, e, x, u = burgers(share)
    ax[0].plot(t, e, color=c, lw=2.5, label=name)
ax[1].plot(x, u, color=ORANGE, lw=1.5)
ax[0].set(xlabel="time", ylabel="energy / first value", ylim=(0, 2))
ax[1].set(xlabel="$x$", ylabel="$u$", title="skew-symmetric form at $t=3$")
ax[0].legend()
plt.show()
print(f"energy of the skew form at the end: {e[-1]:.6f}")
''')

md(r"""
The energy is right for the scheme and wrong for the flow. The true solution forms shocks, and they take energy out. The scheme cannot do this, so the energy piles up in waves two cells long. This is the place of a subgrid model.

## 4. The stable time step

A Runge–Kutta method multiplies a mode by $G(z)=\sum_{m\le s}z^m/m!$ with $z=-iUk'\Delta t$. It is stable where $|G|\le1$.
""")

code(r'''
def limit(stages):
    """The largest y with |G(-iy)| <= 1."""
    y = np.linspace(0.01, 4, 40000)
    G = np.ones_like(y, dtype=complex)
    term = np.ones_like(G)
    for m in range(1, stages + 1):
        term = term * (-1j * y) / m
        G = G + term
    return y[np.argmax(np.abs(G) > 1 + 1e-9) - 1]


x = np.linspace(0, np.pi, 20001)
for name in ("central, 2nd", "central, 4th", "compact, 6th"):
    top = modified(name, x).real.max()
    print(f"{name}: max k'h = {top:.2f}, CFL limit {limit(3) / top:.2f} (3 stages), {limit(4) / top:.2f} (4 stages)")
''')

md(r"""
## 5. The bill for a run

$$\text{GPU hours}=\frac{N\,(T/\Delta t)}{3600\,R}$$

$R$ has to be measured. As an example we time a simple three-dimensional update on the processor of this machine.
""")

code(r'''
def hours(cells, h, speed, T, R, cfl=1.0):
    steps = T * speed / (cfl * h)
    return steps, cells * steps / R / 3600


for a in (340, 100, 0):
    s, H = hours(50e6, 0.25, 15 + a, 600, 0.2e9)
    print(f"sound speed {a:3d} m/s: {s:9.0f} steps, {H:6.1f} GPU hours")


def update(u, c=0.1):
    """One explicit step of a scalar with central differences in three directions."""
    return u - c * sum(np.roll(u, -1, k) - np.roll(u, 1, k) for k in range(3))


for n in (32, 64, 128):
    u = np.random.default_rng(1).random((n, n, n), dtype=np.float32)
    update(u)
    t0 = time.perf_counter()
    steps = max(3, 3_000_000 // n**3)
    for _ in range(steps):
        u = update(u)
    print(f"{n}^3 cells: {n**3 * steps / (time.perf_counter() - t0) / 1e6:6.1f} million updates per second")
''')

md(r"""
The last numbers depend on the machine and change from run to run. This is one variable, one scheme and no pressure. A flow solver does ten to a hundred times as much work for each cell.

## 6. Exercises

**1. Your own scheme.** Find the five weights of a central scheme with fourth order at most, but with the smallest error of $k'h$ up to $kh=\pi/2$ (C. K. W. Tam and J. C. Webb, 1993, built one this way). How many cells per wave does it need for 1%?

**2. Numerical viscosity.** Compute $\nu_{\text{num}}/(Uh)$ of the third-order upwind scheme against the number of cells per wave. Where is it smaller than $(0.1h)^2|S|$ for $U=20$ m/s, $h=10$ mm, $|S|=200$ 1/s?

**3. A model in Burgers' equation.** Add $\nu_t=(C\,h)^2|u_x|$ to the skew form. Which $C$ makes the energy at $t=3$ equal to that of the solution with shocks? Find this from a run with 1000 cells and a first-order upwind flux.

**4. A GPU.** Choose a GPU runtime in Colab, replace NumPy by PyTorch tensors on the device, and time the update again. Try single and double precision, and grids from $64^3$ to $384^3$. Remember `torch.cuda.synchronize()` before you read the clock. When is the GPU not faster?
""")
