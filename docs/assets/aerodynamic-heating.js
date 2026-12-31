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

/* Gas dynamics of a calorically perfect gas: shocks, expansions, quasi-one-dimensional flow, cones, ducts. Angles in radians, g = the
   ratio of specific heats. From the MAE 3293 course site (core.js, quasi1d.js, conical.js), by the same author. Sections use
   GAS.name; a playground gets the names without GAS from gas-names.js. */
const GAS = (() => {
/* ---------- gas dynamics core (calorically perfect gas) ---------- */
function thetaOf(M,b,g){const s=Math.sin(b);return Math.atan(2/Math.tan(b)*(M*M*s*s-1)/(M*M*(g+Math.cos(2*b))+2));}
function betaMax(M,g){const m2=M*M;const s2=((g+1)*m2/4-1+Math.sqrt((g+1)*((g+1)*m2*m2/16+(g-1)*m2/2+1)))/(g*m2);return Math.asin(Math.min(1,Math.sqrt(s2)));}
function thetaMax(M,g){return thetaOf(M,betaMax(M,g),g);}
function betaSonic(M,g){ // beta where M2 = 1 (between mu and betaMax)
  let lo=Math.asin(1/M), hi=Math.PI/2;
  for(let i=0;i<80;i++){const m=(lo+hi)/2; const r=nsFromMn(M*Math.sin(m),g); const M2=r.Mn2/Math.sin(m-thetaOf(M,m,g)); if(M2>1) lo=m; else hi=m;}
  return (lo+hi)/2;}
function nsFromMn(Mn1,g){
  const s=Mn1*Mn1;
  const p21=1+2*g/(g+1)*(s-1);
  const r21=(g+1)*s/(2+(g-1)*s);
  const T21=p21/r21;
  const Mn2=Math.sqrt((1+(g-1)/2*s)/(g*s-(g-1)/2));
  const p0r=Math.pow(r21,g/(g-1))*Math.pow((g+1)/(2*g*s-(g-1)),1/(g-1));
  return {Mn1,Mn2,p21,r21,T21,p0r};
}
function shockFromBeta(M,b,g){const th=thetaOf(M,b,g);const n=nsFromMn(M*Math.sin(b),g);return Object.assign({type:'shock',M1:M,beta:b,theta:th,M2:n.Mn2/Math.sin(b-th)},n);}
function oblique(M,th,g,strong){
  const bm=betaMax(M,g), tm=thetaOf(M,bm,g);
  if(th>tm+1e-12) return {type:'detached',M1:M,theta:th,thmax:tm,betamax:bm};
  let lo,hi;
  if(!strong){lo=Math.asin(1/M);hi=bm;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(thetaOf(M,m,g)<th)lo=m;else hi=m;}}
  else{lo=bm;hi=Math.PI/2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(thetaOf(M,m,g)>th)lo=m;else hi=m;}}
  const r=shockFromBeta(M,(lo+hi)/2,g); r.thmax=tm; r.betamax=bm; r.theta=th; r.M2=r.Mn2/Math.sin(r.beta-th); return r;
}
/* closed-form solution of the theta-beta-M relation (Rudd & Lewis, J. Aircraft 35(4), 1998): tan(beta) is a root
   of a cubic, written with c = tan^2(mu); the three roots are n = 0, 1, 2. The physical ones lie between mu and 90 deg:
   the smaller is the weak solution, the larger the strong one. Undefined at theta = 0 (a = 0). */
function obliqueClosed(M,th,g){
  const mu=Math.asin(1/M),c=Math.tan(mu)**2,t=Math.tan(th);
  const a=((g-1)/2+(g+1)/2*c)*t,b=((g+1)/2+(g+3)/2*c)*t,k=27*a*a*c+9*a*b-2;
  const d=Math.sqrt(4*Math.pow(1-3*a*b,3)/(k*k)-1);
  const roots=[0,1,2].map(n=>{const x=(b+9*a*c)/(2*(1-3*a*b))-d*k/(6*a*(1-3*a*b))*Math.tan(n*Math.PI/3+Math.atan(1/d)/3);
    let beta=Math.atan(x);if(beta<0)beta+=Math.PI;
    return {n,tanb:x,beta,physical:isFinite(beta)&&beta>=mu-1e-9&&beta<=Math.PI/2+1e-9};});
  const ph=roots.filter(r=>r.physical).map(r=>r.beta).sort((u,v)=>u-v);
  return {mu,c,a,b,d,roots,weak:ph.length===2?ph[0]:NaN,strong:ph.length===2?ph[1]:NaN};
}
const T0T=(M,g)=>1+(g-1)/2*M*M;
const p0p=(M,g)=>Math.pow(T0T(M,g),g/(g-1));
const Ag=g=>Math.sqrt((g+1)/(g-1));
function nu(M,g){if(M<=1)return 0;const a=Ag(g);return a*Math.atan(Math.sqrt((M*M-1)/(a*a)))-Math.atan(Math.sqrt(M*M-1));}
const numax=g=>Math.PI/2*(Ag(g)-1);
function Mofnu(v,g){if(v<=0)return 1;let lo=1,hi=2;while(nu(hi,g)<v&&hi<1e8)hi*=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(nu(m,g)<v)lo=m;else hi=m;}return (lo+hi)/2;}
function pm(M,dth,g){ // isentropic turn: dth>0 expansion, dth<0 isentropic compression
  const n1=nu(M,g), n2=n1+dth;
  if(n2>=numax(g)*0.99999) return {type:'vacuum',M1:M,dth};
  if(n2<=0) return {type:'sonic',M1:M,dth};
  const M2=Mofnu(n2,g);
  const T21=T0T(M,g)/T0T(M2,g), p21=Math.pow(T21,g/(g-1)), r21=Math.pow(T21,1/(g-1));
  return {type:dth>=0?'exp':'isen',M1:M,M2,dth,nu1:n1,nu2:n2,mu1:Math.asin(1/M),mu2:Math.asin(1/M2),T21,p21,r21,p0r:1};
}
/* signed turn: th>0 compression (shock), th<0 expansion */
function turn(M,th,g){
  if(Math.abs(th)<1e-10) return {type:'none',M1:M,M2:M,theta:0,p21:1,T21:1,r21:1,p0r:1,mu1:Math.asin(1/M)};
  if(th>0) return oblique(M,th,g,false);
  const e=pm(M,-th,g); e.theta=th; return e;
}
const valid=w=>w&&(w.type==='shock'||w.type==='exp'||w.type==='none'||w.type==='isen');
/* two adjacent streams (upper stream direction phiU, lower phiL, radians, ccw+) meeting downstream:
   find common direction phi with equal pressure. Upper stream turned by phi-phiU (ccw => compression),
   lower stream turned by phiL-phi (cw => compression). Pressures relative to common reference. */
function slip(MU,pU,phiU,ML,pL,phiL,g){
  const pu=phi=>{const w=turn(MU,phi-phiU,g);return valid(w)?pU*w.p21:NaN;};
  const pl=phi=>{const w=turn(ML,phiL-phi,g);return valid(w)?pL*w.p21:NaN;};
  // bracket: search phi in a range around
  let lo=Math.min(phiU,phiL)-60*Math.PI/180, hi=Math.max(phiU,phiL)+60*Math.PI/180;
  const F=phi=>pu(phi)-pl(phi);
  // shrink to valid region: scan
  const N=600;let prev=null,pphi=null,root=null;
  for(let i=0;i<=N;i++){const phi=lo+(hi-lo)*i/N;const v=F(phi);if(isFinite(v)){if(prev!==null&&prev<=0&&v>=0){root=[pphi,phi];break;}prev=v;pphi=phi;}else{prev=null;}}
  if(!root) return null;
  let [a,b]=root;for(let i=0;i<80;i++){const m=(a+b)/2;if(F(m)<0)a=m;else b=m;}
  const phi=(a+b)/2;
  return {phi,wU:turn(MU,phi-phiU,g),wL:turn(ML,phiL-phi,g),p:pu(phi)};
}
/* ---------- quasi-one-dimensional isentropic flow and nozzle solver ---------- */
const AoAs=(M,g)=>Math.pow(2/(g+1)*(1+(g-1)/2*M*M),(g+1)/(2*(g-1)))/M;
function Mfromarea(ar,g,sup){ // ar=A/A* >=1
  if(ar<=1) return 1;
  let lo,hi;
  if(sup){lo=1;hi=2;while(AoAs(hi,g)<ar)hi*=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(AoAs(m,g)<ar)lo=m;else hi=m;}}
  else{lo=1e-9;hi=1;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(AoAs(m,g)>ar)lo=m;else hi=m;}}
  return (lo+hi)/2;}
