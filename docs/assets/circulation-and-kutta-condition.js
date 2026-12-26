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

/* ---------- duct flow by Bernoulli and continuity; plane potential flow: elementary flows, half-body, Rankine oval, circular cylinder with circulation ---------- */
/* Signs follow Anderson: a positive circulation is clockwise, and θ is measured counterclockwise from the +x axis (the rear of a body in a
   stream from the left). Every velocity is [u, v]. Needs no other script. */
const PF=(()=>{
  const TAU=2*Math.PI;
  /* one elementary flow at the origin; k = V∞ (uniform), Λ (source), Γ (vortex) or κ (doublet) */
  const elem={
    uniform:(k,x,y)=>({u:k,v:0,phi:k*x,psi:k*y}),
    source:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:a*x/q,v:a*y/q,phi:a*Math.log(q)/2,psi:a*Math.atan2(y,x)};},
    vortex:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:a*y/q,v:-a*x/q,phi:-a*Math.atan2(y,x),psi:a*Math.log(q)/2};},
    doublet:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:-a*(x*x-y*y)/(q*q),v:-2*a*x*y/(q*q),phi:a*x/q,psi:-a*y/q};}};
  /* source Λ at the origin in a stream V along x and, when L > 0, a sink of equal strength at (L, 0). ψ (y >= 0) is zero on the body. */
  function body(V,Lam,L){
    const m=Lam/TAU,oval=L>0;
    const vel=(x,y)=>{const q=x*x+y*y;let u=V+m*x/q,v=m*y/q;if(oval){const X=x-L,p=X*X+y*y;u-=m*X/p;v-=m*y/p;}return [u,v];};
    const psi=(x,y)=>V*y-m*((oval?Math.atan2(y,x-L):Math.PI)-Math.atan2(y,x));
    const nose=oval?(L-Math.sqrt(L*L+4*m*L/V))/2:-m/V, tail=oval?L-nose:Infinity;
    const top=x=>{if(x<=nose||x>=tail)return 0;let a=1e-9,b=Lam/(2*V)+1e-6;for(let i=0;i<60;i++){const c=(a+b)/2;if(psi(x,c)<0)a=c;else b=c;}return (a+b)/2;};
    const line=(x,c)=>{let a=top(x),b=c/V+Lam/(2*V)+1e-6;for(let i=0;i<50;i++){const d=(a+b)/2;if(psi(x,d)<c)a=d;else b=d;}return (a+b)/2;};   // height of the streamline ψ = c > 0
    const cp=(x,y)=>{const [u,v]=vel(x,y);return 1-(u*u+v*v)/(V*V);};
    return {oval,m,vel,psi,nose,tail,top,line,cp,half:oval?top(L/2):Lam/(2*V)};}
  /* circular cylinder of radius R with circulation Γ */
  function cylinder(V,R,Gam){
    const k=Gam/TAU,g=Gam/(4*Math.PI*V*R);
    const vel=(x,y)=>{const q=x*x+y*y,a=R*R/(q*q);return [V*(1-a*(x*x-y*y))+k*y/q,-2*V*a*x*y-k*x/q];};
    const psi=(x,y)=>{const q=x*x+y*y;return V*y*(1-R*R/q)+k*Math.log(Math.sqrt(q)/R);};
    const vt=t=>-2*V*Math.sin(t)-k/R, cp=t=>1-Math.pow(vt(t)/V,2);
    const stag=g<1?[[-R*Math.sqrt(1-g*g),-R*g],[R*Math.sqrt(1-g*g),-R*g]]:[[0,-R*(g+Math.sqrt(g*g-1))]];   // on the surface, or the one in the flow
    return {g,vel,psi,vt,cp,stag,cl:Gam/(R*V)};}
  /* streamline from p by the classical Runge-Kutta method with steps of length h (h < 0: upstream) until stop(q) */
  function trace(vel,p,h,stop,max=4000){
    const dir=(x,y)=>{const [u,v]=vel(x,y),s=Math.hypot(u,v)||1e-12;return [u/s,v/s];};
    const pts=[p];let [x,y]=p;
    for(let i=0;i<max;i++){const a=dir(x,y),b=dir(x+h/2*a[0],y+h/2*a[1]),c=dir(x+h/2*b[0],y+h/2*b[1]),d=dir(x+h*c[0],y+h*c[1]);
      x+=h/6*(a[0]+2*b[0]+2*c[0]+d[0]);y+=h/6*(a[1]+2*b[1]+2*c[1]+d[1]);if(!isFinite(x+y))break;pts.push([x,y]);if(stop([x,y],i))break;}
    return pts;}
  /* circulation Γ = -∮V·ds, counterclockwise around a circle */
  function circulation(vel,xc,yc,s,n=720){let c=0;for(let i=0;i<n;i++){const t=TAU*(i+0.5)/n,[u,v]=vel(xc+s*Math.cos(t),yc+s*Math.sin(t));c-=(-u*Math.sin(t)+v*Math.cos(t))*s*TAU/n;}return c;}
  /* one-dimensional incompressible flow in a duct: pressure drop dp = p1 - p2 (N/m²), area ratio c = A1/A2 > 1, density rho.
     Station 1 is the wide section, station 2 the narrow one. */
  function duct(dp,c,rho){const V2=Math.sqrt(2*dp/(rho*(1-1/(c*c)))),V1=V2/c;return {V1,V2,q1:0.5*rho*V1*V1,q2:0.5*rho*V2*V2};}
  /* speed from the reading p0 - p of a Pitot-static tube */
  const pitot=(dp,rho)=>Math.sqrt(2*dp/rho);
  return {duct,pitot,elem,body,cylinder,trace,circulation};
})();

