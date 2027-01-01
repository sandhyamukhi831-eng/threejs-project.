// Dependency-free stand-in for src/renderer.js, used to render the MP4 where three is not installed.
import { M } from '../src/geometry.js';
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 c;
uniform mat4 uM,uVP,uL;out vec3 vN,vW;out vec2 vU;out vec4 vC,vL;
void main(){vec4 w=uM*vec4(p,1);vW=w.xyz;vN=mat3(uM)*n;vU=uv;vC=c;vL=uL*w;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vN,vW;in vec2 vU;in vec4 vC,vL;out vec4 o;
uniform vec3 uTint,uSun,uSunC,uSky,uGnd,uFog,uEye;uniform float uEmit,uPower,uUseTex,uFogD,uAlpha,uRough,uMetal;
uniform sampler2D uTex;uniform float uMode,uTime,uCover;uniform vec3 uCloudL,uCloudD;
// value noise / fBm, for the procedural clouds (after the skill's sky shader) and for rock detail
float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),k=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),k.x),mix(hh(i+vec2(0,1)),hh(i+1.),k.x),k.y);}
float fbm(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s;}
// heaped cumulus: a warped base shape eroded by billowy detail
float cloud(vec2 p){vec2 w=vec2(fbm(p*.9+3.1,3),fbm(p*.9+9.7,3))-.5;float base=fbm(p+w*1.1,5);float billow=abs(fbm(p*3.3+w*2.,4)*2.-1.);
  return smoothstep(1.-uCover,1.-uCover+.17,base+billow*.16-.05);}
