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

  const sign=[['STOP AND THE','LIGHTS GO OUT']].map(a=>canvasTex(R,1024,360,(x,w,h)=>{
    x.fillStyle='#f4dfae';x.fillRect(0,0,w,h);x.strokeStyle='#8c3f4b';x.lineWidth=22;x.strokeRect(24,24,w-48,h-48);
    x.fillStyle='#8c3f4b';x.textAlign='center';x.textBaseline='middle';x.font='128px Anton';a.forEach((s,i)=>x.fillText(s,w/2,115+i*142));}))[0];
  const text=(s,col)=>canvasTex(R,256,256,x=>{x.font='190px Anton';x.textAlign='center';x.textBaseline='middle';x.lineWidth=18;x.strokeStyle='#241a1c';x.strokeText(s,128,135);x.fillStyle=col;x.fillText(s,128,135);});
  const zed=text('Z','#ffffff'), bang=text('!','#ffd84a'), heart=text('\u2665','#ff6b7d');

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
  const shirts=['#e2725b','#4d9a8f','#e9b44c','#6c7fc4','#c76b98','#7aa65a','#d98a4e','#8d6bb8'];
  const skins=['#f3c29b','#d99a72','#a9714f','#f6cfae','#c68963'];
  const crowd=[...Array(14)].map((_,i)=>({who:{size:.86+((i*37)%10)/55,skin:skins[i%5],shirt:shirts[i%8],pants:['#3b4a6b','#59505e','#6b4636'][i%3],shoes:'#2f2b3a',hair:['#3a2620','#8a5a32','#1d1a22','#c9a26a'][(i*3)%4],style:['swept','long','quiff','bun','messy'][i%5]},
    r:9.3+(i%3)*1.35, a:i*2.399, dir:i%2?1:-1}));

  crowd.forEach((c,i)=>{c.who.front=front[['buttons','stripes','tee','braces'][i%4]];c.who.long=i%3===0;if(i%5===1)c.who.skirt=c.who.pants;});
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

  // ---- camera: one unbroken move; [eye, target] for every line ----
  const C=[
    [[190,82,232],[0,-9,4], [10,15,24],[0,0,-6]],   //0 the town on wheels
    [[7.9,3.4,4.6],[8,2.2,-4], [7.4,3,3.2],[8,2.3,-4]],   //1 baker
    [[-3,3,11.5],[-5,1.6,2], [-4.6,2.8,10],[-5.6,1.6,2]], //2 children
    [[-5.6,4,2],[-8,1.7,-6], [-6.6,3.6,.6],[-8.4,1.8,-6]],//3 mayor
    [[0,2.2,5],[0,6.6,-14], [0,3.4,4],[0,7,-14]],         //4 sign
    [[0,5,3],[0,6.9,-14], [0,6,.4],[0,7.1,-14]],          //5 stop
    [[9,9,15],[0,2,-2], [-8,8,15],[0,2,-2]],              //6 fifty years
    [[.5,3,15.5],[-.3,1.7,5], [-.2,2.2,12.4],[-.7,1.4,5]],//7 milo
    [[-.9,2,10.6],[-.9,1.8,5], [-.9,2.1,9.4],[-.9,1.9,5]],//8 one wish
    [[1,3.2,15],[.3,1.9,5], [.6,3,13.6],[.3,1.9,5]],      //9 wants father
    [[2.6,3,13.5],[.8,2.6,5], [2.4,3,12.6],[1.2,2.7,5]],  //10 tomorrow
    [[.4,5,3.4],[0,1.4,-4], [1.2,3.2,1.6],[0,1,-4]],             //11 falls
    [[3.1,3.4,3],[1.4,.5,-4], [2.4,3,2],[1.4,.5,-4]], //12
    [[0,12,4],[0,0,-4], [-3,11,3.5],[0,0,-4]], //13
    [[1.2,2.8,9],[.6,2.4,1.6], [1,2.8,8.2],[.6,2.4,1.6]], //14 keep moving
    [[1.1,2.6,-3.2],[-.9,2.1,1.2], [.4,2.5,-2.8],[-.9,2.1,1.1]], //15
    [[.6,2.4,-2.8],[-.9,1.6,.6], [.1,2.1,-2],[-.9,1.6,.4]], //16
    [[0,8,22],[0,3,-8], [0,10,23],[0,3,-8]],              //17 lights die
    [[4,4,13],[0,1.8,-2], [3,3.6,11],[0,1.8,-2]],         //18 crowd screams
    [[1.6,1.8,4.6],[-.7,1.3,-1], [1,1.7,3.6],[-.8,1.4,-1.2]],//19 shaking
    [[3.6,2.6,2.2],[-.4,1.3,-3.6], [3,2.6,1.4],[-.3,1.6,-3.7]],//20 kneels
    [[4,3,0],[.1,2.6,-6], [3.4,3.6,.4],[0,4.6,-11]], //21
    [[-2.6,5,-2],[-1.6,6,-13.6], [-1.6,6,-3],[-1,6.4,-13.6]],//22 painted
    [[6,9,13],[0,2,-4], [3,7,12],[0,2.4,-5]],             //23 running powered lamps
    [[0,10,11],[0,-3,-5], [0,13,4],[0,-6,-5]], //24
    [[1,3.4,7],[0,2,-3.4], [-.6,3,5.6],[0,2,-3.4]],       //25 nobody would stop
    [[5,3,-5],[2,1.5,-12], [4,2.4,-8],[2.5,1.4,-12.4]],   //26 finds handle
    [[5.4,2,-9],[2.2,1.6,-12.2], [4.6,2,-9.4],[2.2,1.6,-12.2]],//27 too heavy
    [[-.6,2.2,-8.6],[2.2,1.6,-12.2], [0,2.1,-9],[2.3,1.6,-12.3]],//28 pulls
    [[3.8,3.2,-6.2],[2.6,1.9,-12], [3.2,3,-6.8],[2.7,2,-12]], //29
    [[1.6,2.8,-7.6],[3.3,2.5,-12], [2,2.9,-8.2],[3.4,2.6,-12]], //30
    [[.6,4,-5],[2.7,2.1,-12], [1.6,3.4,-5.6],[2.7,2.1,-12]], //31
    [[2.6,3,-5.6],[2.7,1.8,-12], [2.6,2.8,-6.4],[2.7,1.8,-12]],//32 pull
    [[2,6,0],[1,4,-12], [0,16,26],[0,3,-8]],              //33 blazes
    [[-7,6,13],[0,1.6,-2], [-5,5,12],[0,1.6,-2]],         //34 slow down
    [[1,4,6],[8,1.7,-4], [-3.4,3.6,1],[-8.4,1.4,-6]],     //35 baker sits, mayor wakes
    [[2.8,3.4,2],[3,1.4,-7.6], [2.2,2.4,-1.4],[3,1.2,-7.6]],//36 sits on curb
    [[2.6,2.5,-.6],[2.9,1.6,-7.6], [2.7,2.3,-1.8],[2.9,1.65,-7.6]], //37
  ];
  function camera(t){
    let i=0;while(i<L.length-1&&t>=L[i+1]-.22)i++;
    const at=(j,tt)=>{const a=L[j],b=j<L.length-1?L[j+1]:END,k0=clamp((tt-a)/(b-a)),k=j===0?k0*k0*(3-2*k0)*.35+k0*k0*k0*.65:k0,c=C[j];const E=mix(c[0],c[2],k);if(j===0)E[1]+=Math.sin(k*Math.PI)*24;return[E,mix(c[1],c[3],k)];};
    let [e,g]=at(i,t);
    if(i>0){const t0=L[i]-.22,span=.75,k=(t-t0)/span;
      if(k<1){const[pe,pg]=at(i-1,t),s=ease(k);
        if(i===35){} e=mix(pe,e,s);g=mix(pg,g,s);e[1]+=Math.sin(s*Math.PI)*Math.min(2,Math.hypot(e[0]-pe[0],e[2]-pe[2])*.05);}}
    if(i===35){const k=ease((t-L[35]-.85)/.6);if(t>L[35]+.55){const c=C[35];e=mix(c[0],c[2],k);g=mix(c[1],c[3],k);}}
    const q=Math.exp(-Math.max(0,t-T.dark)*3)*(t>T.dark?1:0)+Math.exp(-Math.max(0,t-T.on)*3)*(t>T.on?1:0);
    e=[e[0]+Math.sin(t*61)*.1*q,e[1]+Math.cos(t*47)*.1*q,e[2]];
    return{eye:e,target:g};
  }

  // ---- actors ----
  const A=(who,pos,yaw,pose,face)=>avatar(R,W,who===P.milo?FM:F,who,pos[0],pos[1],pos[2],yaw,pose,face);
  const toward=(a,b)=>Math.atan2(b[0]-a[0],b[2]-a[2]);
  const box=(col,m,o={},mesh=u.box)=>R.add(mesh,m,{tint:hex(col),...o});
  const deco=(tex,x,y,z,s,cam,o={})=>R.add(u.quad,M.chain(M.t(x,y,z),M.ry(Math.atan2(cam[0]-x,cam[2]-z)),M.s(s,s,1)),{tex,noShadow:true,emit:.9,...o});

  function family(t,cam){
    const ph=D(t)*10.5;
    // father
    let dp=[1.3,0,5],dy=0,dpose=run(ph,1),df='tired';
    if(t<L[14]-.2){ if(t>L[10]&&t<L[11]){df=talking(t,L[10],L[10]+1.6)?'talk':'neutral';dpose=run(ph,1,{headY:-.5});} else df='neutral'; }
    else if(t<L[26]){dp=[1.7,0,1.8];dy=-.7;df=talking(t,L[14],L[15]-.2)?'shout':'worried';dpose=run(ph,.85,{headY:t<L[15]?-.4:0});
      if(t>T.dark){dp=[5+Math.sin(D(t)*2.2)*1.4,0,.5];dy=Math.cos(D(t)*2.2)>0?1.57:-1.57;df='shock';}}
    else if(t<L[29]-.25){dp=[30,0,0];}
    else{
      const k=after(t,L[29]-.25,.9);dp=mix([6.4,0,-8.8],[3.9,0,-12.1],k);dy=k<1?toward([6.4,0,-8.8],[3.9,0,-12.1]):-1.57;df='neutral';
      const grab={lean:.42,drop:.28,thigh:[-.5,.3],knee:[.6,.3],arm:[-1.35,-1.35],spread:-.12};
      dpose=k<1?run(t*11,.9):grab;
      if(t>L[30]-.1){dpose={...grab,headY:.95*(1-after(t,T.pull-.5,.4))};df='neutral';}
      if(t>L[31]){df='smile';}
      if(t>T.pull){const q=after(t,T.pull,.4);dpose=blend(grab,{lean:.55,drop:.55,thigh:[-.9,.4],knee:[1.1,.6],arm:[-.8,-.8],spread:-.1},q);df=t<T.on?'strain':'happy';}
      if(t>L[34]){const q=after(t,L[34],.8);dp=mix([3.9,0,-12.1],[5,0,-10],q);dy=lerp(-1.57,-.9,q);dpose=stand(t,{headX:-.2});df='happy';}
      if(t>L[36]-.2){const q=after(t,L[36]-.2,1.2);dp=mix([5,0,-10],[3.9,0,-7.6],q);dy=lerp(-.7,-1.2,q);
        dpose=q<1?run(t*6,.45):stand(t);
        const s=after(t,L[36]+1,.7);if(s>0){dy=lerp(-1.2,-.55,s);dpose=blend(stand(t),{...sit,lean:Math.sin(t*5)*.05+.12},s);df=t<L[36]+2.6?'tired':'smile';}
        if(t>L[37]){dy=-.55;df=talking(t,L[37],data.lines[37][1])?'talk':'smile';dpose={...sit,lean:.08,headY:-.45,headX:.12};}}
    }
    A(P.dad,dp,dy,dpose,df);
    // milo
    let mp=[-.9,0,5],my=0,mpose=run(ph+1.3,1),mf='tired';
    if(t<L[14]-.2){
      if(t>L[8]&&t<L[10]){mf='sad';mpose=run(ph+1.3,.9,{headY:t>L[9]?.6:0});}
      if(t>L[10])mf='sad';
    } else if(t<L[15]-.2){mp=[-.9,0,1.2];my=.2;mf='worried';mpose=run(ph+1.3,.9,{headY:.5});}
    else if(t<L[19]){
      mp=[-.9,0,lerp(1.4,.4,after(t,L[15]-.2,1.2))];my=Math.PI-.25;mf='shock';
      const k=after(t,T.stop-.5,.55);mpose=blend(run(ph+1.3,.9),stand(t),k);
      mpose.headY=t>L[15]&&t<L[16]?-.45:0;if(t<L[16])my=lerp(.2,Math.PI-.6,after(t,L[15],.45));
    } else if(t<L[20]-.2){mp=[-.9,0,.4];my=.55;mf='worried';mpose=stand(t,{thigh:[Math.sin(t*31)*.08,-Math.sin(t*31)*.08],knee:[.18+Math.sin(t*37)*.09,.18-Math.sin(t*37)*.09],arm:[-.15,-.15],spread:.14});
      const k=after(t,L[20]-1,.8);mp=mix([-.9,0,.4],[-.9,0,-2],k);my=lerp(.55,2.5,k);}
    else if(t<L[21]){const k=after(t,L[20]-.2,.7);mp=[-1,0,-3.3];my=1.75;mpose=blend(run(t*9,.5),kneel,k);mf='worried';}
    else if(t<L[26]-.1){mp=[-1.2,0,-3.3];my=t<L[25]?2.5:1.6;mf=t<L[24]?'neutral':'shock';mpose=stand(t,{headX:t<L[24]?-.12:.2});}
    else{
      const k=after(t,L[26]-.1,1.1);mp=mix([-.6,0,-6],[1.3,0,-12.2],k);my=k<1?toward([-.6,0,-6],[1.3,0,-12.2]):1.45;mf='neutral';
      const grab={lean:.38,drop:.2,thigh:[-.45,.35],knee:[.5,.3],arm:[-1.95,-1.95],spread:-.1};
      mpose=k<1?run(t*11,.8):stand(t,{headX:-.1});
      if(t>L[27]-.15){mpose=grab;mf='strain';}
      if(t>L[28])mpose=blend(grab,{...grab,lean:-.25,drop:.45},.5+.5*Math.sin(t*9));
      if(t>L[29]){mpose=grab;mf='shock';mpose.headY=-.5;}
      if(t>L[31]){mf='smile';mpose.headY=-.9;mpose.headX=-.25;}
      if(t>T.pull){mpose=blend(grab,{lean:-.1,drop:.5,thigh:[-.8,.4],knee:[.9,.5],arm:[-1.2,-1.2],spread:-.1},after(t,T.pull,.4));mf=t<T.on?'strain':'happy';}
      if(t>L[34]){const q=after(t,L[34],.8);mp=mix([1.3,0,-12.2],[2,0,-9],q);my=.2;mpose=stand(t,{arm:[-.1,-.1]});mf='happy';}
      if(t>L[36]-.2){const q=after(t,L[36]+.4,.9);mp=mix([2,0,-9],[2,0,-7.6],q);my=lerp(.2,.45,q);mpose=blend(stand(t),sit,after(t,L[36]+1.5,.6));mpose.headY=.4*after(t,L[36]+1.5,.6);mf=t>L[37]+.8?'happy':'smile';}
    }
    A(P.milo,mp,my,mpose,mf==='neutral'||mf==='tired'?'deadpan':mf);
    // curb for the last moment
    box('#8d7a75',M.chain(M.t(3,.2,-7.85),M.s(4,.4,.9)));
    if(t>L[9]+.4&&t<L[10]-.2){deco(heart,-.9,3.6+Math.sin(t*3)*.1,5,.8,cam);}
    if(t>L[37]+1)deco(heart,2.95,3+Math.sin(t*3)*.08,-7.6,.7*after(t,L[37]+1,.3),cam);
  }

  function oldWoman(t,cam){
    if(t<L[11]-.2||t>L[34]+30)return;
    const lie={roll:-1.5,thigh:[-.5,.1],knee:[.9,.3],arm:[-.9,.2],spread:.25,headY:.2};
    let p=[0,0,-4],yaw=0,pose,f='oldSad';
    const fall=after(t,L[11]+1.25,.45);
    const lying={...lie};
    if(t<L[11]+1.25){p=[mix([-4,0,-4],[0,0,-4],clamp((t-L[11]+.2)/1.45))[0],0,-4];yaw=1.57;pose=run(t*6,.5);f='old';}
    else if(t<L[20]+.5){pose=blend(run((L[11]+1.25)*6,.5),lying,fall);yaw=lerp(1.57,0,fall);p=[-.2*fall,.42*fall,-4];
      if(t>L[13])pose.headY=Math.sin(t*3)*.4;}
    else{const k=after(t,L[20]+.5,1);pose=blend(lie,stand(t,{lean:.12}),k);p=[lerp(-.2,.3,k),lerp(.42,0,k),-4];f='old';yaw=0;
      if(t>L[21]){yaw=lerp(0,2.75,after(t,L[21],.5));const q=after(t,L[21]+.2,.4)*(1-after(t,L[22],.4));pose.arm=[0,lerp(0,-2.1,q)];
        if(t>L[22]-.1){yaw=.15;f=talking(t,L[22],data.lines[25][1])?'oldTalk':'old';}}
      if(t>L[25]){yaw=Math.sin(t*2.6)*.7;pose.arm=[-2.3+Math.sin(t*9)*.3,-2.3-Math.sin(t*9)*.3];pose.spread=.4;f=talking(t,L[25],data.lines[25][1])?'oldTalk':'oldSad';}
      if(t>L[26]){p=[-1.2,0,-8.4];yaw=1.2;pose=stand(t,{lean:.12});f='old';}}
    A(P.woman,p,yaw,pose,f);
    if(t>L[11]+1.5&&t<L[13])deco(bang,.2,2.9,-4,1,cam);
  }

  function townsfolk(t,cam,camT){
    // baker: kneads while jogging
    const sat=after(t,L[35],.6),ph=D(t)*11;
    A(P.baker,[8.2,0,lerp(-5.1,-4.9,sat)],0,blend(run(ph,.7,{arm:[-1.15+Math.sin(ph)*.25,-1.15-Math.sin(ph)*.25],lean:.3,spread:-.05}),{...sit,headX:-.1},sat),sat>.5?'happy':(t>T.dark?'worried':'neutral'));
    const push=Math.sin(ph)*.12;box('#f2dcae',M.chain(M.t(8.2,1.17,-3.95),M.s(.9+push,.3-push*.6,.65)),{},u.ball);
    if(sat>0)box('#8a5a3c',M.chain(M.t(8.2,.4,-4.9),M.s(1.1,.8*sat,.8)));
    // children doing homework at a sprint
    [P.kid1,P.kid2].forEach((who,i)=>{const d=D(t)*1.9+i*3.14,x=-6+Math.cos(d)*2.1,z=2+Math.sin(d)*1.6,still=speed(t)<.05;
      const pose=still?sit:run(D(t)*13+i,1,{arm:[-1.3,-1.1+Math.sin(t*22)*.2],headX:.3});
      A(who,[x,0,z],still?(i?-.5:.8):toward([x,0,z],[-6+Math.cos(d+.1)*2.1,0,2+Math.sin(d+.1)*1.6]),pose,still?'happy':t>T.dark?'shock':'worried');
      if(!still)for(let k=0;k<3;k++){const q=(t*1.3+k/3+i*.2)%1;box('#fdf6e3',M.chain(M.t(x-Math.cos(d)*q*1.5,2.4+Math.sin(q*3)*.8,z-Math.sin(d)*q*1.5),M.ry(q*7),M.rz(q*5),M.s(.35,.02,.45)),{noShadow:true});}});
    // mayor asleep on a treadmill
    const wake=after(t,L[35]+1,.5),mv=D(t)*6;
    for(let k=0;k<8;k++){const q=((k/8+D(t)*.9)%1);box('#7d7a8a',M.chain(M.t(-10+q*4,.72,-6),M.s(.12,.05,1.5)));}
    const lying={pitch:-1.5708,thigh:[Math.sin(mv)*.3,-Math.sin(mv)*.3],knee:[.25,.25],arm:[-.25,-.25],spread:.15};
    A(P.mayor,[lerp(-6.8,-7.4,wake),lerp(1.08,0,wake),-6],1.5708,blend(lying,{...sit,drop:.55,arm:[-2.7,-2.7],spread:.5},wake),wake>.5?'shock':'sleep');
    if(wake<.3)for(let k=0;k<3;k++){const q=(t*.45+k/3)%1;deco(zed,-9.6+q*1.2,2.2+q*2,-5.6,.35+q*.55,cam,{alpha:1-q});}
    // everyone else
    crowd.forEach((c,i)=>{
      let r=c.r,a=c.a+c.dir*D(t)*4.2/r;
      let x=Math.cos(a)*r*1.02,z=-2+Math.sin(a)*r*.8;
      let yaw=toward([x,0,z],[Math.cos(a+c.dir*.1)*r*1.02,0,-2+Math.sin(a+c.dir*.1)*r*.8]);
      // tighten into a ring around the fallen woman
      const ring=after(t,L[13]-.6,.9)*(1-after(t,L[15]-.3,.8));
      if(ring>0&&i<8){const b=i*.785+c.dir*0+D(t)*1.7,rx=Math.cos(b)*3.1,rz=-4+Math.sin(b)*2.6;x=lerp(x,rx,ring);z=lerp(z,rz,ring);if(ring>.5)yaw=toward([rx,0,rz],[Math.cos(b+.1)*3.1,0,-4+Math.sin(b+.1)*2.6]);}
      // step aside smoothly from the line between the lens and what it is looking at
      { const tg=camT,vx=tg[0]-cam[0],vz=tg[2]-cam[2],len=Math.hypot(vx,vz)||1,k=clamp(((x-cam[0])*vx+(z-cam[2])*vz)/(len*len),0,.9),
          px=x-cam[0]-vx*k,pz=z-cam[2]-vz*k,d=Math.hypot(px,pz),need=k<.2?3.6:2.3;
        if(d<need){const side=(px*-vz+pz*vx)>=0?1:-1;x+=-vz/len*side*(need-d);z+=vx/len*side*(need-d);} }
      if(Math.hypot(x-cam[0],z-cam[2])<3)return;
      if(t<L[4]&&Math.hypot(x+8,z+6)<4.2)return;
      if(z>3.2&&z<7&&Math.abs(x)<4&&t<L[14])return;
      if(t>L[18]&&Math.hypot(x,z+2)<6&&!(t>L[34]))return;
      if(t>L[26]-.3&&t<L[33]&&z<-8&&x>-2&&x<8)return;
      const still=speed(t)<.05,slowing=speed(t)<.6&&t>T.on;
      const pose=still?(i%3?sit:stand(t,{arm:[-.1,-.1]})):run(D(t)*10+i,slowing?.45:1,t>T.dark&&t<T.on&&i%3===0?{arm:[-2.6,-2.6],spread:.5}:{});
      A(c.who,[x,0,z],still?toward([x,0,z],[0,0,-6]):yaw,pose,still?'happy':t>T.on?'smile':t>T.dark?'shock':i%4?'neutral':'tired');
    });
  }

  const DECK=[1,1,1];
  function journey(t,eye,day){
    const k=.16+.84*day, tint=[k*(.9+.1*day),k*(.92+.08*day),Math.min(1,k+.12)];
    const sk={emit:-1,noShadow:true,tint};
    R.add(W.sky,M.t(eye[0],0,eye[2]),sk);R.add(W.clouds,M.ry(t*.004),sk);
    R.add(W.far,M.id(),{noShadow:true});
    const S=1.8,len=60*S,v=18,off=(t*v)%len;for(let i=-3;i<=3;i++)R.add(W.land,M.chain(M.t(0,7.8,i*len-off),M.s(S,S,S)),{noShadow:true});
    for(const x of[-41,41])for(const z of[-26,36])R.add(W.wheel,M.chain(M.t(x,-13,z),M.rx(t*v/17)));
    // dust thrown up behind each wheel
    for(const x of[-41,41])for(const z of[-26,36])for(let i=0;i<7;i++){const q=(t*1.3+i/7)%1;
      R.add(u.ball,M.chain(M.t(x+Math.sin(i*5)*1.6,-29+q*4,z-4-q*15),M.s(1.5+q*5,1.5+q*3.5,1.5+q*5)),{tint:hex('#e8cfa6'),alpha:.5*(1-q),noShadow:true});}
  }

  function props(t,cam){
    // sign face
    R.add(u.quad,M.chain(M.t(0,7.2,-13.69),M.s(8.6,3,1)),{tex:sign,noShadow:true,emit:(t>L[4]+1.8&&t<L[6])?.45+.25*Math.sin(t*8):.12});
    // lever: up until they pull it down
    const down=after(t,T.pull,.45),jig=(t>L[28]&&t<L[29])?Math.sin(t*40)*.025:0;
    const m=M.chain(M.t(2.6,1.15,-12.6),M.rz(lerp(-.55,.75,down)+jig));
    box('#b9b6c2',M.chain(m,M.t(0,.85,0),M.s(.2,1.7,.2)),{},u.cyl);box('#d9473f',M.chain(m,M.t(0,1.75,0),M.s(.24,.24,1.5)),{emit:t>L[26]&&t<T.pull?.25+.2*Math.sin(t*6):0},u.round);
    if(t<L[27]+.6)for(let k=0;k<14;k++){const q=(t*.5+k*.137)%1;box('#e8d9b8',M.chain(M.t(2.6+Math.sin(k*7)*1.1,.8+q*2,-12.3+Math.cos(k*5)*.6),M.s(.06,.06,.06)),{emit:.6,noShadow:true},u.ball);}
    // the painter, long ago
    if(t>T.back&&t<L[23]-.1){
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
    const past=after(t,T.back,.4)*(1-after(t,T.backEnd-.3,.4));
    power=Math.max(power,past);
    if(t>T.on)power=Math.min(1,(t-T.on)/.25);
    const sepia=past*(1-.7*after(t,L[24]-.2,.4));
    const dawn=after(t,T.on,2.5);
    const env={eye,target:cam.target,fov:.87,
      sun:((v)=>v.map(a=>a/Math.hypot(...v)))([.5,.7,.45]),
      sunColor:mix([.3,.38,.68],mix([.72,.66,.52],[.82,.6,.42],dawn),power),
      sky:mix([.25,.31,.55],[.46,.55,.74],power), ground:mix([.11,.11,.2],[.34,.29,.22],power),
      fog:mix([.055,.07,.16],[.72,.84,.95],power), fogDensity:.0017, power:power*.35+past*.3,
      focus:[cam.target[0],0,cam.target[2]], shadowSize:Math.min(80,Math.max(11,Math.hypot(...eye.map((v,i)=>v-cam.target[i]))*.9)),
      lamps:W.lamps, sepia, fade:after(t,0,.25)*(1-after(t,END-.35,.35)),
      flash:t>T.on?Math.exp(-(t-T.on)*4)*.55:0};
    const open=after(t,L[24]-.3,.7)*(1-after(t,L[25]-.35,.45));
    const night=1-power;
    journey(t,eye,1-night*.92);
    R.add(W.ground,M.id());
    R.add(W.lid,M.t(-open*13,open*.15,0),open>.98?{alpha:0,noShadow:true}:{alpha:1-open*open});
    if(open>0){R.add(W.under,M.id(),{emit:0,noShadow:true});env.power=Math.max(env.power,open);}
    props(t,eye);townsfolk(t,eye,cam.target);family(t,eye);oldWoman(t,eye);
    R.render(env);
    out.drawImage(glc,0,0);captions(t);
  }
  return{frame,duration:END};
}
