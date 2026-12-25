// Membuat suara khusus Penalti Nyolot. Butuh Node.js dan ffmpeg.
// Suara lain di folder audio/ (say, cele, win, lose, dan sejenisnya) disalin dari Tembus Tembok; frog.mp3 dari pemilik game.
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

// Lagu lapangan: koplo ceria, suling dan terompet kampung bersahutan
JOBS.mus_lapangan = () => ({ loop: true, b: song(136, 16, 16, -19, { t60: 1.4, damp: 4800, pre: .015, mix: .9 }, a => {
  const ch = 'Am Am Dm G C F E7 Am Dm G C F Dm E7 Am E7'.split(' ');
  a.solo('flute', mel('E5:2 A5:2 A5:2 B5:2 C6:4 B5:2 A5:2 E5:6 C5:2 E5:4 -:4 F5:2 A5:2 D6:4 C6:2 A5:2 F5:4 B5:6 A5:2 G5:4 -:4 E5:2 G5:2 C6:4 B5:2 G5:2 E5:4 A5:4 C6:2 A5:2 F5:6 -:2 G#5:4 B5:4 D6:2 C6:2 B5:4 A5:10 -:6 -:128'), .25, .15, .3, 0, .25);
  a.solo('lead', mel('-:128 D5:2 F5:2 A5:4 A5:2 G5:2 F5:4 G5:6 F5:2 D5:4 B4:4 E5:2 G5:2 C6:4 B5:2 A5:2 G5:4 F5:6 G5:2 A5:4 C6:4 D6:4 C6:2 A5:2 F5:4 D5:4 E5:4 G#5:4 B5:4 D6:4 C6:4 B5:2 C6:2 A5:4 E5:4 G#5:2 B5:2 E6:4 -:8'), .17, -.15, .3);
  const D = S.dut(), T = S.tak(), H = S.hat(.028), R = S.tamb(), K = S.kick({ tau: .1 }), C = S.clap();
  ch.forEach((c, b) => {
    const r = rootAt(c, 33), v = near(c, 58, 4), hot = b >= 8;
    [0, 3, 6, 8, 11, 14].forEach((s, i) => a.add(once('b' + r + (i % 2), () => S.synBass(mhz(r + (i % 2 ? 7 : 0)), a.st * 2.2)), b, s, .27, 0, .04));
    [2, 6, 10, 14].forEach(s => v.forEach((m, i) => a.add(once('u' + m, () => S.uke(mhz(m))), b, s + i * .06, .17, -.45, .15, .004)));
    if (b % 2) [0, 1.5, 3].forEach(s => near(c, 55, 3).forEach((m, i) => a.add(once('br' + m, () => S.brass(mhz(m), a.st * 1.2, { a: .015 })), b, 12 + s, hot ? .13 : .1, (i - 1) * .5, .3)));
    drums(a, D, b, 'X..x..xx..X.....', .38, 0, .08); drums(a, T, b, '...o x..o...X.oo'.replace(' ', ''), .26, .25, .15); drums(a, H, b, 'x.o.x.o.x.o.x.o.', .09, -.4, .05); drums(a, R, b, '..x...x...x...x.', .08, .4, .1); drums(a, K, b, 'X.......X.......', .26, 0, .03);
    if (hot) drums(a, C, b, '....X.......X...', .15, 0, .3); if (b % 8 === 7) for (let i = 0; i < 6; i++) a.add(T, b, 10 + i, .12 + i * .03, i % 2 ? .4 : -.4, .2);
  });
}) });

