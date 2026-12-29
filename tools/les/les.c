/* Large-eddy simulation of incompressible flow in a box that repeats along x and z, for the sections on turbulence and wind.
   Written for Open Aerodynamics. MIT license.
     gcc -O3 -march=native -ffast-math -fopenmp les.c -o les -lfftw3f -lm
     ./les key=value ...
   Method: staggered grid, second-order central differences that conserve momentum and energy, third-order Runge-Kutta in time,
   pressure by FFT in x and z and a tridiagonal solve in y. Units: air density 1; the body force is ut^2/Ly for a wall on one side
   and ut^2/(Ly/2) for walls on both sides, so that the friction velocity is ut on average.
   Subgrid model: sgs = 0 none, 1 Smagorinsky with the damping of van Driest or a rough-wall length, 2 WALE, 3 Vreman.
   Walls (y = 0, and y = Ly if top = 1): wall = 0 resolved, no slip; 1 logarithmic law of a smooth wall, 2 of a rough wall with
   the length z0, both applied at the center of cell number `match` with the velocity there at each moment.
   Buildings: blocks x0,x1,z0,z1,y1 in units of cells; velocities on and in them are set to zero before each pressure step.
   inflow = 1: two boxes run together. The first one has no buildings; the second takes its velocity from the first in a zone at the
   end of the box, so that a new turbulent wind meets the buildings. With synth = 1, 2 or 3 the second box gets only the mean profile
   of the first one, or this profile with random numbers, or with random numbers that are filtered to the sizes len*Ly across and
   3*len*Ly along the wind (digital filter of Klein et al. in the form of Xie and Castro). Both have the stresses of the first box.
   parts = n: the average is also written in n parts of equal length, out.p0.mean, out.p1.mean, ..., in the format of out.mean. The scatter of a
   result between the parts gives its standard error (errors.py). */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <fftw3.h>
#include <omp.h>
typedef float R;
static int nx = 64, ny = 32, nz = 48, sgs = 1, wall = 1, top = 1, match = 1, inflow = 0, nb = 0, every = 1000, probeN = 0, seed = 1, stretch = 0, zmean = 0, synth = 0, parts = 0;
static double Lx = 6.2832, Ly = 2, Lz = 3.1416, ut = 1, nu = 1e-4, z0 = 1e-3, kap = 0.4, B = 5.0, Cs = 0.1, Cw = 0.325, Cv = 0.07, cfl = 0.6, T = 10, Tavg = 5, beta = 2.0, u0 = 0, dtmax = 1, rough_mix = 1, dtp = 0, len = 0.15; static char out[200] = "run", blocks[4000] = "", probes[2000] = "", start[200] = "", save[200] = "";
static int SX, SZ, SP; static size_t NN; static double *yf, *yc, *dy, *dyc, dx, dz, force;
#define I(j, i, k) ((size_t)(j) * SP + (size_t)(i) * SZ + (k))
typedef struct { R *u, *v, *w, *p, *nt, *F[6], *Nu, *Nv, *Nw, *Ou, *Ov, *Ow; unsigned char *mu, *mv, *mw, *mc; R *tw[2], *twz[2]; int blocks; double *S[16], *PL, *plane; } Dom;
static R *al(size_t n) { R *p = fftwf_malloc(n * sizeof(R)); memset(p, 0, n * sizeof(R)); return p; }
static void halo(R *a) {       // periodic in x and z
#pragma omp parallel for
  for (int j = 0; j < ny + 2; j++) { for (int i = 1; i <= nx; i++) { a[I(j, i, 0)] = a[I(j, i, nz)]; a[I(j, i, nz + 1)] = a[I(j, i, 1)]; }
    memcpy(a + I(j, 0, 0), a + I(j, nx, 0), SZ * sizeof(R)); memcpy(a + I(j, nx + 1, 0), a + I(j, 1, 0), SZ * sizeof(R)); } }
static void bc(Dom *d) {       // ghost values: used for the gradients of the subgrid model only, the stress at a wall is set in rhs()
  halo(d->u); halo(d->v); halo(d->w);
  for (int s = 0; s < SP; s++) { d->v[s + SP] = 0; d->v[s + (size_t)(ny + 1) * SP] = 0; int g = wall == 0 ? -1 : 1; d->u[s] = g * d->u[s + SP]; d->w[s] = g * d->w[s + SP]; int gt = top && wall == 0 ? -1 : 1; d->u[s + (size_t)(ny + 1) * SP] = gt * d->u[s + (size_t)ny * SP]; d->w[s + (size_t)(ny + 1) * SP] = gt * d->w[s + (size_t)ny * SP]; } }
