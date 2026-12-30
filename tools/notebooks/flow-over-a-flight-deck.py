md(r"""
# Flow over a flight deck, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/flow-over-a-flight-deck.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/step-flow.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Laminar flow over a step: a small solver
2. The length of the bubble
3. A signal from the airwake: spectrum and Strouhal number
4. From the model to the ship
5. Graduate: how long to average
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sla
import matplotlib.pyplot as plt
from scipy.signal import welch

plt.rcParams.update({"figure.figsize": (9, 3.2), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
""")
md(r"""
## 1. Laminar flow over a step: a small solver

**Intuition first.** The flow leaves the edge of the step. Viscosity spreads the shear layer until it reaches the floor. We compute this flow.

In two dimensions the velocity follows from a stream function, $u=\partial\psi/\partial y$ and $v=-\partial\psi/\partial x$, and the pressure disappears if we use the vorticity $\omega=\partial v/\partial x-\partial u/\partial y$:

$$\nabla^2\psi=-\omega,\qquad u\,\frac{\partial\omega}{\partial x}+v\,\frac{\partial\omega}{\partial y}=\nu\,\nabla^2\omega,\qquad Re=\frac{U\,(2h)}{\nu}.$$

Lengths are in units of $h$, velocities in units of the mean inlet velocity $U$, so $\nu=2/Re$. The vorticity at a wall follows from the stream function next to it (Thom's formula): $\omega_w=-2(\psi_1-\psi_w)/\Delta^2$.

The equations are nonlinear. We solve them in turn: with the velocity known, both equations are linear, and we solve them **together** as one sparse system. Then we update the velocity and repeat (Picard iteration). Each time we take only half of the change. With larger steps the iteration does not settle at the higher Reynolds numbers.

**An iteration can stop without a solution.** So the solver also returns whether the last change is below the limit, and we use a result only after this check.
""")
code(r'''
def step_flow(Re, n=10, L=12, Lin=2, start=None, tol=1e-6, itmax=300, relax=0.5):
    """Steady laminar flow over a step with expansion ratio 2. n cells per step height. Returns x, y, psi, omega and a dictionary:
    iterations, change (the last change of psi) and converged (True if this change is finite and below tol)."""
    d = 1 / n; x = d * np.arange(-Lin * n, L * n + 1); y = d * np.arange(2 * n + 1); nx, ny = len(x), len(y); nu = 2 / Re
    X, Y = np.meshgrid(x, y, indexing="ij"); I = np.arange(nx * ny).reshape(nx, ny); N = nx * ny
    s = np.clip(Y - 1, 0, 1); psi0 = 3 * s**2 - 2 * s**3                          # parabolic velocity in the inlet
    inside = (Y > 1e-9) & (Y < 2 - 1e-9) & ((X > 1e-9) | (Y > 1 + 1e-9)); inside[0] = inside[-1] = False
    c = I[inside]; e, w, t, b = c + ny, c - ny, c + 1, c - 1
    # walls: (points, neighbor inside the flow, value of psi)
    walls = [(I[(X > 1e-9) & (Y < 1e-9)][:-1], 1, 0.0), (I[1:-1, -1], -1, 1.0), (I[(X < 1e-9) & (np.abs(Y - 1) < 1e-9)][1:], 1, 0.0),
             (I[(np.abs(X) < 1e-9) & (Y > 1e-9) & (Y < 1 - 1e-9)], ny, 0.0)]
    out = I[-1, 1:-1]; psi = psi0.ravel().copy() if start is None else start.ravel().copy()

    # parts of the matrix that do not change
    r, k, v, rhs = [], [], [], np.zeros(2 * N); used = np.zeros(N, bool)
    def put(row, col, val): r.append(row); k.append(col); v.append(np.broadcast_to(val, row.shape).astype(float))
    for q in (e, w, t, b): put(c, q, 1 / d**2)
    put(c, c, -4 / d**2); put(c, N + c, 1.0); used[c] = True
    for pts, nb, val in walls:
        put(pts, pts, 1.0); rhs[pts] = val
        put(N + pts, N + pts, 1.0); put(N + pts, pts + nb, 2 / d**2); rhs[N + pts] = 2 * val / d**2; used[pts] = True
    for z in (0, N): put(z + out, z + out, 1.0); put(z + out, z + out - ny, -2.0); put(z + out, z + out - 2 * ny, 1.0)
    used[out] = True; rest = np.where(~used)[0]; put(rest, rest, 1.0); put(N + rest, N + rest, 1.0); rhs[rest] = psi0.ravel()[rest]
    yr, xr = Y.ravel()[rest], X.ravel()[rest]; rhs[N + rest] = np.where((xr <= 0) & (yr >= 1), 12 * (yr - 1) - 6, 0.0)
    fixed = sp.csr_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(k))), shape=(2 * N, 2 * N))

    for it in range(1, itmax + 1):
        u, vv, m, h = (psi[t] - psi[b]) / (2 * d), -(psi[e] - psi[w]) / (2 * d), nu / d**2, 1 / (2 * d)
        rows = np.tile(N + c, 5); cols = np.concatenate([N + e, N + w, N + t, N + b, N + c])
        vals = np.concatenate([u * h - m, -u * h - m, vv * h - m, -vv * h - m, np.full(len(c), 4 * m)])
        new = sla.spsolve((fixed + sp.csr_matrix((vals, (rows, cols)), shape=(2 * N, 2 * N))).tocsc(), rhs)
        change = np.abs(new[:N] - psi).max(); psi = psi + relax * (new[:N] - psi); omega = new[N:]
        if change < tol or not np.isfinite(change): break
    info = {"iterations": it, "change": change, "converged": bool(np.isfinite(change) and change < tol)}
    return x, y, psi.reshape(nx, ny), omega.reshape(nx, ny), info


def reattachment(x, omega):
    """The wall shear at the floor is -omega: find where it changes its sign behind the step."""
    s = x > 0.3; X, W = x[s], omega[s, 0]; i = np.where(W[:-1] * W[1:] < 0)[0][-1]
    return X[i] - W[i] * (X[i + 1] - X[i]) / (W[i + 1] - W[i])


def bubble(Re, n=10, start=None, **options):
    """Length of the bubble and the solution. nan, with a message, if the iteration has not converged."""
    x, y, psi, omega, info = step_flow(Re, n, start=start, **options)
    if not info["converged"]:
        print(f"Re = {Re}, {n} cells: NOT converged after {info['iterations']} iterations, last change {info['change']:.1e}. Not used."); return np.nan, psi
    return reattachment(x, omega), psi


x, y, psi, omega, info = step_flow(100); assert info["converged"]
print(f"{info['iterations']} iterations, bubble {reattachment(x, omega):.2f} step heights long (coarse mesh, 10 cells per h)")
fig, ax = plt.subplots(); P = np.where((x[:, None] < 0) & (y[None, :] < 1), np.nan, psi)
ax.contour(x, y, P.T, [0.02, 0.1, 0.3, 0.5, 0.7, 0.9, 0.98], colors=GRAY); ax.contour(x, y, P.T, [-0.05, -0.03, -0.01], colors=BLUE, linestyles="solid")
ax.fill_between([-2, 0], 0, 1, color="#dfe4ea"); ax.plot(reattachment(x, omega), 0, "o", color=RED, clip_on=False); ax.set(xlim=(-2, 10), xlabel="x/h", ylabel="y/h", title="Re = 100"); plt.show()
''')
md(r"""
The error of the scheme falls with $\Delta^2$. Two meshes are enough for a much better value: $x_r\approx x_{r,2}+(x_{r,2}-x_{r,1})/3$ if the second mesh has half the cell size (Richardson extrapolation).
""")
code(r'''
coarse, fine = bubble(100, 10)[0], bubble(100, 20)[0]
print(f"10 cells: {coarse:.3f}   20 cells: {fine:.3f}   extrapolated: {fine + (fine - coarse) / 3:.3f}   published (Erturk 2008): 2.922")
''')
md(r"""
## 2. The length of the bubble

We raise $Re$ and start each case from the one before. A case that has not converged would be missing in the plot.
""")
code(r'''
Re_list, length, last = [25, 50, 100, 150, 200], [], None
for Re in Re_list:
    size, last = bubble(Re, start=last); length.append(size)
print({Re: round(float(q), 2) for Re, q in zip(Re_list, length)})
fig, ax = plt.subplots(figsize=(6, 4)); ax.plot(Re_list, length, "o-", color=BLUE); ax.set(xlabel="Reynolds number", ylabel="length / h", ylim=(0, None)); plt.show()

# what the check is for: the same case with larger steps and a limit of 80 iterations gives a number that looks good, but is no solution
x, y, psi, omega, info = step_flow(200, itmax=80, relax=0.8)
print(f"without the check: {reattachment(x, omega):.2f}, last change {info['change']:.0e}, converged: {info['converged']}")
''')
md(r"""
The bubble of the laminar flow grows with $Re$. In turbulent flow behind a step it stays near $6h$, and behind the hangar of a ship it is only two to three hangar heights long: this wake is narrow and also closes from the sides.

## 3. A signal from the airwake: spectrum and Strouhal number

We make a signal that looks like the vertical wind above a flight deck: broad turbulence with more energy near $fH/U=0.22$. Then we pretend not to know this and find it with Welch's method.
""")
code(r'''
def wake_signal(U, H, sigma, T, dt, rng, St=0.22, width=0.35):
    """Random signal with a chosen spectrum: a peak at St U/H (log-normal shape) plus broad turbulence with the slope -5/3."""
    n = int(T / dt); f = np.fft.rfftfreq(n, dt); s = np.maximum(f * H / U, 1e-9)
    fS = 0.6 * np.exp(-0.5 * (np.log(s / St) / width) ** 2) + 0.35 * (s / 0.3) / (1 + (s / 0.3) ** (5 / 3) * (s / 0.3))
    S = fS / np.maximum(f, 1e-9); S[0] = 0; a = np.sqrt(S) * np.exp(2j * np.pi * rng.random(len(f))); w = np.fft.irfft(a, n); return w * sigma / w.std()


rng = np.random.default_rng(3); U, H = 15.0, 6.0; dt = 0.05; w = wake_signal(U, H, 0.11 * U, 600, dt, rng); t = dt * np.arange(len(w))
f, S = welch(w, 1 / dt, nperseg=2048)
fig, ax = plt.subplots(1, 2, figsize=(12, 3.6)); ax[0].plot(t[:1200], w[:1200], color=RED, lw=1); ax[0].set(xlabel="time, s", ylabel="w, m/s", title="Vertical wind above the deck")
ax[1].semilogx(f[1:], f[1:] * S[1:], color=RED); ax[1].axvspan(0.2, 2, color="#eef2f5", zorder=0); ax[1].set(xlabel="f, Hz", ylabel="f S(f), m²/s²", title="Gray: the band of the pilot"); plt.show()
peak = f[1:][np.argmax(f[1:] * S[1:])]; band = (f >= 0.2) & (f <= 2)
print(f"peak at {peak:.2f} Hz, St = {peak * H / U:.2f};  {100 * S[band].sum() / S.sum():.0f}% of the variance between 0.2 and 2 Hz;  rms {np.sqrt(np.trapezoid(S, f)):.2f} m/s")
''')
md(r"""
Why $f\,S(f)$ and not $S(f)$? On a logarithmic axis the area under $fS$ is the variance, because $\int S\,df=\int fS\,d(\ln f)$. We can see at a glance which eddies matter.

## 4. From the model to the ship

$$\frac{f_m}{f_s}=\frac{U_m}{U_s}\,\frac{H_s}{H_m}$$
""")
code(r'''
def to_model(f_ship, U_ship, H_ship, U_model, scale):
    """Frequency on a model with the length scale 1:scale."""
    return f_ship * (U_model / U_ship) * scale


nu = 1.5e-5
for scale in (50, 100, 200):
    print(f"1:{scale:3d} at 10 m/s:  0.73 Hz on the ship (20 m/s) -> {to_model(0.22 * 20 / 6, 20, 6, 10, scale):6.1f} Hz,   Re_H = {10 * 6 / scale / nu:8.0f}  (ship {20 * 6 / nu:.1e})")
''')
md(r"""
## 5. Graduate: how long to average

The mean over the time $T$ has the standard error $\sigma\sqrt{2T_i/T}$, with the integral time scale $T_i$. We test it with many independent records whose autocorrelation is $e^{-t/T_i}$.
""")
code(r'''
def records(sigma, Ti, dt, n, m, rng):
    """m records of n steps with the autocorrelation exp(-t/Ti)."""
    a = np.exp(-dt / Ti); e = rng.normal(size=(n, m)) * sigma * np.sqrt(1 - a * a); u = np.empty((n, m)); u[0] = sigma * rng.normal(size=m)
    for i in range(1, n): u[i] = a * u[i - 1] + e[i]
    return u


u = records(0.15, 1.0, 0.1, 6000, 400, rng); T = np.array([10, 30, 100, 300, 600.])
found = [u[: int(q / 0.1)].mean(0).std() for q in T]
fig, ax = plt.subplots(figsize=(6, 4)); ax.loglog(T, found, "o", color=ORANGE, label="400 records"); ax.loglog(T, 0.15 * np.sqrt(2 / T), color=GRAY, label=r"$\sigma\sqrt{2T_i/T}$")
ax.axhline(0.01, color=RED, ls="--"); ax.set(xlabel="averaging time T U/H", ylabel="standard error / U"); ax.legend(); plt.show()
print("time for an error of 0.01 U:", round(2 * (0.15 / 0.01) ** 2), "H/U")
''')
md(r"""
## 6. Exercises

1. Compute the flow at $Re=200$ with 10 and 20 cells per $h$ and extrapolate. The published value is 4.982 (Erturk 2008).
2. Plot the velocity profile at $x=2h$ for $Re=100$. How fast is the reversed flow?
3. Move the peak of the signal in section 3 to $St=0.1$. Which share of the variance is now in the band of the pilot?
4. Graduate: replace the Picard iteration by Newton's method. How many iterations does it need?
5. Graduate: a wake leans to one side for about $6\,H/U$ at a time. How long must a simulation run until the mean difference between the two sides, with $\sigma=0.05\,U$, is known to $0.01\,U$?
""")
