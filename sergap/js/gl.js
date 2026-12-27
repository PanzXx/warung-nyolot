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
vec4 corak(int k,vec3 p,vec3 n,vec3 w,float T,out float mt){vec3 m=abs(n);vec2 u=m.x>.5?p.zy:m.y>.5?p.zx:p.xy;mt=.25;float gl=0.;vec3 c=w;
if(k==1){float a=ns(u*28.),b=ns(u*17.+9.);c=a>.55?vec3(.20,.26,.13):b>.5?vec3(.42,.40,.22):vec3(.60,.55,.36);if(a>.45&&a<.5)c=vec3(.09,.10,.07);mt=.05;}
else if(k==2){float r=ns(vec2(u.x*9.,u.y*60.))*2.+u.y*70.;c=mix(vec3(.30,.13,.05),vec3(.62,.33,.14),smoothstep(.1,.9,.5+.5*sin(r*3.)));mt=.1;}
else if(k==3){float a=ns(u*13.)+.35*ns(u*27.+4.);float q=a*5.;float s=floor(q);float e=fract(q);c=mix(vec3(.03,.07,.26),vec3(.30,.62,.90),clamp(s/5.,0.,1.));if(e<.13)c=vec3(.95,.96,.92);if(s>4.5)c=vec3(.93,.23,.16);mt=.2;}
else if(k==4){vec2 q=fract(u*21.)-.5;vec2 r=vec2(q.x+q.y,q.x-q.y)*.7071;vec2 e=abs(r);float d=min(length((e-vec2(.0,.34))/vec2(.15,.27)),length((e-vec2(.34,.0))/vec2(.27,.15)));c=mix(vec3(.24,.10,.035),vec3(.90,.72,.42),1.-smoothstep(.85,1.,d));if(d<.35)c=vec3(.36,.16,.06);if(length(q)<.07)c=vec3(.90,.72,.42);mt=.12;}
else if(k==5){vec2 q=u*17.+vec2(T*.05,0.),i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);float d=length(g+vec2(ha(i+g),ha(i+g+7.))-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}float e=1.-smoothstep(.02,.20,b-a);c=mix(vec3(.055,.045,.05),vec3(1.,.33,.05),e);gl=e*(1.1+.7*sin(T*2.4+u.x*22.));mt=.15;}
else if(k==6){vec2 q=u*24.,i=floor(q);float h=ha(i);vec2 f=fract(q)-vec2(.3+.4*ha(i+3.),.3+.4*ha(i+5.));float d=length(f);float e=h>.62?smoothstep(.17,.02,d)*(.5+.5*sin(T*(1.+h*2.)+h*40.)):0.;c=mix(vec3(.03,.075,.07),vec3(.75,1.,.32),e);gl=e*1.7;mt=.35;}
else if(k==7){float a=u.y*34.+sin(u.x*42.+T*.6)*.55+sin(u.x*17.)*.6;float s=fract(a),q=floor(a);c=mix(vec3(.02,.17,.26),vec3(.08,.55,.58),fract(q*.37));if(s<.16)c=vec3(.93,.97,.95);mt=.35;}
else if(k==8){vec2 q=vec2(u.x*24.,u.y*30.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q)-vec2(.5,0.);float d=length(f*vec2(1.,.8));c=mix(vec3(.78,.62,.16),vec3(.03,.27,.17),smoothstep(.62,.18,d));c*=.55+.75*smoothstep(.0,.8,f.y);if(d>.60)c*=.35;mt=.6;}
else if(k==9){float a=u.y*15.+.55+u.x*1.4;float s=fract(a*.5)*5.;c=s<1.?vec3(.93,.42,.10):s<2.?vec3(.97,.72,.18):s<3.?vec3(.95,.90,.76):s<4.?vec3(.10,.46,.48):vec3(.33,.11,.09);mt=.15;}
else if(k==10){c=mix(vec3(.30,.80,.93),vec3(.98,.55,.74),smoothstep(-.35,.25,u.x+.12*sin(u.y*30.)));float h=ha(floor(u*150.));if(h>.955){c=vec3(1.);gl=.8*step(.4,fract(h*50.+T*.7));}mt=.5;}
else if(k==11){float e=abs(sin(u.x*60.+ns(u*24.)*7.))*abs(sin(u.y*75.+ns(u*20.+3.)*5.));c=mix(vec3(.90,.62,.17),vec3(.60,.35,.07),smoothstep(.55,.95,e));mt=1.;}
return vec4(c,gl);}`;
  const BALOK_F = `${LANGIT}${BAYANG}${AKHIR}${CORAK}
