// Alat WebGL2: program, tekstur, kanvas bayangan, dan semua shader. Semua tepi dihaluskan di shader, jadi tidak ada yang kotak-kotak.
// Warna di dalam adegan memakai cahaya linear dan boleh lebih dari 1 (HDR); baru dipadatkan di shader terakhir.
const GL = (() => {
  const KEP = `#version 300 es
precision highp float; precision highp int;`;
  // Dunia ke layar: kam = [tengah x, tengah y, 2/lebar, 2/tinggi], put = [cos, sin] kemiringan kamera
  const KAMERA = `uniform vec4 kam; uniform vec2 put; vec2 keLayar(vec2 p){ p-=kam.xy; float r=kam.w/kam.z; p=vec2(p.x*put.x-p.y*put.y, p.x*put.y+p.y*put.x); return p*kam.zw; }`;
  const DERAU = `uint aduk(uvec2 q){ q=1103515245U*((q>>1U)^(q.yx)); uint n=1103515245U*((q.x)^(q.y>>3U)); return n; }
float hash(ivec2 p){ return float(aduk(uvec2(p+4096)))*(1./4294967296.); }
float vn(vec2 p,int per){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); ivec2 a=((i%per)+per)%per,b=(((i+1)%per)+per)%per; return mix(mix(hash(a),hash(ivec2(b.x,a.y)),f.x),mix(hash(ivec2(a.x,b.y)),hash(b),f.x),f.y); }
float fbm(vec2 p,int per){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vn(p,per); p=p*2.+vec2(17.,31.); per*=2; a*=.5; } return s/.984; }
float sel(vec2 p,int per){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); float d=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec2 c=((i+ivec2(x,y))%per+per)%per; vec2 o=vec2(float(x),float(y))+vec2(hash(c),hash(c+ivec2(57,91)))-f; d=min(d,dot(o,o)); } return sqrt(d); }`;
  const LAYAR = KEP + `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

  const S = {};
  // ---------- bentuk bertepi halus: badan, bilah ----------
  // jenis: 0 kapsul, 1 bilah, 2 mata kapak (dari gagang ke mata, R = tinggi mata, tinggi pangkal), 3 sabit (dari pusat lengkungan ke pangkalnya, R = tebal, panjang busur, arah)
  // A = dua ujung, R = [jari-jari awal, akhir, jenis, lengkung], C = warna, X = [warna di ujung satunya, dipakai atau tidak]
  S.bentuk = [KEP + KAMERA + `layout(location=0) in vec2 q; layout(location=1) in vec4 A; layout(location=2) in vec4 R; layout(location=3) in vec4 C; layout(location=4) in vec4 X;
uniform float px; out vec2 P; flat out vec4 r; flat out vec4 c; flat out vec4 e; flat out float H;
void main(){ vec2 d=A.zw-A.xy; float h=length(d); vec2 u=h>.01?d/h:vec2(0.,1.),n=vec2(u.y,-u.x); float m=max(R.x,R.y)+px*2.+abs(R.w)*h*.6; vec2 l=vec2(q.x*m,mix(-m,h+m,q.y*.5+.5)); P=l; H=h; r=R; c=C; e=X; gl_Position=vec4(keLayar(A.xy+n*l.x+u*l.y),0.,1.); }`,
  KEP + `in vec2 P; flat in vec4 r; flat in vec4 c; flat in vec4 e; flat in float H; uniform float px; uniform vec4 datar; out vec4 o;
float kapsul(vec2 p,float ra,float rb,float h){ if(h<.05) return length(p)-ra; p.x=abs(p.x); float b=(ra-rb)/h,a=sqrt(max(1.-b*b,0.)),k=dot(p,vec2(-b,a)); if(k<0.) return length(p)-ra; if(k>a*h) return length(p-vec2(0.,h))-rb; return dot(p,vec2(a,b))-ra; }
void main(){ float d; vec3 w=c.rgb; int t=int(r.z+.5); float s=clamp(P.y/max(H,.01),0.,1.);
 if(t==1){ float x=P.x-r.w*H*4.*s*(1.-s)*.5, lebar=mix(r.x,r.x*.8,s)*(1.-smoothstep(.80,1.,s)*.94), k=sign(r.w+.0001); d=max(abs(x)-lebar,max(-P.y,P.y-H)); float g=smoothstep(-lebar,lebar,-x*k); w=mix(c.rgb*.34,c.rgb,g)+e.rgb*(smoothstep(.58,.95,g)*1.1+.06)*(.45+.55*s); }
 else if(t==2){ float x=abs(P.x), L=mix(r.y,r.x,pow(s,1.7)), ujung=H*(1.-.34*pow(clamp(x/r.x,0.,1.),2.)); d=max((x-L)*.86,max(-P.y,(P.y-ujung)*.94)); float g=clamp((ujung-P.y)/(H*.34),0.,1.); w=mix(c.rgb*1.15,c.rgb*.42,smoothstep(.0,1.,1.-s))+e.rgb*(1.-smoothstep(.0,.55,g))*(.5+.6*step(g,.24)); }
 else if(t==3){ float R=length(P), a=atan(P.x*sign(r.w),P.y), u=clamp(a/r.y,0.,1.), tb=r.x*pow(1.-u,.62)*(.55+.45*smoothstep(0.,.16,u)); float x=R-H; d=a<0.?length(P-vec2(0.,H))-r.x*.55:a>r.y?length(P-H*vec2(sin(r.y)*sign(r.w),cos(r.y)))-.4:abs(x)-tb; float g=smoothstep(tb*.5,-tb,x); w=mix(c.rgb*.36,c.rgb,g)+e.rgb*(smoothstep(.5,1.,g)*1.1+.05); }
 else { d=kapsul(P,r.x,r.y,H); if(e.w>.5) w=mix(c.rgb,e.rgb,s); }
 float a=smoothstep(px*.75,-px*.75,d)*c.a; if(a<.003) discard; if(datar.a>0.) w=datar.rgb; o=vec4(w*a,a); }`];
  // ---------- pita: tebasan, jejak bilah, petir, retakan ----------
  // Z = [gaya, kepala, kikis, benih]
  S.pita = [KEP + KAMERA + `layout(location=0) in vec2 p; layout(location=1) in vec2 t; layout(location=2) in vec4 C; layout(location=3) in vec4 Z; out vec2 uv; out vec4 c; flat out vec4 z; void main(){ uv=t; c=C; z=Z; gl_Position=vec4(keLayar(p),0.,1.); }`,
  KEP + `in vec2 uv; in vec4 c; flat in vec4 z; uniform sampler2D derau; uniform float waktu; uniform vec4 datar; out vec4 o;
void main(){ int g=int(z.x+.5); float u=uv.x,v=uv.y;
 if(g==0){ float n=texture(derau,vec2(u*.9+z.w,v*.5+z.w*3.)).g, e=1.-abs(v*2.-1.), tajam=exp(-(1.-v)*(1.-v)*90.), isi=pow(v,2.2)*.5*(.55+.8*n), a=pow(1.-u,1.6); float s=(tajam*1.25+isi)*a*smoothstep(0.,.08,1.-v+.04)*smoothstep(0.,.1,v); o=vec4(mix(c.rgb,vec3(1.)*max(c.r,max(c.g,c.b)),tajam*.55)*s*(1.-c.a),clamp(s*c.a*1.5,0.,.92)); if(c.a>.5) o.rgb+=c.rgb*tajam*a*.9; }
 else if(g==1){ /* bulan sabit: kepala menyapu, ekor terkikis derau */
   float H=min(z.y,1.), k=z.z, b=smoothstep(H+.012,H-.03,u); if(b<=0.) discard; float jauh=clamp((H-u)/max(H,.02),0.,1.), n=texture(derau,vec2(u*.55+z.w,v*.62+z.w*2.7)).r, gr=texture(derau,vec2(u*.32+z.w*1.7,v*2.1)).g;
   float q=pow(1.-jauh,.62), bentuk=pow(max(sin(3.14159*clamp(q*.985+.004,0.,1.)),0.),.72), w=(v-(1.-bentuk))/max(bentuk,.02); if(w<0.) discard; float luar=1.-w;
   float tepi=exp(-luar*luar*170.)+exp(-luar*9.)*.42, isi=pow(w,1.7)*(.28+1.1*gr*gr+.35*n), garis=smoothstep(.62,.9,gr)*w*.9; float kikis=smoothstep(k-.22,k+.16,n*.62+.30*(1.-jauh)+.16*w); float s=(tepi*1.15+isi*.74+garis*.5)*b*kikis*pow(1.-jauh*.86,1.3)*smoothstep(0.,.05,w)*(1.-smoothstep(.985,1.,w)*.6);
   float inti=clamp(tepi*tepi*.9,0.,1.)*(1.-jauh*.7); float t=max(c.r,max(c.g,c.b)); vec3 kol=mix(c.rgb,vec3(t),inti*.38);
   if(c.a>.5) o=vec4(c.rgb*(tepi*1.6)*b*kikis*(1.-jauh*.5),clamp(s*1.25,0.,.94)); else o=vec4(kol*s,clamp(s*.82,0.,.86)); }
 else if(g==2){ /* berkas / petir */ float d=abs(v*2.-1.), s=exp(-d*d*26.)*1.7+exp(-d*5.)*.45; s*=z.y*smoothstep(0.,.06,u)*smoothstep(0.,.06,1.-u); o=vec4(mix(c.rgb,vec3(max(c.r,max(c.g,c.b))),exp(-d*d*60.))*s,0.); }
 else if(g==3){ /* retakan tanah */ float d=abs(v*2.-1.), s=smoothstep(1.,.35,d); o=vec4(c.rgb*z.y*exp(-d*d*4.)*s,s*c.a*z.z); }
 else if(g==4){ /* angin melilit */ float n=texture(derau,vec2(u*1.4-waktu*1.1+z.w,v*.8+z.w)).g, d=abs(v*2.-1.), s=smoothstep(1.,.1,d)*smoothstep(.34,.78,n)*z.y*smoothstep(0.,.16,u)*smoothstep(0.,.16,1.-u); o=vec4(c.rgb*s,s*.12); }
 else if(g==6){ /* kain */ float d=abs(v*2.-1.), a=smoothstep(1.,.78,d)*c.a*smoothstep(1.,.965,u); o=vec4(c.rgb*(.55+.6*v+.22*sin(u*8.+z.w*6.)),1.)*a; }
 else if(g==7){ /* pilar tenaga: serat cahaya yang naik */ float d=abs(v*2.-1.), n=texture(derau,vec2(u*.55-waktu*1.7+z.w,v*.62+z.w*2.)).g, m=texture(derau,vec2(u*.9-waktu*2.6,v*1.7+z.w)).g; float s=(smoothstep(.34,.92,n)*.9+smoothstep(.45,1.,m)*.7+exp(-d*d*16.)*.55)*pow(max(1.-d,0.),1.3)*pow(1.-u,1.35)*smoothstep(0.,.015,u)*z.y; o=vec4(mix(c.rgb,vec3(max(c.r,max(c.g,c.b))),exp(-d*d*30.)*.5)*s,clamp(s*.2,0.,.4)); }
 else { /* garis potong lurus */ float d=abs(v*2.-1.), a=smoothstep(0.,.42,u)*smoothstep(0.,.42,1.-u), s=(exp(-d*d*80.)*2.2+exp(-d*7.)*.5)*a*z.y; o=vec4(mix(c.rgb,vec3(max(c.r,max(c.g,c.b))),exp(-d*d*70.))*s,0.); }
 if(datar.a>0.){ float a=smoothstep(.42,.60,max(o.a,max(o.r,max(o.g,o.b))*.75)); o=vec4(datar.rgb*a,a); } }`];
  // ---------- partikel ----------
  // G = [putar, ubin, kikis, cahaya]; warna.a = 0 berarti menyala, 1 berarti pekat
  S.butir = [KEP + KAMERA + `layout(location=0) in vec2 q; layout(location=1) in vec4 A; layout(location=2) in vec4 G; layout(location=3) in vec4 C; out vec2 uv; out vec4 c; flat out vec4 g; out vec2 l; void main(){ float s=sin(G.x),k=cos(G.x); vec2 d=vec2(q.x*A.z,q.y*A.w); d=vec2(d.x*k-d.y*s,d.x*s+d.y*k); float n=floor(G.y+.5); uv=(vec2(mod(n,4.),floor(n/4.))+q*.485+.5)*.25; l=q; c=C; g=G; gl_Position=vec4(keLayar(A.xy+d),0.,1.); }`,
  KEP + `in vec2 uv; in vec4 c; flat in vec4 g; in vec2 l; uniform sampler2D atlas; uniform vec4 datar; out vec4 o; void main(){ vec4 t=texture(atlas,uv); int n=int(g.y+.5); if(n==7){ float r=length(l),e=mix(.075,.009,sqrt(clamp(g.z,0.,1.))); t.r=smoothstep(.950,.932,r)*(exp(-max(.932-r,0.)/e)+.10*exp(-max(.932-r,0.)*9.))*(.80+.20*l.y); t.g=t.r*t.r; } if(n<4){ float a=t.r*smoothstep(g.z-.32,g.z+.34,t.b+.02); vec3 k=c.rgb*mix(.5,1.25,t.g); a*=c.a; o=vec4(k*a*g.w,a); } else { float a=t.r; o=vec4(mix(c.rgb,vec3(max(c.r,max(c.g,c.b))),t.g*t.g*.72)*a*g.w,a*c.a*min(g.w,1.)); } if(o.a+o.r+o.g+o.b<.002) discard; if(datar.a>0.){ float a=n<4?0.:smoothstep(.42,.60,max(o.a,max(o.r,max(o.g,o.b))*.75)); o=vec4(datar.rgb*a,a); } }`];
  // ---------- latar: langit, gunung, siluet, dan lantai basah berperspektif ----------
  // hor = tinggi garis kaki langit di dunia, laju = [arah x, arah y, kuat], redup = [warna, seberapa gelap]
  S.latar = [LAYAR, KEP + `in vec2 uv; uniform sampler2D jauh,tengah,derau; uniform vec4 kam,redup,laju; uniform vec2 put,srg; uniform float waktu,hor,buram; uniform vec3 atas,antara,bawah,surya,dasarA,dasarB,kabut; out vec4 o;
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
vec3 langit(vec2 s){ float t=clamp(s.y*2.1,0.,1.); vec3 k=mix(bawah,antara,smoothstep(0.,.46,t)); k=mix(k,atas,smoothstep(.32,1.,t));
 float a=texture(derau,vec2(s.x*.55+waktu*.0022+.13,s.y*1.9+.2)).r, b=texture(derau,vec2(s.x*1.3-waktu*.0035,s.y*4.3+.6)).r, aw=smoothstep(.40,.86,a*.68+b*.32)*smoothstep(.02,.16,s.y); k=mix(k,mix(antara,bawah,.6)*1.1,aw*.6);
 float r=length(s-srg); return k+surya*(smoothstep(.0925,.0908,r)*(.95-.5*aw)+exp(-r*5.5)*.30+exp(-r*17.)*.22); }
vec3 pandang(float x,float y,float b){ float z=2./(kam.z*1100.),mj=pow(z,-.62),mt=pow(z,-.28); vec2 s=vec2(x,y)*pow(z,-.88)/1100.; s.x+=kam.x*.00003; vec3 k=langit(s);
 vec4 t=texture(jauh,vec2((x*mj+kam.x*.10)/1500.+.5,clamp(y*mj/375.,.002,.998)),b+buram); k=mix(k,lin(t.rgb/max(t.a,.004)),t.a);
 t=texture(tengah,vec2((x*mt+kam.x*.34)/1720.+.5,clamp(y*mt/430.,.002,.998)),b+buram); return mix(k,lin(t.rgb/max(t.a,.004)),t.a); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); vec2 w=n+kam.xy; float y=w.y-hor; vec3 k;
 if(y>0.) k=pandang(n.x,y,0.);
 else { float s=hor/max(-y,.6),X=kam.x+n.x*s; float b=texture(derau,vec2(X*.00105,s*.21)).r,c=texture(derau,vec2(X*.0042,s*.83)).r,g=texture(derau,vec2(X*.0006,s*1.6)).g; float basah=smoothstep(.40,.66,b+(c-.5)*.25);
  vec3 l=mix(dasarB,dasarA,smoothstep(.25,2.4,s))*(.66+.44*c+.2*g), m=pandang(n.x+(c-.5)*26./s,-y*1.7+(c-.5)*14./s,1.5); l=mix(l,m,mix(.16,.74,smoothstep(.55,6.,s))*mix(.30,.95,basah)); k=mix(l,kabut,(1.-exp(-max(s-1.,0.)*.28))*.6); }
 float as=texture(derau,vec2(w.x*.0005+waktu*.005,w.y*.0021-waktu*.0016)).r*.6+texture(derau,vec2(w.x*.0013-waktu*.008,w.y*.004)).r*.4; k=mix(k,kabut,exp(-abs(y)*.0165)*(.18+.82*as)*.86);
 if(redup.a>0.){ float l=dot(k,vec3(.3,.5,.2)); k=mix(k,redup.rgb*(l*1.1+.03),redup.a); }
 if(laju.z>0.){ float V=2./kam.z; vec2 q=vec2(n.x*laju.x+n.y*laju.y,-n.x*laju.y+n.y*laju.x)/V; float g=texture(derau,vec2(q.x*.22-waktu*1.9,q.y*3.1)).g,h=texture(derau,vec2(q.x*.5-waktu*3.3,q.y*8.)).g; k+=laju.z*(smoothstep(.55,.98,g)*.7+smoothstep(.62,1.,h)*.6)*mix(vec3(.8),redup.rgb*2.4+.25,.6); }
 o=vec4(k,1.); }`];
  // Bingkai benturan ala komik: garis memancar dari titik kena, dua warna saja, tampil sekejap
  S.bingkai = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 pusat; uniform vec3 dasar,garis; out vec4 o; void main(){ vec2 p=(uv-pusat.xy)*vec2(pusat.z,1.); float r=length(p),a=atan(p.y,p.x)/6.2831853; float n=texture(derau,vec2(a*2.+pusat.w,.31+pusat.w*.7)).g*.6+texture(derau,vec2(a*7.,.77+pusat.w)).g*.4, s=smoothstep(.60,.635,n+(r-.95)*.42)*smoothstep(.20,.5,r); o=vec4(mix(dasar,garis,s),1.); }`];
  // ---------- dunia lain waktu ulti ----------
  // dn = [seberapa terbuka 0..1, putaran, terang inti, miring sobekan]. Hasilnya menutupi arena lewat sobekan yang melebar
  // Dunia 1: pusaran merah tanpa lantai. Pitanya mengikuti spiral, makin ke tengah makin menyala
  S.dunia1 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 kam,dn; uniform vec2 put,pusat; out vec4 o;
