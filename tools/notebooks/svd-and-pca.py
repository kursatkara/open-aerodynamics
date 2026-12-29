md(r"""
# SVD and PCA in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/svd-and-pca.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/pressure-modes.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The example by hand, checked
2. Airfoil pressures: how many patterns?
3. PCA: subtract the mean
4. Noise and the best threshold
5. A moving front
6. Exercises
""")
md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. The example by hand

**Intuition first.** A matrix maps the unit circle to an ellipse. The SVD finds the two perpendicular directions that become the axes of the ellipse:

$$\mathbf X=\mathbf U\boldsymbol\Sigma\mathbf V^{\mathsf T}=\sum_j\sigma_j\boldsymbol u_j\boldsymbol v_j^{\mathsf T}$$
""")
code(r"""
X = np.array([[4.0, 0.0], [3.0, 5.0]])
U, s, Vt = np.linalg.svd(X)
X1 = s[0] * np.outer(U[:, 0], Vt[0])
print("singular values", s, " by hand:", np.sqrt([40, 10]))
print("rank-1 approximation\n", X1)
print("relative error", np.linalg.norm(X - X1) / np.linalg.norm(X), "=", s[1] / np.linalg.norm(X))
assert np.allclose(X1, [[2, 2], [4, 4]])

t = np.linspace(0, 2 * np.pi, 200)
circle = np.array([np.cos(t), np.sin(t)])
fig, axes = plt.subplots(1, 2, figsize=(9, 4))
axes[0].plot(*circle, color=GRAY); axes[1].plot(*(X @ circle), color=GRAY)
for j, c in enumerate([ORANGE, BLUE]):
    axes[0].annotate("", Vt[j], (0, 0), arrowprops=dict(color=c, width=2)); axes[1].annotate("", s[j] * U[:, j], (0, 0), arrowprops=dict(color=c, width=2))
axes[0].set_title(r"$\mathbf{v}_1,\ \mathbf{v}_2$"); axes[1].set_title(r"$\sigma_1\mathbf{u}_1,\ \sigma_2\mathbf{u}_2$")
for a in axes: a.set_aspect("equal")
plt.show()
""")
md(r"""
## 2. Airfoil pressures: how many patterns?

We need the pressure on an airfoil at many angles of attack. The function below is a panel method with vortex strengths that vary linearly along each panel. The Kutta condition closes the system. It solves the flow for $\alpha=0^\circ$ and $\alpha=90^\circ$ only. Every other angle is a combination of the two:

$$\frac{V(s,\alpha)}{V_\infty}=a(s)\cos\alpha+b(s)\sin\alpha,\qquad C_p=1-\left(\frac V{V_\infty}\right)^2$$
""")
code(r'''
def naca4(m, p, t, n=100):
    """Points around a NACA 4-digit airfoil, from the trailing edge along the lower side to the nose and back."""
    x = (1 + np.cos(np.linspace(0, np.pi, n // 2 + 1))) / 2
    yt = 5 * t * (0.2969 * np.sqrt(x) - 0.126 * x - 0.3516 * x**2 + 0.2843 * x**3 - 0.1036 * x**4)
    yc = np.where(x < p, m / p**2 * (2*p*x - x**2), m / (1-p)**2 * (1 - 2*p + 2*p*x - x**2)) if m else 0 * x
    dy = np.where(x < p, 2*m / p**2 * (p - x), 2*m / (1-p)**2 * (p - x)) if m else 0 * x
    a = np.arctan(dy)
    low, up = np.array([x + yt*np.sin(a), yc - yt*np.cos(a)]), np.array([x - yt*np.sin(a), yc + yt*np.cos(a)])
    return np.hstack([low, up[:, -2::-1]])


def panel_speeds(P):
    """Speed along each panel for a stream along x (first column) and along y (second column)."""
    d = np.diff(P, axis=1); S = np.hypot(*d); tau = d / S; n = np.array([-tau[1], tau[0]]); mid = (P[:, 1:] + P[:, :-1]) / 2
    N = S.size
    # middle of panel i in the axes of panel j
    r = mid[:, :, None] - P[:, None, :-1]
    x, y = np.einsum("kij,kj->ij", r, tau), np.einsum("kij,kj->ij", r, n)
    y[np.diag_indices(N)] = 1e-14                               # the outer side of the panel itself
    F = 0.5 * np.log((x**2 + y**2) / ((x - S)**2 + y**2))
    G = np.arctan2(y, x - S) - np.arctan2(y, x)
    # velocity (u, v) in the axes of the panel, times 2 pi, for a clockwise vortex sheet of strength 1 and of strength x/S
    u0, v0 = G, -F
    u1, v1 = (x * G - y * F) / S, (S - x * F - y * G) / S
    parts = [(u0 - u1, v0 - v1), (u1, v1)]                      # strength 1 at the first end, at the second end
    An, At = np.zeros((N, N + 1)), np.zeros((N, N + 1))
    for k in (0, 1):
        u, v = parts[k]
        vel = (u * tau[:, None, :] + v * n[:, None, :]) / (2 * np.pi)
        An[:, k:N + k] += np.einsum("kij,ki->ij", vel, n); At[:, k:N + k] += np.einsum("kij,ki->ij", vel, tau)
    kutta = np.zeros(N + 1); kutta[[0, -1]] = 1
    g = np.linalg.solve(np.vstack([An, kutta]), np.vstack([-n.T, [0, 0]]))
    return mid, At @ g + tau.T, g, S


P = naca4(0.02, 0.4, 0.12)
mid, V, g, S = panel_speeds(P)
alpha = np.deg2rad(np.arange(-4, 13))
Cp = 1 - (V @ np.array([np.cos(alpha), np.sin(alpha)]))**2                         # 100 points x 17 angles
gamma = g @ np.array([np.cos(alpha), np.sin(alpha)])
cl = 2 * np.sum(S[:, None] * (gamma[1:] + gamma[:-1]) / 2, axis=0)
print(f"matrix {Cp.shape},  c_l at 4 degrees = {cl[8]:.3f}  (thin airfoil theory 0.667, thickness adds about 9%)")
''')
code(r"""
U, s, Vt = np.linalg.svd(Cp, full_matrices=False)
print("singular values", np.round(s[:5], 6))
print("share of the squares, %", np.round(100 * s[:3]**2 / np.sum(s**2), 2))
assert s[3] < 1e-10 * s[0]                                     # the rank is three

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
j = 14                                                         # 10 degrees
for r, c in [(1, GRAY), (2, BLUE), (3, ORANGE)]:
    ax.plot(mid[0], (U[:, :r] * s[:r]) @ Vt[:r, j], color=c, label=f"r = {r}")
