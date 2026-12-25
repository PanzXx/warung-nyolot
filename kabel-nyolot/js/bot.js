// Lawan bot. Ia mencoba belasan arah kabel di kepalanya memakai fisika yang sama dengan pemain, lalu memilih yang paling lewat di badanmu.
// Tidak curang: jurus, cooldown, dan darahnya sama. Bedanya tiap level hanya cepat berpikir, ketelitian, dan rajinnya.
const Bot = (() => {
  const A = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), { K } = A;
  // jeda = detik antar kabel, meleset = simpangan bidikan (radian), arah = banyak arah yang dicoba, lihat = telat melihat posisimu
  const LV = {
    kendor: { nama: 'Ujang Kendor', tokoh: 'derek', ket: 'Kabelnya sering nyangkut di niat doang. Cocok buat belajar.', jeda: [1.5, 2.6], meleset: .3, arah: 7, lihat: .4, sigap: .35, ulti: .25, tebas: .45 },
    kawat: { nama: 'Teh Rantai', tokoh: 'rantai', ket: 'Udah hafal letak semua tiang. Jangan diam di jalan.', jeda: [.7, 1.25], meleset: .12, arah: 13, lihat: .22, sigap: .7, ulti: .6, tebas: .75 },
    suhu: { nama: 'Suhu Kabel', tokoh: 'sling', ket: 'Jarang napak tanah. Katanya lahir juga ditarik kabel.', jeda: [.26, .5], meleset: .045, arah: 20, lihat: .1, sigap: .95, ulti: .95, tebas: 1 }
  };
  const OTOT = { jeda: [.14, .21], meleset: 0, arah: 26, lihat: .02, sigap: 1, ulti: 1, tebas: 1 };
  const baru = lv => ({ L: LV[lv], tunggu: 1.2, pikir: 0, g: { x: 0, y: 0 }, belok: 0, sisi: 1, ingat: [] }), acak = (a, b) => a + Math.random() * (b - a), miring = s => (Math.random() + Math.random() + Math.random() - 1.5) * s * 1.300;
  const salin = h => ({ ...h, kabel: h.kabel.map(k => ({ ...k })), ulti: null });
  // Nilai satu arah: makin kecil makin bagus. Terbang di tempat musuh = 0
  function nilai(h, a, m, ang, t) { const c = salin(h); c.jeda = 0; const k = A.tembak(c, a, t, ang); if (!k || k.b === null) return 9999; let dekat = 9999, i = 0; for (; i < 52; i++) { A.maju(c, { x: 0, y: 0 }, 1 / 60, t, ang); const s = i / 60, d = Math.hypot(m.x + m.vx * s * .6 - c.x, m.y + m.vy * s * .6 - c.y); if (d < dekat) dekat = d; if (i > 8 && !c.kabel.some(A.menarik)) break; } return Math.max(0, dekat - 60) + Math.hypot(m.x - c.x, m.y - c.y) * .12 + (A.laju(c) < 200 ? 60 : 0); }
  // Kembalian: { g: arah jalan, aksi: [['kabel', sudut] | ['tebas'] | ['putar'] | ['ulti']] }
  function langkah(b, h, m, dt, t, ang, teh) {
    const L = b.L, aksi = []; if (h.mati) { b.ingat.length = 0; return { g: { x: 0, y: 0 }, aksi }; } b.ingat.push({ t, x: m.x, y: m.y, vx: m.vx, vy: m.vy }); while (b.ingat.length > 2 && b.ingat[1].t <= t - L.lihat) b.ingat.shift(); const lama = b.ingat[0], kira = { x: lama.x + lama.vx * L.lihat * .7, y: lama.y + lama.vy * L.lihat * .7, vx: lama.vx, vy: lama.vy };
    const mau = h.hp < K.hp * .38 && teh ? A.TEH.map((p, i) => ({ ...p, vx: 0, vy: 0, i })).filter(p => teh[p.i]).sort((p, q) => A.jarak(h, p) - A.jarak(h, q))[0] || (m.mati ? null : kira) : m.mati ? null : kira, d = A.jarak(h, m);
    // jalan kaki: mendekat, lalu mengitari
    b.belok -= dt; if (b.belok <= 0) { b.belok = acak(.35, 1); b.sisi = Math.random() < .5 ? -1 : 1; } const tuju = mau || { x: A.L / 2 + b.sisi * 300, y: A.T / 2 - b.sisi * 260 }, a = Math.atan2(tuju.y - h.y, tuju.x - h.x), dt2 = Math.hypot(tuju.x - h.x, tuju.y - h.y), s = a + (dt2 < 230 && mau && mau.i === undefined ? b.sisi * 1.250 : b.sisi * .3); b.g = { x: Math.cos(s), y: Math.sin(s) };
    // jurus jarak dekat
    b.pikir -= dt; if (b.pikir <= 0 && !m.mati && !(m.kebal > 0)) { b.pikir = acak(.06, .16) + (1 - L.sigap) * .3; const siap = p => Math.random() < p; if (h.cdUlti <= 0 && d < K.jangkauUlti && (m.hp < A.lukaUlti(m) + 60 || m.tanda >= 1 && siap(L.ulti * .35)) && siap(L.ulti)) aksi.push(['ulti']); else if (h.cdPutar <= 0 && d < K.jangkauPutar && siap(L.sigap)) aksi.push(['putar']); else if (h.cdTebas <= 0 && d < K.jangkauTebas + 10 && siap(L.tebas)) aksi.push(['tebas']); }
    // kabel
    b.tunggu -= dt; if (b.tunggu <= 0 && mau && !h.ulti) { b.tunggu = acak(...L.jeda); let pilih = null, nilaiPilih = 9998; const mulai = Math.atan2(mau.y - h.y, mau.x - h.x); for (let i = 0; i < L.arah; i++) { const q = i === 0 ? mulai : mulai + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / (L.arah / 2) * 2.4 + acak(-.08, .08), v = nilai(h, q, mau, ang, t); if (v < nilaiPilih) { nilaiPilih = v; pilih = q; } } if (pilih !== null) aksi.push(['kabel', pilih + miring(L.meleset)]); }
    return { g: b.g, aksi };
  }
  return { LV, OTOT, baru, langkah };
})();
if (typeof module !== 'undefined') module.exports = Bot;
