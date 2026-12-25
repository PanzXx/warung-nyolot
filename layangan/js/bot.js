// Tiga bot dengan gaya berbeda. Bot hanya melihat yang juga dilihat pemain: keadaan sekarang dan pilihan ronde sebelumnya.
// Pilihan pemain di ronde ini tidak pernah dibaca.
const Bot = (() => {
  const A = typeof module !== 'undefined' ? require('./aturan.js') : Aturan, r = Math.random, jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  const LV = {
    defensif: { nama: 'Pak Anteng', muka: 'hansip', kulit: 'karung', gaya: 'Defensif', hadiah: 40, ket: 'Diulur terus, jarang nyerang. Nunggu benangmu habis sendiri.', bobot: { naik: 4, sambar: 1.4, sabet: 3 }, tarik: [15, 42], nalar: .12, gertak: ['Santai aja, masih sore.', 'Aku mah ngulur dulu.', 'Yang sabar yang menang.'] },
    agresif: { nama: 'Bang Gaspol', muka: 'bapak', kulit: 'api', gaya: 'Agresif', hadiah: 70, ket: 'Tarikannya mentok terus. Gampang dibohongi, sering lepas sendiri.', bobot: { naik: 1.6, sambar: 4, sabet: 4 }, tarik: [-8, 9], nalar: .35, gertak: ['Sa tarik mentok!', 'Benangmu tipis tuh.', 'Gas terus, rem blong.'] },
    licik: { nama: 'Ujang Licik', muka: 'ninja', kulit: 'kolor', gaya: 'Licik', hadiah: 120, ket: 'Hafal kebiasaanmu dan suka bohong soal langkahnya sendiri.', nalar: .85, gertak: [] }
  };
  function undi(b) { const k = Object.keys(b), n = k.reduce((s, q) => s + b[q], 0); let x = r() * n; for (const q of k) if ((x -= b[q]) < 0) return q; return k[0]; }
  const sisi = angin => angin > 0 ? 'kanan' : angin < 0 ? 'kiri' : r() < .5 ? 'kiri' : 'kanan';

  // Tebakan langkah lawan dari kebiasaannya: seberapa sering tiap langkah dipakai, terutama di ketinggian yang sama
  function tebak(S, musuh, riwayat, klaim, jujur = .6) {
    const h = S.pem[musuh].h, b = { naik: h === 0 ? 2.6 : h === 1 ? 1.2 : .7, sambar: h === 0 ? .25 : h === 1 ? 1.1 : 1.6, sabet: 1.3 };
    riwayat.forEach((q, i) => { const segar = .5 + .5 * (i + 1) / riwayat.length; if (q.g !== 'cabut') b[A.kelas(q.g)] += segar * (q.h === h ? 1.8 : .5); });
    if (klaim) b[klaim] *= jujur > .45 ? 1 + jujur * 1.600 : .5; const n = b.naik + b.sambar + b.sabet; for (const k in b) b[k] /= n; return b;
  }
  // Nilai rata-rata satu pilihan terhadap tebakan itu
  function nilai(S, aku, pil, duga, w) {
    const A0 = S.pem[aku], B0 = S.pem[1 - aku], ris = A.risiko(A0, w.angin, pil.g, pil.t) / 100; let v = 0;
    for (const k in duga) for (const g of k === 'sabet' ? ['kiri', 'kanan'] : [k]) {
      const lawan = B0.nyangkut ? { g: 'cabut', t: 0 } : { g, t: Math.min(62, A.batas(B0, w.angin, g)) }, p = duga[k] / (k === 'sabet' ? 2 : 1);
      const beri = A.serang(A0, B0, pil, lawan, w.angin), terima = A.serang(B0, A0, lawan, pil, w.angin); v += p * ((beri >= B0.benang ? 60 : beri) - (terima >= A0.benang ? 60 : terima));
    }
    v -= A.aus(pil.t); let h = A0.h + (pil.g === 'naik' ? 1 : pil.g === 'sambar' ? -1 : 0) - (w.acara === 'turun' ? 1 : 0); if (h < 0) v -= 30; h = jepit(h, 0, 2); v += h * 2.4;
    if (w.acara === 'burung' && h >= B0.h) v -= 8; return v * (1 - ris) - ris * 85;
  }
  // riwayat = pilihan lawan sebelumnya [{ g, t, h }]. klaim = omongan lawan ronde ini, jujur = seberapa sering omongannya benar (0..1)
  function pilih(S, aku, gaya, riwayat = [], klaim = '', jujur = .6) {
    const L = LV[gaya], w = A.cuaca(S.seed, S.n), p = S.pem[aku]; if (p.nyangkut) return { g: 'naik', t: 10 };
    if (r() < L.nalar) {
      const duga = gaya === 'licik' ? tebak(S, 1 - aku, riwayat, klaim, jujur) : { naik: 1 / 3, sambar: 1 / 3, sabet: 1 / 3 }, semua = [];
      for (const g of A.GERAK) { const b = A.batas(p, w.angin, g), T = gaya === 'defensif' ? [30, 48] : gaya === 'agresif' ? [b - 4, b + 5] : [38, 60, b - 1]; for (const t of T) { const q = { g, t: jepit(Math.round(t), 10, 100) }; semua.push([nilai(S, aku, q, duga, w) + r() * (gaya === 'licik' ? 9 : 14), q]); } }
      return semua.sort((x, y) => y[0] - x[0])[0][1];
    }
    const bobot = { ...(L.bobot || { naik: 1, sambar: 1, sabet: 1 }) }; if (p.h === 0) bobot.sambar *= .12; if (w.acara === 'turun' && p.h === 0) bobot.naik += 6; const lawannya = { naik: 'sabet', sambar: 'naik', sabet: 'sambar' }; if (klaim && gaya === 'agresif' && r() < .6 && !(p.h === 0 && lawannya[klaim] === 'sambar')) for (const q in bobot) bobot[q] = q === lawannya[klaim] ? 9 : 1; const k = undi(bobot), g = k === 'sabet' ? sisi(w.angin) : k, b = A.batas(p, w.angin, g);
    const [lo, hi] = L.tarik || [-30, 0], t = gaya === 'defensif' ? lo + r() * (hi - lo) : b + lo + r() * (hi - lo); return { g, t: jepit(Math.round(t), 10, 100) };
  }
  // Jawaban terbaik kalau pilihan lawan sudah diketahui: semua arah dan ketegangan dihitung lewat ronde() yang asli, lalu yang teratas dilihat satu ronde ke depan
  function balas(S, aku, its) {
    const lawan = 1 - aku, main = (K, a, b) => A.ronde(K, aku ? [b, a] : [a, b]).S, nilai0 = K => { if (K.hasil) return K.hasil.menang === aku ? 1000 : K.hasil.menang < 0 ? -250 : -1000; const p = K.pem[aku], q = K.pem[lawan]; return p.benang - q.benang + (p.h - q.h) * 5 + (q.nyangkut ? 28 : 0) - (p.nyangkut ? 40 : 0); }, calon = [];
    for (const g of A.GERAK) for (let t = 10; t <= 100; t++) { const K = main(S, { g, t }, its); calon.push([nilai0(K), { g, t }, K]); } calon.sort((x, y) => y[0] - x[0]); if (calon[0][2].hasil) return calon[0][1];
    let best = calon[0][1], sc = -1e9; for (const [v, q, K] of calon.filter((c, i) => i < 10 || i % 24 === 0)) {
      let n = v; if (!K.hasil) { const w = A.cuaca(K.seed, K.n); let jumlah = 0; for (const g of A.GERAK) { const b = { g, t: Math.min(70, A.batas(K.pem[lawan], w.angin, g)) }; let top = -1e9; for (const h of A.GERAK) for (const t of [15, 40, 60, 80, 100, A.batas(K.pem[aku], w.angin, h)]) top = Math.max(top, nilai0(main(K, { g: h, t }, b))); jumlah += top / 4; } n = v * .35 + jumlah * .65; }
      if (n > sc) { sc = n; best = q; }
    } return best;
  }
  // Omongan sebelum ronde: { teks } biasa, atau { klaim } yang bisa bohong. Ujang jujur kira-kira separuh waktu, jadi tidak bisa dibaca terbalik terus
  function gertak(gaya, pil) {
    if (gaya !== 'licik') return r() < .3 ? { teks: LV[gaya].gertak[Math.floor(r() * 3)] } : null; if (r() > .6) return null;
    const asli = A.kelas(pil.g), lain = ['naik', 'sambar', 'sabet'].filter(k => k !== asli); return { klaim: r() < .45 ? asli : lain[Math.floor(r() * 2)] };
  }
  return { LV, pilih, balas, tebak, gertak, nilai };
})();
if (typeof module !== 'undefined') module.exports = Bot;
