md(r"""
# Conical flow and the method of characteristics in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/conical-flow-characteristics.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/cones-and-wedges.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The flow over a cone
2. Cone and wedge
3. An inlet from conical flow
4. A nozzle of minimum length
5. One step in axisymmetric flow
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import brentq, minimize_scalar

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G = 1.4
""")

md(r"""
## 1. The flow over a cone

The velocity is divided by the maximum speed $\sqrt{2c_pT_0}$. On a ray at the angle $\theta$

$$v_\theta=\frac{dv_r}{d\theta},\qquad
\frac{dv_\theta}{d\theta}=\frac{v_\theta^2v_r-a^2\,(2v_r+v_\theta\cot\theta)}{a^2-v_\theta^2},\qquad a^2=\frac{\gamma-1}{2}\,(1-v_r^2-v_\theta^2)$$

We choose the shock angle, integrate from the shock toward the axis, and stop where $v_\theta=0$. That ray is the surface.
""")
code(r'''
def shock(M, beta):
    """Oblique shock: deflection, Mach number behind it, pressure ratio, ratio of total pressures."""
    n = (M * np.sin(beta)) ** 2
    delta = np.arctan(2 / np.tan(beta) * (n - 1) / (M**2 * (G + np.cos(2 * beta)) + 2))
    p = 1 + 2 * G / (G + 1) * (n - 1)
    r = (G + 1) * n / ((G - 1) * n + 2)
    M2 = np.sqrt((1 + (G - 1) / 2 * n) / (G * n - (G - 1) / 2)) / np.sin(beta - delta)
    return delta, M2, p, (r**G / p) ** (1 / (G - 1))


def p0_over_p(M):
    return (1 + (G - 1) / 2 * M**2) ** (G / (G - 1))


def speed(M):
    return 1 / np.sqrt(1 + 2 / ((G - 1) * M**2))


def mach(V):
    return np.sqrt(2 / (G - 1) * V**2 / (1 - V**2))


def taylor_maccoll(t, v):
    vr, vt = v
    a2 = (G - 1) / 2 * (1 - vr**2 - vt**2)
    return [vt, (vt**2 * vr - a2 * (2 * vr + vt / np.tan(t))) / (a2 - vt**2)]


def from_shock(M, beta):
    """The cone that belongs to a shock angle."""
    delta, M2, p2, p0 = shock(M, beta)
    V = speed(M2)
    surface = lambda t, v: v[1]
    surface.terminal = True
    s = solve_ivp(taylor_maccoll, [beta, 1e-4], [V * np.cos(beta - delta), -V * np.sin(beta - delta)],
                  events=surface, rtol=1e-9, atol=1e-11, dense_output=True)
    Mc = mach(s.y[0, -1])
    return dict(beta=beta, cone=s.t[-1], M2=M2, Mc=Mc, p0=p0, p=p2 * p0_over_p(M2) / p0_over_p(Mc), sol=s.sol)


def largest_cone(M):
    r = minimize_scalar(lambda b: -from_shock(M, b)["cone"], bounds=(np.arcsin(1 / M) + 1e-3, np.pi / 2 - 1e-3), method="bounded")
    return r.x, -r.fun


def cone(M, half_angle):
    top, most = largest_cone(M)
    if half_angle > most:
        raise ValueError("the shock is detached")
    return from_shock(M, brentq(lambda b: from_shock(M, b)["cone"] - half_angle, np.arcsin(1 / M) + 1e-6, top))


c = cone(2.0, np.radians(15))
print(f"shock {np.degrees(c['beta']):.2f} deg, surface Mach number {c['Mc']:.3f}, Cp {(c['p'] - 1) / (0.5 * G * 4):.4f}, total pressure {c['p0']:.4f}")
''')

md(r"""
## 2. Cone and wedge

The cone disturbs the stream less, and its shock stays attached up to much larger angles.
""")
code(r'''
def wedge(M, delta):
    top = minimize_scalar(lambda b: -shock(M, b)[0], bounds=(np.arcsin(1 / M), np.pi / 2), method="bounded")
    if delta > -top.fun:
        return None
    b = brentq(lambda b: shock(M, b)[0] - delta, np.arcsin(1 / M) + 1e-9, top.x)
    return b, shock(M, b)[2]


M = 2.0
fig, axes = plt.subplots(1, 2, figsize=(10, 4))
angles = np.arange(2, np.degrees(largest_cone(M)[1]), 2)
cones = [cone(M, np.radians(a)) for a in angles]
axes[0].plot(angles, [np.degrees(c["beta"]) for c in cones], color=ORANGE, label="cone")
axes[1].plot(angles, [(c["p"] - 1) / (0.5 * G * M**2) for c in cones], color=ORANGE)
w = [(a, *wedge(M, np.radians(a))) for a in np.arange(1, 22.9, 1)]
axes[0].plot([q[0] for q in w], [np.degrees(q[1]) for q in w], color=BLUE, label="wedge")
axes[1].plot([q[0] for q in w], [(q[2] - 1) / (0.5 * G * M**2) for q in w], color=BLUE)
axes[0].set(xlabel="half-angle, degrees", ylabel="shock angle, degrees")
axes[1].set(xlabel="half-angle, degrees", ylabel="$C_p$ on the surface")
axes[0].legend()
plt.tight_layout()
plt.show()
''')

