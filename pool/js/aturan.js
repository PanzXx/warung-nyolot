// Aturan 8-ball resmi (versi ringkas): susunan rak, grup solid/belang, foul, giliran, dan siapa menang.
// Keadaan permainan (G) selalu lengkap: bola, grup, giliran, bola-di-tangan, dan pemenang. Hasil tembakan dihitung di sini
// dari kejadian fisika (Fisika.sim), jadi pemain yang menembak mengirim G yang sudah jadi, dan lawan cukup menampilkannya.
// G = { b: [16 bola {x,y,on}], kel: [grup pemain 0, grup pemain 1] (null = meja terbuka), giliran, cit (bola di tangan), menang (-1 atau indeks), pertama, n }
const Aturan = (() => {
  const { R, W, H } = Fisika, RS = 1.7320508 * R;
  // Urutan slot rak dari puncak ke belakang. Slot 4 = tengah (bola 8). Slot 10 dan 14 = pojok belakang, beda jenis.
  const SUSUN = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 15, 7];
  const PESAN = {
    putih: 'Bola putih masuk', kena: 'Kena bola lawan duluan', tidakKena: 'Tidak kena bola apa pun', rel: 'Tidak ada bola yang kena bantalan',
    delapan: 'Kena bola 8 duluan', dulu8: 'Bola 8 masuk sebelum waktunya', foul8: 'Bola 8 masuk, tapi foul', ulang: 'Bola 8 masuk waktu pecah. Rak disusun ulang.',
    semua: 'Semua bola masuk sekali pukul'
  };

  // Rak baru: bola 8 di tengah, satu solid dan satu belang di pojok belakang
  function rak() {
    const b = [{ x: W / 4, y: H / 2, on: true }];
    for (let i = 1; i <= 15; i++) b.push({ x: 0, y: 0, on: true });
    let s = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) {
      const id = SUSUN[s++]; b[id].x = W * 3 / 4 + r * RS; b[id].y = H / 2 + (c - r / 2) * 2 * R;
    }
    return b;
  }
  const jenisOf = id => (id >= 1 && id <= 7 ? 'solid' : id >= 9 && id <= 15 ? 'stripe' : null);
  const lawanOf = k => (k === 'solid' ? 'stripe' : 'solid');
  const milik = (k, b) => { const out = []; for (let i = 1; i <= 15; i++) if (i !== 8 && jenisOf(i) === k && b[i].on) out.push(i); return out; };
  // Bola yang sah untuk giliran ini. Di meja terbuka semua bola kecuali 8; 8 baru sah kalau grup sendiri sudah habis.
  function sasaran(G) {
    const k = G.kel[G.giliran];
    if (!k) { const ada = []; for (let i = 1; i <= 15; i++) if (i !== 8 && G.b[i].on) ada.push(i); return ada.length ? ada : [8]; }
    const ada = milik(k, G.b); return ada.length ? ada : [8];
  }
  function baru() { return { b: rak(), kel: [null, null], giliran: Math.random() < .5 ? 0 : 1, cit: false, menang: -1, pertama: true, n: 0 }; }
  function salin(G) { return { b: G.b.map(o => ({ x: o.x, y: o.y, on: o.on })), kel: G.kel.slice(), giliran: G.giliran, cit: G.cit, menang: G.menang, pertama: G.pertama, n: G.n }; }

  // Hitung satu tembakan dari hasil simulasi. G asli tidak diubah.
  // Hasil: { G: keadaan baru, info: { foul, alasan[], masuk[], bank, delapan, putih, pesan, ulang } }
  function hitung(G, res) {
    const s = G.giliran, bisa = sasaran(G), info = { foul: false, alasan: [], masuk: [], bank: false, delapan: false, putih: false, pesan: '', ulang: false, kena: -1 };
    let kena = -1, tKena = -1; const masuk = [], tMasuk = new Map(), tRel = [];
    for (const e of res.ev) {
      if (e.k === 'b' && kena < 0 && (e.a === 0 || e.b === 0)) { kena = e.a === 0 ? e.b : e.a; tKena = e.t; }
      else if (e.k === 'p') { if (e.a === 0) info.putih = true; else if (!masuk.includes(e.a)) { masuk.push(e.a); tMasuk.set(e.a, e.t); } }
      else if (e.k === 'c') tRel.push({ a: e.a, t: e.t });
    }
    // Bank: bola yang masuk pernah kena rel dulu
    for (const r of tRel) if (masuk.includes(r.a) && r.t < tMasuk.get(r.a)) info.bank = true;
    info.masuk = masuk; info.delapan = masuk.includes(8); info.kena = kena;
    // Foul: bola putih masuk, kena bola yang salah / tidak kena apa-apa, dan tidak ada rel atau lubang setelah kena
    if (info.putih) info.alasan.push(PESAN.putih);
    if (kena < 0) info.alasan.push(PESAN.tidakKena);
    else if (!bisa.includes(kena)) info.alasan.push(kena === 8 ? PESAN.delapan : PESAN.kena);
    const rel = tRel.some(r => r.t >= tKena);
    if (kena >= 0 && !rel && !masuk.length) info.alasan.push(PESAN.rel);
    info.foul = info.alasan.length > 0;

    if (res.penuh && info.delapan && masuk.length === 15) {
      const pad = salin(G); pad.b = res.bola.map(o => ({ x: o.x, y: o.y, on: o.on })); pad.pertama = false; pad.n = G.n + 1; pad.cit = false; pad.menang = s;
      info.foul = false; info.alasan = []; info.punya = 14; info.lanjut = false; info.pesan = PESAN.semua; return { G: pad, info };
    }

    // Bola 8 masuk waktu pecah: rak disusun ulang. Kalau sekaligus foul, lawan yang memecah.
    if (G.pertama && info.delapan) {
      info.ulang = true; info.pesan = PESAN.ulang;
      return { G: { b: rak(), kel: [null, null], giliran: info.foul ? 1 - s : s, cit: false, menang: -1, pertama: true, n: G.n + 1 }, info };
    }
    const pad = salin(G);
    pad.b = res.bola.map(o => ({ x: o.x, y: o.y, on: o.on }));
    pad.pertama = false; pad.n = G.n + 1;
    // Meja terbuka: grup dibagi menurut bola pertama yang masuk. Bola yang masuk waktu pecah belum menentukan grup.
    if (!G.kel[s] && !info.foul && !G.pertama) {
      for (const id of masuk) if (id !== 8 && jenisOf(id)) { pad.kel[s] = jenisOf(id); pad.kel[1 - s] = lawanOf(jenisOf(id)); info.grup = jenisOf(id); break; }
    }
    const kS = pad.kel[s], punyaKu = masuk.filter(id => id !== 8 && (kS ? jenisOf(id) === kS : G.pertama)).length;
    // Bola 8: menang kalau grup sendiri sudah habis sebelum tembakan ini dan tidak foul; selain itu kalah
    if (info.delapan) {
      const habis = !!G.kel[s] && !milik(G.kel[s], G.b).length;
      if (!info.foul && habis) pad.menang = s; else { pad.menang = 1 - s; info.pesan = habis ? PESAN.foul8 : PESAN.dulu8; }
    }
    if (info.putih) pad.b[0].on = false;
    if (pad.menang < 0) {
      if (info.foul || !punyaKu) pad.giliran = 1 - s;
      pad.cit = info.foul || info.putih;
    }
    info.punya = punyaKu; info.lanjut = pad.menang < 0 && pad.giliran === s;
    if (info.foul && pad.menang < 0) info.pesan = info.alasan[0];
    return { G: pad, info };
  }
  return { rak, baru, salin, sasaran, hitung, jenisOf, milik, PESAN };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
