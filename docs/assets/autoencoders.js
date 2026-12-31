/* ---------- airfoils in incompressible flow: NACA 4-digit geometry, thin airfoil theory, a vortex panel method, the Joukowski airfoil ---------- */
/* Lengths are in chords, speeds in units of V∞ and angles in radians. A circulation is positive clockwise, a moment positive nose-up.
   The panel method is written apart from the one in figures.js, and tools/check-tables.js compares the two. Needs no other script. */
const AF=(()=>{
  const PI=Math.PI,{sin,cos,tan,atan,atan2,acos,asin,sqrt,hypot,log,abs,min,max}=Math;
  /* NACA 4-digit series: largest camber m at x = p, thickness t (all as fractions of the chord), with a closed trailing edge */
  function naca(m,p,t){
    const zc=x=>!m?0:x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)**2)*(1-2*p+2*p*x-x*x), slope=x=>!m?0:2*m/(x<p?p*p:(1-p)**2)*(p-x);
    const half=x=>5*t*(0.2969*sqrt(x)-0.126*x-0.3516*x*x+0.2843*x**3-0.1036*x**4);
    const side=(x,s)=>{const a=atan(slope(x)),y=half(x);return [x-s*y*sin(a),zc(x)+s*y*cos(a)];};
    /* n panels (even), closer together at both edges: from the trailing edge along the lower side to the nose and back along the upper side */
    const outline=n=>{const o=[];for(let i=0;i<=n;i++)o.push(side((1+cos(2*PI*i/n))/2,i<=n/2?-1:1));return o;};
    return {m,p,t,zc,slope,half,side,outline,nose:1.1019*t*t};}
  /* thin airfoil theory for the same camber lines. With x = (1 - cos θ)/2 the slope is a + b cos θ on each of the two arcs, so the
     integrals for A0, A1, A2, ... are exact. */
  function thin(alpha,m,p,terms=60){
    const tp=m?acos(1-2*p):PI,arc=(k,t0,t1)=>[k*(p-0.5),k/2,t0,t1],arcs=m?[arc(2*m/(p*p),0,tp),arc(2*m/((1-p)**2),tp,PI)]:[];
    const S=(k,t)=>k?sin(k*t)/k:t,I=n=>arcs.reduce((s,[a,b,u,v])=>s+a*(S(n,v)-S(n,u))+b/2*(S(n-1,v)-S(n-1,u)+S(n+1,v)-S(n+1,u)),0);   // ∫ (dz/dx) cos nθ dθ
    const A=[alpha-I(0)/PI];for(let n=1;n<=terms;n++)A.push(2/PI*I(n));
    const cl=PI*(2*A[0]+A[1]),cm=PI/4*(A[2]-A[1]);
    const first=t=>2*A[0]*(1+cos(t))/sin(t),rest=t=>{let s=0;for(let n=1;n<=terms;n++)s+=A[n]*sin(n*t);return 2*s;};       // the two parts of γ/V∞
    return {A,tp,cl,cm,cmle:cm-cl/4,a0:(I(0)-I(1))/PI,first,rest,gamma:t=>first(t)+rest(t),xcp:0.25-cm/cl};}
  /* vortex panel method: straight panels whose strength γ varies linearly between their ends, no flow through the N midpoints, and
     the Kutta condition that the strengths at the two ends of the outline add up to zero. pts = outline as above. */
  function panels(pts){
    const N=pts.length-1,P=[];for(let j=0;j<N;j++){const [x,y]=pts[j],dx=pts[j+1][0]-x,dy=pts[j+1][1]-y,s=hypot(dx,dy);P.push({x0:x,y0:y,s,c:dx/s,n:dy/s,x:x+dx/2,y:y+dy/2});}
    /* velocity at (x, y) for unit strength at the first and at the second end of panel q: [u1, v1, u2, v2] */
    const unit=(q,x,y,self)=>{const dx=x-q.x0,dy=y-q.y0,a=dx*q.c+dy*q.n,b=self?0:dy*q.c-dx*q.n,r1=a*a+b*b,B=self?PI:atan2(b*q.s,r1-a*q.s),L=self?0:0.5*log(r1/((a-q.s)**2+b*b));
      const u2=(a*B-b*L)/q.s,v2=-(a*L-q.s+b*B)/q.s,u1=B-u2,v1=-L-v2,k=1/(2*PI),t=(u,v)=>[k*(u*q.c-v*q.n),k*(u*q.n+v*q.c)];return [...t(u1,v1),...t(u2,v2)];};
    const M=[];for(let i=0;i<N;i++){const r=new Float64Array(N+3),e=P[i];P.forEach((q,j)=>{const w=unit(q,e.x,e.y,i===j);r[j]+=-w[0]*e.n+w[1]*e.c;r[j+1]+=-w[2]*e.n+w[3]*e.c;});r[N+1]=e.n;r[N+2]=-e.c;M.push(r);}
    const K=new Float64Array(N+3);K[0]=K[N]=1;M.push(K);const raw=M.slice(0,2).map(r=>Array.from(r));
    for(let c=0;c<=N;c++){let b=c;for(let r=c+1;r<=N;r++)if(abs(M[r][c])>abs(M[b][c]))b=r;[M[c],M[b]]=[M[b],M[c]];for(let r=c+1;r<=N;r++){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=N+2;k++)M[r][k]-=f*M[c][k];}}
    const G=[1,2].map(m=>{const g=new Float64Array(N+1);for(let r=N;r>=0;r--){let s=M[r][N+m];for(let k=r+1;k<=N;k++)s-=M[r][k]*g[k];g[r]=s/M[r][r];}return g;});
    /* the strengths are linear in the free stream, so any angle of attack is a sum of the two solutions */
    const at=alpha=>{const ca=cos(alpha),sa=sin(alpha),g=G[0].map((v,i)=>v*ca+G[1][i]*sa);
      const vel=(x,y,k=-1)=>{let u=ca,v=sa;for(let j=0;j<N;j++){const w=unit(P[j],x,y,j===k);u+=w[0]*g[j]+w[2]*g[j+1];v+=w[1]*g[j]+w[3]*g[j+1];}return [u,v];};
      const mid=P.map((q,i)=>{const [u,v]=vel(q.x,q.y,i),w=u*q.c+v*q.n;return {x:q.x,y:q.y,s:q.s,c:q.c,n:q.n,cp:1-w*w,up:i>=N/2,leak:-u*q.n+v*q.c};});
      let cn=0,ca2=0,cm=0;mid.forEach(q=>{const fx=q.cp*q.s*q.n,fy=-q.cp*q.s*q.c;ca2+=fx;cn+=fy;cm-=(q.x-0.25)*fy-q.y*fx;});
      let circ=0;P.forEach((q,j)=>{circ+=(g[j]+g[j+1])/2*q.s;});
      return {g,vel,mid,circ,cl:2*circ,clp:cn*ca-ca2*sa,cd:ca2*ca+cn*sa,cm};};
    return {N,P,at};}
  /* Joukowski airfoil z = ζ + 1/ζ of a circle through ζ = 1 with its center at (-e, h), with the fraction k of the Kutta circulation.
     circle: the lifting cylinder in coordinates X at its center with the stream along the real axis; place(X): the point of the airfoil,
     turned so that the stream is level, in chords from the quarter chord. */
  function joukowski(e,h,alpha,k,cylinder){
    const a=hypot(1+e,h),beta=asin(h/a),map=(x,y)=>{const q=x*x+y*y;return [x+x/q,y-y/q];},circ=4*PI*a*sin(alpha+beta)*k,C=cylinder(1,a,circ);
    let lo=9,hi=-9;for(let i=0;i<=1440;i++){const t=2*PI*i/1440,x=map(-e+a*cos(t),h+a*sin(t))[0];lo=min(lo,x);hi=max(hi,x);}const c=hi-lo;
    const zeta=(x,y)=>[-e+x*cos(alpha)-y*sin(alpha),h+x*sin(alpha)+y*cos(alpha)],foil=(x,y)=>{const [u,v]=map(...zeta(x,y));return [(u-lo)/c,v/c];};
    const place=(x,y)=>{const [u,v]=foil(x,y),d=u-0.25;return [d*cos(alpha)+v*sin(alpha),v*cos(alpha)-d*sin(alpha)];};
    const te=-(alpha+beta),edge=abs(k-1)<1e-9||abs(sin(alpha+beta))<1e-12?cos(alpha+beta)/a:Infinity;      // angle of the trailing edge on the circle, and the speed there
    const speed=t=>{const [x,y]=zeta(a*cos(t),a*sin(t)),q=x*x+y*y,w=hypot(1-(x*x-y*y)/(q*q),2*x*y/(q*q));return w<1e-6?edge:abs(C.vt(t))/w;};
    return {a,beta,c,circ:circ/c,cl:2*circ/c,C,foil,place,te,edge,speed,stag:[PI+asin(min(1,C.g)),-asin(min(1,C.g))]};}
  return {naca,thin,panels,joukowski};
})();

/* ---------- numerical methods for the sections on data: least squares, eigenvalues, the SVD, dynamic mode decomposition ----------
   Matrices are lists of rows, snapshots are lists of long arrays. Parts of it come from Slide Writer (js/learn.js) by the same author.
     NU.random(seed), NU.normal(seed)   numbers that are the same each time: uniform in 0..1, normal with mean 0 and variance 1
     NU.mul, NU.t, NU.mv, NU.dot        products and the transpose
     NU.qr(A)                { Q, R } by Gram-Schmidt done twice; NU.lsq(A, b, lam) = the least-squares solution { x, r, ss, C }, C = (A^T A + lam I)^-1
     NU.chol(A), NU.cholSolve(L, b)     for symmetric positive definite matrices
     NU.symmetric(A)         eigenvalues l, largest first, and vectors in the columns of V
     NU.svd(A)               { U, s, V } of a small matrix, U and V as lists of columns, by one-sided Jacobi rotations
     NU.snapshots(X), NU.dmd(X, G, r, dt), NU.eig(A)      see below
     NU.pivots(rows, p)      the p rows that a QR factorization with column pivoting of the transpose picks first
     NU.bands(g, nx, ny, put, level)    the outline of g > level as SVG path data, put(i, j) = a grid point in units of the figure
     NU.field(g, nx, ny, put, lim)      colored bands of a field, red above zero and blue below, as SVG text */
const NU = (() => {
  const { abs, sqrt, hypot, max, min, exp, log, cos, PI } = Math;
  const random = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const normal = seed => { const r = random(seed); return () => sqrt(-2 * log(1 - r())) * cos(2 * PI * r()); };

  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const mix = (X, w) => { const o = new Float64Array(X[0].length); w.forEach((k, j) => { if (k) { const x = X[j]; for (let i = 0; i < o.length; i++) o[i] += k * x[i]; } }); return o; };

  /* ---------- matrices ---------- */
  const t = A => A[0].map((_, j) => A.map(r => r[j])), mv = (A, x) => A.map(r => r.reduce((s, v, j) => s + v * x[j], 0)), mul = (A, B) => { const C = t(B); return A.map(r => C.map(c => r.reduce((s, v, j) => s + v * c[j], 0))); };
  function qr(A) {
    const n = A[0].length, Q = [], R = Array.from({ length: n }, () => new Array(n).fill(0));
    t(A).forEach((v, j) => { v = v.slice(); for (let k = 0; k < 2; k++) for (let i = 0; i < j; i++) { const s = dot(Q[i], v); R[i][j] += s; v = v.map((x, q) => x - s * Q[i][q]); } const l = sqrt(dot(v, v)); R[j][j] = l; Q.push(v.map(x => (l ? x / l : 0))); });
    return { Q, R };                   // Q as a list of columns
  }
  const up = (R, b) => { const n = b.length, x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j]; x[i] = s / R[i][i]; } return x; };
  function lsq(A, b, lam = 0) {        // with lam > 0: ridge regression, as least squares with extra rows
    const n = A[0].length, I = i => Array.from({ length: n }, (_, j) => +(i === j)), M = lam ? [...A, ...A[0].map((_, i) => I(i).map(v => v * sqrt(lam)))] : A, d = lam ? [...b, ...A[0].map(() => 0)] : b, { Q, R } = qr(M), x = up(R, Q.map(q => dot(q, d)));
    const r = b.map((v, i) => v - dot(A[i], x)), W = A[0].map((_, i) => up(R, I(i))), C = W.map((_, i) => W.map((__, j) => W.reduce((s, w) => s + w[i] * w[j], 0)));      // columns of R^-1
    return { x, r, ss: dot(r, r), C };
  }
  function chol(A) { const n = A.length, L = A.map(() => new Float64Array(n)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) throw new Error('not positive definite'); L[i][i] = sqrt(s); } else L[i][j] = s / L[j][j]; } return L; }
  const low = (L, b) => { const y = new Float64Array(b.length); for (let i = 0; i < b.length; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; };
  const cholSolve = (L, b) => { const n = b.length, x = low(L, b); for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; };
  function svd(A) {                    // turns pairs of columns until all are at right angles
    const flip = A.length < A[0].length, U = flip ? A.map(r => Float64Array.from(r)) : t(A).map(r => Float64Array.from(r)), n = U.length, V = U.map((_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
    for (let turn = 0; turn < 40; turn++) {
      let off = 0; for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        const a = dot(U[p], U[p]), b = dot(U[q], U[q]), c = dot(U[p], U[q]); if (abs(c) <= 1e-15 * sqrt(a * b) || !c) continue; off = max(off, abs(c) / sqrt(a * b));
        const z = (b - a) / (2 * c), h = (z < 0 ? -1 : 1) / (abs(z) + sqrt(1 + z * z)), k = 1 / sqrt(1 + h * h), s = h * k; for (const M of [U, V]) { const x = M[p], y = M[q]; for (let i = 0; i < x.length; i++) { const u = x[i], w = y[i]; x[i] = k * u - s * w; y[i] = s * u + k * w; } }
      }
      if (off < 1e-14) break;
    }
    const s = U.map(u => sqrt(dot(u, u))), o = s.map((_, i) => i).sort((i, j) => s[j] - s[i]), L = o.map(i => U[i].map(x => (s[i] ? x / s[i] : 0))), R = o.map(i => V[i]); return { U: flip ? R : L, s: o.map(i => s[i]), V: flip ? L : R };
  }
  function pivots(rows, p) {           // takes the longest row, removes its direction from all others, and so on
    const M = rows.map(r => Float64Array.from(r)), out = []; for (let k = 0; k < p; k++) { let b = -1, big = -1; M.forEach((r, i) => { const l = dot(r, r); if (l > big && !out.includes(i)) { big = l; b = i; } }); out.push(b); if (big < 1e-20) continue; const q = M[b].map(x => x / sqrt(big)); M.forEach(r => { const s = dot(r, q); for (let j = 0; j < r.length; j++) r[j] -= s * q[j]; }); } return out;
  }

  /* ---------- eigenvalues ---------- */
  // Eigenvalues (largest first) and vectors of a symmetric matrix, by Jacobi rotations. A = rows; vectors in the columns of V.
  function symmetric(A) {
    const n = A.length, a = A.map(r => Float64Array.from(r)), V = a.map((_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
    for (let turn = 0; turn < 30; turn++) {
      let off = 0, all = 0; for (let i = 0; i < n; i++) { all += a[i][i] ** 2; for (let j = 0; j < i; j++) off += a[i][j] ** 2; } if (off <= 1e-30 * all) break;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        const h = a[p][q]; if (abs(h) < 1e-300) continue; const z = (a[q][q] - a[p][p]) / (2 * h), t = (z < 0 ? -1 : 1) / (abs(z) + sqrt(z * z + 1)), c = 1 / sqrt(t * t + 1), s = t * c, ap = a[p], aq = a[q];
        for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = ap[k], y = aq[k]; ap[k] = c * x - s * y; aq[k] = s * x + c * y; const v = V[k], u = v[p], w = v[q]; v[p] = c * u - s * w; v[q] = s * u + c * w; }
      }
    }
    const o = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]); return { l: o.map(i => max(0, a[i][i])), V: V.map(r => o.map(i => r[i])) };
  }
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], over = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, less = (a, b) => [a[0] - b[0], a[1] - b[1]];      // complex numbers [re, im]
  function csolve(A, b) {              // a complex linear system, with row exchanges
    const n = b.length, m = A.map((r, i) => [...r.map(z => z.slice()), b[i].slice()]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (hypot(...m[r][i]) > hypot(...m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]]; if (hypot(...m[i][i]) < 1e-300) m[i][i] = [1e-300, 0];
      for (let r = i + 1; r < n; r++) { const q = over(m[r][i], m[i][i]); if (q[0] || q[1]) for (let c = i; c <= n; c++) m[r][c] = less(m[r][c], cmul(q, m[i][c])); }
    }
    const x = []; for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let c = i + 1; c < n; c++) s = less(s, cmul(m[i][c], x[c])); x[i] = over(s, m[i][i]); } return x;
  }
  // Eigenvalues of a real square matrix by the QR algorithm with shifts, in complex numbers; the vectors by inverse iteration.
  function eig(A) {
    const n = A.length, size = max(1e-300, ...A.map(r => hypot(...r))); let H = A.map(r => r.map(x => [x, 0])), k = n; const out = [];
    for (let turn = 0; k > 0; turn++) {
      if (k === 1 || H[k - 1].slice(0, k - 1).reduce((s, z) => s + hypot(...z), 0) < 1e-13 * size) { out.push(H[--k][k]); H = H.slice(0, k).map(r => r.slice(0, k)); turn = 0; continue; }
      if (turn > 500) throw new Error('eig did not converge');
      const [a, b, c, d] = [H[k - 2][k - 2], H[k - 2][k - 1], H[k - 1][k - 2], H[k - 1][k - 1]], half = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], e = less(cmul(half, half), less(cmul(a, d), cmul(b, c))), R = sqrt(hypot(...e)), th = Math.atan2(e[1], e[0]) / 2, root = [R * cos(th), R * Math.sin(th)], one = [half[0] + root[0], half[1] + root[1]], two = less(half, root);
      const mu = turn % 11 === 10 ? [d[0] + 0.4 * size * cos(turn), d[1] + 0.4 * size * cos(3 * turn)] : hypot(...less(one, d)) < hypot(...less(two, d)) ? one : two, Q = [], S = H.map((r, i) => r.map((z, j) => (i === j ? less(z, mu) : z)));      // Q = columns, by Gram-Schmidt done twice
      const Rm = H.map(() => H.map(() => [0, 0]));
      for (let j = 0; j < k; j++) { let v = S.map(r => r[j]); for (let again = 0; again < 2; again++) for (let i = 0; i < j; i++) { let s = [0, 0]; for (let r = 0; r < k; r++) { const z = cmul([Q[i][r][0], -Q[i][r][1]], v[r]); s[0] += z[0]; s[1] += z[1]; } Rm[i][j] = [Rm[i][j][0] + s[0], Rm[i][j][1] + s[1]]; v = v.map((z, r) => less(z, cmul(s, Q[i][r]))); } let l = hypot(...v.flat()); if (l < 1e-15 * size) { l = 0; v = v.map((_, r) => [+(r === j), 0]); for (let i = 0; i < j; i++) { let s = [0, 0]; for (let r = 0; r < k; r++) { const z = cmul([Q[i][r][0], -Q[i][r][1]], v[r]); s[0] += z[0]; s[1] += z[1]; } v = v.map((z, r) => less(z, cmul(s, Q[i][r]))); } const w = hypot(...v.flat()) || 1; v = v.map(z => [z[0] / w, z[1] / w]); } else v = v.map(z => [z[0] / l, z[1] / l]); Rm[j][j] = [l, 0]; Q.push(v); }
      H = Rm.map((r, i) => H.map((_, j) => { const s = i === j ? mu.slice() : [0, 0]; for (let q = i; q < k; q++) { const z = cmul(r[q], Q[j][q]); s[0] += z[0]; s[1] += z[1]; } return s; }));
    }
    const start = random(5), first = A.map(() => [start() - 0.5, start() - 0.5]);
    return out.map((l, i) => { const near = [l[0] + 1e-9 * size * (1 + i), l[1] + 0.7e-9 * size * (1 + i)], M = A.map((r, a) => r.map((x, b) => (a === b ? less([x, 0], near) : [x, 0]))); let v = first; for (let j = 0; j < 3; j++) { v = csolve(M, v); const s = hypot(...v.flat()); v = v.map(z => [z[0] / s, z[1] / s]); } return { l, v }; });
  }

  /* ---------- snapshots ---------- */
  // Snapshots x_0 ... x_(m-1), arrays of n numbers a time dt apart. SVD of all of them, through the m x m matrix X^T X.
  function snapshots(X) {
    const m = X.length, G = X.map(() => new Float64Array(m)); for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) G[i][j] = G[j][i] = dot(X[i], X[j]);
    const { l, V } = symmetric(G), s = l.map(sqrt), modes = []; return { G, s, V, U: j => modes[j] || (modes[j] = mix(X, V.map(r => r[j] / s[j]))) };
  }
  /* Dynamic mode decomposition: the r x r matrix A = U^T X2 V S^-1 that takes one snapshot to the next in the first r left
     singular vectors U of X1 = [x_0 ... x_(m-2)], with X2 = [x_1 ... x_(m-1)]. Eigenvalues l and modes U w. The amplitudes b
     fit all the snapshots by least squares: sum over k of |U^T x_k - W L^k b|^2 is smallest. tls = true: total least squares, which
     treats errors in X1 and X2 alike (Hemati et al. 2017). */
  function dmd(X, G, r, dt, tls) {
    const m = X.length - 1, G1 = G.slice(0, m).map(q => Array.from(q.slice(0, m))); let pick = null;
    if (tls) { r = min(r, m - 1); const E = symmetric(G1.map((q, i) => q.map((x, j) => x + G[i + 1][j + 1]))).V.map(q => q.slice(0, r)); pick = mul(E, t(E)); }      // onto the r right singular vectors of X1 and X2 together
    const { l, V } = symmetric(tls ? mul(mul(pick, G1), pick) : G1), s = l.map(sqrt); r = min(r, s.filter(x => x > 1e-7 * s[0]).length);
    const R = [...Array(r).keys()], C = R.map(j => { const c = V.map(q => q[j] / s[j]); return tls ? mv(pick, c) : c; });      // U = X1 C
    const A = R.map(i => R.map(j => { let z = 0; for (let p = 0; p < m; p++) { let y = 0; for (let q = 0; q < m; q++) y += G[p][q + 1] * C[j][q]; z += C[i][p] * y; } return z; })), e = eig(A);
    const c = X.map((_, k) => R.map(i => { let z = 0; for (let p = 0; p < m; p++) z += C[i][p] * G[p][k]; return z; }));      // U^T x_k
    const M = R.map(() => R.map(() => [0, 0])), h = R.map(() => [0, 0]), pw = e.map(() => [1, 0]), in_ = e.map(p => e.map(q => p.v.reduce((a, z, i) => { const y = cmul([z[0], -z[1]], q.v[i]); return [a[0] + y[0], a[1] + y[1]]; }, [0, 0])));
    c.forEach(x => { R.forEach(p => { let y = [0, 0]; e[p].v.forEach((z, i) => { y[0] += z[0] * x[i]; y[1] -= z[1] * x[i]; }); const d = [pw[p][0], -pw[p][1]]; y = cmul(d, y); h[p][0] += y[0]; h[p][1] += y[1]; R.forEach(q => { const z = cmul(cmul(d, pw[q]), in_[p][q]); M[p][q][0] += z[0]; M[p][q][1] += z[1]; }); }); e.forEach((q, i) => { pw[i] = cmul(pw[i], q.l); }); });
    const b = csolve(M, h), basis = R.map(j => null), U = j => basis[j] || (basis[j] = mix(X.slice(0, m), C[j]));
    const list = e.map((q, i) => ({ l: q.l, v: q.v, b: b[i], a: hypot(...b[i]), grow: log(max(1e-300, hypot(...q.l))) / dt, f: Math.atan2(q.l[1], q.l[0]) / (2 * PI * dt) })).sort((p, q) => +q.a.toPrecision(6) - +p.a.toPrecision(6) || q.f - p.f);
    return { r, A, list, U, s, at: t => R.map(i => list.reduce((z, q) => { const g = exp(q.grow * t), th = 2 * PI * q.f * t, y = cmul(cmul(q.b, q.v[i]), [g * cos(th), g * Math.sin(th)]); return z + y[0]; }, 0)), mode: (q, part) => mix(R.map(U), q.v.map(z => z[part])) };      // at(t) = the coefficients of the real field in U
  }

  /* ---------- fields ---------- */
  function rings(g, nx, ny, level) {   // closed lines around the places where g > level, in grid units; marching squares with a rim of low values
    const W = nx + 1, val = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1e30 : g[j * nx + i]), next = new Map(), id = (a, b, h) => 2 * ((b + 1) * (W + 1) + a + 1) + h;
    const where = e => { const h = e % 2, q = (e - h) / 2, i = q % (W + 1) - 1, j = Math.floor(q / (W + 1)) - 1, a = val(i, j), b = h ? val(i, j + 1) : val(i + 1, j), s = a < -1e29 ? 1 : b < -1e29 ? 0 : (level - a) / (b - a); return h ? [i, j + s] : [i + s, j]; };
    for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
      const v = [val(i, j), val(i + 1, j), val(i + 1, j + 1), val(i, j + 1)], on = v.map(x => x > level), n = on[0] + on[1] + on[2] + on[3]; if (n === 0 || n === 4) continue;
      const e = [id(i, j, 0), id(i + 1, j, 1), id(i, j + 1, 0), id(i, j, 1)], out = [], into = []; for (let q = 0; q < 4; q++) { const a = on[q], b = on[(q + 1) % 4]; if (a && !b) out.push(q); else if (!a && b) into.push(q); }
      if (out.length === 1) next.set(e[out[0]], e[into[0]]); else { const mid = (v[0] + v[1] + v[2] + v[3]) / 4 > level; out.forEach(q => next.set(e[q], e[(q + (mid ? 1 : 3)) % 4])); }
    }
    const all = []; while (next.size) { const s = next.keys().next().value; let e = s; const l = []; do { l.push(where(e)); const k = next.get(e); next.delete(e); e = k; } while (e !== s && e != null && next.has(e)); all.push(l); } return all;
  }
  const n1 = v => String(+v.toFixed(1)), bands = (g, nx, ny, put, level) => rings(g, nx, ny, level).map(l => 'M' + l.map(q => put(q[0], q[1]).map(n1).join(' ')).join('L') + 'Z').join('');
  const LEVELS = [0.1, 0.3, 0.5, 0.7, 0.9], SHADE = [16, 36, 56, 78, 100], neg = g => g.map(x => -x);
  const field = (g, nx, ny, put, lim) => [['comp', g], ['exp', neg(g)]].map(([c, h]) => LEVELS.map((k, i) => { const d = bands(h, nx, ny, put, k * lim); return d && `<path d="${d}" style="fill:color-mix(in srgb,var(--${c}) ${SHADE[i]}%,var(--paper));stroke:none"/>`; }).join('')).join('');
  // the colors of field and paint from the lowest to the highest, for a key: LEVELS times lim are the borders between them, and no color in the middle
  const tones = (base = 'paper') => [...LEVELS.map((_, i) => ['exp', SHADE[i]]).reverse(), null, ...LEVELS.map((_, i) => ['comp', SHADE[i]])].map(q => (q ? `color-mix(in srgb,var(--${q[0]}) ${q[1]}%,var(--${base}))` : `var(--${base})`));
  // the same for a playground: joins the outlines of a level to one line, the ways between them are walked twice and leave no trace
  function paint(f, g, nx, ny, put, lim) {
    for (const [c, h] of [['comp', g], ['exp', neg(g)]]) LEVELS.forEach((k, i) => { const line = []; let first = null; rings(h, nx, ny, k * lim).forEach(l => { const p = [...l, l[0]].map(q => put(q[0], q[1])); line.push(...p); if (first) line.push(first); else first = p[0]; }); if (line.length > 3) f.line(line, { c: `color-mix(in srgb,var(--${c}) ${SHADE[i]}%,var(--bg))`, w: 0.1, area: true }); });
  }

  return { random, normal, t, mv, mul, dot, mix, qr, lsq, chol, low, cholSolve, symmetric, svd, snapshots, eig, csolve, dmd, pivots, rings, bands, field, paint, tones };
})();

/* A small autoencoder: inputs, one hidden layer with tanh, the code, one hidden layer with tanh, outputs. Used by the section on autoencoders.
     NET.make(d, h, c, seed)        random weights for d inputs, h hidden units and c codes: { d, h, c, p }, p = all weights in one list
     NET.encode(m, x), NET.decode(m, z), NET.run(m, x)      lists of numbers
     NET.train(m, X, n, decay)      n steps of the Levenberg-Marquardt method on the sum of squares over the points X; returns the losses
                                    (mean squared error per point), and changes m.p
     NET.loss(m, X) */
const NET = (() => {
  const { tanh, sqrt, max } = Math;
  // order of the weights: W1 (h x d), b1, W2 (c x h), b2, W3 (h x c), b3, W4 (d x h), b4
  const make = (d, h, c, seed = 1) => { const g = NU.normal(seed), p = [], put = (r, s, k) => { for (let i = 0; i < r * s; i++) p.push(k * g()); }; put(h, d, 1); put(h, 1, 0.5); put(c, h, 1 / sqrt(h)); put(c, 1, 0); put(h, c, 1); put(h, 1, 0.5); put(d, h, 1 / sqrt(h)); put(d, 1, 0); return { d, h, c, p }; };
  const spots = ({ d, h, c }) => { const n = [h * d, h, c * h, c, h * c, h, d * h, d], o = [0]; n.forEach(v => o.push(o[o.length - 1] + v)); return o; };
  const layer = (p, at, bt, r, s, x) => Array.from({ length: r }, (_, i) => { let q = p[bt + i]; for (let j = 0; j < s; j++) q += p[at + i * s + j] * x[j]; return q; });
  const encode = (m, x) => { const o = spots(m); return layer(m.p, o[2], o[3], m.c, m.h, layer(m.p, o[0], o[1], m.h, m.d, x).map(tanh)); }, decode = (m, z) => { const o = spots(m); return layer(m.p, o[6], o[7], m.d, m.h, layer(m.p, o[4], o[5], m.h, m.c, z).map(tanh)); }, run = (m, x) => decode(m, encode(m, x)), loss = (m, X) => X.reduce((s, x) => s + run(m, x).reduce((q, v, i) => q + (v - x[i]) ** 2, 0), 0) / X.length;
  function system(m, X, decay) {       // J^T J, J^T r with the rows of J by the chain rule from the output back
    const { d, h, c, p } = m, o = spots(m), n = p.length, G = Array.from({ length: n }, () => new Float64Array(n)), g = new Float64Array(n);
    for (const x of X) {
      const a = layer(p, o[0], o[1], h, d, x).map(tanh), z = layer(p, o[2], o[3], c, h, a), b = layer(p, o[4], o[5], h, c, z).map(tanh), y = layer(p, o[6], o[7], d, h, b);
      for (let k = 0; k < d; k++) {
        const J = new Float64Array(n), e = x[k] - y[k]; for (let i = 0; i < h; i++) J[o[6] + k * h + i] = b[i]; J[o[7] + k] = 1; const dz = new Float64Array(c), da = new Float64Array(h);
        for (let i = 0; i < h; i++) { const s = p[o[6] + k * h + i] * (1 - b[i] * b[i]); J[o[5] + i] = s; for (let j = 0; j < c; j++) { J[o[4] + i * c + j] = s * z[j]; dz[j] += s * p[o[4] + i * c + j]; } }
        for (let j = 0; j < c; j++) { J[o[3] + j] = dz[j]; for (let i = 0; i < h; i++) { J[o[2] + j * h + i] = dz[j] * a[i]; da[i] += dz[j] * p[o[2] + j * h + i]; } }
        for (let i = 0; i < h; i++) { const s = da[i] * (1 - a[i] * a[i]); J[o[1] + i] = s; for (let j = 0; j < d; j++) J[o[0] + i * d + j] = s * x[j]; }
        for (let i = 0; i < n; i++) { if (!J[i]) continue; g[i] += J[i] * e; const r = G[i]; for (let j = 0; j <= i; j++) r[j] += J[i] * J[j]; }
      }
    }
    for (let i = 0; i < n; i++) { g[i] -= decay * p[i]; G[i][i] += decay; for (let j = 0; j < i; j++) G[j][i] = G[i][j]; } return { G, g };
  }
  function train(m, X, n, decay = 1e-4) {
    const cost = () => loss(m, X) * X.length + decay * m.p.reduce((s, v) => s + v * v, 0), L = [loss(m, X)]; let mu = 1, e = cost();
    for (let k = 0; k < n; k++) { const { G, g } = system(m, X, decay); let ok = false; for (let t = 0; t < 12 && !ok; t++) { const A = G.map((r, i) => { const q = Float64Array.from(r); q[i] += mu; return q; }), s = NU.cholSolve(NU.chol(A), g), old = m.p; m.p = old.map((v, i) => v + s[i]); const f = cost(); if (f < e) { e = f; ok = true; mu = max(1e-9, mu / 3); } else { m.p = old; mu *= 4; } } L.push(loss(m, X)); if (!ok) break; } return L;
  }
  return { make, encode, decode, run, train, loss, spots };
})();

/* An autoencoder with two codes for the flow behind a cylinder at Reynolds number 100 while vortex shedding begins, from our own lattice
   Boltzmann computation. Snapshots every dt = 0.5 D/U from t0 = 50; the even ones were used for training, the odd ones for the test.
     A          the first r = 12 POD coefficients of each snapshot (mean and modes from the even snapshots), rest = squared norm outside of them
     W1 ... b4  the network: z = W2 tanh(W1 a / sc + b1) + b2, a = sc (W4 tanh(W3 z + b3) + b4)
     modes, mean    the cross-flow velocity v/U of the modes (times 10000) and of the mean flow (times 1000) on nx x ny points, D/4 apart, x = -1..9
     runs       error on training and test snapshots of five trainings with 1, 2 and 3 codes; early: two trainings with t < tE only, and the
                error at all later times. The notebook autoencoders.ipynb trains such networks again.
   The value is strict JSON, so that the notebook can read it. */
const CODE = {"t0":50,"dt":0.5,"r":12,"sc":8.801345,"W1":[[0.3742,-0.2898,0.1809,0.0472,0.1122,0.216,0.271,0.0014,0.1477,0.0124,0.1134,-0.0766],[-0.0613,-0.2646,0.0447,-0.0096,0.0805,0.0446,0.1948,-0.3286,0.0992,0.0455,-0.0495,0.0835],[0.1505,-0.0988,0.0217,-0.0991,-0.1735,-0.0446,0.3525,0.124,-0.1885,-0.0073,0.0732,-0.071],[-0.4587,-0.0061,-0.0914,-0.1472,0.1982,-0.2024,0.3204,-0.1029,-0.0871,0.0612,-0.1533,-0.1339],[-0.5094,-0.5441,0.1348,-0.1238,-0.2347,0.0319,-0.0855,-0.059,-0.1725,-0.1794,-0.1048,-0.3822],[-0.2889,-0.4751,0.1579,-0.3173,-0.1992,0.4906,-0.1001,-0.1074,-0.1289,-0.6528,0.1055,0.0911],[0.0743,-0.2794,-0.065,0.0225,-0.014,-0.0387,-0.075,-0.1674,-0.0249,0.2022,0.1487,0.0926],[-0.1119,-0.3867,-0.1944,-0.0071,0.2975,0.1821,0.1995,-0.1027,0.0796,0.0667,-0.119,0.2434],[-0.2772,-0.031,0.0226,0.0353,0.0286,0.0026,0.117,-0.2123,-0.0795,0.0775,-0.1491,-0.1141],[-0.0955,-0.4049,0.3847,0.0006,-0.0443,0.1037,0.0343,-0.1373,0.136,-0.0589,0.1179,-0.1522],[-0.3417,-0.0025,-0.0229,0.0008,0.0639,-0.1653,0.0963,-0.1317,0.041,-0.0117,-0.0802,-0.1555],[-0.3037,-0.3069,0.1262,0.1523,0.0149,0.01,0.4102,-0.2156,0.0347,-0.0535,-0.0511,-0.0297],[-0.4187,0.5143,-0.086,0.0805,-0.1979,0.3959,-0.3775,-0.3029,0.0473,0.1355,0.0015,0.1502],[-0.0371,0.503,0.3066,-0.0022,-0.0921,0.1999,-0.1882,0.1843,0.1251,0.272,-0.13,-0.1162],[0.0714,-0.2051,-0.1784,0.249,-0.1634,0.1152,-0.2179,0.021,-0.5673,0.2521,-0.2564,0.2746],[-0.1034,-0.57,0.029,0.0256,-0.2779,0.0933,0.0475,-0.4975,-0.0146,0.0378,0.0385,-0.2048]],"b1":[-0.3564,-0.1639,0.3388,-0.0721,0.0638,-0.1544,-0.2212,0.3677,-0.1826,-0.8832,-0.093,-0.1467,-0.1136,-0.3341,0.7281,0.5743],"W2":[[0.302,0.319,-0.0748,-0.1356,0.4066,-0.1825,0.2855,0.4836,0.1314,0.5484,-0.0863,0.3612,-0.1839,-0.3688,0.3124,0.1162],[-0.369,0.0657,-0.0424,0.439,0.3341,0.2364,-0.014,-0.1708,0.263,-0.2772,0.3481,0.3017,0.6239,0.1064,-0.3957,0.3863]],"b2":[0.0808,0.0948],"W3":[[0.5323,0.7863],[-0.313,-0.3308],[-0.8836,0.3716],[-0.9215,-0.2232],[0.5586,-0.4745],[-0.2933,-0.8976],[0.0357,-0.8966],[-0.0482,0.865],[0.9643,-0.5613],[-0.4181,0.4066],[0.8714,0.1056],[0.7721,0.937],[0.573,-1.4616],[0.8166,0.1592],[0.8177,-0.6064],[-0.8878,-1.0062]],"b3":[0.529,0.1123,1.3041,-1.6144,-0.7714,-1.2543,0.3799,0.1531,2.0434,-0.7877,-0.3341,-1.8255,-2.5248,0.1475,-1.9479,1.1003],"W4":[[0.0159,0.2999,0.7624,0.3428,0.9915,0.3905,0.4829,-0.6342,-0.5108,0.0251,0.0093,-0.0084,-0.1833,0.4217,-0.3139,0.2121],[-0.5949,0.3518,-0.2559,-0.2987,-0.8125,-0.616,-0.273,-0.5672,-0.0215,0.9412,-0.1765,0.4768,-0.3097,-0.5215,0.0649,0.1836],[0.1386,-1.3333,-0.8149,1.3059,-0.0219,0.9855,-0.4379,-0.9394,-0.9074,0.9567,0.5615,0.8691,1.0298,-0.843,-0.0197,-0.1664],[-0.191,-0.8621,-0.4749,0.0914,-0.3081,0.091,0.84,0.5365,0.2954,0.4315,0.926,-0.1578,0.0696,-0.8806,-0.8809,0.1014],[-0.4007,-0.3489,0.0969,-0.6562,-1.087,0.6602,0.4154,0.3934,-0.553,-0.509,0.2391,-0.0735,-0.1182,0.0369,0.7132,-0.2086],[-0.0817,-0.0265,-0.0291,0.0754,-1.0048,0.0815,0.1732,-0.534,0.4599,1.1201,0.3408,0.0231,-0.1291,0.5091,0.6464,0.119],[-1.0821,0.3772,-1.408,-1.8913,-0.8789,-0.9199,-0.2159,-0.0354,0.31,0.0403,-0.2032,1.1192,-0.4554,-0.5683,0.7583,0.2752],[-0.4877,-0.0958,-0.9054,-0.1051,-0.9219,1.071,-0.0562,1.7215,1.4938,-0.104,0.1052,-0.6277,0.1502,-0.0887,1.7765,0.3205],[2.0104,-0.6886,-0.6078,1.101,-2.1279,0.9088,1.9915,0.233,-2.5167,-1.9761,-2.521,1.8284,1.4494,1.4474,0.9963,0.1363],[-0.6993,0.4099,0.0729,0.2713,0.2022,-0.6834,-0.4595,0.2515,0.0101,-0.3596,0.0886,0.2115,0.3144,0.4081,-0.2031,0.2739],[-0.8856,-0.6064,-0.9248,-0.1385,-1.6319,-0.2845,-0.8041,-0.4274,-1.5861,-1.9281,-0.9753,-0.4708,-0.0953,0.9852,0.9426,-0.1215],[2.0242,1.3918,1.0488,1.0579,0.4479,-2.1586,-0.7041,-2.377,0.2592,-1.1836,0.3792,-0.3516,2.0726,-1.9302,-1.4193,-1.4365]],"b4":[0.2911,0.0099,5.5372,-0.4156,0.1305,0.3253,-0.4758,0.5243,3.6008,-0.0234,0.4971,-1.1229],"A":[[0.027,1.077,-11.67,-0.032,0.032,-0.013,0.765,-0.02,1.614,-0.038,-0.016,0.232],[-0.444,1.176,-11.672,-0.03,0.014,-0.048,0.754,0.304,1.603,-0.024,-0.042,0.155],[-0.952,1.098,-11.669,-0.042,-0.004,-0.078,0.619,0.626,1.585,-0.005,-0.063,0.028],[-1.422,0.831,-11.663,-0.065,-0.011,-0.098,0.365,0.894,1.561,0.016,-0.067,-0.132],[-1.773,0.39,-11.655,-0.089,0.003,-0.103,0.015,1.058,1.534,0.036,-0.047,-0.297],[-1.933,-0.178,-11.647,-0.098,0.034,-0.09,-0.388,1.077,1.51,0.054,-0.012,-0.435],[-1.85,-0.802,-11.64,-0.079,0.07,-0.061,-0.788,0.929,1.496,0.066,0.019,-0.52],[-1.502,-1.391,-11.636,-0.036,0.09,-0.017,-1.122,0.614,1.492,0.066,0.023,-0.536],[-0.908,-1.846,-11.632,0.015,0.077,0.037,-1.327,0.157,1.495,0.053,-0.01,-0.481],[-0.127,-2.076,-11.626,0.045,0.03,0.096,-1.353,-0.389,1.493,0.029,-0.07,-0.365],[0.744,-2.013,-11.613,0.031,-0.029,0.151,-1.169,-0.949,1.474,-0.001,-0.122,-0.2],[1.576,-1.627,-11.592,-0.029,-0.068,0.191,-0.777,-1.436,1.432,-0.03,-0.128,-0.003],[2.233,-0.936,-11.561,-0.108,-0.057,0.208,-0.213,-1.759,1.369,-0.06,-0.068,0.213],[2.587,-0.007,-11.522,-0.162,0.009,0.196,0.455,-1.847,1.3,-0.089,0.042,0.432],[2.54,1.045,-11.478,-0.149,0.099,0.157,1.134,-1.655,1.239,-0.112,0.148,0.633],[2.045,2.069,-11.431,-0.064,0.156,0.092,1.718,-1.18,1.195,-0.117,0.181,0.782],[1.121,2.897,-11.377,0.054,0.133,0.001,2.104,-0.463,1.16,-0.094,0.103,0.826],[-0.143,3.369,-11.31,0.131,0.018,-0.111,2.2,0.414,1.112,-0.05,-0.067,0.709],[-1.589,3.362,-11.223,0.099,-0.139,-0.221,1.951,1.326,1.026,-0.007,-0.241,0.411],[-3.004,2.815,-11.113,-0.054,-0.248,-0.295,1.356,2.123,0.888,0.022,-0.308,-0.025],[-4.155,1.749,-10.984,-0.263,-0.221,-0.31,0.479,2.657,0.712,0.048,-0.197,-0.48],[-4.824,0.272,-10.849,-0.405,-0.037,-0.27,-0.561,2.813,0.539,0.093,0.061,-0.816],[-4.846,-1.431,-10.72,-0.369,0.226,-0.199,-1.611,2.533,0.418,0.15,0.333,-0.945],[-4.137,-3.116,-10.606,-0.128,0.422,-0.113,-2.513,1.824,0.369,0.175,0.447,-0.872],[-2.718,-4.504,-10.499,0.217,0.409,-0.002,-3.109,0.754,0.369,0.127,0.295,-0.669],[-0.73,-5.326,-10.384,0.473,0.144,0.153,-3.264,-0.545,0.36,0.028,-0.081,-0.426],[1.562,-5.374,-10.24,0.453,-0.257,0.325,-2.891,-1.88,0.277,-0.04,-0.476,-0.209],[3.804,-4.556,-10.053,0.107,-0.556,0.443,-2.001,-3.012,0.084,-0.026,-0.614,-0.044],[5.61,-2.921,-9.826,-0.398,-0.531,0.45,-0.722,-3.71,-0.195,0.014,-0.336,0.084],[6.638,-0.657,-9.581,-0.755,-0.139,0.369,0.733,-3.822,-0.472,-0.03,0.243,0.233],[6.645,1.935,-9.341,-0.701,0.417,0.282,2.129,-3.316,-0.653,-0.169,0.786,0.48],[5.528,4.46,-9.113,-0.202,0.79,0.211,3.26,-2.261,-0.717,-0.252,0.944,0.818],[3.344,6.477,-8.881,0.485,0.686,0.074,3.928,-0.796,-0.729,-0.131,0.555,1.084],[0.351,7.564,-8.615,0.917,0.078,-0.212,3.955,0.862,-0.795,0.101,-0.212,1.034],[-2.996,7.43,-8.293,0.725,-0.71,-0.551,3.26,2.416,-0.991,0.159,-0.874,0.56],[-6.11,6.009,-7.913,-0.07,-1.152,-0.694,1.946,3.545,-1.322,-0.055,-0.93,-0.133],[-8.406,3.473,-7.506,-0.989,-0.875,-0.511,0.298,4.004,-1.682,-0.247,-0.279,-0.602],[-9.443,0.183,-7.128,-1.393,0.038,-0.191,-1.345,3.728,-1.904,-0.08,0.661,-0.528],[-8.974,-3.377,-6.818,-0.938,1.038,-0.056,-2.738,2.822,-1.897,0.3,1.265,-0.035],[-6.954,-6.617,-6.569,0.192,1.448,-0.14,-3.71,1.442,-1.742,0.375,1.128,0.496],[-3.577,-8.89,-6.338,1.329,0.89,-0.099,-4.066,-0.211,-1.599,-0.041,0.268,0.743],[0.656,-9.651,-6.081,1.647,-0.373,0.306,-3.642,-1.845,-1.595,-0.428,-0.813,0.558],[4.959,-8.655,-5.765,0.796,-1.49,0.755,-2.474,-3.111,-1.77,-0.18,-1.288,0.043],[8.461,-6.045,-5.394,-0.689,-1.588,0.707,-0.866,-3.719,-2.041,0.452,-0.707,-0.561],[10.471,-2.265,-5.017,-1.732,-0.502,0.201,0.763,-3.57,-2.225,0.549,0.414,-0.964],[10.616,2.091,-4.686,-1.55,1.018,-0.092,2.127,-2.785,-2.194,-0.134,1.193,-0.894],[8.791,6.304,-4.395,-0.185,1.859,0.17,3.107,-1.555,-2.028,-0.64,1.19,-0.41],[5.152,9.515,-4.104,1.473,1.332,0.394,3.525,-0.095,-1.903,-0.126,0.352,0.088],[0.256,10.928,-3.778,2.115,-0.275,-0.148,3.177,1.282,-1.927,0.705,-0.819,0.216],[-4.914,10.134,-3.39,1.089,-1.799,-1.015,2.089,2.271,-2.103,0.456,-1.309,-0.041],[-9.199,7.307,-2.958,-0.834,-2.009,-1.005,0.63,2.686,-2.313,-0.642,-0.679,-0.271],[-11.691,3.045,-2.554,-2.131,-0.631,-0.015,-0.722,2.502,-2.366,-0.871,0.378,-0.014],[-11.97,-1.923,-2.251,-1.818,1.314,0.602,-1.744,1.844,-2.189,0.198,0.995,0.681],[-9.946,-6.747,-2.049,-0.037,2.332,0.023,-2.433,0.851,-1.919,0.909,0.919,1.242],[-5.809,-10.372,-1.905,1.971,1.572,-0.668,-2.66,-0.271,-1.736,0.062,0.119,1.211],[-0.261,-11.829,-1.761,2.507,-0.487,-0.075,-2.249,-1.221,-1.712,-1.042,-0.948,0.64],[5.465,-10.688,-1.558,1.012,-2.21,1.048,-1.268,-1.806,-1.81,-0.462,-1.177,-0.11],[9.962,-7.281,-1.29,-1.237,-2.047,0.864,-0.11,-1.968,-1.893,1.014,-0.358,-0.81],[12.259,-2.389,-1.022,-2.406,-0.066,-0.388,0.818,-1.723,-1.829,0.957,0.434,-1.162],[12.012,3.124,-0.805,-1.571,2.002,-0.674,1.456,-1.119,-1.636,-0.596,0.679,-0.986],[9.199,8.199,-0.623,0.73,2.41,0.444,1.837,-0.293,-1.471,-1.049,0.453,-0.563],[4.19,11.566,-0.439,2.562,0.825,0.86,1.793,0.461,-1.415,0.455,-0.352,-0.202],[-2.001,12.232,-0.207,2.12,-1.485,-0.523,1.222,0.893,-1.457,1.276,-1.003,-0.064],[-7.816,10.025,0.099,-0.174,-2.541,-1.5,0.337,1.04,-1.528,-0.196,-0.633,-0.085],[-11.757,5.633,0.416,-2.216,-1.319,-0.294,-0.401,1.012,-1.502,-1.423,0.074,0.04],[-13.067,0.016,0.646,-2.374,1.121,1.189,-0.805,0.763,-1.333,-0.259,0.352,0.522],[-11.574,-5.8,0.755,-0.458,2.636,0.507,-1.037,0.277,-1.133,1.26,0.412,0.955],[-7.422,-10.488,0.777,2.036,1.95,-1.072,-1.1,-0.257,-1.02,0.455,0.068,0.801],[-1.357,-12.708,0.782,2.749,-0.445,-0.588,-0.863,-0.539,-1.003,-1.311,-0.671,0.336],[5.165,-11.769,0.858,0.98,-2.489,1.154,-0.329,-0.578,-1.034,-0.757,-0.705,-0.062],[10.334,-8.048,1.017,-1.533,-2.144,0.948,0.206,-0.583,-1.022,1.232,-0.09,-0.478],[12.919,-2.551,1.182,-2.646,0.302,-0.856,0.458,-0.523,-0.917,1.076,0.136,-0.674],[12.533,3.63,1.297,-1.371,2.428,-0.981,0.554,-0.233,-0.787,-0.955,0.183,-0.551],[9.203,9.164,1.379,1.335,2.332,0.818,0.599,0.157,-0.715,-1.162,0.163,-0.369],[3.484,12.519,1.476,2.82,0.18,1.075,0.481,0.305,-0.686,0.891,-0.362,-0.144],[-3.315,12.63,1.647,1.527,-2.164,-0.924,0.139,0.149,-0.679,1.298,-0.559,0.006],[-9.283,9.551,1.898,-1.101,-2.482,-1.468,-0.231,0.049,-0.668,-0.772,-0.1,-0.009],[-12.818,4.266,2.125,-2.655,-0.404,0.573,-0.305,0.097,-0.597,-1.422,0.028,0.068],[-13.285,-2.047,2.233,-1.841,2.036,1.559,-0.192,0.013,-0.485,0.524,0.022,0.409],[-10.631,-8.068,2.214,0.781,2.614,-0.294,-0.12,-0.204,-0.414,1.441,0.191,0.493],[-5.282,-12.198,2.135,2.73,0.844,-1.493,-0.069,-0.25,-0.39,-0.43,-0.143,0.196],[1.587,-13.13,2.097,2.003,-1.805,0.231,0.058,0.007,-0.389,-1.563,-0.454,0.069],[8.064,-10.623,2.165,-0.529,-2.718,1.473,0.239,0.189,-0.378,0.285,-0.081,-0.059],[12.29,-5.554,2.28,-2.495,-0.841,-0.163,0.205,0.108,-0.322,1.605,0.019,-0.245],[13.39,0.831,2.359,-2.175,1.824,-1.522,0.006,0.1,-0.253,-0.113,-0.095,-0.231],[11.228,7.171,2.383,0.355,2.629,0.06,-0.116,0.251,-0.226,-1.597,0.127,-0.225],[6.169,11.813,2.407,2.608,0.987,1.536,-0.166,0.236,-0.205,0.04,-0.026,-0.153],[-0.691,13.296,2.5,2.141,-1.612,-0.095,-0.238,-0.142,-0.166,1.615,-0.31,0.026],[-7.459,11.185,2.697,-0.381,-2.702,-1.686,-0.338,-0.453,-0.135,0.014,-0.009,0.034],[-12.131,6.29,2.907,-2.447,-1.118,-0.069,-0.197,-0.381,-0.1,-1.592,0.007,-0.062],[-13.664,-0.104,3.015,-2.278,1.512,1.774,0.139,-0.273,-0.049,-0.119,-0.164,0.094],[-11.85,-6.611,2.976,0.131,2.645,0.344,0.373,-0.314,-0.026,1.58,0.108,0.221],[-7.012,-11.573,2.856,2.478,1.322,-1.619,0.429,-0.232,-0.021,0.191,0.053,0.007],[-0.181,-13.44,2.76,2.298,-1.369,-0.355,0.394,0.193,-0.017,-1.628,-0.244,0.002],[6.774,-11.633,2.774,-0.063,-2.787,1.484,0.367,0.549,-0.003,-0.268,0.03,0.071],[11.75,-6.869,2.856,-2.285,-1.298,0.241,0.16,0.483,0.032,1.6,0.044,-0.017],[13.575,-0.451,2.912,-2.395,1.469,-1.609,-0.206,0.347,0.067,0.324,-0.194,-0.005],[11.979,6.189,2.909,-0.057,2.633,-0.356,-0.453,0.374,0.061,-1.612,0.06,-0.069],[7.267,11.362,2.899,2.424,1.258,1.582,-0.518,0.268,0.067,-0.369,0.087,-0.108],[0.451,13.45,2.954,2.307,-1.359,0.29,-0.489,-0.226,0.115,1.598,-0.16,0.044],[-6.606,11.799,3.121,-0.1,-2.719,-1.667,-0.446,-0.668,0.156,0.356,0.089,0.06],[-11.753,7.103,3.316,-2.314,-1.362,-0.341,-0.183,-0.626,0.177,-1.556,0.039,-0.1],[-13.747,0.685,3.414,-2.387,1.288,1.798,0.272,-0.443,0.197,-0.38,-0.228,-0.046],[-12.285,-6.01,3.364,-0.093,2.601,0.606,0.597,-0.403,0.189,1.569,0.057,0.066],[-7.655,-11.295,3.225,2.357,1.45,-1.614,0.674,-0.252,0.179,0.429,0.112,-0.117],[-0.847,-13.524,3.105,2.357,-1.218,-0.57,0.577,0.259,0.181,-1.599,-0.14,-0.063],[6.281,-11.987,3.096,0.078,-2.782,1.457,0.451,0.705,0.195,-0.459,0.113,0.103],[11.538,-7.332,3.158,-2.201,-1.425,0.374,0.152,0.658,0.219,1.565,0.073,0.085],[13.629,-0.888,3.197,-2.435,1.354,-1.631,-0.298,0.475,0.235,0.46,-0.228,0.115],[12.223,5.872,3.178,-0.161,2.608,-0.49,-0.606,0.447,0.209,-1.603,0.032,0.02],[7.613,11.227,3.15,2.363,1.305,1.589,-0.682,0.29,0.205,-0.489,0.12,-0.07],[0.792,13.504,3.192,2.324,-1.305,0.397,-0.611,-0.265,0.256,1.582,-0.089,0.061],[-6.367,11.982,3.347,-0.048,-2.714,-1.66,-0.502,-0.764,0.301,0.442,0.154,0.073],[-11.659,7.323,3.531,-2.281,-1.399,-0.396,-0.173,-0.732,0.315,-1.542,0.056,-0.116],[-13.779,0.871,3.618,-2.391,1.247,1.819,0.339,-0.523,0.319,-0.432,-0.25,-0.103],[-12.392,-5.898,3.555,-0.111,2.574,0.654,0.702,-0.448,0.296,1.573,0.042,-0.012],[-7.785,-11.268,3.404,2.339,1.44,-1.629,0.785,-0.257,0.277,0.468,0.126,-0.187],[-0.95,-13.565,3.275,2.337,-1.223,-0.598,0.659,0.3,0.279,-1.599,-0.092,-0.097],[6.233,-12.055,3.258,0.065,-2.78,1.465,0.487,0.778,0.291,-0.475,0.166,0.111],[11.541,-7.384,3.311,-2.203,-1.407,0.368,0.139,0.733,0.311,1.569,0.083,0.13],[13.659,-0.898,3.339,-2.417,1.369,-1.66,-0.351,0.534,0.317,0.453,-0.241,0.175],[12.246,5.904,3.308,-0.122,2.592,-0.481,-0.68,0.483,0.281,-1.619,0.03,0.062],[7.602,11.278,3.273,2.379,1.259,1.611,-0.757,0.293,0.275,-0.472,0.127,-0.047],[0.739,13.539,3.31,2.286,-1.351,0.371,-0.666,-0.3,0.327,1.594,-0.055,0.075],[-6.444,11.972,3.462,-0.103,-2.712,-1.676,-0.524,-0.813,0.373,0.41,0.193,0.076],[-11.725,7.26,3.64,-2.306,-1.345,-0.345,-0.156,-0.775,0.383,-1.556,0.056,-0.128],[-13.805,0.76,3.717,-2.355,1.296,1.852,0.383,-0.557,0.379,-0.387,-0.258,-0.126],[-12.352,-6.03,3.644,-0.034,2.565,0.599,0.757,-0.469,0.348,1.595,0.047,-0.052],[-7.673,-11.373,3.486,2.373,1.37,-1.661,0.835,-0.25,0.326,0.414,0.125,-0.224],[-0.784,-13.596,3.355,2.286,-1.3,-0.536,0.693,0.337,0.328,-1.62,-0.069,-0.106],[6.401,-11.992,3.338,-0.018,-2.782,1.49,0.498,0.818,0.34,-0.409,0.198,0.116],[11.655,-7.24,3.387,-2.246,-1.323,0.294,0.12,0.761,0.357,1.591,0.076,0.152],[13.684,-0.702,3.408,-2.372,1.445,-1.692,-0.388,0.558,0.357,0.377,-0.246,0.204],[12.166,6.105,3.371,-0.016,2.58,-0.4,-0.72,0.499,0.316,-1.646,0.041,0.077],[7.422,11.42,3.332,2.428,1.169,1.639,-0.791,0.282,0.31,-0.388,0.124,-0.035],[0.497,13.564,3.371,2.22,-1.442,0.28,-0.688,-0.336,0.364,1.616,-0.037,0.086],[-6.671,11.869,3.524,-0.208,-2.709,-1.699,-0.526,-0.842,0.408,0.32,0.218,0.073],[-11.866,7.058,3.697,-2.354,-1.246,-0.241,-0.133,-0.788,0.416,-1.579,0.042,-0.138],[-13.824,0.505,3.766,-2.297,1.386,1.886,0.419,-0.569,0.408,-0.292,-0.261,-0.133],[-12.239,-6.278,3.684,0.088,2.559,0.491,0.789,-0.475,0.372,1.622,0.06,-0.073],[-7.441,-11.538,3.522,2.427,1.27,-1.697,0.855,-0.233,0.35,0.313,0.117,-0.245],[-0.486,-13.616,3.393,2.215,-1.41,-0.431,0.703,0.374,0.351,-1.645,-0.055,-0.102],[6.671,-11.859,3.379,-0.135,-2.779,1.517,0.494,0.842,0.363,-0.302,0.22,0.122],[11.816,-6.996,3.425,-2.306,-1.204,0.183,0.096,0.766,0.379,1.617,0.059,0.164],[13.699,-0.405,3.442,-2.309,1.547,-1.72,-0.419,0.566,0.375,0.264,-0.248,0.217],[12.029,6.386,3.4,0.121,2.565,-0.283,-0.744,0.504,0.331,-1.672,0.056,0.077],[7.154,11.599,3.361,2.486,1.055,1.663,-0.804,0.264,0.328,-0.27,0.115,-0.028],[0.162,13.577,3.403,2.136,-1.552,0.158,-0.693,-0.373,0.382,1.638,-0.025,0.094],[-6.968,11.713,3.56,-0.336,-2.7,-1.717,-0.52,-0.861,0.425,0.203,0.233,0.066],[-12.038,6.785,3.729,-2.411,-1.123,-0.108,-0.105,-0.786,0.431,-1.599,0.022,-0.148],[-13.833,0.18,3.789,-2.224,1.491,1.913,0.45,-0.57,0.42,-0.173,-0.259,-0.132],[-12.083,-6.58,3.7,0.23,2.55,0.356,0.81,-0.475,0.383,1.643,0.077,-0.087],[-7.147,-11.727,3.535,2.486,1.151,-1.727,0.862,-0.211,0.36,0.187,0.105,-0.256],[-0.124,-13.623,3.409,2.13,-1.534,-0.303,0.701,0.411,0.362,-1.664,-0.044,-0.091],[6.987,-11.688,3.399,-0.268,-2.77,1.537,0.484,0.857,0.375,-0.174,0.235,0.127],[11.994,-6.702,3.445,-2.369,-1.066,0.054,0.069,0.761,0.39,1.636,0.038,0.171],[13.703,-0.058,3.457,-2.233,1.658,-1.737,-0.446,0.566,0.382,0.133,-0.247,0.223],[11.858,6.704,3.413,0.274,2.543,-0.147,-0.761,0.503,0.337,-1.691,0.074,0.071],[6.841,11.792,3.375,2.544,0.927,1.677,-0.808,0.24,0.337,-0.136,0.104,-0.022],[-0.218,13.577,3.423,2.039,-1.669,0.019,-0.691,-0.411,0.393,1.65,-0.015,0.101],[-7.294,11.527,3.583,-0.475,-2.682,-1.725,-0.508,-0.874,0.434,0.071,0.244,0.057],[-12.218,6.475,3.748,-2.467,-0.987,0.039,-0.076,-0.777,0.438,-1.609,-0.002,-0.156],[-13.831,-0.181,3.8,-2.139,1.602,1.929,0.479,-0.566,0.425,-0.04,-0.255,-0.127],[-11.901,-6.906,3.703,0.384,2.535,0.206,0.825,-0.471,0.386,1.654,0.094,-0.098],[-6.819,-11.92,3.536,2.542,1.02,-1.746,0.861,-0.186,0.365,0.049,0.092,-0.262],[0.269,-13.618,3.415,2.035,-1.662,-0.164,0.694,0.448,0.368,-1.673,-0.034,-0.077],[7.321,-11.491,3.41,-0.409,-2.75,1.546,0.469,0.867,0.38,-0.036,0.245,0.132],[12.175,-6.379,3.456,-2.431,-0.917,-0.085,0.04,0.752,0.395,1.644,0.013,0.177],[13.696,0.314,3.464,-2.146,1.77,-1.743,-0.473,0.563,0.385,-0.008,-0.242,0.224],[11.666,7.036,3.417,0.435,2.513,-0.002,-0.773,0.5,0.339,-1.697,0.091,0.062],[6.5,11.985,3.382,2.597,0.79,1.679,-0.807,0.213,0.343,0.008,0.092,-0.018],[-0.62,13.564,3.436,1.932,-1.787,-0.127,-0.686,-0.449,0.4,1.651,-0.004,0.106],[-7.632,11.321,3.6,-0.619,-2.655,-1.721,-0.493,-0.884,0.438,-0.069,0.251,0.047],[-12.397,6.143,3.761,-2.518,-0.843,0.193,-0.045,-0.765,0.441,-1.609,-0.028,-0.164],[-13.818,-0.56,3.804,-2.044,1.713,1.931,0.508,-0.56,0.427,0.1,-0.247,-0.121],[-11.7,-7.242,3.7,0.541,2.512,0.049,0.837,-0.465,0.387,1.654,0.111,-0.108],[-6.469,-12.111,3.532,2.591,0.882,-1.753,0.858,-0.158,0.368,-0.095,0.077,-0.265],[0.678,-13.599,3.416,1.931,-1.79,-0.019,0.685,0.484,0.371,-1.67,-0.022,-0.061],[7.661,-11.278,3.417,-0.553,-2.72,1.543,0.453,0.875,0.384,0.107,0.252,0.136],[12.352,-6.039,3.462,-2.487,-0.76,-0.229,0.01,0.739,0.398,1.641,-0.012,0.182],[13.677,0.699,3.466,-2.049,1.879,-1.736,-0.498,0.559,0.385,-0.153,-0.235,0.222],[11.456,7.374,3.418,0.598,2.474,0.148,-0.783,0.494,0.339,-1.691,0.108,0.052],[6.143,12.172,3.386,2.642,0.647,1.667,-0.805,0.183,0.347,0.156,0.078,-0.012],[-1.033,13.538,3.446,1.817,-1.902,-0.277,-0.679,-0.487,0.405,1.639,0.009,0.111],[-7.971,11.099,3.613,-0.763,-2.618,-1.702,-0.476,-0.891,0.441,-0.21,0.254,0.035],[-12.569,5.797,3.77,-2.563,-0.692,0.35,-0.013,-0.752,0.442,-1.596,-0.054,-0.17],[-13.793,-0.947,3.804,-1.939,1.82,1.919,0.535,-0.554,0.426,0.242,-0.237,-0.114],[-11.484,-7.578,3.693,0.7,2.481,-0.111,0.848,-0.457,0.387,1.641,0.127,-0.118],[-6.106,-12.295,3.526,2.631,0.737,-1.745,0.852,-0.128,0.369,-0.242,0.061,-0.265],[1.095,-13.568,3.416,1.819,-1.913,0.128,0.675,0.52,0.373,-1.654,-0.009,-0.044],[7.999,-11.05,3.422,-0.698,-2.68,1.527,0.434,0.88,0.386,0.252,0.257,0.14],[12.52,-5.688,3.466,-2.536,-0.599,-0.374,-0.021,0.726,0.4,1.624,-0.039,0.186],[13.645,1.091,3.467,-1.942,1.982,-1.714,-0.522,0.555,0.383,-0.3,-0.225,0.219],[11.233,7.71,3.417,0.762,2.428,0.298,-0.792,0.488,0.339,-1.672,0.123,0.041],[5.774,12.35,3.388,2.677,0.499,1.641,-0.8,0.152,0.351,0.304,0.064,-0.007],[-1.452,13.498,3.455,1.694,-2.012,-0.426,-0.672,-0.524,0.409,1.614,0.022,0.115],[-8.307,10.865,3.625,-0.907,-2.572,-1.67,-0.458,-0.896,0.442,-0.352,0.255,0.023],[-12.733,5.442,3.778,-2.6,-0.539,0.508,0.02,-0.738,0.443,-1.57,-0.08,-0.176],[-13.755,-1.34,3.803,-1.826,1.921,1.892,0.561,-0.548,0.425,0.384,-0.224,-0.107],[-11.255,-7.913,3.686,0.859,2.441,-0.271,0.857,-0.449,0.385,1.615,0.141,-0.129],[-5.732,-12.469,3.518,2.663,0.588,-1.724,0.845,-0.096,0.369,-0.388,0.046,-0.263],[1.516,-13.523,3.414,1.7,-2.031,0.274,0.665,0.555,0.374,-1.624,0.006,-0.027],[8.333,-10.811,3.425,-0.841,-2.629,1.498,0.415,0.882,0.387,0.396,0.258,0.143],[12.679,-5.329,3.469,-2.577,-0.434,-0.518,-0.051,0.713,0.4,1.594,-0.065,0.191],[13.602,1.485,3.466,-1.827,2.078,-1.68,-0.545,0.551,0.381,-0.446,-0.213,0.215],[10.998,8.043,3.415,0.924,2.372,0.448,-0.799,0.48,0.338,-1.639,0.136,0.031],[5.396,12.519,3.389,2.701,0.348,1.602,-0.795,0.119,0.354,0.451,0.05,-0.001],[-1.873,13.446,3.463,1.566,-2.116,-0.574,-0.664,-0.56,0.413,1.576,0.037,0.118],[-8.637,10.62,3.636,-1.048,-2.516,-1.625,-0.438,-0.898,0.443,-0.492,0.252,0.01],[-12.886,5.08,3.784,-2.629,-0.382,0.663,0.053,-0.724,0.443,-1.531,-0.106,-0.18],[-13.706,-1.734,3.8,-1.706,2.017,1.852,0.586,-0.543,0.423,0.525,-0.208,-0.1],[-11.015,-8.243,3.677,1.014,2.394,-0.429,0.864,-0.439,0.384,1.576,0.153,-0.14],[-5.351,-12.632,3.51,2.684,0.434,-1.688,0.837,-0.063,0.37,-0.532,0.03,-0.259],[1.937,-13.465,3.413,1.575,-2.143,0.418,0.654,0.588,0.375,-1.582,0.022,-0.011],[8.66,-10.561,3.429,-0.982,-2.568,1.456,0.395,0.883,0.389,0.537,0.257,0.146],[12.828,-4.964,3.471,-2.61,-0.268,-0.66,-0.082,0.699,0.401,1.551,-0.09,0.195],[13.547,1.881,3.464,-1.705,2.167,-1.632,-0.567,0.547,0.379,-0.589,-0.198,0.209],[10.752,8.371,3.412,1.083,2.309,0.594,-0.806,0.471,0.337,-1.593,0.147,0.021],[5.01,12.676,3.39,2.716,0.195,1.549,-0.789,0.084,0.357,0.594,0.036,0.006],[-2.294,13.38,3.471,1.431,-2.213,-0.717,-0.655,-0.595,0.416,1.524,0.054,0.12]],"rest":[0.417,0.42,0.425,0.41,0.364,0.303,0.265,0.284,0.369,0.492,0.618,0.728,0.795,0.769,0.632,0.469,0.436,0.605,0.88,1.066,1.031,0.831,0.699,0.896,1.405,1.766,1.661,1.552,1.867,2.002,1.44,0.867,1.022,1.332,1.255,1.359,1.725,1.666,1.021,1.23,2.128,1.602,0.959,1.689,1.538,0.881,1.493,2.987,2.036,1.301,2.197,2.703,1.741,0.707,1.537,1.329,1.663,1.654,1.211,1.205,2.163,2.039,1.313,1.691,1.847,1.586,0.861,1.195,0.919,1.305,0.879,1.007,0.747,1.34,0.597,1.106,0.545,1.264,0.359,1.138,0.295,1.06,0.273,1.001,0.191,1.062,0.167,0.966,0.143,1.124,0.106,1.187,0.127,1.082,0.114,1.058,0.095,1.047,0.121,1.011,0.117,1.189,0.104,1.247,0.133,1.172,0.125,1.152,0.108,1.105,0.154,1.104,0.134,1.299,0.125,1.324,0.135,1.267,0.129,1.247,0.105,1.176,0.163,1.193,0.129,1.398,0.118,1.397,0.115,1.349,0.112,1.326,0.082,1.241,0.152,1.263,0.111,1.473,0.094,1.454,0.089,1.407,0.087,1.382,0.054,1.287,0.135,1.308,0.093,1.52,0.074,1.489,0.071,1.441,0.07,1.412,0.035,1.314,0.126,1.331,0.089,1.54,0.067,1.5,0.068,1.45,0.068,1.419,0.033,1.32,0.131,1.332,0.102,1.535,0.079,1.486,0.086,1.436,0.085,1.403,0.049,1.305,0.153,1.312,0.135,1.506,0.113,1.449,0.125,1.4,0.123,1.364,0.086,1.27,0.192,1.272,0.189,1.453,0.169,1.39,0.183,1.343,0.181,1.305,0.141,1.217,0.249,1.213,0.262,1.379,0.245,1.311,0.261,1.266,0.257,1.227,0.215,1.147,0.321,1.137],"nx":41,"ny":17,"modes":[[-2,-3,-5,-7,-9,-11,-13,-14,-14,-12,-7,1,12,26,39,51,59,60,55,43,24,1,-24,-50,-72,-90,-100,-101,-94,-78,-54,-25,7,39,68,94,113,124,123,113,95,-2,-3,-5,-7,-10,-13,-16,-20,-22,-21,-16,-6,10,29,50,68,80,85,79,63,39,7,-27,-62,-93,-117,-130,-132,-123,-105,-77,-39,3,44,81,114,141,158,160,148,124,-1,-2,-4,-7,-11,-15,-21,-26,-31,-34,-30,-18,3,32,62,90,111,119,112,92,58,17,-28,-73,-113,-146,-166,-170,-160,-140,-109,-65,-8,48,96,138,173,197,202,188,158,0,-1,-3,-6,-11,-17,-24,-33,-44,-53,-53,-40,-11,30,76,118,148,161,155,129,88,37,-19,-74,-127,-176,-210,-221,-211,-186,-148,-94,-26,48,114,166,208,238,247,230,194,2,1,0,-4,-10,-17,-25,-37,-56,-77,-87,-77,-41,15,80,139,182,206,206,185,142,79,4,-68,-140,-207,-256,-278,-270,-239,-189,-124,-44,47,130,194,244,280,290,270,227,4,5,4,1,-5,-10,-11,-19,-47,-94,-135,-145,-113,-43,46,135,213,261,279,268,220,137,42,-57,-154,-235,-299,-333,-328,-289,-229,-154,-60,46,142,217,276,317,328,304,256,7,9,11,10,0,-2,14,26,-16,-100,-188,-237,-218,-138,-18,124,245,325,361,354,296,198,81,-47,-163,-259,-335,-378,-375,-330,-264,-178,-72,45,150,235,301,345,356,330,279,9,12,15,0,0,0,39,69,7,-100,-222,-304,-305,-217,-63,110,266,380,430,413,348,247,109,-39,-168,-275,-358,-408,-405,-357,-287,-195,-79,44,155,246,317,363,373,346,293,9,14,0,0,0,0,0,88,18,-98,-234,-332,-340,-242,-79,101,272,400,458,435,367,266,119,-36,-170,-281,-366,-418,-416,-366,-295,-200,-81,43,156,250,322,370,379,352,298,9,12,15,0,0,0,39,69,7,-101,-223,-305,-307,-219,-65,108,265,379,430,414,348,248,109,-39,-169,-275,-358,-407,-404,-356,-287,-195,-78,44,154,246,317,364,373,346,294,7,9,11,10,0,-2,13,25,-17,-101,-190,-240,-221,-142,-22,121,244,325,362,354,296,199,81,-47,-164,-259,-334,-377,-374,-329,-263,-178,-70,45,150,235,302,346,356,331,280,4,5,4,1,-5,-10,-12,-20,-49,-96,-138,-148,-116,-46,43,132,211,260,279,268,221,137,41,-58,-154,-235,-298,-331,-326,-288,-228,-153,-59,46,142,217,276,317,328,305,258,2,1,-1,-4,-10,-18,-26,-39,-58,-79,-90,-80,-43,13,78,137,181,205,206,185,143,79,3,-69,-140,-207,-255,-276,-268,-237,-187,-123,-43,47,130,194,244,281,291,271,228,0,-1,-3,-7,-12,-18,-26,-35,-46,-55,-56,-42,-13,28,74,117,147,160,154,129,88,36,-20,-75,-127,-176,-209,-219,-209,-184,-147,-93,-25,48,114,166,209,240,248,232,195,-2,-3,-5,-8,-12,-16,-22,-28,-33,-36,-32,-20,1,30,61,89,110,118,112,92,58,16,-28,-73,-113,-145,-165,-169,-159,-139,-108,-64,-8,48,96,138,174,198,203,189,160,-2,-4,-5,-8,-11,-14,-18,-21,-23,-23,-18,-8,8,28,48,67,80,84,78,63,38,7,-28,-62,-93,-117,-130,-131,-122,-104,-76,-39,4,44,81,114,142,159,161,149,125,-3,-4,-5,-7,-9,-12,-14,-15,-16,-14,-9,-1,11,24,38,50,58,60,55,42,24,1,-24,-50,-72,-90,-99,-101,-93,-78,-54,-24,8,39,69,94,114,124,124,114,95],[1,0,0,-1,-2,-3,-6,-10,-15,-21,-27,-33,-36,-34,-27,-15,2,22,43,62,77,85,86,78,62,39,10,-21,-51,-79,-100,-114,-119,-115,-100,-76,-45,-13,22,57,89,1,1,1,1,0,-2,-4,-8,-15,-24,-34,-44,-51,-51,-44,-28,-4,24,54,81,102,115,117,106,85,56,19,-22,-62,-97,-125,-143,-152,-150,-134,-105,-65,-22,21,65,108,2,2,2,2,2,1,0,-4,-12,-25,-42,-59,-73,-77,-69,-48,-16,24,66,104,134,152,155,142,115,79,36,-13,-67,-117,-155,-179,-193,-193,-176,-142,-92,-34,22,76,128,3,3,4,4,5,6,6,3,-5,-22,-48,-78,-102,-114,-106,-79,-35,19,75,124,163,189,199,191,161,115,63,4,-66,-135,-189,-223,-240,-241,-222,-182,-121,-48,23,89,152,4,4,5,6,7,10,14,17,13,-7,-45,-94,-137,-161,-157,-127,-73,-6,64,133,189,230,257,257,225,168,100,22,-63,-149,-222,-269,-289,-290,-269,-221,-149,-63,23,102,176,5,5,6,6,8,12,20,37,52,42,-6,-82,-160,-215,-232,-209,-152,-70,32,132,215,281,321,328,295,229,140,41,-59,-161,-252,-309,-334,-335,-312,-256,-173,-76,21,113,197,6,7,7,2,0,5,13,64,116,126,72,-37,-166,-275,-328,-317,-259,-150,-9,123,241,330,378,389,358,282,175,59,-56,-172,-274,-341,-369,-372,-346,-283,-191,-87,19,121,213,6,8,7,0,0,0,9,110,172,192,136,1,-171,-325,-413,-417,-341,-209,-51,114,261,364,418,430,402,318,198,73,-54,-180,-288,-360,-392,-395,-368,-300,-203,-95,18,126,222,7,9,0,0,0,0,0,132,194,219,160,12,-175,-341,-448,-461,-369,-231,-70,111,268,377,432,445,418,331,205,78,-53,-182,-292,-366,-399,-403,-375,-305,-207,-98,17,127,225,6,8,7,0,0,0,9,110,172,192,136,2,-171,-323,-412,-416,-343,-211,-53,114,262,366,419,431,403,318,196,72,-54,-180,-288,-359,-390,-395,-367,-299,-203,-96,17,125,222,6,7,7,2,0,5,13,64,115,125,72,-37,-165,-273,-326,-317,-261,-154,-12,123,243,333,380,390,358,282,172,56,-58,-173,-273,-339,-368,-371,-345,-282,-192,-89,18,120,212,5,5,6,6,8,12,20,37,52,41,-6,-82,-159,-213,-231,-210,-154,-73,30,132,218,284,324,330,295,228,137,37,-62,-161,-250,-307,-332,-334,-311,-256,-173,-78,19,112,196,4,4,5,6,7,10,14,17,13,-7,-45,-93,-136,-160,-157,-127,-74,-8,63,133,191,233,259,259,225,167,97,19,-65,-149,-220,-266,-287,-289,-268,-221,-150,-65,20,100,175,3,3,4,4,5,6,6,3,-5,-22,-48,-78,-102,-114,-106,-79,-36,19,75,125,165,191,201,192,160,113,60,1,-68,-135,-187,-221,-238,-240,-221,-182,-122,-50,21,87,152,2,2,2,2,2,1,0,-4,-12,-25,-42,-59,-73,-77,-69,-48,-16,24,66,104,135,153,156,142,114,77,34,-15,-68,-117,-153,-177,-191,-192,-176,-142,-93,-36,20,74,128,1,1,1,1,0,-2,-4,-8,-15,-24,-34,-44,-51,-52,-44,-28,-4,24,54,81,103,116,117,106,85,55,18,-22,-62,-97,-124,-142,-151,-149,-134,-105,-66,-24,19,64,108,1,0,0,-1,-2,-3,-6,-10,-15,-21,-27,-33,-36,-34,-27,-15,2,22,43,63,77,86,86,78,61,38,10,-21,-52,-78,-99,-113,-118,-114,-100,-76,-46,-14,20,56,89],[19,22,26,31,36,42,48,54,59,63,65,66,64,60,55,48,41,33,26,19,12,6,1,-4,-8,-11,-14,-17,-19,-20,-22,-22,-23,-24,-24,-24,-24,-25,-26,-25,-24,17,21,25,30,37,45,53,60,67,73,76,76,74,69,62,54,45,36,27,18,11,5,-1,-6,-9,-13,-16,-17,-19,-21,-23,-23,-23,-24,-26,-27,-26,-27,-29,-29,-27,15,18,23,29,37,47,57,68,77,84,89,89,86,80,71,60,49,37,27,18,10,4,-2,-6,-8,-12,-16,-19,-20,-22,-26,-28,-27,-27,-30,-32,-32,-30,-32,-34,-32,12,15,19,25,35,48,62,75,88,98,104,104,99,91,79,65,52,39,28,19,12,6,0,-6,-10,-13,-19,-24,-27,-27,-30,-34,-34,-31,-34,-37,-37,-36,-36,-37,-37,8,9,12,19,31,47,63,77,91,103,111,113,109,100,87,74,60,47,35,22,12,5,-3,-10,-16,-19,-22,-30,-33,-32,-34,-38,-38,-37,-37,-39,-40,-39,-37,-38,-39,4,3,2,6,14,25,37,52,71,94,112,122,123,115,104,89,70,55,38,20,9,0,-5,-12,-20,-21,-24,-30,-32,-33,-35,-36,-36,-37,-36,-36,-39,-38,-34,-36,-37,0,-4,-13,-25,0,6,14,20,37,64,93,115,123,119,107,87,67,47,32,19,3,-3,-3,-12,-16,-15,-20,-24,-25,-27,-29,-27,-29,-31,-29,-30,-32,-30,-28,-29,-29,-1,-6,-20,0,0,0,-3,-11,3,28,55,74,83,80,66,55,43,22,17,12,-2,-4,-2,-7,-8,-7,-10,-12,-12,-14,-15,-14,-16,-18,-17,-18,-19,-18,-17,-17,-17,0,0,0,0,0,0,0,-1,0,2,4,5,5,3,1,-2,-5,-6,-6,-5,-4,-3,-2,1,2,4,4,4,3,3,3,2,1,-1,-3,-3,-3,-3,-3,-2,-2,1,5,20,0,0,0,2,10,-3,-24,-48,-66,-75,-75,-65,-59,-51,-33,-27,-21,-6,-3,-1,8,13,14,18,20,19,21,21,19,18,17,13,12,13,11,11,12,12,-1,3,12,25,0,-6,-14,-21,-36,-61,-88,-109,-117,-116,-107,-91,-75,-56,-41,-28,-10,-2,1,13,21,22,28,32,32,34,35,33,32,30,25,24,25,23,21,23,23,-4,-3,-2,-6,-14,-25,-36,-51,-70,-91,-108,-118,-120,-115,-106,-93,-76,-62,-45,-27,-15,-3,4,14,24,27,31,38,40,40,42,41,39,37,33,31,33,31,28,29,30,-8,-9,-12,-19,-31,-47,-62,-76,-89,-101,-109,-112,-108,-101,-90,-78,-65,-53,-40,-27,-16,-7,3,12,20,25,29,36,40,39,41,43,41,36,34,34,34,32,30,31,33,-12,-14,-19,-25,-35,-47,-61,-74,-87,-97,-102,-103,-99,-92,-81,-69,-56,-44,-32,-23,-14,-7,1,8,13,18,24,30,32,32,35,38,36,31,31,33,32,29,29,31,31,-15,-18,-23,-29,-37,-46,-56,-67,-76,-83,-88,-89,-87,-81,-73,-63,-52,-41,-30,-20,-12,-4,2,7,11,15,20,23,24,27,30,31,28,26,27,29,27,25,27,29,28,-17,-20,-25,-30,-37,-44,-52,-60,-67,-72,-75,-76,-74,-70,-64,-56,-47,-38,-29,-20,-12,-5,2,7,12,16,19,21,23,24,26,25,23,24,25,24,23,23,24,25,24,-19,-22,-26,-30,-36,-42,-48,-54,-59,-63,-65,-66,-64,-61,-56,-49,-42,-35,-27,-20,-13,-6,0,5,10,14,17,20,22,23,24,23,23,23,23,22,21,22,22,22,21],[1,1,1,1,1,1,1,1,0,0,-1,0,2,6,12,18,20,14,0,-20,-40,-51,-44,-19,18,55,79,83,64,25,-28,-84,-124,-128,-89,-17,61,117,137,123,81,1,1,1,1,1,1,1,1,0,-1,-3,-4,-2,5,16,29,37,32,10,-26,-65,-90,-85,-45,18,80,120,130,115,73,0,-96,-182,-218,-179,-71,67,172,208,183,121,1,1,1,1,1,2,2,2,0,-2,-6,-10,-10,-2,17,44,66,66,36,-22,-91,-146,-159,-110,-14,90,170,209,199,141,43,-88,-228,-313,-282,-137,59,216,270,237,162,0,1,1,1,2,2,3,3,2,-1,-7,-18,-26,-22,7,56,101,117,98,39,-68,-196,-277,-256,-125,74,248,321,287,197,79,-73,-249,-377,-358,-188,41,229,307,280,200,0,0,1,1,2,3,4,4,4,4,3,-9,-37,-63,-54,2,89,187,244,184,10,-210,-392,-439,-271,37,306,396,340,233,107,-57,-248,-392,-388,-216,18,216,313,300,222,0,0,0,0,1,1,2,2,2,13,42,48,-17,-124,-200,-158,49,301,392,296,90,-172,-430,-526,-349,-1,290,393,339,235,119,-39,-220,-357,-364,-215,-2,185,287,285,215,0,0,0,-1,0,0,2,14,32,44,56,57,-25,-197,-313,-212,79,327,386,296,129,-117,-364,-459,-317,-21,217,310,272,194,106,-21,-163,-274,-284,-176,-14,138,225,229,170,0,0,-1,0,0,0,7,24,45,51,51,40,-41,-193,-257,-127,78,209,238,183,94,-63,-210,-267,-184,-14,115,164,145,109,66,-4,-84,-149,-157,-102,-12,77,130,132,94,0,0,0,0,0,0,0,0,1,3,3,3,3,3,-2,-9,-9,0,9,8,-1,-10,-11,-4,8,12,1,-13,-16,-4,9,13,8,1,-4,-6,-1,9,14,10,-1,0,0,0,0,0,0,-8,-24,-42,-45,-44,-35,42,195,255,116,-91,-210,-223,-169,-98,42,190,264,199,33,-115,-187,-173,-117,-49,30,101,150,146,90,11,-61,-103,-113,-96,0,0,0,1,0,0,-2,-13,-29,-39,-51,-56,21,194,313,211,-82,-328,-381,-291,-135,99,349,462,334,33,-221,-327,-292,-201,-92,48,183,275,270,163,14,-122,-202,-213,-172,0,0,0,0,0,0,-1,-1,0,-10,-40,-48,14,120,197,159,-46,-301,-396,-303,-98,163,425,532,363,8,-297,-407,-350,-237,-107,63,239,358,349,201,4,-171,-268,-274,-216,0,0,0,-1,-1,-2,-3,-3,-3,-3,-2,9,36,61,52,-2,-88,-187,-250,-195,-20,207,396,446,278,-36,-313,-406,-344,-227,-93,75,263,393,376,204,-18,-204,-299,-291,-224,0,0,-1,-1,-1,-2,-2,-2,-1,2,8,18,26,21,-8,-57,-102,-120,-103,-46,63,195,281,262,127,-78,-254,-325,-285,-187,-64,86,257,377,351,179,-43,-221,-295,-274,-203,0,-1,-1,-1,-1,-1,-1,-1,0,2,6,10,10,2,-18,-45,-68,-69,-40,19,89,146,160,111,13,-94,-174,-209,-194,-130,-31,97,231,312,278,133,-60,-211,-262,-235,-168,0,-1,-1,-1,-1,-1,-1,0,0,2,3,4,2,-5,-17,-30,-38,-34,-13,24,64,90,85,45,-19,-81,-120,-128,-110,-65,8,101,184,216,176,70,-65,-168,-204,-183,-127,0,-1,-1,-1,-1,-1,-1,0,0,1,1,0,-2,-7,-13,-19,-21,-16,-2,19,39,50,44,19,-18,-55,-78,-80,-60,-20,32,87,125,128,88,17,-59,-114,-137,-125,-87],[-1,-1,-1,-1,-1,-1,-2,-2,-1,-1,1,3,6,8,6,0,-11,-23,-32,-31,-18,6,36,61,72,60,23,-29,-79,-107,-101,-64,-11,43,90,123,131,103,37,-52,-132,-1,-1,-1,-1,-1,-2,-2,-3,-3,-2,0,4,10,15,16,8,-10,-35,-55,-60,-41,-2,49,95,121,114,67,-17,-110,-173,-180,-131,-45,46,122,174,195,168,85,-41,-168,0,-1,-1,-1,-1,-2,-3,-4,-4,-5,-3,2,13,27,35,27,-3,-49,-92,-108,-83,-26,43,113,178,209,171,52,-114,-256,-306,-243,-99,53,160,222,251,227,127,-31,-189,0,0,-1,-1,-1,-2,-3,-5,-7,-9,-10,-5,11,39,65,67,31,-42,-125,-172,-164,-110,-15,115,243,318,301,165,-75,-321,-428,-347,-155,46,184,258,293,270,157,-23,-195,0,0,0,-1,-1,-2,-3,-4,-6,-8,-15,-24,-20,12,74,138,148,61,-93,-251,-335,-270,-77,135,285,377,391,255,-26,-330,-481,-405,-195,22,181,272,311,288,171,-11,-185,0,0,0,0,0,0,1,1,4,11,2,-51,-123,-110,47,244,324,236,-15,-330,-498,-379,-106,132,276,370,399,285,9,-287,-451,-397,-206,-2,159,254,293,269,162,2,-158,0,0,1,1,0,0,10,17,11,-6,-35,-101,-172,-143,37,263,406,336,36,-332,-490,-362,-99,97,216,292,324,244,27,-208,-349,-320,-177,-14,121,202,232,208,126,8,-115,0,0,1,0,0,0,25,24,4,-24,-66,-111,-104,-58,16,161,284,257,30,-210,-300,-213,-54,49,109,153,181,147,27,-107,-193,-184,-107,-11,73,120,131,109,63,5,-58,0,0,0,0,0,0,0,2,3,3,1,-3,-8,-9,-3,8,11,1,-13,-12,2,18,17,-2,-22,-21,-2,16,18,6,-9,-16,-11,4,19,21,7,-11,-17,-7,7,0,0,0,0,0,0,-25,-20,0,28,67,109,98,45,-25,-152,-267,-256,-50,190,308,246,82,-54,-148,-191,-186,-117,8,119,174,150,86,20,-36,-81,-118,-130,-96,-20,70,0,0,0,-1,0,0,-10,-16,-9,5,32,101,174,140,-46,-267,-403,-336,-44,326,501,387,114,-108,-244,-318,-327,-219,8,221,328,284,158,27,-87,-168,-221,-225,-156,-26,123,0,0,0,0,0,0,0,0,-4,-12,-4,49,122,111,-48,-250,-331,-239,18,339,510,391,107,-147,-296,-380,-394,-263,17,297,431,365,190,15,-129,-227,-285,-283,-189,-21,162,0,0,1,1,1,2,3,4,5,7,13,22,19,-12,-74,-141,-154,-64,99,264,345,269,67,-147,-295,-376,-377,-236,41,332,465,381,182,-11,-156,-252,-306,-300,-193,-7,185,0,1,1,1,1,2,3,4,6,8,9,4,-13,-41,-67,-69,-32,43,129,179,168,107,5,-124,-244,-309,-286,-151,80,314,415,334,149,-38,-165,-243,-292,-283,-174,10,194,1,1,1,1,1,2,3,3,4,4,2,-3,-14,-28,-36,-28,3,51,94,110,83,23,-47,-116,-175,-201,-160,-44,114,248,296,237,101,-45,-149,-214,-253,-239,-140,23,189,1,1,1,1,1,2,2,2,2,2,0,-5,-10,-16,-17,-9,11,36,56,60,41,0,-50,-94,-118,-110,-62,20,109,168,175,129,49,-38,-115,-173,-199,-177,-94,36,169,1,1,1,1,1,1,1,1,1,0,-1,-4,-7,-8,-7,-1,11,23,32,32,18,-6,-35,-60,-70,-57,-21,30,78,105,99,64,14,-39,-88,-125,-136,-109,-42,50,133],[1,1,1,2,2,3,3,3,3,3,2,1,-1,-2,-5,-9,-14,-17,-16,-10,-1,5,4,-5,-14,-14,-1,23,46,56,42,8,-29,-45,-26,19,62,70,34,-30,-89,1,1,1,2,2,3,4,4,5,4,3,2,1,-1,-4,-11,-19,-27,-27,-16,3,18,17,-1,-27,-43,-34,10,72,114,102,35,-49,-96,-78,-8,73,114,88,6,-93,0,1,1,2,3,4,5,6,7,6,5,3,2,1,-1,-8,-24,-43,-50,-35,-1,39,63,42,-27,-101,-114,-41,80,172,180,103,-21,-124,-146,-79,44,151,162,66,-85,0,0,1,2,3,4,6,8,9,10,8,4,2,3,4,1,-13,-44,-88,-111,-60,58,154,137,13,-123,-179,-126,7,159,246,213,65,-126,-231,-174,5,196,252,129,-90,0,0,0,1,3,4,6,9,13,16,14,10,-1,-16,-15,27,63,5,-135,-218,-149,18,164,206,135,-17,-175,-239,-143,83,301,339,163,-127,-321,-269,-18,252,340,177,-111,-1,-1,-1,0,2,3,4,6,16,30,32,7,-30,-44,0,77,92,14,-88,-168,-201,-148,11,217,303,168,-127,-351,-307,-5,340,452,242,-138,-399,-341,-24,308,410,206,-138,-2,-2,-3,-2,0,1,-3,-4,17,55,56,-23,-73,6,84,21,-57,9,108,37,-212,-359,-205,181,447,341,-69,-435,-442,-80,364,533,293,-152,-457,-386,-20,354,456,220,-162,-2,-3,-4,0,0,0,-9,-12,1,26,49,40,58,113,30,-193,-247,30,324,245,-184,-517,-374,130,534,454,-25,-485,-525,-127,380,579,320,-165,-493,-410,-14,382,479,224,-175,-2,-3,0,0,0,0,0,-22,-15,7,41,100,173,166,-35,-324,-337,33,418,337,-156,-571,-439,101,558,489,-11,-504,-552,-138,392,598,330,-172,-509,-421,-14,391,485,225,-177,-2,-3,-4,0,0,0,-10,-12,3,30,55,47,61,108,20,-205,-262,20,331,267,-157,-504,-381,112,518,444,-31,-490,-521,-113,398,591,323,-172,-506,-422,-21,379,477,227,-167,-2,-2,-3,-3,0,1,-4,-5,18,57,60,-15,-64,7,70,-2,-80,-1,122,73,-172,-339,-215,153,419,322,-81,-439,-433,-56,395,555,297,-166,-481,-408,-33,349,455,225,-147,-1,-1,-1,0,2,3,4,6,15,29,33,12,-22,-41,-11,55,74,11,-70,-132,-164,-132,0,187,271,143,-142,-353,-292,25,377,478,246,-156,-429,-369,-41,301,410,215,-119,0,0,0,1,3,5,7,10,13,16,15,11,0,-19,-21,18,57,9,-119,-194,-128,25,152,181,107,-41,-191,-239,-123,118,338,364,165,-147,-352,-297,-38,243,342,188,-91,0,0,1,2,3,4,6,8,10,10,8,4,1,0,1,-1,-11,-36,-76,-98,-53,57,144,120,-7,-141,-190,-124,26,192,278,231,63,-146,-259,-200,-13,188,255,141,-69,0,1,1,2,3,4,5,6,7,7,5,3,1,0,-2,-8,-21,-36,-42,-29,0,35,54,31,-39,-111,-118,-35,97,196,202,113,-27,-142,-168,-98,30,144,164,79,-65,1,1,1,2,3,3,4,5,5,4,3,2,0,-2,-4,-10,-17,-23,-23,-13,3,14,11,-9,-34,-47,-32,17,84,128,113,37,-56,-109,-93,-21,64,109,89,17,-75,1,1,1,2,2,3,3,3,3,3,2,1,-1,-3,-5,-9,-12,-15,-14,-8,-1,3,0,-9,-18,-16,1,29,54,63,47,7,-34,-54,-36,11,56,68,37,-21,-75],[-1,0,1,3,5,7,11,17,23,30,37,42,44,42,37,28,18,6,-8,-21,-36,-50,-65,-78,-88,-95,-97,-91,-80,-63,-43,-19,10,42,72,96,116,131,139,132,115,-2,-2,-1,1,2,5,10,16,25,35,46,54,58,57,50,38,25,10,-6,-22,-39,-57,-76,-93,-108,-121,-129,-126,-111,-89,-62,-32,4,49,93,122,139,154,164,157,135,-4,-3,-3,-2,-1,2,6,13,24,40,58,72,79,77,67,51,33,14,-5,-21,-38,-59,-83,-105,-128,-152,-171,-174,-151,-111,-71,-36,1,48,97,132,149,156,164,166,148,-6,-6,-5,-5,-4,-3,-1,5,20,44,73,98,110,106,88,63,38,15,-3,-14,-28,-50,-84,-125,-154,-169,-189,-200,-174,-122,-75,-41,-10,22,60,101,124,125,136,153,146,-8,-8,-8,-8,-8,-10,-12,-10,5,44,96,142,160,146,109,70,36,10,-7,-29,-44,-55,-86,-126,-141,-139,-151,-164,-156,-125,-82,-57,-47,-40,-15,26,49,58,83,113,123,-10,-11,-12,-11,-11,-14,-24,-42,-44,3,93,182,225,209,158,94,33,-8,-55,-87,-85,-72,-70,-71,-58,-55,-60,-77,-109,-112,-90,-87,-111,-127,-113,-85,-62,-32,8,51,84,-12,-15,-16,-6,0,-8,-22,-106,-164,-126,5,166,282,325,275,152,56,-34,-112,-131,-119,-82,-28,23,48,55,58,17,-53,-90,-96,-125,-185,-217,-215,-207,-178,-128,-73,-13,43,-14,-18,-17,0,0,0,-25,-214,-293,-266,-106,134,347,442,393,248,73,-65,-129,-147,-137,-86,21,109,131,152,153,84,-9,-71,-101,-159,-244,-286,-296,-299,-265,-205,-136,-58,14,-15,-20,0,0,0,0,0,-270,-353,-332,-149,138,385,480,446,301,71,-80,-129,-149,-140,-84,42,141,167,190,183,108,10,-65,-108,-170,-260,-316,-331,-328,-298,-239,-160,-73,4,-14,-18,-17,0,0,0,-25,-215,-293,-265,-105,135,348,445,395,246,68,-70,-130,-145,-134,-80,23,107,137,152,141,80,-5,-71,-107,-153,-232,-292,-302,-290,-266,-215,-139,-55,16,-12,-15,-16,-6,0,-8,-22,-106,-164,-126,5,166,284,328,276,150,49,-42,-115,-128,-115,-77,-20,27,47,54,47,7,-52,-88,-97,-119,-174,-219,-219,-199,-180,-142,-80,-10,45,-10,-11,-12,-11,-11,-14,-24,-43,-44,3,92,182,226,211,159,92,29,-13,-58,-85,-79,-66,-64,-64,-60,-64,-67,-86,-113,-109,-83,-82,-106,-123,-112,-85,-66,-44,0,50,83,-8,-8,-8,-8,-8,-10,-12,-11,5,44,96,142,161,146,108,68,33,7,-8,-28,-40,-49,-81,-123,-142,-148,-161,-168,-160,-122,-74,-51,-45,-34,-10,22,43,53,76,108,121,-6,-6,-6,-5,-4,-4,-1,5,20,44,73,98,110,105,87,62,37,15,-2,-13,-25,-46,-81,-124,-157,-175,-196,-204,-173,-119,-70,-35,-7,25,64,98,116,121,133,149,147,-4,-4,-3,-2,-1,2,6,13,24,40,57,72,78,76,66,50,32,14,-4,-20,-36,-57,-82,-107,-131,-156,-175,-176,-151,-108,-68,-33,5,50,97,130,143,150,161,165,151,-2,-2,-1,1,2,5,10,16,25,35,46,54,58,56,49,38,24,10,-5,-21,-38,-57,-76,-94,-110,-123,-131,-126,-110,-87,-59,-30,6,50,92,120,135,149,160,157,137,-1,0,1,2,4,7,11,16,23,30,37,42,44,42,36,28,18,6,-7,-21,-35,-50,-65,-78,-90,-97,-98,-92,-79,-62,-42,-17,11,43,71,94,113,129,137,132,117],[-4,-6,-9,-12,-15,-19,-22,-24,-24,-21,-14,-4,9,23,37,48,57,63,66,67,65,58,47,31,10,-12,-34,-55,-76,-96,-114,-125,-130,-127,-111,-83,-47,-12,14,32,50,-4,-6,-9,-13,-18,-23,-29,-33,-35,-32,-24,-11,7,27,45,60,71,78,82,84,83,78,66,47,21,-9,-37,-61,-85,-114,-144,-165,-171,-166,-149,-113,-62,-11,25,45,55,-2,-5,-8,-13,-20,-28,-36,-44,-50,-50,-41,-22,4,32,58,78,90,97,100,103,104,103,99,84,50,3,-45,-78,-100,-129,-172,-202,-204,-193,-176,-139,-82,-20,24,44,42,0,-2,-6,-12,-21,-31,-43,-57,-70,-76,-67,-40,-1,43,80,105,116,116,113,112,118,132,138,121,80,11,-61,-106,-122,-135,-162,-190,-203,-198,-182,-156,-106,-42,4,13,-7,3,2,-1,-8,-19,-33,-49,-69,-96,-116,-109,-68,-4,61,113,143,149,137,116,106,119,127,117,109,81,21,-53,-102,-113,-103,-92,-115,-152,-168,-169,-163,-129,-73,-37,-51,-89,8,8,7,1,-12,-24,-32,-52,-104,-164,-186,-143,-53,51,135,185,204,179,134,107,83,44,36,52,59,42,-10,-56,-59,-15,24,-1,-57,-104,-141,-162,-146,-106,-98,-139,-189,12,16,20,19,0,-6,18,26,-67,-202,-300,-303,-191,-18,130,235,273,244,181,114,15,-60,-59,-19,36,72,52,7,23,103,149,120,52,-29,-107,-157,-158,-140,-168,-230,-290,16,23,28,0,0,0,76,106,-32,-229,-393,-429,-308,-85,134,256,302,306,251,109,-47,-128,-134,-74,24,101,104,63,101,200,244,216,138,29,-77,-150,-170,-171,-220,-300,-371,17,26,0,0,0,0,0,144,-16,-239,-432,-480,-353,-99,138,257,302,330,287,105,-69,-149,-161,-90,24,110,124,91,131,233,285,256,168,49,-63,-145,-178,-187,-237,-326,-405,16,23,29,0,0,0,76,107,-33,-232,-399,-437,-314,-87,135,256,301,307,254,112,-39,-120,-129,-65,32,98,101,72,100,191,252,224,135,28,-70,-144,-176,-179,-215,-300,-379,12,16,21,20,0,-6,17,24,-70,-209,-309,-312,-199,-22,130,236,272,244,185,120,23,-46,-47,-8,46,75,48,9,26,98,152,130,53,-28,-97,-151,-166,-148,-163,-232,-302,7,8,7,0,-13,-25,-34,-56,-109,-171,-194,-151,-58,49,136,186,205,179,135,114,92,54,51,64,66,45,-11,-61,-58,-11,24,4,-52,-100,-135,-161,-150,-110,-99,-143,-197,3,2,-2,-9,-21,-36,-52,-74,-102,-122,-115,-73,-7,60,113,144,150,139,118,110,126,135,127,118,85,20,-55,-105,-115,-98,-89,-114,-145,-160,-168,-165,-131,-76,-43,-56,-90,-1,-3,-7,-13,-22,-34,-47,-61,-75,-81,-71,-44,-3,41,80,106,118,118,116,116,123,138,143,125,81,8,-65,-109,-123,-135,-159,-187,-198,-191,-181,-159,-110,-47,-3,8,-5,-3,-5,-9,-15,-22,-30,-39,-47,-53,-53,-44,-25,2,31,58,78,91,99,103,106,107,106,102,85,48,0,-48,-81,-102,-131,-171,-199,-201,-191,-174,-141,-87,-27,18,39,41,-5,-7,-10,-14,-20,-25,-31,-36,-38,-35,-27,-13,6,26,45,61,72,80,85,87,86,80,68,48,20,-11,-39,-63,-87,-115,-144,-164,-171,-166,-150,-115,-66,-17,21,41,52,-5,-7,-10,-13,-17,-21,-24,-26,-26,-23,-16,-6,8,22,36,48,58,64,68,69,66,60,48,31,10,-14,-36,-57,-77,-97,-114,-126,-131,-128,-114,-87,-52,-17,10,29,47],[14,17,20,24,28,32,36,38,39,37,32,25,15,4,-7,-17,-25,-31,-34,-34,-32,-28,-22,-15,-7,0,7,14,20,25,30,36,42,45,48,51,51,49,45,43,39,14,16,20,25,30,36,42,47,49,47,42,32,19,4,-11,-24,-35,-42,-46,-46,-42,-36,-28,-18,-8,1,10,18,24,26,27,32,38,39,38,39,42,41,35,31,30,12,15,19,25,33,41,50,58,62,62,56,43,25,5,-16,-34,-48,-57,-60,-59,-52,-44,-33,-21,-8,2,5,9,15,15,8,6,12,21,20,17,24,31,27,23,22,10,13,17,24,34,46,59,71,81,84,77,61,36,7,-21,-46,-62,-71,-74,-71,-64,-54,-49,-45,-34,-24,-22,-20,-15,-7,-11,-24,-18,-1,1,1,10,21,27,25,21,7,9,12,19,32,49,68,87,104,114,111,91,58,19,-20,-52,-73,-87,-93,-102,-101,-97,-97,-92,-86,-71,-52,-46,-38,-23,-28,-38,-32,-23,-11,-3,1,17,35,31,27,4,4,4,9,20,34,51,75,107,139,154,142,108,59,9,-38,-86,-108,-130,-147,-149,-151,-140,-130,-124,-97,-72,-61,-39,-31,-40,-36,-36,-34,-12,-1,-1,20,41,35,35,1,-2,-8,-19,0,7,18,28,65,123,173,192,167,114,48,-28,-84,-129,-144,-146,-167,-160,-135,-137,-122,-88,-75,-55,-29,-34,-37,-27,-32,-29,-6,2,2,20,37,36,35,-1,-4,-14,0,0,0,-6,-26,11,73,132,154,139,96,27,-16,-53,-102,-96,-91,-114,-99,-81,-89,-75,-56,-48,-31,-21,-22,-21,-20,-19,-12,-3,4,7,10,22,30,24,-1,-1,0,0,0,0,0,-5,1,8,14,15,10,2,-5,-8,-10,-11,-9,-3,3,7,3,1,-2,-7,0,1,-9,-3,-2,-11,0,7,0,6,10,-2,2,15,8,0,2,12,0,0,0,1,19,-8,-57,-105,-126,-120,-93,-37,0,33,82,80,86,117,107,89,88,71,49,42,33,13,11,13,6,16,21,9,8,8,-9,-14,-3,-6,-2,0,6,17,0,-6,-19,-30,-60,-109,-153,-172,-155,-114,-57,12,67,114,133,140,168,161,138,135,115,87,72,56,35,22,23,26,28,29,18,9,6,-10,-23,-18,-14,-5,-4,-5,-9,-19,-32,-49,-71,-100,-128,-141,-133,-105,-63,-18,26,73,97,122,139,144,149,134,127,119,94,78,64,45,31,29,38,40,32,22,12,3,-10,-27,-27,-15,-8,-9,-12,-19,-31,-47,-64,-82,-97,-106,-103,-86,-58,-23,13,42,63,78,85,94,92,88,89,84,83,71,57,55,43,28,31,42,42,29,18,13,1,-13,-27,-28,-15,-10,-13,-17,-23,-32,-43,-56,-67,-76,-78,-73,-58,-36,-10,16,39,55,64,67,63,56,44,39,38,30,26,27,27,22,13,22,34,28,15,10,7,-4,-20,-27,-24,-18,-12,-15,-19,-24,-31,-39,-47,-55,-59,-59,-53,-42,-25,-7,12,29,42,50,53,51,45,36,26,16,5,-1,-1,-4,-9,-7,3,7,0,-8,-7,-8,-18,-29,-29,-24,-23,-13,-16,-20,-24,-29,-35,-40,-44,-46,-45,-40,-31,-20,-6,8,20,30,37,40,40,36,31,24,16,7,0,-8,-14,-19,-19,-17,-21,-26,-28,-28,-31,-38,-39,-35,-32,-32,-14,-16,-19,-23,-27,-31,-34,-37,-37,-36,-31,-24,-16,-6,5,14,22,27,30,30,28,24,19,13,7,1,-5,-10,-15,-18,-22,-28,-33,-36,-40,-45,-48,-47,-45,-44,-41],[0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,-1,-4,-7,-8,-6,-1,5,6,0,-10,-16,-10,9,31,45,39,11,-28,-57,-52,-5,55,87,67,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,1,2,0,-4,-11,-16,-13,-2,12,17,9,-11,-32,-39,-18,33,88,105,55,-40,-117,-124,-50,59,132,127,50,0,0,0,1,1,1,1,2,2,2,1,0,0,0,2,5,6,-1,-14,-27,-30,-17,10,43,55,20,-51,-107,-88,16,136,182,121,-15,-140,-184,-132,-2,137,193,140,0,0,0,0,1,1,2,2,3,3,2,0,-1,-2,0,5,12,18,9,-28,-79,-88,-17,92,142,79,-56,-155,-148,-40,102,193,196,97,-79,-222,-245,-118,106,263,249,0,0,0,0,1,1,2,3,4,4,3,1,2,0,-13,-21,11,69,71,-24,-136,-148,-46,88,154,122,22,-90,-162,-163,-47,148,291,267,36,-242,-365,-241,64,323,353,0,0,0,0,0,1,1,2,4,8,15,13,-7,-31,-36,-3,50,72,35,-20,-57,-83,-95,-66,37,156,204,71,-167,-331,-237,90,397,441,158,-246,-463,-344,25,366,436,-1,-1,-1,-1,0,0,-1,-3,-1,12,39,37,-31,-83,-19,71,51,-51,-56,69,151,35,-201,-312,-130,214,413,243,-177,-484,-397,45,485,584,260,-237,-527,-419,-6,393,495,-1,-1,-1,0,0,0,-4,-6,1,7,15,13,-18,-10,60,68,-90,-206,-78,231,362,109,-329,-522,-249,272,560,356,-183,-575,-493,16,535,672,329,-219,-560,-469,-33,406,535,-1,-1,0,0,0,0,0,-7,-2,1,1,-13,-6,54,124,38,-178,-294,-60,326,455,113,-399,-595,-274,299,598,382,-182,-589,-513,5,537,694,357,-201,-565,-491,-51,406,555,-1,-1,-1,0,0,0,-4,-6,1,7,16,11,-25,-11,71,81,-99,-227,-71,264,376,77,-363,-515,-213,287,530,321,-181,-534,-461,10,500,647,337,-192,-545,-483,-59,396,554,-1,-1,-1,-1,0,0,-1,-3,-1,12,38,36,-32,-84,-14,78,47,-64,-55,93,170,17,-240,-324,-97,241,389,195,-184,-433,-343,41,433,539,267,-194,-499,-440,-51,374,526,0,0,0,0,1,1,2,2,4,8,14,13,-5,-28,-37,-6,52,77,37,-21,-54,-79,-108,-87,39,180,208,41,-187,-300,-181,102,350,383,153,-201,-424,-359,-26,339,468,0,0,0,0,1,1,2,3,4,5,3,1,3,2,-12,-22,11,74,76,-27,-144,-150,-43,86,147,124,30,-95,-175,-153,-12,168,262,213,17,-208,-323,-243,18,290,377,0,0,0,1,1,1,2,3,3,3,3,1,-1,-1,1,5,12,18,10,-30,-85,-94,-16,101,147,72,-65,-152,-135,-29,110,195,180,68,-95,-206,-217,-114,76,234,265,0,0,0,1,1,1,2,2,2,2,2,1,0,0,3,6,6,-1,-15,-29,-33,-19,11,46,57,16,-57,-105,-72,30,132,164,107,-18,-136,-178,-128,-6,125,185,154,0,0,0,1,1,1,1,2,2,2,1,1,1,1,2,2,1,-4,-12,-17,-14,-2,12,18,8,-12,-31,-35,-11,37,84,93,45,-38,-106,-118,-58,47,129,139,70,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,-1,-4,-8,-9,-7,-1,5,6,0,-10,-14,-7,10,30,42,35,8,-28,-53,-50,-10,48,87,80,17],[2,2,3,3,4,4,4,4,2,0,-3,-7,-11,-11,-6,3,15,25,26,18,1,-19,-36,-47,-51,-45,-27,3,38,66,73,62,47,39,26,-6,-56,-107,-132,-116,-69,2,2,3,4,4,5,6,6,5,2,-3,-11,-18,-21,-16,0,23,44,50,37,7,-26,-52,-66,-74,-81,-75,-32,45,114,135,104,56,30,31,35,2,-79,-164,-190,-147,2,2,3,4,5,7,8,9,9,6,-1,-14,-30,-41,-36,-10,33,76,94,76,25,-34,-68,-76,-95,-134,-149,-92,25,135,179,133,32,-18,49,148,150,26,-141,-240,-249,2,2,3,4,6,8,11,14,16,15,7,-13,-46,-76,-78,-39,30,109,171,172,86,-33,-119,-151,-135,-98,-89,-100,-65,48,127,74,-38,-54,106,295,320,162,-65,-249,-339,1,2,2,3,6,9,13,17,22,27,29,12,-38,-103,-145,-139,-58,110,272,305,193,-33,-252,-291,-105,101,102,-69,-168,-91,-12,-61,-125,-49,171,393,432,278,27,-229,-376,1,1,1,2,3,5,6,10,11,19,54,100,97,-19,-237,-357,-203,72,250,332,268,-15,-315,-315,20,308,236,-51,-212,-197,-148,-178,-172,-27,198,407,457,329,78,-190,-337,1,0,-1,-2,0,1,-9,-8,15,48,107,205,211,9,-276,-371,-261,-106,66,252,265,22,-253,-201,123,358,240,-31,-194,-231,-199,-199,-149,-22,163,346,395,284,64,-135,-238,0,0,-1,0,0,0,-27,-15,23,73,151,213,113,-90,-176,-165,-178,-189,-41,125,170,18,-120,-70,101,219,158,7,-125,-176,-142,-107,-82,-36,79,214,251,154,15,-74,-112,0,1,0,0,0,0,0,4,2,-3,-7,-8,-3,5,8,4,-2,-8,3,12,-2,-12,6,10,-16,-20,22,36,-6,-35,-9,29,0,-37,-23,23,38,-12,-37,-13,19,0,1,2,0,0,0,30,21,-21,-79,-163,-227,-122,94,188,175,179,185,43,-112,-163,-32,107,75,-102,-228,-145,30,126,140,126,130,85,-9,-109,-182,-199,-169,-74,51,142,0,0,1,3,0,-1,9,9,-16,-54,-114,-213,-219,-11,280,377,266,117,-59,-258,-264,-15,229,179,-95,-319,-254,0,208,251,186,168,154,39,-162,-347,-391,-280,-86,116,243,-1,-1,-1,-2,-4,-6,-8,-12,-15,-25,-60,-103,-99,17,237,359,208,-63,-238,-335,-279,16,317,300,-7,-266,-233,3,200,228,147,142,172,78,-175,-431,-482,-314,-64,171,313,-1,-2,-2,-4,-6,-10,-14,-20,-25,-31,-33,-15,37,103,145,140,62,-106,-270,-302,-195,26,256,305,111,-92,-91,55,136,84,22,60,128,82,-144,-410,-461,-273,-1,221,346,-2,-2,-3,-4,-6,-9,-12,-16,-18,-18,-10,11,45,76,79,41,-28,-106,-170,-172,-84,35,125,163,145,98,87,99,46,-75,-125,-51,51,58,-95,-295,-341,-178,77,266,334,-2,-2,-3,-4,-6,-8,-9,-11,-11,-8,0,13,29,41,37,11,-32,-74,-93,-75,-22,39,74,83,101,136,143,84,-31,-143,-183,-124,-19,20,-53,-151,-165,-49,137,266,272,-2,-3,-3,-4,-5,-6,-7,-7,-6,-3,2,10,18,21,16,0,-22,-42,-49,-35,-5,30,56,70,76,81,72,27,-49,-114,-134,-104,-53,-28,-38,-46,-13,70,161,200,163,-2,-2,-3,-4,-4,-5,-5,-5,-3,-1,3,7,10,11,7,-3,-14,-23,-25,-16,1,21,38,49,52,45,26,-5,-40,-66,-73,-62,-48,-41,-32,-3,49,107,136,118,68],[-3,-5,-7,-10,-13,-16,-19,-22,-24,-24,-22,-19,-17,-14,-11,-6,2,16,33,51,66,73,69,52,29,6,-12,-24,-35,-44,-45,-32,-12,1,0,-12,-26,-41,-58,-78,-104,-2,-4,-6,-9,-14,-18,-23,-27,-30,-30,-28,-23,-19,-18,-17,-15,-6,11,37,65,91,106,103,79,41,5,-17,-30,-50,-76,-87,-63,-15,21,33,32,24,11,-1,-21,-72,0,-2,-5,-9,-14,-20,-27,-34,-39,-40,-35,-27,-20,-19,-26,-31,-25,-2,35,77,114,148,169,148,79,-2,-61,-84,-85,-94,-112,-103,-44,33,85,102,93,92,102,73,-24,3,1,-2,-7,-13,-22,-31,-42,-52,-56,-48,-29,-11,-11,-31,-58,-67,-40,11,61,123,203,256,235,120,-54,-170,-162,-81,-28,-58,-110,-87,27,126,138,137,174,202,157,26,6,5,3,-2,-11,-22,-34,-50,-72,-92,-85,-42,15,41,5,-75,-131,-123,-64,59,186,232,229,216,111,-79,-199,-134,19,87,15,-104,-121,-3,95,101,134,200,234,193,69,10,11,10,5,-4,-14,-20,-33,-79,-153,-195,-131,26,148,135,23,-112,-208,-113,93,184,114,81,111,82,-16,-83,-9,145,170,32,-121,-144,-63,-14,6,61,134,188,181,98,15,18,22,17,0,0,11,40,-24,-163,-278,-260,-64,173,283,229,-10,-160,-86,49,29,-67,-73,-2,74,98,82,113,199,167,-9,-153,-168,-140,-132,-112,-71,6,93,136,104,18,25,28,0,0,0,47,166,87,-95,-284,-347,-211,99,353,313,129,1,-27,-59,-124,-144,-158,-83,77,187,194,150,143,92,-61,-166,-174,-180,-194,-206,-201,-125,-15,66,73,20,28,0,0,0,0,0,262,188,-16,-269,-403,-321,-40,208,293,288,185,23,-136,-165,-120,-151,-110,60,201,211,106,23,-7,-80,-128,-112,-120,-165,-235,-264,-205,-110,-31,-1,18,25,27,0,0,0,72,214,156,-24,-236,-343,-307,-194,9,260,392,302,61,-129,-133,-76,-92,-89,24,147,155,36,-82,-97,-67,-31,28,38,-52,-183,-243,-215,-171,-142,-105,15,18,22,15,0,0,19,68,28,-94,-203,-232,-206,-169,-56,183,349,302,97,-81,-97,-38,-26,-59,2,95,86,-26,-152,-162,-56,89,196,207,97,-68,-160,-170,-190,-228,-209,10,11,11,6,-3,-12,-16,-28,-69,-121,-139,-124,-106,-60,13,92,181,199,97,-28,-68,-29,5,-18,2,78,56,-65,-185,-192,-57,157,306,306,196,48,-55,-102,-173,-263,-274,7,6,4,-1,-9,-18,-28,-43,-67,-90,-97,-83,-53,-10,44,82,87,75,52,17,-19,-34,-17,19,43,76,65,-49,-165,-180,-55,143,286,291,193,88,21,-33,-131,-246,-282,3,2,-1,-5,-11,-18,-27,-38,-51,-62,-65,-56,-34,-1,35,62,65,45,26,19,4,-19,-17,31,85,98,79,16,-77,-114,-47,74,155,156,91,37,30,16,-74,-192,-240,1,-1,-3,-7,-12,-18,-25,-32,-39,-44,-44,-36,-21,0,22,38,44,39,27,14,5,4,15,42,80,101,90,58,17,-18,-19,5,13,-17,-54,-51,-2,26,-31,-122,-169,-1,-2,-5,-8,-12,-16,-21,-26,-30,-32,-30,-24,-13,0,14,25,30,29,24,17,13,16,28,45,61,71,69,55,40,27,11,-16,-57,-106,-131,-102,-41,-7,-29,-73,-97,-2,-3,-5,-8,-11,-14,-18,-21,-23,-23,-21,-16,-9,0,9,17,21,22,20,18,18,21,28,38,46,49,46,37,26,15,2,-23,-60,-96,-110,-95,-67,-52,-54,-59,-50]],"mean":[-115,-122,-124,-121,-112,-99,-83,-65,-46,-29,-13,0,12,21,28,32,35,37,37,37,36,35,33,31,29,27,25,24,22,21,19,19,18,17,16,16,15,14,13,12,11,-132,-143,-148,-145,-133,-115,-94,-70,-48,-26,-8,8,21,31,37,42,44,45,44,43,41,39,37,35,33,31,29,28,26,24,22,22,21,20,18,17,17,17,14,12,12,-152,-170,-180,-177,-161,-136,-106,-76,-47,-21,1,19,34,44,50,54,55,54,53,51,49,46,44,42,41,38,35,33,32,29,26,23,23,23,20,17,18,18,16,13,12,-174,-204,-224,-223,-198,-159,-118,-80,-44,-12,15,36,51,62,67,70,70,69,67,65,62,60,56,51,49,46,41,36,33,32,28,23,22,23,21,17,17,18,17,14,11,-197,-248,-290,-294,-249,-184,-125,-74,-29,10,42,66,82,91,94,95,94,91,87,81,76,71,63,57,51,47,43,35,31,30,27,23,21,21,20,18,16,17,17,14,10,-211,-299,-395,-422,-295,-140,-63,-22,14,48,78,100,113,119,120,117,110,104,95,84,76,67,61,53,45,43,38,31,27,25,23,20,18,17,18,16,14,15,16,13,9,-198,-331,-556,-385,0,3,-24,-26,-3,30,64,92,108,115,114,107,99,89,80,73,59,53,50,40,34,33,27,22,20,17,15,15,14,12,13,13,11,12,13,11,8,-129,-256,-454,0,0,0,-42,-61,-30,1,30,52,65,70,66,65,62,50,48,46,34,30,29,22,18,17,13,9,9,7,6,7,7,6,8,8,7,9,9,7,6,0,0,0,0,0,0,0,2,1,-1,-3,-4,-5,-4,-2,0,2,4,6,6,5,3,2,0,-1,-2,-3,-5,-5,-4,-4,-2,-1,0,1,2,2,4,4,4,3,129,257,455,0,0,0,43,63,31,-3,-35,-60,-74,-77,-69,-64,-57,-41,-38,-35,-25,-24,-26,-21,-19,-21,-19,-18,-18,-16,-13,-12,-9,-7,-6,-5,-2,-1,-1,0,1,198,331,556,385,0,-3,24,27,3,-33,-69,-98,-115,-120,-116,-105,-94,-81,-71,-64,-52,-47,-47,-39,-35,-37,-33,-30,-29,-26,-22,-20,-16,-13,-13,-10,-6,-5,-5,-3,-1,212,299,395,422,295,140,63,21,-15,-50,-81,-104,-117,-121,-120,-114,-105,-98,-88,-77,-70,-63,-59,-52,-46,-46,-44,-38,-36,-33,-28,-25,-21,-18,-17,-14,-9,-8,-8,-5,-3,197,249,290,294,249,184,124,73,28,-12,-45,-69,-83,-91,-93,-92,-90,-86,-82,-76,-71,-67,-61,-56,-52,-50,-48,-42,-38,-37,-33,-26,-24,-22,-19,-15,-12,-11,-10,-7,-4,174,204,224,223,198,159,118,79,43,11,-16,-37,-52,-61,-66,-67,-67,-65,-63,-61,-59,-58,-55,-52,-51,-49,-45,-41,-38,-37,-32,-26,-24,-24,-20,-15,-13,-13,-11,-8,-6,152,170,179,177,161,135,105,75,46,20,-2,-20,-34,-43,-49,-52,-52,-51,-50,-48,-47,-45,-44,-43,-42,-41,-39,-37,-36,-33,-29,-26,-25,-23,-19,-15,-15,-14,-11,-8,-7,132,143,148,145,133,115,93,70,47,26,7,-9,-21,-30,-37,-40,-42,-43,-42,-41,-40,-38,-37,-36,-34,-33,-32,-31,-30,-27,-25,-24,-23,-20,-17,-15,-15,-13,-10,-8,-9,115,122,124,121,112,99,82,64,46,29,13,-1,-12,-20,-27,-31,-34,-35,-36,-35,-35,-34,-33,-32,-30,-29,-28,-26,-25,-23,-21,-20,-19,-17,-15,-14,-13,-11,-10,-9,-9],"runs":{"1":[[0.157,0.847],[0.179,0.835],[0.149,0.868],[0.171,0.528],[0.194,1.027]],"2":[[0.054,0.108],[0.056,0.098],[0.054,0.103],[0.055,0.111],[0.056,0.109]],"3":[[0.052,0.084],[0.052,0.084],[0.051,0.084],[0.051,0.083],[0.052,0.084]]},"early":[[0.087,0.319],[0.087,0.473]],"tE":80};

/* Wind-tunnel test of the NACA 0012: C. L. Ladson, NASA TM 4074 (1988), Reynolds number 6 million, M = 0.15, transition fixed with
   120 grit, as given by NASA's Turbulence Modeling Resource (file CLCD_Ladson_expdata.dat). [α in degrees, cl, cd]
   LADSON.all has all 18 points of the file. The file has two points at an angle of almost zero, −0.01° and +0.01°. The fits of the
   sections on data-driven methods take one point for each angle: LADSON has 17, without the one at +0.01°. */
const LADSON = (all => Object.assign(all.filter(q => q[0] !== 0.01), { all }))([[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [0.01, -0.0122, 0.00804], [2.15, 0.2236, 0.00823], [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175], [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628], [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519], [18.18, 1.1886, 0.25194], [19.25, 1.1888, 0.28015]]);

/* Drawing figures as SVG text. Needs no page, so the build draws every figure once (no script needed to read the page or to
   print it) and the browser draws it again when a value changes.
   Colors are names of the tokens in style.css. Points are [x, y] in units of the viewBox, y down.
   FIG.add(name, { w, h, label, specs, draw }) registers a figure: specs = its controls, draw(S) = the SVG text for the values S.
     a slider is { k, label, unit, min, max, step, v, dec }
   Scales: a field of colors has a colorKey with at least three labels, a set of arrows an arrowKey, a closed loop heads; the comments at
   these functions say how. A curve that is cut at the limit of its frame can show an arrowhead with its farthest value (say in frame().curve);
   never draw it as a flat line along the limit. Of a red and an orange curve in one frame the red one is DASHED, unless its name stands beside it.
   Only line, polyline, polygon, path, circle, rect and text are used: export.js redraws these on a canvas for the PDF. */
const FIG = (() => {
  const list = {}, { hypot, min, max, abs, ceil } = Math;
  const f = (x, d = 2) => (!isFinite(x) ? '—' : (abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace('-', '−'));
  const n1 = v => String(+(+v).toFixed(1)), xy = p => n1(p[0]) + ',' + n1(p[1]);
  const range = (a, b, s) => { const o = []; for (let v = ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(abs(v) < 1e-9 ? 0 : +v.toFixed(6)); return o; };
  const line = (a, b, c, w = 1.6, dash = '') => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" style="stroke:var(--${c})" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`;
  const poly = (pts, c, w = 1.6, dash = '') => `<polyline points="${pts.map(xy).join(' ')}" fill="none" style="stroke:var(--${c})" stroke-width="${w}" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
  const area = (pts, fill, stroke, w = 2) => `<polygon points="${pts.map(xy).join(' ')}" style="fill:var(--${fill});stroke:${stroke ? `var(--${stroke})` : 'none'}" stroke-width="${w}" stroke-linejoin="round"/>`;
  // text: cls = flab (label), axlab (axis), tick (number); at = start, middle or end; halo keeps it readable over lines
  const text = (p, s, { cls = 'flab', at = 'start', c = '', halo = false, turn = false } = {}) =>
    `<text ${turn ? `transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(-90)"` : `x="${n1(p[0])}" y="${n1(p[1])}"`} class="${cls}${halo ? ' halo' : ''}" text-anchor="${at}"${c && ` style="fill:var(--${c})"`}>${s}</text>`;
  const dot = (p, c, r = 5, open) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" style="${open ? `fill:var(--paper);stroke:var(--${c})` : `fill:var(--${c});stroke:none`}" stroke-width="1.8"/>`;
  const ring = (p, r, c, w = 1.6) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r)}" style="fill:none;stroke:var(--${c})" stroke-width="${w}"/>`;
  function arrow(a, b, c, w = 1.8, size = 0) {
    const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return '';
    const h = min(0.6 * L, size || 5 + 2.6 * w), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = [b[0] - 0.8 * h * u[0], b[1] - 0.8 * h * u[1]], s = 0.4 * h;
    return line(a, e, c, w) + area([b, [b[0] - h * u[0] - s * u[1], b[1] - h * u[1] + s * u[0]], [b[0] - h * u[0] + s * u[1], b[1] - h * u[1] - s * u[0]]], c);
  }
  // a key for the colors of a field, from low to high: a bar with its upper left corner at p; labels = [[i, text], ...] above it, i counts the borders
  // between the colors from 0 (i + 0.5 is the middle of color i); the title, quantity and unit, stands to its left. A color is a token or a CSS color
  const colorKey = (p, colors, labels, { w = 100, h = 7, title = '' } = {}) => { const d = w / colors.length; return colors.map((c, i) => `<rect x="${n1(p[0] + i * d)}" y="${n1(p[1])}" width="${n1(d + 0.2)}" height="${h}" style="fill:${/[(]/.test(c) ? c : `var(--${c})`};stroke:none"/>`).join('')
    + `<rect x="${n1(p[0])}" y="${n1(p[1])}" width="${n1(w)}" height="${h}" style="fill:none;stroke:var(--mach)" stroke-width="0.8"/>` + labels.map(([i, s]) => text([p[0] + i * d, p[1] - 4], s, { cls: 'tick', at: 'middle' })).join('') + (title && text([p[0] - 6, p[1] + h], title, { cls: 'axlab', at: 'end' })); };
  // the key of NU.field with the limit lim (colors = NU.tones()), its right end above the corner p of the field; without lim the numbers are shares of the largest value
  const fieldKey = (p, colors, lim = 1, title = '', w = 100) => { const s = f(0.9 * lim, lim === 1 ? 1 : 2); return colorKey([p[0] - w, p[1] - 9], colors, [[1, '−' + s], [5.5, '0'], [10, s]], { w, h: 6, title }); };
  const arrowKey = (p, L, s, c, w = 1.8, size = 0) => arrow(p, [p[0] + L, p[1]], c, w, size) + text([p[0] + L + 7, p[1] + 4], s, { cls: 'axlab', c, halo: true });      // an arrow as long as s says
  // heads that show the direction of a closed loop through the points l, at these parts of its length
  const heads = (l, c, at = [0.2, 0.7], size = 15) => { const d = [0]; l.forEach((q, i) => { if (i) d.push(d[i - 1] + hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1])); }); const all = d[d.length - 1];
    return all < 40 ? '' : at.map(k => { const i = max(1, d.findIndex(x => x >= k * all)), j = max(0, d.findIndex(x => x >= d[i] - size) - 1), b = l[i], a = l[j], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], g = 0.42 * size; return area([[b[0] + 2 * u[0], b[1] + 2 * u[1]], [b[0] - size * u[0] - g * u[1], b[1] - size * u[1] + g * u[0]], [b[0] - size * u[0] + g * u[1], b[1] - size * u[1] - g * u[0]]], c); }).join(''); };
  // an arrowhead at the point p of the limit of a frame, for a curve that goes on beyond it, with a text beside it (side 1 right, -1 left)
  const beyond = (p, up, s, c, side = 1) => { const k = up ? 1 : -1; return area([[p[0], p[1] + k], [p[0] - 5, p[1] + 12 * k], [p[0] + 5, p[1] + 12 * k]], c) + (s ? text([p[0] + 9 * side, p[1] + (up ? 14 : -6)], s, { cls: 'tick', c, halo: true, at: side < 0 ? 'end' : 'start' }) : ''); };
  const DASHED = '10 3 2 3';
  // axes with a grid: { x0, y0, w, h, xmin, xmax, ymin, ymax, xt, yt, fx, fy, xlab, ylab, dx }; returns X, Y and the SVG text
  function frame(o) {
    const X = v => o.x0 + (v - o.xmin) / (o.xmax - o.xmin) * o.w, Y = v => o.y0 + o.h - (v - o.ymin) / (o.ymax - o.ymin) * o.h; let s = '';
    o.xt.forEach(v => { s += line([X(v), o.y0], [X(v), o.y0 + o.h], 'line', 1) + text([X(v), o.y0 + o.h + 17], o.fx ? o.fx(v) : v, { cls: 'tick', at: 'middle' }); });
    o.yt.forEach(v => { s += line([o.x0, Y(v)], [o.x0 + o.w, Y(v)], 'line', 1) + text([o.x0 - 7, Y(v) + 4], o.fy ? o.fy(v) : v, { cls: 'tick', at: 'end' }); });
    s += `<rect x="${o.x0}" y="${o.y0}" width="${o.w}" height="${o.h}" style="fill:none;stroke:var(--muted)" stroke-width="1"/>`;
    if (o.xlab) s += text([o.x0 + o.w / 2, o.y0 + o.h + 35], o.xlab, { cls: 'axlab', at: 'middle' });
    if (o.ylab) s += text([o.x0 - (o.dx || 36), o.y0 + o.h / 2], o.ylab, { cls: 'axlab', at: 'middle', turn: true });
    if (o.ymin < 0 && o.ymax > 0) s += line([o.x0, Y(0)], [o.x0 + o.w, Y(0)], 'mach', 1.2);
    // a curve through values [x, y], cut off at the limits of the plot; say(y) = the text at an arrowhead where it leaves them, for the farthest value y on that side
    const curve = (l, c, w = 2.4, dash = '', say = null) => {
      const { ymin: lo, ymax: hi } = o, out = q => !(q[1] <= hi && q[1] >= lo); let part = [], r = '';
      const go = () => { if (part.length > 1) r += poly(part, c, w, dash); part = []; };
      const edge = (a, b) => { const y = b[1] > hi ? hi : lo, t = isFinite(b[1]) ? (y - a[1]) / (b[1] - a[1]) : 1; return [X(a[0] + t * (b[0] - a[0])), Y(y)]; };
      l.forEach((q, i) => { const p = l[i - 1]; if (!out(q)) { if (p && out(p)) part.push(edge(q, p)); part.push([X(q[0]), Y(q[1])]); } else { if (p && !out(p)) part.push(edge(p, q)); go(); } }); go();
      if (say) [1, -1].forEach(k => { const far = q => (k > 0 ? q[1] > hi : q[1] < lo), i = l.findIndex((q, i) => far(q) !== (i > 0 && far(l[i - 1])) && i > 0); if (i < 1) return; const a = far(l[i]) ? l[i - 1] : l[i], b = far(l[i]) ? l[i] : l[i - 1], y = l.filter(far).reduce((m, q) => (k * q[1] > k * m ? q[1] : m), k > 0 ? hi : lo), p = edge(a, b); r += beyond(p, k > 0, say(y), c, p[0] > o.x0 + 0.6 * o.w ? -1 : 1); });
      return r;
    };
    return { X, Y, svg: s, curve };
  }
  // rows of values: [[name, value, color], ...] from (x, y) down, the value ends at x + w
  const rows = (x, y, w, l, step = 24) => l.map(([name, v, c], i) => text([x, y + i * step], name, { cls: 'rowq' }) + text([x + w, y + i * step], v, { cls: 'rowa', at: 'end', c }) + line([x, y + i * step + 7], [x + w, y + i * step + 7], 'line', 1)).join('');
  const initial = name => Object.fromEntries((list[name].specs || []).map(s => [s.k, s.v]));
  return { list, add: (name, o) => { list[name] = o; }, initial, svg: (name, S) => list[name].draw({ ...initial(name), ...S }), f, range, line, poly, area, text, dot, ring, arrow, colorKey, fieldKey, arrowKey, heads, beyond, DASHED, frame, rows, max };
})();

/* Figures of the section on autoencoders. Uses fig.js (FIG), numerics.js (NU), net.js (NET), code.js (CODE) and ladson.js (LADSON). */
(() => {
  const { f, line, area, text, dot, frame, rows, add, fieldKey } = FIG, { sqrt, max, min, abs, cos, sin, PI, tanh, atan2 } = Math, C = CODE, L = (a, b, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), hold = g => { let v = null; return () => v || (v = g()); };
  // the drag polar of the NACA 0012 up to 17 degrees, both coefficients with mean 0 and variance 1
  const scaled = D => { const n = D.length, m = [0, 1].map(k => D.reduce((s, x) => s + x[k], 0) / n), s = [0, 1].map(k => sqrt(D.reduce((a, x) => a + (x[k] - m[k]) ** 2, 0) / n)); return { m, s, X: D.map(x => [0, 1].map(k => (x[k] - m[k]) / s[k])) }; }, POLAR = scaled(LADSON.slice(0, 15).map(q => [q[1], q[2]])), ANG = LADSON.slice(0, 15).map(q => q[0]), RING = Array.from({ length: 40 }, (_, i) => [cos(i * PI / 20) * Math.SQRT2, sin(i * PI / 20) * Math.SQRT2]), ARC = scaled(L(-2, 2, 40).map(t => [t, t * t])).X, SETS = [POLAR.X, RING, ARC];
  const learn = (X, h, seed, n = 150) => { const m = NET.make(2, h, 1, seed), loss = NET.train(m, X, n); return { m, loss, e: sqrt(NET.loss(m, X) / 2) }; }, flat = X => { const G = [0, 1].map(i => [0, 1].map(j => X.reduce((s, x) => s + x[i] * x[j], 0) / X.length)), E = NU.symmetric(G), u = E.V.map(r => r[0]); return { u, e: sqrt(E.l[1] / 2), of: x => { const z = u[0] * x[0] + u[1] * x[1]; return [z * u[0], z * u[1]]; } }; };
  const curve = (m, X, more = 0.06) => { const z = X.map(x => NET.encode(m, x)[0]), a = min(...z), b = max(...z), w = b - a; return L(a - more * w, b + more * w, 240).map(q => NET.decode(m, [q])); }, box = o => frame({ xmin: -2.2, xmax: 2.2, ymin: -2.2, ymax: 2.6, xt: [-2, -1, 0, 1, 2], yt: [-2, -1, 0, 1, 2], fx: v => f(v, 0), fy: v => f(v, 0), dx: 26, ...o }), trail = (F, P, c, w, dash) => { let s = '', part = []; const [a, b] = [F.X(-2.2), F.X(2.2)], [t, d] = [F.Y(2.6), F.Y(-2.2)], ok = p => F.X(p[0]) >= a && F.X(p[0]) <= b && F.Y(p[1]) >= t && F.Y(p[1]) <= d; [...P, null].forEach(p => { if (p && ok(p)) part.push(p); else { if (part.length > 1) s += F.curve(part, c, w, dash); part = []; } }); return s; };
  const polar = hold(() => { const q = learn(POLAR.X, 2, 1, 300), z = POLAR.X.map(x => NET.encode(q.m, x)[0]), up = z[14] > z[0] ? 1 : -1; return { ...q, z: z.map(v => up * v), pod: flat(POLAR.X) }; });

  add('polar', { w: 704, h: 300, label: 'Left: fifteen points of a drag polar in scaled lift and drag. A straight line, the best single POD mode, misses the bend. The curve of an autoencoder with one code follows the points. Right: the code of each point against the angle of attack rises steadily, almost along a line.', draw() {
    const P = polar(), F = box({ x0: 54, y0: 26, w: 300, h: 214, xlab: 'lift coefficient, scaled', ylab: 'drag coefficient, scaled' }), lo = min(...P.z), hi = max(...P.z), Q = frame({ x0: 428, y0: 26, w: 256, h: 214, xmin: -5, xmax: 18, ymin: -0.1, ymax: 1.1, xt: [-5, 0, 5, 10, 15], yt: [0, 0.5, 1], fx: v => f(v, 0), fy: v => f(v, 1), xlab: 'angle of attack, degrees', dx: 30 }), u = P.pod.u;
    return text([54, 16], 'one POD mode', { c: 'exp' }) + text([160, 16], 'autoencoder, one code', { c: 'accent' }) + F.svg + trail(F, L(-4, 4).map(q => [q * u[0], q * u[1]]), 'exp', 2, '6 4') + trail(F, curve(P.m, POLAR.X), 'accent', 2.6) + POLAR.X.map(x => dot([F.X(x[0]), F.Y(x[1])], 'ink', 4)).join('') + text([428, 16], 'code z, from 0 to 1', { cls: 'state' }) + Q.svg + P.z.map((v, i) => dot([Q.X(ANG[i]), Q.Y((v - lo) / (hi - lo))], 'accent', 4.4)).join(''); } });

  add('net', { w: 704, h: 230, label: 'The network: inputs x on the left, a hidden layer with tanh, the narrow code z in the middle, a second hidden layer, and the outputs on the right that should equal the inputs. The left half is the encoder, the right half the decoder.', draw() {
    const cols = [[90, 6, 'ink'], [225, 5, 'mach'], [352, 2, 'accent'], [479, 5, 'mach'], [614, 6, 'ink']], at = (n, i) => 106 + (i - (n - 1) / 2) * 30; let s = ''; for (let k = 0; k < 4; k++) for (let i = 0; i < cols[k][1]; i++) for (let j = 0; j < cols[k + 1][1]; j++) s += line([cols[k][0], at(cols[k][1], i)], [cols[k + 1][0], at(cols[k + 1][1], j)], 'mach', 0.7); cols.forEach(([x, n, c]) => { for (let i = 0; i < n; i++) s += dot([x, at(n, i)], c, 8); });
    return s + text([90, 208], 'data x', { at: 'middle' }) + text([225, 208], 'tanh', { at: 'middle', c: 'mach' }) + text([352, 208], 'code z', { at: 'middle', c: 'accent' }) + text([479, 208], 'tanh', { at: 'middle', c: 'mach' }) + text([614, 208], 'rebuilt data', { at: 'middle' }) + text([158, 16], 'encoder e', { at: 'middle', cls: 'state' }) + text([546, 16], 'decoder d', { at: 'middle', cls: 'state' }); } });

  // every second point of the polar for training, the others for the test: medians over nine starts; tools/numbers/autoencoders.js computes them again
  const FIT = [[1, 0.342, 0.267], [2, 0.019, 0.051], [3, 0.014, 0.060], [4, 0.014, 0.065], [6, 0.001, 0.078], [8, 0.001, 0.074], [10, 0.001, 0.072]];
  const half = hold(() => { const X = POLAR.X.filter((_, i) => i % 2 === 0); return [2, 8].map(h => { const m = NET.make(2, h, 1, 2); NET.train(m, X, 200); return { m, X }; }); });
  add('fit', { w: 704, h: 280, label: 'Left: training error and test error against the number of hidden units. The training error falls to almost zero, the test error is smallest with two units and then grows. Right: with eight units the curve passes exactly through the eight training points and bends between them.', draw() {
    const F = frame({ x0: 60, y0: 28, w: 270, h: 196, xmin: 1, xmax: 10, ymin: 0, ymax: 0.12, xt: [2, 4, 6, 8, 10], yt: [0, 0.03, 0.06, 0.09, 0.12], fx: v => f(v, 0), fy: v => f(v, 2), xlab: 'hidden units h', dx: 36 }), Q = box({ x0: 400, y0: 28, w: 286, h: 196, xlab: 'lift coefficient, scaled' }), g = k => FIT.map(q => [q[0], min(0.12, q[k])]), H = half()[1];
    return text([60, 16], 'error:', {}) + text([104, 16], 'training points', { c: 'exp' }) + text([208, 16], 'test points', { c: 'accent' }) + F.svg + F.curve(g(1), 'exp', 2.2, '6 4') + F.curve(g(2), 'accent', 2.4) + FIT.slice(1).map(q => dot([F.X(q[0]), F.Y(q[1])], 'exp', 3.6) + dot([F.X(q[0]), F.Y(q[2])], 'accent', 3.6)).join('') + text([400, 16], '8 hidden units, trained on the black points', { cls: 'state' }) + Q.svg + trail(Q, curve(H.m, H.X, 0.02), 'accent', 2.2) + POLAR.X.map((x, i) => dot([Q.X(x[0]), Q.Y(x[1])], i % 2 ? 'mach' : 'ink', 4, !!(i % 2))).join(''); } });

  add('live', { w: 704, h: 370, label: 'Points in the plane and the curve of a small autoencoder with one code after a chosen number of training steps, and the error during the training.',
    specs: [{ k: 'd', label: 'Data: 1 polar, 2 ring, 3 arc', unit: '', min: 1, max: 3, step: 1, v: 1, dec: 0 }, { k: 'h', label: 'Hidden units', unit: '', min: 1, max: 8, step: 1, v: 3, dec: 0 }, { k: 'n', label: 'Training steps', unit: '', min: 0, max: 150, step: 1, v: 150, dec: 0 }, { k: 's', label: 'Random start', unit: '', min: 1, max: 9, step: 1, v: 1, dec: 0 }],
    draw(V) { const X = SETS[V.d - 1], q = learn(X, V.h, V.s, V.n), F = box({ x0: 40, y0: 16, w: 320, h: 270 }), top = q.loss.map((v, i) => [i, Math.log10(max(1e-3, sqrt(v / 2)))]), Q = frame({ x0: 440, y0: 16, w: 246, h: 150, xmin: 0, xmax: 150, ymin: -3, ymax: 1, xt: [0, 50, 100, 150], yt: [-3, -2, -1, 0, 1], fx: v => f(v, 0), fy: v => ['0.001', '0.01', '0.1', '1', '10'][v + 3], xlab: 'training step', ylab: 'error', dx: 38 }), p = flat(X); return F.svg + trail(F, curve(q.m, X), 'accent', 2.4) + X.map(x => dot([F.X(x[0]), F.Y(x[1])], 'ink', 3.4)).join('') + Q.svg + (top.length > 1 ? Q.curve(top.map(t => [t[0], min(1, t[1])]), 'accent', 2.2) : '') + rows(440, 238, 246, [['Error, autoencoder', f(q.e, 3), 'accent'], ['Error, one POD mode', f(p.e, 3), 'exp'], ['Weights', String(q.m.p.length)], ['Data, numbers', String(2 * X.length)]], 30); } });

  // the wake: A = POD coefficients of the snapshots, error in parts of the fluctuation, from the odd snapshots unless train is set
  const run = a => { const u = a.map(v => v / C.sc), g = (W, b, x) => W.map((r, i) => NU.dot(r, x) + b[i]); const z = g(C.W2, C.b2, g(C.W1, C.b1, u).map(tanh)); return { z, a: g(C.W4, C.b4, g(C.W3, C.b3, z).map(tanh)).map(v => v * C.sc) }; }, out = hold(() => C.A.map(run)), cut = (a, k) => a.map((v, i) => (i < k ? v : 0)), miss = (get, use) => { let e = 0, s = 0; C.A.forEach((a, i) => { if (!use(i)) return; const b = get(i); a.forEach((v, j) => { e += (v - b[j]) ** 2; s += v * v; }); e += C.rest[i]; s += C.rest[i]; }); return sqrt(e / s); }, odd = i => i % 2 === 1, even = i => i % 2 === 0, pod = hold(() => Array.from({ length: 12 }, (_, k) => miss(i => cut(C.A[i], k + 1), odd)));
  add('wake', { w: 704, h: 310, label: 'Left: error of the rebuilt flow against the number of numbers kept. POD falls slowly, from 46 percent with two numbers to 9 percent with ten. The autoencoder reaches 10 percent with two numbers. With one number it learns the training snapshots but fails on the others. Right: the two codes over time, a spiral from the center to a ring.', draw() {
    const F = frame({ x0: 60, y0: 28, w: 300, h: 216, xmin: 0.5, xmax: 12.5, ymin: 0, ymax: 1, xt: [1, 2, 4, 6, 8, 10, 12], yt: [0, 0.2, 0.4, 0.6, 0.8, 1], fx: v => f(v, 0), fy: v => f(100 * v, 0), xlab: 'numbers kept for each snapshot', dx: 32 }), mid = (c, k) => C.runs[c].map(q => q[k]).sort((a, b) => a - b)[2], P = frame({ x0: 446, y0: 28, w: 216, h: 216, xmin: -2, xmax: 2, ymin: -2, ymax: 2, xt: [-1, 0, 1], yt: [-1, 0, 1], fx: v => f(v, 0), fy: v => f(v, 0), xlab: 'code z₁', ylab: 'code z₂', dx: 26 }), Z = out().map(q => q.z);
    return text([60, 16], 'error, percent:', {}) + text([160, 16], 'POD', { c: 'exp' }) + text([196, 16], 'autoencoder', { c: 'accent' }) + F.svg + F.curve(pod().map((e, i) => [i + 1, e]), 'exp', 2.2) + pod().map((e, i) => dot([F.X(i + 1), F.Y(e)], 'exp', 3.6)).join('') + [1, 2, 3].map(c => dot([F.X(c), F.Y(mid(c, 1))], 'accent', 6)).join('') + dot([F.X(1), F.Y(mid(1, 0))], 'accent', 5, true) + text([F.X(1) + 10, F.Y(mid(1, 0)) + 5], 'training', { c: 'accent' }) + text([446, 16], 'the flow as a point z(t)', { cls: 'state' }) + P.svg + P.curve(Z, 'accent', 1.2) + Z.filter((_, i) => i % 2).map(z => dot([P.X(z[0]), P.Y(z[1])], 'accent', 2)).join('') + dot([P.X(Z[0][0]), P.Y(Z[0][1])], 'ink', 4.5); } });

  const grid = a => C.mean.map((v, q) => { let s = v / 1000; for (let j = 0; j < 12; j++) s += a[j] * C.modes[j][q] / 1e4; return s; }), pic = (x0, y0, k, g, lim) => fieldKey([x0 + 10 * k, y0], NU.tones(), lim, '', 84) + NU.field(g, C.nx, C.ny, (i, j) => [x0 + i * k / 4, y0 + 4 * k - j * k / 4], lim) + `<circle cx="${x0 + k}" cy="${y0 + 2 * k}" r="${k / 2}" style="fill:var(--paper);stroke:var(--ink)" stroke-width="1.4"/><rect x="${x0}" y="${y0}" width="${10 * k}" height="${4 * k}" style="fill:none;stroke:var(--muted)" stroke-width="1"/>`, NOW = 71;
  add('fields', { w: 704, h: 330, label: 'Cross-flow velocity behind the cylinder at one time of the growth. The flow, the autoencoder with two codes, POD with two modes and POD with ten modes. The autoencoder is hard to tell from the flow; two modes give a different spacing and strength of the vortices.', draw() {
    const a = C.A[NOW], b = out()[NOW].a, e = k => miss(i => (k ? cut(C.A[i], k) : out()[i].a), i => i === NOW), S = [['The flow', a, ''], [`Autoencoder, 2 numbers: error ${f(100 * e(0), 0)}%`, b, 'accent'], [`POD, 2 numbers: error ${f(100 * e(2), 0)}%`, cut(a, 2), 'exp'], [`POD, 10 numbers: error ${f(100 * e(10), 0)}%`, cut(a, 10), 'exp']]; return S.map(([t, q, c], i) => { const x0 = 20 + 350 * (i % 2), y0 = 26 + 160 * (i >> 1); return text([x0, y0 - 9], t, { cls: 'state', c }) + pic(x0, y0, 31.5, grid(q), 0.7); }).join(''); } });

  // one code for a ring: the code as a function of the position on the ring
  const ring = hold(() => { const q = learn(RING, 5, 13, 300); return { ...q, all: L(0, 2 * PI, 720).map(t => { const x = [cos(t) * Math.SQRT2, sin(t) * Math.SQRT2], z = NET.encode(q.m, x)[0], y = NET.decode(q.m, [z]); return { t: t * 180 / PI, z, e: Math.hypot(y[0] - x[0], y[1] - x[1]), y }; }) }; });
  add('ring', { w: 704, h: 290, label: 'Left: forty points on a circle and the curve of an autoencoder with one code. The curve covers the circle but has two ends. Right: the code against the position on the circle rises steadily and jumps back at one place; the error is large only there.', draw() {
    const R = ring(), F = box({ x0: 40, y0: 28, w: 236, h: 212, ymin: -2.2, ymax: 2.2 }), z = R.all.map(q => q.z), lo = min(...z), hi = max(...z), P = frame({ x0: 350, y0: 28, w: 336, h: 212, xmin: 0, xmax: 360, ymin: 0, ymax: 3, xt: [0, 90, 180, 270, 360], yt: [0, 1, 2, 3], fx: v => f(v, 0), fy: v => f(v, 0), xlab: 'position on the ring (phase of shedding), degrees', dx: 24 }), G = { ...F }; return text([40, 16], 'the curve has two ends', { cls: 'state' }) + F.svg + trail(G, curve(R.m, RING, 0), 'accent', 2.6) + RING.map(x => dot([F.X(x[0]), F.Y(x[1])], 'ink', 3)).join('') + text([350, 16], 'code z, scaled', { c: 'accent' }) + text([458, 16], 'distance to the ring point', { c: 'comp' }) + P.svg + P.curve(R.all.map(q => [q.t, 3 * (q.z - lo) / (hi - lo)]), 'accent', 2.2) + P.curve(R.all.map(q => [q.t, min(3, q.e)]), 'comp', 2.2, '6 4'); } });

  FIG.ae = { POLAR, ANG, RING, ARC, SETS, learn, flat, polar, FIT, half, run, out, cut, miss, odd, even, pod, NOW, grid, ring };
})();

/* From "ml-to-genai" by Sabit Ekin, https://github.com/sabit-ekin/ml-to-genai (js/ink-shapes.js), unchanged below this notice.
   Copyright (c) Sabit Ekin. MIT License; the full text is in THIRD-PARTY.md. */
/* Shapes for the pen (js/ink.js): recognize a hand-drawn line, arc, straight or curved arrow, square, rectangle, triangle, four-sided figure,
   circle or ellipse, and resize or move the clean version. Pure geometry: no page, no drawing.
   Tested by `node tools/test_ink_shapes.js`.
   A shape is one of
     { k: 'line',  a, b }            two end points
     { k: 'arrow', a, b, h }         the head is at b; h = length of its two short lines
     { k: 'arc',   a, b, s, h? }     part of a circle from a to b; s = its height over the chord a-b, divided by the chord
                                     (the sign is the side); with h a curved arrow
     { k: 'rect' | 'ellipse', c, r: [half width, half height], t: angle }
     { k: 'poly',  p: [points], t? } 3 or 4 corners; t = how far it was turned since it was drawn
   in any unit of length: scale() changes the unit. */
(function (root) {
  'use strict';
  const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
  const deg = d => d * PI / 180;
  const rot = (p, t) => [p[0] * cos(t) - p[1] * sin(t), p[0] * sin(t) + p[1] * cos(t)];
  const bounds = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [min(...x), min(...y), max(...x), max(...y)]; };
  function segDist(q, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 ? max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2)) : 0;
    return hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy);
  }
  const pathLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
  function resample(p, n) {   // n points at equal distances along the stroke
    const step = pathLen(p) / (n - 1), out = [p[0]];
    let need = step, a = p[0];
    for (let i = 1; i < p.length;) {
      const d = dist(a, p[i]);
      if (d >= need && d > 0) { a = [a[0] + (p[i][0] - a[0]) * need / d, a[1] + (p[i][1] - a[1]) * need / d]; out.push(a); need = step; }
      else { need -= d; a = p[i]; i++; }
    }
    while (out.length < n) out.push(p[p.length - 1]);
    return out.slice(0, n);
  }

  /* ---------- lines and arrows ---------- */
  // Level b with a when the line is within `tol` degrees of horizontal or vertical.
  function level(a, b, tol) {
    const dx = abs(b[0] - a[0]), dy = abs(b[1] - a[1]), t = Math.tan(deg(tol));
    return dy < dx * t ? [b[0], a[1]] : dx < dy * t ? [a[0], b[1]] : b;
  }
  const bend = (p, a, b) => max(...p.map(q => segDist(q, a, b))) / (dist(a, b) || 1);
  function asLine(p) {
    const a = p[0], b = p[p.length - 1], d = dist(a, b);
    return d > 0 && pathLen(p) < 1.15 * d && bend(p, a, b) < 0.075 ? { k: 'line', a, b: level(a, b, 5) } : null;
  }
  // The arc from a to b as n points; s as above (0 = straight).
  function curve(a, b, s, n) {
    const d = dist(a, b) || 1e-9, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (abs(s) < 1e-4) return [a, b];
    const S = abs(s) * d, r = (d * d / 4 + S * S) / (2 * S), phi = 2 * Math.atan(2 * abs(s)), side = Math.sign(s);
    return Array.from({ length: n }, (_, i) => {
      if (!i) return a;
      if (i === n - 1) return b;
      const t = -phi + 2 * phi * i / (n - 1), x = r * sin(t), y = side * (S - r + r * cos(t));
      return [m[0] + u[0] * x - u[1] * y, m[1] + u[1] * x + u[0] * y];
    });
  }
  const toPath = (q, o) => { let v = Infinity; for (let i = 1; i < o.length; i++) v = min(v, segDist(q, o[i - 1], o[i])); return v; };
  function asArc(p) {
    p = resample(p, 48);
    const a = p[0], b = p[47], d = dist(a, b), len = pathLen(p);
    if (d < 0.12 * len) return null;
    const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    let s0 = 0;
    for (const q of p) { const v = ((q[1] - a[1]) * u[0] - (q[0] - a[0]) * u[1]) / d; if (abs(v) > abs(s0)) s0 = v; }
    if (abs(s0) < 0.06) return null;
    let best = null;
    for (let f = 0.76; f <= 1.13; f += 0.04) {
      const o = curve(a, b, s0 * f, 25), e = p.map(q => toPath(q, o)), err = mean(e);
      if (!best || err < best.err) best = { err, far: max(...e), s: s0 * f, len: pathLen(o) };
    }
    const [x0, y0, x1, y1] = bounds(p), size = hypot(x1 - x0, y1 - y0);
    if (best.err > 0.035 * size || best.far > 0.1 * size || len > 1.15 * best.len) return null;
    return { k: 'arc', a, b: level(a, b, 5), s: best.s };
  }
  // What an arrow head can be added to: a line or an arc drawn by hand.
  const stem = p => (p.length < 3 ? null : asLine(resample(p, 72)) || asArc(p));
  // Unit direction in which the shape arrives at b.
  function arrive(s, back) {
    const o = s.s ? curve(s.a, s.b, s.s, 49) : [s.a, s.b];
    let i = o.length - 2; while (i > 0 && dist(o[i], s.b) < back) i--;
    const d = dist(o[i], s.b) || 1;
    return [(s.b[0] - o[i][0]) / d, (s.b[1] - o[i][1]) / d];
  }
  const flip = s => Object.assign({}, s, { a: s.b, b: s.a }, s.s ? { s: -s.s } : {});
  // One stroke: an arc, a sharp turn, then the head drawn around its end.
  function asCurvedArrow(p) {
    const n = 120, k = 3;
    p = resample(p, n);
    for (let i = Math.round(n * 0.45); i < n - k; i++) {
      const v = [p[i][0] - p[i - k][0], p[i][1] - p[i - k][1]], w = [p[i + k][0] - p[i][0], p[i + k][1] - p[i][1]];
      if (v[0] * w[0] + v[1] * w[1] > -0.1 * hypot(...v) * hypot(...w)) continue;
      // the sharpest point of this turn
      let t = i, c = 2;
      for (let j = i; j < min(i + 2 * k, n - k); j++) {
        const x = [p[j][0] - p[j - k][0], p[j][1] - p[j - k][1]], y = [p[j + k][0] - p[j][0], p[j + k][1] - p[j][1]];
        const q = (x[0] * y[0] + x[1] * y[1]) / (hypot(...x) * hypot(...y) || 1);
        if (q < c) { c = q; t = j; }
      }
      // a shaky hand rounds the tip: look for it a little before and after too
      for (const j of [t, t - 1, t + 1, t - 2, t + 2, t - 4, t + 4, t - 7, t - 10]) {
        const arc = j < n - k && asArc(p.slice(0, j + 1));
        if (!arc) continue;
        const L = pathLen(p.slice(0, j + 1)), h = headAt(p.slice(j + 1), p[j], arrive(arc, 0.12 * L), L, 0.12);
        if (h) return Object.assign(arc, { h });
      }
      return null;
    }
    return null;
  }
  // The length of the head's short lines when q (points) is a head at tip for a shaft of length L arriving along u, or 0.
  function headAt(pts, tip, u, L, even = 0.25) {
    let left = 0, right = 0, back = 0, reach = 0;
    for (const q of pts) {
      const v = [q[0] - tip[0], q[1] - tip[1]], along = v[0] * u[0] + v[1] * u[1], side = v[0] * u[1] - v[1] * u[0];
      if (along > 0.14 * L || hypot(...v) > 0.62 * L) return 0;
      left = max(left, side); right = max(right, -side); back = max(back, -along); reach = max(reach, hypot(...v));
    }
    const big = max(left, right), small = min(left, right);
    // a short line on both sides of the shaft (one side only is a "1" or a tick)
    if (big < 0.03 * L || back < 0.03 * L || big < 3 || small < even * big) return 0;
    if (small < 0.25 * big && reach > 0.35 * L) return 0;   // uneven and long: the tail of a "y"
    return min(reach, 0.4 * L);
  }
  // One stroke: a straight shaft, then the head drawn around its end.
  function asArrow(p) {
    const a = p[0], d = p.map(q => dist(a, q)), far = max(...d), n = p.length;
    let i = d.findIndex((v, j) => v > 0.88 * far && v >= max(...d.slice(j, j + 5)));
    if (i < n * 0.3 || i > n - 4) return null;
    const tip = p[i], L = d[i];
    if (bend(p.slice(0, i + 1), a, tip) > 0.08) return null;
    const h = headAt(p.slice(i + 1), tip, [(tip[0] - a[0]) / L, (tip[1] - a[1]) / L], L);
    return h ? { k: 'arrow', a, b: level(a, tip, 5), h } : null;
  }
  // Two strokes: a "v" whose point sits on the end of a line or an arc drawn just before.
  function arrowHead(p, line) {
    if (p.length < 3 || !line) return null;
    p = resample(p, 32);
    const L = pathLen(line.s ? curve(line.a, line.b, line.s, 25) : [line.a, line.b]), chord = [p[0], p[31]];
    let i = 0, best = 0;
    p.forEach((q, j) => { const v = segDist(q, ...chord); if (v > best) { best = v; i = j; } });
    if (i < 6 || i > 25 || pathLen(p) > 1.5 * L || bend(p.slice(0, i + 1), p[0], p[i]) > 0.2 || bend(p.slice(i), p[i], p[31]) > 0.2) return null;
    const h = (dist(p[0], p[i]) + dist(p[31], p[i])) / 2, near = max(0.6 * h, 0.12 * L);
    const s = dist(p[i], line.b) <= dist(p[i], line.a) ? line : flip(line);
    if (dist(p[i], s.b) > near) return null;
    // both short lines point back along the shaft
    const u = arrive(s, h);
    if (chord.some(q => (q[0] - p[i][0]) * u[0] + (q[1] - p[i][1]) * u[1] > -0.2 * h)) return null;
    return Object.assign({}, s, { k: s.s ? 'arc' : 'arrow', h: min(h, 0.4 * L) });
  }

  /* ---------- closed shapes ---------- */
  const polyErr = (p, c) => mean(p.map(q => min(...c.map((v, i) => segDist(q, v, c[(i + 1) % c.length])))));
  function boxFit(p, kind, t) {   // the box at angle t around the points, and how far the points are from its outline
    const q = p.map(v => rot(v, -t)), [x0, y0, x1, y1] = bounds(q);
    const r = [(x1 - x0) / 2, (y1 - y0) / 2], m = [(x0 + x1) / 2, (y0 + y1) / 2];
    if (min(...r) <= 0) return { err: Infinity };
    const err = kind === 'rect' ? polyErr(q, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
      : mean(q.map(v => { const X = v[0] - m[0], Y = v[1] - m[1], f = hypot(X / r[0], Y / r[1]) || 1e-9; return abs(1 - 1 / f) * hypot(X, Y); }));
    return { err, k: kind, c: rot(m, t), r, t };
  }
  function bestBox(p, kind, size) {
    const flat = boxFit(p, kind, 0);
    let best = flat;
    for (let d = -42; d <= 45; d += 3) { const f = boxFit(p, kind, deg(d)); if (f.err < best.err) best = f; }
    // upright unless the tilt is clear
    const f = abs(best.t) <= deg(9) || flat.err < best.err * 1.25 + 0.004 * size ? flat : best;
    const [w, h] = f.r;
    if (max(w, h) / min(w, h) < 1.17) { f.r = [(w + h) / 2, (w + h) / 2]; if (kind === 'ellipse') f.t = 0; }   // a square, a circle
    return f;
  }
  const area = (a, b, c) => abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  // The largest triangle and the largest four-sided figure with corners on the stroke.
  function inscribed(p) {
    const n = p.length;
    let tri = null, A3 = 0, quad = null, A4 = 0;
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      let one = 0, a1 = 0, two = 0, a2 = 0;
      for (let j = i + 1; j < k; j++) { const s = area(p[i], p[j], p[k]); if (s > a1) { a1 = s; one = j; } }
      for (let j = k + 1; j < n + i; j++) { const s = area(p[i], p[j % n], p[k]); if (s > a2) { a2 = s; two = j % n; } }
      if (a1 > A3) { A3 = a1; tri = [p[i], p[one], p[k]]; }
      if (a1 && a2 && a1 + a2 > A4) { A4 = a1 + a2; quad = [p[i], p[one], p[k], p[two]]; }
    }
    return { tri, quad };
  }
  function tidyTri(c) {   // a level base, then an upright side or a centered top
    c = c.map(q => q.slice());
    for (let i = 0; i < 3; i++) {
      const a = c[i], b = c[(i + 1) % 3], t = c[(i + 2) % 3], w = abs(a[0] - b[0]);
      if (abs(a[1] - b[1]) > w * Math.tan(deg(9))) continue;
      a[1] = b[1] = (a[1] + b[1]) / 2;
      const m = (a[0] + b[0]) / 2, H = abs(t[1] - a[1]);
      if (abs(t[0] - m) < 0.12 * w) t[0] = m;
      else [a, b].forEach(q => { if (abs(t[0] - q[0]) < H * Math.tan(deg(8))) t[0] = q[0]; });
      return c;
    }
    for (let i = 0; i < 3; i++) {   // no level side: an upright one
      const a = c[i], b = c[(i + 1) % 3], t = c[(i + 2) % 3], h = abs(a[1] - b[1]);
      if (abs(a[0] - b[0]) > h * Math.tan(deg(9))) continue;
      a[0] = b[0] = (a[0] + b[0]) / 2;
      const m = (a[1] + b[1]) / 2;
      if (abs(t[1] - m) < 0.12 * h) t[1] = m;
      return c;
    }
    return c;
  }
  function tidyQuad(c) {
    c = c.map(q => q.slice());
    const flat = (a, b) => abs(a[1] - b[1]) < abs(a[0] - b[0]) * Math.tan(deg(11)), up = (a, b) => abs(a[0] - b[0]) < abs(a[1] - b[1]) * Math.tan(deg(11));
    const [p, q, r, s] = c;
    if ((flat(p, r) && up(q, s)) || (up(p, r) && flat(q, s))) {   // a diamond: its diagonals are level and upright
      const [x0, y0, x1, y1] = bounds(c), X = (x0 + x1) / 2, Y = (y0 + y1) / 2;
      return [[X, y0], [x1, Y], [X, y1], [x0, Y]];
    }
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4];
      if (abs(a[1] - b[1]) < abs(a[0] - b[0]) * Math.tan(deg(8))) a[1] = b[1] = (a[1] + b[1]) / 2;
      else if (abs(a[0] - b[0]) < abs(a[1] - b[1]) * Math.tan(deg(8))) a[0] = b[0] = (a[0] + b[0]) / 2;
    }
    return c;
  }
  function asClosed(p, size) {
    // where the end meets the start: drop what overshoots
    const n = p.length, k = Math.round(n * 0.2);
    let i0 = 0, j0 = n - 1, gap = Infinity;
    for (let i = 0; i < k; i++) for (let j = n - k; j < n; j++) { const d = dist(p[i], p[j]) + 0.002 * size * (i + n - 1 - j); if (d < gap) { gap = d; i0 = i; j0 = j; } }
    if (gap > 0.17 * pathLen(p)) return null;
    const rest = p.slice(0, i0).concat(p.slice(j0 + 1));
    p = resample(p.slice(i0, j0 + 1), 48);
    const { tri, quad } = inscribed(p);
    const all = [bestBox(p, 'ellipse', size), bestBox(p, 'rect', size)];
    if (tri) all.push({ k: 'poly', p: tri, err: polyErr(p, tri) });
    if (quad) all.push({ k: 'poly', p: quad, err: polyErr(p, quad) * 1.9 + 0.008 * size });   // the most flexible shape has to fit clearly better
    all.sort((a, b) => a.err - b.err);
    let best = all[0];
    if (best.err > 0.05 * size) return null;
    // what was dropped has to retrace the outline or stay short: the stem of a b, d or P does not
    const o = path(best);
    if (rest.some(q => min(...o.slice(1).map((v, i) => segDist(q, o[i], v))) > 0.12 * size)) return null;
    // and no part of the outline may be missing from the stroke: a "d" has no top left corner
    if (resample(o, 40).some(q => min(...p.map((v, i) => segDist(q, v, p[(i + 1) % p.length]))) > 0.115 * size)) return null;
    if (best.k === 'rect' && abs(best.t) > deg(36) && quad) best = { k: 'poly', p: quad };
    if (best.k === 'poly') return { k: 'poly', p: best.p.length === 3 ? tidyTri(best.p) : tidyQuad(best.p) };
    return { k: best.k, c: best.c, r: best.r, t: best.t };
  }

  // The shape a stroke was meant to be, or null. pts in px; before: the line drawn just before (for a separate arrow head).
  function recognize(pts, opts) {
    const o = opts || {};
    pts = pts.map(q => [q[0], q[1]]);
    if (pts.length < 3) return null;
    const [x0, y0, x1, y1] = bounds(pts), size = hypot(x1 - x0, y1 - y0);
    const head = !o.lineOnly && size >= 6 && arrowHead(pts, o.before);
    if (head) return Object.assign(head, { joined: true });
    if (size < 24) return null;
    const p = resample(pts, 72), line = asLine(p);
    if (line || o.lineOnly) return line;
    const back = pts.slice().reverse();
    return asClosed(p, size) || asArrow(p) || asArrow(p.slice().reverse()) || asArc(pts) || asCurvedArrow(pts) || asCurvedArrow(back);
  }

  /* ---------- a shape as points, and its handles ---------- */
  const corner = (s, sx, sy) => { const v = rot([sx * s.r[0], sy * s.r[1]], s.t); return [s.c[0] + v[0], s.c[1] + v[1]]; };
  function path(s) {
    if (s.a) {
      const o = s.s ? curve(s.a, s.b, s.s, 49) : [s.a, s.b];
      if (!s.h) return o;
      const h = min(s.h, 0.45 * pathLen(o)), u = arrive(s, 0.7 * h), t = atan2(-u[1], -u[0]);
      const barb = d => [s.b[0] + h * cos(t + d), s.b[1] + h * sin(t + d)];
      return o.concat([barb(deg(28)), s.b, barb(deg(-28))]);
    }
    if (s.k === 'poly') return s.p.concat([s.p[0]]);
    if (s.k === 'rect') return [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(q => corner(s, ...q));
    return Array.from({ length: 65 }, (_, i) => corner(s, cos(i * PI / 32), sin(i * PI / 32)));
  }
  // The box that the handles of a closed shape sit on.
  function frame(s) {
    if (s.k !== 'poly') return s;
    const t = s.t || 0, [x0, y0, x1, y1] = bounds(s.p.map(q => rot(q, -t)));
    return { c: rot([(x0 + x1) / 2, (y0 + y1) / 2], t), r: [(x1 - x0) / 2, (y1 - y0) / 2], t };
  }
  const round = s => s.k === 'ellipse' && abs(s.r[0] - s.r[1]) < 1e-3 * s.r[0];   // a circle looks the same however it is turned
  // Handles as { id, x, y }: the ends or the four corners resize, 'bend' curves a line or arrow, 'move' (off px away from
  // the shape) moves it, 'turn' (off px from a corner) turns it; the ends of a line, arc or arrow turn it already.
  // room = [left, top, right, bottom] of the page: 'move' and 'turn' go where they can be reached.
  function handles(s, off, room) {
    const at = (id, q) => ({ id, x: q[0], y: q[1] }), R = room || [-Infinity, 0, Infinity, Infinity];
    const first = list => list.find(q => q[0] >= R[0] + 10 && q[1] >= R[1] + 10 && q[0] <= R[2] - 10 && q[1] <= R[3] - 10) || list[0];
    if (s.a) {
      const d = dist(s.a, s.b) || 1, N = [-(s.b[1] - s.a[1]) / d, (s.b[0] - s.a[0]) / d], h = (s.s || 0) * d;
      const top = [(s.a[0] + s.b[0]) / 2 + N[0] * h, (s.a[1] + s.b[1]) / 2 + N[1] * h];
      let side = s.s ? Math.sign(s.s) : N[1] > 0 ? -1 : 1;   // outside the curve; above a straight line
      if (top[1] + N[1] * side * off < 10) side = -side;
      const out = [at('a', s.a), at('b', s.b), at('move', [top[0] + N[0] * side * off, top[1] + N[1] * side * off])];
      if (max(d, abs(h)) >= 44) out.push(at('bend', top));
      return out;
    }
    const f = frame(s), out = (x, y) => { const v = rot([x, y], f.t); return [f.c[0] + v[0], f.c[1] + v[1]]; }, [w, h] = f.r, e = off * Math.SQRT1_2;
    const list = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q, i) => at(i, corner(f, ...q)));
    list.push(at('move', first([out(0, -h - off), out(0, h + off), out(w + off, 0), out(-w - off, 0)])));
    if (!round(s)) list.push(at('turn', first([[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([x, y]) => out(x * (w + e), y * (h + e))))));
    return list;
  }
  const each = (s, fn) => Object.assign({}, s, s.a ? { a: fn(s.a), b: fn(s.b) } : s.p ? { p: s.p.map(fn) } : { c: fn(s.c) });
  const shift = (s, dx, dy) => each(s, q => [q[0] + dx, q[1] + dy]);
  function scale(s, f, about) {
    const [x, y] = about || [0, 0], o = each(s, q => [x + (q[0] - x) * f, y + (q[1] - y) * f]);
    if (s.r) o.r = [s.r[0] * f, s.r[1] * f];
    if (s.h) o.h = s.h * f;
    return o;
  }
  const center = s => (s.a ? [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2] : frame(s).c);
  // Any shape turned by a around any point; turn() below is the one for the hand, around the middle and settling on 45 degrees.
  function rotate(s, a, c) {
    const o = each(s, q => { const v = rot([q[0] - c[0], q[1] - c[1]], a); return [c[0] + v[0], c[1] + v[1]]; });
    if (!s.a && !round(s) && a) o.t = atan2(sin((s.t || 0) + a), cos((s.t || 0) + a));
    return o;
  }
  // The angle at c from p to q, between -180 and 180 degrees.
  function angle(c, p, q) {
    const a = atan2(q[1] - c[1], q[0] - c[0]) - atan2(p[1] - c[1], p[0] - c[0]);
    return atan2(sin(a), cos(a));
  }
  // A closed shape turned by a around its middle. It settles on upright and on every 45 degrees.
  function turn(s, a) {
    if (s.a || round(s)) return s;
    const c = center(s), t0 = s.t || 0, step = PI / 4, near = Math.round((t0 + a) / step) * step;
    if (abs(t0 + a - near) < deg(3)) a = near - t0;
    const o = Object.assign({}, s, { t: atan2(sin(t0 + a), cos(t0 + a)) });
    if (s.p) o.p = s.p.map(q => { const v = rot([q[0] - c[0], q[1] - c[1]], a); return [c[0] + v[0], c[1] + v[1]]; });
    return o;
  }
  // A closed shape while the pen that drew it is still down and moves from p to q: away from the middle or toward it
  // resizes, around the middle turns. A little of either is taken for a slip of the hand. least = shortest lever.
  function pull(s, p, q, least) {
    const c = center(s), a = angle(c, p, q), f = max(0.15, dist(q, c) / max(dist(p, c), least));
    const o = abs(f - 1) < 0.05 ? s : scale(s, f, c);
    return abs(a) < deg(8) ? o : turn(o, a);
  }
  // The shape after its handle `id` was dragged to q. The opposite end or corner stays where it is; least = smallest side.
  function drag(s, id, q, least) {
    if (id === 'a') return Object.assign({}, s, { a: level(s.b, q, 2.5) });
    if (id === 'b') return Object.assign({}, s, { b: level(s.a, q, 2.5) });
    if (id === 'bend') {   // straight again when it is nearly straight
      const d = dist(s.a, s.b) || 1, m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
      const v = max(-3, min(3, ((q[1] - m[1]) * (s.b[0] - s.a[0]) - (q[0] - m[0]) * (s.b[1] - s.a[1])) / (d * d)));
      const o = { k: abs(v) < 0.04 ? (s.h ? 'arrow' : 'line') : 'arc', a: s.a, b: s.b };
      if (s.h) o.h = s.h;
      if (o.k === 'arc') o.s = v;
      return o;
    }
    const f = frame(s), sx = id === 0 || id === 3 ? -1 : 1, sy = id < 2 ? -1 : 1, O = corner(f, -sx, -sy);
    const v = rot([q[0] - O[0], q[1] - O[1]], -f.t);
    let w = max(least, v[0] * sx), h = max(least, v[1] * sy);
    const kx = w / (2 * f.r[0] || 1), ky = h / (2 * f.r[1] || 1);
    if (s.k === 'poly' ? abs(kx / ky - 1) < 0.07 : abs(w / h - 1) < 0.07) {   // keep a square square, and a triangle's proportions
      if (s.k === 'poly') { const g = (kx + ky) / 2; w = g * 2 * f.r[0]; h = g * 2 * f.r[1]; } else w = h = (w + h) / 2;
    }
    const mid = rot([sx * w / 2, sy * h / 2], f.t), c = [O[0] + mid[0], O[1] + mid[1]];
    if (s.k !== 'poly') return Object.assign({}, s, { c, r: [w / 2, h / 2] });
    const gx = w / (2 * f.r[0] || 1), gy = h / (2 * f.r[1] || 1);
    return Object.assign({}, s, { p: s.p.map(p => { const u = rot([p[0] - O[0], p[1] - O[1]], -f.t), v = rot([u[0] * gx, u[1] * gy], f.t); return [O[0] + v[0], O[1] + v[1]]; }) });
  }

  /* ---------- a shape dragged out from a to b with the shapes tool ---------- */
  // o: { h: length of an arrow's short lines, least: smallest side, even: Shift is down (equal sides, or a line at a multiple of 45 degrees) }
  function make(kind, a, b, o) {
    const { h = 0, least = 1, even } = o || {}, dx = b[0] - a[0], dy = b[1] - a[1];
    if (kind === 'line' || kind === 'arrow' || kind === 'curve') {
      const t = Math.round(atan2(dy, dx) / (PI / 4)) * PI / 4, d = dx * cos(t) + dy * sin(t);
      const s = { k: kind === 'curve' ? 'arc' : kind, a, b: even ? [a[0] + d * cos(t), a[1] + d * sin(t)] : kind === 'curve' ? b : level(a, b, 2.5) };
      if (kind === 'curve') s.s = -0.25;   // over the top from left to right, underneath on the way back
      if (kind !== 'line') s.h = h;
      return s;
    }
    let w = max(least, abs(dx)), v = max(least, abs(dy));
    if (even || kind === 'square' || kind === 'circle') w = v = max(w, v);
    else if ((kind === 'rect' || kind === 'ellipse') && abs(w / v - 1) < 0.07) w = v = (w + v) / 2;
    const x = a[0] + (dx < 0 ? -w : w), y0 = dy < 0 ? a[1] - v : a[1], y1 = y0 + v, X = (a[0] + x) / 2, Y = (y0 + y1) / 2;
    if (kind === 'triangle') return { k: 'poly', p: [[X, y0], [x, y1], [a[0], y1]] };
    if (kind === 'right') return { k: 'poly', p: [[a[0], y0], [x, y1], [a[0], y1]] };   // the right angle on the side where the drag began
    if (kind === 'diamond') return { k: 'poly', p: [[X, y0], [x, Y], [X, y1], [a[0], Y]] };
    return { k: kind === 'ellipse' || kind === 'circle' ? 'ellipse' : 'rect', c: [X, Y], r: [w / 2, v / 2], t: 0 };
  }

  root.InkShapes = { recognize, make, stem, path, frame, handles, drag, shift, scale, center, angle, rotate, turn, pull, level, resample };
})(typeof window !== 'undefined' ? window : globalThis);

/* Writing on pages. A page is any element of fixed size (816 x 1056 or 1600 x 900 units) that reader.js scales. What is written on it
   is kept in the page's own units, so it stays in place at every zoom, and export.js lays it over the same page of the PDF.

   A mark: { i: id, t: 'pen' | 'pc' (pencil) | 'hl' | 'tx' (text), c: color name, w: width or size of the text,
             p: [[x, y, pressure?, tilt?], ...] (tilt of a pencil: 0 = held as for writing, 1 = flat), s: 1 for a clean shape, d: 'dash' | 'dot', x: the words of a text,
             f: 1 for a closed shape that is tinted inside, g: the name of its group (marks with the same one are picked together),
             b: the block of the page nearest to its middle, y: where the top of that block was }
   Marks that insert.js makes have one point, their top left corner, a size e: [width, height] in units of their own and a scale k:
     t: 'eq'   an equation: x = its LaTeX, m = [{ d, c?, w? }], its outlines in ems, so that it can be drawn without MathJax
     t: 'im'   a picture: x = a data address
     t: 'fig'  an aerodynamics figure: id and v = which one and its values (aero.js), h = how far its axes reach, o = where its origin is,
               m = [{ p, c, w, d?, f?, n? } | { q, x, y, s, c }], its lines (n = never dashed) and words; l = { c?, w?, d? }, what the reader changed
   These and texts can be turned: a = the angle around the point.
   It belongs to the page that holds its middle. In the continuous notes it can reach into the page above or below: that page shows
   its part of it.
   When the text above a block changes, or another browser breaks its lines elsewhere, the mark moves with its block.

   ribbon() and samples() come from Slide Writer (github.com/kursatkara/slide-writer), after js/ink.js of ml-to-genai by Sabit Ekin; so do
   the coats and the paper grain of the pencil, and the rules for the hand and the Pencil on an iPad. MIT License, see THIRD-PARTY.md. */
const Ink = (() => {
  const { hypot, min, max, ceil, round, abs } = Math, NS = 'http://www.w3.org/2000/svg';
  const INKS = ['black', 'gray', 'blue', 'teal', 'green', 'red', 'orange', 'brown', 'purple', 'pink'], COLORS = { pen: INKS, pc: INKS, shape: INKS, tx: INKS, hl: ['yellow', 'green', 'blue', 'pink', 'orange', 'purple'], laser: ['red', 'green'], eq: INKS, fig: INKS, im: ['black'] };
  const LINES = [1, 1.6, 2.6, 4.2, 6.5], WIDTHS = { pen: LINES, pc: [1.4, 2.2, 3.4, 5.5, 9], shape: LINES, hl: [8, 12, 19, 28, 40], tx: [14, 17, 21, 27, 36], eraser: [4, 8, 14, 22, 34], fig: LINES }; WIDTHS.eq = WIDTHS.tx;
  const KINDS = ['line', 'arrow', 'curve', 'rect', 'square', 'ellipse', 'circle', 'triangle', 'right', 'diamond'], TYPES = ['pen', 'pc', 'hl', 'tx', 'eq', 'im', 'fig'], BOXED = { tx: 1, eq: 1, im: 1, fig: 1 }, OPEN = ['line', 'arrow', 'curve'];      // OPEN: shapes without an inside
  // how each tool is set; pencil = an Apple Pencil or another stylus was used, finger = a finger may write all the same
  const LOOK = { pen: { c: 'blue', w: 2, d: '' }, pc: { c: 'gray', w: 2 }, hl: { c: 'yellow', w: 2 }, shape: { k: 'arrow', c: 'blue', w: 2, d: '', f: false }, tx: { c: 'blue', w: 2 }, eraser: { m: 'whole', w: 2 }, laser: { c: 'red' } };
  const pages = new Map(), state = { tool: null, ...JSON.parse(JSON.stringify(LOOK)), pencil: false, finger: false, flow: false, sel: null, spot: null };
  let undo = [], redo = [], onChange = () => {}, active = null, penT = -1e9, laser = [];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), token = m => `--${m.t === 'hl' ? 'hl' : 'pen'}-${m.c}`;

  /* ---------- what is kept on the device: a record for each page, in IndexedDB ---------- */
  const DB = 'open-aerodynamics', ROOM = 'oa-pending:';
  let base = null, prefix = '', dirty = new Set(), writing = new Set(), timer = 0, asked = false, chain = Promise.resolve();
  const open = () => base || (base = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('ink'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const chan = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('open-aerodynamics');
  const gone = new Map();              // pages that the reader removed: their marks are still to be written, and come back with the page
  const extras = {};                   // other things to keep with the section, such as the values of its figures: { key: value }
  const merges = {};                   // { key: (kept, mine) => both }: how the work of two open tabs of a section comes together, for what is not a page
  const both = (k, a, b) => (merges[k] ? merges[k](a, b) : b), OWN = '~' + Math.random().toString(36).slice(2, 10);
  // What pages have left in localStorage as they closed: [name, text]. For what comes together entry by entry each tab has a name of its own, since two tabs that close at the same moment would overwrite each other.
  const left = k => { const n = ROOM + prefix + k; try { return Object.keys(localStorage).filter(q => q === n || q.startsWith(n + '~')).map(q => [q, localStorage.getItem(q)]); } catch (e) { return []; } };
  const pending = (k, l = left(k)) => l.reduce((a, [, s]) => { try { return both(k, a, JSON.parse(s)); } catch (e) { return a; } }, null);
  /* Two windows can show the same page. P.seen = the marks as this window last had them in common with the database, { id: mark }, and P.tag = that record.
     What changed here since then is a patch, so that a write adds, changes and removes only marks of this window and leaves those of the other one. */
  const byId = l => new Map(l.map(m => [m.i, m])), patch = (l, seen) => { const have = byId(l); return { put: l.filter(m => seen.get(m.i) !== m), del: [...seen.keys()].filter(i => !have.has(i)) }; };
  const apply = (l, { put, del }) => { const p = byId(put), d = new Set(del), out = l.filter(m => !d.has(m.i)).map(m => { const q = p.get(m.i); p.delete(m.i); return q || m; }); return [...out, ...p.values()]; };
  const tagOf = v => `${v.t} ${v.w || ''}`, sheet = k => pages.get(k) || gone.get(k);
  const alike = (l, mine) => { const have = byId(mine); return l.map(m => { const q = have.get(m.i); return q && JSON.stringify(q) === JSON.stringify(m) ? q : m; }); };
  // the record of a page with what closed windows have left for it: patches, or a whole page from an earlier version of the site
  const joined = (v, l) => l.map(([, s]) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(q => q && typeof q === 'object').sort((a, b) => a.t - b.t).reduce((a, q) => (q.put ? { ...a, t: a ? a.t : q.t, marks: apply(clean(a && a.marks), { put: clean(q.put), del: Array.isArray(q.del) ? q.del : [] }) } : Array.isArray(q.marks) && (!a || !(a.t > q.t)) ? q : a), v);
  // the page as it is after a write or a change in another window; mine = its marks here at that moment. What was drawn since then stays, and undo does not bring back or take away marks of the other window
  function adopt(P, l, mine, tag) {
    const theirs = patch(l, byId(mine)); if (!theirs.put.length && !theirs.del.length) { P.seen = byId(mine); P.tag = tag; return 'same'; }
    if (active || held) { P.seen = byId(mine); P.tag = null; return 'late'; }
    P.marks = apply(l, patch(P.marks, byId(mine))); P.seen = byId(l); P.tag = tag; [...undo, ...redo].forEach(c => c.forEach(q => { if (q[0] === P.key) q[1] = apply(q[1], theirs); })); if (pages.get(P.key) === P) { settle(P); draw(P); frameSel(); } return 'new';
  }
  const valueOf = k => { if (k.startsWith('+')) return extras[k]; const P = sheet(k); return P ? { t: Date.now(), ...patch(P.marks, P.seen) } : null; };
  function keep(k) { dirty.add(k); clearTimeout(timer); timer = setTimeout(flush, 300); }
  const flush = () => (chain = chain.then(write));
  async function write() {
    const l = [...dirty].filter(k => k.startsWith('+') || sheet(k)); dirty.clear(); if (!l.length) return; clearTimeout(timer); l.forEach(k => writing.add(k));
    try {
      const v = l.map(k => [k, k.startsWith('+') ? extras[k] : sheet(k)]), mine = new Map(v.map(([k, P]) => [k, P && P.marks])), took = [], news = [], t = (await open()).transaction('ink', 'readwrite'), s = t.objectStore('ink');
      // read and written in one transaction, so that nothing another tab has kept in the meantime is lost
      v.forEach(([k, x]) => { const g = s.get(prefix + k); g.onsuccess = () => {
        const q = left(k); took.push(...q); if (k.startsWith('+')) { const y = both(k, q.length ? both(k, g.result, pending(k, q)) : g.result, x); s.put(y, prefix + k); if (!dirty.has(k)) extras[k] = y; return; }
        const a = mine.get(k), was = joined(g.result, q), y = { t: Date.now(), w: OWN, marks: !was || (!q.length && tagOf(was) === x.tag) ? a : alike(apply(clean(was.marks), patch(a, x.seen)), a) }; s.put(y, prefix + k); news.push([x, y, a]);
      }; });
      await new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); const how = news.map(([P, y, a]) => { const h = adopt(P, y.marks, a, tagOf(y)); if (h === 'late') again(P.key); return h; }); if (how.includes('new')) onChange();
      try { took.forEach(([q, s]) => { if (localStorage.getItem(q) === s) localStorage.removeItem(q); }); l.forEach(k => { if (!dirty.has(k)) localStorage.removeItem(ROOM + prefix + k + OWN); }); } catch (e) { /* none */ } if (chan) chan.postMessage({ prefix, keys: l });
      if (!asked && navigator.storage && navigator.storage.persist) { asked = true; navigator.storage.persist().catch(() => {}); }
    } catch (e) { l.forEach(k => dirty.add(k)); onChange('full'); } finally { l.forEach(k => writing.delete(k)); }
  }
  // A page that is closing may not finish a write to the database. What is still open goes to localStorage at once.
  function leave() { hush(); new Set([...dirty, ...writing]).forEach(k => { const v = valueOf(k); try { if (v) localStorage.setItem(ROOM + prefix + k + OWN, JSON.stringify(v)); } catch (e) { /* no room: the write below may still arrive */ } }); flush(); }
  addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  async function read(k) {
    let v = null; try { v = await wait((await open()).transaction('ink').objectStore('ink').get(prefix + k)); } catch (e) { /* no database */ }
    const l = left(k); if (!l.length) return v; if (!k.startsWith('+')) { v = joined(v, l); keep(k); return v; }
    const q = pending(k, l); if (q) { v = both(k, v, q); extras[k] = v; keep(k); } return v;
  }
  // a page that another window has written. While something is being drawn or written here it waits
  const waits = new Map(), again = k => { clearTimeout(waits.get(k)); waits.set(k, setTimeout(() => { waits.delete(k); renew(k); }, 400)); };
  async function renew(k) {
    const P = pages.get(k), idle = () => pages.get(k) === P && !dirty.has(k) && !writing.has(k); if (!P || !idle()) return; if (active || held) { again(k); return; }
    const v = await read(k); if (!v || !idle()) return; if (active || held) { again(k); return; } if (tagOf(v) !== P.tag && adopt(P, alike(clean(v.marks), P.marks), P.marks, tagOf(v)) === 'new') onChange();
  }
  if (chan) chan.onmessage = async e => { if (e.data.prefix !== prefix) return; for (const k of e.data.keys) { if (merges[k]) { extras[k] = both(k, await read(k), extras[k]); onChange('extra', k); } else await renew(k); } onChange(); };
  const num = x => (typeof x === 'number' && isFinite(x) && abs(x) < 1e5 ? x : 0);
  const list = (l, most) => (Array.isArray(l) ? l.slice(0, most) : []), within = (x, lo, hi, or) => (typeof x === 'number' && isFinite(x) ? min(hi, max(lo, x)) : or), DASHES = ['dash', 'dot'];
  // what an equation, a picture or a figure holds beside its place; null when it is damaged
  function inside(m) {
    if (!Array.isArray(m.e) || m.e.length !== 2 || !m.e.every(v => num(v) > 0)) return null; const o = { k: within(m.k, 1e-3, 1e3, 1), e: m.e.slice() };
    if (m.t === 'im') return /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(m.x) ? { ...o, x: m.x } : null;
    if (m.t === 'eq') { const l = list(m.m, 400).filter(q => q && typeof q.d === 'string' && /^M[MLCZ\d\s.-]*$/.test(q.d)).map(q => ({ d: q.d, ...(/^#[0-9a-f]{6}$/i.test(q.c) ? { c: q.c } : {}), ...(q.w ? { w: within(q.w, 0, 1, 0.04) } : {}) })); return l.length && typeof m.x === 'string' ? { ...o, x: m.x.slice(0, 5000), m: l } : null; }
    const c = q => (INKS.includes(q.c) || q.c === 'rule' ? q.c : 'black'), l = list(m.m, 4000).filter(q => q && (typeof q.q === 'string' || (Array.isArray(q.p) && q.p.length > 1 && q.p.every(v => Array.isArray(v) && v.length === 2)))).map(q => (typeof q.q === 'string' ? { q: q.q.slice(0, 300), x: num(q.x), y: num(q.y), s: within(q.s, 1, 400, 30), c: c(q) } : { p: q.p.map(v => v.map(num)), c: c(q), w: within(q.w, 0.1, 100, 4), ...(DASHES.includes(q.d) ? { d: q.d } : {}), ...(q.f ? { f: 1 } : {}), ...(q.n ? { n: 1 } : {}) }));
    const v = {}; Object.entries(m.v && typeof m.v === 'object' ? m.v : {}).slice(0, 40).forEach(([k, x]) => { if (['number', 'boolean'].includes(typeof x)) v[k] = x; else if (typeof x === 'string') v[k] = x.slice(0, 200); }); const L = m.l || {}, look = { ...(INKS.includes(L.c) ? { c: L.c } : {}), ...(L.w > 0 ? { w: within(L.w, 0.1, 100, 3) } : {}), ...(L.d === '' || DASHES.includes(L.d) ? { d: L.d } : {}) };
    return l.length && /^[a-z]{1,20}$/.test(m.id) ? { ...o, id: m.id, v, h: list(m.h, 9).map(num), o: [0, 1].map(i => num((m.o || [])[i])), m: l, ...(Object.keys(look).length ? { l: look } : {}) } : null;
  }
  // marks from storage or from a file, with everything in them checked
  const clean = l => (Array.isArray(l) ? l : []).filter(m => m && TYPES.includes(m.t) && Array.isArray(m.p) && m.p.length && m.p.every(q => Array.isArray(q) && q.length > 1) && (m.t !== 'tx' || (typeof m.x === 'string' && m.x.trim()))).map(m => {
    const more = m.t !== 'tx' && BOXED[m.t] ? inside(m) : {}; if (!more) return null;
    return { i: String(m.i || id()).slice(0, 24), t: m.t, c: COLORS[m.t].includes(m.c) ? m.c : COLORS[m.t][0], w: min(120, max(0.5, num(m.w))), p: (BOXED[m.t] ? m.p.slice(0, 1) : m.p).map(q => q.slice(0, m.t === 'pc' ? 4 : 3).map(num)), ...(m.s ? { s: 1 } : {}), ...(m.s && m.f ? { f: 1 } : {}), ...(DASHES.includes(m.d) ? { d: m.d } : {}), ...(m.t === 'tx' ? { x: m.x.slice(0, 2000) } : {}), ...more, ...(BOXED[m.t] && num(m.a) ? { a: num(m.a) } : {}), ...(m.g ? { g: String(m.g).slice(0, 24) } : {}), ...(m.b ? { b: String(m.b).slice(0, 24), y: num(m.y) } : {}) };
  }).filter(Boolean);
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- the outline of a mark, as the d of a path ---------- */
  const r2 = x => +x.toFixed(2), half = (a, b) => a.map((v, i) => (v + (b[i] == null ? v : b[i])) / 2);
  function samples(p) {                // points along the smooth line through the middles between the points
    if (p.length < 3) return p; const out = [p[0]]; let at = p[0]; const n = p.length;
    for (let i = 1; i < n; i++) {
      if (i === n - 1) out.sure = out.length;      // what comes before does not change when the line gets longer
      const c = p[i], end = i === n - 1 ? c : half(c, p[i + 1]), k = max(1, ceil(hypot(end[0] - at[0], end[1] - at[1]) / 3));
      for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; out.push(end.map((e, d) => { const a = at[d] == null ? e : at[d]; return i === n - 1 ? a + (e - a) * t : u * u * a + 2 * u * t * (c[d] == null ? e : c[d]) + t * t * e; })); }
      at = end;
    }
    return out;
  }
  function ribbon(S, rad) {            // a band along the line, which stops at a turn too tight for it and starts again, with a disc between
    const d = [], N = S.length, k = 0.5522847;
    const disc = ([x, y], r) => d.push('M', x + r, y, 'C', x + r, y - k * r, x + k * r, y - r, x, y - r, 'C', x - k * r, y - r, x - r, y - k * r, x - r, y, 'C', x - r, y + k * r, x - k * r, y + r, x, y + r, 'C', x + k * r, y + r, x + r, y + k * r, x + r, y, 'Z');
    let A = [], B = [], t = [1, 0];
    const stop = () => { if (A.length > 1) { [...A, ...B.reverse()].forEach((q, i) => d.push(i ? 'L' : 'M', q[0], q[1])); d.push('Z'); } A = []; B = []; };
    const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y); return l ? [x / l, y / l] : null; };
    const side = (s, u, r) => { A.push([s[0] - u[1] * r, s[1] + u[0] * r]); B.push([s[0] + u[1] * r, s[1] - u[0] * r]); };
    disc(S[0], rad(S[0]));
    for (let i = 0; i < N; i++) {
      const s = S[i], q = rad(s); t = unit(S[max(0, i - 1)], S[min(N - 1, i + 1)]) || t;
      if (A.length) {
        const o = S[i - 1], u = unit(o, s); if (!u) continue;
        const a = [s[0] - t[1] * q, s[1] + t[0] * q], b = [s[0] + t[1] * q, s[1] - t[0] * q], pa = A[A.length - 1], pb = B[B.length - 1];
        if ((a[0] - pa[0]) * u[0] + (a[1] - pa[1]) * u[1] < 0 || (b[0] - pb[0]) * u[0] + (b[1] - pb[1]) * u[1] < 0) { stop(); disc(o, rad(o)); disc(s, q); side(o, u, rad(o)); side(s, u, q); stop(); }
      }
      side(s, t, q);
    }
    stop(); if (N > 1) disc(S[N - 1], rad(S[N - 1])); return d;
  }
  const rad = m => q => m.w * (m.s || q[2] == null ? 0.5 : 0.24 + 0.62 * q[2]);
  const dashOf = (d, w) => (d === 'dot' ? [0.01, r2(w * 2.3)] : [r2(w * 3 + 3), r2(w * 2.4 + 2)]), polyline = p => p.map((q, i) => (i ? 'L' : 'M') + r2(q[0]) + ' ' + r2(q[1])).join(' ');
  // { d, fill } for the pen, { d, w, dash?, tint? } for a line of even width: the highlighter, clean shapes, and dashed or dotted lines; tint = the inside too
  function outline(m, dy = 0) {
    const p = dy ? m.p.map(q => [q[0], q[1] + dy, ...q.slice(2)]) : m.p, join = l => l.map(v => (typeof v === 'number' ? r2(v) : v)).join(' ');
    if (m.t === 'hl' || m.s || m.d) { const S = m.s ? p : samples(p), l = S.length > 1 ? S : [S[0], [S[0][0] + 0.1, S[0][1]]]; return { d: join(l.flatMap((q, i) => [i ? 'L' : 'M', q[0], q[1]])), w: m.w, ...(m.d ? { dash: dashOf(m.d, m.w) } : {}), ...(m.f ? { tint: true } : {}) }; }
    return { d: join(ribbon(samples(p), rad(m))), fill: true };
  }
  const TINT = 0.15;

  /* ---------- the pencil ---------- */
  /* Graphite is see-through, and the paper shows in it: the rim of a line touches only the high spots of the paper, its middle covers nearly all.
     So a line is painted in coats, from a wide one with much grain to narrow ones with little. Pressing harder widens these, which makes the
     line darker. A pencil held flat draws with the side of its lead, a wide and light band. A coat of a line is one outline, so that it does not get darker
     where the line meets itself; lines that cross do. The grain belongs to the page. After js/ink.js of ml-to-genai by Sabit Ekin.
     at = how dark, g = which grain; tip or side = from which to which pressure the coat grows to the share `to` of the width, that of the tip of the lead or
     that of its side. */
  const COATS = [{ g: 0, at: 0.5, tip: [-1, 0], to: 1 }, { g: 1, at: 0.48, tip: [-0.35, 0.6], to: 0.94 }, { g: 2, at: 0.5, tip: [0, 0.5], to: 0.92 }, { g: 2, at: 0.5, tip: [0.25, 0.9], to: 0.88 }, { g: 0, at: 0.13, side: [-1, 0], to: 1 }, { g: 0, at: 0.14, side: [-0.6, 0.15], to: 0.9 }, { g: 1, at: 0.13, side: [0.05, 0.35], to: 0.94 }, { g: 1, at: 0.15, side: [0.25, 0.65], to: 0.9 }, { g: 2, at: 0.18, side: [0.5, 1], to: 0.86 }];
  const GRAIN = [[0.9, 0.05, 0.85], [0.62, 0.1, 0.95], [0.42, 0.2, 1]], TILE = 120, SIDE = 288;      // how much the paper takes away at most, and between which of its heights; the size of the tile that repeats, in units of a page, and in pixels
  const UPRIGHT = 36, FLAT = 21, ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));      // degrees between pencil and page: shading begins below the first and is full at the second
  function tiltOf(e) { let a = e.altitudeAngle; if (a == null) { const t = d => Math.tan((d || 0) * Math.PI / 180); a = Math.PI / 2 - Math.atan(hypot(t(e.tiltX), t(e.tiltY))); } a *= 180 / Math.PI; return a > 0 ? min(1, max(0, (UPRIGHT - a) / (UPRIGHT - FLAT))) : 0; }      // exactly 0: a pen that does not tell
  const reach = (m, q) => m.w * (m.t === 'pc' && q[3] ? 1 + 7 * ease(q[3]) : 1) / 2;      // half the width at a point; the side of the lead is 8 times as wide as its tip
  function coatAt(m, c, [, , q, t = 0]) {      // half the width of a coat at a point. As the pencil tilts, the coats of the tip thin out and those of the side take over
    const [a, b] = c.tip || c.side, p = q == null ? 0.4 : min(1, max(0, (q - 0.04) / 0.7)), k = c.to * ease((p - a) / (b - a));      // p: 0.4 is the hand that writes, and a mouse
    return c.tip ? (t < 0.7 ? k * m.w / 2 * (q == null ? 1 : min(1.4, 0.8 + 0.6 * q)) * (1 - ease(t / 0.7)) : 0) : t ? k * reach(m, [0, 0, 0, t]) : 0;
  }
  // the coats of a pencil line: [{ g, at, d, w? }], w = the width of a clean shape, which is a line and not an outline
  function coats(m, dy = 0) {
    if (m.s || m.d) { const o = outline(m, dy); return COATS.map(c => ({ g: c.g, at: c.at, ...o, w: r2(2 * coatAt(m, c, [])) })).filter(c => c.w); }
    const S = samples(dy ? m.p.map(q => [q[0], q[1] + dy, ...q.slice(2)]) : m.p); return COATS.map(c => ({ g: c.g, at: c.at, d: coat(m, c, S) })).filter(o => o.d);
  }
  function coat(m, c, S) {             // the outline of a coat along the points S, in parts where it has no width between them
    const f = q => coatAt(m, c, q), l = [[]]; for (const q of S) if (f(q) > 0.02) l[l.length - 1].push(q); else if (l[l.length - 1].length) l.push([]);
    return l.filter(q => q.length).map(q => ribbon(q, f).map(v => (typeof v === 'number' ? r2(v) : v)).join(' ')).join(' ');
  }
  let paper = null; const tiles = [], leads = new Map();
  function height() {                  // the height of the paper at each pixel of the tile, as a rank from 0 to 1: bumps of about 1/2, 1 and 2 units, the same on every device
    if (paper) return paper; const n = SIDE, v = new Float32Array(n * n); let seed = 689;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (const [m, amp] of [[SIDE, 0.45], [SIDE / 2, 0.6], [SIDE / 4, 0.35]]) {
      const g = Float32Array.from({ length: m * m }, rnd), z = m / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x * z), j = Math.floor(y * z), a = x * z - i, b = y * z - j, k = (i + 1) % m, l = (j + 1) % m; v[y * n + x] += amp * ((g[j * m + i] * (1 - a) + g[j * m + k] * a) * (1 - b) + (g[l * m + i] * (1 - a) + g[l * m + k] * a) * b); }
    }
    paper = new Float32Array(n * n); Uint32Array.from(v.keys()).sort((a, b) => v[a] - v[b]).forEach((i, r) => { paper[i] = r / (n * n); }); return paper;
  }
  // a grain as a tile of n x n values: what the paper leaves of a coat, from 0 to 255
  function grain(g) { if (!tiles[g]) { const [most, lo, hi] = GRAIN[g]; tiles[g] = { n: SIDE, a: Uint8ClampedArray.from(height(), h => 255 * (1 - most * ease((h - lo) / (hi - lo)))) }; } return tiles[g]; }
  function lead(g, rgb) {              // the tile in a color, on a canvas of its own (Safari mixes up shared ones)
    const { n, a } = grain(g), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < a.length; i++) { im.data.set(rgb, 4 * i); im.data[4 * i + 3] = a[i]; } x.putImageData(im, 0, 0); return c;
  }
  const grainOf = P => (P.w > 1000 ? 1.75 : 1);      // slides are drawn in smaller units
  // The line being drawn, on a canvas, in the units of its page. was = what is kept from one frame to the next: only the end of a long line is made anew.
  function pencil(cx, m, color, f, was) {
    let l; if (m.s || m.d) l = coats(m).map(o => ({ ...o, path: new Path2D(o.d) })); else {
      const S = samples(m.p); was.n = was.n || 0; was.l = was.l || COATS.map(() => new Path2D()); const to = S.sure - 1;
      if (to - was.n > 60) { COATS.forEach((c, i) => was.l[i].addPath(new Path2D(coat(m, c, S.slice(was.n, to + 1))))); was.n = to; }
      l = COATS.map((c, i) => { const path = new Path2D(was.l[i]); path.addPath(new Path2D(coat(m, c, S.slice(was.n)))); return { ...c, path }; });
    }
    for (const c of l) {
      const k = c.g + color; let p = leads.get(k); if (!p) { if (leads.size > 30) leads.clear(); p = cx.createPattern(lead(c.g, [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))), 'repeat'); leads.set(k, p); }
      p.setTransform(new DOMMatrix([f * TILE / SIDE, 0, 0, f * TILE / SIDE, 0, 0])); cx.fillStyle = cx.strokeStyle = p; cx.globalAlpha = c.at; if (c.w) { cx.lineWidth = c.w; cx.setLineDash(c.dash || []); cx.stroke(c.path); } else cx.fill(c.path);
    }
  }
  /* On a page the coats lie on three layers, one for each grain, and the paper is a mask over a whole layer: a mask or a pattern for every line would be slow in Safari and take much memory. */
  let masks = null;
  const masked = () => masks || (masks = Promise.all(GRAIN.map(async (q, g) => { const u = lead(g, [0, 0, 0]).toDataURL(), i = new Image(); i.src = u; await i.decode(); return `.marks.pc${g}{-webkit-mask-image:url(${u});mask-image:url(${u})}`; })).then(l => { const s = document.createElement('style'); s.textContent = l.join(''); document.head.append(s); }).catch(() => { /* a line without grain */ }));
  function layers(P) {
    if (!P.pc) { masked(); const z = TILE * grainOf(P) + 'px'; P.pc = GRAIN.map((q, g) => { const s = node('svg', { class: 'marks pc pc' + g, 'aria-hidden': 'true' }, `-webkit-mask-size:${z} ${z};mask-size:${z} ${z}`); P.pen.before(s); return s; }); } return P.pc;
  }
  const drawn = new WeakMap();
  function graphite(m) { let l = drawn.get(m); if (!l) { const c = `var(${token(m)})`; l = coats(m).map(o => { const e = node('path', { d: o.d }, (o.w ? stroke(c, o.w, o.dash) : `fill:${c}`) + `;opacity:${o.at}`); e.dataset.i = m.i; return [o.g, e]; }); drawn.set(m, l); } return l; }

  /* a text: its lines, its size on the page, and how far below the top of a line the letters stand */
  const LEAD = 1.25, pen2d = document.createElement('canvas').getContext('2d');
  function words(m) {
    pen2d.font = `${m.w}px ${css('--f-body')}`; const l = m.x.split('\n'), M = pen2d.measureText('x'), up = M.fontBoundingBoxAscent || m.w, down = M.fontBoundingBoxDescent || m.w * 0.3;
    return { l, w: max(...l.map(t => pen2d.measureText(t).width)), h: l.length * m.w * LEAD, base: (m.w * LEAD - up - down) / 2 + up };
  }
  /* equations, pictures, figures and texts: a box with its top left corner at a point, turned around it by the angle a */
  const sizeOf = m => { if (m.t !== 'tx') return [m.e[0] * m.k, m.e[1] * m.k]; const t = words(m); return [t.w, t.h]; };
  const outOf = (m, x, y) => { const c = Math.cos(m.a || 0), s = Math.sin(m.a || 0); return [m.p[0][0] + x * c - y * s, m.p[0][1] + x * s + y * c]; };      // from the box to the page, and back
  const into = (m, [x, y]) => { const c = Math.cos(m.a || 0), s = Math.sin(m.a || 0), X = x - m.p[0][0], Y = y - m.p[0][1]; return [X * c + Y * s, Y * c - X * s]; };
  const corners = m => { const [w, h] = sizeOf(m); return [[0, 0], [w, 0], [w, h], [0, h]].map(q => outOf(m, ...q)); };
  // the lines { d, c, w, dash?, tint? } and the words { q, x, y (of the line they stand on), s, c } of a figure, in its own units, as the reader wants them
  const inFigure = m => m.m.map(q => { const l = m.l || {}, c = q.c === 'rule' ? 'rule' : l.c || q.c; if (q.q != null) return { ...q, y: q.y + 0.97 * q.s, c }; const w = l.w && q.c !== 'rule' ? l.w / m.k : q.w, d = q.n || q.c === 'rule' ? q.d : l.d != null ? l.d : q.d; return { d: polyline(q.p), c, w, ...(d ? { dash: dashOf(d, w) } : {}), ...(q.f ? { tint: true } : {}) }; });
  const ink = c => (c === 'rule' ? '--rule' : '--pen-' + c);
  const closed = m => { const a = m.p[0], b = m.p[m.p.length - 1]; return m.t === 'pen' && !!m.s && m.p.length > 3 && hypot(a[0] - b[0], a[1] - b[1]) < 0.1; };
  const boxes = new WeakMap();
  function boxOf(m) {                  // [x0, y0, x1, y1]
    let b = boxes.get(m); if (b) return b;
    if (BOXED[m.t]) { const q = corners(m), X = q.map(v => v[0]), Y = q.map(v => v[1]); b = [min(...X), min(...Y), max(...X), max(...Y)]; } else { b = [1e9, 1e9, -1e9, -1e9]; for (const q of m.p) { const [x, y] = q, r = reach(m, q); b[0] = min(b[0], x - r); b[1] = min(b[1], y - r); b[2] = max(b[2], x + r); b[3] = max(b[3], y + r); } }
    boxes.set(m, b); return b;
  }
  const made = new WeakMap();          // the element of a mark; a mark never changes, it is replaced
  const node = (n, o, style, text) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); if (style) e.setAttribute('style', style); if (text != null) e.textContent = text; return e; };
  const stroke = (c, w, dash) => `fill:none;stroke:${c};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round${dash ? `;stroke-dasharray:${dash.join(' ')}` : ''}`, tinted = (c, o) => (o.tint ? `;fill:${c};fill-opacity:${TINT}` : '');
  const turned = m => (m.a ? `rotate(${r2(m.a * 180 / Math.PI)} ${m.p[0][0]} ${m.p[0][1]})` : '');
  function element(m) {
    let e = made.get(m); if (e) return e; const c = `var(${token(m)})`;
    if (m.t === 'tx') {
      e = node('text', m.a ? { transform: turned(m) } : {}, `fill:${c};font:${m.w}px var(--f-body);white-space:pre`); const t = words(m); t.l.forEach((x, i) => e.append(node('tspan', { x: m.p[0][0], y: r2(m.p[0][1] + t.base + i * m.w * LEAD) }, '', x)));
    } else if (BOXED[m.t]) {
      e = node('g', { transform: `${turned(m)} translate(${m.p[0][0]} ${m.p[0][1]}) scale(${m.k})`.trim() });
      if (m.t === 'im') e.append(node('image', { href: m.x, width: m.e[0], height: m.e[1], preserveAspectRatio: 'none' }));
      else if (m.t === 'eq') m.m.forEach(q => e.append(node('path', { d: q.d }, q.w ? stroke(q.c || c, q.w) : `fill:${q.c || c}`)));
      else inFigure(m).forEach(q => { const k = `var(${ink(q.c)})`; e.append(q.q != null ? node('text', { x: q.x, y: q.y }, `fill:${k};font:${q.s}px var(--f-body);white-space:pre`, q.q) : node('path', { d: q.d }, stroke(k, q.w, q.dash) + tinted(k, q))); });
    } else { const o = outline(m); e = node('path', { d: o.d }, (o.fill ? `fill:${c}` : stroke(c, o.w, o.dash) + tinted(c, o))); }
    e.dataset.i = m.i; made.set(m, e); return e;
  }
  /* In the continuous notes a page also shows the parts of its neighbors' marks that reach into it. */
  const tall = P => P.el.offsetHeight, offset = (P, Q) => (P === Q ? 0 : (P.el.getBoundingClientRect().top - Q.el.getBoundingClientRect().top) / scaleOf(Q));      // of page P below page Q
  const beside = P => (state.flow ? [P.prev, P.next].filter(Boolean) : []), reaches = (Q, P) => { const h = tall(Q); return Q.marks.filter(m => (Q === P.prev ? boxOf(m)[3] > h : boxOf(m)[1] < 0)); };
  function show(P) {
    const drawing = m => (m.t === 'pc' ? graphite(m) : [[m.t === 'im' ? 'pic' : m.t === 'hl' ? 'hl' : 'pen', element(m)]]), l = P.marks.flatMap(drawing); P.guests = new Set();
    for (const Q of beside(P)) { const g = reaches(Q, P); if (g.length) { const dy = r2(offset(Q, P)); P.guests.add(Q); for (const [k, q] of g.flatMap(drawing)) { const e = q.cloneNode(true); e.setAttribute('transform', `translate(0 ${dy}) ${e.getAttribute('transform') || ''}`.trim()); l.push([k, e]); } } }
    const put = (s, k) => { const e = l.filter(q => q[0] === k).map(q => q[1]), n = s.childNodes.length; if (n && n <= e.length && e.every((x, i) => i >= n || x === s.childNodes[i])) s.append(...e.slice(n)); else s.replaceChildren(...e); }; for (const k of ['pic', 'hl', 'pen']) put(P[k], k);      // from below: pictures, the highlighter, the pencil, the rest
    if (P.pc || l.some(q => typeof q[0] === 'number')) layers(P).forEach((s, g) => { put(s, g); s.style.display = s.firstChild ? '' : 'none'; });
  }
  function draw(P) { show(P); for (const Q of beside(P)) if ((Q.guests && Q.guests.has(P)) || reaches(P, Q).length) show(Q); }

  /* ---------- blocks: what a mark is tied to ---------- */
  const scaleOf = P => P.el.getBoundingClientRect().width / P.w;
  const topOf = (P, b) => (b.getBoundingClientRect().top - P.el.getBoundingClientRect().top) / scaleOf(P);
  // the block under the point or nearest to it; of two that hold it, the inner one
  function blockAt(P, [x, y]) {
    const z = scaleOf(P), o = P.el.getBoundingClientRect(), X = o.left + x * z, Y = o.top + y * z; let best = null, far = 1e9;
    P.el.querySelectorAll('[data-b]').forEach(b => { const r = b.getBoundingClientRect(), d = hypot(max(r.left - X, X - r.right, 0), max(r.top - Y, Y - r.bottom, 0)); if (d <= far) { far = d; best = b; } }); return best;
  }
  function settle(P) {                 // moves the marks whose block has moved
    if (!P.el.getClientRects().length) return; const tops = {};
    P.marks = P.marks.map(m => {
      if (!m.b) return m; if (!(m.b in tops)) { const b = P.el.querySelector(`[data-b="${CSS.escape(m.b)}"]`); tops[m.b] = b ? r2(topOf(P, b)) : null; }
      const y = tops[m.b], dy = y == null ? 0 : y - m.y; if (abs(dy) < 0.5) return m; const n = { ...m, y, p: m.p.map(q => [q[0], r2(q[1] + dy), ...q.slice(2)]) }; if (P.seen.get(m.i) === m) P.seen.set(m.i, n); return n;
    });
  }

  // the page that holds the height y of page P, and how far it is below P
  function pageAt(P, y) { let Q = P, dy = 0; if (state.flow) { while (Q.next && y - dy > tall(Q)) { Q = Q.next; dy = offset(Q, P); } while (Q.prev && y - dy < 0) { Q = Q.prev; dy = offset(Q, P); } } return [Q, dy]; }
  const shifted = (m, dx, dy) => (dx || dy ? { ...m, p: m.p.map(q => [r2(q[0] + dx), r2(q[1] + dy), ...q.slice(2)]) } : m);
  // [page, mark]: a mark drawn on P, on the page and tied to the block that hold its middle
  function home(P, m) { const q = boxOf(m), [Q, dy] = pageAt(P, (q[1] + q[3]) / 2), n = { ...shifted(m, 0, -dy) }, b = blockAt(Q, [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2 - dy]); if (b) { n.b = b.dataset.b; n.y = r2(topOf(Q, b)); } else { delete n.b; delete n.y; } return [Q, n]; }

  /* ---------- changes ---------- */
  function set(list, now) { list.forEach(([k, l]) => { const P = pages.get(k); if (!P) return; P.marks = l; draw(P); keep(k); }); frameSel(); if (now) onChange('page', list[0] && list[0][0]); else onChange(); }
  /* A change that goes on, such as a slider of a figure: held = the marks of its pages before it. It is one step for undo, which ends with settled(). */
  let held = null;
  function hush() { if (held) { const w = held; held = null; commit(w); } }
  function replace(i, make) { for (const P of pages.values()) { const m = P.marks.find(q => q.i === i); if (!m) continue; held = held || new Map(); if (!held.has(P)) held.set(P, P.marks); P.marks = P.marks.map(q => (q === m ? { ...make(m), i } : q)); draw(P); frameSel(); return; } }
  function change(list) { hush(); undo.push(list.map(([k]) => [k, pages.get(k).marks])); if (undo.length > 200) undo.shift(); redo = []; set(list); }
  const there = l => l.some(([k]) => pages.has(k));      // a removed page takes no part in undo and redo
  function step(from, to) { hush(); let l; do l = from.pop(); while (l && !there(l)); if (!l) return; l = l.filter(([k]) => pages.has(k)); to.push(l.map(([k]) => [k, pages.get(k).marks])); set(l, true); }

  /* ---------- the stroke being drawn, on one canvas over the window ---------- */
  let cv = null, cx = null, frame = 0;
  // How the canvas lies on the window is measured, not assumed: in Safari on the iPad 100vh is more than innerHeight while its bars show, and
  // a bitmap of innerHeight stretched over 100vh puts the stroke below the tip of the pen. Returns pixels per CSS px, and the corner.
  function canvas() {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'live'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); cx = cv.getContext('2d'); }
    const r = cv.getBoundingClientRect(), k = min(2, devicePixelRatio || 1), w = max(1, round(r.width * k)), h = max(1, round(r.height * k)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { kx: r.width ? w / r.width : k, ky: r.height ? h / r.height : k, x: r.left, y: r.top };
  }
  const soon = () => { if (!frame) frame = requestAnimationFrame(paint); };
  function paint() {
    frame = 0; const { kx, ky, x, y } = canvas(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.lineCap = cx.lineJoin = 'round';
    if (active && active.m) {
      const { P, m } = active, r = P.el.getBoundingClientRect(), s = r.width / P.w; cx.setTransform(kx * s, 0, 0, ky * s, kx * (r.left - x), ky * (r.top - y)); cx.save(); if (!state.flow || !P.flows) { cx.beginPath(); cx.rect(0, 0, P.w, P.h); cx.clip(); }
      if (m.t === 'pc') pencil(cx, m, css(token(m)), grainOf(P), active.lead || (active.lead = {})); else { const o = outline(m), path = new Path2D(o.d); cx.fillStyle = cx.strokeStyle = css(token(m)); if (o.tint) { cx.globalAlpha = TINT; cx.fill(path); } cx.globalAlpha = m.t === 'hl' ? 0.45 : 1; if (o.fill) cx.fill(path); else { cx.lineWidth = o.w; cx.setLineDash(o.dash || []); cx.stroke(path); } } cx.restore();
    }
    if (active && active.loop) { const r = active.P.el.getBoundingClientRect(), s = r.width / active.P.w; cx.setTransform(kx * s, 0, 0, ky * s, kx * (r.left - x), ky * (r.top - y)); cx.strokeStyle = css('--accent'); cx.lineWidth = 1.6 / s; cx.setLineDash([6 / s, 5 / s]); cx.beginPath(); active.loop.forEach((q, i) => (i ? cx.lineTo(...q) : cx.moveTo(...q))); cx.stroke(); cx.setLineDash([]); }
    const now = performance.now(); laser = laser.filter(q => now - q[2] < 900); const beam = state.laser.c === 'green' ? '20,190,60' : '255,32,32'; if (laser.length) {
      cx.setTransform(kx, 0, 0, ky, -kx * x, -ky * y); for (let i = 1; i < laser.length; i++) { const a = laser[i - 1], b = laser[i]; if (b[3]) continue; const f = 1 - (now - b[2]) / 900; for (const [w, c] of [[11 * f, `rgba(${beam},${0.3 * f})`], [4 * f + 1, `rgba(${beam},${f})`]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); } }
      const q = laser[laser.length - 1]; cx.fillStyle = `rgb(${beam})`; cx.beginPath(); cx.arc(q[0], q[1], 5, 0, 7); cx.fill(); soon();
    }
  }

  /* ---------- pointers ---------- */
  const PALM = 80, REST = 500, HOLD = 480;     // px of a contact taken for the hand; ms after the Pencil in which a touch is; ms to hold still for a clean shape
  const touches = new Set();
  const isHand = e => e.pointerType === 'touch' && state.pencil && (!state.finger || performance.now() - penT < REST || max(e.width || 0, e.height || 0) > PALM);
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'pen') penT = performance.now(); }, { capture: true, passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) touches.clear(); touches.add(e.pointerId); if (touches.size > 1 && active && active.type === 'touch' && e.timeStamp - active.t0 < 500) drop(); }, { capture: true, passive: true });   // a second finger: zoom or scroll, not writing
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => touches.delete(e.pointerId), { capture: true, passive: true });
  function drop() { if (!active) return; clearTimeout(active.timer); if (active.was) back(active.was); active = null; frameSel(); soon(); }
  const place = (P, e) => { const r = P.el.getBoundingClientRect(), s = r.width / P.w; return [r2((e.clientX - r.left) / s), r2((e.clientY - r.top) / s)]; };
  const near = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)) : 0; return hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
  const encloses = (l, x, y) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [u, v] = l[j]; if ((b > y) !== (v > y) && x < (u - a) * (y - b) / (v - b) + a) c = !c; } return c; };
  const hits = (m, q, r) => { if (BOXED[m.t]) { const [x, y] = into(m, q), [w, h] = sizeOf(m); return x > -r && x < w + r && y > -r && y < h + r; } if (m.f && encloses(m.p, q[0], q[1])) return true; const R = b => r + reach(m, b); return m.p.length < 2 ? hypot(q[0] - m.p[0][0], q[1] - m.p[0][1]) < R(m.p[0]) : m.p.some((b, i) => i && near(q, m.p[i - 1], b) < R(b)); };
  const back = was => was.forEach((l, P) => { P.marks = l; draw(P); });      // the pages as they were when the gesture began
  const alter = (P, l) => { if (!active.was.has(P)) active.was.set(P, P.marks); P.marks = l; draw(P); };
  function cut(m, q, r) {              // what is left of a stroke when a round eraser has been at q
    if (BOXED[m.t]) return []; const S = m.s || m.t === 'hl' || m.d ? (m.s ? m.p : samples(m.p)) : samples(m.p), D = [S[0]];
    for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], k = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2.5)); for (let j = 1; j <= k; j++) D.push(b.map((v, d) => r2((a[d] == null ? v : a[d]) + (v - (a[d] == null ? v : a[d])) * j / k))); }
    const out = [[]]; for (const p of D) if (hypot(p[0] - q[0], p[1] - q[1]) > r + reach(m, p)) out[out.length - 1].push(p); else if (out[out.length - 1].length) out.push([]);
    return out.filter(l => l.length > 1).map(l => { const n = { ...m, i: id(), p: l }; delete n.f; return n; });
  }
  function rub(P, q) {
    const whole = state.tool !== 'eraser' || state.eraser.m === 'whole', r = whole ? 9 / scaleOf(P) : WIDTHS.eraser[state.eraser.w] * (P.w > 1000 ? 1.75 : 1), [Q, dy] = pageAt(P, q[1]);
    for (const N of [Q, ...beside(Q)]) { const at = [q[0], q[1] - dy - offset(N, Q)]; const on = m => m.t !== 'im' && m.t !== 'fig' && hits(m, at, r); if (N.marks.some(on)) alter(N, N.marks.flatMap(m => (!on(m) ? [m] : whole ? [] : cut(m, at, r)))); }      // the writing on a picture or a figure goes, not what it is written on
  }
  const commit = was => { const l = [...was].map(([P, old]) => { const now = P.marks; P.marks = old; return [P.key, now]; }); if (l.length) change(l); };

  /* ---------- select: a loop around marks, or a tap on one; then move, resize, turn, recolor, repeat or delete them ---------- */
  // state.sel = { B: the page whose units are used, l: [[page, id of the mark]] }
  const picked = () => { if (!state.sel) return []; const l = state.sel.l.map(([P, i]) => [P, P.marks.find(m => m.i === i)]).filter(q => q[1]); if (!l.length) state.sel = null; return l; };
  function selBox() { const b = [1e9, 1e9, -1e9, -1e9]; for (const [P, m] of picked()) { const q = boxOf(m), o = offset(P, state.sel.B); b[0] = min(b[0], q[0]); b[1] = min(b[1], q[1] + o); b[2] = max(b[2], q[2]); b[3] = max(b[3], q[3] + o); } const z = 7 / scaleOf(state.sel.B); return [b[0] - z, b[1] - z, b[2] + z, b[3] + z]; }
  // The line, arrow or curved arrow that a clean mark shows, found again from its points (ink-shapes.js), or null. Its height s is that of its middle point over the chord.
  function shapeOf(m) {
    if (!m.s || BOXED[m.t] || ![2, 5, 49, 52].includes(m.p.length)) return null; const n = m.p.length, p = m.p.map(q => q.slice(0, 2)), head = n === 5 || n === 52, b = p[head ? n - 4 : n - 1], a = p[0], d = hypot(b[0] - a[0], b[1] - a[1]); if (d < 1) return null;
    const o = { k: n > 5 ? 'arc' : head ? 'arrow' : 'line', a, b }; if (n > 5) o.s = ((p[24][1] - (a[1] + b[1]) / 2) * (b[0] - a[0]) - (p[24][0] - (a[0] + b[0]) / 2) * (b[1] - a[1])) / (d * d); if (head) o.h = hypot(p[n - 1][0] - b[0], p[n - 1][1] - b[1]);
    const q = InkShapes.path(o); return q.length === n && q.every((v, i) => hypot(v[0] - p[i][0], v[1] - p[i][1]) < 0.5 + 0.01 * d) ? o : null;
  }
  const drawnAs = (m, s) => ({ ...m, p: InkShapes.path(s).map(q => [r2(q[0]), r2(q[1])]) });
  const single = () => { const l = picked(), s = l.length === 1 && shapeOf(l[0][1]); return s ? InkShapes.shift(s, 0, offset(l[0][0], state.sel.B)) : null; };
  // One line or arrow has a handle at each end and one in its middle that bends it. All else has corners, and sides that stretch it, as long as nothing in it (a word, a figure) would be distorted.
  function grips() {
    const z = scaleOf(state.sel.B), s = single(); if (s) return InkShapes.handles(s, 0).filter(h => h.id !== 'move' && (h.id !== 'bend' || hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) * z > 90)).map(h => [h.id, h.x, h.y]);
    const [a, b, c, d] = selBox(), X = (a + c) / 2, Y = (b + d) / 2, l = [['nw', a, b], ['ne', c, b], ['se', c, d], ['sw', a, d], ['turn', X, b - 30 / z < 0 && !(state.flow && state.sel.B.prev) ? d + 30 / z : b - 30 / z]];      // below, where there is no page above
    if (picked().some(q => BOXED[q[1].t])) return l; if ((c - a) * z > 70) l.push(['n', X, b], ['s', X, d]); if ((d - b) * z > 70) l.push(['e', c, Y], ['w', a, Y]); return l;
  }
  let frameEl = null;
  function frameSel() {
    if (frameEl) { frameEl.remove(); frameEl = null; } if (!picked().length || !state.sel.B.el.getClientRects().length) return; const { B } = state.sel, [a, b, c, d] = selBox(), z = scaleOf(B); frameEl = document.createElementNS(NS, 'svg'); frameEl.setAttribute('class', 'marks sel'); frameEl.setAttribute('aria-hidden', 'true');
    frameEl.innerHTML = `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" style="fill:none;stroke:var(--accent);stroke-width:${1.5 / z};stroke-dasharray:${6 / z} ${4 / z}${single() ? ';stroke-opacity:.35' : ''}"/>` + grips().map(([k, x, y]) => (k === 'turn' ? `<path d="M${x} ${y < b ? b : d}V${y}" style="stroke:var(--accent);stroke-width:${1.5 / z}"/>` : '') + (k.length === 1 && 'nesw'.includes(k) ? `<path class="grip" d="M${x - 5 / z} ${y - 5 / z}h${10 / z}v${10 / z}h${-10 / z}z" style="fill:var(--paper);stroke:var(--accent);stroke-width:${2 / z}"/>` : `<circle class="grip" cx="${x}" cy="${y}" r="${7 / z}" style="fill:${k === 'bend' ? 'var(--accent)' : 'var(--paper)'};stroke:var(--accent);stroke-width:${2 / z}"/>`)).join(''); B.el.append(frameEl);
  }
  const letGo = () => { state.sel = state.spot = null; frameSel(); };
  // marks that are in a group are picked with all of it
  const whole = l => { const g = new Set(l.map(([P, i]) => (P.marks.find(m => m.i === i) || {}).g).filter(Boolean)); return g.size ? [...pages.values()].flatMap(P => P.marks.filter(m => (m.g && g.has(m.g)) || l.some(q => q[0] === P && q[1] === m.i)).map(m => [P, m.i])) : l; };
  function selDown(P, e) {           // true when it takes a handle or the marks that are picked
    const q = place(P, e), z = scaleOf(P); if (!picked().length) return false;
    const { B } = state.sel, p = [q[0], q[1] + offset(P, B)], b = selBox(), far = ([, x, y]) => hypot(p[0] - x, p[1] - y), g = grips().filter(h => far(h) < 20 / z).sort((x, y) => far(x) - far(y))[0], inside = p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3];
    if (!g && !inside) return false; active.was = new Map(); active.drag = { k: g ? g[0] : 'move', from: p, box: b, items: picked().map(([Q, m]) => [Q, m, offset(Q, B)]) }; return true;
  }
  // the marks of a drag that is under way, with the pen at p (in the units of the page state.sel.B)
  function selMove(p) {
    const { k, from, box: [a, b, c, d], items } = active.drag; let f, g = 1, t = 0, stretch = false;
    if (['a', 'b', 'bend'].includes(k)) {          // the end or the middle of one line; the head of an arrow that was too short for it grows to its size
      const [Q, m, o] = items[0], s = shapeOf(m), at = InkShapes.handles(s, 0).find(h => h.id === k), len = hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); if (s.h && s.h > 0.44 * len) s.h = max(s.h, 11 * (Q.w > 1000 ? 1.75 : 1), m.w * 4.5);
      const n = InkShapes.drag(s, k, [at.x + p[0] - from[0], at.y + p[1] - from[1]], 1); if (hypot(n.b[0] - n.a[0], n.b[1] - n.a[1]) * scaleOf(Q) < 8) return; alter(Q, (active.was.get(Q) || Q.marks).map(x => (x.i === m.i ? drawnAs(m, n) : x))); frameSel(); return;
    }
    if (k === 'move') f = (x, y) => [x + p[0] - from[0], y + p[1] - from[1]];
    else if (k === 'turn') { const X = (a + c) / 2, Y = (b + d) / 2; t = Math.atan2(p[1] - Y, p[0] - X) - Math.atan2(from[1] - Y, from[0] - X); const near45 = round(t / (Math.PI / 4)) * Math.PI / 4; if (abs(t - near45) < 0.05) t = near45; const C = Math.cos(t), S = Math.sin(t); f = (x, y) => [X + (x - X) * C - (y - Y) * S, Y + (x - X) * S + (y - Y) * C]; }
    else if (k.length === 1) { const side = 'ew'.includes(k), X = k === 'w' ? c : a, Y = k === 'n' ? d : b, u = side ? max(0.05, (p[0] - X) / (from[0] - X)) : 1, v = side ? 1 : max(0.05, (p[1] - Y) / (from[1] - Y)); stretch = true; f = (x, y) => [X + (x - X) * u, Y + (y - Y) * v]; }
    else { const X = k.includes('w') ? c : a, Y = k.includes('n') ? d : b, u = [from[0] - X, from[1] - Y]; g = max(0.12, ((p[0] - X) * u[0] + (p[1] - Y) * u[1]) / (u[0] * u[0] + u[1] * u[1])); f = (x, y) => [X + (x - X) * g, Y + (y - Y) * g]; }
    const news = new Map(); for (const [Q, m, o] of items) { if (!news.has(Q)) news.set(Q, new Map()); const s = stretch && shapeOf(m); if (s && s.h) { const h = q => { const [x, y] = f(q[0], q[1] + o); return [x, y - o]; }, n = shapeOf({ ...m, p: InkShapes.path({ ...s, h: 0 }).map(h) }) || {}; news.get(Q).set(m.i, drawnAs(m, { ...s, a: h(s.a), b: h(s.b), ...(s.s ? { s: n.s || s.s } : {}) })); continue; }      // the head of an arrow keeps its form
      news.get(Q).set(m.i, { ...m, ...(m.t === 'tx' ? { w: max(6, r2(m.w * g)) } : BOXED[m.t] ? { k: m.k * g, ...(m.l && m.l.w ? { l: { ...m.l, w: m.l.w * g } } : {}) } : {}), ...(BOXED[m.t] && t ? { a: (m.a || 0) + t } : {}), p: m.p.map(q => { const [x, y] = f(q[0], q[1] + o); return [r2(x), r2(y - o), ...q.slice(2)]; }) }); }
    news.forEach((l, Q) => alter(Q, (active.was.get(Q) || Q.marks).map(m => l.get(m.i) || m))); frameSel();
  }
  // the mark under a tap, pictures last
  function under(P, q) { const [Q, dy] = pageAt(P, q[1]), l = [Q, ...beside(Q)].map(N => [N, [q[0], q[1] - dy - offset(N, Q)]]); for (const pic of [false, true]) for (const [N, at] of l) { const m = [...N.marks].reverse().find(m => (m.t === 'im') === pic && hits(m, at, 9 / scaleOf(P))); if (m) return [[N, m.i]]; } return []; }
  function selUp(e) {
    const { P, loop, drag, was } = active; active = null; soon();
    let tapped = loop; if (drag && !was.size) { if (drag.k !== 'move') return; tapped = [place(P, e)]; }      // a tap inside the frame picks what is there
    else if (drag) {                   // a mark that was moved onto another page goes there
      const moved = picked(); const B = state.sel.B, l = new Map(), get = Q => { if (!l.has(Q)) l.set(Q, Q.marks); return l.get(Q); }, sel = [];
      for (const [Q, m] of moved) { const [H, n] = home(Q, m); if (H === Q) l.set(Q, get(Q).map(x => (x === m ? n : x))); else { l.set(Q, get(Q).filter(x => x !== m)); l.set(H, [...get(H), n]); } sel.push([H, n.i]); }
      was.forEach((old, Q) => { Q.marks = old; }); state.sel = { B, l: sel }; change([...l].map(([Q, m]) => [Q.key, m])); return;
    }
    const way = tapped, xs = way.map(q => q[0]), ys = way.map(q => q[1]), small = max(...xs) - min(...xs) < 8 / scaleOf(P) && max(...ys) - min(...ys) < 8 / scaleOf(P); let l = [];
    if (small) l = under(P, way[0]);
    else for (const [N, dy] of [pageAt(P, min(...ys)), pageAt(P, max(...ys))].flatMap(([Q]) => [Q, ...beside(Q)]).filter((q, i, a) => a.indexOf(q) === i).map(Q => [Q, offset(Q, P)])) for (const m of N.marks) { const pts = BOXED[m.t] ? corners(m) : m.p; if (pts.filter(q => encloses(way, q[0], q[1] + dy)).length >= 0.6 * pts.length) l.push([N, m.i]); }
    l = whole(l); state.sel = l.length ? { B: P, l } : null; state.spot = small && !l.length ? { P, at: way[0] } : null; frameSel(); onChange();
  }
  const redo1 = f => { const l = new Map(); for (const [P, m] of picked()) l.set(P, (l.get(P) || P.marks).flatMap(x => (x === m ? f(m) : [x]))); if (l.size) change([...l].map(([P, m]) => [P.key, m])); };
  function remove() { redo1(() => []); letGo(); onChange(); }
  // copies of marks, in the units of page P, moved by dx and dy; they are picked then. Groups stay together, under new names.
  function put(P, marks, dx = 0, dy = 0) {
    const l = new Map(), sel = [], names = {}; for (const m of marks) { const [Q, n] = home(P, { ...shifted(m, dx, dy), i: id() }); if (n.g) n.g = names[n.g] = names[n.g] || id(); l.set(Q, [...(l.get(Q) || Q.marks), n]); sel.push([Q, n.i]); } if (!l.size) return;
    endText(); state.tool = 'select'; state.spot = null; change([...l].map(([P, m]) => [P.key, m])); state.sel = { B: P, l: sel }; frameSel(); onChange();
  }
  const around = l => l.map(boxOf).reduce((a, b) => [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]);
  const center = (P, marks, at) => { const b = around(marks); put(P, marks, r2(at[0] - (b[0] + b[2]) / 2), r2(at[1] - (b[1] + b[3]) / 2)); };
  const flat = () => picked().map(([P, m]) => shifted(m, 0, offset(P, state.sel.B)));      // what is picked, in the units of one page
  const repeat = () => { if (picked().length) put(state.sel.B, flat(), 18, 18); };
  // what was copied goes from one section to another in the same tab
  let clip = null; const CLIP = 'oa-clip';
  function copy() { const l = picked(); if (!l.length) return false; clip = { t: Date.now(), w: state.sel.B.w, l: flat() }; try { sessionStorage.setItem(CLIP, JSON.stringify(clip)); } catch (e) { try { sessionStorage.removeItem(CLIP); } catch (x) { /* none */ } } return true; }
  function copied() { if (!clip) try { const v = JSON.parse(sessionStorage.getItem(CLIP)); if (v) clip = { t: +v.t || 0, w: +v.w || 0, l: clean(v.l) }; } catch (e) { /* none */ } return clip && clip.l.length ? clip : null; }
  const paste = (P, at) => { if (copied()) center(P, clip.l, at); };
  function all(P) { if (!P.marks.length) return; endText(); state.tool = 'select'; state.spot = null; state.sel = { B: P, l: whole(P.marks.map(m => [P, m.i])) }; frameSel(); onChange(); }
  const group = on => { const g = id(); redo1(m => { const n = { ...m }; if (on) n.g = g; else delete n.g; return [n]; }); };
  function apart() {                   // figures become ordinary lines and texts
    const sel = [], B = state.sel && state.sel.B; if (!picked().some(q => q[1].t === 'fig')) return;
    const l = new Map(); for (const [P, m] of picked()) l.set(P, (l.get(P) || P.marks).flatMap(x => { if (x !== m) return [x]; const out = m.t !== 'fig' ? [m] : loose(m).map(q => ({ ...q, i: id(), ...(m.b ? { b: m.b, y: m.y } : {}) })); out.forEach(q => sel.push([P, q.i])); return out; }));
    change([...l].map(([P, m]) => [P.key, m])); state.sel = { B, l: sel }; frameSel(); onChange();
  }
  const loose = m => m.m.flatMap((q, j) => {
    const l = inFigure(m)[j], c = l.c === 'rule' ? 'gray' : l.c, w = r2((l.w || 0) * m.k), at = (x, y) => outOf(m, x * m.k, y * m.k).map(r2);
    if (q.q == null) return [{ t: 'pen', c, w: max(0.5, w), s: 1, p: q.p.map(v => at(...v)), ...(l.dash ? { d: l.dash[0] < 0.1 ? 'dot' : 'dash' } : {}), ...(q.f ? { f: 1 } : {}) }];
    const s = q.s * m.k; return q.q.trim() ? [{ t: 'tx', c, w: max(0.5, r2(s)), x: q.q, p: [at(l.x, l.y - words({ x: q.q, w: s }).base / m.k)], ...(m.a ? { a: m.a } : {}) }] : [];
  });
  // o = { c }, { w: step }, { d } or { f }, for the marks picked
  const restyle = o => redo1(m => {
    const n = { ...m }, w = o.w == null ? 0 : r2(WIDTHS[m.t === 'im' ? 'tx' : m.t][o.w] * (state.sel.B.w > 1000 ? 1.75 : 1)); if (m.t === 'im') return [m];
    if (m.t === 'fig') n.l = { ...m.l, ...(o.c ? { c: o.c } : {}), ...(w ? { w } : {}), ...(o.d != null ? { d: o.d } : {}) }; else if (o.c && COLORS[m.t].includes(o.c)) n.c = o.c;
    if (w && m.t === 'eq') n.k = w; else if (w && m.t !== 'fig') n.w = w; if (o.d != null && m.t === 'pen') { if (o.d) n.d = o.d; else delete n.d; } if (o.f != null && closed(m)) { if (o.f) n.f = 1; else delete n.f; } return [n];
  });

  /* ---------- text ---------- */
  let ed = null, spot = null;          // the text being typed; where the text tool was tapped
  // Safari on the iPad shows its keyboard only for a focus set in the tap itself, so the box opens in the touchend or in the click
  function openText() {
    if (!spot || state.tool !== 'tx') return; const { P, q } = spot; spot = null; endText(); const [Q, dy] = pageAt(P, q[1]), at = [q[0], q[1] - dy], old = [...Q.marks].reverse().find(m => m.t === 'tx' && hits(m, at, 3)), w = old ? old.w : WIDTHS.tx[state.tx.w] * (P.w > 1000 ? 1.75 : 1), el = document.createElement('textarea');
    ed = { P: Q, old, w, c: old ? old.c : state.tx.c, x: old ? old.p[0][0] : max(4, at[0]), y: old ? old.p[0][1] : at[1] - w * 0.6, el }; el.className = 'typing'; el.setAttribute('aria-label', 'Text'); el.value = old ? old.x : ''; el.spellcheck = false; el.wrap = 'off'; el.rows = 1;
    const fit = () => { const t = words({ x: el.value || ' ', w }); Object.assign(el.style, { left: ed.x + 'px', top: ed.y + 'px', fontSize: w + 'px', width: t.w + w + 'px', height: t.h + 2 + 'px', color: `var(--pen-${ed.c})`, ...(old && old.a ? { transformOrigin: '0 0', transform: `rotate(${old.a}rad)` } : {}) }); };
    el.oninput = fit; el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') endText(); }; el.onblur = endText; if (old) element(old).style.visibility = 'hidden'; Q.el.append(el); fit(); el.focus();
  }
  function endText() {
    if (!ed) return; const { P, old, w, c, x, y, el } = ed, room = P.w - x - 8; ed = null; el.onblur = null; el.remove(); if (old) element(old).style.visibility = '';
    // a line that would leave the page is broken between two words
    const wide = t => { pen2d.font = `${w}px ${css('--f-body')}`; return pen2d.measureText(t).width; }, text = el.value.replace(/\r/g, '').replace(/\s+$/, '').split('\n').flatMap(line => { const out = []; let now = ''; for (const t of line.split(/(?<= )/)) { if (now && wide((now + t).trimEnd()) > room) { out.push(now.trimEnd()); now = ''; } now += t; } return [...out, now]; }).join('\n').slice(0, 2000);
    if (old && (text === old.x)) return; if (!text.trim()) { if (old) change([[P.key, P.marks.filter(m => m !== old)]]); return; }
    const [Q, m] = home(P, { i: old ? old.i : id(), t: 'tx', c, w: r2(w), x: text, p: [[r2(x), r2(y)]], ...(old && old.a ? { a: old.a } : {}), ...(old && old.g ? { g: old.g } : {}) }); if (Q === P) change([[P.key, old ? P.marks.map(k => (k === old ? m : k)) : [...P.marks, m]]]); else change([[P.key, P.marks.filter(k => k !== old)], [Q.key, [...Q.marks, m]]]);
  }

  function add(e, last) {               // last = the point before, whose pressure and tilt the end of a line keeps, because the pen leaves the page without any
    const { P, m, soft } = active, raw = place(P, e), pr = e.pointerType === 'pen' && e.pressure > 0 && (m.t === 'pen' || m.t === 'pc') && !m.d ? e.pressure : null, tilt = pr != null && m.t === 'pc' ? tiltOf(e) : 0;
    if (!active.soft) active.soft = [...raw, ...(pr == null && last ? last.slice(2) : [pr, tilt])]; else { soft[0] += (raw[0] - soft[0]) * 0.55; soft[1] += (raw[1] - soft[1]) * 0.55; if (pr != null) { soft[2] += (pr - soft[2]) * 0.3; soft[3] += (tilt - soft[3]) * 0.2; } }      // takes out the tremor of a fast stylus
    const s = active.soft, l = m.p[m.p.length - 1]; if (l && hypot(s[0] - l[0], s[1] - l[1]) * scaleOf(P) < 0.6) return; m.p.push([r2(s[0]), r2(s[1]), ...(s[2] == null ? [] : [r2(s[2]), ...(r2(s[3]) ? [r2(s[3])] : [])])]);
  }
  function hold(e) {                   // the pen rests at the end of a stroke: a drawn line, arrow, circle or box becomes a clean one
    if (!active.at || hypot(e.clientX - active.at[0], e.clientY - active.at[1]) > 4) { active.at = [e.clientX, e.clientY]; clearTimeout(active.timer); active.timer = setTimeout(() => {
      if (!active || !active.m || active.m.s || active.m.p.some(q => q[3] > 0.4)) return; const end = active.soft; active.soft = null; add(e, end); const { P, m } = active, k = scaleOf(P), sh = InkShapes.recognize(m.p.map(q => [q[0] * k, q[1] * k]), { lineOnly: m.t === 'hl' }); if (!sh) return;
      m.p = InkShapes.path(sh).map(q => [r2(q[0] / k), r2(q[1] / k)]); m.s = 1; soon();
    }, HOLD); }
  }
  function down(P, e) {
    const side = e.pointerType === 'pen' && (e.button === 5 || e.button === 2 || !!(e.buttons & 34)); if (!state.tool || (e.button > 0 && !side)) return;
    if (e.pointerType === 'pen' && !state.pencil) { state.pencil = true; try { sessionStorage.setItem('oa-pencil', '1'); } catch (x) { /* private mode */ } onChange(); }
    if (isHand(e) || (e.pointerType === 'touch' && touches.size > 1)) return;
    if (active) { if (e.pointerType === 'pen' && active.type !== 'pen') drop(); else return; }
    hush(); state.spot = null; e.preventDefault(); try { P.pad.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    active = { P, id: e.pointerId, type: e.pointerType, t0: e.timeStamp, at0: [e.clientX, e.clientY], far: 0, undo: undo.length }; const { tool } = state;
    if (side || tool === 'eraser') { active.was = new Map(); active.rub = true; rub(P, place(P, e)); return; }
    if (tool === 'laser') { active.laser = true; laser.push([e.clientX, e.clientY, performance.now(), 1]); soon(); return; }
    if (tool === 'tx') { active.type2 = 'tx'; active.q = place(P, e); return; }
    if ((tool === 'select' || tool === 'shape') && selDown(P, e)) return; if (state.sel) { letGo(); onChange(); }
    if (tool === 'select') { active.loop = [place(P, e)]; onChange(); return; }
    const s = state[tool], big = P.w > 1000 ? 1.75 : 1; active.m = { i: id(), t: tool === 'shape' ? 'pen' : tool, c: s.c, w: r2(WIDTHS[tool][s.w] * big), ...(s.d ? { d: s.d } : {}), ...(tool === 'shape' && s.f && !OPEN.includes(s.k) ? { f: 1 } : {}), p: [] };
    if (tool === 'shape') { active.from = place(P, e); active.m.s = 1; active.m.p = [active.from]; } else { add(e); hold(e); } soon();
  }
  function move(e) {
    if (!active || active.id !== e.pointerId) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [], all = l.length ? l : [e], { P } = active; active.far = max(active.far, hypot(e.clientX - active.at0[0], e.clientY - active.at0[1]));
    if (active.rub) all.forEach(q => rub(P, place(P, q))); else if (active.laser) { all.forEach(q => laser.push([q.clientX, q.clientY, performance.now()])); soon(); }
    else if (active.q) return; else if (active.loop) { all.forEach(q => active.loop.push(place(P, q))); soon(); } else if (active.drag) { if (active.far > 3) { const q = place(P, e); selMove([q[0], q[1] + offset(P, state.sel.B)]); } }
    else if (active.from) { const { m, from } = active, q = place(P, e); m.p = InkShapes.path(InkShapes.make(state.shape.k, from, q, { h: max(11 * (P.w > 1000 ? 1.75 : 1), m.w * 4.5), least: 2, even: e.shiftKey })).map(v => [r2(v[0]), r2(v[1])]); soon(); }
    else { if (!active.m.s) all.forEach(add); hold(e); soon(); }
  }
  /* Two quick taps of the Pencil on one spot change to the eraser, and back to the tool before it. The two dots do not stay. The spot is
     small and the time short, so that the dots of a colon are not taken for it. After js/ink.js of ml-to-genai by Sabit Ekin. */
  let tap = null, before = 'pen';
  function flips(a, e) {
    const p = tap; tap = null; if (a.type !== 'pen' || a.far > 5 || e.timeStamp - a.t0 > 220 || !['pen', 'pc', 'hl', 'eraser'].includes(state.tool) || (a.rub && undo.length > a.undo)) return false;
    if (!p || a.t0 - p.t > 300 || hypot(a.at0[0] - p.at[0], a.at0[1] - p.at[1]) > 8) { tap = { at: a.at0, t: e.timeStamp, undo: a.undo }; return false; }
    while (undo.length > p.undo) step(undo, redo); redo = []; if (state.tool === 'eraser') state.tool = before; else { before = state.tool; state.tool = 'eraser'; } onChange('flip'); return true;
  }
  function up(e) {
    if (!active || active.id !== e.pointerId) return; const { P, m, was } = active; if (e.type === 'pointercancel' && active.type === 'touch') { drop(); return; }
    clearTimeout(active.timer); const a = active; if (a.loop || a.drag) { selUp(e); return; } if (a.q) { active = null; if (a.far < 12 && e.type === 'pointerup') spot = { P, q: a.q }; return; }
    if (a.rub) { active = null; commit(was); flips(a, e); return; }
    if (a.from && a.far < 5) { active = null; soon(); const l = whole(under(P, a.from)); if (l.length) { state.sel = { B: P, l }; frameSel(); onChange(); } return; }      // a tap with the shape tool picks a mark, to change it
    if (m && !m.s && e.type === 'pointerup') { const end = active.soft; active.soft = null; add(e, end); } active = null; soon(); if (m) { const [Q, n] = home(P, m); change([[Q.key, [...Q.marks, n]]]); flips(a, e); }
  }

  function attach(el, key, w, h) {
    const svg = c => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'marks ' + c); s.setAttribute('aria-hidden', 'true'); el.append(s); return s; };
    const P = { el, key, w, h, prev: null, next: null, flows: h > w, marks: [], seen: new Map(), tag: null, pic: svg('pic'), hl: svg('hl'), pen: svg('pen'), pad: document.createElement('div') }; P.pad.className = 'pad'; el.append(P.pad); pages.set(key, P);
    P.pad.addEventListener('pointerdown', e => down(P, e)); P.pad.addEventListener('pointermove', move); P.pad.addEventListener('pointerup', up); P.pad.addEventListener('pointercancel', up);
    P.pad.addEventListener('click', openText); P.pad.addEventListener('contextmenu', e => e.preventDefault());
    // iPad Safari takes quick touches for taps, a text selection or Scribble and then drops their pointer events. Claiming the touch stops that,
    // and keeps the Pencil from scrolling. A finger's touch is left alone, so that it can scroll and zoom.
    const claim = e => { if (e.type === 'touchend') openText(); if (state.tool && e.cancelable && (performance.now() - penT < REST || [...e.touches, ...e.changedTouches].some(t => t.touchType === 'stylus' || (state.pencil && 2 * max(t.radiusX || 0, t.radiusY || 0) > PALM)))) e.preventDefault(); };
    ['touchstart', 'touchmove', 'touchend'].forEach(t => P.pad.addEventListener(t, claim, { passive: false }));
  }
  const saveLook = () => { try { localStorage.setItem('oa-ink2', JSON.stringify(Object.fromEntries(Object.keys(LOOK).map(t => [t, state[t]])))); } catch (e) { /* none */ } };
  function readLook() { const v = JSON.parse(localStorage.getItem('oa-ink2') || '{}'); for (const t in LOOK) { const o = v[t] || {}, s = state[t]; if (COLORS[t] && COLORS[t].includes(o.c)) s.c = o.c; if (WIDTHS[t] && WIDTHS[t][o.w]) s.w = o.w; if (['', 'dash', 'dot'].includes(o.d) && 'd' in s) s.d = o.d; if (KINDS.includes(o.k)) s.k = o.k; if (o.m === 'part' || o.m === 'whole') s.m = o.m; if (t === 'shape') s.f = o.f === true; } }
  return {
    state, COLORS, WIDTHS, KINDS, pages, attach, outline, coats, grain, TILE, words, boxOf, token, css, change, extras, merges, picked, remove, repeat, restyle, BOXED, OPEN, TINT, ink, inFigure, sizeOf, outOf, closed, element, shapeOf, center, none() { letGo(); onChange(); }, copy, copied, paste, all, group, apart, replace, settled: hush,
    // made() runs when the extras are known and before the marks are read: it can add the reader's own pages
    async start(name, keys, tell, made) {
      prefix = name + '/'; onChange = tell; try { state.pencil = sessionStorage.getItem('oa-pencil') === '1'; readLook(); } catch (e) { /* none */ }
      for (const k of keys) extras[k] = await read(k); if (made) made(); await Promise.all([...pages.values()].map(P => this.load(P)));
    },
    async load(P) { const was = gone.get(P.key), v = was || await read(P.key); gone.delete(P.key); if (!v) return; const l = was ? was.marks : clean(v.marks); P.seen = was ? was.seen : byId(l); P.tag = was ? was.tag : tagOf(v); P.marks = apply(l, { put: P.marks, del: [] }); },
    // which pages follow each other without a gap (none: the pages are apart)
    link(l) { pages.forEach(P => { P.prev = P.next = null; }); state.flow = l.length > 0; l.forEach((P, i) => { P.prev = l[i - 1] || null; P.next = l[i + 1] || null; }); },
    detach(k) { const P = pages.get(k); if (P) { pages.delete(k); gone.set(k, P); if (state.sel) letGo(); } }, offset, tall, near: blockAt, topOf,
    settle: () => { if (state.sel && !state.sel.B.el.getClientRects().length) letGo(); if (!active) pages.forEach(P => { if (P.marks.length) settle(P); }); pages.forEach(P => { if (!P.flows || P.el.getClientRects().length) draw(P); }); frameSel(); },
    pick(tool) { hush(); state.spot = null; if (active) drop(); endText(); if (tool !== 'select') letGo(); state.tool = tool; if (tool === 'pc') masked(); onChange(); }, look(t, o) { Object.assign(state[t], o); saveLook(); onChange(); },
    finger(on) { state.finger = on; onChange(); }, undo: () => step(undo, redo), redo: () => step(redo, undo), can: () => [undo, redo].map(l => l.filter(there).length), busy: () => !!active,
    keep(k, v) { extras[k] = v; keep(k); }, flush, clean, redraw: soon
  };
})();

/* Saves the notes or the slides as a PDF. The clean PDF was made when the site was built (tools/print.js); here the marks are laid
   over its pages, as vectors. A figure whose values were changed is drawn anew, as a picture, over the one on the page, and typed
   answers are written into their boxes. map = where each block of a page is in the PDF, in the units of the page. */
const Export = (() => {
  let PDFLib = null; const light = {};
  const load = async src => { try { PDFLib = PDFLib || await import(new URL(src, location.href).href); } catch (e) { throw new Error('A part of the site could not be loaded. Check the connection and try again.'); } };
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('The PDF of this section could not be loaded. Check the connection and try again.'); return r; };
  // the colors for paper, whatever the theme on the screen
  function paper(n) { if (!light[n]) { const e = document.createElement('i'); e.className = 'lightscope'; document.body.append(e); light[n] = getComputedStyle(e).getPropertyValue(n).trim(); e.remove(); } return light[n]; }
  const rgb = h => PDFLib.rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

  /* draws an SVG figure on a canvas: line, polyline, polygon, path, circle, rect and text, as fig.js makes them */
  function picture(svg, k) {
    const box = document.createElement('div'); box.className = 'lightscope'; box.style.cssText = 'position:absolute;left:0;top:0;width:704px;opacity:0;pointer-events:none;z-index:-1'; const fig = document.createElement('figure'), q = svg.cloneNode(true); fig.append(q); box.append(fig); document.body.append(box);
    const V = svg.viewBox.baseVal, cv = document.createElement('canvas'); cv.width = Math.round(V.width * k); cv.height = Math.round(V.height * k); const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#fff'; c.fillRect(0, 0, V.width, V.height);
    q.querySelectorAll('line,polyline,polygon,path,circle,rect,text').forEach(e => {
      const s = getComputedStyle(e), a = n => parseFloat(e.getAttribute(n) || 0), fill = s.fill !== 'none' && s.fill, stroke = s.stroke !== 'none' && s.stroke; c.save(); c.lineWidth = parseFloat(s.strokeWidth) || 1; c.lineJoin = s.strokeLinejoin; c.lineCap = s.strokeLinecap; c.setLineDash((e.getAttribute('stroke-dasharray') || '').split(/[ ,]+/).filter(Boolean).map(Number)); if (fill) c.fillStyle = fill; if (stroke) c.strokeStyle = stroke;
      if (e.tagName === 'text') {
        const m = e.transform.baseVal.consolidate(); if (m) c.transform(m.matrix.a, m.matrix.b, m.matrix.c, m.matrix.d, m.matrix.e, m.matrix.f); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; c.textAlign = { middle: 'center', end: 'right' }[s.textAnchor] || 'left';
        if (stroke) c.strokeText(e.textContent, a('x'), a('y')); c.fillText(e.textContent, a('x'), a('y'));
      } else {
        const p = new Path2D(e.tagName === 'path' ? e.getAttribute('d') : undefined);
        if (e.tagName === 'line') { p.moveTo(a('x1'), a('y1')); p.lineTo(a('x2'), a('y2')); } else if (e.points) { [...e.points].forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y))); if (e.tagName === 'polygon') p.closePath(); } else if (e.tagName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 2 * Math.PI); else if (e.tagName === 'rect') p.rect(a('x'), a('y'), a('width'), a('height'));
        if (fill) c.fill(p); if (stroke) c.stroke(p);
      }
      c.restore();
    });
    box.remove(); return new Promise(ok => cv.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
  }

  // the words of a figure, as one picture of its size
  function wordsOf(m, k) {
    const cv = document.createElement('canvas'), pad = 12; cv.width = Math.ceil((m.e[0] + 2 * pad) * k); cv.height = Math.ceil((m.e[1] + 2 * pad) * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(pad, pad);
    Ink.inFigure(m).forEach(q => { if (q.q == null) return; c.font = `${q.s}px ${Ink.css('--f-body')}`; c.fillStyle = paper(Ink.ink(q.c)); c.fillText(q.q, q.x, q.y); }); return new Promise(ok => cv.toBlob(async b => ok({ bytes: new Uint8Array(await b.arrayBuffer()), pad, w: cv.width / k, h: cv.height / k }), 'image/png'));
  }
  // a text as a picture, so that every letter and symbol the reader can type is in the PDF
  function letters(m) {
    const t = Ink.words(m), k = 5, cv = document.createElement('canvas'), w = t.w + 4; cv.width = Math.ceil(w * k); cv.height = Math.ceil(t.h * k); const c = cv.getContext('2d'); c.scale(k, k); c.font = `${m.w}px ${Ink.css('--f-body')}`; c.fillStyle = paper(Ink.token(m)); t.l.forEach((x, i) => c.fillText(x, 0, t.base + i * t.h / t.l.length));
    return new Promise(ok => cv.toBlob(async b => ok({ bytes: new Uint8Array(await b.arrayBuffer()), w: cv.width / k, h: cv.height / k }), 'image/png'));
  }
  // the color and the lines of the design, laid over the page like a tint: what is dark stays dark
  function paperOn(page, lines, unit, BlendMode, LineCapStyle) {
    const { width, height } = page.getSize(), s = width / unit, blendMode = BlendMode.Multiply, c = paper('--paper'), rule = rgb(paper('--rule')), slide = unit > 1000; if (c !== '#ffffff') page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(c), blendMode });
    const put = (step, o, cross) => { for (let y = step; y < height / s; y += step) page.drawLine({ start: { x: 0, y: height - y * s }, end: { x: width, y: height - y * s }, color: rule, blendMode, thickness: s, opacity: 0.26, ...o }); if (cross) for (let x = step; x < unit; x += step) page.drawLine({ start: { x: x * s, y: 0 }, end: { x: x * s, y: height }, color: rule, blendMode, thickness: s, opacity: 0.26, ...o }); };
    if (lines === 'ruled') put(slide ? 40 : 32); else if (lines === 'grid') put(slide ? 40 : 24, {}, true); else if (lines === 'eng') { put(16, { opacity: 0.2 }, true); put(80, { opacity: 0.2 }, true); } else if (lines === 'dots') { const g = slide ? 40 : 22; put(g, { dashArray: [0.01, g * s], lineCap: LineCapStyle.Round, thickness: 2.4 * s, opacity: 0.6 }); }
  }

  // some pages of the PDF as a file of its own; the name is a picture, so that every letter is possible
  async function some(doc, pages, { only, name, day }, unit, title) {
    await doc.flush(); const out = await PDFLib.PDFDocument.create(), keep = pages.map((p, i) => (only.includes(p.key) ? i : -1)).filter(i => i >= 0), l = await out.copyPages(doc, keep), cv = document.createElement('canvas'), k = 4, w = unit - 112; cv.width = w * k; cv.height = 20 * k; const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = paper('--ink');
    const put = (text, px, x) => { c.font = `${px}px ${Ink.css('--f-body')}`; c.textAlign = x ? 'right' : 'left'; c.fillText(text, x, 15, w - 170); }; put(name ? `Name: ${name}` : 'Name:', 15, 0); put(day, 13, w);
    const top = await out.embedPng(await new Promise(ok => cv.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'))); l.forEach(p => { out.addPage(p); const { width, height } = p.getSize(), s = width / unit; p.drawImage(top, { x: 56 * s, y: height - 40 * s, width: w * s, height: 20 * s }); }); out.setTitle(title.replace(/notes$/, 'practice')); return out;
  }

  /* The grain of the pencil in the PDF: a soft mask over the page, made of gray tiles, so that the lines stay outlines and the file small. A tile holds one
     more row and column of its pattern on each side, which lie under its neighbors, or some readers show a seam between two of them. */
  function grains(doc) {
    const { context } = doc, tiles = [], made = {};
    const tile = g => { if (tiles[g]) return tiles[g]; const { n, a } = Ink.grain(g), N = n + 2, b = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = a[(y + n - 1) % n * n + (x + n - 1) % n]; return (tiles[g] = context.register(context.flateStream(b, { Type: 'XObject', Subtype: 'Image', Width: N, Height: N, ColorSpace: 'DeviceGray', BitsPerComponent: 8, Interpolate: true }))); };
    return (g, w, h, z) => {           // z = the size of a tile on this page
      const k = [g, w, h, z].join(); if (made[k]) return made[k]; const { n } = Ink.grain(g), e = z / n, q = v => v.toFixed(3), l = []; for (let y = 0; y < h; y += z) for (let x = 0; x < w; x += z) l.push(`q ${q(z + 2 * e)} 0 0 ${q(z + 2 * e)} ${q(x - e)} ${q(h - y - z - e)} cm /T Do Q`);
      const form = context.register(context.flateStream(l.join('\n'), { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, w, h], Group: { Type: 'Group', S: 'Transparency', CS: 'DeviceGray' }, Resources: { XObject: { T: tile(g) } } }));
      return (made[k] = context.register(context.obj({ Type: 'ExtGState', SMask: { Type: 'Mask', S: 'Luminosity', G: form } })));
    };
  }

  /* pages = [{ key, own (an added empty page), marks, guests: [{ from, part, m }] (marks of a neighbor that reach into this page), figs: [{ svg, b, dy, x, w, h }], fields: [{ text, b, dy, x, size }] }] in the order of the PDF;
     dy = how far below the top of its block b. part = { only: [keys], name, day } gives these pages alone, with the name and the day at the top */
  async function make({ pdf, map, pages, unit, lib: src, title, design, part }) {
    const [bytes, tops] = await Promise.all([get(pdf).then(r => r.arrayBuffer()), get(map).then(r => r.json()), load(src)]);
    const { PDFDocument, BlendMode, LineCapStyle, StandardFonts, pushGraphicsState, popGraphicsState, setLineJoin, LineJoinStyle, radians, setGraphicsState } = PDFLib, doc = await PDFDocument.load(bytes, { updateMetadata: false }), num = pages.some(p => p.fields.length) && await doc.embedFont(StandardFonts.TimesRoman);
    if (doc.getPageCount() !== pages.filter(p => !p.own).length) throw new Error('The PDF belongs to another version of this section. Reload the page and try again.'); doc.setTitle(title);
    const grain = grains(doc), { width: W0, height: H0 } = doc.getPage(0).getSize(); pages.forEach((p, i) => { if (p.own) doc.insertPage(i, [W0, H0]); }); const sheets = doc.getPages(), high = H0 / W0 * unit;      // the reader's own pages
    for (let i = 0; i < pages.length; i++) {
      const { key, marks, figs, fields, guests } = pages[i], page = sheets[i], { width, height } = page.getSize(), s = width / unit, top = tops[key] || {};
      if (design != null) paperOn(page, design, unit, BlendMode, LineCapStyle);
      for (const f of figs) { const im = await doc.embedPng(await picture(f.svg, 4)), y = top[f.b]; page.drawImage(im, { x: f.x * s, y: height - (y + f.dy + f.h) * s, width: f.w * s, height: f.h * s }); }
      /* An answer stays in its box: the letters get smaller, down to 11 of 16 units. What is still too long stands below the answers in full, with a word in the box that says so. */
      const under = {}, wide = (t, z) => num.widthOfTextAtSize(t, z), ink = rgb(paper('--pen-blue')), put = (t, x, y, z) => page.drawText(t, { x: x * s, y: height - y * s, size: z * s, font: num, color: ink });
      for (const f of fields) {
        const y = top[f.b] + f.dy, z = Math.min(f.size, f.size * f.room / wide(f.text, f.size)); if (z >= 11) { put(f.text, f.x, y + z * 0.33, z); continue; }
        put('see below', f.x, y + 4, 12); const l = ['']; for (const c of `${f.name}: ${f.text}`) { if (wide(l[l.length - 1] + c, 13) > f.below.w) l.push(''); l[l.length - 1] += c; }
        const n = under[f.b] || 0; l.forEach((t, k) => put(t, f.below.x, top[f.b] + f.below.dy + 14 + 15 * (n + k), 13)); under[f.b] = n + l.length;
      }
      page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round));
      // A mark that reaches into the next page of the continuous notes is on that page too, if much of it is there or its own page of the PDF has no room for it.
      const here = guests.filter(g => { const at = tops[g.from] || {}, own = pages.find(p => p.key === g.from).marks.find(m => m.i === g.m.i), b = Ink.boxOf(own), dy = own.b && at[own.b] != null ? at[own.b] - own.y : 0; return g.part > 0.3 || b[3] + dy > high || b[1] + dy < 0; }).map(g => g.m), all = [...marks, ...here];
      const layer = m => (m.t === 'im' ? 0 : m.t === 'hl' ? 1 : m.t === 'pc' ? 2 : 3), down = m => (m.b && top[m.b] != null ? top[m.b] - m.y : 0);
      const lines = all.filter(m => m.t === 'pc').flatMap(m => Ink.coats(m, down(m)).map(o => [o, rgb(paper(Ink.token(m)))])), graphite = () => [0, 1, 2].forEach(g => {
        const l = lines.filter(q => q[0].g === g); if (!l.length) return; page.pushOperators(pushGraphicsState(), setGraphicsState(page.node.newExtGState('Grain', grain(g, width, height, Ink.TILE * (unit > 1000 ? 1.75 : 1) * s))));
        for (const [o, c] of l) page.drawSvgPath(o.d, { x: 0, y: height, scale: s, ...(o.w ? { borderColor: c, borderWidth: o.w, borderLineCap: LineCapStyle.Round, borderOpacity: o.at, ...(o.dash ? { borderDashArray: o.dash } : {}) } : { color: c, opacity: o.at }) }); page.pushOperators(popGraphicsState());
      });
      for (const k of [0, 1, 2, 3]) { if (k === 2) graphite(); else for (const m of all.filter(m => layer(m) === k)) {
        if (Ink.BOXED[m.t]) {          // drawn in units of its own, then moved, scaled and turned
          const q = { ...m, p: [[m.p[0][0], m.p[0][1] + down(m)]] }, k = m.k || 1, rotate = radians(-(m.a || 0)), at = (x, y) => { const v = Ink.outOf(q, x, y); return { x: v[0] * s, y: height - v[1] * s }; };
          const put = async (b, x, y, w, h) => { const im = await (b[0] === 0xff ? doc.embedJpg(b) : doc.embedPng(b)); page.drawImage(im, { ...at(x, y + h), width: w * s, height: h * s, rotate }); }, path = (d, o) => page.drawSvgPath(d, { ...at(0, 0), scale: s * k, rotate, ...o }), line = (c, w, dash) => ({ borderColor: c, borderWidth: w, borderLineCap: LineCapStyle.Round, ...(dash ? { borderDashArray: dash } : {}) });
          if (m.t === 'tx') { const { bytes: b, w, h } = await letters(m); await put(b, 0, 0, w, h); } else if (m.t === 'im') await put(Uint8Array.from(atob(m.x.slice(m.x.indexOf(',') + 1)), c => c.charCodeAt(0)), 0, 0, m.e[0] * k, m.e[1] * k);
          else if (m.t === 'eq') m.m.forEach(p => { const c = rgb(p.c || paper(Ink.token(m))); path(p.d, p.w ? line(c, p.w) : { color: c }); });
          else { Ink.inFigure(m).forEach(p => { if (p.q != null) return; const c = rgb(paper(Ink.ink(p.c))); if (p.tint) path(p.d, { color: c, opacity: Ink.TINT }); path(p.d, line(c, p.w, p.dash)); }); const l = await wordsOf(m, Math.min(6, 5 * k)); await put(l.bytes, -l.pad * k, -l.pad * k, l.w * k, l.h * k); }
          continue;
        }
        const o = Ink.outline(m, down(m)), c = rgb(paper(Ink.token(m))); if (o.tint) page.drawSvgPath(o.d, { x: 0, y: height, scale: s, color: c, opacity: Ink.TINT });
        page.drawSvgPath(o.d, { x: 0, y: height, scale: s, ...(o.fill ? { color: c } : { borderColor: c, borderWidth: o.w, borderLineCap: LineCapStyle.Round, ...(o.dash ? { borderDashArray: o.dash } : {}) }), ...(m.t === 'hl' ? { blendMode: BlendMode.Multiply } : {}) });
      } }
      page.pushOperators(popGraphicsState());
    }
    return new Blob([await (part ? await some(doc, pages, part, unit, title) : doc).save()], { type: 'application/pdf' });
  }

  // On an iPad or iPhone the share sheet saves to Files, AirDrop or a notes app; elsewhere it is a normal download.
  const IOS = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // true = done; false = Safari wants a new tap before it opens the share sheet, because making the file took too long
  async function deliver(blob, name) {
    const D = Export.hook; if (D) return D(blob, name); const files = [new File([blob], name, { type: blob.type })];
    if (IOS && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  }
  return { make, deliver, picture };
})();

/* What the toolbox puts on a page beside pen marks: aerodynamics figures whose values can be changed (aero.js), equations in LaTeX (eq.js)
   and pictures. After Slide Writer (github.com/kursatkara/slide-writer). Each becomes one mark, see the top of ink.js, which holds everything
   that is needed to draw it; aero.js, eq.js and MathJax are loaded only when somebody inserts or changes something.
     Insert.setup({ libs, spot, say })   libs = their addresses, spot() = { P, at, own }: the page and the point where new things go, own = an empty page
     Insert.figures(), Insert.equation(mark?), Insert.picture(file, spot?), Insert.tune(mark), Insert.sync() after every change of the marks */
const Insert = (() => {
  const { min, max, hypot, round } = Math, r2 = v => round(v * 100) / 100, NAMES = { '#1b1b1f': 'black', '#1f55b5': 'blue', '#c8202c': 'red', '#1c7a3a': 'green', '#d2600a': 'orange', '#7a7f87': 'gray', '#c9ced4': 'rule' };
  let libs = {}, spot = null, say = () => {};
  const el = (tag, o = {}, ...inside) => { const e = document.createElement(tag); for (const k in o) if (k.startsWith('on')) e[k] = o[k]; else if (o[k] === true) e.setAttribute(k, ''); else if (o[k] != null && o[k] !== false) e.setAttribute(k, o[k]); e.append(...inside); return e; };
  const btn = (text, onclick, o = {}) => el('button', { type: 'button', class: 'btn', onclick, ...o }, text);
  const got = {}, load = k => got[k] || (got[k] = new Promise((ok, no) => { const s = el('script', { src: libs[k] }); s.onload = ok; s.onerror = () => { got[k] = null; s.remove(); no(new Error('This part of the toolbox could not be loaded. Check the connection and try again.')); }; document.head.append(s); }));
  // an SVG of a mark, for the lists and the previews
  function drawing(m, label) { const [w, h] = m.e, b = 0.03 * max(w, h), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `${-b} ${-b} ${w + 2 * b} ${h + 2 * b}`); if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true'); s.append(Ink.element({ ...m, k: 1, a: 0, p: [[0, 0]] })); return s; }
  const boxes = {};
  function dialog(key, title, ...inside) {
    const x = btn('✕', () => d.close(), { class: 'btn x', 'aria-label': 'Close' }), d = boxes[key] = el('dialog', { class: 'ins', id: key, 'aria-labelledby': key + 'T' }, el('h2', { id: key + 'T' }, title), x, ...inside);
    d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); return d;
  }
  // a new mark in the middle of what is on the screen, not wider or higher than a share of the page
  function add(m, most, s = spot()) { const { P, at } = s, k = most(P, s.own), h = k * m.e[1] / 2 + 12; Ink.center(P, [{ w: 1, c: 'black', ...m, k, p: [[0, 0]] }], [at[0], max(h, min(P.h - h, at[1]))]); }
  const share = (m, cap) => (P, own) => { const f = own ? 0.9 : P.w > 1000 ? 0.7 : 0.62; return min(cap, f * P.w / m.e[0], (own ? 0.85 : P.w > 1000 ? 0.7 : 0.42) * P.h / m.e[1]); };

  /* ---------- figures ---------- */
  const ruler = document.createElement('canvas').getContext('2d'), wide = (t, size) => { ruler.font = `${size}px ${Ink.css('--f-body')}`; return ruler.measureText(t).width; };
  let foils = {}; try { foils = JSON.parse(localStorage.getItem('oa-foils')) || {}; } catch (e) { /* none */ }      // airfoils loaded from coordinates stay on this device: { name: text }
  const known = [];                    // the values to use for them, '@' and the name
  async function aero() { await document.fonts.ready; await load('aero'); if (!aero.done) { aero.done = true; Object.keys(foils).forEach(n => { try { known.push(Aero.load(n, foils[n])); } catch (e) { /* not an airfoil any more */ } }); } }
  // { mark, note, bad }: a figure with these values; bad = the theory does not cover them, and the figure says so
  function made(id, values, held) {
    let b, bad = false; try { b = Aero.build(id, values, wide, held); } catch (e) { if (!e.theory) throw e; bad = true; b = { marks: Aero.refuse(id, values, e.message, wide), note: e.message, v: values, held: held || [] }; }
    const box = [1e9, 1e9, -1e9, -1e9], see = (x, y, r) => { box[0] = min(box[0], x - r); box[1] = min(box[1], y - r); box[2] = max(box[2], x + r); box[3] = max(box[3], y + r); }, m = [];
    for (const q of b.marks) {
      const c = NAMES[q.c] || 'black', d = q.dash ? { d: q.dash } : {}; if (q.text != null) { see(q.x, q.y, 0); see(q.x + wide(q.text, q.size), q.y + 1.25 * q.size, 0); m.push({ q: q.text, x: q.x, y: q.y, s: q.size, c }); continue; }
      if (q.pts) { q.pts.forEach(v => see(...v, q.w / 2)); m.push({ p: q.pts, c, w: q.w, ...d, ...(q.fill ? { f: 1 } : {}) }); continue; }
      const [a, z] = q.arrow, l = InkShapes.path({ k: 'arrow', a, b: z, h: min(0.4 * hypot(z[0] - a[0], z[1] - a[1]), 9 + 2.6 * q.w) }); l.forEach(v => see(...v, q.w / 2)); m.push({ p: l.slice(0, -3), c, w: q.w, ...d }, { p: l.slice(-3), c, w: q.w, n: 1 });
    }
    const [X, Y] = box; m.forEach(q => { if (q.p) q.p = q.p.map(v => [r2(v[0] - X), r2(v[1] - Y)]); else { q.x = r2(q.x - X); q.y = r2(q.y - Y); q.s = r2(q.s); } });
    return { note: b.note, bad, mark: { t: 'fig', id, v: b.v, h: b.held, o: [r2(-X), r2(-Y)], e: [r2(box[2] - X), r2(box[3] - Y)], m } };
  }
  const kind = id => Aero.list.find(t => t.id === id);
  /* The fields of a figure: a slider with a number for each value, a box for yes or no, a list, or a NACA number. get(name) = its value now,
     set(name, value, done) = a new one; done is false while a slider moves. Gives a function that shows the values again. */
  let count = 0;
  function fields(box, t, get, set) {
    const sync = []; box.replaceChildren(...t.params.map(p => {
      const id = 'ins' + ++count, name = el('label', { for: id }, p.label), row = el('div', { class: 'val' });
      if (typeof p.v === 'boolean') { const c = el('input', { type: 'checkbox', id }); c.onchange = () => set(p.name, c.checked, true); sync.push(() => { c.checked = get(p.name); }); row.classList.add('on'); row.append(c, name); return row; }
      if (p.of) { const s = el('select', { id }, ...p.of.map(o => el('option', {}, o))); s.onchange = () => set(p.name, s.value, true); sync.push(() => { s.value = get(p.name); }); row.append(name, s); return row; }
      if (p.text) {
        const i = el('input', { type: 'text', id, autocomplete: 'off', spellcheck: 'false', size: 9, ...(p.name === 'code' ? { inputmode: 'numeric', maxlength: 5 } : {}) }); i.oninput = () => { if (p.name !== 'code' || i.value.length > 3) set(p.name, i.value, false); }; i.onchange = () => set(p.name, i.value, true); row.append(name);
        if (p.name === 'code') {
          const s = el('select', { 'aria-label': 'Airfoil' }), own = el('span', { class: 'line' }, s, i, btn('Load coordinates', () => foil(code => set(p.name, code, true)))); s.onchange = () => set(p.name, s.value || p.v, true); row.append(own);
          sync.push(() => { const v = get(p.name), mine = v[0] === '@', all = mine && !known.includes(v) ? [...known, v] : known; s.replaceChildren(el('option', { value: '' }, 'NACA number'), ...all.map(k => el('option', { value: k }, k.slice(1)))); s.hidden = !all.length; s.value = mine ? v : ''; i.hidden = mine; if (!mine && document.activeElement !== i) i.value = v; });
        } else { row.append(i); sync.push(() => { if (document.activeElement !== i) i.value = get(p.name); }); }
        return row;
      }
      const [lo, hi, st] = p.slide || [p.lo, p.hi, p.step], n = el('input', { type: 'number', id, min: p.lo, max: p.hi, step: 'any' }), bar = el('input', { type: 'range', min: lo, max: hi, step: st, 'aria-label': p.label });
      const go = d => () => set(p.name, max(p.lo, min(p.hi, +(+get(p.name) + d * st).toFixed(4))), true);      // buttons, because an iPad has no arrows in a number field
      bar.oninput = () => { n.value = bar.value; set(p.name, +bar.value, false); }; bar.onchange = () => set(p.name, +bar.value, true); n.onchange = () => { const x = n.value === '' ? NaN : +n.value; set(p.name, isFinite(x) ? max(p.lo, min(p.hi, x)) : get(p.name), true); };
      sync.push(() => { n.value = bar.value = get(p.name); }); row.append(name, n, el('span', { class: 'line' }, btn('−', go(-1), { 'aria-label': 'Less: ' + p.label }), bar, btn('+', go(1), { 'aria-label': 'More: ' + p.label }))); return row;
    })); const show = () => sync.forEach(f => f()); show(); return show;
  }

  let now = 'airfoil'; const typed = {};      // the figure that is open in the dialog, and what was chosen for each
  async function figures() {
    if (!boxes.dFig) {
      try { await aero(); } catch (e) { say(e.message); return; }
      const all = el('div', { class: 'pick', id: 'figList' }), view = el('div', { class: 'view', id: 'figView' }), note = el('p', { class: 'note', id: 'figNote', role: 'status' }), name = el('h3', { id: 'figName' }), vals = el('div', { class: 'vals', id: 'figVals' }), ok = btn('Add to the page', () => { boxes.dFig.close(); add(fresh.mark, share(fresh.mark, 1)); }, { id: 'figAdd', class: 'btn main' }); let fresh = null;
      const show = () => { fresh = null; try { fresh = made(now, typed[now]); view.replaceChildren(drawing(fresh.mark, kind(now).name)); note.textContent = fresh.note; } catch (e) { note.textContent = e.message; } const bad = !fresh || fresh.bad; note.classList.toggle('bad', bad); ok.disabled = bad; };
      const choose = id => { now = id; const t = kind(id), v = typed[id] = typed[id] || {}, get = k => (v[k] != null ? v[k] : t.params.find(p => p.name === k).v); name.textContent = t.name; all.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); const again = fields(vals, t, get, (k, x) => { v[k] = x; again(); show(); }); show(); };
      let group = ''; const later = []; Aero.list.forEach(t => { if (t.group !== group) { group = t.group; all.append(el('h3', {}, group)); } const b = btn('', () => choose(t.id), { class: 'btn item', 'data-id': t.id }), i = el('i'); b.append(i, t.name); all.append(b); later.push(() => { const m = made(t.id).mark; i.append(drawing({ ...m, m: m.m.map(q => (q.p ? { ...q, w: q.w * 1.8 } : q)) })); }); });
      dialog('dFig', 'Aerodynamics figures', el('div', { class: 'two' }, all, el('div', { class: 'side' }, name, view, note, vals)), el('div', { class: 'foot' }, ok)); choose(now);
      const next = () => { const f = later.shift(); if (f) { f(); setTimeout(next); } }; setTimeout(next, 50);
    }
    boxes.dFig.showModal();
  }
  function foil(use) {                 // coordinates of an airfoil, from a file or typed
    if (!boxes.dFoil) {
      const name = el('input', { type: 'text', id: 'foilName', maxlength: 40, autocomplete: 'off' }), text = el('textarea', { id: 'foilText', rows: 8, spellcheck: 'false', autocapitalize: 'off' }), err = el('p', { class: 'note bad', role: 'alert' }), file = el('input', { type: 'file', hidden: true, 'aria-label': 'Coordinate file' });
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; err.textContent = ''; if (f.size > 500000) { err.textContent = 'This file is too large for a list of coordinates.'; return; } text.value = await f.text(); if (!name.value) name.value = f.name.replace(/\.[^.]*$/, '').slice(0, 40); };
      const go = () => { let code; try { code = Aero.load(name.value, text.value); } catch (e) { err.textContent = e.message; return; } if (!known.includes(code)) known.push(code); foils[code.slice(1)] = text.value; try { localStorage.setItem('oa-foils', JSON.stringify(foils)); } catch (e) { /* kept until the page closes */ } boxes.dFoil.close(); boxes.dFoil.use(code); };
      const d = dialog('dFoil', 'Load an airfoil', el('p', { class: 'note' }, 'Choose a coordinate file or paste its text: an x and a y on each line, from the trailing edge over the top to the nose and back underneath. Files that list the upper side and then the lower side also work.'), el('label', { for: 'foilName' }, 'Name'), name, el('label', { for: 'foilText' }, 'Coordinates'), text, err, file, el('div', { class: 'foot' }, btn('Choose a file', () => file.click()), btn('Use this airfoil', go, { class: 'btn main', id: 'foilUse' })));
      d.clear = () => { name.value = text.value = err.textContent = ''; };
    }
    boxes.dFoil.clear(); boxes.dFoil.use = use; boxes.dFoil.showModal();
  }

  /* ---------- the values of a figure that is on a page ---------- */
  let tuned = null;                    // { i: the id of its mark, show, last: its values when they were shown, timer }
  const markOf = i => { for (const P of Ink.pages.values()) { const m = P.marks.find(q => q.i === i); if (m) return [P, m]; } return null; };
  function remake(i, k, x) {
    const [, m] = markOf(i), v = { ...m.v, [k]: x }, f = made(m.id, v, m.h || []);
    Ink.replace(i, q => { const at = Ink.outOf(q, q.k * q.o[0], q.k * q.o[1]), c = Math.cos(q.a || 0), s = Math.sin(q.a || 0), X = q.k * f.mark.o[0], Y = q.k * f.mark.o[1]; return { ...q, ...f.mark, v: f.bad ? v : f.mark.v, p: [[r2(at[0] - X * c + Y * s), r2(at[1] - X * s - Y * c)]] }; });      // the origin of the figure stays where it is
    return f;
  }
  async function tune(mark) {
    try { await aero(); } catch (e) { say(e.message); return; } const t = kind(mark.id), found = markOf(mark.i); if (!t || !found) return; shut();
    const vals = el('div', { class: 'vals' }), note = el('p', { class: 'note', role: 'status' }), box = el('section', { class: 'tune', id: 'tune', 'aria-label': 'Values of the figure' }, el('div', { class: 'top' }, el('h2', {}, t.name), btn('Done', () => shut(), { id: 'tuneDone' })), vals, note), me = tuned = { i: mark.i, box };
    const tell = (text, bad) => { note.textContent = text; note.classList.toggle('bad', !!bad); }, get = k => { const q = markOf(me.i), v = q && q[1].v[k]; return v != null ? v : t.params.find(p => p.name === k).v; };
    let wait = null, tick = 0; const run = () => { tick = 0; if (!wait || tuned !== me || !markOf(me.i)) return; const [k, x, done] = wait; wait = null; try { const f = remake(me.i, k, x); tell(f.note, f.bad); } catch (e) { tell(e.message + ' The figure is unchanged.', true); } me.last = markOf(me.i)[1]; me.show(); clearTimeout(me.timer); if (done) Ink.settled(); else me.timer = setTimeout(Ink.settled, 900); };
    me.show = fields(vals, t, get, (k, x, done) => { if (wait && wait[0] !== k) run(); wait = [k, x, done]; if (done) { cancelAnimationFrame(tick); run(); } else if (!tick) tick = requestAnimationFrame(run); });
    if (!t.params.length) vals.append(el('p', { class: 'note' }, 'This figure has no values to change.')); try { const f = made(mark.id, mark.v, mark.h); tell(f.note, f.bad); } catch (e) { tell(e.message, true); }
    me.last = found[1]; const r = Ink.pages.get(found[0].key).el.getBoundingClientRect(), b = Ink.boxOf(found[1]); box.classList.toggle('left', r.left + (b[0] + b[2]) / 2 * r.width / found[0].w > innerWidth / 2); document.body.append(box);      // on the side where the figure is not
  }
  function shut() { if (!tuned) return; clearTimeout(tuned.timer); tuned.box.remove(); tuned = null; Ink.settled(); }
  // undo, redo or another tab may have changed the figure or taken it away
  function sync() { if (!tuned) return; const q = markOf(tuned.i); if (!q) shut(); else if (q[1] !== tuned.last) { tuned.last = q[1]; tuned.show(); } }

  /* ---------- equations ---------- */
  async function equation(mark) {
    try { await load('eq'); } catch (e) { say(e.message); return; } Eq.from = libs.mathjax;
    if (!boxes.dEq) {
      const all = el('div', { class: 'pick one', id: 'eqList' }), view = el('div', { class: 'view eqs', id: 'eqView' }), note = el('p', { class: 'note', id: 'eqNote', role: 'status' }), text = el('textarea', { id: 'eqText', rows: 4, maxlength: 5000, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off' }), keys = el('div', { class: 'keys', role: 'group', 'aria-label': 'Symbols' }), ok = btn('Add to the page', () => use(), { id: 'eqAdd', class: 'btn main' }); let turn = 0, ready = null;
      const show = async () => {
        const n = ++turn, tex = text.value, from = Eq.list.find(q => q.tex === tex); ready = null; ok.disabled = true; let e = null, bad = ''; all.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!from && b.dataset.t === from.title));
        if (tex.trim()) { note.textContent = Eq.up ? '' : 'Loading the equation tool …'; try { e = await Eq.make(tex); Eq.up = true; } catch (x) { bad = x.message; } } if (n !== turn) return;
        note.textContent = bad || (from ? from.note : ''); note.classList.toggle('bad', !!bad); if (!bad) view.replaceChildren(...(e ? [drawing({ t: 'eq', c: 'black', ...e }, 'Preview of the equation')] : [])); if (e) { const s = view.firstChild; s.style.width = min(100, e.e[0] * 5.5) + '%'; ready = { x: tex, ...e }; ok.disabled = false; }
      };
      const use = () => { if (!ready) return; const d = boxes.dEq, was = d.mark && markOf(d.mark.i), m = { t: 'eq', ...ready }; d.close(); if (was) { if (was[1].x !== m.x) { Ink.replace(was[1].i, q => ({ ...q, ...m })); Ink.settled(); } return; } add({ ...m, c: Ink.state.tx.c }, P => min(Ink.WIDTHS.tx[Ink.state.tx.w] * (P.w > 1000 ? 1.75 : 1), 0.9 * P.w / m.e[0], 0.85 * P.h / m.e[1])); };
      const type = tex => {            // puts a piece at the cursor, around what is selected; | is where the cursor goes
        const a = text.selectionStart, b = text.selectionEnd, i = tex.indexOf('|'), inner = i < 0 ? '' : text.value.slice(a, b), put = tex.replace('|', () => inner); text.setRangeText(put, a, b, 'end'); if (i >= 0) { const p = inner ? (/\{\}$/.test(tex) ? a + put.length - 1 : a + put.length) : a + i; text.setSelectionRange(p, p); } text.focus(); show(); };
      keys.append(...Eq.KEYS.map(([label, tex]) => { const b = btn(label, () => type(tex), { 'aria-label': tex.trim().replace('|', '') || 'New line' }); b.onpointerdown = b.onmousedown = e => e.preventDefault(); return b; })); text.oninput = show;
      let group = ''; const later = []; Eq.list.forEach(q => { if (q.group !== group) { group = q.group; all.append(el('h3', {}, group)); } const b = btn('', () => { text.value = q.tex; show(); }, { class: 'btn item', 'data-t': q.title }), i = el('i'); b.append(i, q.title); all.append(b); later.push([q, i]); });
      dialog('dEq', 'Equation', el('div', { class: 'two' }, all, el('div', { class: 'side' }, view, note, el('label', { for: 'eqText' }, 'LaTeX'), text, keys)), el('div', { class: 'foot' }, ok)); boxes.dEq.show2 = m => { boxes.dEq.mark = m; if (m) text.value = m.x; ok.textContent = m ? 'Change' : 'Add to the page'; show(); };
      (async () => { for (const [q, i] of later) { const e = await Eq.make(q.tex), s = drawing({ t: 'eq', c: 'black', ...e }); s.style.width = min(100, e.e[0] * 5) + '%'; i.append(s); await new Promise(f => setTimeout(f)); } })().catch(e => { note.textContent = e.message; note.classList.add('bad'); boxes.dEq.addEventListener('close', () => { boxes.dEq.remove(); delete boxes.dEq; }, { once: true }); });      // without a connection: everything anew the next time
    }
    boxes.dEq.show2(mark && mark.t === 'eq' ? mark : null); boxes.dEq.showModal();
  }

  /* ---------- pictures ---------- */
  const TYPES = /^image\/(png|jpeg|webp|gif|bmp|heic|heif|avif|svg\+xml)$/;
  // a picture is kept with the marks, so it is made no larger than a page needs
  async function picture(file, at = spot()) {
    const url = URL.createObjectURL(file), im = new Image(); try { im.src = url; await im.decode(); } catch (e) { say('This picture cannot be read. Use a PNG or JPEG file.'); return; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const W = im.naturalWidth || 800, H = im.naturalHeight || 600, f = min(1, 1600 / max(W, H)), cv = el('canvas'); cv.width = max(1, round(W * f)); cv.height = max(1, round(H * f)); const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, cv.width, cv.height);
    const d = c.getImageData(0, 0, cv.width, cv.height).data; let clear = false; for (let i = 3; i < d.length && !clear; i += 4) clear = d[i] < 250; let x = cv.toDataURL('image/png'); if (!clear && x.length > 400000) x = cv.toDataURL('image/jpeg', 0.86);
    const m = { t: 'im', x, e: [cv.width, cv.height] }; add(m, share(m, at.P.w > 1000 ? 1.6 : 1), at);
  }
  const imageIn = l => [...(l || [])].find(i => i.kind === 'file' && TYPES.test(i.type));
  return { setup(o) { ({ libs, spot, say } = o); }, figures, equation, picture, tune, shut, sync, imageIn, TYPES, made, aero };
})();

/* What a reader has done, kept in this browser only: { <slug>: { p: [numbers of the solved problems], done: true } } under "oa-progress".
   A page shows it in every element with data-progress="<slug>" and data-of="<number of problems>" (data-grad = the numbers of those for graduate students, which are counted apart), and sums it up in data-total="<slug> <slug> ...". */
const Progress = (() => {
  const KEY = 'oa-progress', plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return plain(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
  const of = slug => { const r = plain(all()[slug]); return { p: Array.isArray(r.p) ? [...new Set(r.p.filter(n => Number.isInteger(n) && n > 0))] : [], done: r.done === true }; };
  const keep = (slug, r) => { const o = all(); if (r.p.length || r.done) o[slug] = r; else delete o[slug]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* no room or not allowed: the page works without it */ } paint(); };
  const solve = (slug, n) => { const r = of(slug); if (!r.p.includes(n)) { r.p.push(n); keep(slug, r); } }, finish = (slug, on) => keep(slug, { ...of(slug), done: on });
  // solved and all problems of an element with data-of: [core, all core, graduate, all graduate]
  const count = e => { const g = (e.dataset.grad || '').split(' ').filter(Boolean).map(Number), p = of(e.dataset.progress).p, k = p.filter(n => g.includes(n)).length; return [p.length - k, e.dataset.of - g.length, k, g.length]; };
  const words = ([a, b, c, d]) => (d ? [b ? `${a} of ${b} core problems` : '', `${c} of ${d} graduate problems`].filter(Boolean).join(' and ') : `${a} of ${b} problems`) + ' solved';
  function paint() {
    document.querySelectorAll('[data-progress]').forEach(e => { const r = of(e.dataset.progress), l = [r.done ? '✓ marked as read' : '', r.p.length ? words(count(e)) : ''].filter(Boolean); e.textContent = l.join(', '); e.hidden = !l.length; });
    document.querySelectorAll('[data-total]').forEach(e => { const l = e.dataset.total.split(' '), n = l.filter(s => of(s).done).length; const m = l.reduce((s, k) => s + of(k).p.length, 0), all = [...document.querySelectorAll('[data-progress]')].filter(q => l.includes(q.dataset.progress)).map(count).reduce((s, q) => s.map((x, i) => x + q[i]), [0, 0, 0, 0]), to = l.find(s => !of(s).done), a = to && document.querySelector(`li a[href$="learn/${to}.html"]`);
      e.replaceChildren(); e.hidden = !n && !m; if (e.hidden) return; e.append(`${n} of ${l.length} sections marked as read, ${words(all)}.`); if (a) { const q = document.createElement('a'); q.href = a.href; q.className = 'inl'; q.textContent = a.textContent; e.append(' Next: ', q); } });
  }
  // the page read last, under "oa-last": the home page offers to continue there. The path that a reader follows, under "oa-path": the links below a section go along it
  const read = k => { try { return plain(JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return {}; } }, write = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { /* not kept */ } };
  const last = (S, id, page) => { clearTimeout(last.t); last.t = setTimeout(() => { const n = document.querySelector('.beside .next'); write('oa-last', { slug: S.slug, title: S.title, url: S.url + '#' + id, page, next: n ? [n.lastChild.textContent, new URL(n.getAttribute('href'), 'https://x/' + S.url).pathname.slice(1)] : null }); }, 400); };
  const follow = slug => write('oa-path', { slug });
  function goOn() {
    const e = document.getElementById('goOn'); if (!e) return; const o = read('oa-last'), text = s => typeof s === 'string' && s, ok = u => typeof u === 'string' && /^(learn|start|paths)\/[\w-]+\.html(#[\w-]+)?$/.test(u); e.hidden = true; if (!text(o.title) || !ok(o.url)) return;
    const done = of(o.slug).done && Array.isArray(o.next) && text(o.next[0]) && ok(o.next[1]), a = document.createElement('a'); a.href = done ? o.next[1] : o.url; a.textContent = done ? o.next[0] : o.title; const b = document.createElement('b'); b.textContent = done ? 'Go on:' : 'Continue:';
    e.replaceChildren(b, ' ', a, done ? `. You marked “${o.title}” as read.` : text(o.page) ? `, at “${o.page}”.` : '.'); e.hidden = false;
  }
  function along() {
    const at = document.querySelector('[data-way]'); if (at) follow(at.dataset.way); const e = document.querySelector('.beside[data-ways]'); if (!e) return;
    document.querySelectorAll('.inpath[data-path] a').forEach(a => a.addEventListener('click', () => follow(a.closest('.inpath').dataset.path)));
    const w = JSON.parse(e.dataset.ways), l = w[read('oa-path').slug]; if (l) e.querySelectorAll('a').forEach((a, i) => { a.href = l[i].url; a.firstChild.textContent = l[i].what; a.lastChild.textContent = l[i].title; });
  }
  addEventListener('pageshow', goOn); along(); goOn();
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) paint(); }); addEventListener('pageshow', paint); paint();
  return { of, solve, finish, paint, last };
})();

/* Reads what a reader typed as the answer of a problem. No DOM, so that tools/check-answers.js can test it.
   Answer.read(text, unit) gives { v: [every sensible reading] } or { why: 'number' | 'unit' }. "10,819" is read as 10819 and as 10.819, because
   both are usual; the answer counts if one reading is right. After a wrong answer, close() knows a value that is nearly right and slip() the usual slips. The unit of the field may stand behind the number, any other text may not. */
const Answer = (() => {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', { abs, min, sqrt, log, PI } = Math, plain = s => s.replace(/[⁰¹²³⁴-⁹]/g, c => SUP.indexOf(c)).replace(/⁻/g, '-').replace(/⁺/g, '');
  const same = u => usual(plain(u)).replace(/\\cdot|\\[()]|[\s{}^*·⋅×.]/g, '').replace(/^(deg|degrees?)$/, '°').replace(/^percent$/, '%');
  const power = u => { const q = /10\^?(-?\d+)/.exec(plain(u).replace(/[{}\s]/g, '')); return q ? 10 ** q[1] : 1; };      // of a unit such as "× 10⁻³"
  // The first step of reading an answer and of printing it in a PDF, so that both see the same signs: every kind of minus, dot, slash, space and apostrophe becomes the usual one
  const usual = s => s.normalize('NFC').replace(/[\u2010-\u2015\u2212\u2e3a\u2e3b\ufe58\ufe63\uff0d]/g, '-').replace(/[\u22c5\u2219\u2022\u2024\u2027\u30fb]/g, '·').replace(/[\u2715\u2716\u2a2f]/g, '×').replace(/[\u2044\u2215]/g, '/').replace(/μ/g, 'µ').replace(/[\u2018\u2019\u02bc\u2032]/g, "'").replace(/[\u201c\u201d\u2033]/g, '"').replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ').replace(/[\u200b-\u200f\u2060\ufeff]/g, '');
  // an answer in the letters of the PDF (Latin-1), and the signs that it does not have, each shown as "?"
  const SAID = { '≈': '~', '√': 'sqrt ', '≤': '<=', '≥': '>=', '≠': '!=', '∞': 'infinity', 'Ω': 'ohm', '′': "'", α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', θ: 'theta', λ: 'lambda', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'omega', Γ: 'Gamma', Δ: 'Delta' };
  function print(text) {
    const lost = [], t = [...usual(text).replace(/[⁻⁺]?[⁰¹²³⁴-⁹]+/g, m => '^' + plain(m)).replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c))].map(c => { if (/[\x20-\x7e\xa1-\xff]/.test(c)) return c; if (SAID[c]) return SAID[c]; if (/\s/.test(c)) return ' '; lost.push(c); return '?'; }).join('');
    return { text: t, lost };
  }
  // digits with separators: the numbers they can mean
  function digits(s) {
    const group = c => new RegExp(`^[1-9]\\d{0,2}([${c}]\\d{3})+$`), out = []; let t = s;
    if (/[ ']/.test(t)) { const [a, ...r] = t.split(/(?=[.,])/); if (r.length > 1 || !group(" '").test(a) || /[ ']/.test(r.join(''))) return []; t = a.replace(/[ ']/g, '') + r.join(''); }
    if (/^(\d+[.,]?\d*|[.,]\d+)$/.test(t)) out.push(+t.replace(',', '.'));
    if (group(',').test(t) || (group('.').test(t) && t.split('.').length > 2)) out.push(+t.replace(/[.,]/g, ''));
    const q = /^(.*)([.,])(\d*)$/.exec(t); if (q && q[1].includes(q[2] === '.' ? ',' : '.') && group(q[2] === '.' ? ',' : '.').test(q[1])) out.push(+`${q[1].replace(/[.,]/g, '')}.${q[3]}`);
    return out;
  }
  const NUM = "([-+]?)\\s*((?:\\d|[.,](?=\\d))(?:[\\d.,]|[ '](?=\\d))*)(?:e([-+]?\\d+))?", ONE = new RegExp(`^${NUM}$`, 'i'), TWO = new RegExp(`^${NUM}\\s*/\\s*${NUM}$`, 'i'), HEAD = new RegExp(`^${NUM}`, 'i');
  const value = ([sign, d, e]) => digits(d.trim()).map(x => (sign === '-' ? -1 : 1) * x * 10 ** (e || 0));
  function number(t) {
    let q = ONE.exec(t); if (q) return value(q.slice(1, 4)); q = TWO.exec(t); if (!q) return [];
    const a = value(q.slice(1, 4)), b = value(q.slice(4, 7)).filter(x => x); return a.flatMap(x => b.map(y => x / y));
  }
  function read(text, unit = '') {
    let t = usual(text).trim(), part = 1; const u = same(unit);
    if (u) { for (let i = 1; i < t.length; i++) if (same(t.slice(i)) === u && (!/^[\d.,-]/.test(t.slice(i)) || t[i - 1] === ' ') && t.slice(0, i).trim()) { const v = read(t.slice(0, i)); if (v.v) return v; } } else if (/%$/.test(t)) { t = t.slice(0, -1).trim(); part = 0.01; }
    t = t.replace(/10([⁻⁺]?[⁰¹²³⁴-⁹]+)/g, (m, e) => `10^${plain(e)}`).replace(/(\d[.,]?)\s*[×x*·⋅]\s*10\s*(?:\^|\*\*)\s*\(?\s*([-+]?\d+)\s*\)?/i, '$1e$2').replace(/^([-+]?)\s*10\s*(?:\^|\*\*)\s*\(?\s*([-+]?\d+)\s*\)?/, '$11e$2').replace(/(\d)\s+(e[-+]?\d)/i, '$1$2');
    const v = number(t).filter(isFinite).map(x => x * part), p = power(unit); if (v.length) return { v: p !== 1 && /\de/i.test(t) ? [...v, ...v.map(x => x / p)] : v };
    const h = HEAD.exec(t), rest = h ? t.slice(h[0].length).trim() : ''; return { why: h && value(h.slice(1, 4)).length && /^[a-zµΩ°%√/]/i.test(rest) && !/^(e|x)[-+\d]*$/i.test(rest) && !/^\/\s*[-+\d]/.test(rest) ? 'unit' : 'number' };
  }
  // the answer without its unit, where the page prints the unit beside the field
  function bare(text, unit = '') {
    const t = usual(text).trim(), u = same(unit); if (u) for (let i = 1; i < t.length; i++) if (same(t.slice(i)) === u && (!/^[\d.,-]/.test(t.slice(i)) || t[i - 1] === ' ') && t.slice(0, i).trim() && read(t.slice(0, i)).v) return t.slice(0, i).trim();
    return text;
  }
  const near = (x, a, tol) => abs(x - a) <= abs(a) * tol, right = (v, a, tol) => v.some(x => near(x, a, tol));
  const by1 = (v, k, a, tol) => right(v.map(x => x / k), a, tol);
  // nearly right: rounded too far, or a few percent off; '' if it is not. t is what the reader typed
  function close(t, v, a, tol) {
    const x = v.find(x => near(x, a, 0.2)); if (!a || x === undefined || near(x, a, tol)) return ''; const n = plain(t).replace(/[eE].*$|\s*[×x*·⋅].*$/, '').replace(/[^\d.,]/g, ''), d = (/[.,]/.test(n) ? n.replace(/[.,]/g, '') : n.replace(/0+$/, '')).replace(/^0+/, '').length; let need = 3; while (need < 8 && !near(+a.toPrecision(need), a, tol)) need++;
    if (d && d < need && abs(+a.toPrecision(d) - x) <= 1e-9 * abs(x)) return `Close, but rounded too far. Give ${['three', 'four', 'five', 'six', 'seven', 'eight'][need - 3]} digits.`;
    return near(x, a, min(0.05, 5 * tol)) ? 'Close, but a few percent off. Keep all digits until the last step, and compare your constants with those of the problem.'.replace('a few percent', near(x, a, 0.02) ? 'one or two percent' : 'a few percent') : '';
  }
  // the usual slips, by name; '' if it is none of them
  function slip(v, a, tol, unit = '') {
    if (!a) return ''; if (right(v.map(x => -x), a, tol)) return 'The size is right. Check the sign.';
    const by = k => right(v.map(x => x / k), a, tol), D = 180 / PI; if (by(D)) return 'Too large by a factor of 57.3. Check degrees and radians.'; if (by(1 / D)) return unit === '°' ? 'This looks like radians. The answer is asked in degrees.' : 'Too small by a factor of 57.3. Check degrees and radians.';
    for (let e = 1; e < 10; e++) for (const s of [e, -e]) if (by(10 ** s)) return `The digits are right, but the number is too ${s > 0 ? 'large' : 'small'} by a factor of ${e > 3 ? '10' + [...String(e)].map(c => SUP[c]).join('') : 10 ** e}. Check ${e === 2 ? 'the units, and percent or fraction' : 'the units'}.`;
    const t = min(tol, 0.01), is = y => right(v, y, t), big = abs(log(abs(a))); if (/^m\/s$/.test(unit) && by1(v, 3.6, a, t)) return 'This looks like km/h. The answer is asked in m/s.'; if (unit === 'K' && is(a - 273.15)) return 'This looks like °C. The answer is asked in K.';
    if (by1(v, 9.81, a, t) || by1(v, 1 / 9.81, a, t)) return 'Off by a factor of 9.81. Check mass and weight.'; if (is(2 * a)) return 'This is twice the answer. Look for a missing ½, or a diameter in place of a radius.'; if (is(a / 2)) return 'This is half the answer. Look for a ½ too many, or a radius in place of a diameter.';
    if (big > 0.1 && is(1 / a)) return 'This is the inverse of the answer. Check which quantity is divided by which.'; if (big > 0.1 && is(a * a)) return 'This is the square of the answer. A root is missing.'; if (big > 0.1 && a > 0 && is(sqrt(a))) return 'This is the square root of the answer.';
    if (!unit && a > 0 && a < 1 && is(1 - a)) return 'This is 1 minus the answer. Check which part is asked.'; if (unit === '%' && a > 0 && a < 100 && is(100 - a)) return 'This is 100% minus the answer. Check which part is asked.';
    return '';
  }
  return { read, print, bare, right, close, slip };
})();

/* A section of the site: its notes and slides, the figures in them, the pen, the practice problems and the PDFs. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, DATA = JSON.parse($('data').textContent), { min, max, round } = Math;
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
    pc: '<path d="M12 21l-3.500-7V3h7v11z M8.500 14h7 M12 3v8"/>', shape: '<path d="M3 3h10v10H3z M16.500 9.600a6 6 0 1 1-6.900 6.900"/>', tx: '<path d="M5 7V5h14v2 M12 5v14 M9 19h6"/>', select: '<path d="M6 3l12 9-5.400 1L10 19z"/>', add: '<path d="M12 5v14M5 12h14"/>',
    pen: '<path d="M4 20l1.2-4.4L16.6 4.2a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.4 18.8z"/><path d="M14.6 6.2l3.2 3.2"/>', hl: '<path d="M9 14l-3 3v2h4l2-2"/><path d="M9 14l8.6-9.4a1.6 1.6 0 0 1 2.3 0l.5.5a1.6 1.6 0 0 1 0 2.3L12 17z"/><path d="M3 22h18"/>', eraser: '<path d="M8.5 19L4 14.5a1.6 1.6 0 0 1 0-2.3L12.2 4a1.6 1.6 0 0 1 2.3 0l5 5a1.6 1.6 0 0 1 0 2.3L11.8 19z"/><path d="M8 8.3l7.2 7.2M8.500 19H20"/>', laser: '<path d="M4 20l9-9"/><circle cx="15.500" cy="8.500" r="2"/><path d="M15.500 2v2M22 8.500h-2M20 4l-1.500 1.500M20 13l-1.500-1.500M11 4l1.500 1.500"/>',
    fig: '<path d="M3 13c1.500-5.500 9-6.500 18 1-7 1.500-16 3-18-1z M8 5.500c3-1.500 6-1 9 1 M7 19.500h9"/>', eq: '<path d="M17 7V5H6l6 7-6 7h11v-2"/>', pic: '<rect x="3" y="5" width="18" height="14" rx="1.500"/><circle cx="8.500" cy="10" r="1.600"/><path d="M4 18l5.500-5 3 2.500L16 12l5 5"/>',
    grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="5" r="1.500"/><circle cx="15" cy="5" r="1.500"/><circle cx="9" cy="12" r="1.500"/><circle cx="15" cy="12" r="1.500"/><circle cx="9" cy="19" r="1.500"/><circle cx="15" cy="19" r="1.500"/></g>',
    undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.500 5.500 0 0 1 0 11h-4"/>', redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5.500 5.500 0 0 0 0 11h4"/>', more: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>', prev: '<path d="M15 5l-7 7 7 7"/>', full: '<path d="M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5"/>',
    twice: '<rect x="8" y="8" width="12" height="12"/><path d="M5 16H4V4h12v1 M14 11v6 M11 14h6"/>', copy: '<rect x="8" y="8" width="12" height="12"/><path d="M5 16H4V4h12v1"/>', cut: '<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M7.500 16L17 3 M16.500 16L7 3"/>', bin: '<path d="M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5"/>', shut: '<path d="M6 6l12 12M18 6L6 18"/>', next: '<path d="M9 5l7 7-7 7"/>' }[n]}</svg>`;
  const sheets = [...document.querySelectorAll('.sheet')].map(el => { const p = el.firstElementChild, slide = p.classList.contains('slide'); return { el, p, id: p.id, slide, w: slide ? 1600 : 816, h: slide ? 900 : 1056 }; }), notes = sheets.filter(s => !s.slide), slides = sheets.filter(s => s.slide), roll = $('roll'), root = document.documentElement;
  const look = Look.now;      // look.js: the design, the paper and the layout
  let view = 'notes', at = 0, zoom = 1, grow = 1, over = false;      // grow = the size of the slides, 1 = the whole slide in the window; over = all slides are shown at once
  try { zoom = min(2, max(0.6, +localStorage.getItem('oa-zoom') || 1)); } catch (e) { /* none */ }
  const narrow = () => innerWidth < 700;

  /* ---------- size and view ---------- */
  function fit() {
    const w = document.documentElement.clientWidth, room = $('slides'), at = body.dataset.dock, side = at === 'l' || at === 'r' ? $('tools').offsetWidth + 14 : 0;      // side = what the toolbox takes at the left or right
    if (narrow()) $('notes').style.height = roll.style.transform = roll.style.marginLeft = '';
    else if (view === 'notes') { const z = min((w - 12 - side) / 816, 1.35 * zoom), free = w - 816 * z; roll.style.transform = `scale(${z})`; roll.style.marginLeft = max(0, at === 'l' ? max(side, free / 2) : at === 'r' ? min(free - side, free / 2) : free / 2) + 'px'; $('notes').style.height = roll.offsetHeight * z + 128 + 'px'; }
    if (view === 'slides' && over) { const wide = w - 32, most = max(2, Math.floor((wide + 16) / (narrow() ? 160 : 250))), size = n => Math.floor((wide - 16 * (n - 1)) / n), tall = n => Math.ceil(slides.length / n) * (size(n) * 9 / 16 + 38) + 20; let n = narrow() ? 2 : min(3, most); while (n < most && tall(n) > room.clientHeight) n++; const z = size(n) / 1600;      // as large as they can be with all of them in the window, but not smaller than 234 px
      $('slides').style.setProperty('--n', n); slides.forEach(s => { s.el.style.width = s.w * z + 'px'; s.el.style.height = s.h * z + 'px'; s.p.style.transform = `scale(${z})`; }); }
    else if (view === 'slides') slides.forEach(s => { const q = getComputedStyle(room), z = min((w - 8 - side) / s.w, (room.clientHeight - parseFloat(q.paddingTop) - parseFloat(q.paddingBottom) - 8) / s.h) * grow; s.el.style.width = s.w * z + 'px'; s.el.style.height = s.h * z + 'px'; s.p.style.transform = `scale(${z})`; });
    body.classList.toggle('grown', grow > 1); $('zoomer').hidden = over || (narrow() && view === 'notes');
  }
  // The lines to write on fill what is left of a page of the PDF. In the continuous notes they get the same height.
  function layout() {
    const flow = look.layout !== 'pages' && !narrow(), hide = $('notes').hidden; $('notes').hidden = false; body.classList.remove('flow'); const l = [...roll.querySelectorAll('.page .lines')], h = l.map(e => { e.style.removeProperty('--h'); return e.offsetHeight; });
    l.forEach((e, i) => e.style.setProperty('--h', h[i] + 'px')); body.classList.toggle('flow', flow); $('notes').hidden = hide; Ink.link(flow ? notes.map(s => Ink.pages.get(s.id)).filter(Boolean) : []); fit();
  }
  const here = () => { if (view === 'slides') return slides[at]; const mid = innerHeight * 0.4; return notes.find(s => s.el.getBoundingClientRect().bottom > mid) || notes[notes.length - 1]; };
  here.of = id => sheets.find(x => x.id === id).el;
  function setView(v) { if (v !== 'slides') overview(false, true); view = v; $('notes').hidden = v !== 'notes'; $('slides').hidden = v !== 'slides'; if (!$('look').hidden) $('lookFlow').hidden = v === 'slides'; if (slides.length) { $('vNotes').setAttribute('aria-pressed', v === 'notes'); $('vSlides').setAttribute('aria-pressed', v === 'slides'); } body.classList.toggle('deck', v === 'slides'); fit(); Phone.fit(); }
  function go(id, quiet) {             // to a page or a slide
    const one = /^p\d+$/.test(id) && $(id); if (one) { const P = sheets.find(x => x.p.contains(one)); if (!go(P.id, true)) return false; one.scrollIntoView({ block: 'start' }); clearTimeout(fit.t); history.replaceState(null, '', '#' + id); go.last = scrollY; return true; }      // one practice problem
    const s = sheets.find(x => x.id === id); if (!s) return false; if (s.slide !== (view === 'slides') || !quiet) setView(s.slide ? 'slides' : 'notes');
    if (s.slide) { overview(false, true); at = slides.indexOf(s); slides.forEach(x => x.el.classList.toggle('on', x === s)); fit(); scrollTo(0, 0); $('slides').scrollTo(0, 0); } else s.el.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', '#' + id); Ink.settle(); mark(); return true;
  }
  /* All slides at once, with what is written on them: the slides themselves, drawn small. A button over each one leads to it. The toolbox waits meanwhile, and the
     tool in use is taken up again afterwards. After ml-to-genai by Sabit Ekin. */
  let held = null;
  const titleOf = s => (s.own ? 'My slide' : ((document.querySelector(`.drawer a[href="#${s.id}"]`) || {}).textContent || '').replace(/^\d+\s*/, ''));
  function overview(on = !over, quiet) {
    if (on === over || (on && view !== 'slides')) return; over = on; body.classList.toggle('over', on); $('overBar').hidden = !on; $('pop').hidden = true;
    if (on) {
      held = Ink.state.tool; Ink.pick(null); $('overCount').textContent = `${slides.length} slides`; $('overNumber').max = slides.length; $('overNumber').value = '';
      slides.forEach((s, i) => { const b = document.createElement('button'), t = document.createElement('span'); b.type = 'button'; b.className = 'toslide'; b.setAttribute('aria-label', `Slide ${i + 1}: ${titleOf(s)}`); if (i === at) b.setAttribute('aria-current', 'true'); t.textContent = `${i + 1}  ${titleOf(s)}`; b.append(t); b.onclick = () => go(s.id, true); s.p.inert = true; s.el.append(b); });
      fit(); const b = slides[at].el.lastElementChild; b.focus({ preventScroll: true }); slides[at].el.scrollIntoView({ block: 'center' }); scrollTo(0, 0);
    } else { sheets.forEach(s => { if (s.slide) { s.p.inert = false; s.el.querySelectorAll('.toslide').forEach(b => b.remove()); } }); fit(); $('slides').scrollTo(0, 0); if (held) Ink.pick(held); held = null; if (!quiet) $('pos').focus(); }
  }
  $('overForm').onsubmit = e => { e.preventDefault(); const n = Math.round(+$('overNumber').value); if (n >= 1) go(slides[min(slides.length, n) - 1].id, true); }; $('overShut').onclick = () => overview(false);
  function overKeys(e, k) {            // the arrows go from slide to slide, a digit begins a number
    const l = slides.map(s => s.el.lastElementChild), i = max(0, l.indexOf(document.activeElement)), n = +getComputedStyle($('slides')).getPropertyValue('--n'), to = { arrowright: i + 1, arrowleft: i - 1, arrowdown: i + n, arrowup: i - n, home: 0, end: l.length - 1 }[k];
    if (k === 'escape' || k === 's') { e.preventDefault(); overview(false); } else if (to != null) { e.preventDefault(); if (l[to]) { l[to].focus(); l[to].parentNode.scrollIntoView({ block: 'nearest' }); } } else if (/^\d$/.test(k)) { $('overNumber').value = ''; $('overNumber').focus(); }
  }
  const turn = d => { const s = slides[at + d]; if (s) go(s.id, true); };
  function mark() {                    // the place in the contents, and the number in the toolbar
    const s = here(), l = s.slide ? slides : notes; $('pos').dataset.tip = s.slide ? 'All slides (S)' : 'Go to a page by its number'; document.querySelectorAll('.drawer li a').forEach(a => a.classList.toggle('on', a.hash === '#' + s.id)); $('pos').innerHTML = (s.slide ? '<svg viewBox="0 0 13 13" fill="currentColor" aria-hidden="true"><path d="M0 0h5.500v5.500H0zM7.500 0H13v5.500H7.500zM0 7.500h5.500V13H0zM7.500 7.500H13V13H7.500z"/></svg>' : '') + `${l.indexOf(s) + 1} / ${l.length}`; $('pos').setAttribute('aria-label', `${s.slide ? 'Slide' : 'Page'} ${l.indexOf(s) + 1} of ${l.length}. ${s.slide ? 'Show all slides' : 'Go to another one'}`); $('posName').textContent = DATA.title; $('bPrev').disabled = s.slide && !at; $('bNext').disabled = s.slide && at === slides.length - 1; Progress.last(DATA, s.id, ((document.querySelector(`.drawer a[href="#${s.id}"]`) || {}).textContent || '').replace(/^Graduate: /, ''));
    document.querySelectorAll('.drawer [data-view]').forEach(e => { e.hidden = e.dataset.view !== view; });
  }
  if (slides.length) { const near = s => DATA.near[s.id] || near(sheets.find(x => x.id === s.after));      // the slide on the subject of a page, and back
  // back from the slides to the same line of the notes, and the other way round, as long as the reader has not gone on in between
  const was = {}, change = v => { if (view === v) return; const s = here(), r = s.el.getBoundingClientRect(), back = was[v], same = back && back.to === s.id && sheets.some(x => x.id === back.id), id = same ? back.id : near(s); was[view] = { id: s.id, part: (90 - r.top) / r.height, to: id }; go(id); if (same && v === 'notes') { const q = here.of(id).getBoundingClientRect(); scrollBy(0, q.top + back.part * q.height - 90); } };
  $('vNotes').onclick = () => change('notes'); $('vSlides').onclick = () => change('slides'); }      // the sections "Start here" have no slides
  const setZoom = f => { if (view === 'slides') { const q = $('slides'), x = (q.scrollLeft + q.clientWidth / 2) / q.scrollWidth, y = (q.scrollTop + q.clientHeight / 2) / q.scrollHeight; grow = min(8, max(1, grow * (f > 1 ? 1.3 : 1 / 1.3))); if (grow < 1.02) grow = 1; fit(); q.scrollTo(x * q.scrollWidth - q.clientWidth / 2, y * q.scrollHeight - q.clientHeight / 2); return; } const s = here(), r = s.el.getBoundingClientRect(), y = (90 - r.top) / r.height; zoom = min(2, max(0.6, zoom * f)); try { localStorage.setItem('oa-zoom', zoom); } catch (e) { /* none */ } fit(); const q = s.el.getBoundingClientRect(); scrollBy(0, q.top + y * q.height - 90); };
  $('zOut').onclick = () => setZoom(1 / 1.15); $('zIn').onclick = () => setZoom(1.15);
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; if (view === 'notes' && Math.abs(scrollY - go.last) > 40) { go.last = NaN; } if (view === 'notes' && !(Math.abs(scrollY - go.last) <= 40)) { mark(); const h = '#' + here().id; if (location.hash !== h) { clearTimeout(fit.t); fit.t = setTimeout(() => { if (!(Math.abs(scrollY - go.last) <= 40)) history.replaceState(null, '', '#' + here().id); }, 400); } } }); }, { passive: true });
  addEventListener('resize', () => { const s = here(); if (body.classList.contains('flow') !== (look.layout !== 'pages' && !narrow())) layout(); setDock(); if (view === 'notes' && fit.w !== innerWidth) s.el.scrollIntoView({ block: 'nearest' }); fit.w = innerWidth; Ink.redraw(); tools(); });
  addEventListener('hashchange', () => go(location.hash.slice(1))); addEventListener('resize', () => Phone.fit());

  /* ---------- contents ---------- */
  const drawer = $('drawer'), bMenu = $('bContents'), openDrawer = on => { drawer.classList.toggle('open', on); bMenu.setAttribute('aria-expanded', on); if (on) { const a = drawer.querySelector('a.on'); if (a) a.focus({ preventScroll: true }); } };
  bMenu.onclick = () => openDrawer(!drawer.classList.contains('open')); drawer.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(a.hash.slice(1)); openDrawer(false); } });
  document.addEventListener('pointerdown', e => { if (drawer.classList.contains('open') && !drawer.contains(e.target) && !bMenu.contains(e.target)) openDrawer(false); if (!$('pop').hidden && $('pop').dataset.k !== 'sel' && !$('pop').contains(e.target) && !$('tools').contains(e.target)) $('pop').hidden = true; });
  addEventListener('keydown', e => {
    if (over && !document.querySelector('dialog[open]') && !e.ctrlKey && !e.metaKey && !e.altKey && (!e.target.closest('input') || e.key === 'Escape' || e.key === 'ArrowDown')) { overKeys(e, e.key.toLowerCase()); return; } if (over && (e.ctrlKey || e.metaKey)) return;
    if (e.target.closest('input,select,textarea,dialog')) return; const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    const KEYS = { l: 'line', a: 'arrow', r: 'rect', o: 'ellipse', g: 'triangle' };
    if ((k === 'delete' || k === 'backspace') && Ink.picked().length) { e.preventDefault(); Ink.remove(); return; }
    const picked = Ink.picked().length; if (mod && !narrow() && !(getSelection() + '')) {
      if ((k === 'c' || k === 'x') && picked) { e.preventDefault(); Ink.copy(); if (k === 'x') Ink.remove(); return; } if (k === 'd' && picked) { e.preventDefault(); Ink.repeat(); return; }
      if (k === 'a' && Ink.state.tool === 'select') { e.preventDefault(); Ink.all(spot().P); return; }
    }
    if (k === 'escape') { openDrawer(false); $('pop').hidden = true; if (Ink.state.tool) Ink.pick(null); else setFull(false); } else if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? Ink.redo() : Ink.undo(); } else if (mod && k === 'y') { e.preventDefault(); Ink.redo(); } else if (mod || e.altKey) return;
    else if (view === 'slides' && ['arrowright', 'pagedown', ' '].includes(k)) { if (k === ' ' && e.target.closest('button,a')) return; e.preventDefault(); turn(1); } else if (view === 'slides' && ['arrowleft', 'pageup'].includes(k)) { e.preventDefault(); turn(-1); }
    else if (!look.keys) return;
    else if (k === 'n' && view === 'slides' && !narrow()) addPage(); else if (k === 'f' && view === 'slides') setFull(); else if (k === 's' && view === 'slides') overview(true);
    else if (!narrow() && 'mqi'.includes(k)) { e.preventDefault(); $({ m: 'bFig', q: 'bEq', i: 'bPic' }[k]).click(); } else if (!narrow() && KEYS[k]) { Ink.look('shape', { k: KEYS[k] }); if (Ink.state.tool !== 'shape') choose('shape'); }
    else { const t = { p: 'pen', b: 'pc', h: 'hl', u: 'shape', t: 'tx', e: 'eraser', v: 'select', k: 'laser' }[k]; if (t && !narrow()) choose(t); }
  });
  // a finger that does not write turns the slides
  let swipe = null; $('slides').addEventListener('touchstart', e => { swipe = !over && e.touches.length === 1 && grow === 1 && e.touches[0].touchType !== 'stylus' && (!Ink.state.tool || (Ink.state.pencil && !Ink.state.finger)) && !e.target.closest('.ctl') && !(visualViewport && visualViewport.scale > 1.05) ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  $('slides').addEventListener('touchend', e => { if (!swipe || Ink.busy()) return; const t = e.changedTouches[0], dx = t.clientX - swipe[0], dy = t.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); }, { passive: true });

  /* ---------- figures on a phone ---------- */
  /* The whole figure fits the screen, and each label is drawn as large as its neighbors allow, up to 12 px. A button shows the figure in its own size,
     to be moved sideways. A label that had no room once stays small while the values change, so that it does not flicker. */
  const Phone = (() => {
    const WANT = 12, STEPS = [1, 0.85, 0.72, 0.62], all = [...document.querySelectorAll('.page figure>svg')], tight = new WeakMap();
    const meet = (a, b) => min(a.right, b.right) - max(a.left, b.left) > -1 && min(a.bottom, b.bottom) - max(a.top, b.top) > 1.5;
    function labels(svg) {
      const l = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim()); if (!l.length) return; l.forEach(t => { t.style.fontSize = ''; }); const w = svg.viewBox.baseVal.width, box = svg.getBoundingClientRect(), k = box.width / w; if (!narrow() || !k || k > 0.85 || svg.closest('.large')) return;
      const size = l.map(t => parseFloat(getComputedStyle(t).fontSize)), rect = () => l.map(t => t.getBoundingClientRect()), now = rect(), at = tight.get(svg) || new Map(); tight.set(svg, at);
      const sets = STEPS.map(q => { l.forEach((t, i) => { t.style.fontSize = max(size[i], q * WANT / k) + 'px'; }); return rect(); });      // all sizes are measured first, then chosen
      // the numbers along one axis, and the rows of a table, have one size: they grow together or not at all. In rounds, so that no label takes the room of another
      const same = new Map(), of = l.map((t, i) => { const c = t.classList; if (c.contains('rowq') || c.contains('rowa')) return 'rows'; if (!c.contains('tick')) return i; return ['x', 'y'].map(a => a + t.getAttribute(a)).find(k => l.filter(o => o.classList.contains('tick') && k[0] + o.getAttribute(k[0]) === k).length > 2) || i; }); of.forEach((g, i) => same.set(g, [...(same.get(g) || []), i]));
      const free = (i, n, g) => { const b = sets[n][i]; return b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1 && now.every((c, j) => j === i || !meet(b, of[j] === g ? sets[n][j] : c)); }, step = new Map([...same.keys()].map(g => [g, STEPS.length]));
      for (let n = STEPS.length - 1; n >= 0; n--) same.forEach((m, g) => { if (n < (at.get(g) || 0) || step.get(g) !== n + 1 || !m.every(i => free(i, n, g))) return; step.set(g, n); m.forEach(i => { now[i] = sets[n][i]; }); });
      same.forEach((m, g) => { const n = step.get(g); at.set(g, n); m.forEach(i => { l[i].style.fontSize = n < STEPS.length ? max(size[i], STEPS[n] * WANT / k).toFixed(1) + 'px' : ''; }); });
    }
    function button_(svg) {
      const f = svg.closest('figure'), old = f.querySelector('.bigger'), small = narrow() && svg.getBoundingClientRect().width / svg.viewBox.baseVal.width < 0.85; if (old || !small) { if (old && !narrow()) { if (f.classList.contains('large')) old.click(); old.remove(); } return; }
      const b = document.createElement('button'), name = () => { const on = f.classList.contains('large'); b.textContent = on ? 'Fit the screen' : 'Larger figure'; b.setAttribute('aria-pressed', on); }; b.type = 'button'; b.className = 'btn bigger'; (svg.closest('.scroll') || svg).after(b); name();
      b.onclick = () => { if (f.classList.toggle('large')) { const d = document.createElement('div'); d.className = 'scroll'; d.tabIndex = 0; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Figure, move it sideways'); d.style.setProperty('--w', svg.viewBox.baseVal.width + 'px'); svg.replaceWith(d); d.append(svg); } else svg.parentNode.replaceWith(svg); name(); labels(svg); };
    }
    // Equations and tables that are wider than the screen. An equation gets its number below and smaller letters, down to 0.7 of their size (11 px). What is still
    // too wide moves sideways: its end fades, and a line below says so. They are measured when they appear, so also inside a solution that a reader opens
    const LEAST = 0.7, seen = new Map(), boxes = [...document.querySelectorAll('#notes .page .eq,#notes .page table')];
    const ends = e => e.classList.toggle('end', e.scrollLeft + e.clientWidth > e.scrollWidth - 4);
    function wide(l) {
      const eq = e => e.classList.contains('eq'), math = e => [...e.children].filter(c => !c.classList.contains('no'));
      l.forEach(e => { e.classList.remove('wide', 'more', 'end'); if (eq(e)) math(e).forEach(c => { c.style.fontSize = ''; }); if (e.nextElementSibling && e.nextElementSibling.classList.contains('aside-hint')) { e.nextElementSibling.remove(); e.removeAttribute('tabindex'); } }); if (!narrow()) return;
      const over = l.filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1), need = over.map(e => (eq(e) ? math(e).reduce((n, c) => n + c.getBoundingClientRect().width, 0) : 0)); over.forEach(e => { if (eq(e)) e.classList.add('wide'); });
      const room = over.map(e => e.clientWidth - 2); over.forEach((e, i) => { if (need[i] > room[i]) math(e).forEach(c => { c.style.fontSize = max(LEAST, room[i] / need[i]).toFixed(3) + 'em'; }); });
      over.filter(e => e.scrollWidth > e.clientWidth + 3).forEach(e => { e.classList.add('more'); const p = document.createElement('p'); p.className = 'aside-hint'; p.textContent = 'Move it sideways to see the rest.'; e.after(p); e.tabIndex = 0; e.onscroll = () => ends(e); });
    }
    if (window.ResizeObserver) { const watch = new ResizeObserver(l => { const now = l.map(x => x.target).filter(e => { const n = narrow() ? e.clientWidth : 0; if ((seen.get(e) || 0) === n) return false; seen.set(e, n); return true; }); if (now.length) wide(now); }); boxes.forEach(e => watch.observe(e)); }
    let w = 0; const fit = again => { if (view !== 'notes' || (w === innerWidth && again !== true)) return; const before = w; w = innerWidth; if (!narrow() && !(before && before < 700)) return; all.forEach(svg => { tight.delete(svg); button_(svg); labels(svg); }); };
    return { labels, fit };
  })();

  /* ---------- figures ---------- */
  const figs = [...document.querySelectorAll('figure[data-fig]')].map(el => {
    const name = el.dataset.fig, def = FIG.list[name], F = { el, name, key: el.closest('.page,.slide').id + '/' + name, svg: el.querySelector('svg'), S: FIG.initial(name), first: FIG.initial(name) }, rail = el.querySelector('.rail'); if (!def.specs) return F;
    const syncs = def.specs.map(s => { const c = document.createElement('div'), i = document.createElement('input'), l = document.createElement('label'), o = document.createElement('output'); c.className = 'ctl'; i.type = 'range'; i.min = s.min; i.max = s.max; i.step = s.step; i.id = F.key.replace('/', '-') + '-' + s.k; l.htmlFor = i.id; l.textContent = s.label; l.append(o); c.append(l, i); rail.prepend(c); if (rail.children.length > 1) rail.insertBefore(c, rail.querySelector('.online'));
      i.oninput = () => { F.S[s.k] = +i.value; F.soon(); keepFigs(F.key); }; return () => { i.value = F.S[s.k]; o.textContent = s.show ? s.show(F.S[s.k]) : FIG.f(F.S[s.k], s.dec) + (s.unit === '°' ? '°' : (s.unit ? ' ' + s.unit : '')); i.setAttribute('aria-valuetext', o.textContent); }; });
    let wait = 0; F.draw = () => { wait = 0; F.svg.innerHTML = FIG.svg(name, F.S); Phone.labels(F.svg); syncs.forEach(f => f()); }; F.sync = () => syncs.forEach(f => f()); F.soon = () => { if (!wait) wait = requestAnimationFrame(F.draw); }; F.set = v => { for (const s of def.specs) if (v && isFinite(v[s.k])) F.S[s.k] = min(s.max, max(s.min, +v[s.k])); F.draw(); }; F.fits = v => def.specs.some(s => isFinite(v[s.k]) && v[s.k] !== null && +v[s.k] !== F.S[s.k]); F.says = v => def.specs.filter(s => isFinite(v[s.k])).map(s => (s.show ? s.show(+v[s.k]) : FIG.f(+v[s.k], s.dec) + (s.unit === '°' ? '°' : s.unit ? ' ' + s.unit : ''))).join(', '); 
    if (def.go) { const c = document.createElement('div'), b = document.createElement('button'); c.className = 'railgo'; b.type = 'button'; b.className = 'btn'; b.textContent = def.go.label; b.title = def.go.title; const to = () => def.go.to(F.S), can = () => Object.entries(to()).every(([k, x]) => { const s = def.specs.find(s => s.k === k); return x >= s.min && x <= s.max; }); b.onclick = () => { F.set(to()); keepFigs(F.key); }; c.append(b); rail.insertBefore(c, rail.querySelector('.online')); syncs.push(() => { b.disabled = !can(); }); }
    F.sync(); return F;      // the page already holds the drawing with the first values
  }), changed = F => F.draw && Object.keys(F.first).some(k => F.first[k] !== F.S[k]);
  const fields = [...document.querySelectorAll('.ans input')], NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  /* What is kept: { t, figs: { key: values }, answers: { id: text }, at: { key or id: when the reader changed it } }. A key in at that has no value
     was emptied or set back. Two tabs, or the kept values and those on the page, come together one by one: the later change of each counts. */
  const LONG = 40, plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), at_ = {};
  const when = (v, kind, k) => { const t = +plain(v.at)[k]; return t > 0 ? t : k in plain(v[kind]) ? +v.t || 0 : -1; };
  const values = () => ({ t: Date.now(), figs: Object.fromEntries(figs.filter(changed).map(F => [F.key, { ...F.S }])), answers: Object.fromEntries(fields.filter(i => i.value).map(i => [i.id, i.value])), at: { ...at_ } }), keepFigs = k => { at_[k] = Date.now(); Ink.keep('+values', values()); };
  Ink.merges['+values'] = (a, b) => {
    a = plain(a); b = plain(b); const o = { t: max(+a.t || 0, +b.t || 0), figs: {}, answers: {}, at: {} };
    for (const kind of ['figs', 'answers']) for (const k of new Set([a, b].flatMap(v => [...Object.keys(plain(v[kind])), ...Object.keys(plain(v.at)).filter(q => q.includes('/') === (kind === 'figs'))]))) { const x = when(a, kind, k), y = when(b, kind, k), v = plain((x > y ? a : b)[kind]); o.at[k] = max(x, y); if (k in v) o[kind][k] = v[k]; }
    return o;
  };
  const text = v => (typeof v === 'string' ? v.slice(0, LONG) : '');
  function setValues(v) {              // what was changed later than on this page
    if (!v) return; const touched = new Set(), newer = (kind, k) => { const t = when(v, kind, k); if (t < 0 || t <= (at_[k] ?? -1)) return false; at_[k] = t; return true; };
    figs.forEach(F => { if (F.set && newer('figs', F.key)) F.set(plain(v.figs)[F.key] || F.first); });
    fields.forEach(i => { if (newer('answers', i.id) && i.value !== text(plain(v.answers)[i.id])) { i.value = text(plain(v.answers)[i.id]); touched.add(i.closest('.prob')); } }); back.forEach(f => f(touched));
  }

  /* ---------- practice ---------- */
  const dlg = $('dlg'), show = (title, html) => { $('dlgT').textContent = title; $('dlgB').replaceChildren(html); dlg.showModal(); dlg.scrollTop = 0; }; $('dlgX').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const back = [];      // for each problem: forgets the judgment of an answer that was replaced, and shows that the answer on the page is right
  document.querySelectorAll('.prob').forEach(p => {
    const n = p.dataset.n, name = `Problem ${n}`, l = [...p.querySelectorAll('.ans input')], fb = p.querySelector('.fb'), hints = [...$('hints' + n).content.children]; let k = 0, tries = 0;
    const read = i => Answer.read(i.value, i.dataset.unit), right = i => { const r = read(i); return !!r.v && Answer.right(r.v, +i.dataset.a, +i.dataset.tol); }, which = i => (l.length > 1 ? `${NTH[l.indexOf(i)] || 'One'} answer: ` : ''), clear = () => { l.forEach(i => { i.classList.remove('ok', 'no'); i.removeAttribute('aria-invalid'); }); fb.textContent = ''; };
    // a problem can have a question that follows a right answer: whether the result may be trusted
    const right_ = () => { fb.textContent = 'Correct.'; const t = $('after' + n); if (!t) return; const b = button('One question on this result', () => { const d = document.createElement('div'); d.className = 'in'; d.append(t.content.cloneNode(true)); Quiz.start(d); show(`${name}: judge the result`, d); }); fb.append(' ', b); };
    const judge = () => {
      const odd = l.find(i => i.value.trim() && read(i).why); if (odd) { clear(); odd.classList.add('no'); fb.textContent = which(odd) + (read(odd).why === 'unit' ? `Enter only the number${odd.dataset.unit ? `, in ${odd.dataset.unit}` : ''}.` : 'I cannot read this as a number. Write it like 10819, 1.08e4 or 3/4.'); return; }
      const ok = l.map(i => (i.value.trim() ? right(i) : null)); l.forEach((i, j) => { i.classList.toggle('ok', ok[j] === true); i.classList.toggle('no', ok[j] === false); }); if (ok.every(x => x === null)) { fb.textContent = 'Enter an answer first.'; return; } tries++;
      // one sentence for each field, so that nobody has to see the color: a slip of this problem, a value nearly right, the usual slips, the value of another field
      const said = l.map((i, j) => { if (ok[j]) return 'correct.'; if (ok[j] === null) return 'still empty.'; const v = read(i).v, a = +i.dataset.a, tol = +i.dataset.tol, own = JSON.parse(i.dataset.slips || '[]').find(q => Answer.right(v, q[0], Math.min(tol, 0.01))); return (own && own[1]) || Answer.close(i.value, v, a, tol) || Answer.slip(v, a, tol, i.dataset.unit) || (l.some(o => o !== i && Answer.right(v, +o.dataset.a, +o.dataset.tol)) ? 'This is the value of another field.' : ''); });
      l.forEach((i, j) => i.setAttribute('aria-invalid', ok[j] === false)); if (ok.every(x => x)) Progress.solve(DATA.slug, +n); const help = tries < 2 ? 'Try again, or take a hint.' : 'A hint or the solution may help.';
      if (ok.every(x => x)) right_(); else fb.textContent = l.length === 1 ? said[0] || `Not yet. ${help}` : l.map((i, j) => which(i) + (said[j] || 'not yet.')).join(' ') + (said.includes('') ? ' ' + help : '');
    };
    back.push(touched => { if (touched.has(p)) clear(); if (l.every(i => i.value.trim() && right(i))) { l.forEach(i => i.classList.add('ok')); right_(); } });
    p.querySelector('.go').onclick = judge; l.forEach(i => { i.oninput = () => { i.classList.remove('ok', 'no'); i.removeAttribute('aria-invalid'); fb.textContent = ''; keepFigs(i.id); }; i.onkeydown = e => { if (e.key === 'Enter') judge(); }; });
    p.querySelector('.hint').onclick = () => { k = min(k + 1, hints.length); const d = document.createElement('div'); d.className = 'in'; hints.slice(0, k).forEach(h => d.append(h.cloneNode(true))); show(`${name}: hint ${k} of ${hints.length}`, d); };
    const solution = () => { const d = document.createElement('div'); d.className = 'in'; d.append($('sol' + n).content.cloneNode(true)); show(`${name}: solution`, d); };
    p.querySelector('.sol').onclick = () => {      // after one attempt, or at once if the reader insists
      if (tries || l.every(i => i.classList.contains('ok'))) return solution();
      const d = document.createElement('div'), t = document.createElement('p'), b = document.createElement('button'); d.className = 'in'; t.textContent = 'Try it first: enter an answer and check it. A wrong attempt also helps you to remember the solution.'; b.type = 'button'; b.className = 'btn'; b.id = 'bAnyway'; b.textContent = 'Show the solution anyway'; b.onclick = () => { dlg.close(); solution(); }; d.append(t, b); show(name, d); };
  });

  document.querySelectorAll('[id^=bTry]').forEach(b => b.onclick = () => { const d = document.createElement('div'); d.className = 'in'; d.append($('try' + b.id.slice(4)).content.cloneNode(true)); show('Try this: answers', d); });
  let paintDone = () => {}; { const b = $('bDone'), done = () => Progress.of(DATA.slug).done, paint = () => { b.textContent = done() ? '✓ Marked as read' : 'Mark this section as read'; b.setAttribute('aria-pressed', done()); }; b.onclick = () => { Progress.finish(DATA.slug, !done()); paint(); }; paint(); paintDone = paint; }

  /* ---------- the toolbar ---------- */
  const say = (t, act) => { const b = $('toast'); b.replaceChildren(document.createTextNode(t)); if (act) { const q = document.createElement('button'); q.className = 'btn'; q.textContent = act[0]; q.onclick = () => { b.hidden = true; act[1](); }; b.append(q); } b.hidden = false; clearTimeout(say.t); if (!act || act[2]) say.t = setTimeout(() => { b.hidden = true; }, 5000); };
  [['tPen', 'pen'], ['tPencil', 'pc'], ['tShape', 'shape'], ['tText', 'tx'], ['tSelect', 'select'], ['tHl', 'hl'], ['tEraser', 'eraser'], ['tLaser', 'laser'], ['bUndo', 'undo'], ['bRedo', 'redo'], ['bMore', 'more'], ['bPrev', 'prev'], ['bNext', 'next'], ['bAdd', 'add'], ['bFig', 'fig'], ['bEq', 'eq'], ['bPic', 'pic'], ['bGrip', 'grip'], ['bFull', 'full']].forEach(([i, n]) => { $(i).innerHTML = icon(n); });
  const TOOL = { tPen: 'pen', tPencil: 'pc', tHl: 'hl', tShape: 'shape', tText: 'tx', tEraser: 'eraser', tSelect: 'select', tLaser: 'laser' };
  const tb0 = [...$('tools').querySelectorAll('[title]')];
  let shown = '';                      // the shape on the button of the shapes
  function tools() {
    if (narrow() && Ink.state.tool) { Ink.state.tool = null; }
    const { tool, pencil, finger } = Ink.state, [u, r] = Ink.can(); for (const i in TOOL) $(i).setAttribute('aria-pressed', tool === TOOL[i]); body.classList.toggle('writing', !!tool); body.dataset.tool = tool || ''; body.classList.toggle('pencil', pencil); body.classList.toggle('finger', finger); $('bUndo').disabled = !u; $('bRedo').disabled = !r;
    const o = Ink.state[tool], p = $('pop'), k = p.dataset.k; for (const i in TOOL) { const c = (Ink.state[TOOL[i]] || {}).c; if (c) $(i).style.setProperty('--now', shade(TOOL[i], c)); } if (shown !== Ink.state.shape.k) { shown = Ink.state.shape.k; $('tShape').innerHTML = drawn(shown); $('tShape').setAttribute('aria-label', 'Shapes: ' + NAMES[shown].toLowerCase()); }
    Insert.sync(); if (narrow()) Insert.shut();
    if (Ink.picked().length) selPop(); else if (Ink.state.spot) spotPop(); else if (!p.hidden && (k === 'sel' || k === 'spot')) p.hidden = true; else if (!p.hidden && k === 'look') (o && tool ? lookPop() : (p.hidden = true)); mark();
  }
  const shade = (t, c) => (t === 'laser' ? { red: '#ff2020', green: '#14be3c' }[c] : `var(--${t === 'hl' ? 'hl' : 'pen'}-${c})`);
  /* A tool is taken up with one tap, and its colors, thicknesses and lines open beside it at once. They close when the writing begins. A tap on the tool in use
     opens them again, and a tap while they are open puts it away. After ml-to-genai by Sabit Ekin. */
  function choose(t) { const on = Ink.state.tool === t, p = $('pop'), open = !p.hidden && p.dataset.k === 'look'; if (on && (open || !Ink.state[t])) { p.hidden = true; Ink.pick(null); return; } if (on) Ink.none(); else { p.hidden = true; Ink.pick(t); } if (Ink.state[t]) lookPop(true); }
  for (const i in TOOL) $(i).onclick = () => choose(TOOL[i]);
  // the names of the buttons and their keys, shown under the mouse at once and not after a second
  tb0.forEach(b => { b.dataset.tip = b.title; b.removeAttribute('title'); });
  /* ---------- where the toolbox stands: at the bottom, the top, the left or the right. It is dragged by its grip, and goes to the nearest edge. After ml-to-genai by Sabit Ekin. ---------- */
  const EDGES = { b: 'Bottom', t: 'Top', l: 'Left', r: 'Right' }, tb = $('tools'); let dock = 'b'; try { dock = localStorage.getItem('oa-dock') || 'b'; } catch (e) { /* none */ }
  function setDock(d) {
    if (EDGES[d]) { dock = d; try { localStorage.setItem('oa-dock', d); } catch (e) { /* none */ } } if (!EDGES[dock]) dock = 'b'; const at = narrow() ? 'b' : dock; body.dataset.dock = at; tb.classList.remove('double');
    if (at === 'l' || at === 'r') tb.classList.toggle('double', tb.scrollHeight > innerHeight - tb.getBoundingClientRect().top - 6 || tb.getBoundingClientRect().bottom > innerHeight - 4); measure(); fit(); place();
  }
  function measure() { root.style.setProperty('--tw', tb.offsetWidth + 'px'); root.style.setProperty('--th', tb.offsetHeight + 'px'); }
  let size = ''; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { const s = tb.offsetWidth + ' ' + tb.offsetHeight; if (s === size || pull) return; setDock(); size = tb.offsetWidth + ' ' + tb.offsetHeight; }).observe(tb);
  let pull = null; const grip = $('bGrip'), nearest = (x, y) => Object.entries({ l: x, r: innerWidth - x, t: y, b: innerHeight - y }).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  grip.addEventListener('pointerdown', e => { if (e.button > 0) return; const r = tb.getBoundingClientRect(); pull = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, far: false }; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => {
    if (!pull || e.pointerId !== pull.id || (!pull.far && Math.hypot(e.clientX - pull.x, e.clientY - pull.y) < 5)) return; if (!pull.far) { pull.far = true; $('pop').hidden = true; tb.classList.add('dragging'); }
    tb.style.left = e.clientX - pull.dx + 'px'; tb.style.top = e.clientY - pull.dy + 'px'; body.dataset.drop = nearest(e.clientX, e.clientY);
  });
  const letGo = e => { if (!pull || e.pointerId !== pull.id) return; const { far } = pull; pull = null; if (!far) return; tb.classList.remove('dragging'); tb.style.left = tb.style.top = ''; delete body.dataset.drop; grip.dataset.moved = '1'; setTimeout(() => { delete grip.dataset.moved; }, 60); setDock(e.type === 'pointerup' ? nearest(e.clientX, e.clientY) : null); tools(); };
  grip.addEventListener('pointerup', letGo); grip.addEventListener('pointercancel', letGo); grip.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  // a tap on the grip, or Enter on it, gives the four places to choose from
  const dockPop = () => pop('dock', [row('Toolbox', Object.keys(EDGES).map(d => choice(EDGES[d], EDGES[d], dock === d, () => { setDock(d); dockPop(); }, 'text')))], 'opts', grip), openDock = () => { if (grip.dataset.moved) return; if (!$('pop').hidden && $('pop').dataset.k === 'dock') $('pop').hidden = true; else dockPop(); };
  grip.addEventListener('click', openDock); grip.addEventListener('touchend', e => { e.preventDefault(); openDock(); });

  /* ---------- what is put on the page: figures, equations, pictures ---------- */
  // the page on the screen and the middle of what is seen of it, in its units
  function spot() { const s = here(), P = Ink.pages.get(s.id), r = s.p.getBoundingClientRect(), z = r.width / s.w; return { P, own: !!s.own, at: [s.w / 2, s.slide ? s.h / 2 : min(s.h - 120, max(120, (innerHeight * 0.45 - r.top) / z))] }; }
  Insert.setup({ libs: DATA.tools, spot, say: t => say(t) }); const opens = f => () => { $('pop').hidden = true; f(); };
  $('bFig').onclick = opens(() => Insert.figures()); $('bEq').onclick = opens(() => Insert.equation()); $('bPic').onclick = opens(() => $('picFile').click()); $('picFile').onchange = () => { const f = $('picFile').files[0]; $('picFile').value = ''; if (f) Insert.picture(f); };
  let away = 0; addEventListener('blur', () => { away = Date.now(); });      // after the window was left, the clipboard of the device may hold something newer than the marks copied here
  addEventListener('paste', e => {
    if (over || narrow() || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select')) return; const f = Insert.imageIn(e.clipboardData && e.clipboardData.items), c = Ink.copied(); if (!f && !c) return; e.preventDefault(); const s = spot();
    if (c && (c.t > away || !f)) Ink.paste(s.P, s.at); else Insert.picture(f.getAsFile());
  });
  async function pasteAt(s) {          // the button: the browser may ask before it shows the clipboard
    const c = Ink.copied(); if (c && c.t > away) { Ink.paste(s.P, s.at); return; } let l = []; try { l = await navigator.clipboard.read(); } catch (e) { /* not allowed, or not there */ }
    for (const i of l) { const t = i.types.find(x => Insert.TYPES.test(x)); if (t) { Insert.picture(await i.getType(t), s); return; } } if (c) Ink.paste(s.P, s.at); else say('Nothing to paste yet. Copy marks or a picture first.');
  }
  $('bUndo').onclick = Ink.undo; $('bRedo').onclick = Ink.redo; $('bPdf').onclick = () => savePdf(view); $('bPrev').onclick = () => turn(-1); $('bNext').onclick = () => turn(1); $('bAdd').onclick = () => addPage();
  const button = (text, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.innerHTML = text; b.onclick = fn; return b; };
  // by = the button that the panel belongs to: it stands beside it. A choice made with the keyboard keeps its place in the panel.
  let by = null; function pop(k, l, cls, from = null) { const p = $('pop'), f = p.contains(document.activeElement) && document.activeElement.getAttribute('aria-label'); p.dataset.k = k; p.className = 'pop ' + (cls || ''); p.style.left = p.style.right = p.style.top = p.style.transform = ''; p.replaceChildren(...l); p.hidden = false; by = from; place(); if (f) { const q = [...p.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === f); if (q) q.focus(); } }
  function place() {
    const p = $('pop'); if (p.hidden || !by) return; const r = by.getBoundingClientRect(), side = body.dataset.dock === 'l' || body.dataset.dock === 'r'; p.style.right = 'auto'; p.style.left = '8px'; p.style.transform = 'none'; if (side) { p.style.left = p.style.right = ''; const t = tb.getBoundingClientRect().top; p.style.top = max(t, min(r.top - 8, innerHeight - p.offsetHeight - 8)) + 'px'; }
    else p.style.left = max(8, min(r.left + r.width / 2 - p.offsetWidth / 2, innerWidth - p.offsetWidth - 8)) + 'px';
  }
  /* the settings of a tool: rows of buttons */
  const row = (name, l) => { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'row'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); b.textContent = name; d.append(b, ...l); return d; };
  const choice = (html, name, on, fn, cls = '') => { const b = button(html, fn, cls); b.setAttribute('aria-label', name); b.title = name; if (on != null) b.setAttribute('aria-pressed', on); return b; };
  const SIZE = ['Extra small', 'Small', 'Medium', 'Large', 'Extra large'], DASH = [['', 'Solid', ''], ['dash', 'Dashed', '6 5'], ['dot', 'Dotted', '.01 5']], NAMES = { line: 'Line', arrow: 'Arrow', curve: 'Curved arrow', rect: 'Rectangle', square: 'Square', ellipse: 'Ellipse', circle: 'Circle', triangle: 'Triangle', right: 'Right triangle', diamond: 'Diamond' };
  const colors = (t, now, fn) => row('Color', Ink.COLORS[t].map(c => choice(`<i style="background:${shade(t, c)}"></i>`, c[0].toUpperCase() + c.slice(1), now === c, () => fn(c), 'color')));
  const line = (w, dash, c = 'currentColor') => `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 ${13}H23" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/></svg>`;
  const thick = (t, now, fn) => row(t === 'tx' || t === 'eraser' ? 'Size' : 'Thickness', SIZE.map((n, i) => choice(t === 'tx' ? `<span style="font-size:${13 + 4 * i}px">A</span>` : t === 'eraser' ? `<i style="display:block;border:1.8px solid;border-radius:50%;width:${7 + 6 * i}px;height:${7 + 6 * i}px"></i>` : line(t === 'hl' ? 5 + 3.5 * i : [1, 1.8, 3, 5, 8][i], '', t === 'hl' ? shade('hl', Ink.state.hl.c) : undefined), n, now === i, () => fn(i))));
  const styles = (now, fn) => row('Line', DASH.map(([d, n, a]) => choice(line(2.4, a), n, now === d, () => fn(d))));
  const drawn = k => { const s = InkShapes.path(InkShapes.make(k, k === 'line' || k === 'arrow' ? [4, 22] : [3, 5], k === 'line' || k === 'arrow' ? [22, 4] : [23, k === 'square' || k === 'circle' || k === 'triangle' || k === 'diamond' ? 23 : 20], { h: 7 })); return `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${s.map((q, i) => (i ? 'L' : 'M') + q.map(v => v.toFixed(1)).join(' ')).join('')}"/></svg>`; };
  const inside = (now, fn) => row('Inside', [[false, 'Empty'], [true, 'Tinted']].map(([f, n]) => choice(n, n, now === f, () => fn(f), 'text')));
  const lines = l => l.reduce((a, r) => { if (r) a[a.length - 1].push(r); else a.push([]); return a; }, [[]]).filter(r => r.length).map(r => { const d = document.createElement('div'); d.className = 'ln'; d.append(...r); return d; });      // groups side by side; null begins a new line
  const HINT = { pen: 'Hold still at the end of a line, circle or box to make it a clean shape.', shape: 'Tap a shape that you drew to move it, reshape it by its handles or change its color.', eraser: 'Pictures and figures stay. To delete one, tap it with Select marks.' }, seen = {};
  try { Object.assign(seen, JSON.parse(localStorage.getItem('oa-tips'))); } catch (e) { /* none */ }
  function hintOf(t, fresh) {          // each hint is shown the first three times that the tool is taken up
    if (!HINT[t] || (fresh ? seen[t] >= 3 : seen[t] > 3)) return []; if (fresh) { seen[t] = (seen[t] || 0) + 1; try { localStorage.setItem('oa-tips', JSON.stringify(seen)); } catch (e) { /* none */ } } const p = document.createElement('p'); p.className = 'note'; p.textContent = HINT[t]; return [p];
  }
  function lookPop(fresh) {
    const t = Ink.state.tool, s = Ink.state[t], set = o => Ink.look(t, o), l = []; if (!s) return;
    if (t === 'shape') { l.push(row('Shape', Ink.KINDS.map(k => choice(drawn(k), NAMES[k], s.k === k, () => set({ k }))))); if (!Ink.OPEN.includes(s.k)) l.push(inside(s.f, f => set({ f }))); l.push(null); }
    if (t === 'eraser') l.push(row('Erases', [['whole', 'Whole marks'], ['part', 'Only what it touches']].map(([m, n]) => choice(n, n, s.m === m, () => set({ m }), 'text'))));
    if (s.c) l.push(colors(t, s.c, c => set({ c }))); if (s.w != null && (t !== 'eraser' || s.m === 'part')) l.push(thick(t, s.w, w => set({ w }))); if (s.d != null) l.push(styles(s.d, d => set({ d })));
    if (t === 'eraser') l.push(row('Page', [choice(`Erase this ${view === 'slides' ? 'slide' : 'page'}`, `Erase my marks on this ${view === 'slides' ? 'slide' : 'page'}`, null, () => wipe([here()]), 'text')]));
    pop('look', [...lines(l), ...hintOf(t, fresh === true)], 'opts strip', $(Object.keys(TOOL).find(i => TOOL[i] === t)));
  }
  /* the panel of a selection stands where it covers the least of what is picked, and no handle if there is room */
  function clear() {
    const f = document.querySelector('.marks.sel rect'), p = $('pop'); if (!f) return; const a = f.getBoundingClientRect(), grips = [...document.querySelectorAll('.marks.sel .grip')].map(e => e.getBoundingClientRect()), span = (l, r, t, b, q) => Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(b, q.bottom) - Math.max(t, q.top));
    const low = p.getBoundingClientRect(); p.classList.add('away'); const high = p.getBoundingClientRect(), least = dock === 'l' ? low.left : 8, most = dock === 'r' ? low.left : innerWidth - 8 - low.width; let best = null;
    for (const [away, r] of [[false, low], [true, high]]) for (const x of [r.left, least, most]) { const cost = span(x, x + r.width, r.top, r.bottom, a) + 1e5 * grips.filter(g => span(x - 4, x + r.width + 4, r.top - 4, r.bottom + 4, g) > 0).length; if (!best || cost < best.cost - 1) best = { cost, away, x, moved: x !== r.left }; }
    p.classList.toggle('away', best.away); if (best.moved) { p.style.left = best.x + 'px'; p.style.right = 'auto'; p.style.transform = 'none'; }
  }
  function selPop() {
    const l = Ink.picked().map(q => q[1]), inks = l.filter(m => m.t !== 'im'), t = l.every(m => m.t === 'hl') ? 'hl' : 'pen', only = k => inks.length && inks.every(m => m.t === k), own = m => (m.t === 'fig' ? (m.l || {}).c : m.c), c = inks.length && inks.every(m => own(m) === own(inks[0])) ? own(inks[0]) : null, one = l.length === 1 ? l[0] : null, act = (n, f) => choice(n, n, null, f, 'text'), pic = (i, n, f) => choice(icon(i), n, null, f);
    const shut = l.filter(Ink.closed), rows = [row('Marks', [pic('twice', 'Duplicate', Ink.repeat), pic('copy', 'Copy', () => { Ink.copy(); say('Copied. Tap an empty spot of any page or slide to paste.'); }), pic('cut', 'Cut', () => { Ink.copy(); Ink.remove(); }), pic('bin', 'Delete', Ink.remove), pic('shut', 'Done', Ink.none)])], more = [];
    if (one && one.t === 'fig') more.push(act('Change values', () => { Ink.none(); Insert.tune(one); })); if (one && one.t === 'eq') more.push(act('Edit equation', () => Insert.equation(one)));
    if (l.some(m => m.t === 'fig')) more.push(act('Take apart', Ink.apart)); if (l.length > 1 && !(l[0].g && l.every(m => m.g === l[0].g))) more.push(act('Group', () => Ink.group(true))); if (l.some(m => m.g)) more.push(act('Ungroup', () => Ink.group(false))); if (more.length) rows.push(row(one && one.t === 'fig' ? 'Figure' : one && one.t === 'eq' ? 'Equation' : 'Together', more));
    if (inks.length) { rows.push(null, colors(t, c, c => Ink.restyle({ c })), thick(only('tx') || only('eq') ? 'tx' : t, null, w => Ink.restyle({ w }))); if (l.some(m => m.t === 'pen' || m.t === 'fig')) rows.push(styles(null, d => Ink.restyle({ d }))); } if (shut.length) rows.push(inside(shut.every(m => m.f) ? true : shut.some(m => m.f) ? null : false, f => Ink.restyle({ f })));
    pop('sel', lines(rows), 'opts strip'); clear();
  }
  function spotPop() { const s = Ink.state.spot, act = (n, f) => choice(n, n, null, f, 'text'); pop('spot', [row('Here', [act('Paste', () => pasteAt(s)), ...(s.P.marks.length ? [act('Select all', () => Ink.all(s.P))] : [])])], 'opts'); }
  // the number in the toolbar: a tap on it shows all slides, or asks for the number of another page of the notes
  $('pos').onclick = () => {
    if (view === 'slides') { overview(true); return; }
    if (!$('pop').hidden && $('pop').dataset.k === 'go') { $('pop').hidden = true; return; } const f = document.createElement('form'), t = document.createElement('label'), i = document.createElement('input'), b = button('Go', null); t.textContent = 'Go to page'; Object.assign(i, { type: 'number', min: 1, max: notes.length, value: notes.indexOf(here()) + 1, inputMode: 'numeric' }); t.append(i); b.type = 'submit'; f.className = 'goto'; f.append(t, b);
    f.onsubmit = e => { e.preventDefault(); const n = Math.round(+i.value); $('pop').hidden = true; if (n >= 1) go(notes[min(notes.length, n) - 1].id); $('pos').focus(); }; i.onkeydown = e => { if (e.key === 'Escape') { $('pop').hidden = true; $('pos').focus(); } }; pop('go', [f], 'opts', $('pos')); i.focus(); i.select();
  };
  // the slide on the whole screen, without the bar at the top; where the browser has no full screen, the bar goes all the same
  function setFull(on = !body.classList.contains('full')) {
    if (on === body.classList.contains('full')) return; body.classList.toggle('full', on); $('bFull').setAttribute('aria-pressed', on); $('pop').hidden = true; const ask = on ? root.requestFullscreen : document.fullscreenElement && document.exitFullscreen; if (ask) Promise.resolve(ask.call(on ? root : document)).catch(() => {}); setDock();
  }
  $('bFull').onclick = () => setFull(); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setFull(false); else setDock(); });
  const all = l => l.map(s => Ink.pages.get(s.id)).filter(P => P.marks.length).map(P => [P.key, []]), wipe = l => { const c = all(l); if (c.length) Ink.change(c); say(c.length ? 'Marks erased.' : 'There are no marks here.', c.length ? ['Undo', Ink.undo, 1] : null); };
  // all marks of a section are many hours of work: say how many there are, and offer the backup first
  const wipeAll = () => { const l = all(sheets), n = l.reduce((s, [k]) => s + Ink.pages.get(k).marks.length, 0); if (!n) { wipe(sheets); return; } const d = document.createElement('div'), p = document.createElement('p'), a = document.createElement('p'), erase = button('Erase', () => { dlg.close(); wipe(sheets); }), keep = button('Back up first', () => { backup(); erase.focus(); }), no = button('Cancel', () => dlg.close()); p.textContent = `This erases ${n} ${n === 1 ? 'mark' : 'marks'} on ${l.length} ${l.length === 1 ? 'page' : 'pages'} of the notes and slides. You can undo it only until you close or reload the page. Typed answers stay.`; a.className = 'acts'; a.append(keep, erase, no); d.append(p, a); show('Erase all your marks in this section?', d); no.focus(); };
  $('bMore').onclick = () => {
    if (!$('pop').hidden && $('pop').dataset.k === 'more') { $('pop').hidden = true; return; } const run = f => () => { $('pop').hidden = true; f(); }, w = view === 'slides' ? 'slide' : 'page';
    pop('more', [...(view === 'slides' ? [button('Show all slides', run(() => overview(true)))] : []), button('Save notes as PDF', run(() => savePdf('notes'))), ...(slides.length ? [button('Save slides as PDF', run(() => savePdf('slides')))] : []), ...(practice().length ? [button('Save practice pages to hand in', run(handIn))] : []), button('Back up my work to a file', run(backup)), button('Open a backup', run(() => $('file').click())), ...(narrow() ? [] : [
      button(`Add an empty ${w} after this one`, run(() => addPage())), ...(here().own ? [button(`Remove this ${w}`, run(() => dropPage(here())))] : []),
      ...(Ink.state.pencil ? [button(Ink.state.finger ? 'Finger: writes. Change to scroll' : 'Finger: scrolls. Change to write', run(() => Ink.finger(!Ink.state.finger)))] : []),
      button(`Erase my marks on this ${w}`, run(() => wipe([here()]))), button('Erase all my marks in this section', run(wipeAll))])], 'list', $('bMore'));
  };

  /* ---------- the reader's own empty pages and slides: { id, after }, kept with the marks ---------- */
  // t = when it was added or moved, gone = when it was removed; a removed page stays in the list, so that another tab does not bring it back
  const gone = new Map(), list = v => (Array.isArray(v) ? v : []).filter(o => o && o.id), last = o => max(+o.t || 0, +o.gone || 0), own = () => sheets.filter(s => s.own).map(({ id, after, t }) => ({ id, after, t })), keepOwn = () => Ink.keep('+pages', [...own(), ...gone.values()]);
  Ink.merges['+pages'] = (a, b) => { const o = new Map(list(a).map(q => [q.id, q])); list(b).forEach(q => { if (!o.has(q.id) || last(q) >= last(o.get(q.id))) o.set(q.id, q); }); return [...o.values()]; };
  function insertAll(l) {              // a page can stand after another page of the reader, or after one that was removed
    l = list(l); l.filter(o => o.gone && !sheets.some(s => s.id === o.id)).forEach(o => gone.set(o.id, o)); const by = new Map(l.map(o => [o.id, o])), place = (o, n = 0) => { const q = by.get(o.after); return q && q.gone && n < 50 ? place(q, n + 1) : o.after; };
    let wait = l.filter(o => !o.gone), out = [], n; do { n = wait.length; wait = wait.filter(o => { const s = insert({ id: String(o.id), after: String(place(o)), t: o.t }); if (s) out.push(s); return !s && !sheets.some(x => x.id === o.id); }); } while (wait.length && wait.length < n); return out;
  }
  function insert({ id, after, t }) {
    const a = sheets.find(s => s.id === after); if (!a || sheets.some(s => s.id === id) || !/^x-[a-z0-9]{4,20}$/.test(id)) return null; const el = document.createElement('div'), p = document.createElement('section'), { slide, w, h } = a, lab = document.createElement('span');
    el.className = 'sheet'; p.className = (slide ? 'slide' : 'page') + ' own'; p.id = id; p.setAttribute('aria-label', slide ? 'My slide' : 'My page'); lab.className = 'lab'; lab.textContent = slide ? 'My slide' : 'My page'; p.append(lab); el.append(p); a.el.after(el);
    const s = { el, p, id, slide, w, h, after, t: +t || 0, own: true }, l = slide ? slides : notes; sheets.push(s); l.splice(l.indexOf(a) + 1, 0, s); Ink.attach(p, id, w, h); return s;
  }
  const renew = () => { if (view === 'notes') layout(); else Ink.link([]); };
  async function addPage(o) { const s = insert(o || { id: 'x-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), after: here().id, t: Date.now() }); if (!s) return; s.t = Date.now(); gone.delete(s.id); keepOwn(); await Ink.load(Ink.pages.get(s.id)); renew(); go(s.id, true); tools(); }
  function dropPage(s) {
    const { id, after } = s, l = s.slide ? slides : notes, i = l.indexOf(s); sheets.filter(x => x.after === id).forEach(x => { x.after = after; x.t = Date.now(); }); gone.set(id, { id, after, gone: Date.now() }); sheets.splice(sheets.indexOf(s), 1); l.splice(i, 1); Ink.detach(id); s.el.remove(); keepOwn(); if (s.slide) at = max(0, i - 1); renew(); go(after, true); tools();
    say(s.slide ? 'Slide removed.' : 'Page removed.', ['Undo', () => addPage({ id, after }), 1]);
  }

  /* ---------- appearance: look.js has the panel, a section adds the layout of its notes ---------- */
  Look.on.open = () => { $('lookFlow').hidden = view === 'slides' || narrow(); $('pop').hidden = true; };
  Look.on.layout = change => { const s = here(); change(); layout(); go(s.id, true); };

  /* ---------- PDF and backup ---------- */
  // marks of the page above or below that reach into page P in the continuous notes, in the units of P and tied to its blocks; far = how much of the mark is here
  const guests = P => [P.prev, P.next].filter(Boolean).flatMap(Q => { const dy = Ink.offset(Q, P), h = Ink.tall(P); return Q.marks.filter(m => m.t !== 'tx').map(m => { const b = Ink.boxOf(m), y0 = b[1] + dy, y1 = b[3] + dy, part = (min(y1, h) - max(y0, 0)) / (y1 - y0 || 1); if (part <= 0) return null; const k = Ink.near(P, [(b[0] + b[2]) / 2, max(0, min(h, (y0 + y1) / 2))]); return { from: Q.key, part, m: { ...m, p: m.p.map(q => [q[0], q[1] + dy, ...q.slice(2)]), b: k ? k.dataset.b : '', y: k ? Ink.topOf(P, k) : 0 } }; }).filter(Boolean); });
  function jobs(l) {                   // positions are taken from the page as it is on the screen, in its own units
    return l.map(s => {
      const r = s.p.getBoundingClientRect(), z = r.width / s.w, box = e => { const q = e.getBoundingClientRect(); return { x: (q.left - r.left) / z, y: (q.top - r.top) / z, w: q.width / z, h: q.height / z }; }, block = e => { const b = e.closest('[data-b]'); return { b: b.dataset.b, y: box(b).y }; };
      const P = Ink.pages.get(s.id);
      return { key: s.id, own: s.own, marks: P.marks, tall: Ink.tall(P), guests: guests(P),
        figs: figs.filter(F => s.p.contains(F.el) && changed(F)).map(F => { const q = box(F.svg), V = F.svg.viewBox.baseVal, k = min(q.w / V.width, q.h / V.height), w = V.width * k, h = V.height * k, b = block(F.el); return { svg: F.svg, b: b.b, x: q.x + (q.w - w) / 2, dy: q.y + (q.h - h) / 2 - b.y, w, h }; }),
        fields: fields.filter(i => s.p.contains(i) && i.value.trim()).map(i => { const q = box(i), b = block(i); const l = [...i.closest('.ans').querySelectorAll('input')], a = box(i.closest('.ans')); return { text: Answer.print(Answer.bare(i.value.trim(), i.dataset.unit)).text, b: b.b, dy: q.y + q.h / 2 - b.y, x: q.x + 8, size: 16, room: q.w - 14, name: l.length > 1 ? `${NTH[l.indexOf(i)] || 'One'} answer` : 'Answer', below: { x: a.x, dy: a.y + a.h - b.y, w: a.w } }; }) };
    });
  }
  // The pages with practice problems, each with the pages that the reader added after it. They can be saved alone, with a name on each page. The name is not stored.
  const practice = () => { const l = []; notes.forEach(s => { if (s.p.querySelector('.prob')) l.push({ s, n: [...s.p.querySelectorAll('.prob')].map(e => e.dataset.n), ids: [s.id] }); else if (s.own && l.length && l[l.length - 1].ids.includes(s.after)) l[l.length - 1].ids.push(s.id); }); return l; };
  function handIn() {
    const d = document.createElement('form'), field = document.createElement('label'), who = document.createElement('input'), set = document.createElement('fieldset'), leg = document.createElement('legend'), note = document.createElement('p'), acts = document.createElement('p'), save = document.createElement('button'), l = practice();
    d.className = 'handin'; field.textContent = 'Name'; who.type = 'text'; who.maxLength = 80; who.autocomplete = 'name'; field.append(who); leg.textContent = 'Problems'; set.append(leg);
    const boxes = l.map(q => { const a = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; c.onchange = () => { save.disabled = !boxes.some(b => b.checked); }; a.append(c, `${q.n.join(' and ')}${q.ids.length > 1 ? ', with your own pages' : ''}`); set.append(a); return c; });
    note.textContent = 'The PDF has these pages with your answers and everything that you wrote on them. Your name and today’s date stand at the top of each page. The name is not stored and not sent to anyone.';
    save.type = 'submit'; save.className = 'btn'; save.textContent = 'Save as PDF'; acts.className = 'acts'; acts.append(save, button('Cancel', () => dlg.close())); d.append(field, set, note, acts);
    d.onsubmit = e => { e.preventDefault(); const only = l.filter((q, i) => boxes[i].checked).flatMap(q => q.ids); if (!only.length) return; dlg.close(); savePdf('notes', { only, name: who.value.trim(), day: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) }); };
    show('Practice pages to hand in', d); who.focus();
  }
  // signs that the letters of the PDF do not have: said before the PDF is made, not found later by the one who grades it
  function unprinted(which, part) {
    const on = i => { const p = notes.find(s => s.p.contains(i)); return which === 'notes' && p && (!part || part.only.includes(p.id)); };
    return fields.filter(on).map(i => ({ i, n: i.closest('.prob').dataset.n, lost: Answer.print(i.value.trim()).lost })).filter(q => q.lost.length);
  }
  function savePdf(which, part) {
    const l = unprinted(which, part); if (!l.length) return makePdf(which, part);
    const d = document.createElement('div'), p = document.createElement('p'), u = document.createElement('ul'), end = document.createElement('p'); d.className = 'in'; p.textContent = 'The PDF cannot show every sign in your answers. Each of these signs becomes a question mark:'; l.forEach(q => { const e = document.createElement('li'); e.textContent = `Problem ${q.n}, “${q.i.value.trim().slice(0, 40)}”: ${[...new Set(q.lost)].join(' ')}`; u.append(e); }); end.textContent = 'Write them another way, or save the PDF as it is.';
    const fix = button('Change my answer', () => { dlg.close(); if (view !== 'notes') setView('notes'); go(notes.find(s => s.p.contains(l[0].i)).id, true); l[0].i.focus(); }), on = button('Save as it is', () => { dlg.close(); makePdf(which, part); }); d.append(p, u, end, fix, ' ', on); show('Signs that the PDF cannot show', d); fix.focus();
  }
  async function makePdf(which, part) {
    say('Making the PDF …', ['Hide', () => {}]);
    try {
      if (narrow()) { hand(await onDesk(which, part), `${DATA.slug}-${part ? 'practice' : which}.pdf`, 'The PDF is ready.'); return; }
      const { blob, name } = await make(which, part); hand(blob, name, 'The PDF is ready.');
    } catch (e) { console.error(e); say(e.message || 'The PDF could not be made.'); }
  }
  // On a phone the notes are laid out anew, so nothing is where it is in the PDF. The same section in a wide frame out of sight has every answer, figure and mark in its place.
  async function onDesk(which, part) {
    await Ink.flush(); const f = document.createElement('iframe'); f.title = 'PDF'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.cssText = 'position:fixed;left:-3000px;top:0;width:1100px;height:900px;border:0;visibility:hidden';
    try {
      f.src = location.pathname + location.search; document.body.append(f); await new Promise((ok, no) => { f.onload = ok; f.onerror = no; setTimeout(() => no(new Error('The PDF could not be made. Check the connection and try again.')), 60000); });
      const R = f.contentWindow.Reader; await R.ready; R.setValues(values()); await new Promise(ok => setTimeout(ok, 60)); const { blob } = await R.make(which, part); return new Blob([await blob.arrayBuffer()], { type: 'application/pdf' });
    } finally { f.remove(); }
  }
  async function make(which, part) {
      const other = which !== view, l = which === 'slides' ? slides : notes, back = here().id;
      let pages; { if (other) setView(which); l.forEach(s => s.el.classList.add('on')); fit(); Ink.settle(); pages = jobs(l); if (which === 'slides') slides.forEach((s, i) => s.el.classList.toggle('on', i === at)); if (other) go(back); fit(); }
      const blob = await Export.make({ pdf: DATA.pdf[which], map: DATA.map, lib: DATA.lib, pages, unit: l[0].w, title: `${DATA.title}: ${which}`, design: look.pdf ? look.lines : null, part }), name = `${DATA.slug}-${part ? 'practice' : which}.pdf`; return { blob, name };
  }
  async function hand(blob, name, text) { $('toast').hidden = true; if (!await Export.deliver(blob, name)) say(text, ['Save it', () => hand(blob, name, text)]); }
  const backup = () => { const marks = {}; Ink.pages.forEach(P => { if (P.marks.length) marks[P.key] = P.marks; }); const v = values(), done = Progress.of(DATA.slug); if (!Object.keys(marks).length && !own().length && !Object.keys(v.figs).length && !Object.keys(v.answers).length && !done.p.length && !done.done) { say('There is nothing to back up in this section yet.'); return; } hand(new Blob([JSON.stringify({ app: 'open-aerodynamics', version: 1, section: DATA.slug, marks, pages: own(), values: v, progress: done })], { type: 'application/json' }), `${DATA.slug}-backup.json`, 'The backup is ready.'); };
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = ''; if (!f) return; let v; try { v = JSON.parse(await f.text()); } catch (e) { v = null; }
    if (!v || v.app !== 'open-aerodynamics' || !v.marks) { say('This file is not a backup of this site, or it is damaged. Nothing was changed.'); return; } if (v.section !== DATA.slug) { say('This backup belongs to another section. Nothing was changed.'); return; }
    let marks; try { marks = Object.fromEntries(Object.entries(plain(v.marks)).map(([k, l]) => [k, Ink.clean(l)])); } catch (e) { say('This backup is damaged. Nothing was changed.'); return; }
    // a page gets the marks of the file that it does not have yet, so nothing written since is lost
    const pages = insertAll(list(v.pages).map(o => ({ id: o.id, after: o.after, t: Date.now() }))); if (pages.length) { pages.forEach(s => gone.delete(s.id)); keepOwn(); for (const s of pages) await Ink.load(Ink.pages.get(s.id)); renew(); }
    const l = []; let n = 0; Ink.pages.forEach(P => { const have = new Set(P.marks.map(m => m.i)), add = (marks[P.key] || []).filter(m => !have.has(m.i)); n += add.length; if (add.length) l.push([P.key, [...P.marks, ...add]]); }); if (l.length) { Ink.change(l); Ink.settle(); }
    // what the file holds and this section cannot use is counted, and said at the end
    const size = q => (Array.isArray(q) ? q.length : q == null ? 0 : 1); let lostMarks = 0; Object.entries(plain(v.marks)).forEach(([k, q]) => { lostMarks += Ink.pages.has(k) ? size(q) - marks[k].length : size(q); });
    const o = plain(v.progress), had = new Set(Progress.of(DATA.slug).p), solved = [...new Set((Array.isArray(o.p) ? o.p : []).map(Number))].filter(k => !had.has(k) && document.querySelector(`.prob[data-n="${k}"]`)), read = o.done === true && !Progress.of(DATA.slug).done; solved.forEach(k => Progress.solve(DATA.slug, k)); if (read) { Progress.finish(DATA.slug, true); paintDone(); }
    // answers and figures: what is empty here is filled, what differs is the reader's choice
    const theirs = plain(v.values), some = (k, w) => (k ? `${k} ${w}${k > 1 ? 's' : ''}` : ''), fill = [], differ = [];
    fields.forEach(i => { const x = text(plain(theirs.answers)[i.id]); if (x && x !== i.value) (i.value ? differ : fill).push({ name: `Problem ${i.closest('.prob').dataset.n}`, now: i.value, x, k: i.id, kind: 'answers' }); });
    figs.forEach(F => { const x = plain(plain(theirs.figs)[F.key]); if (F.set && F.fits(x)) (changed(F) ? differ : fill).push({ name: 'Figure', now: F.says(F.S), x: F.says(x), k: F.key, kind: 'figs', v: x }); });
    const isField = new Map(fields.map(i => [i.id, i])), isFig = new Map(figs.map(F => [F.key, F])), lostAnswers = Object.entries(plain(theirs.answers)).filter(([k, x]) => !isField.has(k) || !text(x)).length, lostFigs = Object.entries(plain(theirs.figs)).filter(([k, x]) => { const F = isFig.get(k); return !F || !F.set || !F.fits(plain(x)); }).length;
    const put = l => { const t = Date.now(), w = { t, figs: {}, answers: {}, at: {} }; l.forEach(q => { w.at[q.k] = max(t, (at_[q.k] || 0) + 1); w[q.kind][q.k] = q.v || q.x; }); setValues(w); Ink.keep('+values', values()); }, end = more => { const w = [some(n, 'mark'), some(pages.length, 'page'), some(more.filter(q => q.kind === 'answers').length, 'answer'), some(more.filter(q => q.kind === 'figs').length, 'figure'), some(solved.length, 'solved problem'), read ? 'the section marked as read' : ''].filter(Boolean), bad = [some(lostMarks, 'mark'), some(lostAnswers, 'answer'), some(lostFigs, 'figure')].filter(Boolean);
      say((w.length ? `Added from the backup: ${w.join(', ')}.` : 'Nothing was added. Your work here stays as it is.') + (bad.length ? ` Left out, because this section cannot read or place it: ${bad.join(', ')}.` : ''), bad.length ? ['Close', () => {}] : null); };
    if (fill.length) put(fill); if (!differ.length) { end(fill); return; }
    const d = document.createElement('div'), p = document.createElement('p'), u = document.createElement('ul'); d.className = 'in'; p.textContent = 'Some of your answers or figures here differ from this backup. Which ones do you want?'; differ.forEach(q => { const e = document.createElement('li'); e.textContent = `${q.name}: now ${q.now}, in the backup ${q.x}`; u.append(e); });
    const mine = button('Keep what is here now', () => { dlg.close(); end(fill); }), other = button('Take those of the backup', () => { dlg.close(); put(differ); end([...fill, ...differ]); }); mine.id = 'bMine'; other.id = 'bTheirs'; d.append(p, u, mine, ' ', other); show('Open a backup', d); mine.focus();
  };

  /* ---------- start ---------- */
  sheets.forEach(s => Ink.attach(s.p, s.id, s.w, s.h)); setDock(); layout(); setView('notes'); if (slides.length) slides[0].el.classList.add('on');
  const first = location.hash;
  if (!go(slides.length && location.hash.slice(1) === 'slides' ? slides[0].id : location.hash.slice(1), false)) mark(); tools();
  addEventListener('beforeprint', () => { $('notes').hidden = view !== 'notes'; $('slides').hidden = view !== 'slides'; });
  // undo goes to the page it changed only when that page is not on the screen
  const inView = k => { const s = sheets.find(x => x.id === k), r = s && s.p.getBoundingClientRect(); return !s || (r.height > 0 && r.bottom > 120 && r.top < innerHeight - 120); };
  // another tab of this section has kept something: answers and figures are taken over at once, new pages when nobody is writing
  async function fromTab(key) {
    if (key === '+values') { setValues(Ink.extras[key]); return; } if (Ink.busy()) { setTimeout(() => fromTab(key), 1500); return; } const s = here(), y = s.el.getBoundingClientRect().top, l = insertAll(Ink.extras[key]); if (!l.length) return;
    for (const q of l) await Ink.load(Ink.pages.get(q.id)); if (view === 'slides') at = slides.indexOf(s); renew(); if (view === 'notes') scrollBy(0, s.el.getBoundingClientRect().top - y); Ink.settle(); tools();
  }
  Phone.fit(); document.fonts.ready.then(() => Phone.fit(true));      // the widths of the labels change with the fonts
  const ready = Ink.start(DATA.slug, ['+values', '+pages'], (what, key) => { if (what === 'extra') { fromTab(key); return; } if (what === 'full') say('Your last work could not be saved on this device. Back it up to a file from the ••• menu.'); if (what === 'page' && key && !inView(key)) go(key, true); tools(); if (what === 'flip') say(Ink.state.tool === 'eraser' ? 'Eraser. Tap twice to go back.' : 'Back to writing.'); }, () => { if (insertAll(Ink.extras['+pages']).length) layout(); if (location.hash.startsWith('#x-')) go(location.hash.slice(1), false); }).then(() => { setValues(Ink.extras['+values']); return document.fonts ? document.fonts.ready : null; }).then(() => { layout(); Ink.settle(); tools(); });
  // in a narrow window the notes reflow and the marks cannot be shown: say that they are still there
  let told = false; const hidden = () => { if (told || !narrow()) return; const n = [...Ink.pages.values()].reduce((s, P) => s + P.marks.length, 0); if (!n) return; told = true; say(`Your ${n === 1 ? 'mark is' : n + ' marks are'} kept, but not shown in a window this narrow. A wider window or a tablet shows ${n === 1 ? 'it' : 'them'}.`, ['Back up', backup]); };
  ready.then(() => { if (/^#p\d+$/.test(first)) go(first.slice(1), true); hidden(); }); addEventListener('resize', () => { clearTimeout(hidden.t); hidden.t = setTimeout(hidden, 400); });
  window.Reader = { ready, setValues, make, go, jobs, figs, notes, slides, savePdf, here, addPage, dropPage, setLook: Look.set, layout, setDock };      // for the checks in tools/
})();

/* Questions with a few choices and a reply to each of them. A wrong choice says why, and the reader can choose again. Nothing is kept. */
const Quiz = { start(root) { root.querySelectorAll('.quiz').forEach(q => {
  const l = [...q.querySelectorAll('button')], out = q.querySelector('.rep');
  l.forEach(b => { b.onclick = () => {
    const right = b.dataset.right != null; l.forEach(o => { o.setAttribute('aria-pressed', o === b); }); b.classList.add(right ? 'ok' : 'no');
    const w = document.createElement('b'); w.textContent = right ? 'Right. ' : 'Not quite. '; out.replaceChildren(w, b.nextElementSibling.content.cloneNode(true)); }; });
}); } };
Quiz.start(document);

/* The rank of the pages for a question. Only calculation, so that it can be tested without a page (tools/check-search.js).
   An entry is [title, address, kind, where, theme, more words or the definition, other names]. A word of the question has to be in the
   title, the entry or the text of the page, at the beginning of a word. When no page has all the words, those with the rarest of them
   come first, and the reader is told so. */
const Find = (() => {
  const KIND = { Definition: 6, 'Start here': 6, Topic: 5, Section: 4, Playground: 3, Review: 3, Path: 2, Tool: 2, Notebook: 0, Page: 1 };
  const SMALL = new Set('a an and are as at be between by calculate can compute could derive did difference do does explain find for formula from function get give has have how i in interactive is it its large many mean means me most much my of off on one or really should so solve some step that the their there this to vs versus was what when where which why will with would you your'.split(' '));
  // other spellings and other words for the same thing
  const ALSO = { aerofoil: 'airfoil', aeroplane: 'airplane', airliner: 'airplane', aircraft: 'airplane', swept: 'sweep', centre: 'center', modelling: 'modeling', vapour: 'vapor', colour: 'color', metre: 'meter', optimisation: 'optimization', linearised: 'linearized', discretisation: 'discretization', behaviour: 'behavior', komega: 'k-ω', kω: 'k-ω', minimise: 'minimize', maximise: 'maximize', rho: 'density', yplus: 'y+', delays: 'delay' };
  const flat = s => s.replace(/Γ/g, ' gammacap ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘']/g, '').toLowerCase();
  const clean = s => ' ' + flat(s).replace(/[^a-z0-9α-ω+]+/g, ' ').trim() + ' ', stem = x => (x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x), start = x => (x.length > 1 ? ' ' + x : ` ${x} `);
  const root = x => (x.length > 6 ? x.replace(/(ations?|ating|ated|ing|ers?|ed|ly|es?)$/, '') : x);      // only for the closest pages
  function prepare(rows) {
    let list = rows.map(r => ({ r, title: clean(r[0]), names: (r[6] || []).map(clean), all: clean(r.slice(0, 6).concat(r[6] || []).join(' ')), text: /^(Page|Start here|Tool)$/.test(r[2]) ? r[1] : '' }));
    const at = new Map(list.filter(o => o.r[2] === 'Section').map(o => [o.r[1], o]));      // the first page of a section is the section
    return list.filter(o => { const s = o.text && at.get(o.r[1].split('#')[0]); if (!s || s.title !== o.title) return true; s.text = o.text; return false; });
  }
  const kept = ask => { const every = ask.trim().split(' ').filter(Boolean), some = every.filter(x => !SMALL.has(x)); return some.length ? some : every; }, words = ask => kept(ask).map(stem);
  function score(o, ask, w, inText) {
    const phrase = ' ' + w.join(' ');
    return (o.title === ask ? 40 : 0) + (o.names.includes(ask) ? 40 : 0) + (o.title.startsWith(phrase) ? 12 : 0) + (w.length > 1 && [o.title, ...o.names].some(m => m.includes(phrase)) ? 6 : 0) + (w.length > 1 && inText(o, w.join(' ')) ? 4 : 0) + w.reduce((n, x) => n + (o.title.includes(start(x)) ? 10 : o.names.some(m => m.startsWith(' ' + x)) ? 5 : o.all.includes(start(x)) ? 1 : 0), 0) + KIND[o.r[2]];
  }
  // the number of changed letters, up to 2; two letters in the wrong order are one change
  function far(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3; const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  let known = null, from = null;
  function vocabulary(list, texts) { if (from === texts && known) return known; known = new Map(); from = texts; const add = (s, k) => { for (const x of s.split(' ')) if (x.length > 3 && /^[a-z]+$/.test(x)) known.set(x, (known.get(x) || 0) + k); }; for (const o of list) { add(o.title, 5); o.names.forEach(n => add(n, 5)); } for (const k in texts || {}) add(texts[k], 1); return known; }
  function spelled(w, list, texts) {      // the question with the nearest known words in place of the unknown ones
    const V = vocabulary(list, texts); let changed = false; const all = [...V.keys()].map(k => ' ' + k).join('');
    const l = w.map(x => { const y = stem(x); if (x.length < 5 || !/^[a-z]+$/.test(x) || all.includes(' ' + y)) return x; const most = x.length > 8 ? 2 : 1; let best = null, b = [3, 0]; for (const [k, n] of V) { if (n < 2 || k[0] !== x[0]) continue; const f = far(x, k); if (f <= most && (f < b[0] || (f === b[0] && n > b[1]))) { best = k; b = [f, n]; } } if (!best) return x; changed = true; return best; });
    return changed ? l.join(' ') : '';
  }
  // "a plane" is an airplane, but "plane flow" and "the plane of symmetry" are not
  const airplane = q => q.replace(/\b(an?|the|my|your|do|does|can|how|why|are|is|big|small|large|heavy|paper)(\s+)(planes?)\b(?!\s+(?:flows?|waves?|walls?|jets?|shocks?|sheets?|surfaces?|stress|strain|mixing|couette|poiseuille|channel|of|through|at|normal|parallel))/gi, (m, a, s, p) => `${/^an?$/i.test(a) ? 'an' : a}${s}air${p.toLowerCase()}`).replace(/\bplanes?(?=\s+(?:fl(?:y|ies|ying)|stalls?|lands?|landing|takes?|taking|wings?|crash|turns?|climbs?)\b)/gi, m => 'air' + m.toLowerCase());
  const other = s => s.trim().split(' ').map(x => clean(ALSO[x] || ALSO[stem(x)] || x).trim()).join(' ');
  /* texts is null until the text of the pages is loaded. → { hits: [entry …], near: the last ones have only some of the words, all: how many have all of them, mean: the spelling that was used } */
  function find(question, list, texts) {
    question = airplane(question); let ask = clean(question.replace(/\bk[\s-]*omega\b/gi, 'k-ω').replace(/\by\s*plus\b/gi, 'y+').replace(/\brans\b/gi, 'rans')); if (!ask.trim()) return { hits: [], near: false, mean: '', all: 0 };
    const inText = (o, x) => !!texts && !!texts[o.text] && texts[o.text].includes(start(x)), strict = a => { const w = words(a); return list.filter(o => w.every(x => o.all.includes(start(x)) || inText(o, x))).map(o => [score(o, a, w, inText), o]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
    // a term and the page that explains it are one result, at the better place of the two: the term, since it has the sentence
    const once = l => { const term = new Map(); l.forEach(o => { if (o.r[2] === 'Definition' && !term.has(o.r[1])) term.set(o.r[1], o); }); return [...new Set(l.map(o => (o.r[2] === 'Page' && term.get(o.r[1])) || o))]; };
    let hits = strict(ask), mean = ''; if (!hits.length) { const b = ` ${other(ask)} `; if (b !== ask) { ask = b; hits = strict(ask); } }
    if (!hits.length && texts) { const s = spelled(kept(ask), list, texts); if (s) { mean = s; ask = ` ${s} `; hits = strict(ask); } }
    hits = once(hits); const all = hits.length; if (!texts || all > 3 || (all && words(ask).length < 4)) return { hits, near: false, mean, all };
    const w = [...new Set(words(ask).map(root))].filter(x => x.length > 1 || /[α-ω]/.test(x)), pages = list.filter(o => o.r[2] !== 'Notebook' && o.r[2] !== 'Topic');
    const N = Object.keys(texts).length, weight = w.map(x => { const n = Object.keys(texts).reduce((n, k) => n + (texts[k].includes(start(x)) ? 1 : 0), 0); return n ? Math.log(1 + N / n) : 0; }), sum = weight.reduce((a, b) => a + b, 0);
    const pts = o => { let s = 0, had = 0; const t = texts[o.text] || '', long = Math.sqrt(300 / Math.max(300, t.length / 6)); w.forEach((x, i) => { const n = t ? t.split(start(x)).length - 1 : 0, title = o.title.includes(start(x)), name = o.all.includes(start(x)); if (n || title || name) had += weight[i]; s += weight[i] * ((title ? 1 : name ? 0.5 : 0) + (n ? 1 + 0.6 * long * Math.log(n) : 0)); }); for (let i = 1; i < w.length; i++) if (t.includes(`${start(w[i - 1])}`) && new RegExp(` ${w[i - 1].replace(/\+/g, '\\+')}[a-z]* ${w[i].replace(/\+/g, '\\+')}`).test(t + o.all)) s += 0.5 * (weight[i] + weight[i - 1]); return [s * had / sum + 0.1 * KIND[o.r[2]], had / sum]; };
    const more = !sum ? [] : pages.filter(o => !hits.includes(o)).map(o => [...pts(o), o]).filter(x => x[1] > 0.34).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[2]); return { hits: once(hits.concat(more)), near: more.length > 0, mean, all };
  }
  return { prepare, find, clean, words };
})();

/* Finding the way, on every page: the list of all topics under the bar, the search, and on the home page the place in the menu. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, root = document.querySelector('meta[name=root]').content, bMenu = $('bMenu'), map = $('sitemap'), find = $('find'), q = $('q'), hits = $('hits');
  if (body.dataset.part) { const a = map.querySelector(`[data-part="${body.dataset.part}"]`); if (a) a.setAttribute('aria-current', 'true'); }

  /* ---------- the list of topics ---------- */
  const menu = (on, back) => { map.hidden = !on; bMenu.setAttribute('aria-expanded', on); if (on) { const a = map.querySelector('[data-part][aria-current]'); if (a) a.scrollIntoView({ block: 'nearest' }); } else if (back) bMenu.focus(); };
  bMenu.onclick = () => menu(map.hidden); map.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('pointerdown', e => { if (!map.hidden && !map.contains(e.target) && !bMenu.contains(e.target)) menu(false); });
  map.addEventListener('focusout', e => { if (e.relatedTarget && !map.contains(e.relatedTarget) && e.relatedTarget !== bMenu) menu(false); });

  /* ---------- who made the site: the box behind the logo of the university ---------- */
  const who = $('who'), bWho = $('bWho'), box = (on, back) => { who.hidden = !on; bWho.setAttribute('aria-expanded', on); if (on) who.querySelector('a').focus({ preventScroll: true }); else if (back) bWho.focus({ preventScroll: true }); };
  bWho.onclick = () => box(who.hidden); document.addEventListener('pointerdown', e => { if (!who.hidden && !who.contains(e.target) && !bWho.contains(e.target)) box(false); });
  who.addEventListener('focusout', e => { if (e.relatedTarget && !who.contains(e.relatedTarget) && e.relatedTarget !== bWho) box(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden) box(false, true); });

  const noKeys = () => { try { return JSON.parse(localStorage.getItem('oa-look') || '{}').keys === false; } catch (e) { return false; } };      // the switch in Appearance
  /* ---------- search: the titles and terms are loaded when it is opened for the first time, then the text of all pages. find.js ranks them ---------- */
  let list = null, texts = null, lost = false; const script = (src, done, fail) => { const s = document.createElement('script'); s.src = root + src; s.onload = done; s.onerror = () => { s.remove(); fail(); }; document.head.append(s); };
  function load() {
    if (list) return; list = []; lost = false; look();
    script(body.dataset.search, () => { list = Find.prepare(window.OASEARCH); look(); full(); }, () => { list = null; lost = true; look(); });
  }
  const full = () => { lost = false; script(body.dataset.words, () => { texts = {}; for (const k in window.OATEXT) texts[k] = Find.clean(window.OATEXT[k]); look(); }, () => { lost = true; look(); }); };
  // what could not be loaded is said, with a button to try it again
  const retry = t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Try again'; b.onclick = () => { if (list) { full(); look(); } else load(); q.focus(); }; $('found').append(t, ' ', b); };
  // a piece of the text around the first of the words
  function piece(u, w, title) { const all = window.OATEXT[u], t = all.startsWith(title + ' ') ? all.slice(title.length + 1) : all, at = w.map(x => { const m = new RegExp('(^|[^a-z0-9])' + x.replace(/[+]/g, '\\+'), 'i').exec(t); return m ? m.index : -1; }).filter(i => i >= 0), i = Math.min(...at); if (!at.length) return ''; const a = i < 50 ? 0 : t.indexOf(' ', i - 50) + 1; return (a ? '… ' : '') + t.slice(a, a + 130).replace(/\s+\S*$/, '') + ' …'; }
  function look() {
    hits.replaceChildren(); $('found').textContent = ''; if (lost && !list) { retry('The search could not be loaded.'); return; } const w = Find.words(Find.clean(q.value)); if (!w.length || !list || !list.length) return;
    const { hits: l, near, mean, all } = Find.find(q.value, list, texts), used = mean ? Find.words(Find.clean(mean)) : w, n = near ? all : l.length;
    $('found').textContent = (mean ? `Shown for “${mean}”. ` : '') + (near ? `${n ? (n === 1 ? 'One page has all these words' : `${n} pages have all these words`) : 'No page has all of these words'}. ${n ? 'After it, the' : 'The'} closest pages:` : n > 30 ? `The first 30 of ${n} results` : n === 1 ? '1 result' : n ? `${n} results` : texts ? 'Nothing found. Try another word.' : lost ? 'No title has these words.' : 'Searching …'); if (lost) retry(' Only titles and terms were searched: the text of the pages could not be loaded.');
    for (const { r: [t, u, kind, where, cls, says], text } of l.slice(0, 30)) { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), more = kind === 'Definition' ? says : texts && window.OATEXT[text] ? piece(text, used, t) : ''; a.href = /^https?:/.test(u) ? u : root + u; a.className = cls; b.textContent = t; s.textContent = where ? `${kind} · ${where}` : kind; a.append(b, s); if (more) { const p = document.createElement('small'); p.textContent = more; a.append(p); } a.onclick = () => find.close(); li.append(a); hits.append(li); }
  }
  const search = () => { menu(false); load(); find.showModal(); q.focus(); q.select(); }; $('bSearch').onclick = search; q.oninput = look;
  find.addEventListener('click', e => { if (e.target === find) find.close(); });
  find.addEventListener('keydown', e => { const l = [...hits.querySelectorAll('a')], i = l.indexOf(document.activeElement), to = e.key === 'ArrowDown' ? l[i + 1] : e.key === 'ArrowUp' ? l[i - 1] || q : null; if (to) { e.preventDefault(); to.focus(); } else if (e.key === 'Enter' && e.target === q) { e.preventDefault(); if (l[0]) l[0].click(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !map.hidden) menu(false, true); if (e.key === '/' && !noKeys() && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,select,textarea,[contenteditable],dialog')) { e.preventDefault(); search(); } });

  /* ---------- on the home page: which part of it is on the screen ---------- */
  const parts = document.querySelector('.front') ? ['learn', 'playgrounds', 'paths', 'tools', 'reference'].map($) : [];
  if (parts.length) { let wait = 0; const spy = () => { wait = 0; const end = innerHeight + scrollY > document.documentElement.scrollHeight - 4, s = end ? parts[parts.length - 1] : parts.filter(e => e.getBoundingClientRect().top < innerHeight * 0.4).pop(), id = s && s.id; bMenu.classList.toggle('on', id === 'learn'); document.querySelectorAll('.menu a').forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(spy); }, { passive: true }); spy(); }
})();

/* The offline copy, new versions and questions, on every page. */
(() => {
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage({ page: location.pathname })).catch(() => {});
  // a page that stays open asks from time to time whether the site has a newer one, and offers to reload; it never reloads by itself
  const home = new URL(document.querySelector('meta[name=root]').content, location.href), mine = document.querySelector('meta[name=build]'), name = location.pathname.slice(home.pathname.length) || 'index.html';
  if (mine && mine.content && /^https?:/.test(location.protocol)) {
    let last = 0, later = '', note = null; const MIN = 60000;
    const offer = v => {
      if (note) note.remove(); note = document.createElement('div'); note.className = 'toast fresh'; note.setAttribute('role', 'status'); document.body.append(note);
      const button = (t, f) => { const q = document.createElement('button'); q.type = 'button'; q.className = 'btn'; q.textContent = t; q.onclick = f; return q; };
      note.append(`A new version of this page is available.${document.body.classList.contains('reader') ? ' Your marks stay.' : ''}`, button('Reload', () => location.reload()), button('Later', () => { later = v; note.remove(); note = null; }));
    };
    const ask = async () => {
      if (document.hidden || document.fullscreenElement || note || Date.now() - last < 10 * MIN) return; last = Date.now();
      try { const r = await fetch(`${home.href}pages.json?t=${last}`, { cache: 'no-store' }), v = r.ok && (await r.json())[name]; if (v && v !== mine.content && v !== later && !document.fullscreenElement) offer(v); } catch (e) { /* no connection: ask again later */ }
    };
    setTimeout(ask, 4000); setInterval(ask, 15 * MIN); document.addEventListener('visibilitychange', ask); addEventListener('pageshow', e => { if (e.persisted) ask(); });
  }
  // questions and errors: the panel is loaded when it is opened, or when a reader comes back from signing in on GitHub
  const panel = document.body.dataset.panel, talk = by => { if (window.Ask) window.Ask.open(by); else { const s = document.createElement('script'); s.src = panel; s.onload = () => window.Ask.open(by); s.onerror = () => { if (by) location.href = by.href; }; document.body.append(s); } };
  if (panel) { document.addEventListener('click', e => { const a = e.target.closest('a[data-ask]'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); talk(a); } }); if (new URLSearchParams(location.search).has('giscus')) (window.Reader ? window.Reader.ready : Promise.resolve()).then(() => talk()); }
  // the page about the site: keep all of it on this device, or only what was opened
  const w = document.getElementById('bWhole'), says = document.getElementById('wholeSays');
  if (w && 'serviceWorker' in navigator) {
    let whole = false; const send = m => navigator.serviceWorker.ready.then(r => r.active.postMessage({ offline: m }));
    navigator.serviceWorker.addEventListener('message', e => { const m = e.data && e.data.offline; if (!m) return; if (m.failed) { w.disabled = false; says.textContent = 'The download stopped. Check the connection and the free space, and try again: what has arrived is kept.'; return; } if (m.of) { w.disabled = true; says.textContent = `${Math.round(100 * m.done / m.of)}%`; return; }
      whole = m.whole; w.hidden = false; w.disabled = false; w.textContent = whole ? 'Keep only what I open' : `Keep the whole site on this device (${m.size} MB)`; says.textContent = whole ? 'All pages are on this device. The PDFs of a section are added when you open it.' : ''; });
    w.onclick = () => { w.disabled = true; says.textContent = whole ? 'Removing …' : 'Starting …'; send(whole ? 'less' : 'whole'); }; send('ask');
  }
})();
