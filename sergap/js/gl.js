// WebGL2 polos: shader dan pembungkus kecil. Tanpa pasca-olah: semuanya langsung ke layar supaya ringan.
// Tingkat 0 = HP lemah, 1 = sedang, 2 = tinggi. Presisi selalu highp, mediump membuat gambar pecah di sebagian HP.
const GL = (() => {
  const KEPALA = t => `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;
#define TK ${t}
`;
  // Ubahan cahaya ke layar: bagian terang dilembutkan supaya tidak gosong
  const AKHIR = `vec3 akhir(vec3 c){c=max(c,0.);vec3 a=c/(c+.62)*1.62;vec3 r=mix(c,a,smoothstep(.35,1.4,c));return sqrt(clamp(r,0.,1.));}`;
  const LANGIT = `uniform vec3 uL0,uL1,uL2,uSun,uSunW;uniform vec4 uKabut;uniform float uT,uMalam;
vec3 langit(vec3 d){float u=max(d.y,0.);vec3 c=mix(uL1*uL1,uL0*uL0,pow(u,.55));float m=max(dot(d,uSun),0.);c=mix(c,uL2*uL2,pow(m,5.)*.75*(1.-uMalam*.7));return c;}
vec3 berkabut(vec3 c,vec3 v,float j){float f=1.-exp(-j*uKabut.w);vec3 k=mix(uKabut.rgb*uKabut.rgb,uL2*uL2,pow(max(dot(v,uSun),0.),4.)*.6);return mix(c,k,f*f*.9+f*.1);}`;
  const BAYANG = `uniform sampler2DShadow uB0,uB1;uniform mat4 uMB;
float teduh(vec3 p){vec3 q=(uMB*vec4(p,1.)).xyz*.5+.5;if(q.z>.999)return 1.;q.z-=.0009;
#if TK==0
return texture(uB0,q);
#elif TK==1
return min(texture(uB0,q),texture(uB1,q));
#else
const float e=1./2048.;float a=texture(uB0,q+vec3(-.4,-1.1,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(1.1,-.4,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(.4,1.1,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(-1.1,.4,0.)*vec3(e,e,1.));return min(a*.25,texture(uB1,q));
#endif
}`;
  const DUNIA_V = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec2 aLm;layout(location=3) in vec4 aW;layout(location=4) in vec4 aN;
uniform mat4 uVP;uniform vec3 uCam;out vec3 vP;out vec2 vU,vLm;flat out vec3 vW,vN;flat out float vL,vNy;out vec3 vS;uniform vec3 uSun;
void main(){vP=aP;vU=aU;vLm=aLm;vW=aW.rgb*aW.rgb*4.;vL=floor(aW.a*255.+.5);vN=normalize(aN.xyz);vNy=aN.w;vS=aP+vN*(.035+.05*(1.-abs(dot(vN,uSun))));gl_Position=uVP*vec4(aP,1.);}`;
  const DUNIA_F = `${LANGIT}${BAYANG}${AKHIR}
in vec3 vP;in vec2 vU,vLm;flat in vec3 vW,vN;flat in float vL,vNy;in vec3 vS;uniform sampler2DArray uTex;uniform sampler2D uLm;uniform vec3 uCam,uDasar;uniform vec4 uKilat;uniform vec3 uKilatW;out vec4 o;
void main(){vec3 v=vP-uCam;float j=length(v);v/=j;if(vNy>.5){o=vec4(akhir(berkabut(vW,v,j)),1.);return;}
vec4 t=texture(uTex,vec3(vU,vL));vec3 a=vW*t.rgb*t.rgb;vec3 l=texture(uLm,vLm).rgb;l*=l*1.6;l+=uDasar*exp(-3.*(l.r+l.g+l.b));float d=max(dot(vN,uSun),0.);float s=0.;if(d>0.)s=teduh(vS)*d;vec3 c=a*(l+uSunW*s);
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl);c+=a*uKilatW*uKilat.w*max(dot(vN,kl)/sqrt(kd+.01),0.)/(1.+kd*.22);
#if TK>0
float g=t.a;float f=pow(1.-max(dot(-v,vN),0.),5.);vec3 r=reflect(v,vN);c+=g*(.03+.5*f)*langit(vec3(r.x,abs(r.y),r.z))*min(l.g*2.2+s,1.);float h=max(dot(normalize(uSun-v),vN),0.);c+=uSunW*s*g*(pow(h,60.)*.5);
#endif
o=vec4(akhir(berkabut(c,v,j)),1.);}`;
  const BAYANG_V = `layout(location=0) in vec3 aP;uniform mat4 uMB;void main(){gl_Position=uMB*vec4(aP,1.);}`, KOSONG_F = `out vec4 o;void main(){o=vec4(1.);}`;
  // ---------- balok berpenampang tumpul, dipakai tokoh, senjata, dan serpihan ----------
  const BADAN = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 i0;layout(location=3) in vec4 i1;layout(location=4) in vec4 i2;layout(location=5) in vec4 iW;layout(location=6) in vec4 iS;layout(location=7) in vec4 iC;
vec3 lokal,normalku;vec3 tempat(){vec3 cx=vec3(i0.x,i1.x,i2.x),cy=vec3(i0.y,i1.y,i2.y),cz=vec3(i0.z,i1.z,i2.z),s=vec3(length(cx),length(cy),length(cz));cx/=s.x;cy/=s.y;cz/=s.z;float b=min(iS.y,.42*min(s.x,min(s.y,s.z)));vec3 q=aP*.5*s-sign(aP)*b*(1.-abs(aN));if(iS.z>0.)q.xz*=mix(1.,iS.z,aP.y*.5+.5);else q.xy*=mix(1.,-iS.z,.5-aP.z*.5);lokal=q;normalku=normalize(cx*aN.x+cy*aN.y+cz*aN.z);return cx*q.x+cy*q.y+cz*q.z+vec3(i0.w,i1.w,i2.w);}`;
  const BALOK_V = `${BADAN}
uniform mat4 uVP;uniform vec3 uAmb[8];out vec3 vP,vN,vO,vA;flat out vec3 vON;flat out vec4 vW,vS;
void main(){vP=tempat();vN=normalku;vO=lokal+iC.xyz;vON=aN;vW=iW;vS=vec4(iS.x,iS.w,iC.w,0.);vA=uAmb[int(iC.w+.5)];gl_Position=uVP*vec4(vP,1.);}`;
  const BALOK_B = `${BADAN}
uniform mat4 uMB;void main(){gl_Position=uMB*vec4(tempat(),1.);}`;
  // Corak senjata. p = letak di badan senjata (meter), jadi coraknya menyambung antar bagian
  const CORAK = `float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
vec4 corak(int k,vec3 p,vec3 n,vec3 w,float T,out float mt){vec3 m=abs(n);vec2 u=m.x>.5?p.zy:m.y>.5?p.zx:p.xy;mt=.25;float gl=0.;vec3 c=w;bool b=w.r>.45;
if(k==1){vec2 q=vec2(u.x*.72+u.y*.69,u.y*.72-u.x*.69)*25.;float r=floor(q.x),s=.16*sin(q.y*4.6+r*2.1),f=fract(q.x)-.5-s,d=abs(f);vec3 kr=vec3(.95,.88,.72);c=mix(kr,vec3(.05,.115,.27),smoothstep(.17,.21,d));c=mix(vec3(.68,.30,.12),c,smoothstep(.10,.13,d));float t=length(vec2(d-.36,(fract(q.y*1.4+r*.5)-.5)*.75));if(t<.06)c=kr;mt=.22;if(!b){float g=step(.8,fract(u.x*60.));c=mix(vec3(.80,.57,.26),vec3(.40,.24,.09),g);mt=.85;}}
else if(k==2){float a=ns(u*vec2(15.,25.)+vec2(T*.55,ns(u*11.)*2.)),e=smoothstep(.06,.0,abs(a-.5)),s=.5+.5*sin(p.z*16.+T*3.2);c=mix(vec3(.02,.11,.13),vec3(.03,.27,.27),a);c=mix(c,vec3(.22,1.,.76),e);gl=e*(.5+1.2*s*s);mt=.55;if(!b){c=mix(vec3(.06,.46,.40),vec3(.45,1.,.84),s*s);gl=.2+.7*s*s;mt=.4;}}
else if(k==3){float a=floor(T*9.),z=floor(p.z*9.),e=abs(ns(u*vec2(20.,34.)+vec2(a*3.7,a*1.3))-.5);e=smoothstep(.045,.0,e)*step(.42,ha(vec2(z,a)));float g=ns(vec2(u.x*70.,u.y*8.));c=mix(vec3(.035,.07,.18),vec3(.07,.13,.30),g);c=mix(c,vec3(.62,.88,1.),e);gl=e*1.9;mt=.65;if(!b){c=mix(vec3(.93,.70,.28),vec3(1.,.90,.58),smoothstep(.4,1.,sin(p.z*30.-T*2.)));mt=1.;gl=e*.8;}}
else if(k==4){float h=ns(vec2(p.z*9.+T*1.1,(p.y+p.x)*17.-T*1.6))*.62+ns(vec2(p.z*22.+T*1.9,p.y*34.-T*2.9))*.38;vec2 q=u*vec2(30.,36.);float r=floor(q.x);q.y+=mod(r,2.)*.5;vec2 f=vec2(fract(q.x),fract(q.y)-.5);float d=length(vec2(f.x*.85,f.y)),x=smoothstep(.46,.60,d);
c=mix(vec3(.27,.012,.012),vec3(.80,.07,.02),smoothstep(.22,.46,h));c=mix(c,vec3(1.,.40,.04),smoothstep(.46,.62,h));c=mix(c,vec3(1.,.84,.34),smoothstep(.62,.80,h));c*=.55+.6*f.x;c=mix(c,vec3(1.,.62,.16),x*.7);gl=smoothstep(.40,.78,h)*1.5+x*.18;mt=.35;if(!b){c=mix(vec3(.92,.56,.15),vec3(1.,.86,.46),smoothstep(.35,.75,h));mt=.95;gl=.12+.55*smoothstep(.45,.8,h);}}
else if(k==5){float t=clamp(p.y/w.g+.5,0.,1.),a=abs(p.z),h=ns(vec2(p.z*40.,p.y*22.-T*2.6)),s=.5+.5*sin((p.y*1.2-a*1.6)*330.);c=mix(vec3(1.,.80,.30),vec3(1.,.36,.04),smoothstep(.05,.45,t));c=mix(c,vec3(.72,.05,.02),smoothstep(.45,.95,t));c*=.72+.28*s;c=mix(c,vec3(1.,.93,.62),smoothstep(.0022,.0008,a));gl=.35+1.1*smoothstep(.42,.8,h);mt=.1;}
return vec4(c,gl);}`;
  const BALOK_F = `${LANGIT}${BAYANG}${AKHIR}${CORAK}
in vec3 vP,vN,vO,vA;flat in vec3 vON;flat in vec4 vW,vS;uniform vec3 uCam;uniform float uTeduh;uniform vec4 uKilat;uniform vec3 uKilatW;out vec4 o;
void main(){vec3 n=normalize(vN),v=vP-uCam;float j=length(v);v/=j;float mt=vS.y,gl=vW.a;vec3 a=vW.rgb;int k=int(vS.x+.5);if(k==9){if(fract(52.9829*fract(dot(floor(gl_FragCoord.xy*.5),vec2(.06711,.00584))))>.16+.5*pow(1.-max(dot(-v,n),0.),2.))discard;}else if(k>0){float q;vec4 c=corak(k,vO,vON,a,uT,q);a=c.rgb*mix(.55,1.,step(.05,dot(vW.rgb,vec3(.33))));gl+=c.a;mt=max(mt,q);}
a=a*a;float d=max(dot(n,uSun),0.),s=uTeduh>=0.?uTeduh:d>0.?teduh(vP+n*.03):0.;vec3 l=vA*(.72+.34*n.y)+uSunW*d*s;vec3 c=a*l*(1.-mt*.55);
vec3 r=reflect(v,n);float f=pow(1.-max(dot(-v,n),0.),4.);
#if TK>0
vec3 e=langit(vec3(r.x,abs(r.y),r.z));e*=r.y<0.?.35:1.;c+=mix(vec3(.04),a,mt)*e*(mt*.9+f*.45)*min(vA.g*2.4+.15,1.4);
#endif
float h=max(dot(normalize(uSun-v),n),0.);c+=uSunW*s*mix(vec3(.05),a,mt)*pow(h,24.+60.*mt)*(.5+mt*2.2);c+=f*vA*.18;
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl);c+=a*uKilatW*uKilat.w*max(dot(n,kl)/sqrt(kd+.01),0.)/(1.+kd*.22);
c=mix(c,a*2.2+vec3(.02),clamp(gl,0.,1.))+a*max(gl-1.,0.)*1.5;o=vec4(akhir(uTeduh>=0.?c:berkabut(c,v,j)),1.);}`;
  // ---------- jala senjata skin Phoenix (js/kulit.js). uCermin = sisi kiri dibuat dari sisi kanan. aP.w = bagian: 2 sayap ----------
  const KULIT_V = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;uniform mat4 uVP,uM;uniform float uCermin,uLentur,uBesar;uniform vec3 uAmb[8];uniform int uKe;out vec3 vP,vN,vL,vA,vTz,vTy;out vec2 vU;out vec4 vO;
void main(){vO=vec4(abs(aN.x),aN.y,aN.z,aP.w>1.5?0.:1.);vec3 p=aP.xyz/32000.*uBesar;p.x*=uCermin;vec3 n=aN.xyz;n.x*=uCermin;if(aP.w>1.5){float r=length(p.yz);p.x+=uCermin*uLentur*r*r*2.2;}vP=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*n;vTz=uM[2].xyz;vTy=uM[1].xyz;vL=vec3(p.x*uCermin,p.y,p.z);vU=vec2(aU.x/31.,aU.y/63.);vA=uAmb[uKe];gl_Position=uVP*vec4(vP,1.);}`;
  const KULIT_B = `layout(location=0) in vec4 aP;uniform mat4 uMB,uM;uniform float uCermin,uLentur,uBesar;void main(){vec3 p=aP.xyz/32000.*uBesar;p.x*=uCermin;if(aP.w>1.5){float r=length(p.yz);p.x+=uCermin*uLentur*r*r*2.2;}gl_Position=uMB*uM*vec4(p,1.);}`;
  const KULIT_F = `${LANGIT}${BAYANG}${AKHIR}
in vec3 vP,vN,vL,vA,vTz,vTy;in vec2 vU;in vec4 vO;uniform sampler2D uA,uR;uniform vec3 uCam;uniform float uTeduh,uPanas,uAda;uniform vec4 uKilat;uniform vec3 uKilatW;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
// Punggung dan ujungnya tegak lurus gambar: gambarnya dilipat masuk, supaya tidak tertarik panjang
void main(){float lp=vO.w*(1.-smoothstep(.35,.8,vO.x/(length(vO.xyz)+.001)));vec2 u0=vU+normalize(vec2(-vO.z,vO.y)+1e-4)*lp*max(.030-abs(vL.x),0.)/.00064;vec2 gx=dFdx(u0),gy=dFdy(u0);vec3 a=textureGrad(uA,u0/vec2(2048.,1024.),gx/vec2(2048.,1024.),gy/vec2(2048.,1024.)).rgb,q=textureGrad(uR,u0/vec2(2048.,624.),gx/vec2(2048.,624.),gy/vec2(2048.,624.)).rgb;float bakar=9.;if(uAda<.995){float h=ns(vU*.045+vec2(0.,uT))*.6+ns(vU*.13+vec2(uT*.8,uT*1.7))*.4;bakar=uAda*1.2-.05-h;if(bakar<0.)discard;}
vec3 v=vP-uCam;float j=length(v);v/=j;vec3 n0=normalize(vN);if(dot(n0,v)>.25)n0=-n0;vec2 g=(q.xy-.502)*2.;vec3 n=normalize(n0+vTz*g.x*.8-vTy*g.y*.8);
float em=max(q.z-.5,0.)*2.,mt=q.z<.5?q.z*2.:.3,gelap=1.-smoothstep(.16,.42,max(a.r,a.g));a=a*a;
float d=max(dot(n,uSun),0.),s=uTeduh>=0.?uTeduh:d>0.?teduh(vP+n0*.03):0.;vec3 l=vA*(.95+.35*n.y)+uSunW*d*s*.9+.05;vec3 c=a*l*(1.12-mt*.3);float f=pow(1.-max(dot(-v,n),0.),4.)*(.22+.78*vO.w);vec3 r=reflect(v,n);
#if TK>0
vec3 e=langit(vec3(r.x,abs(r.y),r.z))*(r.y<0.?.4:1.);c+=mix(vec3(.05),a*1.5+.03,mt)*e*(mt*.42+f*.5)*min(vA.g*2.4+.2,1.4);
#endif
float h=max(dot(normalize(uSun-v),n),0.);c+=uSunW*s*mix(vec3(.06),a*1.6+.04,mt)*(pow(h,18.)*.35+pow(h,90.)*1.6);
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl);c+=(a+.03)*uKilatW*uKilat.w*max(dot(n,kl)/sqrt(kd+.01),0.)/(1.+kd*.22);
float al=ns(vec2(vU.x*.030-uT*1.1,vU.y*.055+uT*.35))*.65+ns(vec2(vU.x*.085-uT*2.1,vU.y*.12))*.35,ny=.75+.25*sin(uT*2.4+vL.z*7.);
float gl=pow(.5+.5*sin(vL.z*9.+uT*3.6),6.);c=mix(c,a*(1.25+.5*al),em*.85)+a*em*vec3(1.35,.74,.32)*(.45+smoothstep(.35,.8,al)*1.9+gl*1.1+uPanas*1.6)*ny;
// Urat bara: selalu menyala, dengan gelombang terang yang merambat dari popor ke moncong
#if TK>1
float u=abs(ns(vU*.055)*.6+ns(vU*.12+7.)*.4-.5);
#else
float u=abs(ns(vU*.062)-.5)*.62;
#endif
float rt=smoothstep(.036,.0,u)*gelap*(.42+al*.5+gl*1.3+uPanas*1.2);c+=vec3(1.7,.42,.055)*rt+vec3(.55,.10,.012)*smoothstep(.12,.0,u)*gelap*(.25+gl*.7+uPanas*.5);
float lb=vO.w*smoothstep(-.8,-.95,vO.z/(length(vO.xyz)+.001))*step(vL.z,-.5);c=mix(c,vec3(.02,.008,.004)+vec3(1.6,.42,.06)*uPanas,lb*.85);c+=vec3(1.2,.30,.04)*uPanas*(smoothstep(-.12,-.58,vL.z)*.38*(.4+a.r)+f*.55);c+=vec3(1.,.34,.07)*f*(.30+.12*sin(uT*5.+vL.z*8.));
if(bakar<8.)c=mix(vec3(2.6,1.15,.25),c,smoothstep(.0,.16,bakar));o=vec4(akhir(uTeduh>=0.?c:berkabut(c,v,j)),1.);}`;
  const LANGIT_V = `out vec2 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vD=p;gl_Position=vec4(p,.99999,1.);}`;
  const LANGIT_F = `${LANGIT}${AKHIR}
