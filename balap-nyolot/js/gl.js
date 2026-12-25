// Semua shader dan pasca-proses. Satu bahan "dunia" dipakai tanah, bangunan, dan batu, supaya satu petak cukup satu kali gambar.
const Gl = (() => {
  const { RawShaderMaterial, GLSL3, Vector2, Vector3, Vector4, Matrix4, Color } = THREE;
  // Dipakai bersama semua bahan. Warna sudah linear
  const U = { uKam: { value: new Vector3() }, uSurya: { value: new Vector3(0, 1, 0) }, uCahaya: { value: new Color() }, uLangitA: { value: new Color() }, uLangitB: { value: new Color() }, uLangitC: { value: new Color() }, uBumi: { value: new Color() }, uKabut: { value: new Vector4(.0004, .006, 0, 0) }, uPendar: { value: new Color() }, uAlb: { value: null }, uNor: { value: null }, uPeta: { value: null }, uWaktu: { value: 0 }, uTerang: { value: 1 }, uGrad: { value: new Vector4(1, 1, 1, 1.06) }, uBasah: { value: 0 }, uMakro: { value: 3 }, uDaun: { value: null } };
  const LANGIT = `
uniform vec3 uSurya,uCahaya,uLangitA,uLangitB,uLangitC,uBumi,uPendar;uniform vec4 uKabut;uniform float uTerang,uWaktu;uniform vec4 uGrad;
// A = puncak langit, B = tengah, C = cakrawala
vec3 langit(vec3 d){float y=max(d.y,0.);vec3 c=mix(uLangitC,uLangitB,smoothstep(0.,.22,y));c=mix(c,uLangitA,smoothstep(.12,.75,y));float s=max(dot(d,uSurya),0.);return c+uPendar*(pow(s,5.)*.35+pow(s,40.)*.6);}
vec3 kabut(vec3 c,vec3 p,vec3 kam){vec3 v=p-kam;float j=length(v);vec3 d=v/j;float t=exp(-max(p.y-uKabut.z,0.)*uKabut.y);float f=1.-exp(-j*uKabut.x*(.35+.65*t)-pow(j*uKabut.x*.62,2.));vec3 k=langit(normalize(vec3(d.x,max(d.y,.015),d.z)));return mix(c,k,clamp(f,0.,1.));}
vec3 film(vec3 x){x*=uTerang;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=clamp(x,0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,uGrad.w)*uGrad.rgb;return pow(max(x,0.),vec3(1./2.2));}
`;
  const V_DUNIA = `precision highp float;precision highp int;
uniform mat4 modelViewMatrix,projectionMatrix,modelMatrix,viewMatrix;
in vec3 position;in vec4 normal;in vec2 uv;in vec4 warna;in vec4 sifat;
#ifdef PITA
in vec2 lm;out vec2 vLm;
#endif
#ifdef BANYAK
in vec4 iLetak;in vec4 iPutar;in vec4 iWarna;
vec3 putar(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
#endif
#ifdef DAUN
uniform float uWaktu;
#endif
out vec3 vP,vN;out vec2 vUv;out vec4 vW;out vec2 vE;flat out ivec2 vL;
void main(){vec3 p=position,n=normal.xyz;vW=warna;vL=ivec2(sifat.xy*255.+.5);vE=vec2(sifat.z,sifat.w);vUv=uv;
#ifdef BANYAK
p=putar(iPutar,p*iLetak.w)+iLetak.xyz;n=putar(iPutar,n);vW*=iWarna;
#endif
#ifdef DAUN
p+=vec3(sin(uWaktu*1.7+p.x*.35),.4*sin(uWaktu*2.3+p.z*.4),cos(uWaktu*1.4+p.z*.3))*.16*warna.a;
#endif
vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(modelMatrix)*n;
#ifdef PITA
vLm=lm;
#endif
#ifdef BAKAR
gl_Position=vec4(lm*2.-1.,0.,1.);
#else
gl_Position=projectionMatrix*viewMatrix*w;
#endif
}`;
  const F_DUNIA = `precision highp float;precision highp int;precision highp sampler2DArray;
uniform vec3 uKam;uniform sampler2DArray uAlb,uNor;uniform sampler2D uPeta;uniform float uBasah,uMakro;
in vec3 vP,vN;in vec2 vUv;in vec4 vW;in vec2 vE;flat in ivec2 vL;out vec4 hasil;
#ifdef PITA
in vec2 vLm;
#endif
${LANGIT}
#ifdef DAUN
uniform sampler2D uDaun;
#endif
void main(){
#ifdef DAUN
vec4 dq=texture(uDaun,vUv);if(dq.a<.42)discard;vec3 a=dq.rgb;vec3 m=vec3(.5,.5,.7);
#else
vec3 a=texture(uAlb,vec3(vUv,float(vL.x))).rgb;vec3 m=texture(uNor,vec3(vUv,float(vL.x))).xyz;
#endif
#ifdef PITA
vec3 a2=texture(uAlb,vec3(vUv*.61,float(vL.y))).rgb;vec3 m2=texture(uNor,vec3(vUv*.61,float(vL.y))).xyz;
float t=clamp((vE.x-.5)*2.6+.5+(dot(a2,vec3(.6))-dot(a,vec3(.6)))*1.6,0.,1.);a=mix(a,a2,t);m=mix(m,m2,t);
#ifdef RINCI
float jauh=length(vP-uKam);vec3 besar=texture(uAlb,vec3(vUv*.083,float(vL.x))).rgb;float bs=dot(besar,vec3(.33));a*=.62+bs*uMakro;
#endif
#endif
a*=vW.rgb*2.;
vec3 N=normalize(vN);
#if defined(RINCI) && !defined(DAUN)
vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 r1=cross(dy,N),r2=cross(N,dx);vec3 T=r1*ux.x+r2*uy.x,B=r1*ux.y+r2*uy.y;float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));vec2 nn=(m.xy*2.-1.)*1.25;N=normalize(N+(T*nn.x+B*nn.y)*inv);
#endif
vec3 V=normalize(uKam-vP);float ao=vW.a,sinar=1.;vec3 lampu=vec3(0.);
#ifdef PITA
vec4 lp=texture(uPeta,vLm);sinar=lp.a;lampu=lp.rgb*lp.rgb*6.;
#endif
float nl=dot(N,uSurya),dif=max(nl,0.)*sinar;
#ifdef BENDA
sinar=smoothstep(0.,.5,ao);dif*=sinar;
#endif
#ifdef DAUN
dif=pow(nl*.5+.5,2.)*smoothstep(.1,1.,ao)*1.1;
#endif
vec3 amb=mix(uBumi,uLangitB*.8+uLangitA*.45,N.y*.5+.5)*(.35+.65*ao);
float kasar=clamp(m.z,.08,1.),logam=0.;
#ifdef BENDA
logam=vE.x;kasar=mix(kasar,kasar*.6,logam);
#endif
#if defined(PITA) && PANTUL > 1
float genang=uBasah*smoothstep(.62,.3,vE.x)*smoothstep(.75,.98,normalize(vN).y);kasar=mix(kasar,.07,genang);a*=1.-.45*genang;N=normalize(mix(N,normalize(vN),genang*.8));
#endif
vec3 c=a*(uCahaya*dif+amb+lampu);
#if PANTUL > 0
vec3 H=normalize(V+uSurya);float nh=max(dot(N,H),0.),nv=max(dot(N,V),.02),g=mix(140.,5.,sqrt(kasar)),fr=pow(1.-nv,5.);vec3 F0=mix(vec3(.04),a,logam);
c+=uCahaya*(F0+fr*.25*(1.-kasar))*pow(nh,g)*(g*.05+.25)*sinar*step(0.,nl);
#if PANTUL > 1
c+=langit(reflect(-V,N))*(F0*(.25+logam*.35)+fr*(1.-kasar)*.35)*(1.-kasar*.85)*ao;
#endif
#endif
c+=a*vE.y*vE.y*26.;
c=kabut(c,vP,uKam);
#ifdef LANGSUNG
hasil=vec4(film(c),1.);
#else
hasil=vec4(min(c,vec3(40.)),1.);
#endif
}`;
  const F_KEDALAMAN = `precision highp float;precision highp int;
#ifdef DAUN
uniform sampler2D uDaun;
#endif
in vec3 vP,vN;in vec2 vUv;in vec4 vW;in vec2 vE;flat in ivec2 vL;out vec4 hasil;void main(){
#ifdef DAUN
if(texture(uDaun,vUv).a<.42)discard;
#endif
hasil=vec4(1.);}`;
  const F_BAKAR = `precision highp float;precision highp int;in vec3 vP,vN;in vec2 vUv;in vec4 vW;in vec2 vE;flat in ivec2 vL;in vec2 vLm;out vec4 hasil;
uniform highp sampler2D uDalam;uniform mat4 uMata;uniform float uTeksel;uniform vec4 uLampu[24];uniform vec3 uWarnaL[24];uniform int uBanyak;uniform float uTanpa;
void main(){vec4 q=uMata*vec4(vP+normalize(vN)*.5,1.);vec3 p=q.xyz*.5+.5;float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){s+=step(p.z-.0009,texture(uDalam,p.xy+vec2(i,j)*uTeksel*1.4).r);}s=max(s/25.,uTanpa);vec3 l=vec3(0.);for(int i=0;i<uBanyak;i++){float d=distance(vP,uLampu[i].xyz)/uLampu[i].w;l+=uWarnaL[i]*pow(max(0.,1.-d),2.2);}hasil=vec4(sqrt(min(l,vec3(1.))),s);}`;
  // Mutu yang sedang dipakai. selaras() mengubah bahan yang sudah jadi, jadi pilihan grafis langsung kelihatan tanpa membangun ulang dunia
  let mutu = { pasca: true, rinci: true, pantul: 2 }; const dasar = () => mutu.pasca ? {} : { LANGSUNG: 1 }, penuh = () => ({ ...dasar(), PANTUL: mutu.pantul, ...(mutu.rinci ? { RINCI: 1 } : {}) });
  const setel = m => { mutu = m; }; function selaras(sc) { const kena = new Set(); sc.traverse(o => { const b = o.material; if (!b || !b.isRawShaderMaterial || kena.has(b)) return; kena.add(b); const d = b.defines || (b.defines = {}), a = JSON.stringify(d); delete d.LANGSUNG; delete d.RINCI; Object.assign(d, b.fragmentShader === F_DUNIA ? penuh() : dasar()); if (JSON.stringify(d) !== a) b.needsUpdate = true; }); }
  const bahan = (def, extra = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: V_DUNIA, fragmentShader: F_DUNIA, uniforms: U, defines: { ...penuh(), ...def }, ...extra });

  // ---------- langit ----------
  const V_LANGIT = `precision highp float;uniform mat4 projectionMatrix,viewMatrix;in vec3 position;out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`;
  const F_LANGIT = `precision highp float;in vec3 vD;out vec4 hasil;uniform vec4 uBulan,uBulan2;uniform vec4 uAwan;uniform vec3 uKam;${LANGIT}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,t=0.;for(int i=0;i<5;i++){t+=a*n(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return t;}
vec3 bulan(vec3 c,vec3 d,vec4 b){float k=dot(d,b.xyz);if(k<.9)return c;vec3 X=normalize(cross(b.xyz,vec3(0,1,0))),Y=cross(X,b.xyz);vec2 q=vec2(dot(d,X),dot(d,Y))/b.w;float r=length(q);if(r>1.25)return c;float z=sqrt(max(0.,1.-r*r));vec3 N=vec3(q,z);float tek=.62+.5*fb(q*3.2+4.)-.22*smoothstep(.45,.6,fb(q*1.7+9.));float ter=smoothstep(-.12,.55,dot(N,normalize(vec3(-.62,.42,.5))));vec3 m=mix(c*1.02,vec3(.8,.78,.92)*tek*(.15+1.1*ter),.12+.88*ter);float tepi=smoothstep(1.,.985,r);return mix(c+vec3(.5,.42,.7)*.12*smoothstep(1.25,1.,r),m,tepi);}
void main(){vec3 d=normalize(vD);vec3 c=langit(d);float y=max(d.y,0.);
if(uAwan.x>0.){vec2 p=d.xz/(d.y+.16)*uAwan.y+uWaktu*.004;float a=fb(p+fb(p*1.9)*.7);a=smoothstep(uAwan.z,uAwan.z+.36,a)*smoothstep(.0,.14,d.y)*uAwan.x;float t=fb(p*1.1+uSurya.xz*.35);c=mix(c,mix(uLangitC*1.25+uPendar*.3,uLangitB*.9,clamp(t*1.5-.2,0.,1.)),a*.75);}
vec2 b=floor(d.xz/(d.y+.35)*210.);float s=step(.9982,h(b))*h(b+3.);c+=vec3(1.,.95,1.1)*s*s*uAwan.w*smoothstep(.12,.55,y);
if(uBulan.w>0.){c=bulan(c,d,uBulan);c=bulan(c,d,uBulan2);}
#ifdef LANGSUNG
hasil=vec4(film(c),1.);
#else
c+=uPendar*9.*smoothstep(.99955,.9999,dot(d,uSurya))*step(uBulan.w,0.);hasil=vec4(c,1.);
#endif
}`;
  const uLangit = { ...U, uBulan: { value: new Vector4() }, uBulan2: { value: new Vector4() }, uAwan: { value: new Vector4(.6, 1.2, .45, 0) } };

  // ---------- pasca-proses: bloom dan blur gerak dari kedalaman ----------
  const V_PENUH = `precision highp float;in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
  const F_TERANG = `precision highp float;in vec2 vU;out vec4 hasil;uniform sampler2D uG;uniform vec2 uT;uniform float uAmbang;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);vec3 q=min(texture(uG,vU+o*uT).rgb,vec3(12.));if(uAmbang>0.){float l=max(q.r,max(q.g,q.b));q*=max(0.,l-uAmbang)/max(l,.001);}c+=q;}hasil=vec4(c*.25,1.);}`;
  const F_KABUR = `precision highp float;in vec2 vU;out vec4 hasil;uniform sampler2D uG;uniform vec2 uT;void main(){vec3 c=texture(uG,vU).rgb*.227;c+=(texture(uG,vU+uT*1.385).rgb+texture(uG,vU-uT*1.385).rgb)*.316;c+=(texture(uG,vU+uT*3.231).rgb+texture(uG,vU-uT*3.231).rgb)*.0703;hasil=vec4(c,1.);}`;
  const F_AKHIR = `precision highp float;in vec2 vU;out vec4 hasil;uniform sampler2D uG,uB1,uB2,uB3;uniform highp sampler2D uDalam;uniform mat4 uBalik,uLama;uniform vec4 uBlur;uniform vec3 uHantam;uniform vec3 uBloom;${LANGIT}
