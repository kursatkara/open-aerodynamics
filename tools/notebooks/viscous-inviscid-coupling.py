# Cells of notebooks/viscous-inviscid-coupling.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# A coupled airfoil solver in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/viscous-inviscid-coupling.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/viscous-airfoil.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We solve the outer flow around an airfoil and its boundary layers as one system of equations. First we meet the singularity that makes the direct method fail. Then we write the coupled solver, compare it with a wind-tunnel test, and compute the gradient of the drag with an adjoint solution.

1. The layer: two equations and their closure
2. The direct method at separation
3. The outer flow with sources
4. Newton's method for everything
5. Lift and drag against measurement
6. The gradient of the drag
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@" "torch==@torch@"
import warnings
import numpy as np
import matplotlib.pyplot as plt
import torch
from torch.func import jacfwd

warnings.filterwarnings("ignore", category=FutureWarning)
torch.set_default_dtype(torch.float64)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b8232f", "#7d8894"
""")

md(r"""
## 1. The layer: two equations and their closure

**Intuition first.** We do not ask for the velocity profile. We follow two numbers along the wall: the momentum thickness $\theta$, which counts the momentum lost so far, and the shape factor $H=\delta^*/\theta$, which says how close the profile is to separation. The momentum and the kinetic-energy integral govern them:

$$\frac{d\ln\theta}{ds}=\frac{c_f}{2\theta}-(H+2)\frac{d\ln u_e}{ds},\qquad\frac{d\ln H^*}{ds}=\frac1\theta\left(\frac{2C_{\mathcal D}}{H^*}-\frac{c_f}2\right)+(H-1)\frac{d\ln u_e}{ds}$$

$H^*$, $c_f/2$ and $2C_{\mathcal D}/H^*$ are functions of $H$ and $Re_\theta=u_e\theta/\nu$. We use the relations of M. Drela and M. B. Giles (1987) for incompressible flow, with the shear stress of an equilibrium layer.
""")
code(r'''
def laminar(H, R):
    """H*, cf/2 and 2 CD / H* of a laminar layer."""
    Hs = 1.515 + torch.where(H < 4, 0.076, 0.040) * (H - 4)**2 / H
    cf = torch.where(H < 7.4, 0.01977 * (7.4 - H)**2 / (H - 1), 0.022 * (1 - 1.4 / (H.clamp(min=7.4) - 6))**2) - 0.067
    di = 0.207 + torch.where(H < 4, 0.00205 * (4 - H).clamp(min=1e-9)**5.5, -0.003 * (H - 4)**2 / (1 + 0.02 * (H - 4)**2))
    return Hs, cf / R, di / R


def turbulent(H, R, wake=False):
    """The same for a turbulent layer, or for a wake, which has no friction."""
    Rs = R.clamp(min=200)
    H0, base = torch.where(Rs > 400, 3 + 400 / Rs, 4.0), 1.505 + 4 / Rs
    below, above = (H0 - H).clamp(min=1e-9), (H - H0).clamp(min=0)
    Hs = base + torch.where(H < H0, (0.165 - 1.6 / Rs.sqrt()) * below**1.6 / H,
                            above**2 * (0.04 / H + 0.007 * Rs.log() / (above + 4 / Rs.log())**2))
    slip = (Hs / 2 * (1 - 4 / 3 * (H - 1) / H)).clamp(max=0.95)
    shear = 0.015 * Hs / (1 - slip) * ((H - 1) / H)**3
    if wake:
        return Hs, torch.zeros_like(H), 4 * shear * (1 - slip) / Hs
    cf = 0.15 * torch.exp(-1.33 * H) * torch.log10(R.clamp(min=20))**(-1.74 - 0.31 * H) + 5.5e-5 * (torch.tanh(4 - H / 0.875) - 1)
    return Hs, cf, 2 * (cf * slip + shear * (1 - slip)) / Hs


H = torch.linspace(1.3, 6, 400)
fig, ax = plt.subplots()
for f, c, name in [(laminar, BLUE, "laminar"), (turbulent, ORANGE, r"turbulent, $Re_\theta=3000$")]:
    Hs = f(H, torch.full_like(H, 3000.0))[0]
    ax.plot(H, Hs, color=c, lw=2.5, label=name)
    ax.plot(H[Hs.argmin()], Hs.min(), "o", color=c)
    print(f"{name:30s} smallest H* at H = {H[Hs.argmin()]:.2f}")
ax.set(xlabel="shape factor $H$", ylabel="$H^*$", ylim=(1.48, 1.85))
ax.legend()
plt.show()
''')

md(r"""
## 2. The direct method at separation

