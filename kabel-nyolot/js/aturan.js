// Aturan dan fisika murni: peta, kabel, terbang, tabrakan, angkot. Tidak menyentuh layar atau jaringan, jadi bisa dijalankan di Node.
// Satuan jarak = titik dunia (pemain bergaris tengah 68), waktu = detik. Semua angka keseimbangan ada di K.
const Aturan = (() => {
  const R = 34, TAU = Math.PI * 2; let L = 3200, T = 1500; // L dan T = lebar dan tinggi arena, ikut berganti waktu pindah peta
  const K = {
    hp: 2600, jalan: 300, langkah: 1 / 120,
    // Kabel: tanpa mana, tanpa cooldown, tanpa batas jumlah. Yang sudah dilewati mengendur (kendur) dan baru hilang waktu mendarat.
    // umur = paling lama satu kabel menarik, balik = waktu untuk memutar arah sebelum kabel di belakang mengendur, macet = tertahan benda selama ini dianggap mendarat, belok = bagian laju yang tersisa kalau berbalik arah penuh.
    // lentur = secepat apa arah terbang mengikuti garis baru, naik = tambahan laju tiap detik selama terus ditarik, luncur = paling jauh meluncur lepas sesudah lewat di antara dua kabel
    // Tarikannya selalu garis lurus, tidak pernah mengayun: satu kabel = lurus ke kaitnya, dua kabel terbaru = lurus ke tengah-tengah keduanya.
    // jeda = kabel yang keluar serapat ini tetap keluar dan tetap menarik, hanya tidak menambah laju (sambung) atau gesekan, supaya kabel pertama tetap pelan walau tombolnya diberondong
    // jatuh = nabrak tembok sekeras ini (dan cukup tegak lurus) = semua kabel yang menancap lepas dan langsung turun
    kabel: 800, laju: 2300, lentur: 8, naik: 520, naikMaks: 420, luncur: 640, jeda: .11, jatuh: 190, maks: 1340, sampai: 56, umur: 4, balik: .25, macet: .35, belok: .75, jendela: 2, bantu: .14,
    // Kabel pertama sengaja pelan supaya sempat membidik kabel kedua. Urutan: kabel ke-1, ke-2, ke-3 dan seterusnya
    tarik: [1540, 4400, 5950], hentak: [66, 220, 310], cepat: [530, 900, 1070], sambung: 88, // sambung = tambahan laju tiap kabel sesudah yang ke-3
    terbang: 470, // di atas laju ini tubuhnya dihitung terbang, jadi pedangnya menggesek
    gesek: 290, jangkauGesek: 98, jedaGesek: .3, tanda: 2, umurTanda: 7,
    putar: 290, jangkauPutar: 150, cdPutar: 3.5,
    tebas: 115, jangkauTebas: 125, cdTebas: .5,
    ulti: 480, jangkauUlti: 440, cdUlti: 14, naikTanda: .3, lamaUlti: .24,
    lahir: 3, kebal: 1.6, menang: 5, teh: 650, jedaTeh: 14
  };
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  function acak(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- peta ----------
  // Ditulis separuh saja, separuhnya lagi hasil putaran setengah lingkaran supaya adil. Jalan di tengah (y 660 sampai 840) harus kosong: itu lintasan angkot, kereta, dan kebo.
  // Ukurannya 3200 x 1500 kecuali yang punya luas. lewat = yang menabrak: tiap = jeda detik, awal = pertama lewat, pajang = tempat pendekar berdiri di menu
  const baris = (y, ...X) => X.map(x => ({ j: 'tiang', x, y, r: 20 }));
  const PETA = [
    { id: 'gang', nama: 'Gang Malam', ket: 'Awas angkot', pajang: [1880, 545], teh: [1560, 190], lewat: { w: 250, h: 104, laju: 760, tiap: 26, awal: 14, luka: 260, jenis: 'angkot' }, separuh: [
      { j: 'kontainer', x: 520, y: 250, w: 330, h: 120 }, { j: 'tembok', x: 1110, y: 150, w: 64, h: 300 }, { j: 'warung', x: 1660, y: 330, w: 260, h: 130 }, { j: 'gerobak', x: 2250, y: 470, w: 130, h: 76 }, { j: 'pohon', x: 2120, y: 210, r: 58 }, { j: 'pohon', x: 260, y: 330, r: 50 }, { j: 'pohon', x: 2900, y: 330, r: 54 },
      { j: 'tembok', x: 2440, y: 250, w: 270, h: 58 }, ...baris(610, 440, 870, 1300, 1730, 2160, 2590, 2960)] },
    { id: 'stasiun', nama: 'Stasiun Tua', ket: 'Awas kereta', pajang: [1500, 545], teh: [1040, 170], lewat: { w: 760, h: 104, laju: 1080, tiap: 30, awal: 16, luka: 380, jenis: 'kereta' }, separuh: [
      { j: 'kontainer', x: 400, y: 210, w: 460, h: 110 }, { j: 'warung', x: 1270, y: 280, w: 300, h: 130 }, { j: 'tembok', x: 1820, y: 200, w: 64, h: 260 }, { j: 'gerobak', x: 2010, y: 440, w: 130, h: 76 }, { j: 'tembok', x: 2330, y: 330, w: 320, h: 58 }, { j: 'pohon', x: 2860, y: 230, r: 56 },
      ...baris(330, 1080, 2200), ...baris(600, 360, 800, 1240, 1680, 2240, 2720)] },
    { id: 'sawah', nama: 'Sawah Sore', ket: 'Awas kebo', pajang: [2010, 545], teh: [1600, 200], lewat: { w: 190, h: 90, laju: 620, tiap: 22, awal: 12, luka: 260, jenis: 'kebo' }, separuh: [
      { j: 'kontainer', x: 780, y: 220, w: 300, h: 120 }, { j: 'warung', x: 1800, y: 320, w: 250, h: 130 }, { j: 'gerobak', x: 1170, y: 470, w: 130, h: 76 }, { j: 'tembok', x: 2520, y: 320, w: 260, h: 58 }, { j: 'pohon', x: 330, y: 260, r: 58 }, { j: 'pohon', x: 600, y: 480, r: 50 }, { j: 'pohon', x: 1400, y: 300, r: 58 }, { j: 'pohon', x: 2280, y: 250, r: 60 }, { j: 'pohon', x: 2960, y: 440, r: 52 },
      ...baris(610, 420, 930, 1520, 2180, 2660)] },
    // Arena besar tiga jalur. Letak jalur, sungai, gardu, dan batunya mengikuti denah MOBA tiga jalur, pemain 1 dari pojok kiri bawah. Angkanya hasil ukur, jangan digeser asal.
    // jalur = garis tengah tiga jalur, air = sungai dan rawa [x, y, jari-jari]..., semak = rumput tinggi [x, y, setengah lebar, setengah tinggi]: ketiganya cuma gambar
    susut(.65, .7, { id: 'alas', nama: 'Alas Subuh', ket: '3 jalur, hutan', luas: [7200, 7200], kabel: 1100, laju: 2850, bantu: .16, naik: 780, jauh: .88, mini: true, pajang: [2560, 4680], teh: [4875, 5188], lahir: [1164, 6327], latih: [1500, 5950, 260, 350], lewat: { w: 620, h: 104, laju: 900, tiap: 24, awal: 12, luka: 300, jenis: 'odong', y: [6700, 500], dari: 1500, sampai: 6350 },
      jalur: [[[620, 6560], [480, 5155], [400, 3357], [370, 1842], [470, 1130], [1010, 520], [1868, 290], [3885, 302], [5212, 354], [6580, 640]], [[620, 6560], [1528, 5714], [2100, 4919], [2824, 4126], [3600, 3600]]],
      air: [[[2325, 2012, 620], [2700, 2520, 330], [3180, 3130, 330], [3600, 3600, 360]], [[2050, 2350, 430], [1860, 3000, 330], [1800, 3640, 480]]],
      semak: [[4568, 7020, 210, 60], [6960, 4650, 60, 200], [6260, 6980, 330, 90], [6960, 6200, 90, 330], [5480, 5900, 190, 90], [4830, 5960, 150, 100], [3500, 6120, 230, 90], [2760, 5400, 100, 140], [3900, 5110, 110, 90], [4390, 4790, 120, 80], [4330, 4350, 260, 80], [5690, 4960, 130, 90], [5890, 4040, 170, 110], [4860, 4120, 130, 80]],
      separuh: [
        ...rangkai('pagarbatu', 58, [811, 5041], [1163, 5217], [1515, 5449]), ...rangkai('pagarbatu', 58, [1876, 5793], [2047, 6148], [2233, 6532]), ...rangkai('tebing', 122, [964, 4394], [1202, 4510]), ...rangkai('tebing', 108, [1700, 4780], [1930, 4735]),
        ...rangkai('tebing', 96, [1570, 3972], [1489, 3694], [1622, 3411], [1937, 3335], [2137, 3518]), ...rangkai('tebing', 96, [895, 3470], [860, 3107], [966, 2847], [1170, 2896]), ...rangkai('tebing', 96, [860, 1740], [1060, 2050], [1310, 2210]), ...rangkai('tebing', 92, [2320, 4040], [2510, 3940], [2620, 3990]),
        ...rangkai('pagarbatu', 66, [2638, 3230], [3063, 3653]), ...rangkai('pagarbatu', 66, [3589, 4080], [4031, 4557]), ...rangkai('tebing', 72, [1618, 2725], [2118, 3017]), ...rangkai('tebing', 104, [2879, 4948], [3041, 4698], [3306, 4736], [3547, 4900]), ...rangkai('tebing', 98, [3922, 5371], [3879, 5667], [3658, 5874], [3405, 5936]),
        ...rangkai('tebing', 112, [2392, 5435], [2610, 5461]), ...rangkai('tebing', 100, [2545, 6021], [2733, 6041]), ...rangkai('tebing', 84, [2945, 6403], [3283, 6358], [3601, 6420]), ...rangkai('tebing', 84, [4073, 6405], [4543, 6444]), ...rangkai('tebing', 92, [4233, 5964], [4366, 5708], [4619, 5733], [4779, 5901]),
        ...rangkai('tebing', 96, [5021, 6402], [5366, 6384], [5716, 6338], [5758, 6115], [5511, 5986]), ...rangkai('tebing', 78, [4635, 5031], [4713, 5340], [5024, 5467], [5320, 5321]), ...rangkai('tebing', 62, [3590, 5190], [3750, 5170]), ...rangkai('tebing', 150, [10, 1150], [541, 93]),
        ...[[323, 1842], [412, 3357], [501, 5155], [2824, 4126], [2100, 4919], [1528, 5714], [5332, 6928], [3315, 6898], [1988, 6846]].map(([x, y]) => ({ j: 'gardu', x, y, r: 46 })), { j: 'inti', x: 848, y: 6485, r: 96 }] })
  ];
  // Denah besar ditulis dalam ukuran aslinya (7200), lalu semuanya dikecilkan di sini: s = letak dan jarak, q = tebal batu dan menara. Batu dikecilkan lebih sedikit supaya masih sepadan dengan pendekarnya.
  function susut(s, q, P) { const k = v => Math.round(v * s), titik = A => A.map(a => a.map(k)), w = P.lewat; return { ...P, skala: s, luas: P.luas.map(k), pajang: P.pajang.map(k), teh: P.teh.map(k), lahir: P.lahir.map(k), latih: P.latih.map(k), lewat: { ...w, y: w.y.map(k), dari: k(w.dari), sampai: k(w.sampai) }, jalur: P.jalur.map(titik), air: P.air.map(titik), semak: titik(P.semak), separuh: P.separuh.map(b => ({ ...b, x: k(b.x), y: k(b.y), ...(b.x2 !== undefined && { x2: k(b.x2), y2: k(b.y2) }), r: Math.round(b.r * q) })) }; }
  // Batu memanjang: deretan kapsul (garis dari x,y ke x2,y2 setebal r)
  function rangkai(j, r, ...P) { return P.slice(1).map(([x2, y2], i) => ({ j, x: P[i][0], y: P[i][1], x2, y2, r })); }
  const putar180 = b => b.x2 !== undefined ? { ...b, x: L - b.x, y: T - b.y, x2: L - b.x2, y2: T - b.y2 } : b.r ? { ...b, x: L - b.x, y: T - b.y } : { ...b, x: L - b.x - b.w, y: T - b.y - b.h };
  // Isinya diganti di tempat waktu pindah peta, jadi berkas lain boleh menyimpan rujukannya
  const BENDA = [], TEH = [{}, {}], ANGKOT = {}, LAHIR = [{ x: 190, y: 560 }, { x: L - 190, y: T - 560 }], TEPI = 26; let peta = 0;
  function pakai(i) { peta = PETA[i] ? i : 0; const P = PETA[peta]; BENDA.length = 0; [L, T] = P.luas || [3200, 1500]; K.kabel = P.kabel || 800; K.laju = P.laju || 2300; K.bantu = P.bantu || .14; K.naik = P.naik || 520; const [lx, ly] = P.lahir || [190, 560]; Object.assign(LAHIR[0], { x: lx, y: ly }); Object.assign(LAHIR[1], { x: L - lx, y: T - ly });
    // qx, qy, qr = lingkaran yang memuat bendanya, untuk melewati benda yang jelas terlalu jauh
    [...P.separuh, ...P.separuh.map(putar180)].forEach((b, k) => BENDA.push({ ...b, i: k, ...(b.x2 !== undefined ? { qx: (b.x + b.x2) / 2, qy: (b.y + b.y2) / 2, qr: Math.hypot(b.x2 - b.x, b.y2 - b.y) / 2 + b.r } : b.r ? { qx: b.x, qy: b.y, qr: b.r } : { qx: b.x + b.w / 2, qy: b.y + b.h / 2, qr: Math.hypot(b.w, b.h) / 2 }) })); TEH[0].x = P.teh[0]; TEH[0].y = P.teh[1]; TEH[1].x = L - P.teh[0]; TEH[1].y = T - P.teh[1]; ANGKOT.y = ANGKOT.dari = ANGKOT.sampai = null; Object.assign(ANGKOT, P.lewat); return P; } pakai(0);

  // ---------- yang lewat di jalan: angkot, kereta, atau kebo ----------
  // Tempatnya dihitung dari jam pertandingan saja, jadi sama di kedua HP tanpa perlu dikirim. Bisa dikaitkan kabel, bisa juga nabrak.
  function angkot(t, seed) { const A = ANGKOT, k = Math.floor((t - A.awal) / A.tiap); if (k < 0) return null; const s = t - A.awal - k * A.tiap, arah = acak(seed + k * 77)() < .5 ? 1 : -1, luar = A.w / 2 + 575, x = s * A.laju - luar; if (x > L + luar) return null; return { k, x: arah > 0 ? x - A.w / 2 : L - x - A.w / 2, y: (A.y ? A.y[arah > 0 ? 0 : 1] : arah > 0 ? 795 : 705) - A.h / 2, w: A.w, h: A.h, arah, tampil: x > (A.dari || 300 - luar) && !(A.sampai && x > A.sampai), pudar: A.sampai ? jepit(Math.min(x - A.dari, A.sampai - x) / 260, 0, 1) : 1 }; }
  // Lampu padam bergantian dengan angkot: 6 detik gelap, hanya pedang dan papan nama yang menyala
  function padam(t) { const s = (t - 38) % 52; return t >= 38 && s < 6 ? Math.min(1, s * 5, (6 - s) * 2.5) : 0; }

  // ---------- sinar ----------
  function kotakSinar(x, y, ux, uy, b, maks) { let a = 0, z = maks; for (const [o, u, lo, hi] of [[x, ux, b.x, b.x + b.w], [y, uy, b.y, b.y + b.h]]) { if (Math.abs(u) < 1e-9) { if (o < lo || o > hi) return -1; continue; } let p = (lo - o) / u, q = (hi - o) / u; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); z = Math.min(z, q); if (a > z) return -1; } return a; }
  function bulatSinar(x, y, ux, uy, b, maks) { const dx = b.x - x, dy = b.y - y, m = dx * ux + dy * uy; if (m < 0) return -1; const c = dx * dx + dy * dy - m * m; if (c > b.r * b.r) return -1; const d = m - Math.sqrt(b.r * b.r - c); return d >= 0 && d <= maks ? d : -1; }
  // Kapsul = dua lingkaran di ujung dan dua sisi lurusnya; yang paling dulu kena yang dipakai
  function kapsulSinar(x, y, ux, uy, b, maks) { let d = -1; const uji = n => { if (n >= 0 && n <= maks && (d < 0 || n < d)) d = n; }; uji(bulatSinar(x, y, ux, uy, b, maks)); uji(bulatSinar(x, y, ux, uy, { x: b.x2, y: b.y2, r: b.r }, maks)); const ex = b.x2 - b.x, ey = b.y2 - b.y, e = Math.hypot(ex, ey) || 1, det = ux * ey - uy * ex; if (Math.abs(det) > 1e-9) for (const s of [1, -1]) { const ax = b.x - ey / e * b.r * s - x, ay = b.y + ex / e * b.r * s - y, k = (ax * uy - ay * ux) / det; if (k >= 0 && k <= 1) uji((ax * ey - ay * ex) / det); } return d; }
  const jauhSinar = (x, y, ux, uy, b, d) => { const dx = b.qx - x, dy = b.qy - y, m = dx * ux + dy * uy; return m < -b.qr || m > d + b.qr || Math.abs(dx * uy - dy * ux) > b.qr; };
  // Benda pertama yang kena: { d, x, y, b: nomor benda, -1 = pagar, -2 = angkot }
  function sinar(x, y, ux, uy, maks, ang) {
    let d = maks, b = null; const uji = (n, k) => { if (n >= 0 && n < d) { d = n; b = k; } };
    for (const o of BENDA) if (!jauhSinar(x, y, ux, uy, o, d)) uji(o.x2 !== undefined ? kapsulSinar(x, y, ux, uy, o, d) : o.r ? bulatSinar(x, y, ux, uy, o, d) : kotakSinar(x, y, ux, uy, o, d), o.i); if (ang) uji(kotakSinar(x, y, ux, uy, ang, d), -2);
    if (ux < 0) uji((TEPI - x) / ux, -1); if (ux > 0) uji((L - TEPI - x) / ux, -1); if (uy < 0) uji((TEPI - y) / uy, -1); if (uy > 0) uji((T - TEPI - y) / uy, -1);
    return b === null ? null : { d, x: x + ux * d, y: y + uy * d, b };
  }
  // Tembakan jari meleset tipis dari tiang tetap nyangkut: dicoba dulu lurus, lalu melebar sedikit ke kiri dan kanan
  function bidik(x, y, a, ang, lebar = K.bantu) { const lurus = sinar(x, y, Math.cos(a), Math.sin(a), K.kabel, ang); if (lurus) return { ...lurus, a }; for (let k = 1; k <= 5; k++) for (const s of [1, -1]) { const q = a + s * lebar * k / 5, h = sinar(x, y, Math.cos(q), Math.sin(q), K.kabel, ang); if (h) return { ...h, a: q }; } return null; }
  const tembus = (x, y, x2, y2) => { const dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy) || 1, h = sinar(x, y, dx / d, dy / d, d, null); return !h; };

  // ---------- pemain ----------
  const baru = i => ({ i, x: LAHIR[i].x, y: LAHIR[i].y, vx: 0, vy: 0, hadap: i ? Math.PI : 0, hp: K.hp, kabel: [], nomor: 0, sambung: 0, sejak: 9, jeda: 0, gesek: 0, izin: 0, cdPutar: 0, cdTebas: 0, cdUlti: 0, putar: 0, tebas: 0, ulti: null, kebal: K.kebal, mati: 0, tanda: 0, umurTanda: 0, lurus: 0, luncur: 0, benjol: 0, kenaAngkot: -1 });
  const laju = h => Math.hypot(h.vx, h.vy), tahap = h => jepit(h.sambung - 1, 0, 2), menarik = k => k.kait && !k.kendur, terbang = h => !h.mati && (h.kabel.some(menarik) || laju(h) > K.terbang);
  // a = arah (radian). Kembalian: kabelnya, atau null kalau sedang mati atau ulti. Tidak ada cooldown: berapa pun cepatnya ditekan, semuanya keluar. Kabel yang tidak kena apa-apa tetap keluar lalu ditarik lagi.
  function tembak(h, a, t, ang) {
    if (h.mati || h.ulti) return null; const p = bidik(h.x, h.y, a, ang); if (h.sejak > K.jendela && !terbang(h)) h.sambung = 0; const hitung = h.jeda <= 0; if (hitung && p) h.jeda = K.jeda; h.hadap = p ? p.a : a; const n = ++h.nomor;
    const k = p ? { n, x: p.x, y: p.y, b: p.b, d: p.d, u: 0, kait: false, hitung, dx: p.b === -2 ? p.x - ang.x : 0 } : { n, x: h.x + Math.cos(a) * K.kabel * .8, y: h.y + Math.sin(a) * K.kabel * .8, b: null, d: K.kabel * .8, u: 0, kait: false, dx: 0 };
    h.kabel.push(k); return k;
  }
  function dorong(h, x, y) { const n = Math.hypot(x, y) || 1, vn = h.vx * x / n + h.vy * y / n; h.x += x; h.y += y; if (vn < 0) { h.vx -= vn * x / n; h.vy -= vn * y / n; return -vn; } return 0; }
  // Diulang selama masih terdorong, karena di celah dua batu yang sempit sekali dorong saja masih masuk ke batu sebelahnya. Kembalian: kerasnya benturan
  function tabrak(h, ang) { let keras = 0; for (let n = 0; n < 6; n++) { const { x, y } = h; keras = Math.max(keras, dorongSekali(h, ang)); if (Math.abs(h.x - x) + Math.abs(h.y - y) < .5) break; } return keras; }
  function dorongSekali(h, ang) {
    let keras = 0; for (const b of ang ? [...BENDA, ang] : BENDA) {
      if (b.qr !== undefined && Math.max(Math.abs(h.x - b.qx), Math.abs(h.y - b.qy)) > b.qr + R) continue;
      if (b.r) { let { x, y } = b; if (b.x2 !== undefined) { const ex = b.x2 - x, ey = b.y2 - y, k = jepit(((h.x - x) * ex + (h.y - y) * ey) / (ex * ex + ey * ey), 0, 1); x += ex * k; y += ey * k; } const dx = h.x - x, dy = h.y - y, d = Math.hypot(dx, dy) || .01, m = b.r + R; if (d < m) keras = Math.max(keras, dorong(h, dx / d * (m - d), dy / d * (m - d))); }
      else { const px = jepit(h.x, b.x, b.x + b.w), py = jepit(h.y, b.y, b.y + b.h), dx = h.x - px, dy = h.y - py, d = Math.hypot(dx, dy); if (d >= R) continue; if (d > .001) keras = Math.max(keras, dorong(h, dx / d * (R - d), dy / d * (R - d))); else { const q = [[h.x - b.x + R, -1, 0], [b.x + b.w - h.x + R, 1, 0], [h.y - b.y + R, 0, -1], [b.y + b.h - h.y + R, 0, 1]].sort((m, n) => m[0] - n[0])[0]; keras = Math.max(keras, dorong(h, q[1] * q[0], q[2] * q[0])); } }
    }
    const m = TEPI + R; if (h.x < m) keras = Math.max(keras, dorong(h, m - h.x, 0)); if (h.x > L - m) keras = Math.max(keras, dorong(h, L - m - h.x, 0)); if (h.y < m) keras = Math.max(keras, dorong(h, 0, m - h.y)); if (h.y > T - m) keras = Math.max(keras, dorong(h, 0, T - m - h.y)); return keras;
  }
  // Satu langkah waktu. g = { x, y } arah jalan (panjang 0..1). catat(jenis, isi) dipanggil untuk suara dan efek
  function maju(h, g, dt, t, ang, catat = () => {}) {
    for (const k of ['jeda', 'gesek', 'cdPutar', 'cdTebas', 'cdUlti', 'putar', 'tebas', 'kebal', 'lurus']) if (h[k] > 0) h[k] = Math.max(0, h[k] - dt); h.sejak += dt; if (h.umurTanda > 0 && (h.umurTanda -= dt) <= 0) h.tanda = 0;
    if (h.mati) { h.vx = h.vy = 0; h.kabel.length = 0; return; }
    if (h.ulti) { const u = h.ulti; u.u += dt; const q = Math.min(1, u.u / K.lamaUlti), k = q * q * (3 - 2 * q); h.x = u.x + (u.tx - u.x) * k; h.y = u.y + (u.ty - u.y) * k; if (q >= 1) { h.ulti = null; h.vx = u.sx * 380; h.vy = u.sy * 380; catat('ultiSampai', u); } tabrak(h, null); return; }
    let dorongan = 0;
    for (let i = h.kabel.length - 1; i >= 0; i--) {
      const k = h.kabel[i]; k.u += dt; if (k.b === -2) { if (ang) k.x = ang.x + k.dx; else { h.kabel.splice(i, 1); continue; } } if (k.kendur) continue;
      const dx = k.x - h.x, dy = k.y - h.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      if (!k.kait) {
        if (k.u * K.laju < d) continue; if (k.b === null) { if (k.u * K.laju > d * 2) h.kabel.splice(i, 1); continue; } k.kait = true; k.mulai = k.u; h.sejak = 0; if (k.hitung !== false) { h.sambung++; h.izin = 1; dorongan = K.hentak[tahap(h)]; } catat('kait', k);
        // kabel baru yang menang: kabel lama yang arahnya berlawanan langsung mengendur
        const lama = h.kabel.filter(q => { if (q === k || !menarik(q)) return false; const ox = q.x - h.x, oy = q.y - h.y; if (ux * ox + uy * oy < -.2 * Math.hypot(ox, oy)) q.kendur = true; q.tarik = false; return !q.kendur; }); k.tarik = true;
        if (lama.length) { const o = lama.at(-1), ox = o.x - h.x, oy = o.y - h.y, od = Math.hypot(ox, oy) || 1, sx = ux + ox / od, sy = uy + oy / od, s = Math.hypot(sx, sy), v = laju(h); o.tarik = true; if (k.hitung !== false && s > 1.25 && v > 300 && (sx * h.vx + sy * h.vy) / s / v > .94) { h.lurus = .9; catat('lurus', k); } }
      }
      // sampai, terlalu lama, atau sudah terlewati selagi menunggu giliran
      const umur = k.u - k.mulai; if (d < K.sampai + (k.b >= 0 && BENDA[k.b].r ? 10 : 0) || umur > K.umur || !k.tarik && umur > K.balik && h.vx * ux + h.vy * uy < -60) k.kendur = true;
    }
    // Yang menarik: paling banyak dua kabel (tarik). Kalau keduanya selesai, giliran kabel lama yang masih di depan
    let G = h.kabel.filter(k => k.tarik && menarik(k)); if (!G.length) { G = h.kabel.filter(menarik).slice(-2); for (const k of G) k.tarik = true; }
    let v = laju(h), ux = 0, uy = 0; h.macet = G.length && v < 130 ? (h.macet || 0) + dt : 0; if (h.macet > K.macet) G = [];
    if (G.length) {
      const dx = G.reduce((p, k) => p + k.x, 0) / G.length - h.x, dy = G.reduce((p, k) => p + k.y, 0) / G.length - h.y, d = Math.hypot(dx, dy) || 1, kunci = G.map(k => k.n & 255).join(); ux = dx / d; uy = dy / d;
      // Garisnya ganti (kabel baru atau ganti giliran): lajunya terbawa, cuma berkurang kalau berbalik arah. Beloknya sendiri di bawah, sedikit demi sedikit
      if (kunci !== h.garis) { h.garis = kunci; h.awal = d; h.luncur = 0; if (v < 120) { h.vx = ux * (v + dorongan); h.vy = uy * (v + dorongan); } else { const c = (h.vx * ux + h.vy * uy) / v, w = Math.min(K.maks * 1.12, v * (1 - (1 - K.belok) * (1 - c) / 2) + dorongan) / v; h.vx *= w; h.vy *= w; } }
      // Lewat di antara dua kabel: kabelnya lepas, badannya meluncur terus sejauh jarak datangnya (sudut kedua kabel kembali seperti semula)
      else if (G.length > 1 && d < 34 || h.vx * ux + h.vy * uy < -60 && G.every(k => k.u - k.mulai > .4)) { h.luncur = G.length > 1 ? Math.min(K.luncur, h.awal || 300) : 0; for (const k of G) k.kendur = true; G = []; }
    } else h.garis = '';
    // Mendarat: semua kabel yang sudah menancap hilang
    if (!G.length && v <= K.terbang && h.kabel.some(k => k.kait) && (h.macet > K.macet || !h.kabel.some(menarik))) { for (let i = h.kabel.length - 1; i >= 0; i--) if (h.kabel[i].kait) h.kabel.splice(i, 1); catat('darat'); }
    if (G.length) {
      // Arah terbang diputar ke garis tarikan, bukan dipatahkan: melengkung sebentar lalu lurus. Makin dekat makin tegas, jadi tidak pernah mengitari kaitnya
      const jauh = Math.hypot(G.reduce((p, k) => p + k.x, 0) / G.length - h.x, G.reduce((p, k) => p + k.y, 0) / G.length - h.y) || 1, tarik = K.tarik[tahap(h)]; v = laju(h); if (v > 1) { const s = Math.atan2(h.vx * uy - h.vy * ux, h.vx * ux + h.vy * uy) * (1 - Math.exp(-Math.max(K.lentur, 2.4 * v / jauh) * dt)), c = Math.cos(s), n = Math.sin(s), x = h.vx; h.vx = x * c - h.vy * n; h.vy = x * n + h.vy * c; }
      const maju = v > 1 ? Math.max(.15, (h.vx * ux + h.vy * uy) / v) : 1, q = laju(h); if (q > 1) { const w = (q + tarik * maju * dt) / q; h.vx *= w; h.vy *= w; } else { h.vx = ux * tarik * dt; h.vy = uy * tarik * dt; }
      // Makin lama ditarik makin laju, dan makin rapat sudut dua kabel makin laju
      const lama = Math.min(...G.map(k => k.u - k.mulai)), rapat = G.length > 1 ? .9 + .1 * Math.hypot(...['x', 'y'].map(s => G.reduce((p, k) => p + (k[s] - h[s]) / (Math.hypot(k.x - h.x, k.y - h.y) || 1), 0))) : 1;
      const batas = Math.min(K.maks, K.cepat[tahap(h)] + K.sambung * Math.max(0, h.sambung - 3) + jepit((lama - .52) * K.naik, 0, K.naikMaks)) * (h.lurus > 0 ? 1.1 : rapat); v = laju(h); if (v > batas) { const m = Math.max(batas, v - (tarik + 3200) * dt) / v; h.vx *= m; h.vy *= m; }
      if (v > 200) h.hadap = Math.atan2(h.vy, h.vx);
    } else {
      const gx = g.x * K.jalan, gy = g.y * K.jalan, jalan = Math.hypot(g.x, g.y) > .1; if (h.luncur > 0 && v > K.terbang) { h.luncur -= v * dt; const m = Math.exp(-.3 * dt); h.vx *= m; h.vy *= m; if (v > 200) h.hadap = Math.atan2(h.vy, h.vx); } else if (v > K.jalan * 1.15) { const m = Math.exp(-2.8 * dt); h.vx = h.vx * m + gx * (1 - m) * .8; h.vy = h.vy * m + gy * (1 - m) * .8; } else { const m = Math.exp(-14 * dt); h.vx = gx + (h.vx - gx) * m; h.vy = gy + (h.vy - gy) * m; }
      if (jalan && v < K.terbang) h.hadap = Math.atan2(g.y, g.x);
    }
    h.x += h.vx * dt; h.y += h.vy * dt; const cepat = laju(h), vx = h.vx, vy = h.vy, udara = cepat > K.terbang || h.kabel.some(k => k.kait), keras = tabrak(h, ang);
    // Nabrak tembok: kabel yang menancap lepas semua, badannya langsung turun. Yang cuma menyerempet tetap terbang, kabel yang masih di jalan tetap jalan.
    // Kabel yang baru saja menancap ke arah menjauhi temboknya (selip) tidak ikut lepas: itu sambungan yang tepat waktu, bukan yang menabrakkan.
    if (udara && keras > K.jatuh && keras > cepat * .4) { const nx = h.vx - vx, ny = h.vy - vy, selip = k => k.kait && !k.kendur && k.u - k.mulai < .16 && (k.x - h.x) * nx + (k.y - h.y) * ny > 0, m = Math.min(1, 90 / (laju(h) || 1)); h.vx *= m; h.vy *= m; h.luncur = h.macet = h.lurus = 0; h.garis = ''; const ada = h.kabel.some(k => k.kait) && !h.kabel.some(selip); for (let i = h.kabel.length - 1; i >= 0; i--) if (h.kabel[i].kait && !selip(h.kabel[i])) h.kabel.splice(i, 1); catat('bentur', keras); if (ada) catat('darat'); }
    else if (keras > 420) { h.luncur = 0; catat('bentur', keras); }
    if (ang && ang.k !== h.kenaAngkot && !h.kebal && !h.kabel.some(k => k.b === -2 && !k.kendur) && Math.sign(h.x - ang.x - ang.w / 2) === ang.arah && Math.abs(h.y - ang.y - ang.h / 2) < ang.h / 2 + R * .8 && Math.abs(h.x - ang.x - ang.w / 2) < ang.w / 2 + R + 14) { h.kenaAngkot = ang.k; h.kabel.length = 0; h.vx = ang.arah * 900; h.vy = (h.y < ang.y + ang.h / 2 ? -1 : 1) * 640; catat('angkot', ang); }
  }
  // ---------- serangan. Yang menyerang yang menghitung, supaya di layarnya terasa langsung kena ----------
  const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), bisaKena = b => !b.mati && !(b.kebal > 0);
  const lebihCepat = h => 1 + jepit(.1 + (laju(h) - K.terbang) / (K.maks - K.terbang) * .1, .1, .2);
  // Terbang menabrak musuh: pedangnya memutar sendiri. Sekali tiap kabel, jadi menyambung kabel = menggesek lagi
  function gesekan(h, b) { if (!terbang(h) || !h.izin || h.gesek > 0 || !bisaKena(b) || jarak(h, b) > K.jangkauGesek) return 0; h.izin = 0; h.gesek = K.jedaGesek; h.putar = .42; return Math.round(K.gesek * lebihCepat(h)); }
  function putaran(h) { if (h.mati || h.cdPutar > 0 || h.ulti) return false; h.cdPutar = K.cdPutar; h.putar = .42; return true; }
  const kenaPutar = (h, b) => bisaKena(b) && jarak(h, b) < K.jangkauPutar + R ? Math.round(K.putar * (terbang(h) ? lebihCepat(h) : 1)) : 0;
  function tebasan(h, b) { if (h.mati || h.cdTebas > 0 || h.ulti) return -1; h.cdTebas = K.cdTebas; h.tebas = .26; if (b && bisaKena(b) && jarak(h, b) < K.jangkauTebas + R) { h.hadap = Math.atan2(b.y - h.y, b.x - h.x); return K.tebas; } return 0; }
  function ultimate(h, b) { if (h.mati || h.cdUlti > 0 || h.ulti || !b || !bisaKena(b) || jarak(h, b) > K.jangkauUlti) return false; const d = jarak(h, b) || 1, sx = (b.x - h.x) / d, sy = (b.y - h.y) / d; h.cdUlti = K.cdUlti; h.kabel.length = 0; h.hadap = Math.atan2(sy, sx); h.putar = .3; h.kebal = Math.max(h.kebal, K.lamaUlti); h.ulti = { u: 0, x: h.x, y: h.y, tx: b.x + sx * 70, ty: b.y + sy * 70, sx, sy, n: ++h.nomor }; return true; }
  const lukaUlti = b => Math.round(K.ulti * (1 + K.naikTanda * b.tanda));
  function tandai(b) { b.tanda = Math.min(K.tanda, b.tanda + 1); b.umurTanda = K.umurTanda; }
  function lahirkan(h) { const s = LAHIR[h.i]; Object.assign(h, { x: s.x, y: s.y, vx: 0, vy: 0, hp: K.hp, kabel: [], sambung: 0, mati: 0, ulti: null, kebal: K.kebal, tanda: 0, umurTanda: 0, putar: 0, tebas: 0, izin: 0, hadap: h.i ? Math.PI : 0 }); }
  return { get L() { return L; }, get T() { return T; }, R, TAU, K, PETA, pakai, get peta() { return peta; }, BENDA, LAHIR, TEH, TEPI, ANGKOT, acak, jepit, angkot, padam, sinar, bidik, tembus, baru, laju, menarik, terbang, tembak, maju, tabrak, jarak, bisaKena, gesekan, putaran, kenaPutar, tebasan, ultimate, lukaUlti, tandai, lahirkan };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
