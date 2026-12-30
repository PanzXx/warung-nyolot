// WebGL2 polos: semua shader dan pembungkus kecil. Tanpa pasca-olah, langsung ke layar, supaya ringan di HP.
// TX = rincian corak 0..2, BY = bayangan 0 (hanya hasil panggang) 1 (peta tetap) 2 (lembut + bayangan tokoh). Presisi selalu highp: mediump membuat gambar pecah di sebagian HP.
const GL = (() => {
  const KEPALA = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`;
  const AKHIR = `vec3 akhir(vec3 c){c=max(c,0.);vec3 a=c/(c+.70)*1.70;c=mix(c,a,smoothstep(.4,1.5,c));return sqrt(clamp(c,0.,1.));}`;
  const LANGIT = `uniform vec3 uL0,uL1,uL2,uSun,uSunW;uniform vec4 uKabut;uniform float uT,uMalam;
vec3 langit(vec3 d){float u=max(d.y,0.);vec3 c=mix(uL1*uL1,uL0*uL0,pow(u,.52));float m=max(dot(d,uSun),0.);return mix(c,uL2*uL2,pow(m,4.)*.6);}
vec3 berkabut(vec3 c,vec3 v,float j){float f=1.-exp(-max(j-9.,0.)*uKabut.w);vec3 k=mix(uKabut.rgb*uKabut.rgb,uL2*uL2,pow(max(dot(v,uSun),0.),4.)*.5);return mix(c,k,f*.92);}`;
  const TEDUH = `uniform sampler2DShadow uB0,uB1;uniform mat4 uMB,uMC;
float teduh(vec3 p,float b){
#if BY==0
return b;
#else
vec3 q=(uMB*vec4(p,1.)).xyz*.5+.5;q.z-=.0006;float a;
#if BY==1
a=texture(uB0,q);
#else
const float e=1./2048.;a=(texture(uB0,q+vec3(-.4,-1.1,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(1.1,-.4,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(.4,1.1,0.)*vec3(e,e,1.))+texture(uB0,q+vec3(-1.1,.4,0.)*vec3(e,e,1.)))*.25;
vec3 r=(uMC*vec4(p,1.)).xyz*.5+.5;if(all(greaterThan(r.xy,vec2(.01)))&&all(lessThan(r.xy,vec2(.99)))&&r.z<1.){r.z-=.002;const float h=1./1024.;a*=(texture(uB1,r+vec3(-.6,-.6,0.)*vec3(h,h,1.))+texture(uB1,r+vec3(.6,-.6,0.)*vec3(h,h,1.))+texture(uB1,r+vec3(-.6,.6,0.)*vec3(h,h,1.))+texture(uB1,r+vec3(.6,.6,0.)*vec3(h,h,1.)))*.25;}
#endif
if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)a=b;return a;
#endif
}`;
  const DUNIA_V = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec2 aS;layout(location=3) in vec3 aN;layout(location=4) in uint aB;layout(location=5) in vec4 aW;layout(location=6) in vec4 aL;
uniform mat4 uVP;uniform vec3 uCam;uniform float uT;out vec3 vP,vN;out vec2 vU;out vec4 vL;flat out vec2 vS;flat out vec3 vW;flat out int vB;flat out int vD;
void main(){vec3 p=aP;if(aB==13u&&p.y>1.5){float g=sin(uT*1.3+p.x*.4+p.z*.3)*.5+sin(uT*2.1+p.z*.7)*.3;p.xz+=g*.09;p.y+=g*.04;}vP=p;vN=aN;vU=aU;vS=aS*.01;vW=aW.rgb*aW.rgb;vB=int(aB);vD=int(aW.a*255.+.5);vL=vec4(aL.rgb*aL.rgb*1.6,aL.a);gl_Position=uVP*vec4(p,1.);}`;
  const DUNIA_F = `${LANGIT}${TEDUH}${AKHIR}
in vec3 vP,vN;in vec2 vU;in vec4 vL;flat in vec2 vS;flat in vec3 vW;flat in int vB,vD;uniform vec3 uCam;uniform sampler2D uNs,uIk;uniform vec4 uKilat;uniform vec3 uKilatW;out vec4 o;
float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float kot(vec2 f,vec4 r,vec2 a){vec2 d=smoothstep(r.xy-a,r.xy+a,f)*(1.-smoothstep(r.zw-a,r.zw+a,f));return d.x*d.y;}
void main(){vec3 v=vP-uCam;float j=length(v);v/=j;vec3 n=normalize(vN),c=vW,e=vec3(0.);float g=0.,kc=0.;vec3 an=abs(n);vec2 w=an.y>.6?vP.xz:an.x>an.z?vP.zy:vP.xy;bool atas=an.y>.6;
#if TX>0
vec4 t=texture(uNs,w*.13),t2=texture(uNs,w*.021+.37);
#else
vec4 t=vec4(.5),t2=vec4(.5);
#endif
float halus=smoothstep(60.,18.,j);
if(vB==1){vec2 q=vU,f=fract(q),id=floor(q);vec2 a=clamp(fwidth(q)*.7,.004,.5);float bd=dot(floor(n*1.5+.5),vec3(3.,5.,7.))+floor(vS.x*3.);float h=ha(id+bd),kcg=float((vD>>1)&1);bool toko=(vD&4)!=0&&id.y<.5;vec4 r=toko?vec4(.05,.05,.95,.62):mix(vec4(.2,.24,.8,.8),vec4(.03,.10,.97,.96),kcg);float k=kot(f,r,a),bk=kot(f,r+vec4(-.05,-.05,.05,.05),a);c*=(.88+.24*t2.r)*(.94+.12*t.g);c*=1.-.25*smoothstep(.07+a.y,.07-a.y,f.y);c=mix(c,c*1.35+.02,bk*(1.-k)*.8);
vec3 rf=reflect(v,n);float fr=.25+.75*pow(1.-max(dot(-v,n),0.),3.);vec3 kaca=mix(vec3(.02,.035,.06),langit(vec3(rf.x,abs(rf.y)+.05,rf.z)),fr*.75);float ny=step(1.-uMalam*(toko?1.2:.62),h);vec3 lampu=mix(vec3(1.,.62,.26),vec3(1.,.82,.52),ha(id+bd+3.))*(.45+.55*smoothstep(.1,.8,f.y))*(toko?1.15:.8);if(!toko){float tr=step(.55,ha(id+bd+9.));lampu*=mix(1.,smoothstep(.45,.5,abs(f.x-.5)*2.+.12*sin(f.x*40.)),tr*.7);}
c=mix(c,vec3(0.),k);e=k*(mix(kaca,lampu,ny*.85)+vec3(0.));kc=k;if(toko){float s=kot(f,vec4(-.1,.64,1.1,.84),a),b=step(.5,fract(q.x*4.));vec3 tw=ha(vec2(floor(q.x/3.),bd))>.5?vec3(.55,.05,.04):ha(vec2(floor(q.x/3.)+4.,bd))>.5?vec3(.04,.22,.20):vec3(.60,.34,.05);c=mix(c,mix(tw,vec3(.75,.70,.62),b),s);}
if((vD&1)!=0)e*=.8;}
else if(vB==2){vec2 q=w*vec2(2.1,4.4);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float m=smoothstep(.0,.07,min(f.x,1.-f.x)*.5)*smoothstep(.0,.12,min(f.y,1.-f.y));float h=ha(floor(q));c=mix(c*.55,c*(.8+.45*h),mix(1.,m,halus))*(.85+.3*t2.r);}
else if(vB==3){c*=(.80+.35*t2.r)*(.86+.28*t.g);g=.12;vec2 p=abs(vP.xz);if(max(p.x,p.y)<62.){float jl=min(p.x,p.y),lg=max(p.x,p.y);bool X=p.x<p.y;float gr=smoothstep(.11,.07,jl)*step(12.,lg)*step(.5,fract(lg*.22)),tp=smoothstep(.09,.05,abs(jl-7.5))*step(9.,lg),zb=step(9.4,lg)*step(lg,11.8)*step(jl,7.)*step(.5,fract(jl*.72+.1));float m=max(max(gr,tp*.8),zb)*(.6+.5*t.g);c=mix(c,vec3(.62,.60,.54),m*.85);}}
else if(vB==4||vB==20){c*=(.82+.34*t2.r)*(.92+.16*t.g);if(!atas||vB==20){vec2 f=abs(fract(w*vec2(.42,.62))-.5);float m=smoothstep(.485,.5,max(f.x,f.y*1.0));c*=1.-.32*m*halus;}if(vB==20){vec2 f=fract(w*vec2(.42,.62))-.5;c*=1.-.25*smoothstep(.05,.03,length(abs(f)-.42))*halus;g=.35;}}
else if(vB==5){c*=.62+.75*t2.r;c=mix(c,c*vec3(1.35,1.15,.6),smoothstep(.45,.75,t.r)*.6);c*=.82+.36*t.g;}
else if(vB==6){vec2 q=w*vec2(.72,1.05);q.x+=.5*mod(floor(q.y),2.)+.23*floor(q.y);vec2 f=fract(q);float h=ha(floor(q)),m=smoothstep(.0,.05,min(f.x,1.-f.x))*smoothstep(.0,.07,min(f.y,1.-f.y));if(atas){q=w*.8;f=fract(q);h=ha(floor(q));m=smoothstep(.0,.05,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));}c*=(.78+.34*h)*(.82+.36*t.g);c=mix(c*.48,c,mix(1.,m,halus));c=mix(c,vec3(.10,.19,.06),smoothstep(.50,.72,t2.r+(atas?.10:-.04)+t.r*.15)*.75);}
else if(vB==7){c*=(.88+.2*t2.r)*(.94+.12*t.g);g=.5;}
else if(vB==8){float q=sin(vP.z*2.1+uT*1.9+sin(vP.x*3.)*.7)+sin(vP.x*3.7-uT*1.3+vP.z);n=normalize(vec3(q*.035,1.,cos(vP.z*2.7+uT*1.4)*.04));vec3 r=reflect(v,n);float f=pow(1.-max(dot(-v,n),0.),4.);c=mix(c*(.7+.4*t.r),langit(vec3(r.x,abs(r.y),r.z)),.25+.6*f);g=1.;}
else if(vB==9){vec2 q=w*vec2(1.6,2.4);float f=fract(q.y);c*=(.6+.55*f)*(.85+.3*ha(floor(q)));}
else if(vB==10){e=c*1.35;c*=.2;}
else if(vB==11){vec2 q=an.x>.6?w.yx:w;if(atas)q=vS.x>vS.y?w.yx:w;if(vS.x==0.)q=vU;q*=vec2(2.6,.5);q.y+=ha(vec2(floor(q.x),3.));float f=fract(q.x),h=ha(floor(q));c*=(.72+.42*h)*(.80+.4*texture(uNs,q*vec2(.23,.35)).g);c*=1.-.45*smoothstep(.06,.0,min(f,1.-f))*halus;}
else if(vB==12){c*=.90+.16*t2.r;c=mix(c,c*vec3(.80,.90,1.08),smoothstep(.5,.3,t.r)*.6);
#if TX>1
float kl=step(.985,texture(uNs,w*.9).g)*step(.6,fract(t.r*7.+dot(v,vec3(9.,5.,7.))));e+=kl*.35*halus;
#endif
g=.12;}
else if(vB==13){vec4 d=texture(uNs,vU*.19+vP.xy*.05);c*=.55+.95*d.r;c=mix(c,c*vec3(1.7,1.4,.7),smoothstep(.55,.8,d.r)*.7);c*=.75+.35*smoothstep(-1.,1.,n.y);}
else if(vB==14){vec2 q=w*1.0,f=fract(q);float h=ha(floor(q)),m=smoothstep(.0,.035,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c*=(.86+.2*h)*(.88+.24*t.g);c*=mix(1.,.62+.38*m,halus);}
else if(vB==15){vec3 r=reflect(v,n);float f=.18+.82*pow(1.-max(dot(-v,n),0.),3.);c=c*.6;e=langit(vec3(r.x,abs(r.y)+.05,r.z))*f*.7;g=.8;}
else if(vB==16){vec2 q=vS.x>1.?vU/vS:vec2(0.);if(vS.x>1.){c=texture(uIk,vec2(n.x>0.?q.x:q.x,1.-q.y)).rgb;c*=c;e=c*(.55+uMalam*.9);c*=.35;}g=.2;}
else if(vB==17){vec2 s=vS,q=vU;float r=min(s.x,s.y),l=s.x>s.y?q.x:q.y,m=s.x>s.y?q.y:q.x;m/=r;float p=fract(l/r*.5),z=p<.5?p*2.:2.-p*2.;float b=min(min(m,1.-m)-.13,abs(m-z)*.7-.07);if(b>.0&&vS.x>0.)discard;c*=.7+.3*t.g+.2*step(b,-.05);g=.4;}
else if(vB==18){float f=pow(1.-max(dot(-v,n),0.),2.5);c=mix(c*(.62+.5*t2.r),vec3(.93,.97,1.),smoothstep(.52,.60,t.r)*.45+f*.35);float a=atas?.75:smoothstep(vS.y-1.1-t2.r*1.6,vS.y-.4-t2.r*1.6,vU.y);if(vS.x==0.)a=smoothstep(.1,.5,n.y)*.8;c=mix(c,vec3(.84,.89,.97),a);e+=vec3(.05,.16,.24)*(1.-a)*(.35+.65*t.r)*.5;g=.7*(1.-a);}
else if(vB==19){float s=smoothstep(.02,.0,abs(fract(vU.x*.36)-.5)-.46);c=mix(c,vec3(.80,.76,.70),smoothstep(.02,.0,abs(vU.y-.75)-.16));c*=1.-.25*(1.-s);g=.6;}
else if(vB==21){float s=.5+.5*sin(uT*3.);e=c*(.35+.5*s);g=.3;}
#if TX>0
if(vS.x>0.&&vB!=17){vec2 s=vS,d=min(vU,s-vU);if(vB==1)d*=vec2(2.5,3.2);float r=min(d.x,d.y),a=fwidth(r)+.02;float b=smoothstep(.055+a,.055-a*.5,r)*smoothstep(46.,14.,j);if(min(s.x,s.y)>.5)c*=1.+b*.38;}
#endif
float dl=max(dot(n,uSun),0.),s=dl>0.?teduh(vP+n*.05,vL.a)*dl:0.;vec3 l=vL.rgb*uKabutA(1.)+uSunW*s;vec3 r=c*l+e;
#if TX>0
if(g>.0){float h=max(dot(normalize(uSun-v),n),0.);r+=uSunW*s*g*pow(h,38.)*.45*(1.-kc);if(g>.3&&vB!=8){vec3 q=reflect(v,n);r+=langit(vec3(q.x,abs(q.y),q.z))*g*(.035+.22*pow(1.-max(dot(-v,n),0.),4.))*min(vL.g*1.6+.1,1.);}}
#endif
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl),ki=uKilat.w*max(dot(n,kl)/sqrt(kd+.01),0.)/(1.+kd*.10);r+=c*uKilatW*ki*1.15/(1.+ki*.45);o=vec4(akhir(berkabut(r,v,j)),1.);}`.replace('uKabutA(1.)', '1.');
  const DALAM_V = `layout(location=0) in vec3 aP;uniform mat4 uMB;void main(){gl_Position=uMB*vec4(aP,1.);}`, KOSONG_F = `out vec4 o;void main(){o=vec4(1.);}`;

  // ---------- tokoh bertulang ----------
  const TULANG = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aW;layout(location=3) in uvec2 aT;layout(location=4) in vec2 aM;layout(location=5) in vec2 aO;uniform vec4 uB[114];vec3 sumbuY;
void tekuk(out vec3 p,out vec3 n){int a=int(aT.x)*3,b=int(aT.y)*3;float k=aM.x;vec4 x=mix(uB[b],uB[a],k),y=mix(uB[b+1],uB[a+1],k),z=mix(uB[b+2],uB[a+2],k);sumbuY=vec3(x.y,y.y,z.y);vec4 q=vec4(aP*2.4,1.);p=vec3(dot(x,q),dot(y,q),dot(z,q));n=normalize(vec3(dot(x.xyz,aN.xyz),dot(y.xyz,aN.xyz),dot(z.xyz,aN.xyz)));}`;
  // vJ: kilap, bayangan sela, lekuk permukaan (+ menonjol, - cekung), jenis bahan (0 kain 1 kulit badan 2 logam 3 rambut 4 kulit bahan 5 energi)
  const BADAN_V = `${TULANG}uniform mat4 uVP;out vec3 vP,vN,vL,vT;out vec4 vW,vJ;void main(){vec3 p,n;tekuk(p,n);vP=p;int tl=int(aT.x);vT=(tl>15&&tl<19)||(tl>31&&tl<36)?vec3(0.):normalize(sumbuY);vN=n;vL=aP*2.4;vW=vec4(aW.rgb*aW.rgb,aW.a);vJ=vec4(aM.y,aO.x,aN.w,floor(aO.y*255.+.5));gl_Position=uVP*vec4(p,1.);}`;
  const BADAN_F = `${LANGIT}${TEDUH}${AKHIR}
in vec3 vP,vN,vL,vT;in vec4 vW,vJ;uniform vec3 uCam,uAmb,uPan,uRim;uniform float uTeduh,uPudar,uKilas,uEs,uGelap;uniform vec3 uKilasW;uniform vec4 uKilat;uniform vec3 uKilatW;uniform sampler2D uNs;out vec4 o;
float by(vec2 p){ivec2 q=ivec2(p)&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[q.y*4+q.x])+.5)/16.;}
// pantulan tiruan: langit di atas, lantai di bawah, garis cakrawala gelap di antaranya. Logam jadi terbaca sebagai logam
vec3 pantul(vec3 r){vec3 e=mix(uPan*.42,langit(vec3(r.x,max(r.y,.03),r.z)),smoothstep(-.10,.10,r.y));e*=1.-.55*exp(-r.y*r.y*46.);return e+uAmb*smoothstep(.45,.8,r.y)*.7;}
void main(){if(uPudar<1.&&by(gl_FragCoord.xy)>uPudar)discard;vec3 n=normalize(vN),v=vP-uCam;float j=length(v);v/=j;if(dot(n,v)>.25)n=-n;vec3 a=vW.rgb;float g=vJ.x,ao=vJ.y,cv=vJ.z,jn=vJ.w,kain=jn<.5?1.:0.,kulit=jn>.5&&jn<1.5?1.:0.,logam=jn>1.5&&jn<2.5?1.:0.,rmb=jn>2.5&&jn<3.5?1.:0.,belulang=jn>3.5&&jn<4.5?1.:0.;
#if TX>0
// lipatan kain dan kerut kulit bahan: hanya arah permukaannya yang dibelokkan, sepanjang tulangnya
if(kain+belulang>0.){float dk=smoothstep(11.,3.,j);vec2 q=vec2((vL.x+vL.z*.7)*.62,vL.y*.86+vL.x*.5);float h0=texture(uNs,q).r,h1=texture(uNs,q+vec2(0.,.024)).r;n=normalize(n-vT*(h1-h0)*(kain*2.8+belulang*1.6)*dk);a*=1.+(h0-.5)*.18*dk;}
#endif
#if TX>1
{float dk=smoothstep(5.,1.6,j);if(dk>0.&&kulit<.5){vec2 q=vL.xy*3.6+vL.z*2.7;vec4 t=texture(uNs,q);if(belulang>0.||logam>0.){float t1=texture(uNs,q+vec2(0.,.006)).g;n=normalize(n-vT*(t1-t.g)*(belulang*.55+logam*.16)*dk);}g*=1.+(t.g-.5)*(logam*.5+belulang*.8)*dk;a*=1.+(t.r-.5)*.12*(1.-rmb);}}
#endif
// tepi yang menonjol terang, celah gelap
a=mix(a,a*1.35+.022,smoothstep(.16,.7,cv)*(1.-kulit*.85)*(.45+.3*logam+.2*belulang));a*=1.-.40*smoothstep(-.10,-.75,cv)*(1.-kulit*.6);
if(uEs>0.){float k=uEs*(.72+.28*sin(vL.y*9.+vL.x*13.));a=mix(a,vec3(.42,.70,.92),k*.8);g=mix(g,.9,k);}
float nv=max(dot(-v,n),0.),d=dot(n,uSun),dp=max(d,0.),s=uTeduh;
#if BY==2
s=min(s,teduh(vP+n*.06,1.));
#endif
float ab=ao*ao*.5+ao*.5,li=(smoothstep(-.08,.30,d)*.40+dp*.66)*s;vec3 am=mix(uPan,uAmb,smoothstep(-.9,.9,n.y)*(dot(vT,vT)<.1?.7:1.))*mix(vec3(ab),vec3(1.),.10+.10*kulit),w=mix(vec3(1.,.55,.4),vec3(1.,.34,.22),kulit);float md=1.-logam*.72;
vec3 c=a*(am*(1.-logam*.45)+uSunW*li*.74*md*(.35+.65*ao));c+=a*uSunW*s*smoothstep(-.45,.04,d)*(1.-smoothstep(.04,.42,d))*(.08+.22*kulit)*w;
vec3 h=normalize(uSun-v);float nh=max(dot(n,h),0.),f5=pow(1.-nv,4.);
if(rmb>0.){vec3 tg=normalize(cross(n,vec3(1.,0.,0.))+n*(cv*.5));float th=dot(tg,h),q=sqrt(max(1.-th*th,0.));c+=((a*1.4+.03)*pow(q,60.)*.5+a*pow(q,14.)*.22)*uSunW*s*smoothstep(-.1,.4,d)*ao;c+=a*uAmb*f5*.9*ab;}
else{float al=mix(.62,.20,clamp(g,0.,1.)),a2=al*al,dd=nh*nh*(a2-1.)+1.,D=min(a2/(dd*dd),22.);vec3 F=mix(vec3(.030+.045*g),a*1.1+.05,logam);F+=(1.-F)*pow(1.-max(dot(h,-v),0.),5.)*g*g;c+=min(F*D*.42,vec3(1.6))*uSunW*s*dp*ao;}
#if TX>0
vec3 r=reflect(v,n);if(g>.16)c+=pantul(r)*mix(vec3(.035+.42*f5)*g,a*1.35+.03+f5*.35,logam)*mix(1.,.62+.38*g,logam)*ab;c+=a*uAmb*kain*pow(1.-nv,2.6)*.55*ab; // kain berbulu halus: tepinya lebih terang
#else
c+=a*logam*g*.45*mix(uPan,uAmb,smoothstep(-.3,.5,n.y));
#endif
// cahaya belakang: tepi badan menyala lembut supaya bentuknya terbaca dari latarnya
float rm=pow(1.-nv,3.)*(.35+.65*ao)*(dot(vT,vT)<.1&&jn<.5?.16:1.),bl=smoothstep(-.35,.75,dot(n,normalize(vec3(-uSun.x,.75,-uSun.z))));c+=uRim*rm*(.28+.95*bl);float gl2=vW.a;c+=vW.rgb*gl2*2.1+gl2*gl2*vec3(.10);
vec3 kl=uKilat.xyz-vP;float kd=dot(kl,kl),ki=uKilat.w*max(dot(n,kl)/sqrt(kd+.01),0.)/(1.+kd*.10);c+=a*uKilatW*ki*1.15/(1.+ki*.45);
c=mix(c,uKilasW*(.55+.6*nv),uKilas);c=mix(c,vec3(.02,.004,.03)+uRim*rm*1.6,uGelap);o=vec4(akhir(berkabut(c,v,j)),1.);}`;
  const GARIS_V = `${TULANG}uniform mat4 uVP;uniform vec2 uPx;uniform float uTebal;void main(){vec3 p,n;tekuk(p,n);vec4 q=uVP*vec4(p,1.),r=uVP*vec4(p+n*.05,1.);vec2 d=r.xy/r.w-q.xy/q.w;d/=max(length(d/uPx),1e-4);q.xy+=d*uTebal*q.w*min(1.,14./max(q.w,.1));q.z+=.0006*q.w;gl_Position=q;}`;
  const WARNA_F = `uniform vec4 uW;uniform float uPudar;out vec4 o;float by(vec2 p){ivec2 q=ivec2(p)&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[q.y*4+q.x])+.5)/16.;}void main(){if(uPudar<1.&&by(gl_FragCoord.xy)>uPudar)discard;o=vec4(uW.rgb*uW.a,uW.a);}`;
  // Tabir layar: kilatan warna di tepi dan garis laju yang memancar dari tengah
  const TABIR_F = `in vec2 vD;uniform vec4 uW;uniform float uGaris,uT;uniform sampler2D uNs;out vec4 o;void main(){float r=length(vD),g=atan(vD.y,vD.x)/6.2832,n=textureLod(uNs,vec2(g*3.,floor(uT*24.)*.137),0.).r*.5+textureLod(uNs,vec2(g*7.,floor(uT*24.)*.311),0.).r*.5,l=smoothstep(.56,.72,n)*smoothstep(.62,1.25,r)*uGaris,f=uW.a*(.18+.82*smoothstep(.25,1.3,r));o=vec4(uW.rgb*f*.8+vec3(l*.55),f*.35+l*.12);}`;
  const BADAN_B = `${TULANG}uniform mat4 uMB;void main(){vec3 p,n;tekuk(p,n);gl_Position=uMB*vec4(p,1.);}`;

  // ---------- langit ----------
  const LANGIT_V = `out vec2 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vD=p;gl_Position=vec4(p,.99999,1.);}`;
  const LANGIT_F = `${LANGIT}${AKHIR}
