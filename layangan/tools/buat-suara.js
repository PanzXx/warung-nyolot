// Membuat musik dan suara khusus Adu Layangan. Butuh Node.js dan ffmpeg.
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

// Sore di kampung: suling, angklung, dan kendang
JOBS.mus_sore = () => ({ loop: true, b: song(112, 16, 16, -19, { t60: 1.5, damp: 4600, pre: .02, mix: .8 }, a => {
  const ch = 'G G C G Em C D D G G C G Am D G D'.split(' ');
  a.solo('flute', mel('D5:4 E5:2 G5:2 A5:4 B5:4 A5:2 G5:2 E5:4 G5:8 C6:4 B5:2 A5:2 G5:4 E5:4 D5:2 E5:2 G5:4 B5:8 B5:3 A5:1 G5:4 E5:4 G5:4 E5:2 D5:2 C5:4 E5:8 D5:2 E5:2 G5:2 A5:2 B5:4 D6:4 A5:12 -:4 -:4 D6:4 B5:2 A5:2 G5:4 A5:2 B5:2 D6:4 B5:8 E6:4 D6:4 C6:2 B5:2 A5:4 G5:4 A5:4 B5:8 C6:3 B5:1 A5:4 E5:4 A5:4 D6:3 C6:1 A5:4 F#5:8 G5:6 A5:2 B5:4 D6:4 G5:12 -:4'), .23, .08, .4, 0, .16);
  const D = S.dut(), T = S.tak(), H = S.shaker(.8), R = S.rim(), B = S.bongo(190), B2 = S.bongo(260);
  ch.forEach((c, b) => {
    const r = rootAt(c, 31), v = near(c, 60, 3), w = near(c, 67, 4);
    [[0, 0, 1], [6, 7, .7], [8, 0, .9], [14, 7, .7]].forEach(([s, n, g]) => a.add(once('b' + (r + n), () => S.bass(mhz(r + n), .8)), b, s, .34 * g, 0, .04));
    [2, 6, 10, 14].forEach(s => v.forEach((m, i) => a.add(once('u' + m, () => S.uke(mhz(m))), b, s + i * .08, .13, -.4, .15, .004)));
    [0, 3, 6, 8, 11, 14].forEach((s, k) => { const m = w[(k * 2 + b) % 4]; a.add(once('m' + m, () => S.marimba(mhz(m))), b, s, .13, .45, .25, .004); a.add(once('m' + (m + 12), () => S.marimba(mhz(m + 12))), b, s + .5, .05, .5, .3, .004); });
    drums(a, D, b, 'X.....x.X..x....', .32, 0, .08); drums(a, T, b, '....X..o....X.xo', .2, .25, .15); drums(a, H, b, 'x.o.x.o.x.o.x.oo', .09, -.5, .05); drums(a, R, b, '..x...x...x...x.', .08, .5, .2);
    if (b % 4 === 3) [8, 10, 11, 12, 14, 15].forEach((s, i) => a.add(i % 2 ? B : B2, b, s, .15, i % 2 ? .4 : -.4, .2));
  });
}) });

// ---------- layangan ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
// Benang bergesekan: gergaji cepat bernada tinggi
JOBS.gesek = () => fx(1.15, -17, (d, w) => { const x = norm(env(sum(bp(noise(1.1, 41), t => 2300 + 900 * Math.sin(TAU * 9 * t), 2.2), gain(bp(noise(1.1, 42), 5200, 1.4), .6)), t => smooth(t, 0, .04) * (.35 + .65 * Math.abs(Math.sin(TAU * 4.6 * t))) * (1 - smooth(t, .9, 1.1)))), y = norm(env(osc('saw', t => 620 + 240 * Math.sin(TAU * 4.6 * t), 1.1), t => smooth(t, 0, .05) * Math.abs(Math.sin(TAU * 4.6 * t)) * (1 - smooth(t, .85, 1.1)))); put(d, x, 0, 1); put(d, lp(y, 2600), 0, .16); put(w, x, 0, .3); }, { t60: .5, damp: 5000, mix: .3 });
// Benang putus: TAS! lalu senar mental dan melengking turun
JOBS.tas = () => fx(1.3, -12, (d, w) => { const c = env(hp(noise(.12, 51), 1500), t => Math.min(1, t / .0004) * Math.exp(-t / .012)), p = norm(env(osc('tri', t => 1500 * Math.exp(-t * 3.2) + 130, .9), t => Math.exp(-t / .2) * (1 + .5 * Math.sin(TAU * 34 * t)))), k = thud(120, .06, 52); put(d, norm(c), 0, 1); put(d, k, 0, .8); put(d, p, .015, .5, .2); put(w, norm(c), 0, .7); put(w, p, .015, .4); }, { t60: 1.2, damp: 5200, mix: .45 }, { r: .3 });
// Embusan angin
JOBS.angin = () => fx(1.5, -19, (d, w) => { [-.6, .6].forEach((p, i) => { const x = norm(env(bp(noise(1.5, 61 + i), t => 380 + 900 * smooth(t, 0, .5) * (1 - smooth(t, .6, 1.5)) + 120 * Math.sin(t * 9 + i), 1.3), t => smooth(t, 0, .3) * (1 - smooth(t, .6, 1.45)))); put(d, x, i * .06, .8, p); put(w, x, 0, .3); }); }, { t60: .9, damp: 3000, mix: .3 }, { r: .2 });
// Burung: kepakan lalu KAOK
JOBS.burung = () => fx(1.25, -14, (d, w) => { for (let i = 0; i < 6; i++) put(d, norm(env(lp(noise(.12, 70 + i), 900), t => smooth(t, 0, .02) * Math.exp(-t / .03))), i * .085, .5, i % 2 ? .3 : -.3); [[.5, .24, 780], [.8, .34, 700]].forEach(([t0, n, f]) => { const x = norm(drive(bp(env(osc('saw', t => f * (1.15 - .5 * t / n) * (1 + .05 * Math.sin(TAU * 60 * t)), n), t => smooth(t, 0, .02) * (1 - smooth(t, n * .6, n))), 1500, .9), 4)); put(d, x, t0, .9); put(w, x, t0, .4); }); }, { t60: .7, damp: 4200, mix: .3 }, { r: .1 });
// Nyangkut di daun
JOBS.daun = () => fx(.8, -17, (d, w) => { const r = rng(81); for (let i = 0; i < 30; i++) { const t = .55 * r() ** 1.6; put(d, norm(env(bp(noise(.05, 90 + i), 2600 + r() * 3800, 1.5), dec(.006 + r() * .012))), t, .25 + r() * .5, r() * 1.4 - .7); } put(d, thud(150, .035, 85), 0, .5); put(w, norm(env(bp(noise(.4, 88), 3600, .8), dec(.08))), 0, .5); }, { t60: .5, damp: 5000, mix: .3 });
// Bedug magrib
JOBS.bedug = () => fx(2.6, -13, (d, w) => { [0, .55, .95, 1.25].forEach((t, i) => { const x = S.taiko(58 + i); put(d, x, t, .75 + i * .08); put(w, x, t, .5); }); }, { t60: 1.8, damp: 2200, mix: .4 }, { r: .5 });
JOBS.koin = () => fx(1, -19, (d, w) => { [['B5', 0], ['E6', .07], ['G6', .14], ['B6', .21]].forEach(([n, t], i) => { const x = S.glock(n); put(d, x, t, .8, i * .3 - .45); put(w, x, t, .4); }); }, { t60: 1, damp: 8000, mix: .4 }, { r: .3 });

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