const pp0=(M,g)=>Math.pow(1+(g-1)/2*M*M,-g/(g-1));
const TT0=(M,g)=>1/(1+(g-1)/2*M*M);
const rr0=(M,g)=>Math.pow(1+(g-1)/2*M*M,-1/(g-1));
const Mfromp=(r,g)=>Math.sqrt(Math.max(0,2/(g-1)*(Math.pow(r,-(g-1)/g)-1))); // r=p/p0
/* normal shock at Mach M */
function NS(M,g){const n=nsFromMn(M,g);return {M2:n.Mn2,p21:n.p21,T21:n.T21,r21:n.r21,p0r:n.p0r};}
/* Pitot reading p_Pitot/p1: isentropic below M = 1, Rayleigh Pitot formula above */
function pitot(M,g){if(M<=1)return 1/pp0(M,g);const s=M*M;return Math.pow((g+1)*(g+1)*s/(4*g*s-2*(g-1)),g/(g-1))*(1-g+2*g*s)/(g+1);}
const Mstar=(M,g)=>Math.sqrt((g+1)*M*M/(2+(g-1)*M*M));
/* critical back pressures for a CD nozzle with exit/throat area ratio Ae (A_t = A*) */
function critical(Ae,g){
  const Msub=Mfromarea(Ae,g,false), Msup=Mfromarea(Ae,g,true);
  const p1=pp0(Msub,g), p6=pp0(Msup,g), p5=p6*NS(Msup,g).p21;
  return {Msub,Msup,p1,p6,p5};}
/* full nozzle state for back pressure pb (=pb/p0), exit area ratio Ae=Ae/At.
   Returns regime and a function M(A, branch) along the nozzle. */
function nozzle(Ae,pb,g){
  const c=critical(Ae,g), r={Ae,pb,c};
  if(pb>=1){r.regime='none';return r;}
  if(pb>c.p1+1e-12){ // subsonic, not choked
    r.regime='subsonic'; const Me=Mfromp(pb,g); r.Me=Me; r.Astar=Ae/AoAs(Me,g); // A*/At <1? no: A* < At
    r.Mt=Mfromarea(1/r.Astar,g,false); r.mdot=r.Astar; // mdot relative to choked value (A*/At)
    r.pe=pb; return r;}
  r.mdot=1;
  if(pb>c.p5+1e-12){ // shock inside diverging section (or choked subsonic if pb==p1)
    // find shock area As in (1,Ae): exit pressure with shock increases as As decreases
    const pexit=As=>{const Ms=Mfromarea(As,g,true),n=NS(Ms,g),A2s=1/n.p0r,Me=Mfromarea(Ae/A2s,g,false);return n.p0r*pp0(Me,g);};
    let lo=1+1e-9,hi=Ae;
    for(let i=0;i<100;i++){const m=(lo+hi)/2;if(pexit(m)>pb)lo=m;else hi=m;}
    const As=(lo+hi)/2, Ms=Mfromarea(As,g,true), n=NS(Ms,g), A2s=1/n.p0r, Me=Mfromarea(Ae/A2s,g,false);
    Object.assign(r,{regime:As<1+1e-6?'choked-subsonic':'shock-inside',As,Ms,ns:n,A2s,Me,pe:pb,p02:n.p0r});
    return r;}
  r.Me=c.Msup; r.pe=c.p6;
  if(Math.abs(pb-c.p5)<=1e-12){r.regime='shock-exit';return r;}
  if(pb>c.p6+1e-9){ // overexpanded: oblique shocks at the lips
    r.regime='overexpanded';
    const pr=pb/c.p6, Mn=Math.sqrt(1+(g+1)/(2*g)*(pr-1)), b=Math.asin(Math.min(1,Mn/c.Msup));
    r.ob={beta:b,theta:thetaOf(c.Msup,b,g),Mn,pr}; return r;}
  if(pb>=c.p6-1e-9){r.regime='design';return r;}
  r.regime='underexpanded';
  const Mj=Mfromp(pb,g); r.ex={Mj,dnu:nu(Mj,g)-nu(c.Msup,g),mu1:Math.asin(1/c.Msup),mu2:Math.asin(1/Mj)}; return r;
}
/* ---------- conical shock: the Taylor-Maccoll equation for a right circular cone at zero angle of attack ----------
   Everything is constant along rays from the vertex, so the flow depends only on the angle t from the axis. Velocities are in parts of
   the maximum speed: vr along the ray, vt = d(vr)/dt across it, positive away from the axis. The march starts behind an oblique shock
   of angle b and goes toward the axis until vt = 0: that ray is the surface of the cone. Angles in radians.
   Behind a shock that is nearly a Mach wave the velocity changes in a layer about as thin as b - mu (the denominator of tmSlope is then
   close to zero), so the steps start at a small part of b - mu and grow with the distance from the shock. */
function tmSlope(t,vr,vt,g){const a=(g-1)/2*(1-vr*vr-vt*vt);return (vt*vt*vr-a*(2*vr+vt/Math.tan(t)))/(a-vt*vt);}
function tmStep(t,vr,vt,h,g){ // fourth-order Runge-Kutta
  const k1=tmSlope(t,vr,vt,g),v2=vt+h/2*k1,k2=tmSlope(t+h/2,vr+h/2*vt,v2,g),v3=vt+h/2*k2,k3=tmSlope(t+h/2,vr+h/2*v2,v3,g),v4=vt+h*k3,k4=tmSlope(t+h,vr+h*v3,v4,g);
  return [vr+h/6*(vt+2*v2+2*v3+v4),vt+h/6*(k1+2*k2+2*k3+k4)];}
const vOfM=(M,g)=>1/Math.sqrt(1+2/((g-1)*M*M)), MofV=(v,g)=>Math.sqrt(2/(g-1)*v*v/(1-v*v));
/* the cone whose shock has the angle b at Mach M; path = [t, vr, vt] from the shock to the surface when keep is true */
function coneFromBeta(M,b,g,keep){
  const s=shockFromBeta(M,b,g),v=vOfM(s.M2,g);let t=b,vr=v*Math.cos(b-s.theta),vt=-v*Math.sin(b-s.theta);const path=keep?[[t,vr,vt]]:null,e=b-Math.asin(1/M);
  if(e<1e-14)return {beta:b,cone:0,Mc:M,shock:s,path}; // a Mach wave: no cone
  for(let i=0;i<4000;i++){
    let h=-Math.min(b/150,0.02*t,0.08*(b-t)+0.04*e),n=tmStep(t,vr,vt,h,g);
    if(n[1]>=0){let lo=0,hi=h;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(tmStep(t,vr,vt,m,g)[1]<0)lo=m;else hi=m;}n=tmStep(t,vr,vt,hi,g);t+=hi;vr=n[0];vt=0;if(path)path.push([t,vr,0]);break;}
    t+=h;[vr,vt]=n;if(path)path.push([t,vr,vt]);if(t<1e-6)break;}
  return {beta:b,cone:t,Mc:MofV(vr,g),shock:s,path};}
/* [vr, vt] on the ray t of a solution that kept its path */
function coneAt(r,t){const p=r.path;let i=0,j=p.length-1;while(j-i>1){const m=(i+j)>>1;if(p[m][0]>t)i=m;else j=m;}
  const a=p[i],b=p[j],q=b[0]===a[0]?0:Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];}
/* largest cone angle with an attached shock, and its shock angle, by golden-section search */
const coneMaxOf={};
function coneMax(M,g){const key=M+'|'+g;if(coneMaxOf[key])return coneMaxOf[key];
  const q=(Math.sqrt(5)-1)/2,F=b=>coneFromBeta(M,b,g).cone;let a=Math.asin(1/M)+1e-9,b=Math.PI/2-1e-9,c=b-q*(b-a),d=a+q*(b-a),fc=F(c),fd=F(d);
  for(let i=0;i<48;i++){if(fc>fd){b=d;d=c;fd=fc;c=b-q*(b-a);fc=F(c);}else{a=c;c=d;fc=fd;d=a+q*(b-a);fd=F(d);}}
  const o={beta:(a+b)/2,cone:F((a+b)/2)},k=Object.keys(coneMaxOf);if(k.length>400)delete coneMaxOf[k[0]];return (coneMaxOf[key]=o);}
/* all properties from a solution: behind the shock (2) and on the surface (c), in parts of the free stream (1) */
function coneState(r,M,g){const s=r.shock,T=T0T(s.M2,g)/T0T(r.Mc,g),T1=s.T21*T,p1=s.p21*Math.pow(T,g/(g-1));
  return Object.assign(r,{M1:M,Tc1:T1,pc1:p1,rc1:p1/T1,p0r:s.p0r,pc2:p1/s.p21,cp:2/(g*M*M)*(p1-1)});}
/* the shock on a cone of half-angle tc, weak or strong solution; {type:'detached'} when none is attached */
function coneShock(M,tc,g,strong,keep){
  const m=coneMax(M,g);if(tc>m.cone+1e-10)return {type:'detached',M1:M,cone:tc,max:m};
  let lo=strong?m.beta:Math.asin(1/M),hi=strong?Math.PI/2:m.beta;
  for(let i=0;i<46;i++){const b=(lo+hi)/2;if((coneFromBeta(M,b,g).cone<tc)!==!!strong)lo=b;else hi=b;}
  return Object.assign(coneState(coneFromBeta(M,(lo+hi)/2,g,keep),M,g),{type:'cone',max:m});}
