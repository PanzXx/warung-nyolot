// Arena. Satu daftar kotak dipakai untuk tabrakan, sinar peluru, jalan bot, dan gambar. Murni hitungan, jalan juga di Node.
// Tiap arena ditulis separuh; separuhnya lagi hasil putaran 180 derajat supaya adil untuk semua sudut.
const Peta = (() => {
  // bahan = lapisan tekstur di js/tekstur.js
  const B = { ubin: 0, beton: 1, seng: 2, peti: 3, garis: 4, kisi: 5, polos: 6, pintu: 7, keramik: 8, kayu: 9 };
  const W = { krem: [.90, .855, .77], krem2: [.80, .75, .67], putih: [.93, .92, .89], jingga: [.86, .33, .16], tosca: [.13, .45, .52], kuning: [.93, .64, .17], hitam: [.15, .155, .17], merah: [.80, .16, .13], biru: [.16, .30, .55], abu: [.52, .53, .55], kayu: [.78, .60, .40], hijau: [.33, .47, .30], garis: [1, 1, 1], ubin: [.82, .775, .70], gelap: [.27, .28, .31], bata: [.72, .36, .27] };
  const TEMA = [
    { id: 'dermaga', nama: 'Dermaga', ket: 'Siang terik di antara peti kemas', L: 21, atap: 8.5, matahari: [.52, .62, .42], sinar: [1.42, 1.28, 1.04], langit: [[.40, .62, .86], [.80, .87, .90], [.97, .92, .82]], kabut: [.86, .87, .86, .0085], awan: .55, ambang: [.60, .68, .80] },
    { id: 'gudang', nama: 'Gudang Malam', ket: 'Lorong keramik, lampu dermaga', L: 19, atap: 8, matahari: [-.42, .72, .38], sinar: [.50, .60, .86], langit: [[.025, .04, .10], [.07, .10, .21], [.20, .19, .27]], kabut: [.075, .095, .17, .011], awan: .25, ambang: [.22, .27, .42], malam: 1 }
  ];

  // ---------- perakit ----------
  function rakit(t) {
    const kotak = [], lampu = [], L = t.L; // kotak = { a: [6 angka], m: miring, b: bahan, w: warna, hias: tanpa tabrakan, cat: skala tekstur }
    const K = (x0, y0, z0, x1, y1, z1, b, w, o = {}) => { kotak.push({ a: [Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)], m: 0, b, w, ...o }); };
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
    const lampuku = (x, y, z, w = [1, .8, .5], r = 9) => lampu.push({ p: [x, y, z], w, r });
    (t.id === 'dermaga' ? dermaga : gudang)({ K, dua, peti, kemas, lorong, pagar, lampu: lampuku, L, t });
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
  return { TEMA, B, W, ambil };
})();
if (typeof module !== 'undefined') module.exports = Peta;