static void eddy(Dom *d) {
  R *u = d->u, *v = d->v, *w = d->w, *nt = d->nt;
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) {
    double vol = cbrt(dx * dy[j] * dz), Y = yc[j], yw = top ? fmin(Y, Ly - Y) : Y, l;
    if (sgs == 1) { if (wall == 2) { double a = Cs * vol, b = kap * (yw + z0); l = 1 / sqrt(1 / (a * a) + 1 / (b * b)); } else l = Cs * vol * (1 - exp(-yw * ut / nu / 25)); } else l = Cw * vol; l *= l; double cv2 = Cv;
    R ax = 1 / dx, az = 1 / dz, ay = 1 / dy[j], a1 = 0.5 / dyc[j], a2 = 0.5 / dyc[j + 1]; (void)ay;
    // the gradient of u at the first center above a modeled wall: from the logarithmic law
    for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k);
#define UX(q) (u[q] + u[(q) + SZ])
#define WX(q) (w[q] + w[(q) + 1])
      R g11 = (u[c + SZ] - u[c]) * ax, g22 = (v[c + SP] - v[c]) * ay, g33 = (w[c + 1] - w[c]) * az;
      R uc = UX(c), wc = WX(c), g12 = 0.5f * ((UX(c + SP) - uc) * a2 + (uc - UX(c - SP)) * a1), g32 = 0.5f * ((WX(c + SP) - wc) * a2 + (wc - WX(c - SP)) * a1);
      if (wall && (j == 1 || (top && j == ny))) { int lo = j == 1; g12 = lo ? UX(c + SP) * a2 - uc * a2 : (uc - UX(c - SP)) * a1; g32 = lo ? (WX(c + SP) - wc) * a2 : (wc - WX(c - SP)) * a1; }
      R g13 = (UX(c + 1) - UX(c - 1)) * az * 0.25f, g31 = (WX(c + SZ) - WX(c - SZ)) * ax * 0.25f;
      R g21 = (v[c + SZ] + v[c + SZ + SP] - v[c - SZ] - v[c - SZ + SP]) * ax * 0.25f, g23 = (v[c + 1] + v[c + 1 + SP] - v[c - 1] - v[c - 1 + SP]) * az * 0.25f;
      R s12 = 0.5f * (g12 + g21), s13 = 0.5f * (g13 + g31), s23 = 0.5f * (g23 + g32), SS = g11 * g11 + g22 * g22 + g33 * g33 + 2 * (s12 * s12 + s13 * s13 + s23 * s23), r = 0;
      if (sgs == 1) r = l * sqrtf(2 * SS);
      else if (sgs == 2) { R a11 = g11 * g11 + g12 * g21 + g13 * g31, a22 = g21 * g12 + g22 * g22 + g23 * g32, a33 = g31 * g13 + g32 * g23 + g33 * g33, t = (a11 + a22 + a33) / 3, b12 = 0.5f * (g11 * g12 + g12 * g22 + g13 * g32 + g21 * g11 + g22 * g21 + g23 * g31), b13 = 0.5f * (g11 * g13 + g12 * g23 + g13 * g33 + g31 * g11 + g32 * g21 + g33 * g31), b23 = 0.5f * (g21 * g13 + g22 * g23 + g23 * g33 + g31 * g12 + g32 * g22 + g33 * g32);
        a11 -= t; a22 -= t; a33 -= t; R D = a11 * a11 + a22 * a22 + a33 * a33 + 2 * (b12 * b12 + b13 * b13 + b23 * b23), q = sqrtf(D), d3 = D * q; r = l * d3 / (SS * SS * sqrtf(SS) + sqrtf(d3 * q * q) * 1.0f + 1e-20f); }
      else if (sgs == 3) { R X = dx * dx, Yy = dy[j] * dy[j], Z = dz * dz; R q11 = X * g11 * g11 + Yy * g12 * g12 + Z * g13 * g13, q22 = X * g21 * g21 + Yy * g22 * g22 + Z * g23 * g23, q33 = X * g31 * g31 + Yy * g32 * g32 + Z * g33 * g33, q12 = X * g11 * g21 + Yy * g12 * g22 + Z * g13 * g23, q13 = X * g11 * g31 + Yy * g12 * g32 + Z * g13 * g33, q23 = X * g21 * g31 + Yy * g22 * g32 + Z * g23 * g33, al2 = g11 * g11 + g12 * g12 + g13 * g13 + g21 * g21 + g22 * g22 + g23 * g23 + g31 * g31 + g32 * g32 + g33 * g33, b = q11 * q22 - q12 * q12 + q11 * q33 - q13 * q13 + q22 * q33 - q23 * q23; r = cv2 * sqrtf(fmaxf(b, 0) / (al2 + 1e-20f)); }
      nt[c] = r; }
    if (d->mc) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) if (d->mc[I(j, i, k)]) nt[I(j, i, k)] = 0; }
  halo(nt); memcpy(nt, nt + SP, SP * sizeof(R)); memcpy(nt + (size_t)(ny + 1) * SP, nt + (size_t)ny * SP, SP * sizeof(R)); }
