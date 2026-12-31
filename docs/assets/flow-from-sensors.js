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

/* The flow behind a circular cylinder at Re = 100, computed by us (github.com/kursatkara/slide-writer, tools/wake.c): two-dimensional lattice Boltzmann (D2Q9, two
   relaxation times, interpolated bounce-back), 32 cells over the diameter D, a domain of 42 D x 40 D, uniform flow U at M = 0.14
   around it and layers at its edges that absorb sound. St = 0.168, mean drag coefficient 1.37, amplitude of the lift coefficient
   0.34; with 20 cells over D the first harmonic changes by 3%, at half the Mach number by 1%.
   Kept: u/U and v/U on 81 x 33 points D/8 apart, x = -1..9, y = -2..2, once the vortex street repeats itself, as the mean and
   six harmonics of the shedding frequency f = St U/D. Leaving out the others changes the fluctuation by 0.2%.
   The street is the same after half a period with y turned around, so only y <= 0 is stored: for each of the 13 fields
   (mean, cos 1, sin 1, ... cos 6, sin 6) 17 x 81 pairs of 16-bit numbers times its scale. */
/* WAKE.H = the harmonics cos 1, sin 1, ... cos 6, sin 6 with u and v in turn at every point, WAKE.mean the same for the mean flow,
   WAKE.at(t) = the fluctuation at the time t in D/U, WAKE.rms = its root mean square over time, points and both components. */
const WAKE = (() => {
  const Z = { nx: 81, ny: 33, x0: -1, y0: -2, h: 0.125, K: 6, St: 0.16751, CD: 1.366, CL: 0.338, scale: [3.885e-05, 1.96466e-05, 2.00455e-05, 3.98753e-06, 4.07934e-06, 3.23333e-06, 3.21331e-06, 9.81388e-07, 9.5172e-07, 5.09701e-07, 4.79646e-07, 2.19585e-07, 1.96198e-07], data: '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' };
  const raw = atob(Z.data), n = Z.nx * Z.ny, half = (Z.ny + 1) / 2, { cos, sin, PI, floor, ceil, sqrt } = Math;
  const all = Z.scale.map((k, q) => {
    const o = new Float64Array(2 * n), s = ceil(q / 2) % 2 ? -1 : 1;       // u of an even harmonic is the same above and below, v has the other sign; for an odd one it is the reverse
    for (let j = 0; j < half; j++) for (let i = 0; i < Z.nx; i++) for (let c = 0; c < 2; c++) { const b = 2 * (2 * ((q * half + j) * Z.nx + i) + c), z = raw.charCodeAt(b) | raw.charCodeAt(b + 1) << 8, x = (z > 32767 ? z - 65536 : z) * k; o[2 * (j * Z.nx + i) + c] = x; o[2 * ((Z.ny - 1 - j) * Z.nx + i) + c] = c ? -s * x : s * x; if (j === half - 1 && (c ? s > 0 : s < 0)) o[2 * (j * Z.nx + i) + c] = 0; }
    return o;
  }), H = all.slice(1); delete Z.data;
  const at = t => { const o = new Float64Array(2 * n); H.forEach((h, q) => { const w = (q % 2 ? sin : cos)(2 * PI * (floor(q / 2) + 1) * Z.St * t); for (let i = 0; i < o.length; i++) o[i] += w * h[i]; }); return o; };
  return { ...Z, n, mean: all[0], H, at, rms: sqrt(H.reduce((s, h) => s + h.reduce((a, x) => a + x * x, 0), 0) / 2 / (2 * n)), part: (x, c) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = x[2 * i + c]; return o; } };      // part: 0 = u, 1 = v
})();

