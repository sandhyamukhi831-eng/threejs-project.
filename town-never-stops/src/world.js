// Static town, characters and their faces.
import { M, rbox, cyl, sphere, quad } from './geometry.js';
export const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
let rnd = 7; export const rand = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;

export function canvasTex(R,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return R.texture(c);}

export function makeWorld(R){
  const W = {};
  const unit = {
    box: R.mesh(rbox(1,1,1,.06,2),[1,1,1]), round: R.mesh(rbox(1,1,1,.22,4),[1,1,1]),
    cyl: R.mesh(cyl(.5,.5,1,14),[1,1,1]), cone: R.mesh(cyl(.02,.5,1,14),[1,1,1]),
    ball: R.mesh(sphere(.5),[1,1,1]), quad: R.mesh(quad(1,1),[1,1,1]),
  };
  W.unit = unit;
  // static batch
  function batch(){
    const v=[];
    const add=(tris,color,m,glow=0)=>{const c=[...hex(color),glow];for(const t of tris){
      const p=[0,1,2].map(r=>m[r]*t[0]+m[4+r]*t[1]+m[8+r]*t[2]+m[12+r]);
      const n=[0,1,2].map(r=>m[r]*t[3]+m[4+r]*t[4]+m[8+r]*t[5]);
      v.push([...p,...n,t[6],t[7],...c]);}};
    const box=(x,y,z,w,h,d,color,o={})=>add(rbox(w,h,d,o.r??.08,o.n??2),color,M.chain(M.t(x,y,z),M.ry(o.ry||0),M.rx(o.rx||0),M.rz(o.rz||0)),o.glow||0);
    const tube=(x,y,z,rt,rb,h,color,o={})=>add(cyl(rt,rb,h,o.s||14),color,M.chain(M.t(x,y,z),M.ry(o.ry||0),M.rx(o.rx||0),M.rz(o.rz||0)),o.glow||0);
    const ball=(x,y,z,r,color,o={})=>add(sphere(r,o.s||12,o.t||8),color,M.t(x,y,z),o.glow||0);
    return {box,tube,ball,mesh:()=>R.mesh(v,[1,1,1])};
  }

  // ---- ground (the middle panel can open to show the batteries) ----
  const g=batch(), lid=batch();
  const stones=['#9c8678','#aa9584','#8d7a70','#a18c7c','#968274'];
  for(let x=-30;x<30;x+=1.5)for(let z=-28;z<34;z+=1.5){
    const inside = x>=-6&&x<6&&z>=-10&&z<2;
    const r=Math.hypot(x+.75,z+4.25);
    const col = Math.abs(r-9)<1 ? '#8f776c' : stones[(rand()*5)|0];
    (inside?lid:g).box(x+.75,-.25+rand()*.025,z+.75,1.44,.5,1.44,col,{r:.12,n:1});
  }
  for(const[x,z,w,d]of[[-18.2,2,24,62],[18.2,2,24,62],[0,-19,12.4,18],[0,18,12.4,32]])g.box(x,-.62,z,w,.2,d,'#6d5a55');
  // ---- houses ----
  const wall=['#e8a27c','#f2d08a','#9fc0b4','#d98c8c','#b7a7d1','#e9e0c9','#8fb0cf'];
  const roof=['#8c3f4b','#4f5d7e','#a5553a','#5d6e58'];
  const house=(x,z,ry,w,h)=>{
    const c=wall[(rand()*wall.length)|0], rc=roof[(rand()*4)|0];
    const L=(lx,lz)=>[x+Math.cos(ry)*lx+Math.sin(ry)*lz, z-Math.sin(ry)*lx+Math.cos(ry)*lz];
    const B=(lx,y,lz,bw,bh,bd,col,o={})=>{const[px,pz]=L(lx,lz);g.box(px,y,pz,bw,bh,bd,col,{...o,ry});};
    B(0,h/2,0,w,h,4,c,{r:.15});
    B(0,.35,.05,w+.15,.7,4.1,'#7a6663');
    for(const s of[-1,1])B(s*w*.26,h+.85,0,w*.62,.35,4.6,rc,{rz:-s*.62});
    B(0,h+.45,-.05,w*.55,.9,3.8,c);B(0,h+1.15,-.1,w*.25,.6,3.6,c);
    B(w*.28,h+1.6,-.8,.6,1.4,.6,'#8a5a50');
    B(0,1.1,2.02,1.15,2.2,.14,'#6b4636');B(.34,1.1,2.12,.13,.13,.08,'#ffd66b');
    B(0,2.45,2.3,1.9,.14,.8,rc,{rx:.25});
    for(let wy=3.7;wy<h-.7;wy+=2.3)for(const s of[-1,1]){
      B(s*w*.24,wy,2.02,1.25,1.45,.12,'#fbf3e4');B(s*w*.24,wy,2.08,.98,1.18,.08,'#ffcf6e',{glow:.5,r:.02});
      B(s*w*.24,wy,2.14,.09,1.18,.05,'#fbf3e4');B(s*w*.24,wy,2.14,.98,.09,.05,'#fbf3e4');
      B(s*w*.24,wy-.85,2.2,1.4,.22,.4,'#8a5a45');
      for(let k=-2;k<=2;k++){const[px,pz]=L(s*w*.24+k*.26,2.25);g.ball(px,wy-.66,pz,.14,k%2?'#e4577a':'#5f9a55',{s:8,t:6});}
    }
  };
  for(let i=-3;i<=3;i++)house(i*5.6,-21-(Math.abs(i)%2)*1.2,0,5.2,6+rand()*3);
  for(let i=0;i<8;i++){house(-17.5-(i%2),-15+i*5.6,Math.PI/2,5.1,5.5+rand()*3);house(17.5+(i%2),-15+i*5.6,-Math.PI/2,5.1,5.5+rand()*3);}
  for(let i=-3;i<=3;i++)house(i*5.6,30,Math.PI,5.2,5.5+rand()*2.5);
  // ---- trees, benches, barrels, flower tubs ----
  for(const[x,z]of[[-12,-13],[12,-13],[-13,3],[13,4],[-12,14],[12,15]]){
    g.tube(x,1.1,z,.22,.34,2.2,'#6e4a38');for(let k=0;k<7;k++)g.ball(x+(rand()-.5)*1.6,2.8+rand()*1.3,z+(rand()-.5)*1.6,.75+rand()*.35,['#5f9a55','#78ad58','#4f8552'][k%3]);
    g.tube(x,.2,z,.8,.7,.4,'#8d7a75');}
  for(const[x,z,ry]of[[-6,-13,0],[9,8,-1.2],[-10,8,1.2]]){g.box(x,.65,z,2.2,.16,.7,'#8a5a3c',{ry});g.box(x,.35,z,1.8,.5,.35,'#4a4552',{ry});}
  for(const[x,z]of[[11,-8],[11.8,-7],[-11.5,-3],[8,-12]]){g.tube(x,.6,z,.45,.45,1.2,'#9a6841');g.tube(x,.3,z,.49,.49,.1,'#4a4552');g.tube(x,.9,z,.49,.49,.1,'#4a4552');}
  // ---- lamp posts ----
  W.lamps=[];
  for(const[x,z]of[[-6.8,-11],[6.8,-11],[-10,-2],[10,-1],[-7,6.5],[7,6.5],[-4,14],[4,14]]){
    g.tube(x,2.3,z,.09,.13,4.6,'#34313f');g.tube(x,.2,z,.3,.38,.4,'#34313f');g.box(x,4.7,z,.55,.1,.55,'#34313f');
    g.box(x,5.05,z,.42,.6,.42,'#ffd27a',{glow:2.2,r:.12});g.tube(x,5.5,z,.02,.42,.35,'#34313f');W.lamps.push([x,4.9,z]);}
  // ---- strings of bulbs ----
  const cols=['#ffd27a','#ff9a8b','#9fe0ff','#fff1c4'];
  for(const[a,b]of[[[-6.8,5.4,-11],[6.8,5.4,-11]],[[-10,5.4,-2],[-6.8,5.4,-11]],[[6.8,5.4,-11],[10,5.4,-1]],[[-10,5.4,-2],[-7,5.4,6.5]],[[10,5.4,-1],[7,5.4,6.5]]])
    for(let i=1;i<18;i++){const u=i/18,p=a.map((v,k)=>v+(b[k]-v)*u);p[1]-=Math.sin(u*Math.PI)*.9;g.ball(...p,.1,cols[i%4],{glow:2,s:6,t:4});}
  // ---- sign posts and board, lever base ----
  for(const s of[-1,1]){g.tube(s*4.3,4,-14,.22,.28,8,'#5a3d31');g.ball(s*4.3,8.2,-14,.34,'#c9a24b');}
  g.box(0,7.2,-13.9,9.2,3.4,.35,'#5a3d31',{r:.15});
  for(let i=0;i<17;i++)g.ball(-4.4+i*.55,9.05,-13.75,.11,'#ffd27a',{glow:2.4,s:6,t:4});
  g.box(2.6,.55,-12.6,1.3,1.1,1,'#575361',{r:.15});g.box(2.6,1.15,-12.6,1.45,.14,1.15,'#8d8896');
  // ---- bakery stall ----
  g.box(8.2,.95,-4,2.6,.18,1.4,'#a8754a');for(const s of[-1,1])for(const t of[-1,1])g.box(8.2+s*1.15,.45,-4+t*.55,.16,.9,.16,'#6e4a38');
  for(const s of[-1,1])g.tube(8.2+s*1.5,2,-4.9,.07,.07,4,'#6e4a38');
  for(let i=0;i<7;i++)g.box(6.95+i*.42,4,-4.3,.42,.12,1.8,i%2?'#fff3df':'#d9534f',{rx:.28});
  for(let i=0;i<5;i++){g.box(9.1-(i%2)*.1,1.2+((i/3)|0)*.28,-4.3+(i%3)*.35,.6,.3,.32,'#c98a43',{r:.14,n:3});}
  g.box(8.2,2.2,-6.4,2.6,2.6,1,'#b5654c');g.box(8.2,1.8,-5.88,1.2,.9,.1,'#ff8a3c',{glow:1.2});
  // ---- treadmill ----
  g.box(-8,.45,-6,4.4,.5,1.8,'#3f3c4a',{r:.15});
  for(const s of[-1,1]){g.box(-10,1.2,-6+s*.85,.14,1.6,.14,'#c7c5cf');g.box(-9.2,2,-6+s*.85,1.6,.12,.12,'#c7c5cf');}
  W.ground=g.mesh(); W.lid=lid.mesh();
  // ---- battery hall under the square ----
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
export function makeFaces(R){
  const names=['deadpan','happy','neutral','tired','worried','shock','sad','smile','sleep','talk','shout','strain','old','oldTalk','oldSad'];
  const F={};
  for(const n of names)F[n]=canvasTex(R,256,256,x=>{
    const old=n.startsWith('old'),k=old?n.slice(3).toLowerCase()||'smile':n;
    const skin='rgb(226,168,128)';x.lineCap='round';x.strokeStyle='#241a1c';x.fillStyle='#241a1c';
    const eye=(cx,h=30,lid=0)=>{const ry=h*.8;x.save();x.beginPath();x.ellipse(cx,110,34,ry,0,0,7);x.clip();x.fillStyle='#fff';x.fillRect(cx-36,60,72,100);
      x.fillStyle='#17101a';x.beginPath();x.arc(cx,112,19,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx+7,108,5,0,7);x.fill();
      x.fillStyle=skin;x.fillRect(cx-36,60,72,50-ry+lid*ry);x.restore();
      const top=110-ry+lid*ry,half=34*Math.sqrt(Math.max(.2,1-Math.pow((top-110)/ry,2)));
      x.strokeStyle='#17101a';x.lineWidth=11;x.beginPath();x.moveTo(cx-half-5,top+4);x.quadraticCurveTo(cx,top-5,cx+half+5,top+4);x.stroke();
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
    line(62,sadish?66:60,104,sadish?50:60,9);line(194,sadish?66:60,152,sadish?50:60,9);
    if(['happy','smile'].includes(k))arc(148,46,.18,.82);
    else if(k==='deadpan'){x.lineWidth=8;x.beginPath();x.arc(128,200,18,1.25*Math.PI,1.7*Math.PI);x.stroke();}
    else if(k==='neutral'||k==='sleep')line(108,184,148,184);
    else if(k==='sad'||k==='tired'||k==='worried')arc(214,34,1.22,1.78);
    else if(k==='shock'){x.beginPath();x.ellipse(128,186,20,28,0,0,7);x.fill();}
    else if(k==='talk'){x.beginPath();x.ellipse(128,180,26,19,0,0,7);x.fill();}
    else if(k==='shout'){x.beginPath();x.ellipse(128,184,42,30,0,0,7);x.fill();x.fillStyle='#e46a78';x.beginPath();x.ellipse(128,200,24,10,0,0,7);x.fill();}
    else if(k==='strain'){x.fillStyle='#fff';x.fillRect(92,170,72,30);x.lineWidth=8;x.strokeRect(92,170,72,30);line(92,185,164,185,5);}
    x.fillStyle='rgba(240,100,100,.35)';for(const cx of[52,204]){x.beginPath();x.ellipse(cx,152,22,12,0,0,7);x.fill();}
    if(old){x.strokeStyle='#8b6a86';x.lineWidth=7;for(const cx of[82,174]){x.beginPath();x.arc(cx,108,42,0,7);x.stroke();}line(124,108,132,108,7);}
  });
  return F;
}

// hair tufts: fringe over the brows, spikes on top, side locks
const TUFTS=[
  ...[-.47,-.33,-.19,-.05,.09,.23,.37,.49].map((x,i)=>[x,.47,.5,x*.5+(i%2?.42:.3),Math.PI-.2,.3+(i%3)*.08]),
  ...[-.42,-.14,.14,.42].flatMap((x,i)=>[[x,.55,.28,1.15+(i%2)*.25,.25,.5],[x,.6,0,1.35-(i%3)*.2,-.2,.56],[x,.55,-.3,-1.2+(i%2)*.3,-.5,.5]]),
  ...[-1,1].flatMap(s=>[[s*.56,.34,.16,-s*2.75,0,.44],[s*.56,.22,-.18,-s*2.95,0,.52],[s*.45,.56,.05,-s*1.0,0,.34]])];

// ink on the forearms (swirls on one, skull on the other) and the jeans print
export function makeOutfit(R){
  const c=(w,h,f)=>canvasTex(R,w,h,x=>{x.lineCap='round';f(x,w,h);});
  const tribal=c(128,256,x=>{x.strokeStyle='rgba(25,18,24,.9)';for(let i=0;i<13;i++){x.lineWidth=i%2?12:6;x.beginPath();x.arc(i%2?0:128,12+i*20,62,0,7);x.stroke();}
    x.lineWidth=5;for(let y=8;y<256;y+=34){x.beginPath();x.moveTo(30,y);x.lineTo(64,y+20);x.lineTo(98,y);x.stroke();}});
  const skull=c(128,256,x=>{x.fillStyle='rgba(40,30,36,.55)';for(let i=0;i<60;i++){x.beginPath();x.arc(rand()*128,rand()*256,4+rand()*11,0,7);x.fill();}
    x.fillStyle='#e4d3c4';x.beginPath();x.arc(64,108,44,0,7);x.fill();x.fillRect(40,128,48,38);
    x.fillStyle='#1b141b';for(const s of[46,82]){x.beginPath();x.ellipse(s,110,13,16,0,0,7);x.fill();}
    x.beginPath();x.moveTo(64,126);x.lineTo(55,143);x.lineTo(73,143);x.fill();for(let k=46;k<=82;k+=9)x.fillRect(k,150,4,17);});
  const jeans=n=>c(128,256,x=>{x.fillStyle='rgba(90,102,124,.3)';x.fillRect(0,0,128,256);x.strokeStyle='rgba(40,46,62,.7)';x.lineWidth=4;for(let y=12;y<256;y+=21){x.beginPath();x.moveTo(0,y);x.lineTo(128,y+(rand()-.5)*8);x.stroke();}
    const cy=n?150:96;x.fillStyle='#15141c';x.beginPath();x.ellipse(64,cy,34,26,0,0,7);x.fill();x.fillRect(38,cy+34,52,30);
    x.strokeStyle='#fbfdff';x.lineWidth=7;for(let k=34;k<=94;k+=12){x.beginPath();x.moveTo(k,cy-20+rand()*16);x.lineTo(k+(rand()-.5)*8,cy+30+rand()*50);x.stroke();}
    x.lineWidth=9;x.beginPath();x.ellipse(64,cy-44,30,17,0,0,7);x.stroke();});
  return{ink:[tribal,skull],print:[jeans(0),jeans(1)]};
}

// ---------- blocky avatar ----------
// pose: lean, drop, thigh[L,R], knee[L,R], arm[L,R], spread, headX, headY, roll, pitch
export function avatar(R,W,F,who,x,y,z,yaw,pose,face){
  const u=W.unit, s=who.size||1;
  const p={lean:0,drop:0,thigh:[0,0],knee:[0,0],arm:[0,0],spread:.06,headX:0,headY:0,roll:0,pitch:0,...pose};
  const root=M.chain(M.t(x,y,z),M.ry(yaw),M.rz(p.roll),M.rx(p.pitch),M.s(s,s,s));
  const part=(base,mesh,col,px,py,pz,w,h,d,o={})=>R.add(mesh,M.chain(base,M.t(px,py,pz),M.s(w,h,d)),{tint:hex(col),...o});
  const hips=M.chain(root,M.t(0,1.34-p.drop,0));
  for(let i=0;i<2;i++){const sg=i?1:-1;
    const th=M.chain(hips,M.t(sg*.27,0,0),M.rx(p.thigh[i]));
    part(th,u.box,who.pants,0,-.33,0,.46,.74,.5);
    const sh=M.chain(th,M.t(0,-.66,0),M.rx(p.knee[i]));
    part(sh,u.box,who.pants,0,-.27,0,.44,.62,.48);part(sh,u.box,who.shoes,0,-.58,.1,.5,.26,.7);
    if(who.print){R.add(u.quad,M.chain(th,M.t(0,-.34,.256),M.s(.42,.68,1)),{tex:who.print[0],noShadow:true});
      R.add(u.quad,M.chain(sh,M.t(0,-.22,.246),M.s(.4,.5,1)),{tex:who.print[1],noShadow:true});
      part(sh,u.box,'#c9c6cf',0,-.66,.1,.53,.08,.73);}}
  const torso=M.chain(hips,M.rx(p.lean));
  part(torso,u.box,who.shirt,0,.62,0,1.1,1.28,.62);
  part(torso,u.box,who.pants,0,.06,0,1.04,.2,.64);
  if(who.sash)part(M.chain(torso,M.t(0,.66,.33),M.rz(.75)),u.box,who.sash,0,0,0,.2,1.45,.05);
  if(who.apron)part(torso,u.box,who.apron,0,.4,.33,.82,.95,.06);
  for(let i=0;i<2;i++){const sg=i?1:-1;
    const a=M.chain(torso,M.t(sg*.7,1.14,0),M.rz(sg*p.spread),M.rx(p.arm[i]));
    if(who.ink){const d=who.ink[i];
      part(a,u.box,who.shirt,0,-.22,0,.4,.62,.46);part(a,u.box,who.skin,0,-.84,0,.37,.66,.42);part(a,u.box,who.skin,0,-1.2,0,.39,.1,.44);
      for(const[px,pz,ry]of[[0,.216,0],[0,-.216,Math.PI],[sg*.191,0,sg*Math.PI/2]])
        R.add(u.quad,M.chain(a,M.t(px,-.84,pz),M.ry(ry),M.s(ry&&px?.4:.35,.64,1)),{tex:d,noShadow:true});}
    else{part(a,u.box,who.shirt,0,-.34,0,.36,.86,.42);part(a,u.box,who.skin,0,-.93,0,.32,.4,.36);}
    if(who.book&&i===0){part(a,u.box,'#fdf6e3',.2,-1.12,.2,.7,.08,.55);part(a,u.box,'#d9534f',.2,-1.18,.2,.76,.06,.6);}
    if(who.pencil&&i===1)part(a,u.cyl,'#ffc531',0,-1.2,.18,.11,.7,.11);}
  const head=M.chain(torso,M.t(0,1.28,0),M.ry(p.headY),M.rx(p.headX),M.t(0,.5,0));
  part(head,u.round,who.skin,0,0,0,1.06,.98,.98);
  R.add(u.quad,M.chain(head,M.t(0,-.03,.497),M.s(.9,.9,1)),{tex:F[face],noShadow:true});
  part(head,u.round,who.hair,0,.42,-.06,who.messy?1.16:1.14,who.messy?.5:.4,1.12);part(head,u.round,who.hair,0,.08,-.44,1.12,.8,.32);
  if(who.messy){
    // tufts: [x,y,z, tilt sideways, tilt forward, length]
    for(const[px,py,pz,rz,rx,l]of TUFTS)part(M.chain(head,M.t(px,py,pz),M.rz(rz),M.rx(rx)),u.cone,who.hair,0,l*.38,0,.3,l,.15);}
  if(who.cross){const silver='#e8ecf4';
    for(const sg of[-1,1])for(let k=0;k<6;k++)part(torso,u.ball,silver,sg*(.27-k*.047),1.25-k*.085,.33,.075,.075,.06,{emit:.18,noShadow:true});
    part(torso,u.box,silver,0,.6,.345,.08,.38,.05,{emit:.22});part(torso,u.box,silver,0,.67,.345,.25,.08,.05,{emit:.22});}
  if(who.bun)part(head,u.ball,who.hair,0,.56,-.42,.56,.56,.56);
  if(who.cap){part(head,u.round,who.cap,0,.5,-.02,1.16,.34,1.12);part(head,u.box,who.cap,0,.42,.64,.7,.1,.44);}
  if(who.tophat){part(head,u.cyl,'#27232e',0,.62,0,1.2,.1,1.2);part(head,u.cyl,'#27232e',0,1.02,0,.78,.76,.78);part(head,u.cyl,'#c9413f',0,.75,0,.8,.14,.8);}
  if(who.chef){part(head,u.cyl,'#ffffff',0,.66,0,.74,.4,.74);part(head,u.ball,'#ffffff',0,.94,0,1,.6,1);}
  if(who.mustache)for(const sg of[-1,1])part(M.chain(head,M.t(sg*.13,-.17,.52),M.rz(-sg*.25)),u.round,who.hair,0,0,0,.28,.11,.1,{noShadow:true});
}
