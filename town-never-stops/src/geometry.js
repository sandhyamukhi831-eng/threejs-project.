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

