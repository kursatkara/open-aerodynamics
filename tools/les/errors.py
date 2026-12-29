"""Standard errors of our simulations -> src/shared/simerr.js, from runs of les.c with parts=n (the commands are in README.md).
The average of a run is stored in n pieces. Two ways, both from the section Trusting a Simulation:
  windows: a run that is many times longer than the published one is cut into windows of the published length. The standard deviation of a result
           between the windows is the standard error of the published value. Used for the channel and the open wind, where the mean flow drifts slowly.
  pieces:  a run of the published length is cut into n pieces. The result is computed again without each piece (jackknife), which also works for results
           that are no means, such as the length of a wake. The same with pairs of pieces shows whether the pieces are long enough.
usage: python3 errors.py [name ...]   the runs are in r/"""
import json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
KAP, B = 0.384, 4.27                                                     # the logarithmic law of the pages


def pieces(run):
    """y and an array [piece, box, field, y, x, z]"""
    o = []
    while os.path.exists(f'r/{run}.p{len(o)}.mean'):
        with open(f'r/{run}.p{len(o)}.mean', 'rb') as f:
            nx, ny, nz, nd, nf, _ = np.fromfile(f, 'i4', 6); y = np.fromfile(f, 'f8', ny); o.append(np.fromfile(f, 'f4').reshape(nd, nf, ny, nx, nz))
    if not o: raise FileNotFoundError(run)
    return y, np.stack(o)


def jackknife(m, g, join=1):
    """value and standard error of g(mean fields) from the pieces m; join = 2 puts pairs of pieces together"""
    if join > 1: k = len(m) // join; m = m[:k * join].reshape(k, join, *m.shape[1:]).mean(1)
    n, s = len(m), m.sum(0, dtype='f8'); t = np.array([g((s - q) / (n - 1)) for q in m]); return np.asarray(g(s / n)), np.sqrt((n - 1) / n * ((t - t.mean(0)) ** 2).sum(0))


def windows(m, g, k):
    """values of g in windows of k pieces each: mean, standard deviation, number of windows"""
    n = len(m) // k; t = np.array([g(m[i * k:(i + 1) * k].mean(0, dtype='f8')) for i in range(n)]); return t.mean(0), t.std(0, ddof=1), n


def line(a, x0, y): return np.interp(y, x0, a)


def zero(x, v):
    """last change of sign from minus to plus"""
    i = np.where((v[:-1] < 0) & (v[1:] >= 0))[0]; return x[i[-1]] - v[i[-1]] * (x[i[-1] + 1] - x[i[-1]]) / (v[i[-1] + 1] - v[i[-1]]) if len(i) else np.nan


def channel(run, Re, k):
    """wall-modeled channel: error of the mean velocity against the law of the wall, variance along the stream at 0.1 h"""
    y, m = pieces(run); m = m.mean((4, 5)); n = len(y) // 2; h = np.minimum(y, 2 - y)[:n]; q = (h > .15) & (h < .5); half = lambda a: .5 * (a[:n] + a[::-1][:n])
    def g(a): U = half(a[0, 0]); uu = half(a[0, 3] - a[0, 0] ** 2); return np.array([(U[q] - np.log(h[q] * Re) / KAP - B).mean(), line(uu, h, .1)])
    v, s, c = windows(m, g, k); return dict(U=v[0], sU=s[0], uu=v[1], suu=s[1], n=c)


LM = 'y U uu vv ww uv'.split(), np.array([[5.0518, 4.8599, 2.9376, .014899, .37140, .089076], [8.2909, 7.4245, 5.5326, .056496, .61115, .26051], [12.316, 9.7450, 6.9982, .13957, .83712, .46307], [19.785, 12.2297, 6.6157, .33001, 1.08195, .66204],
    [30.579, 13.9178, 4.8944, .55833, 1.19535, .72732], [49.590, 15.2824, 3.0728, .71563, 1.16613, .67739], [69.913, 16.1408, 2.2024, .69126, 1.02170, .57895], [100.908, 17.0913, 1.50933, .56495, .76131, .41986], [141.134, 17.9367, .91454, .42692, .48890, .20995], [180.558, 18.2683, .63650, .37881, .38004, .0077573]])


def direct(run):
    """channel at Re_tau = 180 at the heights y+ of the table of Lee and Moser, with standard errors"""
    y, m = pieces(run); m = m.mean((4, 5)); n = len(y) // 2; h = y[:n] * 180; Y = np.minimum(LM[1][:, 0], h[-1]); half = lambda a, s=1: .5 * (a[:n] + s * a[::-1][:n])
    def g(a): a = a[0]; return np.array([line(q, h, Y) for q in (half(a[0]), half(a[3] - a[0] ** 2), half(a[4]), half(a[5]), -half(a[6], -1))])
    v, s = jackknife(m, g); _, s2 = jackknife(m, g, 2)
    Y = h; pv, ps = jackknife(m, g); return dict(v=v, s=s, s2=s2, ny=len(y), y=h, pv=pv, ps=ps)