static double ulaw(double U, double y) {     // friction velocity from the speed U at the height y
  if (wall == 2) return kap * U / log(y / z0); double q = fmax(0.05 * U, sqrt(nu * U / y) * 1e-3 + 1e-12); if (U * y / nu < 122) return sqrt(nu * U / y); for (int n = 0; n < 12; n++) { double L = log(y * q / nu) / kap + B, dq = (q * L - U) / (L + 1 / kap); q -= dq; if (q < 1e-9) q = 1e-9; if (fabs(dq) < 1e-7 * q) break; } return q; }
static void wallstress(Dom *d) {
  for (int s = 0; s <= top; s++) { int j = s ? ny + 1 - match : match, j1 = s ? ny : 1; double y = s ? Ly - yc[j] : yc[j], y1 = s ? Ly - yc[ny] : yc[1]; R *u = d->u, *w = d->w;
#pragma omp parallel for
    for (int i = 0; i <= nx + 1; i++) for (int k = 0; k <= nz + 1; k++) { size_t c = I(j, i, k); int q = i * SZ + k;
      if (wall == 0) { d->tw[s][q] = nu * u[I(j1, i, k)] / y1; d->twz[s][q] = nu * w[I(j1, i, k)] / y1; continue; }
      double uf = u[c], wf = w[c], wu = i > 0 && k <= nz ? 0.25 * (w[c] + w[c + 1] + w[c - SZ] + w[c - SZ + 1]) : wf, uw = k > 0 && i <= nx ? 0.25 * (u[c] + u[c + SZ] + u[c - 1] + u[c + SZ - 1]) : uf;
      double a = sqrt(uf * uf + wu * wu) + 1e-12, b = sqrt(uw * uw + wf * wf) + 1e-12, qa = ulaw(a, y), qb = ulaw(b, y); d->tw[s][q] = qa * qa * uf / a; d->twz[s][q] = qb * qb * wf / b; } } }
// fluxes, then their divergence in Nu, Nv, Nw
static void rhs(Dom *d) {
  R *u = d->u, *v = d->v, *w = d->w, *n = d->nt; R **F = d->F; bc(d); if (sgs) eddy(d); wallstress(d);
#pragma omp parallel for
  for (int j = 1; j <= ny + 1; j++) { R ax = 1 / dx, az = 1 / dz, ay = 1 / dy[j <= ny ? j : ny], ac = 1 / dyc[j], m = nu; int wl = j == 1 || j == ny + 1, side = j == 1 ? 0 : 1;
    for (int i = 1; i <= nx + 1; i++) { R *f0 = F[0] + I(j, i - 1, 0), *f1 = F[1] + I(j, i, 0), *f2 = F[2] + I(j, i, 0), *f3 = F[3] + I(j, i, 0), *f4 = F[4] + I(j, i, 0), *f5 = F[5] + I(j, i, 0); (void)f0;
      const R *U = u + I(j, i, 0), *V = v + I(j, i, 0), *W = w + I(j, i, 0), *N = n + I(j, i, 0); if (i > nx) { } 
      if (j <= ny) { if (i <= nx) for (int k = 1; k <= nz; k++) { R a = 0.5f * (U[k] + U[k + SZ]), b = 0.5f * (V[k] + V[k + SP]), c = 0.5f * (W[k] + W[k + 1]), e = 2 * (m + N[k]); f1[k] = a * a - e * (U[k + SZ] - U[k]) * ax; f2[k] = b * b - e * (V[k + SP] - V[k]) * ay; f3[k] = c * c - e * (W[k + 1] - W[k]) * az; }
        for (int k = 1; k <= nz + 1; k++) { R e = m + 0.25f * (N[k] + N[k - 1] + N[k - SZ] + N[k - SZ - 1]); f5[k] = 0.25f * (U[k] + U[k - 1]) * (W[k] + W[k - SZ]) - e * ((U[k] - U[k - 1]) * az + (W[k] - W[k - SZ]) * ax); } }
      R *g = d->F[0] + I(j, i, 0); // xy
      if (!wl) for (int k = 1; k <= nz + 1; k++) { R e = m + 0.25f * (N[k] + N[k - SZ] + N[k - SP] + N[k - SP - SZ]), h = m + 0.25f * (N[k] + N[k - 1] + N[k - SP] + N[k - SP - 1]); g[k] = 0.25f * (U[k] + U[k - SP]) * (V[k] + V[k - SZ]) - e * ((U[k] - U[k - SP]) * ac + (V[k] - V[k - SZ]) * ax); f4[k] = 0.25f * (W[k] + W[k - SP]) * (V[k] + V[k - 1]) - h * ((W[k] - W[k - SP]) * ac + (V[k] - V[k - 1]) * az); }
      else { int has = j == 1 || top; R sg = side ? 1 : -1; for (int k = 1; k <= nz + 1; k++) { g[k] = has ? sg * d->tw[side][i * SZ + k] : 0; f4[k] = has ? sg * d->twz[side][i * SZ + k] : 0; } } } }
#pragma omp parallel for
  for (int j = 0; j <= ny; j++) for (int q = 1; q <= 3; q++) { if (j) { for (int i = 1; i <= nx; i++) { F[q][I(j, i, 0)] = F[q][I(j, i, nz)]; } memcpy(F[q] + I(j, 0, 0), F[q] + I(j, nx, 0), SZ * sizeof(R)); } }
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) { R ax = 1 / dx, az = 1 / dz, ay = 1 / dy[j], ac = 1 / dyc[j], f = force;
    for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k);
      d->Nu[c] = f - (F[1][c] - F[1][c - SZ]) * ax - (F[0][c + SP] - F[0][c]) * ay - (F[5][c + 1] - F[5][c]) * az;
      d->Nw[c] = -(F[5][c + SZ] - F[5][c]) * ax - (F[4][c + SP] - F[4][c]) * ay - (F[3][c] - F[3][c - 1]) * az;
      d->Nv[c] = j == 1 ? 0 : -(F[0][c + SZ] - F[0][c]) * ax - (F[2][c] - F[2][c - SP]) * ac - (F[4][c + 1] - F[4][c]) * az; } } }