in vec2 vD;uniform mat3 uArah;uniform vec2 uTan;uniform float uAwan;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(uArah*vec3(vD*uTan,-1.));vec3 c=langit(d);float m=dot(d,uSun);
if(uMalam<.5){c+=vec3(1.,.95,.82)*(smoothstep(.9925,.9965,m)*.75+pow(max(m,0.),220.)*.5);}else{float b=smoothstep(.9982,.9989,m);c=mix(c,vec3(.86,.9,1.)*(.75+.25*ns(d.xy*60.)),b);c+=vec3(.35,.45,.7)*pow(max(m,0.),160.)*.35;vec3 q=floor(d*170.);float h=ha(q.xy+q.z*7.3);if(h>.9984&&d.y>.05)c+=vec3(.7,.8,1.)*(.35+.65*sin(uT*1.5+h*900.))*.6;}
#if TK>0
if(d.y>.02){vec2 u=d.xz/(d.y+.12)*1.15+uT*.006;float n=ns(u)*.55+ns(u*2.3+3.)*.28+ns(u*5.1)*.17;float w=smoothstep(.54,.80,n)*uAwan*smoothstep(.02,.22,d.y);c=mix(c,uMalam>.5?vec3(.05,.065,.11):vec3(.98,.95,.90)*(.9+.2*max(m,0.)),w);}
#endif
c=mix(uKabut.rgb*uKabut.rgb,c,smoothstep(-.02,.13,d.y));o=vec4(akhir(c),1.);}`;
  // ---------- percikan, asap, jejak peluru, bekas tembakan: semuanya kotak menghadap kamera dalam satu gambar ----------
  // i0 = letak + jenis, i1 = sumbu + ukuran, i2 = warna, i3 = ukuran kedua, putaran, tambah(1)/tutup(0), acak
  const SERPIH_V = `layout(location=0) in vec2 aP;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;uniform mat4 uVP;uniform vec3 uCam,uKn,uAt;out vec2 vU;flat out vec4 vW,vI,vR;out float vJ;
