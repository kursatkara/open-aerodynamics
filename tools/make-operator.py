#!/usr/bin/env python3
"""Trains the small Fourier neural operators of the section on neural operators and writes src/shared/operator-data.js.

    python3 tools/make-operator.py            about four minutes on a CPU, needs numpy and torch

The task: from u(x, 0) to u(x, T) for u_t + u u_x = nu u_xx, x periodic with length 1, nu = 0.005, T = 0.25.
'main': 1000 functions with four waves and the size 0.5 (root mean square is size). 'few': 100 of them. 'wide': 1000 with sizes 0.2 to 1."""
import base64, json, pathlib, sys
import numpy as np
import torch
from torch import nn

NU, T, M = 0.005, 0.25, 256


def initial(n, rng, kmax=4, size=0.5):
    """Random sums of sines and cosines with kmax waves, each with the root mean square value size."""
    a = rng.normal(size=(n, kmax, 2)); a *= size / np.sqrt((a**2).sum((1, 2), keepdims=True) / 2)
    ph = 2 * np.pi * np.outer(np.arange(1, kmax + 1), np.arange(M) / M)
    return a[:, :, 0] @ np.cos(ph) + a[:, :, 1] @ np.sin(ph)


def solve(u, nu=NU, t=T, dt=0.001):
    """Pseudo-spectral method, fourth-order Runge-Kutta steps with an integrating factor, 2/3 rule."""
    N = u.shape[1]; k = 2j * np.pi * np.fft.rfftfreq(N, 1 / N); E, H = np.exp(nu * k**2 * dt), np.exp(nu * k**2 * dt / 2); keep = np.abs(k) < 2 * np.pi * N / 3
    f = lambda v: -0.5 * dt * k * keep * np.fft.rfft(np.fft.irfft(v, N)**2)
    v = np.fft.rfft(u)
    for _ in range(round(t / dt)):
        a = f(v); b = f(H * (v + a / 2)); c = f(H * v + b / 2); d = f(E * v + H * c); v = E * v + (E * a + 2 * H * (b + c) + d) / 6
    return np.fft.irfft(v, N)


class FNO(nn.Module):
    def __init__(s, w=12, m=10, L=3):
        super().__init__(); s.w, s.m = w, m
        s.p, s.q, s.o = nn.Linear(1, w), nn.Linear(w, w), nn.Linear(w, 1)
        s.R = nn.ParameterList([nn.Parameter(torch.randn(m, w, w, 2) / w) for _ in range(L)]); s.W = nn.ModuleList([nn.Linear(w, w) for _ in range(L)])

    def forward(s, u):
        v, N = s.p(u[..., None]), u.shape[1]
        for R, W in zip(s.R, s.W):
            F = torch.fft.rfft(v, dim=1)[:, :s.m]; O = torch.zeros(len(u), N // 2 + 1, s.w, dtype=F.dtype)
            O[:, :s.m] = torch.einsum("bkc,kcd->bkd", F, torch.view_as_complex(R)); v = nn.functional.gelu(torch.fft.irfft(O, n=N, dim=1) + W(v))
        return s.o(nn.functional.gelu(s.q(v)))[..., 0]


def error(p, y):
    return float(np.mean(np.linalg.norm(p - y, axis=1) / np.linalg.norm(y, axis=1)))


def train(kind):
    rng = np.random.default_rng(1); A = initial(1200, rng)
    if kind == "wide": A = A * np.random.default_rng(3).uniform(0.4, 2, size=(1200, 1))
    n = 100 if kind == "few" else 1000; X, Y = (torch.tensor(q[:n, ::4], dtype=torch.float32) for q in (A, solve(A)))
    torch.manual_seed(0); net = FNO(); opt = torch.optim.Adam(net.parameters()); steps = 4000; plan = torch.optim.lr_scheduler.OneCycleLR(opt, 1e-2, total_steps=steps)
    for i in range(steps):
        if i % (n // 50) == 0: order = torch.randperm(n).split(50)
        b = order[i % (n // 50)]; s = int(torch.randint(64, (1,)))                     # a shift in x gives another valid example
        x, y = torch.roll(X[b], s, 1), torch.roll(Y[b], s, 1); loss = (torch.linalg.norm(net(x) - y, dim=1) / torch.linalg.norm(y, dim=1)).mean()
        opt.zero_grad(); loss.backward(); opt.step(); plan.step()
    f = lambda u: net(torch.tensor(u, dtype=torch.float32)).detach().numpy(); out = {}
    test = initial(1200, np.random.default_rng(1))[1000:]; out["test"] = error(f(test[:, ::4]), solve(test)[:, ::4])
    for z in (0.25, 0.75, 1): u = initial(200, np.random.default_rng(7), 4, z); out[f"size {z}"] = error(f(u[:, ::4]), solve(u)[:, ::4])
    return net, out


def pack(t):
    a = t.detach().numpy().ravel(); s = float(np.abs(a).max()); return [s, base64.b64encode(np.round(a / s * 32767).astype("<i2").tobytes()).decode()]


if __name__ == "__main__":
    kinds = sys.argv[1:] or ["main", "few", "wide"]; R = {k: train(k) for k in kinds}; print({k: r[1] for k, r in R.items()})
    if len(kinds) == 3:
        net = R["main"][0]; W = [net.p.weight, net.p.bias] + [q for i in range(3) for q in (net.R[i], net.W[i].weight, net.W[i].bias)] + [net.q.weight, net.q.bias, net.o.weight, net.o.bias]
        A = initial(1200, np.random.default_rng(1)); B = solve(A)[:, ::4]; V = np.linalg.svd(B[:1000], full_matrices=False)[2]; A4 = A[:, ::4]
        P = np.linalg.solve(A4[:1000].T @ A4[:1000] + 1e-3 * np.eye(64), A4[:1000].T @ B[:1000])
        out = {"weights": [pack(q) for q in W], "errors": {k: {a: round(b, 5) for a, b in r[1].items()} for k, r in R.items()}, "linear": round(error(A4[1000:] @ P, B[1000:]), 4),
               "shapes": [[p, round(error(B[1000:] @ V[:p].T @ V[:p], B[1000:]), 5)] for p in (5, 10, 20, 30, 40)]}
        head = "/* Weights and errors of the neural operators of tools/make-operator.py. Written by that script; do not edit. */\n"
        pathlib.Path(__file__).parent.parent.joinpath("src/shared/operator-data.js").write_text(head + "const OPDATA = " + json.dumps(out, separators=(",", ":")) + ";\nif (typeof module !== 'undefined') module.exports = OPDATA;\n")