/* ---------- flow in a duct of constant area, properties over their values at M = 1 ---------- */
// adiabatic with wall friction (Fanno): 4 f L*/D is the length to M = 1 in diameters, times the Fanning friction factor 4f
function fanno(M,g){const s=M*M,t=(g+1)/(2+(g-1)*s);return {T:t,p:Math.sqrt(t)/M,p0:AoAs(M,g),fL:(1-s)/(g*s)+(g+1)/(2*g)*Math.log((g+1)*s/(2+(g-1)*s))};}
// heat added, no friction (Rayleigh)
function rayleigh(M,g){const s=M*M,p=(1+g)/(1+g*s);return {p,T:s*p*p,T0:2*(1+g)*s/((1+g*s)*(1+g*s))*(1+(g-1)/2*s),p0:p*Math.pow(2/(g+1)*(1+(g-1)/2*s),g/(g-1))};}
return { Ag, AoAs, Mfromarea, Mfromp, MofV, Mofnu, Mstar, NS, T0T, TT0, betaMax, betaSonic, coneAt, coneFromBeta, coneMax, coneMaxOf, coneShock, coneState, critical, nozzle, nsFromMn, nu, numax, oblique, obliqueClosed, p0p, pitot, pm, pp0, rr0, shockFromBeta, slip, thetaMax, thetaOf, tmSlope, tmStep, turn, vOfM, valid, fanno, rayleigh };
})();

/* ---------- hypersonic flow: atmosphere to 84 km, air that dissociates, slender-body shocks, heating of plates, cones and noses ---------- */
/* SI units, angles in radians. Needs gas.js. */
const HYP = (() => {
  const { sqrt, exp, log, sin, cos, tan, PI, min, max, abs, asin } = Math, G = 1.4, RA = 287.053, CP = 3.5 * RA, SB = 5.670374e-8;
  /* U.S. Standard Atmosphere, 1976; h = geopotential altitude in m, up to 84.852 km. No change of the composition. */
  const LAY = [[0, 288.15, -0.0065], [11e3, 216.65, 0], [20e3, 216.65, 0.001], [32e3, 228.65, 0.0028], [47e3, 270.65, 0], [51e3, 270.65, -0.0028], [71e3, 214.65, -0.002]], P0 = [101325], law = (i, h) => { const [h0, T, L] = LAY[i], d = h - h0; return L ? (1 + L * d / T) ** (-9.80665 / (RA * L)) : exp(-9.80665 * d / (RA * T)); };
  for (let i = 1; i < LAY.length; i++) P0[i] = P0[i - 1] * law(i - 1, LAY[i][0]);
  const mu = T => 1.458e-6 * T ** 1.5 / (T + 110.4), sound = T => sqrt(G * RA * T);
  function air(h) { let i = 0; while (i < LAY.length - 1 && h > LAY[i + 1][0]) i++; const [h0, T0, L] = LAY[i], T = T0 + L * (h - h0), p = P0[i] * law(i, h), rho = p / (RA * T); return { h, T, p, rho, a: sound(T), mu: mu(T) }; }
  const altitude = (M, q) => { let a = 0, b = 84e3; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (0.7 * air(c).p * M * M > q) a = c; else b = c; } return a; };     // where the dynamic pressure is q at the Mach number M

  /* ---------- slender wedge at high Mach number, K = M theta ---------- */
  const Kbeta = K => (G + 1) / 4 + sqrt(((G + 1) / 4) ** 2 + 1 / (K * K)), Kcp = K => 2 * Kbeta(K);                  // beta/theta and Cp/theta²; both follow from the limit M >> 1, theta << 1
  const Kexp = K => (K >= 2 / (G - 1) ? 2 / (G * K * K) : 2 / (G * K * K) * (1 - (1 - (G - 1) / 2 * K) ** (2 * G / (G - 1))));     // -Cp/theta² behind an expansion
  // flat plate at the angle a: the exact pressures of shock and expansion
  function plate(M, a) { const s = GAS.oblique(M, a, G, false), e = GAS.pm(M, a, G); if (s.type !== 'shock') return null; const q = 2 / (G * M * M), up = e.p21 == null ? 0 : e.p21; return { low: q * (s.p21 - 1), up: q * (up - 1), cn: q * (s.p21 - up) }; }

  /* ---------- air in chemical equilibrium: N2, O2, NO, N, O ----------
     Partition functions of rigid rotators and harmonic oscillators with the lowest electronic levels; constants from Vincenti and Kruger (1965).
     No ions, so not for more than about 9000 K. Fractions of the atoms: 21% oxygen, 79% nitrogen; argon is left out. */
  const kB = 1.380649e-23, hP = 6.62607015e-34, NA = 6.02214076e23, RU = kB * NA, SP = {
    N2: { m: 28.0134, r: 2.88, v: 3390, s: 2, g: [[1, 0]], f: 0 }, O2: { m: 31.9988, r: 2.07, v: 2270, s: 2, g: [[3, 0], [2, 11390], [1, 18990]], f: 0 }, NO: { m: 30.0061, r: 2.44, v: 2740, s: 1, g: [[2, 0], [2, 174]], f: (59500 + 113000) / 2 - 75500 },
    N: { m: 14.0067, g: [[4, 0], [10, 27700], [6, 41500]], f: 56500 }, O: { m: 15.9994, g: [[5, 0], [3, 228], [1, 326], [5, 22800], [1, 48600]], f: 29750 } }, NAME = Object.keys(SP);
  const el = (s, T) => { let q = 0, e = 0; for (const [g, t] of s.g) { const x = g * exp(-t / T); q += x; e += t * x; } return [q, e / q]; };
  const qs = (n, T) => { const s = SP[n], m = s.m * 1e-3 / NA; return (2 * PI * m * kB * T / (hP * hP)) ** 1.5 * kB * T * el(s, T)[0] * (s.v ? T / (s.s * s.r) / (1 - exp(-s.v / T)) : 1); };           // times 1/p: particles per state, in Pa
  const hs = (n, T) => { const s = SP[n]; return RU * (2.5 * T + el(s, T)[1] + s.f + (s.v ? T + s.v / (exp(s.v / T) - 1) : 0)); };                    // J/mol, zero for N2 and O2 at 0 K
  function mix(T, p) {
    const KO = qs('O', T) ** 2 / qs('O2', T) * exp(-59500 / T), KN = qs('N', T) ** 2 / qs('N2', T) * exp(-113000 / T), KX = qs('N', T) * qs('O', T) / qs('NO', T) * exp(-75500 / T);
    // unknown: x = sqrt(p_O2), y = sqrt(p_N2); atoms in the ratio 21:79 and the sum of the partial pressures
    const sO = sqrt(KO), sN = sqrt(KN), kx = sO * sN / KX, w = 79 / 21, yOf = x => { const b = sN + kx * x * (1 - w), c = w * (2 * x * x + sO * x), d = sqrt(b * b + 8 * c); return b > 0 ? 2 * c / (b + d) : (d - b) / 4; };
    let lo = 0, hi = sqrt(p); for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2, y = yOf(x); if (x * x + y * y + sO * x + sN * y + kx * x * y > p) hi = x; else lo = x; } const x = (lo + hi) / 2, y = yOf(x), P = { N2: y * y, O2: x * x, NO: kx * x * y, N: sN * y, O: sO * x }; let m = 0, h = 0; for (const n of NAME) { m += P[n] / p * SP[n].m * 1e-3; h += P[n] / p * hs(n, T); }
    return { T, p, x: Object.fromEntries(NAME.map(n => [n, P[n] / p])), W: m, h: h / m, rho: p * m / (RU * T), z: (0.21 * SP.O2.m + 0.79 * SP.N2.m) * 1e-3 / m };
  }
  const T_of = (h, p) => { let a = 100, b = 15000; for (let i = 0; i < 45; i++) { const c = (a + b) / 2; if (mix(c, p).h > h) b = c; else a = c; } return (a + b) / 2; }, seen = {};
  // normal shock into air of the state { T, p, rho } at the speed u, with equilibrium behind it
  function hot(u, s) { const id = [u, s.T, s.p].join(); if (seen[id]) return seen[id]; const h1 = mix(s.T, s.p).h, r1 = mix(s.T, s.p).rho; let e = 0.1, m; for (let i = 0; i < 40; i++) { const p2 = s.p + r1 * u * u * (1 - e), h2 = h1 + u * u / 2 * (1 - e * e); m = mix(T_of(h2, p2), p2); const n = r1 / m.rho; if (abs(n - e) < 1e-7) break; e = n; } return (seen[id] = { ...m, e, ratio: 1 / e }); }

  /* ---------- heating ----------
     Reference temperature (E. R. G. Eckert): the formulas of a constant-density layer with the properties of air at T* */
  const Tref = (Te, Tw, Taw) => 0.5 * (Te + Tw) + 0.22 * (Taw - Te);
  /* heat flux and friction at the distance x on a plate (cone = false) or a sharp cone; e = { T, p, u } at the edge */
  function panel(e, x, Tw, { cone = false, turb = false, Pr = 0.72 } = {}) {
    const r = turb ? Pr ** (1 / 3) : sqrt(Pr), Taw = e.T + r * e.u * e.u / (2 * CP), Ts = Tref(e.T, Tw, Taw), rs = e.p / (RA * Ts), Re = rs * e.u * x / mu(Ts), cf = (turb ? 0.0592 * Re ** -0.2 : 0.664 / sqrt(Re)) * (cone ? (turb ? 1.176 : sqrt(3)) : 1), St = cf / 2 * Pr ** (-2 / 3);
    return { Taw, Ts, Re, cf, St, q: St * rs * e.u * CP * (Taw - Tw), tau: cf / 2 * rs * e.u * e.u };
  }
  // wall temperature at which the heat brought by the air equals the heat radiated
  const glow = (q, eps = 0.85, T0 = 0) => { let a = 50, b = 8000; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (q(c) > eps * SB * (c ** 4 - T0 ** 4)) a = c; else b = c; } return a; };
  // stagnation point of a sphere: Sutton and Graves with the enthalpies of a perfect gas; SI
  const nose = (s, u, R, Tw = 300) => 1.7415e-4 * sqrt(s.rho / R) * u ** 3 * max(0, 1 - CP * Tw / (CP * s.T + u * u / 2));
  // the state at the edge of the layer on a wedge of the angle t in flight at the Mach number M and the altitude h
  function edge(M, h, t = 0) { const a = air(h), w = t > 1e-6 ? GAS.oblique(M, t, G, false) : { p21: 1, T21: 1, M2: M }; if (w.type === 'detached') return null; const T = a.T * w.T21; return { T, p: a.p * w.p21, M: w.M2, u: w.M2 * sound(T), a, V: M * a.a }; }
  /* pressure on a plate whose boundary layer pushes the stream away: tangent wedge on the displacement thickness, d = D sqrt(int P dx)/P
     with the coefficient D of a layer at constant pressure. x and d in nu/u (x is a Reynolds number); returns [x, P] */
  function push(M, D, x0, x1, n = 240) {
    const out = [], wedgeP = K => 1 + G * (G + 1) / 4 * K * K + G * K * sqrt(((G + 1) / 4) ** 2 * K * K + 1);
    // start in the strong limit P = a/sqrt(x), then march in log x: d' from P, P' from d = D sqrt(I)/P
    const a0 = sqrt(G * (G + 1) / 2 * 9 / 8) * M * D, KofP = P => { let a = 0, b = 1e4; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (wedgeP(c) < P) a = c; else b = c; } return a; }; let x = x0 / 50, P = max(1.0001, wedgeP(M * 0.75 * D * sqrt(2 / a0) * x ** -0.25)), I = 2 * a0 * sqrt(x); const N = n * 8, r = (x1 / x) ** (1 / N);
    for (let i = 0; i <= N; i++) { if (x >= x0) out.push([x, P]); const f = (x, P, I) => { const d = D * sqrt(I) / P, s = KofP(P) / M; return [P * (P / (2 * I) - s / d), P]; }, h = x * (r - 1), k = f(x, P, I), m = f(x + h / 2, max(1, P + h / 2 * k[0]), I + h / 2 * k[1]); P = max(1, P + h * m[0]); I += h * m[1]; x += h; } return out;
  }
  return { edge, push, G, RA, CP, SB, air, altitude, mu, sound, Kbeta, Kcp, Kexp, plate, mix, hot, T_of, Tref, panel, glow, nose, SP: NAME };
})();