in vec2 vD;uniform mat3 uArah;uniform vec2 uTan;uniform sampler2D uNs;uniform vec3 uGelapkan;out vec4 o;
void main(){vec3 d=normalize(uArah*vec3(vD*uTan,-1.));vec3 c=langit(d);float m=max(dot(d,uSun),0.);c+=uL2*uL2*(smoothstep(.9965,.9985,m)*1.6+pow(m,90.)*.45);
#if TX>0
if(d.y>.015){vec2 u=d.xz/(d.y+.16);float a=texture(uNs,u*.055+uT*.0012).r*.62+texture(uNs,u*.16-uT*.0018).r*.38,k=smoothstep(.47,.66,a)*smoothstep(.015,.20,d.y),b=smoothstep(.47,.80,texture(uNs,(u+uSun.xz*.35)*.055+uT*.0012).r);vec3 w=mix(uL2*uL2*1.15,mix(uL0*uL0,uL1*uL1,.55)*.95,b*.8);c=mix(c,w,k*.82);}
#endif
c=mix(uKabut.rgb*uKabut.rgb,c,smoothstep(-.03,.16,d.y));o=vec4(akhir(c*uGelapkan),1.);}`;

  // ---------- percikan: kotak menghadap kamera dalam satu gambar ----------
  // i0 = letak + jenis, i1 = sumbu + ukuran, i2 = warna + pekat, i3 = putaran, tambah (1 bercahaya, 0 menutup), acak, u
  const SERPIH_V = `layout(location=0) in vec2 aP;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;uniform mat4 uVP;uniform vec3 uCam,uKn,uAt;out vec2 vU;out float vT;flat out vec4 vW,vI;