/* The wake of wake.js from a few sensors. A sensor gives v' at one point of the grid. The basis is the proper orthogonal decomposition of
   one period, which has 12 modes: the mean and six harmonics were kept. Used by the section on sensors and its playground.
     SENS.modes, SENS.var      the modes (unit length) and the variance of the coefficient of each
     SENS.at(t)                the 12 coefficients at the time t in D/U
     SENS.rows(P, r)           the matrix from r coefficients to the sensors at P = [[i, j], ...]
     SENS.gain(P, r, s, prior) the matrix K from the values of the sensors to the coefficients: least squares, or with prior = true
                               weighted with the variances and the noise s (in U)
     SENS.error(P, r, s, K)    the error of the rebuilt field over a period, over all noise, as a fraction of the rms fluctuation. No random
                               numbers: the mean square of a linear estimate is known exactly
     SENS.step(dt)             the matrix that takes the 12 coefficients a time dt further
     SENS.pivots(p, r)         p places (at most 12) by a QR factorization with column pivoting of the first r modes, or of p modes if p is
                               larger: after as many places as modes nothing is left to decide by */
const SENS = (() => {
  const Z = WAKE, { sqrt, PI, cos, sin, floor, hypot } = Math, R = 12, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // POD of a whole period: X = H c(t) with c = cos, sin of the harmonics, whose mean squares are 1/2 and which are not correlated
  const G = range(R, i => range(R, j => NU.dot(Z.H[i], Z.H[j]) / 2)), E = NU.symmetric(G), lam = E.l;
  const modes = range(R, k => { const x = NU.mix(Z.H, range(R, i => E.V[i][k])), l = sqrt(NU.dot(x, x)); return x.map(v => v / l); }), va = range(R, k => lam[k]);
  const B = range(R, k => range(R, i => NU.dot(modes[k], Z.H[i]))), at = t => { const c = range(R, q => (q % 2 ? sin : cos)(2 * PI * (floor(q / 2) + 1) * Z.St * t)); return NU.mv(B, c); };
  const place = ([i, j]) => 2 * (j * Z.nx + i) + 1, all = va.reduce((a, b) => a + b, 0), rows = (P, r, from = 0) => P.map(q => range(r - from, k => modes[from + k][place(q)]));
  function gain(P, r, s = 0, prior = false) {
    const M = rows(P, r); if (prior) { const L = NU.t(M).map((q, k) => q.map(v => v * va[k])), C = NU.chol(NU.mul(M, L).map((q, i) => q.map((v, j) => v + (i === j ? s * s + 1e-9 * va[0] / Z.n : 0)))); return L.map(l => Array.from(NU.cholSolve(C, l))); }
    const { U, s: sv, V } = NU.svd(M), keep = sv.filter(x => x > 1e-9 * sv[0]).length; return range(r, k => range(P.length, i => { let z = 0; for (let q = 0; q < keep; q++) z += V[q][k] * U[q][i] / sv[q]; return z; }));      // the smallest solution if the sensors do not fix all coefficients
  }
  function parts(P, r, s, K) {          // mean squares: modes left out, coefficients that the sensors do not see or see wrongly, noise
    const A = NU.mul(K, rows(P, R)); let left = 0, wrong = 0, noise = 0; for (let k = r; k < R; k++) left += va[k]; A.forEach((q, i) => q.forEach((v, k) => { wrong += (v - (i === k ? 1 : 0)) ** 2 * va[k]; })); K.forEach(q => q.forEach(v => { noise += v * v * s * s; })); return { left: left / all, wrong: wrong / all, noise: noise / all };
  }
  const error = (P, r, s, K = gain(P, r, s)) => { const e = parts(P, r, s, K); return sqrt(e.left + e.wrong + e.noise); };
  function step(dt) {                 // c turns by the angle k w dt, a = B c, and B B' / 2 is the diagonal matrix of the variances
    const c = range(R, () => range(R, () => 0)); for (let k = 0; k < 6; k++) { const w = 2 * PI * (k + 1) * Z.St * dt; c[2 * k][2 * k] = c[2 * k + 1][2 * k + 1] = cos(w); c[2 * k][2 * k + 1] = -sin(w); c[2 * k + 1][2 * k] = sin(w); }
    return NU.mul(NU.mul(B, c), range(R, i => range(R, k => B[k][i] / 2 / va[k])));
  }
  const solid = ([i, j]) => hypot(Z.x0 + i * Z.h, Z.y0 + j * Z.h) < 0.55, free = range(Z.n, q => [q % Z.nx, floor(q / Z.nx)]).filter(q => !solid(q)), pivots = (p, r) => NU.pivots(rows(free, Math.min(R, Math.max(p, r))), Math.min(p, R)).map(i => free[i]);
  /* Kalman filter: the coefficients of r modes from the values y[n] at the times n dt of the sensors P with the noise s. The model may be
     wrong by q times the standard deviation of each coefficient in every step. trust[n] = the root of the expected mean square error. */
  function filter(P, r, s, dt, y, q = 0.01) {
    const A = step(dt).slice(0, r).map(a => a.slice(0, r)), At = NU.t(A), M = rows(P, r), Mt = NU.t(M), eye = range(r, i => range(r, j => +(i === j))), out = [], trust = []; let a = new Array(r).fill(0), C = eye.map((e, i) => e.map(v => v * va[i]));
    y.forEach((z, n) => {
      if (n) { a = NU.mv(A, a); C = NU.mul(NU.mul(A, C), At).map((c, i) => c.map((v, j) => v + (i === j ? q * q * va[i] : 0))); }
      const CM = NU.mul(C, Mt), L = NU.chol(NU.mul(M, CM).map((c, i) => c.map((v, j) => v + (i === j ? s * s : 0)))), K = CM.map(c => Array.from(NU.cholSolve(L, c))), e = NU.mv(M, a).map((v, i) => z[i] - v);
      a = a.map((v, k) => v + K[k].reduce((b, w, i) => b + w * e[i], 0)); C = NU.mul(eye.map((c, i) => c.map((v, j) => v - K[i].reduce((b, w, m) => b + w * M[m][j], 0))), C); out.push(a); trust.push(sqrt(C.reduce((b, c, i) => b + c[i], 0) / all));
    }); return { a: out, trust };
  }
  const miss = (a, t) => { const x = at(t); return sqrt(x.reduce((s, v, k) => s + (v - (a[k] || 0)) ** 2, 0) / all); };      // error of one estimate at one time
  return { modes, filter, miss, var: va, all, at, rows, gain, parts, error, step, pivots, place, free, solid, R };
})();