vec4 tx(vec2 p,float l){ return textureLod(derau,p,l); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); float V=2./kam.z; vec2 p=(n*pow(V/1100.,-.5)+(kam.xy-pusat)*.45)/560.; p.y*=1.22; float r=length(p)+.0015,a=atan(p.y,p.x)/6.2831853,l=log(r),q=a+l*.40-dn.y*.30;
 float g1=tx(vec2(q,l*.46+dn.y*.34),.5).g,g2=tx(vec2(q*3.+.37,l*1.05+dn.y*.62),0.).g,g3=tx(vec2(q*2.+.61,l*.21+dn.y*.18),1.).r,f=exp(-r*1.25);
 vec3 k=mix(vec3(.020,.003,.010),vec3(.36,.030,.034),smoothstep(.02,.95,f*1.15+g3*.42-.12)); k=mix(k,vec3(.86,.135,.046),smoothstep(.50,.88,g1)*(.16+.84*f)*.80); k=mix(k,vec3(1.35,.44,.13),smoothstep(.74,.99,g2)*(.10+.9*f)*.52); k*=1.-smoothstep(.50,.14,g1)*.84*(1.-f*.30); k+=vec3(1.15,.30,.10)*exp(-r*r*8.)*.30*dn.z; k+=vec3(1.8,.86,.36)*smoothstep(.93,1.,g2)*smoothstep(.58,.92,g1)*.62;
 vec2 c=(n-(pusat-kam.xy))/V; float d=length(c*vec2(1.,1.15)),s=atan(c.y,c.x)/6.2831853,R=dn.x*dn.x*1.35; d+=(tx(vec2(s+log(d+.02)*.5+.2,.31),2.).r-.5)*.34*(1.-dn.x*.5); float m=smoothstep(R+.012,R-.012,d),e=(exp(-pow((d-R)*30.,2.))+exp(-abs(d-R)*9.)*.2)*(1.-smoothstep(.80,1.,dn.x))*step(.001,dn.x); o=vec4(k*m+vec3(2.1,.72,.22)*e,max(m,min(e,1.)*.6)); }`];
  // Dunia 2: air tenang, bulan raksasa, dan daratan pucat yang menggantung terbalik di langit. bulan = [x, y, jari-jari, tinggi langit-langit]
  S.dunia2 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D jauh,tengah,derau; uniform vec4 kam,dn,bulan; uniform vec2 put,pusat; uniform float waktu,hor; out vec4 o; float mj,mt;
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
vec3 langit(float x,float y,float b){ float Y=y*mj,X=x*mj+kam.x*.10,u=clamp(Y/560.,0.,1.); vec3 k=mix(vec3(.27,.145,.46),vec3(.105,.062,.275),smoothstep(0.,.34,u)); k=mix(k,vec3(.020,.012,.075),smoothstep(.26,.90,u));
 float a=texture(derau,vec2(X/2300.+waktu*.0035,Y/620.),b).r,c=texture(derau,vec2(X/900.-waktu*.006,Y/210.+.3),b).g; k+=vec3(.21,.12,.36)*smoothstep(.46,.86,a)*(.35+.65*c)*(1.-u*.6)*.7; vec2 d=(vec2(X,Y)-bulan.xy)/bulan.z; float r=length(d); k+=vec3(.46,.32,.90)*(exp(-max(r-1.,0.)*2.1)*.42+exp(-max(r-1.,0.)*10.)*.30);
 float mb=0.; vec3 q=vec3(0.); if(r<1.02){ vec2 D=d*(1.+.22*r*r); float m=texture(derau,D*.085+.46,b).r,w=texture(derau,D*.19+.18,b).b,h=texture(derau,D*.42+.61,b).r,z=sqrt(max(1.-r*r,0.)); q=vec3(.95,.87,1.14)*mix(.50,1.,smoothstep(.36,.60,m))*(.84+.30*h)*(.58+.48*z)*(1.-.20*smoothstep(.55,.90,w)*z); float ln=1.-smoothstep(.004,.034,abs(texture(derau,D*.10+vec2(.71,.07),b).r-texture(derau,D*.13+vec2(.12,.58),b).r)); q=q*(1.-.35*dn.y)+vec3(1.9,1.1,2.9)*(ln*1.3+smoothstep(.72,1.,r)*.6)*dn.y; mb=smoothstep(1.004,.988,r); if(dn.y<=0.) k=mix(k,q,mb); }
 float t=bulan.w-Y; vec4 g=texture(jauh,vec2(X/1500.+.81,clamp(t/330.,.002,.998)),b); vec3 h=lin(g.rgb/max(g.a,.004)); h=mix(vec3(.30,.23,.54),h*vec3(1.05,.95,1.5),.45)*(.55+.75*smoothstep(-40.,260.,t)); k=mix(k,h,t<0.?1.:g.a); if(dn.y>0.){ k+=vec3(.9,.55,1.6)*exp(-max(r-1.,0.)*3.2)*dn.y*.7; k=mix(k,q,mb); }
 t=bulan.w*.98+60.-y*mt; g=texture(tengah,vec2((x*mt+kam.x*.34)/1720.+.22,clamp(t/330.,.002,.998)),b); vec3 j=lin(g.rgb/max(g.a,.004)); j=mix(vec3(.17,.11,.34),j,.30)+max(j-.45,0.)*vec3(1.6,1.,.5); return mix(k,j,(t<0.?1.:g.a)*.94); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); vec2 w=n+kam.xy; float V=2./kam.z,z=V/1100.,y=w.y-hor; mj=pow(z,-.62); mt=pow(z,-.28); vec3 k;
 if(y>0.) k=langit(n.x,y,0.); else { float s=hor/max(-y,.6),X=kam.x+n.x*s,c=texture(derau,vec2(X*.0034,s*.70+waktu*.02)).r,e=texture(derau,vec2(X*.0011-waktu*.004,s*.26)).r; k=langit(n.x+(c-.5)*34./s,-y*1.25+(c-.5)*22./s,1.2)*mix(.86,.34,smoothstep(0.,150.,-y)); k+=vec3(.34,.24,.60)*smoothstep(.60,.80,c*.6+e*.5)*.30*smoothstep(0.,.8,1./s+.1); }
 k=mix(k,vec3(.46,.31,.72),exp(-abs(y)*.034)*.50);
 vec2 c=(n-(pusat-kam.xy))/V; float cs=cos(dn.w),sn=sin(dn.w),l=dot(c,vec2(-sn,cs)),p=dot(c,vec2(cs,sn)); float ge=(texture(derau,vec2(p*.9+.13,.4)).r-.5)*.16+(texture(derau,vec2(p*3.1,.7)).r-.5)*.05,R=dn.x*dn.x*.95*(1.-smoothstep(.0,1.,abs(p)*.55)*(1.-dn.x)),d=abs(l+ge*(.25+dn.x)); float m=dn.x>.995?1.:smoothstep(R+.004,R-.004,d),e=(exp(-pow((d-R)*90.,2.))*1.2+exp(-abs(d-R)*22.)*.24)*(1.-smoothstep(.72,1.,dn.x))*step(.001,dn.x); o=vec4(k*m+vec3(1.5,1.2,2.6)*e,max(m,min(e,1.)*.7)); }`];
  // Dunia 3: di atas lautan awan, planet lain turun menimpa. dn.y = sedekat apa planetnya (0..1,25)
  S.dunia3 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 kam,dn; uniform vec2 put,pusat; uniform float waktu; out vec4 o;
