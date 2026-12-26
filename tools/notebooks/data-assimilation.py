md(r"""
# Digital twins and data assimilation in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/data-assimilation.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/ice-on-the-wing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The ensemble Kalman filter in a few lines
2. A twin of a wing with ice: three assumptions, three stories
3. A chaotic system with 40 variables
4. Few members: inflation and localization
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. The ensemble Kalman filter in a few lines

Every member $\boldsymbol x_j$ moves toward the reading $y$, which it sees with its own noise $e_j$:

$$\boldsymbol x_j\leftarrow\boldsymbol x_j+\boldsymbol K\left(y+e_j-h(\boldsymbol x_j)\right),\qquad\boldsymbol K=\frac{\text{cov}(\boldsymbol x,h)}{\text{var}(h)+\sigma^2}$$

We test it with the example of the notes, with many members: means $(10,4)$, $\text{var}(u)=4$, $\text{cov}(v,u)=2$. The reading $u=14$ with $\sigma=2$ must give the means $(12,5)$.
""")
code(r'''
def update(X, h, y, sigma, rng, weight=1.0):
    """X: members in rows. h: what the sensor would show for each member. weight: localization, one number per variable."""
    dX, dh = X - X.mean(0), h - h.mean(); S = dh @ dh / (len(X) - 1) + sigma**2
    K = weight * (dX.T @ dh) / (len(X) - 1) / S; e = sigma * rng.standard_normal(len(X)); e -= e.mean()
    return X + np.outer(y + e - h, K), (y - h.mean())**2 / S


rng = np.random.default_rng(1)
X = rng.multivariate_normal([10, 4], [[4, 2], [2, 1.5]], 200_000)
Y, _ = update(X, X[:, 0], 14, 2, rng)
print("new means", Y.mean(0).round(2), " new variance of u", Y[:, 0].var().round(2), "(exact 2)")
assert np.allclose(Y.mean(0), [12, 5], atol=0.03)
''')
md(r"""
## 2. A twin of a wing with ice

$c_l=a\,\alpha+b+e$. The lift slope $a$ falls from 5.0 to 3.5 between 200 s and 400 s. The error $b=0.02$ of the sensor is constant. We give the same readings to three twins with different assumptions about what may change.
""")
code(r'''
t = np.arange(1, 601); alpha = np.radians(4 + 0.5 * (np.sin(2 * np.pi * t / 23) + 0.5 * np.sin(2 * np.pi * t / 9.1)))
true = 5 - 1.5 * np.clip((t - 200) / 200, 0, 1); rng = np.random.default_rng(3); y = true * alpha + 0.02 + 0.02 * rng.standard_normal(600)


def twin(q_wing, q_sensor, m=200, seed=0):
    rng = np.random.default_rng(seed); X = np.c_[5 + 0.2 * rng.standard_normal(m), 0.05 * rng.standard_normal(m)]; out = []
    for al, c in zip(alpha, y):
        X = X + np.c_[q_wing * rng.standard_normal(m), q_sensor * rng.standard_normal(m)]
        X, r = update(X, X[:, 0] * al + X[:, 1], c, 0.02, rng); out.append([*X.mean(0), *X.std(0), r])
    return np.array(out).T


fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for name, q, c in (("the wing", (0.03, 0), ORANGE), ("the sensor", (0, 0.003), BLUE), ("nothing", (0, 0), GRAY)):
    a, b, sa, sb, r = twin(*q); ax[0].plot(t, a, color=c, label=name); ax[1].plot(t, b, color=c)
    ax[0].fill_between(t, a - 2 * sa, a + 2 * sa, color=c, alpha=0.12)
    print(f"may change: {name:10s} at 400 s a = {a[399]:.2f}, b = {b[399]:+.3f}; consistency 250-450 s: {r[250:450].mean():.1f}")
ax[0].plot(t, true, "k", lw=3); ax[1].axhline(0.02, color="k", lw=3); ax[0].legend(title="may change"); ax[0].set(xlabel="time, s", ylabel="lift slope a"); ax[1].set(xlabel="time, s", ylabel="sensor error b"); plt.tight_layout(); plt.show()
''')
md(r"""
The second twin is wrong, and its consistency number does not show it. A test can only find what disagrees with the readings.

## 3. A chaotic system with 40 variables

The model of Lorenz (1996) is a ring of 40 points, a caricature of the air around the Earth:

$$\frac{dx_i}{dt}=(x_{i+1}-x_{i-2})\,x_{i-1}-x_i+8$$

We read every second point every 0.05 time units with a noise of 1.
""")
code(r'''
def rhs(x):
    return (np.roll(x, -1, -1) - np.roll(x, 2, -1)) * np.roll(x, 1, -1) - x + 8


def step(x, h=0.0125):
    """Four small steps, together 0.05."""
    for _ in range(4):
        a = rhs(x); b = rhs(x + h / 2 * a); c = rhs(x + h / 2 * b); d = rhs(x + h * c); x = x + h / 6 * (a + 2 * b + 2 * c + d)
    return x


n, dist = 40, np.minimum(np.abs(np.arange(40)[:, None] - np.arange(40)), 40 - np.abs(np.arange(40)[:, None] - np.arange(40)))


def experiment(m, rho=1.0, width=np.inf, steps=400, seed=0):
    rng = np.random.default_rng(seed); x = 8 + rng.standard_normal(n)
    for _ in range(500): x = step(x)
    X, E, S = x + 2 * rng.standard_normal((m, n)), [], []
    for _ in range(steps):
        x = step(x); X = step(X); X = X.mean(0) + rho * (X - X.mean(0))
        for i in range(0, n, 2):
            X, _ = update(X, X[:, i], x[i] + rng.standard_normal(), 1, rng, np.exp(-(dist[i] / width)**2 / 2))
        E.append(np.sqrt(((X.mean(0) - x)**2).mean())); S.append(np.sqrt(X.var(0, ddof=1).mean()))
    return np.array(E), np.array(S)


for (m, rho, width), c, name in (((200, 1.02, np.inf), "k", "200 members"), ((20, 1.02, np.inf), RED, "20 members"), ((20, 1.05, 4), ORANGE, "20 members, localized")):
    E, S = experiment(m, rho, width); plt.plot(E, color=c, label=f"{name}: error {E[100:].mean():.2f}, spread {S[100:].mean():.2f}")
plt.xlabel("number of readings"); plt.ylabel("error of the mean"); plt.legend(); plt.show()
''')
md(r"""
With 20 members and no localization the filter loses the truth, and its small spread says that all is well. With localization the same 20 members do nearly as well as 200.

## 4. How much inflation, how much localization?
""")
code(r'''
rhos, widths = [1.0, 1.02, 1.05, 1.1, 1.2], [1, 2, 4, 8, 16]
M = np.array([[experiment(20, r, w, steps=250)[0][100:].mean() for w in widths] for r in rhos])
plt.imshow(M, cmap="viridis_r", vmax=2); plt.xticks(range(5), widths); plt.yticks(range(5), rhos); plt.grid(False)
for i in range(5):
    for j in range(5): plt.text(j, i, f"{M[i, j]:.2f}", ha="center", va="center", color="w")
plt.xlabel("width of the localization, points"); plt.ylabel("inflation"); plt.title("error with 20 members"); plt.show()
''')
md(r"""
## 5. Exercises

1. In part 2, let the wing **and** the sensor change. Then stop the motion of the aircraft. What happens to the bands?
2. Add a third twin parameter in part 2: a sudden failure of the sensor at 300 s. Can the consistency number of the last 20 s raise an alarm? How often does it raise a false one?
3. In part 3, read only every fourth point. Which width of the localization is best now?
4. Give the ensemble in part 3 a wrong model: 7.5 in place of 8. How do the best inflation and the consistency change?
5. *Graduate.* Add the unknown 8 to the state, and let the ensemble find it.
6. *Graduate.* Write the update without noise on the readings (a square-root filter), and compare the two for 10, 20 and 40 members.
""")