/* ---- pressure ---- */
static fftwf_plan pf, pb; static R *fr; static fftwf_complex *fc; static double *lx, *lz; static R *cp; static int nk;
static void pinit(void) { nk = nz / 2 + 1; int n[2] = {nx, nz}; fr = al((size_t)ny * nx * nz); fc = fftwf_malloc(sizeof(fftwf_complex) * (size_t)ny * nx * nk); fftwf_init_threads(); fftwf_plan_with_nthreads(omp_get_max_threads());
  pf = fftwf_plan_many_dft_r2c(2, n, ny, fr, NULL, 1, nx * nz, fc, NULL, 1, nx * nk, FFTW_MEASURE); pb = fftwf_plan_many_dft_c2r(2, n, ny, fc, NULL, 1, nx * nk, fr, NULL, 1, nx * nz, FFTW_MEASURE);
  lx = malloc(nx * 8); lz = malloc(nk * 8); for (int i = 0; i < nx; i++) lx[i] = pow(2 * sin(M_PI * i / nx) / dx, 2); for (int k = 0; k < nk; k++) lz[k] = pow(2 * sin(M_PI * k / nz) / dz, 2); cp = al((size_t)ny * nx * nk); }
static double project(Dom *d) {  // the pressure correction (times the time step) in p
  double worst = 0; halo(d->u); halo(d->w); R *u = d->u, *v = d->v, *w = d->w;
#pragma omp parallel for reduction(max : worst)
  for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); R q = (u[c + SZ] - u[c]) / (R)dx + (v[c + SP] - v[c]) / (R)dy[j] + (w[c + 1] - w[c]) / (R)dz; fr[((size_t)(j - 1) * nx + i - 1) * nz + k - 1] = q; }
  fftwf_execute(pf); double sc = 1.0 / ((double)nx * nz);
#pragma omp parallel for
  for (int i = 0; i < nx; i++) for (int j = 0; j < ny; j++) { double a = j ? 1 / (dy[j + 1] * dyc[j + 1]) : 0, c = j < ny - 1 ? 1 / (dy[j + 1] * dyc[j + 2]) : 0; for (int k = 0; k < nk; k++) { size_t q = ((size_t)j * nx + i) * nk + k, m = q - (size_t)nx * nk; double b = -(a + c) - lx[i] - lz[k]; if (!i && !k && !j) { b = 1; cp[q] = 0; fc[q][0] = fc[q][1] = 0; continue; } double t = j ? b - a * cp[m] : b; if (fabs(t) < 1e-9) t = 1e30; cp[q] = c / t; double r0 = fc[q][0] * sc, r1 = fc[q][1] * sc; if (j) { r0 -= a * fc[m][0]; r1 -= a * fc[m][1]; } fc[q][0] = r0 / t; fc[q][1] = r1 / t; } }
#pragma omp parallel for
  for (int i = 0; i < nx; i++) for (int j = ny - 2; j >= 0; j--) for (int k = 0; k < nk; k++) { size_t q = ((size_t)j * nx + i) * nk + k, m = q + (size_t)nx * nk; fc[q][0] -= cp[q] * fc[m][0]; fc[q][1] -= cp[q] * fc[m][1]; }
  fftwf_execute(pb); R *p = d->p;
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) p[I(j, i, k)] = fr[((size_t)(j - 1) * nx + i - 1) * nz + k - 1];
  halo(p);
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); u[c] -= (p[c] - p[c - SZ]) / (R)dx; w[c] -= (p[c] - p[c - 1]) / (R)dz; if (j > 1) v[c] -= (p[c] - p[c - SP]) / (R)dyc[j]; }
  return worst; }