/* ---------- laminar layers at high Mach number and the growth of their waves ---------- */
/* Lengths in l = sqrt(nu_e x/u_e), speeds in u_e, temperatures in T_e, pressure in rho_e u_e², R = sqrt(Re_x). A calorically perfect gas with
   gamma = 1.4 and Pr = 0.72 (or as given), viscosity after Sutherland, no pressure gradient, no dissociation. Complex numbers are pairs [re, im].
   layer({ M, Te, tw, Pr })     the similar solution; tw = wall temperature / recovery temperature, or null for an insulated wall
   wave(L, { R, al, be, om, por, a }) the function that vanishes for a wave exp(i(al x + be z - om t)) of the layer L
   space(L, { R, om, be, por }, guess)  the complex al of a wave with the real frequency om; it grows by exp(-al_i x)
   time(L, { R, al, be, por }, guess)   the complex om of a wave with the real wave number al
   Method: the linear equations as a system of first order, z' = A z with z = (a, b), a = (u, v, T[, w]), b = (u', p, T'[, w']). The solutions that
   decay outside satisfy a = S b. The matrix S follows from a Riccati equation from the edge to the wall, where det(S - K) = 0; K holds the
   admittance of a porous wall and is zero for a solid one. */
const MACK = (() => {
  const { sqrt, hypot, abs, exp, log, min, max, ceil, round, PI } = Math, G = 1.4;
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cs = (a, b) => [a[0] - b[0], a[1] - b[1]], ca = (a, b) => [a[0] + b[0], a[1] + b[1]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, k_ = (s, a) => [s * a[0], s * a[1]];
  const root = z => { const r = hypot(z[0], z[1]), a = sqrt(max(0, (r + z[0]) / 2)), b = sqrt(max(0, (r - z[0]) / 2)); return [a, z[1] < 0 ? -b : b]; };       // real part >= 0

  /* ---------- the layer: (C f'')' + f f'' = 0, (C g'/Pr)' + f g' + C (gamma - 1) M² f''² = 0, C = rho mu/(rho_e mu_e), d eta = rho dy/(rho_e l sqrt 2) ---------- */
  const memo = {};
  function layer({ M, Te = 60, tw = null, Pr = 0.72, S = 110.4 }) {
    const id = [M, Te, tw, Pr, S].join(); if (memo[id]) return memo[id];
    const s = S / Te, mu = T => T ** 1.5 * (1 + s) / (T + s), dmu = T => mu(T) * (1.5 / T - 1 / (T + s)), d2mu = T => { const q = 1.5 / T - 1 / (T + s); return mu(T) * (q * q - 1.5 / (T * T) + 1 / ((T + s) * (T + s))); }, e = (G - 1) * M * M;
    // y = [y/l, f, u, C u', T, C T'/Pr] in eta
    const rate = y => { const T = max(0.05, y[4]), C = mu(T) / T, w = y[3] / C, h = y[5] * Pr / C; return [T * Math.SQRT2, y[2], w, -y[1] * w, h, -y[1] * h - e * C * w * w]; };
    const N = 2400, top = 9, h = top / N, go = (y, k, c) => y.map((v, i) => v + c * k[i]);
    const march = (a, Tw, q, keep) => { let y = [0, 0, 0, a, Tw, q]; const l = [y]; for (let i = 0; i < N; i++) { const k = rate(y), m = rate(go(y, k, h / 2)), n = rate(go(y, m, h / 2)), p = rate(go(y, n, h)); y = y.map((v, j) => v + h / 6 * (k[j] + 2 * m[j] + 2 * n[j] + p[j])); if (keep) l.push(y); } return keep ? l : y; };
    // two unknowns at the wall: the shear, and the temperature (insulated) or the heat flux (given temperature); Newton with differences
    const run = (tw) => { const Trec = 1 + sqrt(Pr) * e / 2; let Tad = null, x; if (tw != null) Tad = run(null).Tw; const F = (x, keep) => march(x[0], tw == null ? x[1] : tw * Tad, tw == null ? 0 : x[1], keep), err = x => { const y = F(x); return [y[2] - 1, y[4] - 1]; }; x = tw == null ? [0.47, Trec] : [0.47, 0.47 * (1 - tw) * (Tad)];
      for (let i = 0; i < 60; i++) { const r = err(x), d = 1e-6, a = err([x[0] + d, x[1]]), b = err([x[0], x[1] + d]), j = [(a[0] - r[0]) / d, (b[0] - r[0]) / d, (a[1] - r[1]) / d, (b[1] - r[1]) / d], D = j[0] * j[3] - j[1] * j[2]; let s0 = (r[0] * j[3] - r[1] * j[1]) / D, s1 = (r[1] * j[0] - r[0] * j[2]) / D; const f = min(1, 0.2 / max(1e-9, abs(s0)), max(0.3, 0.3 * abs(x[1])) / max(1e-9, abs(s1))); x = [max(0.02, x[0] - f * s0), x[1] - f * s1]; if (abs(s0) + abs(s1) < 1e-11) break; }
      return { x, l: F(x, true), Tw: tw == null ? x[1] : tw * Tad, Tad: Tad == null ? x[1] : Tad }; };
    const q = run(tw), raw = q.l;
    // derivatives in y from the equations: d/dy = d/d eta/(T sqrt 2)
    const table = raw.map(y => { const T = y[4], C = mu(T) / T, w = y[3] / C, g = y[5] * Pr / C, c1 = dmu(T) / T - mu(T) / (T * T), Cy = c1 * g, w1 = (-y[1] * w - Cy * w) / C, g1 = Pr / C * (-y[1] * g - e * C * w * w) - Cy * g / C, k = 1 / (T * Math.SQRT2); return [y[0], y[2], w * k, k * k * (w1 - w * g / T), T, g * k, k * k * (g1 - g * g / T)]; });
    const at = (y, i0 = 0) => { let i = i0; while (i < table.length - 2 && table[i + 1][0] < y) i++; const a = table[i], b = table[i + 1], d = b[0] - a[0], t = min(1.5, (y - a[0]) / d), H = (p, dp, q, dq) => (1 + 2 * t) * (1 - t) ** 2 * p + t * (1 - t) ** 2 * d * dp + t * t * (3 - 2 * t) * q + t * t * (t - 1) * d * dq; if (y >= table[table.length - 1][0]) return { i, v: [1, 0, 0, 1, 0, 0] }; return { i, v: [H(a[1], a[2], b[1], b[2]), H(a[2], a[3], b[2], b[3]), a[3] + t * (b[3] - a[3]), H(a[4], a[5], b[4], b[5]), H(a[5], a[6], b[5], b[6]), a[6] + t * (b[6] - a[6])] }; };
    let edge = 0, th = 0, ds = 0; for (let i = 1; i < table.length; i++) { const a = table[i - 1], b = table[i], d = b[0] - a[0]; if (b[1] < 0.99) edge = b[0]; ds += d * (1 - (a[1] / a[4] + b[1] / b[4]) / 2); th += d / 2 * (a[1] * (1 - a[1]) / a[4] + b[1] * (1 - b[1]) / b[4]); }
    return (memo[id] = { M, Te, Pr, e, mu, dmu, d2mu, table, at: y => at(y).v, look: at, Tw: q.Tw, Tad: q.Tad, delta: edge, theta: th, dstar: ds, cf: 2 * mu(q.Tw) * table[0][2], grid: {} });    // cf = this / R
  }
  // values of the layer at the points of the integration, from the edge to the wall, half steps included. The steps are shorter near the wall
  function grid(L, n) {
    if (L.grid[n]) return L.grid[n]; const top = 1.35 * L.delta + 3, r = 3.2, Y = [], out = []; let i = 0;
    for (let k = 0; k <= 2 * n; k++) { const t = k / (2 * n); Y.push(top * (Math.exp(r * t * 0.6) - 1) / (Math.exp(r * 0.6) - 1)); }
    for (const y of Y) { const q = L.look(y, i); i = q.i; const [U, U1, U2, T, T1, T2] = q.v, m = L.mu(T), d = L.dmu(T), dd = L.d2mu(T); out.push({ y, U, U1, U2, T, T1, T2, m, d, dd }); }
    return (L.grid[n] = out);
  }
  /* the matrix A at one point as [re, im], rows for a' and b' of 2n numbers each. n = 3 for waves along the stream, 4 with w. Written out in real
     numbers, because the figures need thousands of these */
  function system(L, g, R, al, be, om, n, A) {
    const { U, U1, U2, T, T1, T2, m, d, dd } = g, N = 2 * n, ar = A[0], ai = A[1], uy = n * N, py = (n + 1) * N, ty = (n + 2) * N, wy = (n + 3) * N, vy = N, tt = 2 * N; ar.fill(0); ai.fill(0);
    const iar = -al[1], iai = al[0], xr = iar * U + om[1], xi = iai * U - om[0], kr = al[0] * al[0] - al[1] * al[1] + be * be, ki = 2 * al[0] * al[1], gm = G * L.M * L.M, e = L.e, my = d * T1, P = L.Pr, f = R / m, ft = f / T, t3 = -1 / 3;
    // v' = D - i al u - i be w, D = Dv v + Dp p + Dt T' (the divergence)
    const Dv = T1 / T, pr = -gm * xr, pi = -gm * xi, tr = xr / T, ti = xi / T;
    ar[n] = 1; ar[tt + n + 2] = 1; ar[vy] = -iar; ai[vy] = -iai; ar[vy + 1] = Dv; ar[vy + 2] = tr; ai[vy + 2] = ti; ar[vy + n + 1] = pr; ai[vy + n + 1] = pi; if (n > 3) { ar[3 * N + n + 3] = 1; ai[vy + 3] = -be; }
    const tauy = dd * T1 * U1 + d * U2, tau = d * U1, mm = my / m;
    ar[uy] = ft * xr + kr; ai[uy] = ft * xi + ki; ar[uy + 1] = ft * U1 - mm * iar + t3 * iar * Dv; ai[uy + 1] = -mm * iai + t3 * iai * Dv; ar[uy + 2] = -tauy / m + t3 * (iar * tr - iai * ti); ai[uy + 2] = t3 * (iar * ti + iai * tr); ar[uy + n] = -mm; ar[uy + n + 1] = f * iar + t3 * (iar * pr - iai * pi); ai[uy + n + 1] = f * iai + t3 * (iar * pi + iai * pr); ar[uy + n + 2] = -tau / m;
    if (n > 3) { ar[wy + 3] = ft * xr + kr; ai[wy + 3] = ft * xi + ki; ai[wy + 1] = -mm * be + t3 * be * Dv; ar[wy + 2] = -t3 * be * ti; ai[wy + 2] = t3 * be * tr; ar[wy + n + 1] = -t3 * be * pi; ai[wy + n + 1] = f * be + t3 * be * pr; ar[wy + n + 3] = -mm; }
    ar[ty] = 0; ar[ty + 1] = P * ft * T1 - 2 * P * e * U1 * iar; ai[ty + 1] = -2 * P * e * U1 * iai; ar[ty + 2] = P * ft * xr + kr - P * e * d * U1 * U1 / m - (dd * T1 * T1 + d * T2) / m; ai[ty + 2] = P * ft * xi + ki; ar[ty + n] = -2 * P * e * U1; ar[ty + n + 1] = -P * f * e * xr; ai[ty + n + 1] = -P * f * e * xi; ar[ty + n + 2] = -(my + d * T1) / m;
    // p': the terms with p' on the right go to the left as the factor q
    const c = 4 * m / (3 * R), qr = 1 + c * gm * xr, qi = c * gm * xi, q2 = qr * qr + qi * qi, yr = U1 * iar, yi = U1 * iai, vv = c * T1 / T + 2 * my / R, lam = -2 / 3 * my / R, r = Array(N).fill(0), s = Array(N).fill(0);
    r[1] = -xr / T - m / R * kr + c * (T2 / T - T1 * T1 / (T * T)) + lam * Dv; s[1] = -xi / T - m / R * ki; r[n] = -m / R * iar; s[n] = -m / R * iai; r[2] = tau / R * iar + c * (yr / T - T1 * xr / (T * T)) + lam * tr; s[2] = tau / R * iai + c * (yi / T - T1 * xi / (T * T)) + lam * ti; if (n > 3) s[n + 3] = -m / R * be; r[n + 1] = -c * gm * yr + lam * pr; s[n + 1] = -c * gm * yi + lam * pi; r[n + 2] = c / T * xr; s[n + 2] = c / T * xi;
    for (let j = 0; j < N; j++) { const x = r[j] + vv * ar[vy + j], y = s[j] + vv * ai[vy + j]; ar[py + j] = (x * qr + y * qi) / q2; ai[py + j] = (y * qr - x * qi) / q2; } return A;
  }
  // the start in the uniform stream: a = S b from the solutions that decay, one of vorticity (two for oblique waves), two of pressure and temperature
  function start(L, R, al, be, om, n) {
    const xi = cs([-al[1], al[0]], [-om[1], om[0]]), k2 = ca(cm(al, al), [be * be, 0]), gm = G * L.M * L.M, e = 1 / (R * L.Pr), k = 4 / (3 * R), ia = [-al[1], al[0]], x2 = cm(xi, xi), x3 = cm(x2, xi), P = ca([1, 0], k_(gm * k, xi)), Q = k_(-gm, x2), a = k_(-e, P), b = cs(cs(cm(P, xi), k_(e, Q)), k_(L.e * k, x2)), c = k_(-L.M * L.M, x3), disc = root(cs(cm(b, b), k_(4, cm(a, c)))), l1 = cd(cs(k_(-1, b), disc), k_(2, a)), l2 = cd(ca(k_(-1, b), disc), k_(2, a)), cols = [];
    const lamv = k_(-1, root(ca(k2, k_(R, xi)))); // vorticity: u and v with no divergence and no pressure
    cols.push({ a: [k_(-1, cd(lamv, ia)), [1, 0], [0, 0], [0, 0]], b: [k_(-1, cm(lamv, cd(lamv, ia))), [0, 0], [0, 0], [0, 0]] }); if (n > 3) cols.push({ a: [k_(-be, cd([1, 0], al)), [0, 0], [0, 0], [1, 0]], b: [k_(-be, cd(lamv, al)), [0, 0], [0, 0], lamv] });
    for (const l of [l1, l2]) { const la = k_(-1, root(ca(k2, l))), p = cs(k_(k, l), xi), T = cd(k_(L.e, cm(xi, p)), cs(xi, k_(e, l))); cols.push({ a: [ia, la, T, [0, be]], b: [cm(la, ia), p, cm(la, T), cm(la, [0, be])] }); }
    const X = Array.from({ length: n }, (_, i) => cols.map(q => q.a[i])), B = Array.from({ length: n }, (_, i) => cols.map(q => q.b[i])); return right(X, B, n);
  }
  // X B^-1
  function right(X, B, n) { const M = Array.from({ length: n }, (_, i) => [...B.map(r => r[i]), ...X.map(r => r[i])]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (hypot(...M[r][i]) > hypot(...M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; for (let j = 2 * n - 1; j >= i; j--) M[i][j] = cd(M[i][j], M[i][i]); for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i]; if (f[0] || f[1]) for (let j = i; j < 2 * n; j++) M[r][j] = cs(M[r][j], cm(f, M[i][j])); } } return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => M[j][n + i])); }
  const det = (M, n) => { const A = M.map(r => r.slice()); let D = [1, 0]; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (hypot(...A[r][i]) > hypot(...A[p][i])) p = r; if (p !== i) { [A[i], A[p]] = [A[p], A[i]]; D = k_(-1, D); } D = cm(D, A[i][i]); for (let r = i + 1; r < n; r++) { const f = cd(A[r][i], A[i][i]); for (let j = i; j < n; j++) A[r][j] = cs(A[r][j], cm(f, A[i][j])); } } return D; };
  /* S' = A12 + A11 S - S A22 - S A21 S, on flat arrays of real and imaginary parts */
  const pair = n => [new Float64Array(n), new Float64Array(n)];
  function slope([ar, ai], sr, si, n, or, oi, wr, wi) {
    const N = 2 * n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = ar[N * (n + i) + n + j], q = ai[N * (n + i) + n + j]; for (let k = 0; k < n; k++) { const x = ar[N * (n + i) + k], y = ai[N * (n + i) + k], u = sr[n * k + j], v = si[n * k + j]; r += x * u - y * v; q += x * v + y * u; } wr[n * i + j] = r; wi[n * i + j] = q; }      // A22 + A21 S
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = ar[N * i + n + j], q = ai[N * i + n + j]; for (let k = 0; k < n; k++) { let x = ar[N * i + k], y = ai[N * i + k], u = sr[n * k + j], v = si[n * k + j]; r += x * u - y * v; q += x * v + y * u; x = sr[n * i + k]; y = si[n * i + k]; u = wr[n * k + j]; v = wi[n * k + j]; r -= x * u - y * v; q -= x * v + y * u; } or[n * i + j] = r; oi[n * i + j] = q; }
  }
  function toWall(L, { R, al, be = 0, om, steps = 0 }, keep) {
    const n = be ? 4 : 3, m = steps || min(700, max(200, ceil(6 * sqrt(R)))), g = grid(L, m), S0 = start(L, R, al, be, om, n), nn = n * n, N2 = 4 * nn, [sr, si] = pair(nn); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { sr[n * i + j] = S0[i][j][0]; si[n * i + j] = S0[i][j][1]; }
    const K = [0, 1, 2, 3].map(() => pair(nn)), [tr, ti] = pair(nn), [wr, wi] = pair(nn), rows = [], Am = pair(N2), to = (k, h) => { for (let j = 0; j < nn; j++) { tr[j] = sr[j] + h * k[0][j]; ti[j] = si[j] + h * k[1][j]; } }, save = (i, A) => rows.push({ y: g[2 * i].y, A: A.map(q => q.slice()), sr: sr.slice(), si: si.slice() }); let A = system(L, g[2 * m], R, al, be, om, n, pair(N2)), Ae = pair(N2); if (keep) save(m, A);
    for (let i = m; i > 0; i--) { const h = g[2 * i - 2].y - g[2 * i].y; system(L, midpoint(L, g, i), R, al, be, om, n, Am); system(L, g[2 * i - 2], R, al, be, om, n, Ae); slope(A, sr, si, n, ...K[0], wr, wi); to(K[0], h / 2); slope(Am, tr, ti, n, ...K[1], wr, wi); to(K[1], h / 2); slope(Am, tr, ti, n, ...K[2], wr, wi); to(K[2], h); slope(Ae, tr, ti, n, ...K[3], wr, wi); for (let q = 0; q < 2; q++) { const S = q ? si : sr; for (let j = 0; j < nn; j++) S[j] += h / 6 * (K[0][q][j] + 2 * K[1][q][j] + 2 * K[2][q][j] + K[3][q][j]); } [A, Ae] = [Ae, A]; if (keep) save(i - 1, A); }
    return { n, sr, si, rows };
  }
  // the exact middle of a step in y (the table of half steps is stretched, so its odd points are not the middle)
  function midpoint(L, g, i) { const c = g.mid || (g.mid = []); if (c[i]) return c[i]; const y = (g[2 * i].y + g[2 * i - 2].y) / 2, [U, U1, U2, T, T1, T2] = L.at(y); return (c[i] = { y, U, U1, U2, T, T1, T2, m: L.mu(T), d: L.dmu(T), dd: L.d2mu(T) }); }
  const wall = (L, q) => (q.por ? pores(L, q) : { A: [0, 0], B: [0, 0] });
  function wave(L, q) { const { n, sr, si } = toWall(L, q), K = wall(L, q), M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [sr[n * i + j], si[n * i + j]])); M[1][1] = cs(M[1][1], K.A); M[2][1] = cs(M[2][1], K.B); return det(M, n); }
  /* a wall with blind round holes: v = A p and T = B p at the wall. por = { phi: open share of the area, r: radius, h: depth }, lengths in l.
     After Fedorov, Malmuth, Rasheed and Hornung (2001): sound in a narrow tube with friction and heat at its wall (Zwikker and Kosten) */
  function pores(L, { R, om, por }) {
    const Tw = L.Tw, rho = 1 / Tw, mu = L.mu(Tw), i = [0, 1], kv = root(cm([0, -rho * R / mu * por.r * por.r], om)), kt = k_(sqrt(L.Pr), kv);   // sqrt(-i om rho R/mu) r
    const F = z => { const q = ratio(z); return k_(2, cd(q, z)); };          // 2 I1(z)/(z I0(z))
    const fv = F(kv), ft = F(kt), Z = cd([rho, 0], cs([1, 0], fv)), Y = k_(L.M * L.M, ca([1, 0], k_(G - 1, ft)));      // series: -i om Z, shunt: -i om Y (p in rho_e u_e²)
    const Lam = root(cm(cm(cm([-1, 0], cm(om, om)), Z), Y)), Z0 = root(cd(Z, Y)), th = tanh(k_(por.h, Lam)), s = cd(cm(cm([0, -1], om), Z), Lam), Zc = s[0] < 0 ? k_(-1, s) : s; void Z0; void i;
    return { A: k_(-por.phi, cd(sg(s, th), Zc)), B: [0, 0] };
    function sg(s, th) { return s[0] < 0 ? k_(-1, th) : th; }
  }
  const cexp = z => { const e = exp(z[0]); return [e * Math.cos(z[1]), e * Math.sin(z[1])]; }, tanh = z => { if (z[0] > 18) return [1, 0]; const a = cexp(z), b = cexp(k_(-1, z)); return cd(cs(a, b), ca(a, b)); };
  // I1(z)/I0(z) by a continued fraction from below: I_{n+1}/I_n = 1/(2(n + 1)/z + I_{n+2}/I_{n+1})
  const ratio = z => { let r = [0, 0]; for (let n = 30 + ceil(hypot(...z)); n >= 0; n--) r = cd([1, 0], ca(k_(2 * (n + 1), cd([1, 0], z)), r)); return r; };
  // secant iteration in the complex plane
  function find(f, x0, x1, tol = 1e-9) { let a = x0, b = x1, fa = f(a), fb = f(b); for (let i = 0; i < 25; i++) { const d = cs(fb, fa); if (!(hypot(...d) > 0)) break; let s = cm(fb, cd(cs(b, a), d)); const big = hypot(...s), lim = 0.12 * hypot(...b); if (big > lim) s = k_(lim / big, s); a = b; fa = fb; b = cs(b, s); if (big < tol) return b; fb = f(b); if (!isFinite(fb[0])) return null; } return null; }
  const space = (L, q, guess) => find(al => wave(L, { ...q, al, om: [q.om, 0] }), guess, [guess[0] * 1.001, guess[1] - 2e-5]);
  const time = (L, q, guess) => find(om => wave(L, { ...q, al: [q.al, 0], om }), guess, [guess[0] * 1.001, guess[1] + 2e-5]);
  /* the shape of a wave: amplitudes at the points of the integration, the pressure at the wall set to 1 */
  function shape(L, q) {
    const { n, sr, si, rows } = toWall(L, q, true), K = wall(L, q), M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [sr[n * i + j], si[n * i + j]])); M[1][1] = cs(M[1][1], K.A); M[2][1] = cs(M[2][1], K.B);
    // b at the wall: null vector with p = 1, from the first and third (and fourth) rows
    const id = [0, 2, 3].slice(0, n - 1), E = id.map(r => [...id.map(c => M[r][c]), k_(-1, M[r][1])]), m = n - 1; for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (hypot(...E[r][i]) > hypot(...E[p][i])) p = r; [E[i], E[p]] = [E[p], E[i]]; for (let j = m; j >= i; j--) E[i][j] = cd(E[i][j], E[i][i]); for (let r = 0; r < m; r++) if (r !== i) { const f = E[r][i]; for (let j = i; j <= m; j++) E[r][j] = cs(E[r][j], cm(f, E[i][j])); } }
    let b = Array(n); b[1] = [1, 0]; id.forEach((c, k) => { b[c] = E[k][m]; }); const out = [], rowsUp = rows.reverse(), N = 2 * n, S = (r, i, j) => [r.sr[n * i + j], r.si[n * i + j]], aOf = (r, b) => b.map((_, i) => b.reduce((s, x, j) => ca(s, cm(S(r, i, j), x)), [0, 0])), dOf = (r, b) => { const a = aOf(r, b), [ar, ai] = r.A; return b.map((_, i) => { let s = [0, 0]; for (let j = 0; j < n; j++) { s = ca(s, cm([ar[N * (n + i) + j], ai[N * (n + i) + j]], a[j])); s = ca(s, cm([ar[N * (n + i) + n + j], ai[N * (n + i) + n + j]], b[j])); } return s; }); };
    rowsUp.forEach((r, i) => { const a = aOf(r, b); out.push({ y: r.y, u: a[0], v: a[1], T: a[2], p: b[1] }); const s = rowsUp[i + 1]; if (s) { const h = s.y - r.y, k1 = dOf(r, b), e = b.map((x, j) => ca(x, k_(h, k1[j]))), k2 = dOf(s, e); b = b.map((x, j) => ca(x, k_(h / 2, ca(k1[j], k2[j])))); } }); return out;
  }
  return { G, layer, wave, space, time, shape, pores, find, grid, cx: { cm, cs, ca, cd, root } };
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