md(r"""
## 3. An inlet from conical flow

The same equation also describes a stream that is compressed toward a point. We start at the last shock, behind which the flow is parallel to the axis, and integrate away from it until the stream is parallel to the axis again. That is the free stream. A streamline follows from $dr/d\theta=r\,v_r/v_\theta$.
""")
code(r'''
def busemann(M2, beta):
    """M2, beta: Mach number ahead of the last shock and its angle to the stream."""
    delta, M3, p, p0 = shock(M2, beta)
    V = speed(M2)

    def rhs(t, y):
        return [*taylor_maccoll(t, y[:2]), y[0] / y[1]]              # the third unknown is ln r

    parallel = lambda t, y: y[0] * np.sin(t) + y[1] * np.cos(t) + 1e-5
    parallel.terminal = True
    s = solve_ivp(rhs, [beta - delta, np.pi], [V * np.cos(beta), -V * np.sin(beta), 0], events=parallel, rtol=1e-9, atol=1e-11, max_step=0.01)
    r = np.exp(s.y[2])
    return r * np.cos(s.t), r * np.sin(s.t), mach(np.hypot(*s.y[:2, -1])), M3, p0


x, y, M1, M3, p0 = busemann(2.0, np.radians(40))
fig, ax = plt.subplots(figsize=(9, 3))
ax.plot(x, y, color="k", lw=2)
ax.plot([0, x[0]], [0, y[0]], color=RED, lw=2, label="last shock")
ax.plot([0, x[-1]], [0, y[-1]], color=BLUE, ls="--", label="first Mach wave")
ax.set(aspect="equal", xlabel="x", ylabel="r", title=f"Mach {M1:.2f} to {M3:.2f}, total pressure {p0:.3f}")
ax.legend()
plt.show()
A = lambda M: (2 / (G + 1) * (1 + (G - 1) / 2 * M**2)) ** ((G + 1) / (2 * (G - 1))) / M
print(f"contraction from the contour {(y[-1] / y[0])**2:.3f}, from mass conservation {p0 * A(M1) / A(M3):.3f}")
''')

md(r"""
## 4. A nozzle of minimum length

Along $C^-$ the sum $\theta+\nu$ is constant, along $C^+$ the difference $\theta-\nu$. A fan of $n$ waves leaves the corner of the sonic throat. Wave $i$ has $\theta=\nu=\theta_i$ there. Where it meets the reflection of wave $j$,

$$\theta=\theta_i-\theta_j,\qquad \nu=\theta_i+\theta_j$$

Only the places of the points have to be computed.
""")
code(r'''
def nu(M):
    k = np.sqrt((G + 1) / (G - 1))
    b = np.sqrt(M**2 - 1)
    return k * np.arctan(b / k) - np.arctan(b)


def mach_of_nu(v):
    return brentq(lambda M: nu(M) - v, 1, 60)


def meet(p, a, q, b):
    """Point where the line from p at the angle a meets the line from q at the angle b."""
    s, r = np.tan(a), np.tan(b)
    x = (q[1] - p[1] + s * p[0] - r * q[0]) / (s - r)
    return x, p[1] + s * (x - p[0])


def nozzle(Me, n):
    """Upper half of the nozzle. The half-height of the throat is 1. Returns the net and the wall."""
    top = nu(Me) / 2
    fan = top * np.arange(1, n + 1) / n
    state = lambda t, v: (t, np.arcsin(1 / mach_of_nu(v)))
    previous = [(0.0, 1.0, *state(t, t)) for t in fan]               # x, y, direction, Mach angle
    wall, angle, net = [(0.0, 1.0)], top, []
    for j in range(n):
        row = []
        for i in range(j, n):
            t, mu = state(fan[i] - fan[j], fan[i] + fan[j])
            a = previous[i - j + (1 if j else 0)]
            down = (a[2] - a[3] + t - mu) / 2
            if i == j:
                x, y = a[0] - a[1] / np.tan(down), 0.0
            else:
                b = row[-1]
                x, y = meet(a, down, b, (b[2] + b[3] + t + mu) / 2)
            row.append((x, y, t, mu))
        b = row[-1]
        wall.append(meet(wall[-1], (angle + b[2]) / 2, b, b[2] + b[3]))
        angle, previous = b[2], row
        net.append(row)
    return net, np.array(wall)


Me = 2.2
net, wall = nozzle(Me, 12)
fig, ax = plt.subplots(figsize=(9, 3.6))
n = len(net)
for i in range(n):                                                   # C- from the corner, C+ from the axis to the wall
    ax.plot([0] + [net[j][i - j][0] for j in range(i + 1)], [1] + [net[j][i - j][1] for j in range(i + 1)], color=ORANGE, lw=0.9)
    ax.plot([q[0] for q in net[i]] + [wall[i + 1, 0]], [q[1] for q in net[i]] + [wall[i + 1, 1]], color=BLUE, lw=0.9)
ax.plot(*wall.T, "k", lw=2.5)
ax.set(aspect="equal", xlabel="x / half-height of the throat", title=f"Nozzle for Mach {Me}")
plt.show()
print(f"wall angle {np.degrees(nu(Me) / 2):.2f} deg, exact area ratio {A(Me):.4f}")
for m in (6, 16, 60):
    w = nozzle(Me, m)[1]
    print(f"{m:3d} waves: exit height {w[-1, 1]:.4f}, length {w[-1, 0]:.3f}")
''')

