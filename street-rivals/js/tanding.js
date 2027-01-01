// Satu pertandingan yang tampil: aturan + tubuh + arena + kamera + efek + suara. utama.js memberi masukan dan membaca keadaannya.
const Tanding = (() => {
  const { B } = Laga, r = Math.random, pilih = a => a[Math.floor(r() * a.length)];
  const KATA = { ko: ['Tidur dulu cik', 'Blukutuk, rata sama lantai', 'Hamba penat, katanya', 'Unjuk kebolehan, malah unjuk punggung', 'Gak beres tuh pinggangnya'], tepis: ['Kebaca, rek', 'Woilah, ketahuan', 'Lambat loh ya'], balik: ['Ousit, kebalik', 'Yang megang malah kebanting', 'Lucu banget loh ya'], lolos: ['Licin kayak belut', 'Amboy, lolos'], tepi: ['Nyangkut di pagar, cik', 'Weladalah, disuruh balik penonton'], pecah: ['Ganti rugi woilah', 'Itu properti orang, rek'], besar: ['Weladalah', 'Bunyinya sampai Ngawi', 'Gila kamu, kamu yang gila'], sapu: ['Kesapu, cik', 'Yang rebah malah menang', 'Woilah, kakinya hilang'], sandar: ['Nyender dulu, rek', 'Enak ya sandarannya', 'Hamba penat, pinjam pagar'], bara: ['Mending minggir, wak', 'Ini bukan gertak, cik', 'Panas loh ya'] };
  // derajat terhadap arah gerakan yang memperlihatkan muka keduanya waktu kuncian, dihitung dari letak badannya (bukan dikira-kira)
  const MUKA = { kuncilengan: [98, 80, 118], kuncikaki: [108, 85, 128], kuncipunggung: [15, 40, -30], cekikleher: [45, 72, -15], cekikduduk: [30, 60, 5], seretduduk: [33, 62, -15], tindih: [115, 90, 145, 60] };
  class Main {
    constructor(R, mutu) { this.R = R; this.mutu = mutu; this.kam = new Kamera.Mata(); this.siap = false; this.akum = 0; this.lambatT = 0; this.lambatN = 1; this.onKabar = null; this.ejekT = 0; }
    async muat(a, b, arena, o, maju) {
      const t = (n, s) => maju && maju(n, s); t(.05, 'Membuka arena'); const A = await Arena.bangun(arena, this.mutu, this.R); this.A = A; t(.45, 'Memanggil ' + a.nama); const ra = await Raga.muat(a, this.mutu); t(.68, 'Memanggil ' + b.nama); const rb = await Raga.muat(b, this.mutu); this.ra = ra; this.rb = rb; if (a.id === b.id) for (const m of rb.jala) if (!/kulit|Eye|Teeth|brow|lash/i.test(m.name) && m.material.color) m.material.color.multiply(new THREE.Color('#8fb0ff'));
      A.S.add(ra.grup, rb.grup); this.isi = new THREE.DirectionalLight('#fff0dc', .95); A.S.add(this.isi, this.isi.target); /* cahaya isi dari arah kamera, supaya petarung tidak gelap dari sisi mana pun */ this.L = new Laga.Laga(a, b, { ...o, arena: Arena.aturan(arena) }); this.P = new Tampil.Panggung(this.L, ra, rb); this.kam.R = A.A.R; this.ef = new Efek.Isi(A.S, Arena.bahan()); for (const q of [ra, rb]) q.bunyiLangkah = (x, z, v) => { if (v > .8) Sfx.bunyi('langkah', .12 + Math.min(.3, v * .05), 1); };
      t(.85, 'Menyalakan lampu'); this.P.gambar(1 / 60, 0); this.kam.maju(1 / 60, this.L, this.P, 16 / 9); if (this.R.compileAsync) { try { await Promise.race([this.R.compileAsync(A.S, this.kam.c), new Promise(r => setTimeout(r, 3000))]); } catch { } } this.R.render(A.S, this.kam.c); t(1, 'Siap'); this.siap = true; Sfx.laga(1); return this;
    }
    lambat(n, detik) { this.lambatN = n; this.lambatT = detik; }
    // dt detik nyata, M = dua masukan. tekan hanya dipakai sekali
    maju(dt, M) {
      const L = this.L; if (!this.siap) return; if (this.lambatT > 0) { this.lambatT -= dt; } const k = this.lambatT > 0 ? this.lambatN : 1; this.akum += Math.min(dt, .1) * 60 * k; let n = 0; while (this.akum >= 1 && n < 7) { this.akum -= 1; n++; L.langkah(M(L)); if (L.kej.length) { const K = L.kej.splice(0); for (const q of K) this.kabar(q); } this.selesai(); }
      if (n >= 7) this.akum = 0; const g = dt * k; this.P.gambar(Math.min(g, .05), L.beku > 0 ? 0 : this.akum); this.ef.maju(g); const a = this.P.p[0].r.hp, b = this.P.p[1].r.hp; this.A.maju(dt, (a.x + b.x) / 2, (a.z + b.z) / 2); this.kam.maju(dt, L, this.P, this.R.domElement.width / this.R.domElement.height); Sfx.tegang(Math.max(0, 1 - Math.min(L.f[0].hp, L.f[1].hp) / 60)); this.ejekT -= dt;
      // badan yang sedang membara mengeluarkan uap tipis di udara dingin
      for (const f of L.f) if (f.bara > 0 && g > 0 && r() < g * 16) { const W = this.P.p[f.i].r.badan.W; this.ef.uap(W.LeftArm, W.RightArm, 1); }
    }
    halang() { // benda di antara kamera dan petarung disembunyikan dulu, supaya pertarungannya selalu kelihatan
      const c = this.kam.c.position, P = this.P.p, L = this.L; this.A.benda.forEach((b, i) => { const utuh = !L.benda[i] || L.benda[i].utuh; let tutup = false; for (const p of P) { const dx = p.r.hp.x - c.x, dz = p.r.hp.z - c.z, d2 = dx * dx + dz * dz, u = ((b.x - c.x) * dx + (b.z - c.z) * dz) / d2; if (u > -.2 && u < .86 && Math.hypot(c.x + dx * u - b.x, c.z + dz * u - b.z) < .85) tutup = true; } b.o.visible = utuh && !tutup; }); }
    gambar() { const k = this.kam; this.isi.position.copy(k.c.position); this.isi.position.y += 1.6; this.isi.target.position.set(k.p.x, 1, k.p.z); this.halang(); this.R.render(this.A.S, this.kam.c); }
    selesai() { const L = this.L; if (L.fase === 'usai') { const w = L.f[L.pemenang], k = L.f[1 - L.pemenang]; /* yang kalah tidak bangun lagi: yang duduk roboh ke samping, yang bersandar merosot lalu terkulai di pagar */ if (k.st === 'rebah') k.rebahT = 1e9; else if (k.st === 'duduk') { if (k.dinding) k.rebahT = 1e9; else k.set('jatuh', Gerak.G.tumbang); } else if (k.st === 'sandar') k.set('merosot', Gerak.G.merosot); if (w.st === 'rebah' || w.st === 'duduk') w.rebahT = Math.min(w.rebahT, 12); if (k.st === 'diri' && !L.ps) { L.jatuhkan(k, 'jatuh_belakang', Math.sin(w.yaw), Math.cos(w.yaw), .3); } if (L.ft > 95 && w.st === 'diri' && !L.ps) { w.set('menang', Gerak.G.menang); Sfx.bunyi('sorak', .9); this.A.bersorak(1); } } }
    titikKena(k) { const o = this.P.p[k.o].r, W = o.badan.W, n = k.kena === 'kepala' ? 'Head' : k.kena === 'kaki' ? 'LeftLeg' : 'Spine1'; return W[n]; }
    ejek(j, bad) { if (this.ejekT > 0 || typeof Ejek === 'undefined' || !KATA[j]) return; this.ejekT = 7; Ejek.show(pilih(KATA[j]), { bad: !!bad, at: 'bawah' }); }
    // dari beberapa arah kamera, pilih yang paling ke dalam arena supaya tidak menempel di pagar atau penonton
    // sudut kuncian: yang pertama di daftar paling bagus; yang berikutnya hanya dipakai kalau kameranya keluar arena
    muka(G, yaw, j) { const [a, b] = this.L.f, cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2; let pilih = 0, m = 1e9; G.forEach((g, i) => { const y = yaw + g * Math.PI / 180, n = Math.max(0, Math.hypot(cx + Math.sin(y) * j, cz + Math.cos(y) * j) - 4.7) + i * .3; if (n < m) { m = n; pilih = y; } }); return pilih; }
    dalam(ys, j) { const [a, b] = this.L.f, cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2; let pilih = ys[0], m = 1e9; for (const y of ys) { const n = Math.max(3.4, Math.hypot(cx + Math.sin(y) * j, cz + Math.cos(y) * j)) + Math.random() * .3; if (n < m) { m = n; pilih = y; } } return pilih; }
    kabar(k) {
      const L = this.L, A = this.A, kam = this.kam, ef = this.ef; this.P.kabar(k); const aku = this.aku ?? 0;
      switch (k.j) {
        case 'gong': Sfx.bunyi('gong', .5); A.bersorak(.8); Sfx.bunyi('sorak', .4, 1, .1); break;
        case 'ayun': Sfx.bunyi('desir', .14 + k.n * .22, 1.25 - k.n * .35, Math.max(0, (k.t - 5) / 60)); break;
        case 'pukul': { const p = this.titikKena(k), o = L.f[k.o], f = L.f[k.i], ax = Math.sin(L.arahKe(f, o)), az = Math.cos(L.arahKe(f, o)), b = k.berat || k.n > 6; Sfx.bunyi(b ? 'berat' : 'pukul', b ? .95 : .6 + r() * .15, 1.1 - Math.min(.25, k.n * .02)); ef.keringat(p.x, p.y + (k.kena === 'kepala' ? .08 : 0), p.z, ax, az, b ? 1 : .35); if (navigator.vibrate && this.getar !== false && (k.o === aku || k.i === aku)) navigator.vibrate(b ? 28 : 10); kam.getar(b ? .75 : .28); A.bersorak(b ? .6 : .3); if (b && r() < .5) Sfx.bunyi('sorak', .3, 1.05, .08); if (k.mati) { this.lambat(.22, 1.25); kam.sudut({ y0: kam.yaw + .2, jy: .22, j: 2.3, tinggi: .8, jt: .1, fov: 36, lama: 1.3, kembali: 0 }); } else if (k.balas) this.lambat(.45, .22); break; }
        case 'tangkis': Sfx.bunyi('tangkis', k.berat ? .8 : .55); kam.getar(k.berat ? .35 : .14); break;
        case 'tepis': Sfx.bunyi('tepis', .9); this.lambat(.3, .45); kam.getar(.3); A.bersorak(.7); this.ejek('tepis', k.i !== aku); break;
        case 'jebol': Sfx.bunyi('retak', .7); Sfx.bunyi('sorak', .5); A.bersorak(.8); break;
        case 'oleng': A.bersorak(.7); Sfx.bunyi('sorak', .4); break;
        case 'pegang': Sfx.bunyi('tangkis', .5, .8); A.bersorak(.4); break; case 'tarik': Sfx.bunyi('langkah', .35, .8); break;
        case 'angkat': Sfx.bunyi('desir', .4, .6); A.bersorak(.75); Sfx.bunyi('sorak', .32, 1); if (L.ps && !L.ps.rantai && L.ps.jenis === 'gerak' && !['sergapkaki'].includes(k.id) && r() < .75) { const sy = Math.PI / 2 + .25, ki = this.dalam([L.ps.yaw + sy, L.ps.yaw - sy], 3.1) > L.ps.yaw ? 1 : -1; kam.sudut({ y0: L.ps.yaw + ki * sy, jy: -ki * .25, j: 3.1, tinggi: .5, jt: .15, pandang: 1.05, fov: 40, lama: 1.25, selama: 1 }); } break;
        case 'desing': Sfx.bunyi('desir', .7, .55); A.bersorak(1); break;
        case 'debam': Sfx.bunyi('debam', Math.min(1, .45 + k.n * .42), 1.1 - k.n * .14); ef.debu(k.x, k.z, k.n); kam.getar(Math.min(1, k.n * .7)); if (k.n >= 1) { A.bersorak(1); Sfx.bunyi('sorak', .65, 1, .06); this.lambat(.4, .28); if (navigator.vibrate && this.getar !== false) navigator.vibrate(45); if (r() < .35) this.ejek('besar', k.i === aku); } break;
        case 'retak': case 'erang': Sfx.bunyi('retak', k.j === 'retak' ? .9 : .25, k.j === 'retak' ? .9 : 1.3); if (k.j === 'retak') { kam.getar(.6); this.lambat(.3, .5); A.bersorak(1); Sfx.bunyi('sorak', .6); } break;
        case 'tepi': { const t = k.jenis; Sfx.bunyi(t === 'tembok' ? 'debam' : t === 'pagar' ? 'pagar' : 'berat', .9); if (t === 'pagar') { A.goyang(1); ef.percik(k.x, 1.2, k.z, -k.x / 6, -k.z / 6, 12); } if (t === 'tembok') ef.debu(k.x * .94, k.z * .94, 1); kam.getar(.7 * k.n); A.bersorak(1); Sfx.bunyi('sorak', .5); this.ejek('tepi', k.i === aku); break; }
        case 'pecah': { const b = A.benda[k.b]; b.o.visible = false; ef.pecah(b.x, b.z, k.vx, k.vz, b.j); Sfx.bunyi(b.j === 'drum' ? 'drum' : 'kayu', 1); kam.getar(.9); this.lambat(.35, .4); A.bersorak(1); Sfx.bunyi('sorak', .7); this.ejek('pecah', k.i === aku); break; }
        case 'balik': Sfx.bunyi('tepis', 1, .8); this.lambat(.25, .55); A.bersorak(1); Sfx.bunyi('sorak', .6); this.ejek('balik', k.i !== aku); break;
        case 'bakar': { /* lawan sedang tidak berbahaya: wajahnya didekati sebentar */ const f = L.f[k.i], o = L.f[1 - k.i]; A.bersorak(1); Sfx.bunyi('sorak', .7, 1.05); Sfx.bunyi('gong', .22, .55); if (!kam.potong && (L.jarak() > 1.7 || !['diri', 'serang', 'raih', 'tangkis'].includes(o.st))) kam.sudut({ y0: f.yaw + .42, jy: -.16, j: 1.95, jj: -.28, tinggi: 1.15, pandang: 1.3, fov: 34, lama: 1.25, ikut: k.i, kembali: 0 }); break; }
        case 'membara': { const W = this.P.p[k.i].r.badan.W; this.lambat(.4, .35); Sfx.bunyi('berat', .9, .6); Sfx.bunyi('sorak', 1); A.bersorak(1); kam.getar(.5); ef.debu(L.f[k.i].x, L.f[k.i].z, .5); ef.uap(W.LeftArm, W.RightArm, 9); this.ejek('bara', k.i !== aku); break; }
        case 'sapu': Sfx.bunyi('desir', .7, .8); Sfx.bunyi('tepis', .8, .8); this.lambat(.35, .35); kam.getar(.4); A.bersorak(1); Sfx.bunyi('sorak', .6); ef.debu(L.f[k.i].x, L.f[k.i].z, .7); this.ejek('sapu', k.i !== aku); break;
        case 'sandar': Sfx.bunyi('pagar', .6, .85); A.goyang(.6); Sfx.bunyi('sorak', .45); A.bersorak(.9); this.ejek('sandar', k.i === aku); break;
        case 'merosot': A.bersorak(1); Sfx.bunyi('sorak', .5); Sfx.bunyi('pagar', .35, .7); break; case 'debamkecil': Sfx.bunyi('debam', .4, 1.2); ef.debu(L.ps ? L.ps.x : 0, L.ps ? L.ps.z : 0, .4); break;
        case 'lolos': A.bersorak(.8); Sfx.bunyi('sorak', .45); this.ejek('lolos', k.i !== aku); break;
        case 'khas': this.lambat(.35, .5); Sfx.bunyi('sorak', .5); A.bersorak(1); break; case 'panas': Sfx.bunyi('sorak', .6, 1.1); A.bersorak(1); break; case 'sorak': Sfx.bunyi('sorak', k.n); A.bersorak(1); break;
        case 'kunci': case 'tindih': A.bersorak(.8); Sfx.bunyi('sorak', .4); { const s = this.muka(MUKA[k.id] || [40, -40], L.ps.yaw, 2.4); kam.sudut({ y0: s, jy: .04, j: 2.4, tinggi: k.id === 'kuncilengan' ? 1.3 : .8, pandang: .3, fov: 38, lama: 9, selama: 1 }); } break;
        case 'hitung': Sfx.bunyi('berat', .9, 1.3); kam.getar(.4); A.bersorak(.6 + k.n * .14); break;
        case 'pamungkas': Sfx.bunyi('gong', .35, .7); Sfx.bunyi('sorak', 1); A.bersorak(1); this.lambat(.25, .8); this.pm = 1; kam.sudut({ y0: L.f[k.i].yaw + .5, jy: .3, j: 1.7, tinggi: 1.35, pandang: 1.35, fov: 36, lama: .9, ikut: k.i, kembali: 0 }); break;
        case 'potong': if (k.n > 0 || k.akhir) { const y = L.ps ? L.ps.yaw : L.f[k.i].yaw, s = k.n % 2 ? 1 : -1; kam.sudut({ y0: y + s * (k.akhir ? 1.9 : 1.35), jy: -s * .28, j: k.akhir ? 3.2 : 2.5, jj: k.akhir ? .2 : -.15, tinggi: k.akhir ? .42 : 1.1, jt: .12, pandang: k.akhir ? .95 : 1.1, fov: 40, lama: 2.4, selama: 1, kembali: 0 }); } A.bersorak(1); break;
        case 'usai': Sfx.bunyi('gong', .6); Sfx.bunyi('sorak', 1); A.bersorak(1); this.ejekT = 0; this.ejek('ko', k.i !== aku); if (!kam.potong) { this.lambat(.3, 1); kam.sudut({ y0: kam.ya + .25, jy: .2, j: 2.9, tinggi: .6, pandang: .8, fov: 38, lama: 1.5, kembali: 0 }); } break;
      } if (this.onKabar) this.onKabar(k);
    }
    ronde() { this.L.ronde_(); this.A.pulih(); this.kam.potong = null; }
    buang() { this.siap = false; Sfx.laga(0); if (this.ef) this.ef.buang(); for (const q of [this.ra, this.rb]) if (q) q.buang(); if (this.A) this.A.buang(); }
  }
  return { Main };
})();
