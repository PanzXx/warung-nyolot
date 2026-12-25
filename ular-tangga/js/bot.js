// Lawan bot. Dadunya jujur; bedanya di cara memakai kartu. salah = peluang asal pilih, tahan = untung paling kecil supaya kartunya dipakai.
if (typeof Aturan === 'undefined') globalThis.Aturan = require('./aturan.js');
const Bot = (() => {
  const LV = {
    polos: { nama: 'Udin Polos', muka: 'kasual', gaya: 'Asal main', ket: 'Kartunya dilempar sembarangan. Kadang malah nolong kamu.', salah: .75, tahan: 0 },
    usil: { nama: 'Mpok Usil', muka: 'badut', gaya: 'Tukang jahil', ket: 'Yang paling depan pasti dijahilin. Sabar ya.', salah: .2, tahan: 1.5 },
    dukun: { nama: 'Mbah Dukun', muka: 'pocong', gaya: 'Hafal semua ular', ket: 'Sudah meramal seratus nasibmu sebelum buang satu kartu.', salah: 0, tahan: 0, ramal: 90 }
  };
  // Teman mainnya kalau botnya lebih dari satu
  const NAMA = [['Mas Kerupuk', 'bapak'], ['Bang Kasur', 'hansip'], ['Neng Combro', 'jelajah'], ['Kang Ronda', 'ninja'], ['Cak Lontong', 'kasual']];
  // Perkiraan tempat sesudah satu lemparan, tanpa kartu
  function tuju(S, p, j) { let n = S.pem[p].pos + j; if (n > Aturan.AKHIR + Aturan.LONGGAR) n = 2 * Aturan.AKHIR - n; n = Math.min(n, Aturan.AKHIR); for (let k = 0; k < 5; k++) { const t = S.papan.tangga.find(q => q[0] === n), u = S.papan.ular.find(q => q[0] === n); if (S.pisang.some(q => q.n === n && q.dari !== p)) n = Math.max(1, n - Aturan.MUNDUR.pisang); else if (t) n = t[1]; else if (u && !S.pem[p].jimat) n = u[1]; else break; } return n; }
  const nilaiDi = (S, p) => { const P = S.pem[p]; if (P.pos >= Aturan.AKHIR) return 999; let h = 0; if (P.dobel) for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) h += tuju(S, p, a + b) / 36; else for (let a = 1; a < 7; a++) h += (tuju(S, p, a) + (tuju(S, p, a) >= Aturan.AKHIR ? 30 : 0)) / 6; return P.pos * .25 + h * .75 + (P.jimat ? 2.5 : 0) - (P.lewat ? 4.5 : 0) + P.kartu.length * 1.6; };
  const nilai = (S, p) => { if (S.menang >= 0) return S.menang === p ? 999 : -999; let m = -99, t = 0; S.pem.forEach((_, q) => { if (q !== p) { const v = nilaiDi(S, q); m = Math.max(m, v); t += v; } }); return nilaiDi(S, p) - m * .8 - t / (S.n - 1) * .2; };
  function daftar(S, kartu = S.pem[S.giliran].kartu) { const L = []; for (const k of new Set(kartu)) if (Aturan.KARTU[k].sasaran) S.pem.forEach((_, q) => { const a = { t: 'kartu', k, ke: q }; if (Aturan.boleh(S, a)) L.push(a); }); else if (Aturan.boleh(S, { t: 'kartu', k })) L.push({ t: 'kartu', k }); return L; }
  // Kartu terbaik, atau null kalau lebih baik disimpan
  function kartu(S, lv = 'usil', isi) { const L = daftar(S, isi), G = LV[lv] || { salah: 0, tahan: 0 }; if (!L.length) return null; if (Math.random() < G.salah) return Math.random() < .4 ? L[Math.floor(Math.random() * L.length)] : null; if (G.ramal) return ramal(S, L, G.ramal); const p = S.giliran, dasar = nilai(S, p); let best = null, bv = dasar + G.tahan; for (const a of L) { const T = Aturan.salin(S); Aturan.jalan(T, a); const v = nilai(T, p); if (v > bv) { bv = v; best = a; } } return best; }
  // Meramal: tiap pilihan dimainkan sampai tamat berkali-kali dengan dadu acak, lalu dihitung berapa kali menang. Menyimpan kartu dapat sedikit nilai tambah
  function ramal(S, L, N) { const p = S.giliran; let best = null, bv = -1; for (const a of [null, ...L]) { let w = a ? 0 : N * .02; for (let i = 0; i < N; i++) { const T = Aturan.salin(S); if (a) Aturan.jalan(T, a); for (let k = 0; k < 90 && T.menang < 0; k++) Aturan.jalan(T, { t: 'dadu', n: kocok(T) }); w += T.menang < 0 ? 1 / S.n : T.menang === p; } if (w > bv) { bv = w; best = a; } } return best; }
  const kocok = S => Array.from({ length: S.pem[S.giliran].dobel ? 2 : 1 }, () => 1 + Math.floor(Math.random() * 6));
  // Angka dadu dengan hasil terbaik (arah 1) atau terburuk (arah -1) untuk yang sedang giliran
  function angka(S, arah = 1) { const p = S.giliran, dua = S.pem[p].dobel; let best = null, bv = -Infinity; for (let a = 1; a < 7; a++) for (let b = dua ? 1 : 0; b < (dua ? 7 : 1); b++) { const n = dua ? [a, b] : [a], T = Aturan.salin(S); Aturan.jalan(T, { t: 'dadu', n }); const v = (nilai(T, p) + (T.menang < 0 && T.giliran === p ? 4 : 0)) * arah; if (v > bv) { bv = v; best = n; } } return best; }
  return { LV, NAMA, nilai, daftar, kartu, kocok, angka };
})();
if (typeof module !== 'undefined') module.exports = Bot;
