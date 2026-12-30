// Alat bersama untuk hero yang gerak dan gambarnya disusun dari bagian siap pakai (Sekak, Retas, Kebul): urutan pose, garis, tulisan piksel, bidak catur, dan gumpalan asap.
// Bagian posenya murni hitungan (dipakai juga di Node), sisanya memakai Efek dan Benda3 di browser.
const AlatHero = (() => {
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, naik = (t, a, b) => jepit((t - a) / (b - a), 0, 1), halus = u => u * u * (3 - 2 * u), acak = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  // Pose serangan dari daftar pukulan [waktu kena, ancang-ancang, kena, lanjutan]: tiap pukulan mundur dulu, meledak tepat di waktunya, lalu badannya terbawa sedikit
  function urut(n, daftar, akhir = {}, awal = []) {
    const k = [...awal]; let lalu = awal.length ? awal[awal.length - 1][0] : 0; daftar.forEach(([t, siap, kena, lanjut = {}], i) => {
      const nanti = daftar[i + 1], jeda = t - lalu; k.push([lalu + jeda * (jeda > 9 ? .55 : .46), siap, i ? 's' : 'o']); if (jeda > 9) k.push([t - 2.4, { ...siap, px: (siap.px || 0) - 3 }, 'l']); k.push([t + .4, kena, 'I']);
      if (!nanti || nanti[0] - t > 6) { const x = { ...kena, px: (kena.px || 0) + 3, la: (kena.la || 0) + 2, ...lanjut }; k.push([t + 3.6, x, 'O']); if (!nanti) k.push([t + 3.6 + (n - t) * .28, x, 'l']); } lalu = k[k.length - 1][0]; if (nanti && nanti[0] - t > 14) { k.push([t + (nanti[0] - t) * .4, k[k.length - 1][1], 'l']); lalu = k[k.length - 1][0]; } });
    k.push([n, akhir, 's']); return k;
  }
  // Ulti dua babak yang waktunya sama (lihat ultiB di jurus.js): pukulan babak satu, dorong-dorongan, pukulan babak dua, lalu penutupnya
  const babak = (satu, dorong, dua, angkat, tutup, diam) => [[0, satu[0][2], 'l'], [18, diam, 's'], ...satu.flatMap(([t, a, b]) => [[t - 7, a, 's'], [t + .4, b, 'I'], [t + 4, { ...b, px: (b.px || 0) + 3 }, 'O']]), [94, dorong, 's'], ...[112, 130, 148, 166, 184, 202, 218].map((t, i) => [t, { ...dorong, px: (dorong.px || 0) + (i % 2 ? 4 : -2), la: (dorong.la || 0) + (i % 2 ? 2 : 0) }, 's']), [228, diam, 's'], ...dua.flatMap(([t, a, b]) => [[t - 5, a, 's'], [t + .4, b, 'I'], [t + 3.6, { ...b, px: (b.px || 0) + 3 }, 'O']]), [298, angkat, 's'], [312, { ...angkat, px: (angkat.px || 0) - 4 }, 'l'], [316.4, tutup, 'I'], [340, tutup, 'l'], [360, diam, 's'], [372, diam, 'l']];
  // T, n = [waktu sekarang, waktu kena, lama] peluru yang muncul di tempat lawan
  const lempar = k => { const T = Tarung.PL[k.k]; return [k.d > 0 ? T.tunda - k.d : T.tunda + T.n - k.n, T.tunda, T.n]; };
  const pita = (p, P, l, c, k = 1) => { p.mulai(2, k, 0, 0); const n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = l / 2; p.baris(P[i][0] - dy / d * t, P[i][1] + dx / d * t, P[i][0] + dy / d * t, P[i][1] - dx / d * t, i / (n - 1), c, 0); } };
  // Persegi pekat bersudut tumpul dari kapsul mendatar
  const petak = (z, x, y, l, t, c, r = 3, a = 1) => { const n = Math.max(2, Math.ceil(t / (r * 1.5))), q = (t - 2 * r) / (n - 1); for (let i = 0; i < n; i++) z.kapsul(x - l / 2 + r, y - t / 2 + r + i * q, x + l / 2 - r, y - t / 2 + r + i * q, r, r, c, a); };
  // Huruf piksel 3x5. s = besar satu pikselnya
  const F = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [7, 5, 7, 4, 4], R: [7, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], Y: [5, 5, 2, 2, 2], '%': [5, 1, 2, 4, 5], ':': [0, 2, 0, 2, 0], '(': [1, 2, 2, 2, 1], '!': [2, 2, 2, 0, 2], '<': [1, 2, 4, 2, 1], '>': [4, 2, 1, 2, 4], '/': [1, 1, 2, 4, 4], '?': [7, 1, 2, 0, 2], ' ': [0, 0, 0, 0, 0] };
  const tulis = (z, teks, x, y, s, c, a = 1) => { const X = x - (teks.length * 4 - 1) * s / 2; for (let i = 0; i < teks.length; i++) { const g = F[teks[i]] || F['?']; for (let b = 0; b < 5; b++) for (let k = 0; k < 3; k++) { if (!(g[b] >> (2 - k) & 1)) continue; let e = k; while (e < 2 && g[b] >> (1 - e) & 1) e++; z.kapsul(X + (i * 4 + k + .5) * s, y + (2 - b) * s, X + (i * 4 + e + .5) * s, y + (2 - b) * s, s * .54, s * .54, c, a); k = e; } } };
  // Bidak catur 3D, tegak di (x, y, z). s = 1 setinggi kira-kira 100
  const PUTIH = [.74, .67, .52], HITAM = [.050, .043, .048], EMAS = [.80, .52, .15];
  function bidak(jenis, x, y, z, s, c = PUTIH, r = [0, 0, 0], a = 1) {
    if (s <= .02 || a <= .02) return; const B = Benda3.tambah, o = { bahan: 1, a }, e = { bahan: 1, a }, t = { pion: 34, benteng: 50, kuda: 34, gajah: 58, ratu: 72, raja: 76 }[jenis];
    Benda3.dalam(x, y, z, r, s, () => {
      B('tabung', 0, 5, 0, [27, 10, 27], [0, 0, 0], c, o); B('tabung', 0, 12, 0, [22, 7, 22], [0, 0, 0], EMAS, e); if (jenis !== 'kuda') { B('kerucut', 0, 14 + t * .62, 0, [21, t * 1.24, 21], [0, 0, 0], c, o); B('tabung', 0, 14 + t * .5, 0, [10, t, 10], [0, 0, 0], c, o); B('tabung', 0, 14 + t, 0, [17, 6, 17], [0, 0, 0], EMAS, e); } const y0 = 16 + t;
      if (jenis === 'pion') B('bola', 0, y0 + 14, 0, 17, [0, 0, 0], c, o);
      else if (jenis === 'benteng') { B('tabung', 0, y0 + 12, 0, [21, 22, 21], [0, 0, 0], c, o); for (let i = 0; i < 5; i++) { const q = i * 1.2566; B('kotak', Math.cos(q) * 16, y0 + 28, Math.sin(q) * 16, [11, 12, 11], [0, -q, 0], c, o); } }
      else if (jenis === 'gajah') { B('bola', 0, y0 + 16, 0, [15, 22, 15], [0, 0, 0], c, o); B('bola', 0, y0 + 40, 0, 5.5, [0, 0, 0], EMAS, e); B('kotak', 7, y0 + 22, 9, [4, 20, 16], [0, 0, -.6], [.02, .02, .02], { bahan: 8, a }); }
      else if (jenis === 'ratu') { B('kerucut', 0, y0 + 10, 0, [19, 26, 19], [Math.PI, 0, 0], c, o); for (let i = 0; i < 7; i++) { const q = i * .8976; B('bola', Math.cos(q) * 17, y0 + 25, Math.sin(q) * 17, 4.6, [0, 0, 0], EMAS, e); } B('bola', 0, y0 + 27, 0, 8, [0, 0, 0], c, o); }
      else if (jenis === 'raja') { B('kerucut', 0, y0 + 10, 0, [18, 26, 18], [Math.PI, 0, 0], c, o); B('bola', 0, y0 + 23, 0, [14, 8, 14], [0, 0, 0], c, o); B('kotak', 0, y0 + 40, 0, [6, 25, 6], [0, 0, 0], EMAS, e); B('kotak', 0, y0 + 42, 0, [19, 6, 6], [0, 0, 0], EMAS, e); }
      else { for (const [px, py, l, h, q, d] of [[-4, 36, 32, 46, .10, 22], [0, 62, 30, 40, -.24, 21], [6, 84, 30, 26, -.30, 19], [22, 78, 34, 19, -.42, 16]]) B('kotak', px, py, 0, [l, h, d], [0, 0, q], c, o); for (const q of [-6, 6]) B('kerucut', -4, 104, q, [5, 19, 5], [0, 0, .2], c, o); for (let i = 0; i < 4; i++) B('kotak', -16 - i * .6, 94 - i * 15, 0, [9, 13, 8], [0, 0, .5], EMAS, e); for (const q of [-1, 1]) B('bola', 16, 86, q * 9, 3, [0, 0, 0], [.02, .02, .02], { bahan: 8, a }); } });
  }
  // Gumpalan asap yang terus bergulung. Hanya butir, jadi murah
  function asap(p, x, y, r, n, jam, c, a = .8, benih = 0, gepeng = .8) { for (let i = 0; i < n; i++) { const u = acak(i * 3.1 + benih), v = acak(i * 7.7 + benih + 4), q = i * 2.399 + jam * (.006 + .012 * u) * (i % 2 ? 1 : -1), d = r * Math.sqrt((i + .4) / n) * .78, s = r * (.72 + .5 * v) * (1 + .07 * Math.sin(jam * .05 + i)), g = .72 + .55 * v - .22 * (i / n), l = 1 + .35 * Math.sin(q); p.tambah(x + Math.cos(q) * d, y + Math.sin(q) * d * gepeng, s, s, q * 1.4 + i, i % 4, .20 + .20 * u, 1, c[0] * g * l, c[1] * g * l, c[2] * g * l, a); } }
  return { jepit, naik, halus, acak, urut, babak, lempar, pita, petak, tulis, bidak, asap, PUTIH, HITAM, EMAS };
})();
if (typeof module !== 'undefined') module.exports = AlatHero;