vec4 tx(vec2 p,float l){ return textureLod(derau,p,l); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); float V=2./kam.z,b=dn.y; vec2 q=n*pow(V/1100.,-.45), p=q+vec2(kam.x*.25,(kam.y-330.)*.42);
 float u=clamp((p.y+150.)/480.,0.,1.); vec3 k=mix(vec3(.50,.86,.74),vec3(.060,.24,.27),smoothstep(0.,.55,u)); k=mix(k,vec3(.010,.040,.075),smoothstep(.35,1.,u)); k*=.85; float bt=tx(p/420.,0.).a; k+=vec3(.7,1.,1.)*smoothstep(.985,1.,bt)*smoothstep(.45,.9,u)*.8;
 // planet
 float R=640.; vec2 C=vec2(70.,mix(250.,-10.,b)+R),d=(p-C)/R; float r=length(d),h=(r-1.)*R; vec3 pan=mix(vec3(.30,1.35,1.05),vec3(2.2,1.05,.42),smoothstep(.45,1.05,b)); k+=pan*(exp(-max(h,0.)*.020)*.42+exp(-max(h,0.)*.085)*.55)*(.55+.45*dn.z);
 if(r<1.){ float z=sqrt(max(1.-r*r,0.)); vec2 s=vec2(atan(d.x,z)*.52+waktu*.006,asin(clamp(d.y,-1.,1.))*.52); float m=tx(s*1.15+.21,1.).r,m2=tx(s*3.1+.4,1.).r,aw=tx(vec2(s.x*1.6-waktu*.004,s.y*3.4+m*.25),1.).g,t=smoothstep(.47,.53,m+(m2-.5)*.22); vec3 L=normalize(vec3(-.35,-.78,.52)); float sinar=clamp(dot(vec3(d,z),L),0.,1.); vec3 laut=mix(vec3(.012,.085,.12),vec3(.03,.26,.27),m2),darat=mix(vec3(.10,.20,.10),vec3(.40,.38,.20),smoothstep(.35,.65,m2)); vec3 w=mix(laut,darat,t)*(.22+1.25*sinar); w+=vec3(.9,1.15,1.1)*smoothstep(.56,.86,aw)*(.12+.75*sinar)*.75; w+=vec3(1.9,1.2,.45)*t*smoothstep(.90,.99,tx(s*9.,0.).a)*smoothstep(.55,.15,sinar)*.8;
  float ret=1.-smoothstep(.0,.030,abs(tx(s*2.1+.7,1.).r-tx(s*2.7+.15,1.).r)); w+=vec3(2.6,1.0,.30)*ret*smoothstep(.55,1.1,b)*.9; w+=pan*pow(r,9.)*.75; w=mix(w,k,smoothstep(-6.,0.,h)*.5); k=mix(k,w,smoothstep(1.,1.-2.5/R,r)); }
 // gesekan udara di bawah planetnya
 { float a=atan(d.x,-d.y),api=tx(vec2(a*2.4,h*.0022-waktu*.55),0.).g,api2=tx(vec2(a*5.1+.3,h*.005-waktu*.9),0.).g; k+=vec3(2.5,.95,.30)*smoothstep(.42,.9,api*.6+api2*.5)*exp(-max(h,0.)*.012)*step(0.,h)*smoothstep(.50,1.15,b)*exp(-a*a*3.)*1.3; }
 k=min(k*mix(1.,.60,smoothstep(.35,.95,b)),vec3(.98));
 // lautan awan, tiga lapis
 for(int i=0;i<3;i++){ float f=float(i),s=1.+f*.55; vec2 w=q*s*.8+vec2(kam.x*(.3+f*.25)+waktu*(5.+f*6.),(kam.y-330.)*(.45+f*.22)); float y0=-96.-f*52.,g1=tx(vec2(w.x/900.+f*.37,f*.21+waktu*.002),1.).r,g2=tx(vec2(w.x/330.+f*.6,w.y/420.+f*.3),0.).r,t=y0+(g1-.5)*150.+(g2-.5)*110.,m=smoothstep(-16.,26.,t-w.y); vec3 c=mix(vec3(.55,.98,.88),vec3(.11,.33,.36),smoothstep(0.,150.,t-w.y))*(.62+.5*g2); c=mix(c,vec3(1.5,.85,.5),smoothstep(.6,1.2,b)*.35*exp(-max(t-w.y,0.)*.02)); k=mix(k,c*(1.05-f*.20),m*(.92)); }
 // bukaannya: tertembus tegak lurus, lalu melebar ke samping
 vec2 c=(n-(pusat-kam.xy))/V; float e0=(tx(vec2(c.y*.7+.3,.2),1.).r-.5)*.34+(tx(vec2(c.y*2.6,.6),0.).r-.5)*.10,B=dn.x*dn.x*1.15,D=abs(c.x+e0*(.2+dn.x*.8)); float m=dn.x>.995?1.:smoothstep(B+.006,B-.006,D),e=(exp(-pow((D-B)*60.,2.))*1.2+exp(-abs(D-B)*14.)*.3)*(1.-smoothstep(.74,1.,dn.x))*step(.001,dn.x); o=vec4(k*m+vec3(.75,2.1,1.7)*e,max(m,min(e,1.)*.7)); }`];
  // Dunia 4: perut bumi. dn.y = jatuh sejauh apa (dinding batu lewat ke atas), dn.w = dalamnya lantai basal di bawah kaki
  S.dunia4 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 kam,dn; uniform vec2 put,pusat; uniform float waktu,hor; out vec4 o;
vec4 tx(vec2 p,float l){ return textureLod(derau,p,l); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); vec2 w=n+kam.xy; float V=2./kam.z,z=V/1100.; vec2 q=n*pow(z,-.4); float u=clamp(uv.y,0.,1.);
 // jurang jauh: uap menyala dari bawah, dan air terjun lava
 vec3 k=mix(vec3(.62,.125,.022),vec3(.055,.017,.014),smoothstep(-.05,.75,u)); float uap=tx(vec2((q.x+kam.x*.08)/1300.,q.y/700.-dn.y*.00022-waktu*.012),1.).r; k*=.55+.95*uap;
 { float X=(q.x+kam.x*.10)/900.,Y=q.y/700.+waktu*.16-dn.y*.00030; X+=(tx(vec2(Y*.45,.20),2.5).r-.5)*.15+(tx(vec2(Y*1.2,.71),2.).r-.5)*.024; float s=tx(vec2(X*1.1+.3,.37+Y*.03),2.5).r,a=tx(vec2(X*3.1+.2,Y*.75),0.).r,b=tx(vec2(X*7.,Y*1.6),0.).r,j=smoothstep(.50,.78,s+(a-.5)*.22); k+=vec3(1.55,.44,.07)*j*j*(.20+1.1*smoothstep(.38,.72,a*.65+b*.35))*(1.15-u*.75)*.70; }
 // dinding batu tiga lapis di kiri dan kanan
 for(int i=0;i<3;i++){ float f=float(i),g=.10+f*.17,s=1.+f*.55,Y=q.y*s-dn.y*g*2.4+f*310.,X=(q.x+kam.x*(.10+f*.16)); float a=tx(vec2(Y/2600.+f*.31,.21+f*.27),1.).r,b=tx(vec2(Y/820.+f*.47,.63),0.).r,c=tx(vec2(Y/210.,.13+f*.2),0.).r; float tepi=560.+f*95.-(a-.35)*760.-(b-.5)*250.-(c-.5)*46., sisi=X<0.?1.:0.; float a2=tx(vec2(Y/2400.+f*.19+.5,.77),1.).r,b2=tx(vec2(Y/760.+.33+f*.2,.42),0.).r; tepi=mix(560.+f*95.-(a2-.35)*760.-(b2-.5)*250.-(c-.5)*46.,tepi,sisi); float d=abs(X)-tepi, m=smoothstep(-1.5,1.5,d*s);
  vec2 T=vec2(X/420.,Y/420.); float r=tx(T*.8+f*.3,0.).r,l=tx(vec2(X/2300.,Y/330.+f*.2),0.).g,cel=tx(T*1.7+.4,0.).b; vec3 batu=mix(vec3(.060,.034,.028),vec3(.20,.115,.080),smoothstep(.30,.75,r*.6+l*.5))*(.55+.8*cel)*mix(1.15,.42,f*.5); batu+=vec3(1.5,.42,.075)*exp(-max(d,0.)*.030)*(.18+.55*(1.-u))*(.5+r)*(1.-f*.22); float ur=1.-smoothstep(0.,.022,abs(tx(T*.55+f*.21,0.).r-tx(T*.71+.37,0.).r)); batu+=vec3(2.3,.70,.12)*ur*(.20+.65*(1.-u))*(1.-f*.25); k=mix(k,batu,m); }
 // lantai basal dengan urat lava, naik menyambut waktu mereka sampai di dasar
 float y=w.y-(hor-dn.w); if(y<0.){ float s=(hor+dn.w*.35)/max(-y,.6),X=kam.x+n.x*s; vec2 T=vec2(X*.0016,s*.34); float r=tx(T*1.3,0.).r,ur=1.-smoothstep(0.,.030,abs(tx(T*1.1+.2,0.).r-tx(T*1.45+.55,0.).r)),b=tx(vec2(X*.0042,s*.83),0.).b; vec3 l=mix(vec3(.030,.017,.015),vec3(.105,.058,.044),r)*(.65+.6*b); float hid=.65+.35*sin(waktu*1.7+X*.01)+dn.z*.25; l+=vec3(2.5,.72,.11)*ur*hid*(.55+.45*smoothstep(.4,1.4,s)); l+=vec3(.75,.17,.03)*smoothstep(1.2,8.,s)*.8; k=mix(l,vec3(.80,.20,.035),(1.-exp(-max(s-1.4,0.)*.16))*.75); }
 k+=vec3(.95,.27,.045)*exp(-abs(y)*.020)*.40*step(dn.w,600.)*(1.-dn.w/600.);
 // bukaannya: tanah terbelah dari bawah, melebar ke atas seperti huruf V, tepinya bersudut
 vec2 c=(n-(pusat-kam.xy))/V; float t=c.y*8.+3.,j=floor(t),e0=mix(tx(vec2(j*.137,.31),0.).a,tx(vec2((j+1.)*.137,.31),0.).a,fract(t))-.5,j2=floor(t*2.7),e1=mix(tx(vec2(j2*.173,.71),0.).a,tx(vec2((j2+1.)*.173,.71),0.).a,fract(t*2.7))-.5; float B=dn.x*dn.x*1.05*(1.+c.y*1.1*(1.-dn.x)),D=abs(c.x+e0*.11*(1.-dn.x*.6)+e1*.045); float m=dn.x>.995?1.:smoothstep(B+.003,B-.003,D)*step(0.,B),e=(exp(-pow((D-B)*75.,2.))*1.3+exp(-abs(D-B)*16.)*.35)*(1.-smoothstep(.78,1.,dn.x))*step(.001,dn.x); o=vec4(k*m+vec3(2.5,.95,.16)*e,max(m,min(e,1.)*.7)); }`];
  // Dunia 5: di dalam jam raksasa. dn.y = sudut jarum detik, dn.w = seberapa beku waktunya. Bukaannya menyapu seperti jarum jam
  S.dunia5 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 kam,dn; uniform vec2 put,pusat; uniform float waktu,hor; out vec4 o;
