// Static town, characters and their faces.
import { M, rbox, cyl, sphere, quad, lathe, patch } from './geometry.js';
import { makeHair } from './hair.js';
export const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
let rnd = 7; export const rand = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;

export function canvasTex(R,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return R.texture(c);}

export function makeWorld(R){
  const W = {};
  const unit = {
    box: R.mesh(rbox(1,1,1,.07,5),[1,1,1]), round: R.mesh(rbox(1,1,1,.24,7),[1,1,1]),
    cyl: R.mesh(cyl(.5,.5,1,36),[1,1,1]), cone: R.mesh(cyl(.02,.5,1,36),[1,1,1]),
    ball: R.mesh(sphere(.5,26,18),[1,1,1]), quad: R.mesh(quad(1,1),[1,1,1]),
    head: R.mesh(rbox(1.1,1,1.04,.17,9),[1,1,1]), face: R.mesh(quad(.98,.9),[1,1,1]),
  };
  W.unit = unit;
  W.hair = makeHair(R);
  // sharp box, 36 vertices: the town has thousands of them
  function cube(w,h,d){const o=[],H=[w/2,h/2,d/2];for(let a=0;a<3;a++)for(const s of[-1,1]){const u=(a+1)%3,v=(a+2)%3,
      P=(i,j)=>{const p=[0,0,0],n=[0,0,0];p[a]=s*H[a];p[u]=i*H[u];p[v]=j*H[v];n[a]=s;return[...p,...n,0,0];};
      o.push(P(-1,-1),P(1,-1),P(1,1),P(-1,-1),P(1,1),P(-1,1));}return o;}
  function batch(){
    const v=[];
    const add=(tris,color,m,glow=0)=>{const c=[...hex(color),glow];for(const t of tris){
      const p=[0,1,2].map(r=>m[r]*t[0]+m[4+r]*t[1]+m[8+r]*t[2]+m[12+r]);
      const n=[0,1,2].map(r=>m[r]*t[3]+m[4+r]*t[4]+m[8+r]*t[5]);
      v.push([...p,...n,t[6],t[7],...c]);}};
    const box=(x,y,z,w,h,d,color,o={})=>add((o.r??0)>=.12?rbox(w,h,d,o.r,1):cube(w,h,d),color,M.chain(M.t(x,y,z),M.ry(o.ry||0),M.rx(o.rx||0),M.rz(o.rz||0)),o.glow||0);
    const tube=(x,y,z,rt,rb,h,color,o={})=>add(cyl(rt,rb,h,o.s||10),color,M.chain(M.t(x,y,z),M.ry(o.ry||0),M.rx(o.rx||0),M.rz(o.rz||0)),o.glow||0);
    const ball=(x,y,z,r,color,o={})=>add(sphere(r,o.s||10,o.t||7),color,M.t(x,y,z),o.glow||0);
    // faceted low-poly blob: flat normals, for tree crowns and bushes
    const leaf=(x,y,z,r,color)=>{const s=sphere(r,7,5),out=[];for(let i=0;i<s.length;i+=3){const a=s[i],b=s[i+1],c=s[i+2],
        e=[0,1,2].map(k=>b[k]-a[k]),f=[0,1,2].map(k=>c[k]-a[k]);let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
        const l=Math.hypot(...n);if(l<1e-6)continue;n=n.map(q=>q/l);const mid=[0,1,2].map(k=>a[k]+b[k]+c[k]);if(n[0]*mid[0]+n[1]*mid[1]+n[2]*mid[2]<0)n=n.map(q=>-q);
        for(const p of[a,b,c])out.push([p[0],p[1],p[2],...n,0,0]);}add(out,color,M.t(x,y,z));};
    return {box,tube,ball,leaf,mesh:()=>R.mesh(v,[1,1,1])};
  }

  const g=batch(), lid=batch();
  W.signs=[]; W.lamps=[];
  // ---- lawns, the road and its sidewalks (the middle of the road opens to show the batteries) ----
  for(const[x,z,w,d]of[[-48,0,84,190],[48,0,84,190],[0,-54,12,88],[0,48,12,92]])g.box(x,-.55,z,w,.5,d,'#5c9a48');
  g.box(-6.5,-.27,0,1,.5,150,'#4a4f63');g.box(6.5,-.27,0,1,.5,150,'#4a4f63');
  g.box(0,-.27,-45,12,.5,70,'#4a4f63');g.box(0,-.27,40,12,.5,76,'#4a4f63');lid.box(0,-.27,-4,12,.5,12,'#4a4f63');
  for(let z=-70;z<70;z+=4){(z>=-10&&z<0?lid:g).box(0,0,z+1,.22,.03,2,'#f2c63c');for(const s of[-1,1])g.box(s*6.2,0,z+2,.14,.03,4,'#dfe2ea');}
  for(const s of[-1,1]){
    g.box(s*7.2,-.12,0,.4,.42,150,'#e3e1dc');
    for(let z=-74;z<74;z+=2.5)g.box(s*9.3,-.2,z+1.25,3.8,.44,2.44,rand()<.5?'#bdbab4':'#c6c3bd');
  }
  // ---- porch houses with shutters and pitched roofs ----
  const wall=['#f2c96b','#8fb3d4','#a7c9a0','#d99a8f','#b9a6d6','#efe4cc','#8d86c9','#e8a86a'];
  const roof=['#4b4f66','#8f3b32','#5d4a5c','#3f5a52','#7a4a38'];
  const house=(x,z,ry,near)=>{
    const c=wall[(rand()*wall.length)|0], rc=roof[(rand()*roof.length)|0], w=7.4, h=7.6+((rand()*3)|0)*.5;
    const L=(lx,lz)=>[x+Math.cos(ry)*lx+Math.sin(ry)*lz, z-Math.sin(ry)*lx+Math.cos(ry)*lz];
    const B=(lx,y,lz,bw,bh,bd,col,o={})=>{const[px,pz]=L(lx,lz);g.box(px,y,pz,bw,bh,bd,col,{...o,ry});};
    B(0,h/2,0,w,h,5,c);
    for(const s of[-1,0,1])B(s*(w/2-.09),h/2,2.52,.2,h,.1,'#fbf7ee');
    for(const s of[-1,1])B(0,h+1.15,s*1.5,w+.7,.28,3.6,rc,{rx:s*.62});
    for(let k=0;k<4;k++)B(0,h+.2+k*.42,0,w-.1,.44,4.4-k*1.15,c);
    B(w*.28,h+2,-.8,.7,2,.7,'#9c5a48');
    const win=(lx,y,shut=true)=>{B(lx,y,2.55,1.5,1.75,.12,'#fbf7ee');B(lx,y,2.62,1.18,1.45,.08,'#ffd884',{glow:.75});B(lx,y,2.68,.09,1.45,.05,'#fbf7ee');B(lx,y,2.68,1.18,.09,.05,'#fbf7ee');
      if(shut)for(const s of[-1,1]){B(lx+s*1.05,y,2.57,.5,1.75,.1,'#2f5d46');if(near)for(let k=-3;k<=3;k++)B(lx+s*1.05,y+k*.21,2.64,.4,.05,.03,'#23493a');}
      B(lx,y-.98,2.68,1.66,.16,.34,'#fbf7ee');};
    for(const s of[-1,1])win(s*w*.25,h-1.7);
    // porch
    B(0,.28,3.5,w+.2,.4,2.2,'#9a6a45');B(0,.12,4.9,2.2,.24,.6,'#8a5c3c');
    B(0,3.75,3.55,w+.6,.28,2.5,'#4b4f66');B(0,3.55,4.68,w+.5,.2,.16,'#fbf7ee');
    for(const s of[-1,-.36,.36,1])B(s*(w/2-.12),2,4.5,.24,3.2,.24,'#fbf7ee');
    for(const s of[-1,1]){B(s*w*.34,1.35,4.55,w*.3,.12,.12,'#fbf7ee');if(near)for(let k=0;k<7;k++)B(s*(w*.2+k*w*.045),.9,4.55,.08,.85,.08,'#fbf7ee');}
    B(0,1.75,2.55,1.45,2.7,.14,'#fbf7ee');B(0,1.7,2.62,1.18,2.5,.1,'#2f5d46');B(.36,1.6,2.7,.13,.13,.1,'#e6b84a');
    for(const s of[-1,1])win(s*w*.3,1.95,false);
    B(.95,2.5,2.66,.24,.4,.24,'#ffd884',{glow:1.8});
  };
  const bush=(x,z,r)=>g.leaf(x,r*.55,z,r,rand()<.5?'#4f8c3f':'#64a34a');
  const tree=(x,z,s=1)=>{g.tube(x,1.3*s,z,.2*s,.32*s,2.6*s,'#6e4a38',{s:7});
    g.leaf(x,3.7*s,z,1.75*s,'#4c9143');g.leaf(x+.9*s,3.2*s,z+.4*s,1.15*s,'#5fa84a');g.leaf(x-.85*s,3.4*s,z-.3*s,1.2*s,'#3f7f3c');g.leaf(x+.1*s,5*s,z,1.1*s,'#62ad4c');};
  // front yard: picket fence, grass tufts, mailbox, path
  const yard=(s,z)=>{
    g.box(s*14.2,-.27,z,6,.06,1.6,'#c6c3bd');
    for(let k=-4;k<=4;k+=.5){if(Math.abs(k)<1)continue;g.box(s*11.6,.55,z+k,.1,1.05,.2,'#f8f6f0');g.box(s*11.6,1.13,z+k,.1,.14,.11,'#f8f6f0');}
    for(const k of[-2.6,2.6]){g.box(s*11.6,.72,z+k,.08,.12,3.2,'#f8f6f0');g.box(s*11.6,.34,z+k,.08,.12,3.2,'#f8f6f0');}
    g.box(s*10.9,.65,z+1.2,.14,1.3,.14,'#6e4a38');g.box(s*10.9,1.45,z+1.2,.75,.45,.5,'#2f5f9e',{r:.18});g.box(s*10.9,1.62,z+.92,.3,.14,.04,'#d9473f');
    for(let i=0;i<26;i++){const gx=s*(12+rand()*2.6),gz=z+(rand()<.5?-1:1)*(1.1+rand()*2.9);
      for(let k=0;k<3;k++)g.tube(gx+(k-1)*.12,.2,gz,0,.07,.55+rand()*.45,k%2?'#4f8c3f':'#6fae4c',{s:3,rz:(k-1)*.3});}
    bush(s*14,z+3.2,.8);bush(s*14.3,z-3,.65);
  };
  // shops: big window, striped awning and a painted name board
  const shop=(s,z,name,col,awn)=>{
    const X=s*14.6,face=X-s*2.5;
    g.box(X,3.2,z,5,6.4,8,col);g.box(X,6.55,z,5.3,.4,8.3,'#fbf7ee');g.box(X,7,z,4.6,.6,7.6,col);
    for(const k of[-2,2]){g.box(face-s*.06,5,z+k,.14,1.6,1.5,'#fbf7ee');g.box(face-s*.12,5,z+k,.1,1.35,1.25,'#ffd884',{glow:.75});}
    g.box(face-s*.06,1.6,z-1.1,.14,2.6,4.4,'#5a3a2c');g.box(face-s*.12,1.7,z-1.1,.1,2.2,4,'#ffe2a0',{glow:.6});
    g.box(face-s*.06,1.4,z+2.6,.14,2.8,1.5,'#fbf7ee');g.box(face-s*.12,1.35,z+2.6,.1,2.6,1.25,'#3d6b7a');
    for(let i=0;i<10;i++)g.box(face-s*.75,3.2,z-3.6+i*.8,1.6,.16,.8,i%2?'#fdf6ea':awn,{rz:s*.34});
    for(let i=0;i<9;i++)g.ball(face-s*.35,1.0,z-2.9+i*.45,.2,['#e4577a','#f2c14e','#d98a3c','#8cc152'][i%4],{s:6,t:4});
    g.box(face-s*.5,.75,z-1.1,.7,.18,4.2,'#8a5c3c');
    W.signs.push({name,color:awn,m:M.chain(M.t(face-s*.2,4.15,z),M.ry(-s*Math.PI/2),M.s(5.4,1.15,1))});
  };
  // the main street: houses and shops on both sides
  const shops={'1:-4':['BAKERY','#f0d3a0','#c9413f'],'1:5':['GROCERY','#bcd6c2','#3f8f5a'],'-1:14':['BOOKS','#c9bfe0','#6c5fae'],'1:14':['CAFE','#efc1a8','#b4622f'],'-1:-22':['TOYS','#a9cbe2','#2f78b0']};
  for(const s of[-1,1])for(const z of[-22,-13,-4,5,14,23,32,41,50,-40,-49,-58]){
    const sh=shops[s+':'+z];
    if(sh){shop(s,z,...sh);continue;}
    house(s*19.5,z,-s*Math.PI/2,Math.abs(z)<28);yard(s,z);
  }
  // more streets behind, so the colony reaches to the hills
  for(const s of[-1,1])for(const x of[33,47,62])for(let z=-58;z<=52;z+=10){house(s*x,z+(x%2),-s*Math.PI/2,false);if(rand()<.55)tree(s*(x-7),z+5,.9+rand()*.4);}
  for(const s of[-1,1])for(let z=-58;z<=52;z+=9)tree(s*(26+rand()*2),z+rand()*2,.9+rand()*.45);
  for(const s of[-1,1])for(const z of[-17.5,-8.5,9.5,18.5,27.5,45])tree(s*10.6,z,.72);
  // ---- town hall at the far end of the road ----
  { const Z=-40;g.box(0,.4,Z+4.2,17,.8,3,'#d8d2c4');g.box(0,.15,Z+6,15,.3,1,'#cfc9ba');
    g.box(0,6,Z,16,12,6,'#f0e6cc');for(let i=0;i<6;i++){const x=-6.25+i*2.5;g.tube(x,5,Z+4.2,.45,.52,8.4,'#fbf7ee',{s:12});g.box(x,9.35,Z+4.2,1.2,.3,1.2,'#fbf7ee');}
    g.box(0,9.9,Z+3.8,16.6,.9,3.6,'#fbf7ee');for(let k=0;k<6;k++)g.box(0,10.6+k*.45,Z+3.8,15.6-k*2.6,.46,3.2,'#e9dfc4');
    for(const x of[-5,-2.5,2.5,5])for(const y of[3,6.6])g.box(x,y,Z+3.05,1.2,2,.1,'#ffd884',{glow:.7});g.box(0,2.4,Z+3.05,2,4,.12,'#6b4636');
    g.box(0,14.5,Z,4.4,5,4.4,'#f0e6cc');g.tube(0,18.6,Z,0,3.4,3.4,'#4f7a6a',{s:8});g.tube(0,15,Z+2.3,1.5,1.5,.2,'#fdfaf0',{rx:Math.PI/2,s:24,glow:.5});
    g.box(0,15.45,Z+2.45,.16,1,.06,'#241a1c');g.box(.35,15,Z+2.45,.85,.14,.06,'#241a1c'); }
  // ---- street lamps, utility poles and wires ----
  for(const[x,z]of[[-7.6,-11],[7.6,-11],[-7.6,4],[7.6,.8],[-7.6,9.5],[7.6,9.5],[-7.6,20],[7.6,20],[-7.6,-27],[7.6,-27],[-7.6,34],[7.6,34]]){
    const s=Math.sign(x);g.tube(x,2.7,z,.09,.15,5.4,'#2c2f42');g.box(x-s*.55,5.35,z,1.2,.12,.12,'#2c2f42');g.box(x-s*1.1,5.15,z,.62,.34,.48,'#fff1c4',{glow:2.4,r:.14});
    if(W.lamps.length<8)W.lamps.push([x-s*1.1,4.9,z]);}
  for(const s of[-1,1]){for(const z of[-52,-31,-6,12,30,48]){g.tube(s*11.2,5.5,z+(s>0?1:-1),.14,.2,11,'#5a4234',{s:7});g.box(s*11.2,10.6,z+(s>0?1:-1),2,.16,.16,'#5a4234');}
    for(const dx of[-.8,.8])for(const[a,b]of[[-52,-31],[-31,-6],[-6,12],[12,30],[30,48]])for(let i=0;i<10;i++){const u=(i+.5)/10,len=b-a,sag=u=>-Math.sin(u*Math.PI)*.6;
      g.box(s*11.2+dx,10.75+sag(u),a+len*u+(s>0?1:-1),.035,.035,len/10+.05,'#20222e',{rx:-Math.atan2(sag(u+.05)-sag(u-.05),len*.1)});}}
  // ---- the giant sign across the road, and the lever's stand ----
  for(const s of[-1,1]){g.tube(s*6.6,4.6,-14,.24,.3,9.2,'#5a3d31');g.ball(s*6.6,9.4,-14,.36,'#c9a24b');}
  g.box(0,7.2,-13.9,13.4,3.5,.35,'#5a3d31',{r:.15});
  for(let i=0;i<24;i++)g.ball(-6.2+i*.54,9.1,-13.75,.11,'#ffd27a',{glow:2.4,s:6,t:4});
  g.box(2.6,.55,-12.6,1.3,1.1,1,'#575361',{r:.15});g.box(2.6,1.15,-12.6,1.45,.14,1.15,'#8d8896');
  // ---- the baker's table on the sidewalk ----
  g.box(8.5,1,-2.9,2.2,.16,1.1,'#a8754a');for(const s of[-1,1])for(const t of[-1,1])g.box(8.5+s*.95,.45,-2.9+t*.4,.14,.95,.14,'#6e4a38');
  for(let i=0;i<4;i++)g.box(9.25,1.2+((i/2)|0)*.26,-3.1+(i%2)*.36,.55,.28,.3,'#c98a43',{r:.14});
  // ---- treadmill ----
  g.box(-8.6,.45,-6,4.4,.5,1.8,'#3f3c4a',{r:.15});
  for(const s of[-1,1]){g.box(-10.6,1.2,-6+s*.85,.14,1.6,.14,'#c7c5cf');g.box(-9.8,2,-6+s*.85,1.6,.12,.12,'#c7c5cf');}
  W.ground=g.mesh(); W.lid=lid.mesh();
  // ---- mountain ranges, pine forest, sky, moon and stars ----
  { const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
    const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
      return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;};
    const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
    // ridged multifractal: sharp crests with gullies running off them
    const ridged=(x,y)=>{let s=0,amp=.55,f=1,prev=1;for(let o=0;o<6;o++){let n=1-Math.abs(noise(x*f+o*19.1,y*f+o*7.7)*2-1);n*=n;s+=n*amp*prev;prev=Math.min(1,n*1.6);f*=2.07;amp*=.5;}return s;};
    const height=(x,z)=>{const r=Math.hypot(x,z);
      const foot=sm(112,190,r)*(5+14*noise(x*.022,z*.022));
      const range=sm(185,335,r)*(1-.45*sm(390,440,r));
      return -.9+foot+range*(ridged(x*.0105+3.7,z*.0105+1.3)*92*(.5+.9*noise(x*.006+11,z*.006+5)));};
    const mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
    const NA=420,NR=90,grid=[];
    for(let j=0;j<=NR;j++){const r=85+Math.pow(j/NR,1.15)*360;grid.push([]);
      for(let i=0;i<=NA;i++){const a=(i%NA)/NA*6.28318,x=Math.sin(a)*r,z=Math.cos(a)*r,y=height(x,z),e=2.2;
        let n=[height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)];const l=Math.hypot(...n);n=n.map(v=>v/l);
        const patch=noise(x*.07,z*.07),fine=noise(x*.19,z*.19);
        let c=mixc(hex('#3f6a37'),hex('#6a9148'),patch);                               // meadow and forest
        c=mixc(c,mixc(hex('#6d655c'),hex('#948574'),fine),Math.max(sm(24,44,y+patch*14),sm(.76,.55,n[1])*sm(10,22,y))); // bare rock
        c=mixc(c,hex('#eef3fb'),sm(38,50,y+fine*14-patch*6)*sm(.3,.58,n[1]));          // snow on the ledges
        grid[j].push([x,y,z,...n,0,0,...c,0]);}}
    const v=[];for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const A=grid[j][i],B=grid[j][i+1],C=grid[j+1][i+1],D=grid[j+1][i];v.push(A,B,C,A,C,D);}
    // pines along the foothills, which give the slopes their scale
    const cone=cyl(0,1,1,7);
    for(let k=0;k<2600;k++){const a=rand()*6.28318,r=108+Math.pow(rand(),1.3)*118,x=Math.sin(a)*r,z=Math.cos(a)*r,y=height(x,z);
      if(noise(x*.05+9,z*.05)<.42||y>30)continue;const s=1.1+rand()*1.3,col=mixc(hex('#23452c'),hex('#3f6b39'),rand());
      for(let tier=0;tier<3;tier++){const wd=s*(1.15-tier*.28),ht=s*1.7,ty=y+s*(.7+tier*.85);
        for(const t of cone){const nx=t[3]/wd,ny=t[4]/ht,nz=t[5]/wd,l=Math.hypot(nx,ny,nz)||1;v.push([x+t[0]*wd,ty+t[1]*ht,z+t[2]*wd,nx/l,ny/l,nz/l,0,0,...col,0]);}}}
    W.far=R.mesh(v,[1,1,1]);
    const n=batch();for(let i=0;i<260;i++){const a=rand()*6.2832,h=.12+rand()*.85,r=Math.sqrt(1-h*h);n.box(Math.sin(a)*r*330,h*330,Math.cos(a)*r*330,1,1,1,'#ffffff');}
    n.ball(-120,150,-260,13,'#fdf3cf',{s:18,t:12});W.stars=n.mesh();
    const top=[.16,.42,.82],low=[.72,.86,.97];
    W.sky=R.mesh(sphere(420,32,24).map(v=>{const k=Math.pow(Math.max(0,v[1]/420),.6);return[...v,...low.map((l,i)=>l+(top[i]-l)*k),0];}),[1,1,1]); }
  // ---- the battery hall under the road ----
  const u=batch();
  u.box(0,-8.3,-4,14,.4,14,'#2d2a3a');
  u.box(0,-4.4,-10.4,13,8,.4,'#4a4258');for(const s of[-1,1])u.box(s*6.4,-4.4,-4,.4,8,12.8,'#433c51');
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=-4.2+i*2.8,z=-8+j*3.4;
    u.tube(x,-6,z,1,1,3.8,'#3f8f86',{s:18});u.tube(x,-4,z,.45,.45,.4,'#d8d5de');u.tube(x,-7.7,z,1.12,1.12,.5,'#4a4552',{s:18});
    for(let k=0;k<3;k++)u.tube(x,-7+k*1.05,z,1.03,1.03,.28,'#8dff9b',{glow:1.6,s:18});
    u.tube(x,-2.3,z,.07,.07,3.2,'#d9a441');}
  W.under=u.mesh();
  return W;
}

