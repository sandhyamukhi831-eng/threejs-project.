// The whole film is a pure function of time: window.frame(t) draws one instant.
import { M } from './geometry.js';
import { Renderer } from './renderer.js';
import { makeWorld, makeFaces, makeOutfit, makeShirt, avatar, canvasTex, hex } from './world.js';

export async function start(canvas, data, W_=1080, H_=1920){
  const out=canvas.getContext('2d'); canvas.width=W_; canvas.height=H_;
  const glc=document.createElement('canvas'); glc.width=W_; glc.height=H_;
  const R=new Renderer(glc), W=makeWorld(R), F=makeFaces(R), FM=makeFaces(R,true), u=W.unit;
  const L=data.lines.map(l=>l[0]), END=data.lines.at(-1)[1]+.9;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
  const lerp=(a,b,k)=>a+(b-a)*k;
  const mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
  const after=(t,a,d=.35)=>ease((t-a)/d);

  // ---- key moments ----
  const T={stop:L[16]+.25, dark:L[17]+.45, back:L[22]-.15, backEnd:L[26]-.1, pull:L[32]+.75, on:L[33]+.15, slow:L[34]};

  const sign=[['STOP AND THE','LIGHTS GO OUT']].map(a=>canvasTex(R,1024,270,(x,w,h)=>{
    x.fillStyle='#f4dfae';x.fillRect(0,0,w,h);x.strokeStyle='#8c3f4b';x.lineWidth=22;x.strokeRect(24,24,w-48,h-48);
    x.fillStyle='#8c3f4b';x.textAlign='center';x.textBaseline='middle';x.font='100px Anton';a.forEach((s,i)=>x.fillText(s,w/2,82+i*110));}))[0];
  const text=(s,col)=>canvasTex(R,256,256,x=>{x.font='190px Anton';x.textAlign='center';x.textBaseline='middle';x.lineWidth=18;x.strokeStyle='#241a1c';x.strokeText(s,128,135);x.fillStyle=col;x.fillText(s,128,135);});
  const zed=text('Z','#ffffff'), bang=text('!','#ffd84a'), heart=text('\u2665','#ff6b7d');

  const boards=W.signs.map(b=>({m:b.m,tex:canvasTex(R,512,110,(x,w,h)=>{x.fillStyle='#fdf6e6';x.fillRect(0,0,w,h);x.strokeStyle=b.color;x.lineWidth=14;x.strokeRect(8,8,w-16,h-16);
    x.fillStyle=b.color;x.textAlign='center';x.textBaseline='middle';x.font='76px Anton';x.fillText(b.name,w/2,h/2+4);})}));
  const balloon=(x,w,h,think)=>{x.fillStyle='#fff';x.strokeStyle='#17121c';x.lineWidth=12;x.beginPath();x.roundRect(10,10,w-20,h-80,70);x.fill();x.stroke();
    if(think){for(const[cx,cy,r]of[[w*.55,h-44,24],[w*.64,h-16,12]]){x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.stroke();}}
    else{x.beginPath();x.moveTo(w*.44,h-74);x.lineTo(w*.5,h-12);x.lineTo(w*.6,h-74);x.fill();x.stroke();x.fillRect(w*.445,h-84,w*.15,14);}};
  const say=(...lines)=>canvasTex(R,512,300,(x,w,h)=>{balloon(x,w,h);x.fillStyle='#17121c';x.textAlign='center';x.textBaseline='middle';x.font='76px Anton';lines.forEach((l,i)=>x.fillText(l,w/2,(h-60)/2+(i-(lines.length-1)/2)*86));});
  // Milo's wish: his father sitting down and asking
  const wish=ask=>canvasTex(R,512,420,(x,w,h)=>{balloon(x,w,h,true);const box=(c,a,b,d,e)=>{x.fillStyle=c;x.fillRect(a,b,d,e);};
    box('#8a5a3c',70,235,200,26);box('#8a5a3c',80,250,22,70);box('#8a5a3c',236,250,22,70);
    box('#eab48c',125,75,80,72);box('#4a2d22',120,62,90,30);box('#17121c',146,102,11,11);box('#17121c',180,102,11,11);box('#4a2d22',142,124,52,10);
    box('#e8dcc0',115,148,100,90);box('#4a3b34',130,222,135,34);box('#4a3b34',236,240,34,78);box('#6b4636',236,308,58,20);
    x.fillStyle='#c9413f';x.textAlign='center';x.textBaseline='middle';x.font=ask?'58px Anton':'150px Anton';
    if(ask){['HOW WAS','YOUR DAY?'].forEach((l,i)=>x.fillText(l,372,120+i*70));}else x.fillText('\u2665',370,170);});
  const bub={wish:wish(false),ask:wish(true),tomorrow:say('TOMORROW...'),keep:say('KEEP','MOVING!'),look:say("DON'T",'LOOK!'),painted:say('I PAINTED','THAT'),day:say('SO... HOW WAS','YOUR DAY?')};
  const ouch=canvasTex(R,128,128,x=>{x.strokeStyle='#ff3b3b';x.lineWidth=13;x.lineCap='round';for(let i=0;i<7;i++){const a=i*.9+.2;x.beginPath();x.moveTo(64+Math.cos(a)*26,64+Math.sin(a)*26);x.lineTo(64+Math.cos(a)*56,64+Math.sin(a)*56);x.stroke();}});

  // ---- cast ----
  const P={
    milo:{size:.82,skin:'#dca172',shirt:'#1c1a22',pants:'#aab3c4',shoes:'#f7f7fa',hair:'#2b2733',style:'messy',cross:true,...makeOutfit(R)},
    dad:{size:1.06,skin:'#eab48c',shirt:'#3f78b5',pants:'#35323f',shoes:'#6b4636',hair:'#4a2d22',mustache:true,style:'swept'},
    woman:{size:.92,skin:'#e9b999',shirt:'#8a5fa8',pants:'#5b4670',shoes:'#3a2f38',hair:'#d9d6de',style:'bun'},
    young:{size:.95,skin:'#efc0a0',shirt:'#8a5fa8',pants:'#5b4670',shoes:'#3a2f38',hair:'#4a2a20',style:'long'},
    baker:{size:1,skin:'#d99a72',shirt:'#f2eee6',pants:'#59505e',shoes:'#3a2f38',hair:'#3a2620',chef:true,apron:'#e9c46a',mustache:true},
    mayor:{size:1.02,skin:'#f0bd97',shirt:'#2f2b3a',pants:'#2f2b3a',shoes:'#17151c',hair:'#b9b4bd',tophat:true,sash:'#e6b84a',mustache:true},
    kid1:{size:.72,skin:'#b9805c',shirt:'#f0a63a',pants:'#3f6b5a',shoes:'#f4f1ea',hair:'#3a2a22',style:'quiff',book:true,pencil:true},
    kid2:{size:.7,skin:'#f6cba6',shirt:'#5cab6c',pants:'#6b4a78',shoes:'#f4f1ea',hair:'#d9a441',style:'long',book:true,pencil:true},
  };
  const front={};for(const k of['braces','buttons','stripes','tee','apron','suit','shawl'])front[k]=makeShirt(R,k);
  Object.assign(P.dad,{shirt:'#e8dcc0',pants:'#4a3b34',front:front.braces,long:true,belt:'#2f2320'});
  Object.assign(P.woman,{front:front.shawl,long:true,skirt:'#5b4670'});Object.assign(P.young,{front:front.shawl,skirt:'#5b4670'});
  Object.assign(P.baker,{apron:null,front:front.apron});Object.assign(P.mayor,{sash:null,front:front.suit,long:true});
  P.kid1.front=front.tee;Object.assign(P.kid2,{front:front.stripes,skirt:'#6b4a78'});
  Object.assign(P.baker,{wide:1.16,deep:1.18});Object.assign(P.kid1,{shorts:true,backpack:'#c9413f'});Object.assign(P.kid2,{style:'pigtails',bow:'#e4577a'});
  const lanes=[-4.4,2.4,-2.2,4.6,-9.3,9.3,-3.2,3.4];
  // twenty townspeople, no two alike: build, skin, hair, clothes, accessory and face
  for(const k of['hoodie','plaid','dots','jersey','overalls','cardigan','floral','zigzag'])front[k]=makeShirt(R,k);
  const faces={lash:makeFaces(R,false,{lashes:true,iris:'#4d6fa8'}),green:makeFaces(R,false,{iris:'#4f7d4a',lashes:true}),freck:makeFaces(R,false,{freckles:true,iris:'#7a4a2a'}),dark:makeFaces(R,false,{iris:'#33231d'}),blue:makeFaces(R,false,{iris:'#3f79a0'})};
  //   size,wide, skin,      shirt,    design,    pants,    shoes,    hair,     style,     face,   extras
  const folk=[
    [1.0, 1.0, '#f3c29b','#e2725b','plaid',   '#3b4a6b','#5a3a2c','#8a4a24','spiky',   'freck',{beard:'#8a4a24'}],
    [.9,  .92, '#8a5636','#f2b63c','floral',  '#3f7d6b','#f4f1ea','#1d1a22','afro',    'lash', {skirt:'#3f7d6b',band:'#e4577a'}],
    [1.08,1.18,'#d99a72','#4d9a8f','buttons', '#59505e','#2f2b3a','#3a2620','bald',    'dark', {glasses:'#2a2430',mustache:true,deep:1.2,tie:'#b4322f'}],
    [.86, .9,  '#f6cfae','#6c7fc4','hoodie',  '#2f3a55','#e4577a','#d9a441','ponytail','blue', {long:true,phones:'#f4f1ea'}],
    [1.02,1.0, '#a9714f','#c9413f','jersey',  '#2c2c38','#f4f1ea','#1d1a22','buzz',    'dark', {shorts:true,band:'#fdf6ea'}],
    [.93, 1.08,'#f0bd97','#c76b98','cardigan','#6b4a78','#3a2f38','#c9c6cf','bob',     'lash', {skirt:'#6b4a78',long:true,pearls:true,glasses:'#a8563a',deep:1.1}],
    [1.12,.9,  '#c68963','#7aa65a','stripes', '#6b4636','#3a2f38','#5a3424','curly',   'dark', {long:true,scarf:'#d9a441'}],
    [.88, 1.0, '#f6cba6','#3f9fd0','overalls','#3f5f8f','#c9413f','#c9502e','pigtails','freck',{bow:'#c9413f'}],
    [1.04,1.1, '#7c4a2f','#e9e4d8','zigzag',  '#3b4a6b','#6b4636','#1d1a22','mohawk',  'dark', {beard:'#1d1a22',shades:true}],
    [.96, .94, '#f3c29b','#8d6bb8','dots',    '#4a3b52','#2f2b3a','#1d1a22','long',    'green',{skirt:'#4a3b52',long:true,beanie:'#3f8f86'}],
    [1.0, 1.14,'#e9b08a','#d98a4e','hoodie',  '#4b5563','#2f2b3a','#6b4636','messy',   'blue', {long:true,cap:'#2f6db0',deep:1.12,backpack:'#3a4a36'}],
    [.9,  .9,  '#b9805c','#2f9e8f','tee',     '#e9e4d8','#3f78b5','#2b1d18','bun',     'lash', {shorts:true,satchel:'#a8754a'}],
    [1.06,1.0, '#f6cfae','#55607a','cardigan','#3a3a46','#17151c','#d9d6de','swept',   'blue', {long:true,flatcap:'#6b5a4a',beard:'#d9d6de'}],
    [.94, 1.04,'#d99a72','#f4d35e','dots',    '#c9413f','#f4f1ea','#3a2620','curly',   'green',{skirt:'#c9413f',sunhat:'#e9d8a6'}],
    [.84, .88, '#f3c29b','#b4485a','plaid',   '#2f3a55','#2f2b3a','#e8c45a','quiff',   'freck',{bowtie:'#2f2b3a',glasses:'#2a2430',long:true}],
    [1.1, 1.05,'#8a5636','#3f78b5','buttons', '#c9b48a','#6b4636','#1d1a22','buzz',    'dark', {long:true,tie:'#e6b84a',satchel:'#4a2f24'}],
    [.98, .96, '#f0bd97','#5cab6c','tee',     '#2c2c38','#f2b63c','#e4577a','bob',     'green',{shorts:true,phones:'#2f2b3a'}],
    [1.0, 1.2, '#c68963','#a65fb0','floral',  '#59505e','#3a2f38','#2b1d18','bun',     'lash', {skirt:'#59505e',deep:1.22,scarf:'#f4f1ea'}],
    [.92, .92, '#a9714f','#f08a3a','zigzag',  '#3f6b5a','#f4f1ea','#3a2a22','afro',    'freck',{backpack:'#3f78b5',shorts:true}],
    [1.03,.98, '#f6cba6','#34343f','stripes', '#7b8499','#c9413f','#6b8fd0','spiky',   'blue', {shades:true,long:true,scarf:'#c9413f'}],
  ];
  const crowd=folk.map(([size,wide,skin,shirt,design,pants,shoes,hair,style,face,extra],i)=>({
    who:{size,wide,skin,shirt,front:front[design],pants,shoes,hair,style,faces:faces[face],...extra},
    x:lanes[i%8]+((i*13)%5-2)*.14, z:(i*23.7)%64, dir:(i%8)%2?1:-1}));
  // distance run so far: faster in the dark, slowing to a stop once the lights return
  const speed=t=>t<T.dark?1:t<T.on+1.2?1.55:Math.max(0,1.55*(1-(t-T.on-1.2)/3.2));
  const dist=[0]; for(let i=1;i<=Math.ceil((END+1)*60);i++)dist[i]=dist[i-1]+speed(i/60)/60;
  const D=t=>{const k=clamp(t*60,0,dist.length-2),i=k|0;return lerp(dist[i],dist[i+1],k-i);};

  const run=(ph,amt=1,o={})=>{const sn=Math.sin(ph),c=Math.cos(ph);return{lean:.26*amt,drop:(.1-Math.abs(c)*.34)*amt,twist:sn*.24*amt,
    thigh:[(sn*1.15-.2)*amt,(-sn*1.15-.2)*amt],knee:[(.25+Math.max(0,c)*1.6)*amt,(.25+Math.max(0,-c)*1.6)*amt],
    arm:[-sn*1.25*amt,sn*1.25*amt],elbow:[-(1.1+Math.max(0,sn)*.6)*amt,-(1.1+Math.max(0,-sn)*.6)*amt],spread:.1*amt,headX:-.1*amt+Math.abs(c)*.08*amt,...o};};
  const stand=(t,o={})=>({drop:Math.sin(t*2.4)*.02,twist:Math.sin(t*1.1)*.05,arm:[Math.sin(t*2.4)*.05,-Math.sin(t*2.4)*.05],headY:Math.sin(t*.9)*.14,...o});
  const blend=(a,b,k)=>{const d={lean:0,drop:0,twist:0,elbow:[-.12,-.12],thigh:[0,0],knee:[0,0],arm:[0,0],spread:.06,headX:0,headY:0,roll:0,pitch:0};
    a={...d,...a};b={...d,...b};const o={};for(const n in d)o[n]=Array.isArray(d[n])?mix(a[n],b[n],k):lerp(a[n],b[n],k);return o;};
  const sit={drop:.75,thigh:[-1.45,-1.45],knee:[1.45,1.45],arm:[-.35,-.35],spread:.2};
  const kneel={drop:.66,thigh:[-1.5,.12],knee:[1.5,1.55],lean:.28,arm:[-1.15,-1.15],headX:.15};
  const talking=(t,a,b)=>t>a&&t<b&&Math.floor(t*8)%2===0;

  const famZ=t=>5-Math.max(0,L[11]-t)*1.6;
  const kidZ=t=>-4+(t-L[2])*2.6;

  // ---- camera: one unbroken move; [eye, target] for every line ----
  const C=[
    [[55,48,100],[0,0,-14], [8,10,26],[0,2,-12]],         //0 over the colony
    [[1.6,3.6,-1.4],[8.5,1.6,-3.4], [2.6,3.3,-1.2],[8.5,1.6,-3.4]], //1 baker
    [[-3.6,3.6,10],[-3.5,1.4,0], [-4.2,3.2,9],[-3.5,1.5,0]], //2 children
    [[-5,5,3],[-8.7,1.3,-6], [-6,4.6,2.4],[-8.9,1.3,-6]], //3 mayor
    [[0,2.4,17],[0,6.2,-14], [0,3,15],[0,6.6,-14]],       //4 sign
    [[0,4,11],[0,7,-14], [0,5,8],[0,7.1,-14]],            //5 stop
    [[0,9,21],[0,1,-4], [-2,11,24],[0,1,-6]],             //6 fifty years
    [[-2.6,2.6,11],[-.8,1.4,5], [-1.8,2.2,10],[-.9,1.3,5]],//7 milo
    [[-.7,2.8,13.6],[-.6,2.7,5], [-.8,2.8,12.6],[-.8,2.8,5]],//8 one wish
    [[-.7,2.8,12.8],[-.6,2.7,5], [-.7,2.8,12],[-.6,2.8,5]],//9 wants father
    [[.6,3.2,16.5],[.4,2.5,6], [.9,3.1,15.6],[.6,2.6,6.4]],//10 tomorrow
    [[-3.8,4.4,10],[.2,1,-1], [-3,3.8,8.8],[.2,.9,-2.4]], //11 sees her fall
    [[2,4.8,2.6],[.8,.4,-4], [1.4,4,1.4],[.7,.4,-4]], //12
    [[0,17,2.5],[0,0,-3.6], [-2,16,1.5],[0,0,-3.7]], //13 runs around
    [[1.2,3,10],[.6,2.6,1.6], [1,3,9.4],[.6,2.6,1.6]],    //14 keep moving
    [[1.1,2.6,-3.2],[-.9,2.1,1.2], [.4,2.5,-2.8],[-.9,2.1,1.1]], //15
    [[-7,2.6,4.2],[-.7,1.2,.4], [-5.6,2.2,3.2],[-.8,1.1,.4]], //16
    [[4,14,30],[0,2,-12], [8,22,42],[0,2,-12]],           //17 lights die
    [[0,3.6,27],[0,1.8,14], [0,3,25.4],[0,1.8,15]], //18 crowd screams
    [[1.8,2,7.6],[-.9,.8,.2], [1,1.8,6.4],[-.9,.8,.2]], //19 shaking
    [[5.4,3.4,1.8],[-.4,1.1,-3.5], [4.4,3,.8],[-.4,1.2,-3.6]], //20 kneels
    [[7.8,2.8,1.8],[-.3,3.4,-7.4], [7,3,1.2],[-.3,3.8,-7.8]], //21 points
    [[-.6,4,0],[-1.6,5.6,-13.6], [-1,5.4,-2],[-1.4,6.2,-13.6]],//22 painted
    [[6,8,15],[0,2,-4], [3,7,13],[0,2.4,-5]],             //23 running powered lamps
    [[0,11,11],[0,-3,-5], [0,14,4],[0,-6,-5]],            //24 batteries
    [[1,3.4,8],[0,1.9,-2], [-.6,3,6.4],[0,1.9,-2]],       //25 nobody would stop
    [[7,3.4,-8],[2.2,2,-12.4], [6,3,-9.4],[2.3,2,-12.3]], //26 finds handle
    [[-5,3,-11],[2,1.6,-11.9], [-4,2.8,-11.4],[2,1.6,-11.9]], //27 too heavy
    [[9,3,-12.6],[2,1.7,-11.8], [8,2.8,-12.2],[2,1.7,-11.8]], //28 pulls
    [[2.6,4.4,-20],[2.6,1.8,-11.8], [2.8,4,-18.4],[2.8,2,-11.8]], //29 other hands
    [[3,3,-18],[3.2,2.2,-11.4], [3.4,3.2,-16.4],[3.5,2.6,-11.4]], //30 his father
    [[2.4,3.2,-22],[2.6,1.8,-11.4], [2.5,3.2,-20],[2.7,1.9,-11.4]], //31 standing still
    [[10.4,4,-7.6],[2.6,1.8,-11.8], [9.6,3.8,-7.8],[2.6,1.8,-11.8]], //32 pull
    [[3,5,-2],[1,3,-12], [6,22,40],[0,3,-14]],            //33 blazes
    [[-7,6,13],[0,1.6,-2], [-5,5,12],[0,1.6,-2]],         //34 slow down
    [[3.2,2.8,1.6],[8,1.6,-1.4], [3.8,2.6,.8],[8,1.6,-1.3]], //35 baker sits, mayor wakes
    [[.4,3.4,-3],[7.5,1.6,-7.9], [1.4,3,-3.8],[7.5,1.6,-7.9]], //36 sits on curb
    [[1.4,2.9,-3.8],[7.5,2,-7.9], [2,2.7,-4.4],[7.5,2,-7.9]], //37
  ];
  const mayorCam=[[-5,4.4,2.6],[-8.8,1.4,-6], [-5.6,4,1.8],[-8.8,1.5,-6]];
  function camera(t){
    let i=0;while(i<L.length-1&&t>=L[i+1]-.22)i++;
    const at=(j,tt)=>{const a=L[j],b=j<L.length-1?L[j+1]:END,k0=clamp((tt-a)/(b-a)),k=j===0?k0*k0*(3-2*k0)*.35+k0*k0*k0*.65:k0,c=C[j];const E=mix(c[0],c[2],k),G=mix(c[1],c[3],k);const dz=j===2?kidZ(tt):j>=7&&j<=10?famZ(tt)-5:0;E[2]+=dz;G[2]+=dz;return[E,G];};
    let [e,g]=at(i,t);
    if(i>0&&i!==2&&i!==3){const t0=L[i]-.22,span=.75,k=(t-t0)/span;
      if(k<1){const[pe,pg]=at(i-1,t),s=ease(k);
        if([16,27,28,29,32].includes(i)){ // swing round the subject, so the lens never passes through anyone
          const o0=pe.map((v,n)=>v-pg[n]),o1=e.map((v,n)=>v-g[n]),a0=Math.atan2(o0[0],o0[2]);let da=Math.atan2(o1[0],o1[2])-a0;
          da=Math.atan2(Math.sin(da),Math.cos(da));if(i===28)da=-Math.abs(da);
          const an=a0+da*s,r=lerp(Math.hypot(o0[0],o0[2]),Math.hypot(o1[0],o1[2]),s)+Math.sin(s*Math.PI)*1.5;g=mix(pg,g,s);e=[g[0]+Math.sin(an)*r,lerp(pe[1],e[1],s),g[2]+Math.cos(an)*r];}
        else{e=mix(pe,e,s);g=mix(pg,g,s);}e[1]+=Math.sin(s*Math.PI)*Math.min(2,Math.hypot(e[0]-pe[0],e[2]-pe[2])*.05);}}
    if(i===35&&t>L[35]+.85){const k=ease((t-L[35]-.85)/.9),c=mayorCam;e=mix(c[0],c[2],k);g=mix(c[1],c[3],k);}
    const q=Math.exp(-Math.max(0,t-T.dark)*3)*(t>T.dark?1:0)+Math.exp(-Math.max(0,t-T.on)*3)*(t>T.on?1:0);
    e=[e[0]+Math.sin(t*61)*.1*q,e[1]+Math.cos(t*47)*.1*q,e[2]];
    return{eye:e,target:g};
  }

  // ---- actors ----
  const A=(who,pos,yaw,pose,face)=>avatar(R,W,who.faces||(who===P.milo?FM:F),who,pos[0],pos[1],pos[2],yaw,pose,face);
  const toward=(a,b)=>Math.atan2(b[0]-a[0],b[2]-a[2]);
  const box=(col,m,o={},mesh=u.box)=>R.add(mesh,m,{tint:hex(col),...o});
  const deco=(tex,x,y,z,s,cam,o={})=>R.add(u.quad,M.chain(M.t(x,y,z),M.ry(Math.atan2(cam[0]-x,cam[2]-z)),M.s(s,o.h||s,1)),{tex,noShadow:true,emit:-1,...o});
  const bubble=(t,a,b,tex,x,y,z,w,h,cam)=>{if(t<a||t>b)return;const p=.6+.4*after(t,a,.18);deco(tex,x,y,z,w*p,cam,{h:h*p});};
  const past=t=>after(t,T.back,.4)*(1-after(t,T.backEnd-.3,.4));

  function family(t,cam){
    const ph=D(t)*10.5, fz=famZ(Math.min(t,L[11]));
    // father
    let dp=[1.5,0,fz],dy=0,dpose=run(ph,1),df='tired';
    if(t<L[14]-.2){
      if(t<L[10])dp=[t<L[8]?2:1.7,0,fz-(t<L[8]?1.2:.6)];
      if(t>L[10]){dp=[1.3,0,fz+after(t,L[10]+.7,1.2)*1.8];df=talking(t,L[10],L[10]+1.4)?'talk':'neutral';dpose=run(ph,1,{headY:t<L[10]+1.2?-.5:0});}
    }
    else if(t<L[26]){dp=[1.7,0,1.8];dy=-.7;df=talking(t,L[14],L[15]-.2)?'shout':'worried';dpose=run(ph,.85,{headY:t<L[15]?-.4:0});
      if(t>T.dark){dp=[10+Math.sin(D(t)*2.2)*.8,0,.5];dy=Math.cos(D(t)*2.2)>0?1.57:-1.57;df='shock';}}
    else if(t<L[29]-.25){dp=null;}
    else{
      const k=after(t,L[29]-.25,.9),down=after(t,T.pull,.45),bz=lerp(-12.85,-12.2,down);
      dp=mix([6.4,0,-8.8],[3.5,0,bz+1.05],k);dy=k<1?toward([6.4,0,-8.8],[3.5,0,-11.8]):Math.PI;df='neutral';
      const grab={lean:.25,drop:.12,thigh:[-.35,.25],knee:[.4,.2],arm:[-1.5,-1.5],spread:-.1};
      dpose=k<1?run(t*11,.9):grab;
      if(t>L[30]-.1){dpose={...grab,lean:.08,drop:0,thigh:[0,0],knee:[0,0],headY:.8*after(t,L[30],.3)*(1-after(t,T.pull-.4,.3))};}
      if(t>L[31]){df='smile';}
      if(t>T.pull){const q=after(t,T.pull,.4);dpose=blend(grab,{lean:-.12,drop:.45,thigh:[-.8,.4],knee:[1,.5],arm:[-1.4,-1.4],spread:-.1},q);df=t<T.on?'strain':'happy';}
      if(t>L[34]){const q=after(t,L[34],.8);dp=mix(dp,[5,0,-9.6],q);dy=lerp(Math.PI,4.2,q);dpose=stand(t,{headX:-.2});df='happy';}
      if(t>L[36]-.3){const q=after(t,L[36]-.3,1.2);dp=mix([5,0,-9.6],[7.5,0,-8.6],q);dy=q<1?toward([5,0,-9.6],[7.5,0,-8.6]):-1.5708;
        dpose=q<1?run(t*8,.55):stand(t);
        const s=after(t,L[36]+.9,.6);if(s>0){dy=-1.5708;dpose=blend(stand(t),{...sit,lean:.12+Math.sin(t*7)*.07*(1-after(t,L[36]+2,1))},s);df=t<L[36]+2.2?'tired':'smile';
          dpose.headY=.75*after(t,L[36]+2.2,.5);}
        if(t>L[37]){df=talking(t,L[37],data.lines[37][1])?'talk':'smile';}}
    }
    if(dp)A(P.dad,dp,dy,dpose,df);
    // milo
    let mp=[-.9,0,fz],my=0,mpose=run(ph+1.3,1),mf='tired';
    if(t<L[14]-.2){
      if(t>L[7]-.3&&t<L[8]){mf='strain';mpose=run(ph+1.3,.75,{lean:.42,headX:.25,drop:-.02+Math.abs(Math.sin(ph*.5))*.32});}
      if(t>L[8]&&t<L[10]){mf='sad';mpose=run(ph+1.3,.85,{headX:-.18});}
      if(t>L[10])mf='sad';
      if(t>L[11]+.4){my=.35*after(t,L[11]+.4,.3);mpose=run(ph+1.3,.9,{headY:2*after(t,L[11]+.4,.4)});mf='shock';}
    } else if(t<L[15]-.2){mp=[-.9,0,1.2];my=.2;mf='worried';mpose=run(ph+1.3,.9,{headY:.5});}
    else if(t<L[19]){
      mp=[-.9,0,lerp(1.4,.4,after(t,L[15]-.2,1.2))];my=Math.PI-.25;mf='shock';
      const k=after(t,T.stop-.5,.55);mpose=blend(run(ph+1.3,.9),stand(t),k);
      mpose.headY=t>L[15]&&t<L[16]?-.45:0;if(t<L[16])my=lerp(.2,Math.PI-.6,after(t,L[15],.45));
    } else if(t<L[20]-.2){mp=[-.9,0,.4];my=.55;mf='worried';mpose=stand(t,{thigh:[Math.sin(t*31)*.1,-Math.sin(t*31)*.1],knee:[.22+Math.sin(t*37)*.14,.22-Math.sin(t*37)*.14],arm:[-.15,-.15],spread:.14,drop:.06+Math.sin(t*43)*.03});
      const k=after(t,L[20]-1,.8);mp=mix([-.9,0,.4],[-.9,0,-2],k);my=lerp(.55,2.5,k);}
    else if(t<L[21]){const k=after(t,L[20]-.2,.7);mp=[-1,0,-3.3];my=1.75;mpose=blend(run(t*9,.5),kneel,k);mf='worried';}
    else if(t<L[26]-.1){mp=[-1.2,0,-3.3];my=2.6;mf='neutral';mpose=stand(t,{headX:-.12});}
    else{
      const down=after(t,T.pull,.45),bz=lerp(-12.85,-12.2,down);
      const k=after(t,L[26]-.1,1.1);mp=mix([-.6,0,-6],[1.7,0,bz+.95],k);my=k<1?toward([-.6,0,-6],[1.7,0,-11.9]):Math.PI;mf='neutral';
      const grab={lean:.22,drop:.08,thigh:[-.3,.25],knee:[.35,.2],arm:[-1.85,-1.85],spread:-.08};
      mpose=k<1?run(t*11,.8):stand(t,{headX:.25,lean:.18});
      if(t>L[27]-.15){mpose=grab;mf='strain';}
      if(t>L[28])mpose=blend(grab,{...grab,lean:-.25,drop:.4,thigh:[-.7,.4],knee:[.8,.4]},.5+.5*Math.sin(t*9));
      if(t>L[29]){mpose={...grab,headY:-.6*after(t,L[29]+.5,.4)};mf='shock';}
      if(t>L[31]){mf='smile';mpose.headY=-.85;mpose.headX=-.22;}
      if(t>T.pull){mpose=blend(grab,{lean:-.15,drop:.4,thigh:[-.7,.4],knee:[.8,.4],arm:[-1.7,-1.7],spread:-.08},after(t,T.pull,.4));mf=t<T.on?'strain':'happy';}
      if(t>L[34]){const q=after(t,L[34],.8);mp=mix(mp,[3,0,-9],q);my=lerp(Math.PI,6.6,q);mpose=stand(t,{arm:[-.1,-.1]});mf='happy';}
      if(t>L[36]-.3){const q=after(t,L[36]+.1,1.2);mp=mix([3,0,-9],[7.5,0,-7.2],q);my=q<1?toward([3,0,-9],[7.5,0,-7.2]):-1.5708;
        mpose=q<1?run(t*8,.5):blend(stand(t),sit,after(t,L[36]+1.4,.5));if(q>=1)mpose.headY=-.7*after(t,L[36]+1.8,.5);mf=t>L[37]+.8?'happy':'smile';}
    }
    if(past(t)<.5)A(P.milo,mp,my,mpose,mf==='neutral'||mf==='tired'?'deadpan':mf);
    // the step they end up sitting on
    if(t>L[34])box('#c9c4ba',M.chain(M.t(7.75,.27,-7.9),M.s(.9,.55,3.2)));
    // what is in their heads and on their lips
    if(t>L[7]&&t<L[8]-.2)for(const s of[-1,1])if(Math.sin(t*9+s)>-.3)deco(ouch,mp[0]+s*.5,.6,mp[2]+.45,.6,cam);
    bubble(t,L[8]+.1,L[9]-.1,bub.wish,-1.2,4.7,mp[2],2.9,2.4,cam);
    bubble(t,L[9],L[10]-.2,bub.ask,-1.1,4.7,mp[2],3,2.45,cam);
    bubble(t,L[10],data.lines[10][1],bub.tomorrow,dp?dp[0]+.3:0,4.7,dp?dp[2]:0,2.6,1.55,cam);
    if(t<L[15]-.1&&dp){const h=L[14]+1.05;bubble(t,L[14],h,bub.keep,1.5,4.5,1.8,2.3,1.35,cam);bubble(t,h,L[15]-.1,bub.look,1.5,4.5,1.8,2.3,1.35,cam);}
    bubble(t,L[37]+.1,END,bub.day,7.3,3.9,-8.3,2.3,1.4,cam);
    if(t>L[37]+1.3)deco(heart,7.4,3.1+Math.sin(t*3)*.08,-6.9,.6*after(t,L[37]+1.3,.3),cam);
  }

  function oldWoman(t,cam){
    if(t<L[11]-.2||past(t)>.5)return;
    const lie={roll:-1.25,thigh:[-1.5,-.1],knee:[2.1,.25],arm:[-1.15,-1.35],spread:-.12,headY:.2,headX:.15};
    let p=[0,0,-4],yaw=0,pose,f='oldSad';
    const fall=after(t,L[11]+1.25,.45);
    if(t<L[11]+1.25){p=[mix([-4,0,-4],[0,0,-4],clamp((t-L[11]+.2)/1.45))[0],0,-4];yaw=1.57;pose=run(t*6,.5);f='old';}
    else if(t<L[20]+.5){pose=blend(run((L[11]+1.25)*6,.5),lie,fall);yaw=lerp(1.57,0,fall);p=[-.2*fall,.42*fall,-4];
      if(t>L[13])pose.headY=Math.sin(t*3)*.4;}
    else{const k=after(t,L[20]+.5,1);pose=blend(lie,stand(t,{lean:.12}),k);p=[lerp(-.2,.3,k),lerp(.42,0,k),-4];f='old';yaw=0;
      if(t>L[21]){yaw=lerp(0,2.9,after(t,L[21],.5));const q=after(t,L[21]+.2,.4)*(1-after(t,L[22],.4));pose.arm=[lerp(0,-2.3,q),0];
        if(t>L[22]-.1){yaw=.15;f=talking(t,L[22],L[22]+.7)?'oldTalk':'old';}}
      if(t>L[26]){p=[-1.2,0,-8.4];yaw=2.6;pose=stand(t,{lean:.12});f='old';}}
    A(P.woman,p,yaw,pose,f);
    if(t>L[11]+1.5&&t<L[12])deco(bang,.2,2.9,-4,1,cam);
    if(t>L[12]+.2&&t<L[13]&&Math.sin(t*10)>-.4)deco(ouch,-.3,.75,-3.2,.8,cam);
  }

  function townsfolk(t,cam,camT){
    // baker: kneads while jogging
    const sat=after(t,L[35],.6),ph=D(t)*11;
    const bp=mix([8.5,0,-4],[8,0,-1.4],sat);
    A(P.baker,bp,lerp(0,-1.5708,sat),blend(run(ph,.75,{arm:[-1.15+Math.sin(ph)*.25,-1.15-Math.sin(ph)*.25],lean:.3,spread:-.05}),{...sit,headX:-.1},sat),sat>.5?'happy':(t>T.dark?'worried':'neutral'));
    const push=Math.sin(ph)*.12;box('#f2dcae',M.chain(M.t(8.5,1.22,-2.95),M.s(.9+push,.3-push*.6,.65)),{},u.ball);
    if(sat>0)box('#8a5a3c',M.chain(M.t(bp[0]+.1,.35,bp[2]),M.s(1,.75*sat,1)));
    // children doing homework at a sprint
    [P.kid1,P.kid2].forEach((who,i)=>{const still=speed(t)<.05,x=i?-2.6:-4.4,
        z=t<L[3]-.2?kidZ(t)+i*.4:-2+((D(t)*3.4+i*7)%24)-6;
      if(t>L[3]-.3&&t<L[4]||t>L[11]&&t<L[33])return;
      if(Math.hypot(x-cam[0],z-cam[2])<3)return;
      const pose=still?sit:run(D(t)*13+i,1,{arm:[-1.3,-1.1+Math.sin(t*22)*.2],headX:.3});
      A(who,[x,0,z],0,pose,still?'happy':'worried');
      if(!still)for(let k=0;k<4;k++){const q=(t*1.1+k/4+i*.2)%1;box('#fdf6e3',M.chain(M.t(x+Math.sin(k*4)*q,2.2+Math.sin(q*3)*1,z-q*2.4),M.ry(q*7),M.rz(q*5),M.s(.42,.02,.55)),{noShadow:true});}});
    // mayor asleep on a treadmill
    const wake=after(t,L[35]+.95,.3),mv=D(t)*6;
    for(let k=0;k<8;k++){const q=((k/8+D(t)*.9)%1);box('#7d7a8a',M.chain(M.t(-10.6+q*4,.72,-6),M.s(.12,.05,1.5)));}
    const lying={pitch:-1.5708,thigh:[Math.sin(mv)*.3,-Math.sin(mv)*.3],knee:[.25,.25],arm:[-.25,-.25],spread:.15};
    A(P.mayor,[lerp(-7.4,-8,wake),lerp(1.08,.15,wake),-6],1.5708,blend(lying,{...sit,drop:.55,arm:[-2.7,-2.7],spread:.5},wake),wake>.5?'shock':'sleep');
    if(wake<.3)for(let k=0;k<3;k++){const q=(t*.45+k/3)%1;deco(zed,-10+q*1.2,2.2+q*2,-5.6,.35+q*.55,cam,{alpha:1-q});}
    // everyone else
    const calm=after(t,T.on+1.2,3.2);
    crowd.forEach((c,i)=>{
      if(t>L[2]-.4&&t<L[4])return;
      let x=c.x,z=((c.z+c.dir*D(t)*4.2)%64+64)%64-36,yaw=c.dir>0?0:Math.PI;
      // tighten into a ring around the fallen woman
      const ring=after(t,L[13]-.6,.9)*(1-after(t,L[15]-.3,.8)),inRing=ring>0&&i<8;
      if(inRing){const b=i*.785+D(t)*1.7,rx=Math.cos(b)*3.4,rz=-4+Math.sin(b)*3;x=lerp(x,rx,ring);z=lerp(z,rz,ring);if(ring>.5)yaw=toward([rx,0,rz],[Math.cos(b+.1)*3.4,0,-4+Math.sin(b+.1)*3]);}
      // step aside smoothly from the line between the lens and what it is looking at
      else{ const tg=camT,vx=tg[0]-cam[0],vz=tg[2]-cam[2],len=Math.hypot(vx,vz)||1,k=clamp(((x-cam[0])*vx+(z-cam[2])*vz)/(len*len),0,.9),
          px=x-cam[0]-vx*k,pz=z-cam[2]-vz*k,d=Math.hypot(px,pz),need=k<.2?3.6:2.2;
        const wide=len>24||t>T.back&&t<T.backEnd;
        if(d<need&&!wide){const side=(px*-vz+pz*vx)>=0?1:-1;x+=-vz/len*side*(need-d);z+=vx/len*side*(need-d);} }
      if(Math.hypot(x-cam[0],z-cam[2])<3)return;
      if(Math.abs(x)>6.2&&Math.abs(x)<11&&(x<0?z>-9&&z<-3:z>-6&&z<1))return;
      if(!inRing&&t>L[7]-.3&&t<L[14]&&Math.abs(x)<3.4&&z>-12)return;
      if(!inRing&&t>L[11]-.3&&t<T.back&&Math.hypot(x,z+2)<5.5)return;
      if(t>L[26]-.3&&t<L[33]&&z<-5&&x>-3&&x<9)return;
      if(t>L[20]-.3&&t<T.back&&Math.abs(x)<6&&z>-14&&z<4)return;
      if(t>L[35]-.3&&x>2&&z>-13&&z<2)return;
      // the panic: a knot of them pelting at the lens with their arms up
      if(t>L[18]-.3&&t<L[19]-.25){if(i<9){x=(i%3-1)*2.5+(i/3|0)*.7-.7;z=10+(i/3|0)*2.6+(t-L[18])*2.4;yaw=0;}else if(z>6)return;}
      const still=speed(t)<.05,slowing=speed(t)<.6&&t>T.on,panic=t>T.dark&&t<T.back;
      const pose=still?(i%3?sit:stand(t,{arm:[-.1,-.1]})):run(D(t)*10+i,slowing?.45:1,panic&&(i%3<2||i<9)?{arm:[-2.6+Math.sin(t*14+i)*.3,-2.6-Math.sin(t*14+i)*.3],spread:.5}:{});
      A(c.who,[x,0,z],still?toward([x,0,z],[0,0,-6]):yaw,pose,still?'happy':t>T.on?'smile':panic?(i%2?'shout':'shock'):i%4?'neutral':'tired');
    });
    // long ago: she shouts and waves, and they run straight past
    if(past(t)>.5&&t>L[25]-.3)/*young*/A(P.young,[0,0,-2],Math.sin(t*2.6)*.7,stand(t,{arm:[-2.9+Math.sin(t*9)*.25,-2.9-Math.sin(t*9)*.25],spread:-.6}),talking(t,L[25],data.lines[25][1])?'talk':'sad');
  }

  function journey(t,eye,night){
    const tint=mix([1,1,1],[.13,.14,.34],night);
    R.add(W.sky,M.t(eye[0],0,eye[2]),{emit:-1,noShadow:true,tint,mode:1});
    if(night>=.5)R.add(W.stars,M.t(eye[0],0,eye[2]),{emit:-1,noShadow:true});
    R.add(W.far,M.id(),{noShadow:true,mode:2,rough:1});
  }

  function props(t,cam){
    // sign face
    R.add(u.quad,M.chain(M.t(0,7.2,-13.69),M.s(12,3.1,1)),{tex:sign,noShadow:true,emit:(t>L[4]+1.8&&t<L[6])?.45+.25*Math.sin(t*8):.12});
    for(const b of boards)R.add(u.quad,b.m,{tex:b.tex,noShadow:true,emit:.15});
    // lever: up until they pull it down
    const down=after(t,T.pull,.45),jig=(t>L[28]&&t<L[29])?Math.sin(t*40)*.025:0;
    const m=M.chain(M.t(2.6,1.15,-12.6),M.rx(lerp(-.28,.45,down)+jig));
    box('#b9b6c2',M.chain(m,M.t(0,.48,0),M.s(.22,.96,.22)),{},u.cyl);
    box('#d9473f',M.chain(m,M.t(0,.98,0),M.s(3,.24,.24)),{emit:t>L[26]&&t<T.pull?.25+.2*Math.sin(t*6):0},u.round);
    if(t<L[27]+.6)for(let k=0;k<14;k++){const q=(t*.5+k*.137)%1;box('#e8d9b8',M.chain(M.t(2.6+Math.sin(k*7)*1.1,.8+q*2,-12.3+Math.cos(k*5)*.6),M.s(.06,.06,.06)),{emit:.6,noShadow:true},u.ball);}
    // the painter, long ago
    if(past(t)>.5&&t<L[23]-.1){
      bubble(t,L[22],L[23]-.1,bub.painted,-.3,5.1,-11,2.6,1.55,cam);
      for(const s of[-1,1])box('#a8754a',M.chain(M.t(-2.9+s*.55,2.2,-12.9),M.s(.14,4.6,.14)));
      for(let k=0;k<8;k++)box('#a8754a',M.chain(M.t(-2.9,.5+k*.55,-12.9),M.s(1.1,.1,.2)));
      A(P.young,[-2.9,3.4,-12.6],3.14,{arm:[0,-2.1+Math.sin(t*9)*.25],spread:.3,headY:-.3},'happy');
      box('#8c3f4b',M.chain(M.t(-2.2+Math.sin(t*9)*.15,6.7,-13.55),M.s(.35,.18,.12)));}
    // energy running from feet to lamps
    if(t>L[23]-.1&&t<L[24]+.2)W.lamps.slice(0,6).forEach((l,i)=>{for(let k=0;k<14;k++){const q=(k/14+t*.7)%1;box('#fff07a',M.chain(M.t(lerp(0,l[0],q),.12,lerp(-4,l[2],q)),M.s(.26,.1,.26)),{emit:1.4,noShadow:true},u.ball);}
      for(let k=0;k<5;k++){const q=(k/5+t*.9)%1;box('#fff07a',M.chain(M.t(l[0]+.16,q*4.6,l[2]+.16),M.s(.18,.26,.18)),{emit:1.6,noShadow:true},u.ball);}});
  }

  // ---- captions ----
  const groups=[];
  { let g=[];const words=data.words;words.forEach((w,i)=>{g.push(w);const n=words[i+1],txt=g.map(q=>q.w).join(' ');
    if(!n||n.l!==w.l||/[.,!?]["']?$/.test(w.w)||g.length>=3||(txt+' '+n.w).length>16){groups.push(g);g=[];}}); }
  function captions(t){
    let k=-1;for(let i=0;i<groups.length;i++)if(t>=groups[i][0].s-.04)k=i;
    if(k<0)return;const g=groups[k];if(t>g.at(-1).e+.45)return;
    const words=g.map(w=>w.w.replace(/["]/g,'').replace(/[.,]+$/,'').toUpperCase());
    let size=W_*.1;out.font=`${size}px Anton`;const gap=()=>size*.26;
    let total=words.reduce((a,w)=>a+out.measureText(w).width,0)+gap()*(words.length-1);
    if(total>W_*.86){size*=W_*.86/total;out.font=`${size}px Anton`;total=W_*.86;}
    const pop=1+.12*(1-ease((t-g[0].s+.04)/.14));
    out.save();out.translate(W_/2,H_*.735);out.scale(pop,pop);out.textBaseline='middle';out.textAlign='left';out.lineJoin='round';
    let x=-total/2;words.forEach((w,i)=>{const on=t>=g[i].s-.03&&(i===words.length-1||t<g[i+1].s-.03);
      out.lineWidth=size*.2;out.strokeStyle='#17121c';out.strokeText(w,x,0);out.fillStyle=on?'#ffd84a':'#fff';out.fillText(w,x,0);x+=out.measureText(w).width+gap();});
    out.restore();
  }

  function frame(t){
    const cam=camera(t),eye=cam.eye;
    // power: off after the stop, on again during the story of long ago, back for good after the pull
    let power=1;
    if(t>T.dark)power=Math.max(0,1-(t-T.dark)/.12);
    if(t>T.dark-.35&&t<T.dark)power=Math.sin(t*75)>0?1:.25;
    power=Math.max(power,past(t));
    if(t>T.on)power=Math.min(1,(t-T.on)/.25);
    const p=past(t),sepia=p*(1-.7*after(t,L[24]-.2,.4));
    const night=after(t,L[11]-.6,1)*(1-p),lit=power;
    const day=1-night;
    const moon=after(t,L[26]-.3,.3)*(1-after(t,T.on,.3));
    const env={eye,target:cam.target,fov:.87,
      sun:((v)=>v.map(a=>a/Math.hypot(...v)))([.5,.7,t>L[26]-.3&&t<T.on?-.55:.45]),
      sunColor:mix(mix(mix([.3,.4,.7],[.86,.82,.92],moon),[.3,.33,.55],lit),[.72,.66,.52],day),
      sky:mix(mix(mix([.23,.3,.56],[.34,.42,.7],moon),[.36,.37,.56],lit),[.5,.58,.74],day), ground:mix(mix([.07,.08,.16],[.2,.17,.2],lit),[.34,.29,.22],day),
      fog:mix(mix([.03,.04,.11],[.09,.11,.25],lit),[.72,.84,.95],day), fogDensity:.0017, power:lit*lerp(1,.35,day),
      focus:[cam.target[0],0,cam.target[2]], shadowSize:Math.min(80,Math.max(11,Math.hypot(...eye.map((v,i)=>v-cam.target[i]))*.9)),
      time:t, cover:lerp(.6,.47,night), cloudL:mix([1,.98,.95],[.27,.31,.52],night), cloudD:mix([.52,.63,.84],[.07,.09,.21],night),
      lamps:W.lamps, sepia, shaft:lerp(lit?.0035:.0022,.0021,day), glow:lit*lerp(.085,.012,day), fade:after(t,0,.25)*(1-after(t,END-.35,.35)),
      flash:t>T.on?Math.exp(-(t-T.on)*4)*.55:0};
    const open=after(t,L[24]-.3,.7)*(1-after(t,L[25]-.35,.45));
    journey(t,eye,night);
    R.add(W.ground,M.id());
    R.add(W.lid,M.t(-open*13,open*.15,0),open>.98?{alpha:0,noShadow:true}:{alpha:1-open*open});
    if(open>0){R.add(W.under,M.id(),{emit:0,noShadow:true});env.power=Math.max(env.power,open);}
    props(t,eye);townsfolk(t,eye,cam.target);family(t,eye);oldWoman(t,eye);
    R.render(env);
    out.drawImage(glc,0,0);captions(t);
  }
  return{frame,duration:END};
}
