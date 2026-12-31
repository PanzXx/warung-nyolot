// Senjata yang ukurannya berubah: payung Raina mekar dan menguncup, sabit tulang Ossuary muncul dari telapak tangannya lalu lenyap lagi.
// Bagian itu menempel di tulang 40 (dipahat di tools/pahat-baru.js). Di sini tulangnya diisi: tulang 38 (tangan kanan) dikali besarnya.
const Alat = (() => {
  const { sin, cos, sqrt, min, max, exp } = Math, PUCUK = .93, JARI = .45, TURUN = .156, RUJI = .476, GS = Gerak.IX.gs; // sabitnya keluar selama posenya memanjangkan senjata (kolom gs)
  // Kapan payungnya mekar: gerakan -> [dari, sampai]. true = selama gerakan itu
  const BUKA = {
    rn: { tahan: true, tahankena: true, tangkis: true, isi: true, masuk: [26, 90], menang: true, bangkit: true, turun: true, a6: [2, 47], a7: [18, 62], ap: [4, 60], aj: [22, 50], af: [5, 30], ab: [4, 30], u2: [2, 30], u3: [3, 40], m3: [3, 78], e3: [8, 70], b1: [4, 38], b3: [4, 80], ul0: [16, 70], ulx: true, segel: [10, 40], banting: [10, 40], tmpayung: true, tmpayungan: true }
  };
  function pasang(M, k, a = 0, lebar = 1) {
    // k = 0 sampai 1. Untuk payung: panjang rujinya tetap, jadi makin kuncup makin panjang ke bawah
    const o = 38 * 12, q = 40 * 12, c = cos(a), s = sin(a), r = k * lebar, x = [r * c, 0, r * s], y = [0, 1, 0], z = [-r * s, 0, r * c]; for (let i = 0; i < 3; i++) { const b = o + i * 4, e = q + i * 4; M[e] = M[b] * x[0] + M[b + 2] * x[2]; M[e + 1] = M[b + 1] * y[1]; M[e + 2] = M[b] * z[0] + M[b + 2] * z[2]; M[e + 3] = M[b + 3]; }
  }
  function payung(M, k, a) { const r = max(.12, k), l = sqrt(max(.01, RUJI * RUJI - r * r * JARI * JARI)) / TURUN; pasang(M, r, a); const o = 38 * 12, q = 40 * 12; for (let i = 0; i < 3; i++) { const v = M[o + i * 4 + 1]; M[q + i * 4 + 1] = v * l; M[q + i * 4 + 3] = M[o + i * 4 + 3] + v * PUCUK * (1 - l); } }
  function sabit(M, k, b = 1) { const o = 38 * 12, q = 40 * 12, s = max(.001, k) * b; for (let i = 0; i < 12; i++) M[q + i] = i % 4 === 3 ? M[o + i] : M[o + i] * s; }
  const perlu = (id, an, t) => { const B = BUKA[id]; if (!B) return 0; const v = B[an.slice(id.length + 1).replace(/L$/, '')]; return !v ? 0 : v === true ? 1 : t >= v[0] && t < v[1] ? 1 : 0; };
  // Dipanggil js/sosok.js tiap bingkai sesudah tulangnya dihitung
  function hitung(V, M, e) {
    if (V.id !== 'os' && !BUKA[V.id]) return; const mau = V.alatMau === undefined || V.alatMau < 0 ? V.id === 'os' ? V.v[GS] > 40 ? 1 : 0 : perlu(V.id, V.an, V.t) : V.alatMau; V.alat = V.alat || 0; V.alatV = V.alatV || 0;
    if (V.id === 'rn') { const l = min(1.5, e); V.alatV += ((mau - V.alat) * .11 - V.alatV * .42) * l; V.alat = max(0, min(1.12, V.alat + V.alatV * l)); V.alatP = (V.alatP || 0) + e * (.004 + .05 * max(0, V.alat) * (V.putarPayung === undefined ? 1 : V.putarPayung)); payung(M, V.alat, V.alatP); }
    else { V.alat += (mau - V.alat) * (1 - exp(-(mau ? .5 : .28) * e)); sabit(M, V.alat, V.wujudTampak ? 1.22 : 1); }
  }
  return { hitung, payung, sabit, BUKA, perlu };
})();