void main(){int k=int(i0.w+.5);vec3 p=i0.xyz;vec2 q=aP;if(k==1||k==5||k==6){vec3 a=i1.xyz;float l=length(a);a/=max(l,1e-4);vec3 s=cross(a,normalize(p-uCam));s/=max(length(s),1e-3);p+=a*q.y*.5*l+s*q.x*i1.w*.5;}
else if(k>=12){vec3 n=i1.xyz,t=normalize(abs(n.y)>.9?vec3(1,0,0):cross(vec3(0,1,0),n)),b=cross(n,t);float c=cos(i3.x),s=sin(i3.x);p+=(t*(q.x*c-q.y*s)+b*(q.x*s+q.y*c))*i1.w*.5;}
else{float c=cos(i3.x),s=sin(i3.x);p+=(uKn*(q.x*c-q.y*s)+uAt*(q.x*s+q.y*c))*i1.w*.5;}vU=q;vW=i2;vI=vec4(i0.w,i3.y,i3.z,i3.w);vT=(k==0||k==2||k==8)?(p.y-i1.x)/max(i1.w*.34,.05):1.;if(k==0||k==2||k==3||k==8)vW.a*=smoothstep(.4,1.2+i1.w*1.1,distance(i0.xyz,uCam));gl_Position=uVP*vec4(p,1.);}`;
  const SERPIH_F = `in vec2 vU;in float vT;flat in vec4 vW,vI;uniform sampler2D uNs,uHu;out vec4 o;