in vec3 vP,vN,vO,vA;flat in vec3 vON;flat in vec4 vW,vS;uniform vec3 uCam;uniform float uTeduh;uniform vec4 uKilat;uniform vec3 uKilatW;out vec4 o;
void main(){vec3 n=normalize(vN),v=vP-uCam;float j=length(v);v/=j;float mt=vS.y,gl=vW.a;vec3 a=vW.rgb;int k=int(vS.x+.5);if(k>0){float q;vec4 c=corak(k,vO,vON,a,uT,q);a=c.rgb*mix(.55,1.,step(.05,dot(vW.rgb,vec3(.33))));gl+=c.a;mt=max(mt,q);}
a=a*a;float d=max(dot(n,uSun),0.),s=uTeduh>=0.?uTeduh:d>0.?teduh(vP+n*.03):0.;vec3 l=vA*(.72+.34*n.y)+uSunW*d*s;vec3 c=a*l*(1.-mt*.55);
vec3 r=reflect(v,n);float f=pow(1.-max(dot(-v,n),0.),4.);
#if TK>0
vec3 e=langit(vec3(r.x,abs(r.y),r.z));e*=r.y<0.?.35:1.;c+=mix(vec3(.04),a,mt)*e*(mt*.9+f*.45)*min(vA.g*2.4+.15,1.4);
#endif
float h=max(dot(normalize(uSun-v),n),0.);c+=uSunW*s*mix(vec3(.05),a,mt)*pow(h,24.+60.*mt)*(.5+mt*2.2);c+=f*vA*.18;
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl);c+=a*uKilatW*uKilat.w*max(dot(n,kl)/sqrt(kd+.01),0.)/(1.+kd*.22);
c=mix(c,a*2.2+vec3(.02),clamp(gl,0.,1.))+a*max(gl-1.,0.)*1.5;o=vec4(akhir(uTeduh>=0.?c:berkabut(c,v,j)),1.);}`;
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
  const SERPIH_V = `layout(location=0) in vec2 aP;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;uniform mat4 uVP;uniform vec3 uCam,uKn,uAt;out vec2 vU;flat out vec4 vW,vI;out float vJ;
void main(){int k=int(i0.w+.5);vec3 p=i0.xyz;vec2 q=aP;if(k==1||k==7){vec3 a=i1.xyz;float l=length(a);a/=max(l,1e-4);vec3 s=cross(a,normalize(p-uCam));s/=max(length(s),1e-3);p+=a*(q.y*.5+.5)*l+s*q.x*i1.w*.5;}
else if(k==4||k==5){vec3 n=i1.xyz,t=normalize(abs(n.y)>.9?vec3(1,0,0):cross(vec3(0,1,0),n)),b=cross(n,t);float c=cos(i3.y),s=sin(i3.y);p+=(t*(q.x*c-q.y*s)+b*(q.x*s+q.y*c))*i1.w*.5+n*.012;}
else{float c=cos(i3.y),s=sin(i3.y);p+=(uKn*(q.x*c-q.y*s)+uAt*(q.x*s+q.y*c))*i1.w*.5;}
vU=q;vW=i2;vI=vec4(i0.w,i3.x,i3.z,i3.w);vJ=length(p-uCam);gl_Position=uVP*vec4(p,1.);}`;
  const SERPIH_F = `in vec2 vU;flat in vec4 vW,vI;in float vJ;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