md(r"""
## 5. One step in axisymmetric flow

With $s$ as the length along the characteristic

$$d(\theta+\nu)=\frac{\sin\mu\sin\theta}{r}\,ds\;\text{ on }C^-,\qquad d(\theta-\nu)=-\frac{\sin\mu\sin\theta}{r}\,ds\;\text{ on }C^+$$

The flow over a cone is an exact solution. We take two points from it, compute the third, and compare.
""")
code(r'''
c = cone(3.0, np.radians(15))


def exact(x, r):
    t = np.arctan2(r, x)
    vr, vt = c["sol"](t)
    return t + np.arctan2(vt, vr), mach(np.hypot(vr, vt))


def step(p1, p2, source=1):
    """Point 3 from C- through p1 and C+ through p2, with mean values, repeated."""
    (x1, r1), (x2, r2) = p1, p2
    t1, M1 = exact(*p1)
    t2, M2 = exact(*p2)
    m = lambda M: np.arcsin(1 / M)
    f = lambda t, M, r: np.sin(m(M)) * np.sin(t) / r
    t, M = t1, M1
    for _ in range(60):
        x, r = meet(p1, (t1 - m(M1) + t - m(M)) / 2, p2, (t2 + m(M2) + t + m(M)) / 2)
        minus = t1 + nu(M1) + source * (f(t1, M1, r1) + f(t, M, r)) / 2 * np.hypot(x - x1, r - r1)
        plus = t2 - nu(M2) - source * (f(t2, M2, r2) + f(t, M, r)) / 2 * np.hypot(x - x2, r - r2)
        t, M = (minus + plus) / 2, mach_of_nu((minus - plus) / 2)
    return x, r, t, M


for d in (6, 3, 1.5):                                                # angle between the rays of points 1 and 2, around 20 degrees
    a, b = (1, np.tan(np.radians(20 + d / 2))), (1, np.tan(np.radians(20 - d / 2)))
    x, r, t, M = step(a, b)
    te, Me_ = exact(x, r)
    _, _, tp, Mp = step(a, b, source=0)
    print(f"rays {d:3.1f} deg apart: error of the direction {np.degrees(abs(t - te)):.4f} deg, of M {abs(M - Me_):.5f}; without the source term {np.degrees(abs(tp - te)):.3f} deg, {abs(Mp - Me_):.4f}")
''')
md(r"""
The error with the source term falls much faster than the step. Without it the step solves another flow.
""")

md(r"""
## 6. Exercises

1. **Probe.** A cone of 10° shows its shock at 29.0°. Find the Mach number with `brentq`. How does the accuracy change at Mach 4?
2. **Pressure drag of a nose.** Plot $C_D=C_p$ of a cone of 15° between Mach 1.6 and 6. Compare it with $2\sin^2$ of the half-angle (Newton).
3. **Inlet.** Vary the angle of the last shock at a fixed Mach number of 2 ahead of it. How do free-stream Mach number and total pressure change?
4. **Nozzle.** Find the length of the shortest nozzle for exit Mach numbers from 1.5 to 4, in heights of the test section. Which Mach number needs the longest nozzle for its test section?
5. **March.** Repeat the step of section 5 along a line of 20 points between the shock and the surface. On the surface use $\theta=15^\circ$. Which boundary condition holds at the shock?

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
