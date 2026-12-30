// Tayangan ulang tumbang, hanya waktu pemainnya tepat dua. Gerak kedua badan dan tembakannya dicatat beberapa detik terakhir, lalu diputar dari mata yang menumbangkan.
// Pertandingan aslinya tetap berjalan; selama ditayangkan, M.H dan M.R ditukar sebentar tiap kali menggambar.
const Ulang = (() => {
  const LAMA = 5, JEDA = 1 / 30, AWAL = .7, MUNDUR = 2.35, EKOR = .4; let F = [], tt = 0, T = null; const PH = [{}, {}], PR = [{}, {}];
  const kosong = () => { F = []; tt = 0; T = null; }, aktif = () => !!T && T.jalan;
  const potret = p => ({ ...p, kait: { ...p.kait }, mag: [...p.mag], ef: { ...p.ef } });
  function rekam(dt) { if (M.orang.length !== 2 || M.t < 0 || M.akhir) return; tt += dt; if (tt < JEDA) return; tt = tt % JEDA; F.push({ t: M.t, H: M.H.map(potret), R: M.R.map(r => ({ ...r, bunyi: null })), E: [] }); while (F.length && F[0].t < M.t - LAMA) F.shift(); }
  // Tembakan dan pukulan dicatat di potret terakhir supaya jejak dan bunyinya ikut terulang
  const catat = (i, j) => { if (F.length && !aktif()) F[F.length - 1].E.push([i, j]); };
  // Aku baru tumbang oleh pemain i. arahnya dipakai waktu badannya pecah
  function siapkan(m) { T = M.orang.length === 2 && m.i !== m.j && !M.akhir ? { i: m.i, j: m.j, t0: Math.max(F.length ? F[0].t : M.t, M.t - MUNDUR), mati: M.t, m, jalan: false } : null; }
  const lama = () => AWAL + MUNDUR + EKOR;
  // true = bingkai ini digambar sebagai tayangan ulang
  function maju(dt) {
    const p = M.H[M.aku]; if (!T || p.hidup || M.akhir) { if (T) selesai(); return false; } if (p.matiT < AWAL) return false;
    if (!T.jalan) { T.G = F.filter(f => f.t >= T.t0 - .05); if (T.G.length < 8) { T = null; return false; } T.jalan = true; T.t = T.G[0].t; T.k = 0; T.simpan = { yaw: 0 }; Panggung.bersih(); Hud.ulang(true, nama(T.i)); for (const q of [0, 1]) { Object.assign(PR[q], T.G[0].R[q], { moncong: null }); } }
    T.t += dt; const G = T.G; if (p.matiT > lama() + .6) { selesai(); return false; }
    const lalu = T.k; while (T.k < G.length - 2 && G[T.k + 1].t <= T.t) T.k++; const a = G[T.k], b = G[Math.min(G.length - 1, T.k + 1)], u = jepit((T.t - a.t) / (b.t - a.t || 1), 0, 1);
    for (const q of [0, 1]) { const x = a.H[q], y = b.H[q], h = PH[q], sama = x.nyawa === y.nyawa && x.hidup === y.hidup; Object.assign(h, x); if (sama) { for (const k of ['x', 'y', 'z', 'vx', 'vz', 'pitch', 'tp', 'ty', 'bidik', 'undak']) h[k] = x[k] + (y[k] - x[k]) * u; h.yaw = x.yaw + Bot.beda(y.yaw, x.yaw) * u; } const mn = PR[q].moncong; Object.assign(PR[q], a.R[q], { moncong: mn }); if (sama) for (const k of ['fase', 'lari', 'jalan', 'tarik', 'naik', 'tekuk']) PR[q][k] = a.R[q][k] + (b.R[q][k] - a.R[q][k]) * u; }
    PH[T.i].hidup = 1; const asli = { H: M.H, R: M.R, aku: M.aku, guncang: M.guncang }; M.H = PH; M.R = PR; M.aku = T.i; M.ulang = true;
    try {
      for (let k = lalu + 1; k <= T.k; k++) for (const [i, j] of G[k].E) if (j.t === 'tembak') { M.R[i].apiT = .05; tembak(i, j, false); } else if (j.t === 'pukul') Sfx.di('ayun1', M.H[i].x, M.H[i].y + 1, M.H[i].z, { v: .9 });
      if (!T.pecah && T.t >= T.mati) { T.pecah = 1; const q = G.filter(f => f.H[T.j].hidup).pop(); if (q) { Object.assign(PH[T.j], q.H[T.j]); const o = tokoh(T.j); o.merah = 0; const s = PH[T.i], dx = o.x - s.x, dz = o.z - s.z, l = Math.hypot(dx, dz) || 1; Panggung.pecah(o, [dx / l, .3, dz / l], 7); Sfx.di('tumbang', o.x, o.y + 1, o.z, { v: 1 }); PH[T.j].hidup = 0; } } if (T.pecah) PH[T.j].hidup = 0;
      kameraKu(dt); lukis(dt);
    } finally { M.H = asli.H; M.R = asli.R; M.aku = asli.aku; M.ulang = false; M.guncang = 0; }
    Hud.pilihan(M.H[M.aku]); return true;
  }
  function selesai() { if (T && T.jalan) { Panggung.bersih(); Hud.ulang(false); } T = null; }
  return { kosong, rekam, catat, siapkan, maju, selesai, aktif, lama };
})();
