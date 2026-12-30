// Mesin gambar (WebGL2, tanpa pustaka). Yang lain hanya mengisi wadah tiap bingkai: bentuk (badan, bilah), pita (tebasan, kain), butir (partikel), riak (udara melengkung).
// Urutan: latar (atau dunia lain waktu ulti), benda melayang, tanah, belakang, bayangan badan, dua petarung, depan, pendar, gabungan akhir, lalu serpihan kaca.
const Gambar = (() => {
  let g = null, cv = null, P = {}, T = {}, W = 0, H = 0, LW = 0, LH = 0, A = null, R = null, B = [], tema = null; const O = { pendar: 1, riak: 1, cermin: 1, kabur: 1 }, w = {}, kaca = { minta: null, umur: -1, tahan: 9, t: null, n: 0, x: .5, y: .5, c: [1, 1, 1] };
  function atribut(vb, langkah, isi) { g.bindBuffer(g.ARRAY_BUFFER, vb); for (const [i, n, geser, bagi] of isi) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, langkah, geser); if (bagi) g.vertexAttribDivisor(i, 1); } }
  function kirim(vb, f, n) { g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, f.byteLength, g.STREAM_DRAW); g.bufferSubData(g.ARRAY_BUFFER, 0, f, 0, n); }
  // ---------- wadah ----------
  function wadahBentuk(maks) {
    const f = new Float32Array(maks * 16), vao = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(vao); atribut(GL.segiB, 0, [[0, 2, 0, 0]]); atribut(vb, 64, [[1, 4, 0, 1], [2, 4, 16, 1], [3, 4, 32, 1], [4, 4, 48, 1]]); g.bindVertexArray(null);
    const k = { n: 0, kapsul(x0, y0, x1, y1, r0, r1, c, a = 1, c2 = null) { if (k.n >= maks) return; const o = k.n++ * 16; f[o] = x0; f[o + 1] = y0; f[o + 2] = x1; f[o + 3] = y1; f[o + 4] = r0; f[o + 5] = r1; f[o + 6] = 0; f[o + 7] = 0; f[o + 8] = c[0]; f[o + 9] = c[1]; f[o + 10] = c[2]; f[o + 11] = a; if (c2) { f[o + 12] = c2[0]; f[o + 13] = c2[1]; f[o + 14] = c2[2]; f[o + 15] = 1; } else f[o + 15] = 0; },
      bilah(x0, y0, x1, y1, tebal, lengkung, c, tajam, a = 1) { if (k.n >= maks) return; const o = k.n++ * 16; f[o] = x0; f[o + 1] = y0; f[o + 2] = x1; f[o + 3] = y1; f[o + 4] = tebal; f[o + 5] = tebal; f[o + 6] = 1; f[o + 7] = lengkung; f[o + 8] = c[0]; f[o + 9] = c[1]; f[o + 10] = c[2]; f[o + 11] = a; f[o + 12] = tajam[0]; f[o + 13] = tajam[1]; f[o + 14] = tajam[2]; f[o + 15] = 0; },
      khusus(jenis, x0, y0, x1, y1, r0, r1, arah, c, tajam, a = 1) { if (k.n >= maks) return; k.bilah(x0, y0, x1, y1, r0, arah, c, tajam, a); const o = (k.n - 1) * 16; f[o + 5] = r1; f[o + 6] = jenis; },
      gambar() { if (!k.n) return; kirim(vb, f, k.n * 16); g.useProgram(P.bentuk.p); g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, k.n); } }; return k;
  }
  function wadahPita(maks) {
    const f = new Float32Array(maks * 12), ix = new Uint16Array(maks * 3), vao = g.createVertexArray(), vb = g.createBuffer(), ib = g.createBuffer(); let z0 = 0, z1 = 0, z2 = 0, z3 = 0, awal = true; g.bindVertexArray(vao); atribut(vb, 48, [[0, 2, 0], [1, 2, 8], [2, 4, 16], [3, 4, 32]]); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bindVertexArray(null);
    const k = { n: 0, m: 0, mulai(gaya, kepala, kikis, benih) { z0 = gaya; z1 = kepala; z2 = kikis; z3 = benih; awal = true; },
      baris(x0, y0, x1, y1, u, c, a) { if (k.n + 2 > maks) return; let o = k.n * 12; for (let q = 0; q < 2; q++) { f[o] = q ? x1 : x0; f[o + 1] = q ? y1 : y0; f[o + 2] = u; f[o + 3] = q; f[o + 4] = c[0]; f[o + 5] = c[1]; f[o + 6] = c[2]; f[o + 7] = a; f[o + 8] = z0; f[o + 9] = z1; f[o + 10] = z2; f[o + 11] = z3; o += 12; } if (!awal) { const i = k.n; ix[k.m++] = i - 2; ix[k.m++] = i - 1; ix[k.m++] = i; ix[k.m++] = i; ix[k.m++] = i - 1; ix[k.m++] = i + 1; } awal = false; k.n += 2; },
      gambar() { if (!k.m) return; g.bindVertexArray(vao); kirim(vb, f, k.n * 12); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix.subarray(0, k.m), g.STREAM_DRAW); g.useProgram(P.pita.p); g.drawElements(g.TRIANGLES, k.m, g.UNSIGNED_SHORT, 0); } }; return k;
  }
  function wadahButir(maks) {
    const f = new Float32Array(maks * 12), vao = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(vao); atribut(GL.segiB, 0, [[0, 2, 0, 0]]); atribut(vb, 48, [[1, 4, 0, 1], [2, 4, 16, 1], [3, 4, 32, 1]]); g.bindVertexArray(null);
    const k = { n: 0, tambah(x, y, lx, ly, putar, ubin, kikis, terang, r, gg, b, a) { if (k.n >= maks) return; const o = k.n++ * 12; f[o] = x; f[o + 1] = y; f[o + 2] = lx; f[o + 3] = ly; f[o + 4] = putar; f[o + 5] = ubin; f[o + 6] = kikis; f[o + 7] = terang; f[o + 8] = r; f[o + 9] = gg; f[o + 10] = b; f[o + 11] = a; }, gambar() { if (!k.n) return; kirim(vb, f, k.n * 12); g.useProgram(P.butir.p); g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, k.n); } }; return k;
  }
  function wadahRiak(maks) {
    const f = new Float32Array(maks * 8), vao = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(vao); atribut(GL.segiB, 0, [[0, 2, 0, 0]]); atribut(vb, 32, [[1, 4, 0, 1], [2, 4, 16, 1]]); g.bindVertexArray(null);
    const k = { n: 0, tambah(x, y, r, kuat, letak, tebal) { if (k.n >= maks) return; const o = k.n++ * 8; f[o] = x; f[o + 1] = y; f[o + 2] = f[o + 3] = r; f[o + 4] = kuat; f[o + 5] = letak; f[o + 6] = tebal; }, gambar() { kirim(vb, f, k.n * 8); g.useProgram(P.riak.p); g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, k.n); } }; return k;
  }

  // ---------- persiapan ----------
  // Ganti arena: gunung dan siluetnya dilukis ulang, sekitar sepersepuluh detik
  let panggang = null; function arena(nama) {
    const t = Latar.TEMA[nama]; if (!t || t === tema) return; tema = t; g.disable(g.BLEND); for (const n of ['jauh', 'tengah']) if (T[n]) g.deleteTexture(T[n]);
    T.jauh = panggang('bikinJauh', 2048, 512, { mip: 1, cermin: 1 }, p => { tema.gunung.forEach((h, i) => g.uniform3fv(p.u['w' + i], Latar.srgb(h))); g.uniform3fv(p.u.kabut, Latar.srgb(tema.kabut)); g.uniform4fv(p.u.gng, tema.gng); });
    T.tengah = GL.tekstur(0, 0, { data: Latar.lukis(tema), pra: 1, mip: 1, cermin: 1 }); g.generateMipmap(g.TEXTURE_2D);
  }
  function siap(kanvas, namaTema = 'senja') {
    cv = kanvas; g = GL.mulai(kanvas); if (!g) return false; g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); 
    for (const n of ['bentuk', 'pita', 'butir', 'latar', 'bingkai', 'turun', 'naik', 'riak', 'akhir', 'dunia1', 'dunia2', 'dunia3', 'dunia4', 'dunia5', 'dunia6', 'dunia7', 'dunia8', 'dunia9', 'dunia10', 'dunia11', 'dunia12', 'dunia13', 'dunia14', 'dunia15', 'dunia16', 'dunia17', 'naga', 'benda3', 'kaca', 'tutup', 'bikinDerau', 'bikinAtlas0', 'bikinAtlas1', 'bikinAtlas2', 'bikinAtlas3', 'bikinJauh']) P[n] = GL.buatProgram(n);
    panggang = (n, l, t, o, isi) => { const k = GL.kanvas(l, t, o); [].concat(n).forEach((m, i, S) => { g.viewport(0, 0, l, t); if (S.length > 1) { g.enable(g.SCISSOR_TEST); g.scissor(0, t / S.length * i, l, t / S.length); } g.useProgram(P[m].p); if (isi) isi(P[m]); GL.layarPenuh(); }); g.disable(g.SCISSOR_TEST); g.bindTexture(g.TEXTURE_2D, k.t); g.generateMipmap(g.TEXTURE_2D); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(k.f); return k.t; };
    g.disable(g.BLEND); T.derau = panggang('bikinDerau', 512, 512, { mip: 1, ulang: 1 }); T.atlas = panggang([0, 1, 2, 3].map(i => 'bikinAtlas' + i), 1024, 1024, { mip: 1 });
    arena(namaTema);
    w.tanahP = wadahPita(1400); w.tanahB = wadahButir(60); w.blkP = wadahPita(2600); w.blkB = wadahButir(700); w.hantu = wadahBentuk(900); w.kain = [wadahPita(900), wadahPita(900)]; w.org = [wadahBentuk(480), wadahBentuk(480)]; w.dpnP = wadahPita(5200); w.dpnB = wadahButir(1100); w.riak = wadahRiak(24); w.akhirB = wadahBentuk(700); w.benda = wadahBentuk(900); w.sisi = wadahBentuk(700); kaca.vao = g.createVertexArray(); kaca.vb = g.createBuffer(); kaca.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, kaca.t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindVertexArray(kaca.vao); atribut(kaca.vb, 40, [[0, 2, 0], [1, 2, 8], [2, 3, 16], [3, 3, 28]]); g.bindVertexArray(null); w.naga = Naga; Naga.siap(); w.b3 = Benda3; Benda3.siap(); return true;
  }
  // l, t = ukuran kanvas (piksel perangkat), skala = ketajaman adegan di dalamnya
  function ukur(l, t, skala = 1) {
    l = Math.max(2, Math.round(l)); t = Math.max(2, Math.round(t)); if (cv.width !== l || cv.height !== t) { cv.width = l; cv.height = t; } LW = l; LH = t; const a = Math.max(2, Math.round(l * skala)), b = Math.max(2, Math.round(t * skala)); if (a === W && b === H) return; W = a; H = b;
    if (A && A.d) g.deleteRenderbuffer(A.d); GL.buang(A); GL.buang(R); B.forEach(GL.buang); A = GL.kanvas(W, H, { hdr: 1 }); R = GL.kanvas(Math.max(2, W >> 2), Math.max(2, H >> 2), { hdr: 1 }); B = []; let x = W >> 1, y = H >> 1; for (let i = 0; i < 6 && Math.min(x, y) > 6; i++) { B.push(GL.kanvas(x, y, { hdr: 1 })); x >>= 1; y >>= 1; }
  }
  function kosong() { for (const n in w) for (const k of [].concat(w[n])) { k.n = 0; if (k.m) k.m = 0; } }

  // ---------- layar pecah ----------
  // Serpihannya disusun melingkar dari titik benturan, jadi retaknya menjalar seperti kaca sungguhan
  function potongKaca() {
    const asp = LW / LH, rnd = Math.random, J = [0, .07, .16, .29, .46, .70, 1.02, 1.5, 2.4], M = 15, titik = J.map((r, i) => Array.from({ length: M }, (_, k) => { const a = (k + (i % 2) * .5 + (rnd() - .5) * .62) / M * 6.2832, q = r * (1 + (rnd() - .5) * .34); return [kaca.x + Math.cos(a) * q / asp, kaca.y + Math.sin(a) * q]; })), X = [];
    const segitiga = (a, b, c) => { const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, r = [rnd(), rnd(), rnd()]; [a, b, c].forEach((p, i) => X.push(p[0], p[1], cx, cy, ...r, i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0)); };
    for (let i = 0; i < J.length - 1; i++) for (let k = 0; k < M; k++) { const n = (k + 1) % M, a = titik[i][k], b = titik[i][n], c = titik[i + 1][k], d = titik[i + 1][n]; if (i) segitiga(a, b, c); segitiga(i ? b : a, c, d); } const f = new Float32Array(X); kaca.n = f.length / 10; g.bindBuffer(g.ARRAY_BUFFER, kaca.vb); g.bufferData(g.ARRAY_BUFFER, f, g.STATIC_DRAW);
  }
  // Dipanggil sekali: layar di akhir gambar berikutnya difoto, retak selama `tahan` langkah, lalu berhamburan. x, y = 0..1 dari kiri bawah
  // cara = { mode, lama, arah, kuat }: hilangnya lewat shader S.tutup, bukan berhamburan. mode 0 = kaca
  function pecahkan(x, y, c = [.8, .9, 1.1], tahan = 9, cara) { kaca.minta = { x: Math.min(.9, Math.max(.1, x)), y: Math.min(.85, Math.max(.15, y)), c, tahan, mode: 0, ...cara }; }
  function serpihanKaca(dt) {
    if (kaca.minta) { Object.assign(kaca, kaca.minta); kaca.minta = null; kaca.umur = 0; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, kaca.t); g.copyTexImage2D(g.TEXTURE_2D, 0, g.RGB, 0, 0, LW, LH, 0); if (!kaca.mode) potongKaca(); return; } if (kaca.umur < 0) return; kaca.umur += dt; if (kaca.mode) { hilang(); return; } const u = Math.max(0, kaca.umur - kaca.tahan) / 60 * 1.7; if (u > 1.75) { kaca.umur = -1; return; }
    const p = P.kaca; g.useProgram(p.p); GL.pasang(p, 0, kaca.t, 'foto'); g.uniform1f(p.u.u, u); g.uniform1f(p.u.asp, LW / LH); g.uniform2f(p.u.pusat, kaca.x, kaca.y); g.uniform1f(p.u.retak, kaca.umur / kaca.tahan * 1.5 + .06); g.uniform3fv(p.u.warna, kaca.c); g.enable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindVertexArray(kaca.vao); g.drawArrays(g.TRIANGLES, 0, kaca.n); g.disable(g.BLEND);
  }
  function hilang() {
    const t = Math.max(0, kaca.umur - kaca.tahan) / 60; if (t > kaca.lama) { kaca.umur = -1; return; } const p = P.tutup; g.useProgram(p.p); GL.pasang(p, 0, kaca.t, 'foto'); GL.pasang(p, 1, T.derau, 'derau'); g.uniform1i(p.u.mode, kaca.mode); g.uniform1f(p.u.asp, LW / LH); g.uniform1f(p.u.h, Math.min(1, kaca.umur / kaca.tahan)); g.uniform1f(p.u.t, t); g.uniform1f(p.u.arah, kaca.arah); g.uniform1f(p.u.kuat, kaca.kuat); g.uniform2f(p.u.pusat, kaca.x, kaca.y);
    g.enable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); GL.layarPenuh(); g.disable(g.BLEND);
  }

  // Bingkai komik: [latar, sosok, efek, garis memancar]. 0 = kena telak (terang), 1 = tangkis dan adu (gelap)
  const KOMIK = [[[.94, .93, .90], [.02, .02, .03], [.80, .06, .08], [.10, .10, .12]], [[.02, .025, .05], [.95, .97, 1], [.30, .62, 1], [.32, .42, .62]]];
  const tinggiKaki = K => Math.max(26, 64 + (K.y - 150) * .45); // garis kaki langit di dunia, ikut naik turun sedikit bersama kamera
  // ---------- satu bingkai ----------
  // K = { x, y, w, h, miring }, fx = lihat Panggung.fx
  function lukis(K, fx, waktu, dt = 1) {
    // Selama ditahan, foto dunianya menutup seluruh layar (kecuali gelang yang mengecil), jadi arenanya tidak usah digambar
    if (kaca.mode && kaca.mode !== 4 && !kaca.minta && kaca.umur >= 0 && kaca.umur + dt < kaca.tahan) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, LW, LH); serpihanKaca(dt); return; }
    const kam = [K.x, K.y, 2 / K.w, 2 / K.h], cs = Math.cos(K.miring), sn = Math.sin(K.miring), px = K.w / W, hor = tinggiKaki(K), kamera = p => { g.useProgram(p.p); g.uniform4fv(p.u.kam, kam); g.uniform2f(p.u.put, cs, sn); };
    const komik = fx.palet || (fx.bingkai > 0 ? KOMIK[fx.bingkai > 1 ? 1 : 0] : null), datar = (p, i) => { g.useProgram(p.p); g.uniform4fv(p.u.datar, komik ? [...komik[i], 1] : [0, 0, 0, 0]); };
    if (Petinju.ada) Petinju.siapkan(px, komik, fx.dipukul, T.derau, W > 1500 ? 1024 : W > 900 ? 768 : 512);
    g.bindFramebuffer(g.FRAMEBUFFER, A.f); g.viewport(0, 0, W, H); g.disable(g.BLEND); let p; if (komik) { p = P.bingkai; g.useProgram(p.p); GL.pasang(p, 0, T.derau, 'derau'); g.uniform4f(p.u.pusat, fx.kx * .5 + .5, fx.ky * .5 + .5, W / H, fx.benih || 0); g.uniform3fv(p.u.dasar, komik[0]); g.uniform3fv(p.u.garis, komik[3]); GL.layarPenuh(); } else { const D = fx.dunia, ada = D.jenis > 0 && D.buka > .001; if (!ada || D.buka < 1) { p = P.latar; kamera(p); GL.pasang(p, 0, T.jauh, 'jauh'); GL.pasang(p, 1, T.tengah, 'tengah'); GL.pasang(p, 2, T.derau, 'derau'); for (const n of ['atas', 'antara', 'bawah', 'dasarA', 'dasarB', 'kabut']) g.uniform3fv(p.u[n], tema.L ? tema.L[n] : (tema.L = Object.fromEntries(['atas', 'antara', 'bawah', 'dasarA', 'dasarB', 'kabut'].map(k => [k, Latar.lin(tema[k])])))[n]);
    g.uniform3fv(p.u.surya, Latar.kali(Latar.lin(tema.surya), tema.kuat)); g.uniform3fv(p.u.srg, tema.srg); g.uniform4fv(p.u.rupa, tema.rupa); g.uniform3fv(p.u.api, tema.api || [0, 0, 0]); g.uniform1f(p.u.waktu, waktu % 1000); g.uniform1f(p.u.hor, hor); g.uniform1f(p.u.buram, fx.buram); g.uniform4fv(p.u.redup, fx.redup); g.uniform4fv(p.u.laju, fx.laju); GL.layarPenuh(); }
      if (ada) { p = P['dunia' + D.jenis]; kamera(p); GL.pasang(p, 2, T.derau, 'derau'); g.uniform4f(p.u.dn, D.buka, D.putar, D.terang, D.miring); g.uniform2f(p.u.pusat, D.x, D.y); { if (p.u.jauh) { GL.pasang(p, 0, T.jauh, 'jauh'); GL.pasang(p, 1, T.tengah, 'tengah'); } g.uniform4fv(p.u.bulan, D.bulan); g.uniform1f(p.u.waktu, waktu % 1000); g.uniform1f(p.u.hor, hor); } if (D.buka < 1) { g.enable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); } GL.layarPenuh(); } }
    g.enable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); kamera(P.bentuk); g.uniform1f(P.bentuk.u.px, px); kamera(P.pita); GL.pasang(P.pita, 2, T.derau, 'derau'); g.uniform1f(P.pita.u.waktu, waktu % 1000); kamera(P.butir); GL.pasang(P.butir, 3, T.atlas, 'atlas'); datar(P.bentuk, 1); datar(P.pita, 2); datar(P.butir, 2);
    // naga dan benda 3D butuh kedalaman; penyimpannya baru dibuat waktu yang pertama muncul
    const adaNaga = Naga.n > 0 || Benda3.n > 0; if (adaNaga && !A.d) { A.d = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, A.d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, A.d); } const naga = l => { if (!adaNaga) return; Benda3.gambar(l, P.benda3, kamera, komik && komik[2], T.derau); Naga.gambar(l, P.naga, kamera, komik && komik[2]); };
    if (!komik) { w.benda.gambar(); if (!fx.dunia.hampa || fx.dunia.buka < .6) { w.tanahP.gambar(); w.tanahB.gambar(); } } naga(-1); w.sisi.gambar(); w.blkP.gambar(); w.blkB.gambar(); if (komik) datar(P.pita, 1); if (w.hantu.n && !komik) { g.blendEquation(g.MAX); w.hantu.gambar(); g.blendEquation(g.FUNC_ADD); }
    for (const i of fx.urut) { if (komik && komik[4]) { const k = i === fx.dipukul ? 4 : 1; datar(P.pita, k); datar(P.bentuk, k); } w.kain[i].gambar(); if (Petinju.ada) Petinju.tempel(i, kamera); w.org[i].gambar(); } naga(1); if (adaNaga) g.invalidateFramebuffer(g.FRAMEBUFFER, [g.DEPTH_ATTACHMENT]); if (komik) datar(P.pita, 2); w.dpnP.gambar(); w.dpnB.gambar(); if (fx.palet) { g.useProgram(P.bentuk.p); g.uniform4fv(P.bentuk.u.datar, [0, 0, 0, 0]); } w.akhirB.gambar();
    const adaRiak = O.riak && GL.hdr && w.riak.n > 0 && !komik; if (adaRiak) { g.bindFramebuffer(g.FRAMEBUFFER, R.f); g.viewport(0, 0, R.w, R.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.blendFunc(g.ONE, g.ONE); kamera(P.riak); w.riak.gambar(); }
    // pendar: diperkecil berkali-kali, lalu dijumlahkan lagi
    g.disable(g.BLEND); if (O.pendar && !komik) { p = P.turun; g.useProgram(p.p); let s = A; B.forEach((b, i) => { g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.viewport(0, 0, b.w, b.h); GL.pasang(p, 0, s.t, 'g'); g.uniform2f(p.u.ts, 1 / s.w, 1 / s.h); g.uniform1f(p.u.ambang, i ? 0 : 1.05); GL.layarPenuh(); s = b; }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); p = P.naik; g.useProgram(p.p); for (let i = B.length - 1; i > 0; i--) { const b = B[i - 1]; g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.viewport(0, 0, b.w, b.h); GL.pasang(p, 0, B[i].t, 'g'); g.uniform2f(p.u.ts, 1 / B[i].w, 1 / B[i].h); g.uniform1f(p.u.kuat, .92); GL.layarPenuh(); } g.disable(g.BLEND); }
    p = P.akhir; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, LW, LH); kamera(p); GL.pasang(p, 0, A.t, 'adegan'); GL.pasang(p, 1, B[0].t, 'pendar'); GL.pasang(p, 2, R.t, 'riak'); GL.pasang(p, 3, T.derau, 'derau'); g.uniform4fv(p.u.fx, [fx.pecah, O.pendar ? fx.pendar : 0, fx.jenuh, fx.palet ? 1 : fx.bingkai]); g.uniform4fv(p.u.kabur, [fx.kx * .5 + .5, fx.ky * .5 + .5, O.kabur ? fx.kabur : 0, 0]); g.uniform4fv(p.u.belah, fx.belah); g.uniform4fv(p.u.belah2, fx.belah2); g.uniform2f(p.u.ukuran, LW, LH); g.uniform3fv(p.u.kilat, fx.kilat); g.uniform3fv(p.u.rona, fx.rona); g.uniform1f(p.u.waktu, waktu % 100); g.uniform1f(p.u.mutuRiak, adaRiak ? 1 : 0); g.uniform1f(p.u.cermin, fx.dunia.hampa ? O.cermin * Math.max(0, 1 - fx.dunia.buka * 1.6) : O.cermin * (1 + .45 * tema.rupa[2] * (1 - fx.dunia.buka))); g.uniform1f(p.u.kaca, fx.dunia.kaca ? fx.dunia.buka : 0); g.uniform1f(p.u.hor, hor); GL.layarPenuh(); serpihanKaca(dt);
  }
  // Cahaya untuk badan 3D (js/petinju.js): warna matahari dan langit arena ini, dibuat lebih netral
  const netral = (h, k, m) => { const c = Latar.lin(h), t = Math.max(...c) || 1; return c.map(v => k * (m + (1 - m) * v / t)); }, sinar3 = () => tema.s3 || (tema.s3 = netral(tema.surya, 1.42, .55)), teduh3 = () => tema.t3 || (tema.t3 = netral(tema.antara, .56, .35));
  return { sinar3, teduh3, siap, arena, ukur, kosong, lukis, pecahkan, hor: tinggiKaki, w, O, get pecah() { return kaca.umur >= 0; }, bersih() { kaca.umur = -1; kaca.minta = null; }, get tema() { return tema; }, get g() { return g; }, get W() { return W; }, get H() { return H; } };
})();
