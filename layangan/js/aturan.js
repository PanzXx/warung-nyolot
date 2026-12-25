// Aturan adu layangan. Tidak menggambar apa pun dan tidak memakai Math.random atau waktu, karena kedua HP menghitung
// hasilnya sendiri-sendiri dan harus sama persis. Semua yang acak berasal dari seed dan nomor ronde.
const Aturan = (() => {
  const RONDE = 7;       // ronde per duel, sesudah itu magrib
  const MENANG = 2;      // duel yang harus dimenangkan
  const MAKS_DUEL = 5;   // batas kalau terus-terusan seri
  const GERAK = ['naik', 'sambar', 'kiri', 'kanan'], NAMA = { naik: 'Naik', sambar: 'Sambar', kiri: 'Sabet kiri', kanan: 'Sabet kanan', cabut: 'Nyangkut' };
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), kelas = g => g === 'kiri' || g === 'kanan' ? 'sabet' : g;
  const UNGGUL = { sambar: 'sabet', sabet: 'naik', naik: 'sambar' }; // kunci memotong isinya

  // Angka acak 0..1 dari seed, ronde, dan keperluan
  function acak(seed, n, k) {
    let h = Math.imul(seed ^ Math.imul(n + 1, 0x9E3779B1), 0x85EBCA6B) ^ Math.imul(k + 7, 0xC2B2AE35);
    h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296;
  }
  // Angin -2..2 (minus = ke kiri) berubah pelan tiap ronde. Kejadian diumumkan sebelum memilih, jadi adil untuk keduanya
  function cuaca(seed, n) {
    let w = Math.floor(acak(seed, 0, 1) * 5) - 2;
    for (let i = 1; i <= n; i++) { const r = acak(seed, i, 1); w = jepit(w + (r < .34 ? -1 : r > .66 ? 1 : 0), -2, 2); }
    let acara = null; const r = acak(seed, n, 2);
    if (n > 0) { if (r < .15) acara = 'burung'; else if (r < .27 && w) acara = 'labil'; else if (r < .39) acara = 'turun'; }
    return { angin: w, acara };
  }
  const baru = (seed, duel = 0) => ({ seed: seed + duel * 7919 | 0, n: 0, pem: [0, 1].map(() => ({ benang: 100, h: 1, nyangkut: false })), hasil: null });

  // Batas aman ketegangan (persen). Benang yang sudah aus dan angin kencang menurunkannya
  function batas(p, angin, g) {
    const lawanArah = g === 'kiri' && angin > 0 || g === 'kanan' && angin < 0;
    return Math.round(jepit(94 - 6 * Math.abs(angin) - .42 * (100 - p.benang) - (lawanArah ? 8 : 0), 30, 94));
  }
  // Peluang benang putus sendiri (persen)
  function risiko(p, angin, g, t) { const lebih = t - batas(p, angin, g); return lebih <= 0 ? 0 : Math.round(jepit(8 + lebih * 1.7, 0, 90)); }

  // Pengali serangan a terhadap b
  function kali(a, b) {
    if (a === 'cabut') return 0; if (b === 'cabut') return 1.1; const x = kelas(a), y = kelas(b);
    if (UNGGUL[x] === y) return 1.5; if (UNGGUL[y] === x) return .4;
    return x === 'naik' ? .35 : x === 'sambar' ? .9 : a === b ? .5 : 1.1;
  }
  function serang(A, B, a, b, angin) {
    let k = kali(a.g, b.g) * (1 + .15 * (A.h - B.h)); if (kelas(a.g) === 'sabet') k *= 1 + .12 * (a.g === 'kanan' ? angin : -angin);
    return 14.5 * (.3 + .009 * a.t) * k * (.7 + .005 * b.t);
  }
  const aus = t => 1 + 5 * (t / 100) * (t / 100);

  // Satu ronde. c = [{g, t}, {g, t}]. Hasil: { S: keadaan baru, info: semua yang perlu dimainkan sebagai adegan }
  function ronde(S, pil) {
    const { angin: w0, acara } = cuaca(S.seed, S.n), balik = acara === 'labil' && acak(S.seed, S.n, 3) < .5, angin = balik ? -w0 : w0;
    const c = pil.map((q, i) => S.pem[i].nyangkut ? { g: 'cabut', t: 0 } : { g: GERAK.includes(q.g) ? q.g : 'naik', t: Math.round(jepit(+q.t || 0, 10, 100)) });
    const pem = S.pem.map(p => ({ ...p })), info = { c, angin, balik, acara, kena: [0, 0], aus: [0, 0], burung: [false, false], sendiri: [false, false], nyangkut: [false, false], putus: [false, false], unggul: -1, akhir: null };
    // 1. Benang yang ditarik lewat batas bisa putus sendiri, sebelum sempat menyerang
    for (const i of [0, 1]) if (c[i].g !== 'cabut' && acak(S.seed, S.n, 10 + i) * 100 < risiko(S.pem[i], angin, c[i].g, c[i].t)) { info.sendiri[i] = info.putus[i] = true; pem[i].benang = 0; }
    // 2. Benang bergesekan. Yang layangannya sudah lepas tidak bisa memotong
    for (const i of [0, 1]) {
      const j = 1 - i; if (!info.sendiri[i] && !info.sendiri[j]) info.kena[j] = Math.round(serang(S.pem[i], S.pem[j], c[i], c[j], angin));
      if (c[i].g !== 'cabut') info.aus[i] = Math.round(aus(c[i].t));
    }
    if (c.every(q => q.g !== 'cabut')) { const [x, y] = c.map(q => kelas(q.g)); if (UNGGUL[x] === y) info.unggul = 0; else if (UNGGUL[y] === x) info.unggul = 1; }
    // 3. Ketinggian
    for (const i of [0, 1]) {
      const p = pem[i]; if (info.sendiri[i]) continue; if (c[i].g === 'cabut') { p.nyangkut = false; p.h = 1; continue; }
      p.h += c[i].g === 'naik' ? 1 : c[i].g === 'sambar' ? -1 : 0; if (acara === 'turun') p.h--;
      if (p.h < 0) { p.nyangkut = info.nyangkut[i] = true; info.kena[i] += 8; } p.h = jepit(p.h, 0, 2);
    }
    // 4. Burung mematuk yang paling tinggi (dua-duanya kalau sama)
    if (acara === 'burung') { const hidup = [0, 1].filter(i => !info.sendiri[i]), top = Math.max(...hidup.map(i => pem[i].h)); for (const i of hidup) if (pem[i].h === top) { info.burung[i] = true; info.kena[i] += 10; } }
    // 5. Sisa benang dan pemenang
    const sisa = pem.map((p, i) => p.benang - info.kena[i] - info.aus[i]);
    pem.forEach((p, i) => { if (info.sendiri[i]) return; p.benang = Math.max(0, sisa[i]); if (sisa[i] <= 0) info.putus[i] = true; });
    const n = S.n + 1; let hasil = null;
    if (info.putus[0] || info.putus[1]) { const m = info.putus[0] && info.putus[1] ? (info.sendiri[0] || info.sendiri[1] || sisa[0] === sisa[1] ? -1 : sisa[0] > sisa[1] ? 0 : 1) : info.putus[0] ? 1 : 0; hasil = { menang: m, sebab: m >= 0 && info.sendiri[1 - m] ? 'sendiri' : 'putus' }; }
    else if (n >= RONDE) hasil = { menang: pem[0].benang === pem[1].benang ? -1 : pem[0].benang > pem[1].benang ? 0 : 1, sebab: 'magrib' };
    info.akhir = hasil; return { S: { seed: S.seed, n, pem, hasil }, info };
  }
  return { RONDE, MENANG, MAKS_DUEL, GERAK, NAMA, UNGGUL, kelas, acak, cuaca, baru, batas, risiko, kali, serang, aus, ronde };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