static void solid(Dom *d) { if (!d->mu) return;
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); if (d->mu[c]) d->u[c] = 0; if (d->mv[c]) d->v[c] = 0; if (d->mw[c]) d->w[c] = 0; } }
static Dom *make(int withblocks) { Dom *d = calloc(1, sizeof(Dom)); R **l[] = {&d->u, &d->v, &d->w, &d->p, &d->nt, &d->Nu, &d->Nv, &d->Nw, &d->Ou, &d->Ov, &d->Ow}; for (int i = 0; i < 11; i++) *l[i] = al(NN); for (int i = 0; i < 6; i++) d->F[i] = al(NN); for (int s = 0; s < 2; s++) { d->tw[s] = al(SP); d->twz[s] = al(SP); }
  for (int i = 0; i < 16; i++) d->S[i] = calloc(NN, 8);
  if (withblocks && blocks[0]) { d->mu = calloc(NN, 1); d->mv = calloc(NN, 1); d->mw = calloc(NN, 1); d->mc = calloc(NN, 1); char s[4000]; strcpy(s, blocks); for (char *t = strtok(s, ";"); t; t = strtok(NULL, ";")) { int a, b, e, f, h; sscanf(t, "%d,%d,%d,%d,%d", &a, &b, &e, &f, &h); nb++;
      for (int j = 1; j <= h; j++) for (int i = a + 1; i <= b; i++) for (int k = e + 1; k <= f; k++) { size_t c = I(j, i, k), ip = I(j, i == nx ? 1 : i + 1, k), kp = I(j, i, k == nz ? 1 : k + 1); d->mc[c] = 1; d->mu[c] = d->mu[ip] = d->mv[c] = d->mw[c] = d->mw[kp] = 1; if (j < ny) d->mv[c + SP] = 1; } } }
  return d; }
/* a plane of artificial wind: mean profile and stresses of the first box, averaged over the last units of time */
static double *M7; static R *sy[3], *psi[3];
static void plane(Dom *e, double dt, double t) { if (!M7) { M7 = calloc(7 * (ny + 2), 8); for (int q = 0; q < 3; q++) { sy[q] = al(SP * (size_t)(ny + 2) / SX); psi[q] = al(SP * (size_t)(ny + 2) / SX); } }
  double a = t < 1 ? 0 : exp(-dt / 2.0); if (t < 1) a = 0; double *U = calloc(ny + 2, 8), *S = calloc(4 * (ny + 2), 8);
#pragma omp parallel for
  for (int j = 1; j <= ny; j++) { double u = 0, uu = 0, vv = 0, ww = 0, uv = 0; for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); double x = 0.5 * (e->u[c] + e->u[c + SZ]), y = 0.5 * (e->v[c] + e->v[c + SP]), z = 0.5 * (e->w[c] + e->w[c + 1]); u += x; uu += x * x; vv += y * y; ww += z * z; uv += x * y; } double n = (double)nx * nz; u /= n; double l[5] = {u, uu / n - u * u, vv / n, ww / n, uv / n}; for (int q = 0; q < 5; q++) M7[q * (ny + 2) + j] = a * M7[q * (ny + 2) + j] + (1 - a) * l[q]; }
  int n1 = fmax(1, len * Ly / (Ly / ny)), n2 = fmax(1, len * Ly / dz), N1 = 2 * n1, N2 = 2 * n2; static double *b1, *b2; if (!b1) { b1 = calloc(2 * N1 + 1, 8); b2 = calloc(2 * N2 + 1, 8); double s = 0; for (int q = -N1; q <= N1; q++) s += pow(b1[q + N1] = exp(-M_PI * abs(q) / (double)n1), 2); for (int q = 0; q <= 2 * N1; q++) b1[q] /= sqrt(s); s = 0; for (int q = -N2; q <= N2; q++) s += pow(b2[q + N2] = exp(-M_PI * abs(q) / (double)n2), 2); for (int q = 0; q <= 2 * N2; q++) b2[q] /= sqrt(s); }
  for (int q = 0; q < 3; q++) { int H = ny + 2 * N1; double *r = malloc(8 * H * nz), *g = malloc(8 * H * nz); for (int s = 0; s < H * nz; s++) { double x = (rand() + 1.0) / (RAND_MAX + 2.0), y = (rand() + 1.0) / (RAND_MAX + 2.0); r[s] = sqrt(-2 * log(x)) * cos(2 * M_PI * y); }
    if (synth == 3) for (int j = 0; j < H; j++) for (int k = 0; k < nz; k++) { double s = 0; for (int p = -N2; p <= N2; p++) s += b2[p + N2] * r[j * nz + (k + p + 4 * nz) % nz]; g[j * nz + k] = s; }
    for (int j = 1; j <= ny; j++) { double c = synth == 3 ? exp(-M_PI / 2 * dt * fmax(M7[j], 1) / (3 * len * Ly)) : 0; for (int k = 1; k <= nz; k++) { double s = 0; if (synth == 3) for (int p = 0; p <= 2 * N1; p++) s += b1[p] * g[(j - 1 + p) * nz + k - 1]; else s = r[(j - 1) * nz + k - 1]; R *P = psi[q] + j * SZ + k; *P = t == 0 ? s : c * *P + sqrt(1 - c * c) * s; } } free(r); free(g); }
  for (int j = 1; j <= ny; j++) { double *m = M7 + j, uu = m[ny + 2], vv = m[2 * (ny + 2)], ww = m[3 * (ny + 2)], uv = m[4 * (ny + 2)], a11 = sqrt(uu), a21 = uv / (a11 + 1e-9), a22 = sqrt(fmax(vv - a21 * a21, 0)), a33 = sqrt(ww); if (synth == 1) a11 = a21 = a22 = a33 = 0; for (int k = 1; k <= nz; k++) { int p = j * SZ + k; sy[0][p] = m[0] + a11 * psi[0][p]; sy[1][p] = a21 * psi[0][p] + a22 * psi[1][p]; sy[2][p] = a33 * psi[2][p]; } }
  free(U); free(S); }
