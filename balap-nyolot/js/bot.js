// Pikiran bot. Memakai setir, boost, dan fisika yang sama dengan pemain; bedanya hanya ketelitian, keberanian, dan laju jelajah (tidak pernah di atas pemain).
const Bot = (() => {
  const L = typeof Lintasan !== 'undefined' ? Lintasan : require('./lintasan.js'), A = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), { jepit, di } = L;
  const LV = {
    santai: { nama: 'Santai', ket: 'Bawa pesawat kayak bawa galon', laju: .9, lihat: 1.3, goyang: 4, boost: .5, berani: 0, reaksi: .3 },
    ngebut: { nama: 'Ngebut', ket: 'SIM-nya nembak, nyalinya asli', laju: .965, lihat: 1.8, goyang: 1.6, boost: .8, berani: .5, reaksi: .16 },
    kesetanan: { nama: 'Kesetanan', ket: 'Dikejar mantan, dikejar cicilan', laju: 1, lihat: 2, goyang: .3, boost: 1, berani: 1, reaksi: .06 },
  };
  const ORANG = [{ nama: 'Mang Ujang', warna: 'oren' }, { nama: 'Bu RT', warna: 'pink' }, { nama: 'Cak Kabur', warna: 'hijau' }, { nama: 'Kang Paket', warna: 'biru' }, { nama: 'Tante Sein Kiri', warna: 'kuning' }, { nama: 'Pakde Knalpot', warna: 'ungu' }];
  const buat = (lv, benih) => ({ tunggu: 0, pegang: 0, lv: LV[lv] || LV.ngebut, r: L.acak(benih), t: 0, tuju: 0, m: { belok: 0, boost: false, rem: false, laju: 1 }, fase: L.acak(benih + 7)() * 99, sabar: 0 });
  // cari(o) = balon tanda tanya itu masih bisa diambil
  function pikir(b, k, R, lain, dt, tambahan, cari) {
    const V = b.lv; b.m.laju = Math.min(1, V.laju * (b.atur || 1)); b.t -= dt; b.fase += dt;
    if (b.t <= 0) {
      b.t = V.reaksi; const jangkau = Math.max(90, k.v * V.lihat), H = []; const p0 = Math.floor(k.s / L.PETAK); for (let p = 0; p <= Math.ceil(jangkau / L.PETAK); p++) for (const r of R.petakR[(p0 + p) % R.tema.petak]) { const d = A.selisih(r.s, k.s, R.L); if (d > -r.rs && d < jangkau && !H.some(o => o.r === r)) H.push({ d, r }); } if (tambahan) for (const r of tambahan) { const d = A.selisih(r.s, k.s, R.L); if (d > 0 && d < jangkau) H.push({ d, r }); }
      const Q = []; if (cari && k.skill < 0 && k.undi <= 0) for (const o of R.balon) { const d = A.selisih(o.s, k.s, R.L); if (d > 12 && d < jangkau * .9 && cari(o)) Q.push(o.x); }
      // Pilih posisi samping yang paling murah: dekat jalur cepat, jauh dari rintangan, tidak terlalu jauh dari posisi sekarang
      const w = A.batas(R, k.s + k.v * .7) - 5, jl = di(R.jx, k.s + k.v * .8); let hebat = 1e9, pilih = 0; for (let i = 0; i <= 18; i++) { const x = -w + i * w / 9; let c = Math.abs(x - jl) * (.5 + V.berani * .7) + Math.abs(x - k.x) * .4 + Math.abs(x - b.tuju) * .4 + (Math.abs(x) > w - 4 ? 14 : 0); for (const { d, r } of H) { const jauh = jepit(d / (k.v * 1.1), .12, 1), xk = k.x + (x - k.x) * Math.min(1, d / k.v / (.3 + Math.abs(x - k.x) / 48)), sela = Math.abs(xk - r.x) - r.rx - A.K.lebar; c += sela < 2.4 ? (420 + 60 * jepit(2.4 - sela, 0, 8)) * (1.25 - jauh) * (r.lembut ? .15 : 1) : sela < 4.5 && V.berani < .4 ? 26 : V.berani > .4 && sela < 5.4 ? -7 * V.berani : 0; } for (const o of lain) { if (o === k || o.mati > 0) continue; const d = A.selisih(o.s, k.s, R.L); if (d > -9 && d < 26 && Math.abs(x - o.x) < 9) c += 40; else if (V.berani > .3 && d >= 26 && d < 80 && Math.abs(x - o.x) < 5) c -= 9 * V.berani; } for (const q of Q) if (Math.abs(x - q) < 4.5) { c -= 24; break; } if (c < hebat) { hebat = c; pilih = x; } }
      b.tuju = pilih + Math.sin(b.fase * 1.3) * V.goyang; b.bahaya = hebat > 200;
    }
    const e = b.tuju - k.x, mauA = jepit(e / Math.max(45, k.v * .42), -.34, .34), kk = di(R.k, k.s + k.v * .12) * k.v, sisa = kk * (1 - A.K.bantu); b.m.belok = jepit((sisa + (mauA - k.a) * 3.1) / A.K.belok, -1, 1);
    // Tikungan di depan yang tidak sanggup dibelok pada laju sekarang: berhenti boost, lalu rem
    let lebih = -99; for (let d = 0; d < 330; d += 30) { const kd = Math.abs(di(R.k, k.s + d)); lebih = Math.max(lebih, k.v - (.7 + .08 * V.berani) / Math.max(kd, 1e-4) - d * .34); }
    b.m.boost = !b.bahaya && lebih < -14 && (k.boost ? k.energi > .02 : k.energi > (1.25 - V.boost) * .7); b.m.rem = lebih > 4 || Math.abs(kk) > A.K.belok && Math.abs(e) > 12; if (k.balik > 0) b.m.belok = Math.sin(b.fase * 4) * .55; /* minum jamu: setirnya ngaco */ return b.m;
  }
  return { LV, ORANG, buat, pikir };
})();
if (typeof module !== 'undefined') module.exports = Bot;
