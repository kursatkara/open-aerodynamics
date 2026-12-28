"""How much do the results of one run of hit.py depend on the random field at the start? The same flow on 128^3 points from other seeds -> seeds.json
usage: python3 hitseeds.py first last   (one run takes about ten minutes on one core)"""
import json, os, sys
import numpy as np
from hit import run, spectrum, sf

N, nu, M = 128, 0.0031, 32
k1 = np.fft.fftfreq(N, 1 / N); kz = np.arange(N // 2 + 1); K = np.meshgrid(k1, k1, kz, indexing='ij', sparse=True); K2 = sum(q ** 2 for q in K)
bw = lambda a: sf.irfftn(a, s=(N,) * 3, workers=1); fw = lambda a: sf.rfftn(a, workers=1); sinc = lambda x: np.sinc(x / np.pi)


def cut(f):                                                              # the field on the grid of the LES
    h = M // 2; i = np.r_[0:h, -h + 1:0]; o = []
    for a in f: b = np.zeros((M, M, h + 1), 'c8'); b[np.ix_(i, i, range(h))] = a[np.ix_(i, i, range(h))]; o.append(b * (M / N) ** 3)
    q = np.fft.fftfreq(M, 1 / M); m = q[:, None, None] ** 2 + q[None, :, None] ** 2 + np.arange(h + 1) ** 2 < (h * .943) ** 2; return [b * m for b in o]


def one(seed):
    _, out, _ = run(N, nu, T=2.8, W=1, seed=seed, times=(1.6, 2.2, 2.8)); f = out[1]; E = spectrum(f); en = E.sum(); up = np.sqrt(2 * en / 3)
    G = [[bw(1j * K[j] * f[i]) for j in range(3)] for i in range(3)]; s = lambda i, j: .5 * (G[i][j] + G[j][i]); eps = 2 * nu * sum(np.mean(s(i, j) ** 2) for i in range(3) for j in range(3))
    l = np.concatenate([G[i][i].ravel() for i in range(3)]); d = l.std(); r = dict(seed=seed, Rl=up ** 2 * np.sqrt(15 * nu / eps) / nu, sur=15 * nu * np.mean(l ** 2) / eps, skew=np.mean(l ** 3) / d ** 3, flat=np.mean(l ** 4) / d ** 4)
    D = 12 * 2 * np.pi / 192; F = sinc(K[0] * D / 2) * sinc(K[1] * D / 2) * sinc(K[2] * D / 2); u = [bw(a.copy()) for a in f]; ub = [bw(a * F) for a in f]; Q = [(i, j) for i in range(3) for j in range(i, 3)]
    Gb = [[bw(1j * K[j] * f[i] * F) for j in range(3)] for i in range(3)]; free = lambda t: {q: v - (t[0, 0] + t[1, 1] + t[2, 2]) / 3 * (q[0] == q[1]) for q, v in t.items()}
    t = free({q: bw(fw(u[q[0]] * u[q[1]]) * F) - ub[q[0]] * ub[q[1]] for q in Q}); S = {q: .5 * (Gb[q[0]][q[1]] + Gb[q[1]][q[0]]) for q in Q}; Sm = np.sqrt(2 * sum((1 + (q[0] != q[1])) * S[q] ** 2 for q in Q))
    c = lambda m: np.mean([np.corrcoef(t[q].ravel(), m[q].ravel())[0, 1] for q in Q]); r.update(cor=c({q: -Sm * S[q] for q in Q}), clark=c(free({q: sum(Gb[q[0]][l] * Gb[q[1]][l] for l in range(3)) for q in Q})))
    ref = spectrum(cut(out[2]))[1:16].sum()
    for n, C in (('e0', None), ('e1', .1), ('e2', .17)): _, o, _ = run(M, nu, T=1.2, W=1, u_init=cut(out[0]), model=True if C else None, Cs=C or 0, times=[1.2]); r[n] = 100 * spectrum(o[0])[1:16].sum() / ref
    return {k: float(v) for k, v in r.items()}


if __name__ == '__main__':
    for s in range(int(sys.argv[1]), int(sys.argv[2]) + 1):
        L = json.load(open('seeds.json')) if os.path.exists('seeds.json') else []
        if s in [q['seed'] for q in L]: continue
        r = one(s); L = json.load(open('seeds.json')) if os.path.exists('seeds.json') else []; json.dump(L + [r], open('seeds.json', 'w')); print(r, flush=True)