def seeds():
    """isotropic turbulence from different random fields at the start (hitseeds.py): scatter of one run"""
    L = json.load(open('seeds.json')); K = [k for k in L[0] if k != 'seed']; a = np.array([[q[k] for k in K] for q in L]); return dict(names=K, v=a.mean(0), s=a.std(0, ddof=1), n=len(L))


def deck(run):
    """mean wind u and w (and the variance of u) at the height of the hub, z = 1.25 H, on the line x = 2.25 H across the deck, at y = 0, 0.1, ... 1.5 H, in units of U; the
    mean of both sides, as on the pages; pieces of 10 H/U. first = the same from the run behind the pages"""
    t = open(f'ship/{run}.txt').read(); g = lambda k: float(re.search(k + r' (-?[\d.]+)', t)[1]); d = [int(q) for q in re.search(r'ts (\d+) (\d+) (\d+) every', t).groups()]; N = int(g('N'))
    a = np.memmap(f'ship/{run}.ts', '<i2', mode='r'); n = len(a) // (d[0] * d[1] * d[2] * 3); a = a[:n * d[0] * d[1] * d[2] * 3].reshape(n, d[2], d[1], d[0], 3); i = np.arange(d[0])
    x = g('tsx0') - .5 / N + (2 * i + (i % 2 == 0)) / N; y = g('y0') + 2 * np.arange(d[1]) / N; z = g('tsz0') - .5 / N + 2 * np.arange(d[2]) / N; Y = np.arange(16) / 10
    b = a[:, np.argmin(abs(z - 1.25)), :, np.argmin(abs(x - 2.25))] / 8000.; k = int(round(10 / .2025)); c = len(b) // k; m = np.stack([b, b ** 2])[:, :c * k].reshape(2, c, k, len(y), 3).mean(2).transpose(1, 0, 2, 3)
    def h(q): f = lambda e: .5 * (np.interp(Y, y, e) + np.interp(-Y, y, e)); return np.stack([f(q[0, :, 0]), f(q[0, :, 2]), f(q[1, :, 0] - q[0, :, 0] ** 2)])
    v, s = jackknife(m, h); js = "const S=require('%s/../../src/shared/ship.js');console.log(JSON.stringify([0,2].map(i=>%s.map(y=>S.line('a0','across',i,y)))))" % (HERE, [float(q) for q in Y.round(3)])
    return dict(y=Y.round(3), v=v, s=s, s2=jackknife(m, h, 2)[1], first=np.array(json.loads(subprocess.check_output(['node', '-e', js], text=True))), n=c)


def openwind(run, k):
    y, m = pieces(run); m = m.mean((4, 5)); Z = np.array([.0547, .1016, .2, .5])
    def g(a): U = a[0, 0]; s = a[0, 3] - U ** 2; return np.array([line(U, y, Z), line(s, y, Z), line(np.sqrt(s) / U, y, Z), line(-a[0, 6], y, Z)])
    v, s, c = windows(m, g, k); return dict(z=Z, U=v[0], sU=s[0], uu=v[1], suu=s[1], I=v[2], sI=s[2], uw=v[3], suw=s[3], n=c)


def inflow(run):
    """variance along the wind behind the inlet over its value in the periodic box, at z = 0.2375 H, after 5 H and 14 H"""
    y, m = pieces(run); m = m[..., 0]; x = (np.arange(4, 240, 6) + 3.5) / 16
    def g(a): E = (a[0, 3].mean(1) - a[0, 0].mean(1) ** 2)[9]; A = a[1, 3, 9] - a[1, 0, 9] ** 2; r = np.array([A[i:i + 6].mean() for i in range(4, 240, 6)]) / E; return line(r, x, [5, 14])
    v, s = jackknife(m, g); return dict(v=v, s=s, s2=jackknife(m, g, 2)[1])