void main(){int k=int(vI.x+.5);float r=length(vU),a=0.;vec3 c=vW.rgb;
if(k==0){a=smoothstep(1.,.0,r);a*=a;}
else if(k==1){float x=1.-abs(vU.x);a=x*x*smoothstep(-1.,.8,vU.y)*smoothstep(1.,.9,vU.y);c=mix(c,vec3(1.),x*x*x*.8);}
else if(k==2){float n=ns(vU*1.8+vI.w*31.)*.6+ns(vU*4.1+vI.w*17.)*.4;a=smoothstep(1.,.15,r+(.5-n)*.75);c*=.75+.45*n-.12*vU.y;}
else if(k==3){float g=atan(vU.y,vU.x),s=.5+.5*cos(g*5.+vI.w*6.);float e=mix(.32,1.,s*s*s);a=smoothstep(e,e*.1,r);c=mix(c,vec3(1.,.97,.88),smoothstep(.5,.0,r));a=min(a*1.6,1.);}
else if(k==4){float n=ns(vU*3.+vI.w*19.);float t=smoothstep(.5,.24,r+(n-.5)*.2);a=smoothstep(.95,.3,r+(n-.5)*.5)*mix(.42,1.,t);c=mix(c*.5,c*.08,t);}
else if(k==5){a=smoothstep(1.,.1,r);}
else if(k==6){a=smoothstep(1.,.55,r);}
else if(k==7){float x=abs(vU.x);a=smoothstep(1.,.85,x);c*=.55+.6*(1.-x*x)+.35*step(.5,fract((vU.y*.5+.5)*vI.y));}
a*=vW.a;if(a<.004)discard;c=vI.z>.5?c*a:sqrt(max(c,0.))*a;o=vec4(c,vI.z>.5?0.:a);}`;
  const PITA_V = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec4 aW;uniform mat4 uVP;out vec2 vU;out vec4 vW;void main(){vU=aU;vW=aW;gl_Position=uVP*vec4(aP,1.);}`;
  const PITA_F = `in vec2 vU;in vec4 vW;out vec4 o;void main(){float t=vU.y,e=smoothstep(0.,.12,t)*pow(1.-t,1.6),k=smoothstep(.0,.1,t)*smoothstep(.26,.1,t);float a=vW.a*vU.x;vec3 c=(vW.rgb*e*.62+vec3(1.)*k*.8)*a;o=vec4(c,(e*.3+k*.6)*a);}`;

  function program(gl, v, f, t, atas = '') { const S = (j, s) => { const x = gl.createShader(j); gl.shaderSource(x, KEPALA(t) + atas + s); gl.compileShader(x); return x; }, p = gl.createProgram(), a = S(gl.VERTEX_SHADER, v), b = S(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; }
  function siap(gl, P) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error('shader: ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + gl.getProgramInfoLog(P.p)); P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''); P.u[k] = gl.getUniformLocation(P.p, a.name); } return P; }
  // ---------- matriks ----------
  const kali = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const pandang = (fy, as, n, f) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  // k = kanan, a = atas, b = belakang (sumbu kamera di dunia)
  const lihat = (k, a, b, p) => new Float32Array([k[0], a[0], b[0], 0, k[1], a[1], b[1], 0, k[2], a[2], b[2], 0, -(k[0] * p[0] + k[1] * p[1] + k[2] * p[2]), -(a[0] * p[0] + a[1] * p[1] + a[2] * p[2]), -(b[0] * p[0] + b[1] * p[1] + b[2] * p[2]), 1]);
  return { DUNIA_V, DUNIA_F, BAYANG_V, KOSONG_F, BALOK_V, BALOK_B, BALOK_F, LANGIT_V, LANGIT_F, SERPIH_V, SERPIH_F, PITA_V, PITA_F, program, siap, kali, pandang, lihat };
})();
