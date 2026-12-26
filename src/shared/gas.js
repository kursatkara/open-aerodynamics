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
if (typeof module !== 'undefined') module.exports = GAS;
