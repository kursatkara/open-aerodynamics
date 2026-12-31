md(r"""
# Feedback, models and learning, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/feedback-and-learning.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/wake-control.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A wake as an oscillator
2. Feedback with a late signal
3. The least effort
4. A reduced model of an actuator: DMD with delays
5. Learning a law from trials
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq
from scipy.linalg import solve_continuous_are

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. A wake as an oscillator

**Intuition first.** A swing that pushes itself: small motions grow, large ones are limited. Just above its first instability a wake behaves like this. With the state $A=x+iy$, the growth rate $\sigma$, the frequency $\omega$ and the saturation $l$:

$$\frac{dA}{dt}=(\sigma+i\omega)A-l|A|^2A+u$$

Without control the amplitude ends at $\sqrt{\sigma/l}$. The function below solves the equation with fourth-order Runge–Kutta steps. The control $u$ is held constant during a step, as in a computer that samples the flow.
""")
code(r'''
def simulate(law, sigma=0.1, omega=1.0, l=0.1, A0=1.0, T=160.0, dt=0.02, tau=0.0, umax=np.inf, on=0.0):
    """law(A) gives the action from the measured state, which is late by tau. Returns t, A, u."""
    n = int(round(T / dt)); lag = int(round(tau / dt)); A = np.zeros(n + 1, complex); u = np.zeros(n + 1); A[0] = A0
    f = lambda a, u: (sigma + 1j * omega) * a - l * abs(a)**2 * a + u
    for i in range(n):
        if i * dt >= on and i >= lag:
            u[i] = np.clip(law(A[i - lag]), -umax, umax)
        k1 = f(A[i], u[i]); k2 = f(A[i] + dt / 2 * k1, u[i]); k3 = f(A[i] + dt / 2 * k2, u[i]); k4 = f(A[i] + dt * k3, u[i])
        A[i + 1] = A[i] + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    u[-1] = u[-2]
    return np.arange(n + 1) * dt, A, u

t, A, _ = simulate(lambda a: 0.0, A0=0.01, T=100)
C = 1 / 0.01**2 - 1; exact = 1 / np.sqrt(1 + C * np.exp(-0.2 * t))
print(f"half of the final amplitude at t = {t[np.argmax(abs(A) > 0.5)]:.1f},  formula {np.log(C / 3) / 0.2:.1f}")
plt.plot(t, A.real, color=BLUE, label="x"); plt.plot(t, exact, "--", color=GRAY, label="amplitude, formula"); plt.xlabel("time"); plt.legend(); plt.show()
''')
md(r"""
## 2. Feedback with a late signal

The law $u=-K\,\mathrm{Re}\left[e^{i\varphi}A(t-\tau)\right]$ changes the growth rate to about

$$\sigma_c\approx\sigma-\frac K2\cos(\omega\tau-\varphi)$$

The exact growth of small disturbances follows from the roots $s$ of

$$(s-\sigma)^2+\omega^2+K e^{-s\tau}\left[(s-\sigma)\cos\varphi-\omega\sin\varphi\right]=0$$

We look for the roots with Newton steps from many starting points and keep the one that grows most.
""")
code(r'''
def growth(K, taus, sigma=0.1, omega=1.0, phi=0.0):
    """Growth rate of the least stable root for each delay, found by Newton steps from many starts."""
    F = lambda s, tau: (s - sigma)**2 + omega**2 + K * np.exp(-s * tau) * ((s - sigma) * np.cos(phi) - omega * np.sin(phi))
    best = []
    for tau in taus:
        r = []
        for s in [complex(a, b) for a in (-0.3, 0.0, 0.2) for b in np.arange(0.2, 6, 0.6)]:
            for _ in range(40):
                h = 1e-6; d = (F(s + h, tau) - F(s - h, tau)) / (2 * h); step = F(s, tau) / d; s -= step
                if abs(step) < 1e-12 or abs(s) > 1e3: break
            if abs(s) < 50 and abs(F(s, tau)) < 1e-8: r.append(s.real)
        best.append(max(r))
    return np.array(best)

taus = np.linspace(0, np.pi, 60)
for K, col in ((0.4, BLUE), (1.0, ORANGE)):
    plt.plot(taus / 2 / np.pi, growth(K, taus), color=col, label=f"K = {K}")
    plt.plot(taus / 2 / np.pi, 0.1 - K / 2 * np.cos(taus), "--", color=col, lw=1)
    print(f"K = {K}: control works up to a delay of {brentq(lambda q: growth(K, [q])[0], 0.5, 1.3):.2f}")
plt.axhline(0, color=GRAY, lw=1); plt.axhline(0.1, color=GRAY, ls=":"); plt.xlabel("delay in periods"); plt.ylabel("growth rate"); plt.legend(); plt.show()
''')
md(r"""
Dashed: the estimate. Above zero the control fails. A higher gain narrows the range of delays that work.
""")
code(r'''
fig, ax = plt.subplots(1, 2, figsize=(12, 3.8), sharey=True)
for a, tau in zip(ax, (0.0, 1.4)):
    t, A, u = simulate(lambda a: -0.4 * a.real, tau=tau, on=40)
    a.plot(t, A.real, color=BLUE, label="x"); a.plot(t, u, color=ORANGE, label="u"); a.set(title=f"delay {tau / 2 / np.pi:.2f} periods", xlabel="time")
ax[0].legend(); plt.show()
''')
md(r"""
## 3. The least effort

Which linear law makes $\int u^2\,dt$ smallest? The Riccati equation answers it, here with a very small weight on the state. The unstable eigenvalues are moved to their mirror images, and

$$k_1=4\sigma,\qquad k_2=\frac{4\sigma^2}{\omega}$$
""")
code(r'''
for sigma, omega in ((0.1, 1.0), (0.15, 1.2)):
    M = np.array([[sigma, -omega], [omega, sigma]]); B = np.array([[1.0], [0.0]])
    P = solve_continuous_are(M, B, 1e-9 * np.eye(2), np.eye(1)); k = (B.T @ P)[0]
    print(f"sigma {sigma}: k = {np.round(k, 4)}, formula {4 * sigma:.4f} {4 * sigma**2 / omega:.4f}; eigenvalues {np.round(np.linalg.eigvals(M - B @ k[None]), 3)}")
''')
md(r"""
## 4. A reduced model of an actuator

The jet of a sweeping jet actuator moves from side to side over the exit. We make a **synthetic** signal of this kind: a jet whose position follows a smoothed square wave. It is not data of a real actuator.

Each snapshot holds the speed at a few points of the exit. A linear rule from one snapshot to the next needs more information than that, so we stack several past snapshots (delay coordinates):

$$\mathbf h_k=\begin{bmatrix}\mathbf x_k\\ \mathbf x_{k-1}\\ \vdots\\ \mathbf x_{k-d+1}\end{bmatrix},\qquad \mathbf h_{k+1}\approx\mathbf A\,\mathbf h_k$$
""")
code(r'''
f0, dt = 263.5, 1e-4                                    # Hz, s
y = np.linspace(-1, 1, 15); time = np.arange(400) * dt
where = 0.55 * np.tanh(2.5 * np.sin(2 * np.pi * f0 * time)) / np.tanh(2.5)
X = np.exp(-((y[:, None] - where) / 0.35)**2)            # speed at 15 points, 400 times

def dmd(X, r, delays=1):
    """Exact DMD of rank r with delay coordinates. Returns eigenvalues, modes, strengths."""
    H = np.vstack([X[:, delays - 1 - j: X.shape[1] - j] for j in range(delays)]); a, b = H[:, :-1], H[:, 1:]
    U, s, Vt = np.linalg.svd(a, full_matrices=False); U, s, Vt = U[:, :r], s[:r], Vt[:r]
    lam, W = np.linalg.eig(U.T @ b @ Vt.T / s); Phi = b @ Vt.T / s @ W
    return lam, Phi, np.linalg.lstsq(Phi, a[:, 0], rcond=None)[0]

train = 200
for r, d in ((10, 1), (11, 20), (21, 20)):
    lam, Phi, b = dmd(X[:, :train], r, d); k = np.arange(400 - d + 1)
    model = ((Phi * b) @ lam[:, None] ** k).real[:15]; truth = X[:, d - 1:]          # column 0 is the time step d - 1
    late = slice(train - d + 1, None)                                               # the 200 snapshots that no model has seen
    assert model[:, late].shape == truth[:, late].shape == (15, 400 - train) and np.isfinite(model).all()
    error = np.linalg.norm(model[:, late] - truth[:, late]) / np.linalg.norm(truth[:, late])
    first = lam[np.argmin(abs(np.angle(lam) / 2 / np.pi / dt - f0))]
    print(f"rank {r:2d}, {d:2d} delays: error of the prediction {100 * error:6.1f} %, frequency {np.angle(first) / 2 / np.pi / dt:.1f} Hz, |lambda| = {abs(first):.5f}")

fig, ax = plt.subplots(1, 2, figsize=(12, 4)); q = np.linspace(0, 2 * np.pi, 200)
ax[0].plot(np.cos(q), np.sin(q), color=GRAY, lw=1); ax[0].plot(lam.real, lam.imag, "o", color=ORANGE); ax[0].set(aspect="equal", title="eigenvalues, 20 delays", xlabel="Re", ylabel="Im")
ax[1].plot(time[d - 1:] * 1000, truth[11], color=BLUE, label="signal"); ax[1].plot(time[d - 1:] * 1000, model[11], "--", color=ORANGE, label="model"); ax[1].axvline(time[train] * 1000, color=GRAY)
ax[1].set(xlabel="time, ms", title="one point of the exit; prediction right of the line", xlim=(10, 32)); ax[1].legend(); plt.show()
''')
md(r"""
Without delays the model fails although the signal is periodic. All three models are compared with the same 200 snapshots, which were not used for the fit. With 20 delays a small rank predicts many cycles. All eigenvalues of a periodic signal lie on the unit circle.

## 5. Learning a law from trials

Now nobody tells us the model or the delay. We only get the reward of a trial, the mean of $-(|A|^2+2u^2)$ over a time of 40. The law is $u=-(k_1x+k_2y)$, the signal is late by 0.8, and $|u|\le0.5$. The method compares pairs of trials with slightly changed gains:

$$\boldsymbol\theta\leftarrow\boldsymbol\theta+\frac{a}{2n\epsilon}\sum_{i=1}^{n}\left[J(\boldsymbol\theta+\epsilon\mathbf d_i)-J(\boldsymbol\theta-\epsilon\mathbf d_i)\right]\mathbf d_i$$

Here we use the plain rule with a limit on the length of a step.
""")
code(r'''
def reward(k):
    _, A, u = simulate(lambda a: -(k[0] * a.real + k[1] * a.imag), T=40, dt=0.05, tau=0.8, umax=0.5)
    return -np.mean(abs(A)**2 + 2 * u**2)

fig, ax = plt.subplots(figsize=(7.5, 4))
for seed, col in ((1, BLUE), (2, ORANGE), (3, RED)):
    rng = np.random.default_rng(seed); k = np.zeros(2); eps, a, n = 0.1, 0.3, 4; history = [reward(k)]
    for step in range(40):
        g = np.zeros(2)
        for _ in range(n):
            d = rng.normal(size=2); g += (reward(k + eps * d) - reward(k - eps * d)) * d
        move = a * g / (2 * n * eps); k = k + move * min(1, 0.15 / np.linalg.norm(move)); history.append(reward(k))
    ax.plot(np.arange(41) * 2 * n, history, color=col, label=f"start {seed}")
    print(f"start {seed}: k = {np.round(k, 2)}, gain {np.hypot(*k):.2f}, phase {np.degrees(np.arctan2(-k[1], k[0])):.0f} deg, reward {history[-1]:.3f}")
ax.set(xlabel="number of trials", ylabel="reward"); ax.legend(); plt.show()
print(f"delay as an angle: {np.degrees(0.8):.0f} deg;  the same gain without a phase: reward {reward([np.hypot(*k), 0]):.3f}")
''')
md(r"""
The learned phase corrects most of the delay. The method has found out that its signal is late. A simple law with two numbers is enough here. Always compare a neural network with such a law.

## 6. Exercises

1. In section 2 add the phase $\varphi=\omega\tau$. Up to which delay does the control work now with $K=0.4$? What if $\omega$ is wrong by 10%?
2. Limit the action to 0.05. Find the largest starting amplitude that the law of the least effort can still calm.
3. Add noise of 5% to the signal of section 4. How do the eigenvalues move, and what does it do to the prediction?
4. Train the law of section 5 with $\sigma=0.1$ and test it with $\sigma=0.2$. Then train with both.
""")