At the minimum $dH^*/dH=0$. With $u_e$ prescribed, the second equation then has no finite $dH/ds$. If the speed answers to the layer instead, $u_e=U(s)+D\,m$ with $m=u_eH\theta$, the three equations stay regular.

We march a turbulent layer through a falling speed $U=1-0.5s$ in both ways. At each step the slopes $(\ln\theta)',H',(\ln u_e)'$ follow from three linear equations.
""")
code(r'''
def march(D, nu=3e-7, ds=1e-3, end=1.4):
    y, out = np.array([np.log(0.0015), 1.5]), []                           # ln(theta), H at the start

    def speed(y, s):
        return (1 - 0.5 * s) / (1 - D * y[1] * np.exp(y[0]))               # u_e = U + D u_e H theta, solved for u_e

    def slope(y, s):
        t, H, u = np.exp(y[0]), y[1], speed(y, s)
        Hs, cf, di = (float(q) for q in turbulent(torch.tensor(H), torch.tensor(u * t / nu)))
        up = turbulent(torch.tensor(H + 1e-4), torch.tensor(u * t / nu))[0]
        k, e = float(up.log() - np.log(Hs)) / 1e-4, D * H * t              # d ln H* / dH, and the strength of the coupling
        A = np.array([[1, 0, H + 2], [0, k, 1 - H], [-e, -e / H, 1 - e]])
        return np.linalg.solve(A, [cf / t, (di - cf) / t, -0.5 / u])[:2], k

    for s in np.arange(0, end, ds):
        k1, k = slope(y, s)
        if D == 0 and (k > -1e-3 or abs(k1[1]) * ds > 0.2):                # the slope of H runs away
            break
        k2, _ = slope(y + ds * k1, s + ds)
        out.append((s, y[1], speed(y, s)))
        y = y + ds * (k1 + k2) / 2
    return np.array(out).T


direct, coupled = march(0.0), march(4.0)
fig, (a, b) = plt.subplots(1, 2, figsize=(11, 4))
a.plot(coupled[0], coupled[1], color=ORANGE, lw=2.5, label="coupled, $D=4$")
a.plot(direct[0], direct[1], color=RED, lw=2.5, label="speed prescribed")
a.plot(direct[0, -1], direct[1, -1], "o", mfc="white", color=RED, ms=9)
a.set(xlabel="$s$", ylabel="shape factor $H$")
a.legend()
b.plot(coupled[0], 1 - 0.5 * coupled[0], "--", color=GRAY, label="$U$")
b.plot(coupled[0], coupled[2], color=ORANGE, lw=2.5, label="$u_e$, coupled")
b.set(xlabel="$s$", ylabel="speed")
b.legend()
plt.show()
print(f"direct: stops at s = {direct[0, -1]:.2f} with H = {direct[1, -1]:.2f};  coupled: arrives at s = {coupled[0, -1]:.2f} with H = {coupled[1, -1]:.2f}")
assert direct[0, -1] < 1.3 and coupled[1, -1] > 3.2
''')
md(r"""
The coupled layer passes $H\approx3$ without any difficulty. Behind this point the speed falls much more slowly than $U$. The pressure flattens, as it does behind a real separation.

## 3. The outer flow with sources

The outline is cut into panels whose vortex strength $\gamma$ varies linearly. Each panel, and each panel of a straight wake, also carries a source of strength $\sigma=dm/ds$. We ask for no normal velocity just **inside** of each panel. The air inside is then at rest, $|\gamma|$ is the speed outside, and the source blows outward only.

Everything is linear, so the speeds follow from the mass defects by one matrix:

$$\mathbf u_e=\mathbf u^{(0)}+\mathbf D\,\mathbf m$$
""")
code(r'''
def naca(m, t, n=140, p=0.4, k=0.88):
    """NACA 4-digit outline from the trailing edge along the lower side to the nose and back. k < 1: fewer nodes at the trailing edge."""
    b = np.pi * k * torch.linspace(-1, 1, n + 1).abs()
    x = (1 - torch.cos(b)) / (1 - np.cos(np.pi * k))
    s = torch.where(torch.arange(n + 1) <= n // 2, -1.0, 1.0)
    half = 5 * t * (0.2969 * x.sqrt() - 0.1260 * x - 0.3516 * x**2 + 0.2843 * x**3 - 0.1036 * x**4)
    zc = torch.where(x < p, m / p**2 * (2 * p * x - x**2), m / (1 - p)**2 * (1 - 2 * p + 2 * p * x - x**2))
    a = torch.atan(torch.where(x < p, 2 * m / p**2 * (p - x), 2 * m / (1 - p)**2 * (p - x)))
    return x - s * half * torch.sin(a), zc + s * half * torch.cos(a)


def frame(X, Z):
    dx, dz = X[1:] - X[:-1], Z[1:] - Z[:-1]
    s = torch.hypot(dx, dz)
    return (X[1:] + X[:-1]) / 2, (Z[1:] + Z[:-1]) / 2, dx / s, dz / s, s


def induced(x, z, X, Z, own=False):
    """Velocities at the points (x, z): of sources of strength 1 by panel, and of vortices of strength 1 by node. own: points = middles."""
    _, _, c, n, s = frame(X, Z)
    a = (x[:, None] - X[:-1]) * c + (z[:, None] - Z[:-1]) * n
    b = (z[:, None] - Z[:-1]) * c - (x[:, None] - X[:-1]) * n
    me = torch.eye(len(x), dtype=torch.bool) if own else torch.zeros_like(a, dtype=torch.bool)
    b = torch.where(me, 0.0, b)
    r1, r2 = a**2 + b**2, (a - s)**2 + b**2
    B = torch.where(me, np.pi, torch.atan2(b * s, r1 - a * s))
    L = torch.where(me, 0.0, 0.5 * torch.log(r1 / r2))
    u2, w2 = (a * B - b * L) / s, -(a * L - s + b * B) / s
    turn = lambda u, w: torch.stack([u * c - w * n, u * n + w * c]) / (2 * np.pi)
    first, second, o = turn(B - u2, -L - w2), turn(u2, w2), torch.zeros(2, len(x), 1)
    return turn(L, B), torch.cat([first, o], 2) + torch.cat([o, second], 2)


def outer_flow(m, t, alpha, n_wake=24):
    X, Z = naca(m, t)
    N, ca, sa = len(X) - 1, torch.cos(torch.deg2rad(alpha)), torch.sin(torch.deg2rad(alpha))
    d = torch.cat([torch.zeros(1), torch.cumsum(0.004 * 1.17**torch.arange(n_wake), 0)])
    XW, ZW = X[0] + d * ca, Z[0] + d * sa                                  # straight wake along the free stream
    x, z, c, n, s = frame(X, Z)
    xw, zw, cw, nw, sw = frame(XW, ZW)
    normal = lambda V: V[1] * c[:, None] - V[0] * n[:, None]
    along = lambda V: V[0] * cw[:, None] + V[1] * nw[:, None]
    src, vor = induced(x, z, X, Z, own=True)
    kutta = torch.zeros(1, N + 1)
    kutta[0, 0] = kutta[0, -1] = 1.0
    A = torch.cat([normal(vor), kutta])
    S = torch.cat([normal(src) - torch.eye(N), normal(induced(x, z, XW, ZW)[0])], 1)      # -1/2 inside instead of +1/2
    b = torch.cat([ca * n - sa * c, torch.zeros(1)])
    sol = torch.linalg.solve(A, torch.cat([b[:, None], torch.cat([-S, torch.zeros(1, N + n_wake)])], 1))
    src, vor = (along(q) for q in induced(xw, zw, X, Z))
    free = torch.cat([src, along(induced(xw, zw, XW, ZW, own=True)[0])], 1)
    w = torch.cat([(ca * cw + sa * nw)[:, None], free], 1) + vor @ sol                    # speed at the middles of the wake panels
    w = (w + torch.cat([w[1:], w[-1:]])) / 2                                              # and at their ends
    V = torch.cat([sol, w])
    return {"X": X, "Z": Z, "c": c, "n": n, "s": s, "sw": sw, "ca": ca, "sa": sa, "V": V}


def arrange(F, trip, z=None):
    """Order the stations from the stagnation point, which lies between the nodes z and z + 1, and form u0 and D."""
    N, W = len(F["s"]), len(F["sw"])
    z = int(torch.nonzero(F["V"][:N + 1, 0] > 0)[0]) - 1 if z is None else z
    i, j = torch.arange(N), torch.arange(W)
    dm = torch.zeros(N + W, N + W + 1)                                     # sigma of a panel = change of m along the flow / length
    dm[i, i], dm[i, i + 1] = torch.where(i <= z, 1.0, -1.0), torch.where(i < z, -1.0, 1.0)
    dm[N + j, N + j], dm[N + j, N + 1 + j] = -1.0, 1.0
    dm[N, 0] = -1.0                                                        # the wake begins with the layers of both sides
    side = torch.ones(N + W + 1)
    side[:z + 1] = -1.0
    D = side[:, None] * (F["V"][:, 1:] / torch.cat([F["s"], F["sw"]])) @ dm
    return {**F, "z": z, "trip": trip, "u0": side * F["V"][:, 0], "D": D, "turb": F["X"].detach() >= trip,
            "sides": [torch.arange(z + 1, N + 1), torch.arange(z, -1, -1)], "arc": torch.cat([torch.zeros(1), torch.cumsum(F["s"], 0)])}


F = arrange(outer_flow(torch.tensor(0.0), torch.tensor(0.12), torch.tensor(4.0)), 0.05)
print("stations:", len(F["u0"]), "  unknowns:", 2 * len(F["u0"]), "  inviscid lift:", round(2 * ((F["V"][1:141, 0] + F["V"][:140, 0]) / 2 * F["s"]).sum().item(), 4))
plt.figure(figsize=(5.4, 4.6))
plt.imshow(torch.arcsinh(F["D"]), cmap="RdBu_r", vmin=-6, vmax=6)
plt.colorbar(label="arcsinh $D_{ij}$")
plt.xlabel("mass defect at station $j$")
plt.ylabel("speed at station $i$")
plt.grid(False)
plt.show()
''')
md(r"""
The diagonal is large and positive: a mass defect that grows at one place speeds up the air right there. This is the $D$ of the model in the notes. Its neighbors are negative. The two vertical stripes belong to the trailing edge: a mass defect there changes the speed everywhere, because it changes the circulation through the Kutta condition.

