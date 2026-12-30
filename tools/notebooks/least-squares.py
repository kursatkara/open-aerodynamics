md(r"""
# Least squares in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/least-squares.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/curve-fitting.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A lift slope, by hand and by library
2. How uncertain is it?
3. A drag polar: which degree?
4. Condition numbers: why nobody solves the normal equations
5. Ridge regression
6. Exercises
""")
md(r"""
## 0. Setup and data

Colab already has these packages. The commented line installs the versions this notebook was tested with. The data are the NACA 0012 at a Reynolds number of 6 million (C. L. Ladson, NASA TM 4074, 1988), as given by NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html). The file has two points at almost zero angle, and we use one of them, at −0.01°.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"

# angle of attack in degrees, c_l, c_d
ladson = np.array([[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [2.15, 0.2236, 0.00823],
                   [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175],
                   [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628],
                   [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519]])
alpha, cl, cd = ladson.T
counts = 1e4 * cd                    # one drag count is 0.0001
""")
md(r"""
## 1. A lift slope

**Intuition first.** Each measurement is one equation, $c_0+c_1\alpha_i=c_{l,i}$. Two unknowns cannot satisfy seven equations, so we ask for the smallest sum of squared residuals. At the minimum the residual vector is perpendicular to the columns of $\mathbf A$:

$$\mathbf A^{\mathsf T}(\boldsymbol y-\mathbf A\hat{\boldsymbol c})=\boldsymbol 0\quad\Rightarrow\quad\mathbf A^{\mathsf T}\mathbf A\,\hat{\boldsymbol c}=\mathbf A^{\mathsf T}\boldsymbol y$$
""")
code(r"""
linear = alpha < 8.2                                  # attached flow
x, y = alpha[linear], cl[linear]
A = np.column_stack([np.ones_like(x), x])

c_normal = np.linalg.solve(A.T @ A, A.T @ y)          # the normal equations
Q, R = np.linalg.qr(A)
c_qr = np.linalg.solve(R, Q.T @ y)                    # the QR factorization
c_lib, *_ = np.linalg.lstsq(A, y, rcond=None)         # the library: SVD
r = y - A @ c_lib

print("normal equations", c_normal, "\nQR              ", c_qr, "\nlstsq           ", c_lib)
print("A^T r =", A.T @ r, " (zero up to rounding)")
display(Math(rf"\frac{{dc_l}}{{d\alpha}}={c_lib[1]:.4f}\text{{ per degree}}={np.rad2deg(c_lib[1]):.3f}\text{{ per radian}},\qquad 2\pi={2*np.pi:.3f}"))
assert np.allclose(c_normal, c_lib) and np.allclose(c_qr, c_lib)
""")
md(r"""
## 2. How uncertain is it?

$$s^2=\frac{\lVert\boldsymbol r\rVert^2}{m-p},\qquad\operatorname{cov}(\hat{\boldsymbol c})=s^2(\mathbf A^{\mathsf T}\mathbf A)^{-1}$$

We test the formula with an experiment that no wind tunnel can offer: 20,000 repeated tests with known random errors.
""")
code(r"""
m, p = A.shape
s = np.sqrt(r @ r / (m - p))
cov = s**2 * np.linalg.inv(A.T @ A)
se = np.sqrt(np.diag(cov))
t95 = stats.t.ppf(0.975, m - p)
print(f"slope = {c_lib[1]:.4f} +- {t95*se[1]:.4f} per degree (95%),  s = {s:.4f}")

rng = np.random.default_rng(1)
repeats = A @ c_lib + s * rng.standard_normal((20000, m))        # the same test, 20,000 times
slopes = np.linalg.lstsq(A, repeats.T, rcond=None)[0][1]
print(f"standard deviation of 20,000 slopes: {slopes.std():.6f},  formula: {se[1]:.6f}")
assert abs(slopes.std() / se[1] - 1) < 0.03

plt.hist(slopes, bins=60, density=True, color=BLUE, alpha=0.5, label="repeated tests")
g = np.linspace(slopes.min(), slopes.max(), 200)
plt.plot(g, stats.norm.pdf(g, c_lib[1], se[1]), color=ORANGE, lw=2.5, label="formula")
plt.axvline(2 * np.pi * np.pi / 180, color=GRAY, ls="--", label=r"$2\pi$ per radian")
plt.xlabel("lift slope per degree"); plt.legend(); plt.show()
""")
md(r"""
The interval is narrow, and $2\pi$ lies outside of it. This is no contradiction: the interval contains only random scatter. The airfoil has thickness and a boundary layer, and the tunnel has corrections.

## 3. A drag polar: which degree?

A polynomial of a higher degree always comes closer to the points it was fitted to. **Leave one out** asks the better question: how well does it predict a point that it has not seen?
""")
code(r'''
def fit(x, y, degree, lam=0.0):
    """Polynomial in z in [-1, 1]. Returns a prediction function, both errors and the coefficients. lam penalizes all but the constant."""
    a, b = (x.max() + x.min()) / 2, (x.max() - x.min()) / 2
    V = lambda x: np.vander((np.asarray(x) - a) / b, degree + 1, increasing=True)
    A, P = V(x), np.diag([0.0] + [lam] * degree)
    M = np.linalg.solve(A.T @ A + P, A.T)
    c = M @ y
    r, h = y - A @ c, np.einsum("ij,ji->i", A, M)               # residuals and leverages
    return (lambda x: V(x) @ c), np.sqrt(np.mean(r**2)), np.sqrt(np.mean((r / (1 - h))**2)), c


def leave_one_out(x, y, degree):
    """The same error by really leaving out each point (same scaling of x)."""
    a, b = (x.max() + x.min()) / 2, (x.max() - x.min()) / 2
    e = []
    for i in range(len(x)):
        keep = np.arange(len(x)) != i
        c = np.linalg.lstsq(np.vander((x[keep] - a) / b, degree + 1), y[keep], rcond=None)[0]
        e.append(y[i] - np.vander([(x[i] - a) / b], degree + 1) @ c)
    return np.sqrt(np.mean(np.square(e)))


use = alpha < 12.5
x, y = cl[use], counts[use]
degrees = np.arange(8)
errors = np.array([fit(x, y, d)[1:3] for d in degrees])
print("degree   at the points   leave one out   (really left out)")
for d in degrees:
    print(f"{d:4d} {errors[d,0]:13.1f} {errors[d,1]:15.1f} {leave_one_out(x, y, d):15.1f}")
assert np.allclose(errors[:, 1], [leave_one_out(x, y, d) for d in degrees], rtol=1e-5)

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
g = np.linspace(-0.55, 1.6, 300)
for d, color in [(1, GRAY), (2, ORANGE), (7, BLUE)]:
    ax.plot(g, fit(x, y, d)[0](g), color=color, lw=2, label=f"degree {d}")
ax.plot(x, y, "o", color="black", label="used"); ax.plot(cl[~use], counts[~use], "o", color="black", mfc="white", label="left out")
ax.set(xlabel="$c_l$", ylabel="drag, counts", ylim=(60, 220)); ax.legend()
ax2.semilogy(degrees, errors[:, 0], "o-", color=BLUE, label="at the points"); ax2.semilogy(degrees, errors[:, 1], "s--", color=RED, label="leave one out")
ax2.set(xlabel="degree", ylabel="error, counts"); ax2.legend(); plt.show()
''')
md(r"""
## 4. Condition numbers

$\kappa(\mathbf A^{\mathsf T}\mathbf A)=\kappa(\mathbf A)^2$. We fit a polynomial to data that come from a polynomial, so the exact coefficients are known, and see how many digits survive.
""")
code(r"""
xx = np.linspace(8, 12, 60)                                    # angles from 8 to 12 degrees, not centered
print("degree   kappa(A)    error, normal equations    error, QR    kappa with x mapped to [-1, 1]")
for d in range(1, 7):
    V = np.vander(xx, d + 1, increasing=True)
    exact = np.ones(d + 1)
    yy = V @ exact
    q, r_ = np.linalg.qr(V)
    e1 = np.abs(np.linalg.solve(V.T @ V, V.T @ yy) - 1).max()
    e2 = np.abs(np.linalg.solve(r_, q.T @ yy) - 1).max()
    print(f"{d:4d} {np.linalg.cond(V):12.1e} {e1:18.1e} {e2:18.1e} {np.linalg.cond(np.vander((xx-10)/2, d+1)):20.1f}")
""")
md(r"""
## 5. Ridge regression

$$\min_{\boldsymbol c}\lVert\boldsymbol y-\mathbf A\boldsymbol c\rVert^2+\lambda\lVert\boldsymbol c\rVert^2$$

A price on large coefficients calms the polynomial of degree 7.
""")
code(r"""
lams = np.logspace(-6, 2, 81)
E = np.array([fit(x, y, 7, l)[1:3] for l in lams])
best = lams[E[:, 1].argmin()]
print(f"best lambda = {best:.1e}: leave-one-out error {E[:,1].min():.1f} counts (degree 7 without penalty {errors[7,1]:.0f}, parabola {errors[2,1]:.1f})")

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
ax.loglog(lams, E[:, 0], color=BLUE, label="at the points"); ax.loglog(lams, E[:, 1], "--", color=RED, label="leave one out"); ax.axvline(best, color=GRAY, ls=":")
ax.set(xlabel=r"$\lambda$", ylabel="error, counts"); ax.legend()
for l, color, name in [(0, GRAY, "no penalty"), (best, ORANGE, "best penalty"), (100, BLUE, r"$\lambda=100$")]:
    ax2.plot(g, fit(x, y, 7, l)[0](g), color=color, label=name)
ax2.plot(x, y, "o", color="black"); ax2.set(xlabel="$c_l$", ylabel="drag, counts", ylim=(60, 160)); ax2.legend(); plt.show()
""")
md(r"""
## 6. Exercises

**1.** Fit the drag polar with $c_d=c_{d,0}+k\,c_l^2$, without the linear term. How do the standard errors of $c_{d,0}$ and $k$ change, and why?

**2.** Add the points up to stall. Find the best degree by leave-one-out. Plot the residuals of the parabola against $c_l$ and describe their pattern.

**3.** Give each point a random error in $\alpha$ of $0.3^\circ$ and fit the lift slope 5,000 times. Is the mean slope right? Compare with the factor $1/(1+\sigma_x^2/s_x^2)$ of the notes.

**4. Graduate.** Replace one drag value by an outlier. Write Huber's method as repeated weighted least squares and compare it with the ordinary fit.

**5. Graduate.** Show with the SVD of $\mathbf A$ that ridge regression multiplies the solution in each singular direction by $\sigma_j^2/(\sigma_j^2+\lambda)$, and check it numerically.

<details><summary><b>Expected numbers</b></summary>

1. In drag counts. With the linear term: $c_{d,0}=@@one.a@@$, $k=@@one.b@@$, and the linear coefficient is $@@one.e@@$, so it cannot be told from zero. Without it: $c_{d,0}=@@one.c@@$, $k=@@one.d@@$. The error of $k$ becomes much smaller, because $c_l$ and $c_l^2$ are correlated in these data. With both in the fit, one can stand in for the other.
2. Leave-one-out prefers degree @@two.d@@ with @@two.e@@ counts (parabola: @@two.p@@). Look at its neighbors before you believe it: degrees 6 and 8 are several times worse, so with 15 points this is luck more than knowledge. The residuals of the parabola are negative at the left end, positive around $c_l=0.2$, negative around 1.3 and positive near stall. Such a pattern says that the model is wrong. Scatter has no pattern.
3. The mean slope is @@three.a@@ of the slope without errors in $\alpha$. The factor of the notes gives @@three.b@@. It holds for many points. With seven points the bias is smaller. A single test scatters by @@three.c@@%, much more than the bias.
4. We added 60 counts to the point at 6.01°. The ordinary parabola moves by up to @@four.a@@ counts, Huber's by up to @@four.b@@. The bad point ends with a weight of @@four.w@@.
5. For degree 7, $c_l$ mapped to $[-1,1]$ and $\lambda=0.01$ on all coefficients, the factors go from @@five.a@@ to @@five.b@@. The size of the coefficient vector falls from @@five.d@@ to @@five.c@@. Both ways agree to rounding.

</details>
""")
code("# Your work")
