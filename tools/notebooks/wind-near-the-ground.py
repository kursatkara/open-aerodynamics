# Cells of notebooks/wind-near-the-ground.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Wind near the ground with Python: profiles, gusts, day and night, a year of wind

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/wind-near-the-ground.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/wind-from-the-ground-up.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

All records in this notebook are made by a random process with the spectrum of the wind. The functions work in the same way on data from your own station.

1. Profiles over different ground
2. A mast: from three heights to $u_*$ and $z_0$
3. From one place to another
4. Day and night
5. A record with the spectrum of Kaimal, and its gusts
6. A year of wind
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.special import gamma
from scipy.stats import weibull_min

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
rng = np.random.default_rng(3)
KAPPA = 0.40
""")

md(r"""
## 1. Profiles over different ground

$$U(z)=\frac{u_*}{\kappa}\left[\ln\frac z{z_0}-\psi\!\left(\frac zL\right)+\psi\!\left(\frac{z_0}L\right)\right],\qquad I_u\approx\frac1{\ln(z/z_0)}$$

$\psi=0$ in a neutral wind. We write the function with $\psi$ at once and use it in section 4 again. $1/L=0$ means neutral.
""")

code(r'''
def psi(s):
    """Correction of the logarithm at s = z/L (Dyer, 1974)."""
    s = np.asarray(s, float)
    x = (1 - 16 * np.minimum(s, 0)) ** 0.25
    day = 2 * np.log((1 + x) / 2) + np.log((1 + x**2) / 2) - 2 * np.arctan(x) + np.pi / 2
    return np.where(s >= 0, -5 * s, day)


def shape(z, z0, invL=0.0):
    return np.log(z / z0) - psi(z * invL) + psi(z0 * invL)


def wind(z, U, zr, z0, invL=0.0):
    """Mean wind at z from the speed U at the height zr."""
    return U * shape(z, z0, invL) / shape(zr, z0, invL)


ground = {"open water": 2e-4, "short grass": 0.01, "farmland": 0.05, "suburb": 0.5, "city": 1.5}
fig, (a, b) = plt.subplots(1, 2, figsize=(9, 4), sharey=True, constrained_layout=True)
for name, z0 in ground.items():
    z = np.geomspace(max(1.0, 5 * z0), 200, 100)
    a.plot(wind(z, 14, 200, z0), z, lw=2.2, label=name)
    b.plot(100 / np.log(z / z0), z, lw=2.2)
    print(f"{name:12s} speed at 10 m: {wind(10, 14, 200, z0):5.2f} m/s, turbulence {100 / np.log(10 / z0):4.0f}%")
a.set(xlabel="mean wind, m/s", ylabel="height, m")
b.set(xlabel="turbulence intensity, %", xlim=(0, 50))
a.legend(fontsize=9)
plt.show()
''')

md(r"""
## 2. A mast: from three heights to $u_*$ and $z_0$

A neutral wind is a straight line over $\ln z$. The slope is $u_*/\kappa$, and the line crosses $U=0$ at $\ln z_0$. Two sensors give the line. A third one shows how well we know it.
""")

code(r'''
heights = np.array([10.0, 20.0, 40.0])
speeds = np.array([7.0, 8.0, 9.0])
slope, start = np.polyfit(np.log(heights), speeds, 1)
print(f"u* = {KAPPA * slope:.3f} m/s, z0 = {np.exp(-start / slope):.3f} m")

# the same mast, each sensor with a random error of 1%
trial = speeds * (1 + 0.01 * rng.standard_normal((5000, 3)))
s, c = np.polyfit(np.log(heights), trial.T, 1)
low, high = np.percentile(np.exp(-c / s), [5, 95])
print(f"with 1% error in each speed, 90% of the results for z0 lie between {low:.2f} m and {high:.2f} m")
''')

md(r"""
A small error of the speeds is a large error of $z_0$, because we follow the line far down. The speed at other heights suffers much less.

## 3. From one place to another

We go up over the ground of the station to 100 m, where both places feel the same wind, and down again over the ground of the site.
""")

code(r'''
def move(U, z, z0_station, z0_site, blend=100.0):
    top = wind(blend, U, 10, z0_station)
    return wind(z, top, blend, z0_site)


for blend in (60, 100, 200):
    print(f"blending height {blend:3d} m: {move(8, 10, 0.03, 0.5, blend):.2f} m/s at 10 m in the suburb")
''')

md(r"""
The height where we change from one ground to the other is a choice. Here it changes the answer by about 10%.

