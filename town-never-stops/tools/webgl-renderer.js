// Dependency-free stand-in for src/renderer.js, used to render the MP4 where three is not installed.
import { M } from '../src/geometry.js';
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 c;
uniform mat4 uM,uVP,uL;out vec3 vN,vW;out vec2 vU;out vec4 vC,vL;
void main(){vec4 w=uM*vec4(p,1);vW=w.xyz;vN=mat3(uM)*n;vU=uv;vC=c;vL=uL*w;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vN,vW;in vec2 vU;in vec4 vC,vL;out vec4 o;
uniform vec3 uTint,uSun,uSunC,uSky,uGnd,uFog,uEye;uniform float uEmit,uPower,uUseTex,uFogD,uAlpha;
uniform sampler2D uTex;uniform sampler2DShadow uSh;uniform vec3 uLP[8];uniform int uNL;
void main(){
 vec3 base=vC.rgb*uTint;float a=uAlpha;
 if(uUseTex>.5){vec4 t=texture(uTex,vU);if(t.a<.02)discard;base=t.rgb*uTint;a*=t.a;}
 vec3 N=normalize(vN);float nd=dot(N,uSun);
 vec3 s=vL.xyz/vL.w*.5+.5;float sh=1.;
 if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){sh=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uSh,vec3(s.xy+vec2(i,j)*1.6/2048.,s.z-.0025));sh/=9.;}
 float cel=smoothstep(-.02,.1,nd)*.75+smoothstep(.55,.66,nd)*.25;
 vec3 light=mix(uGnd,uSky,N.y*.5+.5)+uSunC*cel*sh;
 for(int i=0;i<8;i++){if(i>=uNL)break;vec3 d=uLP[i]-vW;float l=length(d);light+=vec3(1.,.62,.26)*uPower*max(dot(N,d/l)*.6+.4,0.)*1.7/(1.+l*l*.16);}
 vec3 col=base*light;
 float em=max(uEmit,vC.a*uPower);
 if(vC.a>.01) col=mix(base*light*.35,col,1.-uPower);
 col+=base*em;
 vec3 V=normalize(uEye-vW);col+=pow(1.-max(dot(N,V),0.),3.)*uSky*.25;
 float f=1.-exp(-pow(length(uEye-vW)*uFogD,2.));col=mix(col,uFog,f*(1.-min(em,1.)*.6));
 if(uEmit<0.)col=base;
 o=vec4(col,a);}`;
const SVS=`#version 300 es
layout(location=0)in vec3 p;uniform mat4 uM,uL;void main(){gl_Position=uL*uM*vec4(p,1);}`;
const SFS=`#version 300 es
precision mediump float;void main(){}`;
const PVS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 d;uniform float th;
void main(){vec3 s=vec3(0);float w[5]=float[](.227,.195,.122,.054,.016);
 for(int i=-4;i<=4;i++){vec3 c=texture(t,u+d*float(i)).rgb;if(th>0.)c=max(c-th,0.)*2.;s+=c*w[abs(i)];}o=vec4(s,1);}`;
const COMP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,b;uniform float uSepia,uFade,uFlash;
void main(){vec3 c=texture(t,u).rgb+texture(b,u).rgb*.75;
 c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.18,.98,.72),uSepia);
 c=(c-.5)*1.06+.5;vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=uFlash*vec3(1,.85,.55);o=vec4(c*uFade,1);}`;

export class Renderer{
  constructor(canvas){
    const gl=this.gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
    this.W=canvas.width;this.H=canvas.height;
    const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.linkProgram(p);
      const u={};p.u=n=>(n in u?u[n]:(u[n]=gl.getUniformLocation(p,n)));return p;};
    this.p=prog(VS,FS);this.sp=prog(SVS,SFS);this.bp=prog(PVS,BLUR);this.cp=prog(PVS,COMP);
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
    gl.uniform1f(p.u('uPower'),env.power);gl.uniform1f(p.u('uFogD'),env.fogDensity);
    gl.uniform1i(p.u('uNL'),env.lamps.length);gl.uniform3fv(p.u('uLP[0]'),env.lamps.flat());
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.sh);gl.uniform1i(p.u('uSh'),1);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(p.u('uTex'),0);
    const draw=d=>{const o=d.o;gl.uniformMatrix4fv(p.u('uM'),false,d.m);gl.uniform3fv(p.u('uTint'),o.tint||[1,1,1]);gl.uniform1f(p.u('uEmit'),o.emit||0);gl.uniform1f(p.u('uAlpha'),o.alpha??1);
      gl.uniform1f(p.u('uUseTex'),o.tex?1:0);if(o.tex)gl.bindTexture(gl.TEXTURE_2D,o.tex);gl.bindVertexArray(d.mesh.vao);gl.drawArrays(gl.TRIANGLES,0,d.mesh.n);};
    const blend=d=>d.o.tex||(d.o.alpha??1)<1;
    list.filter(d=>!blend(d)).forEach(draw);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);list.filter(blend).forEach(draw);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.colf);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.useProgram(this.bp);gl.uniform1i(this.bp.u('t'),0);
    const pass=(src,dst,dx,dy,th)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst);gl.viewport(0,0,this.bw,this.bh);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform2f(this.bp.u('d'),dx,dy);gl.uniform1f(this.bp.u('th'),th);gl.drawArrays(gl.TRIANGLES,0,3);};
    pass(this.col,this.b1f,1.5/this.bw,0,.84);pass(this.b1,this.b2f,0,1.5/this.bh,0);pass(this.b2,this.b1f,3/this.bw,0,0);pass(this.b1,this.b2f,0,3/this.bh,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.W,this.H);const c=this.cp;gl.useProgram(c);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.b2);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.col);
    gl.uniform1i(c.u('t'),0);gl.uniform1i(c.u('b'),1);gl.uniform1f(c.u('uSepia'),env.sepia);gl.uniform1f(c.u('uFade'),env.fade);gl.uniform1f(c.u('uFlash'),env.flash);gl.drawArrays(gl.TRIANGLES,0,3);
    this.list=[];
  }
}
