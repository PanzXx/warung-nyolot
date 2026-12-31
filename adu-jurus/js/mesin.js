// Mesin gambar: kanvas, mutu, ukuran, cahaya bersama, dan urutan menggambar. Semua bahan dibuat sendiri (ShaderMaterial), warnanya dihitung linear lalu diakar di akhir shader.
// kel = skala keluaran: .5 waktu digambar ke gambar antara js/pasca.js, 1 waktu langsung ke layar. Ukuran kanvas hanya boleh diubah tepat sebelum menggambar, supaya layar tidak berkedip hitam.
const Mesin = (() => {
  // Uniform yang dipakai semua bahan: cukup diubah di sini. cetak = bingkai benturan: latar jadi satu warna, petarung jadi tinta (tintaG gelapnya, tintaT terangnya); senter = cahaya ledakan terdekat
  const U = { waktu: { value: 0 }, arah: { value: null }, sinar: { value: null }, teduh: { value: null }, tepi: { value: null }, kabut: { value: null }, kabutJauh: { value: null }, cetak: { value: null }, tintaG: { value: null }, tintaT: { value: null }, senterP: { value: null }, senterC: { value: null }, redup: { value: null }, mata: { value: null }, kel: { value: 1 } };
  const KEP = `precision highp float; precision highp int; uniform float waktu; uniform vec3 arah,sinar,teduh,tepi,mata; uniform vec4 kabut,cetak,senterP,redup; uniform vec3 senterC,tintaG,tintaT; uniform vec2 kabutJauh; uniform float kel;
float acak(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float riak(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(acak(i),acak(i+vec2(1,0)),f.x),mix(acak(i+vec2(0,1)),acak(i+vec2(1,1)),f.x),f.y); }
float awan(vec2 p){ return riak(p)*.55+riak(p*2.1+7.3)*.28+riak(p*4.3+2.1)*.17; }
vec3 udara(vec3 c,vec3 p){ float d=length(p-mata); float k=kabut.a*smoothstep(kabutJauh.x,kabutJauh.y,d); return mix(c,kabut.rgb,k); }
// akhir: ruangan yang digelapkan (redup.a) dan bingkai benturan
vec3 akhir(vec3 c,float orang){ c=mix(c,redup.rgb*(.35+.65*dot(c,vec3(.3,.6,.1))),redup.a*(1.-orang)); if(cetak.a>0.){ float l=dot(c,vec3(.3,.6,.1)); vec3 k=orang>.5?mix(tintaG,tintaT,smoothstep(.55,.62,l)):cetak.rgb; c=mix(c,k,cetak.a); } return sqrt(max(c,0.)); }
`;
  let R = null, kanvas = null, layar, kamera, mutu = 1, dpr = 1, lebar = 2, tinggi = 2, perlu = true, skala = 1, T = null; const kena = [];
  const bahan = (vs, fs, o = {}) => new T.ShaderMaterial({ glslVersion: '300 es', vertexShader: 'precision highp float; precision highp int; uniform float waktu;\n' + vs, fragmentShader: KEP + fs.replace('void main(){', 'void isi(){') + '\nvoid main(){ isi(); o.rgb*=kel; }', ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
  function siap(k, m) {
    T = THREE; kanvas = k; mutu = m; R = new T.WebGLRenderer({ canvas: k, antialias: false, alpha: false, stencil: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = false; R.info.autoReset = false; R.sortObjects = true; Pasca.siap(R, m);
    U.arah.value = new T.Vector3(-.4, .75, .5).normalize(); for (const n of ['sinar', 'teduh', 'tepi', 'senterC', 'mata', 'tintaG', 'tintaT']) U[n].value = new T.Vector3(1, 1, 1); for (const n of ['kabut', 'cetak', 'senterP', 'redup']) U[n].value = new T.Vector4(0, 0, 0, 0); U.kabutJauh.value = new T.Vector2(20, 90);
    layar = new T.Scene(); kamera = new T.PerspectiveCamera(42, 1, .12, 420); layar.matrixAutoUpdate = false; addEventListener('resize', () => { perlu = true; }); return R;
  }
  const batasDpr = () => mutu === 0 ? 1 : mutu === 1 ? 1.35 : 2;
  function terapUkur() { if (!perlu) return; perlu = false; const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); const ps = Pasca.ada, d0 = Math.min(devicePixelRatio || 1, batasDpr()); dpr = d0 * skala; const pr = ps ? d0 : dpr; if (R.getPixelRatio() !== pr || kanvas.width !== Math.floor(w * pr) || kanvas.height !== Math.floor(h * pr)) { R.setPixelRatio(pr); R.setSize(w, h, false); } if (ps) Pasca.ukuran(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr))); lebar = w; tinggi = h; kamera.aspect = w / h; kamera.updateProjectionMatrix(); for (const f of kena) f(w, h, dpr); }
  let lewat = false; function gambar(sebelum) { if (lewat) return; terapUkur(); R.info.reset(); kamera.updateMatrixWorld(); U.kel.value = 1; for (const f of pra) f(); if (sebelum) sebelum(); U.mata.value.copy(kamera.position); if (Pasca.ada) { U.kel.value = .5; Pasca.gambar(layar, kamera, olah()); U.kel.value = 1; return; } R.setRenderTarget(null); R.clear(true, true, true); R.render(layar, kamera); }
  // pra = yang digambar lebih dulu (js/peta.js: bayangan bangunan, pantulan di air), olah = bahan untuk js/pasca.js (diisi js/panggung.js)
  const pra = []; let olah = () => ({ gelombang: [], panas: [], matahari: null, waktu: 0 });
  // Kelancaran: kalau rata-rata waktu bingkai kepanjangan, ketajamannya turun sedikit demi sedikit; naik lagi kalau lega. Sudah paling rendah tapi masih berat = ringan: pantulan dan berkas matahari dimatikan
  let jml = 0, n = 0, lega = 0, ringan = false; function ukurLaju(ms) { if (ms > 120) return; jml += ms; if (++n < 45) return; const r = jml / n; jml = n = 0; if (r > 21.5 && skala > .62) { skala = Math.max(.62, skala - .1); perlu = true; lega = -4; } else if (r > 24 && skala <= .62) ringan = true; else if (r < 17.6 && skala < 1) { if (++lega > 6) { skala = Math.min(1, skala + .08); perlu = true; lega = 0; } } else lega = Math.min(lega, 0); }
  // Bingkai cetak: w = warna latar, g dan t = tinta gelap dan terang petarungnya. Tanpa isi = mati
  function cetak(w, t = w, g = [.004, .004, .004]) { if (!w) { U.cetak.value.w = 0; return; } U.cetak.value.set(...w, 1); U.tintaT.value.set(...t); U.tintaG.value.set(...g); }
  return { siap, bahan, cetak, U, KEP, gambar, ukurLaju, get R() { return R; }, get layar() { return layar; }, get kamera() { return kamera; }, get mutu() { return mutu; }, set mutu(v) { if (v !== mutu) { mutu = v; Pasca.siap(R, v); } perlu = true; }, pra(f) { pra.push(f); }, set olah(f) { olah = f; }, get lebar() { return lebar; }, get tinggi() { return tinggi; }, get dpr() { return dpr; }, get skala() { return skala; }, set lewat(v) { lewat = v; }, kunci(s) { skala = s; perlu = true; }, saatUkur(f) { kena.push(f); perlu = true; }, get ringan() { return ringan; }, info: () => R.info.render };
})();