const float PI2=6.2831853; vec4 tx(vec2 p,float l){ return textureLod(derau,p,l); }
float jarum(vec2 p,float a,float l,float w){ vec2 d=vec2(sin(a),cos(a)); float s=dot(p,d),t=abs(dot(p,vec2(d.y,-d.x))); return max(t-w*(1.-clamp(s/l,0.,1.)*.72),max(-s-l*.17,s-l)); }
float gir(vec2 p,float r,float n,float s){ float a=atan(p.y,p.x)+s,q=length(p),R=r*(1.+.07*smoothstep(-.4,.4,cos(a*n))),d=max(q-R,r*.70-q),b=mod(a,PI2/5.)-PI2/10.; d=min(d,max(abs(q*sin(b))-r*.055,q-r*.74)); d=min(d,q-r*.20); return max(d,r*.075-q); }
vec3 langit(float x,float y,float b){ float u=clamp(y/620.,0.,1.),A=dn.y; vec3 k=mix(vec3(.30,.135,.185),vec3(.105,.036,.080),smoothstep(0.,.42,u)); k=mix(k,vec3(.030,.011,.034),smoothstep(.34,1.,u)); float n=tx(vec2(x/1500.+waktu*.002,y/700.),1.).r; k*=.72+.56*n; vec2 p=vec2(x,y);
 vec3 g=k*.46; float d=gir(p-vec2(-520.,150.),230.,22.,A*.10); k=mix(k,g,smoothstep(b,-b,d)*.75); d=gir(p-vec2(505.,330.),185.,18.,-A*.14+.2); k=mix(k,g*1.15,smoothstep(b,-b,d)*.75); d=gir(p-vec2(-330.,430.),120.,13.,-A*.21); k=mix(k,g*1.4,smoothstep(b,-b,d)*.75); d=gir(p-vec2(690.,70.),150.,15.,A*.17); k=mix(k,g*.85,smoothstep(b,-b,d)*.8); d=gir(p-vec2(300.,560.),150.,15.,A*.12); k=mix(k,g*1.5,smoothstep(b,-b,d)*.7);
 vec2 q=p-vec2(0.,262.); float r=length(q),R=212.; k+=vec3(.60,.24,.30)*exp(-max(r-R,0.)*.0095)*.22*dn.z; float s=atan(q.x,q.y)/PI2;
 vec3 m=mix(vec3(.50,.385,.335),vec3(.27,.175,.170),smoothstep(.2,1.,r/R))*(.86+.28*tx(q/900.+.4,1.).r); float t1=abs(fract(s*12.+.5)-.5)/12.*PI2*r,t2=abs(fract(s*60.+.5)-.5)/60.*PI2*r; vec3 T=vec3(.075,.018,.050); m=mix(m,T,smoothstep(b,-b,max(t1-4.6,max(R*.76-r,r-R*.90)))); m=mix(m,T,smoothstep(b,-b,max(t2-1.3,max(R*.84-r,r-R*.90)))*.75); m=mix(m,T,smoothstep(b,-b,abs(r-R*.70)-.9)*.5);
 { float g2=gir(q-vec2(0.,-R*.36),R*.20,12.,A*.5); m=mix(m,m*.60,smoothstep(b,-b,g2)); } m=mix(m,T,smoothstep(b,-b,jarum(q,A/60.+5.25,R*.46,8.5))); m=mix(m,T,smoothstep(b,-b,jarum(q,A/12.+.55,R*.68,6.5)));
 float js=jarum(q,A,R*.84,3.2); vec3 nyala=vec3(2.4,.36,1.15); float F=dn.w; k=mix(k,vec3(dot(k,vec3(.3,.5,.2)))*vec3(.80,.90,1.12),F*.92); m=mix(m,vec3(dot(m,vec3(.3,.5,.2)))*vec3(.86,.94,1.10),F*.92); m=mix(m,nyala*(.42+.3*F),smoothstep(b,-b,js)); m+=nyala*exp(-max(js,0.)*.10)*F*.22; m=mix(m,T,smoothstep(b,-b,r-11.));
 k=mix(k,m,smoothstep(b,-b,r-R)); float rg=abs(r-R*1.02); vec3 lg=mix(vec3(.30,.145,.085),vec3(.17,.18,.22),F); lg*=.7+.9*smoothstep(-1.,1.,q.y/R-q.x/R*.5); k=mix(k,lg,smoothstep(b,-b,rg-9.)); return k; }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); vec2 w=n+kam.xy; float V=2./kam.z,z=V/1100.,y=w.y-hor,mj=pow(z,-.55),b=1.1*max(1.,z*mj); vec3 k;
 if(y>0.) k=langit(n.x*mj+kam.x*.12,y*mj,b); else { float s=hor/max(-y,.6),X=kam.x+n.x*s; vec3 c=langit(n.x*mj+kam.x*.12,-y*mj*1.3,9.+(-y)*.10); vec3 l=mix(vec3(.060,.022,.038),vec3(.042,.045,.058),dn.w); vec2 q=vec2(X,(s-1.)*330.-150.); float r=length(q),h=1.6*s*V/1100.+.6,sd=atan(q.x,q.y)/PI2; float g=smoothstep(h,0.,abs(r-300.)-2.)+smoothstep(h,0.,abs(r-330.)-1.)*.6+smoothstep(h,0.,abs(r-560.)-2.)*.8; g+=smoothstep(h,0.,abs(fract(sd*12.+.5)-.5)/12.*PI2*r-2.)*step(330.,r)*step(r,560.)*.8; g+=smoothstep(h,0.,abs(fract(sd*60.+.5)-.5)/60.*PI2*r-1.)*step(300.,r)*step(r,330.)*.7; g*=exp(-max(s-1.,0.)*.22); k=l*(.7+.6*tx(vec2(X/1300.,s*.3),1.).r)+c*mix(.52,.22,smoothstep(0.,170.,-y)); k+=mix(vec3(.62,.16,.33),vec3(.34,.40,.52),dn.w)*g*.55; }
 k=mix(k,mix(vec3(.36,.18,.22),vec3(.24,.27,.33),dn.w),exp(-abs(y)*.05)*.45);
 vec2 c=(n-(pusat-kam.xy))/V; float r=length(c),a=fract(atan(c.x,c.y)/PI2+1.),d=dn.x*1.02-a; float m=dn.x>.995?1.:smoothstep(-.0015,.0015,d),jr=max(r*abs(sin(clamp(d*PI2,-1.57,1.57))),0.)+step(.25,abs(d))*9.,ja=abs(c.x)+step(c.y,0.)*9.,e=((exp(-jr*150.)*1.4+exp(-jr*26.)*.35)+(exp(-ja*170.)+exp(-ja*30.)*.2)*step(.01,dn.x))*(1.-smoothstep(.90,1.,dn.x))*step(.001,dn.x); e+=exp(-r*30.)*(1.-smoothstep(.6,1.,dn.x))*step(.001,dn.x); o=vec4(k*m+vec3(2.6,.9,1.6)*e,max(m,min(e,1.)*.7)); }`];
  // Dunia 6: empat dunia yang saling merobek. dn.y = nomor dunia (pecahan = lebar robekannya), dn.w = geseran karena diseret
  S.dunia6 = [LAYAR, KEP + `in vec2 uv; uniform sampler2D derau; uniform vec4 kam,dn; uniform vec2 put,pusat; uniform float waktu,hor; out vec4 o;