// ---------- faces ----------
export function makeFaces(R,manga=false,look={}){
  const names=['deadpan','happy','neutral','tired','worried','shock','sad','smile','sleep','talk','shout','strain','old','oldTalk','oldSad'];
  const F={};
  for(const n of names)F[n]=canvasTex(R,512,512,x=>{x.scale(2,2);
    const old=n.startsWith('old'),k=old?n.slice(3).toLowerCase()||'smile':n;
    const skin='rgb(226,168,128)';x.lineCap='round';x.strokeStyle='#241a1c';x.fillStyle='#241a1c';
    const eye=(cx,h=30,lid=0)=>{const side=cx<128?-1:1;
      if(!manga){ // round white eye, thin rim, grey-brown iris, black pupil, two glints
        const ex=128+side*47,big=h>30,rx=big?30:25,ry=Math.max(3,(big?38:31)*(1-lid));
        x.save();x.beginPath();x.ellipse(ex,112,rx,ry,0,0,7);x.fillStyle='#fdfcfa';x.fill();x.clip();
        x.fillStyle=look.iris||'#6a5348';x.beginPath();x.arc(ex-side*3,115,big?13:18,0,7);x.fill();x.fillStyle='#140d12';x.beginPath();x.arc(ex-side*3,115,big?7:11,0,7);x.fill();
        x.fillStyle='#fff';x.beginPath();x.arc(ex+4,108,big?3.5:5.5,0,7);x.fill();x.beginPath();x.arc(ex-9,122,2.5,0,7);x.fill();x.restore();
        x.strokeStyle='#3a2a28';x.lineWidth=3.5;x.beginPath();x.ellipse(ex,112,rx,ry,0,0,7);x.stroke();
        if(look.lashes){x.lineWidth=6;x.beginPath();x.ellipse(ex,112,rx,ry,0,Math.PI*1.08,Math.PI*1.92);x.stroke();x.lineWidth=5;for(const k of[0,1]){x.beginPath();x.moveTo(ex+side*(rx-4-k*7),112-ry*(.55+k*.25));x.lineTo(ex+side*(rx+9-k*7),112-ry*(.78+k*.28));x.stroke();}}
        if(look.freckles){x.fillStyle='rgba(140,75,45,.75)';for(const[a,b]of[[-16,46],[-2,52],[12,45],[2,41]]){x.beginPath();x.arc(ex+a,112+b,3,0,7);x.fill();}}x.strokeStyle=x.fillStyle='#241a1c';return;}
      // Milo's half-lidded avatar eyes: flat heavy upper lid with a flick, big black iris cut off by it
      const ex=128+side*54,ry=h*.78,top=104+lid*13-(h>30?18:0),bot=112+ry*.72;
      const shape=()=>{x.beginPath();x.moveTo(ex-35,top+3);x.lineTo(ex+35,top+1);x.quadraticCurveTo(ex+30,bot,ex,bot+3);x.quadraticCurveTo(ex-30,bot,ex-35,top+3);x.closePath();};
      x.save();shape();x.fillStyle='#fbfaf8';x.fill();x.clip();x.fillStyle='#120d11';x.beginPath();x.arc(ex-side*2,(top+bot)/2+2,h>30?16:22,0,7);x.fill();
      x.fillStyle='#fff';x.beginPath();x.arc(ex+9,top+12,4.5,0,7);x.fill();x.restore();
      x.strokeStyle='#161015';x.lineWidth=13;x.beginPath();x.moveTo(ex-side*37,top+4);x.lineTo(ex+side*34,top);x.lineTo(ex+side*47,top-7);x.stroke();
      x.lineWidth=3.5;x.beginPath();x.moveTo(ex-side*22,bot+2);x.quadraticCurveTo(ex,bot+7,ex+side*30,bot-10);x.stroke();
      x.strokeStyle='#241a1c';x.fillStyle='#241a1c';};
    const line=(a,b,c,d,w=10)=>{x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();};
    const arc=(cy,r,a,b,cx=128)=>{x.lineWidth=11;x.beginPath();x.arc(cx,cy,r,a*Math.PI,b*Math.PI);x.stroke();};
    if(k==='sleep'){arc(100,20,.15,.85,82);arc(100,20,.15,.85,174);}
    else if(k==='strain'){line(64,94,100,110);line(64,122,100,110);line(192,94,156,110);line(192,122,156,110);}
    else if(k==='shock'){eye(82,36);eye(174,36);}
    else if(k==='tired'){eye(82,30,.62);eye(174,30,.62);}
    else if(k==='deadpan'){eye(82,30,.42);eye(174,30,.42);}
    else {eye(82,30,.14);eye(174,30,.14);}
    const sadish=['worried','sad','tired','shock','strain'].includes(k);
    const by=manga?-2:-4,bw=manga?7:9;line(manga?46:64,(sadish?70:62)+by,manga?98:98,(sadish?56:60)+by,bw);line(manga?210:192,(sadish?70:62)+by,manga?158:158,(sadish?56:60)+by,bw);
    if(['happy','smile'].includes(k)){if(manga)arc(148,46,.18,.82);else{x.lineWidth=8;x.beginPath();x.arc(128,142,40,.22*Math.PI,.78*Math.PI);x.stroke();}}
    else if(k==='deadpan'){x.lineWidth=7;x.beginPath();x.moveTo(104,188);x.quadraticCurveTo(116,178,134,184);x.stroke();}
    else if(k==='neutral'||k==='sleep')line(108,184,148,184);
    else if(k==='worried'&&!manga){x.lineWidth=9;x.beginPath();x.moveTo(88,190);for(let i=1;i<=4;i++)x.quadraticCurveTo(88+i*20-10,190+(i%2?-13:13),88+i*20,190);x.stroke();}
    else if(k==='sad'||k==='tired'||k==='worried')arc(214,34,1.22,1.78);
    else if(k==='shock'){x.beginPath();x.ellipse(128,186,20,28,0,0,7);x.fill();}
    else if(k==='talk'){x.beginPath();x.ellipse(128,180,26,19,0,0,7);x.fill();}
    else if(k==='shout'){x.beginPath();x.ellipse(128,184,42,30,0,0,7);x.fill();x.fillStyle='#e46a78';x.beginPath();x.ellipse(128,200,24,10,0,0,7);x.fill();}
    else if(k==='strain'){x.fillStyle='#fff';x.fillRect(92,170,72,30);x.lineWidth=8;x.strokeRect(92,170,72,30);line(92,185,164,185,5);}
    for(const cx of[58,198]){const gr=x.createRadialGradient(cx,158,2,cx,158,28);gr.addColorStop(0,manga?'rgba(215,90,75,.34)':'rgba(235,100,95,.22)');gr.addColorStop(1,'rgba(235,100,95,0)');x.fillStyle=gr;x.beginPath();x.arc(cx,158,28,0,7);x.fill();}
    if(old){x.strokeStyle='#8b6a86';x.lineWidth=7;for(const cx of[82,174]){x.beginPath();x.arc(cx,108,42,0,7);x.stroke();}line(124,108,132,108,7);}
  });
  return F;
}

