// Mesin tarung: jurus, peluru, zona, luka, dan keadaan badan. Murni hitungan, jalan juga di Node.
// Yang menyerang menentukan kena, yang kena menentukan darah dan tumbangnya sendiri. Semua kejadian lewat siar(): digambar di sini dan dikirim ke pemain lain.
const Laga = (() => {
  const { K, jepit, arah, ada, lumpuh, tengah, mata } = Aturan, hypot = Math.hypot;
  function buat(W, H, o) {
    const L = { W, H, t: 0, benda: [], jeda: [], obat: W.obat.map(() => 0), acak: Math.random, lokal: () => true, kirim() {}, rupa() {}, kaliLuka: () => 1, mode: 'ffa', ...o }; let nomor = 0;
    const D = i => Hero.D[H[i].h], kawan = (i, j) => i === j || H[i].tim && H[i].tim === H[j].tim; L.kawan = kawan; L.D = D;
    const siar = e => { L.rupa(e); L.kirim(e); L.akhir = e; }; L.siar = siar; L.akhir = null; // akhir = kejadian terakhir, dipakai lagi oleh yang kena di perangkat yang sama
    L.fx = (n, d) => siar({ t: 'fx', n, ...d }); L.nanti = (dt, i, f) => { const n = H[i].nyawa; L.jeda.push({ t: L.t + dt, i, n, f }); };
    const musuh = function* (i) { for (let j = 0; j < H.length; j++) if (H[j].hidup && !kawan(i, j)) yield j; }; L.musuh = musuh;

    // ---------- membidik. Garis bidik mulai dari pinggir bahu, sejajar dengan kamera ----------
    L.garis = p => { const m = mata(p), c = Math.cos(p.yaw), s = Math.sin(p.yaw), a = W.sinar(m[0], m[1], m[2], 0, 1, 0, .5), y = m[1] + (a ? Math.max(0, a.d - .2) : .28), h = W.sinar(m[0], y, m[2], c, 0, s, .85), k = h ? Math.max(0, h.d - .22) : .62; return [m[0] + c * k, y, m[2] + s * k]; };
    function kenaBadan(ox, oy, oz, dx, dy, dz, jauh, o, r) { // jarak garis ke badan tegak, kembali jarak di sepanjang garis
      const y0 = o.y + .35, y1 = o.y + 1.5, px = o.x - ox, pz = o.z - oz; let t = jepit(px * dx + ((y0 + y1) / 2 - oy) * dy + pz * dz, 0, jauh); for (let n = 0; n < 2; n++) { const y = jepit(oy + dy * t, y0, y1); t = jepit(px * dx + (y - oy) * dy + pz * dz, 0, jauh); } const y = jepit(oy + dy * t, y0, y1), q = hypot(ox + dx * t - o.x, oy + dy * t - y, oz + dz * t - o.z); return q < r ? t : -1; }
    L.kenaBadan = kenaBadan;
    L.bidik = (i, jauh = 70, lebar = .55) => { const p = H[i], g = L.garis(p), d = arah(p.yaw, p.pitch), h = W.sinar(g[0], g[1], g[2], d[0], d[1], d[2], jauh); let b = { x: g[0] + d[0] * jauh, y: g[1] + d[1] * jauh, z: g[2] + d[2] * jauh, d: jauh, j: -1, n: null }; if (h) b = { x: h.x, y: h.y, z: h.z, d: h.d, j: -1, n: [h.nx, h.ny, h.nz] }; for (const j of musuh(i)) { if (ada(H[j], 'hilang')) continue; const t = kenaBadan(g[0], g[1], g[2], d[0], d[1], d[2], b.d, H[j], lebar); if (t >= 0) b = { x: g[0] + d[0] * t, y: g[1] + d[1] * t, z: g[2] + d[2] * t, d: t, j, n: null }; } return b; };
    // Bagian badan j yang dilewati garis bidik i: 1 kepala, 2 kaki, 0 badan. Dipakai pukulan jarak dekat, sinar, dan warna bidikan
    L.bagian = (i, j, ketat) => { const p = H[i], q = H[j], g = L.garis(p), x = q.x - g[0], z = q.z - g[2], sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), maju = x * sn - z * cs, y = g[1] + Math.tan(p.pitch) * maju - q.y; if (maju < .1 || Math.abs(x * cs + z * sn) > (ketat ? .34 : .5)) return 0; return y > K.batasKepala && y < 2.15 ? 1 : y < K.batasKaki ? 2 : 0; };
    // Titik di tanah yang ditunjuk, paling jauh sekian meter dari badan
    L.tanahBidik = (i, jauh) => { const p = H[i], b = L.bidik(i, 90, .4); let { x, y, z } = b; if (b.n && b.n[1] < .5) { x += b.n[0] * .7; z += b.n[2] * .7; } const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); if (d > jauh) { const k = jauh / d; x = p.x + dx * k; z = p.z + dz * k; y = p.y + 1.2 + (y - p.y - 1.2) * k; } const L2 = W.L - .6; x = jepit(x, -L2, L2); z = jepit(z, -L2, L2); return { x, y: W.tanah(x, y + .6, z), z, d: Math.min(d, jauh) }; };
    // Lawan terbaik di dalam kerucut pandang
    L.sasar = (i, jauh, sudut) => { const p = H[i], g = L.garis(p), a = arah(p.yaw, p.pitch); let b = -1, n = 0; for (const j of musuh(i)) { const q = H[j]; if (ada(q, 'hilang') && !ada(q, 'tandai')) continue; const x = q.x - g[0], y = q.y + 1 - g[1], z = q.z - g[2], d = hypot(x, y, z); if (d > jauh) continue; const c = (x * a[0] + y * a[1] + z * a[2]) / d; if (c < Math.cos(Math.max(sudut, 1.1 / d))) continue; const v = c * 2 - d / jauh * .4 + 1; if (v > n && W.lihat(g[0], g[1], g[2], q.x, q.y + 1, q.z)) { n = v; b = j; } } return b; };

    // ---------- luka ----------
    function lukai(i, j, d, e, o = {}) {
      const p = H[i], q = H[j]; if (!q.hidup || kawan(i, j) || L.usai) return false; const s = o.x === undefined ? tengah(p) : [o.x, o.y, o.z]; if (ada(q, 'kebal') || ada(q, 'lebur')) { L.fx('luput', { j, i }); return false; }
      const A = D(i); if (!o.k) p.u.kmK = 1; if (A.kali) d *= A.kali(L, p, q, o); if (o.g) d *= o.g === 1 ? o.kpl || K.kepala : K.kaki; if (ada(p, 'gelapku')) d *= 1.25; if (o.isi && p.u.isiPukul) { d += p.u.isiPukul; p.u.isiPukul = 0; o.f = 1; } d = Math.round(d * L.kaliLuka(i));
      p.ult = Math.min(100, p.ult + d * K.ultLuka * (o.k === 4 ? .25 : 1)); p.tarungT = 0; if (A.serap) { const h = A.serap(p) * d; if (h) p.hp = Math.min(p.maks, p.hp + h); } if (A.kenaku) A.kenaku(L, p, j, d, o);
      siar({ t: 'luka', i, j, d, e: e || 0, k: o.k === undefined ? 0 : o.k, f: o.f || 0, g: o.g || 0, x: s[0], y: s[1], z: s[2] }); if (L.lokal(j)) terimaLuka(L.akhir); return true;
    }
    const kunciCC = ['pusing', 'beku', 'angkat'];
    // Dijalankan di perangkat yang memegang badan j
    function terimaLuka(m) {
      const q = H[m.j]; if (!q || !q.hidup || L.usai || ada(q, 'kebal') || ada(q, 'lebur')) return; let d = m.d, e = m.e || {}; const A = D(m.j), dx = m.x - q.x, dz = m.z - q.z, l = hypot(dx, dz) || 1, depan = (dx * Math.sin(q.yaw) - dz * Math.cos(q.yaw)) / l;
      if (m.i !== m.j) for (const b of L.benda) if (b.rupa === 'kubah' && kawan(b.i, m.j) && hypot(q.x - b.x, q.y + 1 - b.y, q.z - b.z) < b.r && hypot(m.x - b.x, m.y - b.y, m.z - b.z) > b.r) { d *= .25; e = {}; L.fx('tahan', { j: m.j, x: m.x, y: m.y, z: m.z }); break; }
      if (q.u.tameng > 0 && q.u.jaga && depan > .25 && m.k !== 9) { const s = Math.min(d, q.u.tameng); q.u.tameng -= s; d -= s; q.u.serapan = (q.u.serapan || 0) + s; if (q.u.serapan >= 45) { q.u.isiPukul = 35; q.u.serapan = 0; } L.fx('tahan', { j: m.j, x: m.x, y: m.y, z: m.z }); if (q.u.tameng <= 0) { q.u.pecah = 4; L.fx('tamengPecah', { i: m.j }); } if (d <= 0) return; e = {}; }
      if (ada(q, 'beku') && d > 5) { d *= 1.3; } if (q.perisai > 0) { const s = Math.min(q.perisai, d); q.perisai -= s; d -= s; } q.lukaT = 0; q.hp -= d; if (d >= 1 && ada(q, 'hilang')) { q.st.hilang = 0; }
      if (m.i !== m.j) { q.u.oleh = m.i; (q.u.bantu = q.u.bantu || {})[m.i] = L.t; q.ult = Math.min(100, q.ult + d * K.ultLuka * .35); }
      if (q.hp <= 0) { tumbang(m.j, m.i, m.k, m.g); return; } pasang(m.j, e, m); if (A.kenaDia) A.kenaDia(L, q, m);
    }
    L.pasang = pasang; function pasang(j, e, m) {
      const q = H[j], s = q.st; if (!e) return; const berat = e.pusing || e.beku || e.angkat; if (berat && ada(q, 'tahanCC')) e = { ...e, pusing: 0, beku: 0, angkat: 0 };
      for (const k of kunciCC) if (e[k]) { s[k] = Math.max(s[k] || 0, e[k]); q.aksi = null; q.terbang = 0; q.paksa = null; q.tahan.fill(0); q.u.jaga = 0; if (k === 'angkat') s.angkatY = q.y + 3.2; s.tahanCC = e[k] + 2.2; } if (e.akar && !ada(q, 'tahanAkar')) { s.akar = e.akar; s.tahanAkar = e.akar + 2.2; q.terbang = 0; }
      if (e.lambat && !(s.lambat > e.lambat[1] && s.lambatK > e.lambat[0])) { s.lambat = e.lambat[1]; s.lambatK = e.lambat[0]; } if (e.bakar) { s.bakar = e.bakar[1]; s.bakarD = e.bakar[0]; s.bakarI = m.i; } if (e.bisu) s.bisu = e.bisu; if (e.tandai) s.tandai = e.tandai;
      if (e.dorong && !ada(q, 'ringan')) { const k = D(j).kokoh || 1; q.paksa = null; q.vx = q.vx * .3 + e.dorong[0] * k; q.vz = q.vz * .3 + e.dorong[2] * k; if (e.dorong[1]) { q.vy = Math.max(q.vy, e.dorong[1] * k); q.darat = 0; q.lekat = 0; } if (e.banting) { s.banting = .5; s.bantingI = m.i; } if (q.tali) Aturan.putusTali(q, []); }
      if (e.ke) { const x = e.ke[0] - q.x, y = e.ke[1] - q.y, z = e.ke[2] - q.z, d = hypot(x, y, z) || 1; q.terbang = 0; if (q.tali) Aturan.putusTali(q, []); q.paksa = { x: x / d, y: y / d, z: z / d, v: Math.min(30, d / .26), t: Math.min(.3, d / 24), sisa: .1, k: -1 }; }
      if (e.tukar) { const t = Aturan.tempatMuat(W, ...e.tukar); if (t) { [q.x, q.y, q.z] = t; q.vx = q.vz = 0; q.vy = 0; q.lompatTeleport = 1; } }
      if (e.dingin && !ada(q, 'tahanCC')) { q.u.dingin = (q.u.dingin || 0) + e.dingin; q.u.dinginT = 2.2; if (q.u.dingin >= 8) { q.u.dingin = 0; pasang(j, { beku: 1.1 }, m); L.fx('membeku', { j }); } } if (e.berat) { q.u.berat = (q.u.berat || 0) + e.berat; q.u.beratT = 3; if (q.u.berat >= 3) { q.u.berat = 0; s.berat = 2; s.lambat = 2; s.lambatK = .35; q.terbang = 0; L.fx('berat', { j }); } }
    }
    function tumbang(j, i, k, g) { const q = H[j]; q.hp = 0; q.hidup = 0; q.matiT = 0; q.aksi = null; q.tali = null; q.paksa = null; q.terbang = 0; q.st = {}; q.u.jaga = 0; const B = Object.entries(q.u.bantu || {}).filter(([a, t]) => +a !== i && L.t - t < 6).map(([a]) => +a); siar({ t: 'mati', j, i, k, b: B, n: q.nyawa, g: g === 1 ? 1 : 0 }); if (L.lokal(j)) catatMati(L.akhir); }
    // Skor dihitung sama di semua perangkat dari kejadian 'mati'
    function catatMati(m) { const q = H[m.j]; if (q.matiNo === m.n) return; q.matiNo = m.n; q.hidup = 0; q.matiT = 0; q.mati++; L.benda = L.benda.filter(b => !(b.i === m.j && (b.ikut || b.rupa === 'bayang'))); if (m.i !== m.j && H[m.i]) { const p = H[m.i]; p.skor++; if (L.lokal(m.i)) { p.ult = Math.min(100, p.ult + 12); if (D(m.i).bunuh) D(m.i).bunuh(L, p); } } for (const a of m.b || []) if (H[a]) H[a].bantu++; if (L.skor) L.skor(m); }

    // ---------- benda: peluru dan zona ----------
    L.tambah = (i, b) => { b.id = (i + 1) * 100000 + (nomor = (nomor + 1) % 90000); b.i = i; b.u = 0; b.n = H[i].nyawa; siar({ t: 'benda', b: { ...b } }); masuk(b); return b; }; const masuk = b => { b.sudah = {}; if (b.tik) b.tikT = b.tunda || 0; L.benda.push(b); if (b.rupa === 'tembok') W.D.push({ id: b.id, K: b.K }); if (L.lahir) L.lahir(b); };
    L.hapus = (b, x, y, z, j = -1) => { siar({ t: 'hapus', id: b.id, x, y, z, j }); buang(b); }; const buang = b => { const n = L.benda.indexOf(b); if (n >= 0) L.benda.splice(n, 1); if (b.rupa === 'tembok') W.D = W.D.filter(e => e.id !== b.id); };
    const tangan = (p, s = 1) => [p.x + Math.cos(p.yaw) * .38 * s + Math.sin(p.yaw) * .55, p.y + 1.32, p.z + Math.sin(p.yaw) * .38 * s - Math.cos(p.yaw) * .55]; L.tangan = tangan;
    // Peluru dari tangan menuju titik bidik; magnet = selisih kecil yang dibetulkan tiga perempatnya ke badan lawan. Tingginya tetap milik yang membidik, jadi kepala hanya kena kalau memang diarahkan ke sana
    L.peluru = (i, o) => { const p = H[i], m = tangan(p, o.sisi || 1), b = L.bidik(i, 80, o.magnet || .75); let x = b.x, y = b.y, z = b.z; let kp = 0; if (b.j >= 0) { const q = H[b.j], t = hypot(q.x - p.x, q.z - p.z) / o.v, sx = x - q.x, sz = z - q.z, r = y - q.y; kp = r > K.batasKepala && r < 2.1 && hypot(sx, sz) < .4 ? 1 : 0; x = q.x + sx * .25 + (q.vx || 0) * t * .7; y = q.y + (kp ? jepit(r, 1.52, 1.76) : jepit(r, .3, 1.34)) + (q.terbang ? (q.vy || 0) * t * .6 : 0); z = q.z + sz * .25 + (q.vz || 0) * t * .7; } let dx = x - m[0], dy = y - m[1], dz = z - m[2], l = hypot(dx, dy, dz) || 1; if (l < 1.4) { const a = arah(p.yaw, p.pitch); [dx, dy, dz] = a; l = 1; } dx /= l; dy /= l; dz /= l; if (o.serong) { const c = Math.cos(o.serong), s = Math.sin(o.serong), a = dx * c - dz * s; dz = dx * s + dz * c; dx = a; } if (o.naik) dy += o.naik; const f = { ...o }; delete f.sisi; delete f.magnet; delete f.serong; delete f.naik; if (kp) f.kp = 1; return L.tambah(i, { j: 'p', x: m[0], y: m[1], z: m[2], vx: dx * o.v, vy: dy * o.v, vz: dz * o.v, r: .35, umur: 1.4, ...f }); };
    L.zona = (i, o) => L.tambah(i, { j: 'z', r: 4, umur: 3, tunda: 0, ...o });
    L.ledak = (i, x, y, z, r, d, o = {}) => { let n = 0; for (const j of musuh(i)) { const q = H[j], dx = q.x - x, dy = q.y + 1 - y, dz = q.z - z, l = hypot(dx, dy, dz); if (l > r + .5 || !W.lihat(x, y + .4, z, q.x, q.y + 1.2, q.z) && !W.lihat(x, y + 1.6, z, q.x, q.y + 1.2, q.z)) continue; const k = 1 - (1 - (o.min === undefined ? .55 : o.min)) * jepit((l - .8) / r, 0, 1), e = { ...(o.e || {}) }; if (o.dorong) { const h = hypot(dx, dz) || 1; e.dorong = [dx / h * o.dorong * k, (o.naik || 5) * k, dz / h * o.dorong * k]; } if (lukai(i, j, d * k, e, { k: o.k, x, y, z, f: o.f })) n++; } return n; };
    // Sapuan jarak dekat di depan badan
    L.sapu = (i, o) => { const p = H[i], a = arah(p.yaw, 0), kena = []; for (const j of musuh(i)) { const q = H[j], x = q.x - p.x, z = q.z - p.z, y = q.y - p.y, d = hypot(x, z); if (d > o.jauh + .45 || Math.abs(y) > (o.tinggi || 2.3)) continue; if (d > .9 && (x * a[0] + z * a[2]) / d < (o.sudut === undefined ? .3 : o.sudut)) continue; if (!W.lihat(p.x, p.y + 1.2, p.z, q.x, q.y + 1.2, q.z)) continue; const u = d || 1, e = { ...(o.e || {}) }; if (o.dorong) e.dorong = [x / u * o.dorong, o.naik || 3, z / u * o.dorong]; if (lukai(i, j, o.d, e, { k: o.k, f: o.f, isi: o.isi, g: L.bagian(i, j) })) kena.push(j); } return kena; };
    // Menerjang sedikit ke lawan terdekat di depan supaya pukulan jarak dekat nyaman di layar sentuh
    L.terjang = (i, jauh, laju = 15) => { const j = L.sasar(i, jauh, .75), p = H[i]; if (j < 0) return -1; const q = H[j], x = q.x - p.x, z = q.z - p.z, d = hypot(x, z) || 1; p.yaw += Aturan.beda(Math.atan2(x, -z), p.yaw) * .5; if (d > 1.6 && !ada(p, 'akar')) { const v = Math.max(hypot(p.vx, p.vz), laju); p.vx = x / d * v; p.vz = z / d * v; if (!p.darat && Math.abs(q.y - p.y) > .4) p.vy = jepit((q.y - p.y) * 5, -9, 9); } return j; };
    // Pindah tempat seketika searah d, berhenti di depan tembok
    L.kelip = (i, dx, dy, dz, jauh) => { const p = H[i]; for (let l = jauh; l > 1; l -= .8) { const h = W.sinar(p.x, p.y + 1, p.z, dx, dy, dz, l + .5); if (h && h.d < l + .45) { l = Math.min(l, h.d - .5); if (l < 1) break; } const t = Aturan.tempatMuat(W, p.x + dx * l, p.y + dy * l, p.z + dz * l); if (t && W.lihat(p.x, p.y + 1.1, p.z, t[0], t[1] + 1.1, t[2])) { const a = [p.x, p.y, p.z]; [p.x, p.y, p.z] = t; p.lompatTeleport = 1; return a; } } return null; };

    // ---------- jurus ----------
    const siap = (i, k) => { const p = H[i], s = D(i).S[k]; if (!p.hidup || lumpuh(p) || k && ada(p, 'bisu') || p.paksa && k !== 4) return false; if (k === 4) return p.ult >= 100 && !(p.aksi && p.aksi.k === 4); return s.n > 1 ? p.isi[k] > 0 && p.cd[k] <= 0 : p.cd[k] <= 0; }; L.siap = siap;
    function mulai(i, k, a = {}) {
      const p = H[i], s = Hero.waktu(p.h, k, a.n || 0); if (s.boleh && !s.boleh(L, p, i)) { if (k) siar({ t: 'fx', n: 'gagal', i, k }); return false; } if (ada(p, 'hilang') && !s.diam && k) { /* jurus lain tidak membuka penyamaran, pukulan yang membukanya */ }
      p.st.kebalBangun = 0; if (k !== 1 || !s.diam) p.st.kebal = Math.min(p.st.kebal || 0, .2); const cepat = ada(p, 'cepat') && p.st.serangK ? p.st.serangK : 1; p.aksi = { k, t: 0, lama: (s.lama || .35) / (k ? 1 : cepat), kena: (s.kena || 0) / (k ? 1 : cepat), bebas: (s.bebas === undefined ? (s.kena || 0) + .1 : s.bebas) / (k ? 1 : cepat), sudah: 0, n: a.n || 0, ...a };
      if (k === 4) p.ult = 0; else if (k === 5) { p.u.km = p.u.kmK = 0; p.ab = 0; p.abT = s.lama + .12; } else if (k) { if (s.n > 1) { p.isi[k]--; p.cd[k] = s.sela || .3; } else p.cd[k] = s.cd; } const A = p.aksi; if (s.lari) s.lari(L, p, i, A); if (s.kunci) p.kunciGerak = s.kunci; siar({ t: 'aksi', i, k, n: A.n, a: +(p.yaw).toFixed(3), b: +(p.pitch).toFixed(3), w: +(A.kuat || 0).toFixed(2) }); return true;
    }
    L.mulai = mulai;
    function jurus(i, I, dt) {
      const p = H[i], A = D(i); for (let k = 1; k < 4; k++) { const s = A.S[k]; if (p.cd[k] > 0) p.cd[k] -= dt * (k !== 4 && ada(p, 'cepatCd') ? 2 : 1); if (s.n > 1 && p.isi[k] < s.n) { p.u['i' + k] = (p.u['i' + k] || 0) + dt; if (p.u['i' + k] >= s.cd) { p.u['i' + k] = 0; p.isi[k]++; } } } p.abT -= dt; if (p.abT < -.7) { p.ab = 0; const R = A.S[0].pip || A.S[0].rantai; if (p.u.km && (p.u.km < R || !p.u.kmK || p.abT < -2.4)) p.u.km = p.u.kmK = 0; }
      if (p.aksi) { const a = p.aksi, s = A.S[a.k]; a.t += dt; if (s.tik) s.tik(L, p, i, a, dt); if (p.aksi === a) { if (!a.sudah && a.t >= a.kena) { a.sudah = 1; if (s.api) s.api(L, p, i, a); } if (p.aksi === a && a.t >= a.lama) { p.aksi = null; if (s.usai) s.usai(L, p, i, a); } } }
      const a = p.aksi, bisa = !a || a.sudah && a.t >= a.bebas; p.pelan = a && A.S[a.k].pelan !== undefined && (!a.sudah || a.t < a.lama * .8) ? A.S[a.k].pelan : 1;
      if (A.S[4] && I.s[4] && siap(i, 4) && (!a || a.k !== 4)) { mulai(i, 4); return; }
      for (let k = 1; k < 4; k++) { const s = A.S[k]; if (s.mode === 'tahan') { s.tahan(L, p, i, !!I.h[k] && !lumpuh(p) && !ada(p, 'bisu'), dt); continue; }
        if (s.mode === 'isi') { if (I.h[k] && siap(i, k) && bisa) { if (!p.tahan[k]) siar({ t: 'fx', n: 'isi', i }); p.tahan[k] = Math.min(s.penuh, p.tahan[k] + dt); p.pelan = .75; } else if (p.tahan[k] > 0) { const w = p.tahan[k] / s.penuh; p.tahan[k] = 0; if (siap(i, k)) { mulai(i, k, { kuat: w }); return; } } else if (I.s[k] && !I.h[k] && siap(i, k) && bisa) { mulai(i, k, { kuat: .1 }); return; } continue; }
        if (I.s[k]) { if (s.lagi && s.lagi(L, p, i)) return; if (siap(i, k) && (bisa || s.potong)) { mulai(i, k); return; } } }
      const s = A.S[0], u = p.u, R = s.pip || s.rantai || 1; if (I.serang && p.abT <= 0 && bisa && !lumpuh(p) && !p.paksa && !p.u.jaga && !ada(p, 'lebur') && (!s.boleh || s.boleh(L, p, i))) { if (u.km >= R && u.kmK && A.S[5]) { mulai(i, 5, {}); return; } const m = p.ab, n = s.pilih ? s.pilih(L, p, i, m) : m; p.ab = (m + 1) % (s.rantai || 1); p.abT = Hero.waktu(p.h, 0, n).cd / (ada(p, 'cepat') && p.st.serangK ? p.st.serangK : 1); mulai(i, 0, { n }); if (!s.sinar) { if (!m) u.kmK = 0; u.km = m + 1; if (u.km >= R) p.abT *= .72; } }
    }

    // ---------- satu langkah ----------
    L.langkah = (i, I, dt) => {
      const p = H[i], A = D(i), s = p.st, J = []; if (!p.hidup) { p.matiT += dt; return J; } for (const k in s) if (s[k] > 0 && k.length > 3 && !/K$|D$|I$|Y$/.test(k)) s[k] -= dt; p.lukaT += dt; p.tarungT = (p.tarungT || 0) + dt; p.ult = Math.min(100, p.ult + K.ultPasif * dt); if (p.lukaT > K.pulihTunggu && p.hp < p.maks) p.hp = Math.min(p.maks, p.hp + K.pulih * dt); if (p.perisai > 0) p.perisai = Math.max(0, p.perisai - 14 * dt);
      if (s.bakar > 0) { p.u.bakarT = (p.u.bakarT || 0) + dt; if (p.u.bakarT > .5) { p.u.bakarT = 0; L.siar({ t: 'luka', i: s.bakarI, j: i, d: s.bakarD * .5, e: 0, k: 4, f: 2, x: p.x, y: p.y, z: p.z }); terimaLuka(L.akhir); if (!p.hidup) return J; } } if (p.u.dinginT > 0 && (p.u.dinginT -= dt) <= 0) p.u.dingin = 0; if (p.u.beratT > 0 && (p.u.beratT -= dt) <= 0) p.u.berat = 0; if (p.u.pecah > 0) p.u.pecah -= dt;
      if (A.tiap) A.tiap(L, p, i, dt); jurus(i, I, dt); zonaKe(i, dt); I.ayun = A.S[1].ayun && I.h[1] && !lumpuh(p); Aturan.gerak(p, I, dt, W, J, H, i, A);
      if (s.banting > 0 && p.tabrak > 8) { s.banting = 0; L.siar({ t: 'luka', i: s.bantingI, j: i, d: 40, e: { pusing: .9 }, k: 2, f: 1, x: p.x, y: p.y + 1, z: p.z }); terimaLuka(L.akhir); } if (p.paksa && p.paksa.k > 0 && (p.darat && p.paksa.y < -.2 || p.tabrak > 9)) { const k = p.paksa.k; p.paksa = null; p.vx *= .2; p.vz *= .2; J.push({ t: 'paksaUsai', k }); } for (const j of J) if (j.t === 'paksaUsai' && j.k > 0 && p.hidup) A.S[j.k].tiba(L, p, i);
      for (let k = 0; k < W.obat.length; k++) { const o = W.obat[k]; if (L.obat[k] <= L.t && p.hidup && p.hp < p.maks && hypot(p.x - o[0], p.y - o[1], p.z - o[2]) < 1.5) { L.obat[k] = L.t + K.obatCd; p.hp = Math.min(p.maks, p.hp + K.obat); siar({ t: 'obat', k, i }); } }
      return J;
    };
    function zonaKe(i, dt) { const p = H[i]; for (const b of L.benda) { if (b.j !== 'z' || b.u < b.tunda) continue; const x = b.x - p.x, y = b.y - p.y - 1, z = b.z - p.z, d = hypot(x, y, z), dalam = d < b.r + .3; if (kawan(b.i, i)) { if (b.lontar && p.darat && hypot(x, z) < b.r && Math.abs(b.y - p.y) < .8) { p.vy = b.lontar; p.vx *= 1.6; p.vz *= 1.6; p.darat = 0; p.lekat = 0; p.y += .05; p.lompatN = 1; L.fx('lontar', { i }); } continue; } if (!dalam || ada(p, 'kebal') || ada(p, 'lebur')) continue; if (b.tarik) { const k = b.tarik * (1.25 - d / b.r * .7) / Math.max(d, .6); p.tx = (p.tx || 0) + x * k; p.ty = (p.ty || 0) + (y + .4) * k * .9; p.tz = (p.tz || 0) + z * k; } if (b.lambat && !(p.st.lambat > .2 && p.st.lambatK > b.lambat)) { p.st.lambat = .18; p.st.lambatK = b.lambat; } if (b.gelap) p.st.gelap = .25; } }

    L.majuBenda = dt => {
      L.t += dt; for (let n = L.jeda.length - 1; n >= 0; n--) { const q = L.jeda[n]; if (q.t > L.t) continue; L.jeda.splice(n, 1); if (H[q.i].hidup && H[q.i].nyawa === q.n) q.f(); }
      for (const b of [...L.benda]) {
        const milik = L.lokal(b.i), p = H[b.i]; b.u += dt; if (b.ikut && p) { b.x = p.x; b.y = p.y + (b.ikutY || 1); b.z = p.z; }
        if (b.j === 'z') {
          if (b.vx || b.vz) { const v = hypot(b.vx, b.vz), h = W.sinar(b.x, b.y + 1.2, b.z, b.vx / v, 0, b.vz / v, v * dt + .8, true); if (h) b.vx = b.vz = 0; else { b.x += b.vx * dt; b.z += b.vz * dt; const y = W.tanah(b.x, b.y + 1.4, b.z); b.y += jepit(y - b.y, -12 * dt, 12 * dt); } }
          if (milik && b.u >= b.tunda && !L.usai) {
            if (b.tik) { b.tikT -= dt; if (b.u >= b.tikT + b.tunda && !(b.jt > L.t)) { b.jt = L.t + b.tik; for (const j of musuh(b.i)) { const q = H[j]; if (hypot(q.x - b.x, (q.y + 1 - b.y) * (b.tinggi ? .5 : 1), q.z - b.z) < b.r + .3 && (b.tembusT || W.lihat(b.x, b.y + .8, b.z, q.x, q.y + 1.2, q.z))) lukai(b.i, j, b.d, b.e, { k: b.k, x: b.x, y: b.y, z: b.z }); } } }
            if (b.sentuh) for (const j of musuh(b.i)) { const q = H[j]; if (b.sudah[j] || hypot(q.x - b.x, (q.y + .9 - b.y) * .6, q.z - b.z) > b.r + .3 || !W.lihat(b.x, b.y + .9, b.z, q.x, q.y + 1, q.z)) continue; if (b.jebak) { L.ledak(b.i, b.x, b.y + .3, b.z, b.jebak, b.d, { k: b.k, e: b.e, min: .8 }); L.hapus(b, b.x, b.y, b.z, j); break; } b.sudah[j] = 1; lukai(b.i, j, b.d, b.e, { k: b.k, x: b.x, y: b.y, z: b.z }); }
            if (b.sekali && !b.meledak) { b.meledak = 1; L.ledak(b.i, b.x, b.y + .4, b.z, b.r, b.d, { k: b.k, e: b.e, min: b.min, dorong: b.dorong, naik: b.naik }); }
            if (b.akhir && b.u >= b.umur) { const a = b.akhir; L.ledak(b.i, b.x, b.y + .4, b.z, a.r, a.d, { k: b.k, e: a.e, dorong: a.dorong, naik: a.naik, min: a.min }); }
          } if (b.u >= b.umur) { buang(b); if (L.padam) L.padam(b); } continue;
        }
        if (b.j !== 'p') { if (b.u >= b.umur) { buang(b); if (L.padam) L.padam(b); } continue; }
        // peluru. Bagian badan yang kena dibaca dari tinggi peluru saat paling dekat dengan badannya
        const bg = (q, x, y, z) => { const r = y - q.y; return r > K.batasKepala && (b.kp || hypot(x - q.x, z - q.z) < .3) ? 1 : r < K.batasKaki ? 2 : 0; };
        let k = 1; for (const z of L.benda) if (z.rupa === 'gelembung' && !kawan(z.i, b.i) && hypot(b.x - z.x, b.y - z.y, b.z - z.z) < z.r) k = .18; if (b.balik && b.u > b.umur * .5 && p) { if (!b.pulang) { b.pulang = 1; b.sudah = {}; } const x = p.x - b.x, y = p.y + 1.2 - b.y, z = p.z - b.z, d = hypot(x, y, z) || 1, v = b.v0 || (b.v0 = hypot(b.vx, b.vy, b.vz)); b.vx = x / d * v; b.vy = y / d * v; b.vz = z / d * v; if (d < 1.2) { buang(b); continue; } }
        if (b.kejar && b.kj >= 0 && H[b.kj] && H[b.kj].hidup && b.u > .12) { const q = H[b.kj], x = q.x - b.x, y = q.y + 1.1 - b.y, z = q.z - b.z, d = hypot(x, y, z) || 1, v = hypot(b.vx, b.vy, b.vz), w = Math.min(1, b.kejar * dt); b.vx += (x / d * v - b.vx) * w; b.vy += (y / d * v - b.vy) * w; b.vz += (z / d * v - b.vz) * w; const e = Math.min(44, v + 34 * dt) / (hypot(b.vx, b.vy, b.vz) || 1); b.vx *= e; b.vy *= e; b.vz *= e; } b.vy -= (b.g || 0) * dt * k; const v = hypot(b.vx, b.vy, b.vz) || 1, l = v * dt * k, dx = b.vx / v, dy = b.vy / v, dz = b.vz / v; let h = W.sinar(b.x, b.y, b.z, dx, dy, dz, l), akhir = h ? h.d : l, sj = -1;
        for (const z of L.benda) if (z.rupa === 'kubah' && !kawan(z.i, b.i)) { const a = hypot(b.x - z.x, b.y - z.y, b.z - z.z), c = hypot(b.x + dx * akhir - z.x, b.y + dy * akhir - z.y, b.z + dz * akhir - z.z); if (a > z.r && c <= z.r) { h = { x: b.x, y: b.y, z: b.z }; akhir = 0; if (milik) L.fx('tahan', { j: -1, x: b.x, y: b.y, z: b.z }); } }
        for (let j = 0; j < H.length; j++) { const q = H[j]; if (!q.hidup || kawan(b.i, j) || b.sudah[j] || ada(q, 'lebur')) continue; const t = kenaBadan(b.x, b.y, b.z, dx, dy, dz, akhir, q, b.r + .42); if (t < 0) continue; if (b.tembus) { b.sudah[j] = 1; if (milik) lukai(b.i, j, b.pulang ? b.d * (b.balikD || .6) : b.d, eArah(b, dx, dz), { k: b.k, x: b.x - dx, y: b.y - dy, z: b.z - dz, f: b.f, g: bg(q, b.x + dx * t, b.y + dy * t, b.z + dz * t) }); } else { akhir = t; sj = j; } }
        b.x += dx * akhir; b.y += dy * akhir; b.z += dz * akhir;
        if (sj >= 0 || h || b.u >= b.umur) { if (!milik) { buang(b); if (L.padam) L.padam(b, sj); continue; } const hx = b.x, hy = b.y, hz = b.z; if (sj >= 0 && !b.sp) lukai(b.i, sj, b.d, eArah(b, dx, dz), { k: b.k, x: hx - dx * 2, y: hy - dy * 2, z: hz - dz * 2, f: b.f, g: bg(H[sj], hx, hy, hz) }); if (b.sp && (sj >= 0 || h || b.udara)) { L.ledak(b.i, hx, hy, hz, b.sp, b.d, { k: b.k, e: b.e, min: b.min, dorong: b.dorong, naik: b.naik }); } if (b.jadi) { const s = Hero.D[p.h].S[b.k]; if (s.jadi) s.jadi(L, p, b.i, b, sj, h); } L.hapus(b, hx, hy, hz, sj); }
      }
    }; const eArah = (b, dx, dz) => { if (!b.dorongA) return b.e; return { ...(b.e || {}), dorong: [dx * b.dorongA, b.naikA || 2, dz * b.dorongA] }; };

    // ---------- kejadian dari perangkat lain ----------
    L.terima = m => {
      if (m.t === 'benda') { const b = m.b; if (!b || !H[b.i] || L.benda.some(q => q.id === b.id)) return; masuk({ ...b }); } else if (m.t === 'hapus') { const b = L.benda.find(q => q.id === m.id); if (b) { b.x = m.x; b.y = m.y; b.z = m.z; buang(b); m.b = b; } } else if (m.t === 'luka') { if (L.lokal(m.j)) terimaLuka(m); } else if (m.t === 'mati') catatMati(m); else if (m.t === 'obat') { L.obat[m.k] = L.t + K.obatCd; } L.rupa(m);
    };
    L.lukai = lukai; L.terimaLuka = terimaLuka; L.bersih = () => { L.benda.length = 0; L.jeda.length = 0; W.D = []; };
    L.bangun = i => { const p = H[i], A = D(i), t = Aturan.tempat(W, H, i, L.acak), u = p.ult; Aturan.hidupkan(p, t, A); p.ult = u; p.u = {}; if (A.lahir) A.lahir(p); siar({ t: 'fx', n: 'bangun', i }); };
    return L;
  }
  return { buat };
})();
if (typeof module !== 'undefined') module.exports = Laga;