## 4. Newton's method for everything

The unknowns are $\ln\theta$ and $\ln m$ at each station. Between two stations both equations are integrated in $\ln s$. PyTorch supplies the Jacobian matrix by forward differentiation. The layer turns turbulent at a trip.
""")
code(r'''
def interval(a, b, sa, sb, nu, turb):
    """Both equations between the stations a and b. a, b: rows ln(theta), H, ln(u). turb: a mask, or 'wake'."""
    def terms(q):
        t, H, R = q[0].exp(), q[1], (q[0] + q[2]).exp() / nu
        if isinstance(turb, str):
            Hs, cf, di = turbulent(H, R, wake=True)
        else:
            Hs, cf, di = (torch.where(turb, p, q) for p, q in zip(turbulent(H, R), laminar(H, R)))
        return Hs.log(), cf / t, di / t
    (ha, fa, _), (hb, fb, db) = terms(a), terms(b)
    l, g = torch.log(sb / sa), b[2] - a[2]
    return b[0] - a[0] + ((a[1] + b[1]) / 2 + 2) * g - (fa * sa + fb * sb) / 2 * l, hb - ha + (1 - b[1]) * g + (fb - db) * sb * l


def residual(x, F, nu):
    lt, lm = x.chunk(2)
    m, N, z = lm.exp(), len(F["s"]), F["z"]
    u = (F["u0"] + F["D"] @ m).clamp(min=1e-3)
    q = torch.stack([lt, m / u / lt.exp(), u.log()])
    s0 = F["arc"][z] + F["s"][z] * u[z] / (u[z] + u[z + 1])                # the stagnation point
    rate, out = (u[z] + u[z + 1]) / F["s"][z], []
    for r in F["sides"]:                                                   # first two stations: plane stagnation flow
        s = (F["arc"][r] - s0).abs()
        out += [lt[r[:2]] - 0.5 * torch.log(0.2923**2 * nu / rate), torch.log(q[1, r[:2]] / 2.216)]
        out += interval(q[:, r[1:-1]], q[:, r[2:]], s[1:-1], s[2:], nu, F["turb"][r[2:]])
    te = lt[0].exp() + lt[N].exp()                                         # both layers join at the trailing edge
    te = torch.stack([te.log(), (m[0] / u[0] + m[N] / u[N]) / te, torch.log((u[0] + u[N]) / 2)])[:, None]
    s = 1 + torch.cat([torch.zeros(1), torch.cumsum(F["sw"], 0)])
    out += interval(torch.cat([te, q[:, N + 1:-1]], 1), q[:, N + 1:], s[:-1], s[1:], nu, "wake")
    return torch.cat(out)


def first_guess(F, nu):
    """Layers of a flat plate in the inviscid flow."""
    N, u = len(F["s"]), F["u0"].clamp(min=0.05)
    s = (F["arc"] - (F["arc"][F["z"]] + F["arc"][F["z"] + 1]) / 2).abs().clamp(min=1e-3)
    t = torch.where(F["turb"], 0.036 * s * (s / nu)**-0.2, 0.4 * (nu * s / u[:N + 1]).sqrt())
    t = torch.cat([t, (t[0] + t[N]).expand(len(u) - N - 1)])
    H = torch.cat([torch.where(F["turb"], 1.5, 2.3), torch.full((len(u) - N - 1,), 1.3)])
    return torch.cat([t.log(), (t * H * u).log()])


def newton(F, nu, tol=1e-9, steps=60):
    x, history = first_guess(F, nu), []
    for _ in range(steps):
        J = jacfwd(residual)(x, F, nu)
        dx = torch.linalg.solve(J, -residual(x, F, nu))
        m = x.chunk(2)[1].exp()
        du = F["D"] @ (m * dx.chunk(2)[1]) / (F["u0"] + F["D"] @ m).clamp(min=0.25)
        history.append(dx.abs().max().item())
        x = x + dx * min(1.0, 0.5 / max(history[-1], du.abs().max().item()))                # no change by more than one half
        u, z, n = F["u0"] + F["D"] @ x.chunk(2)[1].exp(), F["z"], len(F["u0"])
        move = -1 if u[z] < 0 else 1 if u[z + 1] < 0 else 0
        if move:                                                           # the stagnation point has left its panel
            i = z if move < 0 else z + 1
            F = arrange(F, F["trip"], z + move)
            x[i] = x[i - move]
            x[n + i] = x[i] + np.log(2.216 * 0.03)
        elif history[-1] < tol:
            return x, F, history
    raise RuntimeError(f"no solution after {steps} steps, last change {history[-1]:.1e}")


def forces(x, F):
    """Lift from the pressures, drag from the wake by the formula of Squire and Young."""
    lt, lm = x.chunk(2)
    N, u = len(F["s"]), F["u0"] + F["D"] @ lm.exp()
    H = lm.exp() / u / lt.exp()
    cp = 1 - (u[1:N + 1]**2 + u[:N]**2) / 2
    cl = -(cp * F["s"] * F["c"]).sum() * F["ca"] - (cp * F["s"] * F["n"]).sum() * F["sa"]
    return cl, 2 * lt[-1].exp() * u[-1]**((H[-1] + 5) / 2)


F = arrange(outer_flow(torch.tensor(0.02), torch.tensor(0.12), torch.tensor(4.0)), 0.05)
x, F, history = newton(F, 1 / 6e6)
cl, cd = forces(x, F)
print(f"NACA 2412, 4 degrees, Re = 6 million, tripped at 5%: c_l = {cl:.4f}, c_d = {cd:.5f}, {len(history)} steps")

N, lt, lm = len(F["s"]), *x.chunk(2)
u = F["u0"] + F["D"] @ lm.exp()
fig, (a, b, c) = plt.subplots(1, 3, figsize=(14, 4))
a.semilogy(range(1, len(history) + 1), history, "o-", color=ORANGE)
a.set(xlabel="Newton step", ylabel="largest change of an unknown")
b.plot(F["X"], 1 - F["V"][:N + 1, 0]**2, "--", color=GRAY, label="inviscid")
b.plot(F["X"], 1 - u[:N + 1]**2, color=BLUE, label="coupled")
b.invert_yaxis()
b.set(xlabel="$x/c$", ylabel="$C_p$")
b.legend()
for r, col, name in zip(F["sides"], [BLUE, RED], ["upper side", "lower side"]):
    c.plot(F["X"][r], 1000 * lm[r].exp(), color=col, label=name)
c.set(xlabel="$x/c$", ylabel="$1000\\,m$")
c.legend()
plt.tight_layout()
plt.show()
assert history[-1] < 1e-9 and abs(cl - 0.673) < 0.01 and abs(cd - 0.0088) < 2e-4
''')
md(r"""
The site computes its polars with a separate program in JavaScript, with a curved wake and a trip placed between the nodes. It gives $c_l=0.673$ and $c_d=0.0088$ for this case.

