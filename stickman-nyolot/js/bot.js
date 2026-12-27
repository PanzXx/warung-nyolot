// Lawan bot. Hanya menghasilkan tombol, sama seperti pemain, jadi tidak bisa curang. Ia melihat lawannya terlambat sekian langkah (reaksi).
const Bot = (() => {
  const T = typeof Tarung !== 'undefined' ? Tarung : require('./tarung.js'), { IN, ST, LIST, W, PL } = T;
  const TINGKAT = [
    { nama: 'Kroco', aba: 24, ketuk: 3.6, reaksi: 24, tangkis: .05, jaga: .12, hindar: .03, serang: .34, lanjut: .62, jurus: .3, naik: .08, ulti: .25, jeda: 26, bangun: .1, hafal: 0 },
    { nama: 'Preman', aba: 17, ketuk: 5, reaksi: 18, tangkis: .12, jaga: .2, hindar: .07, serang: .5, lanjut: .78, jurus: .5, naik: .2, ulti: .5, jeda: 17, bangun: .35, hafal: .012 },
    { nama: 'Pendekar', aba: 11, ketuk: 6.3, reaksi: 13, tangkis: .22, jaga: .24, hindar: .1, serang: .66, lanjut: .9, jurus: .72, naik: .34, ulti: .8, jeda: 11, bangun: .6, hafal: .035 },
    { nama: 'Suhu', aba: 6, ketuk: 7.6, reaksi: 9, tangkis: .36, jaga: .24, hindar: .13, serang: .8, lanjut: .97, jurus: .9, naik: .42, ulti: .95, jeda: 7, bangun: .85, hafal: .06 }
  ];
  const buat = (lv, seed = 7) => ({ lv, r: (seed * 2654435761) | 0 || 9, riw: [], bit: 0, sisa: 0, kosong: 0, t: 20, gerak: 0, jad: null, kenal: '', tahan: 0, mau: '', kt: 0, laju: 0, hafal: {} });
  function acak(b) { let x = b.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; b.r = x | 0; return (x >>> 0) / 4294967296; }
  const JENIS = [IN.J1, IN.J2, IN.J3];
  function tekan(b, bit, lama = 3) { b.bit = bit; b.sisa = lama; b.kosong = 2; }
  function pilihJurus(b, f) { let c = -1, n = 0; for (let k = 0; k < 3; k++) if (f.b[k] > n || f.b[k] === n && n && acak(b) < .4) { n = f.b[k]; c = k; } return { c, n }; }
  function pikir(b, S, i) {
    const f = S.P[i], o = S.P[1 - i], L = b.L || TINGKAT[b.lv]; b.riw.push([o.x, o.y, o.st, o.f, o.j, o.h, o.ke, S.t]); if (b.riw.length > L.reaksi + 1) b.riw.shift(); if (S.fs !== 1) { b.jad = null; b.sisa = 0; return 0; }
    if (S.as === 1) { if (L.pas) return S.t % 6 < 3 ? IN.SERANG : 0; if (!b.laju) b.laju = L.ketuk * (.8 + .4 * acak(b)); b.kt += b.laju / 60 * (.7 + .6 * acak(b)); if (b.kt < 1) return 0; b.kt -= 1; return IN.SERANG; } b.laju = b.kt = 0; // adu ketuk: secepat jari orang di tingkat itu
    const [lx, ly, lst, lf, lj, lh, , lt] = b.riw[0], d = lx - f.x, jarak = Math.abs(d), ke = d > 0 ? IN.KANAN : IN.KIRI, balik = d > 0 ? IN.KIRI : IN.KANAN, w = W[f.w]; let n = 0;
    if (b.sisa > 0) { b.sisa--; n |= b.bit; } else if (b.kosong > 0) b.kosong--; const bebas = b.sisa <= 0 && b.kosong <= 0;
    if (f.st === ST.TERBANG || f.st === ST.KO || f.st === ST.KENA || f.st === ST.BANGUN || f.st === ST.KUNCI || f.st === ST.GOYAH) { b.jad = null; b.tahan = 0; b.mau = ''; b.t = Math.min(b.t, 6); return 0; }
    if (f.st === ST.REBAH) { if (f.f === 3 && acak(b) < L.bangun) tekan(b, IN.HINDAR | (acak(b) < .5 ? ke : balik)); return n; }
    // bertahan: tiap serangan lawan dinilai sekali saja. Peluang menebaknya sesuai tingkat, karena pukulan 5 langkah tidak mungkin dilihat dulu
    const peluru = S.tb.find(p => p.i !== i && (PL[p.k].vx ? (f.x - p.x) * p.h > 0 && Math.abs(p.x - f.x) < 340 : Math.abs(p.x - f.x) < PL[p.k].w + 40)), jo = Math.abs(o.x - f.x), serang = o.st === ST.JURUS && !o.un && LIST[o.j].b.length && jo < 260 && (o.x > f.x ? o.h < 0 : o.h > 0), kunci = peluru ? 'p' + peluru.k + '_' + Math.round((peluru.n + peluru.d + S.t) / 5) : serang ? 'j' + o.nj : '';
    if (kunci && kunci !== b.kenal && (f.st === ST.DIAM || f.st === ST.TAHAN)) {
      b.kenal = kunci; let sisa = 99; if (peluru) sisa = peluru.vx ? Math.abs(peluru.x - f.x) / Math.abs(peluru.vx) - 2 : peluru.d + 1; else for (const x of LIST[o.j].b) if (x.a >= o.f) { sisa = x.a - o.f + o.td + o.bk; break; }
      // makin sering lawan memakai serangan yang sama, makin hafal. Yang gerakannya itu-itu saja gampang dibaca
      const jenis = peluru ? 'p' + peluru.k : o.j, tahu = b.hafal[jenis] || 0, H = Math.min(.36, tahu * L.hafal), a = acak(b) - H; for (const k in b.hafal) b.hafal[k] *= .97; b.hafal[jenis] = tahu + 1; if (sisa < 70) { if (a < L.tangkis) { b.tahan = 0; b.jad = { t: S.t + Math.max(1, Math.round(sisa - 1 - (L.awal || 0) - acak(b) * (L.goyang ?? 5))), bit: IN.TAHAN, lama: 14 }; } else if (a < L.tangkis + L.jaga) { b.tahan = Math.round(sisa) + 14 + Math.round(acak(b) * 12); b.jad = null; } else if (a < L.tangkis + L.jaga + L.hindar && f.np >= 100) { b.tahan = 0; b.jad = { t: S.t + Math.max(0, Math.round(sisa - 3 - (L.awal || 0) - acak(b) * (L.goyang ?? 4))), bit: IN.HINDAR | (acak(b) < .55 ? ke : balik), lama: 3 }; } }
    }
    if (b.jad && S.t >= b.jad.t) { tekan(b, b.jad.bit, b.jad.lama); b.jad = null; return b.bit; }
    if (b.tahan > 0) { b.tahan--; if (f.st !== ST.JURUS) return n | IN.TAHAN; }
    // menyambung kombo
    if (f.st === ST.JURUS) {
      const m = LIST[f.j]; if (!bebas || f.bf || m.lv === 4) return n; if (f.ke && f.f >= m.bk - 3 && b.mau !== f.j + '_' + f.kn) { b.mau = f.j + '_' + f.kn; if (acak(b) > L.lanjut) return n; const kena = f.ke === 2, { c, n: k } = pilihJurus(b, f);
        if (kena && f.ul >= 100 && o.y < 60 && acak(b) < L.ulti) { tekan(b, IN.ULTI); return n; } if (c >= 0 && (m.lv === 1 || acak(b) < .5) && (k >= 3 || k === 2 && acak(b) < .4 || m.nx < 0) && acak(b) < L.jurus) { tekan(b, JENIS[c]); return n; }
        if (m.lv === 1 && !m.ud && kena && f.j !== w.au && acak(b) < L.naik) { tekan(b, IN.SERANG | IN.ATAS); return n; } if (m.nx >= 0 || m.lv > 1) tekan(b, IN.SERANG); else if (!kena && acak(b) < .4) tekan(b, IN.HINDAR | balik); } return n;
    }
    // menghukum lawan yang goyah atau baru saja luput
    const lengah = lst === ST.GOYAH || lst === ST.JURUS && LIST[lj].b.length && lf > LIST[lj].b[LIST[lj].b.length - 1].z + 3; if (lengah && bebas && f.st !== ST.UDARA) { if (jarak < w.jauh + 45) { if (f.ul >= 100 && acak(b) < L.ulti) tekan(b, IN.ULTI); else tekan(b, IN.SERANG); return n; } return n | ke; }
    if (f.st === ST.UDARA) { if (bebas && jarak < w.jauh && Math.abs(ly - f.y) < 170 && f.vy < 12 && acak(b) < .25) tekan(b, IN.SERANG | (ly < f.y - 60 && acak(b) < .5 ? IN.BAWAH : 0)); return n | ke; }
    if (lst === ST.REBAH || lst === ST.BANGUN || lst === ST.TERBANG && ly > 200) { return jarak < 150 ? n | (b.lv > 1 ? 0 : 0) : n | (jarak > 210 ? ke : 0); }
    // netral
    if (--b.t <= 0) { b.t = Math.round(L.jeda * (.6 + acak(b) * .9)); const a = acak(b), { c, n: k } = pilihJurus(b, f);
      if (jarak > 330) b.gerak = a < .8 ? ke : 0; else if (jarak > w.jauh + 30) b.gerak = a < .35 + L.serang * .6 ? ke : a < .85 ? 0 : balik; else b.gerak = a < (w.ujung && jarak < w.ujung ? .6 : .25) ? balik : 0;
      if (bebas) { if ((w.kait || w.gas && jarak < 560) && f.pa && jarak > w.jauh + 45 && acak(b) < L.jurus) tekan(b, IN.SERANG); else if (jarak > 260 && w.tembak >= 0 && f.b[w.tembak] && acak(b) < .3 * L.jurus + .1) tekan(b, JENIS[w.tembak]); else if (jarak > 180 && jarak < 420 && acak(b) < .14 * L.serang) tekan(b, IN.HINDAR | ke); else if (jarak < w.jauh + 45 && acak(b) < L.serang) { if (k >= 3 && acak(b) < L.jurus * .4) tekan(b, JENIS[c]); else tekan(b, IN.SERANG); } else if (jarak > w.jauh + 60 && jarak < 330 && acak(b) < L.serang * .5) tekan(b, IN.SERANG | ke); else if (acak(b) < .05) tekan(b, IN.LOMPAT | IN.ATAS | ke); else if (jarak < 200 && acak(b) < L.jaga * .5) b.tahan = 12 + Math.round(acak(b) * 16); } }
    return n | b.gerak;
  }
  return { TINGKAT, buat, pikir };
})();
if (typeof module !== 'undefined') module.exports = Bot;
