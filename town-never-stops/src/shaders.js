// Cel shading, soft shadows, lamp light and bloom.
export const VERT = `
in vec4 aCol; uniform mat4 uVP,uL; out vec3 vN,vW; out vec2 vU; out vec4 vC,vL;
void main(){vec4 w=modelMatrix*vec4(position,1);vW=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vC=aCol;vL=uL*w;gl_Position=uVP*w;}`;
export const FRAG = `precision highp float;
in vec3 vN,vW;in vec2 vU;in vec4 vC,vL;out vec4 o;
uniform vec3 uTint,uSun,uSunC,uSky,uGnd,uFog,uEye;uniform float uEmit,uPower,uUseTex,uFogD,uAlpha;
uniform sampler2D uTex,uSh;uniform vec3 uLP[8];uniform int uNL;
void main(){
 vec3 base=vC.rgb*uTint;float a=uAlpha;
 if(uUseTex>.5){vec4 t=texture(uTex,vU);if(t.a<.02)discard;base=t.rgb*uTint;a*=t.a;}
 vec3 N=normalize(vN);float nd=dot(N,uSun);
 vec3 s=vL.xyz/vL.w*.5+.5;float sh=1.;
 if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){sh=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=step(s.z-.0025,texture(uSh,s.xy+vec2(i,j)*1.6/2048.).r);sh/=9.;}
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
export const QUAD = `out vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0,1);}`;
export const BLUR = `precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 d;uniform float th;
void main(){vec3 s=vec3(0);float w[5]=float[](.227,.195,.122,.054,.016);
 for(int i=-4;i<=4;i++){vec3 c=texture(t,u+d*float(i)).rgb;if(th>0.)c=max(c-th,0.)*2.;s+=c*w[abs(i)];}o=vec4(s,1);}`;
export const COMP = `precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,b;uniform float uSepia,uFade,uFlash;
void main(){vec3 c=texture(t,u).rgb+texture(b,u).rgb*.75;
 c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.18,.98,.72),uSepia);
 c=(c-.5)*1.06+.5;vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=uFlash*vec3(1,.85,.55);o=vec4(c*uFade,1);}`;