void main(){int k=int(vI.x+.5);float r=length(vU),a=0.;vec3 c=vW.rgb;
if(k==0){a=max(1.-r,0.);a*=a;c+=a*a*.5;}
else if(k==1){float x=1.-abs(vU.x),y=1.-abs(vU.y);a=x*x*smoothstep(0.,.5,y);c=mix(c,vec3(1.),x*x*x*x*.8);}
else if(k==2){float n=texture(uNs,vU*.16+vI.z).r;a=smoothstep(1.,.1,r+(.5-n)*1.5);c*=.7+.6*n+.12*vU.y;}
else if(k==3){float x=abs(vU.x),y=abs(vU.y);a=max(0.,1.-(x*y*26.+r*r*1.05));a+=max(0.,.55-r)*1.3;c=mix(c,vec3(1.),smoothstep(.5,0.,r));a=min(a,1.);}
else if(k==4){vec2 q=vU;q.x+=q.y*.35;float d=max(abs(q.x)*1.5+q.y*.6,-q.y*.9);a=smoothstep(.62,.56,d);c*=.75+.6*step(0.,q.x);}
else if(k==5){vec2 q=vU*vec2(1.,1.);float d=length(q-vec2(0.,-.75)),i=length(q-vec2(0.,-1.25));a=smoothstep(1.55,1.45,d+.0)*smoothstep(1.62,1.95,i)*smoothstep(1.,.5,abs(q.x));c=mix(c,vec3(1.),smoothstep(1.85,2.2,i)*.8);}
else if(k==6){vec2 q=vec2(abs(vU.x),vU.y);float d=q.x*1.0+max(abs(q.y)-.25,0.)*.9;a=smoothstep(.70,.62,d);c=mix(c*.8,c*1.3+.1,step(0.,vU.x));c=mix(c,vec3(1.),smoothstep(.62,.0,q.x*2.4)*.35);}
else if(k==7){vec2 q=abs(fract(vU*2.6)-.5);float m=smoothstep(.40,.47,max(q.x,q.y));a=max(m,smoothstep(.10,.03,abs(r-.88)))*smoothstep(1.,.94,r);}
else if(k==8){float e=vI.w,n=texture(uNs,vU*.20+vI.z).r*.62+texture(uNs,vU*.47-vI.z).r*.38,z=(1.-r)*1.05+(n-.5)*1.5-e*.95;a=smoothstep(.02,.14,z)*smoothstep(1.,.82,r);c=mix(c*.30,c,smoothstep(.02,.26,z));c=mix(c,vec3(1.,.97,.90),smoothstep(.22,.80,z*(1.3-e)));}
else if(k==9){float g=atan(vU.y,vU.x),s=abs(cos(g*3.));a=smoothstep(.22,.05,(1.-s)*r*2.)*smoothstep(1.,.8,r)+smoothstep(.3,.1,r);a=min(a,1.);}
else if(k==10||k==11){float n=vI.w;vec2 q=vec2(mod(n,8.),floor(n/8.));vec2 u=(q+vec2(vU.x*.5+.5,.5-vU.y*.5))/vec2(8.,4.);vec4 t=texture(uHu,u);if(k==10){a=t.a;c=mix(vec3(.03,.02,.05),c,t.r);}else{a=t.r;}}
else if(k==12){a=smoothstep(1.,.25,r);}
else if(k==13){float n=texture(uNs,vU*.21+vI.z).r,g=atan(vU.y,vU.x),s=pow(abs(sin(g*3.5+n*5.+vI.z*9.)),14.);a=max(s*smoothstep(1.,.2,r),smoothstep(.55,.15,r+(n-.5)*.7))*smoothstep(1.,.7,r);}
a*=vW.a*smoothstep(0.,1.,vT);if(a<.004)discard;o=vec4(c*a,a*(1.-vI.y));}`;
  // Jejak senjata, benang, sinar: pita dari titik-titik. u.x = maju, u.y = lebar -1..1, jenis: 0 jejak, 1 benang, 2 sinar
  const PITA_V = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aU;layout(location=2) in vec4 aW;uniform mat4 uVP;out vec3 vU;out vec4 vW;void main(){vU=vec3(aP.w,aU.xy);vW=aW;gl_Position=uVP*vec4(aP.xyz,1.);}`;
  const PITA_F = `in vec3 vU;in vec4 vW;uniform float uT;uniform sampler2D uNs;out vec4 o;void main(){float y=vU.y,a;vec3 c=vW.rgb;float tb=1.;if(vU.z<.5){float x=y*.5+.5;a=pow(x,1.5)*vU.x*vU.x;c=mix(c,vec3(1.),smoothstep(.72,1.,x)*.75);a+=smoothstep(.9,1.,x)*vU.x*.5;}else if(vU.z<1.5){a=smoothstep(1.,.2,abs(y));tb=.15;}else{float n=texture(uNs,vec2(vU.x*.11-uT*2.2,y*.13)).r,k=smoothstep(.34,.0,abs(y+(n-.5)*.5));a=smoothstep(1.,.1,abs(y))*.55+k;c=mix(c,vec3(1.,.97,.88),k*.85);}a*=vW.a;o=vec4(c*a,a*(1.-tb));}`;

  // ---------- bentuk efek: bola, cakram tanah, corong, kotak. uK = corak ----------
  const EFEK_V = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;layout(location=5) in vec4 iC;layout(location=6) in vec4 iD;layout(location=7) in vec4 iW;layout(location=8) in vec4 iV;uniform mat4 uVP;uniform float uT;out vec3 vP,vN,vL;out vec2 vU;flat out vec4 fW,fV;flat out vec2 fK;
