// Kejutan arena: paket jatuh dari langit, siapa cepat dia dapat ulti penuh. Jadwal dan tempatnya dihitung dari seed, jadi sama untuk semua pemain dan tidak perlu dikirim.
const Paket = (() => {
  const { sin, hypot } = Math, TAHAN = 32, TURUN = 5;
  function buat(W, seed) { const r = Aturan.acakan(seed ^ 0x51f15e), A = []; let t = 48 + r() * 14, akhir = -1; for (let n = 0; n < 9; n++) { let k = Math.floor(r() * W.obat.length); if (k === akhir) k = (k + 1) % W.obat.length; akhir = k; const o = W.obat[k], a = r() * 6.28, q = Aturan.tempatMuat(W, o[0] + Math.cos(a) * 2.6, o[1] + .1, o[2] + sin(a) * 2.6) || o; A.push({ no: n, t, x: q[0], y: W.tanah(q[0], q[1] + .5, q[2]), z: q[2], ambil: false, kabar: false }); t += 58 + r() * 14; } return A; }
  const kini = (A, t) => A.find(p => !p.ambil && t > p.t - TURUN && t < p.t + TAHAN);
  const bisa = (p, o, t) => p && t >= p.t && o.hidup && hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 1.9;
  function gambar(p, t, T) {
    if (!p) return; const u = Math.min(1, (t - p.t + TURUN) / TURUN), y = p.y + (1 - u) * 34, g = u < 1 ? sin(T * 2.2) * .5 : 0, a = u < 1 ? sin(T * 1.3) * .3 : 0, c = [.72, .47, .26], c2 = [.95, .86, .66]; Kilau.bentuk('kotak', 16, p.x + g, y + .55, p.z, 1.15, 1.05, 1.15, a, c, 1, c2, 0, 0);
    if (u < 1) { Kilau.bentuk('bola', 16, p.x + g * 1.3, y + 3.5, p.z, 1.7, .85, 1.7, a, [.86, .22, .14], 1, c2, 0, 1); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) Kilau.garis([p.x + g + x * .5, y + 1.05, p.z + z * .5], [p.x + g * 1.3 + x * 1.1, y + 3.3, p.z + z * 1.1], .035, [1, .95, .85], .9); Kilau.bentuk('cakram', 0, p.x, p.y + .07, p.z, 1.9, 1, 1.9, 0, [1, .78, .25], .8, [1, 1, 1], u, 2); }
    else { Kilau.bentuk('cakram', 0, p.x, p.y + .07, p.z, 1.5, 1, 1.5, 0, [1, .78, .25], .8, [1, 1, 1], 1 - (t - p.t) / TAHAN, 2); if (Math.random() < .35) Kilau.s(1, p.x + (Math.random() - .5) * 1.4, p.y + .5, p.z + (Math.random() - .5) * 1.4, 0, 4, 0, { t: .6, s0: .07, c: [1, .8, .3], p: .12 }); }
  }
  return { buat, kini, bisa, gambar };
})();
if (typeof module !== 'undefined') module.exports = Paket;
