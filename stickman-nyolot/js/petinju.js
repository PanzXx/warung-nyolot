// Badan 3D untuk hero petinju (pj). Gerakannya tetap dari rangka 2D (Pose.rangka, V.T), di sini hanya diberi kedalaman lalu digambar.
// Jalannya: Sosok.gambar memanggil tambah(V) -> siapkan() menggambar tiap petinju ke kotak kecilnya sendiri (tepinya dihaluskan) -> tempel(i) menaruh hasilnya di urutan badan biasa.
// Jalanya (gambar/petinju.bin, naikkan VB kalau dipahat ulang) dari tools/pahat-petinju.js. Mata, alis, mulut, lebam, dan tulisan pinggang digambar shader memakai letak aslinya di jala (op).
const Petinju = (() => {
  const VB = 2, S = 104, Q = Pose.TITIK, NB = 17, jepit = (v, a, b) => v < a ? a : v > b ? b : v, { sin, cos, hypot, abs, max, min } = Math;
  GL.S.tiga = [GL.KEP + `layout(location=0) in vec3 a; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in uvec4 b; layout(location=4) in float lk; layout(location=5) in uvec2 b3;
uniform vec4 M[${NB * 3}]; uniform vec4 kotak; uniform vec2 pusat; out vec3 op,nn,ps; out vec4 w; out vec2 al; flat out int jn;
void main(){ int p=int(b.x)*3,q=int(b.y)*3,r=int(b3.x)*3; float t=float(b.z)/255.,u=float(b3.y)/255.,s1=1.-t-u; vec4 A=M[p]*t+M[q]*s1+M[r]*u,B=M[p+1]*t+M[q+1]*s1+M[r+1]*u,C=M[p+2]*t+M[q+2]*s1+M[r+2]*u; op=a*(32767./16000.); vec4 h=vec4(op,1.); vec3 P=vec3(dot(A,h),dot(B,h),dot(C,h)); nn=vec3(dot(A.xyz,n.xyz),dot(B.xyz,n.xyz),dot(C.xyz,n.xyz)); ps=P; w=vec4(c.rgb*c.rgb,n.w); jn=int(c.a*255.+.5); al=vec2(lk,0.); vec2 s=pusat+(P.xy-pusat)/(1.-P.z/1100.); gl_Position=vec4((s-kotak.xy)*kotak.zw,-P.z/400.,1.); }`,
  GL.KEP + `in vec3 op,nn,ps; in vec4 w; in vec2 al; flat in int jn; uniform sampler2D derau,tulisan; uniform vec4 datar,muka,muka2,kilat,cahaya; uniform vec3 sinar,teduh,arah,tepi,cc; uniform float cermin,gelap,corak; out vec4 o;
float kotakH(float d){ return clamp(.5-d/max(fwidth(d),1e-5),0.,1.); }
vec3 langit(vec3 r){ float y=r.y; vec3 k=mix(teduh*.55,sinar*.42,smoothstep(-.35,.75,y)); k+=sinar*1.5*smoothstep(.86,.97,dot(r,normalize(vec3(-.35,.62,.70)))); k+=sinar*.5*smoothstep(.90,.98,dot(r,normalize(vec3(.75,.25,.6)))); return k; }
void main(){ if(datar.a>0.){ o=vec4(sqrt(clamp(datar.rgb*.25,0.,1.)),1.); return; }
  vec3 n=normalize(nn),v=vec3(0.,0.,1.); vec3 c=w.rgb; float ao=mix(.24,1.,w.a),ks=.35,g=22.,f0=.04,kain=0.,pn=0.; float ax=abs(op.x);
  float d1=texture(derau,op.xy*vec2(5.,3.)+op.z*2.).r,d2=texture(derau,op.xy*24.+op.z*17.).r;
  if(jn==0){ // kulit, lalu muka di atasnya
    c*=vec3(.86,.81,.78)*(.93+.14*d1); c=mix(c,c*vec3(1.16,.80,.74),.35*(1.-ao)); g=30.; ks=.55; f0=.034; n=normalize(n+(d2-.5)*.10);
    if(op.y>1.62&&op.z<-.035){ vec2 q=vec2(ax,op.y); float s=op.x>0.?1.:-1.;
      c=mix(c,c*vec3(1.20,.74,.68),.34*exp(-dot((q-vec2(.052,1.703))/vec2(.024,.018),(q-vec2(.052,1.703))/vec2(.024,.018)))+.30*exp(-dot((q-vec2(0.,1.702))/vec2(.017,.010),(q-vec2(0.,1.702))/vec2(.017,.010))));
      // lebam di satu sisi, makin banyak makin gelap
      float lb=muka2.z*step(0.,op.x)*exp(-dot((q-vec2(.040,1.722))/vec2(.024,.019),(q-vec2(.040,1.722))/vec2(.024,.019)))*(.75+.5*d1)+max(0.,muka2.z-.4)*step(op.x,0.)*exp(-dot((q-vec2(.030,1.690))/vec2(.017,.014),(q-vec2(.030,1.690))/vec2(.017,.014))); c=mix(c,vec3(.24,.045,.085),clamp(lb*.85,0.,.8));
      // mata: x.. = buka, kelopak atas dan bawah
      float bk=muka.z,ex=(ax-.0350)/.0186,ek=max(0.,1.-ex*ex),ya=1.7355+(ax-.035)*.13,atas=ya+(.0088*bk-.0022)*pow(ek,.62)+.0004,bwh=ya-(.0060*min(1.,bk*1.5)+.0022*(1.-min(1.,bk*1.5)))*pow(ek,.8);
      float dl=max(max(q.y-atas,bwh-q.y),(abs(ex)-1.)*.0186); float ma=kotakH(dl);
      if(ma>0.){ vec2 ir=vec2(op.x*s-.0350+muka2.w*s*.0040,q.y-ya-.0006); float ri=length(ir); vec3 m=vec3(.70,.67,.63)*(.55+.45*smoothstep(.001,-.006,q.y-atas)); m=mix(m,vec3(.60,.30,.27),smoothstep(.010,.018,abs(ax-.035))*.55); m=mix(m,vec3(.028,.012,.006),kotakH(ri-.0083)); m=mix(m,vec3(.115,.050,.020),kotakH(ri-.0072)*smoothstep(.001,.0065,ri)); m=mix(m,vec3(.004),kotakH(ri-.0037)); m+=vec3(1.6)*kotakH(length(vec2(op.x,q.y)-vec2(s*.0350+.0028,ya+.0030))-.0015); c=mix(c,m,ma); ks=mix(ks,.9,ma); g=mix(g,90.,ma); }
      float bl=kotakH(max(abs(q.y-atas-.0002)-.0011*(.5+.5*ek),(abs(ex)-1.04)*.0186)); c=mix(c,vec3(.022,.012,.010),bl*.95); float lp=exp(-pow((q.y-atas-.0052)/.0011,2.))*step(abs(ex),1.02)*bk; c*=1.-.42*lp; c*=1.-.30*exp(-pow((q.y-bwh+.0042)/.0016,2.))*step(abs(ex),.95);
      // alis tebal dan lurus
      float au=(ax-.0125)/.0480,ay=1.7585+muka.y*.0060+muka.x*(au-.42)*.0190+.0045*sin(clamp(au,0.,1.)*3.1),at=.0052*(1.-.60*max(0.,au)*max(0.,au))*smoothstep(-.02,.10,au); float da=max(abs(q.y-ay)-at,max(-au,au-1.)*.048); float hl=texture(derau,vec2(ax*22.+q.y*30.,q.y*9.)).r; c=mix(c,vec3(.020,.013,.010),kotakH(da)*(.72+.28*step(.40,hl))); c*=1.-.40*max(0.,muka.x)*exp(-pow((ax-.0075)/.0022,2.))*smoothstep(.013,.003,abs(q.y-1.7560));
      // mulut
      float mu=ax/.0268,gm=1.6668+(.0018+muka2.y*.0085)*mu*mu,ub=max(0.,1.-mu*mu),bu=muka.w; float la=gm+(.0082*(1.-pow(min(mu,1.),1.7))-.0016*max(0.,1.-mu*4.))+bu*.0040*ub,lw=gm-.0098*pow(ub,.72)-bu*.0135*ub; float db=max(max(q.y-la,lw-q.y),(mu-1.)*.0268); c=mix(c,vec3(.47,.185,.155)*(.92+.2*d2),kotakH(db)*.80);
      float ra=gm+bu*.0036*ub,rb=gm-bu*.0112*ub; float dr=max(q.y-ra,rb-q.y)-.0007*(1.-bu); dr=max(dr,(mu-.97)*.0268); vec3 rg=vec3(.030,.006,.008); float gi=muka2.x*step(.05,bu); rg=mix(rg,vec3(.74,.71,.64)*(.82+.18*smoothstep(.10,.24,abs(fract(ax*105.)-.5))),gi*max(kotakH(ra-.0046-q.y),kotakH(q.y-rb-.0034))*smoothstep(1.02,.8,mu)); c=mix(c,rg,kotakH(dr)); } }
  else if(jn==1){ // satin: lipatan panjang dan kilap yang ikut berbelok
    float a=atan(op.z,op.x-sign(op.x)*.11),y=op.y; float l=sin(a*9.+y*13.+d1*4.)*.5+sin(a*17.-y*31.+d1*6.)*.28; float l2=sin(y*58.+a*5.+d1*9.)*.22*smoothstep(.93,1.,y); vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4); n=normalize(n+t*l*.34+vec3(0.,l2,0.)*.6); c*=.86+.26*(l*.5+.5); ks=1.25; g=15.; f0=.11; pn=.55; kain=1.; }
  else if(jn==2){ n=normalize(n+(d2-.5)*.06); c*=.90+.16*d1; ks=1.5; g=70.; f0=.055; pn=1.; }
  else if(jn==3){ float s=texture(derau,vec2(atan(op.x,op.z)*3.4+op.x*13.,op.y*2.6)).r; c*=.35+.7*s; vec3 t=normalize(vec3(n.x*.3,1.,-.3)+(s-.5)*.7); float th=dot(t,normalize(arah+v)); n=normalize(n+(s-.5)*.5); c+=vec3(.10,.085,.08)*pow(max(0.,1.-th*th),18.)*ao*.75; ks=.5; g=16.; }
  else if(jn==4){ c*=.90+.12*sin(op.y*820.)*step(op.y,.5)+.10*d2; if(op.y>.9){ c*=.90+.10*cos(atan(op.x,op.z)*88.); vec2 u=vec2(.5-op.x*cermin/.140,(op.y-1.003)/.066); if(op.z<0.&&abs(u.x-.5)<.5&&u.y>0.&&u.y<1.){ vec4 k=texture(tulisan,u); c=mix(c,k.rgb*k.rgb,k.a); } } ks=.18; g=12.; kain=1.; }
  else if(jn==5){ n=normalize(n+(d2-.5)*.12); c*=.88+.2*d1; ks=.9; g=44.; pn=.6; } else { ks=.35; g=26.; }
  if(corak>.5&&jn!=0&&jn!=3) c=c.bgr;
  float nl=dot(n,arah),wr=jn==0?.34:.12,df=max(0.,(nl+wr)/(1.+wr)); df*=df*.35+.65; vec3 warna=sinar; if(jn==0) warna=mix(sinar*vec3(1.05,.62,.50),sinar,smoothstep(0.,.55,df));
  vec3 L=c*(warna*df*(.45+.55*ao)+mix(teduh*.62,teduh*1.25+sinar*.10,n.y*.5+.5)*ao); L+=c*vec3(.30,.24,.24)*sinar*max(0.,dot(n,normalize(vec3(.55,-.1,.75))))*.35*ao;
  vec3 h=normalize(arah+v); float nh=max(0.,dot(n,h)),nv=clamp(n.z,0.,1.),fr=f0+(1.-f0)*pow(1.-nv,5.); L+=sinar*ks*pow(nh,g)*(g+6.)*.022*(f0*9.+.35)*max(0.,nl+.2)*ao*(jn==0?.55+.8*d1:1.); L+=pn*langit(reflect(-v,n))*(fr*smoothstep(-.05,.30,n.z)+(jn==1?.10:.045))*ao*(jn==1?mix(vec3(1.),c*3.,.6):vec3(1.));
  // cahaya dari belakang, seperti garis tepi hero lain
  float bl=pow(1.-nv,jn==1||jn==4?3.4:2.6)*smoothstep(-.35,.10,n.z); L+=tepi*bl*(.30+.70*smoothstep(-.25,.7,n.y*.8+n.x*cc.z*.0-.05))*(.35+.65*ao); if(cahaya.w>.0){ vec3 k=vec3(cahaya.xy-ps.xy,46.); float e=length(k); L+=cc*c*cahaya.w*max(0.,dot(n,k/e))*2.2/(1.+e*e/32000.); }
  L=mix(L,vec3(.020,.012,.050),gelap); L=mix(L,kilat.rgb,kilat.a); o=vec4(sqrt(clamp(L*.25,0.,1.)),1.); }`];
  GL.S.tempel3 = [GL.KEP + GL.KAMERA + `layout(location=0) in vec2 a; uniform vec4 kotak; uniform vec2 besar; out vec2 uv; void main(){ vec2 s=a*.5+.5; uv=s*besar; gl_Position=vec4(keLayar(kotak.xy+(s*2.-1.)/kotak.zw),0.,1.); }`,
  GL.KEP + `in vec2 uv; uniform sampler2D foto; uniform float pudar; out vec4 o; void main(){ vec4 t=texture(foto,uv); if(t.a<.004) discard; vec3 e=t.rgb/t.a; o=vec4(e*e*4.*t.a,t.a)*pudar; }`];

  let g = null, P = null, P2 = null, vao = null, n = 0, meminta = false, T = 0, F = null, tulisan = null, hadir = []; const hasil = [];
  function muat() { if (meminta || typeof fetch === 'undefined') return; meminta = true; fetch('gambar/petinju.bin?v=' + VB).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => { data = b; }).catch(() => { setTimeout(() => { meminta = false; }, 4000); }); }
  let data = null; function pasang() {
    const [nv, ni] = new Uint32Array(data, 0, 2); g = GL.g; P = P || GL.buatProgram('tiga'); P2 = P2 || GL.buatProgram('tempel3'); vao = g.createVertexArray(); g.bindVertexArray(vao); const vb = g.createBuffer(), ib = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, new Uint8Array(data, 8, nv * 20), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, 8 + nv * 20, ni * 2), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.SHORT, true, 20, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.BYTE, true, 20, 8); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 20, 12); g.enableVertexAttribArray(3); g.vertexAttribIPointer(3, 4, g.UNSIGNED_BYTE, 20, 16); g.enableVertexAttribArray(4); g.vertexAttribPointer(4, 1, g.BYTE, true, 20, 19); g.enableVertexAttribArray(5); g.vertexAttribIPointer(5, 2, g.UNSIGNED_BYTE, 20, 6); g.bindVertexArray(null); n = ni; data = null;
    const k = document.createElement('canvas'); k.width = 256; k.height = 128; const x = k.getContext('2d'); x.fillStyle = '#b3121c'; x.beginPath(); x.roundRect ? x.roundRect(14, 4, 228, 120, 14) : x.rect(14, 4, 228, 120); x.fill(); x.fillStyle = '#0c0b0d'; x.fillRect(24, 14, 208, 100); x.fillStyle = '#fff'; x.font = '900 78px "Arial Narrow", Impact, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PANJI', 128, 68, 190); tulisan = GL.tekstur(0, 0, { data: k, mip: 1 }); g.bindTexture(g.TEXTURE_2D, tulisan); g.generateMipmap(g.TEXTURE_2D);
  }
  // Kotak gambar kecil yang tepinya dihaluskan (4 contoh tiap piksel), lalu disalin ke tekstur tiap petinju
  function kotakGambar(mau) {
    if (T === mau) return; if (F) { g.deleteFramebuffer(F.f); g.deleteRenderbuffer(F.c); g.deleteRenderbuffer(F.d); for (const h of hasil) { g.deleteFramebuffer(h.f); g.deleteTexture(h.t); } hasil.length = 0; } T = mau; const m = min(4, g.getParameter(g.MAX_SAMPLES)); F = { f: g.createFramebuffer(), c: g.createRenderbuffer(), d: g.createRenderbuffer() }; g.bindFramebuffer(g.FRAMEBUFFER, F.f);
    g.bindRenderbuffer(g.RENDERBUFFER, F.c); g.renderbufferStorageMultisample(g.RENDERBUFFER, m, g.RGBA8, T, T); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, F.c); g.bindRenderbuffer(g.RENDERBUFFER, F.d); g.renderbufferStorageMultisample(g.RENDERBUFFER, m, g.DEPTH_COMPONENT16, T, T); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, F.d);
    for (let i = 0; i < 2; i++) { const t = g.createTexture(), f = g.createFramebuffer(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, T, T); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); hasil.push({ t, f }); }
  }

  // ---------- rangka 2D jadi 3D ----------
  // Ruang tubuh: x = arah hadap, y atas, z ke penonton. Tangan dan kaki kanan yang dekat penonton.
  const kur = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], tam = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sil = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sat = a => { const l = hypot(a[0], a[1], a[2]) || 1e-6; return [a[0] / l, a[1] / l, a[2] / l]; }, camp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  // satu tulang: sendi asal j (meter), letaknya p, atas u, depan f, melar sepanjang tulang k
  function taruh(M, i, j, p, u, f, k = 1, s = S) { u = sat(u); f = sat(tam(f, u, -titik(f, u))); const r = sil(f, u), o = i * 12; for (let q = 0; q < 3; q++) { const a = r[q] * s, b = u[q] * s * k, c = -f[q] * s; M[o + q * 4] = a; M[o + q * 4 + 1] = b; M[o + q * 4 + 2] = c; M[o + q * 4 + 3] = p[q] - a * j[0] - b * j[1] - c * j[2]; } }
  // dua ruas menuju h, menekuk ke arah kut. Kalau kejauhan, ruasnya melar sedikit
  function tekuk(s, h, l1, l2, kut) { let d = kur(h, s), l = hypot(...d) || 1e-3, m = l > (l1 + l2) * .995 ? l / ((l1 + l2) * .995) : 1; l1 *= m; l2 *= m; const u = sat(d), a = jepit((l1 * l1 - l2 * l2 + l * l) / (2 * l), -l1, l1), t = Math.sqrt(max(0, l1 * l1 - a * a)), p = sat(tam(kut, u, -titik(kut, u))); return [tam(tam(s, u, a), p, t), p, l1, l2]; }
  const JB = .198, JQ = .098, CA = cos(.72), SA = sin(.72); // .72 = bukaan lengan di tools/pahat-alat.js
  function rangka(V, M) {
    const A = V.T, h = V.hh || 1, X = V.x, w = i => [(A[i * 2] - X) / h, A[i * 2 + 1], 0], v = V.v, IX = Pose.IX, tw = v[IX.tw];
    const O = w(Q.pinggul), Pr = w(Q.perut), Lh = w(Q.leher), Kp = w(Q.kepala), yp = .62 - tw * .22, yd = .60 - tw * .78, muka = (y, u) => { const f = [cos(y), 0, sin(y)], a = sat(u); return sat(tam(f, a, -titik(f, a))); };
    // batang tubuh: condongnya dari rangka 2D, arah hadapnya menyerong ke penonton
    const u0 = sat(kur(Pr, O)), u2 = sat(kur(Lh, Pr)), u1 = sat(tam(u0, u2)); const f0 = muka(yp, u0), f2 = muka(yd, u2), f1 = sat(tam(f0, f2)); taruh(M, 0, [0, .93, 0], O, u0, f0); taruh(M, 1, [0, 1.07, 0], tam(O, u0, 14.5), u1, f1); const pd = tam(tam(O, u0, 14.5), u1, 17.5); taruh(M, 2, [0, 1.24, 0], pd, u2, f2);
    const lh = tam(pd, u2, 26), uk = sat(tam(kur(Kp, Lh), u2, 5)), yk = .74 + (V.toleh || 0), fk = muka(yk, uk), un = sat(tam(uk, u2)); taruh(M, 3, [0, 1.49, 0], lh, un, sat(tam(f2, fk)), .90); taruh(M, 4, [0, 1.62, .01], tam(lh, un, 11.6), uk, fk, 1, S * 1.07);
    const r2 = sil(f2, u2), r0 = sil(f0, u0);
    for (const m of [1, -1]) { // lengan
      const s = tam(tam(pd, u2, (1.452 - 1.24) * S), r2, m * JB * S), t = w(m > 0 ? Q.tanganR : Q.tanganL), e2 = w(m > 0 ? Q.sikuR : Q.sikuL), s2 = w(m > 0 ? Q.bahuR : Q.bahuL), dx = t[0] - s2[0], dy = t[1] - s2[1], jauh = jepit(hypot(dx, dy) / 66, 0, 1); t[2] = m * (JB * S * (1 - jauh) * .72 + 4.5) + s[2] * jauh * .22; t[0] += (s[0] - s2[0]) * (1 - jauh) * .5;
      const ld = hypot(dx, dy) || 1, sis = ((e2[0] - s2[0]) * -dy + (e2[1] - s2[1]) * dx) / ld, kut = [-dy / ld * sis, dx / ld * sis - 5, m * (7 + 5 * (1 - jauh))], [e, p, l1, l2] = tekuk(s, t, .257 * S, .347 * S, kut), i = m > 0 ? 5 : 8, f = [-p[0], -p[1], -p[2]];
      taruh(M, i, [m * JB, 1.452, 0], s, kur(s, e), f, l1 / (.257 * S)); taruh(M, i + 1, [m * (JB + .01), 1.195, 0], e, kur(e, t), f, l2 / (.347 * S)); const ut = sat(kur(e, t)); taruh(M, i + 2, [m * (JB + .012), .848, 0], t, ut, f, 1, S * 1.10);
    }
    for (const m of [1, -1]) { // kaki
      const s = tam(tam(O, u0, -1.0), r0, m * JQ * S), t = w(m > 0 ? Q.tumitF : Q.tumitB), k2 = w(m > 0 ? Q.lututF : Q.lututB), j2 = w(m > 0 ? Q.jariF : Q.jariB), dx = t[0] - O[0], dy = t[1] - O[1], ld = hypot(dx, dy) || 1; t[2] = m * 10.5; t[0] += (s[0] - O[0]) * .35; t[1] += 2.6;
      const sis = ((k2[0] - O[0]) * -dy + (k2[1] - O[1]) * dx) / ld, kut = tam([-dy / ld * sis, dx / ld * sis, 0], f0, 7), [e, p, l1, l2] = tekuk(s, t, .42 * S * 1.04, .415 * S * 1.04, kut), i = m > 0 ? 11 : 14, fr = sat(tam(p, f0, .6));
      taruh(M, i, [m * JQ, .92, 0], s, kur(s, e), fr, l1 / (.42 * S)); taruh(M, i + 1, [m * (JQ + .005), .5, 0], e, kur(e, t), fr, l2 / (.415 * S)); // telapaknya sejajar rangka 2D, ujungnya sedikit terbuka
      const a2 = sat([j2[0] - w(m > 0 ? Q.tumitF : Q.tumitB)[0], j2[1] - w(m > 0 ? Q.tumitF : Q.tumitB)[1] + 1.2, 0]), yb = m > 0 ? .34 : .72, fd = sat([a2[0] * cos(yb), a2[1], abs(a2[0]) * sin(yb) + .02]), ua = sat(tam([0, 1, 0], fd, -fd[1])); if (a2[0] < -.2) { ua[0] = -a2[1]; ua[1] = a2[0]; ua[2] = 0; } taruh(M, i + 2, [m * (JQ + .01), .085, .026], t, ua, fd, 1, S * 1.06);
    }
    // jalanya dipahat dengan lengan terbuka menyamping, sedangkan letak sendinya ditulis lurus ke bawah: putar dulu di bahunya
    for (let i = 5; i < 11; i++) { const m = i < 8 ? 1 : -1, o = i * 12; for (let q = 0; q < 3; q++) { const e = o + q * 4, a = M[e], b = M[e + 1]; M[e] = a * CA - b * SA * m; M[e + 1] = a * SA * m + b * CA; M[e + 3] += a * m * JB + b * 1.452 - (M[e] * m * JB + M[e + 1] * 1.452); } }
    // menghadap kiri = dicerminkan
    for (let i = 0; i < NB; i++) for (let q = 0; q < 4; q++) M[i * 12 + q] *= h; for (let i = 0; i < NB; i++) M[i * 12 + 3] += X; return M;
  }

  // ---------- muka: [alis miring, alis naik, mata buka, mulut buka] dan [gigi, sudut mulut, lebam, lirikan] ----------
  const MUKA = { biasa: [.10, 0, .86, 0, 0, 0], fokus: [.95, -.35, .74, .05, 0, -.15], pukul: [1.15, -.5, .66, .42, 1, -.2], sakit: [1.05, -.6, .06, .62, 1, -.35], kaget: [-.7, .9, 1.2, .5, 0, 0], ko: [-.45, .35, 0, .34, 0, -.2], senang: [.15, .35, .74, .16, 1, .85] };
  function muka(V) { const { ST } = Tarung, st = V.st, id = Tamat.aktif && V.mata === 'mati' ? 'ko' : st === ST.KO || V.mata === 'mati' || V.mata === 'pingsan' ? 'ko' : st === ST.MENANG || V.mata === 'senang' ? 'senang' : st === ST.KENA || st === ST.TERBANG || st === ST.REBAH || st === ST.KUNCI || V.mata === 'sakit' ? 'sakit' : st === ST.GOYAH ? 'ko' : V.mata === 'kaget' ? 'kaget' : st === ST.JURUS ? 'pukul' : st === ST.TAHAN || st === ST.HINDAR ? 'fokus' : V.mata === 'marah' ? 'fokus' : st === ST.DIAM ? 'fokus' : 'biasa', m = MUKA[Petinju.paksa || id], X = V.mk || (V.mk = m.slice()); const k = id === 'sakit' || id === 'pukul' ? .5 : .2; for (let i = 0; i < 6; i++) X[i] += (m[i] - X[i]) * k; return X; }

  const antre = [null, null], MM = [new Float32Array(NB * 12), new Float32Array(NB * 12)];
  // Dipanggil saat menyusun bingkai. Kembali false = jalanya belum siap, pakai badan 2D dulu
  function tambah(V, isi) { if (!n) { if (data) pasang(); else muat(); if (!n) return false; } antre[V.i] = { V, ...isi }; hadir[V.i] = true; return true; }
  // Sebelum adegannya digambar: tiap petinju ke kotaknya sendiri. px = satuan dunia tiap piksel
  function siapkan(px, komik, dipukul, derau, maks = 768) {
    if (!hadir[0] && !hadir[1]) return; kotakGambar(maks); g.useProgram(P.p); GL.pasang(P, 2, derau, 'derau'); GL.pasang(P, 3, tulisan, 'tulisan'); g.bindVertexArray(vao); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LEQUAL); g.enable(g.CULL_FACE); g.disable(g.BLEND); const u = P.u;
    for (let i = 0; i < 2; i++) { const a = antre[i]; if (!hadir[i] || !a) continue; const V = a.V, A = V.T, M = rangka(V, MM[i]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let b = 0; b < NB; b++) for (const [jx, jy, jz] of UJUNG[b]) { const o = b * 12, x = M[o] * jx + M[o + 1] * jy + M[o + 2] * jz + M[o + 3], y = M[o + 4] * jx + M[o + 5] * jy + M[o + 6] * jz + M[o + 7]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } x0 -= 22; x1 += 22; y0 -= 20; y1 += 24;
      let lw = (x1 - x0) / px, lh = (y1 - y0) / px; const k = min(1, T / max(lw, lh)); lw = max(2, Math.ceil(lw * k)); lh = max(2, Math.ceil(lh * k)); lw = min(T, lw); lh = min(T, lh); const H = hasil[i]; H.kotak = [(x0 + x1) / 2, (y0 + y1) / 2, 2 / (x1 - x0), 2 / (y1 - y0)]; H.besar = [lw / T, lh / T]; H.pudar = 1 - jepit((V.susut - .15) * 1.6, 0, 1);
      g.bindFramebuffer(g.FRAMEBUFFER, F.f); g.viewport(0, 0, lw, lh); g.enable(g.SCISSOR_TEST); g.scissor(0, 0, lw, lh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.SCISSOR_TEST); g.frontFace(V.hh < 0 ? g.CW : g.CCW);
      const X = muka(V), kd = V.kedip < 0 ? .05 : 1, d = komik ? komik[komik[4] && i === dipukul ? 4 : 1] : null; g.uniform4fv(u['M[0]'], M); g.uniform4fv(u.kotak, H.kotak); g.uniform2f(u.pusat, V.x, V.y + 90); g.uniform4fv(u.datar, d ? [...d, 1] : [0, 0, 0, 0]); g.uniform4f(u.muka, X[0], X[1], min(X[2], X[2] * kd), X[3]); g.uniform4f(u.muka2, X[4], X[5], min(1, V.benjol * .3), .35); g.uniform1f(u.cermin, V.hh < 0 ? -1 : 1); g.uniform1f(u.gelap, V.gelap); g.uniform1f(u.corak, V.corak ? 1 : 0);
      const t = a.tepi, cy = a.cahaya; g.uniform3fv(u.sinar, a.sinar); g.uniform3fv(u.teduh, a.teduh); g.uniform3f(u.arah, .30 * (V.hh < 0 ? 1 : 1), .66, .69); g.uniform3fv(u.tepi, t); g.uniform4f(u.kilat, ...a.kilat); g.uniform4f(u.cahaya, cy.x, cy.y, 0, cy.k); g.uniform3fv(u.cc, cy.c); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, 0);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, F.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, H.f); g.blitFramebuffer(0, 0, lw, lh, 0, 0, lw, lh, g.COLOR_BUFFER_BIT, g.NEAREST); g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]); }
    g.frontFace(g.CCW); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.bindVertexArray(null);
  }
  // titik ujung tiap tulang (meter), untuk mencari kotak yang memuat seluruh badannya
  const UJUNG = [[[0, .93, 0]], [[0, 1.1, 0]], [[0, 1.4, 0]], [[0, 1.5, 0]], [[0, 1.9, 0], [.1, 1.9, -.12], [-.1, 1.9, .12]], [[.24, 1.45, 0]], [[.2, 1.2, 0]], [[.2, .74, -.03], [.2, .86, -.1], [.2, .86, .1]], [[-.24, 1.45, 0]], [[-.2, 1.2, 0]], [[-.2, .74, -.03], [-.2, .86, -.1], [-.2, .86, .1]], [[.24, .62, .1], [.24, .62, -.14]], [[.1, .5, 0]], [[.1, 0, -.19], [.1, 0, .08]], [[-.24, .62, .1], [-.24, .62, -.14]], [[-.1, .5, 0]], [[-.1, 0, -.19], [-.1, 0, .08]]];
  // Di urutan badan biasa, pembaurannya sudah menyala
  function tempel(i, kamera) { if (!hadir[i] || !hasil[i] || hasil[i].pudar <= 0) return; const H = hasil[i]; kamera(P2); GL.pasang(P2, 4, H.t, 'foto'); g.uniform4fv(P2.u.kotak, H.kotak); g.uniform2f(P2.u.besar, ...H.besar); g.uniform1f(P2.u.pudar, H.pudar); GL.layarPenuh(); }
  return { muat, tambah, siapkan, tempel, kosong() { hadir = []; }, get siap() { return n > 0; }, get ada() { return !!(hadir[0] || hadir[1]); }, rangka, NB };
})();
