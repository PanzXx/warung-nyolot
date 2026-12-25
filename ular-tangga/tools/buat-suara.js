// Membuat musik dan suara khusus Ular Tangga Nyolot. Butuh Node.js dan ffmpeg.
// Suara lain di folder audio/ disalin dari game lain di situs ini; frog.mp3 dari pemilik game.
//   node tools/buat-suara.js            semua
//   node tools/buat-suara.js mus        hanya yang namanya diawali mus (boleh beberapa)
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const S = require('../../archery-duel/tools/synth.js');
const { SR, TAU, rng, midi, mhz, hz, mix, smooth, noise, env, gain, drive, norm, sum, dec, lp, hp, bp, osc, modal, stereo, put, reverb, blend, master, fadeEnds, looped, line } = S;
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

// Malam di teras warung: marimba, ukulele, dan kendang yang jalannya kayak mengendap-endap
JOBS.mus_teras = () => ({ loop: true, b: song(124, 16, 16, -19, { t60: 1.1, damp: 4200, pre: .015, mix: .7 }, a => {
  const ch = 'Am Am Dm E7 Am F Dm E7 C G Am E7 F C Dm E7'.split(' '), M = mel('A4:2 C5:2 E5:2 -:2 E5:1 F5:1 E5:2 D5:2 C5:2 A4:2 C5:2 E5:4 -:2 A5:2 G5:2 E5:2 F5:3 E5:1 D5:4 F5:2 A5:2 G5:2 F5:2 E5:6 G#4:2 B4:4 -:4 A4:2 C5:2 E5:2 -:2 E5:1 F5:1 E5:2 D5:2 C5:2 F5:2 A5:2 C6:4 A5:2 F5:2 C5:4 D5:2 F5:2 A5:2 F5:2 E5:4 D5:4 E5:2 G#5:2 B5:4 -:8 G5:3 E5:1 G5:4 C6:4 B5:2 C6:2 D6:3 B5:1 G5:8 -:4 C6:3 B5:1 A5:4 E5:4 A5:4 G#5:4 B5:4 E5:4 -:4 A5:2 F5:2 C5:4 F5:2 A5:2 C6:4 G5:2 E5:2 C5:4 E5:2 G5:2 C6:4 F5:2 E5:2 D5:4 A5:2 G5:2 F5:4 E5:2 F5:2 G#5:2 B5:2 E5:8');
  for (const o of M) { const b = Math.floor(o.p / 16), s = o.p % 16; if (b > 15) continue; a.add(once('m' + o.f, () => S.marimba(o.f)), b, s, .34, .1, .22, .004); a.add(once('p' + o.f, () => S.pizz(hz(o.f) * 2, .3)), b, s, .1, -.25, .3, .004); }
  const D = S.dut(), T = S.tak(), H = S.shaker(.7), R = S.rim(), B = S.bongo(200);
  ch.forEach((c, b) => { const r = rootAt(c, 33), v = near(c, 57, 3); [[0, 0], [4, 7], [8, 0], [12, 7]].forEach(([s, n]) => a.add(once('b' + (r + n), () => S.bass(mhz(r + n), .4)), b, s, .36, 0, .04)); [2, 6, 10, 14].forEach(s => v.forEach((m, i) => a.add(once('u' + m, () => S.uke(mhz(m))), b, s + i * .07, .14, -.45, .14, .004)));
    drums(a, D, b, 'X.......X..x....', .28, 0, .08); drums(a, T, b, '....X.......X..o', .19, .3, .15); drums(a, H, b, 'x.xox.xox.xox.xo', .075, .55, .05); drums(a, R, b, '..x..x....x..x..', .07, -.5, .2); if (b % 4 === 3) [10, 12, 13, 14].forEach((s, i) => a.add(B, b, s, .13 + i * .02, .4, .2)); });
}) });

