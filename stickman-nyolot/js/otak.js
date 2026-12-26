// Pemilih langkah yang mencoba dulu di salinan duel. Dasarnya Bot; tiap langkah beberapa gerakan lain dimainkan LIHAT langkah ke depan, dan dipakai kalau hasilnya lebih untung.
// Hanya menghasilkan tombol, jadi aman untuk duel online. Tidak ada halaman atau waktu nyata di sini.
const Otak = (() => {
  const T = typeof Tarung !== 'undefined' ? Tarung : require('./tarung.js'), B = typeof Bot !== 'undefined' ? Bot : require('./bot.js'), { IN, ST, W } = T;
  const DASAR = { ...B.TINGKAT[3], reaksi: 0, tangkis: .8, jaga: .03, hindar: .17, serang: .75, lanjut: 1, jurus: 1, naik: .45, ulti: 1, jeda: 5, bangun: 1, goyang: 2, pas: true };
  const O = { LIHAT: 40, COBA: 4, ULANG: 1, TIPIS: 12 }; // COBA = gerakan yang dicoba tiap langkah, TIPIS = selisih paling kecil supaya pindah dari gerakan dasar
  // tunda = berapa langkah tombolku baru berlaku (online)
  const buat = (seed, tunda = 0) => { const b = B.buat(3, seed); b.L = { ...DASAR, awal: tunda }; const m = B.buat(3, seed + 9); m.L = { ...B.TINGKAT[3], reaksi: 4 }; return { b, m, tunda, antre: Array(tunda).fill(0), rencana: [], putar: 0 }; };
  const salinB = b => ({ ...b, riw: b.riw.slice(), jad: b.jad && { ...b.jad }, hafal: { ...b.hafal } });
  const nilai = (S, i, H, r) => { const f = S.P[i], o = S.P[1 - i], bola = q => q.b[0] + q.b[1] + q.b[2]; return (f.hp - H[i]) - (o.hp - H[1 - i]) + (S.mg[i] - r[i] - S.mg[1 - i] + r[1 - i]) * 600 + (f.un ? 170 : 0) - (o.un ? 170 : 0) + (f.ul - o.ul) * .5 + (bola(f) - bola(o)) * 3 + (f.tg - o.tg) * .15 + (o.st === ST.GOYAH ? 45 : 0) - (f.st === ST.GOYAH ? 45 : 0) + (o.cb - f.cb) * 3 + (f.np - o.np) * .04; };
  // Memainkan satu rencana (deret tombol, null = gerakan dasar) di salinan
  function main(q, S0, i, R) {
    let v = 0; for (let u = 0; u < O.ULANG; u++) { const S = T.salin(S0), b = salinB(q.b), m = salinB(q.m), H = S.P.map(f => f.hp), r = S.mg.slice(); m.r = (m.r + u * 7919) | 0 || 3; const A = q.antre.slice(); for (let n = 0; n < O.LIHAT && S.fs === 1 && S.as !== 1; n++) { let a = B.pikir(b, S, i); if (R && n < R.length) { a = R[n]; b.sisa = 0; b.jad = null; b.tahan = 0; } A.push(a); a = A.shift(); const l = B.pikir(m, S, 1 - i); T.langkah(S, i ? l : a, i ? a : l); } v += nilai(S, i, H, r); } return v / O.ULANG;
  }
  const deret = (bit, lama = 3, dulu = 0) => [...Array(dulu).fill(0), ...Array(lama).fill(bit), 0, 0];
  function pilihan(S, i) {
    const f = S.P[i], o = S.P[1 - i], ke = o.x > f.x ? IN.KANAN : IN.KIRI, balik = ke ^ 3, P = [deret(IN.TAHAN, 12), deret(IN.HINDAR | balik), deret(IN.HINDAR | ke), deret(IN.SERANG), deret(IN.TAHAN, 12, 2), deret(IN.TAHAN, 12, 4), deret(IN.TAHAN, 12, 7), deret(IN.SERANG | IN.ATAS), deret(IN.SERANG | balik), deret(IN.SERANG | ke), deret(balik, 12), deret(ke, 10), deret(IN.LOMPAT | balik), deret(IN.TAHAN, 34)];
    [IN.J1, IN.J2, IN.J3].forEach((x, c) => { if (f.b[c] || f.sk > 0) P.push(deret(x)); }); if (f.ul >= 100) P.push(deret(IN.ULTI)); return P;
  }
  const MATI = new Set([ST.TERBANG, ST.KENA, ST.KUNCI, ST.KO, ST.MENANG, ST.GOYAH, ST.BANGUN]);
  function pikir(q, S, i) {
    const f = S.P[i]; B.pikir(q.m, S, 1 - i); let a; if (S.fs !== 1 || S.as === 1 || S.fk > 0 || f.un || S.P[1 - i].un || MATI.has(f.st)) { q.rencana = []; a = B.pikir(q.b, S, i); }
    else {
      const P = pilihan(S, i), pas = q.rencana.length ? q.rencana : null; let baik = main(q, S, i, pas) + O.TIPIS, R = pas; for (let n = 0; n < O.COBA; n++) { const c = P[q.putar++ % P.length], v = main(q, S, i, c); if (v > baik) { baik = v; R = c; } }
      a = B.pikir(q.b, S, i); if (R) { a = R[0]; q.rencana = R.slice(1); q.b.sisa = 0; q.b.jad = null; q.b.tahan = 0; } else q.rencana = [];
    }
    if (q.tunda) { q.antre.push(a); q.antre.shift(); } return a;
  }
  // Tombol yang ditekan sendiri tetap dicatat, supaya hitungan tundanya tidak meleset
  const lewat = (q, a) => { q.rencana = []; q.b.sisa = 0; q.b.jad = null; if (q.tunda) { q.antre.push(a); q.antre.shift(); } };
  return { buat, pikir, lewat, O };
})();
if (typeof module !== 'undefined') module.exports = Otak;