/* Pressure distributions of one airfoil at many angles of attack as a matrix: a row for each panel, a column for each angle. From the
   panel method of airfoil.js. Used by the section on the SVD and its playground.
     PRES.matrix({ m, p, t, a0, a1, step, noise, N })   { X, x, up, A }: X = rows, x = x/c of each row, up = upper side, A = the angles in degrees
     PRES.center(X)       { M, mean }: the matrix without the mean of each row
     PRES.threshold(m, n, s)     Gavish and Donoho's threshold for noise with the standard deviation s, m >= n */
const PRES = (() => {
  const D = Math.PI / 180, { sqrt, max, min } = Math, solved = {};
  function matrix({ m = 0.02, p = 0.4, t = 0.12, a0 = -4, a1 = 12, step = 1, noise = 0, N = 100 }) {
    const key = [m, p, t, N].join(), B = solved[key] || (solved[key] = AF.panels(AF.naca(m, p, t).outline(N))), A = []; for (let a = a0; a <= a1 + 1e-9; a += step) A.push(a);
    const one = B.at(0).mid;
    const cols = A.map(a => B.at(a * D).mid.map(q => q.cp)), g = NU.normal(7), X = one.map((_, i) => cols.map(c => c[i])); if (noise) X.forEach(r => r.forEach((v, j) => { r[j] = v + noise * g(); }));
    return { X, x: one.map(q => q.x), up: one.map(q => q.up), A, y: one.map(q => q.y) };
  }
  const center = X => { const mean = X.map(r => r.reduce((s, v) => s + v, 0) / r.length); return { M: X.map((r, i) => r.map(v => v - mean[i])), mean }; };
  const omega = b => sqrt(2 * (b + 1) + 8 * b / (b + 1 + sqrt(b * b + 14 * b + 1))), threshold = (m, n, s) => omega(min(m, n) / max(m, n)) * sqrt(max(m, n)) * s;
  return { matrix, center, omega, threshold };
})();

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

/* Figures of the section on flow fields from a few sensors. Uses fig.js (FIG), numerics.js (NU), wake.js (WAKE), sensors.js (SENS), airfoil.js
   (AF) and pressures.js (PRES). */