## 4. Day and night
""")

code(r'''
z = np.geomspace(1, 80, 200)
fig, ax = plt.subplots()
for L, color in ((-20, RED), (-100, ORANGE), (np.inf, GRAY), (200, GREEN), (50, BLUE)):
    U = wind(z, 4, 10, 0.05, 1 / L)
    ok = z <= abs(L) if L > 0 else z > 0
    ax.plot(U[ok], z[ok], color=color, lw=2.5, label="neutral" if np.isinf(L) else f"L = {L} m")
    print(f"{'neutral (L infinite)' if np.isinf(L) else f'L = {L:5} m'}: {wind(80, 4, 10, 0.05, 1 / L):.2f} m/s at 80 m")
ax.set(xlabel="mean wind, m/s", ylabel="height, m")
ax.legend()
plt.show()
''')

md(r"""
For $L=50$ m the curve ends at $z=L$. Above, the formula is a guess only.

## 5. A record with the spectrum of Kaimal, and its gusts

$$\frac{f\,S(f)}{u_*^2}=\frac{105\,n}{(1+33\,n)^{5/3}},\qquad n=\frac{f\,z}U$$

We give each frequency an amplitude $\sqrt{2S\,\Delta f}$ and a random phase, and add the waves with one inverse Fourier transform.
""")

code(r'''
def record(U=10.0, z=10.0, z0=0.05, T=600.0, dt=0.1, rng=rng):
    n = round(T / dt)
    f = np.fft.rfftfreq(n, dt)
    ustar = KAPPA * U / np.log(z / z0)
    S = np.zeros_like(f)
    S[1:] = 105 * ustar**2 * (z / U) / (1 + 33 * f[1:] * z / U) ** (5 / 3)
    amplitude = np.sqrt(2 * S / T)
    phase = np.exp(2j * np.pi * rng.random(len(f)))
    u = np.fft.irfft(amplitude * phase * n / 2, n)
    return dt * np.arange(n), U + u


def gust(u, dt, seconds):
    m = round(seconds / dt)
    total = np.cumsum(np.insert(u, 0, 0.0))
    return ((total[m:] - total[:-m]) / m).max()


t, u = record()
print(f"rms value {u.std():.2f} m/s, intensity {100 * u.std() / u.mean():.0f}%")
fig, ax = plt.subplots()
ax.plot(t, u, color=GRAY, lw=0.5)
ax.axhline(u.mean(), color="k", ls="--")
ax.axhline(gust(u, 0.1, 3), color=RED, label="gust, 3 s")
ax.set(xlabel="time, s", ylabel="wind, m/s")
ax.legend()
plt.show()

many = [record()[1] for _ in range(400)]
print("averaging time   gust factor   peak factor g   scatter of g")
for seconds in (1, 3, 10, 60):
    G = np.array([gust(v, 0.1, seconds) / v.mean() for v in many])
    g = np.array([(gust(v, 0.1, seconds) - v.mean()) / v.std() for v in many])
    print(f"{seconds:8d} s      {G.mean():8.2f}      {g.mean():8.2f}        {g.std():8.2f}")
''')

md(r"""
The peak factor is a mean over many records. In a single record it can easily be half a unit higher or lower.

## 6. A year of wind

Hourly means follow a Weibull distribution. We draw 8760 of them. Real hours are not independent: one storm lasts for many of them.
""")

code(r'''
mean, k = 4.0, 2.0
c = mean / gamma(1 + 1 / k)
hours = weibull_min.rvs(k, scale=c, size=8760, random_state=rng)
fig, ax = plt.subplots()
ax.hist(hours, bins=np.arange(0, 16, 0.5), color=GRAY, alpha=0.6)
x = np.linspace(0, 16, 300)
ax.plot(x, 8760 * 0.5 * weibull_min.pdf(x, k, scale=c), color=ORANGE, lw=2.5)
ax.axvline(8, color="k", ls="--")
ax.set(xlabel="hourly mean wind, m/s", ylabel="hours for each 0.5 m/s")
plt.show()
print(f"above 8 m/s: {np.sum(hours > 8)} hours in this year, {8760 * np.exp(-(8 / c) ** k):.0f} from the formula")
print(f"mean cube over cube of the mean: {np.mean(hours**3) / np.mean(hours) ** 3:.2f}, formula {gamma(1 + 3 / k) / gamma(1 + 1 / k) ** 3:.2f}")
''')

md(r"""
## 7. Exercises

**1. Your station.** Take a year of hourly data from a public weather station near you. Fit the shape $k$ and the mean. Does the curve follow the data for strong winds?

**2. The third sensor.** In section 2 add a sensor at 80 m. How much narrower does the range of $z_0$ get?

**3. A gust that covers a building.** Which averaging time belongs to a wall 50 m wide in a wind of 20 m/s? Find the gust for it.

**4. Storms last.** Give the hours of section 6 a memory: use a random process whose correlation falls like $e^{-t/12\,\text{h}}$, and map it to the Weibull distribution. How much does the number of hours above 8 m/s now change from year to year?
""")
