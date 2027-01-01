// Chunky glossy block hair, in head space: the head is 1.1 wide, 1 tall, face toward +z.
import { M, rbox, lock } from './geometry.js';

export function makeHair(R){
  const piece=(o,x,y,z,w,h,d,{rx=0,ry=0,rz=0,shade=1,r=.09}={})=>{
    const m=M.chain(M.t(x,y,z),M.ry(ry),M.rz(rz),M.rx(rx));
    for(const t of rbox(w,h,d,r,4)){const p=[0,1,2].map(k=>m[k]*t[0]+m[4+k]*t[1]+m[8+k]*t[2]+m[12+k]),n=[0,1,2].map(k=>m[k]*t[3]+m[4+k]*t[4]+m[8+k]*t[5]);
      const s=shade*(1+.5*Math.max(0,n[1]*.6+n[2]*.4-.25));o.push([...p,...n,0,0,s,s,s,0]);}};
  const finish=o=>R.mesh(o,[1,1,1]);
  const base=(o,low)=>{piece(o,0,.5,-.04,1.2,.24,1.14,{shade:.85});piece(o,0,(.5+low)/2,-.52,1.18,.55-low,.2,{shade:.8});
    for(const s of[-1,1])piece(o,s*.57,.18,-.14,.14,.66,.82,{shade:.82});};
  const H={};
  { const o=[];base(o,-.34);   // swept up and over
    for(let i=0;i<5;i++)piece(o,-.44+i*.22,.68+(i%2)*.04,.06,.24,.24,1.02,{rx:-.16,rz:-.1,shade:.95+(i%2)*.15});
    for(const s of[-1,1])piece(o,s*.56,.06,.3,.14,.5,.18);H.swept=finish(o);}
  { const o=[];base(o,-.34);   // high front roll
    for(let k=0;k<3;k++)piece(o,.02*k,.62+k*.14,.4-k*.16,1.14-k*.14,.2,.34,{rx:-.25,shade:.9+k*.12});
    for(let i=0;i<4;i++)piece(o,-.39+i*.26,.66,-.24,.25,.2,.62,{shade:1-(i%2)*.14});H.quiff=finish(o);}
  { const o=[];base(o,-.36);   // bun
    for(let i=0;i<3;i++)piece(o,-.37+i*.37,.62,.12,.38,.22,.9,{rz:(1-i)*.16,shade:.92+i*.08});
    piece(o,0,.82,-.38,.54,.46,.54,{r:.22,shade:1.05});for(const s of[-1,1])piece(o,s*.57,-.08,.24,.16,.7,.22);H.bun=finish(o);}
  { const o=[];base(o,-.9);    // long
    for(const s of[-1,1]){piece(o,s*.3,.64,.12,.62,.24,.96,{rz:-s*.22,shade:1+s*.06});piece(o,s*.6,-.24,.1,.2,1.34,.5,{rz:s*.06});}
    piece(o,0,-.42,-.52,1.24,1.1,.24,{shade:.86});H.long=finish(o);}
  { const o=[];                  // Milo: a wispy, layered mop of thin pointed strands
    let q=7;const rn=()=>(q=(q*16807)%2147483647)/2147483647;
    const strand=(a,b,c,w=.15,sh=1)=>o.push(...lock(a,b,c,w,w*.42,sh*(.75+rn()*.45)));
    piece(o,0,.47,-.05,1.14,.22,1.08,{r:.11,shade:.75});piece(o,0,.12,-.5,1.1,.66,.18,{shade:.7});
    for(let i=0;i<84;i++){const a=i*2.39996,low=i/84,R=.5+low*.26,sn=Math.sin(a),cs=Math.cos(a),front=cs>.45;
      strand([sn*.1,.66+rn()*.08,cs*.1-.06],[sn*R*.75,.8+(1-low)*.12+rn()*.06,cs*R*.75],
        [sn*R*1.08+(rn()-.5)*.2,(front?.52:.5-low*.42)+rn()*.14,cs*R*1.02+(rn()-.5)*.16],.17);}
    for(let i=0;i<19;i++){const x=-.54+i*.06+(rn()-.5)*.05;                  // fringe over the brows
      strand([x*.45,.7,.14],[x*.85,.64+rn()*.08,.74],[x*1.06+(i<8?-.09:.09)*(.4+rn()),.17+rn()*.17+Math.abs(x)*.04,.6],.115+rn()*.05);}
    for(const s of[-1,1])for(let k=0;k<9;k++){const z=.4-k*.1;
      strand([s*.3,.66,z*.6],[s*(.74+rn()*.08),.52,z],[s*(.6+rn()*.14),-.06-rn()*.24+(k<2?.04:0),z+(rn()-.5)*.14],.14);}
    for(let k=0;k<13;k++){const x=-.54+k*.09;strand([x*.4,.68,-.3],[x,.5,-.78],[x*1.12,-.28-rn()*.14,-.56],.17);}
    for(const[x,z,dx,y]of[[-.1,.1,-.5,1.0],[.14,-.1,.55,.98],[0,-.2,.12,1.08],[-.2,-.2,-.62,.8],[.24,.14,.66,.78]])
      strand([x*.4,.66,z],[x+dx*.35,y+.06,z],[x+dx,y-.06,z+.08],.1);
    H.messy=finish(o);}
  const cap=(o,low=.06)=>{piece(o,0,.5,-.02,1.17,.2,1.12,{shade:.9});piece(o,0,(.5+low)/2,-.52,1.15,.5-low,.17,{shade:.82});for(const s of[-1,1])piece(o,s*.555,.3,-.12,.11,.4,.8,{shade:.85});};
  const ball=(o,x,y,z,d,shade=1)=>piece(o,x,y,z,d,d,d,{r:d*.48,shade});
  { const o=[];for(let i=0;i<46;i++){const a=i*2.39996,k=i/46,y=.86-k*.6,R=.22+k*.52,x=Math.sin(a)*R,z=Math.cos(a)*R-.08;if(z>.4&&y<.55)continue;ball(o,x,y,z,.36,.8+(i%5)*.08);}H.afro=finish(o);}
  { const o=[];cap(o,.0);for(let i=0;i<34;i++){const a=i*2.39996,k=i/34,x=Math.sin(a)*k*.52,z=Math.cos(a)*k*.5;ball(o,x,.62-k*k*.1,z,.24,.85+(i%4)*.1);}for(let i=0;i<7;i++)ball(o,-.45+i*.15,.46,.52,.19,1);H.curly=finish(o);}
  { const o=[];cap(o);for(let i=0;i<26;i++){const a=i*2.39996,k=Math.sqrt(i/26),x=Math.sin(a)*k*.5,z=Math.cos(a)*k*.48;
      o.push(...lock([x*.8,.52,z*.8],[x*1.1,.78,z*1.1],[x*1.45,.98-k*.16,z*1.35],.2,.1,.8+(i%4)*.12));}H.spiky=finish(o);}
  { const o=[];base(o,-.34);for(const s of[-1,1]){piece(o,s*.59,-.05,-.04,.2,.9,.9,{rz:s*.05,shade:.95,r:.1});piece(o,s*.5,-.44,.04,.24,.18,.8,{shade:1.05});}
    piece(o,0,-.08,-.55,1.2,.85,.22,{shade:.88});piece(o,0,.6,.05,1.16,.2,1.06,{r:.1,shade:1.05});piece(o,0,.43,.53,1.12,.2,.14,{shade:1});H.bob=finish(o);}
  { const o=[];base(o,-.24);piece(o,0,.62,.08,1.1,.18,.98,{shade:1});for(const s of[-1,1]){ball(o,s*.72,.18,-.18,.26,.75);ball(o,s*.82,-.08,-.18,.34,1);ball(o,s*.86,-.36,-.18,.27,.92);ball(o,s*.86,-.56,-.18,.18,1.05);}
    piece(o,0,.44,.53,1.06,.14,.13,{shade:.9});H.pigtails=finish(o);}
  { const o=[];cap(o,-.1);piece(o,0,.6,.02,1.12,.18,1.02,{shade:1.05});ball(o,0,.5,-.68,.34,.85);o.push(...lock([0,.5,-.7],[0,.3,-1.12],[0,-.55,-.8],.42,.24,1));H.ponytail=finish(o);}
  { const o=[];piece(o,0,.47,-.04,1.15,.14,1.08,{r:.07,shade:.8});piece(o,0,.2,-.52,1.14,.42,.09,{shade:.72});for(const s of[-1,1])piece(o,s*.555,.28,-.16,.07,.34,.72,{shade:.76});H.buzz=finish(o);}
  { const o=[];for(const s of[-1,1])piece(o,s*.57,.08,-.18,.13,.34,.7,{shade:.9});piece(o,0,.04,-.55,1.1,.34,.15,{shade:.85});H.bald=finish(o);}
  { const o=[];for(const s of[-1,1])piece(o,s*.555,.24,-.14,.08,.3,.7,{shade:.5});for(let i=0;i<8;i++)piece(o,0,.68+Math.sin(i/7*3.14)*.2,.46-i*.135,.2,.4,.17,{rx:.5-i*.15,shade:.85+(i%3)*.14,r:.06});H.mohawk=finish(o);}
  return H;
}
