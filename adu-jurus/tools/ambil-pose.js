// Mengambil semua pose dan data hero dari game Jurus Pamungkas (../stickman-nyolot) menjadi js/pose-data.js. Pose Raina dan Ossuary ada di tools/pose-baru.js. Jalankan lagi kalau posenya berubah: node tools/ambil-pose.js
// Bentuk tiap animasi: "panjang/kunci/kunci...", kunci = waktu x10, huruf perpindahan, lalu huruf kolom + angka untuk kolom yang berubah dari kunci sebelumnya (kolom pecahan dikali 100)
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../stickman-nyolot/js/');
globalThis.Jurus = require(D + 'jurus.js'); globalThis.Pose = require(D + 'pose.js'); for (const f of fs.readdirSync(D).filter(f => /^hero-/.test(f))) require(D + f); globalThis.Kaki = require(D + 'kaki.js'); require('./pose-baru.js');
const P = Pose, HURUF = 'abcdefghijklmnopqrstuvwxyzABCDEFGH', PECAH = new Set(['rr', 'sr', 'tw', 'dt', 'sk', 'lw', 'hl'].map(n => P.IX[n])), NAMA = new Map(Object.entries(P.EASE).map(([k, f]) => [f, k])), out = {}; let nk = 0;
for (const [id, a] of Object.entries(P.AN)) {
  if (id.startsWith('pj_') || /[a-z0-9]L$/.test(id) && P.AN[id.slice(0, -1)]) continue; let lalu = Array(P.N).fill(0);
  out[id] = [a.n, ...a.k.map(([t, v, e]) => { const w = Array.from(v, (x, c) => Math.round(x * (PECAH.has(c) ? 100 : 1))), s = Math.round(t * 10) + (NAMA.get(e) || 's') + w.map((x, c) => x === lalu[c] ? '' : HURUF[c] + x).join(''); lalu = w; nk++; return s; })].join('/');
}
const senjata = Object.fromEntries(Object.entries(P.SENJATA).filter(([k]) => k !== 'pj').map(([k, s]) => [k, { p: s.p, pegang: s.pegang, ekor: s.ekor ?? s.pegang, dua: s.dua ? 1 : 0, kepal: s.kepal ? 1 : 0, rantai: s.rantai ? 1 : 0 }]));
fs.writeFileSync(path.join(__dirname, '../js/pose-data.js'), '// Dibuat oleh tools/ambil-pose.js, jangan diubah dengan tangan\nconst PoseData = ' + JSON.stringify({ kolom: P.NAMA, pecah: [...PECAH], senjata, an: out }) + ';\nif (typeof module !== \'undefined\') module.exports = PoseData;\n');
console.log(Object.keys(out).length, 'animasi', nk, 'kunci');
