// Sculpted hair styles in head space: head radius .56, top at y = .5, face toward +z.
import { lathe, lock } from './geometry.js';

export function makeHair(R){
  let seed=11; const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const j=(v=.06)=>(r()-.5)*v;
  const shade=()=>.82+r()*.34;
  const cap=(low=.22)=>lathe([[.585,low],[.6,.34],[.56,.49],[.42,.58],[.22,.63],[0,.65]]).map(v=>[...v,.8,.8,.8,0]);
  const L=(out,a,b,c,w=.24,t=.13)=>out.push(...lock(a,b,c,w,t,shade()));
  // locks down the back and sides; `end` is how far they reach
  const back=(o,end,flare,n=13,w=.28)=>{for(let i=0;i<n;i++){const a=Math.PI*(.42+1.16*i/(n-1)),s=Math.sin(a),c=Math.cos(a);
    L(o,[s*.2,.64,c*.2],[s*.76,.45+j(),c*.76],[s*(.6+flare)+j(),end+j(.12),c*(.6+flare)],w,.15);}};
  const finish=o=>R.mesh(o,[1,1,1]);
  const H={};
  { // messy layered hair with a fringe over the brows
    const o=cap(.24); back(o,-.3,.08);
    for(let i=0;i<9;i++){const x=-.48+i*.12;L(o,[x*.45,.66,.02],[x*1.05+j(.1),.72+j(.1),.62],[x*1.18+(i%2?.13:-.09),.17+(i%3)*.055,.62],.2,.11);}
    for(const s of[-1,1]){for(let k=0;k<4;k++)L(o,[s*.18,.66,.15-k*.18],[s*(.72+j(.1)),.6,.22-k*.22],[s*(.66+j(.14)),.05-k*.07,.3-k*.26+j()],.22,.12);}
    for(let i=0;i<14;i++){const a=i*2.4,d=.1+r()*.28,x=Math.sin(a)*d,z=Math.cos(a)*d-.06;
      L(o,[x*.5,.6,z*.5],[x*1.7,.86+j(.14),z*1.6],[x*2.5+j(.2),.66+j(.22),z*2.3+j(.2)],.19,.1);}
    H.messy=finish(o); }
  { // side parting, swept across
    const o=cap(.26); back(o,-.12,.02,11);
    for(let i=0;i<8;i++){const z=.54-i*.14;L(o,[-.3,.6,z*.75],[.12,.86-i*.01,z+.08],[.64,.3-i*.025,z*.9],.24,.14);}
    for(let i=0;i<5;i++){const z=.4-i*.18;L(o,[-.3,.6,z],[-.62,.66,z],[-.6,.14,z-.08],.22,.11);}
    H.swept=finish(o); }
  { // high quiff
    const o=cap(.24); back(o,-.18,.04,11);
    for(let i=0;i<7;i++){const x=-.39+i*.13;L(o,[x,.46,.56],[x*.9+.06,1.04-Math.abs(x)*.4,.62],[x*.8+.16,.62,-.3],.24,.17);}
    for(const s of[-1,1])for(let k=0;k<3;k++)L(o,[s*.3,.62,.3-k*.2],[s*.66,.56,.2-k*.24],[s*.6,.06,-.1-k*.2],.24,.11);
    H.quiff=finish(o); }
  { // long, parted in the middle
    const o=cap(.24); back(o,-.9,.1,15,.3);
    for(const s of[-1,1]){for(let k=0;k<3;k++)L(o,[s*.04,.64,.3-k*.14],[s*(.58+k*.08),.74,.66-k*.2],[s*(.6+k*.05),.02-k*.22,.42-k*.16],.24,.12);
      L(o,[s*.2,.64,.1],[s*.82,.4,.2],[s*.66,-.72,.18],.24,.14);}
    H.long=finish(o); }
  { // pulled back into a bun
    const o=cap(.2); back(o,-.08,-.04,11);
    for(let i=0;i<9;i++){const x=-.48+i*.12;L(o,[x,.42,.52],[x*1.1,.82-Math.abs(x)*.3,.28],[x*.25,.56,-.52],.2,.11);}
    for(let i=0;i<9;i++){const a=i/9*6.283;L(o,[Math.sin(a)*.05,.86,-.46+Math.cos(a)*.05],[Math.sin(a+.8)*.36,.74,-.46+Math.cos(a+.8)*.36],[Math.sin(a+1.9)*.14,.5,-.46+Math.cos(a+1.9)*.14],.24,.18);}
    H.bun=finish(o); }
  return H;
}
