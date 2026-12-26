// Lawan bot. Ia mencoba belasan arah kabel di kepalanya memakai fisika yang sama dengan pemain, lalu memilih yang paling lewat di badanmu.
// Tidak curang: jurus, cooldown, dan darahnya sama. Bedanya tiap level hanya cepat berpikir, ketelitian, dan rajinnya.
const Bot = (() => {
  const A = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), { K } = A;
  // jeda = detik antar kabel, meleset = simpangan bidikan (radian), arah = banyak arah yang dicoba, lihat = telat melihat posisimu
  const LV = {
    kendor: { nama: 'Ujang Kendor', tokoh: 'derek', gaya: { pedang: 'sapu', kabel: 'jemuran' }, rekan: 'Asep Kendor', gaya2: { kabel: 'jemuran' }, ket: 'Kabelnya sering nyangkut di niat doang. Cocok buat belajar.', jeda: [1.5, 2.6], meleset: .3, arah: 7, lihat: .4, sigap: .35, ulti: .25, tebas: .45 },
    kawat: { nama: 'Teh Rantai', tokoh: 'rantai', gaya: { pedang: 'gergaji', kabel: 'rantai' }, rekan: 'Mang Rantai', gaya2: { kabel: 'rantai' }, ket: 'Udah hafal letak semua tiang. Jangan diam di jalan.', jeda: [.7, 1.25], meleset: .12, arah: 13, lihat: .22, sigap: .7, ulti: .6, tebas: .75 },
    suhu: { nama: 'Suhu Kabel', tokoh: 'sling', gaya: { kostum: 'ninja', kabel: 'listrik', efek: 'petir' }, rekan: 'Murid Suhu', gaya2: { kabel: 'listrik' }, ket: 'Jarang napak tanah. Katanya lahir juga ditarik kabel.', jeda: [.26, .5], meleset: .045, arah: 20, lihat: .1, sigap: .95, ulti: .95, tebas: 1 }
  };
  const OTOT = { jeda: [.14, .21], meleset: 0, arah: 26, lihat: .02, sigap: 1, ulti: 1, tebas: 1 };
  const baru = lv => ({ L: LV[lv], tunggu: 1.2, pikir: 0, g: { x: 0, y: 0 }, belok: 0, sisi: 1, ingat: [] }), acak = (a, b) => a + Math.random() * (b - a), miring = s => (Math.random() + Math.random() + Math.random() - 1.5) * s * 1.300;
  const salin = h => ({ ...h, kabel: h.kabel.map(k => ({ ...k })), ulti: null });
  // Arena besar: musuh sering terhalang batu, jadi dicari dulu jalannya di petak kasar, lalu yang dituju titik terjauh di jalan itu yang tidak terhalang
  const PETAK = 72; let petaGrid = -1, G = null, lebar = 0; function grid() { if (petaGrid === A.peta) return; petaGrid = A.peta; lebar = Math.ceil(A.L / PETAK); G = new Uint8Array(lebar * Math.ceil(A.T / PETAK)); for (let i = 0; i < G.length; i++) { const c = { x: (i % lebar + .5) * PETAK, y: (Math.floor(i / lebar) + .5) * PETAK, vx: 0, vy: 0 }, x = c.x, y = c.y; A.tabrak(c, null); G[i] = Math.hypot(c.x - x, c.y - y) > 14 ? 1 : 0; } }
  const petak = p => { const x = Math.min(lebar - 1, Math.max(0, Math.floor(p.x / PETAK))), y = Math.min(G.length / lebar - 1, Math.max(0, Math.floor(p.y / PETAK))); return y * lebar + x; };
  function rute(h, m) { grid(); const dari = petak(h), ke = petak(m), jauh = new Int16Array(G.length).fill(-1), antre = [ke], S = [1, -1, lebar, -lebar]; jauh[ke] = 0; for (let q = 0; q < antre.length && jauh[dari] < 0; q++) { const i = antre[q]; for (const s of S) { const j = i + s; if (j < 0 || j >= G.length || Math.abs(j % lebar - i % lebar) > 1 || jauh[j] >= 0 || G[j] && j !== dari) continue; jauh[j] = jauh[i] + 1; antre.push(j); } } if (jauh[dari] < 0) return m; let i = dari, hasil = null; for (let n = 0; n < 24 && jauh[i] > 0; n++) { let b = i; for (const s of [...S, lebar + 1, lebar - 1, -lebar + 1, -lebar - 1]) { const j = i + s; if (j >= 0 && j < G.length && Math.abs(j % lebar - i % lebar) <= 1 && jauh[j] >= 0 && jauh[j] < jauh[b]) b = j; } if (b === i) break; i = b; const p = { x: (i % lebar + .5) * PETAK, y: (Math.floor(i / lebar) + .5) * PETAK }; if (!A.tembus(h.x, h.y, p.x, p.y)) { if (hasil) break; } hasil = p; } return hasil ? { ...hasil, vx: 0, vy: 0, i: -1 } : m; }
  // Nilai satu arah: makin kecil makin bagus. Terbang di tempat musuh = 0
  function nilai(h, a, m, ang, t) { const c = salin(h); c.jeda = 0; const k = A.tembak(c, a, t, ang); if (!k || k.b === null) return 9999; let dekat = 9999, i = 0; for (; i < (A.PETA[A.peta].mini ? 60 : 52); i++) { A.maju(c, { x: 0, y: 0 }, 1 / 60, t, ang); const s = i / 60, d = Math.hypot(m.x + m.vx * s * .6 - c.x, m.y + m.vy * s * .6 - c.y); if (d < dekat) dekat = d; if (i > 8 && !c.kabel.some(A.menarik)) break; } return Math.max(0, dekat - 60) + Math.hypot(m.x - c.x, m.y - c.y) * .12 + (A.laju(c) < 200 ? 60 : 0); }
  // Kembalian: { g: arah jalan, aksi: [['kabel', sudut] | ['tebas'] | ['putar'] | ['ulti']] }
  function langkah(b, h, m, dt, t, ang, teh) {
    const L = b.L, aksi = []; if (h.mati) { b.ingat.length = 0; return { g: { x: 0, y: 0 }, aksi }; } b.ingat.push({ t, x: m.x, y: m.y, vx: m.vx, vy: m.vy }); while (b.ingat.length > 2 && b.ingat[1].t <= t - L.lihat) b.ingat.shift(); const lama = b.ingat[0], kira = { x: lama.x + lama.vx * L.lihat * .7, y: lama.y + lama.vy * L.lihat * .7, vx: lama.vx, vy: lama.vy };
    let mau = h.hp < K.hp * .38 && teh ? A.TEH.map((p, i) => ({ ...p, vx: 0, vy: 0, i })).filter(p => teh[p.i]).sort((p, q) => A.jarak(h, p) - A.jarak(h, q))[0] || (m.mati ? null : kira) : m.mati ? null : kira, d = A.jarak(h, m);
    if (mau && A.PETA[A.peta].mini) { b.rute = (b.rute || 0) - dt; if (b.rute <= 0 || !b.lewat) { b.rute = .3; b.lewat = Math.hypot(mau.x - h.x, mau.y - h.y) > 320 && !A.tembus(h.x, h.y, mau.x, mau.y) ? rute(h, mau) : mau; } if (b.lewat.i === -1) mau = b.lewat; }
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
