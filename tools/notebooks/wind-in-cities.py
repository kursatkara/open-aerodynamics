# Cells of notebooks/wind-in-cities.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Wind in cities with Python: streets, fresh air, roughness, tests

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/wind-in-cities.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/a-street-in-the-wind.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The mean flow in a street, from our large-eddy simulation
2. Fresh air: a box model in time
3. The roughness of a real city block
4. Wind for a whole year from a few simulations
5. How good is a simulation? Tests with noise in the position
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
from scipy.interpolate import RegularGridInterpolator

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
rng = np.random.default_rng(7)
""")

md(r"""
## 1. The mean flow in a street

A long street, as wide as the buildings are high, with the wind across it. The arrays hold the mean velocity across the street ($U$) and upward ($W$), divided by the mean speed at $2h$. Rows are heights, columns are positions.
""")

code(r'''
z = np.array([0.03125, 0.09375, 0.15625, 0.28125, 0.46875, 0.65625, 0.84375, 0.96875, 1.03125, 1.21875, 1.46875])
U = np.array([[-0.017, -0.053, -0.091, -0.127, -0.157, -0.182, -0.202, -0.216, -0.223, -0.224, -0.219, -0.206, -0.185, -0.154, -0.109, -0.04], [-0.02, -0.057, -0.09, -0.121, -0.147, -0.169, -0.185, -0.195, -0.199, -0.196, -0.187, -0.171, -0.148, -0.116, -0.078, -0.029], [-0.018, -0.051, -0.08, -0.106, -0.128, -0.146, -0.159, -0.167, -0.169, -0.165, -0.156, -0.141, -0.12, -0.092, -0.06, -0.022], [-0.011, -0.033, -0.053, -0.07, -0.085, -0.096, -0.103, -0.106, -0.106, -0.103, -0.096, -0.086, -0.073, -0.056, -0.036, -0.013], [-0.001, -0.004, -0.006, -0.008, -0.01, -0.011, -0.012, -0.013, -0.013, -0.013, -0.013, -0.012, -0.011, -0.011, -0.01, -0.005], [0.008, 0.024, 0.039, 0.053, 0.064, 0.072, 0.077, 0.079, 0.079, 0.075, 0.069, 0.06, 0.047, 0.031, 0.014, 0.003], [0.017, 0.049, 0.079, 0.103, 0.124, 0.14, 0.152, 0.158, 0.16, 0.155, 0.146, 0.131, 0.112, 0.088, 0.06, 0.024], [0.036, 0.087, 0.124, 0.151, 0.174, 0.193, 0.211, 0.225, 0.237, 0.245, 0.253, 0.255, 0.258, 0.247, 0.224, 0.12], [0.617, 0.616, 0.618, 0.62, 0.621, 0.622, 0.621, 0.622, 0.62, 0.619, 0.616, 0.613, 0.606, 0.6, 0.584, 0.586], [0.751, 0.75, 0.75, 0.75, 0.751, 0.752, 0.753, 0.753, 0.753, 0.752, 0.751, 0.75, 0.749, 0.748, 0.748, 0.75], [0.863, 0.863, 0.863, 0.863, 0.863, 0.863, 0.863, 0.863, 0.863, 0.863, 0.862, 0.862, 0.862, 0.863, 0.863, 0.863]])
W = np.array([[0.016, 0.02, 0.019, 0.017, 0.014, 0.011, 0.008, 0.005, 0.002, -0.001, -0.005, -0.008, -0.013, -0.018, -0.027, -0.042], [0.052, 0.057, 0.054, 0.047, 0.04, 0.032, 0.023, 0.014, 0.005, -0.005, -0.015, -0.027, -0.039, -0.054, -0.073, -0.114], [0.088, 0.09, 0.084, 0.074, 0.062, 0.049, 0.035, 0.02, 0.005, -0.011, -0.028, -0.046, -0.065, -0.088, -0.109, -0.166], [0.146, 0.142, 0.131, 0.115, 0.095, 0.074, 0.05, 0.027, 0.002, -0.023, -0.049, -0.076, -0.104, -0.139, -0.161, -0.234], [0.185, 0.178, 0.162, 0.142, 0.116, 0.089, 0.059, 0.029, -0.001, -0.032, -0.062, -0.096, -0.126, -0.167, -0.196, -0.283], [0.165, 0.158, 0.143, 0.126, 0.104, 0.081, 0.056, 0.028, 0.003, -0.025, -0.051, -0.081, -0.105, -0.141, -0.174, -0.286], [0.088, 0.091, 0.076, 0.072, 0.057, 0.051, 0.033, 0.025, 0.005, -0.003, -0.022, -0.03, -0.048, -0.065, -0.109, -0.223], [-0.017, 0.05, -0.013, 0.049, -0.015, 0.047, -0.023, 0.041, -0.034, 0.034, -0.047, 0.027, -0.06, 0.019, -0.082, 0.012], [-0.041, 0.025, -0.026, 0.034, -0.024, 0.036, -0.029, 0.033, -0.038, 0.03, -0.048, 0.028, -0.057, 0.034, -0.059, 0.091], [-0.006, -0.001, -0.003, 0.001, -0.001, 0.002, -0.001, 0.002, -0.002, 0, -0.003, 0, -0.002, 0.003, 0.003, 0.01], [-0.002, -0.001, -0.001, -0.001, -0.001, 0, 0, 0, 0, 0, 0, 0.001, 0.001, 0.002, 0.002, 0.002]])
x = (np.arange(U.shape[1]) + 0.5) / U.shape[1]

fig, ax = plt.subplots(figsize=(5.5, 5.5))
ax.quiver(np.tile(x, (len(z), 1)), np.tile(z[:, None], (1, len(x))), U, W, np.hypot(U, W), cmap="viridis", scale=3)
ax.plot([0, 0, 1, 1], [1, 0, 0, 1], "k", lw=3)
ax.set(xlabel="x / h", ylabel="z / h", xlim=(-0.1, 1.1), ylim=(-0.05, 1.5), aspect="equal")
plt.show()
print(f"strongest wind near the ground: {np.abs(U[1]).max():.2f} of the speed at 2h, against the wind above")
''')

md(r"""
## 2. Fresh air: a box model in time