void main(){int k=int(i0.w+.5);vec3 p=i0.xyz;vec2 q=aP;vR=vec4(0.);if(k==1||k==7||k==10||k==12){vec3 a=i1.xyz;float l=length(a);a/=max(l,1e-4);vec3 s=cross(a,normalize(p-uCam));s/=max(length(s),1e-3);p+=a*(q.y*.5+.5)*l+s*q.x*i1.w*.5;if(k==12)vR=vec4(254.,640.,300.,190.);}
else if(k==11){float w=floor(i1.z/1024.);vR=vec4(i1.xy,w,i1.z-w*1024.);float c=cos(i3.y),s=sin(i3.y);vec2 e=vec2(q.x*vR.z/vR.w*sign(i3.w),q.y);p+=(uKn*(e.x*c-e.y*s)+uAt*(e.x*s+e.y*c))*i1.w*.5;}
else if(k==4||k==5){vec3 n=i1.xyz,t=normalize(abs(n.y)>.9?vec3(1,0,0):cross(vec3(0,1,0),n)),b=cross(n,t);float c=cos(i3.y),s=sin(i3.y);p+=(t*(q.x*c-q.y*s)+b*(q.x*s+q.y*c))*i1.w*.5+n*.012;}
else{float c=cos(i3.y),s=sin(i3.y);p+=(uKn*(q.x*c-q.y*s)+uAt*(q.x*s+q.y*c))*i1.w*.5;}
vU=q;vW=i2;vI=vec4(i0.w,i3.x,i3.z,i3.w);vJ=length(p-uCam);gl_Position=uVP*vec4(p,1.);}`;
  const SERPIH_F = `in vec2 vU;flat in vec4 vW,vI,vR;in float vJ;uniform sampler2D uG;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
