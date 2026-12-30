// Menguji simulasinya di Node, tanpa layar. Jalankan setiap mengubah js/jurus.js, js/tarung.js, atau js/bot.js:
//   node tools/uji.js                 semua bagian, sekitar setengah menit
//   node tools/uji.js bot 480 1000    satu bagian saja; angka pertama = jumlah, angka kedua = mulai dari seed berapa
// Bagian: sama (seed sama = hasil sama), acak (tombol acak), bot (bot lawan bot, untuk keseimbangan hero), ulti (adu ketuk dan lukanya), tembok (jurus dan teleport di segala letak), mati (mati di tengah jurus)
const T = require('../js/tarung.js'), B = require('../js/bot.js'), { K, ST, IN, LIST, W } = T, [MODE = 'semua', N0, GESER = 0] = process.argv.slice(2), GS = +GESER, nama = Object.keys(ST), NW = W.length;
let salah = 0; const lapor = m => { if (salah++ < 12) console.log('  SALAH', m); }, bagian = { };
const rng = s => { let x = Math.imul(s + 11, 2654435761) | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; };
const siap = (w, seed, x = [-70, 90]) => { const S = T.buat({ w, seed, target: 1 }); while (S.fs !== 1) T.langkah(S, 0, 0); S.P[0].x = x[0]; S.P[1].x = x[1]; S.P[0].h = Math.sign(x[1] - x[0]) || 1; S.P[1].h = -S.P[0].h; return S; };
// Jari buatan: sekian ketukan per detik dengan jeda yang agak acak, seperti orang
const jari = (cps, r) => { let n = 0, turun = 0; return () => { if (turun > 0) { turun--; return 0; } if (n > 0) { n--; return 0; } if (!cps) return 0; n = Math.max(0, Math.round(60 / cps * (.75 + r() * .5)) - 2); turun = 1; return IN.SERANG; }; };

// Aturan yang tidak boleh dilanggar di langkah mana pun
const M = { v: 0, vk: 0, y: 0, kombo: 0, kaku: 0 }, catatan = () => [0, 1].map(() => ({ k: 0, d: 0, id: '', f: 0 }));
function periksa(S, H, tag) {
  for (const f of S.P) {
    for (const k in f) if (typeof f[k] === 'number' && !Number.isFinite(f[k])) lapor(`${tag} ${k}=${f[k]} t=${S.t}`);
    if (Math.abs(f.x) > K.L || f.y < 0 || f.y > K.ATAP + 1) lapor(`${tag} keluar arena x=${f.x} y=${f.y} ${nama[f.st]} ${LIST[f.j].id}`);
    const v = Math.max(Math.abs(f.vx), Math.abs(f.vy)), h = H[f.i], korban = f.st === ST.KENA || f.st === ST.TERBANG; if (v > K.VMAX) lapor(`${tag} laju ${v} ${LIST[f.j].id}`); M.v = Math.max(M.v, v); M.y = Math.max(M.y, f.y); M.kombo = Math.max(M.kombo, f.cb); if (korban) M.vk = Math.max(M.vk, v);
    h.k = (korban || f.st === ST.KUNCI) && S.fs === 1 ? h.k + (S.fk > 0 ? 0 : 1) : 0; /* adegan beku tidak dihitung */ M.kaku = Math.max(M.kaku, h.k); if (h.k > 900) { lapor(`${tag} terkunci ${h.k} langkah, ${nama[f.st]} kombo ${f.cb}`); h.k = 0; }
    const id = f.st + '_' + f.j, bebas = [ST.DIAM, ST.TAHAN, ST.UDARA, ST.KO, ST.MENANG].includes(f.st); h.d = id === h.id && !bebas && S.fs === 1 && f.f <= h.f && f.bk <= 0 && f.lm <= 0 && S.lt <= 0 && S.fk <= 0 ? h.d + 1 : 0; if (h.d > 400) { lapor(`${tag} macet ${nama[f.st]} ${LIST[f.j].id} f=${f.f}`); h.d = 0; } h.id = id; h.f = f.f;
  }
  if (S.tb.length > 14) lapor(`${tag} peluru ${S.tb.length}`);
}

