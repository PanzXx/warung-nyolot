// Lawan bot. Ia hanya melihat keadaan yang sudah lewat beberapa bingkai (L.jeda), lalu memilih rencana: jaga jarak, memancing, menyerang, menangkap, atau memanfaatkan celah.
const Bot = (() => {
  const { B } = Laga, TINGKAT = [
    { nama: 'Santai', jeda: 22, blok: .22, tepis: .02, elak: .05, balik: .06, ketuk: 17, agresif: .5, cerdas: .25, rantai: .45 },
    { nama: 'Biasa', jeda: 16, blok: .42, tepis: .07, elak: .1, balik: .16, ketuk: 12, agresif: .68, cerdas: .5, rantai: .65 },
    { nama: 'Keras', jeda: 12, blok: .58, tepis: .15, elak: .16, balik: .3, ketuk: 9, agresif: .82, cerdas: .75, rantai: .82 },
    { nama: 'Brutal', jeda: 9, blok: .68, tepis: .24, elak: .2, balik: .44, ketuk: 7, agresif: .95, cerdas: .95, rantai: .94 }];
  const SUKA = { jalanan: [.66, .16], tendang: [.76, .07], gulat: [.42, .4], brutal: [.56, .26], kunci: [.5, .32] }; // pukul, raih
  class Otak {
    constructor(tk, seed = 7) { this.T = TINGKAT[tk]; this.r = seed * 131 + 17; this.ren = 'jaga'; this.rt = 30; this.lihat = []; this.no = -1; this.sisi = 1; this.hitungBlok = 0; this.tahanT = 0; this.ketukT = 0; this.sudahKombo = 0; }
    a() { this.r = (this.r * 48271) % 2147483647; return this.r / 2147483647; }
    pikir(L, i) {
      const M = { x: 0, z: 0, tekan: 0, tahan: 0 }, f = L.f[i], o = L.f[1 - i], T = this.T, jr = L.jarak(), ke = L.arahKe(f, o); if (L.fase !== 'laga') return M;
      this.lihat.push({ st: o.st, t: o.t, no: o.no, hit: o.hit, tertangkis: o.pegangan }); if (this.lihat.length > T.jeda) this.lihat.shift(); const V = this.lihat[0]; const maju = (v, smp = 0) => { M.x = Math.sin(ke) * v + Math.cos(ke) * smp; M.z = Math.cos(ke) * v - Math.sin(ke) * smp; };
      if (--this.ketukT < 0) this.ketukT = T.ketuk + Math.floor(this.a() * 5); const ketuk = this.ketukT === 0;
      const ps = L.ps; if (ps) { this.pegang(L, ps, f, o, M, ketuk); return M; }
      if (f.st === 'rebah' || f.st === 'duduk' || f.st === 'sandar') { /* menyapu kaki yang mau menginjak, selain itu berusaha bangun */ if (f.st === 'rebah' && f.sapuKabar && !f.sapuCoba && this.sapuNo !== o.no) { this.sapuNo = o.no; if (this.a() < .03 + T.tepis * 1.1) { M.tekan = B.tangkis; return M; } } if (ketuk) M.tekan = B.ringan; return M; }
      // bertahan: satu keputusan untuk tiap gerakan lawan yang terlihat
      if ((V.st === 'serang' || V.st === 'raih') && V.no !== this.no && jr < 2.4) { this.no = V.no; const p = this.a(); if (V.st === 'raih') { if (p < T.elak + T.blok * .5) { M.tekan = B.elak; maju(-.9); return M; } if (p < T.blok + .2) M.tekan = B.ringan; } else if (p < T.tepis) { this.tepisPada = Math.max(0, Gerak.G[V.hit].kena - o.t - 5); } else if (p < T.tepis + T.elak) { M.tekan = B.elak; maju(this.a() < .5 ? -.8 : .1, this.a() < .5 ? .9 : -.9); return M; } else if (p < T.tepis + T.elak + T.blok) this.tahanT = 26 + Math.floor(this.a() * 24); }
      if (this.tepisPada !== undefined && --this.tepisPada <= 0) { this.tepisPada = undefined; this.tahanT = 9; }
      if (this.tahanT > 0) { this.tahanT--; M.tahan |= B.tangkis; if (o.st !== 'serang' && this.tahanT < 20) this.tahanT = Math.min(this.tahanT, 4); if (f.pegangan < 30) { this.tahanT = 0; M.tekan = B.elak; maju(-1); } return M; }
      // lanjutan rangkaian
      if (f.st === 'serang' && f.sudah) { if (!this.kombo) { this.kombo = 1; const q = this.a(); this.lanjut = q > T.rantai ? 0 : q < T.rantai * .28 ? B.berat : q < T.rantai * .28 + SUKA[f.d.gaya][1] * .5 ? B.raih : B.ringan; } if (this.lanjut && f.t > f.g.kena + 3) { M.tekan = this.lanjut; this.kombo = 0; } return M; } this.kombo = 0;
      if (f.st !== 'diri') return M;
      const boleh = ['diri', 'tangkis', 'kena', 'oleng', 'serang', 'gaya', 'raih', 'tahan', 'sandar'].includes(o.st), bawah = ['rebah', 'jatuh', 'duduk', 'merosot'].includes(o.st);
      if (f.mom >= 100 && !f.bara && (bawah || jr > 2.3) && this.a() < .04 + T.cerdas * .05) { M.tekan = B.ejek; return M; }
      if (L.pamungkasBoleh(f, o) && boleh && this.a() < .05 + T.cerdas * .2) { if (jr < 2.1) M.tekan = B.khas; else { maju(1); M.tahan |= B.lari; } return M; }
      if ((f.bara > 300 || !f.bara && f.mom >= 50 && f.mom < 97) && boleh && jr < 1.6 && o.st !== 'tangkis' && this.a() < .012 * T.cerdas * (o.hp > 45 ? 1.6 : .5)) { M.tekan = B.khas; return M; }
      // lawan di lantai
      if (o.st === 'rebah' || o.st === 'jatuh') {
        if (this.ren !== 'lantai') { this.ren = 'lantai'; const q = this.a(), g = SUKA[f.d.gaya][1]; this.pil = o.hp < 26 && q < .4 + T.cerdas * .5 ? 'tindih' : f.mom < 84 && !f.bara && q < .2 ? 'ejek' : q < .38 ? 'injak' : q < .54 ? 'siku' : q < .54 + g * .5 ? 'kunci' : q < .6 + g * .85 ? 'angkat' : q < .9 ? 'hajar' : 'tunggu'; }
        if (o.st === 'jatuh' && o.t < 44) { maju(jr > 1.7 ? .6 : 0); return M; } if (this.pil === 'tunggu') maju(jr < 1.9 ? -.6 : 0, .5 * this.sisi); else if (this.pil === 'ejek') { if (jr < 1.5) maju(-.9); else M.tekan = B.ejek; } else if (jr > 1.5) maju(1); else { if (this.pil === 'angkat') maju(-1); M.tekan = { injak: B.ringan, siku: B.berat, kunci: B.raih, angkat: B.raih, hajar: B.khas, tindih: B.khas }[this.pil]; this.ren = 'x'; } return M; }
      if (o.st === 'duduk' || o.st === 'merosot') { if (this.ren !== 'duduk') { this.ren = 'duduk'; const q = this.a(); this.pil = q < .34 ? B.ringan : q < .66 ? B.berat : q < .94 ? B.raih : 0; } if (o.st === 'merosot' && o.t < 30) maju(jr > 1.5 ? .5 : 0); else if (jr > 1.5) maju(1); else if (this.pil) { M.tekan = this.pil; this.ren = 'x'; } else maju(-.5); return M; }
      if (this.ren === 'lantai' || this.ren === 'duduk' || this.ren === 'x') { this.ren = 'jaga'; this.rt = 10; }
      // tersandar di pagar: beberapa pukulan ringan, lalu yang berat atau ditarik
      if (o.st === 'sandar') { if (jr > 1.3) { maju(1); if (jr > 2.4) M.tahan |= B.lari; } else M.tekan = o.sandarN < 2 + T.cerdas * 2 && this.a() < .86 ? B.ringan : this.a() < .3 ? B.raih : B.berat; return M; }
      if (o.st === 'bangun') { maju(jr < 1.5 ? -.7 : jr > 2 ? .5 : 0, .35 * this.sisi); return M; }
      if (o.st === 'oleng' && o.t < 60) { if (jr > 1.15) { maju(1); if (jr > 2.2) M.tahan |= B.lari; } else M.tekan = this.a() < .25 + SUKA[f.d.gaya][1] ? B.raih : B.berat; return M; }
      if (o.st === 'terhuyung') { M.tahan |= B.lari; maju(1); return M; }
      if (--this.rt <= 0) this.rencana(L, f, o, jr);
      switch (this.ren) {
        case 'jaga': { const mau = 1.75; maju(jr > mau + .25 ? .75 : jr < mau - .3 ? -.8 : 0, .55 * this.sisi); break; }
        case 'mundur': maju(-.9, .3 * this.sisi); break;
        case 'pancing': maju(Math.sin(L.t * .11) > 0 ? .8 : -.8, .2 * this.sisi); break;
        case 'pukul': if (jr > 1.28) maju(1, .15 * this.sisi); else { M.tekan = this.pilih; if (this.pilih === B.berat) maju(this.arah); this.ren = 'sudah'; this.rt = 10 + Math.floor((1 - T.agresif) * 40 * this.a()); } break;
        case 'raih': if (jr > 1.2) maju(1); else { M.tekan = B.raih; this.ren = 'sudah'; this.rt = 16; } break;
        case 'serbu': M.tahan |= B.lari; maju(1); if (jr < 1.95 && f.lari) { M.tekan = this.pilih; this.ren = 'sudah'; this.rt = 20; } break;
        case 'sudah': maju(0, .3 * this.sisi); break;
      } return M;
    }
    rencana(L, f, o, jr) {
      const T = this.T, q = this.a(), [pk, rh] = SUKA[f.d.gaya], lelah = f.sta < 22, tangkisTerus = o.st === 'tangkis' || o.pegangan < 70; if (this.a() < .4) this.sisi = -this.sisi; this.rt = 50 + Math.floor(this.a() * 40);
      if (lelah && q < .7) { this.ren = jr < 1.6 ? 'mundur' : 'jaga'; this.rt = 40; return; } if (q > T.agresif) { this.ren = this.a() < .35 ? 'pancing' : 'jaga'; this.rt = 26 + Math.floor(this.a() * 40); return; }
      const w = this.a() * (pk + rh + .16); if (jr > 2.5 && this.a() < .45) { this.ren = 'serbu'; this.pilih = this.a() < .3 + rh ? B.raih : this.a() < .6 ? B.ringan : B.berat; return; } if (w < (tangkisTerus ? pk * (1 - T.cerdas * .6) : pk)) { this.ren = 'pukul'; this.pilih = this.a() < .68 ? B.ringan : B.berat; this.arah = [0, 1, -1][Math.floor(this.a() * 3)]; } else if (w < pk + rh) this.ren = 'raih'; else this.ren = 'pancing';
    }
    pegang(L, ps, f, o, M, ketuk) {
      const T = this.T, a = ps.a === f.i, u = ps.kendali * (a ? 1 : -1); if (ps.jenis === 'pegang') { if (ps.t < 16) return; if (L.pamungkasBoleh(f, o) && u > -.2) { M.tekan = B.khas; return; } const arah = y => { M.x = Math.sin(y); M.z = Math.cos(y); }; if (!ketuk) return; const q = this.a(), y = ps.yaw + (a ? 0 : Math.PI); if (u > .1 && q < .34 + T.cerdas * .2) { const p = this.a(); if (p < .24) arah(y); else if (p < .46) arah(y + Math.PI); else if (p < .66) { const t = Math.atan2(f.x, f.z); arah(y + (Math.sin(t - y) > 0 ? 1 : -1) * Math.PI / 2); } M.tekan = B.berat; } else if (f.mom >= 50 && f.mom < 95 && u > -.1 && q < .5 && T.cerdas > .4) M.tekan = B.khas; else if (u > -.15 && q < (u > .1 ? .64 : .3)) M.tekan = B.ringan; else if (u < -.3 && q < .72) M.tekan = B.tangkis; else M.tekan = B.raih; return; }
      if (ps.jenis === 'gerak') { if (!a && ps.balikBoleh && this.psNo !== ps.no && ps.t === 6 + (ps.no % 5)) { this.psNo = ps.no; if (this.a() < T.balik * (f.sta > 20 ? 1 : .6)) M.tekan = B.tangkis; } return; }
      if (ketuk) M.tekan = a ? ps.id === 'cekikleher' && ps.kt > 50 && this.a() < .16 ? B.berat : B.raih : B.ringan;
    }
  }
  return { Otak, TINGKAT };
})();