$$W\,h\,\frac{dc}{dt}=E(t)-w_e\,W\,c,\qquad w_e\approx0.40\,\sigma_w$$

The traffic $E$ has two peaks a day, the wind is weak at night and stronger in the afternoon.
""")

code(r'''
h, width = 20.0, 20.0
t = np.arange(0, 24, 1 / 60)                                                       # hours, steps of one minute
E = 0.004 + 0.02 * np.exp(-((t - 8) / 1.2) ** 2) + 0.018 * np.exp(-((t - 17.5) / 1.5) ** 2)     # g/(s m)
U2h = 2.5 + 2.0 * np.sin(2 * np.pi * (t - 9) / 24)                                 # m/s
we = 0.046 * U2h / np.sqrt(2 * np.pi)
c = np.empty_like(t)
c[0] = E[0] / (we[0] * width)
for n in range(1, len(t)):                                                         # exact for one minute with constant values
    c0 = E[n] / (we[n] * width)
    c[n] = c0 + (c[n - 1] - c0) * np.exp(-we[n] / h * 60)

fig, ax = plt.subplots(3, 1, sharex=True, figsize=(7.5, 6), constrained_layout=True)
for a, y, name, color in zip(ax, (1e3 * E, U2h, 1e3 * c), ("traffic, mg/(s m)", "wind at 2h, m/s", "mg/m$^3$ in the street"), (GRAY, BLUE, ORANGE)):
    a.plot(t, y, color=color, lw=2.5)
    a.set_ylabel(name)
ax[-1].set(xlabel="hour of the day", xticks=range(0, 25, 4))
plt.show()
print(f"morning peak {1e3 * c[t < 12].max():.0f} mg/m3, evening peak {1e3 * c[t > 12].max():.0f} mg/m3")
''')

md(r"""
The evening has nearly the same traffic but more wind, so its air is better. (The emission is large on purpose. Compare the times, not the values.)

## 3. The roughness of a real city block