## 5. Lift and drag against measurement

NACA 0012 at $Re=6\times10^6$ with grit near the nose. Source: C. L. Ladson, NASA TM 4074 (1988), as given by NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html).

Above 6° the suction peak is so high that a laminar layer cannot last up to 5% of the chord. It would separate and turn turbulent at once. We place the trip at 2% for 8° and at 1% beyond.
""")
code(r'''
MEASURED = np.array([(-0.01, -0.0120, 0.00811), (0.01, -0.0122, 0.00804), (2.15, 0.2236, 0.00823), (4.11, 0.4397, 0.00879), (6.01, 0.6487, 0.00842), (8.08, 0.8701, 0.00995),
                     (10.10, 1.0775, 0.01175), (11.23, 1.1849, 0.01248), (12.13, 1.2720, 0.01282)]).T
rows = []
print(" alpha   inviscid    c_l      c_d    steps")
for a in [0.5, 2.0, 4.0, 6.0, 8.0, 10.0, 12.0]:
    F = arrange(outer_flow(torch.tensor(0.0), torch.tensor(0.12), torch.tensor(a)), 0.05 if a < 7 else 0.02 if a < 9 else 0.01)
    x, F, history = newton(F, 1 / 6e6)
    cl, cd = (q.item() for q in forces(x, F))
    flat = ((F["V"][1:141, 0] + F["V"][:140, 0]) * F["s"]).sum().item()
    rows.append((a, flat, cl, cd))
    print(f"{a:6.1f}  {flat:8.4f}  {cl:8.4f}  {cd:8.5f}  {len(history):4d}")
rows = np.array(rows).T

fig, (a, b) = plt.subplots(1, 2, figsize=(11, 4))
a.plot(rows[0], rows[1], "--", color=GRAY, label="inviscid")
a.plot(rows[0], rows[2], color=ORANGE, lw=2.5, label="coupled")
a.plot(MEASURED[0], MEASURED[1], "o", mfc="white", color="k", label="Ladson")
a.set(xlabel=r"$\alpha$, degrees", ylabel="$c_l$")
a.legend()
b.plot(rows[0], rows[3], color=ORANGE, lw=2.5)
b.plot(MEASURED[0], MEASURED[2], "o", mfc="white", color="k")
b.set(xlabel=r"$\alpha$, degrees", ylabel="$c_d$", ylim=(0, 0.016))
plt.tight_layout()
plt.show()
near = np.interp(rows[0], MEASURED[0], MEASURED[1])
print("lift too high by, percent:", np.round(100 * (rows[2] / near - 1), 1)[1:])
assert np.all(np.abs(rows[3] / np.interp(rows[0], MEASURED[0], MEASURED[2]) - 1) < 0.10)
''')

md(r"""
## 6. The gradient of the drag

