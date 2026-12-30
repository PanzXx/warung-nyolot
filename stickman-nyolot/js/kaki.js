// Kaki semua hero selain Kebut (dia punya caranya sendiri di hero-kb.js). Dimuat sesudah semua hero-*.js, sebelum sosok.js.
// 1. Tiap serangan biasa punya kembaran (id + 'L') yang kedua kakinya bertukar tugas. Simulasi memilihnya bergantian (f.ks), jadi tiap sambungan kombo kaki belakang benar-benar maju ke depan
// 2. Telapak yang pindah jauh diangkat, bukan diseret
// 3. TENDANG = pukulan ke berapa yang memakai kaki, dan jenis tendangannya. Hanya rupa: letak kena dan lukanya tetap dari js/jurus.js
const Kaki = (() => {
  const P = Pose, I = P.IX, N = P.N, W = Jurus.W, D = Jurus.D, KK = [['fx', 'bx'], ['fy', 'by'], ['fa', 'ba'], ['fl', 'bl']].map(p => p.map(n => I[n])), [X, Y, A] = KK, jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = u => u * u * (3 - 2 * u);
  // letak telapak waktu terjulur, tinggi pinggul paling rendah, condong badan (ditambahkan), lama terjulur sesudah kena
  const JENIS = {
    lurus: { x: 108, y: 94, a: 62, py: 80, la: -20, tahan: 1.6, lipat: [30, 62, -46] }, sabit: { x: 104, y: 122, a: -14, py: 84, la: -30, tahan: 2, lipat: [-18, 62, -62] }, samping: { x: 112, y: 100, a: 22, py: 82, la: -36, tahan: 2, lipat: [22, 66, -40] },
    sapu: { x: 108, y: 8, a: 54, py: 46, la: -26, tahan: 2, lipat: [10, 26, -40] }, dengkul: { x: 50, y: 62, a: -62, py: 86, la: 4, tahan: 2.4, lipat: [4, 40, -56] }, tumit: { x: 98, y: 84, a: 14, py: 84, la: -14, tahan: 1.4, lipat: [52, 158, 62] }
  };
  const TENDANG = {
    dp: { a3: { 1: 'sabit' }, a6: { 1: 'samping', 3: 'lurus' }, aj: { 1: 'sapu' }, u2: { 1: 'sabit' } }, kt: { a5: { 0: 'lurus' }, aj: { 1: 'sabit' }, u3: { 0: 'samping' } }, tb: { a3: { 1: 'sabit' }, a4: { 2: 'lurus' }, a6: { 1: 'samping' }, aj: { 1: 'sapu' }, u2: { 1: 'lurus' } },
    kp: { a3: { 0: 'lurus' }, a6: { 1: 'dengkul', 2: 'lurus' }, aj: { 0: 'sapu' }, u2: { 0: 'dengkul' } }, tj: { a2: { 0: 'sabit' }, a3: { 1: 'dengkul' }, a5: { 0: 'samping' }, a6: { 1: 'lurus', 3: 'sabit', 5: 'samping', 7: 'tumit' }, a7: { 1: 'sabit' }, aj: { 0: 'sapu' }, u1: { 0: 'lurus' }, u2: { 1: 'sabit' } },
    sb: { a3: { 1: 'sabit' }, a4: { 1: 'lurus' }, a6: { 1: 'lurus', 3: 'samping' } }, lm: { a3: { 0: 'sabit' }, a6: { 1: 'lurus', 3: 'sabit' }, aj: { 0: 'sapu' }, u2: { 1: 'samping' } }, gb: { a2: { 0: 'lurus' }, a3: { 1: 'dengkul' }, a5: { 0: 'samping' }, a6: { 1: 'sabit', 3: 'lurus', 5: 'sabit', 6: 'dengkul' }, u1: { 0: 'lurus' }, u2: { 1: 'samping' } },
    gr: { a2: { 0: 'sabit' }, a3: { 0: 'dengkul' }, a6: { 1: 'samping', 3: 'sabit', 5: 'lurus' }, u1: { 0: 'samping' } }, ng: { a3: { 0: 'lurus' }, a6: { 1: 'sabit', 3: 'samping' }, aj: { 0: 'sapu' }, u2: { 1: 'lurus' } }, md: { a2: { 0: 'samping' }, a3: { 1: 'sabit' }, a6: { 1: 'lurus', 4: 'sabit' }, aj: { 1: 'sapu' }, u2: { 1: 'samping' } },
    jr: { a2: { 0: 'lurus' }, a3: { 1: 'samping' }, a6: { 1: 'sabit', 3: 'lurus' }, aj: { 0: 'sapu' }, u2: { 1: 'sabit' } },
    sk: { a2: { 0: 'samping' }, a6: { 1: 'sabit', 2: 'dengkul' }, aj: { 0: 'sapu' }, u2: { 0: 'sabit' } }, hk: { a2: { 0: 'sabit' }, a5: { 0: 'dengkul' }, a6: { 1: 'lurus', 3: 'sabit', 5: 'lurus' }, aj: { 1: 'sapu' }, u1: { 0: 'sabit' } }, vp: { a2: { 0: 'lurus' }, a3: { 0: 'dengkul' }, a6: { 1: 'sabit', 2: 'samping' }, aj: { 0: 'sapu' }, u1: { 0: 'lurus' }, u2: { 1: 'tumit' } }
  };
  const jejak = {}; // id animasi -> { pukulan ke-n: sendi yang menendang }
  const lihat = (a, t) => { const K = a.k; let i = 1; while (i < K.length - 1 && K[i][0] < t) i++; const p = K[i - 1], q = K[i], u = q[2](jepit((t - p[0]) / Math.max(.01, q[0] - p[0]), 0, 1)), v = new Float32Array(N); for (let c = 0; c < N; c++) v[c] = p[1][c] + (q[1][c] - p[1][c]) * u; return v; };

  // Kembaran: hanya kakinya yang bertukar, tangan dan senjatanya tetap. Awal dan akhirnya tetap kuda-kuda yang sama
  function kembar(a) { const z = a.k.length - 1; return { ...a, k: a.k.map(([t, v, e], i) => { const u = v.slice(); if (i && i < z) for (const [f, b] of KK) { u[f] = v[b]; u[b] = v[f]; } return [t, u, e]; }) }; }
  // Tendangan disisipkan di sekitar saat kena. Kaki yang saat itu di belakang yang maju menendang, satunya jadi tumpuan
  function tendang(a, kena, J, udara) {
    const t0 = Math.max(.6, kena - 4.4), t1 = Math.min(a.n - 1, kena + J.tahan + 5), s = lihat(a, t0), q = s[X[0]] < s[X[1]] ? 0 : 1, l = 1 - q, w = [t0, Math.max(t0 + .5, kena - 1.8), kena + .4, kena + J.tahan + .6, t1];
    if (Math.abs(lihat(a, kena)[I.rot] % 360) > 30) return -1; const T = [...new Set([...w, ...a.k.map(k => k[0]).filter(t => t > t0 && t < t1), (w[3] + t1) / 2])].sort((x, y) => x - y), K = T.map(t => {
      const v = lihat(a, t), u = t <= w[1] ? halus(jepit((t - t0) / (w[1] - t0), 0, 1)) : t <= w[3] ? 1 : 1 - halus((t - w[3]) / (t1 - w[3])), j = t <= w[1] ? 0 : t <= w[2] ? (t - w[1]) / (w[2] - w[1]) : t <= w[3] ? 1 : 1 - (t - w[3]) / (t1 - w[3]) * .8, m = (c, x) => { v[c] += (x - v[c]) * u; };
      const L = J.lipat, dy = udara ? 14 : 0; m(X[q], L[0] + (J.x - L[0]) * j); m(Y[q], L[1] + (J.y - L[1]) * j + dy); m(A[q], L[2] + (J.a - L[2]) * j); m(KK[3][q], 0); if (!udara) { m(X[l], -8); m(Y[l], 0); m(A[l], -18); m(I.px, 8); m(I.py, J.py); } v[I.la] += (Math.max(-46, v[I.la] * .5 + J.la) - v[I.la]) * u * (.35 + .65 * j); m(I.lb, -4); v[I.kp] += (-v[I.la] * .5 - v[I.kp]) * u; m(I.dt, 0); return [t, v, P.EASE[t === w[2] ? 'O' : 'l']];
    });
    a.k = [...a.k.filter(k => k[0] < t0), ...K, ...a.k.filter(k => k[0] >= t1)]; if (a.k[a.k.length - 1][0] < a.n) a.k.push([a.n, K[K.length - 1][1], P.EASE.s]); return q;
  }
  // Telapak yang berpindah jauh di tanah: di tengah jalan diangkat, tumitnya lepas duluan
  function angkat(a) {
    const K = [a.k[0]]; for (let i = 1; i < a.k.length; i++) { const p = a.k[i - 1], q = a.k[i], v = lihat(a, (p[0] + q[0]) / 2); let ubah = 0; if (q[0] - p[0] > 1.2) for (const n of [0, 1]) { const d = q[1][X[n]] - p[1][X[n]]; if (Math.abs(d) > 34 && p[1][Y[n]] < 9 && q[1][Y[n]] < 9) { v[Y[n]] = Math.max(v[Y[n]], jepit(Math.abs(d) * .24, 11, 26)); v[A[n]] = d > 0 ? -34 : -8; ubah = 1; } } if (ubah) K.push([(p[0] + q[0]) / 2, v, P.EASE.l]); K.push(q); } a.k = K;
  }
  for (const w of W) { if (w.id === 'kb') continue; const G = TENDANG[w.id] || {}; for (const m of Object.values(D)) { if (!m.id.startsWith(w.id + '_') || m.lv > 3) continue; const a = P.AN[m.id]; if (!a) continue; const biasa = m.lv === 1, R = biasa && G[m.id.slice(3)];
    for (const k of biasa ? ['L', ''] : ['']) { const b = k ? kembar(a) : { ...a, k: a.k.slice() }; if (R) for (const n in R) { const q = m.b[n] ? tendang(b, m.b[n].a, JENIS[R[n]], m.ud) : -1; if (q >= 0) (jejak[m.id + k] = jejak[m.id + k] || {})[n] = (R[n] === 'dengkul' ? 'lutut' : 'jari') + (q ? 'B' : 'F'); } if (m.ud !== 1) angkat(b); P.AN[m.id + k] = b; } } }
  // Jejak pukulan ke-n: kaki yang benar-benar menendang, atau sendi dari daftar rupa hero itu (kakinya ikut ditukar di kembarannya)
  const sendi = (id, n, s) => jejak[id] && jejak[id][n] || (typeof s === 'string' && s && id.endsWith('L') && !id.startsWith('kb') ? s.replace(/[FB]$/, c => c === 'F' ? 'B' : 'F') : s);
  return { sendi, jejak, TENDANG };
})();
if (typeof module !== 'undefined') module.exports = Kaki;
