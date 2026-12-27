// Tiga arena. Ditulis separuh, separuhnya lagi hasil putaran 180 derajat supaya adil. Arena baru: tambah satu fungsi di ISI dan satu baris di TEMA.
// kotak = badan yang bisa ditabrak [x0 y0 z0 x1 y1 z1 miring]; rupa = yang digambar (js/susun.js). Bahan (m) dijelaskan di shader js/gl.js.
const Peta = (() => {
  const B = { polos: 0, jendela: 1, bata: 2, aspal: 3, semen: 4, rumput: 5, batu: 6, logam: 7, air: 8, atap: 9, papan: 10, kayu: 11, salju: 12, daun: 13, trotoar: 14, kaca: 15 };
  const TEMA = [
    { id: 'kota', nama: 'Simpang Senja', ket: 'Atap, rel gantung, dan jalan raya', L: 44, langit: [[.16, .24, .50], [.98, .60, .40], [1, .78, .46]], matahari: [-.62, .42, -.55], sinar: [1.95, 1.32, .86], ambang: [.42, .46, .66], pantul: [.34, .25, .22], kabut: [.90, .56, .44, .0075], malam: .55, musik: 'mus_kota' },
    { id: 'candi', nama: 'Candi Rimba', ket: 'Undakan batu dan pohon raksasa', L: 42, langit: [[.20, .48, .78], [.76, .90, .86], [1, .96, .78]], matahari: [.50, .74, .38], sinar: [1.85, 1.68, 1.28], ambang: [.42, .56, .60], pantul: [.26, .32, .18], kabut: [.62, .80, .74, .0085], malam: 0, musik: 'mus_candi' },
    { id: 'salju', nama: 'Stasiun Kutub', ket: 'Observatorium, landasan, dan tebing es', L: 42, langit: [[.10, .18, .42], [.70, .74, .92], [1, .80, .74]], matahari: [.66, .36, -.52], sinar: [1.50, 1.18, 1.06], ambang: [.50, .58, .82], pantul: [.36, .42, .55], kabut: [.70, .76, .92, .0095], malam: .35, musik: 'mus_salju' }
  ];
  function perakit() {
    const kotak = [], rupa = [], muncul = [], obat = [], pegas = []; let kembar = true;
    const taruh = (o, tabrak) => { const putar = q => ({ ...q, x0: -q.x1, x1: -q.x0, z0: -q.z1, z1: -q.z0, mir: q.mir ? [0, 2, 1, 4, 3][q.mir] : 0, mk: q.mk ? [0, 2, 1, 4, 3][q.mk] : 0, balik: 1 }); for (const q of kembar ? [o, putar(o)] : [o]) { if (tabrak) kotak.push([q.x0, q.y0, q.z0, q.x1, q.y1, q.z1, q.mir || 0]); if (!q.gaib) rupa.push(q); } };
    const P = {
      sekali(f) { kembar = false; f(); kembar = true; },
      // kotak biasa: pusat x z, lebar, dalam, y bawah, y atas
      k(x, z, w, d, y0, y1, m, c, o = {}) { taruh({ b: 'kotak', x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, m, c, ...o }, !o.semu); },
      gaib(x, z, w, d, y0, y1) { P.k(x, z, w, d, y0, y1, 0, 0, { gaib: 1 }); },
      // bidang miring: arah 1 +x, 2 -x, 3 +z, 4 -z = arah menanjak
      miring(x, z, w, d, y0, y1, ke, m, c, o = {}) { taruh({ b: 'kotak', x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, m, c, mir: ke, ...o }, true); },
      tabung(x, z, r, y0, y1, m, c, o = {}) { taruh({ b: 'tabung', x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, m, c, r2: 1, n: 14, ...o, gaibnya: 0 }, false); if (!o.semu) { const q = r * .82; P.gaib(x, z, q * 2, q * 2, y0, y1); } },
      bola(x, z, r, y, ry, m, c, o = {}) { taruh({ b: 'bola', x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: y - ry, y1: y + ry, m, c, ...o }, false); },
      muncul(x, y, z, yaw) { muncul.push([x, y, z, yaw]); if (kembar) muncul.push([-x, y, -z, yaw + Math.PI]); },
      obat(x, y, z) { obat.push([x, y, z]); if (kembar && (x || z)) obat.push([-x, y, -z]); },
      // papan pegas melempar ke titik tujuan
      pegas(x, y, z, tx, ty, tz) { const g = 23, h = Math.max(ty - y, 0) + 3.2, vy = Math.sqrt(2 * g * h), t = vy / g + Math.sqrt(2 * (h - (ty - y)) / (g * 1.1)); const u = [x, y, z, (tx - x) / t, vy, (tz - z) / t, tx, ty, tz]; pegas.push(u); if (kembar) pegas.push([-x, y, -z, -u[3], vy, -u[5], -tx, ty, -tz]); P.k(x, z, 2.5, 2.5, y - .2, y + .1, B.logam, [.95, .72, .18], { semu: 1, pegas: 1 }); P.k(x, z, 1.7, 1.7, y + .1, y + .16, B.papan, [1, .86, .35], { semu: 1 }); }
    }; return { P, kotak, rupa, muncul, obat, pegas };
  }
  const batas = (P, L, y = 60) => P.sekali(() => { for (const s of [-1, 1]) { P.gaib(s * (L + 2), 0, 4, L * 2 + 8, -4, y); P.gaib(0, s * (L + 2), L * 2 + 8, 4, -4, y); } });

  const ISI = {
    kota(P, L) {
      const C = { bata: [.62, .30, .22], krem: [.80, .68, .54], biru: [.30, .42, .56], abu: [.52, .52, .56], tua: [.22, .24, .30], putih: [.86, .83, .78], hijau: [.30, .52, .44], kuning: [.96, .70, .22], merah: [.78, .22, .18] };
      P.sekali(() => { P.k(0, 0, 220, 220, -4, 0, B.aspal, [.24, .24, .28]); });
      // trotoar empat blok
      P.k(26, -26, 36, 36, 0, .22, B.trotoar, [.58, .54, .52]); P.k(26, 26, 36, 36, 0, .22, B.trotoar, [.58, .54, .52]);
      // blok menara: podium yang atapnya bisa dipijak, menara di sudutnya
      P.k(29, -29, 24, 24, .2, 6.6, B.jendela, C.krem, { lt: 3.2, pit: 1 }); P.k(29, -29, 24.8, 24.8, 6.3, 6.85, B.semen, C.putih); P.k(33, -33, 14, 14, 6.6, 26, B.jendela, C.biru, { lt: 3.2, kc: 1 }); P.k(33, -33, 14.8, 14.8, 25.6, 26.4, B.semen, C.tua);
      P.k(36, -36, 5, 5, 26.4, 29.4, B.semen, C.abu); P.tabung(30, -36, 1.5, 26.4, 29.6, B.kayu, [.48, .30, .20]); P.tabung(30, -36, 1.7, 29.6, 31, B.atap, C.tua, { r2: .05, semu: 1 });
      P.miring(14.6, -31, 4.8, 13, .2, 6.85, 4, B.trotoar, [.66, .60, .56]); P.k(14.6, -39.2, 4.8, 3.6, .2, 6.85, B.bata, C.bata);
      P.k(22, -24, 3, 2, 6.85, 8.1, B.logam, C.abu); P.k(24.4, -36, 2, 5, 6.85, 8.3, B.logam, C.abu); P.k(20, -34, 1.6, 6, 6.85, 7.7, B.kayu, [.42, .62, .34], { semu: 0 }); P.k(20, -34, 1.2, 5.6, 7.7, 8.5, B.daun, [.24, .46, .20], { semu: 1 });
      // papan iklan di tepi podium
      P.k(17.4, -20.4, .5, 7.4, 8.4, 12.4, B.papan, [.95, .36, .22], { iklan: 1 }); for (const z of [-23, -18]) P.k(17.6, z, .3, .3, 6.85, 8.4, B.logam, C.tua, { semu: 1 });
      // blok rendah: lantai bawah terbuka, atapnya disambung jembatan
      for (const [x, z] of [[14.2, 12.2], [24.8, 12.2], [14.2, 22.8], [24.8, 22.8]]) P.k(x, z, 1.4, 1.4, .2, 4.4, B.bata, C.bata); P.k(19.5, 17.5, 3.4, 3.4, .2, 4.4, B.semen, C.abu);
      P.k(19.5, 17.5, 13, 13, 4.4, 10.6, B.jendela, C.bata, { lt: 3.1, pit: 1 }); P.k(19.5, 17.5, 13.8, 13.8, 10.3, 10.9, B.semen, C.putih); P.k(22.5, 20.5, 4, 4, 10.9, 13.4, B.semen, C.krem); P.k(16, 21, 2, 2.4, 10.9, 12, B.logam, C.abu);
      P.k(35, 33, 15, 17, .2, 15.4, B.jendela, C.hijau, { lt: 3.3, pit: 1 }); P.k(35, 33, 15.8, 17.8, 15.1, 15.7, B.semen, C.putih); P.k(38, 38, 5, 4, 15.7, 18.4, B.semen, C.abu); P.k(30.6, 37.6, 3, 2, 15.7, 16.9, B.logam, C.abu);
      P.k(28.4, 23.6, 5, 3, 10.4, 10.9, B.logam, C.abu); P.miring(30.6, 26.4, 3, 5.2, 10.9, 13.2, 3, B.logam, C.abu); P.k(30.6, 30, 3.6, 2.2, 12.6, 13.2, B.logam, C.abu, { semu: 1 });
      // derek di atap: lengannya menjulur ke tengah, tempat bagus untuk benang
      P.k(33, 28, 1.7, 1.7, 15.7, 31, B.logam, C.kuning, { rangka: 1 }); P.k(20, 28, 34, 1.3, 29.2, 30.6, B.logam, C.kuning, { rangka: 1 }); P.k(36, 28, 3, 2.4, 27.6, 30.2, B.semen, C.abu); P.k(6, 28, .16, .16, 22, 29.2, B.polos, [.1, .1, .1], { semu: 1 }); P.k(6, 28, 3.4, 1.4, 20.6, 22, B.logam, C.merah);
      // rel gantung melintasi arena
      P.sekali(() => { P.k(0, 0, L * 2, 3.4, 11.2, 12.4, B.semen, [.70, .66, .64]); for (const s of [-1, 1]) { P.k(0, s * 1.45, L * 2, .3, 12.4, 12.8, B.logam, C.abu, { semu: 1 }); P.k(s * 15, 0, 1.8, 2.2, 0, 11.2, B.semen, [.62, .60, .60]); P.k(s * 34, 0, 1.8, 2.2, 0, 11.2, B.semen, [.62, .60, .60]); }
        // tugu tengah
        P.tabung(0, 0, 4.4, 0, .9, B.batu, [.70, .66, .62], { n: 20 }); P.tabung(0, 0, 2.1, .9, 2.4, B.batu, [.78, .74, .68], { n: 16 }); P.tabung(0, 0, 1.15, 2.4, 8, B.logam, [.86, .62, .28], { r2: .55, n: 10 }); P.bola(0, 0, 1.15, 8.7, 1.15, B.logam, [.96, .72, .32]); });
      P.k(31, 0, 11, 2.6, 13.1, 16.1, B.logam, [.86, .30, .22], { kereta: 1 }); P.k(31, 0, 10.4, 2.7, 14.3, 15.4, B.kaca, [.10, .14, .20], { semu: 1 });
      // kendaraan dan tameng jalan
      const mobil = (x, z, x4, c) => { const [w, d] = x4 ? [4.3, 1.9] : [1.9, 4.3]; P.k(x, z, w, d, .3, 1.05, B.logam, c); P.k(x, z, w * .62, d * .62 + (x4 ? .5 : 0), 1.05, 1.62, B.kaca, [.12, .16, .22]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.k(x + a * (x4 ? 1.35 : .85), z + b * (x4 ? .85 : 1.35), x4 ? .66 : .24, x4 ? .24 : .66, 0, .66, B.polos, [.07, .07, .08], { semu: 1 }); };
      mobil(9.8, -4.4, 1, C.merah); mobil(24, 4.6, 1, C.putih); mobil(4.4, -17, 0, C.biru); mobil(-4.6, -33, 0, C.kuning);
      P.k(4.2, 30, 2.7, 9.6, .5, 3.3, B.logam, [.90, .54, .18]); P.k(4.2, 30, 2.8, 8.6, 1.9, 2.8, B.kaca, [.10, .14, .20], { semu: 1 }); for (const z of [26.8, 33]) P.k(4.2, z, 2.76, 1, 0, .95, B.polos, [.07, .07, .08], { semu: 1 });
      P.k(10.4, 8.4, 2.6, 1.3, .2, 1.3, B.kayu, [.70, .30, .16]); P.k(10.4, 8.4, 3, 1.9, 2.5, 2.7, B.papan, [.96, .74, .26], { semu: 1 }); for (const a of [-1, 1]) P.k(10.4 + a * 1.25, 8.4, .1, .1, 1.3, 2.5, B.kayu, [.4, .26, .16], { semu: 1 });
      for (const [x, z, w, d] of [[9, -11, 3.6, .7], [30, -10.4, .7, 3.6], [11, 33, 3, 3], [33.6, 10.4, 4, 1.2]]) { P.k(x, z, w, d, 0, 1.15, B.semen, [.74, .70, .66]); if (w === 3) P.bola(x, z, 1.9, 2.4, 1.6, B.daun, [.26, .46, .22]); }
      for (const [x, z] of [[8.8, 14], [8.8, -24], [22, -8.6], [36, 8.6]]) { P.k(x, z, .18, .18, 0, 6.2, B.logam, C.tua, { semu: 1 }); P.k(x > 20 ? x : x - .8, x > 20 ? z - .8 * Math.sign(z) * -1 : z, x > 20 ? .3 : 1.7, x > 20 ? 1.7 : .3, 6.1, 6.3, B.papan, [1, .86, .56], { semu: 1 }); }
      P.pegas(8.8, 0, -27.5, 5.4, 0, -8); P.pegas(-30, 0, 5.6, -22, 12.4, 0); P.pegas(27.4, .22, 10, 22, 10.9, 14); P.pegas(22, 6.85, -38.4, 28.4, 26.4, -31); P.pegas(25.4, .22, 38, 30, 15.7, 34.6);
      P.muncul(26, 6.85, -20, -2.4); P.muncul(38, .22, 21, -1.2); P.muncul(4.6, 0, 39, 0); P.muncul(18, .22, -12, -1.9); P.obat(19.5, .22, 14.4); P.obat(0, 12.4, 0); P.obat(35, .22, -13);
      latarKota(P, L);
    },
    candi(P, L) {
      const S = [.62, .60, .52], T = [.50, .50, .44], M = [.44, .52, .34], K = [.42, .28, .18];
      P.sekali(() => { P.k(0, 0, 240, 240, -4, 0, B.rumput, [.30, .46, .20]); P.k(0, 0, 27, 27, 0, 3, B.batu, S); P.k(0, 0, 20.5, 20.5, 3, 6, B.batu, S); P.k(0, 0, 14, 14, 6, 9, B.batu, T); P.k(0, 0, 27.6, 27.6, 2.7, 3.05, B.batu, M); P.k(0, 0, 21, 21, 5.7, 6.05, B.batu, M); P.k(0, 0, 14.6, 14.6, 8.7, 9.05, B.batu, M); P.k(0, 0, 9.4, 9.4, 13.2, 14.4, B.batu, S); P.k(0, 0, 7, 7, 14.4, 16, B.batu, T); P.k(0, 0, 4, 4, 16, 18.4, B.batu, S); P.tabung(0, 0, .9, 18.4, 21, B.logam, [.92, .72, .30], { r2: .1, semu: 1 }); P.tabung(0, 0, 1.4, 9.05, 10, B.batu, [.74, .70, .58], { n: 12 }); });
      for (const [x, z] of [[3.7, 3.7], [3.7, -3.7]]) P.k(x, z, 1.3, 1.3, 9.05, 13.2, B.batu, S);
      P.miring(14.6, 0, 15.2, 5, 0, 9.05, 2, B.trotoar, [.68, .66, .58]); P.miring(0, 14.6, 5, 15.2, 0, 9.05, 4, B.trotoar, [.68, .66, .58]); for (const s of [-1, 1]) { P.k(21, s * 3.2, 2, 1.3, 0, 2.6, B.batu, T); P.bola(21, s * 3.2, .8, 3.2, .8, B.batu, S); P.k(s * 3.2, 21, 1.3, 2, 0, 2.6, B.batu, T); P.bola(s * 3.2, 21, .8, 3.2, .8, B.batu, S); }
      // pohon raksasa, tiap batangnya punya panggung kayu di ketinggian 11
      const pohon = (x, z, r, t, pg) => { P.tabung(x, z, r, 0, t, B.kayu, K, { r2: .72, n: 12 }); for (const [a, b] of [[1, .4], [-.7, .9], [-.3, -1]]) P.k(x + a * r * 1.1, z + b * r * 1.1, r * .9, r * .9, 0, 1.5, B.kayu, K, { semu: 1 }); if (pg) { P.k(x, z, 8, 8, 10.6, 11, B.kayu, [.58, .42, .26]); for (const [a, b] of [[3.6, 3.6], [-3.6, 3.6], [3.6, -3.6], [-3.6, -3.6]]) P.k(x + a, z + b, .25, .25, 11, 12, B.kayu, K, { semu: 1 }); } P.bola(x, z, 7.4, t + 1.4, 3.4, B.daun, [.24, .46, .18]); P.bola(x + 4.6, z + 2.2, 4.8, t - .6, 2.6, B.daun, [.30, .52, .20]); P.bola(x - 3.8, z - 3.4, 5, t + .2, 2.7, B.daun, [.20, .42, .18]); };
      pohon(30, -28, 1.9, 24, 1); pohon(31, 9, 1.8, 22, 1); pohon(9, 32, 1.8, 23, 1); P.k(30.5, -9.5, 2.6, 29, 10.6, 11, B.kayu, [.54, .38, .24]); P.k(20.5, 24.2, 2.6, 14, 10.6, 11, B.kayu, [.54, .38, .24]); P.k(26.4, 18.5, 9.4, 2.6, 10.6, 11, B.kayu, [.54, .38, .24]); P.k(16, 32, 6.4, 2.6, 10.6, 11, B.kayu, [.54, .38, .24]);
      P.k(8, -29, 26, 2.6, 10.6, 11, B.kayu, [.54, .38, .24], { semu: 0 }); P.k(-5, -29, .5, .5, 0, 10.6, B.kayu, K); 
      // reruntuhan
      for (const [x, z, h] of [[16, -17, 7.5], [22, -17, 4.2], [16, -23, 5.6], [35, 24, 6.4], [35, 30, 3.4], [29, 33, 7.2]]) { P.k(x, z, 2, 2, 0, .8, B.batu, T); P.tabung(x, z, .78, .8, h, B.batu, S, { n: 10 }); P.k(x, z, 2, 2, h, h + .7, B.batu, T); }
      P.k(19, -17, 8, 1.6, 8.2, 9.2, B.batu, S, { semu: 1 }); P.k(12, -34, 9, 1.4, 0, 3.6, B.batu, S); P.k(17.2, -36.4, 1.4, 6, 0, 2.2, B.batu, S); P.k(37, -8, 1.6, 9, 0, 4.2, B.batu, S); P.k(24, 30, 5, 1.4, 0, 1.3, B.batu, T); P.k(38, 38, 6, 6, 0, 5.4, B.batu, T); P.k(33.4, 38.4, 3.4, 5, 0, 2.7, B.batu, S);
      // kepala batu raksasa
      P.k(-24, -14, 5.4, 5, 0, 6.2, B.batu, [.56, .56, .48]); P.k(-21.2, -14, .9, 1.4, 2.4, 4.4, B.batu, S, { semu: 1 }); for (const s of [-1, 1]) P.k(-21.2, -14 + s * 1.4, .4, 1, 4.2, 4.8, B.polos, [.12, .13, .10], { semu: 1 }); P.k(-21.2, -14, .4, 2.6, 1.2, 1.7, B.polos, [.12, .13, .10], { semu: 1 }); P.k(-24, -14, 6, 5.6, 6.2, 7.2, B.daun, [.34, .50, .24]);
      // sungai dangkal
      P.k(27, 0, 3.4, 24, 0, .03, B.air, [.18, .44, .46], { semu: 1 }); for (const z of [-7, 7]) P.k(27, z, 1.6, 1.6, 0, .5, B.batu, M);
      for (const [x, z] of [[24, -36], [38, -18], [12, 24], [22, 12], [38, 17], [6, -24]]) { P.bola(x, z, 1.5, .8, 1.1, B.daun, [.26, .50, .22]); P.bola(x + 1, z + .7, 1, .6, .8, B.daun, [.32, .56, .24]); }
      P.pegas(23.6, 0, -28.6, 27.6, 11, -30.6); P.pegas(33.8, 0, 2.6, 32.6, 11, 6.8); P.pegas(15, 0, 27.8, 11.6, 11, 30); P.pegas(9.8, 3.05, 11.6, 3.4, 14.4, 2.2); P.pegas(0, 0, -33, -1, 11, -29);
      P.muncul(36, 0, -34, -2.4); P.muncul(37, 0, 6, -1.6); P.muncul(20, 0, 36, -.5); P.muncul(12, 0, -28, -.4); P.obat(0, 9.05, 2.4); P.obat(33, 0, 27); P.obat(31, 11, 11.8); latarRimba(P, L);
    },
    salju(P, L) {
      const S = [.88, .92, .98], A = [.62, .68, .76], T = [.26, .32, .42], O = [.92, .44, .20], E = [.62, .82, .94];
      P.sekali(() => { P.k(0, 0, 240, 240, -4, 0, B.salju, [.86, .90, .97]);
        // observatorium tengah
        P.k(0, 0, 17, 17, 0, 6, B.logam, A, { panel: 1 }); P.k(0, 0, 17.8, 17.8, 5.7, 6.3, B.logam, T); P.tabung(0, 0, 6, 6.3, 8.6, B.logam, [.82, .84, .88], { n: 24 }); P.bola(0, 0, 5.8, 8.6, 5.4, B.logam, [.92, .93, .96], { n: 20 }); P.gaib(0, 0, 7, 7, 8.6, 12.6); P.k(0, -4.6, 1.5, 3, 9, 14.6, B.polos, [.08, .10, .16], { semu: 1 }); });
      P.k(8.7, 0, .4, 3.4, 0, 3.6, B.kaca, [.14, .24, .34], { semu: 1 }); P.k(8.7, 0, .5, 4.4, 3.6, 4.1, B.papan, [.55, .85, 1], { semu: 1 }); P.miring(-6, 13.4, 4, 9.6, 0, 6.3, 4, B.logam, A); P.k(0, 8.6, 10, .3, 4.4, 5, B.papan, [1, .62, .30], { semu: 1 });
      // landasan bertiang
      P.k(27, -25, 17, 17, 6.2, 7, B.logam, [.46, .52, .60], { panel: 1 }); for (const a of [-7, 7]) for (const b of [-7, 7]) P.k(27 + a, -25 + b, 1.2, 1.2, 0, 6.2, B.logam, T); P.tabung(27, -25, 5.4, 7, 7.04, B.papan, [.96, .82, .40], { semu: 1, n: 28 }); P.tabung(27, -25, 4.8, 7.04, 7.07, B.logam, [.46, .52, .60], { semu: 1, n: 28 }); P.miring(13.4, -30, 10.4, 4, 0, 7, 1, B.logam, A); P.k(33.6, -31.6, 2.6, 2.6, 7, 9.4, B.logam, O); P.k(21, -19.4, 3.6, 1, 7, 8.2, B.logam, O);
      P.k(14.6, -13.8, 13, 2.8, 6, 6.35, B.logam, A, { rangka: 1 }); P.k(20, -15.4, 2.8, 2.4, 6.3, 6.9, B.logam, A);
      // tebing es berundak
      P.k(33, 27, 17, 13, 0, 4.4, B.salju, E, { es: 1 }); P.k(36, 31, 11, 13, 4.4, 9.4, B.salju, E, { es: 1 }); P.k(38, 35, 7, 9, 9.4, 15, B.salju, E, { es: 1 }); P.miring(21.4, 29, 6.4, 5, 0, 4.4, 1, B.salju, S); P.miring(27.4, 33, 6, 4, 4.4, 9.4, 1, B.salju, S, { semu: 0 }); P.k(20, 38, 5, 5, 0, 6.8, B.salju, E, { es: 1 }); P.k(12, 37.6, 4, 3.4, 0, 3, B.salju, E, { es: 1 });
      // menara pemancar dan kabel
      P.k(14, 22, 2.4, 2.4, 0, 27, B.logam, O, { rangka: 1 }); P.k(14, 22, 7, 7, 13.4, 14, B.logam, A); P.bola(14, 22, 1.2, 28, 1.2, B.papan, [1, .42, .30]); P.k(14, 22, 5, .4, 22, 22.4, B.logam, T); P.k(31, 2, 2.2, 2.2, 0, 21, B.logam, O, { rangka: 1 }); P.k(31, 2, 9, 3, 17, 17.6, B.logam, A); P.k(31, -9, .14, 20, 17.2, 17.4, B.polos, [.08, .08, .10], { semu: 1 });
      // piringan antena
      P.k(39, -6, 3, 3, 0, 4, B.logam, A); P.tabung(39, -6, 1, 4, 5.6, B.logam, T, { semu: 1 }); P.bola(39, -6, 3.6, 7, 1.4, B.logam, [.92, .93, .96], { semu: 1 });
      // peti kemas dan kendaraan salju
      P.k(22, 9.6, 6.4, 2.7, 0, 2.8, B.logam, O, { panel: 1 }); P.k(24.6, 13, 2.7, 6.4, 0, 2.8, B.logam, [.28, .46, .60], { panel: 1 }); P.k(23.4, 10.4, 6.4, 2.7, 2.8, 5.6, B.logam, [.84, .80, .72], { panel: 1 }); P.k(13, -24, 4.4, 2.4, .5, 1.9, B.logam, [.90, .60, .18]); P.k(12.2, -24, 2.2, 2.2, 1.9, 3, B.kaca, [.12, .18, .26]); for (const s of [-1, 1]) P.k(13, -24 + s * 1.05, 4.7, .6, 0, .9, B.polos, [.09, .09, .11], { semu: 1 });
      P.k(35, 13, 9, 1.2, 0, 1.4, B.salju, S); P.k(8, -18, 1.2, 5, 0, 1.3, B.salju, S); P.k(-13, -9, 5, 1.3, 0, 1.5, B.salju, S); P.k(4, -34, 7, 5, 0, 3.4, B.logam, [.72, .30, .22], { panel: 1 }); P.k(4, -34, 7.8, 5.8, 3.4, 3.9, B.salju, S); P.k(38, -38, 7, 7, 0, 12, B.salju, E, { es: 1 });
      P.pegas(20, 0, -10.6, 24, 7, -20); P.pegas(9.6, 0, 26.4, 12.2, 14, 20.4); P.pegas(35.4, 0, 5.6, 33.6, 17.6, 2.6); P.pegas(6.6, 6.3, -6.6, 1.6, 12.8, -1.4); P.pegas(29, 4.4, 23, 34, 9.4, 27.6);
      P.muncul(30, 7, -27, -2.4); P.muncul(37, 0, 18, -1.8); P.muncul(5, 0, 39, 0); P.muncul(20, 0, 3.6, -1.2); P.obat(0, 6.3, 7.4); P.obat(27, 0, -25); P.obat(36, 9.4, 28); latarSalju(P, L);
    }
  };
  // Pemandangan di luar batas: hanya digambar
  function latarKota(P, L) { const r = Aturan.acakan(77), W = [[.62, .46, .42], [.40, .44, .56], [.54, .50, .56], [.72, .58, .48], [.34, .36, .48]]; P.sekali(() => { for (let k = 0; k < 46; k++) { const s = k % 4, a = -72 + (k >> 2) * 13 + r() * 4, j = L + 11 + r() * 8 + (k % 3) * 9, h = 11 + r() * 34, x = s < 2 ? (s ? 1 : -1) * j : a, z = s < 2 ? a : (s === 2 ? 1 : -1) * j; P.k(x, z, 9 + r() * 4, 9 + r() * 4, 0, h, B.jendela, W[k % 5], { semu: 1, jauh: 1, lt: 3.4 }); } }); }
  function latarRimba(P, L) { const r = Aturan.acakan(31); P.sekali(() => { for (let k = 0; k < 52; k++) { const a = k / 52 * 6.283 + r() * .1, j = L * 1.32 + r() * 22, x = Math.cos(a) * j, z = Math.sin(a) * j, h = 9 + r() * 15; if (Math.max(Math.abs(x), Math.abs(z)) < L + 7) continue; P.tabung(x, z, 1.1, 0, h, B.kayu, [.38, .26, .17], { semu: 1, n: 6, jauh: 1 }); P.bola(x, z, 6 + r() * 3, h + 1, 4 + r() * 2, B.daun, [.18 + r() * .1, .40 + r() * .1, .18], { jauh: 1, n: 8 }); } for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + .4, j = 128 + r() * 26; P.tabung(Math.cos(a) * j, Math.sin(a) * j, 34 + r() * 16, -2, 24 + r() * 28, B.batu, [.40, .52, .44], { semu: 1, r2: .3, n: 9, jauh: 1 }); } }); }
  function latarSalju(P, L) { const r = Aturan.acakan(53); P.sekali(() => { for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283 + r() * .1, j = 70 + r() * 60; P.tabung(Math.cos(a) * j, Math.sin(a) * j, 13 + r() * 15, -2, 16 + r() * 40, B.salju, [.70, .78, .92], { semu: 1, r2: .08, n: 7, jauh: 1, es: 1 }); } for (let k = 0; k < 30; k++) { const s = k % 4, a = -48 + r() * 96, j = L + 4 + r() * 8, x = s < 2 ? (s ? 1 : -1) * j : a, z = s < 2 ? a : (s === 2 ? 1 : -1) * j; P.k(x, z, 6 + r() * 6, 6 + r() * 6, 0, 3 + r() * 9, B.salju, [.72, .82, .94], { semu: 1, jauh: 1, es: 1 }); } }); }

  const simpanan = []; function ambil(n) { if (simpanan[n]) return simpanan[n]; const t = { ...TEMA[n], n }, R = perakit(); batas(R.P, t.L); ISI[t.id](R.P, t.L); Object.assign(t, { kotak: R.kotak, rupa: R.rupa, muncul: R.muncul, obat: R.obat, pegas: R.pegas }); const W = Aturan.dunia(t); W.n = n; return simpanan[n] = W; }
  return { B, TEMA, ambil };
})();
if (typeof module !== 'undefined') module.exports = Peta;
