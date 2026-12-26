// Menguji duel online tanpa layar: dua simulasi disambung lewat jaringan buatan yang telat, tidak urut, dan bocor.
//   node tools/uji-online.js            semua keadaan jaringan, sekitar setengah menit
//   node tools/uji-online.js 12         jumlah duel tiap keadaan
// Yang wajib: dua layar punya sidik jari yang sama di tiap langkah pasti, pemenang yang sama, KO dan ulti tampil sekali saja, dan tidak ada yang macet.
const T = require('../js/tarung.js'), B = require('../js/bot.js'), Gu = require('../js/gulung.js'), NW = T.W.length, DUEL = +process.argv[2] || 12; let salah = 0; const lapor = m => { if (salah++ < 12) console.log('  SALAH', m); };
const rng = s => { let x = Math.imul(s + 11, 2654435761) | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }, W4 = new Set(['ulti', 'aduUlti', 'aduKetuk', 'aduMenang', 'batal', 'ko', 'habis', 'mulai', 'ronde', 'masuk', 'selesai']);
// jeda, goyang = ms sekali jalan; hilang = bagian paket yang hilang; mati = [dari, sampai] ms sinyal putus total; laju = kecepatan layar kedua
function duel(g, { jeda, goyang, hilang, mati, laju = 1, rusak, telat = 0 }) {
  const r = rng(g * 97 + 5), w = [g % NW, Math.floor(g / NW + g * 5) % NW], X = [0, 1].map(aku => { const S = T.buat({ w, seed: g + 1, target: 2 }), G = Gu.buat(S, aku); return { aku, S, G, bot: B.buat(1 + (g + aku) % 3, g * 3 + aku), ev: [], genting: [], hasil: -1, dalam: [], macet: 0, maks: 0, langkah: 0, acc: 0 }; }), jalan = [];
  for (let ms = 0; ms < 420000; ms += 1000 / 60) {
    for (let k = jalan.length - 1; k >= 0; k--) if (!jalan[k].benar && jalan[k].t <= ms) { const p = jalan.splice(k, 1)[0]; if (!p.ke || ms >= telat) X[p.ke].G.terima(p.b); }
    for (const x of X) {
      if (x.aku && ms < telat) continue; x.acc += x.aku ? laju : 1; while (x.acc >= 1) { x.acc--; if (rusak && x.aku && x.G.kini === 700 && !x.rusak) { x.rusak = 1; x.G.uji = 1; x.S.P[0].hp -= 50; } const q = x.G.langkah(() => B.pikir(x.bot, x.S, x.aku)); x.langkah++; if (!q.maju) x.macet++; x.maks = Math.max(x.maks, x.G.macet); if (q.geser) x.dalam.push(x.G.dalam); for (const e of x.S.ev) { if (W4.has(e.t)) x.genting.push(e.t + (e.i ?? '')); if (e.t === 'selesai') x.hasil = e.i; } }
      if (x.G.beda && !x.aku) { const c = x.G.kirimBenar(); if (c) { const s = JSON.parse(JSON.stringify(c)); jalan.push({ t: ms + jeda, ke: 1, b: null, benar: s }); x.benar = (x.benar || 0) + 1; } }
      const putus = mati && ms >= mati[0] && ms < mati[1]; if (!putus && r() >= hilang) jalan.push({ t: ms + jeda + r() * goyang, ke: 1 - x.aku, b: x.G.bungkus(1) });
    }
    for (let k = jalan.length - 1; k >= 0; k--) if (jalan[k].benar) { if (jalan[k].t <= ms) { const p = jalan.splice(k, 1)[0].benar; X[1].G.pakaiBenar(p.n, p.S); } }
    for (const x of X) for (const f of x.S.P) if (!Number.isFinite(f.x + f.y + f.hp)) { lapor(`duel ${g} angka rusak`); return X; } if (X.every(x => x.hasil >= 0)) break;
  }
  if (X.some(x => x.hasil < 0)) lapor(`duel ${g} tidak selesai, langkah ${X.map(x => x.G.kini + '/' + x.G.lawan)}`); else if (X[0].hasil !== X[1].hasil) lapor(`duel ${g} pemenangnya beda`); if (!rusak && X.some(x => x.G.beda)) lapor(`duel ${g} sidiknya beda di langkah ${X.map(x => x.G.beda)}`);
  if (X[0].genting.join() !== X[1].genting.join()) lapor(`duel ${g} kejadian besarnya beda:\n   ${X[0].genting}\n   ${X[1].genting}`); return X;
}
const JARING = { 'satu WiFi': { jeda: 4, goyang: 4, hilang: 0 }, 'wajar': { jeda: 30, goyang: 12, hilang: .02 }, 'data seluler': { jeda: 60, goyang: 35, hilang: .05 }, 'jelek': { jeda: 120, goyang: 80, hilang: .15, telat: 170 }, 'sangat jelek': { jeda: 110, goyang: 60, hilang: .12, telat: 400 }, 'putus 3 detik': { jeda: 35, goyang: 15, hilang: .03, mati: [9000, 12000] }, 'HP lemot 45 fps': { jeda: 35, goyang: 15, hilang: .03, laju: .75 }, 'sengaja dirusak': { jeda: 30, goyang: 10, hilang: .02, rusak: true } };
for (const [nama, j] of Object.entries(JARING)) { const t = Date.now(), D = [], mc = []; let maks = 0, L = 0, benar = 0; for (let g = 0; g < DUEL; g++) for (const x of duel(g, j)) { D.push(...x.dalam); mc.push(x.macet); L += x.langkah; maks = Math.max(maks, x.maks); benar += x.benar || 0; } D.sort((a, b) => a - b); console.log(`${nama.padEnd(16)} gulung balik ${(100 * D.length / L).toFixed(1)}% langkah, dalamnya tengah ${D[D.length >> 1] || 0} / 95% ${D[Math.floor(D.length * .95)] || 0} | tertahan ${(100 * mc.reduce((a, b) => a + b, 0) / L).toFixed(1)}%, terlama ${maks} langkah${benar ? ' | dibetulkan ' + benar + ' kali' : ''} | ${((Date.now() - t) / 1000).toFixed(1)} s`); }
console.log(salah ? `${salah} SALAH` : 'SEMUA AMAN'); process.exit(salah ? 1 : 0);