/* Drawing figures as SVG text. Needs no page, so the build draws every figure once (no script needed to read the page or to
   print it) and the browser draws it again when a value changes.
   Colors are names of the tokens in style.css. Points are [x, y] in units of the viewBox, y down.
   FIG.add(name, { w, h, label, specs, draw }) registers a figure: specs = its controls, draw(S) = the SVG text for the values S.
     a slider is { k, label, unit, min, max, step, v, dec }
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
  // axes with a grid: { x0, y0, w, h, xmin, xmax, ymin, ymax, xt, yt, fx, fy, xlab, ylab, dx }; returns X, Y and the SVG text
  function frame(o) {
    const X = v => o.x0 + (v - o.xmin) / (o.xmax - o.xmin) * o.w, Y = v => o.y0 + o.h - (v - o.ymin) / (o.ymax - o.ymin) * o.h; let s = '';
    o.xt.forEach(v => { s += line([X(v), o.y0], [X(v), o.y0 + o.h], 'line', 1) + text([X(v), o.y0 + o.h + 17], o.fx ? o.fx(v) : v, { cls: 'tick', at: 'middle' }); });
    o.yt.forEach(v => { s += line([o.x0, Y(v)], [o.x0 + o.w, Y(v)], 'line', 1) + text([o.x0 - 7, Y(v) + 4], o.fy ? o.fy(v) : v, { cls: 'tick', at: 'end' }); });
    s += `<rect x="${o.x0}" y="${o.y0}" width="${o.w}" height="${o.h}" style="fill:none;stroke:var(--muted)" stroke-width="1"/>`;
    if (o.xlab) s += text([o.x0 + o.w / 2, o.y0 + o.h + 35], o.xlab, { cls: 'axlab', at: 'middle' });
    if (o.ylab) s += text([o.x0 - (o.dx || 36), o.y0 + o.h / 2], o.ylab, { cls: 'axlab', at: 'middle', turn: true });
    if (o.ymin < 0 && o.ymax > 0) s += line([o.x0, Y(0)], [o.x0 + o.w, Y(0)], 'mach', 1.2);
    // a curve through values [x, y], cut off at the limits of the plot
    const curve = (l, c, w = 2.4, dash = '') => {
      const { ymin: lo, ymax: hi } = o, out = q => !(q[1] <= hi && q[1] >= lo); let part = [], r = '';
      const go = () => { if (part.length > 1) r += poly(part, c, w, dash); part = []; };
      const edge = (a, b) => { const y = b[1] > hi ? hi : lo, t = isFinite(b[1]) ? (y - a[1]) / (b[1] - a[1]) : 1; return [X(a[0] + t * (b[0] - a[0])), Y(y)]; };
      l.forEach((q, i) => { const p = l[i - 1]; if (!out(q)) { if (p && out(p)) part.push(edge(q, p)); part.push([X(q[0]), Y(q[1])]); } else { if (p && !out(p)) part.push(edge(p, q)); go(); } }); go(); return r;
    };
    return { X, Y, svg: s, curve };
  }
  // rows of values: [[name, value, color], ...] from (x, y) down, the value ends at x + w
  const rows = (x, y, w, l, step = 24) => l.map(([name, v, c], i) => text([x, y + i * step], name, { cls: 'rowq' }) + text([x + w, y + i * step], v, { cls: 'rowa', at: 'end', c }) + line([x, y + i * step + 7], [x + w, y + i * step + 7], 'line', 1)).join('');
  const initial = name => Object.fromEntries((list[name].specs || []).map(s => [s.k, s.v]));
  return { list, add: (name, o) => { list[name] = o; }, initial, svg: (name, S) => list[name].draw({ ...initial(name), ...S }), f, range, line, poly, area, text, dot, ring, arrow, frame, rows, max };
})();

/* Figures of the section on circulation. Uses fig.js (FIG), airfoil.js (AF) and potential.js (PF). Lengths in chords, speeds in V∞. */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, abs, min, max, hypot, exp } = Math, RD = 180 / PI, mid = { at: 'middle' };
  /* lift after a sudden start: H. Wagner's function in the approximation of R. T. Jones, s = distance traveled in half chords */
  const wagner = s => 1 - 0.165 * exp(-0.0455 * s) - 0.335 * exp(-0.3 * s), when = y => { let a = 0, b = 200; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (wagner(c) < y) a = c; else b = c; } return a; };

  /* streamlines around a Joukowski airfoil in a window: put maps [x, y] in chords from the quarter chord to the figure, k = fraction of
     the Kutta circulation, box = [x0, y0, x1, y1] in the figure */
  function flow(J, put, box, n, width = 1.4) {
    const { C, a } = J, X0 = -5.2 * a, R = 5.2 * a; let s = ''; const seen = q => q[0] >= box[0] && q[0] <= box[2] && q[1] >= box[1] && q[1] <= box[3];
    const show = (l, c, w) => { let part = []; const go = () => { if (part.length > 1) s += poly(part, c, w); part = []; }; l.forEach(q => { const p = put(J.place(...q)); if (seen(p)) part.push(p); else go(); }); go(); };
    const dy = 7.2 * a / n; for (let i = 0; i < n; i++) { const want = (i + 0.5 - n / 2) * dy; let lo = -9 * a, hi = 9 * a; for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; if (C.psi(X0, m) < want) lo = m; else hi = m; } show(PF.trace(C.vel, [X0, (lo + hi) / 2], 0.09 * a, q => q[0] > R, 260).filter(q => hypot(...q) > a * 1.0005), 'stream', width); }
    J.stag.forEach((t, i) => { const d = i ? 1 : -1, p = [1.012 * a * cos(t), 1.012 * a * sin(t)]; show([[a * cos(t), a * sin(t)], ...PF.trace(C.vel, p, d * 0.05 * a, q => abs(q[0]) > R, 200).filter(q => hypot(...q) > a * 1.0005)], 'accent', 2.2); });
    return s;
  }
  const outline = (J, put) => range(0, 180, 1).map(i => put(J.place(J.a * cos(PI * i / 90), J.a * sin(PI * i / 90)))), nose = [];

  /* ---------- three flows, one airfoil ---------- */
  add('three', { w: 704, h: 226, label: 'The same airfoil at the same angle of attack in three possible flows. Without circulation the rear dividing streamline leaves from the upper surface. With one certain circulation it leaves from the trailing edge. With more, it leaves from the lower surface.', draw() {
    let s = ''; [[0, 'Γ = 0', 'the air turns around the edge'], [1, 'Γ = Γ_K', 'it leaves the edge smoothly'], [1.9, 'Γ = 1.9 Γ_K', 'it turns around the edge again']].forEach(([k, t, u], i) => { const J = AF.joukowski(0.1, 0.05, 12 / RD, k, PF.cylinder), o = [68 + 238 * i, 96], put = ([x, y]) => [o[0] + 128 * x, o[1] - 128 * y], b = [4 + 238 * i, 10, 224 + 238 * i, 172];
      s += flow(J, put, b, 13, 1.2) + area(outline(J, put), 'soft', 'body', 2); const r = put(J.place(J.a * cos(J.stag[1]), J.a * sin(J.stag[1]))); s += dot(r, 'accent', 4.5) + text([114 + 238 * i, 196], t.replace('_K', ' Kutta').replace('Γ = Γ Kutta', 'Γ of the Kutta condition').replace('1.9 Γ Kutta', '1.9 times as much'), { at: 'middle', c: k === 1 ? 'accent' : '' }) + text([114 + 238 * i, 216], u, { cls: 'tick', at: 'middle' }); });
    return s; } });

  /* ---------- the closed curve ---------- */
  add('loop', { w: 340, h: 214, label: 'A closed curve C around an airfoil. At a point of the curve the velocity V and the element ds are drawn. The positive sense of the circulation is clockwise.', draw() {
    const F = AF.naca(0.03, 0.4, 0.13), a = 6 / RD, P = ([x, z]) => [92 + 150 * (x * cos(a) + z * sin(a)), 104 - 150 * (z * cos(a) - x * sin(a))], C = t => [168 + (134 + 12 * cos(3 * t)) * cos(t), 110 - (84 + 8 * sin(2 * t)) * sin(t)]; let s = area(F.outline(70).map(P), 'soft', 'body', 2.2) + poly(range(0, 72, 1).map(i => C(PI * i / 36)), 'accent', 2, '7 5');
    const t = 1.95, p = C(t), q = C(t - 0.02), L = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; s += arrow(p, [p[0] + 58 * u[0], p[1] + 58 * u[1]], 'accent', 3) + arrow(p, [p[0] + 74, p[1] + 14], 'exp', 2.4) + dot(p, 'ink', 4) + text([p[0] + 60 * u[0], p[1] + 60 * u[1] - 6], 'ds', { c: 'accent', at: 'middle' }) + text([p[0] + 80, p[1] + 24], 'V', { c: 'exp' });
    return s + text([300, 60], 'C', { c: 'accent' }) + text([170, 210], 'Γ is positive when the flow runs clockwise', mid); } });

  /* ---------- the two kinds of trailing edge ---------- */
  add('edge', { w: 340, h: 214, label: 'Two trailing edges. At an edge with an angle the velocities along both sides have different directions, so both must be zero at the edge. At a cusp both sides are parallel and the velocities are equal.', draw() {
    const part = (x, a, t, u) => { const T = [x, 88], g = a / RD, U = [x - 120, 88 - 120 * Math.tan(g) - 6], L = [x - 120, 88 + 120 * Math.tan(g)], up = r => (a ? [T[0] - 120 * r, T[1] - 120 * r * Math.tan(g)] : [T[0] - 120 * r, T[1] - 34 * r * r]), lo = r => (a ? [T[0] - 120 * r, T[1] + 120 * r * Math.tan(g)] : [T[0] - 120 * r, T[1] + 6 * r * r]), R = range(0, 10, 1).map(i => i / 10);
      let s = area([...R.map(up), ...R.map(lo).reverse()], 'soft') + poly(R.map(up), 'body', 2.4) + poly(R.map(lo), 'body', 2.4) + dot(T, 'accent', 4.5); const n = a ? [[0.75, 34], [0.45, 24], [0.22, 14]] : [[0.75, 34], [0.4, 32]]; for (const [r, l] of n) for (const [h, k] of [[up, -1], [lo, 1]]) { const p = h(r), q = h(r - 0.05), d = hypot(q[0] - p[0], q[1] - p[1]); s += arrow([p[0], p[1] + 7 * k], [p[0] + l * (q[0] - p[0]) / d, p[1] + 7 * k + l * (q[1] - p[1]) / d], k < 0 ? 'exp' : 'comp', 2); }
      if (!a) s += arrow([T[0] + 5, T[1]], [T[0] + 36, T[1] + 1], 'accent', 2.2); return s + text([x - 60, 160], t, mid) + text([x - 60, 180], u, { cls: 'tick', at: 'middle' }); };
    return part(134, 17, 'edge with an angle', 'V = 0 on both sides') + part(296, 0, 'cusp', 'equal speeds, not zero') + text([170, 208], 'in both: equal pressure at the edge', { at: 'middle', c: 'accent' }); } });

  /* ---------- the circle and the airfoil ---------- */
  add('map', { w: 704, h: 250, label: 'Left: a circle in the zeta plane with its center up and to the left of the origin. It passes through the point b on the real axis, at the angle beta below the horizontal through the center. Right: the airfoil that the transformation makes of it; b becomes the trailing edge.', draw() {
    const e = 0.12, h = 0.14, a = hypot(1 + e, h), k = 84, o = [180, 128], P = ([x, y]) => [o[0] + k * x, o[1] - k * y], c = P([-e, h]), b = P([1, 0]); let s = line(P([-1.8, 0]), P([1.75, 0]), 'mach', 1.2, '5 4') + line(P([0, -1.35]), P([0, 1.4]), 'mach', 1.2, '5 4') + `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(a * k).toFixed(1)}" style="fill:none;stroke:var(--body)" stroke-width="2.4"/>`;
    s += line(c, b, 'accent', 2) + line(c, [c[0] + 70, c[1]], 'mach', 1.2) + text([(c[0] + b[0]) / 2 + 2, c[1] + 25], 'a', { c: 'accent' }) + text([c[0] + 50, c[1] - 5], 'β', { c: 'accent' }) + dot(c, 'accent', 4) + dot(b, 'comp', 5) + text([b[0] + 9, b[1] + 19], 'b', { c: 'comp' }) + text([c[0] - 6, c[1] - 9], '(−ε, h)', { at: 'end' }) + text([28, 20], 'ζ plane');
    s += arrow([338, 110], [400, 110], 'ink', 2.2) + text([369, 98], 'z = ζ + b²/ζ', mid); const q = [560, 134], Z = t => { const x = -e + a * cos(t), y = h + a * sin(t), r = x * x + y * y; return [q[0] + 62 * (x + x / r), q[1] - 62 * (y - y / r)]; }; s += line([q[0] - 140, q[1]], [q[0] + 140, q[1]], 'mach', 1.2, '5 4') + area(range(0, 180, 1).map(i => Z(PI * i / 90)), 'soft', 'body', 2.4) + dot([q[0] + 124, q[1]], 'comp', 5) + text([q[0] + 126, q[1] + 24], '2b', { c: 'comp', at: 'middle' }) + text([440, 20], 'z plane') + text([560, 190], 'ε gives thickness, h gives camber', mid);
    return s; } });

  /* ---------- live: the airfoil, its circulation and the pressures ---------- */
  add('kutta', { w: 704, h: 440, label: 'Streamlines around a Joukowski airfoil for a chosen share of the circulation of the Kutta condition, with both stagnation points marked, and the pressure coefficient along the chord.',
    specs: [{ k: 'k', label: 'Circulation', unit: '% of Kutta', min: 0, max: 150, step: 5, v: 40, dec: 0 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: -4, max: 12, step: 0.5, v: 8, dec: 1 }, { k: 'h', label: 'Camber: center up, h/b', unit: '', min: 0, max: 0.2, step: 0.01, v: 0.05, dec: 2 }],
    draw(S) {
      const J = AF.joukowski(0.1, S.h, S.a / RD, S.k / 100, PF.cylinder), put = ([x, y]) => [120 + 250 * x, 160 - 250 * y], box = [8, 14, 428, 306]; let s = flow(J, put, box, 17) + area(outline(J, put), 'soft', 'body', 2.4);
      J.stag.forEach(t => { s += dot(put(J.place(J.a * cos(t), J.a * sin(t))), 'accent', 5.5); }); s += `<rect x="8" y="14" width="420" height="292" style="fill:none;stroke:var(--line)" stroke-width="1"/>`;
      const G = frame({ x0: 490, y0: 14, w: 200, h: 292, xmin: 0, xmax: 1, ymin: -1, ymax: 5, xt: [0, 0.5, 1], yt: range(-1, 5, 1), fy: y => f(-y, 0), xlab: 'x/c', ylab: 'Cₚ', dx: 34 }); s += G.svg;
      const list = range(1, 359, 1).map(i => { const t = J.te + 2 * PI * i / 360, [x] = J.foil(J.a * cos(t), J.a * sin(t)), v = J.speed(t); return [x, v * v - 1]; }), n = list.reduce((m, q, i) => (q[0] < list[m][0] ? i : m), 0); s += G.curve(list.slice(0, n + 1), 'exp') + G.curve(list.slice(n), 'comp');
      s += text([680, 34], 'upper', { c: 'exp', at: 'end', halo: true }) + text([680, 54], 'lower', { c: 'comp', at: 'end', halo: true }); const full = abs(S.k - 100) < 0.5 || abs(J.circ) < 1e-9 && S.k === 100;
      s += rows(20, 344, 180, [['Γ/(V∞c)', f(J.circ, 3)], ['cₗ = 2Γ/(V∞c)', f(J.cl, 3), 'accent']]) + rows(232, 344, 200, [['speed at the edge, V/V∞', full ? f(J.edge, 2) : '∞', full ? '' : 'comp'], ['cₗ with the Kutta condition', f(AF.joukowski(0.1, S.h, S.a / RD, 1, PF.cylinder).cl, 3)]]);
      return s + text([20, 418], full ? 'The rear stagnation streamline leaves from the trailing edge.' : S.k < 100 ? 'Too little: the air from below turns around the sharp edge.' : 'Too much: the air from above turns around the sharp edge.', { c: full ? 'accent' : 'comp' }); } });

  /* ---------- the starting vortex ---------- */
  add('start', { w: 704, h: 246, label: 'An airfoil that has moved to the left after starting from rest. It carries a clockwise circulation gamma. Where it started, a counterclockwise vortex of the same strength was left behind. A large curve around both has the circulation zero.', draw() {
    const F = AF.naca(0.02, 0.4, 0.12), a = 8 / RD, P = ([x, z]) => [110 + 170 * (x * cos(a) + z * sin(a)), 104 - 170 * (z * cos(a) - x * sin(a))]; let s = `<rect x="34" y="22" width="636" height="180" rx="20" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="7 5"/>` + line([360, 22], [360, 202], 'accent', 1.6, '7 5') + area(F.outline(70).map(P), 'soft', 'body', 2.4);
    s += poly(range(0, 40, 1).map(i => [283 + 260 * i / 40, 128 + 3 * sin(i / 3)]), 'mach', 1.4, '3 4'); const spiral = range(0, 150, 1).map(i => { const t = i / 150 * 7 * PI, r = 44 * (1 - i / 165); return [562 + r * cos(t + PI * 0.9), 116 + r * sin(t + PI * 0.9) * 0.92]; }); s += poly(spiral, 'comp', 2.2);
    const c = (x, y, r, a0, a1, col) => { const l = range(0, 20, 1).map(i => { const t = a0 + (a1 - a0) * i / 20; return [x + r * cos(t), y - r * sin(t)]; }); return poly(l.slice(0, 20), col, 2.4) + arrow(l[17], l[20], col, 2.4, 11); }; s += c(190, 110, 74, 2.4, 0.7, 'exp') + c(562, 116, 58, 0.5, 2.3, 'comp');
    s += arrow([98, 60], [46, 60], 'stream', 2.6) + text([72, 48], 'V∞', { c: 'stream', at: 'middle' }) + text([190, 186], 'Γ, clockwise', { c: 'exp', at: 'middle' }) + text([562, 186], '−Γ, starting vortex', { c: 'comp', at: 'middle' });
    return s + text([352, 228], 'around both: Γ − Γ = 0, as before the start', { at: 'middle', c: 'accent' }); } });

  /* ---------- live: how fast the lift builds up ---------- */
  add('build', { w: 704, h: 360, label: 'Lift after a sudden start against the distance traveled in chords. It begins at one half of its final value and approaches it slowly. Above, the airfoil and the starting vortex at the chosen distance.',
    specs: [{ k: 'd', label: 'Distance traveled', unit: 'chords', min: 0, max: 20, step: 0.1, v: 3, dec: 1 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: 1, max: 10, step: 0.5, v: 5, dec: 1 }],
    draw(S) {
      const u = 26, x0 = 60, w = wagner(2 * S.d), cl = 2 * PI * sin(S.a / RD), a = S.a / RD; let s = line([x0, 50], [x0 + u * cos(a), 50 + u * sin(a)], 'body', 4) + arrow([x0 - 10, 30], [x0 - 44, 30], 'stream', 2.2), v = x0 + u * (S.d + 1); s += line([x0 + u, 52], [v, 52], 'mach', 1.2, '3 4') + ring([v, 52], 13, 'comp', 2.2) + arrow([v + 4, 39.5], [v - 5, 39.5], 'comp', 1.6, 7) + text([v + 20, 57], 'starting vortex', { c: 'comp' });
      const G = frame({ x0: 60, y0: 92, w: 400, h: 214, xmin: 0, xmax: 20, ymin: 0, ymax: 1, xt: range(0, 20, 5), yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'distance traveled, chords', ylab: 'lift, share of the final value', dx: 42 }); s += G.svg + G.curve(range(0, 100, 1).map(i => [i / 5, wagner(2 * i / 5)]), 'accent', 2.8) + dot([G.X(S.d), G.Y(w)], 'accent', 6);
      return s + rows(490, 122, 200, [['share of the lift', f(100 * w, 0) + '%', 'accent'], ['cₗ now', f(cl * w, 3)], ['cₗ in the end', f(cl, 3)], ['at V∞ = 50 m/s, c = 1.5 m', f(S.d * 1.5 / 50, 2) + ' s']], 28) + text([490, 252], 'Flat plate, sudden start,', { cls: 'tick' }) + text([490, 268], 'small angle, flat wake', { cls: 'tick' }); } });
  FIG.kutta = { wagner, when, flow };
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

   A mark: { i: id, t: 'pen' | 'hl', c: color name, w: width, p: [[x, y, pressure?], ...], s: 1 for a clean shape,
             b: the block of the page it was begun on, y: where the top of that block was }
   When the text above a block changes, or another browser breaks its lines elsewhere, the mark moves with its block.

   ribbon() and samples() come from Slide Writer (github.com/kursatkara/slide-writer), after js/ink.js of ml-to-genai by Sabit Ekin; so do
   the rules for the hand and the Pencil on an iPad. MIT License, see THIRD-PARTY.md. */