ax.plot(mid[0], Cp[:, j], "k.", ms=4, label="data"); ax.invert_yaxis(); ax.set(xlabel="x/c", ylabel="$C_p$", title="NACA 2412 at 10 degrees"); ax.legend()
ax2.semilogy(np.arange(1, 18), s, "o", color=ORANGE); ax2.set(xlabel="number j", ylabel=r"$\sigma_j$"); plt.show()
""")
md(r"""
Three patterns, because

$$C_p=\left(1-\frac{a^2+b^2}2\right)-\frac{a^2-b^2}2\cos2\alpha-ab\sin2\alpha$$

We check that the rows of $\mathbf V^{\mathsf T}$ are combinations of $1$, $\cos2\alpha$ and $\sin2\alpha$.
""")
code(r"""
B = np.column_stack([np.ones_like(alpha), np.cos(2*alpha), np.sin(2*alpha)])
fit, *_ = np.linalg.lstsq(B, Vt[:3].T, rcond=None)
print("largest difference", np.abs(B @ fit - Vt[:3].T).max())
assert np.allclose(B @ fit, Vt[:3].T, atol=1e-8)
""")
md(r"""
## 3. PCA: subtract the mean

PCA is the SVD of $\mathbf X'=\mathbf X-\bar{\boldsymbol x}\boldsymbol 1^{\mathsf T}$. The variances are $\sigma_j^2/(n-1)$, the eigenvalues of the covariance matrix. The scores $\sigma_j\boldsymbol v_j^{\mathsf T}$ are the coordinates of each case.
""")
code(r"""
mean = Cp.mean(axis=1, keepdims=True)
Up, sp, Vp = np.linalg.svd(Cp - mean, full_matrices=False)
mu = np.linalg.eigvalsh(np.cov(Cp))[::-1]
print("variances", np.round(sp[:3]**2 / (len(alpha) - 1), 4), " eigenvalues of the covariance matrix", np.round(mu[:3], 4))
print("share of the variance, %", np.round(100 * sp[:2]**2 / np.sum(sp**2), 1))
assert np.allclose(sp[:2]**2 / 16, mu[:2])

scores = sp[:2, None] * Vp[:2]
plt.plot(*scores, "o-", color=ORANGE)
for k in range(0, 17, 4): plt.annotate(f"{np.rad2deg(alpha[k]):.0f}°", scores[:, k], textcoords="offset points", xytext=(6, 6))
plt.xlabel("score 1"); plt.ylabel("score 2"); plt.title("17 pressure curves as 17 points on an arc of an ellipse"); plt.show()

# principal axes of velocity fluctuations (example 2)
w, Q = np.linalg.eigh(np.array([[4, -1.2], [-1.2, 1]]))
theta = np.rad2deg(np.arctan(Q[1, 1] / Q[0, 1]))
display(Math(rf"\mu_1={w[1]:.2f},\quad\mu_2={w[0]:.2f},\quad\theta={theta:.1f}^\circ"))
""")
md(r"""
## 4. Noise and the best threshold

Noise is spread over all patterns, the signal over three. For independent errors of the standard deviation $s$ the best threshold (Gavish and Donoho, 2014) is