void main(){int k=int(vI.x+.5);float r=length(vU),a=0.;vec3 c=vW.rgb;float ld=length(fwidth(vU));
// 11 = potongan gambar menghadap kamera, 12 = semburan api searah sumbunya. vI.y = seberapa habis terbakar
if(k>10){vec2 q=k==12?vec2(vU.y,vU.x):vec2(vU.x,-vU.y);vec4 t=textureLod(uG,(vR.xy+(q*.496+.5)*vR.zw)/vec2(2048.,1024.),clamp(log2(ld*vR.w*.36+.001),0.,4.));float m=max(t.r,max(t.g,t.b));a=t.a*vW.a;if(vI.y>.0)a*=smoothstep(vI.y,min(vI.y+.35,1.1),m+.08);if(a<.004)discard;o=vec4(t.rgb/max(t.a,.004)*c*a,a*vI.z);return;}
if(k==0){a=smoothstep(1.,.0,r);a*=a;}
else if(k==1){float x=1.-abs(vU.x);a=x*x*smoothstep(-1.,.8,vU.y)*smoothstep(1.,.9,vU.y);c=mix(c,vec3(1.),x*x*x*.8);}
else if(k==2){float n=ns(vU*1.8+vI.w*31.)*.6+ns(vU*4.1+vI.w*17.)*.4;a=smoothstep(1.,.15,r+(.5-n)*.75);c*=.75+.45*n-.12*vU.y;}
else if(k==3){float g=atan(vU.y,vU.x),s=.5+.5*cos(g*5.+vI.w*6.);float e=mix(.32,1.,s*s*s);a=smoothstep(e,e*.1,r);c=mix(c,vec3(1.,.97,.88),smoothstep(.5,.0,r));a=min(a*1.6,1.);}
else if(k==4){float n=ns(vU*3.+vI.w*19.);float t=smoothstep(.5,.24,r+(n-.5)*.2);a=smoothstep(.95,.3,r+(n-.5)*.5)*mix(.42,1.,t);c=mix(c*.5,c*.08,t);}
else if(k==5){a=smoothstep(1.,.1,r);}
else if(k==6){a=smoothstep(1.,.55,r);}
else if(k==8){float y=vU.y*.5+.5,x=abs(vU.x+(ns(vec2(vU.x*1.3+vI.w*9.,y*2.2-vI.y))-.5)*1.25*y),d=.60*pow(max(1.-y,0.),.6)*smoothstep(-.02,.26,y),f=1.-x/max(d,.02);a=smoothstep(.0,.4,f);c=mix(c*vec3(.85,.30,.2),c,smoothstep(.1,.55,f));c=mix(c,vec3(1.,.88,.5),smoothstep(.45,1.,f)*(1.-y*.8));a*=vW.a;if(a<.004)discard;o=vec4(c*a,a*.5);return;}
else if(k==9){float y=vU.y*.5+.5,x=vU.x+.22*(y-.5)*(y-.5)*4.-.1,d=.30*pow(max(sin(3.14159*pow(y,.75)),0.),.7),g=smoothstep(.86,1.,sin((y*1.1-abs(x)*1.3)*46.));a=smoothstep(d,d*.72,abs(x)+g*.05);a=max(a,smoothstep(.035,.02,abs(x))*step(y,.96));c=mix(vec3(1.,.82,.34),c,smoothstep(.05,.5,y));c=mix(c,vec3(.70,.05,.02),smoothstep(.55,1.,y));c=mix(c,vec3(1.,.95,.7),smoothstep(.05,.015,abs(x)));a*=vW.a;if(a<.004)discard;o=vec4(c*a,a*.85);return;}
else if(k==10){float x=1.-abs(vU.x),q=pow(x,6.);a=q+x*x*.30;c=mix(c,vec3(1.),q);}
else if(k==7){float x=abs(vU.x);a=smoothstep(1.,.85,x);c*=.55+.6*(1.-x*x)+.35*step(.5,fract((vU.y*.5+.5)*vI.y));}
a*=vW.a;if(a<.004)discard;c=vI.z>.5?c*a:sqrt(max(c,0.))*a;o=vec4(c,vI.z>.5?0.:a);}`;
  // Burung phoenix (potongan atlas: sayap jauh, badan, sayap dekat) yang mengepak dan bisa terbakar habis. uAda = 0 hangus, 1 utuh
  const BURUNG_V = `layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uR,uS;uniform vec3 uBahu,uP,uKn,uAt,uBl;uniform float uKepak,uBesar;out vec2 vU,vQ;