static double rnd(void) { return 2.0 * rand() / RAND_MAX - 1; }
static void initial(Dom *d) {
  for (int j = 1; j <= ny; j++) { double y = top ? fmin(yc[j], Ly - yc[j]) : yc[j], U = wall == 2 ? ut / kap * log(fmax(y / z0, 1.5)) : ut * (y * ut / nu < 11 ? y * ut / nu : log(y * ut / nu) / kap + B); if (u0) U = u0;
    double a = 2.0 * ut * exp(-0.3 * yc[j] / Ly); for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); double X = 2 * M_PI * i / nx, Z = 2 * M_PI * k / nz, Yy = M_PI * yc[j] / Ly; d->u[c] = U + a * (rnd() + sin(4 * Z) * sin(Yy) + sin(2 * X + 3 * Z)); d->v[c] = j == 1 ? 0 : a * (rnd() + cos(4 * Z) * sin(Yy)); d->w[c] = a * (rnd() + sin(3 * X) * cos(2 * Yy)); } } solid(d); project(d); }
static double *TS[2][16];     // sums of the parts that are already written
static void means(Dom **D, int nd, double wsum, const char *name) {   // header, y, then for each box 11 fields of ny x nx x nz as floats; zmean = 1: averaged over z first
  FILE *f = fopen(name, "wb"); int hd[6] = {nx, ny, zmean ? 1 : nz, nd, 11, 0}; fwrite(hd, 4, 6, f); fwrite(yc + 1, 8, ny, f);
  for (int q = 0; q < nd; q++) for (int s = 0; s < 11; s++) for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) { double z = 0; for (int k = 1; k <= nz; k++) { double x = D[q]->S[s][I(j, i, k)] / wsum; if (zmean) z += x / nz; else { float g = x; fwrite(&g, 4, 1, f); } } if (zmean) { float g = z; fwrite(&g, 4, 1, f); } }
  fclose(f); }
static void addup(Dom **D, int nd, int last) {   // moves the sums of a part to TS; last = 1: puts the sums of all parts back
  for (int q = 0; q < nd; q++) for (int s = 0; s < 11; s++) { if (!TS[q][s]) TS[q][s] = calloc(NN, 8); double *S = D[q]->S[s], *A = TS[q][s];
#pragma omp parallel for
    for (size_t c = 0; c < NN; c++) { A[c] += S[c]; S[c] = last ? A[c] : 0; } } }