def street(run, w, n):
    """largest mean wind across the street at 0.1 h and rms value of w at the roof, over the mean speed at 2 h"""
    y, m = pieces(run); m = m[:, 0]; m = m.mean(-1); per = 16 + w; z = (np.arange(64) + .5) / 16
    def g(a):
        F = lambda q: np.roll(np.mean([np.roll(a[q], -i * per, 1)[:, :per] for i in range(n)], 0), -(w // 2), 1); U = F(0); U2 = .5 * (U[31] + U[32]).mean(); sw = np.sqrt(np.maximum(F(4) - F(1) ** 2, 0)); s = slice(16, 16 + w)
        u = np.array([line(U[:, i], z, .1) for i in range(16, 16 + w)]) / U2; return np.array([np.abs(u).max(), .5 * (sw[15, s] + sw[16, s]).mean() / U2])
    v, s = jackknife(m, g); return dict(v=v, s=s, s2=jackknife(m, g, 2)[1])


def cube(runs=('cube1', 'cube2', 'cube3')):
    """height of the stagnation point, length of the wake, force coefficient, and cp in the middle of the front wall (0.7 h), the roof, the back and the side walls, for runs from
    different starts: s = standard error of one run from its own pieces, sd = standard deviation between the runs, spanwise = rms variation of the mean wind across the empty box in percent"""
    h, V, S = 12, [], []; w, near = [], []
    def g(a):
        E = a[0].mean((2, 3)); q = .5 * (.5 * (E[0, 11] + E[0, 12])) ** 2; c = lambda F: F[:, :, 35:37].mean(2); U, V, p = c(a[1, 0]), c(a[1, 1]), a[1, 2]; pr = p[:, 10:22].mean((1, 2)); cp = (p - pr[:, None, None]) / q; r = c(cp)
        return np.array([zero((np.arange(12) + .5) / h, V[:12, 47]), zero((np.arange(50) + .5) / h, U[0, 60:110]), (cp[:12, 47, 30:42] - cp[:12, 60, 30:42]).mean(), r[8, 47], r[12, 50], r[6, 60], .5 * (cp[6, 50, 29] + cp[6, 50, 42])])
    for run in runs:
        y, m = pieces(run); m = m[:, :, [0, 1, 8]]; v, s = jackknife(m, g); V.append(v); S.append(s); u = m[:, 0, 0, 11].mean((0, 1), dtype='f8'); w.append(100 * u.std() / u.mean())
        q = m[:, 1, 0, 3:14].mean(0, dtype='f8'); near.append(q[:, 5:25, 30:42].mean() / m[:, 0, 0, 3:14].mean(dtype='f8'))      # wind in front of the cube, over the mean of the empty box
    V, S = np.array(V), np.array(S); return dict(v=V, near=np.array(near), cd=V[:, 2] / np.array(near) ** 2, s=np.sqrt((S ** 2).mean(0)), sd=V.std(0, ddof=1), spanwise=float(np.sqrt(np.mean(np.square(w)))))


def published():
    """the same results from the runs behind the pages, computed from the data files of the site"""
    js = '''const S=q=>require('%s/../../src/shared/'+q),I=S('inles.js'),T=S('streets.js'),C=S('channel.js'),B=S('blockles.js'),W=S('town.js'),G=q=>{const D=C[q],l=D.y.map((y,i)=>[y/5208.33,D.U[i]-Math.log(y)/0.384-4.27]).filter(q=>q[0]>.15&&q[0]<.5);return l.reduce((a,b)=>a+b[1],0)/l.length},
      at=(r,x)=>{const i=I.x.findIndex(q=>q>x),t=(x-I.x[i-1])/(I.x[i]-I.x[i-1]),u=I[r].uu[1];return u[i-1]+t*(u[i]-u[i-1])},pk=d=>{let m=0;for(let q=0;q<=1;q+=.005)m=Math.max(m,Math.abs(T.at(d,'U',q*d.w,.1)));return m};
      console.log(JSON.stringify({c3:G('vreman3'),c0:G('none1'),s0:[at('s0',5),at('s0',14)],s3:[at('s3',5),at('s3',14)],c1:[pk(T.D[1]),T.D[1].we],c4:[pk(T.D[3]),T.D[3].we],cube:[B.cube.stag,B.cube.wake,B.cube.cd],tower:[B.tower.max,B.tower.area,B.tower.cd],town:[W.mean,W.low,W.beside,W.others]}))''' % HERE.replace('\\', '/')
    return json.loads(subprocess.check_output(['node', '-e', js], text=True))


def tower(run='tower'):
    y, m = pieces(run); keep = m[:, :, [0, 2, 8]]
    def g(a):
        E = a[0].mean((2, 3)); Uh = .5 * (E[0, 39] + E[0, 40]); q = np.hypot(a[1, 0, 1], a[1, 1, 1]) / E[0, 1]; q = .5 * (q + q[:, ::-1]); q[60:70, 55:65] = np.nan; w = q[35:150, 30:90]; p = a[1, 2]
        return np.array([np.nanmax(w), np.nanmean(np.where(np.isnan(w), np.nan, w > 1.5)), (p[:40, 59, 55:65] - p[:40, 70, 55:65]).mean() / (.5 * Uh ** 2)])
    v, s = jackknife(keep, g); return dict(v=v, s=s, s2=jackknife(keep, g, 2)[1])


def town(run='city'):
    y, m = pieces(run); keep = m[:, :, [0, 2]][:, :, :, [2]]; T = [tuple(map(int, q.split(','))) for q in open(HERE + '/town.blocks').read().split(';')]; sol = np.zeros(m.shape[4:], bool)
    for x0, x1, z0, z1, _ in T: sol[x0:x1, z0:z1] = 1
    inn = ~sol; inn[:56] = 0; inn[120:] = 0; G = [(1, 11), (19, 29), (38, 48), (56, 66), (74, 84), (93, 103), (111, 121)]
    def g(a):
        E = a[0].mean((2, 3)); q = np.hypot(a[1, 0, 0], a[1, 1, 0]) / E[0, 0]; r = [q[92:102, b:c].mean() for (_, b), (c, _) in zip(G[:-1], G[1:])]; b, o = (r[2] + r[3]) / 2, (r[0] + r[1] + r[4] + r[5]) / 4
        return np.array([q[inn].mean(), (q[inn] < .4).mean(), b, o, b - o])
    v, s = jackknife(keep, g); pt = jackknife(keep, lambda a: (np.hypot(a[1, 0, 0], a[1, 1, 0]) / a[0, 0, 0].mean())[inn]); return dict(v=v, s=s, s2=jackknife(keep, g, 2)[1], point=float(np.median(pt[1])))


JOBS = dict(dns=lambda: direct('dns'), dnsfine=lambda: direct('dnsfine'), c3=lambda: channel('c3long', 5208.33, 8), c0=lambda: channel('c0long', 5208.33, 8), abl4=lambda: openwind('abl4long', 10),
            s0=lambda: inflow('s0'), s3=lambda: inflow('s3'), c1=lambda: street('c1', 16, 4), c4=lambda: street('c4', 64, 2), cube=cube, tower=tower, town=town, hit=seeds, pub=published, a0=lambda: deck('a0n12'))

if __name__ == '__main__':
    o = {}; np.set_printoptions(precision=4, suppress=True, linewidth=170)
    for k in sys.argv[1:] or JOBS:
        try: o[k] = JOBS[k]()
        except (ValueError, FileNotFoundError) as e: print(k, 'missing', e); continue
        print(k); [print('   ', a, b) for a, b in o[k].items() if a not in ('y', 'pv', 'ps')]
    r = lambda a: [r(q) for q in a] if isinstance(a, (list, tuple, np.ndarray)) else float('%.4g' % a) if isinstance(a, (float, np.floating)) else int(a) if isinstance(a, (int, np.integer)) else a
    o = {k: {a: r(b) for a, b in q.items()} for k, q in o.items()}; o['lm'] = {k: r(LM[1][:, i]) for i, k in enumerate(LM[0])}
    if len(sys.argv) == 1:
        open(HERE + '/../../src/shared/simerr.js', 'w').write('''/* Standard errors of our simulations, written by tools/les/errors.py from the means over pieces of the runs. v = value of the repeated run,
   s = standard error (one sigma) of the published length of the average, s2 = the same with pieces twice as long.
   dns, dnsfine: channel at Re_tau = 180, 80 and 108 cells between the walls: rows U, uu, vv, ww, uv (with a minus sign) at the heights of lm; y, pv, ps = all heights
   lm = the direct simulation of M. Lee and R. D. Moser (2015), Re_tau = 182, at ten heights y+
   c3, c0: channel at 5208 with a wall model (Vreman, cell 3; no model, cell 1): U = error in the logarithmic layer, uu at 0.1 h; n windows
   abl4: open wind: U, uu, intensity I, stress uw at the heights z (in H)      s0, s3: variance behind the inlet over its right value after 5 H and 14 H
   c1, c4: street of the width h and 4 h: strongest mean wind at 0.1 h, rms value of w at the roof, over the mean speed at 2 h
   cube: rows of runs from three starts: stagnation point, length of the wake, force coefficient, cp on the front wall, the roof, the back and the side; sd = scatter between
   the runs; near = wind in front of the cube over the mean of the empty box, cd = force coefficient over its square; spanwise = rms variation of the mean wind across the empty box in %       tower: largest ratio at the foot, area above 1.5, force coefficient
   town: mean ratio in the streets, share below 0.4, streets beside the tower, the others in its row, their difference; point = middle value of the errors of single points
   pub = the results of the first runs, which the pages show      hit: scatter of one run from other random starts      a0 (ship, wind from ahead): rows u, w, uu at the hub height across the deck, over y; first = u, w of the first run */
const SIMERR = ''' + json.dumps(o, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = SIMERR;\n"); print('written', list(o))