const Ink = (() => {
  const { hypot, min, max, ceil, round, abs } = Math, NS = 'http://www.w3.org/2000/svg';
  const COLORS = { pen: ['black', 'blue', 'red', 'green', 'orange', 'purple'], hl: ['yellow', 'green', 'blue', 'pink'] }, WIDTHS = { pen: [1.6, 2.6, 4.2], hl: [12, 19, 28] };
  const pages = new Map(), state = { tool: null, pen: { c: 'blue', w: 1 }, hl: { c: 'yellow', w: 1 }, pencil: false, finger: false };
  let undo = [], redo = [], onChange = () => {}, active = null, penT = -1e9, laser = [];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), token = m => `--${m.t}-${m.c}`;

  /* ---------- what is kept on the device: a record for each page, in IndexedDB ---------- */
  const DB = 'open-aerodynamics', ROOM = 'oa-pending:';
  let base = null, prefix = '', dirty = new Set(), timer = 0, asked = false;
  const open = () => base || (base = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('ink'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const chan = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('open-aerodynamics');
  const extras = {};                   // other things to keep with the section, such as the values of its figures: { key: value }
  const valueOf = k => (k.startsWith('+') ? extras[k] : { t: Date.now(), marks: (pages.get(k) || { marks: [] }).marks });
  function keep(k) { dirty.add(k); clearTimeout(timer); timer = setTimeout(flush, 300); }
  async function flush() {
    const l = [...dirty]; if (!l.length) return; dirty.clear(); clearTimeout(timer);
    try {
      const v = l.map(k => [k, valueOf(k)]), t = (await open()).transaction('ink', 'readwrite'); v.forEach(([k, x]) => t.objectStore('ink').put(x, prefix + k));
      await new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); });
      l.forEach(k => { if (!dirty.has(k)) try { localStorage.removeItem(ROOM + prefix + k); } catch (e) { /* none */ } }); if (chan) chan.postMessage({ prefix, keys: l });
      if (!asked && navigator.storage && navigator.storage.persist) { asked = true; navigator.storage.persist().catch(() => {}); }
    } catch (e) { l.forEach(k => dirty.add(k)); onChange('full'); }
  }
  // A page that is closing may not finish a write to the database. What is still open goes to localStorage at once.
  function leave() { dirty.forEach(k => { try { localStorage.setItem(ROOM + prefix + k, JSON.stringify(valueOf(k))); } catch (e) { /* no room: the write below may still arrive */ } }); flush(); }
  addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  async function read(k) {
    let v = null; try { v = await wait((await open()).transaction('ink').objectStore('ink').get(prefix + k)); } catch (e) { /* no database */ }
    try { const q = JSON.parse(localStorage.getItem(ROOM + prefix + k) || 'null'); if (q && (!v || !(v.t > q.t))) { v = q; keep(k); } } catch (e) { /* none */ }
    return v;
  }
  if (chan) chan.onmessage = async e => { if (e.data.prefix !== prefix) return; for (const k of e.data.keys) { const P = pages.get(k); if (P && !dirty.has(k) && !(active && active.P === P)) { const v = await read(k); if (v) { P.marks = clean(v.marks); settle(P); draw(P); } } } onChange(); };
  const num = x => (typeof x === 'number' && isFinite(x) && abs(x) < 1e5 ? x : 0);
  // marks from storage or from a file, with everything in them checked
  const clean = l => (Array.isArray(l) ? l : []).filter(m => m && (m.t === 'pen' || m.t === 'hl') && Array.isArray(m.p) && m.p.length).map(m => ({ i: String(m.i || id()).slice(0, 24), t: m.t, c: COLORS[m.t].includes(m.c) ? m.c : COLORS[m.t][0], w: min(60, max(0.5, num(m.w))), p: m.p.map(q => q.slice(0, 3).map(num)), ...(m.s ? { s: 1 } : {}), ...(m.b ? { b: String(m.b).slice(0, 24), y: num(m.y) } : {}) }));
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- the outline of a mark, as the d of a path ---------- */
  const r2 = x => +x.toFixed(2), half = (a, b) => a.map((v, i) => (v + (b[i] == null ? v : b[i])) / 2);
  function samples(p) {                // points along the smooth line through the middles between the points
    if (p.length < 3) return p; const out = [p[0]]; let at = p[0]; const n = p.length;
    for (let i = 1; i < n; i++) {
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
  // { d, fill } for the pen, { d, w } for a line of even width: the highlighter and clean shapes
  function outline(m, dy = 0) {
    const p = dy ? m.p.map(q => [q[0], q[1] + dy, ...q.slice(2)]) : m.p, join = l => l.map(v => (typeof v === 'number' ? r2(v) : v)).join(' ');
    if (m.t === 'hl' || m.s) { const S = m.s ? p : samples(p), l = S.length > 1 ? S : [S[0], [S[0][0] + 0.1, S[0][1]]]; return { d: join(l.flatMap((q, i) => [i ? 'L' : 'M', q[0], q[1]])), w: m.w }; }
    return { d: join(ribbon(samples(p), rad(m))), fill: true };
  }
  function element(m) {
    const e = document.createElementNS(NS, 'path'), o = outline(m), c = `var(${token(m)})`; e.setAttribute('d', o.d); e.dataset.i = m.i;
    e.setAttribute('style', o.fill ? `fill:${c}` : `fill:none;stroke:${c};stroke-width:${o.w};stroke-linecap:round;stroke-linejoin:round`); return e;
  }
  function draw(P) { P.hl.replaceChildren(...P.marks.filter(m => m.t === 'hl').map(element)); P.pen.replaceChildren(...P.marks.filter(m => m.t === 'pen').map(element)); }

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
      const y = tops[m.b], dy = y == null ? 0 : y - m.y; return abs(dy) < 0.5 ? m : { ...m, y, p: m.p.map(q => [q[0], r2(q[1] + dy), ...q.slice(2)]) };
    });
  }

  /* ---------- changes ---------- */
  function set(list, now) { list.forEach(([k, l]) => { const P = pages.get(k); if (!P) return; P.marks = l; draw(P); keep(k); }); if (now) onChange('page', list[0] && list[0][0]); else onChange(); }
  function change(list) { undo.push(list.map(([k]) => [k, pages.get(k).marks])); if (undo.length > 200) undo.shift(); redo = []; set(list); }
  function step(from, to) { const l = from.pop(); if (!l) return; to.push(l.map(([k]) => [k, pages.get(k).marks])); set(l, true); }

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
      const { P, m } = active, r = P.el.getBoundingClientRect(), s = r.width / P.w; cx.setTransform(kx * s, 0, 0, ky * s, kx * (r.left - x), ky * (r.top - y)); cx.save(); cx.beginPath(); cx.rect(0, 0, P.w, P.h); cx.clip();
      const o = outline(m), path = new Path2D(o.d); cx.fillStyle = cx.strokeStyle = css(token(m)); if (m.t === 'hl') cx.globalAlpha = 0.45; if (o.fill) cx.fill(path); else { cx.lineWidth = o.w; cx.stroke(path); } cx.restore();
    }
    const now = performance.now(); laser = laser.filter(q => now - q[2] < 900); if (laser.length) {
      cx.setTransform(kx, 0, 0, ky, -kx * x, -ky * y); for (let i = 1; i < laser.length; i++) { const a = laser[i - 1], b = laser[i]; if (b[3]) continue; const f = 1 - (now - b[2]) / 900; for (const [w, c] of [[11 * f, `rgba(255,30,30,${0.3 * f})`], [4 * f + 1, `rgba(255,40,40,${f})`]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); } }
      const q = laser[laser.length - 1]; cx.fillStyle = '#ff2020'; cx.beginPath(); cx.arc(q[0], q[1], 5, 0, 7); cx.fill(); soon();
    }
  }

  /* ---------- pointers ---------- */
  const PALM = 80, REST = 500, HOLD = 480;     // px of a contact taken for the hand; ms after the Pencil in which a touch is; ms to hold still for a clean shape
  const touches = new Set();
  const isHand = e => e.pointerType === 'touch' && state.pencil && (!state.finger || performance.now() - penT < REST || max(e.width || 0, e.height || 0) > PALM);
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'pen') penT = performance.now(); }, { capture: true, passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) touches.clear(); touches.add(e.pointerId); if (touches.size > 1 && active && active.type === 'touch' && e.timeStamp - active.t0 < 500) drop(); }, { capture: true, passive: true });   // a second finger: zoom or scroll, not writing
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => touches.delete(e.pointerId), { capture: true, passive: true });
  function drop() { if (!active) return; clearTimeout(active.timer); if (active.was) { active.P.marks = active.was; draw(active.P); } active = null; soon(); }
  const place = (P, e) => { const r = P.el.getBoundingClientRect(), s = r.width / P.w; return [r2((e.clientX - r.left) / s), r2((e.clientY - r.top) / s)]; };
  const near = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)) : 0; return hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
  function rub(P, q) { const r = 9 / scaleOf(P), hit = m => (m.p.length < 2 ? hypot(q[0] - m.p[0][0], q[1] - m.p[0][1]) < r + m.w / 2 : m.p.some((b, i) => i && near(q, m.p[i - 1], b) < r + m.w / 2)), l = P.marks.filter(m => !hit(m)); if (l.length !== P.marks.length) { P.marks = l; draw(P); } }
  function add(e) {
    const { P, m, soft } = active, raw = place(P, e), pr = e.pointerType === 'pen' && e.pressure > 0 && m.t === 'pen' ? e.pressure : null;
    if (!active.soft) active.soft = [...raw, pr]; else { soft[0] += (raw[0] - soft[0]) * 0.55; soft[1] += (raw[1] - soft[1]) * 0.55; if (pr != null) soft[2] += (pr - soft[2]) * 0.3; }      // takes out the tremor of a fast stylus
    const s = active.soft, l = m.p[m.p.length - 1]; if (l && hypot(s[0] - l[0], s[1] - l[1]) * scaleOf(P) < 0.6) return; m.p.push([r2(s[0]), r2(s[1]), ...(s[2] == null ? [] : [r2(s[2])])]);
  }
  function hold(e) {                   // the pen rests at the end of a stroke: a drawn line, arrow, circle or box becomes a clean one
    if (!active.at || hypot(e.clientX - active.at[0], e.clientY - active.at[1]) > 4) { active.at = [e.clientX, e.clientY]; clearTimeout(active.timer); active.timer = setTimeout(() => {
      if (!active || !active.m || active.m.s) return; active.soft = null; add(e); const { P, m } = active, k = scaleOf(P), sh = InkShapes.recognize(m.p.map(q => [q[0] * k, q[1] * k]), { lineOnly: m.t === 'hl' }); if (!sh) return;
      m.p = InkShapes.path(sh).map(q => [r2(q[0] / k), r2(q[1] / k)]); m.s = 1; soon();
    }, HOLD); }
  }
  function down(P, e) {
    const side = e.pointerType === 'pen' && (e.button === 5 || e.button === 2 || !!(e.buttons & 34)); if (!state.tool || (e.button > 0 && !side)) return;
    if (e.pointerType === 'pen' && !state.pencil) { state.pencil = true; try { sessionStorage.setItem('oa-pencil', '1'); } catch (x) { /* private mode */ } onChange(); }
    if (isHand(e) || (e.pointerType === 'touch' && touches.size > 1)) return;
    if (active) { if (e.pointerType === 'pen' && active.type !== 'pen') drop(); else return; }
    e.preventDefault(); try { P.pad.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    active = { P, id: e.pointerId, type: e.pointerType, t0: e.timeStamp };
    if (side || state.tool === 'eraser') { active.was = P.marks; active.rub = true; rub(P, place(P, e)); return; }
    if (state.tool === 'laser') { active.laser = true; laser.push([e.clientX, e.clientY, performance.now(), 1]); soon(); return; }
    const s = state[state.tool]; active.m = { i: id(), t: state.tool, c: s.c, w: r2(WIDTHS[state.tool][s.w] * (P.w > 1000 ? 1.75 : 1)), p: [] }; add(e); hold(e); soon();
  }
  function move(e) {
    if (!active || active.id !== e.pointerId) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [], all = l.length ? l : [e];
    if (active.rub) all.forEach(q => rub(active.P, place(active.P, q))); else if (active.laser) { all.forEach(q => laser.push([q.clientX, q.clientY, performance.now()])); soon(); } else { if (!active.m.s) all.forEach(add); hold(e); soon(); }
  }
  function up(e) {
    if (!active || active.id !== e.pointerId) return; const { P, m, was } = active; if (e.type === 'pointercancel' && active.type === 'touch') { drop(); return; }
    clearTimeout(active.timer); if (active.rub) { const l = P.marks; active = null; if (l !== was) { P.marks = was; change([[P.key, l]]); } return; }
    if (m) { if (!m.s && e.type === 'pointerup') { active.soft = null; add(e); } const b = blockAt(P, m.p[0]); if (b) { m.b = b.dataset.b; m.y = r2(topOf(P, b)); } }
    active = null; soon(); if (m) change([[P.key, [...P.marks, m]]]);
  }

  function attach(el, key, w, h) {
    const svg = c => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('class', 'marks ' + c); s.setAttribute('aria-hidden', 'true'); el.append(s); return s; };
    const P = { el, key, w, h, marks: [], hl: svg('hl'), pen: svg('pen'), pad: document.createElement('div') }; P.pad.className = 'pad'; el.append(P.pad); pages.set(key, P);
    P.pad.addEventListener('pointerdown', e => down(P, e)); P.pad.addEventListener('pointermove', move); P.pad.addEventListener('pointerup', up); P.pad.addEventListener('pointercancel', up);
    P.pad.addEventListener('contextmenu', e => e.preventDefault());
    // iPad Safari takes quick touches for taps, a text selection or Scribble and then drops their pointer events. Claiming the touch stops that,
    // and keeps the Pencil from scrolling. A finger's touch is left alone, so that it can scroll and zoom.
    const claim = e => { if (state.tool && e.cancelable && (performance.now() - penT < REST || [...e.touches, ...e.changedTouches].some(t => t.touchType === 'stylus' || (state.pencil && 2 * max(t.radiusX || 0, t.radiusY || 0) > PALM)))) e.preventDefault(); };
    ['touchstart', 'touchmove', 'touchend'].forEach(t => P.pad.addEventListener(t, claim, { passive: false }));
  }
  const saveLook = () => { try { localStorage.setItem('oa-ink', JSON.stringify({ pen: state.pen, hl: state.hl })); } catch (e) { /* none */ } };
  return {
    state, COLORS, WIDTHS, pages, attach, outline, token, css, change, extras,
    async start(name, keys, tell) {
      prefix = name + '/'; onChange = tell; try { state.pencil = sessionStorage.getItem('oa-pencil') === '1'; const v = JSON.parse(localStorage.getItem('oa-ink') || '{}'); for (const t of ['pen', 'hl']) if (v[t] && COLORS[t].includes(v[t].c) && WIDTHS[t][v[t].w]) state[t] = { c: v[t].c, w: v[t].w }; } catch (e) { /* none */ }
      for (const k of keys) extras[k] = await read(k); await Promise.all([...pages.values()].map(async P => { const v = await read(P.key); if (v) { const had = P.marks; P.marks = [...clean(v.marks), ...had]; } }));
    },
    settle: () => { if (!active) pages.forEach(P => { if (P.marks.length) settle(P); draw(P); }); },
    pick(tool) { if (active) drop(); state.tool = tool; onChange(); }, look(t, o) { Object.assign(state[t], o); saveLook(); onChange(); },
    finger(on) { state.finger = on; onChange(); }, undo: () => step(undo, redo), redo: () => step(redo, undo), can: () => [undo.length, redo.length], busy: () => !!active,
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

  /* pages = [{ key, marks, figs: [{ svg, b, dy, x, w, h }], fields: [{ text, b, dy, x, size }] }] in the order of the PDF;
     dy = how far below the top of its block b */
  async function make({ pdf, map, pages, unit, lib: src, title }) {
    const [bytes, tops] = await Promise.all([get(pdf).then(r => r.arrayBuffer()), get(map).then(r => r.json()), load(src)]);
    const { PDFDocument, BlendMode, LineCapStyle, StandardFonts, pushGraphicsState, popGraphicsState, setLineJoin, LineJoinStyle } = PDFLib, doc = await PDFDocument.load(bytes, { updateMetadata: false }), sheets = doc.getPages(), num = pages.some(p => p.fields.length) && await doc.embedFont(StandardFonts.TimesRoman);
    if (sheets.length !== pages.length) throw new Error('The PDF belongs to another version of this section. Reload the page and try again.'); doc.setTitle(title);
    for (let i = 0; i < pages.length; i++) {
      const { key, marks, figs, fields } = pages[i], page = sheets[i], { width, height } = page.getSize(), s = width / unit, top = tops[key] || {};
      for (const f of figs) { const im = await doc.embedPng(await picture(f.svg, 4)), y = top[f.b]; page.drawImage(im, { x: f.x * s, y: height - (y + f.dy + f.h) * s, width: f.w * s, height: f.h * s }); }
      for (const f of fields) page.drawText(f.text, { x: f.x * s, y: height - (top[f.b] + f.dy + f.size * 0.33) * s, size: f.size * s, font: num, color: rgb(paper('--pen-blue')) });
      page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round));
      for (const m of [...marks.filter(m => m.t === 'hl'), ...marks.filter(m => m.t === 'pen')]) {
        const o = Ink.outline(m, m.b && top[m.b] != null ? top[m.b] - m.y : 0), c = rgb(paper(Ink.token(m)));
        page.drawSvgPath(o.d, { x: 0, y: height, scale: s, ...(o.fill ? { color: c } : { borderColor: c, borderWidth: o.w, borderLineCap: LineCapStyle.Round }), ...(m.t === 'hl' ? { blendMode: BlendMode.Multiply } : {}) });
      }
      page.pushOperators(popGraphicsState());
    }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }

  // On an iPad or iPhone the share sheet saves to Files, AirDrop or a notes app; elsewhere it is a normal download.
  const IOS = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // true = done; false = Safari wants a new tap before it opens the share sheet, because making the file took too long
  async function deliver(blob, name) {
    const files = [new File([blob], name, { type: blob.type })];
    if (IOS && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  }
  return { make, deliver, picture };
})();