// ink on the forearms (swirls on one, skull on the other) and the jeans print
export function makeOutfit(R){
  const c=(w,h,f)=>canvasTex(R,w*2,h*2,x=>{x.scale(2,2);x.lineCap='round';f(x,w,h);});
  const tribal=c(128,256,x=>{x.strokeStyle='rgba(30,22,30,.75)';x.lineWidth=3;for(let i=0;i<46;i++){const a=rand()*128,b=rand()*256;x.beginPath();x.arc(a,b,6+rand()*18,rand()*3,rand()*3+3);x.stroke();}
    x.fillStyle='rgba(25,18,24,.85)';for(let y=16;y<256;y+=26)for(let k=0;k<6;k++){x.beginPath();x.moveTo(k*22,y);x.lineTo(k*22+11,y-9);x.lineTo(k*22+22,y);x.fill();y+=0;}
x.strokeStyle='rgba(25,18,24,.9)';for(let i=0;i<13;i++){x.lineWidth=i%2?12:6;x.beginPath();x.arc(i%2?0:128,12+i*20,62,0,7);x.stroke();}
    x.lineWidth=5;for(let y=8;y<256;y+=34){x.beginPath();x.moveTo(30,y);x.lineTo(64,y+20);x.lineTo(98,y);x.stroke();}});
  const skull=c(128,256,x=>{x.fillStyle='rgba(40,30,36,.55)';for(let i=0;i<60;i++){x.beginPath();x.arc(rand()*128,rand()*256,4+rand()*11,0,7);x.fill();}
    x.fillStyle='#e4d3c4';x.beginPath();x.arc(64,108,44,0,7);x.fill();x.fillRect(40,128,48,38);
    x.fillStyle='#1b141b';for(const s of[46,82]){x.beginPath();x.ellipse(s,110,13,16,0,0,7);x.fill();}
    x.beginPath();x.moveTo(64,126);x.lineTo(55,143);x.lineTo(73,143);x.fill();for(let k=46;k<=82;k+=9)x.fillRect(k,150,4,17);});
  const jeans=n=>c(128,256,x=>{x.fillStyle='rgba(90,102,124,.3)';x.fillRect(0,0,128,256);
    for(let i=0;i<260;i++){x.fillStyle=rand()<.5?'rgba(255,255,255,.35)':'rgba(30,36,52,.35)';x.fillRect(rand()*128,rand()*256,2+rand()*9,1+rand()*3);}x.strokeStyle='rgba(40,46,62,.7)';x.lineWidth=4;for(let y=12;y<256;y+=21){x.beginPath();x.moveTo(0,y);x.lineTo(128,y+(rand()-.5)*8);x.stroke();}
    const cy=n?150:96;x.fillStyle='#15141c';x.beginPath();x.ellipse(64,cy,34,26,0,0,7);x.fill();x.fillRect(38,cy+34,52,30);
    x.strokeStyle='#fbfdff';x.lineWidth=7;for(let k=34;k<=94;k+=12){x.beginPath();x.moveTo(k,cy-20+rand()*16);x.lineTo(k+(rand()-.5)*8,cy+30+rand()*50);x.stroke();}
    x.lineWidth=9;x.beginPath();x.ellipse(64,cy-44,30,17,0,0,7);x.stroke();});
  return{ink:[tribal,skull],print:[jeans(0),jeans(1)]};
}

