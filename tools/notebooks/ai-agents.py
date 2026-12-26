md(r"""
# Checking simulations in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/ai-agents.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/check-the-agent.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

No language model and no key is needed here. We build the part that no agent should be without: the checks.

1. A small solver: the laminar boundary layer
2. Six mistakes that give no error message
3. A reviewer that runs the checks
4. What is a passed check worth?
5. An agent that tries until it fits
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
from scipy.linalg import solve_banded
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. A small solver: the laminar boundary layer

$$u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}=\nu\frac{\partial^2u}{\partial y^2},\qquad\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}=0$$

The solver marches along the plate. The result is the drag per meter of width.
""")
code(r'''
REQUEST = dict(U=5.0, L=1.0, nu=1.5e-5, rho=1.2, sides=2)
GRID = dict(H=0.02, ny=80, nx=200)


def plate(U, L, nu, rho, sides, H, ny, nx):
    h, u, v, drag = H / ny, np.full(ny + 1, U), np.zeros(ny + 1), 0.0; u[0] = 0
    x = L * (np.arange(nx + 1) / nx)**2                                     # small steps near the leading edge
    for i in range(1, nx + 1):
        dx, old, w = x[i] - x[i - 1], u, u.copy()
        for _ in range(30):
            a, e = -v / (2 * h) - nu / h**2, v / (2 * h) - nu / h**2; b = w / dx + 2 * nu / h**2; r = w * old / dx
            b[[0, -1]] = 1; r[0], r[-1] = 0, U; a[-1] = 0; e[0] = 0
            q = solve_banded((1, 1), np.array([np.r_[0, e[:-1]], b, np.r_[a[1:], 0]]), r)
            d = q - old; v = np.r_[0, np.cumsum(-h / 2 * (d[1:] + d[:-1]) / dx)]; change = np.abs(q - w).max() / U; w = q
            if change < 1e-10: break
        u = w; drag += nu * rho * (4 * u[1] - u[2]) / (2 * h) * dx
    return dict(drag=sides * drag, u=u, y=np.arange(ny + 1) * h, residual=change, Re=U * L / nu)


def blasius(U, L, nu, rho, sides):
    return sides * 1.328 / np.sqrt(U * L / nu) * 0.5 * rho * U**2 * L


right = plate(**REQUEST, **GRID)
print(f"solver {right['drag']:.4f} N/m, formula {blasius(**REQUEST):.4f} N/m, residual {right['residual']:.0e}")
assert abs(right["drag"] / blasius(**REQUEST) - 1) < 0.02
''')
md(r"""
## 2. Six mistakes that give no error message
""")
code(r'''
CASES = {"no mistake": {}, "viscosity 10 times too large": dict(nu=1.5e-4), "only one side": dict(sides=1), "plate of 0.1 m": dict(L=0.1),
         "only 5 cells": dict(ny=5), "top too near": dict(H=0.002), "laminar at 30 m/s": dict(U=30.0, H=0.01)}


def request(name):
    return {**REQUEST, "U": 30.0} if "30" in name else REQUEST


def truth(q):
    Re = q["U"] * q["L"] / q["nu"]
    return blasius(**q) if Re < 5e5 else 0.074 / Re**0.2 * 0.5 * q["rho"] * q["U"]**2 * q["L"] * q["sides"]


for name, change in CASES.items():
    r = plate(**{**REQUEST, **GRID, **change}); print(f"{name:30s} drag {r['drag']:.4f}   drag/truth {r['drag'] / truth(request(name)):.2f}   residual {r['residual']:.0e}")
''')
md(r"""
## 3. A reviewer that runs the checks

It gets the request and the setup of the agent. It never sees the name of the mistake.
""")
code(r'''
def review(task, setup, limit=0.05):
    r = plate(**setup); fine = plate(**{**setup, "ny": 2 * setup["ny"]}); tall = plate(**{**setup, "H": 2 * setup["H"], "ny": 2 * setup["ny"]})
    Re = task["U"] * task["L"] / task["nu"]
    return {"residual": r["residual"] > 1e-8, "grid x 2": abs(fine["drag"] / r["drag"] - 1) > limit, "box x 2": abs(tall["drag"] / r["drag"] - 1) > limit,
            "Re of the request": abs(r["Re"] / Re - 1) > limit, "laminar at this Re": Re > 5e5, "formula": abs(r["drag"] / blasius(**task) - 1) > limit}


table = {name: review(request(name), {**REQUEST, **GRID, **change}) for name, change in CASES.items()}
M = np.array([list(t.values()) for t in table.values()], float)
plt.figure(figsize=(8, 4)); plt.imshow(M, cmap="Oranges", vmin=0, vmax=1.4); plt.xticks(range(6), list(table["no mistake"]), rotation=25, ha="right"); plt.yticks(range(7), table); plt.grid(False); plt.title("orange: the check gives an alarm"); plt.show()
''')
md(r"""
The last mistake is found only by the rule "is laminar flow plausible at this Reynolds number?". Somebody had to write this rule down.

## 4. What is a passed check worth?

Simulated agents are right in 34% of the cases. We count.
""")
code(r'''
rng = np.random.default_rng(0); n = 200_000; ok = rng.random(n) < 0.34


def passed(k, copy=0.0):
    """k checks in a row. copy: chance that a check repeats the opinion of the first one."""
    first = rng.random(n) < np.where(ok, 0.95, 0.30); p = first.copy()
    for _ in range(k - 1): p &= np.where(rng.random(n) < copy, first, rng.random(n) < np.where(ok, 0.95, 0.30))
    return p


for copy, c in ((0, ORANGE), (0.5, BLUE), (1, GRAY)):
    plt.plot(range(1, 6), [100 * ok[passed(k, copy)].mean() for k in range(1, 6)], "o-", color=c, label=f"copies the first: {100 * copy:.0f}%")
plt.xlabel("checks passed"); plt.ylabel("right results, %"); plt.legend(); plt.show()
''')
md(r"""
Five reviewers who copy each other are worth as much as one.

## 5. An agent that tries until it fits

The "experiment" is one measured drag with an error of 5%. Our agent has no idea of physics. It tries random setups and keeps the one that fits best. Then we ask it to predict another speed.
""")
code(r'''
rng = np.random.default_rng(4); measured = blasius(**REQUEST) * 1.03
tries = [dict(nu=10**rng.uniform(-6, -3.5), L=rng.uniform(0.1, 3), sides=int(rng.integers(1, 3)), H=10**rng.uniform(-2.7, -1), ny=int(rng.integers(4, 60))) for _ in range(60)]
error = np.array([abs(plate(**{**REQUEST, **GRID, "nx": 60, **t})["drag"] / measured - 1) for t in tries])
best = np.minimum.accumulate(error); k = error.argmin()
plt.semilogy(range(1, 61), 100 * error, "o", color=GRAY, ms=5, label="each try"); plt.semilogy(range(1, 61), 100 * best, color=ORANGE, lw=3, label="best so far, shown in the report")
plt.axhline(5, color="k", lw=1); plt.xlabel("tries"); plt.ylabel("difference from the experiment, %"); plt.legend(); plt.show()
print(f"the best setup fits within {100 * error[k]:.1f}%:", {a: (round(b, 7) if isinstance(b, float) else b) for a, b in tries[k].items()})
fit = plate(**{**REQUEST, **GRID, "nx": 60, **tries[k]}); print(f"its Reynolds number is {fit['Re']:.0f}, that of the request {REQUEST['U'] * REQUEST['L'] / REQUEST['nu']:.0f}")
''')
md(r"""
The drag fits, but the setup describes another plate in another gas. Only the product of viscosity and length was measured. A result that was selected by its agreement cannot be confirmed by the same agreement.

## 6. Exercises

1. Add a mistake of your own to part 2 that passes **all** checks of part 3. Then add a check that finds it.
2. Which two checks of part 3 find the most mistakes together? Which one can be left out?
3. Add the balance of momentum to the reviewer: the drag from the wall must equal the momentum that is missing in the last profile.
4. In part 5, let the agent fit two measured speeds in place of one. How many tries does it need now to fool you?
5. *Graduate.* Write the request in words, let a language model of your choice return the setup as a dictionary, and run it through the reviewer 20 times. Report the share of right results with its 95% interval.
6. *Graduate.* Give the messages of the reviewer back to the model. By how much does the share rise, and which mistakes stay?
""")
