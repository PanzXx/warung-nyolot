// Membuat suara khusus Archery Duel. Butuh Node.js dan ffmpeg.
// Suara lain di folder audio/ (say, cele, win, lose, dan sejenisnya) disalin dari game lain di situs ini; frog.mp3 dari pemilik game.
//   node tools/buat-suara.js            semua
//   node tools/buat-suara.js mus        hanya yang namanya diawali mus (boleh beberapa)
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const S = require('./synth.js');
const { SR, TAU, rng, midi, mhz, hz, mix, smooth, make, noise, env, gain, drive, norm, sum, later, dec, adsr, svf, lp, hp, bp, osc, modal, stereo, put, reverb, blend, master, fadeEnds, looped, line, syllables, scream, voice, vowel, VOW } = S;
const OUT = path.join(__dirname, '..', 'audio'), JOBS = {};
const memo = {}, once = (k, f) => memo[k] || (memo[k] = f());

// ---------- alat musik & partitur ----------
// 'E5:4 -:2' = nada E5 sepanjang 4 langkah, lalu diam 2 langkah (1 langkah = not seperenam belas)
const mel = s => { let p = 0; return s.trim().split(/\s+/).map(w => { const [f, d] = w.split(':'), o = { f, p, n: +d }; p += +d; return o; }).filter(o => o.f !== '-'); };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const chord = c => { const m = /^([A-G][#b]?)(.*)$/.exec(c); return { root: midi(m[1] + '2') % 12, q: QUAL[m[2]] }; };
const near = (c, low, n = 3) => { const { root, q } = chord(c), o = []; for (let m = low; o.length < n; m++) if (q.includes(((m - root) % 12 + 12) % 12)) o.push(m); return o; };
const rootAt = (c, low) => { const { root } = chord(c); let m = low; while (m % 12 !== root) m++; return m; };

function song(bpm, bars, per, target, fx, fn) {
  const st = 60 / bpm / 4, L = bars * per * st, dry = stereo(L), wet = stereo(L), r = rng(5);
  const api = { st, L, bars, per, r, t: (bar, s = 0) => (bar * per + s) * st,
    add(x, bar, s, g = 1, pan = 0, send = .2, loose = 0) { const t = api.t(bar, s) + (loose ? (r() - .5) * loose : 0), v = g * (loose ? .9 + r() * .2 : 1); put(dry, x, t, v, pan, true); if (send) put(wet, x, t, v * send, pan * .6, true); },
    // garis melodi panjang; dirender utuh supaya nadanya menyambung
    solo(kind, notes, g, pan = 0, send = .3, oct = 0, echo = 0) { const x = line(notes.map(o => ({ t: o.p * st, d: o.n * st, f: hz(o.f) * 2 ** oct })), kind, notes[notes.length - 1].p * st + notes[notes.length - 1].n * st + .6); api.add(x, 0, 0, g, pan, send); if (echo) { api.add(x, 0, 3, g * echo, -.5, send); api.add(x, 0, 6, g * echo * .55, .5, send); } } };
  fn(api);
  return looped(dry, b => { const w = looped(wet, x => reverb(x, fx)); const two = { L: new Float32Array(b.L.length), R: new Float32Array(b.L.length) }; for (const c of ['L', 'R']) { two[c].set(w[c]); two[c].set(w[c], w[c].length); } const m = blend(b, two, fx.mix || 1); return master(S.both(m, x => sum(x, gain(hp(x, 3800), .75))), target, 'all', .8); });
}
const drums = (a, x, bar, pat, g, pan = 0, send = .08, loose = .004) => { for (let i = 0; i < a.per; i++) { const c = pat[i % pat.length]; if (c === '.') continue; a.add(x, bar, i, g * (c === 'x' ? .62 : c === 'o' ? .35 : 1), pan, send, loose); } };

// Lagu duel: siulan koboi ketemu kendang koplo
JOBS.mus_duel = () => ({ loop: true, b: song(132, 16, 16, -19, { t60: 1.8, damp: 4200, pre: .02, mix: .9 }, a => {
  const ch = 'Am Am F E7 Am C G E7 F G Am Am F E7 Am E7'.split(' ');
  a.solo('whistle', mel('A5:3 E5:1 A5:2 B5:2 C6:6 B5:2 A5:3 G5:1 A5:2 E5:10 F5:3 A5:1 C6:2 D6:2 C6:4 A5:4 B5:8 G#5:4 E5:4 A5:3 E5:1 A5:2 B5:2 C6:6 D6:2 E6:6 D6:2 C6:4 G5:4 D6:3 C6:1 B5:2 G5:2 D5:6 G5:2 E5:4 G#5:4 B5:8 -:128'), .24, .1, .4, 0, .2);
  a.solo('bone', mel('-:128 F4:3 A4:1 C5:4 A4:2 C5:2 F5:4 G4:3 B4:1 D5:4 B4:2 D5:2 G5:4 E5:6 D5:2 C5:4 A4:4 E5:3 D5:1 C5:2 B4:2 A4:8 F4:3 A4:1 C5:4 F5:4 E5:2 D5:2 E5:6 D5:2 B4:4 G#4:4 A4:12 -:4 E5:2 -:2 E5:2 -:2 E5:4 -:4'), .2, -.15, .3);
  const D = S.dut(), T = S.tak(), H = S.hat(.028), R = S.rim(), K = S.kick({ tau: .11 }), C = S.clap(), B = S.taiko(62);
  ch.forEach((c, b) => {
    const r = rootAt(c, 33), v = near(c, 52, 4), hot = b >= 8;
    [0, 4, 6, 8, 12, 14].forEach((s, i) => a.add(once('b' + r + (i % 3 === 2), () => S.synBass(mhz(r + (i % 3 === 2 ? 7 : 0)), a.st * 2)), b, s, .27, 0, .04));
    [2, 3, 6, 7, 10, 11, 14, 15].forEach((s, k) => v.forEach((m, i) => a.add(once('g' + m, () => S.guitar(mhz(m), .5)), b, s + i * .05, k % 2 ? .07 : .12, -.45, .15, .004)));
    if (hot) [4, 12].forEach(s => near(c, 57, 3).forEach((m, i) => a.add(once('br' + m, () => S.brass(mhz(m), a.st * 1.4, { a: .015 })), b, s, .1, (i - 1) * .5, .3)));
    drums(a, D, b, 'X..x..xx..X.....', .36, 0, .08); drums(a, T, b, '...ox..o...X.oox', .22, .25, .15); drums(a, H, b, 'x.o.x.o.x.o.x.o.', .08, -.4, .05); drums(a, R, b, '..x.x...x.x.x.xx', .13, .45, .2); drums(a, K, b, 'X.......X.......', .26, 0, .03);
    if (hot) drums(a, C, b, '....X.......X...', .15, 0, .3); if (b % 4 === 0) a.add(B, b, 0, .3, 0, .4); if (b % 8 === 7) for (let i = 0; i < 6; i++) a.add(T, b, 10 + i, .12 + i * .03, i % 2 ? .4 : -.4, .2);
  });
}) });

// ---------- busur dan panah ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
const debris = (d, w, seed, n, dur, lo, hi, g, ring) => { const r = rng(seed); for (let i = 0; i < n; i++) { const t = .008 + dur * r() ** 2.3, f = lo * (hi / lo) ** r(), x = ring ? modal([[f, 1, .012 + r() * ring], [f * 1.51, .5, .01 + r() * ring * .6], [f * 2.27, .3, .008]], .16, .0002) : env(bp(noise(.05, seed * 31 + i), f, 1.6), dec(.003 + r() * .009)), v = g * (.2 + .8 * r() ** 2) * (1 - .65 * t / dur); const p = r() * 1.5 - .75; put(d, norm(x), t, v, p); put(w, norm(x), t, v * .3, p); } };
// Tali ditarik: kayu berderit, makin rapat makin tegang
JOBS.tarik = () => fx(.75, -21, (d, w) => { const r = rng(3); let t = .01, k = 0; while (t < .58) { const f = 420 + 620 * t / .58, x = modal([[f, 1, .009], [f * 1.9, .6, .006], [f * 3.1, .3, .004]], .06, .0006); put(d, norm(x), t, .3 + .5 * t, (r() - .5) * .3); put(w, norm(x), t, .2); t += (.034 - .02 * t / .58) * (.7 + r() * .6); k++; } put(d, norm(env(bp(noise(.6, 9), t => 300 + 700 * t, 1.6), t => smooth(t, 0, .1) * (1 - smooth(t, .45, .6)))), 0, .22); }, { t60: .4, damp: 3500, mix: .25 });
// Tali dilepas: dengung senar dan desing angin
JOBS.lepas = () => fx(.8, -12, (d, w) => { const s = norm(env(sum(osc('saw', t => 128 * (1 + .5 * Math.exp(-t / .012)), .5), gain(osc('saw', t => 129.500 * (1 + .5 * Math.exp(-t / .012)), .5), .8)), t => Math.min(1, t / .001) * Math.exp(-t / .07) * (1 + .5 * Math.sin(TAU * 27 * t)))); put(d, lp(s, t => 500 + 3800 * Math.exp(-t / .05)), 0, .75); put(d, norm(modal([[760, 1, .012], [1320, .6, .009], [2100, .3, .006]], .1)), 0, .6); const z = norm(env(bp(noise(.5, 21), t => 3400 * Math.exp(-t / .16) + 700, 1.4), t => smooth(t, 0, .02) * Math.exp(-t / .1))); put(d, z, .015, .55, .2); put(w, z, .015, .5); }, { t60: .7, damp: 5000, mix: .35 });
// Menancap: ujungnya masuk, batangnya bergetar
JOBS.tancap = () => fx(.8, -15, (d, w) => { put(d, thud(150, .03, 31), 0, .9); put(d, norm(env(bp(noise(.08, 32), 1700, 1), dec(.006))), 0, .5); const x = norm(env(sum(osc('tri', 176, .6), gain(osc('sin', 352, .6), .4)), t => Math.exp(-t / .13) * (.55 + .45 * Math.cos(TAU * 23 * t)))); put(d, x, .008, .4); put(w, x, .008, .3); }, { t60: .5, damp: 3500, mix: .3 });
JOBS.tembok = () => fx(.9, -15, (d, w) => { put(d, norm(modal([[1240, 1, .014], [2310, .7, .01], [3700, .4, .006]], .12)), 0, .9); put(d, thud(210, .025, 41), 0, .5); debris(d, w, 43, 26, .5, 500, 3200, .22, .008); }, { t60: .6, damp: 4500, mix: .35 });
JOBS.kena = () => fx(.6, -10, (d, w) => { const x = norm(env(bp(noise(.2, 51), 1300, .6), t => Math.min(1, t / .0008) * Math.exp(-t / .017))); put(d, x, 0, .8); put(d, thud(118, .055, 52), 0, 1); put(w, x, 0, .5); put(d, env(osc('sin', t => 520 - 300 * smooth(t, 0, .12), .16), t => .5 * Math.exp(-t / .05)), .01, .4); }, { t60: .5, damp: 4500, mix: .3 });
// Kena kepala: bunyi batok kelapa, lalu denting
JOBS.kepala = () => fx(1.3, -10, (d, w) => { put(d, norm(modal([[620, 1, .035], [985, .8, .026], [1510, .5, .018], [310, .5, .05]], .4, .0004)), 0, 1); put(d, thud(130, .05, 61), 0, .8); put(d, norm(modal([[2790, 1, .32], [4180, .5, .2], [5610, .25, .12]], 1)), .05, .34); put(w, norm(modal([[2790, 1, .3], [4180, .5, .2]], 1)), .05, .3); }, { t60: 1, damp: 6000, mix: .35 });
JOBS.api = () => fx(1.1, -16, (d, w) => { const x = norm(env(bp(noise(1, 71), t => 260 + 1500 * smooth(t, 0, .22) * Math.exp(-t / .5), .7), t => smooth(t, 0, .13) * Math.exp(-Math.max(0, t - .13) / .26) * (1 + .35 * Math.sin(t * 87) * Math.sin(t * 41)))); put(d, x, 0, 1); put(w, x, 0, .4); }, { t60: .6, damp: 3000, mix: .3 });
JOBS.zap = () => fx(2, -11.5, (d, w) => { const c = env(hp(noise(.5, 81), 900), t => Math.min(1, t / .0006) * Math.exp(-t / .05) * (.4 + .6 * Math.abs(Math.sin(t * 310)))), b = drive(env(lp(noise(1.7, 82), t => 140 + 900 * Math.exp(-t / .15), .8), t => smooth(t, 0, .03) * Math.exp(-t / .42) * (1 + .5 * Math.sin(t * 29))), 2.6); put(d, norm(c), 0, .9); put(d, norm(b), .02, .9); put(w, norm(b), .02, .5); }, { t60: 1.8, damp: 2200, mix: .5 }, { r: .5 });
JOBS.ting = () => fx(1.5, -20, (d, w) => { [['E7', 0, .8], ['B7', .06, .6]].forEach(([n, t, g], i) => { const x = S.glock(n); put(d, x, t, g, i - .5); put(w, x, t, g * .6); }); }, { t60: 1.6, damp: 8000, mix: .5 }, { r: .4 });
JOBS.injak = () => fx(.35, -19, d => { put(d, thud(88, .04, 91), 0, 1); put(d, norm(env(bp(noise(.12, 92), 620, .8), dec(.018))), 0, .5); });
// Ganti ronde: gong kampung
JOBS.gong = () => fx(2.8, -14, (d, w) => { const x = norm(env(modal([[98, 1, .9], [147, .5, .7], [196.700, .8, .75], [263, .4, .45], [331, .35, .35], [452, .25, .22], [617, .18, .14]], 2.6, .004), t => 1 + .16 * Math.sin(TAU * 2.6 * t))); put(d, x, 0, 1); put(w, x, 0, .5); put(d, thud(76, .08, 95), 0, .5); }, { t60: 1.8, damp: 2600, mix: .4 }, { r: .8 });

// ---------- tulis file ----------
if (require.main === module) {
  const want = process.argv.slice(2), names = Object.keys(JOBS).filter(n => !want.length || want.some(w => n.startsWith(w))); fs.mkdirSync(OUT, { recursive: true });
  for (const n of names) {
    const t = Date.now(), { b, loop, kbps } = JOBS[n](); let w = b;
    // Lagu berputar diberi 0,25 detik tambahan di kedua ujung supaya sambungannya tidak terdengar (lihat js/sfx.js)
    if (loop) { const e = S.secs(.25), n0 = b.L.length; w = S.both(b, x => { const o = new Float32Array(n0 + 2 * e); o.set(x.subarray(n0 - e)); o.set(x, e); o.set(x.subarray(0, e), e + n0); return o; }); }
    const f = path.join(OUT, n + '.mp3'), r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', (kbps || (loop ? 128 : 112)) + 'k', '-map_metadata', '-1', f], { input: S.wav(w), maxBuffer: 1 << 28 });
    if (r.status !== 0) { console.error(n, String(r.stderr)); process.exitCode = 1; continue; }
    const l = S.lufs(b); console.log(`${n.padEnd(13)} ${(b.L.length / SR).toFixed(3)} dtk  LUFS ${l.all.toFixed(1)} maks ${l.max.toFixed(1)}  puncak ${Math.max(S.peak(b.L), S.peak(b.R)).toFixed(2)}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB  ${((Date.now() - t) / 1000).toFixed(1)} dtk proses`); for (const k in memo) delete memo[k];
  }
}
module.exports = { JOBS };