bagian.sama = () => {
  const main = (w, salinDi) => { let S = T.buat({ w, seed: 5 }); const p = B.buat(3, 11), q = B.buat(3, 12); for (let t = 0; t < 5000; t++) { const a = B.pikir(p, S, 0), b = B.pikir(q, S, 1); if (salinDi && t % 7 === 0) { const c = T.salin(S); for (let k = 0; k < 9; k++) T.langkah(c, 16 << k % 3, 64); S = T.salin(S); } T.langkah(S, a, b); } S.ev = []; return JSON.stringify(S); };
  for (let i = 0; i < NW; i++) { const w = [i, (i + 1) % NW], a = main(w); if (a !== main(w)) lapor(W[i].id + ' hasilnya beda padahal seed-nya sama'); if (a !== main(w, true)) lapor(W[i].id + ' salinan keadaan saling mengganggu'); }
};
bagian.acak = (n = 300) => {
  for (let g = GS; g < GS + n; g++) {
    const r = rng(g * 7919 + 13), S = T.buat({ w: [g % NW, Math.floor(g / NW) % NW], seed: g + 1 }), H = catatan(), gaya = g % 3, P = [[4, .1], [8, .1], [16, .55], [32, .1], [64, gaya === 1 ? .3 : .08], [128, .12], [256, .12], [512, .12], [1024, .1], [2048, .07]]; let a = 0, b = 0;
    const satu = v => { if (r() >= .3) return v; v = r() < .6 ? r() < .5 ? 1 : 2 : 0; for (const [bit, p] of P) if (r() < p) v |= bit; return v; };
    for (let t = 0; t < 2600 && S.fs < 4; t++) { a = satu(a); b = satu(b); if (t % 200 === 0) for (const f of S.P) f.ul = 100; if (gaya === 2 && t % 90 === 0) for (const f of S.P) f.b = [3, 3, 3]; T.langkah(S, a, b); periksa(S, H, 'acak' + g); }
  }
  console.log('  ' + n + ' pertarungan');
};
bagian.bot = (n = 24 * NW * NW) => {
  const menang = W.map(() => W.map(() => [0, 0])), lama = [], ev = {};
  for (let g = GS; g < GS + n; g++) {
    const a = g % NW, b = Math.floor(g / NW) % NW, lv = 1 + g % 3, S = T.buat({ w: [a, b], seed: g + 1, target: 1, an: [B.TINGKAT[lv].aba, B.TINGKAT[lv].aba] }), H = catatan(), p = B.buat(lv, g + 3), q = B.buat(lv, g + 77777); let t = 0;
    for (; t < 20000 && S.fs < 4; t++) { T.langkah(S, B.pikir(p, S, 0), B.pikir(q, S, 1)); periksa(S, H, 'bot' + g); for (const e of S.ev) ev[e.t] = (ev[e.t] || 0) + 1; } if (S.fs < 4) lapor(`bot${g} tidak selesai`); else { menang[a][b][S.mg[0] > S.mg[1] ? 0 : 1]++; lama.push(t / 60); }
  }
  lama.sort((x, y) => x - y); console.log(`  satu ronde ${lama[n >> 1].toFixed(0)} detik (10% ${lama[Math.floor(n * .1)].toFixed(0)}, 90% ${lama[Math.floor(n * .9)].toFixed(0)}) | per ronde:`, ['kena', 'jurus', 'tangkis', 'sakti', 'pindah', 'jebol', 'aduKetuk', 'batal', 'adu'].map(k => k + ' ' + ((ev[k] || 0) / n).toFixed(1)).join(', '));
  W.forEach((w, i) => { let m = 0, k = 0; const lawan = W.map((v, j) => { if (i === j) return ''; const x = menang[i][j][0] + menang[j][i][1], s = x + menang[i][j][1] + menang[j][i][0]; m += x; k += s; return `${v.nama} ${Math.round(100 * x / Math.max(1, s))}%`; }); const p = 100 * m / Math.max(1, k); console.log(`  ${w.nama.padEnd(10)} menang ${p.toFixed(1)}% dari ${k} | lawan ${lawan.filter(Boolean).join(', ')}`); if (k >= 200 && (p < 40 || p > 60)) lapor(w.nama + ' tidak seimbang'); });
};
bagian.ulti = () => {
  const CPS = [0, 5, 7, 8, 9, 10, 20]; console.log('  penyerang tembus (%), korban mengetuk per detik: ' + CPS.join(' '));
  for (let w = 0; w < NW; w++) for (const a of CPS) { let luka = 0; const baris = CPS.map(b => { let m = 0; for (let g = 0; g < 16; g++) { const S = siap([w, (w + 1) % NW], g + 1), ja = jari(a, rng(g * 77 + 1)), jb = jari(b, rng(g * 91 + 5)); S.P[0].ul = 100; let hasil = null; T.langkah(S, IN.ULTI, 0); for (let t = 0; t < 700; t++) { const as = S.as === 1; T.langkah(S, as ? ja() : 0, as ? jb() : 0); for (const e of S.ev) { if (e.t === 'aduMenang') hasil = 1; if (e.t === 'batal') hasil = 0; } if (hasil !== null && !S.P[0].un && !S.P[1].un && !S.as && t > 60) break; } if (hasil === null || S.P.some(f => f.un) || S.as) lapor(`ulti ${W[w].id} tidak selesai (${a} lawan ${b})`); m += hasil; if (hasil) luka = Math.max(luka, K.HP - S.P[1].hp); } return String(Math.round(100 * m / 16)).padStart(4); }); console.log(`  ${W[w].id} ${String(a).padStart(2)}/detik ${baris.join('')} | luka ${luka}`); if (luka > K.HP * .42) lapor(`ulti ${W[w].id} terlalu sakit: ${luka}`); }
};
bagian.tembok = () => {
  let n = 0, pindah = 0; for (let w = 0; w < NW; w++) for (const b of [IN.SERANG, IN.SERANG | IN.ATAS, IN.SERANG | IN.BAWAH, IN.J1, IN.J2, IN.J3, IN.ULTI]) for (const sisi of [-1, 1]) for (let jarak = 0; jarak <= 300; jarak += 30) for (const sela of [60, 110, 170, 260]) for (const balik of [1, -1]) {
    const xa = sisi * (K.L - 1 - jarak), xb = xa - sisi * sela * balik; if (Math.abs(xb) > K.L - 1) continue; const S = siap([w, (w + 1) % NW], 3, [xa, xb]), H = catatan(), arah = b & ~IN.SERANG & (IN.ATAS | IN.BAWAH); S.P[0].b = [3, 3, 3]; S.P[0].ul = 100; n++;
    for (let t = 0; t < 620; t++) { const s = b === IN.SERANG || b & IN.SERANG && t > 40 ? t % 8 < 3 ? IN.SERANG : 0 : t < 2 ? b : 0; T.langkah(S, s | (t < 40 ? arah : 0), S.as === 1 && t % 9 < 4 ? IN.SERANG : 0); periksa(S, H, `tembok ${W[w].id} tombol ${b}`); for (const e of S.ev) if (e.t === 'pindah') { pindah++; if (Math.abs(e.x) > K.L) lapor('teleport keluar arena ' + e.x); } } if (S.P.some(f => f.un || f.st === ST.KUNCI)) lapor(`tembok ${W[w].id} tombol ${b} belum lepas`);
  } console.log(`  ${n} percobaan, ${pindah} teleport`);
};
bagian.mati = (n = 800) => {
  const TB = [IN.SERANG, 0, IN.J1, IN.J2, IN.J3, IN.ULTI, IN.LOMPAT, IN.HINDAR, IN.TAHAN, IN.SERANG | IN.ATAS, IN.SERANG];
  for (let g = GS; g < GS + n; g++) {
    const r = rng(g * 31 + 1), S = siap([g % NW, Math.floor(g / NW) % NW], g + 1, [-60 - r() * 60, 60 + r() * 60]); S.tg = 2; const lemah = () => { for (const f of S.P) f.hp = 1 + Math.floor(r() * 60); }; lemah(); for (const f of S.P) { f.b = [3, 3, 3]; f.ul = 100; } let a = 0, b = 0, t = 0;
    for (; t < 9000 && !(S.mg[0] + S.mg[1]); t++) { const satu = v => r() < .3 ? TB[Math.floor(r() * TB.length)] : v, jauh = S.P[1].x - S.P[0].x, dekati = d => Math.abs(d) > 110 ? d > 0 ? IN.KANAN : IN.KIRI : 0; a = satu(a) & ~3 | dekati(jauh); b = satu(b) & ~3 | dekati(-jauh); T.langkah(S, a, b); if (S.ev.some(e => e.t === 'ronde')) lemah(); }
    if (t >= 9000) lapor(`mati${g} rondenya tidak selesai: ${S.P.map(f => nama[f.st] + ' ' + f.hp).join(' | ')}`); for (let u = 0; u < 900 && S.fs !== 1 && S.fs < 4; u++) T.langkah(S, 0, 0); if (S.fs === 1 && S.P.some(f => f.un || f.st === ST.KUNCI || f.hp < 100)) lapor(`mati${g} ronde barunya tidak bersih`);
  } console.log('  ' + n + ' ronde');
};

const t0 = Date.now(); for (const k of MODE === 'semua' ? Object.keys(bagian) : [MODE]) { if (!bagian[k]) { console.log('tidak ada bagian ' + k + '; pilihannya: ' + Object.keys(bagian).join(', ')); process.exit(1); } console.log(k); bagian[k](N0 ? +N0 : undefined); }
console.log(`laju tertinggi ${M.v.toFixed(1)} (batas ${K.VMAX}), laju korban ${M.vk.toFixed(1)}, setinggi ${M.y.toFixed(0)}, kombo terpanjang ${M.kombo}, terkunci paling lama ${(M.kaku / 60).toFixed(1)} detik | ${((Date.now() - t0) / 1000).toFixed(0)} detik`); console.log(salah ? salah + ' MASALAH' : 'SEMUA AMAN'); process.exit(salah ? 1 : 0);