At a solution $\mathbf R(\mathbf x,\mathbf b)=0$, where $\mathbf b$ holds camber, thickness and angle of attack. One solution with the transposed matrix gives the derivative for all of them:

$$\mathbf J^{\mathsf T}\boldsymbol\lambda=-\left(\frac{\partial c_d}{\partial\mathbf x}\right)^{\mathsf T},\qquad\frac{dc_d}{d\mathbf b}=\frac{\partial c_d}{\partial\mathbf b}+\boldsymbol\lambda^{\mathsf T}\frac{\partial\mathbf R}{\partial\mathbf b}$$

The iterations of Newton's method are not differentiated. We compare with central differences, each of which needs two new solutions. The nodes at which the layer is tripped, and the panel with the stagnation point, are held fixed. Within these limits the drag is a smooth function.
""")
code(r'''
def solve(b, nu=1 / 6e6):
    F = arrange(outer_flow(*b), 0.05)
    x, F, _ = newton(F, nu, tol=1e-11)
    return x, F


b = torch.tensor([0.02, 0.12, 3.0], requires_grad=True)
with torch.no_grad():
    x, F = solve(b)
    J = jacfwd(residual)(x, F, 1 / 6e6)
x.requires_grad_(True)
G = arrange(outer_flow(*b), 0.05, F["z"])                                  # the same panels, now with derivatives in b
grads = {}
for name, value in zip(["c_l", "c_d"], forces(x, G)):
    gx, gb = torch.autograd.grad(value, (x, b), retain_graph=True)
    lam = torch.linalg.solve(J.T, -gx)
    grads[name] = gb + torch.autograd.grad(residual(x, G, 1 / 6e6), b, grad_outputs=lam, retain_graph=True)[0]

steps, check = [1e-5, 1e-5, 1e-3], {"c_l": [], "c_d": []}
with torch.no_grad():
    for i, h in enumerate(steps):
        e = h * torch.eye(3)[i]
        up, down = (forces(*solve(b + k * e)) for k in (1, -1))
        for name, p, q in zip(check, up, down):
            check[name].append((p - q).item() / (2 * h))
print("derivative by            camber m   thickness t   angle (per degree)")
for name in grads:
    print(f"{name}, one adjoint  ", "  ".join(f"{g:12.6f}" for g in grads[name].tolist()))
    print(f"{name}, differences  ", "  ".join(f"{g:12.6f}" for g in check[name]))
    assert np.allclose(grads[name].tolist(), check[name], rtol=1e-3, atol=1e-6)
''')
md(r"""
The two agree to all digits that matter. With twelve or a hundred shape parameters the adjoint row would cost the same.

