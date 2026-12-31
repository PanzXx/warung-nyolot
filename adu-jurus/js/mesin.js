// Mesin gambar: kanvas, mutu, ukuran, cahaya bersama, dan urutan menggambar. Semua bahan dibuat sendiri (ShaderMaterial), warnanya dihitung linear lalu diakar di akhir shader.
// Ukuran kanvas hanya boleh diubah tepat sebelum menggambar, supaya layar tidak berkedip hitam.
const Mesin = (() => {
  // Uniform yang dipakai semua bahan: cukup diubah di sini. cetak = bingkai benturan (gambar jadi hitam putih seperti tinta), senter = cahaya ledakan terdekat
  const U = { waktu: { value: 0 }, arah: { value: null }, sinar: { value: null }, teduh: { value: null }, tepi: { value: null }, kabut: { value: null }, kabutJauh: { value: null }, cetak: { value: null }, senterP: { value: null }, senterC: { value: null }, redup: { value: null }, mata: { value: null } };
  const KEP = `precision highp float; precision highp int; uniform float waktu; uniform vec3 arah,sinar,teduh,tepi,mata; uniform vec4 kabut,cetak,senterP,redup; uniform vec3 senterC; uniform vec2 kabutJauh;
float acak(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float riak(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(acak(i),acak(i+vec2(1,0)),f.x),mix(acak(i+vec2(0,1)),acak(i+vec2(1,1)),f.x),f.y); }
float awan(vec2 p){ return riak(p)*.55+riak(p*2.1+7.3)*.28+riak(p*4.3+2.1)*.17; }
vec3 udara(vec3 c,vec3 p){ float d=length(p-mata); float k=kabut.a*smoothstep(kabutJauh.x,kabutJauh.y,d); return mix(c,kabut.rgb,k); }
// akhir: ruangan yang digelapkan (redup.a) dan bingkai benturan
vec3 akhir(vec3 c,float orang){ c=mix(c,redup.rgb*(.35+.65*dot(c,vec3(.3,.6,.1))),redup.a*(1.-orang)); if(cetak.a>0.){ float l=dot(c,vec3(.3,.6,.1)); vec3 k=orang>.5?mix(vec3(.004),cetak.rgb,smoothstep(.55,.62,l)):mix(cetak.rgb,vec3(.004),smoothstep(.0,.9,1.-l)*.0); c=mix(c,k,cetak.a); } return sqrt(max(c,0.)); }
`;
  let R = null, kanvas = null, layar, kamera, mutu = 1, dpr = 1, lebar = 2, tinggi = 2, perlu = true, skala = 1, T = null; const kena = [];
  const bahan = (vs, fs, o = {}) => new T.ShaderMaterial({ glslVersion: '300 es', vertexShader: 'precision highp float; precision highp int; uniform float waktu;\n' + vs, fragmentShader: KEP + fs, ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
  function siap(k, m) {
    T = THREE; kanvas = k; mutu = m; R = new T.WebGLRenderer({ canvas: k, antialias: m > 0, alpha: false, stencil: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = false; R.info.autoReset = false; R.sortObjects = true; 
    U.arah.value = new T.Vector3(-.4, .75, .5).normalize(); for (const n of ['sinar', 'teduh', 'tepi', 'senterC', 'mata']) U[n].value = new T.Vector3(1, 1, 1); for (const n of ['kabut', 'cetak', 'senterP', 'redup']) U[n].value = new T.Vector4(0, 0, 0, 0); U.kabutJauh.value = new T.Vector2(20, 90);
    layar = new T.Scene(); kamera = new T.PerspectiveCamera(42, 1, .12, 420); layar.matrixAutoUpdate = false; addEventListener('resize', () => { perlu = true; }); return R;
  }
  const batasDpr = () => mutu === 0 ? 1 : mutu === 1 ? 1.35 : 2;
  function terapUkur() { if (!perlu) return; perlu = false; const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); dpr = Math.min(devicePixelRatio || 1, batasDpr()) * skala; R.setPixelRatio(dpr); R.setSize(w, h, false); lebar = w; tinggi = h; kamera.aspect = w / h; kamera.updateProjectionMatrix(); for (const f of kena) f(w, h, dpr); }
  let lewat = false; function gambar(sebelum) { if (lewat) return; terapUkur(); U.mata.value.copy(kamera.position); R.info.reset(); if (sebelum) sebelum(); R.setRenderTarget(null); R.clear(true, true, true); R.render(layar, kamera); }
  // Kelancaran: kalau rata-rata waktu bingkai kepanjangan, ketajamannya turun sedikit demi sedikit; naik lagi kalau lega
  let jml = 0, n = 0, lega = 0; function ukurLaju(ms) { if (ms > 120) return; jml += ms; if (++n < 45) return; const r = jml / n; jml = n = 0; if (r > 21.5 && skala > .62) { skala = Math.max(.62, skala - .1); perlu = true; lega = -4; } else if (r < 17.6 && skala < 1) { if (++lega > 6) { skala = Math.min(1, skala + .08); perlu = true; lega = 0; } } else lega = Math.min(lega, 0); }
  return { siap, bahan, U, KEP, gambar, ukurLaju, get R() { return R; }, get layar() { return layar; }, get kamera() { return kamera; }, get mutu() { return mutu; }, set mutu(v) { mutu = v; perlu = true; }, get lebar() { return lebar; }, get tinggi() { return tinggi; }, get dpr() { return dpr; }, get skala() { return skala; }, set lewat(v) { lewat = v; }, kunci(s) { skala = s; perlu = true; }, saatUkur(f) { kena.push(f); perlu = true; }, info: () => R.info.render };
})();
