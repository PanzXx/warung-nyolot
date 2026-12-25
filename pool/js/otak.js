// Pencari tembakan: mencoba banyak tembakan lewat Fisika.sim (langkah waktunya sama dengan tembakan sungguhan, jadi hasilnya persis),
// lalu memilih yang terbaik. Berjalan sebagai Web Worker, atau dimuat biasa di Node untuk diuji.
// gaya 'agresif' = masuk terus dan bola putih parkir di tempat enak. 'freestyle' = mengutamakan pantulan, bola 8 wajib lewat pantulan.
if (typeof importScripts === 'function') importScripts(...['fisika', 'aturan', 'bot'].map(n => n + '.js' + self.location.search));
const Otak = (() => {
  const { R, W, H, DT, SPIN_K } = Fisika, D = 2 * R, r = Math.random, acak = () => r() * 2 - 1, jepit = (v, a, b) => Math.max(a, Math.min(b, v)), kini = () => performance.now();
  const kocok = a => { for (let i = a.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const tembakan = (a, v, sx, sy, c) => ({ dx: Math.cos(a), dy: Math.sin(a), v: jepit(v, .05, 1), sx, sy, ...(c && c.pindah ? { cx: c.x, cy: c.y } : {}) });

  // Coba satu tembakan. null = foul, bola putih masuk, atau bola 8 masuk sebelum waktunya
  function coba(G, tem) {
    const sah = Aturan.sasaran(G), boleh8 = sah[0] === 8 && !!G.kel[G.giliran]; let kena = false;
    const res = Fisika.sim(G.b, tem, { henti: e => { if (e.k === 'p') return e.a === 0 || e.a === 8 && !boleh8; if (e.k === 'b' && !kena && e.a === 0) { kena = true; return !G.pertama && !sah.includes(e.b); } return false; } });
    if (!res) return null; const o = Aturan.hitung(G, res); return o.info.foul || o.info.ulang || o.G.menang === 1 - G.giliran ? null : { tem, G: o.G, info: o.info, ev: res.ev, menang: o.G.menang === G.giliran };
  }
  // Seberapa enak meja ini untuk tembakan berikutnya. Makin besar makin enak
  function posisi(G) { const k = Bot.kandidat(G, { pilih: 6, bank: false }); if (!k.length) return -130; const lain = k.find(q => q.t !== k[0].t); return k[0].base + (lain ? Math.max(0, lain.base) * .3 : 0) + (k[2] ? Math.max(0, k[2].base) * .1 : 0); }

  // Arah bola putih supaya bola sasaran lari tepat ke lubang, sudah termasuk belokan akibat gesekan dan putaran (throw)
  function betulkan(G, k, v, sx, sy) {
    const o = G.b[k.t], cx = k.cx ?? G.b[0].x, cy = k.cy ?? G.b[0].y, P = Fisika.MULUT[k.k], mau = Math.atan2(P[1] - o.y, P[0] - o.x);
    const lari = a => {
      const c = { id: 0, x: cx, y: cy, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }, b = { id: 1, x: o.x, y: o.y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }, s = SPIN_K * DT; Fisika.pukul(c, tembakan(a, v, sx, sy));
      for (let i = 0; i < 4000; i++) { Fisika.gulir(c, DT); c.wz = c.wz > s ? c.wz - s : c.wz < -s ? c.wz + s : 0; c.x += c.vx * DT; c.y += c.vy * DT; const x = b.x - c.x, y = b.y - c.y; if (x * x + y * y < D * D) { Fisika.bolaBola(c, b, [], 0); let e = Math.atan2(b.vy, b.vx) - mau; if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; return e; } if (c.vx * c.vx + c.vy * c.vy < 4) break; }
      return null;
    };
    let a = Math.atan2(k.dy, k.dx), e = lari(a), b = a + .0015, f = lari(b); if (e === null || f === null) return null;
    for (let i = 0; i < 5 && Math.abs(e) > .0008; i++) { if (f === e) break; const n = a - jepit(e * (b - a) / (f - e), -.03, .03); b = a; f = e; a = n; e = lari(a); if (e === null) return null; }
    return Math.abs(e) < .012 ? a : null;
  }

  // Pecah: coba banyak pukulan dari belakang garis, ambil yang memasukkan bola dan menyisakan meja enak
  function* pecah(G, sampai) {
    let best = null, sc = -1e9; for (let i = 0; i < 4000; i++) {
      const c = i ? { x: W / 4 - r() * 240, y: H / 2 + acak() * 300, pindah: true } : { x: G.b[0].x, y: G.b[0].y, pindah: true }, a = Math.atan2(G.b[1].y - c.y, G.b[1].x - c.x) + acak() * .02, h = coba(G, tembakan(a, .86 + r() * .14, acak() * .3, acak() * .5, c)); yield 0;
      if (h) { const n = h.info.masuk.length, v = h.info.lanjut ? 500 + n * 40 + posisi(h.G) : 0; if (v > sc) { sc = v; best = { tem: h.tem, skor: v, trik: 0 }; } } if (kini() > sampai && best) break;
    }
    return best;
  }

  // ---------- agresif ----------
  const TENAGA = [.95, 1.15, 1.45, 1.9, 2.6], ATAS = [0, -.45, .45, -.8, .8], SAMPING = [0, .45, -.45], RAMU = []; for (const f of TENAGA) for (const y of ATAS) for (const x of SAMPING) RAMU.push([f, y, x]);
  function satu(G, k, [f, sy, sx]) { const v = jepit(Bot.tenaga(k) * f, .06, 1), a = betulkan(G, k, v, sx, sy); return a === null ? null : coba(G, tembakan(a, v, sx, sy, k.cx === undefined ? null : { x: k.cx, y: k.cy, pindah: true })); }
  function* agresif(G, sampai) {
    const L = Bot.kandidat(G, { pilih: G.cit ? 20 : 10, bank: false }), ada = [], tengah = kini() + (sampai - kini()) * .6; let urut = [RAMU[0], RAMU[15], ...kocok(RAMU.slice())];
    luar: for (const m of urut) for (const k of L) { const h = satu(G, k, m); yield 0; if (h && h.menang) return { tem: h.tem, skor: 1e6, trik: 0 }; if (h && h.info.lanjut) ada.push([1000 + 25 * h.info.punya + posisi(h.G), h]); if (kini() > tengah) break luar; }
    if (!ada.length) return null; ada.sort((a, b) => b[0] - a[0]); let best = ada[0][1], sc = -1e9;
    // Yang teratas dicoba selangkah lagi: dari tempat parkirnya, apa benar ada bola berikutnya yang masuk?
    for (const [n, h] of ada.slice(0, 14)) {
      let lanjut = -500; for (const k of Bot.kandidat(h.G, { pilih: 3, bank: false })) for (const m of [RAMU[15], RAMU[18], RAMU[21], RAMU[30]]) { const q = satu(h.G, k, m); yield 0; if (q && (q.menang || q.info.lanjut)) lanjut = Math.max(lanjut, q.menang ? 300 : posisi(q.G)); }
      if (n + lanjut > sc) { sc = n + lanjut; best = h; } if (kini() > sampai) break;
    }
    return { tem: best.tem, skor: sc, trik: 0 };
  }

  // ---------- freestyle ----------
  // Arah-arah yang menyentuh bola sah, dikelompokkan menurut berapa kali bola putihnya memantul dulu
  function celah(G, c) {
    const sah = Aturan.sasaran(G), K = [[], [], [], []], n = 1600; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, j = Fisika.jalur(G.b, c.x, c.y, Math.cos(a), Math.sin(a), 3); if (j.kena && sah.includes(j.kena.id)) K[Math.min(3, j.seg.length - 1)].push(a); } return K;
  }
  // Nilai pamer: pantulan bola yang masuk, pantulan bola putih sebelum kena, estafet antarbola, dan banyak bola sekaligus.
  // Pantulan di bibir lubang sesaat sebelum jatuh tidak dihitung
  function pamer(h) {
    const pantul = (id, dari, sampai) => { let n = 0, t = -1; for (const e of h.ev) if (e.k === 'c' && e.a === id && e.t >= dari && e.t < sampai && e.t - t > .04) { n++; t = e.t; } return n; };
    const awal = h.ev.find(e => e.k === 'b' && e.a === 0), kick = pantul(0, 0, awal.t); let best = { n: 0, bank: 0, estafet: 0 };
    for (const e of h.ev) if (e.k === 'p' && (h.menang ? e.a === 8 : Aturan.jenisOf(e.a) === h.G.kel[h.G.giliran] || !h.G.kel[h.G.giliran])) { const bank = pantul(e.a, 0, e.t - .12), estafet = e.a === awal.b ? 0 : 1, n = bank * 3 + estafet * 1.5; if (n >= best.n) best = { n, bank, estafet }; }
    return { pantulan: kick + best.bank, nilai: kick * 2.5 + best.n + Math.max(0, h.info.masuk.length - 1) * 2 + Math.min(4, pantul(0, awal.t, 99)) * .3 };
  }
  function* freestyle(G, sampai, batas) {
    const hitam = Aturan.sasaran(G)[0] === 8; let best = null, sc = -1e9, biasa = null; const tempat = [];
    const tambahTempat = () => { let c = { x: G.b[0].x, y: G.b[0].y, pindah: G.cit }; if (G.cit) for (let i = 0; i < 40; i++) { const x = R + 4 + r() * (W - D - 8), y = R + 4 + r() * (H - D - 8); if (Bot.bebas(G, x, y)) { c = { x, y, pindah: true }; break; } } const K = celah(G, c), isi = [0, 1, 2, 3].filter(i => K[i].length); if (isi.length) tempat.push({ c, K, isi }); };
    for (let i = 0; i < (G.cit ? 6 : 1); i++) { tambahTempat(); yield 0; } if (!tempat.length) return null;
    const nilai = h => { const p = pamer(h); if (hitam && !p.pantulan) return; const v = (h.menang ? 3000 : 0) + p.nilai * 100 + (h.menang ? 0 : Math.max(-130, posisi(h.G)) * .6); if (v > sc) { sc = v; best = { tem: h.tem, skor: v, trik: p.pantulan, asal: h }; } };
    for (let i = 0; ; i++) {
      const T = tempat[Math.floor(r() * tempat.length)]; let tem;
      if (best && r() < .25) { const q = best.tem, a = Math.atan2(q.dy, q.dx) + acak() * .004; tem = { ...q, dx: Math.cos(a), dy: Math.sin(a), v: jepit(q.v + acak() * .05, .05, 1), sx: jepit(q.sx + acak() * .15, -.8, .8), sy: jepit(q.sy + acak() * .15, -.8, .8) }; } // poles yang terbaik
      else { const g = T.K[T.isi[Math.floor(r() * T.isi.length)]]; tem = tembakan(g[Math.floor(r() * g.length)] + acak() * .002, .35 + r() * .65, acak() * .7, acak() * .7, T.c); }
      const h = coba(G, tem); yield 0; if (h && (h.menang || h.info.lanjut)) nilai(h); const t = kini(); if (t > sampai && (best || !hitam || t > batas)) break;
    }
    return best;
  }

  // ---------- tidak ada yang masuk: kunci lawan ----------
  function* aman(G, sampai) {
    let best = null, sc = -1e9; const c = G.cit ? (([x, y]) => ({ x, y, pindah: true }))(Bot.spotBebas(G, W / 4, H / 2)) : G.b[0], arah = celah(G, c).flat();
    while (arah.length) { const h = coba(G, tembakan(arah[Math.floor(r() * arah.length)] + acak() * .002, .12 + r() * .5, 0, acak() * .6, c)); yield 0; if (h && !h.menang) { const v = h.info.lanjut ? 500 + posisi(h.G) : -posisi(h.G); if (v > sc) { sc = v; best = { tem: h.tem, skor: v - 2000, trik: 0 }; } } if (kini() > sampai) break; }
    return best;
  }
  function* cari(G, gaya, ms = 2200) {
    const t0 = kini(), hitam = Aturan.sasaran(G)[0] === 8; if (G.pertama) return yield* pecah(G, t0 + ms); let h = null;
    if (gaya === 'freestyle') { h = yield* freestyle(G, t0 + ms * 1.3, t0 + ms * 4); if (!h && hitam) return (yield* aman(G, kini() + ms * .3)) || { tem: Bot.pilih(G, 'susah'), skor: -9e9, trik: 0 }; }
    if (!h) h = yield* agresif(G, kini() + ms); if (!h && gaya !== 'freestyle') h = yield* freestyle(G, kini() + ms * .6, kini() + ms * 1.2); if (!h) h = yield* aman(G, kini() + ms * .5);
    return h || { tem: Bot.pilih(G, 'iblis'), skor: -9e9, trik: 0 };
  }
  function pilih(G, gaya, ms) { const it = cari(G, gaya, ms); let q; do q = it.next(); while (!q.done); return q.value; }
  return { cari, pilih, coba, pamer };
})();
if (typeof importScripts === 'function') self.onmessage = e => { const { id, G, gaya, ms } = e.data, h = Otak.pilih(G, gaya, ms); self.postMessage({ id, tem: h.tem, skor: h.skor, trik: h.trik }); };
if (typeof module !== 'undefined') module.exports = Otak;
