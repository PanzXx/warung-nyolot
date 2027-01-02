// Adegan di ujung kombo. Simulasinya beku (S.fk) selama potongan-potongan pendek ini diputar, lalu pukulannya benar-benar masuk dan lawannya terlempar.
// Lengkap = tiga potongan, pendek = satu. Tiap potongan: jurus#pukulan keberapa, lalu gayanya (warna, merah, putih, hitam, rontgen bagian tubuh, atau biasa = kamera dan gerak lambat saja). Waktunya dibaca dari simulasi, jadi sama di dua HP.
const Sinema = (() => {
  const { sin, cos, min, max, hypot, PI, random, atan2 } = Math, { ST, LIST } = Laga, camp = (a, b, u) => a + (b - a) * u, naik = (v, a, b) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const LAMA = [32, 34, 34], KENA = 8, P1 = [1, 1, 1], POTONG = {
    ak: 'a4#0 biasa,a6#0 biasa,bx#0 biasa', rz: 'a5#1 warna,a6#3 rontgen dada,a7#0 hitam', dp: 'a5#0 warna,a7#0 merah,a8#0 rontgen kepala', kt: 'a3#0 putih,a5#1 warna,a6#0 merah', tb: 'a7#1 warna,a1#0 rontgen dada,a5#0 hitam', kp: 'a4#0 warna,ab#0 putih,a7#0 rontgen kepala', tj: 'a5#1 warna,a3#1 rontgen dada,m1#1 merah', sb: 'a5#0 warna,a6#3 rontgen dada,a6#4 merah', lm: 'a3#0 merah,a5#0 warna,a4#0 rontgen kaki', gb: 'a3#1 warna,a5#0 rontgen kepala,a7#1 hitam',
    gr: 'a6#1 warna,a5#0 merah,a6#5 rontgen dada', ng: 'a4#0 warna,a6#3 rontgen dada,a5#0 merah', kb: 'a3#1 warna,a4#0 rontgen kepala,a5#0 merah', md: 'a5#0 putih,a7#0 warna,a3#1 rontgen kepala', jr: 'a4#0 warna,a5#0 hitam,a6#3 rontgen dada', sk: 'a5#1 warna,a7#0 putih,a4#0 rontgen kepala', hk: 'a3#1 warna,a4#0 rontgen kepala,a8#2 merah', vp: 'a5#0 warna,a3#1 rontgen dada,a6#3 hitam', kr: 'a4#0 warna,a7#1 rontgen dada,a8#0 merah', rn: 'a4#0 warna,a5#0 putih,a7#0 rontgen dada', os: 'a5#0 merah,a6#4 hitam,a7#0 rontgen kepala' };
  // warna latar, tinta gelap, tinta terang petarungnya
  const PALET = { merah: [[.56, .012, .022], [.006, .003, .006], [.96, .92, .86]], putih: [[.90, .88, .84], [.006, .005, .009], [.62, .02, .035]], hitam: [[.006, .005, .010], [.86, .83, .76], [.62, .02, .035]] }, TITIK = { kepala: [23, 3, .16, .17], dada: [2, 2, .06, .24], kaki: [11, 14, .04, .22] };
  let G = null, F = null, K = null; const D3 = i => LIST[i], cari = {}, no = id => id in cari ? cari[id] : cari[id] = LIST.findIndex(m => m.id === id);

  // ---------- kerangka untuk rontgen: tulang panjang, rusuk, dan tengkorak, selalu di depan badannya ----------
  function siap() {
    if (K) return; const T = THREE, mt = Mesin.bahan('in vec4 aC; out vec3 vN,vP,vL; out float vJ; void main(){ vec4 p=instanceMatrix*vec4(position,1.); vN=mat3(instanceMatrix)*normal; vP=p.xyz; vL=position; vJ=aC.w; vec4 g=projectionMatrix*viewMatrix*p; g.z=g.z*.05-g.w*.94; gl_Position=g; }', `in vec3 vN,vP,vL; in float vJ; uniform vec4 luka; uniform vec3 tlg; out vec4 o; void main(){ vec3 n=normalize(vN),v=normalize(mata-vP); float s=dot(n,v),d=distance(vP,luka.xyz); if(vJ>1.5){ o=vec4(.03,.01,.03,1.); return; }
  vec3 c=tlg*mix(.34,1.,smoothstep(.30,.36,s))*mix(1.,1.12,smoothstep(.75,.8,s)); float k=smoothstep(.34,.06,d)*luka.w; float r=abs(riak(vP.xy*17.+vP.z*13.)-.5); c=mix(c,vec3(1.,.10,.06),k*.62); c=mix(c,vec3(.12,.0,.0),smoothstep(.05,.02,r)*step(.12,k)); c+=vec3(1.,.55,.3)*smoothstep(.10,.05,r)*smoothstep(.05,.02,abs(r-.06))*k; o=vec4(sqrt(c),1.); }`, { uniforms: { luka: { value: new T.Vector4(0, 0, 0, 0) }, tlg: { value: new T.Vector3(.86, .83, .74) } }, side: T.DoubleSide });
    const buat = (f, n) => { const t = Arena.tukang(); f(t); const m = new T.InstancedMesh(t.jadi(), mt, n); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; m.count = 0; Mesin.layar.add(m); return m; }, W = [1, 1, 1], { bubut } = Benda.alat;
    K = { mt, O: new T.Object3D(), M: new T.Matrix4(), M2: new T.Matrix4(), a: new T.Vector3(), b: new T.Vector3(), y: new T.Vector3(0, 1, 0),
      panjang: buat(t => bubut(t, [[-.03, 0], [-.02, 1], [.05, 1.15], [.12, .62], [.5, .48], [.88, .62], [.95, 1.2], [1.02, 1], [1.03, 0]], 7, W), 40),
      rusuk: buat(t => { const n = 18; for (let i = 0; i < n; i++) { const q = k => { const a = k / n * 5.4 + .44 - PI / 2; return [cos(a), -.32 * sin(a) - .1, sin(a)]; }, a = q(i), b = q(i + 1), r = .075; for (const [u, w] of [[[0, r], [r, 0]], [[r, 0], [0, -r]], [[0, -r], [-r, 0]], [[-r, 0], [0, r]]]) { const p = (e, z) => [e[0] * (1 + z[0]), e[1] + z[1], e[2] * (1 + z[0])]; t.segi(p(a, u), p(b, u), p(b, w), p(a, w), W, 0); } } }, 12),
      kepala: buat(t => { t.gumpal(0, .10, .01, .092, .102, .108, W, 0, .0, 2, true); t.kotak(0, -.045, -.045, .105, .075, .10, 0, W, 0, 1.2, 1.1); t.kotak(0, -.075, -.050, .092, .028, .085, 0, W, 0, 1.05, 1); for (const s of [-1, 1]) { t.gumpal(s * .038, .072, -.088, .026, .028, .02, W, 2, 0, 1, true); } t.kotak(0, .018, -.104, .020, .03, .02, 0, W, 2, .3, 1); for (let i = -2; i <= 2; i++) t.kotak(i * .017, -.044, -.0955, .003, .034, .01, 0, W, 2); }, 1) };
  }
  // Tulang panjang antara sendi i dan j
  const RUAS = [[4, 5, .030], [5, 6, .025], [7, 8, .030], [8, 9, .025], [10, 11, .036], [11, 12, .029], [13, 14, .036], [14, 15, .029], [6, 26, .022], [9, 27, .022], [12, 30, .024], [15, 31, .024], [24, 4, .02], [25, 7, .02]], PG = [[0, .98], [19, 1.06], [1, 1.13], [20, 1.20], [2, 1.27], [21, 1.35], [21, 1.42], [23, 1.52]];
  function kerangka(V, luka) {
    const M = V.B.M, J = Rangka.sendi(V.id), t = (i, p) => { const o = i * 12; return [M[o] * p[0] + M[o + 1] * p[1] + M[o + 2] * p[2] + M[o + 3], M[o + 4] * p[0] + M[o + 5] * p[1] + M[o + 6] * p[2] + M[o + 7], M[o + 8] * p[0] + M[o + 9] * p[1] + M[o + 10] * p[2] + M[o + 11]]; }, { O, a, b, y } = K; let n = 0;
    const taruh = (p, q, r, g = 1) => { a.set(...p); b.set(...q).sub(a); const l = b.length() || .001; O.position.copy(a); O.quaternion.setFromUnitVectors(y, b.divideScalar(l)); O.scale.set(r, l * g, r); O.updateMatrix(); K.panjang.setMatrixAt(n++, O.matrix); };
    for (const [i, j, r] of RUAS) taruh(t(i, J[i]), t(j, J[j]), r); for (let i = 0; i < PG.length - 1; i++) taruh(t(PG[i][0], [0, PG[i][1], .045]), t(PG[i + 1][0], [0, PG[i + 1][1], .045]), .030, .82); const q = J[10]; taruh(t(0, [q[0] * 1.3, .99, .02]), t(0, [-q[0] * 1.3, .99, .02]), .036); K.panjang.count = n; K.panjang.instanceMatrix.needsUpdate = true; K.panjang.visible = true;
    const pasang = (o, m, i, p, s) => { const e = i * 12, k = K.M.elements; for (let c = 0; c < 3; c++) { for (let r = 0; r < 3; r++) k[c * 4 + r] = M[e + r * 4 + c] * s[c]; k[c * 4 + 3] = 0; } const w = t(i, p); k[12] = w[0]; k[13] = w[1]; k[14] = w[2]; k[15] = 1; o.setMatrixAt(m, K.M); }; const U = Rangka.UKURAN[V.id];
    [[20, 1.15, .82], [2, 1.205, .95], [2, 1.26, 1.03], [21, 1.315, 1.02], [21, 1.37, .92], [21, 1.42, .72]].forEach(([i, h, s], k) => pasang(K.rusuk, k, i, [0, h, .0], [.125 * s * U.dada, .10, .092 * s])); pasang(K.rusuk, 6, 0, [0, .985, .01], [.115, .16, .085]); K.rusuk.count = 7; K.rusuk.instanceMatrix.needsUpdate = true; K.rusuk.visible = true; pasang(K.kepala, 0, 3, [0, 1.675, .0], [U.kepala, U.kepala, U.kepala]); K.kepala.count = 1; K.kepala.instanceMatrix.needsUpdate = true; K.kepala.visible = true;
    if (luka) K.mt.uniforms.luka.value.set(...luka);
  }
  const tutupKerangka = () => { if (K) K.panjang.visible = K.rusuk.visible = K.kepala.visible = false; };

  // ---------- mulai dan tutup ----------
  function mulai(e, S, V) {
    henti(); const A = V[e.i], B = V[e.d], p = S.P[e.i], q = S.P[e.d]; siap(); let ax = q.x - p.x, az = q.z - p.z, l = hypot(ax, az); if (l < 1) { ax = p.hx; az = p.hz; l = 1; } ax /= l; az /= l; const c = Mesin.kamera.position; let bx = q.x * .01, bz = q.z * .01; const r = hypot(bx, bz); if (r > 7.5) { bx *= 7.5 / r; bz *= 7.5 / r; } const sisi = (c.x - bx) * -az + (c.z - bz) * ax < 0 ? -1 : 1;
    const D = POTONG[A.id].split(',').map(s => { const [, id, k, gy, bg] = /^(\w+)#(\d) (\w+) ?(\w*)$/.exec(s), j = no(A.id + '_' + id), b = LIST[j].b[+k]; return { j, k: +k, T: b.a, gy: G.tenang() && gy !== 'rontgen' && gy !== 'biasa' ? 'warna' : gy, bg, jr: min(1.12, max(.62, (b.k ? b.k[2] : 120) * .0062)) }; });
    F = { A, B, S, ax, az, sx: -az * sisi, sz: ax * sisi, bx, bz, D: e.penuh ? D : [D[2].gy === 'rontgen' && !G.tenang() ? D[2] : D[0]], L: e.penuh ? LAMA : [34], ke: -1, kena: 0, luka: 0, w: G.tema(A.id).w, w2: G.tema(A.id).w2 }; Kamera.adegan(kamera); G.sembunyi(true); return true;
  }
  function henti() { if (!F) return; const f = F; F = null; Mesin.cetak(); tutupKerangka(); G.sembunyi(false); for (const v of [f.A, f.B]) { const p = f.S.P[v.i]; Sosok.lepas(v, p, f.S); } Kamera.adegan(null); Kamera.potong(); G.gelapkan(0); }
  const di = (x, y, z) => [F.bx + F.ax * x + F.sx * z, y, F.bz + F.az * x + F.sz * z];

  // Dipanggil sebelum badannya dihitung: menentukan pose dan letak dua petarung
  function pose(frak) {
    if (!F) return; const S = F.S; if (S.fk <= 0 || S.fi !== -1) return henti(); let t = S.sn - S.fk + frak, k = 0; const L = F.L; while (k < L.length - 1 && t >= L[k]) t -= L[k++]; const C = F.D[k], baru = k !== F.ke, { A, B } = F, m = LIST[C.j]; F.ke = k; F.t = t; F.C = C; if (baru) { F.kena = 0; F.luka = 0; F.arah = k % 2 ? -1 : 1; Efek.bersih(); if ((k || F.L.length < 2) && C.gy !== 'biasa') Efek.kilat(.55, F.w2); }
    const u = t / KENA, tA = t < KENA ? C.T - 7 + 7 * u * u : C.T + min(3.6, max(0, t - KENA - 3) * .16), sdA = atan2(F.az, F.ax), hit = t >= KENA, x = hit ? .30 * (1 - Math.exp(-(t - KENA) * .10)) : 0, a = di(-C.jr, 0, 0), b = di(x, 0, 0), udara = max(0, B.y > 90 && 0);
    Sosok.paksa(A, m.id, tA, 'sn' + k, a[0] * 100, udara, a[2] * 100, sdA, { potong: baru, st: ST.JURUS, f: { st: ST.JURUS, j: C.j, un: 0, film: 1, ks: 0, w: A.w }, laju: hit ? .25 : 1, lam: .9 });
    Sosok.paksa(B, B.id + (hit ? k % 2 ? '_kena1' : '_kena0' : '_tmkaget'), hit ? min(9, (t - KENA) * .42) : 8, 'sv' + k + (hit ? 'k' : ''), b[0] * 100, udara, b[2] * 100, sdA + PI, { potong: baru, st: hit ? ST.KENA : ST.DIAM, laju: hit ? .3 : 1, lam: 1.6 });
    if (hit && !F.kena) { F.kena = 1; F.luka = 1; pukul(k, C); }
  }
  function pukul(k, C) {
    const { A, B } = F, y = { kepala: 1.55, dada: 1.18, kaki: .55 }[C.bg] || 1.2, d = di(-.22, y, .05), akhir = k === F.L.length - 1; A.tebasM = LIST[C.j]; A.tebasN = C.k; Punggung.kena(B.pg, -1, .2 * F.arah, y / 1.7, 1.5); B.kilat = C.gy === 'warna' ? 1 : 0; B.warnaKilat = P1; B.getar = 9; G.goyang(.55 + .2 * akhir); Kamera.hentak(.07); G.suara(akhir ? 'telakB' : 'telak', 0, A); if (C.gy === 'rontgen') G.suara('patah'); else if (akhir && C.gy !== 'biasa') G.suara('belah'); if (C.gy === 'biasa') { B.kilat = .3; for (let i = 0; i < 3; i++) Efek.debu(d[0] + F.ax * .2 * i, d[2] + F.az * .2 * i, 1, G.debu()); return; }
    if (C.gy === 'warna' && !G.tenang()) F.cetak = 2.4; for (const q of [.9, .9]) Efek.benturan(...d, F.ax, F.az, F.w, q, .15); Efek.butir({ j: Efek.J.SILANG, x: d[0], y: d[1], z: d[2], u: .9, u2: 1.9 + .5 * akhir, w: C.gy === 'warna' ? P1 : F.w, n: .15, add: 1, r: .3, h: 0 }); Pukulan.bekas(A, ...d, [F.ax, .1, F.az], .9, false, F.w); Efek.gelombang(...d, 1.3, null, .4); Efek.senter(...d, F.w, 1.4); if (C.bg === 'kaki' || y < .7) Efek.debu(d[0], d[2], 1.2, G.debu());
  }
  // Dipanggil sesudah badannya dihitung: warna gambar, kerangka, garis kecepatan
  function rupa(dt) {
    if (!F || !F.C) return; const { A, B, C } = F, g = C.gy, p = PALET[g]; F.luka *= Math.exp(-.012 * dt); tutupKerangka(); for (const v of [A, B]) v.B.u.rupaW.value.w = 0;
    if (p) { Mesin.cetak(p[0], p[2], p[1]); G.gelapkan(0); } else if (F.cetak > 0) { F.cetak -= dt; Mesin.cetak(F.w2); } else Mesin.cetak();
    if (g === 'rontgen') { G.gelapkan(1, [.012, .018, .034]); A.B.u.rupaW.value.set(.060, .085, .150, 1); A.B.u.rupaB.value.set(0, 0, 3, 0); B.B.u.rupaW.value.set(.17, .020, .034, 1); B.B.u.rupaB.value.set(0, 0, 3, 0); const [i, , , r] = TITIK[C.bg], T = B.T, c = C.bg === 'kepala' ? T.kepala : C.bg === 'dada' ? T.dada : [(T.kakiK[0] + T.pinggul[0]) / 2, (T.kakiK[1] + T.pinggul[1]) / 2, (T.kakiK[2] + T.pinggul[2]) / 2]; void i; void r; kerangka(B, [...c, F.luka]); }
    else if (g === 'biasa') return G.gelapkan(.25, [.02, .02, .025]); else if (g === 'warna') G.gelapkan(.82, [F.w[0] * .10 + .012, F.w[1] * .10 + .010, F.w[2] * .10 + .018]); Efek.garis(F.t < KENA ? .5 : max(.25, .95 - (F.t - KENA) * .03), g === 'putih' ? [.05, .04, .06] : g === 'merah' ? [.10, .0, .01] : P1);
  }
  function kamera() {
    if (!F) return null; const C = F.C || F.D[0], t = F.t || 0, u = min(1, t / 34), e = 1 - (1 - u) ** 3, h = F.arah || 1, dt = naik(t, KENA - 1, KENA + 2), pos = (p, l, fov, g) => ({ p: jaga(di(...p)), l: di(...l), fov, g });
    if (C.gy === 'rontgen') { const y = { kepala: 1.52, dada: 1.18, kaki: .62 }[C.bg]; return pos([-.30 + .35 * e, y + .10, (2.15 - .35 * e)], [-.22 + .18 * e, y - .02, 0], 38, .09 * h); }
    if (C.gy !== 'warna' && C.gy !== 'biasa') return pos([-.55 + .25 * e, .72 + .1 * e, 3.5 - .55 * dt - .2 * e], [-C.jr * .45 + .1 * e, .98, 0], 38, -.13 * h);
    if (F.ke % 2) return pos([.95 + .2 * e, .50 + .12 * e, 2.15 - .25 * e], [-.42, 1.12, 0], 44, .13); return pos([-C.jr - .75 + .7 * e, .85 + .25 * e, 2.7 - .4 * e], [.05, 1.12, 0], 44, -.12);
  }
  const jaga = p => { const r = hypot(p[0], p[2]); if (r > 12) { p[0] *= 12 / r; p[2] *= 12 / r; } p[1] = max(.15, p[1]); return p; };
  return { siap, mulai, henti, pose, rupa, pasangAlat(g) { G = g; }, get aktif() { return !!F; }, kerangka, tutupKerangka, POTONG };
})();
