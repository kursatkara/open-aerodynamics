"""Writes src/shared/ship.js from the results of step.py (laminar step flow) and deck.c (flow over a simple ship).
usage: python3 tojs.py <folder with the results> name=case ...   e.g.  a0=a0n12 a30=a30n12"""
import base64, json, os, pickle, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.interpolate import RegularGridInterpolator as RGI
from scipy.signal import welch
import step

here = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]
b8 = lambda a, s: base64.b64encode(np.clip(np.round(np.asarray(a) * s), -127, 127).astype('i1').tobytes()).decode()
b16 = lambda a, s: base64.b64encode(np.clip(np.round(np.asarray(a) * s), -32767, 32767).astype('<i2').tobytes()).decode()
RE = [25, 50, 100, 150, 200, 300, 400, 500]


def laminar(n):
    out, st = {}, None
    for Re in RE:
        x, y, psi, om = step.solve(Re, n, 24, start=st); st = (psi, om); out[Re] = (x, y, psi, om)
    return out


def load(name):
    t = open(f'{D}/{name}.txt').read(); N = int(re.search(r'N (\d+)', t)[1]); b = [int(q) for q in re.search(r'box (\d+) (\d+) (\d+)', t).groups()]
    o = [float(re.search(k + r' (-?[\d.]+)', t)[1]) for k in ('x0', 'y0', 'z0')]
    m = np.fromfile(f'{D}/{name}.mean', 'f4').reshape(b[2], b[1], b[0], 9).astype(float); x, y, z = (o[i] + np.arange(b[i]) / N for i in range(3))
    return N, x, y, z, m


def series(name):
    t = open(f'{D}/{name}.txt').read(); g = lambda k: float(re.search(k + r' (-?[\d.]+)', t)[1]); d = [int(q) for q in re.search(r'ts (\d+) (\d+) (\d+) every', t).groups()]; N = int(g('N'))
    a = np.memmap(f'{D}/{name}.ts', '<i2', mode='r'); n = len(a) // (d[0] * d[1] * d[2] * 3); a = a[:n * d[0] * d[1] * d[2] * 3].reshape(n, d[2], d[1], d[0], 3)
    i = np.arange(d[0]); return a, g('tsx0') - 0.5 / N + (2 * i + (i % 2 == 0)) / N, g('y0') + 2 * np.arange(d[1]) / N, g('tsz0') - 0.5 / N + 2 * np.arange(d[2]) / N      # centers of the cells


DT = 27 * 0.09 / 12                                                      # time step of the series in H/U: deck.c writes every int(0.2 N/U + 0.5) steps, 0.2025 for N = 12 and 16
between = lambda a, lo, hi: np.where((a >= lo - 1e-6) & (a <= hi + 1e-6))[0]