// shirt fronts: collar, buttons, braces, stripes, pockets
export function makeShirt(R,kind){
  return canvasTex(R,256,256,x=>{x.lineCap='round';
    const line=(a,b,c,d,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();};
    const dot=(cx,cy,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();};
    const collar=col=>{x.fillStyle=col;for(const s of[-1,1]){x.beginPath();x.moveTo(128,30);x.lineTo(128+s*56,0);x.lineTo(128+s*34,48);x.fill();}};
    if(kind==='braces'){collar('#ffffff');for(const s of[-1,1]){line(128+s*62,0,128+s*48,256,'#5a3424',20);dot(128+s*50,212,10,'#d9a441');}for(let y=62;y<230;y+=38)dot(128,y,6,'#8a7a66');}
    if(kind==='buttons'){collar('#ffffff');line(128,40,128,256,'rgba(0,0,0,.22)',5);for(let y=66;y<240;y+=42)dot(128,y,8,'#fff3d8');
      x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=5;x.strokeRect(166,72,54,50);}
    if(kind==='stripes'){for(let k=12;k<256;k+=36)line(k,0,k,256,'rgba(255,255,255,.6)',13);collar('#ffffff');}
    if(kind==='tee'){x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(128,0,48,30,0,0,7);x.fill();dot(128,118,34,'#fff1c4');dot(128,118,20,'#e4577a');}
    if(kind==='apron'){x.fillStyle='#e9c46a';x.fillRect(52,66,152,190);line(56,66,88,0,'#c99a3c',14);line(200,66,168,0,'#c99a3c',14);x.fillStyle='#c99a3c';x.fillRect(82,150,92,50);}
    if(kind==='suit'){x.fillStyle='#f4f1ea';x.beginPath();x.moveTo(78,0);x.lineTo(178,0);x.lineTo(128,150);x.fill();line(128,12,128,120,'#b4322f',24);
      line(78,0,128,154,'#15121a',14);line(178,0,128,154,'#15121a',14);line(50,40,215,230,'#e6b84a',30);for(const y of[182,222])dot(112,y,9,'#e6b84a');}
    if(kind==='hoodie'){x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.ellipse(128,0,70,46,0,0,7);x.fill();for(const s of[-1,1]){line(128+s*22,34,128+s*28,130,'#f4f1ea',8);dot(128+s*28,134,7,'#d9c9a0');}
      x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=7;x.beginPath();x.moveTo(52,256);x.lineTo(76,166);x.lineTo(180,166);x.lineTo(204,256);x.stroke();}
    if(kind==='plaid'){for(let k=18;k<256;k+=52){line(k,0,k,256,'rgba(20,20,35,.4)',18);line(0,k,256,k,'rgba(20,20,35,.4)',18);line(k+22,0,k+22,256,'rgba(255,255,255,.35)',5);line(0,k+22,256,k+22,'rgba(255,255,255,.35)',5);}collar('#e9e4d8');}
    if(kind==='dots'){for(let y=22;y<256;y+=46)for(let k=24;k<256;k+=52)dot(k+((y/46|0)%2)*24,y,10,'#fdf6ea');collar('#ffffff');}
    if(kind==='jersey'){line(0,44,256,44,'#fdf6ea',16);line(0,70,256,70,'#fdf6ea',7);x.fillStyle='#fdf6ea';x.font='120px Anton';x.textAlign='center';x.textBaseline='middle';x.fillText('7',128,164);}
    if(kind==='overalls'){x.fillStyle='#3f5f8f';x.fillRect(56,104,144,152);x.fillRect(0,222,256,34);for(const s of[-1,1]){line(128+s*62,108,128+s*82,0,'#3f5f8f',28);dot(128+s*56,122,11,'#e6b84a');}x.strokeStyle='#2c456b';x.lineWidth=7;x.strokeRect(94,150,68,50);}
    if(kind==='cardigan'){x.fillStyle='#f7f2e8';x.beginPath();x.moveTo(82,0);x.lineTo(174,0);x.lineTo(128,120);x.fill();line(82,0,128,122,'rgba(0,0,0,.3)',11);line(174,0,128,122,'rgba(0,0,0,.3)',11);line(128,122,128,256,'rgba(0,0,0,.3)',9);for(const y of[150,186,222])dot(144,y,9,'#f7f2e8');}
    if(kind==='floral'){for(let i=0;i<15;i++){const cx=22+(i*97)%220,cy=26+(i*61)%220;for(let k=0;k<5;k++)dot(cx+Math.cos(k*1.257)*11,cy+Math.sin(k*1.257)*11,8,i%2?'#fdf0f4':'#ffe08a');dot(cx,cy,6,'#c9413f');}}
    if(kind==='zigzag'){for(let y=84;y<230;y+=64){x.strokeStyle=y===148?'#ffd45a':'#fdf6ea';x.lineWidth=17;x.beginPath();x.moveTo(-10,y+18);for(let i=0;i<8;i++)x.lineTo(20+i*38,y+(i%2?18:-18));x.stroke();}}
    if(kind==='shawl'){x.fillStyle='#f0e4d0';x.beginPath();x.moveTo(0,0);x.lineTo(256,0);x.lineTo(128,150);x.fill();dot(128,140,14,'#c9413f');
      for(let k=20;k<240;k+=44)for(let y=180;y<256;y+=40)dot(k+((y/40|0)%2)*20,y,7,'#f0c7dc');}
  });
}