void main(){vU=(uS.xy+aP*uS.zw)/vec2(2048.,1024.);vec2 p=uR.xy+aP*uR.zw;float z=0.;if(uBahu.z!=0.){vec2 d=p-uBahu.xy;float j=abs(d.x)/520.,o=(sin(uKepak-j*1.1)*.44-.06)*(.35+.8*j)*uBahu.z,c=cos(o),s=sin(o);z=sin(uKepak-j*1.1-1.4)*abs(d.x)*.42;d=vec2(d.x*c-d.y*s,d.x*s+d.y*c);d.x*=1.-.16*j*max(0.,cos(uKepak-j));p=uBahu.xy+d;}else p.y+=sin(uKepak-.9)*16.;
vQ=p/1254.;gl_Position=uVP*vec4(uP+(uKn*(p.x-627.)-uAt*(p.y-470.)+uBl*z)/1254.*uBesar,1.);}`;
  const BURUNG_F = `in vec2 vU,vQ;uniform sampler2D uG;uniform float uAda,uT,uRedup;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 k=texture(uG,vU);if(k.a<.01)discard;float n=ns(vQ*11.+vec2(0.,uT*1.3))*.6+ns(vQ*27.+vec2(uT*.7,uT*2.4))*.4,z=uAda*1.25-n,a=smoothstep(.0,.06,z);float mr=smoothstep(.75,1.,k.r/max(k.a,.01));vec3 c=k.rgb*(1.12+mr*(.25+.9*smoothstep(.4,.75,n)))*uRedup;c+=vec3(1.,.36,.06)*k.a*.16*smoothstep(.5,.8,n);c=mix(vec3(1.,.80,.34)*k.a*1.2,c,smoothstep(.02,.22,z));o=vec4(c,k.a)*a;}`;
  const PITA_V = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec4 aW;uniform mat4 uVP;out vec2 vU;out vec4 vW;void main(){vU=aU;vW=aW;gl_Position=uVP*vec4(aP,1.);}`;
  const PITA_F = `in vec2 vU;in vec4 vW;out vec4 o;void main(){float t=vU.y,e=smoothstep(0.,.12,t)*pow(1.-t,1.6),k=smoothstep(.0,.1,t)*smoothstep(.26,.1,t);float a=vW.a*vU.x;vec3 c=(vW.rgb*e*.62+vec3(1.)*k*.8)*a;o=vec4(c,(e*.3+k*.6)*a);}`;

  function program(gl, v, f, t, atas = '') { const S = (j, s) => { const x = gl.createShader(j); gl.shaderSource(x, KEPALA(t) + atas + s); gl.compileShader(x); return x; }, p = gl.createProgram(), a = S(gl.VERTEX_SHADER, v), b = S(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; }
  function siap(gl, P) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error('shader: ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + gl.getProgramInfoLog(P.p)); P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''); P.u[k] = gl.getUniformLocation(P.p, a.name); } return P; }
  // ---------- matriks ----------
  const kali = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const pandang = (fy, as, n, f) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  // k = kanan, a = atas, b = belakang (sumbu kamera di dunia)
  const lihat = (k, a, b, p) => new Float32Array([k[0], a[0], b[0], 0, k[1], a[1], b[1], 0, k[2], a[2], b[2], 0, -(k[0] * p[0] + k[1] * p[1] + k[2] * p[2]), -(a[0] * p[0] + a[1] * p[1] + a[2] * p[2]), -(b[0] * p[0] + b[1] * p[1] + b[2] * p[2]), 1]);
  return { DUNIA_V, DUNIA_F, BAYANG_V, KOSONG_F, BALOK_V, BALOK_B, BALOK_F, LANGIT_V, LANGIT_F, SERPIH_V, SERPIH_F, PITA_V, PITA_F, BURUNG_V, BURUNG_F, KULIT_V, KULIT_B, KULIT_F, program, siap, kali, pandang, lihat };
})();
