// Aturan main: angka, gerak badan, kabel, senjata, pedang, dan hitungan kena. Murni hitungan, jalan juga di Node (tools/uji.js).
// Satuan meter dan detik. y ke atas. Arah pandang: yaw 0 = ke -z, bertambah ke kanan; pitch bertambah ke atas.
const Aturan = (() => {
  const K = { badan: 1.0,
    g: 21, r: .35, tinggi: 1.8, rendah: 1.05, mata: 1.62, mataRendah: .88, langkah: .5,
    lari: 7.6, jalan: 4.6, jongkok: 2.9, percepat: 85, rem: 60, udara: 30, lompat: 7.9, panjat: 1.4,
    luncur: 12.6, luncurLama: 1, luncurPulih: [.35, 1.15], luncurRem: 6.5,
    dinding: 1.15, dindingLaju: 8.8, dindingTolak: 6.8,
    kait: 36, kaitTerbang: 120, kaitTarik: 25, kaitJeda: 2, kaitLama: 1.9, maks: 27,
    nyawa: 100, pulihTunggu: 3.6, pulih: 30, bonusKill: 40, bangun: 2.5, kebal: 1.3,
    tebasLama: .5, tebasLanjut: .42, tebasKena: .1, tebasJauh: 2.8, terjang: 5.4, tebasLuka: 34, tebasKeras: 68, tebasKilat: 13.5,
    pukulLama: .34, pukulLanjut: .28, pukulKena: .07, pukulJauh: 2.1, pukulTerjang: 3.2, pukulLuka: 20, pukulKeras: 30
  };
  K.lari0 = K.lari; // laju lari asli, dipakai sebagai pembanding waktu aturan ronde mengubah K.lari
  // Bantuan bidik dipilih waktu membuat game dan berlaku untuk semua pemain di dalamnya
  const BANTU = { pemula: { nama: 'Pemula', k: .5 }, menengah: { nama: 'Menengah', k: .25 }, ahli: { nama: 'Ahli', k: .1 } };
  const SASARAN = n => n <= 2 ? 10 : n === 3 ? 30 : 40;
  // luka dekat dan jauh, d0..d1 = jarak luka menurun, rpm, mag, isi = detik isi ulang, sebar = derajat waktu tidak membidik, sb = waktu membidik,
  // rv/rh = hentakan naik/samping (derajat), pelan = laju turunnya lagi (makin kecil makin lama), angkat = seberapa laras di tangan mendongak, bd = lama mengangkat bidikan, zoom, gerak = kelincahan, kep = pengali kepala
  const S = [
    { id: 'garuda', nama: 'Garuda', jenis: 'ar', ket: 'Senapan serbu serba bisa', luka: 24, jauh: 18, d0: 22, d1: 42, rpm: 670, mag: 30, isi: 1.75, auto: 1, sebar: 2.1, sb: .16, rv: 1.2, rh: .5, pelan: 5, angkat: .12, bd: .17, zoom: 1.35, gerak: 1, kep: 1.55 },
    { id: 'banteng', nama: 'Banteng', jenis: 'ar', ket: 'Pelan, tapi tiap peluru terasa', luka: 33, jauh: 26, d0: 26, d1: 48, rpm: 470, mag: 24, isi: 2, auto: 1, sebar: 2.5, sb: .14, rv: 2.1, rh: .7, pelan: 5, angkat: .22, bd: .2, zoom: 1.45, gerak: .96, kep: 1.6 },
    { id: 'tawon', nama: 'Tawon', jenis: 'smg', ket: 'Paling cepat memuntahkan peluru', luka: 17, jauh: 10, d0: 10, d1: 24, rpm: 980, mag: 34, isi: 1.45, auto: 1, sebar: 2.3, sb: .42, rv: .8, rh: .55, pelan: 5.5, angkat: .08, bd: .12, zoom: 1.2, gerak: 1.07, kep: 1.4 },
    { id: 'kilat', nama: 'Kilat', jenis: 'smg', ket: 'Stabil waktu berlari dan melompat', luka: 21, jauh: 13, d0: 13, d1: 28, rpm: 760, mag: 28, isi: 1.5, auto: 1, sebar: 1.5, sb: .28, rv: .8, rh: .35, pelan: 5.5, angkat: .07, bd: .13, zoom: 1.25, gerak: 1.06, kep: 1.45, lincah: 1 },
    { id: 'gledek', nama: 'Gledek', jenis: 'sg', ket: 'Sekali dor dari dekat, selesai', luka: 19, jauh: 6, d0: 7, d1: 20, rpm: 78, mag: 6, isi: 2.2, pelet: 9, sebar: 3.2, sb: 2.2, rv: 8.4, rh: 1.6, pelan: 5, angkat: 1, bd: .17, zoom: 1.12, gerak: 1.02, kep: 1.25, pompa: 1 },
    { id: 'badak', nama: 'Badak', jenis: 'sg', ket: 'Rentetan pelet, tahan tombolnya', luka: 12, jauh: 4, d0: 7, d1: 18, rpm: 235, mag: 9, isi: 2.4, auto: 1, pelet: 8, sebar: 4.3, sb: 3.4, rv: 3.7, rh: 1.2, pelan: 5.5, angkat: .5, bd: .19, zoom: 1.12, gerak: .98, kep: 1.2 },
    { id: 'elang', nama: 'Elang', jenis: 'sn', ket: 'Satu di dada atau kepala, tumbang', luka: 100, jauh: 100, d0: 60, d1: 80, rpm: 52, mag: 5, isi: 2.5, sebar: 6, sb: 0, rv: 9.5, rh: 1.2, pelan: 3.8, angkat: 1.05, bd: .24, zoom: 3.6, gerak: .95, kep: 2, kaki: .72, teropong: 1, pompa: 1 },
    { id: 'walet', nama: 'Walet', jenis: 'dm', ket: 'Penembak jitu cepat, dua peluru', luka: 52, jauh: 46, d0: 30, d1: 60, rpm: 265, mag: 12, isi: 2, sebar: 3.2, sb: .04, rv: 3.9, rh: .8, pelan: 5, angkat: .5, bd: .2, zoom: 2.2, gerak: .98, kep: 1.95 },
    { id: 'gajah', nama: 'Gajah', jenis: 'lmg', ket: 'Peluru 75, isi ulangnya sabar', luka: 23, jauh: 19, d0: 26, d1: 48, rpm: 620, mag: 75, isi: 3.6, auto: 1, sebar: 3.2, sb: .22, rv: 1.15, rh: .6, pelan: 5, angkat: .12, bd: .27, zoom: 1.35, gerak: .88, kep: 1.45 },
    { id: 'cicak', nama: 'Cicak', jenis: 'ps', kedua: 1, ket: 'Pistol ringan, jarinya yang cepat', luka: 27, jauh: 17, d0: 14, d1: 30, rpm: 430, mag: 14, isi: 1.15, sebar: 1.5, sb: .2, rv: 2.6, rh: .5, pelan: 6, angkat: .5, bd: .1, zoom: 1.2, gerak: 1.08, kep: 1.7 },
    { id: 'macan', nama: 'Macan', jenis: 'rv', kedua: 1, ket: 'Revolver, dua peluru cukup', luka: 56, jauh: 38, d0: 16, d1: 36, rpm: 150, mag: 6, isi: 1.8, sebar: 1.9, sb: .06, rv: 6.8, rh: 1.1, pelan: 5, angkat: .95, bd: .14, zoom: 1.35, gerak: 1.04, kep: 1.85 },
    { id: 'lebah', nama: 'Lebah', jenis: 'ap', kedua: 1, ket: 'Pistol otomatis, habis sekejap', luka: 15, jauh: 9, d0: 9, d1: 22, rpm: 1050, mag: 20, isi: 1.3, auto: 1, sebar: 2.7, sb: .7, rv: 1.05, rh: .8, pelan: 5.5, angkat: .13, bd: .1, zoom: 1.15, gerak: 1.07, kep: 1.4 },
    // tangan kosong dan bilah: tombol tembak = menyerang, larinya paling ringan
    { id: 'pisau', nama: 'Pisau', jenis: 'tajam', tajam: 1, ket: 'Lari lebih kencang, tebasannya tiga kali', luka: 0, jauh: 0, d0: 1, d1: 2, rpm: 60, mag: 1, isi: 1, sebar: .6, sb: .6, rv: 0, rh: 0, bd: .2, zoom: 1, gerak: 1.1, kep: 1, lincah: 1 },
    { id: 'tinju', nama: 'Tinju', jenis: 'tajam', tajam: 1, ket: 'Paling enteng, paling malu-maluin', luka: 0, jauh: 0, d0: 1, d1: 2, rpm: 60, mag: 1, isi: 1, sebar: .6, sb: .6, rv: 0, rh: 0, bd: .2, zoom: 1, gerak: 1.15, kep: 1, lincah: 1 }
  ];
  // Bawaan tiap pemain, urut slot: 0 senjata utama, 1 pistol, 2 pisau, 3 tinju
  // paksa = senjata yang diwajibkan aturan ronde (id), kosong = bebas
  const SETEL = { paksa: '' }, bekal = (u, k) => { const w = SETEL.paksa; return [cari(w || u), cari(w && w !== 'pisau' ? S[cari(w)].kedua ? w : k : w || k), S.length - 2, S.length - 1]; };
  const cari = id => Math.max(0, S.findIndex(s => s.id === id)), jepit = (v, a, b) => v < a ? a : v > b ? b : v, RAD = Math.PI / 180;
  const arah = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };

  // ---------- badan lawan dunia. W.B = kotak datar [x0 y0 z0 x1 y1 z1 miring] berturut-turut, miring 1 +x, 2 -x, 3 +z, 4 -z (arah menanjak) ----------
  function puncak(B, i, x, z) { const m = B[i + 6]; if (!m) return B[i + 4]; const u = jepit(m === 1 ? (x - B[i]) / (B[i + 3] - B[i]) : m === 2 ? (B[i + 3] - x) / (B[i + 3] - B[i]) : m === 3 ? (z - B[i + 2]) / (B[i + 5] - B[i + 2]) : (B[i + 5] - z) / (B[i + 5] - B[i + 2]), 0, 1); return B[i + 1] + (B[i + 4] - B[i + 1]) * u; }
  const E = .001;
  function bentur(W, x, y, z, h, dari = 0) { const B = W.B, r = K.r; for (let i = dari; i < B.length; i += 7) if (x + r > B[i] && x - r < B[i + 3] && z + r > B[i + 2] && z - r < B[i + 5] && y + h > B[i + 1] && y < B[i + 4] && (!B[i + 6] || y < puncak(B, i, x, z))) return i; return -1; }
  const muat = (W, x, y, z, h) => bentur(W, x, y, z, h) < 0;
  function samping(p, W, s, d, h) { // s: 0 = x, 2 = z
    const k = s ? 'z' : 'x', B = W.B; p[k] += d; let mulai = 0;
    for (let n = 0; n < 6; n++) { const i = bentur(W, p.x, p.y, p.z, h, mulai); if (i < 0) return; const atas = puncak(B, i, p.x, p.z), naik = atas - p.y;
      if (naik <= (p.darat || p.lekat > 0 ? K.langkah : .22) && p.vy <= .5 && muat(W, p.x, atas + E, p.z, h)) { p.undak += naik; p.y = atas + E; mulai = 0; continue; }
      p[k] = d > 0 ? B[i + s] - K.r - E : B[i + s + 3] + K.r + E; p.tabrak = Math.max(p.tabrak, Math.abs(p['v' + k])); p['v' + k] = 0; p.kena[s ? 1 : 0] = d > 0 ? -1 : 1; if (naik > .22 && naik < K.panjat && !p.darat && muat(W, p.x + (s ? 0 : d > 0 ? .3 : -.3), atas + E, p.z + (s ? d > 0 ? .3 : -.3 : 0), 1)) p.bibir = Math.max(p.bibir, naik); mulai = 0; }
  }
  function tegak(p, W, d, h) { const B = W.B; p.y += d; for (let n = 0; n < 4; n++) { const i = bentur(W, p.x, p.y, p.z, h); if (i < 0) return; if (d <= 0) { const a = puncak(B, i, p.x, p.z); if (!p.darat) p.jatuh = -p.vy; p.y = a + E; p.vy = 0; p.darat = 1; } else { p.y = B[i + 1] - h - E; if (p.vy > 0) p.vy = 0; return; } } }

  const orang = (o = {}) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ty: 0, tp: 0, hp: K.nyawa, hidup: 1, nyawa: 0, kebal: 0, lukaT: 9, matiT: 0, darat: 0, lekat: 0, undak: 0, h: K.tinggi, luncur: 0, mauLuncur: 0, sejakL: 9, sisaD: K.dinding, din: null, dinCd: 0, bibir: 0, kena: [0, 0], tabrak: 0, jatuh: 0, minta: 0,
    kait: { st: 0, x: 0, y: 0, z: 0, t: 0, j: -1, L: 0, macet: 0 }, kaitCd: 0, pakai: 0, sen: [0, 9], mag: [0, 0], tembakT: 0, isiT: 0, gantiT: 0, bidik: 0, mekar: 0, rentet: 0, tb: -1, tbKe: 0, tbKilat: 0, tbSudah: 0, jumlah: 0, lepas: 1, skor: 0, mati: 0, ...o });
  function hidupkan(p, t) { Object.assign(p, { x: t[0], y: t[1] + .02, z: t[2], yaw: t[3] || 0, pitch: 0, ty: 0, tp: 0, vx: 0, vy: 0, vz: 0, hp: K.nyawa, hidup: 1, nyawa: p.nyawa + 1 & 255, kebal: K.kebal, lukaT: 9, matiT: 0, darat: 1, lekat: 0, undak: 0, h: K.tinggi, luncur: 0, jongkok: 0, lari: 0, din: null, kaitCd: 0, tembakT: 0, isiT: 0, gantiT: 0, bidik: 0, mekar: 0, rentet: 0, tb: -1, pakai: 0 }); p.kait.st = 0; p.mag = p.sen.map(i => S[i].mag); return p; }

  // ---------- kabel ----------
  // Cari tempat menancap: lurus di tengah bidikan, kalau kosong dicoba sedikit di sekelilingnya. Orang yang tepat di bidikan juga bisa dikait
  function bidikKait(W, p, O, aku) {
    const m = mata(p), y0 = p.yaw + p.ty, p0 = p.pitch + p.tp; let d = arah(y0, p0), h = W.sinar(m[0], m[1], m[2], d[0], d[1], d[2], K.kait); let pas = null;
    if (O) for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup) continue; const x = o.x - m[0], y = o.y + 1 - m[1], z = o.z - m[2], L = Math.hypot(x, y, z); if (L > 30 || L < 3) continue; const c = (x * d[0] + y * d[1] + z * d[2]) / L; if (c < Math.cos(Math.max(.055, .75 / L)) || pas && pas.L < L) continue; const s = W.sinar(m[0], m[1], m[2], x / L, y / L, z / L, L); if (!s) pas = { x: o.x, y: o.y + 1, z: o.z, j, L }; }
    if (pas) return pas; if (h && h.d > 2.2) return { x: h.x, y: h.y, z: h.z, j: -1, L: h.d };
    for (const a of [.05, .1, .17, .25]) for (const [q, r] of [[0, 1], [-.8, .5], [.8, .5], [-1, 0], [1, 0], [0, -1]]) { d = arah(y0 + q * a, p0 + r * a); h = W.sinar(m[0], m[1], m[2], d[0], d[1], d[2], K.kait); if (h && h.d > 2.6) return { x: h.x, y: h.y, z: h.z, j: -1, L: h.d }; }
    return null;
  }
  const mata = p => [p.x, p.y + p.h - (p.h > 1.4 ? K.tinggi - K.mata : K.rendah - K.mataRendah), p.z];
  function lepasKait(p, J, lompat) { if (!p.kait.st) return; if (p.kait.st === 2) { const v = Math.hypot(p.vx, p.vy, p.vz), b = Math.min(1, 19 / Math.max(1, v)); p.vx *= b; p.vz *= b; p.vy = Math.min(p.vy * b, 9) + (lompat ? 5.5 : 1.8); p.sisaD = K.dinding; } p.kait.st = 0; p.kaitCd = K.kaitJeda; J.push({ t: 'lepas' }); }

  // I = { mx, mz: arah jalan di dunia (panjang 0..1), lompat, luncur, kait, pedang, isi, ganti: sekali tekan; tembak, bidik: ditahan }
  function gerak(p, I, dt, W, J, O, aku) {
    const mag = Math.min(1, Math.hypot(I.mx, I.mz)), s = S[p.sen[p.pakai]], k = p.kait; p.undak *= Math.exp(-14 * dt); p.kaitCd -= dt; p.dinCd -= dt; p.minta -= dt; p.kena[0] = p.kena[1] = 0; p.bibir = 0; p.tabrak = 0; p.jatuh = 0; if (I.lompat) p.minta = .13;
    const U = p.u; if (U && U.terbang) { terbang(p, I, dt, W); return; } const cepat = (U ? U.laju : 1) * K.lari * (1 + (s.gerak - 1) * (1 - .3 * p.bidik)) * (1 - .36 * p.bidik) * (p.tb >= 0 ? 1.08 : 1), wx = mag > .01 ? I.mx / Math.hypot(I.mx, I.mz) : 0, wz = mag > .01 ? I.mz / Math.hypot(I.mx, I.mz) : 0; let laju = Math.hypot(p.vx, p.vz);
    // Berlari hanya kalau arahnya ke depan (setengah lingkaran atas joystick). Tepat ke samping dan ke belakang = jalan. Peralihannya dihaluskan sepanjang 10 derajat pertama
    const depan = wx * Math.sin(p.yaw) - wz * Math.cos(p.yaw); p.lari = mag > .2 ? jepit((depan - .017) / .16, 0, 1) : 0; const rendah = p.h < 1.4 && !(p.luncur > 0), langkahnya = cepat * (rendah ? K.jongkok : K.jalan + (K.lari0 - K.jalan) * p.lari) / K.lari0;
    // kabel
    if (I.kait) { if (k.st) lepasKait(p, J, false); else if (p.kaitCd <= 0) { const q = bidikKait(W, p, O, aku); if (q) { Object.assign(k, { st: 1, x: q.x, y: q.y, z: q.z, j: q.j, L: q.L, t: 0, macet: 0 }); J.push({ t: 'kait' }); } else { p.kaitCd = .25; J.push({ t: 'luput' }); } } }
    if (k.st) { k.t += dt; if (k.j >= 0 && O && O[k.j]) { const o = O[k.j]; if (o.hidup) { k.x = o.x; k.y = o.y + 1; k.z = o.z; } else lepasKait(p, J); } if (k.st === 1 && k.t > k.L / K.kaitTerbang) { k.st = 2; k.t = 0; p.luncur = 0; p.sisaD = K.dinding; if (p.darat) { p.darat = 0; p.y += .04; p.vy = Math.max(p.vy, 3.2); } J.push({ t: 'nancap', x: k.x, y: k.y, z: k.z, j: k.j }); } }
    if (k.st === 2) {
      const dx = k.x - p.x, dy = k.y - (p.y + 1.1), dz = k.z - p.z, d = Math.hypot(dx, dy, dz) || 1, a = 1 - Math.exp(-10 * dt), T = K.kaitTarik; p.vx += (dx / d * T + wx * 4 - p.vx) * a; p.vy += (dy / d * T + 1.2 - p.vy) * a; p.vz += (dz / d * T + wz * 4 - p.vz) * a; const v = Math.hypot(p.vx, p.vy, p.vz); k.macet = v < 5 && k.t > .12 ? k.macet + dt : 0;
      if (d < (k.j >= 0 ? 2.1 : 1.5) || k.macet > .1 || k.t > K.kaitLama) lepasKait(p, J, false); else if (p.minta > 0) { p.minta = 0; lepasKait(p, J, true); J.push({ t: 'lompat' }); }
    }
    // luncur
    // Meluncur selama joystick ke depan (atau masih melesat habis kabel), 1 detik. Ketukan di tengah luncuran = berhenti dan berdiri, ketukan sesudahnya langsung meluncur lagi tanpa jeda.
    // Dorongannya pulih 0,35 sampai 1,5 detik sejak luncuran sebelumnya dimulai, jadi mengetuk cepat berkali-kali hanya secepat lari biasa (diukur dari video contoh pemilik).
    // Tekanan waktu melayang disimpan sampai mendarat. Selain itu tombolnya = jongkok, tekan lagi atau lompat = berdiri. Bot tidak pernah jongkok dan tidak menghentikan luncurannya
    p.sejakL += dt; if (k.st === 2) p.mauLuncur = 0; else if (I.luncur && p.luncur > 0) { if (!I.bot) p.luncur = 0; p.mauLuncur = 0; } else if (I.luncur) p.mauLuncur = .28; else if (p.darat) p.mauLuncur -= dt; if (k.st === 2 || p.minta > 0) p.jongkok = 0;
    if (p.mauLuncur > 0 && p.darat && !p.luncur) {
      p.mauLuncur = 0;
      if (mag > .2 && (p.lari > .5 || laju > K.lari + 2)) { const v = Math.max(laju, K.lari + (K.luncur - K.lari) * jepit((p.sejakL - K.luncurPulih[0]) / K.luncurPulih[1], 0, 1)), lagi = p.sejakL < 1.2; p.vx = wx * v; p.vz = wz * v; laju = v; p.luncur = K.luncurLama; p.sejakL = 0; p.jongkok = 0; J.push({ t: 'luncur', lagi }); }
      else if (!I.bot) { p.jongkok = p.jongkok ? 0 : 1; J.push({ t: 'jongkok' }); }
    }
    if (p.luncur > 0) { p.luncur -= dt; if (p.luncur <= 0 || laju < 2 && p.luncur < K.luncurLama - .1) p.luncur = 0; }
    const mau = p.luncur > 0 || p.jongkok ? K.rendah : K.tinggi; if (mau < p.h) p.h = mau; else if (mau > p.h && muat(W, p.x, p.y, p.z, mau)) p.h = mau;
    // lari dan melayang
    if (k.st !== 2) {
      if (p.darat && p.luncur > 0) { const e = Math.exp(-dt * .9), v = Math.max(0, laju * e - K.luncurRem * dt * .55); if (laju > .1) { const q = v / laju; p.vx = p.vx * q + wx * 9 * dt; p.vz = p.vz * q + wz * 9 * dt; } }
      else if (p.darat) { const tx = wx * mag * langkahnya, tz = wz * mag * langkahnya, ax = tx - p.vx, az = tz - p.vz, d = Math.hypot(ax, az), m = (mag > .01 ? K.percepat : K.rem) * dt * (laju > cepat + 1 ? .45 : laju > langkahnya + 1 ? .6 : 1); if (d <= m || d < .001) { p.vx = tx; p.vz = tz; } else { p.vx += ax / d * m; p.vz += az / d * m; } }
      else if (mag > .01) { const c = p.vx * wx + p.vz * wz, t = Math.min(K.udara * mag * dt, cepat - c); if (t > 0) { p.vx += wx * t; p.vz += wz * t; } }
    }
    // lari di dinding
    p.din = null; if (!p.darat && k.st !== 2 && p.sisaD > 0 && p.dinCd <= 0 && mag > .35 && p.vy < 4.5) { const u = K.r + .12, c = [[-u, 0, 1, 0], [u, 0, -1, 0], [0, -u, 0, 1], [0, u, 0, -1]]; for (const [ox, oz, nx, nz] of c) { const sj = nx ? p.vz : p.vx, ms = nx ? wz : wx; if (Math.abs(sj) < 4.6 || sj * ms < 0 || Math.abs(ms) < .45) continue; if (p.x * 0 === 0 && tembokDi(W, p.x + ox, p.y + .5, p.z + oz) && tembokDi(W, p.x + ox, p.y + 1.3, p.z + oz) && muat(W, p.x, p.y - .45, p.z, .4)) { p.din = [nx, nz]; break; } } }
    if (p.din) { const [nx, nz] = p.din, ke = nx ? Math.sign(p.vz) : Math.sign(p.vx); if (!p.dinLama) J.push({ t: 'dinding' }); p.sisaD -= dt; const v = Math.max(K.dindingLaju, Math.min(15, Math.abs(nx ? p.vz : p.vx))); if (nx) { p.vz = ke * v; p.vx = -nx * 1.2; } else { p.vx = ke * v; p.vz = -nz * 1.2; } p.vy += ((p.sisaD > .35 ? .5 : -2.2) - p.vy) * (1 - Math.exp(-11 * dt)); } p.dinLama = !!p.din;
    // lompat, dari tanah atau dari dinding
    if (p.minta > 0) {
      if (p.darat || p.lekat > 0) { p.vy = K.lompat * (U ? U.lompat : 1); p.darat = 0; p.lekat = 0; p.minta = 0; if (p.luncur > 0) { p.luncur = 0; const v = Math.hypot(p.vx, p.vz); if (v > 6 && v < 15) { p.vx *= 1.06; p.vz *= 1.06; } } J.push({ t: 'lompat' }); }
      else if (p.din) { p.vx += p.din[0] * K.dindingTolak; p.vz += p.din[1] * K.dindingTolak; p.vy = K.lompat * .98; p.sisaD = Math.min(p.sisaD, K.dinding * .6); p.dinCd = .24; p.minta = 0; p.din = null; J.push({ t: 'lompat', d: 1 }); }
    }
    if (!p.darat && !p.din && k.st !== 2) p.vy -= K.g * dt * (p.vy < 0 ? 1.12 : 1); laju = Math.hypot(p.vx, p.vz); if (laju > K.maks) { p.vx *= K.maks / laju; p.vz *= K.maks / laju; } if (!p.darat && laju > 13 && k.st !== 2) { const e = Math.exp(-dt * .55); p.vx *= e; p.vz *= e; } p.vy = jepit(p.vy, -28, 22);
    // pindah
    const tadi = p.darat; samping(p, W, 0, p.vx * dt, p.h); samping(p, W, 2, p.vz * dt, p.h); p.darat = 0; tegak(p, W, p.vy * dt - (tadi && p.vy <= 0 ? .002 : 0), p.h);
    if (tadi && !p.darat && p.vy <= .1) { const y = p.y, B = W.B; let a = -1e9; for (let i = 0; i < B.length; i += 7) if (p.x + K.r > B[i] && p.x - K.r < B[i + 3] && p.z + K.r > B[i + 2] && p.z - K.r < B[i + 5]) { const t = puncak(B, i, p.x, p.z); if (t <= y + .02 && t > a) a = t; } if (y - a < .42) { p.undak += a + E - y; p.y = a + E; p.vy = 0; p.darat = 1; } }
    if (p.darat) { p.lekat = .1; p.sisaD = K.dinding; if (!tadi && p.jatuh > 2) J.push({ t: 'darat', v: p.jatuh }); } else p.lekat -= dt; if (p.vy > 1) p.lekat = 0;
    // memanjat bibir tembok
    if (p.bibir > .22 && !p.darat && k.st !== 2 && mag > .3 && -(p.kena[0] * wx + p.kena[1] * wz) > .3 && p.vy < 6) { p.vy = Math.sqrt(2 * K.g * (p.bibir + .22)); if (!(p.panjatT > 0)) J.push({ t: 'panjat' }); p.panjatT = .3; } if (p.panjatT > 0) { p.panjatT -= dt; p.vx += wx * 26 * dt; p.vz += wz * 26 * dt; }
    // badan orang lain tidak bisa ditembus: kecepatan ke arahnya dibuang, lalu terdorong keluar pelan-pelan
    if (O) for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup || p.y > o.y + 1.6 || p.y + 1.6 < o.y) continue; const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z); if (d >= K.badan) continue; const nx = d > .01 ? x / d : 1, nz = d > .01 ? z / d : 0, c = p.vx * nx + p.vz * nz, m = Math.min(K.badan - d, 9 * dt); if (c < 0) { p.vx -= c * nx; p.vz -= c * nz; } samping(p, W, 0, nx * m, p.h); samping(p, W, 2, nz * m, p.h); }
    if (p.y < -12) p.y = 6;
  }
  // Melayang bebas ke arah pandang, tetap mentok di dinding
  function terbang(p, I, dt, W) { const v = 15, c = Math.cos(p.pitch), a = 1 - Math.exp(-9 * dt), y = (I.jy || 0) * Math.sin(p.pitch) * v + (I.lompat ? 6 : 0); p.vx += (I.mx * v * c - p.vx) * a; p.vz += (I.mz * v * c - p.vz) * a; p.vy += (y - p.vy) * a; p.darat = 0; p.din = null; p.kena[0] = p.kena[1] = 0; p.h = K.tinggi; samping(p, W, 0, p.vx * dt, p.h); samping(p, W, 2, p.vz * dt, p.h); const d = p.vy; tegak(p, W, d * dt, p.h); p.y = Math.min(p.y, 26); }
  function tembokDi(W, x, y, z) { const B = W.B; for (let i = 0; i < B.length; i += 7) if (!B[i + 6] && x > B[i] && x < B[i + 3] && y > B[i + 1] && y < B[i + 4] && z > B[i + 2] && z < B[i + 5]) return true; return false; }

  // ---------- senjata ----------
  function sebar(p) { if (p.u && p.u.lurus) return .01; const s = S[p.sen[p.pakai]], b = p.bidik, v = Math.hypot(p.vx, p.vz) / K.lari, q = s.lincah ? .35 : 1; return (s.sebar * (1 + .55 * Math.min(1.4, v) * q + (p.darat ? 0 : .7 * q) - (p.luncur > 0 || p.h < 1.4 ? .15 : 0)) + p.mekar) * (1 - b) + (s.sb + p.mekar * .22 + (p.darat || s.lincah ? 0 : s.teropong ? .35 : .25)) * b; }
  function senjata(p, I, dt, J, rnd = Math.random) {
    const i = p.sen[p.pakai], s = S[i], jeda = 60 / s.rpm; p.gantiT -= dt; p.mekar *= Math.exp(-dt * 6); if (p.tembakT > 0) p.tembakT -= dt; else p.tembakT = Math.max(p.tembakT - dt, I.tembak ? -.02 : 0);
    if (p.isiT > 0) { p.isiT -= dt; if (p.isiT <= 0) { p.mag[p.pakai] = s.mag; J.push({ t: 'penuh' }); } }
    if (I.ganti !== undefined && I.ganti !== false && I.ganti !== null) { const ke = I.ganti === true ? p.pakai ? 0 : 1 : I.ganti === p.pakai && I.ganti < 2 ? 3 : I.ganti; if (ke !== p.pakai && ke < p.sen.length) { p.pakai = ke; p.isiT = 0; p.gantiT = .3; p.tembakT = Math.max(p.tembakT, .3); p.bidik = 0; p.rentet = 0; J.push({ t: 'ganti' }); return; } }
    if (s.tajam) { p.bidik = Math.max(0, p.bidik - dt * 5); p.lepas = I.tembak ? 0 : 1; p.rentet = 0; return; }
    const sibuk = p.gantiT > 0 || p.tb >= 0 && p.tb < K.tebasLama * .8; const mauB = I.bidik && !sibuk && p.isiT <= 0; p.bidik = jepit(p.bidik + (mauB ? dt : -dt * 1.25) / s.bd, 0, 1);
    if (!I.tembak) { p.lepas = 1; p.rentet = Math.max(0, p.rentet - dt * 14); }
    if (I.isi && p.isiT <= 0 && p.mag[p.pakai] < s.mag && !sibuk) isi(p, s, J);
    if (I.tembak && !sibuk) {
      if (p.mag[p.pakai] <= 0) { if (p.isiT <= 0) { if (p.lepas) J.push({ t: 'kosong' }); isi(p, s, J); } p.lepas = 0; return; }
      if (p.isiT > 0) { if (p.lepas && p.mag[p.pakai] > 0) p.isiT = 0; else return; }
      while (p.tembakT <= 0 && p.mag[p.pakai] > 0 && (s.auto || p.lepas)) {
        p.lepas = 0; p.tembakT += jeda; p.mag[p.pakai]--; p.kebal = 0; p.jumlah = p.jumlah + 1 & 255; const sb = sebar(p) * RAD, D = [], y = p.yaw + p.ty, q = p.pitch + p.tp; for (let n = 0; n < (s.pelet || 1); n++) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * sb; D.push(arah(y + Math.cos(a) * r / Math.max(.3, Math.cos(q)), q + Math.sin(a) * r)); }
        J.push({ t: 'tembak', w: i, D }); p.mekar = Math.min(3.2, p.mekar + (s.pelet ? .6 : .28 + s.rv * .1)); const n = p.rentet++, tahan = 1 - .32 * p.bidik; if (p.u && p.u.lurus) { if (p.mag[p.pakai] <= 0) p.tembakT = Math.max(p.tembakT, .12); continue; } const na = s.rv * RAD * tahan * (.85 + .3 * rnd()) * (n > 8 ? .65 : 1), sm = s.rh * RAD * tahan * (Math.sin(n * .9 + i) * .9 + (rnd() - .5) * .8); p.dorP = (p.dorP || 0) + na; p.dorY = (p.dorY || 0) + sm;
        if (p.mag[p.pakai] <= 0) { p.tembakT = Math.max(p.tembakT, .12); break; } }
    }
  }
  const isi = (p, s, J) => { p.isiT = s.isi; p.rentet = 0; J.push({ t: 'isi' }); };
  // Hentakan kembali sendiri. Kalau pemain menarik bidikan turun, tarikannya memakan hentakan dulu (lihat lihat())
  // Dorongannya mengangkat laras sekitar 0,06 detik, lalu turun lagi hampir setengah detik
  function pulihBidik(p, dt) { const e = Math.exp(-dt * (S[p.sen[p.pakai]].pelan || 9)); p.ty *= e; p.tp *= e; if (p.dorP || p.dorY) { const k = 1 - Math.exp(-dt * 38); p.tp += p.dorP * k; p.ty += p.dorY * k; p.dorP *= 1 - k; p.dorY *= 1 - k; if (p.dorP < 1e-5) p.dorP = p.dorY = 0; } }
  function lihat(p, dy, dp) { if (dp < 0 && p.tp > 0) { const a = Math.min(p.tp, -dp); p.tp -= a; dp += a; } if (dy * p.ty < 0) { const a = Math.min(Math.abs(p.ty), Math.abs(dy)); p.ty -= Math.sign(p.ty) * a; dy -= Math.sign(dy) * a; } p.yaw += dy; if (p.yaw > Math.PI) p.yaw -= 2 * Math.PI; if (p.yaw < -Math.PI) p.yaw += 2 * Math.PI; p.pitch = jepit(p.pitch + dp, -1.5, 1.5); }
  function lukaPeluru(w, d, bag) { const s = S[w], u = jepit((d - s.d0) / (s.d1 - s.d0), 0, 1); return (s.luka + (s.jauh - s.luka) * u) * (bag === 2 ? s.kep : bag === 0 ? s.kaki || .85 : 1); }

  // ---------- pedang ----------
  // Menebas menerjang ke lawan terdekat di depan. Datang dengan laju tinggi (kabel, luncur, lompat dinding) = tebasan kilat, lukanya dobel. Dari belakang juga; keduanya sekaligus = tumbang.
  // Tombol pedang selalu mengayun bilah, kecuali waktu slot tinju dipegang. Slot pisau dan tinju juga menyerang lewat tombol tembak
  function pedang(p, I, dt, J, W, O, aku) {
    const tj = p.pakai === 3, lama = tj ? K.pukulLama : K.tebasLama, mau = I.pedang || I.tembak && S[p.sen[p.pakai]].tajam && p.gantiT <= .12;
    if (mau && (p.tb < 0 || p.tb > (tj ? K.pukulLanjut : K.tebasLanjut))) {
      const v = Math.hypot(p.vx, p.vy * .6, p.vz); p.tb = 0; p.tbNo = (p.tbNo || 0) + 1 & 255; p.tbKe = (p.tbKe + 1) % 3; p.tbKilat = !tj && (v > K.tebasKilat || p.kait.st === 2) ? 1 : 0; p.tbSudah = 0; p.isiT = 0; p.kebal = 0; const j = terdekat(p, W, O, aku, tj ? K.pukulTerjang : K.terjang, .72);
      if (j >= 0) { const o = O[j], dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > 1.5) { const t = Math.max(v, tj ? 12 : 16); p.vx = dx / d * t; p.vz = dz / d * t; if (!p.darat || o.y - p.y > .5) p.vy = jepit((o.y - p.y) * 5, -8, 8); if (p.kait.st === 2 && p.kait.j !== j) lepasKait(p, J); } } J.push({ t: 'tebas', n: p.tbKe, kilat: p.tbKilat, tj });
    }
    if (p.tb < 0) return; p.tb += dt;
    if (!p.tbSudah && p.tb > (tj ? K.pukulKena : K.tebasKena) && p.tb < .27) { const j = terdekat(p, W, O, aku, tj ? K.pukulJauh : K.tebasJauh, .35); if (j >= 0) { p.tbSudah = 1; const o = O[j], f = arah(o.yaw, 0), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1, belakang = (f[0] * dx + f[2] * dz) / d > .55, kilat = !tj && (p.tbKilat || Math.hypot(p.vx - (o.vx || 0), p.vz - (o.vz || 0)) > 24), l = tj ? belakang ? K.pukulKeras : K.pukulLuka : kilat && belakang ? 100 : kilat || belakang ? K.tebasKeras : K.tebasLuka; J.push({ t: 'kenaTebas', j, l, tj, kilat: kilat ? 1 : 0, belakang: belakang ? 1 : 0 }); p.vx *= .35; p.vz *= .35; } }
    if (p.tb > lama) p.tb = -1;
  }
  function terdekat(p, W, O, aku, jauh, sudut) { if (!O) return -1; const m = mata(p), f = arah(p.yaw + p.ty, p.pitch + p.tp); let b = -1, n = jauh; for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup) continue; const x = o.x - m[0], y = o.y + Math.min(1.2, o.h * .7) - m[1], z = o.z - m[2], d = Math.hypot(x, y, z); if (d > n) continue; if (d > 1.1 && (x * f[0] + y * f[1] + z * f[2]) / d < sudut) continue; if (W.sinar(m[0], m[1], m[2], x / d, y / d, z / d, d)) continue; n = d; b = j; } return b; }

  // ---------- peluru lawan badan: kepala bola, badan dan kaki tabung. bagian: 2 kepala, 1 badan, 0 kaki ----------
  function kenaBadan(o, ox, oy, oz, dx, dy, dz, maks) {
    const h = o.h, ky = o.y + h - .2, r = .27; let hasil = null; { const x = ox - o.x, y = oy - ky, z = oz - o.z, b = x * dx + y * dy + z * dz, c = x * x + y * y + z * z - r * r, D = b * b - c; if (D > 0) { const t = -b - Math.sqrt(D); if (t > 0 && t < maks) hasil = { d: t, bag: 2 }; } }
    const R = .39, a = dx * dx + dz * dz; if (a > 1e-6) { const x = ox - o.x, z = oz - o.z, b = (x * dx + z * dz) / a, c = (x * x + z * z - R * R) / a, D = b * b - c; if (D > 0) { const t = -b - Math.sqrt(D); if (t > 0 && t < maks) { const y = oy + dy * t; if (y > o.y && y < o.y + h - .42 && (!hasil || t < hasil.d - .12)) hasil = { d: t, bag: y - o.y < h * .4 ? 0 : 1 }; } } } return hasil;
  }
  function tembus(W, O, aku, m, d, maks = 120) { const w = W.sinar(m[0], m[1], m[2], d[0], d[1], d[2], maks); let b = w ? w.d : maks, k = null, j = -1; for (let i = 0; i < O.length; i++) { const o = O[i]; if (i === aku || !o || !o.hidup) continue; const q = kenaBadan(o, m[0], m[1], m[2], d[0], d[1], d[2], b); if (q) { b = q.d; k = q; j = i; } } return { d: b, j, bag: k ? k.bag : -1, w: k ? null : w }; }
  // Pedang yang sedang diayun menahan sebagian peluru dari depan
  function tahanan(p, dari) { if (p.tb < 0 || p.tb > .3 || p.pakai === 3) return 1; const f = arah(p.yaw, 0), x = dari.x - p.x, z = dari.z - p.z, d = Math.hypot(x, z) || 1; return (f[0] * x + f[2] * z) / d > .5 ? .4 : 1; }
  function waktu(p, dt) { p.kebal -= dt; p.lukaT += dt; if (p.hidup && p.lukaT > K.pulihTunggu && p.hp < K.nyawa) p.hp = Math.min(K.nyawa, p.hp + K.pulih * dt); }
  // Satu langkah lengkap, dipecah supaya laju tinggi tidak menembus dinding
  function langkah(p, I, dt, W, J, O, aku, rnd) { waktu(p, dt); if (!p.hidup) return; const n = Math.max(1, Math.ceil(dt / .0085)), h = dt / n; pedang(p, I, dt, J, W, O, aku); let q = I; for (let k = 0; k < n; k++) { gerak(p, q, h, W, J, O, aku); if (k === 0 && n > 1) q = { ...I, lompat: false, luncur: false, kait: false }; } senjata(p, I, dt, J, rnd); pulihBidik(p, dt); }
  // Tempat muncul: jauh dari semua lawan dan tidak kelihatan mereka
  function tempat(W, O, aku, rnd = Math.random) { let b = W.muncul[0], n = -1e9; for (const t of W.muncul) { let v = rnd() * 5, dekat = 99; for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup) continue; const x = t[0] - o.x, y = t[1] + 1.5 - o.y - 1.5, z = t[2] - o.z, d = Math.hypot(x, y, z) || 1; dekat = Math.min(dekat, d); if (!W.sinar(o.x, o.y + 1.5, o.z, x / d, y / d, z / d, d)) v -= 14; } v += Math.min(dekat, 26); if (v > n) { n = v; b = t; } } return b; }
  return { K, S, SASARAN, BANTU, RAD, cari, bekal, jepit, arah, mata, orang, hidupkan, langkah, lihat, sebar, tembus, kenaBadan, lukaPeluru, bidikKait, tahanan, tempat, muat, puncak, terdekat, lepasKait, SETEL };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
