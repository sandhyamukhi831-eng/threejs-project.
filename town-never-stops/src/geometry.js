// Column-major matrix helpers (same layout as THREE.Matrix4.elements) and mesh shapes.
export const M = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
  t:(x,y,z)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  s:(x,y,z)=>[x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  rx(a){const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1];},
  ry(a){const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];},
  rz(a){const c=Math.cos(a),s=Math.sin(a);return[c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];},
  chain(...m){return m.reduce(M.mul);},
  persp(f,a,n,far){const t=1/Math.tan(f/2);return[t/a,0,0,0, 0,t,0,0, 0,0,(far+n)/(n-far),-1, 0,0,2*far*n/(n-far),0];},
  ortho(s,n,f){return[1/s,0,0,0, 0,1/s,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1];},
  look(e,c){const nz=norm([e[0]-c[0],e[1]-c[1],e[2]-c[2]]);const x=norm(cross([0,1,0],nz));const y=cross(nz,x);
    return[x[0],y[0],nz[0],0, x[1],y[1],nz[1],0, x[2],y[2],nz[2],0, -dot(x,e),-dot(y,e),-dot(nz,e),1];},
};
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// ---------- geometry (arrays of [x,y,z,nx,ny,nz,u,v]) ----------
// Rounded box: cube grid pushed out from an inner box by radius r.
export function rbox(w,h,d,r=0.08,n=3){
  r=Math.min(r,w/2,h/2,d/2);
  const half=[w/2,h/2,d/2],out=[];
  const ax=(a)=>{const L=half[a],p=[];for(let i=0;i<=n;i++)p.push(-L+r*i/n);for(let i=0;i<=n;i++)p.push(L-r+r*i/n);return p;};
  for(let a=0;a<3;a++)for(const sg of[-1,1]){
    const u=(a+1)%3,v=(a+2)%3,U=ax(u),V=ax(v);
    const vert=(i,j)=>{const p=[0,0,0];p[a]=sg*half[a];p[u]=U[i];p[v]=V[j];
      const q=p.map((x,k)=>Math.max(-half[k]+r,Math.min(half[k]-r,x)));
      const nn=norm(p.map((x,k)=>x-q[k]));const P=q.map((x,k)=>x+nn[k]*r);
      return[...P,...nn,P[0]/w+.5,P[1]/h+.5];};
    for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++){
      const A=vert(i,j),B=vert(i+1,j),C=vert(i+1,j+1),D=vert(i,j+1);
      if(sg>0)out.push(A,B,C,A,C,D);else out.push(A,C,B,A,D,C);}
  }
  return out;
}
export function cyl(rt,rb,h,s=16){
  const o=[];for(let i=0;i<s;i++){const a=i/s*2*Math.PI,b=(i+1)/s*2*Math.PI;
    const P=(an,r,y,ny)=>[Math.sin(an)*r,y,Math.cos(an)*r,Math.sin(an),ny,Math.cos(an),0,0];
    const k=(rb-rt)/h;
    const A=P(a,rb,-h/2,k),B=P(b,rb,-h/2,k),C=P(b,rt,h/2,k),D=P(a,rt,h/2,k);o.push(A,B,C,A,C,D);
    const cap=(y,r,ny,p,q)=>o.push([0,y,0,0,ny,0,0,0],[Math.sin(p)*r,y,Math.cos(p)*r,0,ny,0,0,0],[Math.sin(q)*r,y,Math.cos(q)*r,0,ny,0,0,0]);
    cap(h/2,rt,1,a,b);cap(-h/2,rb,-1,b,a);}
  return o;
}
export function sphere(r,s=14,t=10){
  const o=[],V=(i,j)=>{const a=i/s*2*Math.PI,b=j/t*Math.PI;const n=[Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a)];return[n[0]*r,n[1]*r,n[2]*r,...n,0,0];};
  for(let i=0;i<s;i++)for(let j=0;j<t;j++){const A=V(i,j),B=V(i,j+1),C=V(i+1,j+1),D=V(i+1,j);o.push(A,B,C,A,C,D);}
  return o;
}
export function quad(w,h){const P=(x,y)=>[x*w,y*h,0,0,0,1,x+.5,y+.5];
  return[P(-.5,-.5),P(.5,-.5),P(.5,.5),P(-.5,-.5),P(.5,.5),P(-.5,.5)];}


// Surface of revolution from [radius, y] pairs, bottom to top (the Roblox head).
export function lathe(profile, seg=28){
  const o=[],nrm=i=>{const a=profile[Math.max(0,i-1)],b=profile[Math.min(profile.length-1,i+1)];return norm([b[1]-a[1],-(b[0]-a[0]),0]);};
  const V=(i,k)=>{const an=k/seg*2*Math.PI,[r,y]=profile[i],n=nrm(i);return[Math.sin(an)*r,y,Math.cos(an)*r,Math.sin(an)*n[0],n[1],Math.cos(an)*n[0],0,0];};
  for(let i=0;i<profile.length-1;i++)for(let k=0;k<seg;k++){const A=V(i,k),B=V(i,k+1),C=V(i+1,k+1),D=V(i+1,k);o.push(A,B,C,A,C,D);}
  return o;
}
// Curved decal on the front of the head.
export function patch(r,h,half,seg=16){
  const o=[],V=(k,y)=>{const a=-half+2*half*k/seg;return[Math.sin(a)*r,y*h,Math.cos(a)*r,Math.sin(a),0,Math.cos(a),k/seg,y+.5];};
  for(let k=0;k<seg;k++){const A=V(k,-.5),B=V(k+1,-.5),C=V(k+1,.5),D=V(k,.5);o.push(A,B,C,A,C,D);}
  return o;
}
// One lock of hair: a flattened, tapering tube along a curve a -> b -> c, lying against the head.
export function lock(a,b,c,width,thick,shade=1){
  const N=10,S=8,o=[],rings=[];
  const at=t=>[0,1,2].map(k=>(1-t)*(1-t)*a[k]+2*(1-t)*t*b[k]+t*t*c[k]);
  for(let i=0;i<=N;i++){const t=i/N,p=at(t),tan=norm([0,1,2].map(k=>2*(1-t)*(b[k]-a[k])+2*t*(c[k]-b[k])));
    const out=norm([p[0],p[1]-.05,p[2]]),side=norm(cross(tan,out)),up=cross(side,tan);
    const g=Math.max(.04,Math.pow(Math.sin(Math.PI*(.18+.82*t)),.7)),ring=[];
    for(let j=0;j<=S;j++){const an=j/S*2*Math.PI,cs=Math.cos(an),sn=Math.sin(an);
      const pos=[0,1,2].map(k=>p[k]+side[k]*cs*width*g/2+up[k]*sn*thick*g/2);
      const n=norm([0,1,2].map(k=>side[k]*cs/width+up[k]*sn/thick));
      const s=shade*(1+.55*Math.exp(-Math.pow((t-.42)*5,2))*Math.max(0,sn));
      ring.push([...pos,...n,0,0,s,s,s,0]);}
    rings.push(ring);}
  for(let i=0;i<N;i++)for(let j=0;j<S;j++){const A=rings[i][j],B=rings[i][j+1],C=rings[i+1][j+1],D=rings[i+1][j];o.push(A,B,C,A,C,D);}
  return o;
}