$$\tau=\omega(\beta)\sqrt m\,s,\qquad\omega(\beta)=\sqrt{2(\beta+1)+\frac{8\beta}{\beta+1+\sqrt{\beta^2+14\beta+1}}},\qquad\beta=\frac nm$$
""")
code(r"""
def threshold(m, n, noise):
    b = n / m
    return np.sqrt(2*(b+1) + 8*b / (b + 1 + np.sqrt(b*b + 14*b + 1))) * np.sqrt(m) * noise

rng = np.random.default_rng(0)
m, n = Cp.shape
noise = 0.2
errors, kept = [], []
for trial in range(200):
    U, s, Vt = np.linalg.svd(Cp + noise * rng.standard_normal((m, n)), full_matrices=False)
    errors.append([np.sqrt(np.mean(((U[:, :r] * s[:r]) @ Vt[:r] - Cp)**2)) for r in range(1, n + 1)])
    kept.append(np.sum(s > threshold(m, n, noise)))
errors = np.mean(errors, axis=0)
print(f"threshold {threshold(m, n, noise):.2f}, largest singular value of pure noise about {noise*(np.sqrt(m)+np.sqrt(n)):.2f}")
print("rank found in 200 trials:", dict(zip(*[a.tolist() for a in np.unique(kept, return_counts=True)])))
print(f"error: data {errors[-1]:.3f}, three modes {errors[2]:.3f}")
assert errors.argmin() == 2

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
ax.semilogy(np.arange(1, n+1), s, "o", color="black"); ax.axhline(threshold(m, n, noise), color=RED, ls="--", label="threshold"); ax.set(xlabel="number j", ylabel=r"$\sigma_j$"); ax.legend()
ax2.plot(np.arange(1, n+1), errors, "o-", color=ORANGE); ax2.axhline(noise, color=GRAY, ls="--", label="noise"); ax2.set(xlabel="rank r", ylabel="error against the true pressure"); ax2.legend(); plt.show()
""")
md(r"""
## 5. A moving front

One shape at many positions. The thinner the front, the more modes.
""")
code(r"""
x = (np.arange(200) + 0.5) / 200
c = 0.2 + 0.6 * np.arange(60) / 59
for w, color in [(0.1, BLUE), (0.03, ORANGE), (0.003, RED)]:
    F = 0.5 * (1 + np.tanh((x[:, None] - c) / w))
    s = np.linalg.svd(F - F.mean(axis=1, keepdims=True), compute_uv=False)
    need = np.searchsorted(np.cumsum(s**2) / np.sum(s**2), 0.99) + 1
    plt.semilogy(np.arange(1, 31), s[:30] / s[0], color=color, label=f"width {w}: {need} modes for 99%")
plt.ylim(1e-6, 2); plt.xlabel("number j"); plt.ylabel(r"$\sigma_j/\sigma_1$"); plt.legend(); plt.show()

# shifted into a common frame, one pattern is left
w = 0.03
xi = np.linspace(-0.2, 0.2, 100)
aligned = np.array([np.interp(ck + xi, x, 0.5 * (1 + np.tanh((x - ck) / w))) for ck in c]).T
s = np.linalg.svd(aligned, compute_uv=False)
print("after the shift, sigma_2/sigma_1 =", f"{s[1]/s[0]:.1e}")
""")
md(r"""
## 6. Exercises

**1.** Repeat section 2 for a NACA 0012 with angles that are symmetric about zero. Which modes are the same on the upper and the lower side, and which have opposite signs?

**2.** Keep the lower half of the angles for the SVD and rebuild the pressures of the upper half with these modes. How large is the error with three modes, and why? What would happen in a real flow with stall?

**3.** Add a constant error to one column only, as if the reference pressure had been wrong in one run. Which singular value shows it?

**4. Graduate.** Replace the independent noise by noise with a correlation between neighboring points (filter it along the chord). Compare the largest singular value of the noise with $s(\sqrt m+\sqrt n)$.

**5. Graduate.** Let the singular values of the front for $w\to0$ fall as $\sigma_j\propto j^{-q}$. Find $q$ from a fit, with 1000 points and 500 positions, and compare it with the coefficients of the Fourier series of a step.

<details><summary><b>Expected numbers</b></summary>

1. With angles from −8° to 8° and no mean subtracted, mode @@one.opp@@ has opposite signs on the two sides. It is the lift, with @@one.share@@% of the squares. Modes @@one.same@@ are the same on both sides: they come from the thickness and from $\cos2\alpha$.
2. Modes from −4° to 4°, tested on 5° to 12°: with three modes the error is zero up to rounding, because the rank is three for all angles. With two modes it is @@two.a@@%. In a real flow stall is a new pattern. No snapshot of the attached flow contains it, so more modes do not help.
3. With 0.1 added to the run at 4°, the fourth singular value rises from zero to @@three.a@@. The others change little. A wrong reference pressure is a pattern of its own.
4. For the standard deviation 1 the formula gives @@four.a@@, and independent noise @@four.b@@ on average. Noise averaged over five neighbors and scaled to the same standard deviation gives @@four.c@@. A threshold for independent noise then keeps too many modes.
5. $q=@@five.q@@$, from the values 3 to 30. The Fourier coefficients of a step also fall as $1/j$.

</details>
""")
code("# Your work")