int main(int n, char **a) {
  struct { const char *k; int *i; double *d; char *s; } K[] = {{"nx", &nx}, {"ny", &ny}, {"nz", &nz}, {"sgs", &sgs}, {"wall", &wall}, {"top", &top}, {"match", &match}, {"inflow", &inflow}, {"every", &every}, {"seed", &seed}, {"stretch", &stretch}, {"zmean", &zmean}, {"synth", &synth}, {"parts", &parts}, {"Lx", 0, &Lx}, {"Ly", 0, &Ly}, {"Lz", 0, &Lz}, {"ut", 0, &ut}, {"nu", 0, &nu}, {"z0", 0, &z0}, {"kap", 0, &kap}, {"B", 0, &B}, {"Cs", 0, &Cs}, {"Cw", 0, &Cw}, {"Cv", 0, &Cv}, {"cfl", 0, &cfl}, {"T", 0, &T}, {"Tavg", 0, &Tavg}, {"beta", 0, &beta}, {"u0", 0, &u0}, {"dtmax", 0, &dtmax}, {"dtp", 0, &dtp}, {"len", 0, &len}, {"out", 0, 0, out}, {"blocks", 0, 0, blocks}, {"probes", 0, 0, probes}, {"start", 0, 0, start}, {"save", 0, 0, save}};
  for (int q = 1; q < n; q++) { char *e = strchr(a[q], '='); int ok = 0; if (e) { *e = 0; for (size_t i = 0; i < sizeof K / sizeof *K; i++) if (!strcmp(K[i].k, a[q])) { ok = 1; if (K[i].i) *K[i].i = atoi(e + 1); else if (K[i].d) *K[i].d = atof(e + 1); else strcpy(K[i].s, e + 1); } } if (!ok) { fprintf(stderr, "unknown: %s\n", a[q]); return 1; } }
  srand(seed); SZ = nz + 2; SX = nx + 2; SP = SX * SZ; NN = (size_t)(ny + 3) * SP; dx = Lx / nx; dz = Lz / nz; force = ut * ut / (top ? Ly / 2 : Ly);
  yf = calloc(ny + 3, 8); yc = calloc(ny + 3, 8); dy = calloc(ny + 3, 8); dyc = calloc(ny + 3, 8); for (int j = 1; j <= ny + 1; j++) { double s = (j - 1.0) / ny; yf[j] = Ly * (stretch ? 0.5 * (1 + tanh(beta * (2 * s - 1)) / tanh(beta)) : s); } for (int j = 1; j <= ny; j++) { dy[j] = yf[j + 1] - yf[j]; yc[j] = 0.5 * (yf[j] + yf[j + 1]); } dy[0] = dy[1]; dy[ny + 1] = dy[ny]; yc[0] = -yc[1]; yc[ny + 1] = 2 * Ly - yc[ny]; for (int j = 1; j <= ny + 1; j++) dyc[j] = yc[j] - yc[j - 1];
  pinit(); Dom *D[2]; int nd = inflow ? 2 : 1; D[0] = make(!inflow); if (inflow) D[1] = make(1); for (int q = 0; q < nd; q++) { srand(seed); initial(D[q]); }
  if (start[0]) { FILE *f = fopen(start, "rb"); if (f) { for (int q = 0; q < nd; q++) { size_t r = fread(D[q]->u, 4, NN, f) + fread(D[q]->v, 4, NN, f) + fread(D[q]->w, 4, NN, f); if (r != 3 * NN) { if (q) { memcpy(D[1]->u, D[0]->u, NN * 4); memcpy(D[1]->v, D[0]->v, NN * 4); memcpy(D[1]->w, D[0]->w, NN * 4); solid(D[1]); project(D[1]); } else { fprintf(stderr, "bad start file\n"); return 1; } } } fclose(f); } else { fprintf(stderr, "no start file %s\n", start); return 1; } }
  int pi[64], pj[64], pk[64]; { char s[2000]; strcpy(s, probes); for (char *t = strtok(s, ";"); t; t = strtok(NULL, ";")) { sscanf(t, "%d,%d,%d", &pi[probeN], &pj[probeN], &pk[probeN]); probeN++; } }
  char nm[300]; sprintf(nm, "%s.log", out); FILE *lg = fopen(nm, "w"); sprintf(nm, "%s.probe", out); FILE *pr = probeN ? fopen(nm, "wb") : NULL;
  double t = 0, wsum = 0, tp = 0, wpart = 0; int part = 0; long step = 0; const double ga[3] = {8. / 15, 5. / 12, 3. / 4}, ze[3] = {0, -17. / 60, -5. / 12}; double t0 = omp_get_wtime();
  while (t < T) {
    double cmax = 0, vis = 0; for (int q = 0; q < nd; q++) { R *u = D[q]->u, *v = D[q]->v, *w = D[q]->w, *nt = D[q]->nt; 
#pragma omp parallel for reduction(max : cmax, vis)
      for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); double s = fabsf(u[c]) / dx + fabsf(v[c]) / dy[j] + fabsf(w[c]) / dz, e = (nu + nt[c]) * 4 * (1 / (dx * dx) + 1 / (dy[j] * dy[j]) + 1 / (dz * dz)); if (s > cmax) cmax = s; if (e > vis) vis = e; } }
    double dt = fmin(dtmax, fmin(cfl * 1.7 / cmax, 2.0 / (vis + 1e-30))); if (!(cmax < 1e6)) { fprintf(stderr, "%s diverged at t=%g\n", out, t); return 2; }
    if (synth) plane(D[0], dt, t);
    for (int s = 0; s < 3; s++) for (int q = 0; q < nd; q++) { Dom *d = D[q]; rhs(d); R g = ga[s] * dt, z = ze[s] * dt;
#pragma omp parallel for
      for (int j = 1; j <= ny; j++) for (size_t c = (size_t)j * SP; c < (size_t)(j + 1) * SP; c++) { d->u[c] += g * d->Nu[c] + z * d->Ou[c]; d->v[c] += g * d->Nv[c] + z * d->Ov[c]; d->w[c] += g * d->Nw[c] + z * d->Ow[c]; }
      R *x; x = d->Nu; d->Nu = d->Ou; d->Ou = x; x = d->Nv; d->Nv = d->Ov; d->Ov = x; x = d->Nw; d->Nw = d->Ow; d->Ow = x;
      if (q == 1) { int m = nx / 6;                 // the last sixth of the box: relax to the other one
#pragma omp parallel for
        for (int j = 1; j <= ny; j++) for (int i = nx - m + 1; i <= nx; i++) { double e = (i - (nx - m)) / (double)m, r = e < 0.4 ? pow(sin(M_PI / 2 * e / 0.4), 2) : 1, c1 = 1 - exp(-r * dt * (ga[s] + ze[s]) * 0.35 * cmax); if (synth) { double cs = i > nx - 3 ? 1 : c1; for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); int p = j * SZ + k, hard = i > nx - 3; d->u[c] += cs * ((hard ? sy[0][p] : (R)M7[j]) - d->u[c]); d->v[c] += cs * ((hard && j > 1 ? sy[1][p] : 0) - d->v[c]); d->w[c] += cs * ((hard ? sy[2][p] : 0) - d->w[c]); } } else for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); d->u[c] += c1 * (D[0]->u[c] - d->u[c]); d->v[c] += c1 * (D[0]->v[c] - d->v[c]); d->w[c] += c1 * (D[0]->w[c] - d->w[c]); } } }
      solid(d); project(d); if (s == 2) for (size_t c = 0; c < NN; c++) d->p[c] /= dt * (ga[2] + ze[2]); }
    t += dt; step++; int L = nd - 1; Dom *d = D[L];
    if (pr && t >= tp) { float z = t; fwrite(&z, 4, 1, pr); for (int q = 0; q < probeN; q++) { size_t c = I(pj[q], pi[q], pk[q]); float g[3] = {0.5f * (d->u[c] + d->u[c + SZ]), 0.5f * (d->v[c] + d->v[c + SP]), 0.5f * (d->w[c] + d->w[c + 1])}; fwrite(g, 4, 3, pr); } tp = t + dtp; }
    if (t > T - Tavg && step % 4 == 0) { double wt = 1; wsum += wt; wpart += wt; for (int q = 0; q < nd; q++) { Dom *e = D[q]; R *u = e->u, *v = e->v, *w = e->w, *nt = e->nt, *p = e->p; halo(u); halo(w);
#pragma omp parallel for
        for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); double U = 0.5 * (u[c] + u[c + SZ]), V = 0.5 * (v[c] + v[c + SP]), W = 0.5 * (w[c] + w[c + 1]); e->S[0][c] += U; e->S[1][c] += V; e->S[2][c] += W; e->S[3][c] += U * U; e->S[4][c] += V * V; e->S[5][c] += W * W; e->S[6][c] += U * V; e->S[7][c] += nt[c]; e->S[8][c] += p[c]; e->S[9][c] += U * W; e->S[10][c] += p[c] * p[c]; } } }
    if (parts && part < parts && wpart && (part < parts - 1 ? t >= T - Tavg + (part + 1) * Tavg / parts : t >= T)) { sprintf(nm, "%s.p%d.mean", out, part); means(D, nd, wpart, nm); part++; wpart = 0; addup(D, nd, part == parts); }
    if (step % every == 0) { double ub = 0, tw = 0; for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) ub += d->u[I(j, i, k)] * dy[j]; ub /= (double)nx * nz * Ly; for (int s = 0; s <= top; s++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) tw += d->tw[s][i * SZ + k]; tw /= (double)nx * nz * (1 + top); fprintf(lg, "%ld t=%.4f dt=%.3e Ub=%.4f tauw=%.4f wall=%.0fs\n", step, t, dt, ub, tw, omp_get_wtime() - t0); fflush(lg); } }
  if (save[0]) { FILE *f = fopen(save, "wb"); for (int q = 0; q < nd; q++) { fwrite(D[q]->u, 4, NN, f); fwrite(D[q]->v, 4, NN, f); fwrite(D[q]->w, 4, NN, f); } fclose(f); }
  sprintf(nm, "%s.mean", out); means(D, nd, wsum, nm);
  // the last velocity field: u, v, w at cell centers of the last box
  { int hd[6] = {nx, ny, zmean ? 1 : nz, nd, 11, 0}; Dom *d = D[nd - 1]; sprintf(nm, "%s.snap", out); FILE *g = fopen(nm, "wb"); fwrite(hd, 4, 6, g); for (int s = 0; s < 3; s++) for (int j = 1; j <= ny; j++) for (int i = 1; i <= nx; i++) for (int k = 1; k <= nz; k++) { size_t c = I(j, i, k); float x = s == 0 ? 0.5f * (d->u[c] + d->u[c + SZ]) : s == 1 ? 0.5f * (d->v[c] + d->v[c + SP]) : 0.5f * (d->w[c] + d->w[c + 1]); fwrite(&x, 4, 1, g); } fclose(g); }
  fprintf(lg, "done: %ld steps, %.0f s, samples %.0f\n", step, omp_get_wtime() - t0, wsum); return 0; }
