md(r"""
# Bring Your Own Snapshots

**Open Aerodynamics** · notes: [POD](https://kursatkara.github.io/open-aerodynamics/learn/proper-orthogonal-decomposition.html), [DMD](https://kursatkara.github.io/open-aerodynamics/learn/dynamic-mode-decomposition.html), [Trusting a Simulation](https://kursatkara.github.io/open-aerodynamics/learn/trusting-a-simulation.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A snapshot is the flow at one instant, on many points. This notebook takes a series of them, from a simulation or from PIV, and asks four questions: Is the series good enough? Which patterns hold the energy? Do these patterns also describe snapshots that they have not seen? Can they predict the next ones?

1. Three data sets: a wake that repeats, a turbulent wake, yours
2. Read your files
3. Check the data before you decompose them
4. The area of each point
5. POD, tested on snapshots that were left out
6. Are the modes converged?
7. DMD against two simple rivals
8. Graduate: spectral POD
9. What you may claim, and saving the results
10. Exercises, with expected numbers

**Run it once with the turbulent wake.** Then change one line and use your own data.
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. Colab has these libraries already.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@" "h5py==@h5py@"
import glob, os, re, urllib.request
import h5py
import numpy as np
import scipy.io
import matplotlib.pyplot as plt
from matplotlib.tri import Triangulation
from scipy.spatial import Delaunay

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"

SOURCE = "ship"                 # "ship", "cylinder" or "own"


def example(name):
    '''A data file of this site: from the disk if it is there, else from the repository.'''
    for place in ("data/", "notebooks/data/", ""):
        if os.path.exists(place + name): return place + name
    return urllib.request.urlretrieve("https://raw.githubusercontent.com/kursatkara/open-aerodynamics/master/notebooks/data/" + name, name)[0]
""")
md(r"""
## 1. One form for all data

Every data set gets the same form, so all cells below work for all of them:

| Name | Shape | Meaning |
|---|---|---|
| `q` | $(M,\,P,\,C)$ | $M$ snapshots, $P$ points, $C$ components such as $u,v,w$ |
| `xy` | $(P,\,2)$ or $(P,\,3)$ | the points |
| `t` | $(M)$ | the times |

- **`ship`**: turbulent flow behind the superstructure of a simple ship, in a horizontal plane at the height $z=1.21\,H$ above the deck, a little higher than the hangar with the height $H$. It is a part of our own [coarse simulation](https://kursatkara.github.io/open-aerodynamics/learn/wind-over-the-deck.html), not a measurement: 642 snapshots, $\Delta t=0.2025\,H/U$, three components. The steps in $x$ are not equal.
- **`cylinder`**: the wake at $Re=100$ from the other notebooks. It repeats exactly, which makes it easy.
""")
code(r"""
def make(q, xy, t, names, units=("", "")):
    q, xy, t = np.asarray(q, "f4"), np.asarray(xy, float), np.asarray(t, float)
    if q.ndim == 2: q = q[:, :, None]
    assert q.ndim == 3 and q.shape[:2] == (len(t), len(xy)), f"q has the shape {q.shape}, but there are {len(t)} times and {len(xy)} points"
    assert q.shape[2] == len(names), f"q has {q.shape[2]} components, but there are {len(names)} names"
    return dict(q=q, xy=xy, t=t, names=list(names), length=units[0], time=units[1])


def ship():
    d = np.load(example("ship-wake.npz"))
    X, Y = np.meshgrid(d["x"], d["y"])                                          # d["q"] has the axes time, y, x, component
    return make((d["q"] * float(d["step"])).reshape(len(d["q"]), -1, 3), np.c_[X.ravel(), Y.ravel()], float(d["dt"]) * np.arange(len(d["q"])), "uvw", ("H", "H/U"))


def cylinder(M=120, dt=0.5):
    d = np.load(example("cylinder-wake.npz")); t = dt * np.arange(M)
    phase = 2 * np.pi * float(d["St"]) * np.outer(t, np.arange(1, 7))
    q = d["mean"] + np.tensordot(np.stack([np.cos(phase), np.sin(phase)], 2).reshape(M, 12), d["harmonics"].astype(float), 1)
    X, Y = np.meshgrid(d["x"], d["y"]); out = np.hypot(X, Y).ravel() > 0.5     # the points outside the cylinder
    return make(q.reshape(M, -1, 2)[:, out], np.c_[X.ravel(), Y.ravel()][out], t, "uv", ("D", "D/U"))
""")
md(r"""
## 2. Read your files

`read` takes arrays out of one file: `.npy`, `.npz`, `.mat` (also version 7.3) or `.h5`. Without names it lists what the file holds. `read_series` reads one text file for each snapshot, as PIV programs write them: a few header lines, then columns.

**The order of the axes is the most common mistake.** Write it as letters: `t` time, `z`, `y`, `x` space, `p` a list of points, `c` component. MATLAB users often have `"yxt"`.
""")
code(r'''
def read(file, *names):
    """Arrays from one file. With several names they become the components, along a new last axis."""
    kind = file.lower().rsplit(".", 1)[-1]
    if kind == "npy": return np.load(file)
    if kind == "npz": box = dict(np.load(file))
    elif kind == "mat" and not h5py.is_hdf5(file): box = {k: v for k, v in scipy.io.loadmat(file).items() if not k.startswith("__")}
    elif kind in ("mat", "h5", "hdf5"):
        box = {}
        with h5py.File(file) as f:
            f.visititems(lambda k, v: box.__setitem__(k, v[()].T if kind == "mat" else v[()]) if isinstance(v, h5py.Dataset) else None)      # MATLAB stores its axes in reverse order
    else: raise ValueError(f"no reader for .{kind}. Convert the file, or use read_series for text")
    if not names or any(n not in box for n in names):
        print(f"{file} holds: " + ", ".join(f"{k} {np.shape(v)}" for k, v in box.items()))
        if names: raise KeyError(f"not in the file: {[n for n in names if n not in box]}")
        return box
    return box[names[0]] if len(names) == 1 else np.stack([box[n] for n in names], -1)


def read_series(pattern, points=(0, 1), values=(2, 3), skip=1, delimiter=None):
    """One text file for each snapshot. points, values: the numbers of the columns, from 0. skip: header lines."""
    files = sorted(glob.glob(pattern), key=lambda f: [int(s) if s.isdigit() else s for s in re.split(r"(\d+)", f)])      # file 10 after file 9
    assert files, f"no file fits {pattern}"
    print(f"{len(files)} files, from {files[0]} to {files[-1]}")
    data = [np.genfromtxt(f, skip_header=skip, delimiter=delimiter) for f in files]
    assert len({d.shape for d in data}) == 1, "the files do not have the same number of rows and columns"
    xy = data[0][:, list(points)]
    assert all(np.allclose(d[:, list(points)], xy, equal_nan=True) for d in data), "the points move or change their order from file to file"
    return np.stack([d[:, list(values)] for d in data]), xy


def arrange(a, axes, *grid):
    """From an array with the axes in any order, such as "yxt" or "tyxc", to (time, points, components). grid: x, y (and z)."""
    assert a.ndim == len(axes) and "t" in axes, f"the array has {a.ndim} axes, {axes!r} names {len(axes)}"
    if "c" not in axes: a, axes = a[..., None], axes + "c"
    order = [k for k in "tzyxpc" if k in axes]
    a = np.transpose(a, [axes.index(k) for k in order])
    q = a.reshape(len(a), -1, a.shape[-1])
    if "p" in axes: return q
    space, step = order[1:-1], dict(zip("xyz", [np.unique(g) if np.ndim(g) > 1 else np.asarray(g) for g in grid]))
    for k in space: assert len(step[k]) == a.shape[order.index(k)], f"axis {k} has {a.shape[order.index(k)]} values, but {len(step[k])} were given"
    m = np.meshgrid(*[step[k] for k in space], indexing="ij")
    return q, np.stack([m[space.index(k)].ravel() for k in "xyz" if k in space], -1)


def own():
    """Change this function. Three examples; keep the one that fits."""
    # from google.colab import files; files.upload()                    # from your computer. Large files: from google.colab import drive; drive.mount("/content/drive")
    # 1. arrays on a grid, here from MATLAB:
    #    q, xy = arrange(read("flow.mat", "u", "v"), "yxtc", x, y);  t = 0.01 * np.arange(len(q))
    # 2. one text file for each snapshot, columns x y u v:
    #    q, xy = read_series("piv/B*.dat", points=(0, 1), values=(2, 3), skip=3);  t = np.arange(len(q)) / 15
    # 3. a list of points, for example from an unstructured solver:
    #    q, xy = arrange(read("flow.h5", "p"), "tp"), read("flow.h5", "points");  t = read("flow.h5", "time")
    # return make(q, xy, t, names="uv", units=("m", "s"))
    raise NotImplementedError("write your own function own() first")
''')
md(r"""
**A test of the readers.** We write the first 12 snapshots of the ship in four formats and read them again. If you doubt the order of your axes, test it in the same way.
""")
code(r"""
S = {"ship": ship, "cylinder": cylinder, "own": own}[SOURCE]()

few = ship(); few_q, few_xy = few["q"][:12], few["xy"]
box = np.moveaxis(few_q.reshape(12, 42, 42, 3), 0, 2)                           # y, x, t, c as in MATLAB
gx, gy = few_xy[:42, 0], few_xy[::42, 1]
os.makedirs("test", exist_ok=True)
scipy.io.savemat("test/a.mat", {"u": box[..., 0], "v": box[..., 1]})
with h5py.File("test/b.h5", "w") as f: f["flow/p"] = few_q[..., 2]
np.savez("test/c.npz", u=few_q[..., 0], v=few_q[..., 1])
for k in range(12): np.savetxt(f"test/piv{k}.dat", np.c_[few_xy, few_q[k, :, :2]], header="x y u v", fmt="%.6f")

q1, xy1 = arrange(read("test/a.mat", "u", "v"), "yxtc", gx, gy)
q2 = arrange(read("test/b.h5", "flow/p"), "tp")
q3 = arrange(read("test/c.npz", "u", "v"), "tpc")
q4, xy4 = read_series("test/piv*.dat")
assert np.allclose(q1, few_q[..., :2]) and np.allclose(xy1, few_xy) and np.allclose(q2[..., 0], few_q[..., 2])
assert np.allclose(q3, few_q[..., :2]) and np.allclose(q4, few_q[..., :2], atol=1e-6) and np.allclose(xy4, few_xy)
print("the four formats give the same snapshots\n")
print(f"{SOURCE}: {S['q'].shape[0]} snapshots, {S['q'].shape[1]} points, components {S['names']}")
""")
md(r"""
**Files of a solver (`.vtu`, `.vtk`).** Colab does not have a reader. Install PyVista, and use this function in `own()`:

```python
# !pip install -q pyvista
import pyvista
def read_vtk(pattern, *fields):
    files = sorted(glob.glob(pattern), key=lambda f: [int(s) if s.isdigit() else s for s in re.split(r"(\d+)", f)])
    get = lambda m: np.column_stack([m.point_data[k] for k in fields])       # fields at the points, not in the cells
    return np.stack([get(pyvista.read(f)) for f in files]), np.array(pyvista.read(files[0]).points)
```

A fine mesh does not fit into the memory: 500 snapshots with a million points and three components take 6 GB. Cut a plane or a smaller box before you export.
""")
md(r"""
## 3. Check the data before you decompose them

A decomposition never fails. It also gives modes for a wrong file. So we look at the data first. Each line says `ok` or `LOOK`. A `LOOK` is not an error, but a question for you.

Two of the tests need a word:

- **Start-up.** The mean of the first half and that of the second half always differ a little. We compare the difference with that of neighboring pieces in the second half. If the flow is steady, the ratio is near 1.
- **Memory.** $C(\tau)$ is the correlation of the whole field with itself after the time $\tau$. Its integral is the time scale $T_i$. Snapshots closer than $2T_i$ are not independent, so the record holds about $T/2T_i$ independent ones.
""")
code(r'''
def fill(S):
    """Takes out points that never have a value or never change (solid), and fills single gaps from the snapshots before and after."""
    q = S["q"]; bad = ~np.isfinite(q)
    solid = bad.all((0, 2)) | (np.nan_to_num(q).std(0).max(1) < 1e-9 * np.nanstd(q))
    q, bad = q[:, ~solid].copy(), bad[:, ~solid]
    for p, c in zip(*np.nonzero(bad.any(0))):
        g = bad[:, p, c]; q[g, p, c] = np.interp(S["t"][g], S["t"][~g], q[~g, p, c]) if not g.all() else 0
    return {**S, "q": q, "xy": S["xy"][~solid], "solid": int(solid.sum()), "gaps": float(bad.mean()), "worst": float(bad.mean((0, 2)).max())}


def correlation(F, W):
    """C(tau) of the field: the mean of q'(t) q'(t + tau) over the points and the times, divided by its value for tau = 0."""
    M = len(F); Z = np.fft.rfft(F.reshape(M, -1), 2 * M, axis=0)
    return np.fft.irfft((np.abs(Z)**2) @ W, 2 * M)[:M // 2] / (M - np.arange(M // 2)) / (np.sum(F.reshape(M, -1)**2 @ W) / M)


def check(S, pieces=8):
    q, t = S["q"], S["t"]; M = len(q); say = lambda ok, text: print(("  ok    " if ok else "  LOOK  ") + text)
    say(S["gaps"] < 0.01 and S["worst"] < 0.2, f"{S['solid']} points without a flow taken out; {100*S['gaps']:.2f}% of the values were missing and are filled, at the worst point {100*S['worst']:.0f}%")
    dt = np.diff(t); step = np.median(dt)
    assert step > 0, "the times do not increase"
    say(np.allclose(dt, step, rtol=0.01), f"time step {step:.4g} {S['time']}" + ("" if np.allclose(dt, step, rtol=0.01) else f", but it goes from {dt.min():.3g} to {dt.max():.3g}: DMD and spectra need equal steps"))
    F = q - q.mean(0); e = np.sum(F**2, (1, 2)); jump = np.sum(np.diff(q, axis=0)**2, (1, 2))
    same = np.nonzero(jump < 1e-8 * np.median(e))[0]; say(len(same) == 0, f"{len(same)} snapshots equal to the one before" + (f", first at number {same[0] + 1}" if len(same) else ""))
    odd = np.nonzero(np.sqrt(e) > np.median(np.sqrt(e)) + 8 * np.median(np.abs(np.sqrt(e) - np.median(np.sqrt(e)))) + 0.2 * np.median(np.sqrt(e)))[0]
    say(len(odd) == 0, f"{len(odd)} snapshots far from all others" + (f": {odd[:5]}" if len(odd) else ""))
    rms = F.std((0, 1)); say(rms.max() < 10 * rms.min(), "rms of the fluctuation: " + ", ".join(f"{n} {r:.3g}" for n, r in zip(S["names"], rms)) + ("" if rms.max() < 10 * rms.min() else ". One component rules the sum: are the units the same?"))
    B = np.array([b.mean(0) for b in np.array_split(F, pieces)]); near = np.mean(np.diff(B[pieces // 2:], axis=0)**2); half = np.mean((B[:pieces // 2].mean(0) - B[pieces // 2:].mean(0))**2)
    drift = np.sqrt(half / (near * 2 / pieces)) if near > 1e-6 * np.mean(F**2) else 0
    say(drift < 2, f"start-up: the halves differ {drift:.1f} times as much as chance says")
    W = np.full(F[0].size, 1.0); C = correlation(F, W); zero = np.argmax(C < 0) if (C < 0).any() else len(C); again = C[zero:].max() if zero < len(C) else 0
    if again > 0.5: Ti = None; say(True, f"the flow repeats: the correlation comes back to {again:.2f}. More periods add nothing new")
    else: Ti = step * (C[:zero].sum() - 0.5); n = min(M, M * step / (2 * Ti)); say(n > 100, f"memory T_i = {Ti:.3g} {S['time']}: {M} snapshots hold about {n:.0f} independent ones")
    P = np.mean(np.abs(np.fft.rfft(F * np.hanning(M)[:, None, None], axis=0))**2, (1, 2)); f = np.fft.rfftfreq(M, step); top = P[f > 0.75 * f[-1]].sum() / P[1:].sum()
    say(top < 0.02, f"sampling: {100*top:.1f}% of the energy lies in the highest quarter of the frequencies, up to {f[-1]:.3g} per {S['time'] or 'unit'}" + ("" if top < 0.02 else ". Faster motions may be folded into the spectrum"))
    return dict(dt=step, Ti=Ti, C=C, f=f, P=P)


S = fill(S); R = check(S)
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(13, 3.6))
ax.plot(R["dt"] * np.arange(len(R["C"])), R["C"], color=ORANGE); ax.axhline(0, color=GRAY); ax.set(xlabel=f"time shift ({S['time']})", ylabel="correlation $C$", xlim=(0, R["dt"] * len(R["C"]) / 3))
ax2.loglog(R["f"][1:], R["P"][1:], color=BLUE); ax2.set(xlabel=f"frequency (1/({S['time']}))", ylabel="energy, all points"); plt.show()
''')
md(r"""
**What the ship shows.** Only a small part of the 642 snapshots is independent. Remember this number when you read the modes. The energy lies at many frequencies, without a sharp peak.

**Try it:** set `SOURCE = "cylinder"` and look at the same lines.
""")
md(r"""
## 4. The area of each point

POD looks for the most kinetic energy, and energy is an integral. So each point needs its area (or volume). On a fine region of a mesh many points stand for little area. Without the weights the modes belong to the mesh as much as to the flow.

For points in any order we connect them with triangles (tetrahedra in space) and give each corner its share. Triangles with a very long edge are left out, so that no area is counted across a body.
""")
code(r'''
def triangles(xy, longest=4.0):
    """Triangles or tetrahedra between the points, without those that have an edge much longer than usual there."""
    scale = np.ptp(xy, 0).max(); T = Delaunay((xy - xy.mean(0)) / scale, qhull_options="QJ Qbb Qc").simplices
    n = T.shape[1]; edge = np.max([np.linalg.norm(xy[T[:, i]] - xy[T[:, j]], axis=1) for i in range(n) for j in range(i)], 0)
    usual = np.full(len(xy), np.inf); [np.minimum.at(usual, T[:, i], edge) for i in range(n)]
    return T[edge <= longest * usual[T].max(1)]


def areas(xy, T):
    from math import factorial
    n = xy.shape[1]; E = xy[T[:, 1:]] - xy[T[:, :1]]; size = np.abs(np.linalg.det(E)) / factorial(n)
    return np.bincount(T.ravel(), np.repeat(size / (n + 1), n + 1), len(xy))


T = triangles(S["xy"]); A = areas(S["xy"], T)
print(f"area of all points {A.sum():.2f}, box around them {np.prod(np.ptp(S['xy'], 0)):.2f}; largest over median area of a point: {A.max()/np.median(A):.1f}")
W = np.repeat(A, len(S["names"]))                                               # one weight for each number in a snapshot


def show(ax, S, field, title, c=0, view=(0, 1), lim=None):
    """One component of a field, on the triangles. For points in space cut a plane first, or change view."""
    f = field.reshape(len(S["xy"]), -1)[:, c]; lim = lim or np.abs(f).max(); x, y = S["xy"][:, view[0]], S["xy"][:, view[1]]
    ax.tripcolor(Triangulation(x, y, T), f, cmap="RdBu_r", vmin=-lim, vmax=lim, shading="gouraud") if S["xy"].shape[1] == 2 else ax.scatter(x, y, c=f, s=4, cmap="RdBu_r", vmin=-lim, vmax=lim)
    ax.set_aspect("equal"); ax.grid(False); ax.set_title(title, fontsize=11)


mean = S["q"].mean(0); F = S["q"] - mean; k = len(F) // 2
fig, axes = plt.subplots(1, 3, figsize=(14, 4))
show(axes[0], S, mean - np.average(mean, axis=0, weights=A), f"mean of {S['names'][0]}, minus its average"); show(axes[1], S, F[k], f"fluctuation of {S['names'][0]} at one instant"); show(axes[2], S, F.std(0), f"rms of {S['names'][0]}"); plt.show()
''')
md(r"""
## 5. POD, tested on snapshots that were left out

The method of snapshots, $\mathbf C=\mathbf X^{\mathsf T}\mathbf W\mathbf X/M$, needs only a matrix of the size $M\times M$.

**The usual plot answers the wrong question.** It says how much energy the modes hold *in the snapshots that made them*. With enough modes that is always 100%, also for noise. We want to know how much they hold of the *flow*. So we make the modes from the first 70% of the record, leave a gap, and test them on the rest:

$$E_\text{test}(r)=\frac{\sum_k\sum_{j\le r}\left(\boldsymbol\phi_j^{\mathsf T}\mathbf W\boldsymbol q'_k\right)^2}{\sum_k\boldsymbol q_k'^{\mathsf T}\mathbf W\boldsymbol q'_k}$$

The gap matters, and a random choice of test snapshots does not work: each of them would have a neighbor among the others, almost the same picture.
""")
code(r'''
def pod(X, W):
    """X: one snapshot in each row, without the mean. Returns modes (columns), mean squares lambda and coefficients a (rows: times)."""
    lam, V = np.linalg.eigh((X * W) @ X.T / len(X)); lam, V = lam[::-1], V[:, ::-1]
    keep = lam > 1e-7 * lam[0]; lam, V = lam[keep], V[:, keep]
    return X.T @ V / np.sqrt(len(X) * lam), lam, V * np.sqrt(len(X) * lam)


def captured(phi, X, W):
    """Share of the energy of the snapshots X in the first 1, 2, ... modes."""
    return np.cumsum(np.sum(((X * W) @ phi)**2, 0)) / np.sum((X * W) * X)


X = S["q"].reshape(len(S["q"]), -1).astype(float); M = len(X)
Ti = R["Ti"] or 0; gap = max(1, int(np.ceil(2 * Ti / R["dt"]))); cut = int(0.7 * M)
train, test = np.arange(cut), np.arange(cut + gap, M)
m0 = X[train].mean(0)                                                           # the mean of the training data only
phi, lam, a = pod(X[train] - m0, W)
inside, outside = captured(phi, X[train] - m0, W), captured(phi, X[test] - m0, W)
assert np.allclose(inside, np.cumsum(lam) / lam.sum(), atol=1e-6)

pick = np.random.default_rng(0).permutation(M); mr = X[pick[:cut]].mean(0)
random = captured(pod(X[pick[:cut]] - mr, W)[0], X[pick[cut:]] - mr, W)

r = np.arange(1, len(inside) + 1)
plt.plot(r, 100 * inside, color=GRAY, label="snapshots that made the modes"); plt.plot(np.arange(1, len(random) + 1), 100 * random, color=BLUE, ls="--", label="left out at random (too kind)")
plt.plot(r, 100 * outside, color=ORANGE, lw=2.5, label="left out, later in time"); plt.xscale("log"); plt.ylim(0, 102); plt.xlabel("number of modes $r$"); plt.ylabel("energy captured, %"); plt.legend(); plt.show()
print(f"modes from {len(train)} snapshots, test on {len(test)}, gap of {gap}")
for n in (2, 6, 20, 60, 200):
    if n <= len(inside): print(f"r = {n:3d}: {100*inside[n-1]:5.1f}% of the first, {100*outside[n-1]:5.1f}% of the later ones, {100*random[min(n, len(random))-1]:5.1f}% at random")
need = lambda e, goal: int(np.argmax(e >= goal)) + 1 if (e >= goal).any() else None
print("modes for 80%: first part", need(inside, 0.8), "| later part", need(outside, 0.8) or f"not reached with {len(outside)} modes")
''')
code(r'''
fig, axes = plt.subplots(2, 3, figsize=(14, 7))
for j, ax in enumerate(axes.flat):
    if j < phi.shape[1]: show(ax, S, phi[:, j], f"mode {j+1}, {S['names'][0]}: {100*lam[j]/lam.sum():.1f}%")
plt.tight_layout(); plt.show()
''')
md(r"""
## 6. Are the modes converged?

Make the modes twice, from the first and from the second half of the record. A real pattern of the flow must appear in both. For each mode of the first half we compute how much of it lies in the space of the leading modes of the second half: 1 means the same, 0 means nothing.

Two modes with almost the same energy may be mixed in one half and not in the other. So we do not compare mode 1 with mode 1, but each mode with a group.
""")
code(r'''
h = (M - gap) // 2
one, two = (pod(X[s] - X[s].mean(0), W)[0] for s in (slice(0, h), slice(h + gap, 2 * h + gap)))


def agreement(one, two, n, extra=2):
    """For each of the first n modes of one half: the length of its shadow on the first n + extra modes of the other half."""
    return np.sqrt(np.sum(((one[:, :n].T * W) @ two[:, :n + extra])**2, 1))


n = min(10, one.shape[1], two.shape[1]); g = agreement(one, two, n)
plt.bar(np.arange(1, n + 1), g, color=ORANGE); plt.axhline(0.9, color=GRAY, ls="--"); plt.ylim(0, 1.02); plt.xlabel("mode of the first half"); plt.ylabel("found in the second half"); plt.show()
first = int(np.argmax(g < 0.9)) if (g < 0.9).any() else n
print("agreement:", np.round(g, 2)); print(f"the first {first} modes reach 0.9 without a break" if first else "not even the first mode reaches 0.9")
''')
md(r"""
## 7. DMD against two simple rivals

DMD finds the best linear rule $\boldsymbol a_{k+1}=\mathbf A\boldsymbol a_k$, here for the first $r$ POD coefficients. We start it from many snapshots of the later part and compare with the truth. Two forecasts cost nothing, and DMD has to beat both:

- **"Nothing changes"**: the last snapshot stays. Good for a short time.
- **"The mean"**: no fluctuation at all. Its error is 100% by definition, and for a long time nothing is better in a turbulent flow.

The error is measured on the whole field, so what the $r$ modes leave out counts as well.
""")
code(r'''
def rule(a, r):
    """The matrix A of a[k+1] = A a[k], by least squares, for the first r coefficients."""
    return np.linalg.lstsq(a[:-1, :r], a[1:, :r], rcond=None)[0].T


def errors(A, r, X, steps):
    """rms error of the forecast over the rms fluctuation, for 0, 1, ... steps ahead: DMD and 'nothing changes'."""
    b = (X * W) @ phi[:, :r]; full = np.sum((X * W) * X, 1); G = (X * W) @ X.T; out, z = [], b.copy()
    for s in range(steps + 1):
        n = len(X) - s; dmd = full[s:] - 2 * np.sum(b[s:] * z[:n], 1) + np.sum(z[:n]**2, 1)
        out.append([np.sqrt(max(np.mean(dmd), 0) / np.mean(full[s:])), np.sqrt(max(np.mean(full[s:] + full[:n] - 2 * np.diagonal(G, s)), 0) / np.mean(full[s:]))]); z = z @ A.T
    return np.array(out)


steps = min(len(test) // 2, 40); Xt = X[test] - m0
ranks = [n for n in (2, 6, 20, 60) if n <= min(phi.shape[1], len(train) // 3)]
for c, n in zip((BLUE, ORANGE, RED, "#2f6f4f"), ranks): e = errors(rule(a, n), n, Xt, steps); plt.plot(R["dt"] * np.arange(steps + 1), 100 * e[:, 0], color=c, label=f"DMD, {n} modes")
plt.plot(R["dt"] * np.arange(steps + 1), 100 * e[:, 1], color=GRAY, lw=4, alpha=0.6, label="nothing changes"); plt.axhline(100, color=GRAY, ls="--", label="the mean")
plt.ylim(0, 160); plt.xlabel(f"forecast time ({S['time']})"); plt.ylabel("error, % of the fluctuation"); plt.legend(fontsize=10); plt.show()

r = ranks[-1]; A_ = rule(a, r); z = np.linalg.eigvals(A_); w = np.log(z.astype(complex)) / R["dt"]
best = min(ranks, key=lambda n: errors(rule(a, n), n, Xt, steps)[steps // 4, 0]); E = errors(rule(a, best), best, Xt, steps)
better = [s for s in range(1, steps + 1) if E[s, 0] < min(0.95, 0.95 * E[s, 1])]
print(f"DMD with {best} modes beats both rivals by 5% or more " + (f"from {better[0]*R['dt']:.3g} to {better[-1]*R['dt']:.3g} {S['time']}" if better else "at no time"))
slow = np.argsort(-w.real)[:8]; print("slowest decay of the rule with", r, "modes: f =", np.round(np.abs(w[slow].imag) / 2 / np.pi, 3), " growth rate =", np.round(w[slow].real, 3))
''')
md(r"""
**What the ship shows.** The eigenvalues of a turbulent flow decay. This is not a property of single eddies. It is what a linear rule does when it cannot predict: it goes back to the mean. For the cylinder the growth rates are zero and the forecast stays good.

## 8. Graduate: spectral POD

For a flow with many frequencies, spectral POD asks for the patterns at each frequency separately. The record is cut into blocks. If the first eigenvalue is far above the second one, a single pattern rules at this frequency.

There is a price: few blocks. The first of $N_b$ eigenvalues has a share of at least $1/N_b$, and for pure noise it is larger still. We compare with noise of the same size.
""")
code(r'''
def spod(X, W, dt, block, keep=3):
    win = np.sin(np.pi * (np.arange(block) + 0.5) / block)**2; at = range(0, len(X) - block + 1, block // 2)
    Q = np.stack([np.fft.rfft(X[i:i + block] * win[:, None], axis=0) for i in at]) * np.sqrt(W) / np.sqrt(np.sum(win**2) * len(at))
    lam, modes = [], []
    for m in range(Q.shape[1]):
        s, V = np.linalg.eigh(Q[:, m] @ Q[:, m].conj().T); s, V = s[::-1].clip(0), V[:, ::-1]
        lam.append(s); modes.append((Q[:, m].T @ V[:, :keep].conj()) / np.sqrt(np.maximum(s[:keep], 1e-30)) / np.sqrt(W)[:, None])
    return np.fft.rfftfreq(block, dt), np.array(lam), modes


X0 = X - X.mean(0); block = 2 * (M // 10); W1 = np.maximum(W, 1e-12 * W.max())
f, L, modes = spod(X0, W1, R["dt"], block); share = L[:, 0] / L.sum(1)
noise = spod(np.random.default_rng(1).standard_normal((M, 400)), np.ones(400), R["dt"], block)[1]; level = (noise[:, 0] / noise.sum(1))[1:-1].mean()
fig, (ax, ax2, ax3) = plt.subplots(1, 3, figsize=(15, 3.8))
ax.loglog(f[1:-1], L[1:-1, 0], color=ORANGE, label="first"); ax.loglog(f[1:-1], L[1:-1, 1], color=BLUE, label="second"); ax.set(xlabel="frequency", ylabel="energy", title=f"{L.shape[1]} blocks of {block} snapshots"); ax.legend()
ax2.semilogx(f[1:-1], 100 * share[1:-1], color=ORANGE); ax2.axhline(100 * level, color=GRAY, ls="--"); ax2.set(xlabel="frequency", ylabel="share of the first pattern, %", title="dashed: noise"); ax2.set_ylim(0, 102)
busy = L.sum(1) > 0.02 * L.sum(1).max(); busy[[0, -1]] = False; m = int(np.argmax(np.where(busy, share, 0))); show(ax3, S, modes[m][:, 0].real, f"first pattern at f = {f[m]:.3g}, {S['names'][0]}"); plt.show()
print(f"clearest pattern: f = {f[m]:.3g}, share {100*share[m]:.0f}%, noise {100*level:.0f}%")
''')
md(r"""
## 9. What you may claim

The next cell collects the answers in sentences. It cannot know your flow. It repeats what the tests said.
""")
code(r'''
def verdict():
    n = None if R["Ti"] is None else M * R["dt"] / (2 * R["Ti"]); i = min(20, len(inside)) - 1
    yield f"The record has {M} snapshots" + (" of a flow that repeats." if n is None else f", about {n:.0f} of them independent.")
    yield f"{i+1} modes hold {100*inside[i]:.0f}% of the energy of the snapshots that made them and {100*outside[i]:.0f}% of later ones. Quote the second number."
    yield f"{first} leading modes appear in both halves of the record." if first else "No single mode is the same in both halves. Do not explain the shape of one mode. The space of many modes may still be useful."
    yield f"DMD beats 'nothing changes' and 'the mean' up to {better[-1]*R['dt']:.3g} {S['time']}." + ("" if better[-1] < steps else " This is as far as we tested.") if better else "DMD does not beat the simple rivals. Do not use it for a forecast."
    yield f"At f = {f[m]:.3g} one pattern holds {100*share[m]:.0f}% of the energy" + (", clearly more than for noise." if share[m] > 1.5 * level else ", not clearly more than for noise.")


for s in verdict(): print("•", s)
np.savez_compressed("modes.npz", points=S["xy"], area=A, mean=m0.reshape(mean.shape), modes=phi[:, :20].T.reshape(-1, *mean.shape), energy=lam[:20] / lam.sum(), coefficients=a[:, :20], time=S["t"][train])
np.savetxt("coefficients.csv", np.c_[S["t"][train], a[:, :10]], delimiter=",", header="time," + ",".join(f"a{j+1}" for j in range(a[:, :10].shape[1])), comments="")
print("\nsaved: modes.npz and coefficients.csv")
# from google.colab import files; files.download("modes.npz")
''')
md(r"""
## 10. Exercises

The expected numbers belong to the exercises 1 to 5 with the data of this site. Yours may differ a little in the last digit.

**1.** Set `SOURCE = "cylinder"` and run all cells. How much energy do two modes hold, and which frequency does DMD find?

**2.** Which is better, a long record or a dense one? Make the POD of section 5 (a) with every fourth of the training snapshots and (b) with the first quarter of them. Both have the same number. Test both on the same later part, with 60 modes.

**3.** The ship is symmetric about $y=0$, so the mirrored flow is just as likely. Add the mirrored training snapshots, $(u,-v,w)$ at $-y$. How much more of the later energy do 60 modes hold?

**4.** Replace the snapshots by random numbers with the same size. What do the two curves of section 5 show now?

**5. Graduate.** Give the linear rule of section 7 a memory: predict $\boldsymbol a_{k+1}$ from $\boldsymbol a_k$ and $\boldsymbol a_{k-1}$, with 20 modes. Compare the errors after five steps.

**6.** Now your own data. Write `own()`, run the notebook, and answer first: how many independent snapshots do you have?

<details><summary><b>Expected numbers</b></summary>

1. Two modes hold @@one.e@@% of the energy, also of the later snapshots. DMD finds $St=@@one.f@@$ and its multiples.
2. Every fourth snapshot: @@two.a@@%. The first quarter: @@two.b@@%. All of them: @@two.c@@%. A quarter of the files costs little if it covers the whole time. A short record costs much, because its neighbors are not independent.
3. From @@two.c@@% to @@three.a@@%. This costs no computer time. It is allowed only if the geometry and the wind are symmetric.
4. 200 modes hold @@four.a@@% of the energy of the snapshots that made them, and @@four.b@@% of the others. The first number looks like a result. The second one is what is there.
5. The error after five steps is @@five.a@@% without memory and @@five.b@@% with it. @@five.say@@

</details>
""")
code("# Your work")
