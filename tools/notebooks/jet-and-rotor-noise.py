md(r"""
# Jet and rotor noise, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/jet-and-rotor-noise.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/rotor-noise.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The tones of a rotor: Gutin's formula
2. The same sound in time, from forces that move
3. A quieter rotor for the same thrust
4. Graduate: unsteady forces are louder
5. Graduate: why a growing and decaying wave packet radiates
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. SI units, air with $\rho_0=1.2$ kg/m³ and $c_0=343$ m/s.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.special import jv
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#2e7d4f", "#7d8894"
RHO, C0, PREF = 1.2, 343.0, 20e-6
spl = lambda p: 20 * np.log10(np.maximum(p, 1e-12) / PREF)
""")
md(r"""
## 1. Gutin's formula

**Intuition first.** A blade in steady hover carries a constant force. For a listener far away in the plane of the rotor this force comes closer and moves away in each turn. Its sound arrives early, then late. So a steady force makes an unsteady pressure.

$$p'_{m,\text{rms}}=\frac{mB\Omega}{2\sqrt2\,\pi c_0r}\left|T\cos\theta-\frac{Qc_0}{\Omega R_e^2}\right|J_{mB}(mBM_e\sin\theta),\qquad R_e=0.8R,\quad M_e=\frac{\Omega R_e}{c_0}$$

$\theta$ is the angle from the direction of the thrust $T$. $Q$ is the torque, $B$ the number of blades, $\Omega$ the rate of rotation and $r$ the distance.
""")
code(r'''
def power(T, R, FM=0.6):
    """Power in hover from the momentum theory and a figure of merit."""
    return T**1.5 / np.sqrt(2 * RHO * np.pi * R**2) / FM


def gutin(m, B, T, R, om, theta, r=10.0):
    Q, a = power(T, R) / om, 0.8 * R
    n, M = m * B, om * a / C0
    return n * om / (2 * np.sqrt(2) * np.pi * C0 * r) * np.abs(T * np.cos(theta) - Q * C0 / (om * a**2)) * np.abs(jv(n, n * M * np.sin(theta)))


drone = dict(B=2, T=4.0, R=0.12, om=700.0)
for m in (1, 2, 3):
    print(f"tone {m}: {m * 2 * 700 / 2 / np.pi:5.0f} Hz  {spl(gutin(m, theta=np.pi / 2, **drone)):5.1f} dB")

th = np.radians(np.linspace(1, 179, 400)); L = spl(gutin(1, theta=th, **drone))
print("loudest at", round(np.degrees(th[np.argmax(L)])), "degrees")
fig, ax = plt.subplots(subplot_kw={"projection": "polar"}); ax.set_theta_zero_location("N"); ax.plot(th, np.maximum(L, 0), color=ORANGE); ax.plot(-th, np.maximum(L, 0), color=ORANGE); ax.set_title("first tone, dB"); plt.show()
''')
md(r"""
## 2. The same sound in time

A force $\mathbf F$ (on the air) that moves with the Mach number $\mathbf M$ sends to a far listener in the direction $\mathbf n$

$$p'=\frac1{4\pi c_0r\,(1-M_r)}\,\frac{\partial}{\partial\tau}\!\left[\frac{F_r}{1-M_r}\right],\qquad M_r=\mathbf M\cdot\mathbf n,\quad F_r=\mathbf F\cdot\mathbf n$$

at the time $t=\tau+(r-\mathbf n\cdot\mathbf y(\tau))/c_0$. We compute one blade over a turn, move the result to the time of the listener, and add the blades. No Bessel function is needed, so this is an independent test.
""")
code(r'''
def in_time(B, T, R, om, theta, r=10.0, N=4096):
    a, Q = 0.8 * R, power(T, R) / om
    phi = np.arange(N) * 2 * np.pi / N
    n = np.array([np.sin(theta), 0, np.cos(theta)])                             # the thrust points along +z
    y = a * np.array([np.cos(phi), np.sin(phi), 0 * phi])
    tangent = np.array([-np.sin(phi), np.cos(phi), 0 * phi])
    F = Q / (a * B) * tangent + np.array([0, 0, -T / B])[:, None]                # force on the air: along the motion, and down
    Mr, Fr = om * a / C0 * (n @ tangent), n @ F
    g = Fr / (1 - Mr)
    dg = om * np.fft.irfft(1j * np.arange(N // 2 + 1) * np.fft.rfft(g), N)       # spectral derivative in the time of the blade
    p1, t1 = dg / (1 - Mr) / (4 * np.pi * C0 * r), phi / om - (n @ y) / C0
    turn = 2 * np.pi / om; t = np.arange(N) * turn / N
    return t, sum(np.interp(t + b * turn / B, t1, p1, period=turn) for b in range(B))


for theta in (60, 90, 115):
    t, p = in_time(theta=np.radians(theta), **drone)
    c = np.sqrt(2) * np.abs(np.fft.rfft(p)) / p.size                              # rms of each harmonic of the turn
    print(theta, "deg:", ", ".join(f"{spl(c[2 * m]):.2f} / {spl(gutin(m, theta=np.radians(theta), **drone)):.2f} dB" for m in (1, 2)))
    assert abs(c[2] / gutin(1, theta=np.radians(theta), **drone) - 1) < 1e-3

for om, col in ((700, BLUE), (1400, ORANGE), (2300, RED)):
    t, p = in_time(theta=np.radians(100), **{**drone, "om": om}); plt.plot(t * om / 2 / np.pi, p / np.abs(p).max(), color=col, label=f"tip Mach number {om * .12 / C0:.2f}")
plt.xlabel("turns"); plt.ylabel("pressure / largest value"); plt.legend(); plt.show()
''')
md(r"""
Slow tips give nearly a sine. Fast tips give steep fronts, which contain many tones.

## 3. A quieter rotor for the same thrust

Blades of the same shape keep $T\propto\Omega^2R^4$. We change the radius and hold the thrust.
""")
code(r'''
q = np.linspace(0.7, 1.6, 100); fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for B, col in ((2, ORANGE), (3, BLUE), (4, GREEN)):
    ax[0].plot(0.12 * q * 100, [spl(gutin(1, B, 4.0, 0.12 * s, 700 / s**2, np.pi / 2)) for s in q], color=col, label=f"{B} blades")
ax[0].set(xlabel="radius, cm", ylabel="first tone at 10 m, dB"); ax[0].legend()
ax[1].plot(0.12 * q * 100, power(4.0, 0.12 * q), color=GRAY); ax[1].set(xlabel="radius, cm", ylabel="power, W"); plt.show()
old, new = spl(gutin(1, theta=np.pi / 2, **drone)), spl(gutin(1, 2, 4.0, 0.15, 700 / 1.25**2, np.pi / 2))
display(Math(rf"R\times1.25:\quad {old:.1f}\ \text{{dB}}\rightarrow{new:.1f}\ \text{{dB}}"))
''')
md(r"""
## 4. Graduate: unsteady forces are louder

Let the thrust of each blade change once per turn by a small fraction, as in a side wind, and by a short pulse, as behind an arm of the drone. We repeat the calculation of section 2 with these forces and compare the tones.
""")
code(r'''
def in_time_unsteady(load, B, T, R, om, theta, r=10.0, N=4096):
    """load(phi): thrust of a blade divided by its mean, over the angle in the frame of the vehicle."""
    a, Q = 0.8 * R, power(T, R) / om
    phi = np.arange(N) * 2 * np.pi / N; Mr = -om * a / C0 * np.sin(phi) * np.sin(theta)
    Fr = -T / B * load(phi) * np.cos(theta) - Q / (a * B) * load(phi) * np.sin(phi) * np.sin(theta)
    k = np.arange(N // 2 + 1); dg = om * np.fft.irfft(1j * k * np.fft.rfft(Fr / (1 - Mr)), N)
    t1 = phi / om - a / C0 * np.sin(theta) * np.cos(phi); turn = 2 * np.pi / om; t = np.arange(N) * turn / N
    return sum(np.interp(t + b * turn / B, t1, dg / (1 - Mr) / (4 * np.pi * C0 * r), period=turn) for b in range(B))


cases = {"steady": lambda f: 1 + 0 * f, "side wind, 20%": lambda f: 1 + 0.2 * np.sin(f),
         "arm, 10% pulse": lambda f: 1 - 0.1 * np.exp(-((np.mod(f, 2 * np.pi) - 2) / 0.12)**2)}
for i, (name, load) in enumerate(cases.items()):
    p = in_time_unsteady(load, theta=np.radians(140), **drone); c = np.sqrt(2) * np.abs(np.fft.rfft(p)) / p.size; L = spl(c[2:26:2])
    print(f"{name:16s}", np.round(L[:6], 1)); plt.bar(np.arange(1, 13) + 0.27 * (i - 1), np.maximum(L, 0), 0.26, color=(GRAY, BLUE, ORANGE)[i], label=name)
plt.xlabel("number of the tone"); plt.ylabel("level at 10 m, 140°, dB"); plt.legend(); plt.show()
''')
md(r"""
The short pulse hardly changes the thrust, but it fills the spectrum with tones up to high frequencies, where the ear is sensitive. A slow change, as in the side wind, can also weaken the first tone in one direction, because it adds sound of another phase. Gutin's steady tones are the least that remains when everything else is removed.

## 5. Graduate: wave packets

A line source $s(x,t)=A(x)\cos(kx-\omega t)$ with $U_c=\omega/k$ stands for a large structure in a jet. In the direction $\theta$ from downstream the far field is the Fourier transform of $A(x)$ at the wavenumber $k-\frac{\omega}{c_0}\cos\theta$. For a Gaussian $A=e^{-x^2/L^2}$

$$|p'|\propto\exp\!\left[-\frac{L^2k^2}{4}\,(1-M_c\cos\theta)^2\right],\qquad M_c=\frac{U_c}{c_0}$$
""")
code(r'''
th = np.linspace(0, 180, 181)
for Mc, col in ((0.6, BLUE), (0.9, ORANGE), (1.6, RED)):
    k, Lp = 1.0, 6.0; x = np.linspace(-40, 40, 8001)
    num = np.array([abs(np.trapezoid(np.exp(-(x / Lp)**2) * np.exp(1j * k * x * (1 - Mc * np.cos(np.radians(a)))), x)) for a in th]) / (np.sqrt(np.pi) * Lp)
    exact = np.exp(-(Lp * k)**2 / 4 * (1 - Mc * np.cos(np.radians(th)))**2); assert np.max(np.abs(num - exact)) < 1e-6
    plt.plot(th, 20 * np.log10(np.maximum(exact, 1e-8)), color=col, label=f"$M_c={Mc}$" + (f", Mach angle {np.degrees(np.arccos(1 / Mc)):.0f}°" if Mc > 1 else ""))
plt.ylim(-80, 5); plt.xlabel("angle from downstream, degrees"); plt.ylabel("dB"); plt.legend(); plt.show()
''')
md(r"""
A packet slower than sound radiates only weakly, and only near the axis. A packet faster than sound has its maximum at $\cos\theta=1/M_c$, the direction of the Mach waves.

## 6. Exercises

1. Find the radius for which the drone of section 1 has a first tone of 30 dBA in its plane. What is its power?
2. Two rotors turn with 700 and 710 s⁻¹. Add their pressure signals over two seconds. What do you hear?
3. A rotor has two blades that are 80° and 280° apart instead of 180°. Which tones appear?
4. *Graduate.* In section 4 make the pulse twice as wide with the same area. Which tones become weaker?
5. *Graduate.* Make the packet of section 5 shorter. How do the level at 90° and the width of the beam change?
""")
