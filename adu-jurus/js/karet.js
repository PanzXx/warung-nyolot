// Badan karet Rocco (kr): tangan dan kaki melar sampai ke lawan lalu membal pulang, tinjunya menggembung, leher dan pinggangnya ikut memanjang. Hanya gambar; jangkauan sungguhannya tetap kotak pukul di js/jurus.js.
// siap() dipanggil tiap gambar dari js/sosok.js dan mengisi L.kr, lalu js/tulang.js memakainya waktu menaruh tulang.
const Karet = (() => {
  const { max, min, abs, exp, cos, sin, hypot, round } = Math, { ST, LIST } = Laga, jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const URUT = ['R', 'L', 'KR', 'KL'], HERO = { kr: 1 };
  // Seberapa besar tinjunya di pukulan penutup jurus itu (1 = biasa). Pamungkas ditulis sendiri: [langkah, anggota badan, besar tinju, lama menahan]
  const BESAR = { kr_a4: 1.9, kr_a8: 3.6, kr_m1: 2.3, kr_m3: 5.2, kr_b3: 2.4, kr_ab: 1.7, kr_u3: 2.2, kr_au: 1.6 };
  // [langkah, anggota badan, besar, lama menahan, tinggi sasaran 0..1]
  const ULTI = { kr_ul: [[20, 'KR', 1, 3, .16], [32, 'KL', 1.5, 4, .5], [62, 'KR', 1.4, 2, .9], [72, 'KL', 1.3, 2, .6], [82, 'R', 1.7, 3, .62], [82, 'L', 1.7, 3, .52], [92, 'KR', 1.6, 3, .8], [92, 'KL', 1.6, 3, .7],
    ...[120, 132, 144, 156, 168, 180, 192, 204, 216, 228].map((t, i) => [t + 5, i & 1 ? 'L' : 'R', 1.5, 3, .6, .55]), [245, 'R', 1.4, 8, .6], [260, 'KR', 1.7, 4, .62], [260, 'KL', 1.7, 4, .5], [284, 'KR', 1.3, 1, .7], [289, 'L', 1.5, 1, .6], [294, 'KL', 1.3, 1, .45], [299, 'R', 1.5, 1, .75], [304, 'KR', 1.3, 1, .8], [309, 'KL', 1.4, 1, .6], [322, 'KR', 2, 4, .7],
    [398, 'KR', 1.4, 2, .6], [428, 'KL', 1.5, 2, .6], [456, 'KR', 7, 2, .8], [492, 'R', 14, 7, .5]] };
  // Badan yang mulur: [langkah, tambahan panjang, lama naik, lama turun]. Minus = mengerut dulu
  const MULUR = { kr_ul: [[32, .28, 5, 9], [42, -.16, 6, 4], [52, .62, 6, 9], [79, .22, 5, 6], [92, .3, 4, 8], [250, -.12, 6, 5], [260, .42, 6, 10], [316, -.2, 6, 5], [323, .5, 6, 10], [379, .55, 30, 5], [388, .75, 5, 8], [408, .55, 5, 7], [456, .35, 5, 9], [486, .3, 12, 5], [494, .55, 5, 12], [526, -.18, 6, 12]] };
  const LEHER = { kr_ul: [[52, 1.0], [386, 1.2], [408, 1.4]] };
  const daftar = (V, m) => { const u = ULTI[m.id]; if (u && V.f.un) return u.map(([a, l, b, z, y, pd]) => ({ a, l, b, z: a + z, r: 9, y, pd })); const S = Gerak.sifat(V.id, V.an, m), n = S.length; return S.map((s, i) => { const tangan = s.l[0] !== 'K', b = i === n - 1 && BESAR[m.id] || (tangan ? 1.3 : 1); let l = s.l === 'W' ? 'R' : s.l; if (n > 4 && tangan && i < n - 1) l = i & 1 ? 'L' : 'R'; return { a: s.a, z: s.z, l, b, r: m.b[i] ? m.b[i].k[2] * .01 : 1.5, y: s.y, naik: s.jenis === 'angkat' }; }); };
  function siap(V, L, e, reset) {
    if (!HERO[V.id]) return; const K = L.kr || (L.kr = { k: [0, 0, 0, 0], p: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], tarik: [0, 0], b: [1, 1], kep: [1, 1, 1, 1], leher: 1, badan: 1, vl: 0, vb: 0, vk: [0, 0, 0, 0], ada: 0 }); if (reset) { K.leher = K.badan = 1; K.vl = K.vb = 0; K.kep = [1, 1, 1, 1]; }
    for (let i = 0; i < 4; i++) K.k[i] = 0; K.tarik[0] = K.tarik[1] = 0; const mau = [1, 1, 1, 1]; let mb = 1, ml = 1; const f = V.f, m = f && V.st === ST.JURUS ? LIST[f.j] : null, o = typeof Panggung !== 'undefined' && Panggung.V[1 - V.i] ? Panggung.V[1 - V.i].L : null;
    if (m) for (const s of daftar(V, m)) {
      const q = V.t - s.a, n = URUT.indexOf(s.l), besar = s.b > 1.5, lama = s.z - s.a, tg = f.un ? n : n < 2 ? n : -1, awal = -8 - 5 * s.b; if (q < min(-26, awal) || q > lama + 20) continue;
      if (tg >= 0) { mau[tg] = max(mau[tg], 1 + (s.b - 1) * halus(besar ? awal : -3, besar ? -4 : 0, q) * (1 - halus(lama + 5, lama + 15, q))); if (besar && n < 2 && !s.pd) { const w = halus(-18, -6, q) * (1 - halus(-3.4, -1.6, q)); K.tarik[tg] = max(K.tarik[tg], w * min(1.5, .4 + s.b * .16)); mb += w * .12; } }
      // melesat keluar, menempel sebentar, lalu membal pulang sambil berayun
      let k = q < -2.6 ? 0 : q < .4 ? 1 - ((.4 - q) / 3) ** 2 : q < lama + 1.6 ? 1 : exp(-.27 * (q - lama - 1.6)) * cos(.42 * (q - lama - 1.6)); if (k < 0) k *= .25; if (s.pd) k *= s.pd; if (abs(k) <= abs(K.k[n])) continue; K.k[n] = k; mb += k * .05; const T = K.p[n], jauh = o ? hypot(o.x - L.x, o.z - L.z) : 9, kena = o && jauh - .2 < s.r + .35, d = max(.55, (kena ? jauh : s.r) - .20 - .07 * (s.b - 1)), a = kena && jauh > .1 ? [(o.x - L.x) / jauh, (o.z - L.z) / jauh] : [L.hx, L.hz];
      T[0] = L.x + a[0] * d; T[2] = L.z + a[1] * d; T[1] = kena ? o.y + (f.un ? s.y * 1.65 : jepit((s.y === undefined ? .72 : s.y) * 1.65, n > 1 ? .45 : .75, 1.45)) : L.y + (s.naik ? 1.9 : n > 1 ? .95 : 1.25);
    }
    const film = m && f.un && MULUR[m.id]; if (film) { for (const [t, n, a, z] of film) mb += n * halus(t - a, t - 1, V.t) * (1 - halus(t, t + z, V.t)); for (const [t, n] of LEHER[m.id]) ml += n * halus(t - 5, t - 1, V.t) * (1 - halus(t + 1, t + 8, V.t)); }
    // adegan (js/tamat.js) mengatur sendiri tangannya: { q anggota, p letak di dunia, k melar, b besar tinju, w tarikan }
    if (K.film) { const F = K.film; K.film = null; K.k[F.q] = F.k; for (let i = 0; i < 3; i++) K.p[F.q][i] = F.p[i]; if (F.b) mau[F.q] = F.b; K.tarik[F.q] = F.w || 0; }
    if (V.st === ST.HINDAR || V.st === ST.TERJANG) mb = 1.18; if (!L.y || L.y < .02) { if (V.an === 'lari') mb = 1 + .05 * sin(V.umur * .5 || 0); } else if (V.st !== ST.KENA) mb = max(mb, 1 + jepit(abs(L.vy || 0) * .022, 0, .22)); if (V.st === ST.KENA || V.st === ST.TERBANG) ml = 1.35;
    const n = max(1, Math.ceil(e * 2)), h = min(e, 3) / n / 60; for (let i = 0; i < n; i++) { K.vl += ((ml - K.leher) * 420 - K.vl * 11) * h; K.leher += K.vl * h; K.vb += ((mb - K.badan) * 520 - K.vb * 17) * h; K.badan += K.vb * h; for (let q = 0; q < 4; q++) { K.vk[q] += ((mau[q] - K.kep[q]) * 1500 - K.vk[q] * 34) * h; K.kep[q] += K.vk[q] * h; } } K.leher = jepit(K.leher, .8, 3.4); K.badan = jepit(K.badan, film ? .72 : .86, film ? 2.2 : 1.45); for (let q = 0; q < 4; q++) K.kep[q] = jepit(K.kep[q], .9, 15);
  }
  // Kena pukul: leher dan pinggangnya terlempar, lalu membal
  function kejut(V, n) { const K = V.L && V.L.kr; if (!K) return; K.vl += 16 * n; K.vb += 3 * n; }
  // Letak di dunia menjadi letak di ruang badan js/tulang.js (nol di pinggul, x ke depan)
  function lokal(L, p, ox, py, tg, rot) { const dx = p[0] - L.x, dz = p[2] - L.z, x = (dx * L.hx + dz * L.hz) / tg - ox / tg, y = (p[1] - (L.y || 0)) / tg - py, z = (-dx * L.hz + dz * L.hx) / tg; if (!rot) return [x, y, z]; const c = cos(rot), s = sin(rot); return [x * c + y * s, -x * s + y * c, z]; }
  void round; return { HERO, siap, kejut, lokal };
})();
