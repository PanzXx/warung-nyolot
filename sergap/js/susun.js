// Mengubah daftar kotak Peta menjadi permukaan: letak, tekstur, dan tempatnya di gambar cahaya. Dipakai js/panggung.js dan tools/panggang.js,
// jadi urutannya harus selalu sama. Kalau denah berubah, jalankan node tools/panggang.js.
const Susun = (() => {
  const RAPAT = 4, LEBAR = 1024; // titik cahaya per meter, lebar gambar cahaya
  const SKALA = [2, 3, 1.2, 1, .8, .8, 1, 3.3, 1, 1]; // panjang satu ulangan tekstur (meter) tiap bahan
  function muka(W) {
    const L = W.L, F = [], P = W.padat.filter(k => !k.m), tutup = (x, y, z, k) => P.some(q => q !== k && x > q.a[0] - .001 && x < q.a[3] + .001 && y > q.a[1] - .001 && y < q.a[4] + .001 && z > q.a[2] - .001 && z < q.a[5] + .001);
    let np = -1; W.kotak.forEach(k => {
      if (!k.hias) np++; const [x0, y0, z0, x1, y1, z1] = k.a, s = SKALA[k.b], M = [];
      // tiap sisi: empat titik berlawanan arah jarum jam dilihat dari luar, arah, lebar, tinggi, uv
      const a = (n, p, q) => M.push({ n, p, q }), y = (x, z) => { if (!k.m) return y1; const u = k.m === 1 ? (x - x0) / (x1 - x0) : k.m === 2 ? (x1 - x) / (x1 - x0) : k.m === 3 ? (z - z0) / (z1 - z0) : (z1 - z) / (z1 - z0); return y0 + (y1 - y0) * u; };
      a([0, 1, 0], [[x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0]], 1); if (y0 > .02) a([0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], 1);
      a([1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y(x1, z0), z0], [x1, y(x1, z1), z1]], 0); a([-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y(x0, z1), z1], [x0, y(x0, z0), z0]], 0); a([0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y(x1, z1), z1], [x0, y(x0, z1), z1]], 0); a([0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y(x0, z0), z0], [x1, y(x1, z0), z0]], 0);
      for (const f of M) {
        const [A, B, C, D] = f.p, w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = Math.max(Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2])); if (w < .001 || h < .001) continue; if (k.m && f.n[1] === 1) { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c); f.n = c.map(q => q / l); }
        if (k.datar && f.n[1] !== 1) continue; if (!k.jauh) { const m = [0, 1, 2].map(i => (A[i] + B[i] + C[i] + D[i]) / 4 + f.n[i] * .02); if (Math.abs(m[0]) > L + .06 || Math.abs(m[2]) > L + .06) continue; } else if (f.n[1] < -.5) continue;
        if (!k.m && !k.jauh) { let semua = true; for (const u of [.02, .23, .5, .71, .98]) for (const v of [.02, .23, .5, .71, .98]) { const q = i => A[i] + (B[i] - A[i]) * u + (D[i] - A[i]) * v + f.n[i] * .012; if (!tutup(q(0), q(1), q(2), k)) { semua = false; break; } } if (semua) continue; }
        // tekstur: peti dan pintu pas satu gambar per sisi, lainnya menurut meter
        const T = f.p.map(q => f.q ? [q[0] / s, q[2] / s] : f.n[0] ? [q[2] / s * -Math.sign(f.n[0]), q[1] / s] : [q[0] / s * Math.sign(f.n[2] || 1), q[1] / s]); let b = k.b; if (k.pas || b === W.bahan.pintu) { T[0] = [0, 0]; T[1] = [k.pas ? 1 : Math.max(1, Math.round(w / 3)), 0]; T[2] = [T[1][0], 1]; T[3] = [0, 1]; } else if (b === W.bahan.peti) { const u = Math.max(1, Math.round(w / 1.2)), v = Math.max(1, Math.round(h / 1.2)); T[0] = [0, 0]; T[1] = [u, 0]; T[2] = [u, v]; T[3] = [0, v]; } else if (b === W.bahan.garis) { const u = w > h; const q = (u ? w : h) / .8, e = (u ? h : w) / .8; const Z = u ? [[0, 0], [q, 0], [q, e], [0, e]] : [[0, 0], [0, e], [q, e], [q, 0]]; for (let i = 0; i < 4; i++) T[i] = Z[i]; } if (b === W.bahan.seng && f.q) b = W.bahan.polos;
        F.push({ p: f.p, n: f.n, uv: T, b, w: k.w, lw: w, lh: h, hias: !!k.hias, jauh: !!k.jauh, nyala: !!k.nyala, k: k.hias ? -1 : np, tipis: !!k.tipis });
      }
    });
    // letak di gambar cahaya: rak demi rak dari yang tertinggi. Satu petak kosong di sela-sela
    F.forEach(f => { const r = f.jauh || f.nyala ? 0 : f.tipis || f.lw * f.lh < .12 ? 0 : RAPAT; f.tw = r ? Math.max(2, Math.min(250, Math.round(f.lw * r) + 1)) : 1; f.th = r ? Math.max(2, Math.min(250, Math.round(f.lh * r) + 1)) : 1; }); const U = F.filter(f => !f.jauh && !f.nyala).map((f, i) => [f, i]).sort((a, b) => b[0].th - a[0].th || a[1] - b[1]).map(q => q[0]); let x = 3, y = 0, t = 3; for (const f of U) { if (x + f.tw + 2 > LEBAR) { x = 0; y += t; t = 0; } f.lx = x + 1; f.ly = y + 1; x += f.tw + 2; t = Math.max(t, f.th + 2); } const T = Math.ceil((y + t) / 64) * 64; F.forEach(f => { if (f.lx === undefined) { f.lx = 1; f.ly = 1; } }); // petak 1,1 = cahaya rata untuk yang jauh
    return { F, LEBAR, TINGGI: T };
  }
  return { muka, SKALA, RAPAT, LEBAR };
})();
if (typeof module !== 'undefined') module.exports = Susun;
