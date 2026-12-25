// Setir dua tombol panah. Tombol hanya nyala atau mati, jadi di sini dibuat halus: tekan = langsung menggigit lalu menguat, lepas = cepat lurus lagi.
// Ketukan pendek = koreksi kecil, ditahan = belok penuh. Murni hitungan, angkanya dicari dengan ribuan balapan tiruan di Node.
const Setir = (() => {
  const K = {
    gigit: .38, // setir begitu disentuh, supaya pesawatnya menjawab di gambar yang sama
    penuh: .26, // detik sampai belok penuh
    lepas: 12, // seberapa cepat setirnya kembali (per detik)
    // Bantuan khusus tombol, karena jari tidak bisa menahan separuh:
    bantu: .85, // bagian tikungan yang diikuti sendiri
    lurus: 4.5, // sesudah dilepas, hidung kembali searah lintasan
    miring: .36, // ditahan di jalan lurus: berhenti berputar di sudut ini (radian), jadi geser miring, bukan memutar ke dinding
  };
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, baru = () => ({ x: 0, t: 0, arah: 0 });
  // arah = -1 kiri, 0 lepas, 1 kanan. peka 1 = biasa. Mengembalikan setir -1..1
  function maju(S, arah, dt, peka = 1) {
    if (arah !== S.arah) { S.arah = arah; S.t = 0; }
    if (!arah) { const l = K.lepas * dt; S.x = Math.abs(S.x) <= l ? 0 : S.x - Math.sign(S.x) * l; return S.x; }
    // Pindah arah: buang dulu setir lamanya, jangan loncat
    if (S.x * arah < 0) { S.x += arah * K.lepas * 1.6 * dt; if (S.x * arah > 0) S.x = 0; return S.x; }
    S.t += dt; const g = jepit(K.gigit * peka, .15, .7), tuju = g + (1 - g) * Math.min(1, S.t * peka / K.penuh); S.x = arah * Math.max(Math.abs(S.x), tuju); return S.x;
  }
  return { K, baru, maju };
})();
if (typeof module !== 'undefined') module.exports = Setir;