/* A section of the site: its notes and slides, the figures in them, the pen, the practice problems and the PDFs. */
(() => {
  const $ = id => document.getElementById(id), body = document.body, DATA = JSON.parse($('data').textContent), { min, max, round } = Math;
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
    pen: '<path d="M4 20l1.2-4.4L16.6 4.2a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.4 18.8z"/><path d="M14.6 6.2l3.2 3.2"/>', hl: '<path d="M9 14l-3 3v2h4l2-2"/><path d="M9 14l8.6-9.4a1.6 1.6 0 0 1 2.3 0l.5.5a1.6 1.6 0 0 1 0 2.3L12 17z"/><path d="M3 22h18"/>', eraser: '<path d="M8.5 19L4 14.5a1.6 1.6 0 0 1 0-2.3L12.2 4a1.6 1.6 0 0 1 2.3 0l5 5a1.6 1.6 0 0 1 0 2.3L11.8 19z"/><path d="M8 8.3l7.2 7.2M8.500 19H20"/>', laser: '<path d="M4 20l9-9"/><circle cx="15.500" cy="8.500" r="2"/><path d="M15.500 2v2M22 8.500h-2M20 4l-1.500 1.500M20 13l-1.500-1.500M11 4l1.500 1.500"/>',
    undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.500 5.500 0 0 1 0 11h-4"/>', redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5.500 5.500 0 0 0 0 11h4"/>', more: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>' }[n]}</svg>`;
  const sheets = [...document.querySelectorAll('.sheet')].map(el => { const p = el.firstElementChild, slide = p.classList.contains('slide'); return { el, p, id: p.id, slide, w: slide ? 1600 : 816, h: slide ? 900 : 1056 }; }), notes = sheets.filter(s => !s.slide), slides = sheets.filter(s => s.slide);
  let view = 'notes', at = 0, zoom = 1; try { zoom = min(2, max(0.6, +localStorage.getItem('oa-zoom') || 1)); } catch (e) { /* none */ }
  const narrow = () => innerWidth < 700;

  /* ---------- size and view ---------- */
  function fit() {
    const w = document.documentElement.clientWidth, room = $('slides');
    notes.forEach(s => { const z = min((w - 12) / s.w, 1.35 * zoom); if (narrow()) { s.el.style.width = s.el.style.height = s.p.style.transform = ''; return; } s.el.style.width = s.w * z + 'px'; s.el.style.height = s.h * z + 'px'; s.p.style.transform = `scale(${z})`; });
    if (view === 'slides') slides.forEach(s => { const z = min((w - 8) / s.w, (room.clientHeight - 8) / s.h); s.el.style.width = s.w * z + 'px'; s.el.style.height = s.h * z + 'px'; s.p.style.transform = `scale(${z})`; });
    $('zoomer').hidden = narrow() || view === 'slides';
  }
  const here = () => { if (view === 'slides') return slides[at]; const mid = innerHeight * 0.4; return notes.find(s => s.el.getBoundingClientRect().bottom > mid) || notes[notes.length - 1]; };
  function setView(v) { view = v; $('notes').hidden = v !== 'notes'; $('slides').hidden = v !== 'slides'; $('vNotes').setAttribute('aria-pressed', v === 'notes'); $('vSlides').setAttribute('aria-pressed', v === 'slides'); body.classList.toggle('deck', v === 'slides'); fit(); }
  function go(id, quiet) {             // to a page or a slide
    const s = sheets.find(x => x.id === id); if (!s) return false; if (s.slide !== (view === 'slides') || !quiet) setView(s.slide ? 'slides' : 'notes');
    if (s.slide) { at = slides.indexOf(s); slides.forEach(x => x.el.classList.toggle('on', x === s)); fit(); scrollTo(0, 0); } else s.el.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', '#' + id); Ink.settle(); mark(); return true;
  }
  const turn = d => { const s = slides[at + d]; if (s) go(s.id, true); };
  function mark() {                    // the place in the contents, and the number in the toolbar
    const s = here(), l = s.slide ? slides : notes; document.querySelectorAll('.drawer li a').forEach(a => a.classList.toggle('on', a.hash === '#' + s.id)); $('pos').textContent = `${l.indexOf(s) + 1} / ${l.length}`; $('bPrev').disabled = s.slide && !at; $('bNext').disabled = s.slide && at === slides.length - 1;
    document.querySelectorAll('.drawer [data-view]').forEach(e => { e.hidden = e.dataset.view !== view; });
  }
  $('vNotes').onclick = () => view === 'notes' || go(DATA.near[slides[at].id]); $('vSlides').onclick = () => view === 'slides' || go(DATA.near[here().id]);
  const setZoom = f => { const s = here(), r = s.el.getBoundingClientRect(), y = (90 - r.top) / r.height; zoom = min(2, max(0.6, zoom * f)); try { localStorage.setItem('oa-zoom', zoom); } catch (e) { /* none */ } fit(); const q = s.el.getBoundingClientRect(); scrollBy(0, q.top + y * q.height - 90); };
  $('zOut').onclick = () => setZoom(1 / 1.15); $('zIn').onclick = () => setZoom(1.15);
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; if (view === 'notes') { mark(); const h = '#' + here().id; if (location.hash !== h) { clearTimeout(fit.t); fit.t = setTimeout(() => history.replaceState(null, '', '#' + here().id), 400); } } }); }, { passive: true });
  addEventListener('resize', () => { const s = here(); fit(); if (view === 'notes' && fit.w !== innerWidth) s.el.scrollIntoView({ block: 'nearest' }); fit.w = innerWidth; Ink.redraw(); tools(); });
  addEventListener('hashchange', () => go(location.hash.slice(1)));

  /* ---------- contents ---------- */
  const drawer = $('drawer'), bMenu = $('bContents'), openDrawer = on => { drawer.classList.toggle('open', on); bMenu.setAttribute('aria-expanded', on); if (on) { const a = drawer.querySelector('a.on'); if (a) a.focus({ preventScroll: true }); } };
  bMenu.onclick = () => openDrawer(!drawer.classList.contains('open')); drawer.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(a.hash.slice(1)); openDrawer(false); } });
  document.addEventListener('pointerdown', e => { if (drawer.classList.contains('open') && !drawer.contains(e.target) && !bMenu.contains(e.target)) openDrawer(false); if (!$('pop').hidden && !$('pop').contains(e.target) && !$('tools').contains(e.target)) $('pop').hidden = true; });
  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog')) return; const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'escape') { openDrawer(false); $('pop').hidden = true; if (Ink.state.tool) Ink.pick(null); } else if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? Ink.redo() : Ink.undo(); } else if (mod || e.altKey) return;
    else if (view === 'slides' && ['arrowright', 'pagedown', ' '].includes(k)) { if (k === ' ' && e.target.closest('button,a')) return; e.preventDefault(); turn(1); } else if (view === 'slides' && ['arrowleft', 'pageup'].includes(k)) { e.preventDefault(); turn(-1); }
    else { const t = { p: 'pen', h: 'hl', e: 'eraser', k: 'laser' }[k]; if (t && !narrow()) Ink.pick(Ink.state.tool === t ? null : t); }
  });
  // a finger that does not write turns the slides
  let swipe = null; $('slides').addEventListener('touchstart', e => { swipe = e.touches.length === 1 && e.touches[0].touchType !== 'stylus' && (!Ink.state.tool || (Ink.state.pencil && !Ink.state.finger)) && !e.target.closest('.ctl') && !(visualViewport && visualViewport.scale > 1.05) ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  $('slides').addEventListener('touchend', e => { if (!swipe || Ink.busy()) return; const t = e.changedTouches[0], dx = t.clientX - swipe[0], dy = t.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); }, { passive: true });

  /* ---------- figures ---------- */
  const figs = [...document.querySelectorAll('figure[data-fig]')].map(el => {
    const name = el.dataset.fig, def = FIG.list[name], F = { el, name, key: el.closest('.page,.slide').id + '/' + name, svg: el.querySelector('svg'), S: FIG.initial(name), first: FIG.initial(name) }, rail = el.querySelector('.rail'); if (!def.specs) return F;
    const syncs = def.specs.map(s => { const c = document.createElement('div'), i = document.createElement('input'), l = document.createElement('label'), o = document.createElement('output'); c.className = 'ctl'; i.type = 'range'; i.min = s.min; i.max = s.max; i.step = s.step; i.id = F.key.replace('/', '-') + '-' + s.k; l.htmlFor = i.id; l.textContent = s.label; l.append(o); c.append(l, i); rail.prepend(c); if (rail.children.length > 1) rail.insertBefore(c, rail.querySelector('.online'));
      i.oninput = () => { F.S[s.k] = +i.value; F.soon(); keepFigs(); }; return () => { i.value = F.S[s.k]; o.textContent = FIG.f(F.S[s.k], s.dec) + (s.unit === '°' ? '°' : ' ' + s.unit); i.setAttribute('aria-valuetext', o.textContent); }; });
    let wait = 0; F.draw = () => { wait = 0; F.svg.innerHTML = FIG.svg(name, F.S); syncs.forEach(f => f()); }; F.soon = () => { if (!wait) wait = requestAnimationFrame(F.draw); }; F.set = v => { for (const s of def.specs) if (v && isFinite(v[s.k])) F.S[s.k] = min(s.max, max(s.min, +v[s.k])); F.draw(); }; F.draw(); return F;
  }), changed = F => F.draw && Object.keys(F.first).some(k => F.first[k] !== F.S[k]);
  const fields = [...document.querySelectorAll('.ans input')];
  const values = () => ({ t: Date.now(), figs: Object.fromEntries(figs.filter(changed).map(F => [F.key, { ...F.S }])), answers: Object.fromEntries(fields.filter(i => i.value).map(i => [i.id, i.value])) }), keepFigs = () => Ink.keep('+values', values());
  function setValues(v) { if (!v) return; figs.forEach(F => { if (F.set && v.figs && v.figs[F.key]) F.set(v.figs[F.key]); }); fields.forEach(i => { if (v.answers && typeof v.answers[i.id] === 'string') i.value = v.answers[i.id].slice(0, 20); }); }

  /* ---------- practice ---------- */
  const dlg = $('dlg'), show = (title, html) => { $('dlgT').textContent = title; $('dlgB').replaceChildren(html); dlg.showModal(); dlg.scrollTop = 0; }; $('dlgX').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.querySelectorAll('.prob').forEach(p => {
    const n = p.dataset.n, name = `Problem ${n}`, l = [...p.querySelectorAll('.ans input')], fb = p.querySelector('.fb'), hints = [...$('hints' + n).content.children]; let k = 0, tries = 0;
    const read = i => parseFloat(i.value.replace(/[−–]/g, '-').replace(',', '.'));
    const judge = () => {
      const ok = l.map(i => { const v = read(i), a = +i.dataset.a; return !i.value.trim() ? null : Math.abs(v - a) <= Math.abs(a) * i.dataset.tol; }); l.forEach((i, j) => { i.classList.toggle('ok', ok[j] === true); i.classList.toggle('no', ok[j] === false); }); if (ok.every(x => x === null)) { fb.textContent = 'Enter an answer first.'; return; } tries++;
      const bad = l.find((i, j) => ok[j] === false), sign = bad && Math.abs(read(bad) + +bad.dataset.a) <= Math.abs(+bad.dataset.a) * bad.dataset.tol;
      fb.textContent = ok.every(x => x) ? 'Correct.' : ok.includes(false) ? (sign ? 'The size is right. Check the sign.' : tries < 2 ? 'Not yet. Try again, or take a hint.' : 'Not yet. A hint or the solution may help.') : 'Right so far. The other answer is missing.';
    };
    p.querySelector('.go').onclick = judge; l.forEach(i => { i.oninput = () => { i.classList.remove('ok', 'no'); keepFigs(); }; i.onkeydown = e => { if (e.key === 'Enter') judge(); }; });
    p.querySelector('.hint').onclick = () => { k = min(k + 1, hints.length); const d = document.createElement('div'); d.className = 'in'; hints.slice(0, k).forEach(h => d.append(h.cloneNode(true))); show(`${name}: hint ${k} of ${hints.length}`, d); };
    p.querySelector('.sol').onclick = () => { const d = document.createElement('div'); d.className = 'in'; d.append($('sol' + n).content.cloneNode(true)); show(`${name}: solution`, d); };
  });

  /* ---------- the toolbar ---------- */
  const say = (t, act) => { const b = $('toast'); b.replaceChildren(document.createTextNode(t)); if (act) { const q = document.createElement('button'); q.className = 'btn'; q.textContent = act[0]; q.onclick = () => { b.hidden = true; act[1](); }; b.append(q); } b.hidden = false; clearTimeout(say.t); if (!act || act[2]) say.t = setTimeout(() => { b.hidden = true; }, 5000); };
  [['tPen', 'pen'], ['tHl', 'hl'], ['tEraser', 'eraser'], ['tLaser', 'laser'], ['bUndo', 'undo'], ['bRedo', 'redo'], ['bMore', 'more'], ['bPrev', 'prev'], ['bNext', 'next']].forEach(([i, n]) => { $(i).innerHTML = icon(n); });
  const TOOL = { tPen: 'pen', tHl: 'hl', tEraser: 'eraser', tLaser: 'laser' };
  function tools() {
    if (narrow() && Ink.state.tool) { Ink.state.tool = null; }
    const { tool, pencil, finger } = Ink.state, [u, r] = Ink.can(); for (const i in TOOL) $(i).setAttribute('aria-pressed', tool === TOOL[i]); body.classList.toggle('writing', !!tool); body.classList.toggle('pencil', pencil); body.classList.toggle('finger', finger); $('bUndo').disabled = !u; $('bRedo').disabled = !r;
    const look = Ink.state[tool]; $('bColor').hidden = !look; if (look) $('bColor').firstElementChild.style.background = `var(--${tool}-${look.c})`; if (!$('pop').hidden && $('pop').dataset.k === 'look') (look ? lookPop() : ($('pop').hidden = true)); mark();
  }
  for (const i in TOOL) $(i).onclick = () => { const on = Ink.state.tool === TOOL[i]; $('pop').hidden = true; Ink.pick(on ? null : TOOL[i]); };
  $('bUndo').onclick = Ink.undo; $('bRedo').onclick = Ink.redo; $('bPdf').onclick = () => savePdf(view); $('bPrev').onclick = () => turn(-1); $('bNext').onclick = () => turn(1);
  const button = (text, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.innerHTML = text; b.onclick = fn; return b; };
  function pop(k, l, list) { const p = $('pop'); p.dataset.k = k; p.classList.toggle('list', !!list); p.replaceChildren(...l); p.hidden = false; }
  function lookPop() {
    const t = Ink.state.tool, s = Ink.state[t]; pop('look', [...Ink.COLORS[t].map(c => { const b = button(`<i style="display:block;width:26px;height:26px;border-radius:50%;background:var(--${t}-${c})"></i>`, () => Ink.look(t, { c }), 'color'); b.setAttribute('aria-label', c); b.setAttribute('aria-pressed', s.c === c); return b; }),
      ...['Thin', 'Medium', 'Thick'].map((n, w) => { const b = button(n, () => Ink.look(t, { w })); b.setAttribute('aria-pressed', s.w === w); b.style.height = '42px'; return b; })]);
  }
  $('bColor').onclick = () => { if (!$('pop').hidden) $('pop').hidden = true; else lookPop(); };
  const all = l => l.map(s => Ink.pages.get(s.id)).filter(P => P.marks.length).map(P => [P.key, []]), wipe = l => { const c = all(l); if (c.length) Ink.change(c); say(c.length ? 'Marks erased.' : 'There are no marks here.', c.length ? ['Undo', Ink.undo, 1] : null); };
  $('bMore').onclick = () => {
    if (!$('pop').hidden) { $('pop').hidden = true; return; } const run = f => () => { $('pop').hidden = true; f(); }, w = view === 'slides' ? 'slide' : 'page';
    pop('more', [button('Save notes as PDF', run(() => savePdf('notes'))), button('Save slides as PDF', run(() => savePdf('slides'))), ...(narrow() ? [] : [
      ...(Ink.state.pencil ? [button(Ink.state.finger ? 'Finger: writes. Change to scroll' : 'Finger: scrolls. Change to write', run(() => Ink.finger(!Ink.state.finger)))] : []),
      button('Back up my marks to a file', run(backup)), button('Open a backup', run(() => $('file').click())), button(`Erase my marks on this ${w}`, run(() => wipe([here()]))), button('Erase all my marks in this section', run(() => wipe(sheets)))])], true);
  };

  /* ---------- PDF and backup ---------- */
  function jobs(l) {                   // positions are taken from the page as it is on the screen, in its own units
    return l.map(s => {
      const r = s.p.getBoundingClientRect(), z = r.width / s.w, box = e => { const q = e.getBoundingClientRect(); return { x: (q.left - r.left) / z, y: (q.top - r.top) / z, w: q.width / z, h: q.height / z }; }, block = e => { const b = e.closest('[data-b]'); return { b: b.dataset.b, y: box(b).y }; };
      return { key: s.id, marks: Ink.pages.get(s.id).marks,
        figs: figs.filter(F => s.p.contains(F.el) && changed(F)).map(F => { const q = box(F.svg), V = F.svg.viewBox.baseVal, k = min(q.w / V.width, q.h / V.height), w = V.width * k, h = V.height * k, b = block(F.el); return { svg: F.svg, b: b.b, x: q.x + (q.w - w) / 2, dy: q.y + (q.h - h) / 2 - b.y, w, h }; }),
        fields: fields.filter(i => s.p.contains(i) && i.value.trim()).map(i => { const q = box(i), b = block(i); return { text: i.value.trim().replace(/[−–]/g, '-').replace(/[^\x20-\x7e]/g, '?'), b: b.b, dy: q.y + q.h / 2 - b.y, x: q.x + 8, size: 16 }; }) };
    });
  }
  async function savePdf(which) {
    const other = which !== view, l = which === 'slides' ? slides : notes, back = here().id; say('Making the PDF …', ['Hide', () => {}]);
    try {
      let pages; if (narrow()) pages = l.map(s => ({ key: s.id, marks: Ink.pages.get(s.id).marks, figs: [], fields: [] }));
      else { if (other) setView(which); l.forEach(s => s.el.classList.add('on')); fit(); Ink.settle(); pages = jobs(l); if (which === 'slides') slides.forEach((s, i) => s.el.classList.toggle('on', i === at)); if (other) go(back); fit(); }
      const blob = await Export.make({ pdf: DATA.pdf[which], map: DATA.map, lib: DATA.lib, pages, unit: l[0].w, title: `${DATA.title}: ${which}` }), name = `${DATA.slug}-${which}.pdf`; hand(blob, name, 'The PDF is ready.');
    } catch (e) { console.error(e); say(e.message || 'The PDF could not be made.'); }
  }
  async function hand(blob, name, text) { $('toast').hidden = true; if (!await Export.deliver(blob, name)) say(text, ['Save it', () => hand(blob, name, text)]); }
  const backup = () => { const marks = {}; Ink.pages.forEach(P => { if (P.marks.length) marks[P.key] = P.marks; }); if (!Object.keys(marks).length) { say('There are no marks to back up yet.'); return; } hand(new Blob([JSON.stringify({ app: 'open-aerodynamics', version: 1, section: DATA.slug, marks, values: values() })], { type: 'application/json' }), `${DATA.slug}-marks.json`, 'The backup is ready.'); };
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = ''; if (!f) return; let v; try { v = JSON.parse(await f.text()); } catch (e) { v = null; }
    if (!v || v.app !== 'open-aerodynamics' || !v.marks) { say('This file is not a backup of marks.'); return; } if (v.section !== DATA.slug) { say('This backup belongs to another section.'); return; }
    // a page gets the marks of the file that it does not have yet, so nothing written since is lost
    const l = []; Ink.pages.forEach(P => { const have = new Set(P.marks.map(m => m.i)), add = Ink.clean(v.marks[P.key]).filter(m => !have.has(m.i)); if (add.length) l.push([P.key, [...P.marks, ...add]]); }); if (l.length) { Ink.change(l); Ink.settle(); } setValues(v.values); keepFigs(); say(l.length ? 'The marks of the backup are back.' : 'Everything in this backup is here already.');
  };

  /* ---------- start ---------- */
  sheets.forEach(s => Ink.attach(s.p, s.id, s.w, s.h)); setView('notes'); slides[0].el.classList.add('on');
  if (!go(location.hash.slice(1) === 'slides' ? slides[0].id : location.hash.slice(1), false)) mark(); tools();
  addEventListener('beforeprint', () => { $('notes').hidden = view !== 'notes'; $('slides').hidden = view !== 'slides'; });
  const ready = Ink.start(DATA.slug, ['+values'], (what, key) => { if (what === 'full') say('Your last marks could not be saved on this device. Back them up to a file from the ••• menu.'); if (what === 'page' && key && !(key === here().id)) go(key, true); tools(); }).then(() => { setValues(Ink.extras['+values']); return document.fonts ? document.fonts.ready : null; }).then(() => { Ink.settle(); tools(); });
  window.Reader = { ready, go, jobs, figs, notes, slides, savePdf, here };      // for the checks in tools/
})();

/* The theme button and the offline copy, on every page. */
(() => {
  const root = document.documentElement, dark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark', b = document.getElementById('bTheme');
  if (b) b.onclick = () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* none */ } };
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(document.querySelector('meta[name=root]').content + 'sw.js').catch(() => {});
})();