uniform sampler2DShadow uSh;uniform vec3 uLP[8];uniform int uNL;
void main(){

 if(uMode>.5&&uMode<1.5){ // sky dome with lit, drifting clouds
   vec3 d=normalize(vW-uEye);float h=max(d.y,0.);vec3 col=vC.rgb*uTint;
   vec2 p=d.xz/(d.y+.2)*2.3+vec2(uTime*.012,uTime*.004);
   float c=cloud(p);
   if(c>.001){vec2 sd=normalize(uSun.xz+1e-4)*.16;float over=cloud(p+sd),over2=cloud(p+sd*2.4);
     float lit=clamp(1.08-over*.55-over2*.4,0.,1.);float rim=(1.-c)*pow(max(dot(d,uSun),0.),3.);
     vec3 cc=mix(uCloudD,uCloudL,clamp(lit*.85+fbm(p*6.,3)*.35-.05,0.,1.))+uCloudL*rim*.5;
     col=mix(col,cc,c*smoothstep(.015,.14,d.y)*.96);}
   // thin high cirrus
   float ci=smoothstep(.52,.86,fbm(p*vec2(.35,1.9)+21.,5));col=mix(col,uCloudL,ci*.28*smoothstep(.05,.3,d.y)*(uCover>.2?1.:0.));
   col=mix(uFog,col,smoothstep(0.,.13,h));o=vec4(col,1);return;}
 vec3 base=vC.rgb*uTint;float a=uAlpha;
 if(uUseTex>.5){vec4 t=texture(uTex,vU);if(t.a<.02)discard;base=t.rgb*uTint;a*=t.a;}
 vec3 N=normalize(vN);
 if(uMode>1.5){ // mountains: broken rock and forest texture
   float side=smoothstep(.75,.5,N.y);vec2 q=mix(vW.xz*.17,vec2((vW.x-vW.z)*.16,vW.y*.24),side);float e=.35,n0=fbm(q,5);N=normalize(N+vec3(n0-fbm(q+vec2(e,0),5),0.,n0-fbm(q+vec2(0,e),5))*2.6);
   base*=.72+.55*fbm(q*3.1,4);}
 float nd=dot(N,uSun);
 vec3 s=vL.xyz/vL.w*.5+.5;float sh=1.;
 if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){sh=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uSh,vec3(s.xy+vec2(i,j)*1.6/2048.,s.z-.0025));sh/=9.;}
 vec3 V=normalize(uEye-vW);if(uMode>1.5)sh=1.;float nv=max(dot(N,V),1e-3);
 float cel=smoothstep(-.03,.07,nd)*.72+smoothstep(.5,.6,nd)*.28;
 if(uMode>1.5)cel=max(nd,0.);
 // metallic / roughness surface: GGX highlight, Schlick fresnel, sky-and-ground reflection
 float al=max(uRough*uRough,.03),a2=al*al;vec3 f0=mix(vec3(.04),base,uMetal);
 vec3 H=normalize(uSun+V);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),nl=max(nd,0.);
 float den=nh*nh*(a2-1.)+1.;float Dg=a2/(3.14159*den*den);float k=al*.5;
 float G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);vec3 Fr=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 spec=uSunC*sh*min(Dg*G*Fr/(4.*nv*max(nl,.05)),vec3(1.6))*nl;
 // one bounce: sunlit ground throws warm light back up onto walls and chins
 vec3 bounce=uSunC*uGnd*max(.55-N.y*.55,0.)*1.1;
 vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
 vec3 light=amb+bounce+uSunC*cel*sh;
 for(int i=0;i<8;i++){if(i>=uNL)break;vec3 d=uLP[i]-vW;float l=length(d);vec3 Ld=d/l;float fall=uPower*1.7/(1.+l*l*.16);
   light+=vec3(1.,.62,.26)*smoothstep(-.35,.55,dot(N,Ld))*fall;
   float h=max(dot(N,normalize(Ld+V)),0.);spec+=vec3(1.,.7,.38)*fall*min(a2/(3.14159*pow(h*h*(a2-1.)+1.,2.)),4.)*f0*.25;}
 vec3 R=reflect(-V,N);vec3 env=mix(uGnd*.7,uSky*1.25,smoothstep(-.3-uRough,.3+uRough,R.y));
 vec3 Fe=f0+(max(vec3(1.-uRough),f0)-f0)*pow(1.-nv,5.);
 vec3 col=base*light*(1.-uMetal*.85)+spec+env*Fe*(1.-uRough*.7);
 float em=max(uEmit,vC.a*uPower);
 if(vC.a>.01) col=mix(base*light*.35,col,1.-uPower);
 col+=base*em;
 col+=pow(1.-nv,3.)*(uSky*.3+uSunC*.12*sh);
 float f=1.-exp(-pow(length(uEye-vW)*uFogD,2.));col=mix(col,uFog,f*(1.-min(em,1.)*.6));
 if(uMode>1.5){col=base*(uSky*.75+uGnd*.35+uSunC*cel*1.15);float dl=length(uEye-vW);
   col=mix(col,uFog,clamp(smoothstep(90.,520.,dl)*.74+exp(-max(vW.y,0.)*.09)*smoothstep(100.,230.,dl)*.22,0.,.9));}
 if(uEmit<0.)col=base;
 o=vec4(col,a);}`;
const SVS=`#version 300 es
layout(location=0)in vec3 p;uniform mat4 uM,uL;void main(){gl_Position=uL*uM*vec4(p,1);}`;
const SFS=`#version 300 es
precision mediump float;void main(){}`;
const PVS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
// light shafts: march the view ray through the sun's shadow map, plus in-scatter around every lamp
const VOL=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;out vec4 o;
uniform sampler2D dt;uniform sampler2DShadow sh;uniform mat4 uL;uniform vec3 uEye,uF,uR,uU,uSunC,uSun,uLP[8];uniform vec2 uTan;uniform float uShaft,uGlow;
`+'float lin(vec2 p){float z=texture(dt,p).r*2.-1.;return 420./(700.3-z*699.7);}'+`
void main(){vec2 q=u*2.-1.;vec3 r=uF+uR*q.x*uTan.x+uU*q.y*uTan.y;float rl=length(r);vec3 d=r/rl;float far=lin(u)*rl;
 float reach=min(far,48.),n=28.,step_=reach/n,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))),acc=0.;
 for(float i=0.;i<28.;i++){vec3 p=uEye+d*(i+j)*step_;vec4 l=uL*vec4(p,1);vec3 s=l.xyz/l.w*.5+.5;
   float lit=(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.)?texture(sh,vec3(s.xy,s.z-.002)):1.;acc+=lit*exp(-max(p.y,0.)*.11)*step_;}
 float g=.55,c=dot(d,uSun),phase=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);
 vec3 col=uSunC*acc*phase*uShaft;
 for(int i=0;i<8;i++){vec3 w=uLP[i]-uEye;float b=dot(w,d),h=sqrt(max(dot(w,w)-b*b,.04));
   col+=vec3(1.,.66,.3)*uGlow*(atan((far-b)/h)-atan(-b/h))/h*exp(-h*.45);}
 o=vec4(col,1);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 d;uniform float th;
void main(){vec3 s=vec3(0);float w[5]=float[](.227,.195,.122,.054,.016);
 for(int i=-4;i<=4;i++){vec3 c=texture(t,u+d*float(i)).rgb;if(th>0.)c=max(c-th,0.)*2.;s+=c*w[abs(i)];}o=vec4(s,1);}`;