Read the numbers. The third column gives the lift slope with the layer, per degree. The second says what one percent of thickness costs in drag at this Reynolds number, with fully turbulent layers.
""")

md(r"""
## 7. Exercises

**1. The Reynolds number.** Compute $c_d$ of the NACA 0012 at 2° for $Re=3,\ 6,\ 12,\ 24$ million. Which power of $Re$ does it follow, compared with the $-1/5$ of a flat plate?

**2. No coupling.** Set `F["D"]` to zero and solve again. Which equations are solved now? For which angles does Newton's method still converge, and what happens to $H$ near the trailing edge?

**3. A model of the iteration.** At the solution for 4°, estimate $K=-\partial m/\partial u_e$ at each station from the equations of the layer. Compare $D_{ii}K$ with 1 along the chord. Where would the direct iteration diverge?

**4. Graduate: free transition.** Add the envelope of the $e^N$ method: integrate $n$ along the laminar layer from the present solution, and move the trip to the place with $n=9$ between two Newton solutions. Compare with the live figure of the notes.

**5. Graduate: a design.** Minimize $c_d$ at $c_l=0.6$ over camber, its position and the thickness, with the thickness at least 12%. Use the adjoint gradients. How does the answer differ from the one of the panel method notebook, which only looked at the suction peak?

**6. Graduate: a learned closure.** Multiply the turbulent $C_{\mathcal D}$ by a small neural network in $H$ and $\ln Re_\theta$ that starts at 1. Train it through the solver so that the lift in part 5 meets the measured one. Is the correction the same at all angles, and what would you need to trust it for another airfoil?
""")
code(r"""
# Your work
""")
