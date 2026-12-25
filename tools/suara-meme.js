// Membuat suara meme untuk semua game, lalu menaruh salinannya di folder audio/ tiap game. Butuh Node.js dan ffmpeg.
//   node tools/suara-meme.js FOLDER          semua suara (FOLDER berisi rekaman asli di bawah, misalnya tss.ogg)
//   node tools/suara-meme.js FOLDER boom     hanya yang namanya diawali boom (yang buatan sendiri tidak butuh FOLDER, isi saja -)
// Rekaman asli dari Wikimedia Commons, semuanya CC0 atau domain publik, jadi bebas dipakai tanpa syarat:
//   tss      https://commons.wikimedia.org/wiki/File:Ba_dum_bum_stings.ogg (eggsandwichent, CC0)
//   braam    https://commons.wikimedia.org/wiki/File:647712_unfa_braam.flac (unfa, CC0)
//   wilhelm  https://commons.wikimedia.org/wiki/File:Wilhelm_Scream.ogg (CC0)
//   bruh     https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Flame,_not_lame-bruh_moment.wav (Flame, not lame, CC0)
//   ngorok   https://commons.wikimedia.org/wiki/File:Snoring_of_old_man.ogg (Saaabaaato, CC0)
//   jago     https://commons.wikimedia.org/wiki/File:Medium_rooster_crowing.ogg (alys, domain publik)
//   kentut   https://commons.wikimedia.org/wiki/File:Farting_sound_effects.webm (CC0)
// Sisanya dibuat di sini: gayanya meniru meme, isinya bukan rekaman orang lain.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), GAMES = ['archery-duel', 'catur', 'penalti', 'tembus-tembok', 'pool', 'layangan', 'ular-tangga', 'kabel-nyolot', 'balap-nyolot'], S = require('../archery-duel/tools/synth.js');
const { SR, TAU, secs, rng, mhz, mix, smooth, noise, env, gain, drive, norm, sum, dec, lp, hp, bp, osc, modal, stereo, put, reverb, blend, master, fadeEnds, line, brass, strings, taiko } = S;
const [SRC = '-', ...want] = process.argv.slice(2);
// Potongan rekaman: [mulai, lama] dalam detik. rate < 1 = lebih rendah dan lebih lambat
function cut(name, at, len, { rate = 1, low = 40 } = {}) {
  const f = fs.readdirSync(SRC).find(x => x.startsWith(name + '.')), r = spawnSync('ffmpeg', ['-v', 'error', '-ss', at, '-t', len, '-i', path.join(SRC, f), '-vn', '-af', `aresample=${SR},asetrate=${Math.round(SR * rate)},aresample=${SR},highpass=f=${low}`, '-ac', '2', '-f', 'f32le', 'pipe:1'], { maxBuffer: 1 << 28 });
  const a = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length >> 3 << 3))), n = a.length / 2, o = { L: new Float32Array(n), R: new Float32Array(n) }; for (let i = 0; i < n; i++) { o.L[i] = a[i * 2]; o.R[i] = a[i * 2 + 1]; } return o;
}
const fx = (dur, target, fn, rv, tail = .08) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return fadeEnds(master(d, target, 'max', .89), .002, tail); };
const lay = (d, b, at, g = 1) => { put(d, b.L, at, g, -1); put(d, b.R, at, g, 1); };
const JOBS = {
  // ---------- dari rekaman ----------
  tss: () => fx(2, -13, d => lay(d, cut('tss', .43, 2), 0), null, .7),
  braam: () => fx(3.2, -11, d => lay(d, cut('braam', 0, 3.2), 0), null, 1.1),
  wilhelm: () => fx(1.25, -13, d => lay(d, cut('wilhelm', 0, 1.25), 0), null, .08),
  bruh: () => fx(1, -11, (d, w) => { const x = cut('bruh', .2, .52, { rate: .72, low: 60 }); lay(d, x, 0); lay(w, x, 0, .6); }, { t60: .6, damp: 3500, mix: .25 }),
  ngorok: () => fx(2.3, -15, d => { lay(d, cut('ngorok', 8.02, 1.02), 0); lay(d, cut('ngorok', 11.95, .85), 1.35); }, null, .12),
  jago: () => fx(2.5, -14, d => lay(d, cut('jago', 2.88, 2.5, { low: 300 }), 0), null, .15),
  kentut: () => fx(2.6, -12, (d, w) => { const x = cut('kentut', 15.8, 1.65); lay(d, x, 0); lay(w, x, 0, 1); }, { t60: 2.2, damp: 3200, mix: .6 }, .6),
  // ---------- buatan sendiri ----------
  // Dentuman berat bergema
  boom: () => fx(2.2, -10, (d, w) => { const k = norm(drive(env(osc('sin', t => 47 + 95 * Math.exp(-t / .028), 1.5), t => Math.min(1, t / .002) * Math.exp(-t / .3)), 3)), c = norm(env(lp(noise(.3, 5), 1500), dec(.022))), m = norm(modal([[92, 1, .22], [139, .6, .16], [221, .35, .09]], .9)); put(d, k, 0, 1); put(d, c, 0, .5); put(d, m, 0, .45); put(w, k, 0, .5); put(w, c, 0, .9); put(w, m, 0, .6); }, { t60: 2.4, damp: 1500, mix: .75, low: 60 }, .7),
  // Klakson: tiga pendek, satu panjang
  airhorn: () => fx(1.75, -12, (d, w) => { const one = L => { const f = t => 1 + .05 * Math.exp(-t / .03) - .02 * smooth(t, L - .08, L), x = sum(...[[466, 1], [554, .8], [698, .7], [349, .5]].map(([h, g]) => gain(osc('saw', t => h * f(t), L), g))); return norm(env(sum(bp(drive(x, 3), 1500, .8), gain(bp(drive(x, 4), 3100, 1.4), .5), gain(lp(x, 900), .25)), t => smooth(t, 0, .008) * (1 - smooth(t, L - .05, L)))); }; for (const [t, L] of [[0, .13], [.17, .13], [.34, .13], [.51, .85]]) { const x = one(L); put(d, x, t, .9); put(w, x, t, .5); } }, { t60: 1.1, damp: 5000, mix: .35 }),
  // Piringan hitam digesek: musik berhenti mendadak
  scratch: () => fx(.85, -13, (d, w) => { const v = t => t < .09 ? smooth(t, 0, .03) : t < .2 ? -1.2 * Math.sin((t - .09) / .11 * Math.PI) : t < .62 ? 2.1 * (1 - (t - .2) / .42) ** .7 : 0, f = t => 250 + 1500 * Math.abs(v(t)), x = sum(osc('saw', f, .66), gain(osc('sq', t => f(t) * 1.49, .66), .5)); const y = norm(env(sum(bp(drive(x, 2), t => 700 + 2100 * Math.abs(v(t)), 1.1), gain(bp(noise(.66, 9), t => 900 + 3800 * Math.abs(v(t)), 1.6), 1.4)), t => Math.min(1, Math.abs(v(t)) * 1.6))); put(d, y, 0, 1); put(w, y, 0, .3); }, { t60: .4, damp: 5000, mix: .2 }),
  // Malam sunyi: krik krik
  jangkrik: () => fx(2.5, -19, (d, w) => { const r = rng(4); for (const [t0, g] of [[.05, 1], [.85, .95], [1.65, .9]]) for (let i = 0; i < 4; i++) { const t = t0 + i * .062 + r() * .003, x = env(sum(osc('sin', 4350 + r() * 30, .04), gain(osc('sin', 8700, .04), .25)), u => Math.sin(Math.PI * Math.min(1, u / .04)) ** 1.5 * (.65 + .35 * Math.sin(TAU * 130 * u))); put(d, x, t, g * (.55 + i * .15), .25); put(w, x, t, g * .6, -.2); } put(d, norm(env(bp(noise(2.5, 8), 5200, .7), t => smooth(t, 0, .2) * (1 - smooth(t, 2, 2.5)))), 0, .018); }, { t60: 1.4, damp: 7000, mix: .3 }, .3),
  // Sinetron: dun dun DUNNN
  dundun: () => fx(3, -11, (d, w) => { const hit = (t, ms, L, g) => { for (const [i, m] of ms.entries()) { const b = brass(mhz(m), L, { fc: 2600, a: .02 }), s = strings(mhz(m + 12), L, { a: .02 }); for (const x of [b, s]) { lay(d, x, t, g * (x === s ? .16 : .26)); lay(w, x, t, g * .16); } } const k = taiko(52); put(d, k, t, g * .7); put(w, k, t, g * .5); }; hit(.02, [43, 50, 55], .24, .85); hit(.4, [43, 50, 55], .24, .9); hit(.8, [39, 45, 51, 57], 1.35, 1); }, { t60: 2.2, damp: 3200, mix: .5 }, .5),
  // Biola paling sedih sedunia, melodi sendiri
  biola: () => fx(3.6, -15, (d, w) => { const n = [['E5', 0, .55], ['D5', .55, .3], ['C5', .85, .55], ['B4', 1.4, .3], ['A4', 1.7, .45], ['G#4', 2.15, .4], ['A4', 2.55, .8]].map(([f, t, L]) => ({ f, t, d: L })), x = line(n, 'violin', 3.55); put(d, x, 0, .9, -.1); put(w, x, 0, .6); for (const [m, t, L] of [[57, .02, 1.3], [52, 1.4, 1.1], [57, 2.5, .8]]) { const s = strings(mhz(m), L, { fc: 1400 }); lay(d, s, t, .16); lay(w, s, t, .12); } }, { t60: 2, damp: 4000, mix: .5 }, .4),
  // Kuis: jawaban salah
  salah: () => fx(.95, -13, (d, w) => { for (const [t, L] of [[0, .16], [.24, .55]]) { const x = norm(env(lp(drive(sum(osc('sq', 146, L), osc('sq', 155, L), gain(osc('saw', 73, L), .8)), 1.5), 2600), u => smooth(u, 0, .006) * (1 - smooth(u, L - .03, L)))); put(d, x, t, .9); put(w, x, t, .3); } }, { t60: .5, damp: 4000, mix: .2 }),
};
if (require.main === module) for (const n of Object.keys(JOBS).filter(n => !want.length || want.some(w => n.startsWith(w)))) {
  const t = Date.now(), b = JOBS[n](), first = path.join(ROOT, GAMES[0], 'audio', n + '.mp3'), r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', first], { input: S.wav(b), maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.error(n, String(r.stderr)); process.exitCode = 1; continue; }
  for (const g of GAMES.slice(1)) fs.copyFileSync(first, path.join(ROOT, g, 'audio', n + '.mp3'));
  console.log(`${n.padEnd(9)} ${(b.L.length / SR).toFixed(2)} dtk  maks ${S.lufs(b).max.toFixed(1)} LUFS  puncak ${Math.max(S.peak(b.L), S.peak(b.R)).toFixed(2)}  ${(fs.statSync(first).size / 1024).toFixed(0)} KB  ${((Date.now() - t) / 1000).toFixed(1)} dtk`);
}
module.exports = { JOBS };