const float PI2=6.2831853; vec4 tx(vec2 p,float l){ return textureLod(derau,p,l); } float hs(float n){ return fract(sin(n*127.1)*43758.5453); }
float rantai(vec2 p,float L){ float a=mod(p.x+L,L*2.)-L,b=mod(p.x,L*2.)-L,d=abs(length(vec2(max(abs(a)-L*.36,0.),p.y))-L*.42)-L*.13,e=length(vec2(max(abs(b)-L*.50,0.),p.y))-L*.15; return min(d,e); }
vec2 pt(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(p.x*c+p.y*s,-p.x*s+p.y*c); }
vec3 kota(float x,float y,float b){ float u=clamp(y/620.,0.,1.); vec3 k=mix(vec3(.34,.19,.36),vec3(.105,.060,.180),abs(u-.45)*1.7); k*=.8+.4*tx(vec2(x/1300.,y/600.),1.).r;
 for(int j=0;j<3;j++){ float f=float(j),w=50.+f*26.,X=x*(.7+.22*f)+f*77.+300.,c=floor(X/w),q=X-c*w; float gd=abs(q-w*.5)-w*(.34+.1*hs(c+f*9.)); vec3 g=mix(vec3(.21,.115,.26),vec3(.030,.018,.055),f*.5);
  for(int s=0;s<2;s++){ float Y=s==0?y:470.-y,h1=hs(c*1.7+f*13.+float(s)*5.),H=(.16+.62*h1*h1)*(330.-f*62.),d=min(max(gd,Y-H),max(abs(q-w*.5)-1.2,Y-H-26.*h1)); vec2 e=vec2(q/7.5,Y/11.),z=fract(e)-.5; float n=step(.66,hs(floor(e.x)+floor(e.y)*7.3+c*3.1+f))*step(abs(z.x),.26)*step(abs(z.y),.22)*step(9.,H-Y)*step(gd,-4.)*step(12.,Y); vec3 m=g+vec3(1.,.62,.26)*n*(.20+.24*f)*smoothstep(3.4,1.,b); k=mix(k,m,smoothstep(b,-b,d)); } } return k; }
