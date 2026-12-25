// Bentuk lintasan, tinggi tanah, dan letak rintangan. Murni hitungan (jalan juga di Node), jadi fisika, bot, dan gambar memakai angka yang sama.
// Semua letak memakai (s, x): s = meter sepanjang lintasan, x = meter dari garis tengah, kanan positif. k = lengkungan, positif = belok kanan.
const Lintasan = (() => {
  const PETAK = 256, LANGKAH = 4; // satu petak dunia 256 m, contoh lintasan tiap 4 m
  const acak = b => { let a = b >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, campur = (a, b, t) => a + (b - a) * t;
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function derau(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1); return (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b) * 2 - 1; }
  const gunung = (x, y, n = 4) => { let a = .5, t = 0; for (let i = 0; i < n; i++) { t += a * derau(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return t; };
  const punggung = (x, y, n = 4) => { let a = .5, t = 0; for (let i = 0; i < n; i++) { t += a * (1 - 2 * Math.abs(derau(x, y))); x = x * 2.07 + 5.3; y = y * 2.07 + 3.1; a *= .5; } return t; };

  const tengah = (s, a, b) => halus(a, a + 160, s) * (1 - halus(b - 160, b, s));
  // titik: [x, z, tinggi] kendali kurva tertutup. Panjangnya disetel ke `petak` x 256 m
  const TEMA = [
    { id: 'senja', nama: 'Gurun Rongsokan', ket: 'Bangkai kapal, magrib terus', petak: 28, putaran: 3, benih: 11, tepi: 11,
      titik: [[0, 0, 0], [0, 4, 0], [.3, 8, 1], [2.2, 11, 4], [5.6, 11.6, 3], [8, 13.8, -1], [11.4, 15.2, 0], [14.9, 13.2, 5], [14.8, 9.6, 7], [11.6, 7.4, 2], [11.2, 4.4, -3], [13.8, 2.2, -1], [14.2, -1.6, 4], [11.2, -4.2, 6], [7.6, -3.4, 1], [5.2, -6.2, -2], [2.4, -7.6, 1], [-.4, -5.6, 1]],
      bagian: [[0, 'Garis Start'], [640, 'Kuburan Kapal'], [1760, 'Tol Rongsok'], [2520, 'Gurun Angin'], [3650, 'Pasar Besi'], [4560, 'Perut Paus'], [5320, 'Tanjakan Janda'], [6420, 'Lurus Pulang']], lebar: (s, n) => 36 + 7 * n },
    { id: 'ngarai', nama: 'Ngarai Kapur', ket: 'Siang bolong, dindingnya deket', petak: 27, putaran: 3, benih: 23, tepi: 5, naik: 6,
      titik: [[-11.0, 0.0, 0], [-11.9, 4.3, 1], [-10.1, 8.8, 4], [-4.8, 10.2, 8], [-0.0, 8.2, 9], [3.3, 7.0, 5], [8.0, 6.9, 0], [13.0, 4.7, -3], [13.3, 0.0, -1], [9.1, -3.3, 5], [6.0, -5.2, 11], [4.1, -8.7, 12], [0.0, -12.0, 6], [-5.5, -11.6, 1], [-8.5, -7.4, -2], [-9.3, -3.4, -1]],
      bagian: [[0, 'Garis Start'], [600, 'Gang Senggol'], [1500, 'Gapura Batu'], [2450, 'Kali Asat'], [3400, 'Gua Kelelawar'], [4150, 'Kontrakan Tebing'], [5200, 'Lompatan Tobat'], [6100, 'Turunan Pulang']], lebar: (s, n) => 33 + 6 * n - 8 * tengah(s, 700, 1450) },
    { id: 'rimba', nama: 'Rimba Basah', ket: 'Banjir, akar, candi, nyamuk', petak: 27, putaran: 3, benih: 37, tepi: 9, naik: 5,
      titik: [[-10.5, 0.0, 0], [-11.5, 4.4, 0], [-9.8, 9.9, -1], [-3.4, 12.1, 1], [2.6, 9.2, 4], [5.9, 5.9, 6], [9.7, 3.7, 3], [14.2, 0.0, 0], [14.4, -5.6, -2], [8.7, -8.8, -1], [2.2, -7.8, 2], [-2.1, -7.4, 3], [-7.8, -7.8, 1], [-12.4, -4.8, 0]],
      bagian: [[0, 'Garis Start'], [560, 'Lorong Akar'], [1480, 'Rawa Becek'], [2380, 'Candi Hilang'], [3400, 'Pohon Simbah'], [4300, 'Kampung Panggung'], [5250, 'Curug Tujuh'], [6150, 'Pulang Kampung']], lebar: (s, n) => 35 + 7 * n },
  ];

  function susun(T) {
    const P = T.titik, n = P.length, L = T.petak * PETAK, N = L / LANGKAH, B = 400, X = [], Z = [], Y = [], D = [0];
    for (let i = 0; i <= n * B; i++) { const u = i / B, j = Math.floor(u) % n, t = u - Math.floor(u), w = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; let x = 0, z = 0, y = 0; for (let q = 0; q < 4; q++) { const p = P[(j + q + n - 1) % n]; x += w[q] * p[0]; z += w[q] * p[1]; y += w[q] * p[2]; } X.push(x); Z.push(z); Y.push(y); if (i) D.push(D[i - 1] + Math.hypot(x - X[i - 1], z - Z[i - 1])); }
    const sk = L / D.at(-1), R = { tema: T, L, N, px: new Float64Array(N + 1), pz: new Float64Array(N + 1), py: new Float64Array(N + 1), hd: new Float64Array(N + 1), k: new Float64Array(N + 1), w: new Float64Array(N + 1), mir: new Float64Array(N + 1), jx: new Float64Array(N + 1) };
    for (let i = 0, j = 0; i <= N; i++) { const d = (i % N) * LANGKAH / sk; if (i === N) j = 0; while (D[j + 1] < d) j++; const t = (d - D[j]) / (D[j + 1] - D[j]); R.px[i] = campur(X[j], X[j + 1], t) * sk; R.pz[i] = campur(Z[j], Z[j + 1], t) * sk; R.py[i] = campur(Y[j], Y[j + 1], t) * (T.naik || 5); }
    for (let i = 0; i < N; i++) { const a = (i + 1) % N, b = (i + N - 1) % N; R.hd[i] = Math.atan2(R.px[a] - R.px[b], R.pz[a] - R.pz[b]); } R.hd[N] = R.hd[0];
    const beda = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)); for (let i = 0; i < N; i++) R.k[i] = -beda(R.hd[(i + 1) % N], R.hd[(i + N - 1) % N]) / (2 * LANGKAH);
    const lunak = (A, r) => { const C = Float64Array.from(A); let t = 0; for (let i = -r; i <= r; i++) t += C[(i + N) % N]; for (let i = 0; i < N; i++) { A[i] = t / (2 * r + 1); t += C[(i + r + 1) % N] - C[(i - r + N) % N]; } A[N] = A[0]; };
    lunak(R.k, 6); for (let i = 0; i <= N; i++) { const a = i % N / N * Math.PI * 2; R.w[i] = T.lebar(i * LANGKAH, derau(Math.cos(a) * 5 + T.benih, Math.sin(a) * 5)); R.mir[i] = jepit(R.k[i] * 75, -.24, .24); R.jx[i] = jepit(R.k[i] * 9000, -.62, .62) * R.w[i] + derau(Math.cos(a) * 9 + 40, Math.sin(a) * 9 + T.benih) * 13; } lunak(R.mir, 14); lunak(R.jx, 22); lunak(R.jx, 22);
    R.rintang = (RINTANG[T.id] || (() => []))(R, acak(T.benih * 977)).sort((a, b) => a.s - b.s); R.petakR = Array.from({ length: T.petak }, () => []); R.rintang.forEach((r, i) => { r.i = i; for (let p = Math.floor((r.s - r.rs - 2) / PETAK); p <= Math.floor((r.s + r.rs + 2) / PETAK); p++) R.petakR[(p + T.petak) % T.petak].push(r); });
    R.cepat = jalurCepat(R); return R;
  }
  const bungkus = (s, L) => (s %= L) < 0 ? s + L : s;
  function di(A, s) { const u = bungkus(s, A.length * LANGKAH - LANGKAH) / LANGKAH, i = Math.floor(u); return A[i] + (A[i + 1] - A[i]) * (u - i); }
  function arah(R, s) { const u = bungkus(s, R.L) / LANGKAH, i = Math.floor(u), a = R.hd[i], b = R.hd[i + 1]; return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (u - i); }
  // Letak dunia dari (s, x) tanpa tinggi
  function dunia(R, s, x, o = {}) { const h = arah(R, s); o.h = h; o.x = di(R.px, s) - Math.cos(h) * x; o.z = di(R.pz, s) + Math.sin(h) * x; return o; }

  // ---------- tinggi tanah ----------
  const O = {}; function tanah(R, s, x) { const d = dunia(R, s, x, O), w = di(R.w, s), m = di(R.mir, s), ax = Math.abs(x); return di(R.py, s) - m * (ax < 70 ? x : Math.sign(x) * (70 + 25 * (1 - Math.exp(-(ax - 70) / 25)))) + PROFIL[R.tema.id](R, s, x, ax - w, d.x, d.z); }
  const PROFIL = {
    // Gurun: datar bergelombang, pinggirnya naik jadi bukit pasir lalu tebing merah
    senja(R, s, x, d, X, Z) { let h = derau(X / 60, Z / 60) * .9 + derau(X / 17, Z / 17) * .22 * halus(-10, 4, d); if (d > -6) { const g = halus(-6, 78, d), besar = 13 + 13 * derau(X / 260 + 3, Z / 260), batu = halus(12, 70, d) * halus(-.12, .3, derau(X / 330 - 7, Z / 330 + 5)); h += g * besar + batu * (26 + 20 * punggung(X / 70, Z / 70, 3)) + halus(0, 40, d) * 2.4 * gunung(X / 22, Z / 22, 3); } return h; },
    // Ngarai: dasar pasir, dinding tegak berundak. Di Kali Asat dindingnya mundur, di Lompatan Tobat dasarnya melonjak lalu jatuh
    ngarai(R, s, x, d, X, Z) { s = bungkus(s, R.L); const lp = tengah(s, 2450, 3380); let h = derau(X / 55, Z / 55) * .8 + derau(X / 15, Z / 15) * .18 * halus(-9, 3, d); h += 9 * halus(5430, 5560, s) * (1 - halus(5562, 5640, s)) + 7 * halus(5760, 5880, s) * (1 - halus(5882, 5950, s));
      if (d > -4) { const j = d - lp * (26 + 14 * derau(s / 130, x > 0 ? 3 : 8)) - 3 * derau(X / 19, Z / 19) - 5 * derau(X / 48 + 5, Z / 48), t = 58 + 26 * derau(s / 210, x > 0 ? 11 : 29), u = halus(1, 13, j) * .4 + halus(18, 27, j) * .27 + halus(36, 50, j) * .33; h += u * t + halus(-4, 24, d) * 3.2 * lp + halus(50, 90, j) * 9 * gunung(X / 40, Z / 40, 3) + halus(2, 12, j) * (1.8 * derau(X / 7, Z / 7)); } return h; },
    // Rimba: dasar kali yang landai, tepinya naik pelan ke lantai hutan
    rimba(R, s, x, d, X, Z) { s = bungkus(s, R.L); const cr = tengah(s, 5180, 6120); let h = derau(X / 48, Z / 48) * .8 + derau(X / 13, Z / 13) * .22 * halus(-12, 4, d) - 1.1 * halus(10, -22, d); if (d > -8) h += halus(-8, 26, d) * (4 + 2.5 * derau(X / 60, Z / 60)) + halus(16, 100, d) * (24 + 26 * gunung(X / 130, Z / 130, 3)) + halus(-3, 12, d) * 1.1 * gunung(X / 12, Z / 12, 3) + cr * halus(7, 19, d) * (34 + 14 * derau(s / 90, x > 0 ? 2 : 9)); return h; },
  };

  // ---------- rintangan: { s, x, rs, rx, h, j: jenis, p: putar, u: ukuran } ----------
  const bagianDi = (T, s) => { let i = 0; while (i + 1 < T.bagian.length && T.bagian[i + 1][0] <= s) i++; return i; };
  function sebar(R, r, H, s0, s1, jarak, buat) { for (let s = s0 + jarak * r(); s < s1; s += jarak * (.65 + .7 * r())) { const w = di(R.w, s), jx = di(R.jx, s), b = buat(r); for (let c = 0; c < 9; c++) { const x = (r() * 2 - 1) * (w - 2), sela = Math.abs(x - jx) - b.rx; if (sela < 11 || H.some(o => Math.abs(o.s - s) < 70 && Math.abs(o.x - x) < 15 + b.rx + o.rx)) continue; H.push({ s, x, ...b }); break; } } }
  const RINTANG = {
    senja(R, r) {
      const H = [], puing = r => { const u = .8 + r() * .7; return { j: 'puing', rs: 5 * u, rx: 3.6 * u, h: 6 * u, p: r() * 6.28, u }; }, batu = r => { const u = .8 + r() * .8; return { j: 'batu', rs: 4.6 * u, rx: 4.2 * u, h: 7 * u, p: r() * 6.28, u }; }, peti = r => ({ j: 'peti', rs: 6.3, rx: 2.9, h: 5.4 * (1 + (r() < .4)), p: 0, u: 1 }), pilar = r => { const u = .9 + r() * .7; return { j: 'pilar', rs: 4.4 * u, rx: 4.4 * u, h: 46, p: r() * 6.28, u }; }, tiang = r => ({ j: 'tiang', rs: 1.6, rx: 1.6, h: 40, p: r() * 6.28, u: 1 });
      sebar(R, r, H, 420, 700, 95, batu); sebar(R, r, H, 720, 1720, 74, r => r() < .7 ? puing(r) : tiang(r)); sebar(R, r, H, 1800, 2480, 130, peti); sebar(R, r, H, 2560, 3600, 68, r => r() < .45 ? pilar(r) : batu(r)); sebar(R, r, H, 3680, 4500, 52, r => r() < .75 ? peti(r) : tiang(r)); sebar(R, r, H, 4600, 5280, 120, puing); sebar(R, r, H, 5360, 6380, 66, r => r() < .3 ? pilar(r) : r() < .6 ? batu(r) : puing(r)); sebar(R, r, H, 6460, 6960, 100, batu);
      return H;
    },
    ngarai(R, r) {
      const H = [], batu = r => { const u = .8 + r() * .8; return { j: 'batu', rs: 4.6 * u, rx: 4.2 * u, h: 7 * u, p: r() * 6.28, u }; }, pilar = r => { const u = .8 + r() * .8; return { j: 'pilar', rs: 4.4 * u, rx: 4.4 * u, h: 60, p: r() * 6.28, u }; }, bor = r => ({ j: 'bor', rs: 3.4, rx: 3.4, h: 26, p: r() * 6.28, u: 1 }), stal = r => { const u = .8 + r() * .6; return { j: 'stal', rs: 3.4 * u, rx: 3.4 * u, h: 13 * u, p: r() * 6.28, u }; }, gerobak = r => ({ j: 'gerobak', rs: 4.2, rx: 2.8, h: 5.5, p: r() < .5 ? 0 : 1.2, u: 1 });
      sebar(R, r, H, 420, 660, 100, batu); sebar(R, r, H, 760, 1450, 125, r => r() < .5 ? batu(r) : pilar(r)); sebar(R, r, H, 1560, 2380, 88, r => r() < .6 ? pilar(r) : batu(r)); sebar(R, r, H, 2500, 3340, 62, r => r() < .65 ? batu(r) : pilar(r)); sebar(R, r, H, 3470, 4080, 78, stal); sebar(R, r, H, 4220, 5140, 80, r => r() < .55 ? gerobak(r) : bor(r)); sebar(R, r, H, 5200, 5390, 90, batu); sebar(R, r, H, 5990, 6120, 90, batu); sebar(R, r, H, 6180, 6700, 92, r => r() < .5 ? pilar(r) : batu(r));
      return H;
    },
    rimba(R, r) {
      const H = [], batu = r => { const u = .7 + r() * .7; return { j: 'batu', rs: 4.6 * u, rx: 4.2 * u, h: 7 * u, p: r() * 6.28, u }; }, pohon = r => { const u = .8 + r() * .6; return { j: 'pohon', rs: 3 * u, rx: 3 * u, h: 60, p: r() * 6.28, u }; }, akar = r => { const u = .9 + r() * .6; return { j: 'akar', rs: 4.6 * u, rx: 4.6 * u, h: 8 * u, p: r() * 6.28, u }; }, arca = r => { const u = .9 + r() * .4; return { j: 'arca', rs: 3.4 * u, rx: 3.4 * u, h: 15 * u, p: r() * .8 - .4, u }; }, perahu = r => ({ j: 'perahu', rs: 6.4, rx: 2.4, h: 3.4, p: r() * .5 - .25, u: 1 });
      sebar(R, r, H, 420, 600, 90, batu); sebar(R, r, H, 640, 1420, 72, r => r() < .45 ? pohon(r) : akar(r)); sebar(R, r, H, 1540, 2320, 70, r => r() < .4 ? batu(r) : r() < .6 ? akar(r) : pohon(r)); sebar(R, r, H, 2450, 3340, 82, r => r() < .7 ? arca(r) : batu(r)); sebar(R, r, H, 3460, 4240, 72, r => r() < .7 ? pohon(r) : akar(r)); sebar(R, r, H, 4360, 5180, 78, r => r() < .65 ? perahu(r) : batu(r)); sebar(R, r, H, 5300, 6080, 68, r => r() < .7 ? batu(r) : pohon(r)); sebar(R, r, H, 6200, 6700, 92, r => r() < .5 ? pohon(r) : batu(r));
      return H;
    },
  };
  // Jalur cepat: ruas garis menyala di tanah yang mengisi boost. [mulai, panjang]
  function jalurCepat(R) { const r = acak(R.tema.benih * 31), H = []; for (let s = 260; s < R.L - 500; s += 480 + r() * 300) H.push([Math.round(s), Math.round(170 + r() * 110)]); return H; }
  const diJalur = (R, s) => { s = bungkus(s, R.L); for (const [a, p] of R.cepat) if (s >= a && s < a + p) return true; return false; };

  const jadi = []; const ambil = i => jadi[i] || (jadi[i] = susun(TEMA[i]));
  return { PETAK, LANGKAH, TEMA, ambil, di, arah, dunia, tanah, bungkus, bagianDi, diJalur, acak, derau, gunung, punggung, jepit, halus, campur, hash };
})();
if (typeof module !== 'undefined') module.exports = Lintasan;