(() => {
  const { f, range, line, text, dot, ring, frame, rows, add, fieldKey } = FIG, { sqrt, max, min, abs, PI, sin, log10, round, floor } = Math, Z = WAKE, S = SENS, span = n => range(0, n - 1, 1), pc = e => (e > 9.99 ? '> 999%' : f(100 * e, 0) + '%');
  const field = (x0, y0, k, g, lim, peak) => fieldKey([x0 + 10 * k, y0], NU.tones(), peak ? lim / peak : lim, '') + NU.field(g, Z.nx, Z.ny, (i, j) => [x0 + i * Z.h * k, y0 + 4 * k - j * Z.h * k], lim) + `<circle cx="${x0 + k}" cy="${y0 + 2 * k}" r="${k / 2}" style="fill:var(--paper);stroke:var(--ink)" stroke-width="1.4"/><rect x="${x0}" y="${y0}" width="${10 * k}" height="${4 * k}" style="fill:none;stroke:var(--muted)" stroke-width="1"/>`;
  const put = (x0, y0, k) => ([i, j]) => [x0 + i * Z.h * k, y0 + 4 * k - j * Z.h * k], v = x => Z.part(x, 1), seen = {};
  const best = (p, r) => seen[[p, r]] || (seen[[p, r]] = S.pivots(p, r)), chance = seed => { const g = NU.random(seed); return p => { const P = []; while (P.length < p) { const q = S.free[floor(g() * S.free.length)]; if (!P.some(o => o[0] === q[0] && o[1] === q[1])) P.push(q); } return P; }; };
  function rebuild(P, r, s, t, seed = 1, prior = false) { const g = NU.normal(seed), x = Z.at(t), y = P.map(q => x[S.place(q)] + s * g()), K = S.gain(P, r, s, prior), a = NU.mv(K, y); return { x, y, K, a, field: NU.mix(S.modes.slice(0, r), a), now: S.miss(a, t), error: S.error(P, r, s, K) }; }

  add('rebuilt', { w: 704, h: 356, label: 'Two pictures of the crosswise velocity behind a cylinder. Above, the flow with eight sensors marked as dots. Below, the field rebuilt from the eight values, which looks the same.', draw() {
    const P = best(8, 6), R = rebuild(P, 6, 0.02, 3), at = put(180, 26, 36); let s = text([14, 60], 'The flow', { cls: 'state' }) + text([14, 82], '8 sensors', {}) + text([14, 104], 'Colors: v′/U', { cls: 'axlab' }) + field(180, 26, 36, v(R.x), 0.6); P.forEach(q => { s += dot(at(q), 'ink', 5) + ring(at(q), 5, 'paper', 1.2); });
    return s + text([14, 236], 'Rebuilt from', { cls: 'state' }) + text([14, 258], '8 numbers', {}) + field(180, 202, 36, v(R.field), 0.6); } });

  add('apart', { w: 704, h: 236, label: 'The amplification of noise for two sensors in a traveling wave against their distance in wavelengths. It is smallest at a quarter and three quarters of a wavelength and grows without limit at zero, one half and one.', draw() {
    const F = frame({ x0: 60, y0: 16, w: 620, h: 170, xmin: 0, xmax: 1, ymin: 0, ymax: 10, xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 2, 4, 6, 8, 10], fx: x => f(x, 2), xlab: 'distance of the sensors / wavelength', ylab: 'amplification', dx: 34 }), g = d => sqrt(2) / abs(sin(2 * PI * d)); let s = F.svg; [[0.001, 0.499], [0.501, 0.999]].forEach(([a, b]) => { s += F.curve(span(400).map(i => { const d = a + (b - a) * i / 399; return [d, g(d)]; }), 'accent', 2.6); });
    return s + dot([F.X(0.25), F.Y(sqrt(2))], 'accent', 5) + text([F.X(0.25), F.Y(2.4)], 'a quarter wavelength', { at: 'middle' }) + text([F.X(0.5), F.Y(9)], 'both see the same', { at: 'middle', halo: true }); } });

  /* ---------- placement ---------- */
  let dice = null; const tests = () => dice || (dice = (() => { const c = chance(3), e = span(300).map(() => S.error(c(4), 4, 0.05)).sort((a, b) => a - b); return { e, median: e[150], bad: e.filter(x => x > 1).length / 300, better: e.filter(x => x < S.error(best(4, 4), 4, 0.05)).length, best: S.error(best(4, 4), 4, 0.05) }; })());
  add('places', { w: 704, h: 330, label: 'Left: the four places found by the factorization, all within 0.7 diameters of the center line and 2.8 to 4 diameters behind the center of the cylinder. Right: the error of the rebuilt field for 300 random choices of four places on a logarithmic axis. Most are above 100 percent; the four chosen places give about 20 percent.', draw() {
    const P = best(4, 4), at = put(14, 34, 32), D = tests(); let s = text([14, 20], 'Four places from the factorization', { cls: 'state' }) + field(14, 34, 32, v(S.modes[0]), 0.045, max(...v(S.modes[0]).map(abs))); P.forEach((q, i) => { s += dot(at(q), 'ink', 6) + text([at(q)[0] + (i % 2 ? 9 : -9), at(q)[1] + (q[1] > 16 ? -6 : 16)], i + 1, { cls: 'state', at: i % 2 ? 'start' : 'end', halo: true }); });
    s += text([14, 190], 'Colors: v′ of the first mode over its peak', {}); s += rows(14, 226, 320, [['Error, chosen places', pc(D.best), 'accent'], ['Error, random places (median)', pc(D.median), 'exp'], ['Random choices worse than 100%', pc(D.bad)]], 30);
    const F = frame({ x0: 420, y0: 34, w: 264, h: 236, xmin: -1, xmax: 2, ymin: 0, ymax: 60, xt: [-1, 0, 1, 2], yt: [0, 20, 40, 60], fx: x => ['10%', '100%', '1000%', '10⁴%'][x + 1], xlab: 'error of the field', ylab: 'random choices', dx: 34 }), h = span(15).map(() => 0); D.e.forEach(e => { const i = floor((log10(e) + 1) / 0.2); if (i >= 0 && i < 15) h[i]++; }); s += F.svg; h.forEach((c, i) => { if (c) s += `<rect x="${F.X(-1 + 0.2 * i) + 1}" y="${F.Y(c)}" width="${F.X(0.2) - F.X(0) - 2}" height="${F.Y(0) - F.Y(c)}" style="fill:var(--exp)"/>`; });
    return s + line([F.X(log10(D.best)), F.Y(0)], [F.X(log10(D.best)), F.Y(60)], 'accent', 2.4, '6 4') + text([F.X(log10(D.best)) + 6, F.Y(54)], 'chosen', { c: 'accent' }); } });

  /* ---------- airfoil ---------- */
  let foil = null; const tap = () => foil || (foil = (() => {
    const W = PRES.matrix({ m: 0.02, t: 0.12 }), D = NU.svd(W.X), M = W.X.map((_, i) => [0, 1, 2].map(k => D.U[k][i])), near = x => W.x.reduce((b, z, i) => (W.up[i] && (b < 0 || abs(z - x) < abs(W.x[b] - x)) ? i : b), -1);
    const make = I => { const A = I.map(i => M[i]), q = NU.svd(A), inv = span(3).map(k => span(3).map(i => span(3).reduce((s, j) => s + q.V[j][k] * q.U[j][i] / q.s[j], 0))), amp = sqrt(q.s.reduce((s, x) => s + 1 / x / x, 0) / 100); return { I, inv, amp, curve: y => { const c = NU.mv(inv, y); return M.map(r => NU.dot(r, c)); } }; };
    return { W, good: make(NU.pivots(M, 3)), bad: make([0.3, 0.4, 0.5].map(near)) }; })());
  add('taps', { w: 704, h: 300, label: 'Pressure coefficient along an airfoil at 6 degrees rebuilt from three pressure taps with small random errors. Left, taps chosen by the factorization: the curve agrees with the exact one. Right, three neighboring taps on the upper side: the rebuilt curve is far off.', draw() {
    const T = tap(), { W } = T, j = 10, g = NU.normal(4), e = [g(), g(), g()].map(x => 0.02 * x); let s = '';
    [['Chosen taps', T.good, 54], ['Three neighbors on the upper side', T.bad, 410]].forEach(([name, q, x0]) => { const F = frame({ x0, y0: 32, w: 280, h: 206, xmin: 0, xmax: 1, ymin: -1.5, ymax: 3, xt: [0, 0.5, 1], yt: [-1, 0, 1, 2, 3], fy: y => f(y, 0), fx: x => f(x, 1), xlab: 'x/c', ylab: x0 < 100 ? '−Cp' : '', dx: 32 }), c = q.curve(q.I.map((i, k) => W.X[i][j] + e[k])); s += text([x0, 20], name, { cls: 'state' }) + F.svg;
      [true, false].forEach(u => { const L = span(100).filter(i => W.up[i] === u); s += F.curve(L.map(i => [W.x[i], -W.X[i][j]]), 'mach', 5) + F.curve(L.map(i => [W.x[i], -c[i]]), 'accent', 2.2); }); q.I.forEach((i, k) => { s += dot([F.X(W.x[i]), F.Y(-(W.X[i][j] + e[k]))], 'ink', 5); }); });
    return s; } });

  add('live', { w: 704, h: 400, label: 'The wake with its sensors, the field rebuilt from them, and the error, for a chosen number of sensors, number of modes, noise and placement.',
    specs: [{ k: 'p', label: 'Sensors p', unit: '', min: 1, max: 12, step: 1, v: 4, dec: 0 }, { k: 'r', label: 'Modes r', unit: '', min: 1, max: 12, step: 1, v: 4, dec: 0 }, { k: 's', label: 'Noise, % of U', unit: '%', min: 0, max: 20, step: 1, v: 2, dec: 0 }, { k: 'q', label: 'Placement', unit: '', min: 0, max: 20, step: 1, v: 0, dec: 0, show: v => (v ? String(v) : 'chosen') }, { k: 't', label: 'Time tU/D', unit: '', min: 0, max: 12, step: 0.25, v: 3, dec: 2 }],
    draw(V) {
      const P = V.q ? chance(40 + V.q)(V.p) : best(V.p, V.r), R = rebuild(P, V.r, V.s / 100, V.t, 1), at = put(14, 30, 33), sv = NU.svd(S.rows(P, V.r)).s; let s = text([14, 20], 'The flow and the sensors', { cls: 'state' }) + field(14, 30, 33, v(R.x), 0.6); P.forEach(q => { s += dot(at(q), 'ink', 4.6) + ring(at(q), 4.6, 'paper', 1.2); }); s += text([362, 20], `Rebuilt with ${V.r} mode${V.r > 1 ? 's' : ''}`, { cls: 'state' }) + field(362, 30, 33, v(R.field), 0.6);
      const e = S.parts(P, V.r, V.s / 100, R.K), F = frame({ x0: 60, y0: 206, w: 280, h: 140, xmin: 0.4, xmax: 12.6, ymin: -2, ymax: 1, xt: [1, 4, 8, 12], yt: [-2, -1, 0, 1], fy: y => ['1%', '10%', '100%', '1000%'][y + 2], xlab: 'number of modes', ylab: 'error', dx: 44 }); s += F.svg; span(12).forEach(k => { const z = S.error(P, k + 1, V.s / 100); if (z < 10 && z > 0.01) s += dot([F.X(k + 1), F.Y(log10(z))], k + 1 === V.r ? 'accent' : 'mach', k + 1 === V.r ? 6 : 3.6); });
      return s + rows(392, 222, 300, [['Error, average over a period', pc(R.error), 'accent'], ['from modes left out', pc(sqrt(e.left))], ['from what the sensors confuse', pc(sqrt(e.wrong))], ['from noise', pc(sqrt(e.noise))], ['Smallest singular value of M', V.p < V.r ? 'fewer sensors than modes' : f(sv[sv.length - 1], 4)]], 29); } });

  /* ---------- prior and filter ---------- */
  const eight = () => { const P = [24, 32, 40, 48, 56, 64, 72, 78].map(i => [i, 16 + (i % 16 ? 3 : -3)]); return span(12).map(k => ({ r: k + 1, ls: S.error(P, k + 1, 0.05), pr: S.error(P, k + 1, 0.05, S.gain(P, k + 1, 0.05, true)), P })); };
  add('prior', { w: 704, h: 270, label: 'The error of the field from eight sensors against the number of modes. With least squares it falls, has a minimum, and then grows beyond all bounds. With the variances of the modes as added information it falls and stays low.', draw() {
    const E = eight(), F = frame({ x0: 64, y0: 18, w: 616, h: 200, xmin: 0.5, xmax: 12.5, ymin: 0, ymax: 0.8, xt: range(1, 12, 1), yt: [0, 0.2, 0.4, 0.6, 0.8], fy: y => f(100 * y, 0) + '%', xlab: 'number of modes', ylab: 'error of the field', dx: 46 }); let s = F.svg + F.curve(E.map(q => [q.r, q.ls]), 'exp', 2.2) + F.curve(E.map(q => [q.r, q.pr]), 'accent', 2.6); E.forEach(q => { if (q.ls < 0.8) s += dot([F.X(q.r), F.Y(q.ls)], 'exp', 4.6); s += dot([F.X(q.r), F.Y(q.pr)], 'accent', 4.6); });
    return s + text([F.X(6.2), F.Y(0.62)], 'least squares', { c: 'exp', at: 'end' }) + text([F.X(10), F.Y(0.07)], 'weighted with the variances', { c: 'accent', at: 'middle' }); } });
  let one = null; const watch = () => one || (one = (() => { const P = [[32, 20]], s = 0.1, dt = 0.25, g = NU.normal(5), T = span(121).map(n => n * dt), y = T.map(t => P.map(q => Z.at(t)[S.place(q)] + s * g())), A = S.filter(P, 12, s, dt, y), K = S.gain(P, 12, s, true), e = T.map((t, n) => S.miss(A.a[n], t)), i = T.map((t, n) => S.miss(NU.mv(K, y[n]), t)), rms = (l, a, b) => sqrt(l.slice(a, b).reduce((q, x) => q + x * x, 0) / (b - a)); return { P, T, y, A, e, i, inst: S.error(P, 12, s, K), late: rms(e, 40, 121), trust: A.trust[120] }; })());
  add('filter', { w: 704, h: 330, label: 'One noisy sensor. Above, its readings as dots around the real velocity. Below, the error of the whole field over time: from single readings it stays near 75 percent, with the Kalman filter it falls below 20 percent within one period.', draw() {
    const W = watch(), F = frame({ x0: 64, y0: 26, w: 616, h: 96, xmin: 0, xmax: 30, ymin: -0.9, ymax: 0.9, xt: range(0, 30, 6), yt: [-0.5, 0, 0.5], fy: y => f(y, 1), ylab: 'v′/U', dx: 46 }), Q = frame({ x0: 64, y0: 164, w: 616, h: 124, xmin: 0, xmax: 30, ymin: 0, ymax: 1.2, xt: range(0, 30, 6), yt: [0, 0.5, 1], fy: y => f(100 * y, 0) + '%', xlab: 'tU/D', ylab: 'error', dx: 46 }); let s = text([64, 18], 'The reading of one sensor', { cls: 'state' }) + F.svg + F.curve(range(0, 300, 1).map(i => [i / 10, Z.at(i / 10)[S.place(W.P[0])]]), 'mach', 3); W.y.forEach((y, n) => { if (abs(y[0]) < 0.9) s += dot([F.X(W.T[n]), F.Y(y[0])], 'exp', 2.8); });
    s += text([64, 156], 'Error of the whole field', { cls: 'state' }) + Q.svg + Q.curve(W.i.map((e, n) => [W.T[n], e]), 'exp', 1.6) + Q.curve(W.A.trust.map((e, n) => [W.T[n], e]), 'mach', 1.8, '5 4') + Q.curve(W.e.map((e, n) => [W.T[n], e]), 'accent', 2.6); return s + text([Q.X(29.6), Q.Y(1.04)], 'from one reading at a time', { c: 'exp', at: 'end', halo: true }) + text([Q.X(29.6), Q.Y(0.27)], 'Kalman filter', { c: 'accent', at: 'end', halo: true }) + text([Q.X(16), Q.Y(0.27)], 'what the filter expects', { c: 'mach', at: 'middle', halo: true }); } });

  FIG.few = { best, chance, rebuild, tests, tap, eight, watch };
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
