// Arena. Satu daftar kotak dipakai untuk tabrakan, sinar peluru, jalan bot, dan gambar. Murni hitungan, jalan juga di Node.
// s = arena lama yang diperluas: letaknya dikali s, tingginya tetap, dan ukuran peti kecilnya tetap.
// Tiap arena ditulis separuh; separuhnya lagi hasil putaran 180 derajat supaya adil untuk semua sudut.
const Peta = (() => {
  // bahan = lapisan tekstur di js/tekstur.js
  const B = { ubin: 0, beton: 1, seng: 2, peti: 3, garis: 4, kisi: 5, polos: 6, pintu: 7, keramik: 8, kayu: 9 };
  const W = { krem: [.90, .855, .77], krem2: [.80, .75, .67], putih: [.93, .92, .89], jingga: [.86, .33, .16], tosca: [.13, .45, .52], kuning: [.93, .64, .17], hitam: [.15, .155, .17], merah: [.80, .16, .13], biru: [.16, .30, .55], abu: [.52, .53, .55], kayu: [.78, .60, .40], hijau: [.33, .47, .30], garis: [1, 1, 1], ubin: [.82, .775, .70], gelap: [.27, .28, .31], bata: [.72, .36, .27] };
  const TEMA = [
    { id: 'dermaga', nama: 'Dermaga', ket: 'Siang terik di antara peti kemas', L: 28, s: 28 / 21, atap: 8.5, matahari: [.52, .62, .42], sinar: [1.42, 1.28, 1.04], langit: [[.40, .62, .86], [.80, .87, .90], [.97, .92, .82]], kabut: [.86, .87, .86, .0085], awan: .55, ambang: [.60, .68, .80] },
    { id: 'gudang', nama: 'Gudang Malam', ket: 'Lorong keramik, lampu dermaga', L: 25, s: 25 / 19, atap: 8, matahari: [-.42, .72, .38], sinar: [.50, .60, .86], langit: [[.025, .04, .10], [.07, .10, .21], [.20, .19, .27]], kabut: [.075, .095, .17, .011], awan: .25, ambang: [.22, .27, .42], malam: 1 },
    { id: 'pasar', nama: 'Pasar Sore', ket: 'Alun-alun lapang, kios di pinggir', musik: 'dermaga', L: 27, atap: 8.5, matahari: [-.62, .42, .36], sinar: [1.55, 1.12, .72], langit: [[.36, .44, .70], [.94, .72, .56], [1, .82, .58]], kabut: [.90, .76, .64, .0085], awan: .5, ambang: [.62, .56, .58] },
    { id: 'candi', nama: 'Candi Pagi', ket: 'Undakan batu dan bukit buat meluncur', musik: 'gudang', L: 29, atap: 9, matahari: [.42, .55, -.50], sinar: [1.36, 1.28, 1.02], langit: [[.42, .62, .80], [.84, .90, .86], [.98, .95, .82]], kabut: [.80, .87, .83, .011], awan: .6, ambang: [.58, .68, .70] },
    { id: 'landasan', nama: 'Landasan', ket: 'Dua pesawat kargo di lapangan terbuka', musik: 'dermaga', L: 30, atap: 9, matahari: [.35, .74, .40], sinar: [1.46, 1.38, 1.22], langit: [[.30, .54, .84], [.76, .85, .92], [.95, .94, .88]], kabut: [.82, .87, .91, .0075], awan: .35, ambang: [.60, .68, .80] },
    { id: 'es', nama: 'Pabrik Es', ket: 'Bukit es di tengah, licin ke mana-mana', musik: 'gudang', L: 26, atap: 8.5, matahari: [-.38, .66, -.46], sinar: [1.12, 1.20, 1.32], langit: [[.46, .66, .82], [.82, .90, .95], [.94, .97, .98]], kabut: [.82, .90, .94, .010], awan: .7, ambang: [.64, .74, .84] }
  ];

  // ---------- perakit ----------
  function rakit(t) {
    const kotak = [], lampu = [], s = t.s || 1, L = t.L / s; // kotak = { a: [6 angka], m: miring, b: bahan, w: warna, hias: tanpa tabrakan, cat: skala tekstur }
    const K = (x0, y0, z0, x1, y1, z1, b, w, o = {}) => { let a = [Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)]; if (s !== 1 && !o.jauh) { if (o.pas) { const x = (x0 + x1) / 2 * (s - 1), z = (z0 + z1) / 2 * (s - 1); a[0] += x; a[3] += x; a[2] += z; a[5] += z; } else a = a.map((v, i) => i % 3 === 1 ? v : v * s); } kotak.push({ a, m: 0, b, w, ...o }); };
    const balik = m => [0, 2, 1, 4, 3][m], dua = f => { const n = kotak.length, l = lampu.length; f(); const N = kotak.length; for (let i = n; i < N; i++) { const k = kotak[i], a = k.a; if (k.tunggal) continue; kotak.push({ ...k, a: [-a[3], a[1], -a[5], -a[0], a[4], -a[2]], m: balik(k.m), w: k.w2 || k.w }); } for (let i = l, M = lampu.length; i < M; i++) { const p = lampu[i]; lampu.push({ ...p, p: [-p.p[0], p.p[1], -p.p[2]] }); } };
    const peti = (x, z, s = 1.3, y = 0, w = W.kayu, o) => K(x, y, z, x + s, y + s, z + s, B.peti, w, { pas: 1, ...o });
    // Peti kemas: badan bergelombang dengan rangka. arahX = memanjang ke x
    function kemas(x, y, z, arahX, w, o = {}) { const p = 6.1, l = 2.44, t2 = 2.6, x1 = x + (arahX ? p : l), z1 = z + (arahX ? l : p), g = w.map(v => v * .62), r = .13, h = { hias: 1, w2: o.w2 && o.w2.map(v => v * .62) }; K(x, y, z, x1, y + t2, z1, B.seng, w, { ...o, ujung: arahX ? 1 : 2 }); const e = .035;
      for (const Y of [y, y + t2 - r]) { if (arahX) { K(x - e, Y, z - e, x1 + e, Y + r, z + r, B.polos, g, h); K(x - e, Y, z1 - r, x1 + e, Y + r, z1 + e, B.polos, g, h); K(x - e, Y, z, x + r, Y + r, z1, B.polos, g, h); K(x1 - r, Y, z, x1 + e, Y + r, z1, B.polos, g, h); } else { K(x - e, Y, z - e, x + r, Y + r, z1 + e, B.polos, g, h); K(x1 - r, Y, z - e, x1 + e, Y + r, z1 + e, B.polos, g, h); K(x, Y, z - e, x1, Y + r, z + r, B.polos, g, h); K(x, Y, z1 - r, x1, Y + r, z1 + e, B.polos, g, h); } }
      for (const X of [x - e, x1 - r]) for (const Z of [z - e, z1 - r]) K(X, y, Z, X + r + e, y + t2, Z + r + e, B.polos, g, h); }
    // Peti kemas kosong yang bisa dilewati, memanjang ke z
    function lorong(x, z, w, o = {}) { const p = 6.1, l = 2.7, g = w.map(v => v * .62), h = { hias: 1 }; K(x, 0, z, x + .14, 2.75, z + p, B.seng, w, o); K(x + l - .14, 0, z, x + l, 2.75, z + p, B.seng, w, o); K(x, 2.62, z, x + l, 2.8, z + p, B.seng, w, o); for (const Z of [z - .04, z + p - .1]) { K(x - .04, 0, Z, x + .2, 2.84, Z + .14, B.polos, g, h); K(x + l - .2, 0, Z, x + l + .04, 2.84, Z + .14, B.polos, g, h); K(x, 2.58, Z, x + l, 2.84, Z + .14, B.polos, g, h); } }
    // Pagar tipis, hanya hiasan supaya tidak menghalangi lompatan
    function pagar(x0, z0, x1, z1, y, w = W.kuning) { const X = x0 !== x1, n = Math.max(1, Math.round(Math.abs(X ? x1 - x0 : z1 - z0) / 1.6)), o = { hias: 1, tipis: 1 }; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; K(x - .03, y, z - .03, x + .03, y + 1, z + .03, B.polos, w, o); } for (const h of [.5, .97]) K(Math.min(x0, x1) - .03, y + h, Math.min(z0, z1) - .03, Math.max(x0, x1) + .03, y + h + .06, Math.max(z0, z1) + .03, B.polos, w, o); }
    const lampuku = (x, y, z, w = [1, .8, .5], r = 9) => lampu.push({ p: [x * s, y, z * s], w, r: r * (1 + s) / 2 });
    // Tembok keliling: bagian bawah, bagian atas, dan garis pemisahnya
    const keliling = (b1, w1, b2, w2, w3, h = 4.8, g = W.merah) => { K(-L - 1, 0, -L - 1, L + 1, h, -L, b1, w1); K(-L - 1, h, -L - 1, L + 1, t.atap, -L, b2, w2, { w2: w3 }); K(L, 0, -L, L + 1, h, L, b1, w1); K(L, h, -L, L + 1, t.atap, L, b2, w3, { w2 }); K(-L, h - .15, -L, L, h + .1, -L + .16, B.polos, g, { hias: 1 }); K(L - .16, h - .15, -L, L, h + .1, L, B.polos, g, { hias: 1 }); };
    ({ dermaga, gudang, pasar, candi, landasan, es })[t.id]({ K, dua, peti, kemas, lorong, pagar, lampu: lampuku, keliling, L, t });
    return { kotak, lampu };
  }

  function dermaga({ K, dua, peti, kemas, lorong, pagar, L }) {
    K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.ubin, W.ubin);
    dua(() => {
      // tembok keliling: beton di bawah, gudang seng di atas
      K(-L - 1, 0, -L - 1, L + 1, 5.2, -L, B.beton, W.krem); K(-L - 1, 5.2, -L - 1, L + 1, 8.5, -L, B.seng, W.putih, { w2: W.krem2 }); K(L, 0, -L, L + 1, 5.2, L, B.beton, W.krem); K(L, 5.2, -L, L + 1, 8.5, L, B.seng, W.tosca, { w2: W.jingga });
      K(-L, 5.05, -L, L, 5.3, -L + .16, B.polos, W.merah, { hias: 1 }); K(L - .16, 5.05, -L, L, 5.3, L, B.polos, W.merah, { hias: 1 });
      // panggung tengah, dua tanjakan, dan rel derek di atasnya
      K(-4.5, 2.9, -3, 4.5, 3.2, 0, B.kisi, W.gelap); K(-4.56, 2.86, -3.06, 4.56, 3.24, -2.98, B.garis, W.garis, { hias: 1 }); K(4.48, 2.86, -.6, 4.56, 3.24, 3.06, B.garis, W.garis, { hias: 1 });
      for (const x of [-4.4, 3.9]) K(x, 0, -2.9, x + .5, 2.9, -2.4, B.beton, W.krem2); K(4.5, 0, -3, 10.4, 3.2, -.5, B.beton, W.krem, { m: 2 }); K(4.5, 0, -3.14, 10.4, .12, -3, B.polos, W.merah, { hias: 1 });
      K(-4.5, 3.2, -3, -.8, 4.25, -2.75, B.beton, W.krem2); pagar(.4, -2.95, 4.4, -2.95, 3.2);
      K(-L, 7.1, -.35, 0, 7.75, .35, B.polos, W.kuning, { w2: W.kuning }); K(-L, 6.95, -.5, 0, 7.1, .5, B.polos, W.hitam, { hias: 1 }); K(-L, 0, -.9, -L + .9, 7.1, .9, B.beton, W.krem2);
      // peti kemas bertumpuk
      kemas(-13.6, 0, -10.4, 1, W.jingga, { w2: W.tosca }); kemas(-11.6, 2.6, -10.4, 1, W.tosca, { w2: W.kuning }); peti(-15.2, -9.8); peti(-6.6, -7.7, .9);
      kemas(7.2, 0, -14.6, 0, W.kuning, { w2: W.jingga }); peti(5.7, -9.6, 1.3); peti(9.9, -9.4, .9);
      lorong(12.8, -6.6, W.putih, { w2: W.krem2 }); peti(11.2, -5.6); peti(16.8, .6); peti(17.2, 1.9, .9); peti(16.95, .75, .9, 1.3);
      // sudut tinggi dengan tanjakan
      K(-L, 0, -L, -14.4, 2.8, -15, B.beton, W.krem2); K(-14.4, 0, -L, -8.6, 2.8, -18.5, B.beton, W.krem, { m: 2 }); K(-L, 2.8, -15.25, -17, 3.7, -15, B.beton, W.krem); K(-14.65, 2.8, -18.2, -14.4, 3.7, -15, B.beton, W.krem); peti(-20.4, -20.2, 1.3, 2.8); K(-L, 2.68, -14.98, -14.38, 2.84, -14.9, B.garis, W.garis, { hias: 1 });
      // gudang sudut dengan dua pintu dan jendela
      const g = W.krem, h = 3.7; K(13, 0, -18.2 - 2.8, 13.3, h, -18.4, B.beton, g); K(13, 2.6, -18.4, 13.3, h, -16, B.beton, g); K(13, 0, -16, 13.3, 1.05, -14, B.beton, g); K(13, 2.4, -16, 13.3, h, -14, B.beton, g); K(13, 0, -14, 13.3, h, -13, B.beton, g); K(13.3, 0, -13.3, 16, h, -13, B.beton, g); K(16, 2.6, -13.3, 18.4, h, -13, B.beton, g); K(18.4, 0, -13.3, L, h, -13, B.beton, g); K(13, h, -L, L, h + .25, -13, B.beton, W.krem2);
      K(12.94, 2.52, -18.5, 13.36, 2.66, -15.9, B.polos, W.merah, { hias: 1 }); K(15.9, 2.52, -13.36, 18.5, 2.66, -12.94, B.polos, W.merah, { hias: 1 }); K(13, h + .25, -13.25, 18, h + .95, -13, B.beton, g); peti(19.4, -20.6); peti(14.2, -20.6, 1.3); peti(15.5, -20.6, .9); K(19.6, 0, -16.4, 20.98, 1.1, -14.2, B.peti, W.hijau);
      // jalan gantung hitam di tembok utara
      K(-6, 3.55, -L, 13, 3.75, -19.3, B.kisi, W.gelap); pagar(-5.9, -19.36, 12.9, -19.36, 3.75, W.hitam); for (const x of [-5.7, 0, 6]) K(x, 0, -19.6, x + .3, 3.55, -19.3, B.polos, W.hitam); peti(-8.05, -20.95, 1.3); peti(-7.9, -18.4, .9); peti(-6.75, -20.95, 1.3); peti(-6.75, -20.95, 1.3, 1.3);
      // pagar beton rendah
      const r = (x0, z0, x1, z1) => { K(x0, 0, z0, x1, 1.08, z1, B.beton, W.krem2); K(x0 - .03, 1.02, z0 - .03, x1 + .03, 1.12, z1 + .03, B.garis, W.garis, { hias: 1 }); }; r(-4, -13.4, .6, -13); r(2.6, -16.4, 3, -13); r(-1.6, -8.6, 2.6, -8.2); r(-19, -6, -15.4, -5.6); r(-17.6, -12.2, -14.6, -11.8); r(9.2, 4.4, 9.6, 8);
      K(-1, 0, -.75, 0, 1.15, .75, B.peti, W.hijau); K(L - 1.1, 0, -9.6, L, 5.05, -8.5, B.beton, W.krem2); K(L - 1.1, 0, 8, L, 5.05, 9.1, B.beton, W.krem2);
      // garis cat merah dan pintu gulung
      K(-12, .002, -12.1, 6, .012, -11.9, B.polos, W.merah, { hias: 1, datar: 1 }); K(-12, .002, -12.1, -11.8, .012, -5, B.polos, W.merah, { hias: 1, datar: 1 }); K(11.6, .002, -12, 11.8, .012, 12, B.polos, W.merah, { hias: 1, datar: 1 });
      for (const x of [-4, 5]) K(x, 0, -L - .1, x + 4.4, 3.3, -L + .04, B.pintu, W.abu, { hias: 1 }); K(L - .04, 0, 1, L + .1, 3.6, 6, B.pintu, W.merah, { hias: 1 });
      // latar jauh: derek, cerobong, gudang
      const j = { hias: 1, jauh: 1 }; for (const [x, z, s] of [[-34, -58, 1], [22, -70, 1.25]]) { for (const q of [0, 9]) for (const p of [0, 7]) K(x + q * s, 0, z + p * s, x + (q + .9) * s, 22 * s, z + (p + .9) * s, B.polos, W.jingga, { ...j, w2: W.biru }); K(x - 14 * s, 22 * s, z + 2 * s, x + 16 * s, 24 * s, z + 5 * s, B.polos, W.jingga, { ...j, w2: W.biru }); K(x + 3 * s, 24 * s, z + 3 * s, x + 4 * s, 32 * s, z + 4 * s, B.polos, W.jingga, { ...j, w2: W.biru }); K(x - 9 * s, 14 * s, z + 2 * s, x - 6 * s, 16.5 * s, z + 6 * s, B.polos, W.kuning, j); }
      for (const [x, z, h2] of [[52, -30, 34], [60, -16, 28], [-20, -84, 38]]) for (let i = 0; i < 6; i++) K(x + i * .12, h2 / 6 * i, z + i * .12, x + 4 - i * .12, h2 / 6 * (i + 1), z + 4 - i * .12, B.polos, i % 2 ? W.putih : W.merah, j);
      K(-50, 0, -40, -4, 11, -30, B.seng, W.krem2, j); K(6, 0, -44, 40, 15, -31, B.seng, W.putih, j); K(30, 0, -26, 44, 12, 8, B.seng, W.tosca, { ...j, w2: W.bata }); K(33, 0, 12, 48, 18, 30, B.beton, W.krem2, j);
    });
  }

  function gudang({ K, dua, peti, kemas, lorong, pagar, lampu, L }) {
    const kr = W.putih, mr = [.70, .13, .12], gl = [.33, .35, .41];
    K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.ubin, [.52, .54, .60]);
    dua(() => {
      K(-L - 1, 0, -L - 1, L + 1, 1.3, -L, B.keramik, mr); K(-L - 1, 1.3, -L - 1, L + 1, 4.6, -L, B.keramik, kr); K(-L - 1, 4.6, -L - 1, L + 1, 8, -L, B.seng, gl); K(L, 0, -L, L + 1, 1.3, L, B.keramik, mr); K(L, 1.3, -L, L + 1, 4.6, L, B.keramik, kr); K(L, 4.6, -L, L + 1, 8, L, B.seng, gl);
      // blok tengah: dua dinding keramik bersilang dengan atap yang bisa dipijak
      K(-5.5, 0, -4.2, -1.5, 1.2, -3.8, B.keramik, mr); K(-5.5, 1.2, -4.2, -1.5, 3.4, -3.8, B.keramik, kr); K(1.4, 0, -4.2, 5.5, 1.2, -3.8, B.keramik, mr); K(1.4, 1.2, -4.2, 5.5, 3.4, -3.8, B.keramik, kr); K(5.1, 0, -3.8, 5.5, 1.2, -1.2, B.keramik, mr); K(5.1, 1.2, -3.8, 5.5, 3.4, -1.2, B.keramik, kr); K(-5.5, 3.4, -4.2, 5.5, 3.65, -1.3, B.beton, W.krem2); K(-5.55, 3.36, -4.26, 5.55, 3.7, -4.18, B.polos, mr, { hias: 1 }); K(-1.5, 2.6, -4.2, 1.4, 3.4, -3.8, B.keramik, kr);
      lampu(0, 3.1, -2.6, [1, .74, .42], 8); K(-1, 3.3, -2.9, 1, 3.4, -2.3, B.polos, [1.9, 1.5, .95], { hias: 1, nyala: 1 });
      K(-2, 0, -.6, 0, 1.2, .6, B.peti, W.jingga);
      // tangga miring ke atap tengah dan jembatan ke tembok
      K(5.5, 0, -4.2, 12, 3.65, -2, B.beton, W.abu, { m: 2 }); K(5.5, 0, -4.32, 12, .14, -4.2, B.garis, W.garis, { hias: 1 }); K(-3, 3.45, -14.8, -.8, 3.65, -4.2, B.kisi, W.gelap); pagar(-3, -14.7, -3, -4.4, 3.65, W.kuning); K(-9, 3.45, -L, 5, 3.65, -14.8, B.kisi, W.gelap); for (const x of [-8.8, 4.6]) K(x, 0, -15.2, x + .3, 3.45, -14.9, B.polos, W.hitam); pagar(-.6, -14.86, 5, -14.86, 3.65, W.kuning); K(5, 0, -L, 11, 3.65, -16.6, B.beton, W.abu, { m: 2 });
      kemas(-15.6, 0, -11.4, 1, W.merah, { w2: W.biru }); kemas(-15.6, 0, -8.9, 1, W.biru, { w2: W.hijau }); kemas(-14, 2.6, -10.2, 1, W.kuning, { w2: W.merah }); peti(-17.2, -9.6); peti(-9.2, -8, .9);
      lorong(12.6, -11.5, W.biru, { w2: W.merah }); kemas(8.2, 0, -14.4, 0, W.hijau, { w2: W.jingga }); peti(6.6, -9.8); peti(16.6, -6.8); peti(16.2, -5.4, .9); peti(16.7, -6.6, .9, 1.3);
      K(-L, 0, -4.6, -14.6, 2.7, -.6, B.beton, W.abu); K(-14.6, 0, -4.6, -9.6, 2.7, -2.4, B.beton, W.abu, { m: 2 }); K(-L, 2.58, -4.68, -14.6, 2.74, -4.58, B.garis, W.garis, { hias: 1 }); K(-14.85, 2.7, -2.4, -14.6, 3.6, -.6, B.keramik, kr); peti(-18.7, -3.2, 1.3, 2.7);
      const r = (x0, z0, x1, z1) => { K(x0, 0, z0, x1, 1.08, z1, B.keramik, kr); K(x0 - .03, 1.02, z0 - .03, x1 + .03, 1.13, z1 + .03, B.polos, mr, { hias: 1 }); }; r(-6.4, -11.6, -3.6, -11.2); r(.8, -9.4, 4, -9); r(1.4, -12.8, 1.8, -10.4); r(9.8, 1.6, 10.2, 5); r(14.4, -1.2, 17, -.8);
      K(L - 1.2, 0, -14.6, L, 4.6, -13.4, B.beton, W.abu); K(L - 1.2, 0, 4, L, 4.6, 5.2, B.beton, W.abu); K(-L, 6.6, -10.3, L, 7.1, -9.7, B.polos, W.kuning);
      for (const x of [-12, 0, 12]) { K(x - .9, 6.3, -10.25, x + .9, 6.42, -9.75, B.polos, [1.8, 1.55, 1.15], { hias: 1, nyala: 1 }); K(x - 1, 6.42, -10.35, x + 1, 6.6, -9.65, B.polos, W.hitam, { hias: 1 }); lampu(x, 6, -10, [1, .86, .64], 11); }
      K(L - .12, 3.1, -4, L, 3.3, 2, B.polos, [1.9, .5, .35], { hias: 1, nyala: 1 }); lampu(L - 1, 3, -1, [1, .28, .2], 7); K(-L, 3.1, -16, -L + .12, 3.3, -12.4, B.polos, [.45, 1.1, 1.9], { hias: 1, nyala: 1 }); lampu(-L + 1, 3, -14.2, [.3, .62, 1], 7);
      for (const x of [-14, 6]) K(x, 0, -L - .1, x + 4.4, 3.3, -L + .04, B.pintu, W.abu, { hias: 1 });
      const j = { hias: 1, jauh: 1 }; for (const [x, z, h] of [[-46, -52, 22], [-24, -60, 30], [2, -56, 19], [26, -62, 34], [44, -44, 24], [52, -18, 28], [46, 6, 18]]) { K(x, 0, z, x + 14, h, z + 12, B.beton, [.16, .18, .25], j); for (let q = 0; q < 7; q++) K(x + 1.5 + (q * 5 % 11), 4 + (q * 7 % (h - 6)), z + 11.9, x + 2.7 + (q * 5 % 11), 5 + (q * 7 % (h - 6)), z + 12.1, B.polos, [1.5, 1.15, .6], { ...j, nyala: 1 }); }
    });
  }

  // ---------- empat arena lapang: sedikit penghalang, banyak tanjakan untuk meluncur ----------
  function pasar({ K, dua, peti, keliling, lampu, L }) {
    const lantai = [.80, .66, .52], tb = [.84, .74, .60], genting = [.70, .30, .19], H = { hias: 1 }; K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.ubin, lantai);
    // Kios: meja kayu dan atap terpal yang bisa dipijak
    const kios = (x, z, w, w2) => { K(x, 0, z, x + 3.4, 1, z + 1.3, B.kayu, W.kayu); K(x - .3, 2.55, z - .8, x + 3.7, 2.7, z + 2.1, B.seng, w, { w2 }); for (const X of [x - .15, x + 3.45]) for (const Z of [z - .65, z + 1.85]) K(X, 0, Z, X + .1, 2.55, Z + .1, B.polos, W.gelap, H); for (const k of [.3, 1.4, 2.5]) K(x + k, 1, z + .25, x + k + .7, 1.28, z + 1.05, B.polos, [W.merah, W.kuning, W.hijau][Math.round(k * 2) % 3], H); };
    dua(() => {
      keliling(B.beton, tb, B.seng, genting, [.30, .44, .46], 4.8, W.kuning);
      // panggung alun-alun dengan empat tanjakan lebar dan gapura beratap
      K(-4.5, 0, -4.5, 4.5, 1.2, 0, B.beton, W.krem); K(4.5, 0, -3, 10, 1.2, 3, B.beton, tb, { m: 2 }); K(-3, 0, -10, 3, 1.2, -4.5, B.beton, tb, { m: 3 }); K(-4.56, 1.1, -4.56, 4.56, 1.23, -4.46, B.garis, W.garis, H); K(4.46, 1.1, -4.5, 4.56, 1.23, 4.5, B.garis, W.garis, H);
      for (const x of [-3.1, 2.6]) K(x, 1.2, -3.1, x + .5, 4.3, -2.6, B.kayu, W.kayu); K(-3.7, 4.3, -3.7, 3.7, 4.55, 0, B.seng, genting); K(-2.2, 4.55, -2.2, 2.2, 4.95, 0, B.seng, genting); K(-.55, 1.2, -.55, .55, 2.3, .55, B.keramik, W.tosca, { tunggal: 1 });
      // deret toko: pintu gulung dan teras yang atapnya bisa dilewati
      for (const [x, w] of [[-24, W.merah], [-17.4, W.tosca], [-10.8, W.kuning]]) { K(x, 0, -L - .1, x + 4.8, 3.1, -L + .05, B.pintu, w, H); K(x - .4, 3.2, -L, x + 5.2, 3.36, -L + 2.6, B.seng, w); } K(L - .05, 0, -2, L + .1, 3.1, 4, B.pintu, W.tosca, H); K(L - 2.6, 3.2, -2.6, L, 3.36, 4.6, B.seng, W.merah, { w2: W.kuning });
      kios(-17, -14.5, W.merah, W.tosca); kios(-8.8, -18.5, W.kuning, W.merah); kios(12, -9, W.tosca, W.kuning);
      // teras tinggi di sudut dengan tanjakan panjang
      K(17, 0, -L, L, 3.3, -19.5, B.beton, W.krem); K(7.5, 0, -L, 17, 3.3, -22.6, B.beton, tb, { m: 1 }); K(17, 3.3, -19.75, 22, 4.15, -19.5, B.beton, tb); K(7.5, 0, -22.6, 17, .1, -22.5, B.garis, W.garis, H); peti(24.6, -26.4, 1.3, 3.3); K(16.95, 3.16, -22.6, L, 3.32, -19.46, B.polos, W.kuning, H);
      peti(-20.8, -6.4); peti(-20.7, -5, .9); peti(9.4, -15.8); K(-14.6, 0, -4.4, -14, 1.1, 1.6, B.beton, W.krem2); K(-14.64, 1.04, -4.44, -13.96, 1.13, 1.64, B.garis, W.garis, H);
      // tali lampu melintang, kabel bisa menancap di balok ini
      K(-L, 6.5, -12.3, L, 6.8, -11.9, B.kayu, [.42, .30, .20]); for (let x = -22; x <= 22; x += 5.5) K(x - .18, 6.05, -12.28, x + .18, 6.45, -11.92, B.polos, [1.9, 1.35, .7], { hias: 1, nyala: 1 }); lampu(-11, 5.6, -12, [1, .72, .4], 9); lampu(11, 5.6, -12, [1, .72, .4], 9);
      K(-12, .002, -.09, -10, .012, .09, B.polos, W.kuning, { hias: 1, datar: 1 });
      const j = { hias: 1, jauh: 1 }; for (const [x, z, a, h, w] of [[-52, -58, 18, 13, tb], [-30, -62, 14, 20, W.krem2], [-10, -56, 20, 11, genting], [16, -64, 15, 24, W.krem], [36, -52, 18, 14, tb], [44, -26, 16, 18, W.krem2], [46, 0, 14, 11, genting]]) { K(x, 0, z, x + a, h, z + 12, B.beton, w, j); K(x - .8, h, z - .8, x + a + .8, h + 1.4, z + 12.8, B.seng, genting, j); } K(-2, 0, -84, 4, 36, -78, B.beton, W.krem, j); K(-3, 36, -85, 5, 39, -77, B.polos, W.kuning, j);
    });
  }

  function candi({ K, dua, peti, keliling, L }) {
    const rumput = [.42, .55, .28], batu = [.78, .74, .66], batu2 = [.62, .59, .53], tanah = [.66, .57, .43], H = { hias: 1 }; K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.beton, rumput);
    dua(() => {
      keliling(B.beton, batu, B.beton, batu2, batu2, 5.2, [.38, .30, .22]); for (let x = -26; x <= 26; x += 6.5) K(x - .7, 0, -L, x + .7, 6.2, -L + .5, B.beton, batu2, H);
      // candi bertingkat: tiga undak, dua tangga lebar, dan tanjakan samping
      K(-8.5, 0, -8.5, 8.5, 1.4, 0, B.beton, batu); K(-5.4, 1.4, -5.4, 5.4, 2.8, 0, B.beton, batu); K(-2.6, 2.8, -2.6, 2.6, 4.2, 0, B.beton, batu); K(-2.4, 0, -14, 2.4, 2.8, -5.4, B.beton, tanah, { m: 3 }); K(8.5, 0, -2.4, 13.5, 1.4, 2.4, B.beton, tanah, { m: 2 }); K(5.4, 1.4, 2.2, 8.5, 2.8, 4.6, B.beton, tanah, { m: 2 });
      for (const [a, y] of [[8.5, 1.4], [5.4, 2.8], [2.6, 4.2]]) { K(-a - .1, y - .2, -a - .1, a + .1, y + .03, -a + .22, B.polos, batu2, H); K(a - .22, y - .2, -a, a + .1, y + .03, a, B.polos, batu2, H); } K(-1, 4.2, -1, 1, 5.4, 1, B.beton, batu2, { tunggal: 1 }); K(-.55, 5.4, -.55, .55, 6.6, .55, B.beton, batu2, { tunggal: 1 }); K(-.2, 6.6, -.2, .2, 7.6, .2, B.polos, W.kuning, { tunggal: 1 });
      for (const x of [-7.9, 6.9]) K(x, 1.4, -7.9, x + 1, 2.6, -6.9, B.beton, batu2);
      // gapura batu di utara
      for (const x of [-4.6, 3.2]) { K(x, 0, -21, x + 1.4, 4.4, -19.6, B.beton, batu); K(x - .25, 0, -21.25, x + 1.65, .7, -19.35, B.beton, batu2); } K(-5.2, 4.4, -21.2, 5.2, 5.2, -19.4, B.beton, batu2); K(-3.4, 5.2, -20.9, 3.4, 5.8, -19.7, B.beton, batu);
      // bukit rumput panjang di timur: naik dari dua sisi, punggungnya datar
      K(16.5, 0, -11, 21.5, 2, 5, B.beton, rumput, { m: 1 }); K(21.5, 0, -11, 25, 2, 5, B.beton, rumput); K(21.5, 0, -18, 25, 2, -11, B.beton, rumput, { m: 3 }); K(21.5, 0, 5, 25, 2, 12, B.beton, rumput, { m: 4 });
      // teras sudut dengan tanjakan landai
      K(-L, 0, -L, -18, 2.6, -20, B.beton, batu); K(-18, 0, -L, -9, 2.6, -23.6, B.beton, tanah, { m: 2 }); K(-L, 2.6, -20.4, -23, 3.5, -20, B.beton, batu2); K(-18.4, 2.6, -23.4, -18, 3.5, -20, B.beton, batu2);
      // tiang dan reruntuhan, sengaja jarang
      K(11, 0, -17.6, 12.2, 3.6, -16.4, B.beton, batu2); K(-14, 0, -12.4, -12.8, 2.3, -11.2, B.beton, batu2); K(-20.5, 0, -7, -17.5, 1.1, -6.2, B.beton, batu); K(8.6, 0, -24.4, 9.6, 1.1, -21.4, B.beton, batu2); peti(-24.4, -13.6);
      K(-1.6, .002, -19.4, 1.6, .012, -14, B.beton, tanah, { hias: 1, datar: 1 }); K(13.5, .002, -1.6, 16.4, .012, 1.6, B.beton, tanah, { hias: 1, datar: 1 });
      const j = { hias: 1, jauh: 1 }; for (const [x, z, a, h, w] of [[-70, -88, 46, 30, [.30, .42, .32]], [-20, -104, 60, 44, [.34, .46, .40]], [40, -80, 44, 26, [.29, .41, .28]], [66, -34, 34, 22, [.31, .43, .30]]]) for (let i = 0; i < 6; i++) { const u = i / 6, d = a * u * .46; K(x + d, h * u, z + d * .6, x + a - d, h * (u + .1667), z + a * .6 - d * .6, B.polos, w.map(v => v * (1 + u * .25)), j); } for (const [x, z] of [[-40, -44], [-22, -48], [14, -46], [33, -40], [44, -14], [42, 16]]) { K(x, 0, z, x + 1, 9, z + 1, B.kayu, [.42, .33, .24], j); K(x - 3, 8, z - 3, x + 4, 12, z + 4, B.polos, [.27, .42, .20], j); K(x - 1.8, 12, z - 1.8, x + 2.8, 14.5, z + 2.8, B.polos, [.31, .47, .23], j); }
    });
  }

  function landasan({ K, dua, peti, kemas, keliling, L }) {
    const aspal = [.47, .49, .52], badan = [.90, .91, .92], garisB = [.20, .36, .58], H = { hias: 1 }; K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.beton, aspal);
    dua(() => {
      keliling(B.beton, W.krem2, B.seng, [.66, .72, .76], [.28, .42, .56], 4.8, W.kuning);
      // pesawat kargo. Perutnya 1,3 meter dari tanah: bisa dilewati sambil meluncur. Sayapnya bisa dipijak
      K(-10, 1.3, -14.4, 8, 4, -11, B.polos, badan); K(8, 1.5, -14, 10, 3.7, -11.4, B.polos, badan); K(10, 1.8, -13.4, 11.2, 3.1, -12, B.polos, W.gelap); K(8.02, 2.9, -14.05, 9.4, 3.5, -11.35, B.polos, [.12, .16, .20], H); K(-13, 2.1, -13.7, -10, 3.9, -11.7, B.polos, badan); K(-13.2, 3.9, -12.95, -10.8, 7, -12.45, B.polos, garisB, { w2: W.jingga }); K(-13.4, 3.6, -16.6, -11.4, 3.8, -8.8, B.polos, badan);
      K(-3, 4, -21.5, 1.2, 4.2, -4, B.polos, badan); K(-10.02, 2.3, -14.43, 8.02, 2.65, -10.97, B.polos, garisB, { hias: 1, w2: W.jingga }); for (const z of [-18.6, -7.6]) { K(-1.8, 2.9, z, 1.9, 4, z + 1.1, B.polos, W.gelap, H); K(1.9, 3.1, z + .2, 2.2, 3.8, z + .9, B.polos, W.merah, H); }
      for (const [x, z] of [[6.2, -12.95], [-2.4, -14], [-2.4, -11.9]]) K(x, 0, z, x + .7, 1.35, z + .5, B.polos, W.hitam); for (let x = -8; x < 7; x += 2.4) K(x, 3, -10.99, x + .7, 3.45, -10.96, B.polos, [.12, .16, .20], H);
      // tangga miring ke ujung sayap
      K(-3, 0, -4, -.6, 4.2, 4.4, B.beton, W.kuning, { m: 4, w2: W.kuning });
      // hanggar terbuka di sudut, atapnya datar
      K(16, 0, -L, 16.4, 4.4, -21, B.seng, [.70, .74, .77]); K(16, 4.4, -L, L, 4.75, -18, B.seng, garisB, { w2: W.jingga }); K(16, 0, -18.5, 16.5, 4.4, -18, B.polos, W.hitam); K(23, 0, -18.5, 23.5, 4.4, -18, B.polos, W.hitam); K(16, 4.75, -18.3, 24, 5.4, -18, B.beton, W.krem2); peti(27.6, -29); peti(26.2, -29, .9); K(19.5, 0, -28.6, 23.5, 1, -26.2, B.polos, W.hijau);
      // tanjakan muatan, menara kecil, dan peti kemas
      K(L - 6.5, 0, -8, L, 2.4, -3, B.beton, W.krem2); K(L - 6.5, 0, -3, L - 2.5, 2.4, 5, B.beton, W.abu, { m: 4 }); kemas(-25, 0, -24, 1, W.jingga, { w2: garisB }); K(-18.9, 0, -24, -12, 2.6, -21.56, B.beton, W.abu, { m: 2 }); peti(-20.6, -9.4); peti(-20.4, -8, .9); K(-24, 0, -13.4, -20.4, 1.1, -12.8, B.beton, W.krem2); K(-24.03, 1.03, -13.43, -20.37, 1.13, -12.77, B.garis, W.garis, H);
      // cat landasan
      for (let x = -26; x < 0; x += 5.2) K(x, .002, -.22, x + 3, .012, .22, B.polos, W.putih, { hias: 1, datar: 1 }); K(-L, .002, -5.6, L, .012, -5.4, B.polos, W.kuning, { hias: 1, datar: 1 });
      K(L - .05, 0, 8, L + .1, 3.8, 15, B.pintu, garisB, H); K(-12, 0, -L - .1, -5, 3.8, -L + .05, B.pintu, W.jingga, H);
      const j = { hias: 1, jauh: 1 }; K(-46, 0, -70, -40, 30, -64, B.beton, W.krem2, j); K(-49, 30, -73, -37, 35, -61, B.polos, [.16, .24, .32], j); K(-50, 35, -74, -36, 36.4, -60, B.polos, W.putih, j); for (const [x, z, a, h, w] of [[-30, -66, 34, 13, [.66, .72, .76]], [12, -70, 30, 16, [.28, .42, .56]], [48, -40, 20, 11, W.krem2], [50, -8, 16, 14, [.66, .72, .76]]]) K(x, 0, z, x + a, h, z + 16, B.seng, w, j);
    });
  }

  function es({ K, dua, peti, kemas, keliling, lampu, L }) {
    const beku = [.72, .84, .90], esb = [.62, .84, .94], bj = [.44, .54, .62], H = { hias: 1 }; K(-L - 1, -1, -L - 1, L + 1, 0, L + 1, B.keramik, beku);
    // Balok es: bening kebiruan dengan tepi terang
    const balok = (x, z, p, l, t2, y = 0) => { K(x, y, z, x + p, y + t2, z + l, B.polos, esb); K(x - .02, y + t2 - .07, z - .02, x + p + .02, y + t2 + .02, z + l + .02, B.polos, [.92, .98, 1], H); };
    dua(() => {
      keliling(B.keramik, W.putih, B.seng, bj, [.30, .46, .58], 4.8, [.20, .52, .70]);
      // bukit es: empat sisi landai, puncaknya datar
      K(-5, 0, -5, 5, 2.3, 0, B.polos, esb); K(5, 0, -5, 12, 2.3, 5, B.polos, beku, { m: 2 }); K(-5, 0, -12, 5, 2.3, -5, B.polos, beku, { m: 3 }); balok(-3.6, -2.9, 2.6, 1.1, 1.15, 2.3); K(-.6, 2.3, -.6, .6, 6.4, .6, B.beton, bj, { tunggal: 1 }); K(-5.04, 2.2, -5.04, 5.04, 2.33, -4.94, B.polos, [.95, .99, 1], H); K(4.94, 2.2, -5, 5.04, 2.33, 5, B.polos, [.95, .99, 1], H);
      // jalan tinggi di tembok barat dengan tanjakan panjang
      K(-L, 3.2, -8, -L + 3.6, 3.45, 9, B.kisi, W.gelap); K(-L, 0, -18, -L + 3.6, 3.45, -8, B.beton, bj, { m: 3 }); for (const z of [-7.6, 8.3]) K(-L + 3.2, 0, z, -L + 3.5, 3.2, z + .3, B.polos, W.hitam); K(-L + 3.54, 3.3, -8, -L + 3.64, 3.5, 9, B.garis, W.garis, H);
      // ruang pendingin rendah di sudut, atapnya bisa dipakai
      K(12, 0, -L, L, 2.9, -20.4, B.keramik, W.putih); K(12, 2.9, -20.7, 17, 3.7, -20.4, B.keramik, W.putih); K(4, 0, -L, 12, 2.9, -22.4, B.beton, bj, { m: 1 }); K(14, 0, -20.44, 18, 2.4, -20.36, B.pintu, [.42, .62, .74], H); K(11.95, 2.76, -L, L, 2.93, -20.36, B.polos, [.20, .52, .70], H);
      balok(-15.6, -15.4, 3, 1.6, 1.15); balok(-9.6, -20.6, 1.6, 1.6, 1.6); balok(14.6, -10.6, 1.6, 3.2, 1.2); balok(16.2, -10.6, 1.4, 1.4, 1.2, 1.2); balok(-18.4, -3.6, 1.2, 3, 1.1); peti(20.4, -14); peti(-21.4, -23.4); peti(-20, -23.4, .9);
      // rel di langit-langit
      K(-L, 6.4, -.3, L, 6.9, .3, B.polos, W.kuning, { tunggal: 1 }); K(-L, 6.6, -13.3, L, 7, -12.8, B.polos, bj); for (const x of [-14, 0, 14]) { K(x - .9, 6.36, -13.25, x + .9, 6.5, -12.85, B.polos, [1.5, 1.7, 1.9], { hias: 1, nyala: 1 }); lampu(x, 6, -13, [.75, .90, 1], 10); }
      for (const x of [-9, 1]) K(x, 0, -L - .1, x + 4.4, 3.3, -L + .04, B.pintu, [.42, .62, .74], H); K(-10, .002, -13.1, 10, .012, -12.9, B.polos, [.20, .52, .70], { hias: 1, datar: 1 });
      const j = { hias: 1, jauh: 1 }; for (const [x, z, a, h, w] of [[-50, -56, 26, 16, W.putih], [-16, -60, 30, 12, bj], [22, -58, 22, 20, W.krem2], [44, -26, 18, 14, W.putih], [46, 6, 16, 18, bj]]) K(x, 0, z, x + a, h, z + 14, B.seng, w, j); for (const [x, z] of [[-30, -70], [30, -74]]) { K(x, 0, z, x + 4, 30, z + 4, B.beton, W.putih, j); K(x - .2, 24, z - .2, x + 4.2, 27, z + 4.2, B.polos, [.20, .52, .70], j); }
    });
  }

  // ---------- dunia untuk hitungan ----------
  const jadi = {};
  function ambil(n) {
    if (jadi[n]) return jadi[n]; const t = TEMA[n], { kotak, lampu } = rakit(t), padat = kotak.filter(k => !k.hias), R = [], L = t.L; for (const k of padat) R.push(...k.a, k.m); const G = R.slice(); // batas tak terlihat supaya kabel tidak membawa keluar arena
    for (const a of [[-L - 1, 5, -L - 1, L + 1, 40, -L], [-L - 1, 5, L, L + 1, 40, L + 1], [-L - 1, 5, -L, -L, 40, L], [L, 5, -L, L + 1, 40, L], [-L - 1, 15, -L - 1, L + 1, 41, L + 1]]) G.push(...a, 0);
    const A = new Float32Array(R), W2 = { n, t, L, bahan: B, kotak, lampu, padat, B: new Float32Array(G), R: A, sinar: (...q) => sinar(A, ...q), muncul: [] }; W2.nav = jaring(W2); W2.muncul = muncul(W2); return jadi[n] = W2;
  }
  // Sinar lawan semua kotak. Hasil { d, x, y, z, n: [arah permukaan], i } atau null
  function sinar(R, ox, oy, oz, dx, dy, dz, maks) {
    let b = maks, bi = -1, sb = 0; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (let i = 0; i < R.length; i += 7) {
      let a = (R[i] - ox) * ix, c = (R[i + 3] - ox) * ix, m = a < c ? a : c, M = a < c ? c : a, s = 0; a = (R[i + 1] - oy) * iy; c = (R[i + 4] - oy) * iy; if (a > c) { const q = a; a = c; c = q; } if (a > m) { m = a; s = 1; } if (c < M) M = c; if (m > M) continue; a = (R[i + 2] - oz) * iz; c = (R[i + 5] - oz) * iz; if (a > c) { const q = a; a = c; c = q; } if (a > m) { m = a; s = 2; } if (c < M) M = c; if (m > M || M < 0 || m > b) continue;
      const r = R[i + 6]; if (r) { const X = r < 3, k = X ? 0 : 2, lo = R[i + k], hi = R[i + k + 3], g = (R[i + 4] - R[i + 1]) / (hi - lo) * (r === 1 || r === 3 ? 1 : -1), o = X ? ox : oz, d = X ? dx : dz, p = r === 1 || r === 3 ? lo : hi, f0 = oy - R[i + 1] - g * (o - p), f1 = dy - g * d; /* f <= 0 = di dalam */ if (Math.abs(f1) < 1e-9) { if (f0 > 0) continue; } else { const q = -f0 / f1; if (f1 < 0) { if (q > m) { m = q; s = 3; } } else if (q < M) M = q; } if (m > M || M < 0) continue; }
      if (m < 0) continue; if (m < b) { b = m; bi = i; sb = s; }
    }
    if (bi < 0) return null; let n; if (sb === 3) { const r = R[bi + 6], X = r < 3, g = (R[bi + 4] - R[bi + 1]) / (X ? R[bi + 3] - R[bi] : R[bi + 5] - R[bi + 2]) * (r === 1 || r === 3 ? 1 : -1), l = Math.hypot(1, g); n = X ? [-g / l, 1 / l, 0] : [0, 1 / l, -g / l]; } else n = sb === 0 ? [-Math.sign(dx), 0, 0] : sb === 1 ? [0, -Math.sign(dy), 0] : [0, 0, -Math.sign(dz)]; return { d: b, x: ox + dx * b, y: oy + dy * b, z: oz + dz * b, n, i: bi / 7 };
  }

  // ---------- jaring jalan bot: titik tiap 1 meter di setiap lantai ----------
  function jaring(W) {
    const At = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), L = W.L, N = 2 * L, V = [], kol = Array.from({ length: N * N }, () => []), B = W.B; const at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? [] : kol[j * N + i];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - L + .5, z = j - L + .5; for (let k = 0; k < B.length; k += 7) if (x > B[k] && x < B[k + 3] && z > B[k + 2] && z < B[k + 5]) { const y = At.puncak(B, k, x, z) + .03; if (y > 5.6 || !At.muat(W, x, y, z, 1.8)) continue; if (at(i, j).some(q => Math.abs(V[q].y - y) < .3)) continue; at(i, j).push(V.length); V.push({ x, y, z, i, j, e: [] }); } }
    for (let a = 0; a < V.length; a++) { const v = V[a]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const b of at(v.i + di, v.j + dj)) { const w = V[b], dy = w.y - v.y, L2 = di && dj ? 1.414 : 1; if (dy > 1.42 || dy < -7) continue; const tinggi = Math.max(v.y, w.y); let ok = true; for (const u of [.25, .5, .75]) { const x = v.x + di * u, z = v.z + dj * u; const y = Math.abs(dy) < .75 ? v.y + dy * u + .34 : tinggi + .04; if (!At.muat(W, x, y, z, 1.4)) { ok = false; break; } } if (!ok) continue; const jalan = Math.abs(dy) < .72; if (!jalan && di && dj) continue; v.e.push([b, L2 + (jalan ? 0 : dy > 0 ? 2.2 : .8), jalan ? 0 : dy > 0 ? 1 : 2]); } }
    // buang pulau yang tidak bisa dicapai jalan kaki dari lantai
    const lihat = new Uint8Array(V.length), T = []; const awal = V.findIndex(v => v.y < .1 && Math.abs(v.x) > 5); T.push(awal); lihat[awal] = 1; while (T.length) for (const [b] of V[T.pop()].e) if (!lihat[b]) { lihat[b] = 1; T.push(b); } for (let a = 0; a < V.length; a++) V[a].ok = !!lihat[a];
    // titik terdekat yang tidak terhalang tembok
    const dekat = (x, y, z) => { let b = -1, n = 1e9, c = -1, m = 1e9; const i = Math.floor(x + L), j = Math.floor(z + L); for (let r = 0; r < 4 && b < 0; r++) for (let q = j - r; q <= j + r; q++) for (let p = i - r; p <= i + r; p++) for (const k of at(p, q)) { const v = V[k]; if (!v.ok) continue; const d = (v.x - x) ** 2 + (v.z - z) ** 2 + (v.y - y) ** 2 * 3 + (v.y > y + .6 ? 30 : 0); if (d < m) { m = d; c = k; } if (d < n) { const X = v.x - x, Y = v.y - y, Z = v.z - z, l = Math.hypot(X, Y, Z) || 1; if (l > .7 && W.sinar(x, y + .7, z, X / l, Y / l, Z / l, l)) continue; n = d; b = k; } } return b < 0 ? c : b; };
    const g = new Float32Array(V.length), dr = new Int32Array(V.length), cap = new Int32Array(V.length); let ke = 0; const H = [], HP = []; const push = (v, p) => { let i = H.length; H.push(v); HP.push(p); while (i) { const q = i - 1 >> 1; if (HP[q] <= p) break; H[i] = H[q]; HP[i] = HP[q]; i = q; } H[i] = v; HP[i] = p; }, pop = () => { const r = H[0], v = H.pop(), p = HP.pop(), n = H.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && HP[c + 1] < HP[c]) c++; if (HP[c] >= p) break; H[i] = H[c]; HP[i] = HP[c]; i = c; } H[i] = v; HP[i] = p; } return r; };
    function rute(a, b) { if (a < 0 || b < 0) return null; ke++; H.length = HP.length = 0; const T2 = V[b], h = v => Math.hypot(v.x - T2.x, v.z - T2.z) + Math.abs(v.y - T2.y) * .5; g[a] = 0; cap[a] = ke; dr[a] = -1; push(a, h(V[a])); const tutup = new Set(); while (H.length) { const u = pop(); if (tutup.has(u)) continue; tutup.add(u); if (u === b) { const P = []; for (let k = b; k >= 0; k = dr[k]) P.push(k); return P.reverse(); } for (const [w, c] of V[u].e) { const n = g[u] + c; if (cap[w] !== ke || n < g[w]) { cap[w] = ke; g[w] = n; dr[w] = u; push(w, n + h(V[w])); } } } return null; }
    return { V, dekat, rute, jenis: (a, b) => { const e = V[a].e.find(q => q[0] === b); return e ? e[2] : 0; } };
  }
  // Tempat muncul: di lantai, lapang, tersebar, dan menghadap tengah
  function muncul(W) { const H = [], V = W.nav.V.filter(v => v.ok && v.y < 3.9 && v.e.length >= 7 && Math.hypot(v.x, v.z) > W.L * .55); while (H.length < 14 && V.length) { let b = null, n = -1; for (const v of V) { let d = 99; for (const h of H) d = Math.min(d, Math.hypot(h[0] - v.x, h[2] - v.z)); if (!H.length) d = Math.hypot(v.x, v.z) + (v.y < .1 ? 5 : 0); else if (v.y > .1) d *= .8; if (d > n) { n = d; b = v; } } H.push([b.x, b.y, b.z, Math.atan2(-b.x, b.z)]); } return H; }
  return { TEMA, B, W, ambil, sinar };
})();
if (typeof module !== 'undefined') module.exports = Peta;