vec3 laut(float x,float y,float b){ float u=clamp(y/620.,0.,1.); vec3 k=mix(vec3(.012,.105,.135),vec3(.075,.40,.42),pow(u,1.3)); float r=tx(vec2((x+y*.42)/760.+waktu*.004,.31),2.).r*tx(vec2((x+y*.5)/310.-waktu*.006,.73),2.).r; k+=vec3(.20,.52,.46)*smoothstep(.16,.42,r)*u*.8; k*=.84+.32*tx(vec2(x/900.-waktu*.002,y/500.),1.).r;
 vec2 p=vec2(x-120.+sin(waktu*.13)*60.,y-272.-sin(waktu*.4)*10.); float t=clamp((p.x+210.)/400.,0.,1.),h=74.*pow(sin(3.14159*pow(t,.62)),.9)+3.,d=max(abs(p.y+18.*t)-h,abs(p.x+10.)-200.); vec2 e=pt(p-vec2(-226.,6.),.5),e2=pt(p-vec2(-226.,6.),-.6); d=min(d,min(length(e*vec2(.42,1.6))-22.,length(e2*vec2(.42,1.6))-22.)); d=min(d,length(pt(p-vec2(40.,-70.),.9)*vec2(.44,1.5))-24.); k=mix(k,vec3(.014,.115,.150)*(1.+.7*smoothstep(-40.,60.,p.y)),smoothstep(b*2.,-b*2.,d)*.86); k=mix(k,vec3(.5,.8,.7),smoothstep(b,-b,length(p-vec2(138.,2.))-3.2)*.8);
 for(int j=0;j<7;j++){ float f=float(j),c=(hs(f+3.)-.5)*1500.,H=110.+190.*hs(f+8.),g=sin(y*.017+waktu*.8+f)*(6.+y*.09); d=max(abs(x-c-g)-(9.*(1.-y/H)+1.5)*(1.+.7*sin(y*.13+f)),y-H); k=mix(k,vec3(.010,.075,.072),smoothstep(b,-b,d)*.9); } return k; }
vec3 gurun(float x,float y,float b){ float u=clamp(y/620.,0.,1.); vec3 k=mix(vec3(.70,.37,.155),vec3(.235,.085,.085),smoothstep(0.,.85,u)); k*=.8+.4*tx(vec2(x/1500.+waktu*.003,y/330.),1.).r; float r=length(vec2(x+190.,y-330.)),r2=length(vec2(x-150.,y-430.)); k+=vec3(.6,.30,.10)*exp(-max(r-78.,0.)*.014)*.5; k=mix(k,vec3(.98,.70,.34),smoothstep(b,-b,r-78.)); k=mix(k,vec3(.86,.42,.22),smoothstep(b,-b,r2-34.));
 float g=y-46.-26.*sin(x*.0062+1.)-10.*sin(x*.017); k=mix(k,vec3(.34,.145,.075),smoothstep(b,-b,g)); for(int j=0;j<6;j++){ float f=float(j),X=x-(-400.+f*(118.+f*7.)),R=104.+f*15.; vec2 p=vec2(X,(y+26.)*.60); float q=length(p),a=abs(atan(p.x,p.y)),d=abs(q-R)-(9.+f*1.1)*(1.-.62*smoothstep(.1,1.7,a)); k=mix(k,mix(vec3(.21,.095,.060),vec3(.62,.36,.19),smoothstep(-1.1,1.1,(q-R)/9.*.8-p.x/q*.7))*(.72+.06*f),smoothstep(b,-b,d)); }
 g=y-16.-14.*sin(x*.009+2.6); return mix(k,vec3(.185,.075,.045),smoothstep(b,-b,g)); }
vec3 hampa(float x,float y,float b){ float u=clamp(y/620.,0.,1.); vec3 k=mix(vec3(.040,.066,.046),vec3(.010,.019,.020),smoothstep(0.,.55,u)); k*=.45+1.1*tx(vec2(x/1200.+waktu*.002,y/700.-waktu*.001),1.).r; vec2 p=vec2(x,y-300.); float r=length(p); k+=vec3(.42,.85,.12)*(exp(-abs(r-168.)*.050)*.40+exp(-max(r-168.,0.)*.016)*.085); k=mix(k,vec3(.006,.012,.007),smoothstep(b*2.,-b*2.,r-164.));
 for(int j=0;j<4;j++){ float f=float(j); vec2 c=vec2(j==0?-430.:j==1?400.:j==2?-250.:560.,j==0?300.:j==1?400.:j==2?470.:210.)+vec2(0.,sin(waktu*.5+f*2.)*9.),q=pt(vec2(x,y)-c,.35+f*1.3+waktu*.03); float s=j<2?74.:48.,d=max(abs(q.x)*.94+abs(q.y)*.52,abs(q.y)*.93-abs(q.x)*.12)-s; vec3 m=j==0?vec3(.34,.17,.40)*(.7+.6*q.y/s):j==1?vec3(.06,.36,.38)*(1.+.5*q.y/s):j==2?vec3(.68,.36,.15)*(1.-.4*q.y/s):vec3(.30,.17,.40); m*=.75+.5*tx(q/260.,1.).r; k=mix(k,m*.8,smoothstep(b,-b,d)); k+=vec3(.6,1.1,.3)*smoothstep(3.4,0.,abs(d))*.34; }
 for(int j=0;j<5;j++){ float f=float(j); vec2 q=pt(vec2(x,y)-vec2((f-2.)*230.,310.+40.*sin(f*2.1)),j==0?1.05:j==1?2.25:j==2?.42:j==3?1.95:-.62); float L=13.+f*4.6,d=rantai(q+vec2(dn.w*(j%2==0?1.6:-1.2)*(.5+f*.2)+f*31.,0.),L); vec3 m=mix(vec3(.070,.098,.066),vec3(.008,.012,.010),f*.25)*(1.+1.1*smoothstep(-L*.4,L*.5,q.y)); k=mix(k,m,smoothstep(b,-b,d)); } return k; }
vec3 dunia(int i,float x,float y,float b){ return i==0?hampa(x,y,b):i==1?kota(x+dn.w*2.,y,b):i==2?laut(x+dn.w,y,b):gurun(x+dn.w,y,b); }
void main(){ vec2 n=(uv*2.-1.)/kam.zw; n=vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x); vec2 w=n+kam.xy; float V=2./kam.z,z=V/1100.,y=w.y-hor,mj=pow(z,-.55),b=1.1*max(1.,z*mj);
 vec2 c=(n-(pusat-kam.xy))/V; float r=length(c),a=atan(c.x,c.y),gr=tx(vec2(a/PI2*3.,.17),1.).r-.5+(tx(vec2(a/PI2*11.,.61),0.).r-.5)*.45; int i=int(dn.y+.0005); float f=dn.y-float(i),e=0.; if(f>.002&&i<3){ float R=f*1.55,d=r*(1.-gr*.75)-R; if(d<0.) i++; e+=exp(-abs(d)*70.)*1.5+exp(-abs(d)*13.)*.28*(1.-f); }
 vec3 k,T=i==0?vec3(.040,.066,.040):i==1?vec3(.26,.15,.30):i==2?vec3(.05,.24,.26):vec3(.46,.235,.10);
 if(y>0.) k=dunia(i,n.x*mj+kam.x*.14,y*mj,b); else { float s=hor/max(-y,.6),X=kam.x+n.x*s; vec3 m=dunia(i,n.x*mj+kam.x*.14,-y*mj*1.3,8.+(-y)*.09); vec2 q=vec2(X,(s-1.)*330.-150.); float l=length(q),h=1.6*s*V/1100.+.6,g=smoothstep(h,0.,abs(l-300.)-2.)+smoothstep(h,0.,abs(l-560.)-2.)*.7; float j=rantai(vec2(atan(q.x,q.y)*330.,l-330.),13.); g+=smoothstep(h*1.6,-h,j)*.55; g*=exp(-max(s-1.,0.)*.22); k=T*.40*(.6+.7*tx(vec2((X+dn.w*2.)/1100.,s*.3),1.).r)+m*mix(.46,.18,smoothstep(0.,170.,-y))+(T*1.5+vec3(.05,.10,.01))*g*.5; }
 k=mix(k,T*1.5,exp(-abs(y)*.05)*.42);
 float d=r*(1.-gr*.75)-dn.x*1.75,m=dn.x>.995?1.:smoothstep(.004,-.004,d); if(dn.x<.995) e+=(exp(-abs(d)*75.)*1.6+exp(-abs(d)*13.)*.35)*(1.-smoothstep(.85,1.,dn.x)); o=vec4(k*m+vec3(1.5,2.6,.7)*e,max(m,min(e,1.)*.7)); }`];
  // Layar pecah seperti kaca: foto layar terakhir dipotong jadi serpihan segitiga. u = waktu sesudah pecah, retak = sejauh apa garis retaknya sudah menjalar
  S.kaca = [KEP + `layout(location=0) in vec2 p; layout(location=1) in vec2 c; layout(location=2) in vec3 r; layout(location=3) in vec3 b; uniform float u,asp; uniform vec2 pusat; out vec2 uv; out vec3 br; out float t; out float ki; out float j; out float te;
