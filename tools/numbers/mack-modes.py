"""Reference values for tools/numbers/mack-modes.js, from the matrix solver of the notebook (Chebyshev points), which shares no code with
src/shared/mack.js. Run after a change to either: python3 tools/numbers/mack-modes.py (about a minute). Writes mack-modes.json."""
import json
import pathlib
import sys

import numpy as np

here = pathlib.Path(__file__).parent
cells = []
source = (here.parent / "notebooks" / "mack-modes.py").read_text(encoding="utf-8")
exec(source, {"md": lambda t: None, "code": cells.append})
space = {}
exec("\n".join(c for c in cells if "import numpy" in c or "class " in c).split("\nfor M in [2, 4, 6, 8]:")[0].replace("plt.rcParams", "0 and plt.rcParams"), space)
exec(next(c for c in cells if "class Problem" in c), space)
Layer, Problem = space["Layer"], space["Problem"]


def pair(z):
    return [round(z.real, 7), round(z.imag, 7)]


def spatial(p, R, s, guess=None):
    om = s / p.L.delta
    return p.spatial(R, om, guess or om / 0.925 - 0.05j / p.L.delta)


def follow(p, R, s, start=2.2, step=0.05):
    """The unstable wave at s, reached in steps from the middle of the peak."""
    n = max(1, round(abs(s - start) / step))
    a, last = spatial(p, R, start), start
    for x in np.linspace(start, s, n + 1)[1:]:
        a = p.spatial(R, x / p.L.delta, a.real * x / last + 1j * a.imag)
        last = x
    return a


out = {}
for key, M, T0, cold, R, al, be, ref in [("v1", 0.5, 277.7778, None, 2000, 0.10, 0.0, 0.0291 + 0.0022j), ("v2", 2.5, 333.3333, None, 3000, 0.06, 0.1, 0.0367 + 0.0006j),
                                         ("v3", 10, 2333.333, None, 1000, 0.12, 0.0, 0.1159 + 0.0002j), ("v4", 10, 2333.333, 0.1, 2000, 0.105, 0.0, 0.0975 + 0.0020j)]:
    out[key] = pair(Problem(Layer(M, T0 / (1 + 0.2 * M**2), cold, 0.7), n=140).mode(R, al, ref, be))
out["v5"] = pair(Problem(Layer(4.5, 611.1111 / 5.05, None, 0.7), n=140).spatial(1500, 0.23, 0.2534 - 0.0025j))

out["b5"] = pair(Problem(Layer(4.5, 611.1111 / 5.05, None, 0.7), n=140, bulk=0.8).spatial(1500, 0.23, 0.2534 - 0.0025j))
out["s"] = []
for options in [{}, {"Pr": 0.70}, {"Te": 80.0}]:
    p = Problem(Layer(6, **options), n=120)
    out["s"].append(round(1000 * max(-follow(p, 2000, s).imag for s in np.arange(2.2, 2.61, 0.05)), 4))

M6 = Problem(Layer(6), n=130)
cold = Problem(Layer(6, cold=0.2), n=130)
a = follow(M6, 2000, 2.4)
out["show"] = [pair(a), round(M6.L.delta, 4)]
out["cold"] = [round(-a.imag * M6.L.delta, 5), round(-follow(cold, 2000, 1.8, 1.8).imag * cold.L.delta, 5)]
p = Problem(Layer(6), n=130, bulk=0.8)
out["bulk"] = round(1000 * max(-follow(p, 2000, s).imag for s in np.arange(2.2, 2.61, 0.05)), 4)
out["table"] = []
for M, w, R, s, start in [(6, 1, 2000, 2.4, 2.2), (6, 1, 2000, 2.9, 2.2), (6, 1, 1000, 2.5, 2.2), (6, 0.6, 2000, 2.1, 2.0), (6, 0.2, 2000, 1.8, 1.8), (5, 1, 2000, 2.6, 2.5), (4, 1, 3000, 2.9, 2.9), (8, 1, 1600, 2.2, 2.1), (8, 0.4, 2500, 1.8, 1.8)]:
    p = Problem(Layer(M, cold=None if w == 1 else w), n=130)
    out["table"].append([M, w, R, s, round(-follow(p, R, s, start).imag * p.L.delta, 5)])

# N factor of the frequency 1e-4 on the cone, growth rates every 100 in R, trapezoidal rule
cone = Problem(Layer(5.585, 72.0, Pr=0.7), n=130)
F, Rs = 1e-4, np.arange(1000, 1801, 50)
g, a, last = [], follow(cone, 1200, 1e-4 * 1200 * cone.L.delta), 1200
rates = {1200: a}
for part in (Rs[Rs > 1200], Rs[Rs < 1200][::-1]):
    b, last = a, 1200
    for R in part:
        b = cone.spatial(R, F * R, b * R / last)
        rates[int(R)], last = b, R
g = np.array([-rates[int(R)].imag for R in Rs])
out["cone"] = {"F": 1, "from": 1000, "to": 1800, "dN": round(float(6 * np.trapezoid(g, Rs)), 3)}
(here / "mack-modes.json").write_text(json.dumps(out) + "\n")
json.dump(out, sys.stdout, indent=1)