void main(){vec3 p=aP;mat4 uM=mat4(vec4(iA.xyz,0.),vec4(iB.xyz,0.),vec4(iC.xyz,0.),vec4(iD.xyz,1.));fW=iW;fV=iV;fK=vec2(iA.w,iB.w);if(int(iA.w+.5)==10){float y=p.y;float r=.25+.85*y*y+.15*y;p.xz*=r;p.x+=sin(y*5.-uT*7.)*.13*y;p.z+=cos(y*4.-uT*6.)*.13*y;}vec4 q=uM*vec4(p,1.);vP=q.xyz;vL=aP;vN=mat3(uM)*aN;vU=aU;gl_Position=uVP*q;}`;
  const EFEK_F = `${LANGIT}${AKHIR}
in vec3 vP,vN,vL;in vec2 vU;flat in vec4 fW,fV;flat in vec2 fK;
#define uK kK
#define uW fW
#define uW2 fV
#define uU fV.w
#define uS fK.y
uniform vec3 uCam;uniform sampler2D uNs,uHu;out vec4 o;
float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 hx(vec2 p){const vec2 s=vec2(1.,1.732);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 q=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;q=abs(q);return vec2(.5-max(q.x,dot(q,s*.5)),dot(c.xy,vec2(1.)));}
void main(){int kK=int(fK.x+.5);vec3 v=normalize(vP-uCam),n=normalize(vN),c=uW.rgb;float a=uW.a,tb=0.,r=length(vL.xz),g=atan(vL.z,vL.x);float fr=1.-abs(dot(v,n));
if(uK==0){float e=smoothstep(1.,.965,r),t=smoothstep(.02,.0,abs(r-.975)-.014),f=step(r,uU)*.26+.10,gr=.5+.5*sin((vL.x+vL.z)*uS*2.6);a*=(f*(.7+.3*gr)+t*.9)*e;c=mix(c,vec3(1.),t*.25);tb=.35;}
else if(uK==1){vec2 q=hx(vec2(vU.x*22.,vU.y*13.));float k=smoothstep(.09,.02,q.x);a*=pow(fr,2.2)*.85+k*(.20+.35*fr)+.05;a*=1.+.4*sin(uT*2.+vL.y*4.);tb=.7;c=mix(c,vec3(1.),k*fr*.4);}
else if(uK==2){float n1=texture(uNs,vU*vec2(2.,1.)+vec2(uT*.02,uT*.03)).r;a*=pow(fr,1.8)*.8+.07+smoothstep(.55,.62,n1)*.06;float t=abs(fract(vU.x*24.)-.5)*2.;a+=uW.a*smoothstep(.82,.95,t)*smoothstep(.035,.02,abs(vU.y-.5))*.8;tb=.6;}
else if(uK==3){float s=sin(g*3.+log(r+.02)*7.+uT*9.),k=smoothstep(1.,.1,r);a*=smoothstep(.1,.95,s)*k*.8+smoothstep(.45,.05,r)*.8;c=mix(c,uW2.rgb,smoothstep(.5,.0,r));tb=.25;}
else if(uK==4){a=1.;float f=pow(fr,2.5);c=mix(vec3(.004,.002,.012),uW.rgb*1.6,f);tb=0.;a=uW.a;}
else if(uK==5){float n1=texture(uNs,vU*vec2(3.,.8)-vec2(uT*.05,0.)).r;float k=smoothstep(.30,.42,r)*smoothstep(1.,.55,r);float w=texture(uNs,vec2(g*.32+uT*.45/(r+.2),r*.6)).r;a*=k*(.35+1.3*smoothstep(.35,.75,w));c=mix(uW2.rgb,uW.rgb,smoothstep(.4,.9,r));c+=smoothstep(.5,.38,r)*.5;tb=.85+0.*n1;}
else if(uK==6){float s=smoothstep(.02,.0,abs(r-.93)-.02)+smoothstep(.02,.0,abs(r-.66)-.012);float q=(g+uT*.3)/6.2832*10.,f=fract(q)-.5;vec2 u=vec2(f*2.4,(r-.795)*8.);if(abs(u.x)<1.&&abs(u.y)<1.){float m=mod(floor(q),10.)+18.;s+=texture(uHu,(vec2(mod(m,8.),floor(m/8.))+vec2(u.x*.5+.5,.5-u.y*.5))/vec2(8.,4.)).r;}float q2=abs(vL.x)+abs(vL.z);s+=smoothstep(.02,.0,abs(q2-.60)-.012)+smoothstep(.02,.0,abs(max(abs(vL.x),abs(vL.z))-.44)-.012);a*=(s*.95+.12)*smoothstep(1.,.97,r);tb=.75;}
else if(uK==7){float t=smoothstep(.012,.0,abs(r-.97)-.012),m=0.;for(int i=0;i<2;i++){float w=uT*(i==0?-5.5:-.9),l=i==0?.86:.55;vec2 d=vec2(cos(w),sin(w));float x=dot(vL.xz,d),y=abs(dot(vL.xz,vec2(-d.y,d.x)));m=max(m,step(0.,x)*step(x,l)*smoothstep(.022,.012,y));}float q=abs(fract(g/6.2832*12.+.5)-.5)/12.*6.2832*r;m=max(m,smoothstep(.02,.012,q)*step(.80,r)*step(r,.93));a*=(t+m+step(r,uU)*.22+.05)*step(r,.99);tb=.5;}
else if(uK==8){float n1=texture(uNs,vL.xz*.31*uS*.3+.2).r,k=smoothstep(1.,.72,r+(n1-.5)*.5);c=mix(c,vec3(1.),smoothstep(.55,.7,n1)*.5);a*=k*(.6+.3*fr);}
else if(uK==9){vec3 l=vL;float f=pow(fr,2.);float n1=texture(uNs,vP.xy*.21+vP.z*.17).r;c=mix(vec3(.30,.62,.86),vec3(.90,.97,1.),smoothstep(.45,.7,n1)*.6+f*.6);float d=max(dot(n,uSun),0.);c*=.62+.55*d;c+=pow(max(dot(normalize(uSun-v),n),0.),40.)*.8;a*=.86+.14*f;}
else if(uK==10){float y=vL.y,w=texture(uNs,vec2(vU.x*1.6+uT*1.7+y*.8,y*.7-uT*.5)).r,w2=texture(uNs,vec2(vU.x*3.+uT*2.6,y*1.6)).r;a*=smoothstep(.38,.66,w*.65+w2*.35)*smoothstep(.0,.08,y)*smoothstep(1.,.7,y);c=mix(c,vec3(1.),smoothstep(.55,.8,w2)*.5);tb=.25;}
else if(uK==11){float w=texture(uNs,vU*vec2(3.,2.)+uT*vec2(.05,-.08)).r,l=smoothstep(.0,.35,vU.y*0.+abs(vL.y));a*=clamp(.80+.35*w,0.,1.);c=mix(vec3(.010,.002,.016),uW.rgb,smoothstep(.62,.86,w)*.5+pow(fr,5.)*.6);c+=0.*l;}
else if(uK==12){float w=texture(uNs,vU*vec2(2.,1.2)+vec2(0.,uT*.9)).r,k=smoothstep(.40,.75,w);c=mix(vec3(.09,.05,.04),mix(vec3(1.,.28,.05),vec3(1.,.85,.4),k),k*uU);a=uW.a;}
else if(uK==13){float y=vL.y;a*=smoothstep(.0,.75,1.-fr)*smoothstep(0.,.05,y)*pow(1.-y,1.6)*(.55+.45*texture(uNs,vec2(vU.x*2.,y*.5-uT*.7)).r)*.8;tb=.9;}
else if(uK==14){float w=texture(uNs,vL.xz*.55+.3).r,s=smoothstep(.06,.0,abs(w-.5)),k=smoothstep(1.,.5,r+(w-.5)*.4);a*=k*(.45+.5*s);c=mix(c*.18,c,s);tb=s*.6;}
else if(uK==15){float d=max(dot(n,uSun),0.);c=c*(.5+.6*d)+uW2.rgb*pow(fr,2.);a=uW.a;}
else if(uK==16){float d=max(dot(n,uSun),0.);c=c*(.55+.55*d+.25*max(n.y,0.));vec2 q=abs(vU-.5);c=mix(c,uW2.rgb,step(uS,0.)*step(min(q.x,q.y),.09));c*=1.-.35*smoothstep(.43,.5,max(q.x,q.y));a=uW.a;}
else if(uK==17||uK==18){float x=vU.x,y=vU.y,t=sin(clamp(x,0.,1.)*3.1416),s=texture(uNs,uK==17?vec2(x*1.1-uU*.7,y*.42+uS):vec2(x*1.6,y*.8-uT*1.9)).r,b=1.-t*.96,m=smoothstep(b,b+.38*t+.02,y+(s-.5)*.30*t)*smoothstep(1.,.965,y),w=1.;if(uK==17){float d=uU*1.75-x;w=smoothstep(0.,.05,d)*smoothstep(1.05,.25,d)*smoothstep(1.,.72,uU);c=mix(c,vec3(1.),smoothstep(.74,.95,y)*smoothstep(.62,.05,d));}else c=mix(c,vec3(1.),smoothstep(.70,.93,y)*.85);c=mix(uW2.rgb,c,smoothstep(b,b+.55*t+.02,y));a*=clamp(m*w*(.70+.75*s),0.,1.);tb=.42;}
if(uK==10||uK==13||uK==17||uK==18)a*=smoothstep(.6,3.6,distance(vP,uCam));o=vec4(akhir(c)*a,a*(1.-tb));}`;

  function program(gl, v, f, atas = '') { const S = (j, s) => { const x = gl.createShader(j); gl.shaderSource(x, KEPALA + atas + s); gl.compileShader(x); return x; }, p = gl.createProgram(), a = S(gl.VERTEX_SHADER, v), b = S(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; }
  function siap(gl, P, nama = '') { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error('shader ' + nama + ': ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + gl.getProgramInfoLog(P.p)); P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''); P.u[k] = gl.getUniformLocation(P.p, a.name); } return P; }
  // ---------- matriks kolom ----------
  const kali = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const pandang = (fy, as, n, f) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const lihat = (k, a, b, p) => new Float32Array([k[0], a[0], b[0], 0, k[1], a[1], b[1], 0, k[2], a[2], b[2], 0, -(k[0] * p[0] + k[1] * p[1] + k[2] * p[2]), -(a[0] * p[0] + a[1] * p[1] + a[2] * p[2]), -(b[0] * p[0] + b[1] * p[1] + b[2] * p[2]), 1]);
  const orto = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  // Pijar: ambil bagian yang menyala, buramkan, lalu tambahkan ke adegan bersama sedikit gelap di pinggir layar
  const PIJAR_A = `in vec2 vD;uniform sampler2D uS;uniform vec2 uPx;out vec4 o;vec3 t(vec2 q){vec3 c=texture(uS,vD*.5+.5+q*uPx).rgb;float m=max(c.r,max(c.g,c.b));return c*smoothstep(.80,1.,m);}void main(){o=vec4((t(vec2(-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.))+t(vec2(1.)))*.25,1.);}`;
  const PIJAR_B = `in vec2 vD;uniform sampler2D uS;uniform vec2 uPx;out vec4 o;void main(){vec2 u=vD*.5+.5;vec3 c=texture(uS,u).rgb*.227;c+=(texture(uS,u+uPx*1.385).rgb+texture(uS,u-uPx*1.385).rgb)*.316;c+=(texture(uS,u+uPx*3.231).rgb+texture(uS,u-uPx*3.231).rgb)*.0703;o=vec4(c,1.);}`;
  const PIJAR_C = `in vec2 vD;uniform sampler2D uS,uP1,uP2;out vec4 o;void main(){vec2 u=vD*.5+.5;vec3 c=texture(uS,u).rgb,b=texture(uP1,u).rgb*.32+texture(uP2,u).rgb*.40;c=1.-(1.-c)*(1.-min(b,vec3(.9)));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c*=1.-.20*smoothstep(.55,1.75,length(vD));o=vec4(c,1.);}`;
  return { PIJAR_A, PIJAR_B, PIJAR_C, DUNIA_V, DUNIA_F, DALAM_V, KOSONG_F, BADAN_V, BADAN_F, BADAN_B, GARIS_V, WARNA_F, TABIR_F, LANGIT_V, LANGIT_F, SERPIH_V, SERPIH_F, PITA_V, PITA_F, EFEK_V, EFEK_F, program, siap, kali, pandang, lihat, orto };
})();
