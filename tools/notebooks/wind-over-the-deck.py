md(r"""
# Wind over the deck, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/wind-over-the-deck.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/flight-deck.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The wind triangle, and the course for a landing
2. The wind over the sea
3. Comparison: hit rate and other metrics
4. Graduate: modes of a vortex street with noise
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (9, 3.2), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
""")
md(r"""
## 1. The wind triangle, and the course for a landing

**Intuition first.** Ride a bicycle in still air and you feel a headwind. The wind over the deck is the true wind plus this headwind. With the direction $\beta$ of the true wind, counted from the bow:

$$W_d=\sqrt{(V_s+W\cos\beta)^2+(W\sin\beta)^2},\qquad\tan\alpha=\frac{W\sin\beta}{V_s+W\cos\beta}.$$
""")
code(r"""
def over_deck(Vs, W, beta):
    "Speed and angle (degrees, + starboard) of the wind over the deck. If ship and wind cancel, the speed is 0 and the angle is nan."
    b = np.radians(beta); x, y = Vs + W * np.cos(b), W * np.sin(b); speed = np.hypot(x, y)
    calm = speed <= 1e-12 * (np.abs(Vs) + np.abs(W))          # what is left is rounding: there is no direction
    return np.where(calm, 0.0, speed), np.where(calm, np.nan, np.degrees(np.arctan2(y, x)))

print("15 knots, true wind of 20 knots from 45 degrees: %.1f knots from %.1f degrees" % over_deck(15, 20, 45))
speed, angle = over_deck(20, 20, 180)
print(f"20 knots, true wind of 20 knots from astern: {speed:.1f} knots, " + ("calm, so there is no direction" if np.isnan(angle) else f"from {angle:.1f} degrees"))

# all courses and speeds of the ship in a true wind of 20 knots: where is the wind over the deck within 25 degrees of the bow and between 15 and 30 knots?
beta, Vs = np.meshgrid(np.linspace(-180, 180, 361), np.linspace(0, 28, 141)); speed, angle = over_deck(Vs, 20, beta)
good = (np.abs(angle) <= 25) & (speed >= 15) & (speed <= 30)
c = plt.contourf(beta, Vs, speed, levels=np.arange(0, 51, 5), cmap="Blues"); plt.colorbar(c, label="wind over the deck, knots")
plt.contour(beta, Vs, good.astype(float), levels=[0.5], colors=ORANGE, linewidths=2.5)
plt.xlabel("true wind from, degrees off the bow"); plt.ylabel("ship speed, knots"); plt.show()
print(f"inside the orange line: {100 * good.mean():.0f} % of all courses and speeds")
""")
md(r"""
**Look at the plot.** With the true wind on the bow only slow speeds stay below 30 knots. With wind from the side no speed reaches the window below 30 knots at 25 degrees. The ship has to change its course for the landing, and this takes time.

## 2. The wind over the sea

$$U(z)=\frac{u_*}{\kappa}\ln\frac z{z_0},\qquad z_0=\alpha_c\frac{u_*^2}g+0.11\,\frac\nu{u_*},\qquad I_u\approx\frac1{\ln(z/z_0)}.$$

The second term of $z_0$ is the smooth surface in light wind. The roughness depends on the wind and the wind on the roughness, so we iterate.
""")
code(r"""
def sea(U10, charnock=0.018, nu=1.5e-5, kappa=0.4, g=9.81):
    u = 0.04 * U10
    for _ in range(50):
        z0 = charnock * u**2 / g + 0.11 * nu / u; u = kappa * U10 / np.log(10 / z0)
    return u, z0

for U10 in [5, 10, 15, 20, 25]:
    u, z0 = sea(U10); I = 1 / np.log(np.array([5, 11, 20]) / z0)
    print(f"U10 = {U10:2d} m/s: u* = {u:.2f} m/s, z0 = {1000 * z0:.3f} mm, turbulence at 5, 11, 20 m: " + ", ".join(f"{100 * i:.1f} %" for i in I))
""")
md(r"""
The wind is five times as strong and the roughness grows by a factor of about 45. The turbulence intensity only changes from about 8 to 12%, because of the logarithm.

## 3. Comparison: hit rate and other metrics

We make a "measurement" and two "simulations" of a profile across a wake. One is slightly wrong everywhere. The other is perfect, but its wake lies a little to the side.
""")
code(r"""
y = np.linspace(-3, 3, 31); wake = lambda y, d=0.6, b=0.7: 1 - d * np.exp(-(y / b)**2)
rng = np.random.default_rng(0); observed = wake(y) + 0.02 * rng.normal(size=y.size)
models = {"5 % too slow everywhere": 0.95 * wake(y), "wake displaced by 0.3": wake(y - 0.3)}

def metrics(P, O, D=0.04, rel=0.25):
    hit = (np.abs(P - O) <= D) | (np.abs(P / O - 1) <= rel)
    strict = np.abs(P - O) <= D
    return dict(hit_rate=hit.mean(), strict=strict.mean(), rms=np.sqrt(np.mean((P - O)**2)), bias=np.mean(P - O))

plt.plot(y, observed, "o", color=GRAY, label="measured")
for (name, P), c in zip(models.items(), [BLUE, ORANGE]):
    plt.plot(y, P, color=c, label=name); print(f"{name:26s}", {k: round(float(v), 3) for k, v in metrics(P, observed).items()})
plt.xlabel("y/H"); plt.ylabel("u/U"); plt.legend(); plt.show()
""")
md(r"""
**No single number is enough.** The hit rate accepts 25% relative error, so it hardly sees the first model's fault. The rms value punishes the displaced wake, although its shape is right. Give the metric, its tolerances and a plot.

## 4. Graduate: modes of a vortex street with noise

A pattern that travels with the speed $c$ is $\cos(k(x-ct))=\cos kx\cos kct+\sin kx\sin kct$. Two fixed patterns are needed, displaced by a quarter of a wavelength. Proper orthogonal decomposition finds them in the data, even below noise. We make a field that travels, hide it in random turbulence with four times its energy, and look at the singular values.
""")
code(r"""
rng = np.random.default_rng(2); x = np.linspace(0, 6, 121); yy = np.linspace(-1.5, 1.5, 31); X, Y = np.meshgrid(x, yy, indexing="ij"); t = np.arange(0, 100, 0.2)
St, c_ = 0.22, 0.6; k = 2 * np.pi * St / c_
wave = np.array([np.cos(k * (X - c_ * s)) * np.exp(-Y**2) for s in t])

def turbulence(n, seed):                                                             # random waves with eddies of the size 0.5 to 2 that move with the flow
    r = np.random.default_rng(seed); f = np.zeros((n,) + X.shape)
    for _ in range(120):
        q = 2 * np.pi / r.uniform(0.5, 2); a = r.uniform(0, 2 * np.pi); p = r.uniform(0, 2 * np.pi)
        f += np.cos(q * np.cos(a) * X + q * np.sin(a) * Y + p - (q * np.cos(a) * c_ + r.normal() * 1.0) * t[:n, None, None])
    return f
noise = turbulence(len(t), 5); noise *= np.sqrt(4 * wave.var() / noise.var())
Q = (wave + noise).reshape(len(t), -1); Q = Q - Q.mean(0)

U, s, Vt = np.linalg.svd(Q, full_matrices=False); energy = s**2 / (s**2).sum()
print("energy of the first modes, %:", np.round(100 * energy[:6], 1), "  modes for half of the energy:", np.searchsorted(np.cumsum(energy), 0.5) + 1)
F = np.abs(np.fft.rfft(U[:, :2], axis=0))**2; fr = np.fft.rfftfreq(len(t), 0.2); print("frequency of modes 1 and 2:", fr[F.argmax(0)], " set to", St)

fig, ax = plt.subplots(1, 3, figsize=(12, 3))
for i in (0, 1): ax[i].contourf(x, yy, Vt[i].reshape(X.shape).T, 12, cmap="RdBu_r"); ax[i].set_title(f"mode {i + 1}")
ax[2].plot(U[:, 0], U[:, 1], color=ORANGE, lw=0.8); ax[2].set_title("coefficients 1 and 2"); ax[2].set_aspect("equal"); plt.tight_layout(); plt.show()
""")
md(r"""
The coefficients run around a ring: the sign of a traveling pattern. The two modes hold only a small part of the energy, as in the airwake of the notes.

## 5. Exercises

1. The true wind blows with 25 knots. For which directions can the ship reach the window of part 1 without changing its course?
2. A ship sails with 12 m/s against a wind of 10 m/s over the sea. Compute the turbulence intensity relative to the wind over the deck at 10 m.
3. In part 3 choose the tolerances so that the hit rate separates the two models. Is this fair?
4. In part 4 rebuild the field with 2, 10 and 50 modes. How much of the fluctuation energy at one point is left? What does this mean for a flight simulator?
""")