void main(){ vec2 A=vec2(asp,1.),q=(c-pusat)*A; j=length((p-pusat)*A); t=max(0.,u-length(q)*.16-r.x*.10); float s=1.+t*(.5+1.5*r.y),q1=t*(r.z-.5)*6.,q2=t*(r.x-.35)*8.,ax=r.y*6.283; vec2 l=(p-c)*A,e=vec2(cos(ax),sin(ax)),f=vec2(-e.y,e.x); l=e*dot(l,e)+f*dot(l,f)*cos(q2); float cs=cos(q1),sn=sin(q1); l=vec2(l.x*cs-l.y*sn,l.x*sn+l.y*cs)*s; vec2 d=q/max(length(q),.02); q=q*(1.+t*(.8+r.y*1.3))+d*t*(.15+.3*r.z)-vec2(0.,t*t*1.35)+l; ki=t>0.?pow(abs(sin(q2+ax)),14.):0.; te=mix(1.,.42+.75*r.y,smoothstep(0.,.10,t)); uv=p; br=b; gl_Position=vec4((q/A+pusat)*2.-1.,0.,1.); }`,
  KEP + `in vec2 uv; in vec3 br; in float t; in float ki; in float j; in float te; uniform sampler2D foto; uniform float retak; uniform vec3 warna; out vec4 o; void main(){ float e=min(br.x,min(br.y,br.z)),w=max(fwidth(e),.0001),g=1.-smoothstep(w*.4,w*1.7,e),h=exp(-e*22.)*.35,m=smoothstep(retak,retak-.10,j); vec2 d=vec2(br.x-br.y,br.z-br.x)*.012*m; vec3 k=texture(foto,clamp(uv+d,.001,.999)).rgb; k=mix(k,k*k*1.05,.7*m)*te; k+=(g*.75+h*step(.0001,t)*.55+h*.22)*m*warna+ki*warna*.32; float a=1.-smoothstep(.62,1.05,t); o=vec4(k*a,a); }`];
  // ---------- cahaya berpendar ----------
  S.turun = [LAYAR, KEP + `in vec2 uv; uniform sampler2D g; uniform vec2 ts; uniform float ambang; out vec4 o; vec3 s(vec2 d){ return min(texture(g,uv+d*ts).rgb,vec3(24.)); }
void main(){ vec3 a=s(vec2(0.))*.5; a+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; if(ambang>0.){ float l=max(a.r,max(a.g,a.b)), k=clamp(l-ambang+.35,0.,.7); k=k*k/1.4; a*=max(l-ambang,k)/max(l,.0001); } o=vec4(a,1.); }`];
  S.naik = [LAYAR, KEP + `in vec2 uv; uniform sampler2D g; uniform vec2 ts; uniform float kuat; out vec4 o; void main(){ vec3 a=texture(g,uv).rgb*.25; a+=(texture(g,uv+vec2(ts.x,0.)).rgb+texture(g,uv-vec2(ts.x,0.)).rgb+texture(g,uv+vec2(0.,ts.y)).rgb+texture(g,uv-vec2(0.,ts.y)).rgb)*.125; a+=(texture(g,uv+ts).rgb+texture(g,uv-ts).rgb+texture(g,uv+vec2(ts.x,-ts.y)).rgb+texture(g,uv+vec2(-ts.x,ts.y)).rgb)*.0625; o=vec4(a*kuat,1.); }`];
  S.riak = [KEP + KAMERA + `layout(location=0) in vec2 q; layout(location=1) in vec4 A; layout(location=2) in vec4 B; out vec2 l; flat out vec4 b; void main(){ l=q; b=B; gl_Position=vec4(keLayar(A.xy+q*A.zw),0.,1.); }`,
  KEP + `in vec2 l; flat in vec4 b; out vec4 o; void main(){ float d=length(l); if(d>1.) discard; float r=(d-b.y)/b.z, s=exp(-r*r)*smoothstep(1.,.86,d); o=vec4(l/max(d,.01)*s*b.x,0.,1.); }`];
  // ---------- gabungan akhir ----------
  // fx = [warna pecah, pendar, kejenuhan, bingkai benturan], kabur = [pusat, kuat], belah = [arah, geser], belah2 = [terang garis, , pusat]
  S.akhir = [LAYAR, KEP + `in vec2 uv; uniform sampler2D adegan,pendar,riak,derau; uniform vec4 kam,fx,kabur,belah,belah2; uniform vec2 put,ukuran; uniform vec3 kilat,rona; uniform float waktu,mutuRiak,cermin,hor,kaca; out vec4 o;
vec2 dunia(vec2 u){ vec2 n=(u*2.-1.)/kam.zw; return vec2(n.x*put.x+n.y*put.y,-n.x*put.y+n.y*put.x)+kam.xy; }
vec2 layar(vec2 p){ p-=kam.xy; return vec2(p.x*put.x-p.y*put.y,p.x*put.y+p.y*put.x)*kam.zw*.5+.5; }
vec3 ambil(vec2 u){ return texture(adegan,clamp(u,.001,.999)).rgb; }
vec3 padat(vec3 x){ x*=.92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=uv; float asp=ukuran.x/ukuran.y,dg=0.; if(fx.w>0.){ o=vec4(ambil(uv),1.); return; }
 if(belah.w>0.||belah2.x>0.){ vec2 p=(u-.5)*vec2(asp,1.)-belah2.zw; dg=dot(p,vec2(-belah.y,belah.x)); u-=belah.xy*(dg>0.?1.:-1.)*belah.w*vec2(1./asp,1.); }
 vec2 g=vec2(0.); if(mutuRiak>0.) g=texture(riak,u).rg; u+=g*vec2(1./asp,1.);
 vec2 arah=u-kabur.xy; vec3 k; float ca=fx.x*(.35+dot(arah,arah)*2.4)+length(g)*.4;
 if(kabur.z>.003){ k=vec3(0.); float j=texture(derau,uv*ukuran/512.).a; for(int i=0;i<9;i++) k+=ambil(u-arah*kabur.z*(float(i)+j)/9.); k/=9.; }
 else if(ca>.0004) k=vec3(ambil(u+arah*ca).r,ambil(u).g,ambil(u-arah*ca).b); else k=ambil(u);
 vec2 w=dunia(u); if(cermin>0.&&w.y<0.){ float d=-w.y,s=hor/(hor+d),X=kam.x+(w.x-kam.x)*s; float b=texture(derau,vec2(X*.00105,s*.21)).r,c=texture(derau,vec2(X*.0042,s*.83)).r,basah=smoothstep(.40,.66,b+(c-.5)*.25); vec2 m=layar(vec2(w.x+(c-.5)*d*.26,d*1.05+1.)),t=(1.+d*.03)*1.3/ukuran; vec3 a=ambil(m)*.34+ambil(m+t)*.22+ambil(m-t)*.22+ambil(m+vec2(t.x,-t.y))*.22; k=mix(k,a,cermin*mix(mix(.58,.05,smoothstep(0.,210.,d))*mix(.40,1.,basah),.80*mix(1.,.30,smoothstep(0.,240.,d)),kaca)*smoothstep(1.,.9,m.y)); }
 k+=texture(pendar,u).rgb*fx.y; float l=dot(k,vec3(.25,.6,.15)); k=mix(vec3(l)*rona,k,fx.z);
 k*=1.-smoothstep(.38,1.2,length((uv-.5)*vec2(1.2,1.1)))*.58; k+=kilat; k=pow(padat(k),vec3(.4545));
 if(belah2.x>0.){ float t=abs(dg)*ukuran.y; k+=belah2.x*(exp(-t*t*.10)*1.5+exp(-t*.05)*.34)*vec3(.80,.9,1.); }
 k+=(texture(derau,uv*ukuran/512.+fract(waktu*7.)).a-.5)*.024; o=vec4(k,1.); }`];
  // ---------- bahan yang dibuat sekali di awal ----------
  S.bikinDerau = [LAYAR, KEP + DERAU + `in vec2 uv; out vec4 o; void main(){ vec2 p=uv*8.; float a=fbm(p,8), w=fbm(p+vec2(3.7,9.1)+a*0.,8); float r=smoothstep(.18,.82,a); float serat=fbm(vec2(uv.x*4.,uv.y*32.),4)*.0; float s=0.,q=.5; vec2 t=vec2(uv.x*4.,uv.y*32.); int per=4; for(int i=0;i<4;i++){ ivec2 pp=ivec2(per,per*8); vec2 f=fract(t); ivec2 c=ivec2(floor(t)); f=f*f*(3.-2.*f); float x=float(0); ivec2 a0=((c%pp)+pp)%pp,b0=(((c+1)%pp)+pp)%pp; x=mix(mix(hash(a0+i*131),hash(ivec2(b0.x,a0.y)+i*131),f.x),mix(hash(ivec2(a0.x,b0.y)+i*131),hash(b0+i*131),f.x),f.y); s+=q*x; q*=.5; t*=2.; per*=2; } o=vec4(r,smoothstep(.2,.8,s/.94),clamp(1.-sel(uv*10.,10)*.9,0.,1.),hash(ivec2(gl_FragCoord.xy)+977)); }`];
  // Satu baris gambar = satu program, supaya dirakit berbarengan dan halamannya cepat terbuka
  for (let baris = 0; baris < 4; baris++) S['bikinAtlas' + baris] = [LAYAR, KEP + `