const COMP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,b,vt,dt;uniform float uSepia,uFade,uFlash,uAspect,uTanY;
float lin(vec2 p){float z=texture(dt,p).r*2.-1.;return 420./(700.3-z*699.7);}
void main(){vec3 c=texture(t,u).rgb;
 // ambient occlusion from opposite pairs of depth samples
 float d=lin(u);if(d<90.){float rad=.34,occ=0.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*3.14159;
  vec2 sr=min(rad/(d*uTanY*2.),.05)*vec2(1./uAspect,1.);
  for(int i=0;i<8;i++){float an=j+float(i)*.3927,m=.35+.65*fract(float(i)*.618);vec2 o2=vec2(cos(an),sin(an))*sr*m;
   float a1=d-lin(u+o2),a2=d-lin(u-o2);if(a1<rad*2.&&a2<rad*2.)occ+=clamp((a1+a2)/(rad*m),0.,1.);}
  c*=1.-occ/8.*.62*(1.-smoothstep(40.,90.,d));}
 c+=texture(b,u).rgb*.75+texture(vt,u).rgb;
 c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.18,.98,.72),uSepia);
 c=(c-.5)*1.06+.5;vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=uFlash*vec3(1,.85,.55);o=vec4(c*uFade,1);}`;

export class Renderer{
  constructor(canvas){
    const gl=this.gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
    this.W=canvas.width;this.H=canvas.height;
    const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.linkProgram(p);
      const u={};p.u=n=>(n in u?u[n]:(u[n]=gl.getUniformLocation(p,n)));return p;};
    this.p=prog(VS,FS);this.vp=prog(PVS,VOL);this.sp=prog(SVS,SFS);this.bp=prog(PVS,BLUR);this.cp=prog(PVS,COMP);
    const tex=(w,h,i,f,t,filter)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,null);
      for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x;};
    const fbo=(t,att=gl.COLOR_ATTACHMENT0)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,att,gl.TEXTURE_2D,t,0);return f;};
    this.sh=tex(2048,2048,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    this.shf=fbo(this.sh,gl.DEPTH_ATTACHMENT);
    this.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);
    for(const[fmt,att]of[[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,fmt,this.W,this.H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,att,gl.RENDERBUFFER,r);}
    const rgba=(w,h)=>tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);
    this.col=rgba(this.W,this.H);this.colf=fbo(this.col);
    this.bw=this.W>>2;this.bh=this.H>>2;
    this.b1=rgba(this.bw,this.bh);this.b1f=fbo(this.b1);this.b2=rgba(this.bw,this.bh);this.b2f=fbo(this.b2);
    this.dep=tex(this.W,this.H,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);this.depf=fbo(this.dep,gl.DEPTH_ATTACHMENT);
    this.v1=rgba(this.bw,this.bh);this.v1f=fbo(this.v1);this.v2=rgba(this.bw,this.bh);this.v2f=fbo(this.v2);
    this.list=[];
  }
  mesh(tris,color,glow=0){ // static or reusable mesh
    const d=[];for(const v of tris){const c=v.length>8?v.slice(8):[...color,glow];d.push(...v.slice(0,8),...c);}
    const gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,2,24],[3,4,32]].forEach(([i,n,off])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,off);});
    return{vao,n:tris.length};
  }
  texture(canvas){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);return t;}
  add(mesh,m,o={}){this.list.push({mesh,m,o});}
  render(env){
    const gl=this.gl,list=this.list;gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    const S=env.sun,F=env.focus;
    const L=M.mul(M.ortho(env.shadowSize,1,230),M.look([F[0]+S[0]*100,F[1]+S[1]*100,F[2]+S[2]*100],F));
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shf);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.sp);
    gl.uniformMatrix4fv(this.sp.u('uL'),false,L);
    for(const d of list){if(d.o.noShadow||d.o.tex||(d.o.alpha??1)<1)continue;gl.uniformMatrix4fv(this.sp.u('uM'),false,d.m);gl.bindVertexArray(d.mesh.vao);gl.drawArrays(gl.TRIANGLES,0,d.mesh.n);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);gl.viewport(0,0,this.W,this.H);gl.clearColor(...env.fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const p=this.p;gl.useProgram(p);
    const VP=M.mul(M.persp(env.fov,this.W/this.H,.3,700),M.look(env.eye,env.target));
    gl.uniformMatrix4fv(p.u('uVP'),false,VP);gl.uniformMatrix4fv(p.u('uL'),false,L);
    for(const[n,v]of[['uSun',S],['uSunC',env.sunColor],['uSky',env.sky],['uGnd',env.ground],['uFog',env.fog],['uEye',env.eye]])gl.uniform3fv(p.u(n),v);
    gl.uniform1f(p.u('uPower'),env.power);gl.uniform1f(p.u('uTime'),env.time??0);gl.uniform1f(p.u('uCover'),env.cover??.5);gl.uniform3fv(p.u('uCloudL'),env.cloudL??[1,1,1]);gl.uniform3fv(p.u('uCloudD'),env.cloudD??[.6,.68,.84]);gl.uniform1f(p.u('uFogD'),env.fogDensity);
    gl.uniform1i(p.u('uNL'),env.lamps.length);gl.uniform3fv(p.u('uLP[0]'),env.lamps.flat());
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.sh);gl.uniform1i(p.u('uSh'),1);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(p.u('uTex'),0);
    const draw=d=>{const o=d.o;gl.uniformMatrix4fv(p.u('uM'),false,d.m);gl.uniform3fv(p.u('uTint'),o.tint||[1,1,1]);gl.uniform1f(p.u('uEmit'),o.emit||0);gl.uniform1f(p.u('uAlpha'),o.alpha??1);
      gl.uniform1f(p.u('uMode'),o.mode??0);gl.uniform1f(p.u('uRough'),o.rough??.82);gl.uniform1f(p.u('uMetal'),o.metal??0);gl.uniform1f(p.u('uUseTex'),o.tex?1:0);if(o.tex)gl.bindTexture(gl.TEXTURE_2D,o.tex);gl.bindVertexArray(d.mesh.vao);gl.drawArrays(gl.TRIANGLES,0,d.mesh.n);};
    const blend=d=>d.o.tex||(d.o.alpha??1)<1;
    list.filter(d=>!blend(d)).forEach(draw);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);list.filter(blend).forEach(draw);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.colf);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.depf);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
    const nz=v=>v.map(a=>a/Math.hypot(...v)),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const fw=nz(env.target.map((v,i)=>v-env.eye[i])),rt=nz(cr(fw,[0,1,0])),up=cr(rt,fw),ty=Math.tan(env.fov/2);
    const v=this.vp;gl.useProgram(v);gl.bindFramebuffer(gl.FRAMEBUFFER,this.v1f);gl.viewport(0,0,this.bw,this.bh);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.sh);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.dep);
    gl.uniform1i(v.u('dt'),0);gl.uniform1i(v.u('sh'),1);gl.uniformMatrix4fv(v.u('uL'),false,L);
    for(const[n,a]of[['uEye',env.eye],['uF',fw],['uR',rt],['uU',up],['uSun',S],['uSunC',env.sunColor]])gl.uniform3fv(v.u(n),a);
    gl.uniform2f(v.u('uTan'),ty*this.W/this.H,ty);gl.uniform3fv(v.u('uLP[0]'),env.lamps.flat());
    gl.uniform1f(v.u('uShaft'),env.shaft??0);gl.uniform1f(v.u('uGlow'),env.glow??0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(this.bp);gl.uniform1i(this.bp.u('t'),0);
    const pass=(src,dst,dx,dy,th)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst);gl.viewport(0,0,this.bw,this.bh);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform2f(this.bp.u('d'),dx,dy);gl.uniform1f(this.bp.u('th'),th);gl.drawArrays(gl.TRIANGLES,0,3);};
    pass(this.v1,this.v2f,1.8/this.bw,0,0);pass(this.v2,this.v1f,0,1.8/this.bh,0);
    pass(this.col,this.b1f,1.5/this.bw,0,.84);pass(this.b1,this.b2f,0,1.5/this.bh,0);pass(this.b2,this.b1f,3/this.bw,0,0);pass(this.b1,this.b2f,0,3/this.bh,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.W,this.H);const c=this.cp;gl.useProgram(c);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.b2);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.col);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.v1);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.dep);gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(c.u('t'),0);gl.uniform1i(c.u('b'),1);gl.uniform1i(c.u('vt'),2);gl.uniform1i(c.u('dt'),3);gl.uniform1f(c.u('uAspect'),this.W/this.H);gl.uniform1f(c.u('uTanY'),ty);gl.uniform1f(c.u('uSepia'),env.sepia);gl.uniform1f(c.u('uFade'),env.fade);gl.uniform1f(c.u('uFlash'),env.flash);gl.drawArrays(gl.TRIANGLES,0,3);
    this.list=[];
  }
}