// pose: lean, drop, twist, thigh[L,R], knee[L,R], arm[L,R], elbow[L,R], spread, headX, headY, roll, pitch
export function avatar(R,W,F,who,x,y,z,yaw,pose,face){
  const u=W.unit, s=who.size||1;
  const p={lean:0,drop:0,twist:0,thigh:[0,0],knee:[0,0],arm:[0,0],elbow:[-.12,-.12],spread:.04,headX:0,headY:0,roll:0,pitch:0,...pose};
  const root=M.chain(M.t(x,y,z),M.ry(yaw),M.rz(p.roll),M.rx(p.pitch),M.s(s,s,s));
  const part=(base,mesh,col,px,py,pz,w,h,d,o={})=>R.add(mesh,M.chain(base,M.t(px,py,pz),M.s(w,h,d)),{tint:hex(col),
    rough:col===who.skin?.56:col===who.shoes?.34:col===who.hair?.38:.84,...o});
  const decal=(base,tex,px,py,pz,w,h,ry=0)=>R.add(u.quad,M.chain(base,M.t(px,py,pz),M.ry(ry),M.s(w,h,1)),{tex,noShadow:true});
  const hips=M.chain(root,M.t(0,1.34-p.drop,0),M.ry(-p.twist*.5));
  for(let i=0;i<2;i++){const sg=i?1:-1;
    const th=M.chain(hips,M.t(sg*.33,0,0),M.rx(p.thigh[i]));
    part(th,u.box,who.pants,0,-.34,0,.65,.72,.66);
    const sh=M.chain(th,M.t(0,-.66,0),M.rx(p.knee[i]));
    if(who.shorts){part(sh,u.box,who.skin,0,-.27,0,.6,.6,.61);part(sh,u.box,'#f4f1ea',0,-.4,0,.63,.18,.64);}else part(sh,u.box,who.pants,0,-.27,0,.645,.6,.655);part(sh,u.box,who.shoes,0,-.57,.03,.66,.24,.74);
    if(who.print){decal(th,who.print[0],0,-.34,.336,.62,.7);decal(sh,who.print[1],0,-.24,.334,.6,.46);part(sh,u.box,'#c9c6cf',0,-.66,.03,.69,.07,.77);}}
  const torso=M.chain(hips,M.rx(p.lean),M.ry(p.twist));
  const bw=who.wide||1,bd=who.deep||1;part(torso,u.box,who.shirt,0,.66,0,1.32*bw,1.32,.68*bd);
  part(torso,u.box,who.belt||who.pants,0,.04,0,1.34*bw,.14,.7*bd);
  if(who.front){decal(torso,who.front,0,.7,.34*bd+.007,1.2*bw,1.2);}
  if(who.skirt){part(torso,u.round,who.skirt,0,-.2,0,1.46*bw,.66,.86*bd);}
  for(let i=0;i<2;i++){const sg=i?1:-1;
    const a=M.chain(torso,M.t(sg*(.99+.66*(bw-1)),1.12,0),M.rz(sg*p.spread),M.rx(p.arm[i]));
    const long=who.long;
    part(a,u.box,who.shirt,0,-.2,0,.63,.66,.66);if(who.ink)part(a,u.box,who.shirt,0,-.53,0,.65,.14,.68);
    const f=M.chain(a,M.t(0,-.48,0),M.rx(p.elbow[i]));
    part(f,u.box,long?who.shirt:who.skin,0,-.24,0,.62,.6,.65);part(f,u.box,who.skin,0,-.6,0,.615,.22,.64);
    if(long)part(f,u.box,'#f4f1ea',0,-.48,0,.65,.09,.68);
    if(who.ink){const d=who.ink[i];
      for(const[px,pz,ry]of[[0,.33,0],[0,-.33,Math.PI],[sg*.315,0,sg*Math.PI/2]])decal(f,d,px,-.3,pz,.6,.82,ry);}
    if(who.book&&i===0){part(f,u.box,'#fdf6e3',.2,-.78,.24,.7,.08,.55);part(f,u.box,'#d9534f',.2,-.84,.24,.76,.06,.6);}
    if(who.pencil&&i===1)part(f,u.cyl,'#ffc531',0,-.86,.22,.11,.7,.11);}
  const head=M.chain(torso,M.t(0,1.32,0),M.ry(p.headY-p.twist*.5),M.rx(p.headX),M.t(0,.46,0),M.s(.93,.93,.93));
  part(head,u.head,who.skin,0,0,0,1,1,1);part(torso,u.cyl,who.skin,0,1.34,0,.5,.12,.5);
  R.add(u.face,M.chain(head,M.t(0,-.03,.526)),{tex:F[face],noShadow:true});
  R.add(W.hair[who.style||'swept'],head,{tint:hex(who.hair),rough:.36});
  if(who.cross){const silver='#dfe5f2',m={metal:1,rough:.24,emit:.06,noShadow:true};
    for(const sg of[-1,1])for(let k=0;k<13;k++){const q=k/13;part(torso,u.ball,silver,sg*.31*(1-q)*(1-q*.15),1.33-.55*q,.362+.012*q,.052,.064,.045,m);}
    part(torso,u.ball,silver,0,.78,.385,.1,.11,.07,m);
    part(torso,u.round,silver,0,.55,.39,.1,.46,.06,m);part(torso,u.round,silver,0,.62,.39,.34,.1,.06,m);
    for(const[px,py]of[[0,.78],[0,.32],[-.17,.62],[.17,.62],[0,.62]])part(torso,u.ball,'#ffffff',px,py,.405,.085,.085,.05,{metal:1,rough:.12,emit:.22,noShadow:true});}
  if(who.cap){part(head,u.round,who.cap,0,.55,-.02,1.22,.34,1.16);part(head,u.box,who.cap,0,.42,.64,.7,.1,.44);}
  if(who.tophat){part(head,u.cyl,'#27232e',0,.62,0,1.2,.1,1.2);part(head,u.cyl,'#27232e',0,1.02,0,.78,.76,.78);part(head,u.cyl,'#c9413f',0,.75,0,.8,.14,.8);}
  if(who.chef){part(head,u.cyl,'#ffffff',0,.66,0,.74,.4,.74);part(head,u.ball,'#ffffff',0,.94,0,1,.6,1);}
  if(who.glasses){const c=who.glasses,f={noShadow:true,rough:.3};for(const sg of[-1,1]){part(head,u.box,c,sg*.22,.17,.575,.34,.035,.03,f);part(head,u.box,c,sg*.22,-.09,.575,.34,.035,.03,f);
      for(const k of[-1,1])part(head,u.box,c,sg*.22+k*.16,.04,.575,.035,.29,.03,f);part(head,u.box,c,sg*.56,.1,.22,.03,.035,.72,f);}part(head,u.box,c,0,.1,.575,.12,.035,.03,f);}
  if(who.shades){const f={noShadow:true,rough:.12,metal:.6};for(const sg of[-1,1])part(head,u.round,'#14121a',sg*.22,.04,.575,.38,.27,.06,f);part(head,u.box,'#14121a',0,.1,.575,.14,.05,.04,f);}
  if(who.beard){part(head,u.round,who.beard,0,-.4,.43,.92,.34,.3);for(const sg of[-1,1])part(head,u.round,who.beard,sg*.49,-.22,.26,.17,.52,.5);part(head,u.box,'#7a3f3a',0,-.29,.59,.24,.05,.02,{noShadow:true});}
  if(who.beanie){part(head,u.round,who.beanie,0,.55,-.03,1.24,.5,1.18);part(head,u.round,who.beanie,0,.4,-.02,1.28,.18,1.22);part(head,u.ball,'#f4f1ea',0,.87,-.03,.3,.28,.3);}
  if(who.flatcap){part(head,u.round,who.flatcap,0,.6,.04,1.26,.2,1.24);part(head,u.box,who.flatcap,0,.5,.62,.8,.09,.3);}
  if(who.sunhat){part(head,u.cyl,who.sunhat,0,.52,0,1.95,.07,1.95);part(head,u.cyl,who.sunhat,0,.7,0,1.04,.34,1.04);part(head,u.cyl,'#c9413f',0,.59,0,1.07,.11,1.07);}
  if(who.phones){for(const sg of[-1,1]){part(head,u.round,who.phones,sg*.64,.02,-.02,.18,.44,.4,{rough:.3});part(head,u.box,who.phones,sg*.62,.4,-.02,.08,.5,.12);}part(head,u.box,who.phones,0,.68,-.02,1.28,.09,.14);}
  if(who.band)part(head,u.round,who.band,0,.3,-.01,1.2,.13,1.14);
  if(who.bow){for(const sg of[-1,1])part(M.chain(head,M.t(.28+sg*.14,.68,.18),M.rz(sg*.5)),u.round,who.bow,0,0,0,.28,.22,.14);part(head,u.ball,who.bow,.28,.68,.22,.14,.14,.14);}
  if(who.scarf){part(torso,u.round,who.scarf,0,1.31,.02,.92*bw,.22,.82*bd);part(torso,u.round,who.scarf,.22,.98,.38*bd,.24,.62,.1);}
  if(who.tie){part(torso,u.box,who.tie,0,1.2,.36*bd,.16,.14,.05);part(torso,u.box,who.tie,0,.82,.362*bd,.18,.66,.04);}
  if(who.bowtie)for(const sg of[-1,1])part(M.chain(torso,M.t(sg*.11,1.2,.37*bd),M.rz(sg*.35)),u.round,who.bowtie,0,0,0,.22,.17,.07);
  if(who.pearls)for(let k=0;k<=10;k++){const q=k/10*2-1;part(torso,u.ball,'#f7f3ea',q*.3,1.06+.22*q*q,.37*bd,.085,.085,.07,{rough:.2,emit:.08,noShadow:true});}
  if(who.backpack){part(torso,u.round,who.backpack,0,.66,-.34*bd-.24,.94*bw,1.04,.46);for(const sg of[-1,1])part(torso,u.box,who.backpack,sg*.42*bw,.9,.35*bd,.13,.86,.04);}
  if(who.satchel){part(torso,u.round,who.satchel,.76*bw,.02,.08,.26,.5,.56);part(torso,u.box,who.satchel,.1,.7,.36*bd,.11,1.6,.03,{noShadow:true});}
  if(who.mustache)for(const sg of[-1,1])part(M.chain(head,M.t(sg*.12,-.17,.57),M.rz(-sg*.25)),u.round,who.hair,0,0,0,.28,.11,.1,{noShadow:true});
}
