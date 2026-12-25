// Bayangan rekor sendiri: rekaman lomba terbaik tiap lintasan, sepuluh titik per detik. Milik perangkat (kunci balap-bayang).
const Bayang = (() => {
  const KUNCI = 'balap-bayang', V = 1, JD = .1, Z = [10, 20, 10, 100]; let isi = {}; try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'); if (d.v === V && d.isi) isi = d.isi; } catch { /* mode privat */ }
  const rekam = () => ({ A: [], n: 0 });
  function catat(c, t, k) { if (t < c.n * JD || c.n > 3000) return; c.n++; c.A.push(Math.round(k.jauh * Z[0]), Math.round(k.x * Z[1]), Math.round((k.y - k.dasar) * Z[2]), Math.round(k.a * Z[3]) * 2 + (k.boost ? 1 : 0)); }
  // Disimpan sebagai selisih supaya kecil (sekitar 12 KB tiap lintasan)
  function simpan(id, c, w, gaya) { if (isi[id] && isi[id].w <= w) return; const B = c.A.map((v, i) => i < 4 ? v : v - c.A[i - 4]); isi[id] = { w, gaya, B: B.join(' ') }; try { localStorage.setItem(KUNCI, JSON.stringify({ v: V, isi })); } catch { delete isi[id]; } }
  function ambil(id) { const d = isi[id]; if (!d || typeof d.B !== 'string' || !(d.w > 0)) return null; const A = d.B.split(' ').map(Number); if (A.length < 40 || A.length % 4 || A.some(v => !Number.isFinite(v))) return null; for (let i = 4; i < A.length; i++) A[i] += A[i - 4]; return { A, n: A.length / 4, w: d.w, gaya: d.gaya, k: Object.assign(Aturan.baru(9), { kebal: 0 }) }; }
  function maju(h, R, t) { const k = h.k, f = Math.max(0, Math.min(h.n - 1.001, t / JD)), i = Math.floor(f) * 4, q = f - Math.floor(f), g = (o, z) => (h.A[i + o] + (h.A[i + 4 + o] - h.A[i + o]) * q) / z; k.jauh = g(0, Z[0]); k.s = Lintasan.bungkus(k.jauh, R.L); k.x = g(1, Z[1]); k.dasar = Lintasan.tanah(R, k.s, k.x); k.y = k.dasar + g(2, Z[2]); const a = h.A[i + 3]; k.a = k.b = Math.floor(a / 2) / Z[3]; k.boost = !!(a & 1); k.v = Math.max(0, (h.A[i + 4] - h.A[i]) / Z[0] / JD); k.mati = 0; return t < h.w + .2; }
  return { rekam, catat, simpan, ambil, maju };
})();