#define BARIS ${baris}
` + DERAU + `in vec2 uv; out vec4 o; void main(){ vec2 g=uv*4.; int n=int(floor(g.x))+4*int(floor(g.y)); vec2 p=fract(g)*2.-1.; float r=length(p); vec4 k=vec4(0.);
#if BARIS==0
 { float s=float(n)*13.7; vec2 q=p*1.7+s; vec2 w=vec2(fbm(q*1.6+3.1,64),fbm(q*1.6+17.3,64))-.5; float a=fbm(q*1.5+w*1.7,64), b=fbm(q*2.1+w*1.3+5.,64); float bulat=1.-smoothstep(.18,.93,r+(a-.5)*.75); float d=clamp(bulat*(.35+1.1*a),0.,1.); float e=.03; float a2=fbm((q+vec2(-e,-e)*2.2)*1.5+w*1.7,64); float cahaya=clamp(.5+(a-a2)*7.+p.y*.25,0.,1.); k=vec4(d,cahaya,clamp(b*.75+bulat*.38,0.,1.),1.); }
#elif BARIS==1
 if(n==4){ k=vec4(exp(-r*r*5.)*smoothstep(1.,.7,r),exp(-r*r*22.),0.,1.); }
 else if(n==5){ float x=abs(p.x),y=abs(p.y); float s=exp(-y*34.)*exp(-x*3.4)+exp(-x*34.)*exp(-y*3.4); vec2 d=abs(vec2(p.x+p.y,p.x-p.y))*.7071; s+=(exp(-d.x*44.)*exp(-d.y*7.)+exp(-d.y*44.)*exp(-d.x*7.))*.6; s+=exp(-r*r*70.)*1.4+exp(-r*8.)*.22; s*=smoothstep(1.,.6,r); k=vec4(clamp(s,0.,1.),clamp(exp(-r*r*46.)+s*.55,0.,1.),0.,1.); }
 else if(n==6){ float y=abs(p.y)/max(.02,1.-pow(abs(p.x),1.7)*.96); float s=exp(-y*y*7.)*smoothstep(1.,.2,abs(p.x)); k=vec4(s,exp(-y*y*20.)*smoothstep(1.,.3,abs(p.x)),0.,1.); }
 else if(n==7){ float d=abs(r-.84); float s=exp(-d*d*1500.)+exp(-d*22.)*.32*smoothstep(.1,.84,r); k=vec4(s*smoothstep(1.,.965,r),exp(-d*d*4000.),0.,1.); }
#elif BARIS==2
 if(n==8||n==9){ vec2 q=vec2(p.x*1.1,p.y); float s=float(n)*7.1; float w=fbm(vec2(q.x*1.7+s,q.y*1.5-s),64)-.5; q.x+=w*.95*(q.y+1.)*.6; float t=(q.y+1.)*.5; float l=.52*pow(1.-t,.7)*smoothstep(0.,.16,t)+.02; float d=abs(q.x)/l; float a=smoothstep(1.,.15,d)*smoothstep(1.,.55,t+fbm(q*3.+s,64)*.35); k=vec4(a,a*a*smoothstep(.8,.1,t),0.,1.); }
 else if(n==10){ float a=atan(p.y,p.x); float f=.40+.22*fbm(vec2(a*1.9+20.,4.),64)+.24*pow(vn(vec2(a*3.2+20.,9.),64),3.); float s=smoothstep(f,f-.05,r); for(int i=0;i<7;i++){ float t=hash(ivec2(i,3))*6.283; vec2 c=vec2(cos(t),sin(t))*(.62+.24*hash(ivec2(i,5))); s=max(s,smoothstep(.02,.0,length(p-c)-.02-.055*hash(ivec2(i,8)))); } k=vec4(s,0.,0.,1.); }
 else if(n==11){ vec2 q=abs(p); float d=q.x*.8+q.y*.42-.36; d=max(d,p.y*.8+p.x*.5-.5); k=vec4(smoothstep(.02,-.02,d),smoothstep(-.3,.4,p.y+p.x)*.7,0.,1.); }
#else
 if(n==12){ vec2 q=p; q.x*=1.9; float d=length(vec2(q.x,abs(q.y)*.72))-.52+q.y*q.y*.16; k=vec4(smoothstep(.03,-.03,d),.25+.3*p.x,0.,1.); }
 else if(n==13){ float a=atan(p.y,p.x); float s=0.; for(int i=0;i<2;i++){ float m=i==0?17.:29.; float c=floor((a/6.28318+.5)*m), f=abs(fract((a/6.28318+.5)*m)-.5)*2.; float h=hash(ivec2(int(c),i*7+1)); float pj=.42+.55*h; s+=smoothstep(1.,.2,f/(.75*(1.-r/pj)+.02))*step(r,pj)*smoothstep(.10,.26,r)*(.4+.6*h); } k=vec4(clamp(s,0.,1.)*smoothstep(1.,.5,r),clamp(s*.5,0.,1.),0.,1.); }
 else if(n==14){ float d=abs(r-.7); float a=atan(p.y,p.x); float n1=fbm(vec2(a*2.5+20.,r*5.),64); float s=exp(-d*d*60.)*smoothstep(.35,.7,n1)*1.3; k=vec4(clamp(s,0.,1.)*smoothstep(1.,.9,r),clamp(exp(-d*d*300.)*n1,0.,1.),0.,1.); }
 else { float d=r-.5; k=vec4(smoothstep(.02,-.02,d),0.,0.,1.); }
#endif
 o=k; }`];

  // Gunung berlapis, makin jauh makin pudar. w0..w3 dan kabut dalam sRGB
  S.bikinJauh = [LAYAR, KEP + DERAU + `in vec2 uv; uniform vec3 w0,w1,w2,w3,kabut; out vec4 o;
float punggung(float x,float s,int per){ float a=.5,h=0.,t=0.,f=float(per); for(int i=0;i<7;i++){ float n=1.-abs(vn(vec2(x*f,s+float(i)*3.),per)*2.-1.); h+=a*n*n; t+=a; a*=i<2?.52:.44; f*=2.; per*=2; } return h/t; }
void main(){ vec4 k=vec4(0.); float y=uv.y; for(int i=0;i<4;i++){ float q=float(i); int per=3+i*2; float b=.30-.085*q,t=.62-.125*q,h=b+t*pow(punggung(uv.x,2.+q*11.,per),1.25+.1*q)*(.62+.38*vn(vec2(uv.x*float(per),40.+q),per)); float a=smoothstep(h+.003,h-.003,y),d=clamp((h-y)/(.30-.035*q),0.,1.); vec3 c=i==0?w0:i==1?w1:i==2?w2:w3;
  float g=fbm(vec2(uv.x*64.+y*(i%2==0?22.:-22.),y*10.+q*7.),64); c*=1.+(g-.5)*(.30+.05*q)*(1.-d*.6); c=mix(c,kabut,smoothstep(0.,1.,d)*.92); k=mix(k,vec4(c,1.),a); } o=k; }`];

  let g, hdr = false, segi, segiB;
  // Dirakit berbarengan: semua perintahnya dikirim dulu, hasilnya baru ditanya waktu programnya pertama kali dipakai
  function buatProgram(nama) {
    const [v, f] = S[nama], p = g.createProgram(), H = [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); return h; }); g.linkProgram(p); let u = null;
    return { p, nama, get u() { if (u) return u; u = {}; if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) console.error('program ' + nama + ': ' + H.map(h => g.getShaderInfoLog(h)).join(' ') + g.getProgramInfoLog(p)); const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); } return u; } };
  }
  function tekstur(w, h, o = {}) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); const f = o.hdr && hdr ? [g.RGBA16F, g.RGBA, g.HALF_FLOAT] : [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE]; if (o.data) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pra); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, o.data); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else g.texImage2D(g.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], null); const m = o.mip; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, m ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, o.ulang ? g.REPEAT : o.cermin ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, o.ulang ? g.REPEAT : g.CLAMP_TO_EDGE); return t; }
  function kanvas(w, h, o = {}) { const t = tekstur(w, h, o), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  function buang(k) { if (k) { g.deleteTexture(k.t); g.deleteFramebuffer(k.f); } }
  function mulai(c) { g = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!g) return null; hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('OES_texture_float_linear'); if (hdr) { const k = kanvas(4, 4, { hdr: true }); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) hdr = false; buang(k); } segi = g.createVertexArray(); g.bindVertexArray(segi); segiB = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, segiB); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindVertexArray(null); return g; }
  function layarPenuh() { g.bindVertexArray(segi); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  function pasang(p, unit, t, nama) { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(p.u[nama], unit); }
  return { S, KEP, LAYAR, DERAU, KAMERA, mulai, buatProgram, tekstur, kanvas, buang, layarPenuh, pasang, get g() { return g; }, get hdr() { return hdr; }, get segiB() { return segiB; } };
})();
