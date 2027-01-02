// Lawan bot. Hanya menghasilkan tombol, sama seperti pemain, jadi tidak bisa curang. Ia melihat lawannya terlambat sekian langkah (reaksi).
const Bot = (() => {
  const T = typeof Laga !== 'undefined' ? Laga : require('./laga.js'), { IN, ST, LIST, W, PL, K, ARAH, selisih, bisaBangkit } = T, { min, max, abs, round, hypot } = Math;
  // aba = lama kilat aba-aba sebelum serangannya keluar, reaksi = telat melihat (langkah), ganti = peluang kabur dari kombo, isi = suka mengisi cakra, kuat = peluang memakai jurus kuat
  const TINGKAT = [
    { nama: 'Kroco', aba: 22, ketuk: 3.6, reaksi: 24, tangkis: .04, jaga: .12, hindar: .03, serang: .34, lanjut: .60, jurus: .28, kuat: .15, naik: .06, ulti: .25, jeda: 28, bangun: .1, ganti: .04, isi: .5, terjang: .06 },
    { nama: 'Preman', aba: 15, ketuk: 5, reaksi: 18, tangkis: .10, jaga: .22, hindar: .08, serang: .5, lanjut: .78, jurus: .45, kuat: .3, naik: .18, ulti: .5, jeda: 18, bangun: .35, ganti: .12, isi: .6, terjang: .14 },
    { nama: 'Pendekar', aba: 9, ketuk: 6.3, reaksi: 13, tangkis: .20, jaga: .26, hindar: .12, serang: .66, lanjut: .92, jurus: .65, kuat: .5, naik: .34, ulti: .8, jeda: 11, bangun: .6, ganti: .24, isi: .7, terjang: .24 },
    { nama: 'Suhu', aba: 4, ketuk: 7.6, reaksi: 9, tangkis: .34, jaga: .26, hindar: .15, serang: .8, lanjut: .98, jurus: .8, kuat: .62, naik: .45, ulti: .95, jeda: 7, bangun: .85, ganti: .40, isi: .8, terjang: .34 }
  ];
  const JENIS = [IN.J1, IN.J2, IN.J3];
  // Jangkauan tiap jurus tiap hero: [biasa, kuat]. Jurus yang menembak dihitung sejauh tembakannya
  const jangkau = m => { let r = 0; for (const b of m.b) r = max(r, b.k[2]); r += max(0, m.sl * min(24, max(m.mj, m.kj ? 14 : 0))) * .7; for (const [, k] of m.pr) { const p = PL[k]; r = max(r, p.sasar ? 760 : p.vx > 4 ? min(900, p.vx * p.n * .8) : p.dx + p.w); } if (m.tp) r = max(r, 440); if (m.kl && m.kl[0][1] !== 2) r = max(r, 320); return r; };
  const JK = W.map(w => w.j.map(q => q.map(n => jangkau(LIST[n])))), JU = W.map(w => jangkau(LIST[w.ul]));
  const buat = (lv, seed = 7) => ({ lv, r: (seed * 2654435761) | 0 || 9, riw: [], bit: 0, sisa: 0, kosong: 0, t: 24, gerak: null, jad: null, kenal: '', tahan: 0, mau: '', kt: 0, laju: 0, cb: 0, gb: 0, isi: 0, ps: 1, antre: [], tarik: 0 });
  function acak(b) { let x = b.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; b.r = x | 0; return (x >>> 0) / 4294967296; }
  function tekan(b, bit, lama = 3) { b.bit = bit; b.sisa = lama; b.kosong = 2; }
  // Arah (x, z) menjadi salah satu dari 16 arah tongkat, diputar p per enam belas putaran
  function arah(x, z, p = 0) { let i = 0, v = -9; for (let k = 0; k < 16; k++) { const q = ARAH[k][0] * x + ARAH[k][1] * z; if (q > v) { v = q; i = k; } } return IN.GERAK | (i + p & 15); }
  // Renzo: jumlah tandanya, dan apakah ada tanda yang bisa dipakai mendekati lawan
  const jumlahTanda = f => (f.mk[2] > 0) + (f.mk[6] > 0) + (f.mk[10] > 0), tanda = (f, d) => d > 200 && jumlahTanda(f) > 0;
  const cakra = f => W[f.w].jam ? 0 : f.ck;
  // Jurus mana yang pantas dipakai dari jarak d. Hasilnya nomor jurus dan 1 kalau versi kuat
  function pilih(b, f, d, L) { const A = []; for (let c = 0; c < 3; c++) for (let k = 0; k < 2; k++) { if (!T.mampu(f, c, k)) continue; const r = W[f.w].tanda && !(c === 2 || c === 1 && !k) && tanda(f, d) ? 2600 : JK[f.w][c][k]; if (d > r + 20) continue; A.push([c, k, (k ? L.kuat : 1 - L.kuat * .6) * (.4 + acak(b))]); } A.sort((x, y) => y[2] - x[2]); return A[0] || null; }
  // Ulti: tombol ulti sekali (ringan) atau dua kali (pamungkas), lalu serang. Sama seperti jari pemain, jadi butuh waktu dan bisa digagalkan
  const ulti = (b, f) => { b.antre = f.ck >= K.CAKRA ? [IN.ULTI, IN.ULTI, IN.SERANG] : [IN.ULTI, IN.SERANG]; if (f.sp) b.antre = [IN.SERANG]; tekan(b, b.antre.shift(), 2); };
  const lepasJurus = (b, [c, k], tarik = 0) => { b.tarik = tarik; tekan(b, JENIS[c], k ? K.SEGEL + 3 : 3); }; // tarik = tongkat ditahan menjauh selama segel (jurus penggantinya)

  function pikir(b, S, i) {
    const f = S.P[i], o = S.P[1 - i], L = TINGKAT[b.lv]; b.riw.push([o.x, o.y, o.z, o.st, o.f, o.j]); if (b.riw.length > L.reaksi + 1) b.riw.shift(); if (S.fs !== 1) { b.jad = null; b.sisa = b.tahan = b.isi = 0; return 0; }
    if (S.as === 1) { if (!b.laju) b.laju = L.ketuk * (.8 + .4 * acak(b)); b.kt += b.laju / 52 * (.7 + .6 * acak(b)); if (b.kt < 1) return 0; b.kt -= 1; return IN.SERANG; } b.laju = b.kt = 0; // adu ketuk: secepat jari orang di tingkat itu
    const [lx, ly, lz, lst, lf, lj] = b.riw[0]; let dx = lx - f.x, dz = lz - f.z; const jarak = hypot(dx, dz) || 1; dx /= jarak; dz /= jarak; const ke = arah(dx, dz), w = W[f.w]; let n = 0;
    if (b.sisa > 0) { b.sisa--; n |= b.bit; } else if (b.kosong > 0) b.kosong--; const bebas = b.sisa <= 0 && b.kosong <= 0;
    if (b.antre.length && bebas && f.st !== ST.KENA && f.st !== ST.TERBANG && f.st !== ST.GOYAH && f.st !== ST.KUNCI) { tekan(b, b.antre.shift(), 2); return b.bit; }
    // sedang dipukuli: kabur dengan Ganti Badan. Dipikirkan sekali tiap pukulan, jadi kombo panjang makin berisiko
    if (f.st === ST.KENA || f.st === ST.TERBANG || f.st === ST.GOYAH || f.st === ST.KUNCI || f.st === ST.PEGANG || f.st === ST.KO || f.st === ST.BANGUN) {
      b.jad = null; b.antre.length = 0; b.tahan = b.isi = 0; b.mau = ''; b.t = min(b.t, 5); if (f.cb < b.cb) b.cb = 0; if (f.st === ST.KENA || f.st === ST.TERBANG || f.st === ST.PEGANG) { if (f.cb > b.cb) { b.cb = f.cb; if (f.cb > 1 && f.gb >= K.HGANTI && !f.lp && acak(b) < L.ganti * (.35 + min(1, f.cl / 160)) * (f.gb >= 300 ? 1.2 : .8)) b.gb = 2 + round(acak(b) * 5); } if (b.gb > 0 && --b.gb === 0) return IN.TAHAN; if (f.st === ST.TERBANG && f.stun <= 0 && f.y > 40 && bebas && acak(b) < L.bangun * .12) { tekan(b, IN.HINDAR); return IN.HINDAR; } } return 0;
    } b.cb = b.gb = 0;
    if (f.st === ST.REBAH) { if (w.kip && f.f === 9 && jarak < 165 && acak(b) < L.bangun * .6) tekan(b, IN.SERANG); else if (f.f === 3 && acak(b) < L.bangun) tekan(b, IN.HINDAR | arah(dx, dz, acak(b) < .5 ? 4 : 8)); return n; }
    // bertahan: tiap serangan lawan dinilai sekali saja
    const peluru = S.tb.find(p => { if (p.i === i) return false; const x = f.x - p.x, z = f.z - p.z, d = hypot(x, z); return PL[p.k].vx ? d < 420 && (x * p.hx + z * p.hz) / (d || 1) > .8 : d < PL[p.k].w + 50; }), jo = hypot(o.x - f.x, o.z - f.z), serang = o.st === ST.JURUS && !o.un && LIST[o.j].b.length && jo < 300 && (f.x - o.x) * o.hx + (f.z - o.z) * o.hz > 0, kunci = peluru ? 'p' + peluru.k + '_' + peluru.u : serang ? 'j' + o.nj : '';
    if (kunci && kunci !== b.kenal && (f.st === ST.DIAM || f.st === ST.TAHAN || f.st === ST.ISI)) {
      b.kenal = kunci; let sisa = 99; if (peluru) sisa = peluru.d > 0 || !peluru.v ? peluru.d + 1 : hypot(peluru.x - f.x, peluru.z - f.z) / max(4, peluru.v) - 2; else for (const x of LIST[o.j].b) if (x.a >= o.f) { sisa = x.a - o.f + o.td + o.bk; break; }
      if ((w.tanda || w.kip) && sisa > 5 && sisa < 34 && bebas && f.st !== ST.TAHAN && T.mampu(f, 2, 0) && acak(b) < L.tangkis * .8) { b.tahan = 0; b.jad = null; lepasJurus(b, [2, 0]); return b.bit; }
      const a = acak(b), berat = !peluru && LIST[o.j].lv === 4 ? .5 : 1; if (sisa < 80) { if (a < L.tangkis * berat) { b.tahan = 0; b.jad = { t: S.t + max(1, round(sisa - 1 - acak(b) * 6)), bit: IN.TAHAN, lama: 14 }; } else if (a < L.tangkis * berat + L.jaga) { b.tahan = round(sisa) + 14 + round(acak(b) * 12); b.jad = null; } else if (a < L.tangkis * berat + L.jaga + L.hindar * (berat < 1 ? 3 : 1) && f.np >= 100) { b.tahan = 0; b.jad = { t: S.t + max(0, round(sisa - 3 - acak(b) * 4)), bit: IN.HINDAR | arah(dx, dz, [4, -4, 8][round(acak(b) * 2)]), lama: 3 }; } }
    }
    if (b.jad && S.t >= b.jad.t) { tekan(b, b.jad.bit, b.jad.lama); b.isi = 0; b.jad = null; return b.bit; }
    if (b.tahan > 0) { b.tahan--; if (f.st !== ST.JURUS) return IN.TAHAN; }
    if (f.st === ST.SEGEL) return b.tarik ? n | arah(dx, dz, 8) : n; if (f.st === ST.TERJANG) { if (bebas && f.f > 8 && jo < 150) { tekan(b, IN.SERANG); return b.bit; } return n; }
    if (f.st === ST.HINDAR && b.sisa > 0) return n;
    // menyambung kombo
    if (f.st === ST.JURUS) {
      const m = LIST[f.j]; if (w.tanda && bebas && f.f === 11 && w.lempar.includes(f.j) && f.ck >= 20 && acak(b) < L.lanjut * .42) { tekan(b, IN.LEMPAR); return n; } if (!bebas || f.bf || m.lv === 4) return n; if (f.ke && f.f >= m.bk - 3 && b.mau !== f.j + '_' + f.kn) {
        b.mau = f.j + '_' + f.kn; if (acak(b) > L.lanjut) return n; const kena = f.ke === 2;
        if (kena && o.y < 90 && jo < JU[f.w] && (f.ck >= K.CAKRA && acak(b) < L.ulti * .6 || f.ck >= K.SETENGAH && (o.cb > 3 || o.hp < 220) && acak(b) < L.ulti * (f.ck > 78 ? .10 : .22))) { ulti(b, f); return b.bit; }
        if (m.lv < 3 && (kena || acak(b) < .25) && (m.nx < 0 || o.cb > 3) && acak(b) < L.jurus * (m.lv === 1 ? .8 : .4)) { const q = pilih(b, f, jo, L); if (q && (f.ck > 60 || !q[1] || acak(b) < .5)) { lepasJurus(b, q); return n; } }
        if (m.lv === 1 && !m.ud && kena && f.j !== w.au && acak(b) < L.naik * .5) { tekan(b, IN.LOMPAT); return n; }
        if (m.nx >= 0 || m.lv > 1) tekan(b, IN.SERANG); else if (!kena && acak(b) < .4) tekan(b, IN.HINDAR | arah(dx, dz, 8)); } return n;
    }
    // menghukum lawan yang goyah, mengisi cakra di depan muka, atau baru saja luput
    const lm = LIST[lj], lengah = lst === ST.GOYAH || lst === ST.ISI && jarak < 380 || lst === ST.JURUS && lm.b.length && lf > lm.b[lm.b.length - 1].z + 3; if (lengah && bebas && f.st !== ST.UDARA && acak(b) < .2 + L.serang * .5) { b.isi = 0; if (jarak < JU[f.w] * .8 && (f.ck >= K.CAKRA && acak(b) < L.ulti || f.ck >= K.SETENGAH && acak(b) < L.ulti * .3)) { ulti(b, f); return b.bit; } if (jarak < w.jauh + 45) { tekan(b, IN.SERANG); return n; } return n | ke; }
    if (f.st === ST.UDARA) { if (bebas && jarak < w.jauh + 20 && abs(ly - f.y) < 170 && f.vy < 12 && acak(b) < .25) tekan(b, IN.SERANG); return n | (b.sisa > 0 ? 0 : ke); }
    // darah tipis: bangkit begitu ada jeda
    if (bisaBangkit(f) && f.st === ST.DIAM && bebas && (jarak > 260 || lst === ST.REBAH) && acak(b) < .03 + b.lv * .03) { tekan(b, IN.BANGKIT); return n; }
    // lawan terkapar: isi cakra, atau dekati pelan-pelan
    const kapar = lst === ST.REBAH || lst === ST.BANGUN || lst === ST.TERBANG && ly > 200; if (b.isi > 0) { b.isi--; if (f.ck >= K.CAKRA || !kapar && jarak < 330 || w.jam) b.isi = 0; else return IN.CAKRA; }
    if (kapar) { if (bebas && !w.jam && f.ck < 80 && jarak > 150 && acak(b) < L.isi * .06) { b.isi = 30 + round(acak(b) * 30); return IN.CAKRA; } return jarak > 230 ? n | ke : n; }
    // netral
    if (--b.t <= 0) {
      b.t = round(L.jeda * (.6 + acak(b) * .9)); const a = acak(b); if (acak(b) < .3) b.ps = -b.ps;
      if (jarak > 420) b.gerak = a < .75 ? 0 : 3 * b.ps; else if (jarak > w.jauh + 30) b.gerak = a < .3 + L.serang * .6 ? 0 : a < .8 ? 4 * b.ps : 8; else b.gerak = a < (w.ujung && jarak < w.ujung ? .55 : .22) ? 8 : a < .5 ? 4 * b.ps : null;
      if (bebas) {
        if (w.tanda && jarak > 190 && jumlahTanda(f) < 2 && acak(b) < .16 + L.serang * .22) { if (jarak > 260 && T.mampu(f, 2, 0) && acak(b) < L.jurus * .35) lepasJurus(b, [2, 0], 1); else tekan(b, IN.LEMPAR); return b.bit; }
        if (w.tanda && jarak < 170 && f.hp < o.hp - 120 && T.mampu(f, 0, 0) && acak(b) < L.hindar * .5) { lepasJurus(b, [0, 0], 1); return b.bit; }
        if (w.kip && jarak < 150 && f.y <= 0) { const jaga = lst === ST.TAHAN; if (T.mampu(f, jaga ? 1 : 0, 0) && acak(b) < L.jurus * (jaga ? .8 : .30)) { lepasJurus(b, [jaga ? 1 : 0, 0], jaga ? 0 : 1); return b.bit; } if (T.mampu(f, 1, 0) && acak(b) < L.jurus * .16) { lepasJurus(b, [1, 0], 1); return b.bit; } }
        const q = acak(b) < L.jurus * (jarak > 200 ? .42 : .24) ? pilih(b, f, jarak * 1.05, L) : null;
        if (jarak < min(330, JU[f.w] * .7) && (f.ck >= K.CAKRA && acak(b) < L.ulti * .22 || f.ck >= K.SETENGAH && acak(b) < L.ulti * .05)) ulti(b, f);
        else if (jarak > 380 && !w.jam && f.ck < 75 && acak(b) < L.isi * .5) { b.isi = 34 + round(acak(b) * 40); return IN.CAKRA; }
        else if (q) lepasJurus(b, q);
        else if ((w.kait || w.gas && jarak < 560) && f.pa && jarak > w.jauh + 45 && acak(b) < L.jurus) tekan(b, IN.SERANG);
        else if (jarak > 240 && jarak < 900 && cakra(f) > 25 && f.np >= 100 && acak(b) < L.terjang) tekan(b, IN.HINDAR | ke, 16);
        else if (jarak > (w.kip ? 210 : 320) && (!w.kip || jarak < 420) && acak(b) < .10 + L.serang * .12) tekan(b, IN.LEMPAR);
        else if (jarak > 160 && jarak < 420 && f.np >= 200 && acak(b) < .14 * L.serang) tekan(b, IN.HINDAR | arah(dx, dz, acak(b) < .5 ? 0 : 3 * b.ps));
        else if (jarak < w.jauh + 45 && acak(b) < L.serang) tekan(b, acak(b) < .08 + (lst === ST.TAHAN ? .35 * L.serang : 0) ? IN.SERANG | IN.TAHAN : IN.SERANG);
        else if (jarak > w.jauh + 60 && jarak < 330 && acak(b) < L.serang * .5) tekan(b, IN.SERANG | ke);
        else if (acak(b) < .04) tekan(b, IN.LOMPAT | ke); else if (jarak < 220 && acak(b) < L.jaga * .5) b.tahan = 12 + round(acak(b) * 16);
      }
    }
    return b.sisa > 0 && b.bit & IN.GERAK ? n : b.gerak === null ? n : n | arah(dx, dz, b.gerak);
  }
  return { TINGKAT, buat, pikir };
})();
if (typeof module !== 'undefined') module.exports = Bot;
