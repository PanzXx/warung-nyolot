// Peta cahaya arena, dihitung kartu grafis: bayangan bangunan menurut arah matahari, sudut-sudut yang teduh (ambient occlusion), dan pantulan petarung di arena yang basah.
// Bayangan dan sudut teduh dibuat sekali waktu arenanya dipasang, jadi tiap bingkai hanya membaca satu titik. Pantulan digambar ulang tiap bingkai, kecil, hanya di lantai yang mengilap.
// Mutu 0 tidak memakai semuanya. Isinya dipakai shader di js/arena.js lewat KODE.
const Peta = (() => {
  const LUAS = 20, SETENGAH = 34; let T = null, tM, tA, tL, tC, kamC, siapN = -1, hidup = false; // LUAS = setengah sisi lantai yang dipetakan, SETENGAH = setengah sisi peta matahari (meter)
  const v = x => ({ value: x }), U = { tMatahari: v(null), tLantai: v(null), tCermin: v(null), mMatahari: v(null), mCermin: v(null), pakai: v(null) }; // pakai: bayangan, pantulan, bayangan awan, kilat di langit
  const KODE = `uniform sampler2D tMatahari,tLantai,tCermin; uniform mat4 mMatahari,mCermin; uniform vec4 pakai,kabutV;
float klt(){ return pakai.w*pow(max(0.,riak(vec2(waktu*.7,2.))-.90)*9.,2.); }
#if defined(HEMAT) || defined(GERAK)
float kenaSinar(vec3 P,vec3 n){ return 1.; } vec3 kabutTebal(vec3 c,vec3 P){ return c; } vec4 pantul(vec3 P,vec2 g){ return vec4(0.); }
#else
float dlm(ivec2 i,float z){ vec4 c=texelFetch(tMatahari,i,0); return step(z,c.r+c.g/255.); }
float kenaSinar(vec3 P,vec3 n){ if(pakai.x<.5) return 1.; vec3 q=(mMatahari*vec4(P+n*.14,1.)).xyz*.5+.5; if(abs(q.x-.5)>.49||abs(q.y-.5)>.49) return 1.; float z=q.z-.0025; vec2 g=q.xy*vec2(textureSize(tMatahari,0))-.5,f=fract(g); ivec2 i=ivec2(floor(g)); return mix(mix(dlm(i,z),dlm(i+ivec2(1,0),z),f.x),mix(dlm(i+ivec2(0,1),z),dlm(i+ivec2(1,1),z),f.x),f.y); }
// kabut bervolume: kepekatannya dijumlahkan di beberapa titik sepanjang pandangan. Hanya di luar lingkaran main dan hanya rendah, jadi petarungnya tidak pernah tertutup
vec3 kabutTebal(vec3 c,vec3 P){ vec3 d=P-mata; float s=0.; if(P.y>9.) return c;
#ifdef HALUS
  const int N=4;
#else
  const int N=2;
#endif
  for(int i=0;i<N;i++){ vec3 q=mata+d*(1.-.66*(float(N-1-i)+.25)/float(N)); float n=riak(q.xz*.17+vec2(waktu*.06,waktu*.035)+q.y*.25)*.7+riak(q.zx*.45-waktu*.07+q.y*.6)*.3; s+=smoothstep(10.,18.,length(q.xz))*exp(-max(q.y,0.)*.40)*(.25+smoothstep(.34,.72,n)); } s*=4./float(N); return mix(c,kabutV.rgb,(1.-exp(-s*min(length(d),34.)*.014))*kabutV.a); }
vec4 pantul(vec3 P,vec2 g){ if(pakai.y<.5) return vec4(0.); vec4 q=mCermin*vec4(P+vec3(g.x,0.,g.y),1.); vec4 c=textureLod(tCermin,q.xy/q.w*.5+.5,0.); return vec4(c.rgb*c.rgb,c.a); }
#endif
`;
  const VS = 'precision highp float; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', FS = 'precision highp float; out vec4 o; void main(){ float z=gl_FragCoord.z*255.; o=vec4(floor(z)/255.,fract(z),0.,1.); }', VQ = 'out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
  const FL = `precision highp float; in vec2 u; out vec4 o; uniform sampler2D tM,tA; uniform mat4 mM; void main(){ vec2 p=(u-.5)*${(LUAS * 2).toFixed(1)}; vec3 q=(mM*vec4(p.x,.03,p.y,1.)).xyz*.5+.5; float s=0.,n=0.,a=0.,w=0.; for(int i=0;i<28;i++){ float r=sqrt((float(i)+.5)/28.),b=float(i)*2.39996; vec2 d=vec2(cos(b),sin(b))*r; vec4 c=textureLod(tM,q.xy+d*.0052,0.); s+=step(q.z-.002,c.r+c.g/255.); n+=1.; float R=.12+r*2.1; vec2 e=(p+d*(R/r))/${(LUAS * 2).toFixed(1)}+.5; vec4 h=textureLod(tA,e,0.); float y=(1.-(h.r+h.g/255.))*40.; float k=1.15-r; a+=clamp(y/R,0.,1.)*k; w+=k; } o=vec4(s/n,1.-min(.62,a/w*.95),0.,1.); }`;
  const tgt = (n, l) => new T.WebGLRenderTarget(n, n, { depthBuffer: l, stencilBuffer: false, minFilter: l ? T.NearestFilter : T.LinearFilter, magFilter: l ? T.NearestFilter : T.LinearFilter, generateMipmaps: false });
  function siap() { if (T) return; T = THREE; U.mMatahari.value = new T.Matrix4(); U.mCermin.value = new T.Matrix4(); U.pakai.value = new T.Vector4(0, 0, 0, 0); Mesin.pra(cermin); }
  // Dipanggil sekali waktu arenanya dipasang. bangunan = geometri arena
  function panggang(bangunan, A) {
    siap(); hidup = false; U.pakai.value.set(0, 0, 0, A.kilat ? 1 : 0); const m = Mesin.mutu; if (!m) return; const R = Mesin.R, n = m > 1 ? 2048 : 1024, sc = new T.Scene(), bh = new T.ShaderMaterial({ glslVersion: '300 es', vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }), j = new T.Mesh(bangunan, bh); j.frustumCulled = false; sc.add(j);
    if (siapN !== n) { for (const t of [tM, tA, tL]) if (t) t.dispose(); tM = tgt(n, true); tA = tgt(512, true); tL = tgt(n / 2, false); siapN = n; }
    const k = new T.OrthographicCamera(-SETENGAH, SETENGAH, SETENGAH, -SETENGAH, 1, 170), a = Mesin.U.arah.value; k.position.set(a.x * 85, a.y * 85, a.z * 85); k.lookAt(0, 0, 0); k.updateMatrixWorld(); U.mMatahari.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); const gambar = (t, q) => { R.setRenderTarget(t); R.setClearColor(0xffffff, 1); R.clear(true, true, false); R.render(sc, q); };
    gambar(tM, k); const at = new T.OrthographicCamera(LUAS, -LUAS, LUAS, -LUAS, 0, 40); at.position.set(0, 40, 0); at.up.set(0, 0, 1); at.lookAt(0, 0, 0); at.updateMatrixWorld(); gambar(tA, at);
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const bl = new T.ShaderMaterial({ glslVersion: '300 es', vertexShader: VQ, fragmentShader: FL, uniforms: { tM: v(tM.texture), tA: v(tA.texture), mM: v(U.mMatahari.value) }, depthTest: false, depthWrite: false }), jl = new T.Mesh(q, bl), sl = new T.Scene(); jl.frustumCulled = false; sl.add(jl); R.setRenderTarget(tL); R.render(sl, at); R.setRenderTarget(null); R.setClearColor(0, 1); q.dispose(); bl.dispose(); bh.dispose();
    U.tMatahari.value = tM.texture; U.tLantai.value = tL.texture; U.pakai.value.set(1, A.air ? 1 : 0, A.mega || 0, A.kilat ? 1 : 0); hidup = !!A.air; if (hidup && !tC) { tC = tgt(4, true); tC.texture.minFilter = tC.texture.magFilter = T.LinearFilter; }
  }
  // Pantulan: dunia dilihat dari bawah lantai. Yang ikut hanya lapisan 1 (petarung, benda, cahaya jurus)
  let a, b, c; function cermin() {
    if (!hidup || Alam.ada || Mesin.ringan) { U.pakai.value.y = 0; return; } U.pakai.value.y = 1; const R = Mesin.R, k = Mesin.kamera, s = Mesin.mutu > 1 ? .5 : .36, w = Math.max(2, Math.round(Mesin.lebar * Mesin.dpr * s)), h = Math.max(2, Math.round(Mesin.tinggi * Mesin.dpr * s)); if (tC.width !== w || tC.height !== h) tC.setSize(w, h); if (!kamC) { kamC = new T.PerspectiveCamera(); kamC.layers.set(1); a = new T.Vector3(); b = new T.Vector3(); c = new T.Vector3(); }
    const E = k.matrixWorld.elements; kamC.position.set(E[12], -E[13], E[14]); kamC.up.set(E[4], -E[5], E[6]); kamC.lookAt(E[12] - E[8], -E[13] + E[9], E[14] - E[10]); kamC.fov = Math.min(100, k.fov * 1.12); kamC.aspect = k.aspect * 1.18; kamC.near = .12; kamC.far = 80; kamC.updateProjectionMatrix(); kamC.updateMatrixWorld(); U.mCermin.value.multiplyMatrices(kamC.projectionMatrix, kamC.matrixWorldInverse); Mesin.U.mata.value.copy(kamC.position); U.tCermin.value = null; R.setRenderTarget(tC); R.setClearColor(0, 0); R.clear(true, true, false); R.render(Mesin.layar, kamC); R.setClearColor(0, 1); R.setRenderTarget(null); U.tCermin.value = tC.texture;
  }
  return { KODE, U, siap, panggang, LUAS };
})();