float acak(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 u=vU;vec2 q=u-.5;float r=dot(q,q);
u+=q*uHantam.x*r*sin(uWaktu*90.)*.08;
vec4 c=texture(uG,u);
#if AMBIL > 0
if(uBlur.x>0.){float z=texture(uDalam,u).r;vec4 w=uBalik*vec4(vec3(u,z)*2.-1.,1.);vec4 l=uLama*vec4(w.xyz/w.w,1.);vec2 g=(u-(l.xy/l.w*.5+.5))*uBlur.x;float j=length(g);g*=min(1.,uBlur.y/max(j,1e-5));
if(c.a>.6){float n=acak(gl_FragCoord.xy)-.5;vec3 t=c.rgb;float b=1.;for(int i=0;i<AMBIL;i++){float k=(float(i)+.5+n)/float(AMBIL)-.5;vec4 s=texture(uG,u+g*k*1.6);float m=step(.6,s.a);t+=s.rgb*m;b+=m;}c.rgb=t/b;}}
#endif
// boost: warna pecah di pinggir layar, tengahnya tetap tajam
if(uHantam.z>.01){vec2 e=q*r*uHantam.z*.075;c.r=mix(c.r,texture(uG,u-e).r,.8);c.b=mix(c.b,texture(uG,u+e).b,.8);}
if(uBloom.x+uBloom.y>0.){c.rgb+=texture(uB1,u).rgb*uBloom.x+texture(uB2,u).rgb*uBloom.y;if(uBloom.z>0.)c.rgb+=texture(uB3,u).rgb*uBloom.z;}
c.rgb=mix(c.rgb,c.rgb*vec3(1.6,.35,.28),uHantam.y*smoothstep(.06,.42,r));
c.rgb*=1.-smoothstep(.1,.62,r)*.62;
vec3 o=film(c.rgb);o+=(acak(gl_FragCoord.xy+fract(uWaktu)*61.)-.5)/200.;hasil=vec4(o,1.);}`;
  const T = {}; function Pasca(R) {
    const segi = new THREE.BufferGeometry(); segi.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); segi.boundingSphere = new THREE.Sphere(new Vector3(), 1e9); const kam = new THREE.Camera ? new THREE.Camera() : new THREE.PerspectiveCamera(), sc = new THREE.Scene(), layar = new THREE.Mesh(segi); layar.frustumCulled = false; sc.add(layar);
    const M = (f, u, d) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: V_PENUH, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, defines: d || {} });
    const terang = M(F_TERANG, { uG: { value: null }, uT: { value: new Vector2() }, uAmbang: { value: 0 } }), kabur = M(F_KABUR, { uG: { value: null }, uT: { value: new Vector2() } }), akhir = M(F_AKHIR, { ...U, uG: { value: null }, uB1: { value: null }, uB2: { value: null }, uB3: { value: null }, uDalam: { value: null }, uBalik: { value: new Matrix4() }, uLama: { value: new Matrix4() }, uBlur: { value: new Vector4(.6, .09, 0, 0) }, uHantam: { value: new Vector3() }, uBloom: { value: new Vector3(.22, .3, .42) } }, { AMBIL: 8 });
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; let utama = null, B = [], w = 0, h = 0; const kini = new Matrix4(), lama = new Matrix4(); let ada = false;
    const gambar = (m, t) => { layar.material = m; R.setRenderTarget(t); R.render(sc, kam); };
    return {
      ukur(W, H, contoh, ambil) { if (utama && w === W && h === H && utama.samples === contoh && akhir.defines.AMBIL === ambil) return; w = W; h = H; if (utama) { utama.dispose(); B.flat().forEach(t => t.dispose()); } utama = new THREE.WebGLRenderTarget(W, H, { ...opt, depthBuffer: true, samples: contoh }); utama.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); B = [4, 8, 16].map(k => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), opt))); if (akhir.defines.AMBIL !== ambil) { akhir.defines.AMBIL = ambil; akhir.needsUpdate = true; } },
      get sasaran() { return utama; }, putus() { ada = false; }, hantam: akhir.uniforms.uHantam.value, bloom: 2, blurAda: true, blur: akhir.uniforms.uBlur.value,
      selesai(K, dt) {
        kini.multiplyMatrices(K.projectionMatrix, K.matrixWorldInverse); akhir.uniforms.uBalik.value.copy(kini).invert(); akhir.uniforms.uLama.value.copy(ada ? lama : kini); lama.copy(kini); ada = true; akhir.uniforms.uBlur.value.x = this.blurAda ? Math.min(1.4, .0105 / Math.max(.004, dt)) : 0; const lapis = [0, 2, 3][this.bloom]; akhir.uniforms.uBloom.value.set(...[[0, 0, 0], [.22, .42, 0], [.22, .3, .42]][this.bloom]);
        let dari = utama.texture; B.forEach(([a, b], i) => { if (i >= lapis) return; terang.uniforms.uG.value = dari; terang.uniforms.uAmbang.value = i ? 0 : 1.05; terang.uniforms.uT.value.set(i ? .5 / B[i - 1][0].width : 1 / w, i ? .5 / B[i - 1][0].height : 1 / h); gambar(terang, a); kabur.uniforms.uG.value = a.texture; kabur.uniforms.uT.value.set(1 / a.width, 0); gambar(kabur, b); kabur.uniforms.uG.value = b.texture; kabur.uniforms.uT.value.set(0, 1 / a.height); gambar(kabur, a); dari = a.texture; });
        akhir.uniforms.uG.value = utama.texture; akhir.uniforms.uDalam.value = utama.depthTexture; akhir.uniforms.uB1.value = B[0][0].texture; akhir.uniforms.uB2.value = B[1][0].texture; akhir.uniforms.uB3.value = B[2][0].texture; gambar(akhir, null);
      },
    };
  }
  return { U, uLangit, LANGIT, V_DUNIA, F_DUNIA, F_KEDALAMAN, F_BAKAR, V_LANGIT, F_LANGIT, bahan, dasar, setel, selaras, Pasca };
})();
