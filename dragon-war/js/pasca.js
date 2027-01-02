// Pengolahan gambar akhir: cahaya berpendar, berkas matahari, kabur kecepatan, udara bergetar karena panas, pemetaan warna ACES, dan nada tiap langit.
// Dunia digambar ke gambar antara 10 bit per warna, isinya akar(warna) / 2, jadi muat sampai empat kali putih, hanya 4 byte per titik, dan diterima semua HP WebGL2. Alfanya 0 untuk naga: yang kabur waktu melesat hanya dunianya.
const Pasca = (() => {
  let T = null, R = null, S = null, A = [], B = [], G = null, ada = false, W = 0, H = 0, layarQ, kam, jala, mT, mK, mN, mG, mA; const v = x => ({ value: x }), U = { tS: v(null), tB: v(null), tG: v(null), px: v(null), rasio: v(1), nada: v(null), bayang: v(null), terang: v(null), mth: v(null), mthW: v(null), kejut: v(0), polos: v(0), panas: v([]), waktu: v(0), laju: v(null), kilat: v(null), pita: v(0) }, C = { t: v(null), a: v(null), e: v(null), k: v(1) };
  let nadaKini = { n: [.80, 1.10, .80, .34], bayang: [.10, .12, .30], terang: [1.03, 1, .96] };
  const KEP = `precision highp float; in vec2 u; out vec4 o; vec3 buka(vec3 c){ c*=2.; return c*c; } vec3 lipat(vec3 c){ return sqrt(clamp(c,0.,4.))*.5; }
`;
  const SM = [], bahan = (fs, un, l = {}) => { const m = new T.ShaderMaterial({ glslVersion: '300 es', vertexShader: 'out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: KEP + fs, uniforms: un, depthTest: false, depthWrite: false, ...l }); SM.push(m); return m; };
  const target = o => new T.WebGLRenderTarget(4, 4, { type: 'UNSIGNED_INT_2_10_10_10_REV', format: T.RGBAFormat, internalFormat: 'RGB10_A2', minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o });
  function siap(r, mutu) {
    T = THREE; R = r; buang(); if (!mutu || Pasca.mati) return false; const g = r.getContext(); S = target({ depthBuffer: true, samples: mutu > 1 ? 4 : 2, resolveDepthBuffer: false }); const n = mutu > 1 ? 5 : 4; A = Array.from({ length: n }, () => target()); B = Array.from({ length: n - 1 }, () => target()); G = target();
    ukuran(64, 32); let ok = true; for (const t of [S, A[0]]) { r.setRenderTarget(t); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) ok = false; } r.setRenderTarget(null); if (!ok) { buang(); return false; }
    if (!layarQ) {
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); q.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); layarQ = new T.Scene(); kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); jala = new T.Mesh(q); jala.frustumCulled = false; layarQ.add(jala); layarQ.matrixAutoUpdate = false;
      U.px.value = new T.Vector2(); C.e.value = new T.Vector2(); for (const k of ['nada', 'laju', 'kilat']) U[k].value = new T.Vector4(); for (const k of ['bayang', 'terang', 'mth', 'mthW']) U[k].value = new T.Vector3(1, .8, .5); U.panas.value = Array.from({ length: 4 }, () => new T.Vector4());
      mT = bahan('uniform sampler2D tS; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 c=buka(textureLod(tS,u+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.),0.).rgb); float l=max(c.r,max(c.g,c.b)),k=max(l-1.5,0.); s+=c*(k*k/(k+.5))/max(l,.001); } o=vec4(lipat(s*.25),1.); }', U);
      mK = bahan('uniform sampler2D t; uniform vec2 e; void main(){ vec3 s=buka(textureLod(t,u,0.).rgb)*4.; for(int i=0;i<4;i++) s+=buka(textureLod(t,u+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.),0.).rgb); o=vec4(lipat(s/8.),1.); }', C);
      mN = bahan('uniform sampler2D t,a; uniform vec2 e; uniform float k; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i%2==0?-1.:1.,i<2?-1.:1.); s+=buka(textureLod(t,u+e*d,0.).rgb)*2.+buka(textureLod(t,u+e*2.*(i<2?vec2(d.x,0.):vec2(0.,d.x)),0.).rgb); } o=vec4(lipat(s/12.*k+buka(textureLod(a,u,0.).rgb)),1.); }', C);
      // berkas matahari: langit terang di sekitar matahari ditarik menjauh darinya; pulau dan naga menghalanginya
      mG = bahan('uniform sampler2D tS; uniform vec3 mth,mthW; uniform float rasio; void main(){ vec2 a=(mth.xy-u)*.86/14.,p=u+a*.7*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); float s=0.,w=1.; for(int i=0;i<14;i++){ vec2 q=(p-mth.xy)*vec2(rasio,1.); vec4 t=textureLod(tS,p,0.); vec3 c=buka(t.rgb); s+=smoothstep(.95,2.2,c.r+c.g*.6)*w*exp(-dot(q,q)*5.)*step(0.,p.y)*step(p.y,1.)*t.a; w*=.94; p+=a; } o=vec4(lipat(mthW*s*.088*mth.z),1.); }', U);
      mA = bahan(`uniform sampler2D tS,tB,tG; uniform vec4 panas[4],nada,laju,kilat; uniform vec3 bayang,terang,mth; uniform vec2 px; uniform float rasio,kejut,polos,waktu,pita; float riak(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1,0),vec2(12.99,78.23)),dot(i+vec2(0,1),vec2(12.99,78.23)),dot(i+vec2(1),vec2(12.99,78.23))))*437.58); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 p=u,s=vec2(rasio,1.),g=vec2(0.);
 for(int i=0;i<4;i++) if(panas[i].w>0.){ vec2 q=(u-panas[i].xy)*s/panas[i].z; float k=exp(-dot(q,q)*2.)*panas[i].w; if(k>.0004) g+=(vec2(riak(vec2(u.x*rasio*22.,u.y*22.-waktu*6.)),riak(vec2(u.x*rasio*22.+9.,u.y*22.-waktu*5.)))-.5)*k; }
 p+=g/s; vec4 t0=textureLod(tS,p,0.); vec3 c=buka(t0.rgb); vec2 e=(u-.5)*dot(u-.5,u-.5)*kejut; if(dot(e,e)>1e-8){ c.r=buka(textureLod(tS,p-e,0.).rgb).r; c.b=buka(textureLod(tS,p+e,0.).rgb).b; }
 // kabur kecepatan: dunia ditarik menjauh dari titik tujuan, naga (alfa 0) tetap tajam
 if(laju.z>.001){ vec2 a=(u-laju.xy); float j=dot(a*s,a*s); vec2 k=a*laju.z*min(1.,j*3.2)/6.; float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 m=c; float w=1.; for(int i=0;i<6;i++){ vec4 t=textureLod(tS,p-k*(float(i)+n),0.); m+=buka(t.rgb)*t.a; w+=t.a; } c=mix(c,m/w,t0.a); }
 c+=buka(textureLod(tB,p,0.).rgb)*nada.z; if(mth.z>.01){ vec3 b=vec3(0.); vec2 e2=vec2(1.5)/vec2(textureSize(tG,0)); for(int i=0;i<4;i++) b+=buka(textureLod(tG,p+e2*vec2(i%2==0?-1.:1.,i<2?-1.:1.),0.).rgb); c+=b*.25; }
 vec2 q=u-.5; c*=1.-dot(q,q)*nada.w; c=mix(c,kilat.rgb,kilat.a); c=aces(c*nada.x)*1.06; float l=dot(c,vec3(.30,.59,.11)); c=mix(vec3(l),c,nada.y*(1.-polos)); c=c*mix(vec3(1.),terang,smoothstep(.15,.85,l))+bayang*(1.-l)*(1.-l)*.10;
 if(pita>0.){ float h=.5-pita*.125; c*=smoothstep(h+.002,h,abs(u.y-.5)); }
 o=vec4(sqrt(clamp(c,0.,1.))+(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.,1.); }`, U); mA.toneMapped = false;
    }
    ada = true; W = H = 0; return true;
  }
  function buang() { ada = false; for (const t of [S, G, ...A, ...B]) if (t) t.dispose(); S = G = null; A = []; B = []; }
  function ukuran(w, h) { if (W === w && H === h) return; W = w; H = h; const b = n => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))]; S.setSize(w, h); A.forEach((t, i) => t.setSize(...b(4 << i))); B.forEach((t, i) => t.setSize(...b(4 << i))); G.setSize(...b(4)); if (U.px.value) U.px.value.set(1 / w, 1 / h); }
  const lukis = (m, t) => { jala.material = m; R.setRenderTarget(t); R.render(layarQ, kam); };
  // semua program pasca disusun bersamaan sejak awal pemuatan
  function susun() { const s = new T.Scene(); for (const m of SM) s.add(new T.Mesh(jala.geometry, m)); return R.compileAsync(s, kam); }
  function nada(n) { nadaKini = { ...nadaKini, ...(n || {}) }; }
  let a3 = null; const keLayar = (x, y, z, k) => { a3 = a3 || new T.Vector3(); a3.set(x, y, z); const c = k.position, jr = Math.hypot(x - c.x, y - c.y, z - c.z); a3.project(k); return [a3.x * .5 + .5, a3.y * .5 + .5, a3.z < 1 ? jr : -1]; };
  // o = { panas: [[x, y, z, jari, kuat], ..], matahari: arah, berkas, warnaBerkas, kejut, polos, laju: 0..1, kilat: [r, g, b, a], pita: 0..1 (layar lebar) }
  function gambar(layar, k, o) {
    R.setRenderTarget(S); R.clear(true, true, true); R.render(layar, k); const tan = Math.tan(k.fov * Math.PI / 360) * 2; U.rasio.value = W / H; U.waktu.value = o.waktu || 0; U.nada.value.set(...nadaKini.n); U.bayang.value.set(...nadaKini.bayang); U.terang.value.set(...nadaKini.terang);
    U.panas.value.forEach((q, i) => { const p = o.panas && o.panas[i]; if (!p || p[4] < .02) { q.w = 0; return; } const [x, y, j] = keLayar(p[0], p[1], p[2], k); if (j < 1) { q.w = 0; return; } const s = Math.min(.7, p[3] / (j * tan)); q.set(x, y, Math.max(.01, s), p[4] * Math.min(.030, s * .12)); });
    let ms = 0; if (o.matahari) { const m = o.matahari, [x, y, j] = keLayar(k.position.x + m.x * 300, k.position.y + m.y * 300, k.position.z + m.z * 300, k); if (j > 0) { const t = Math.max(Math.abs(x - .5), Math.abs(y - .5)); ms = Math.max(0, 1 - Math.max(0, t - .5) / .6) * (o.berkas === undefined ? 1 : o.berkas); } U.mth.value.set(x, y, ms); if (o.warnaBerkas) U.mthW.value.set(...o.warnaBerkas); } U.mth.value.z = ms; U.kejut.value = o.kejut || 0; U.polos.value = o.polos || 0; U.pita.value = o.pita || 0; const L = o.tujuan || [.5, .5]; U.laju.value.set(L[0], L[1], o.laju || 0, 0); U.kilat.value.set(...(o.kilat || [1, 1, 1, 0]));
    U.tS.value = S.texture; if (ms > .01 && !o.ringan) { lukis(mG, G); U.tG.value = G.texture; } else U.mth.value.z = 0; lukis(mT, A[0]); for (let i = 1; i < A.length; i++) { C.t.value = A[i - 1].texture; C.e.value.set(1 / A[i - 1].width, 1 / A[i - 1].height); lukis(mK, A[i]); } for (let i = B.length - 1; i >= 0; i--) { const d = i === B.length - 1 ? A[i + 1] : B[i + 1]; C.t.value = d.texture; C.a.value = A[i].texture; C.e.value.set(.5 / d.width, .5 / d.height); C.k.value = .95; lukis(mN, B[i]); } U.tB.value = B[0].texture; lukis(mA, null);
  }
  return { siap, susun, buang, ukuran, gambar, nada, U, get ada() { return ada; }, get S() { return S; } };
})();