def moving(name):
    """Spectra of u and w above the landing spot (1.5 < x < 3.5, |y| < 0.75, 0.75 < z < 1.25) and the difference of u between the two sides of the deck."""
    a, x, y, z = series(name); K, J, I = between(z, .74, 1.34), between(y, -.76, .76), between(x, 1.54, 3.64); b = a[:, K][:, :, J][:, :, :, I] / 8000.; o = {}
    for c, n in ((0, 'fu'), (2, 'fw')): f, S = welch(b[..., c], 1 / DT, nperseg=160, axis=0); o[n] = [round(float(q), 5) for q in (f * S.mean((1, 2, 3)))[1:73]]
    o['df'] = round(float(f[1]), 5); k = between(z, .29, .84); i = between(x, .84, 2.24); side = lambda lo, hi: a[:, k][:, :, between(y, lo, hi)][:, :, :, i, 0].mean((1, 2, 3)) / 8000.
    s = side(.25, 1.0) - side(-1.0, -.25); o['sway'] = [round(float(q), 3) for q in s[:len(s) // 5 * 5].reshape(-1, 5).mean(1)]; return o


def rotor(name, x0=2.25, z0=1.25, R=1.35):
    """What a rotor of the radius R (in H) feels at the height z0 in a wind that it does not change: the mean of w over the disk (thrust: a blade
    element at r has a lift proportional to r w dr, which is w times the area that it sweeps), and the first moments of w about the x and the y axis (roll and pitch),
    each divided so that a uniform gust, or a linear one that reaches 1 at the tip, gives 1."""
    a, x, y, z = series(name); r = R * (np.arange(8) + 0.5) / 8; p = 2 * np.pi * (np.arange(24) + 0.5) / 24; rr, pp = np.meshgrid(r, p, indexing='ij'); W = rr / rr.sum(); o = {}      # area element r dr dpsi
    k = int(np.argmin(abs(z - z0))); k0 = k if z[k] <= z0 else k - 1; t = (z0 - z[k0]) / (z[k0 + 1] - z[k0]); b = ((1 - t) * a[:, k0] + t * a[:, k0 + 1]) / 8000.
    for q in (0, -0.5, -1, -1.5, -2, -2.5):
        X = np.clip(x0 + rr * np.cos(p), x[0], x[-1]); Y = np.clip(q + rr * np.sin(p), y[0], y[-1]); i = np.clip(np.searchsorted(x, X) - 1, 0, len(x) - 2); j = np.clip(np.searchsorted(y, Y) - 1, 0, len(y) - 2)
        s = (X - x[i]) / (x[i + 1] - x[i]); u = (Y - y[j]) / (y[j + 1] - y[j]); g = lambda c: (1 - s) * (1 - u) * b[:, j, i, c] + s * (1 - u) * b[:, j, i + 1, c] + (1 - s) * u * b[:, j + 1, i, c] + s * u * b[:, j + 1, i + 1, c]
        w = g(2); lin = lambda e: (w * W * rr / R * e).sum((1, 2)) / (W * e * e * (rr / R)**2).sum(); T, L, M = (w * W).sum((1, 2)), lin(np.sin(p)), lin(np.cos(p)); h = np.hypot(g(0), g(1)); V = (h * W).sum((1, 2))
        f, S = welch(T, 1 / DT, nperseg=160); e = dict(T=[round(float(T.mean()), 4), round(float(T.std()), 4)], L=[round(float(L.mean()), 4), round(float(L.std()), 4)], M=[round(float(M.mean()), 4), round(float(M.std()), 4)], V=[round(float(V.mean()), 3), round(float(V.std()), 4)], point=round(float(g(2)[:, 0].std(0).mean()), 4), fT=[round(float(v), 6) for v in (f * S)[1:49]])
        if q in (0, -2): e['t'] = b8(T, 300)
        o[str(q)] = e
    return o


def modes(name, m=4, d=0.25):
    """Proper orthogonal decomposition of u and v in the plane 0.75 H above the deck: energies, coefficients of the first modes in time, patterns of u and v on a coarse grid."""
    t = open(f'{D}/{name}.txt').read(); N = int(re.search(r'N (\d+)', t)[1]); b = [int(q) for q in re.search(r'box (\d+) (\d+) (\d+)', t).groups()]; o0 = [float(re.search(k + r' (-?[\d.]+)', t)[1]) for k in ('x0', 'y0')]
    a = np.memmap(f'{D}/{name}.cp', '<i2', mode='r'); c = b[0] * b[2] * 2; n = c + b[0] * b[1] * 2; a = a[:len(a) // n * n].reshape(-1, n)[:, c:].reshape(-1, b[1], b[0], 2); x = o0[0] + np.arange(b[0]) / N; y = o0[1] + np.arange(b[1]) / N
    i = np.where((x > 0.05) & (x < 6.55))[0]; j = np.where(abs(y) < 1.93)[0]; q = a[:, j][:, :, i].astype(float) / 8000; s = q.shape; q = q.reshape(s[0], -1); q -= q.mean(0); e, v = np.linalg.eigh(q @ q.T / s[0]); e, v = e[::-1], v[:, ::-1]
    X, Y = np.arange(0.25, 6.51, d), np.arange(-1.75, 1.76, d); f, S = welch(v[:, :m], 1 / DT, nperseg=160, axis=0); o = dict(e=[round(float(k), 4) for k in e[:20] / e.sum()], n=[int(np.searchsorted(np.cumsum(e) / e.sum(), k)) + 1 for k in (0.5, 0.8, 0.9)], nx=len(X), ny=len(Y), d=d, x0=0.25, y0=-1.75, u=[], v=[], a=[], st=[])
    for k in range(m):
        p = (q.T @ v[:, k]).reshape(s[1:]); p = p / np.abs(p).max(); g = RGI((y[j], x[i]), p, bounds_error=False, fill_value=None)(np.stack(np.meshgrid(Y, X, indexing='ij'), -1)); o['u'].append(b8(g[..., 0], 120)); o['v'].append(b8(g[..., 1], 120))
        o['a'].append([round(float(r), 2) for r in v[:200, k] * np.sqrt(s[0])]); o['st'].append(round(float(f[1 + np.argmax((f[:, None] * S)[1:, k])]), 3))
    return o


H = dict(x0=-1.5, dx=0.125, nx=73, y0=-3.5, ny=53, z0=-0.75, nz=31)      # the stored grid


def case(name, sym):
    N, x, y, z, m = load(name); u, v, w = (m[..., i] for i in range(3)); s2 = [np.maximum(m[..., 3 + i] - m[..., i] ** 2, 0) for i in range(3)]
    f = np.stack([u, v, w, *s2, m[..., 8]], -1); g = RGI((z, y, x), f, bounds_error=False, fill_value=None)
    def at(Z, Y, X):
        p = np.stack(np.broadcast_arrays(Z, Y, X), -1); a = g(p)
        if sym: p = p.copy(); p[..., 1] *= -1; b = g(p); b[..., 1] *= -1; a = (a + b) / 2          # the ship is symmetric, so is the mean flow
        return a
    X = H['x0'] + H['dx'] * np.arange(H['nx']); Y = H['y0'] + H['dx'] * np.arange(H['ny']); Z = H['z0'] + H['dx'] * np.arange(H['nz']); o = {}
    def pack(a): k = a[..., 3:6].sum(-1) / 2; return dict(u=b8(a[..., 0], 90), v=b8(a[..., 1], 90), w=b8(a[..., 2], 90), k=b8(k, 800))
    o['c'] = pack(at(Z[:, None], 0.0, X[None, :])); o['h'] = [pack(at(q, Y[:, None], X[None, :])) for q in (0.5, 1.25)]
    # one line at the height of the rotor hub across the deck, one along the centerline: x or y, u, v, w and the three rms values
    ln = lambda a: [[round(float(q), 3) for q in r] for r in np.concatenate([a[:, :3], np.sqrt(a[:, 3:6])], 1)]
    xs = np.arange(-1, 7.26, 0.25); ys = np.arange(-3.5, 3.01, 0.25); o['along'] = ln(at(1.25, 0.0, xs)); o['across'] = ln(at(1.25, ys, 2.25))
    xf = np.arange(0.3, 4.4, 0.01); us = at(z[z > 0][0], 0.0, xf)[:, 0]; i = np.where((us[:-1] < 0) & (us[1:] >= 0))[0]; o['xr'] = round(float(xf[i[-1]] - us[i[-1]] * 0.01 / (us[i[-1] + 1] - us[i[-1]])), 2) if len(i) else None
    xc = np.arange(0.1, 4.31, 0.2); o['cp'] = [round(float(q), 3) for q in at(z[z > 0][0], 0.0, xc)[:, 6]]; o.update(moving(name)); o['rotor'] = rotor(name)
    o['umin'] = round(float(at(np.arange(0.05, 1.3, 0.05)[:, None], 0.0, np.arange(0.1, 4, 0.05)[None])[..., 0].min()), 3); o['N'] = N
    return o


if __name__ == '__main__':
    P = f'{D}/laminar.pkl'
    if not os.path.exists(P):
        with ProcessPoolExecutor(3) as ex: pickle.dump(dict(zip((10, 20, 40), ex.map(laminar, (10, 20, 40)))), open(P, 'wb'))
    L = pickle.load(open(P, 'rb'))
    def pts(R, n, wall): x, y, p, o = L[n][R]; s = x > 0.3; return step.zeros(x[s], o[s, wall])
    ex2 = lambda a, b: round(float(b + (b - a) / 3), 3)
    x, y = L[20][100][:2]; i = [int(np.argmin(abs(x - q))) for q in np.arange(-1, 15.01, 0.1)]
    S = dict(Re=RE, x0=-1, d=0.1, nx=len(i), ny=21, psi=[b16(L[20][R][2][i][:, ::2], 16000) for R in RE], xr=[ex2(pts(R, 20, 0)[-1], pts(R, 40, 0)[-1]) for R in RE],
             xr3=[[round(float(pts(R, n, 0)[-1]), 3) for n in (10, 20, 40)] for R in RE], roof=[[ex2(a, b) for a, b in zip(pts(R, 20, -1), pts(R, 40, -1))] for R in RE], low=[round(float(L[40][R][2].min()), 4) for R in RE])
    C = {k: case(v, k in ('a0', 't0', 'b0')) for k, v in (a.split('=') for a in sys.argv[2:])}
    if 'a0' in C: C['a0']['pod'] = modes(dict(a.split('=') for a in sys.argv[2:])['a0'])
    for k in ('c', 'h', 'sway'): C.get('b0', {}).pop(k, None)                                         # of the finer mesh only the lines and the means over the rotor are needed
    if 'b0' in C: C['b0']['rotor'] = {'0': {q: C['b0']['rotor']['0'][q] for q in ('T', 'V')}}
    js = open(os.path.join(here, 'ship.template.js')).read().replace('/*STEP*/', json.dumps(S, separators=(',', ':'))).replace('/*CASES*/', json.dumps(C, separators=(',', ':'))).replace('/*GRID*/', json.dumps(H, separators=(',', ':')))
    open(os.path.join(here, '../../src/shared/ship.js'), 'w').write(js); print('xr step', S['xr'], S['roof'], {k: (c['xr'], c['umin']) for k, c in C.items()}, len(js))