/* Figures of the section on aerodynamic heating. Uses fig.js (FIG), gas.js (GAS), hyper.js (HYP) and mack.js (MACK). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sqrt, log10, min, max } = Math, mid = { at: 'middle' };
  const key = (x, y, c, t, dash = '') => line([x, y - 4], [x + 24, y - 4], c, 2.4, dash) + text([x + 30, y], t, { cls: 'axlab', halo: true });
  const skin = (e, x, o, eps = 0.85) => HYP.glow(T => HYP.panel(e, x, T, o).q, eps), noseT = (e, R, eps = 0.85) => HYP.glow(T => HYP.nose(e.a, e.V, R, T), eps);

  /* ---------- where the heat arrives ---------- */
  add('places', { w: 704, h: 300, label: 'A slender vehicle at Mach 7 and 28 kilometers. Below it the heat flux to a wall of 1000 kelvin along the lower side: very high at the nose with a radius of 5 millimeters, falling with distance in the laminar layer, and rising by a factor of about six where the layer becomes turbulent at 1.5 meters.', draw() {
    const e = HYP.edge(7, 28e3, 5 * PI / 180), G = frame({ x0: 70, y0: 112, w: 600, h: 142, xmin: 0, xmax: 4, ymin: 0, ymax: 5, xt: range(0, 4, 1), yt: [0, 1, 2, 3, 4], fy: v => ['1', '10', '100', '1000', '10⁴'][v], xlab: 'distance from the nose, m', ylab: 'heat flux, kW/m²', dx: 46 }), q = (x, turb) => log10(HYP.panel(e, x, 1000, { turb }).q / 1000), xt = 1.5, X = G.X; let s = G.svg;
    s += area([[X(0), 44], [X(1.2), 22], [X(3.4), 22], [X(3.62), 6], [X(3.95), 6], [X(4), 64], [X(4), 70]], 'soft', 'body', 2.2); s += arrow([18, 44], [60, 44], 'stream', 2.4) + text([X(2.7), 42], 'Mach 7, 28 km, lower side at 5°', mid);
    const n = log10(HYP.nose(e.a, e.V, 0.005, 1000) / 1000); s += dot([X(0), G.Y(n)], 'comp', 5) + text([X(0) + 12, G.Y(n) + 5], 'nose, radius 5 mm', { c: 'comp', halo: true }) + G.curve(range(0.02, xt, 0.02).map(x => [x, q(x, false)]), 'exp', 2.8) + line([X(xt), G.Y(q(xt, false))], [X(xt), G.Y(q(xt, true))], 'accent', 2, '4 4') + G.curve(range(xt, 4, 0.05).map(x => [x, q(x, true)]), 'accent', 2.8);
    return s + text([X(0.7), G.Y(q(0.7, false)) + 26], 'laminar', { c: 'exp', at: 'middle', halo: true }) + text([X(2.7), G.Y(q(2.7, true)) - 12], 'turbulent', { c: 'accent', at: 'middle', halo: true }) + text([X(xt) + 8, G.Y(1.2)], 'transition', { cls: 'axlab', halo: true }); } });

  /* ---------- profiles of a laminar layer ---------- */
  add('profiles', { w: 704, h: 352, label: 'Velocity and temperature across a laminar layer on a plate for a chosen Mach number and wall temperature. With an insulated wall the air at the wall is hottest; with a cooled wall the hottest air lies inside the layer.',
    specs: [{ k: 'M', label: 'Mach number', unit: '', min: 1, max: 12, step: 0.5, v: 6, dec: 1 }, { k: 'w', label: 'Wall temperature / recovery temperature', unit: '', min: 0.1, max: 1, step: 0.05, v: 0.3, dec: 2 }],
    draw(S) {
      const L = MACK.layer({ M: S.M, Te: 220, tw: S.w > 0.999 ? null : S.w }), I = MACK.layer({ M: S.M, Te: 220 }), ys = L.table.filter((q, i) => i % 12 === 0), yi = I.table.filter((q, i) => i % 12 === 0), top = Math.ceil(max(10, I.delta * 1.12) / 5) * 5, Tm = max(...I.table.map(q => q[4])), hi = [2, 4, 8, 12, 20, 30].find(q => q >= Tm * 1.02) || 40, st = top > 20 ? 10 : 5, G = frame({ x0: 50, y0: 30, w: 200, h: 262, xmin: 0, xmax: 1.1, ymin: 0, ymax: top, xt: [0, 0.5, 1], yt: range(0, top, st), xlab: 'speed u/uₑ', ylab: 'distance from the wall, y√(uₑ/νₑx)', dx: 32 }), H = frame({ x0: 284, y0: 30, w: 200, h: 262, xmin: 0, xmax: hi, ymin: 0, ymax: top, xt: range(0, hi, hi / 4), yt: range(0, top, st), fy: () => '', xlab: 'temperature T/Tₑ' });
      const draw = (F, l, k, col, w, d = '') => poly(l.filter(q => q[0] <= top).map(q => [F.X(min(q[k], hi)), F.Y(q[0])]).concat([[F.X(1), F.Y(top)]]), col, w, d); const pk = L.table.reduce((m, q) => (q[4] > m[4] ? q : m)), flux = L.mu(L.Tw) * L.table[0][5] / L.Pr;
      return text([50, 18], `M = ${f(S.M, 1)}   wall at ${f(S.w * 100, 0)}% of the recovery temperature`, { cls: 'state' }) + G.svg + H.svg + draw(G, yi, 1, 'mach', 1.8, '6 5') + draw(G, ys, 1, 'ink', 2.8) + draw(H, yi, 4, 'mach', 1.8, '6 5') + draw(H, ys, 4, 'accent', 2.8) + dot([H.X(pk[4]), H.Y(pk[0])], 'accent', 5) + key(296, 52, 'accent', 'this wall') + key(296, 72, 'mach', 'insulated wall', '6 5') + rows(512, 52, 180, [['Recovery T/Tₑ', f(L.Tad, 2), 'mach'], ['Wall T/Tₑ', f(L.Tw, 2)], ['Hottest air T/Tₑ', f(pk[4], 2), 'accent'], ['Thickness δ/ℓ', f(L.delta, 1)], ['insulated', f(I.delta, 1), 'mach'], ['Friction cf √Re', f(L.cf, 3)], ['Heat flux St √Re', S.w > 0.999 ? '0' : f(flux / (L.Tad - L.Tw), 3), 'comp']], 32); } });

  /* ---------- how thick ---------- */
  add('thick', { w: 340, h: 250, label: 'Thickness of a laminar layer in units of the square root of nu x over u against the Mach number. With an insulated wall it grows from 5 to about 40 at Mach 12, with a cold wall to about 20.', draw() {
    const Ms = range(0, 12, 1), G = frame({ x0: 46, y0: 12, w: 280, h: 188, xmin: 0, xmax: 12, ymin: 0, ymax: 45, xt: range(0, 12, 3), yt: range(0, 40, 10), xlab: 'Mach number', ylab: 'δ √(u/νx)', dx: 32 }), l = tw => Ms.map(M => [M, MACK.layer({ M: max(M, 0.1), Te: 220, tw }).delta]); return G.svg + G.curve(l(null), 'comp', 2.6) + G.curve(l(0.2), 'exp', 2.6) + key(58, 34, 'comp', 'insulated wall') + key(58, 54, 'exp', 'cold wall, 20%'); } });

  /* ---------- a panel that radiates ---------- */
  const LIMIT = [[450, 'aluminum'], [870, 'titanium'], [1300, 'nickel alloys'], [1900, 'coated carbon']];
  add('panel', { w: 704, h: 326, label: 'Temperature of a radiating skin against the distance from the nose for a laminar and a turbulent layer, for a chosen Mach number, altitude and surface angle, with rough limits of common materials.',
    specs: [{ k: 'M', label: 'Mach number', unit: '', min: 3, max: 15, step: 0.5, v: 7, dec: 1 }, { k: 'h', label: 'Altitude', unit: ' km', min: 15, max: 60, step: 1, v: 28, dec: 0 }, { k: 't', label: 'Surface angle', unit: '°', min: 0, max: 20, step: 1, v: 5, dec: 0 }],
    draw(S) {
      const e = HYP.edge(S.M, S.h * 1000, S.t * PI / 180), G = frame({ x0: 58, y0: 30, w: 400, h: 236, xmin: -1, xmax: 1, ymin: 200, ymax: 2200, xt: [-1, 0, 1], yt: range(400, 2200, 400), fx: v => ({ '-1': '0.1', 0: '1', 1: '10' })[v], xlab: 'distance from the nose, m', ylab: 'skin temperature, K', dx: 42 }), xs = range(-1, 1, 0.1), at = turb => xs.map(x => [x, skin(e, 10 ** x, { turb })]); let s = text([58, 18], `Mach ${f(S.M, 1)} at ${f(S.h, 0)} km, surface at ${f(S.t, 0)}°   ε = 0.85`, { cls: 'state' }) + G.svg; LIMIT.forEach(([T, n]) => { s += line([G.X(-1), G.Y(T)], [G.X(1), G.Y(T)], 'mach', 1.2, '3 4') + text([G.X(0.98), G.Y(T) - 4], n, { cls: 'tick', at: 'end', halo: true }); });
      const l1 = skin(e, 1, {}), t1 = skin(e, 1, { turb: true }), Re = e.p / (HYP.RA * e.T) * e.u / HYP.mu(e.T); return s + G.curve(at(false), 'exp', 2.8) + G.curve(at(true), 'accent', 2.8) + dot([G.X(0), G.Y(l1)], 'exp', 4.5) + dot([G.X(0), G.Y(t1)], 'accent', 4.5) + rows(486, 52, 206, [['Edge Mach number', f(e.M, 2)], ['Recovery temperature', f(HYP.panel(e, 1, 500).Taw, 0) + ' K'], ['Re/x, per m', f(Re / 1e6, 2) + ' × 10⁶'], ['At 1 m, laminar', f(l1, 0) + ' K', 'exp'], ['turbulent', f(t1, 0) + ' K', 'accent'], ['Heat flux, laminar', f(HYP.panel(e, 1, l1).q / 1000, 1) + ' kW/m²', 'exp'], ['turbulent', f(HYP.panel(e, 1, t1, { turb: true }).q / 1000, 1) + ' kW/m²', 'accent']], 34); } });

  /* ---------- nose radius ---------- */
  add('nose', { w: 704, h: 308, label: 'Temperature of a radiating nose and drag of a blunt leading edge against the radius. A larger radius is cooler and has more drag.',
    specs: [{ k: 'M', label: 'Mach number', unit: '', min: 5, max: 15, step: 0.5, v: 7, dec: 1 }, { k: 'h', label: 'Altitude', unit: ' km', min: 20, max: 60, step: 1, v: 28, dec: 0 }, { k: 'R', label: 'Radius', unit: ' mm', min: 1, max: 100, step: 1, v: 10, dec: 0 }],
    draw(S) {
      const e = HYP.edge(S.M, S.h * 1000), G = frame({ x0: 58, y0: 30, w: 190, h: 218, xmin: 0, xmax: 2, ymin: 500, ymax: 4000, xt: [0, 1, 2], yt: range(1000, 4000, 1000), fx: v => String(10 ** v), xlab: 'nose radius, mm', ylab: 'temperature, K', dx: 42 }), T = R => noseT(e, R / 1000), lg = range(0, 2, 0.05), D = R => edgeDrag(R / 1000), q = 0.7 * e.a.p * S.M ** 2;
      const K = frame({ x0: 300, y0: 30, w: 190, h: 218, xmin: 0, xmax: 100, ymin: 0, ymax: 0.03, xt: [0, 50, 100], yt: [0, 0.01, 0.02, 0.03], fy: v => f(v, 2), xlab: 'edge radius, mm', ylab: 'drag coefficient', dx: 36 }); const R = S.R / 1000;
      return text([58, 18], `Mach ${f(S.M, 1)} at ${f(S.h, 0)} km   R = ${f(S.R, 0)} mm`, { cls: 'state' }) + G.svg + K.svg + G.curve(lg.map(x => [x, T(10 ** x)]), 'comp', 2.8) + dot([G.X(log10(S.R)), G.Y(T(S.R))], 'comp', 5) + K.curve([[0, 0], [100, D(100)]], 'accent', 2.8) + dot([K.X(S.R), K.Y(D(S.R))], 'accent', 5) + rows(512, 52, 180, [['Heat flux, cold', f(HYP.nose(e.a, e.V, R) / 1e4, 0) + ' W/cm²'], ['Temperature', f(T(S.R), 0) + ' K', 'comp'], ['ten times larger', f(noseT(e, 10 * R), 0) + ' K'], ['Drag coefficient', f(D(S.R), 4), 'accent'], ['Friction, for scale', '0.0030'], ['Dynamic pressure', f(q / 1000, 0) + ' kPa']], 36); } });
  // cylinder across the stream by Newton's formula with Cp at the front of 1.84: C_D = 1.84 (2/3) on the frontal height 2R, over a chord of 5 m
  const edgeDrag = R => 1.84 * 2 / 3 * 2 * R / 5;

  /* ---------- laminar and turbulent ---------- */
  add('ratio', { w: 340, h: 258, label: 'Heat flux at the wall against the Reynolds number for a laminar and a turbulent layer on logarithmic scales. The ratio of the two grows from about 2 at a Reynolds number of 300 thousand to about 10 at 50 million.', draw() {
    const e = HYP.edge(7, 28e3, 5 * PI / 180), u = e.p / (HYP.RA * e.T) * e.u / HYP.mu(e.T), G = frame({ x0: 50, y0: 12, w: 276, h: 196, xmin: 5, xmax: 8, ymin: 3, ymax: 6, xt: [5, 6, 7, 8], yt: [3, 4, 5, 6], fx: v => ({ 5: '10⁵', 6: '10⁶', 7: '10⁷', 8: '10⁸' })[v], fy: v => ({ 3: '1', 4: '10', 5: '100', 6: '1000' })[v], xlab: 'Reynolds number Reₓ', ylab: 'heat flux, kW/m²', dx: 38 }), l = turb => range(5, 8, 0.1).map(x => [x, log10(HYP.panel(e, 10 ** x / u, 1000, { turb }).q)]); return G.svg + G.curve(l(false), 'exp', 2.6) + G.curve(l(true), 'accent', 2.6) + text([G.X(6.9), G.Y(3.62)], 'laminar', { c: 'exp', halo: true }) + text([G.X(6.9), G.Y(5.1)], 'turbulent', { c: 'accent', halo: true }); } });

  /* ---------- viscous interaction ---------- */
  add('push', { w: 704, h: 300, label: 'Pressure on a flat plate along the stream against the interaction parameter for a chosen Mach number and wall temperature. The growing layer raises the pressure near the leading edge to several times that of the stream.',
    specs: [{ k: 'M', label: 'Mach number', unit: '', min: 5, max: 25, step: 1, v: 12, dec: 0 }, { k: 'w', label: 'Wall temperature / recovery temperature', unit: '', min: 0.05, max: 1, step: 0.05, v: 1, dec: 2 }],
    draw(S) {
      const L = MACK.layer({ M: S.M, Te: 60, tw: S.w > 0.999 ? null : S.w }), C = L.mu(L.Tw) / L.Tw, l = HYP.push(S.M, L.dstar, 1e4, 1e8), chi = x => S.M ** 3 * sqrt(C / x), G = frame({ x0: 58, y0: 30, w: 400, h: 206, xmin: 4, xmax: 8, ymin: 0, ymax: 16, xt: range(4, 8, 1), yt: range(0, 16, 4), fx: v => ({ 4: '10⁴', 5: '10⁵', 6: '10⁶', 7: '10⁷', 8: '10⁸' })[v], xlab: 'Reynolds number Reₓ of the stream', ylab: 'pressure on the plate, p/p∞', dx: 34 }), some = l.filter((q, i) => i % 12 === 0), at = x => l.reduce((m, q) => (Math.abs(Math.log(q[0] / x)) < Math.abs(Math.log(m[0] / x)) ? q : m)), weak = S.M * 0.7 * L.dstar; const one = S.M ** 6 * C;
      return text([58, 18], `Mach ${f(S.M, 0)}, wall at ${f(S.w * 100, 0)}% of the recovery temperature`, { cls: 'state' }) + G.svg + G.curve(some.map(q => [log10(q[0]), 1 + weak / sqrt(q[0])]), 'mach', 1.8, '6 5') + G.curve(some.map(q => [log10(q[0]), q[1]]), 'accent', 2.8) + (one > 1e4 && one < 1e8 ? line([G.X(log10(one)), G.Y(0)], [G.X(log10(one)), G.Y(16)], 'exp', 1.4, '3 4') + text([G.X(log10(one)) + 6, G.Y(14.6)], 'χ = 1', { c: 'exp', halo: true }) : '') + key(300, 150, 'accent', 'marched') + key(300, 170, 'mach', 'weak interaction', '6 5') + rows(486, 56, 206, [['C, wall to stream', f(C, 2)], ['p/p∞ at Re = 10⁵', f(at(1e5)[1], 2), 'accent'], ['χ there', f(chi(1e5), 1), 'exp'], ['p/p∞ at Re = 10⁶', f(at(1e6)[1], 2), 'accent'], ['χ there', f(chi(1e6), 1), 'exp'], ['p/p∞ at Re = 10⁷', f(at(1e7)[1], 2), 'accent'], ['χ there', f(chi(1e7), 1), 'exp']], 29); } });
  FIG.heat = { skin, noseT, edgeDrag };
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