// ---------- bola dan lapangan ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
const debris = (d, w, seed, n, dur, lo, hi, g, ring) => { const r = rng(seed); for (let i = 0; i < n; i++) { const t = .008 + dur * r() ** 2.3, f = lo * (hi / lo) ** r(), x = ring ? modal([[f, 1, .012 + r() * ring], [f * 1.51, .5, .01 + r() * ring * .6], [f * 2.27, .3, .008]], .16, .0002) : env(bp(noise(.05, seed * 31 + i), f, 1.6), dec(.003 + r() * .009)), v = g * (.2 + .8 * r() ** 2) * (1 - .65 * t / dur); const p = r() * 1.5 - .75; put(d, norm(x), t, v, p); put(w, norm(x), t, v * .3, p); } };
JOBS.kick = () => fx(.5, -11, (d, w) => { put(d, thud(92, .06, 3), 0, 1); put(d, norm(env(bp(noise(.12, 4), 950, .8), dec(.012))), 0, .7); put(d, norm(env(hp(noise(.05, 5), 2500), dec(.004))), 0, .35); put(w, thud(92, .05, 6), 0, .5); }, { t60: .7, damp: 3000, mix: .4 });
JOBS.net = () => fx(.8, -16, (d) => { for (const [p, s, t] of [[-.4, 1, 0], [.4, 2, .02], [0, 3, .09]]) put(d, norm(env(bp(noise(.6, s), u => 5200 * Math.exp(-u / .2) + 1500, 1.2), u => smooth(u, 0, .012) * Math.exp(-u / .11) * (1 + .5 * Math.sin(u * 190)))), t, .6, p); put(d, thud(60, .05, 8), 0, .4); });
JOBS.post = () => fx(1.2, -11, (d, w) => { const m = norm(modal([[412, 1, .16], [688, .8, .13], [1130, .6, .1], [1820, .5, .07], [2960, .3, .05]], 1, .0003)); put(d, m, 0, .9); put(w, m, 0, .5); put(d, thud(140, .05, 15), 0, .8); put(d, m, .13, .18, .3); }, { t60: 1, damp: 4000, mix: .5 });
// Kerumunan: banyak suara orang serentak, dibuat dari derau berbentuk vokal supaya terdengar ramai, bukan seram
const roar = (L, seed, up, vow) => { const o = stereo(L), r = rng(seed); for (let i = 0; i < 26; i++) { const f = (i % 3 ? 210 : 330) * (.8 + r() * .5), st = r() * .22, d = L - .35 - r() * .7, F = S.VOW[vow]; const x = sum(...F.slice(0, 3).map((v, k) => gain(bp(sum(osc('saw', t => f * (1 + up * smooth(t, 0, .5) + .03 * Math.sin(TAU * (5 + r() * .001) * t + i)), d, r()), gain(noise(d, seed * 40 + i), .7)), v * 1.08, 4), [1, .7, .3][k]))); put(o, norm(env(x, t => smooth(t, 0, .12) * (1 - smooth(t, d * .45, d)))), st, .11, r() * 1.8 - .9); } return o; };
const claps = (d, seed, n, L, g) => { const r = rng(seed), c = [0, 1, 2].map(k => norm(env(bp(noise(.12, 80 + k + seed), 1100 + k * 420, 1.1), dec(.012)))); for (let i = 0; i < n; i++) { const t = .1 + r() * (L - .3); put(d, c[i % 3], t, g * (.4 + r() * .6) * (1 - .7 * t / L), r() * 1.9 - .95); } };
JOBS.cheer = () => fx(3.8, -15, (d, w) => { const x = roar(3.4, 7, .28, 'e'); put(d, x, 0, 1); put(w, x, 0, .7); put(d, roar(3.2, 9, .2, 'a'), .05, .7); claps(d, 3, 170, 3.6, .2); }, { t60: 1.5, damp: 3500, mix: .5 }, { r: .5 });
JOBS.ooh = () => fx(2, -18, (d, w) => { const x = roar(1.8, 17, -.3, 'u'); put(d, x, 0, 1); put(w, x, 0, .6); put(d, roar(1.6, 19, -.25, 'o'), .04, .7); }, { t60: 1.3, damp: 3000, mix: .5 }, { r: .4 });
JOBS.clap = () => fx(1.6, -17, (d) => { claps(d, 5, 70, 1.5, .5); put(d, norm(env(bp(noise(.1, 33), 1000, .8), dec(.012))), 0, 1); }, null, { r: .3 });
// Peluit wasit: dua nada berdekatan yang bergetar karena bola di dalamnya
JOBS.peluit = () => fx(1.1, -17, (d, w) => { const one = L => env(sum(osc('sin', t => 2850 * (1 + .018 * Math.sin(TAU * 38 * t)), L), gain(osc('sin', t => 3010 * (1 + .018 * Math.sin(TAU * 38 * t + 1)), L), .8), gain(hp(noise(L, 3), 2200), .12)), t => smooth(t, 0, .015) * (1 - smooth(t, L - .05, L)) * (.7 + .3 * Math.sin(TAU * 38 * t))); for (const [t, L] of [[0, .14], [.2, .62]]) { put(d, norm(one(L)), t, .7); put(w, norm(one(L)), t, .5); } }, { t60: 1.2, damp: 5000, mix: .4 });
JOBS.kaca = () => fx(1.7, -12, (d, w) => { put(d, norm(env(hp(noise(.2, 12), 2600), dec(.014))), 0, .9); put(d, thud(180, .03, 13), 0, .5); debris(d, w, 14, 130, 1.2, 2200, 9500, .3, .05); debris(d, w, 15, 40, .5, 1300, 4200, .25, .03); [[.55, 3900], [.74, 5100], [.96, 4400]].forEach(([t, f], i) => put(d, norm(modal([[f, 1, .08], [f * 1.6, .6, .05]], .4)), t, .16, i - 1)); }, { t60: 1, damp: 7000, mix: .4 });
JOBS.kambing = () => fx(1.2, -14, (d, w) => { const L = .92, x = voice(L, { f0: t => (340 + 60 * smooth(t, 0, .1) - 90 * smooth(t, .4, L)) * (1 + .075 * Math.sin(TAU * 11 * t)), vow: t => vowel('n', 'e', smooth(t, .04, .16)), amp: t => smooth(t, 0, .05) * (1 - smooth(t, L - .2, L)) * (.55 + .45 * Math.sin(TAU * 11 * t)), rough: .35, tilt: .75, size: 1.2, seed: 21 }); put(d, x, 0, 1); put(w, x, 0, .5); }, { t60: .7, damp: 4000, mix: .3 });
JOBS.ayam = () => fx(1, -15, (d, w) => { const cluck = (t0, L, f, up) => { const x = voice(L, { f0: t => f * (1 + up * smooth(t, 0, L * .4) - .3 * smooth(t, L * .5, L)), vow: t => vowel('o', 'a', smooth(t, 0, L * .5)), amp: t => smooth(t, 0, .01) * (1 - smooth(t, L * .45, L)), rough: .4, tilt: .7, size: 1.5, seed: 31 + t0 * 10 }); put(d, x, t0, 1); put(w, x, t0, .4); }; cluck(0, .1, 520, .1); cluck(.14, .1, 540, .1); cluck(.28, .1, 530, .1); cluck(.42, .36, 640, .75); }, { t60: .5, damp: 5000, mix: .3 });
JOBS.ledak = () => fx(2.4, -9, (d, w) => { const b = drive(env(lp(noise(1.6, 41), t => 260 + 5200 * Math.exp(-t / .06), .8), t => Math.min(1, t / .001) * Math.exp(-t / .22)), 3), s = drive(env(osc('sin', t => 36 + 110 * Math.exp(-t / .05), 1.4), dec(.3)), 2.2); put(d, norm(b), 0, .9); put(d, norm(s), 0, .8); put(w, norm(b), 0, .5); debris(d, w, 42, 60, 1.3, 300, 2400, .3); }, { t60: 1.7, damp: 2400, mix: .5 }, { r: .5 });
JOBS.pecah = () => fx(.8, -13, (d, w) => { put(d, norm(env(bp(noise(.3, 51), t => 700 + 1800 * Math.exp(-t / .04), 1), t => smooth(t, 0, .004) * Math.exp(-t / .06))), 0, 1); put(d, thud(110, .05, 52), 0, .7); const r = rng(6); for (let i = 0; i < 26; i++) { const t = .03 + r() ** 1.6 * .5, f = 300 + r() * 700; put(d, env(osc('sin', u => f * (1 + 1.5 * smooth(u, 0, .03)), .07), u => smooth(u, 0, .004) * Math.exp(-u / .014)), t, .2 * r(), r() * 1.6 - .8); } });
JOBS.tampar = () => fx(.5, -11, (d, w) => { const x = norm(env(bp(noise(.2, 71), 1500, .6), t => Math.min(1, t / .0008) * Math.exp(-t / .016))); put(d, x, 0, 1); put(w, x, 0, .6); put(d, thud(150, .035, 72), 0, .6); }, { t60: .6, damp: 5000, mix: .4 });
// Emak ngomel: suku kata cepat tanpa arti, nadanya makin naik
const vox = (dur, target, x, m = .3, t60 = .9) => fx(dur, target, (d, w) => { put(d, x(), 0, 1); put(w, x(), 0, 1); }, { t60, damp: 4500, mix: m });
JOBS.omel = () => { const r = rng(77), list = []; let t = .02; for (let i = 0; i < 17; i++) { const d = .075 + r() * .04 + (i === 16 ? .22 : 0), f = 400 + i * 11 + r() * 120; list.push([t, d, f, f * (i === 16 ? 1.35 : .9 + r() * .2), 'nwyh'[Math.floor(r() * 4)], 'aeiou'[Math.floor(r() * 5)], .8 + r() * .2]); t += d + (i % 6 === 5 ? .07 : .008); } return vox(t + .3, -14, () => syllables(t + .06, list, { rough: .22, seed: 5, size: 1.22, tilt: .95 }), .3, .7); };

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