We draw random blocks and compute $\lambda_p$, $\lambda_f$, and from them $d$ and $z_0$ (Macdonald, Griffiths and Hall, 1998).
""")

code(r'''
def macdonald(lp, lf, A=4.43, beta=1.0, cd=1.2):
    d = 1 + A**-lp * (lp - 1)
    return d, (1 - d) * np.exp(-1 / np.sqrt(beta * cd / (2 * 0.40**2) * (1 - d) * lf))


lot = 45.0
side = rng.uniform(18, 30, 100)
height = rng.lognormal(np.log(25), 0.45, 100)
lp = np.sum(side**2) / (100 * lot**2)
lf = np.sum(side * height) / (100 * lot**2)
mean = np.sum(side**2 * height) / np.sum(side**2)
d, z0 = macdonald(lp, lf)
print(f"mean height {mean:.0f} m, tallest {height.max():.0f} m, lambda_p = {lp:.2f}, lambda_f = {lf:.2f}")
print(f"d = {d * mean:.0f} m, z0 = {z0 * mean:.1f} m")

l = np.linspace(0.01, 0.8, 200)
fig, ax = plt.subplots()
ax.plot(l, macdonald(l, l)[1], color=ORANGE, lw=3)
ax.set(xlabel=r"$\lambda_p=\lambda_f$ (cubes)", ylabel="$z_0/h$")
plt.show()
''')

md(r"""
## 4. Wind for a whole year from a few simulations

A neutral city flow has no scale of its own: twice the wind above gives twice the wind in every street. So one simulation for each wind direction gives the ratio $R$ of the speed at a door to the speed at the weather station, and the weather data give the rest. The ratios here are made up.
""")

code(r'''
direction = np.arange(0, 360, 30)
R = np.array([0.25, 0.35, 0.60, 0.95, 0.70, 0.40, 0.30, 0.45, 0.80, 0.90, 0.50, 0.30])

hours = 8760
station_speed = 4.5 * rng.weibull(2.0, hours) / 0.8862
station_dir = np.where(rng.random(hours) < 0.6, rng.normal(180, 35, hours), rng.uniform(0, 360, hours)) % 360
r = np.interp(station_dir, np.append(direction, 360), np.append(R, R[0]))
door = r * station_speed
print(f"at the station above 5 m/s: {100 * np.mean(station_speed > 5):.0f}% of the hours, at the door {100 * np.mean(door > 5):.1f}%")

calm = station_speed < 2
print(f"in {100 * calm.mean():.0f}% of the hours the wind is below 2 m/s: there heat and traffic matter, and the ratio cannot be trusted")
''')

md(r"""
## 5. How good is a simulation?

We take the mean field of section 1 as the truth and place 40 sensors in the street. The "simulation" is the same field, read 1.5 m beside each sensor, for buildings of 20 m. So the model is perfect, and only the positions are wrong.
""")

code(r'''
def scores(O, P):
    fb = (O.mean() - P.mean()) / (0.5 * (O.mean() + P.mean()))
    return fb, np.mean((P / O >= 0.5) & (P / O <= 2))


speed = RegularGridInterpolator((z, x), np.hypot(U, W), bounds_error=False, fill_value=None)
place = np.column_stack([rng.uniform(0.1, 0.9, 40), rng.uniform(0.08, 0.92, 40)])
angle = rng.uniform(0, 2 * np.pi, 40)
moved = place + 1.5 / 20 * np.column_stack([np.sin(angle), np.cos(angle)])
O, P = speed(place), speed(np.clip(moved, 0.03, 0.97))
fb, fac2 = scores(O, P)
fig, ax = plt.subplots(figsize=(4.5, 4.5))
ax.scatter(O, P, color=ORANGE)
m = 1.1 * max(O.max(), P.max())
ax.plot([0, m], [0, m], "k")
ax.plot([0, m], [0, m / 2], "k--", lw=1)
ax.plot([0, m / 2], [0, m], "k--", lw=1)
ax.set(xlabel="observed", ylabel="predicted", xlim=(0, m), ylim=(0, m))
plt.show()
print(f"FB = {fb:+.2f}, FAC2 = {fac2:.2f}, rms difference {100 * np.sqrt(np.mean((O - P) ** 2)) / O.mean():.0f}% of the mean")
''')

md(r"""
Even a perfect model has scatter, if the sensors stand where the wind changes quickly. Compare the error of your own simulation with this number first.

## 6. Exercises

**1. Continuity.** Check $\partial U/\partial x+\partial W/\partial z=0$ for the street of section 1. How large is the error that comes from the coarse table?

**2. A tree in the street.** Let $\sigma_w$ at the roof fall by 30% in summer. How much worse does the evening peak get?

**3. Tall and low.** In section 3 replace all heights by their mean. How do $\lambda_f$ and $z_0$ change? Which effect of the tall buildings does the formula not see?

**4. Fewer directions.** Use only every second direction in section 4 and interpolate. How large is the error of the hours above 5 m/s?
""")
