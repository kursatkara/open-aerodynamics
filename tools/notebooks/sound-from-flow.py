md(r"""
# Sound from flow, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/sound-from-flow.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/sound-sources.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Levels: from a pressure signal to dB and dBA
2. Point sources: field, pattern and power
3. The tone of a rod in a stream
4. Graduate: a test of Lighthill's scaling with a model of turbulent eddies
5. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. SI units, air with $\rho_0=1.2$ kg/m³ and $c_0=343$ m/s.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.signal import welch
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
RHO, C0, PREF = 1.2, 343.0, 20e-6
""")
md(r"""
## 1. Levels

**Intuition first.** The ear hears a factor of a million in pressure, so we count factors of ten. $L_p=20\log_{10}(p'_\text{rms}/p_\text{ref})$ with $p_\text{ref}=20$ μPa.

We make a signal with two tones and noise, and find its level in two ways: from the signal and from its spectrum. By Parseval's theorem both must agree. The spectrum then allows us to weight the frequencies like the ear does.
""")
code(r'''
def level(p):
    return 20 * np.log10(np.sqrt(np.mean(p**2)) / PREF)


def a_weight(f):
    """A-weighting in dB (IEC 61672)."""
    R = lambda f: 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2))
    return 20 * np.log10(np.maximum(R(f), 1e-12) / R(1000.0))


fs, T = 48000, 10.0
t = np.arange(int(fs * T)) / fs
rng = np.random.default_rng(0)
p = 0.2 * np.sin(2 * np.pi * 100 * t) + 0.05 * np.sin(2 * np.pi * 2000 * t) + 0.02 * rng.normal(size=t.size)

f, S = welch(p, fs, nperseg=8192, window="hann")                 # Pa^2/Hz, one-sided
df = f[1]
total = 10 * np.log10(np.sum(S) * df / PREF**2)
dba = 10 * np.log10(np.sum(S * 10**(a_weight(f) / 10)) * df / PREF**2)
print(f"level from the signal {level(p):.1f} dB, from the spectrum {total:.1f} dB, with A-weighting {dba:.1f} dBA")
assert abs(level(p) - total) < 0.2

plt.semilogx(f[1:], 10 * np.log10(S[1:] * df / PREF**2), color=GRAY, label="unweighted"); plt.semilogx(f[1:], 10 * np.log10(S[1:] * df / PREF**2) + a_weight(f[1:]), color=ORANGE, label="A-weighted")
plt.xlim(20, 20000); plt.ylim(0, 85); plt.xlabel("Hz"); plt.ylabel(f"dB in bands of {df:.1f} Hz"); plt.legend(); plt.show()
''')
md(r"""
## 2. Point sources

A small source sends $p'=\frac{A}{r}\cos(\omega t-kr)$. We add two or four of them, with lengths in wavelengths. The power relative to one source is the mean of $|p'|^2$ over all directions, and also

$$\frac{P}{P_1}=\sum_i\sum_jq_iq_j\frac{\sin kr_{ij}}{kr_{ij}}$$
""")
code(r'''
def pair(d):
    return np.array([[-d / 2, 0, 1], [d / 2, 0, -1]])


def four(d):
    h = d / 2
    return np.array([[-h, -h, 1], [h, -h, -1], [h, h, 1], [-h, h, -1]])


def power(src, k=2 * np.pi):
    r = np.hypot(np.subtract.outer(src[:, 0], src[:, 0]), np.subtract.outer(src[:, 1], src[:, 1]))
    return src[:, 2] @ np.sinc(k * r / np.pi) @ src[:, 2]          # np.sinc(x) = sin(pi x)/(pi x)


x, y = np.meshgrid(np.linspace(-3, 3, 400), np.linspace(-3, 3, 400))
fig, ax = plt.subplots(1, 3, figsize=(13, 4))
for a, src, name in zip(ax, (np.array([[0, 0, 1]]), pair(0.1), four(0.1)), ("monopole", "dipole", "quadrupole")):
    q = sum(s[2] * np.exp(2j * np.pi * np.hypot(x - s[0], y - s[1])) / np.maximum(np.hypot(x - s[0], y - s[1]), 0.02) for s in src).real * np.hypot(x, y)
    m = np.percentile(np.abs(q), 98); a.imshow(q, extent=(-3, 3, -3, 3), cmap="RdBu_r", vmin=-m, vmax=m, origin="lower"); a.set_title(f"{name}: {10 * np.log10(power(src)):.1f} dB"); a.grid(False)
plt.show()

d = np.logspace(-2, 0.5, 100)
plt.loglog(d, [power(pair(q)) for q in d], color=ORANGE, label="two opposite"); plt.loglog(d, [power(four(q)) for q in d], color=RED, label="four alternating"); plt.loglog(d, (2 * np.pi * d)**2 / 3, "--", color=GRAY, label=r"$(kd)^2/3$")
plt.ylim(1e-7, 10); plt.xlabel("distance / wavelength"); plt.ylabel("power / one source"); plt.legend(); plt.show()
''')
md(r"""
## 3. The tone of a rod

$$f=\frac{St\,V}{d},\qquad F'_\text{rms}=\tfrac12\rho V^2d\,c'_{l,\text{rms}}\sqrt{\ell\,\ell_c},\qquad p'_\text{rms}=\frac{2\pi fF'_\text{rms}}{4\pi c_0r}|\cos\theta|$$
""")
code(r'''
def rod(V, d, span, cl, lc, r, St=0.2):
    f = St * V / d
    F = 0.5 * RHO * V**2 * d * cl * np.sqrt(span * np.minimum(lc, span))
    return f, 2 * np.pi * f * F / (4 * np.pi * C0 * r)


f, p = rod(30, 0.02, 0.5, 0.5, 0.06, 5)
L = 20 * np.log10(p / PREF)
display(Math(rf"f={f:.0f}\ \text{{Hz}},\quad p'_{{rms}}={p:.4f}\ \text{{Pa}},\quad L_p={L:.1f}\ \text{{dB}}={L + a_weight(f):.1f}\ \text{{dBA}}"))

V = np.linspace(10, 60, 100); f, p = rod(V, 0.02, 0.5, 0.5, 0.06, 5); L = 20 * np.log10(p / PREF)
plt.plot(V, L, color=ORANGE, label="dB"); plt.plot(V, L + a_weight(f), color=BLUE, label="dBA"); plt.xlabel("V, m/s"); plt.ylabel("level at 5 m"); plt.legend(); plt.show()
print("slope of the level: V to the power", round(np.polyfit(np.log10(V), L / 10, 1)[0], 2))
''')
md(r"""
Why does the level in dBA grow faster than $V^6$? The frequency rises with the speed, and moves into the range where the ear is more sensitive.

## 4. Graduate: the eighth power

We test the scaling, not the constant. In a cube with the side $L$ many eddies each carry a stress $T(t)=\rho_0V^2g(t)$ that changes at random within the time $L_e/V$. The sound of a compact quadrupole is

$$p'=\frac{1}{4\pi c_0^2r}\,\frac{d^2}{dt^2}\bigl(T\,L_e^3\bigr)$$

Independent eddies add their powers.
""")
code(r'''
def eddies(V, Le=0.02, N=1000, r=10.0, n=2**14, seed=0):
    """rms sound pressure of N independent eddies with random stress."""
    rng = np.random.default_rng(seed)
    dt = Le / V / 20
    w = 2 * np.pi * np.fft.rfftfreq(n, dt)
    shape = np.exp(-(w * Le / V / 4)**2)                          # smooth random signal with the time scale Le/V
    g = np.fft.irfft(shape * (rng.normal(size=w.size) + 1j * rng.normal(size=w.size)), n); size = 0.1 / g.std()      # 10% of rho V^2
    second = np.fft.irfft(-(w**2) * np.fft.rfft(g * size), n)      # exact second derivative
    return np.sqrt(N) * RHO * V**2 * Le**3 * second.std() / (4 * np.pi * C0**2 * r)


V = np.array([50, 75, 100, 150, 200.0]); L = [20 * np.log10(eddies(v) / PREF) for v in V]
slope = np.polyfit(np.log10(V), np.array(L) / 10, 1)[0]; print(f"power of V: {slope:.2f}"); assert abs(slope - 8) < 0.01
plt.semilogx(V, L, "o-", color=RED); plt.xlabel("V, m/s"); plt.ylabel("level at 10 m, dB"); plt.show()
''')
md(r"""
## 5. Exercises

1. Two rods with 20 mm and 25 mm diameter stand side by side in 30 m/s. What are the two tones, and what is the level of both together?
2. Find the distance for which two opposite sources send exactly twice the power of one source. Is it the only one?
3. Compute the pattern of a dipole near a hard wall by adding mirror sources. Compare a dipole normal to the wall with one along it.
4. In section 4 let the size of the eddies change with $V$ so that the product $VL_e$ stays constant. Which power of $V$ do you find?
5. *Graduate.* Take the force on a cylinder from your own simulation and compute its sound with Curle's formula. How long must the record be for a level that is right within 1 dB?
""")
