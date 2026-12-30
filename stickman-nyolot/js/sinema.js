// SINEMA: potongan adegan waktu rantai serangan berhasil sampai ujung. Simulasinya berhenti sebentar untuk dua-duanya (S.fk, lamanya S.sn), jadi tidak ada yang dirugikan, dan di sini hanya gambarnya.
// Tiga potongan tiap hero: [gerak, pukulan ke berapa, rupa, sasaran rontgen]. Penuh = ketiganya, singkat = satu saja bergantian.
// Rupa: warna = arenanya sendiri tapi diredupkan, merah / putih / hitam = dua siluet di atas satu warna, rontgen = tulang lawannya kelihatan dan retak. Jangan semua hitam-merah-putih: sisakan satu yang berwarna
const Sinema = (() => {
  const Q = Pose.TITIK, { ST, LIST } = Tarung, D = Jurus.D, rnd = Efek.rnd, jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = u => u * u * (3 - 2 * u), HITAM = [.012, .010, .014], TULANG = [.93, .91, .84], DARAH = [.74, .015, .03];
  const POTONG = {
    dp: [['a5', 0, 'warna'], ['a7', 0, 'merah'], ['a8', 0, 'rontgen', 'kepala']], kt: [['a3', 0, 'putih'], ['a5', 1, 'warna'], ['a6', 0, 'merah']], tb: [['a7', 1, 'warna'], ['a1', 0, 'rontgen', 'dada'], ['a5', 0, 'hitam']],
    kp: [['a4', 0, 'warna'], ['ab', 0, 'putih'], ['a7', 0, 'rontgen', 'kepala']], tj: [['a5', 1, 'warna'], ['a3', 1, 'rontgen', 'dada'], ['m1', 1, 'merah']], sb: [['a5', 0, 'warna'], ['a6', 3, 'rontgen', 'dada'], ['a6', 4, 'merah']],
    lm: [['a3', 0, 'merah'], ['a5', 0, 'warna'], ['a4', 0, 'rontgen', 'kaki']], gb: [['a3', 1, 'warna'], ['a5', 0, 'rontgen', 'kepala'], ['a7', 1, 'hitam']], gr: [['a6', 1, 'warna'], ['a5', 0, 'merah'], ['a6', 5, 'rontgen', 'dada']],
    ng: [['a4', 0, 'warna'], ['a6', 3, 'rontgen', 'dada'], ['a5', 0, 'merah']], kb: [['a3', 1, 'warna'], ['a4', 0, 'rontgen', 'kepala'], ['a5', 0, 'merah']], md: [['a5', 0, 'putih'], ['a7', 0, 'warna'], ['a3', 1, 'rontgen', 'kepala']], jr: [['a4', 0, 'warna'], ['a5', 0, 'hitam'], ['a6', 3, 'rontgen', 'dada']],
    sk: [['a5', 1, 'warna'], ['a7', 0, 'putih'], ['a4', 0, 'rontgen', 'kepala']], hk: [['a3', 1, 'warna'], ['a4', 0, 'rontgen', 'kepala'], ['a8', 2, 'merah']], vp: [['a5', 0, 'warna'], ['a3', 1, 'rontgen', 'dada'], ['a6', 3, 'hitam']],
    pj: [['a3', 1, 'rontgen', 'kepala'], ['a5', 0, 'rontgen', 'dada'], ['a8', 0, 'merah']]
  };
  // [dasar, petarung, efek, garis, yang dipukul]
  const PALET = { merah: [[.60, .015, .025], HITAM, [.96, .94, .90], [.32, .004, .012]], putih: [[.93, .92, .89], HITAM, DARAH, [.80, .78, .75]], hitam: [HITAM, TULANG, DARAH, [.17, .008, .018]], rontgen: [[.010, .012, .018], [.075, .080, .098], DARAH, [.045, .010, .016], [.20, .020, .032]] };
  const LAMA = [32, 40, 34], PENUH = 106; let G = null, A = null, B = null, S = null, K = [], ke = -1, x0 = 0, a = 1, mulaiT = 0, kena = false, nomor = 2e6, retak = null, singkat = false, tLalu = 0;
  const waktu = () => S.sn - S.fk;

  function mulai(alat, VV, s, e) {
    const P = POTONG[VV[e.i].id]; if (!P) return false; G = alat; S = s; A = VV[e.i]; B = VV[1 - e.i]; a = B.x >= A.x ? 1 : -1; x0 = jepit(B.x, -560, 560); singkat = e.k < 3; K = singkat ? [P[e.k]] : P; ke = -1; tLalu = 0;
    for (const V of VV) Object.assign(V, { spin: 0, rotT: 0, bk: 0, laju: 1, susut: 0, lipat: 0, melesat: false, vx: 0, vy: 0, sx: 0, sy: 0, kilat: 0, getar: 0, tunduk: 0, salto: 0, gelapMau: 0, gelap: 0 }); G.L.bingkai = 0; G.L.henti = 1; return true;
  }
  const lama = i => singkat ? S.sn : LAMA[i];
  function potongan(i) {
    ke = i; kena = false; retak = null; const [id, n, rupa] = K[i], no = A.id + '_' + id, m = D[no], udara = m.ud ? 60 : 0, jarak = jepit(m.b[n].k[2] * .62, 58, 124); Efek.bersih(); Sosok.bersih();
    A.hs = A.h = a; B.hs = B.h = -a; A.x0 = A.x1 = x0 - a * jarak; B.x0 = B.x1 = x0; A.y0 = A.y1 = B.y0 = B.y1 = udara; A.st = ST.JURUS; B.st = ST.KENA; A.mata = i ? 'biasa' : 'senang'; B.mata = 'kaget'; mulaiT = m.b[n].a;
    Sosok.peran(A, no, Math.max(0, mulaiT - 7), 'sinema' + i); Sosok.peran(B, B.id + '_tmlimbung', 20, 'sinema' + i); A.off.fill(0); B.off.fill(0); A.nomor = ++nomor; B.nomor = ++nomor; A.ta = A.tb = A.t = Math.max(0, mulaiT - 7); G.mulaiAnimasi(A); B.acara = 99; for (const V of [A, B]) for (const r of V.kain) r.baru = true;
    const L = G.L, warna = rupa === 'warna'; L.redupMau = warna ? .72 : 0; L.redup = L.redupMau; L.redupC = [.10, .09, .12]; L.lajuMau = L.laju = warna ? .10 : 0; G.fx.laju[0] = a; G.fx.laju[1] = 0; G.fx.palet = warna ? null : PALET[rupa]; G.suara(i ? 'ayunB' : 'hening'); G.k0.trauma = 0;
  }
  // Dipanggil Panggung sebelum sosoknya dihitung
  function gerak(dt) {
    let t = Math.max(tLalu, waktu()), i = 0; tLalu = t; while (i < K.length - 1 && t >= lama(i)) t -= lama(i++); if (i !== ke) potongan(i); const n = lama(i), [id, , rupa, bagian] = K[i], u = jepit((t - 8) / (n - 8), 0, 1);
    A.ta = A.tb = t < 8 ? Math.max(0, mulaiT - 7) + (mulaiT - Math.max(0, mulaiT - 7)) * (t / 8) ** 1.6 : mulaiT + 3.4 * (1 - (1 - u) ** 2); const dorong = t < 8 ? 0 : 26 * (1 - (1 - u) ** 3); B.x0 = B.x1 = x0 + a * dorong; A.x0 = A.x1 = A.x0; A.hs = a; B.hs = -a;
    if (t >= 8 && !kena) { kena = true; Sosok.peran(B, B.id + '_tmkaget', 0, 'sinema+' + i); B.nomor = ++nomor; B.acara = 99; B.lam = .5; benturan(rupa, bagian); } if (kena) B.ta = B.tb = 30 * u;
    const ron = rupa === 'rontgen', yF = B.y0 + (ron ? bagian === 'kepala' ? 142 : bagian === 'kaki' ? 58 : 108 : 96), lebar = (ron ? 400 : i ? 560 : 500) * Math.max(1, G.K.w / G.K.h / 2.2), zoom = t < 8 ? 1.10 - .10 * t / 8 : 1 - .09 * u, k0 = G.k0;
    k0.fokus = { x: x0 + a * (ron ? 6 : -20) + a * dorong * .4, y: yF, w: lebar * zoom, m: 0, r: 9, lama: 3 }; k0.m = a * [.05, -.06, .04][i % 3] * (1 - .5 * u) * (G.tenang < 1 ? .3 : 1); k0.mv = 0;
  }
  // Letak bagian badan yang kena, mengikuti posenya
  const titik = b => { const T = B.T, P = (p, q, u) => [T[Q[p] * 2] * (1 - u) + T[Q[q] * 2] * u, T[Q[p] * 2 + 1] * (1 - u) + T[Q[q] * 2 + 1] * u]; return b === 'kepala' ? P('kepala', 'leher', .1) : b === 'kaki' ? P('lututF', 'tumitF', .5) : P('dada', 'perut', .3); };
  function benturan(rupa, bagian) {
    const [x, y] = titik(bagian), t = a > 0 ? 0 : Math.PI, warna = rupa === 'warna'; G.goyang(.55); G.suara(rupa === 'rontgen' ? 'jebol' : 'telakB'); if (rupa === 'rontgen') G.suara('patah'); else G.suara('belah');
    Efek.darah(x, y, a > 0 ? .5 : Math.PI - .5, warna ? 16 : 12, 1.25); Efek.percik(x, y, a > 0 ? .3 : Math.PI - .3, 16, warna ? G.C.putih : [1, 1, 1], 1.2, .9); if (rupa !== 'rontgen') { const r = a * rnd(.35, .8); Efek.garis(x - Math.cos(r) * 330, y - Math.sin(r) * 330, x + Math.cos(r) * 330, y + Math.sin(r) * 330, 13, G.C.putih, 22); Efek.tinta(x, y, t, 74, DARAH); }
    if (warna) { Efek.bintang(x, y, 90, G.C.putih, 10); G.kaburkan(x, y, .06); } retak = { x, y, bagian, R: Array.from({ length: 7 }, (_, k) => ({ a: k / 7 * 6.283 + rnd(-.3, .3), l: rnd(26, 52), b: rnd(-.5, .5) })) };
  }
  // Tulang lawan digambar di atas siluetnya. p = sudah separah apa retaknya (0..1)
  function tulang(w) {
    const T = B.T, z = w.akhirB, P = n => [T[Q[n] * 2], T[Q[n] * 2 + 1]], C = TULANG, C2 = [.62, .60, .56], n = lama(ke), t = tLalu - (singkat ? 0 : ke ? ke > 1 ? 72 : 32 : 0), p = kena ? 1 - (1 - jepit((t - 8) / 14, 0, 1)) ** 3 : 0, bagian = K[ke][3], batang = (p0, p1, r = 2.3, c = C) => { z.kapsul(p0[0], p0[1], p1[0], p1[1], r, r * .86, c); const dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * r * .8, ny = dx / d * r * .8; for (const [q, s] of [[p0, 1], [p1, 1]]) for (const k of [-1, 1]) z.kapsul(q[0] + nx * k, q[1] + ny * k, q[0] + nx * k, q[1] + ny * k, r * 1.25, r * 1.25, c); };
    // tulang yang patah: dua potong yang terpisah dan miring
    const patah = (p0, p1, r) => { const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, g = 9 * p; z.kapsul(p0[0], p0[1], mx + nx * g - dx * .06 * p, my + ny * g - dy * .06 * p, r, r * .5, C); z.kapsul(mx - nx * g + dx * .06 * p, my - ny * g + dy * .06 * p, p1[0], p1[1], r * .5, r, C); };
    const pg = P('pinggul'), pr = P('perut'), dd = P('dada'), lh = P('leher'), kp = P('kepala'); for (const s of ['L', 'R']) { batang(P('bahu' + s), P('siku' + s), 2.2, s === 'L' ? C2 : C); batang(P('siku' + s), P('tangan' + s), 1.9, s === 'L' ? C2 : C); } const kaki = bagian === 'kaki'; for (const s of ['B', 'F']) { const c = s === 'B' ? C2 : C; batang(pg, P('lutut' + s), 2.9, c); if (kaki && s === 'F' && p > 0) patah(P('lututF'), P('tumitF'), 2.6); else batang(P('lutut' + s), P('tumit' + s), 2.3, c); batang(P('tumit' + s), P('jari' + s), 1.6, c); }
    const L = [pg, pr, dd, lh], di = u => { const v = u * 3, i = Math.min(2, Math.floor(v)), f = v - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; }; for (let i = 0; i <= 11; i++) { const q = di(i / 11); z.kapsul(q[0] - 2.2, q[1], q[0] + 2.2, q[1], 1.9, 1.9, i % 2 ? C : C2); }
    z.kapsul(pg[0] - 8, pg[1] + 3, pg[0], pg[1] - 3, 3, 3.4, C); z.kapsul(pg[0] + 8, pg[1] + 3, pg[0], pg[1] - 3, 3, 3.4, C);
    for (let i = 0; i < 5; i++) { const q = di(.44 + i * .105), l = 13 - Math.abs(i - 2) * 1.6, remuk = bagian === 'dada' ? p : 0; for (const s of [-1, 1]) { const f = remuk * (s * a < 0 ? 1 : .25), j = Math.sin(i * 5.1 + s) * f, x1 = q[0] + s * l - a * -4 * f, y1 = q[1] - 4 + j * 7; z.kapsul(q[0], q[1], q[0] + s * l * .6, q[1] + 1.5, 1.5, 1.4, C); z.kapsul(q[0] + s * l * (.6 + .16 * f), q[1] + 1.2 - f * 5 * Math.cos(i * 3), x1 + s * 3 * f, y1 - 2 - f * 3, 1.4, 1, C); } }
    // tengkorak: rahangnya copot kalau kepalanya yang kena
    const k = bagian === 'kepala' ? p : 0, h = B.hh, X = kp[0], Y = kp[1]; z.kapsul(X - h * 1.5, Y + 3, X + h * 1.5, Y + 3.5, 10.6, 10.2, C); z.kapsul(X + h * 2, Y - 5, X + h * 6.5, Y - 5, 4.4, 3.6, C); z.kapsul(X + h * 1 + a * 9 * k, Y - 10.5 - 5 * k, X + h * 7 + a * 13 * k, Y - 11 - 9 * k, 2.2, 2, C); for (let i = 0; i < 4; i++) z.kapsul(X + h * (2.4 + i * 1.6), Y - 7.4, X + h * (2.4 + i * 1.6), Y - 9, .5, .5, HITAM); z.kapsul(X + h * 5.6, Y + 2, X + h * 6.2, Y + 1.6, 3, 2.7, HITAM); z.kapsul(X - h * .8, Y + 2, X - h * .6, Y + 1.8, 2.5, 2.3, HITAM); z.kapsul(X + h * 8.6, Y - 2.6, X + h * 9, Y - 4, 1, .8, HITAM); if (k > 0) for (const [q, r] of [[-3, 9], [-7, 2], [3, 11]]) z.kapsul(X - a * 1, Y + 6, X + q * k, Y + 6 + (r - 6) * k, .9, .5, HITAM);
    if (retak && p > 0) { const c = titik(bagian); retak.x = c[0]; retak.y = c[1]; } if (retak && p > 0) for (const r of retak.R) { const l = r.l * p, x1 = retak.x + Math.cos(r.a) * l * .5, y1 = retak.y + Math.sin(r.a) * l * .5; z.kapsul(retak.x, retak.y, x1, y1, 1.9, 1.3, DARAH); z.kapsul(x1, y1, x1 + Math.cos(r.a + r.b) * l * .5, y1 + Math.sin(r.a + r.b) * l * .5, 1.3, .3, DARAH); }
  }
  function gambar(w) { if (ke >= 0 && K[ke][2] === 'rontgen') tulang(w); }
  function henti() { if (!G) return; for (const V of [A, B]) { V.kunci = ''; V.off.fill(0); for (const r of V.kain) r.baru = true; } const g = G; G.fx.palet = null; G.k0.fokus = null; G = null; ke = -1; g.L.laju = g.L.lajuMau = 0; }
  return { POTONG, mulai, gerak, gambar, henti, get aktif() { return !!G; }, get urut() { return A.i ? [0, 1] : [1, 0]; } };
})();
