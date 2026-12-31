// Duel online: dua layar menjalankan simulasi yang sama dari urutan tombol yang sama (rollback). Yang dikirim hanya tombol, bukan darah atau letak, jadi hasilnya tidak bisa berbeda.
// Tombolku berlaku JEDA langkah kemudian. Tombol lawan yang belum sampai ditebak "masih sama seperti tadi"; begitu yang asli tiba dan ternyata beda, simulasinya digulung balik ke langkah itu lalu dihitung ulang.
// Kejadian yang tidak pantas ditarik lagi (KO, ulti, hasil adu ketuk, ganti ronde) menunggu tombol lawan yang asli dulu, biasanya hanya beberapa langkah.
// Tidak ada halaman, waktu nyata, atau jaringan di sini, jadi bisa diuji di Node (tools/uji.js).
const Gulung = (() => {
  const T = typeof Laga !== 'undefined' ? Laga : require('./laga.js'), { LIST, PL, W } = T;
  const JEDA = 2, MAKS = 14, N = 256, CEK = 30, MUAT = 110, GENTING = new Set(['ulti', 'adegan', 'aduUlti', 'aduMenang', 'aduMulai', 'batal', 'puncak', 'adeganUsai', 'bangkit', 'ko', 'habis', 'mulai', 'ronde', 'masuk', 'selesai']); // MAKS = paling jauh menebak (langkah)
  const genting = ev => ev.some(e => GENTING.has(e.t) || e.t === 'kena' && e.lv === 4), kunci = e => `${e.t}|${e.i}|${e.d}|${e.no}|${e.k}|${e.c}|${e.kuat || 0}|${e.dua}|${e.ulti || 0}|${e.gema || 0}`;
  const tukar = (S, foto) => { const s = T.salin(foto), ev = S.ev; Object.assign(S, s); S.ev = ev; ev.length = 0; }; // objek S-nya tetap sama, karena panggung dan HUD memegangnya

  // Sidik jari keadaan: dua layar harus punya angka yang sama persis
  const bait = new DataView(new ArrayBuffer(8)); function sidik(S) { let h = 2166136261; const isi = v => { if (typeof v === 'number') { bait.setFloat64(0, v + 0 || 0); h = Math.imul(h ^ bait.getUint32(0), 16777619); h = Math.imul(h ^ bait.getUint32(4), 16777619); h ^= h >>> 13; } else if (Array.isArray(v)) v.forEach(isi); else if (v && typeof v === 'object') for (const k of Object.keys(v).sort()) isi(v[k]); }; for (const k of Object.keys(S).sort()) if (k !== 'ev' && k !== 'maju') isi(S[k]); return h >>> 0; }
  // Keadaan yang datang dari lawan: hanya angka di tempat yang memang angka, sisanya dibuang
  function sah(x, w) {
    try {
      const S = T.buat({ w, seed: 1 }), angka = (a, b) => { for (const k in a) { if (Array.isArray(a[k])) { if (typeof a[k][0] === 'number') a[k] = a[k].map((v, i) => { if (!Number.isFinite(b[k][i])) throw 0; return b[k][i]; }); } else if (typeof a[k] === 'number') { if (!Number.isFinite(b[k])) throw 0; a[k] = b[k]; } } };
      angka(S, x); S.P.forEach((f, i) => { angka(f, x.P[i]); f.i = i; f.w = w[i]; if (!LIST[f.j]) throw 0; }); S.tb = x.tb.slice(0, 20).map(p => { const q = { i: 0, k: 0, x: 0, y: 0, z: 0, hx: 0, hz: 0, v: 0, vy: 0, n: 0, lv: 0, gd: 0, d: 0, m: 0, j: 0, u: 0, pl: 0 }; angka(q, p); if (!PL[q.k] || q.i !== 0 && q.i !== 1) throw 0; return q; }); S.ev = []; return S;
    } catch { return null; }
  }

  // S = keadaan yang digambar, aku = 0 atau 1
  function buat(S, aku) {
    const lok = new Uint16Array(N), jauh = new Uint16Array(N), pakai = new Uint16Array(N), foto = Array(N).fill(null), cek = new Map(), cekL = new Map(), dia = 1 - aku; let tampil = [], diam = 0;
    const G = { S, aku, kini: 0, lokal: JEDA, lawan: JEDA, ack: 0, kiniL: 0, salah: 0, beda: 0, dalam: 0, macet: 0 }; // kini = langkah yang sudah dijalankan, lokal dan lawan = tombol siapa sudah lengkap sampai langkah ke berapa, ack = tombolku yang sudah diterima lawan
    foto[0] = T.salin(S); const tebak = n => n <= G.lawan ? jauh[n & 255] : jauh[G.lawan & 255], pasti = () => Math.min(G.kini, G.lawan);
    // Satu langkah. false = ada kejadian genting yang belum pasti, jadi ditunda
    function satu(n) { const b = tebak(n), a = lok[n & 255]; pakai[n & 255] = b; T.langkah(S, aku ? b : a, aku ? a : b); if (n > G.lawan && genting(S.ev)) { tukar(S, foto[n - 1 & 255]); return false; } G.kini = n; foto[n & 255] = T.salin(S); return true; }
    // Kejadian yang sudah pernah tampil tidak ditampilkan dua kali, walau waktunya bergeser sedikit sesudah dihitung ulang
    function saring(n, ev, out) { for (const e of ev) { const k = kunci(e), t = tampil.find(q => !q.p && q.k === k && Math.abs(q.n - n) <= 8); if (t) { t.p = true; t.n = n; } else { tampil.push({ n, k, p: true }); out.push(e); } } }
    function periksa() { const p = pasti(); for (let n = Math.floor(p / CEK) * CEK; n > 0 && n > p - 200 && !cek.has(n); n -= CEK) if (foto[n & 255] && foto[n & 255].t === n) cek.set(n, sidik(foto[n & 255])); for (const [n, h] of cekL) if (cek.has(n)) { cekL.delete(n); if (cek.get(n) !== h && G.kini > diam) G.beda = n; } for (const m of [cek, cekL]) for (const n of m.keys()) if (n < p - 400) m.delete(n); }
    // Tombol asli yang ternyata beda dari tebakan: gulung balik. Mengembalikan selisih letak supaya gambarnya bisa dihaluskan
    function perbaiki(out) {
      const r = G.salah; if (!r) return null; G.salah = 0; if (r > G.kini) return null; const akhir = G.kini, dulu = S.P.map(f => [f.x, f.y, f.z]); G.dalam = akhir - r + 1; for (const q of tampil) if (q.n >= r) q.p = false; tukar(S, foto[r - 1 & 255]); G.kini = r - 1; for (let n = r; n <= akhir; n++) { if (!satu(n)) break; saring(n, S.ev, out); } return S.P.map((f, i) => [dulu[i][0] - f.x, dulu[i][1] - f.y, dulu[i][2] - f.z]);
    }
    // Dipanggil tiap langkah layar. tombol() hanya dibaca kalau langkahnya benar-benar butuh tombol baru
    G.langkah = tombol => {
      const out = [], geser = perbaiki(out), n = G.kini + 1; let maju = false; if (G.lokal < n + JEDA && G.lokal - G.ack < MUAT) { G.lokal++; lok[G.lokal & 255] = tombol(); }
      if (n <= G.lokal && n - G.lawan <= MAKS) { maju = satu(n); if (maju) saring(n, S.ev, out); } G.macet = maju ? 0 : G.macet + 1; if (tampil.length > 60) tampil = tampil.filter(q => q.n > G.kini - 40); periksa(); S.ev = out; return { maju, geser, baru: maju || !!geser || out.length > 0 };
    };
    // ---------- paket ----------
    // [jenis u8][nomor duel u8][kini u32][ack u32][langkah sidik u32][sidik u32][mulai u32][jumlah u8] + tombol u16. Semua tombol yang belum diakui dikirim terus, jadi paket yang hilang tidak perlu diminta ulang
    G.bungkus = no => { const dari = G.ack + 1, n = Math.min(MUAT, Math.max(0, G.lokal - G.ack)), d = new DataView(new ArrayBuffer(23 + n * 2)); let c = 0; for (const k of cek.keys()) if (k > c) c = k; d.setUint8(0, 1); d.setUint8(1, no & 255); d.setUint32(2, G.kini); d.setUint32(6, G.lawan); d.setUint32(10, c); d.setUint32(14, c ? cek.get(c) : 0); d.setUint32(18, dari); d.setUint8(22, n); for (let i = 0; i < n; i++) d.setUint16(23 + i * 2, lok[dari + i & 255]); return d.buffer; };
    G.terima = b => {
      if (b.byteLength < 23) return false; const d = new DataView(b), n = d.getUint8(22), dari = d.getUint32(18), kini = d.getUint32(2), ack = d.getUint32(6), c = d.getUint32(10); if (b.byteLength < 23 + n * 2 || n > MUAT) return false; if (ack > G.ack && ack <= G.lokal) G.ack = ack; const baru = kini > G.kiniL; if (baru) G.kiniL = kini; if (c && c > G.kini - 400 && c < G.kini + 400) cekL.set(c, d.getUint32(14));
      for (let i = 0; i < n; i++) { const k = dari + i, v = d.getUint16(23 + i * 2) & 65535; if (k !== G.lawan + 1) continue; if (k > G.kini + N - 40) break; G.lawan = k; jauh[k & 255] = v; if (k <= G.kini && pakai[k & 255] !== v && !G.salah) G.salah = k; } return baru;
    };
    // Jaga-jaga kalau dua layar sampai berbeda: pembuat room mengirim keadaannya, tamu memakainya
    G.kirimBenar = () => { const n = pasti(), s = foto[n & 255]; G.beda = 0; diam = G.kini + 90; cekL.clear(); return s && s.t === n ? { n, S: s } : null; };
    G.pakaiBenar = (n, x) => { if (!Number.isInteger(n) || n < 1 || n > pasti() || n < G.kini - 200) return false; const s = sah(x, S.P.map(f => f.w)); if (!s || s.t !== n) return false; foto[n & 255] = s; for (const k of [...cek.keys()]) if (k >= n) cek.delete(k); G.beda = 0; if (n === G.kini) tukar(S, s); else G.salah = G.salah ? Math.min(G.salah, n + 1) : n + 1; return true; };
    G.pasti = pasti; return G;
  }
  return { JEDA, MAKS, buat, sidik, sah };
})();
if (typeof module !== 'undefined') module.exports = Gulung;