// ---------- ular tangga ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
// Dadu dikocok lalu jatuh di papan kayu
JOBS.dadu = () => fx(.95, -15, (d, w) => { const r = rng(12), tok = (t, g, f) => { const x = norm(sum(modal([[f, 1, .018], [f * 1.83, .7, .011], [f * 2.71, .4, .007]], .12), env(hp(noise(.03, Math.floor(f)), 2500), dec(.003)))), p = r() * 1.2 - .6; put(d, x, t, g, p); put(w, x, t, g * .4); }; for (let i = 0; i < 7; i++) tok(.01 + i * .048 + r() * .015, .3 + r() * .25, 1300 + r() * 900); [[.42, 1], [.55, .7], [.64, .45], [.7, .28], [.74, .15]].forEach(([t, g]) => { tok(t, g, 900 + r() * 500); put(d, thud(170, .03, 13), t, g * .4); }); }, { t60: .35, damp: 5000, mix: .3 });
// Ular menelan: GLEK
JOBS.telan = () => fx(.75, -13, (d, w) => { const a = norm(env(osc('sin', t => 190 + 330 * smooth(t, .02, .13), .2), t => smooth(t, 0, .01) * (1 - smooth(t, .1, .19)))), b = norm(drive(env(osc('sin', t => 310 * Math.exp(-t * 9) + 70, .4), t => smooth(t, 0, .01) * Math.exp(-t / .1)), 2)), c = norm(env(bp(noise(.2, 21), t => 700 + 1500 * t / .2, 3), t => smooth(t, 0, .02) * (1 - smooth(t, .08, .18)))); put(d, a, .02, .8); put(d, c, .02, .3); put(d, b, .2, 1); put(w, b, .2, .5); }, { t60: .6, damp: 2600, mix: .35 });
// Dimuntahkan: sendawa dan plop
JOBS.muntah = () => fx(.95, -13, (d, w) => { const x = norm(drive(bp(env(osc('saw', t => (88 - 26 * t) * (1 + .13 * Math.sin(TAU * 23 * t)), .55), t => smooth(t, 0, .03) * (1 - smooth(t, .4, .54)) * (.65 + .35 * Math.sin(TAU * 31 * t))), t => 420 + 260 * Math.sin(t * 7), 1.1), 3)), p = norm(env(osc('sin', t => 260 + 1100 * smooth(t, 0, .07), .12), t => smooth(t, 0, .004) * Math.exp(-t / .035))); put(d, x, 0, .9); put(w, x, 0, .3); put(d, p, .5, .9); put(w, p, .5, .5); }, { t60: .6, damp: 3000, mix: .3 });
// Kepleset: suling geser turun, lalu gedebuk
JOBS.pleset = () => fx(1, -14, (d, w) => { const x = norm(env(sum(osc('sin', t => 1650 * Math.exp(-t * 2.1) * (1 + .012 * Math.sin(TAU * 8 * t)), .6), gain(osc('tri', t => 1650 * Math.exp(-t * 2.1), .6), .25)), t => smooth(t, 0, .02) * (1 - smooth(t, .5, .6)))); put(d, x, 0, .7, .1); put(w, x, 0, .3); put(d, thud(110, .07, 32), .6, 1); put(w, thud(110, .07, 32), .6, .4); }, { t60: .6, damp: 4000, mix: .3 });
// Satu anak tangga; nadanya dinaikkan lewat kecepatan putar
JOBS.anak = () => fx(.5, -17, (d, w) => { const x = S.marimba('C5'); put(d, x, 0, 1); put(w, x, 0, .3); }, { t60: .5, damp: 6000, mix: .3 }, { r: .2 });
JOBS.kartu = () => fx(.45, -17, (d, w) => { const x = norm(env(bp(noise(.22, 44), t => 1500 + 5200 * smooth(t, 0, .16), 1.1), t => smooth(t, 0, .09) * (1 - smooth(t, .12, .21)))), k = norm(env(hp(noise(.04, 45), 1800), dec(.006))); put(d, x, 0, .7); put(d, k, .19, .9); put(d, thud(210, .02, 46), .19, .5); put(w, k, .19, .3); }, { t60: .3, damp: 6000, mix: .25 });
JOBS.jimat = () => fx(1.2, -17, (d, w) => { ['E6', 'G#6', 'B6', 'E7'].forEach((n, i) => { const x = S.glock(n); put(d, x, i * .045, .7, i * .3 - .45); put(w, x, i * .045, .6); }); }, { t60: 1.4, damp: 8000, mix: .5 }, { r: .4 });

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
