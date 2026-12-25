// Membuat semua file di folder audio/. Butuh Node.js dan ffmpeg.
//   node tools/buat-suara.js            semua
//   node tools/buat-suara.js mus_es     hanya yang namanya diawali mus_es (boleh beberapa)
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

// Menu: duel koboi. Siulan, gitar bergetar, tepuk tangan
JOBS.mus_menu = () => ({ loop: true, b: song(104, 16, 16, -19, { t60: 2.4, damp: 3800, pre: .03, mix: 1.1 }, a => {
  const ch = 'Dm Dm C Bb Dm F Gm A Bb C Dm Dm Gm Dm A A'.split(' ');
  a.solo('whistle', mel('D5:6 E5:2 F5:4 E5:2 D5:2 A4:12 -:4 C5:6 D5:2 E5:4 D5:2 C5:2 D5:12 -:4 D5:6 E5:2 F5:4 G5:4 A5:8 F5:4 C5:4 Bb5:4 A5:4 G5:4 D5:4 E5:8 C#5:6 -:2 F5:6 D5:2 Bb4:4 D5:4 G5:6 E5:2 C5:4 E5:4 A5:12 G5:2 F5:2 D5:12 -:4 Bb5:6 A5:2 G5:4 D5:4 A5:6 G5:2 F5:4 D5:4 E5:4 F5:4 E5:4 C#5:4 A4:10 -:6'), .34, .05, .55);
  const K = S.kick({ f0: 130, f1: 46, tau: .1 }), C = S.clap(), Sh = S.shaker(1), T = S.tamb(), R = S.rim();
  ch.forEach((c, b) => {
    const v = near(c, 50, 4); [0, 3, 4, 6, 8, 11, 12, 14].forEach((s, i) => { const m = v[[0, 2, 1, 3, 0, 2, 3, 1][i]]; a.add(once('gt' + m, () => S.guitar(mhz(m), 1.6)), b, s, .46 * (s % 4 ? .8 : 1), -.35, .3, .006); });
    const r = rootAt(c, 33); [[0, r, 1], [6, r, .7], [8, r + 7, .9], [14, r, .6]].forEach(([s, m, g]) => a.add(once('ba' + m, () => S.bass(mhz(m), .6)), b, s, .42 * g, 0, .04));
    drums(a, K, b, 'X..x..x.X..x....', .48); drums(a, C, b, '....X.......X...', .2, .1, .35); drums(a, Sh, b, 'x.oox.oox.oox.oo', .13, .45, .1); if (b >= 8) drums(a, T, b, '..x...x...x...x.', .1, -.5, .15); if (b % 4 === 3) drums(a, R, b, '..........x.x.xx', .16, .3, .3);
    if (b >= 8) near(c, 57, 3).forEach((m, i) => a.add(once('mp' + m, () => S.pad(mhz(m), a.st * 15, { fc: 900, a: .3 })), b, 0, .085, (i - 1) * .5, .5));
  });
  a.add(S.crash(1.1), 8, 0, .1, .3, .3);
}) });

// Pantai: ukulele, marimba, steel drum
JOBS.mus_pantai = () => ({ loop: true, b: song(112, 16, 16, -19, { t60: 1.3, damp: 5200, mix: .9 }, a => {
  const ch = 'C G Am F C G F G F G Em Am F G C G'.split(' ');
  mel('G4:2 C5:2 E5:4 D5:2 C5:2 E5:4 D5:4 B4:4 G4:6 -:2 A4:2 C5:2 E5:4 D5:2 C5:2 A4:4 A4:4 C5:4 F5:6 -:2 G5:4 E5:2 C5:2 E5:4 G5:4 F5:2 D5:2 B4:4 D5:6 -:2 A5:4 F5:2 C5:2 F5:4 A5:4 G5:6 F5:2 D5:4 B4:4').forEach(o => a.add(once('mr' + o.f, () => S.marimba(o.f)), 0, o.p, .48, .15, .25, .004));
  mel('A5:6 G5:2 F5:4 C5:4 B5:6 A5:2 G5:4 D5:4 G5:4 E5:4 B4:4 E5:4 C5:4 E5:4 A5:6 -:2 A5:4 C6:4 A5:4 F5:4 G5:4 B5:4 A5:2 G5:2 D5:4 E5:4 G5:4 C6:6 -:2 B5:2 A5:2 G5:2 F5:2 D5:4 B4:4').forEach(o => { for (let k = 0; k < Math.max(1, o.n / 2); k++) a.add(once('sd' + o.f, () => S.steel(o.f)), 8, o.p + k * 2 * (o.n > 2 ? 1 : 0) || o.p, k ? .17 : .38, -.1, .3, .004); });
  const K = S.kick({ f0: 120, f1: 50, tau: .08, k: 1.2 }), R = S.rim(), Sh = S.shaker(.9), B1 = S.bongo(310), B2 = S.bongo(215);
  ch.forEach((c, b) => {
    const v = near(c, 60, 4); [[0, 1, 1], [4, 1, .8], [6, -1, .6], [10, -1, .65], [12, 1, .85], [14, -1, .55]].forEach(([s, d, g]) => v.forEach((m, i) => a.add(once('uk' + m, () => S.uke(mhz(m))), b, s + (d > 0 ? i : 3 - i) * .085, .3 * g, -.4 + i * .05, .15, .003)));
    const r = rootAt(c, 36), f = r + 7 > 47 ? r - 5 : r + 7; [[0, r, 1], [6, f, .75], [8, r, .9], [12, f, .8], [14, r, .5]].forEach(([s, m, g]) => a.add(once('bp' + m, () => S.bass(mhz(m), .5)), b, s, .36 * g, 0, .03));
    drums(a, K, b, 'X.......X.....x.', .4); drums(a, R, b, '....X.......X...', .2, .2, .2); drums(a, Sh, b, 'x.X.x.X.x.X.x.X.', .13, .5, .1); drums(a, B1, b, '..x..x....x..xx.', .14, -.55, .15); drums(a, B2, b, '......X.x......X', .17, -.35, .15);
  });
}) });

// Kutub Es: celesta, dawai lembut, lonceng
JOBS.mus_es = () => ({ loop: true, b: song(92, 16, 16, -20, { t60: 3.2, damp: 6500, pre: .03, size: 1.15, mix: 1.2 }, a => {
  const ch = 'Am F C G Am F Dm E F G Am C F G E E'.split(' ');
  mel('E5:4 A5:4 C6:6 B5:2 A5:8 C6:4 F5:4 G5:4 C6:4 E6:6 D6:2 B5:10 G5:4 -:2 A5:4 C6:4 E6:4 C6:4 F6:6 E6:2 C6:4 A5:4 D6:4 F6:4 E6:4 D6:4 B5:6 G#5:6 -:4 C6:4 A5:4 F5:4 A5:4 D6:4 B5:4 G5:4 B5:4 E6:12 C6:4 G6:6 E6:2 C6:8 A5:4 C6:4 F6:4 E6:4 D6:8 B5:8 E6:4 D6:4 B5:4 G#5:4 E5:12 -:4').forEach(o => { a.add(once('gl' + o.f, () => S.glock(o.f)), 0, o.p, .25, .12, .5); a.add(once('gs' + o.f, () => S.glock(hz(o.f) / 2, 1)), 0, o.p, .16, -.1, .4); });
  const J = [S.sleigh(1), S.sleigh(2)], K = S.kick({ f0: 95, f1: 45, tau: .16, k: 1.1 }), Sn = S.shaker(1.6);
  ch.forEach((c, b) => {
    const v = near(c, 64, 4); [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, i) => a.add(once('ce' + v[k], () => S.glock(mhz(v[k]), 1)), b, i * 2, i % 4 ? .075 : .11, i % 2 ? .5 : -.5, .45, .005));
    near(c, 52, 4).forEach((m, i) => a.add(once('st' + m, () => S.strings(mhz(m), a.st * 15, { a: .5, r: .8, fc: 1900 })), b, 0, b < 8 ? .07 : .1, (i - 1.5) * .45, .5));
    const r = rootAt(c, 38); [[0, r, 1], [6, r + 7, .6], [8, r + 12, .7], [12, r + 7, .6]].forEach(([s, m, g]) => a.add(once('pz' + m, () => S.pizz(mhz(m))), b, s, .46 * g, -.15, .3, .005));
    J.forEach((x, i) => drums(a, x, b, i ? '..o...o...o...o.' : 'x...x...x...x...', .1, .4, .3)); drums(a, K, b, 'X.........x.....', .3, 0, .15); if (b >= 8) drums(a, Sn, b, '....x.......x...', .13, -.3, .4);
  });
}) });

// Gunung Api: taiko, dawai rendah berderap, tiup logam
JOBS.mus_api = () => ({ loop: true, b: song(126, 16, 16, -18.5, { t60: 2, damp: 3600, pre: .02, size: 1.1, mix: 1 }, a => {
  const ch = 'Dm Dm Eb Dm Bb C Dm A Gm Eb Dm Bb Gm A Dm A'.split(' ');
  mel('D4:8 F4:4 A4:4 A4:12 -:4 G4:6 Bb4:2 Eb5:8 D5:12 -:4 F4:4 Bb4:4 D5:8 E4:4 G4:4 C5:8 D5:6 C5:2 A4:4 F4:4 E4:8 C#4:6 -:2 Bb4:6 D5:2 G5:8 G5:6 F5:2 Eb5:8 F5:4 E5:4 D5:4 A4:4 D5:12 -:4 G4:4 Bb4:4 D5:4 G5:4 E5:8 C#5:8 D5:4 F5:4 A5:8 G5:4 E5:4 C#5:4 A4:4').forEach(o => { const d = o.n * a.st * .92; a.add(once('br' + o.f + o.n, () => S.brass(o.f, d)), 0, o.p, .24, -.2, .35); if (o.p >= 128) a.add(once('bl' + o.f + o.n, () => S.brass(hz(o.f) / 2, d, { fc: 1800 })), 0, o.p, .2, .25, .3); });
  const T = [S.taiko(58), S.taiko(74), S.taiko(98)], M = norm(modal([[523, 1, .05], [1240, .8, .06], [2310, .7, .09], [3920, .4, .05]], .4)), Cr = S.crash(1.4);
  ch.forEach((c, b) => {
    const r = rootAt(c, 38), third = chord(c).q[1]; for (let s = 0; s < 16; s++) { const m = [r, r, r + 12, r, r + third, r, r + 12, r, r, r, r + 7, r, r + third, r, r + 7, r + 12][s]; a.add(once('sp' + m, () => S.spicc(mhz(m))), b, s, s % 4 ? .3 : .44, .1, .15, .004); }
    a.add(once('lb' + r, () => S.synBass(mhz(r - 12), a.st * 7.5)), b, 0, .2, 0, .05); a.add(once('lb' + r, () => 0), b, 8, .18, 0, .05);
    near(c, 60, 3).forEach((m, i) => { if (b >= 8) a.add(once('as' + m, () => S.strings(mhz(m), a.st * 15, { a: .2, r: .3 })), b, 0, .12, (i - 1) * .6, .45); });
    drums(a, T[0], b, 'X.....X...X.....', .38, 0, .3); drums(a, T[1], b, b % 2 ? '...x..x.....x.xx' : '...x..x.....x...', .26, -.4, .3); drums(a, T[2], b, b % 4 === 3 ? '........xxxxXXXX' : '..o.....o.o.....', .24, .45, .3); drums(a, M, b, '....X.......X...', .09, .3, .4);
    if (b % 8 === 0) a.add(Cr, b, 0, .16, .2, .3);
  });
}) });

// Kuburan: waltz seram. Harpsichord, theremin, orgel
JOBS.mus_kuburan = () => ({ loop: true, b: song(138, 32, 12, -19.5, { t60: 2.8, damp: 3200, pre: .035, size: 1.2, mix: 1.1 }, a => {
  const one = 'Am Am E7 E7 Am Dm E7 Am F C Dm Am Dm Am E7 E7'.split(' '), ch = [...one, ...one];
  const tune = mel('E5:4 A5:2 C6:2 B5:4 A5:8 E5:4 D5:4 G#4:2 B4:2 D5:4 E5:12 A5:4 C6:2 E6:2 C6:4 F6:4 D6:4 A5:4 G#5:4 B5:4 D6:4 C6:4 A5:8 A5:4 C6:4 F6:4 E6:4 C6:4 G5:4 F5:4 A5:4 D6:4 C6:4 B5:4 A5:4 D6:4 F6:4 D6:4 E6:4 C6:4 A5:4 B5:4 G#5:4 E5:4 D5:2 E5:2 G#5:4 B5:4');
  tune.forEach(o => { a.add(once('hc' + o.f, () => S.harpsi(o.f)), 0, o.p, .52, -.15, .3, .004); a.add(once('hl' + o.f, () => S.harpsi(hz(o.f) / 2)), 16, o.p, .3, -.4, .3, .004); });
  { const x = line(tune.map(o => ({ t: o.p * a.st, d: o.n * a.st, f: o.f })), 'theremin', 16 * 12 * a.st); a.add(x, 16, 0, .13, .2, .6); }
  const T = S.taiko(70), Tk = S.rim(), Tr = norm(modal([[4100, 1, .5], [6900, .5, .3], [9800, .3, .2]], 1.4));
  ch.forEach((c, b) => {
    const r = rootAt(c, 40), alt = b % 2 ? r + 7 : r; a.add(once('kp' + alt, () => S.pizz(mhz(alt))), b, 0, .5, 0, .2); near(c, 57, 3).forEach((m, i) => [4, 8].forEach(s => a.add(once('ko' + m, () => S.pizz(mhz(m))), b, s, .24, .35 + i * .1, .3, .006)));
    near(c, 52, 3).forEach((m, i) => a.add(once('or' + m, () => S.organ(mhz(m), a.st * 11.5)), b, 0, b < 16 ? .05 : .075, (i - 1) * .5, .5));
    drums(a, T, b, 'x...........', .22, 0, .3); drums(a, Tk, b, '....x...x...', .1, .5, .4); if (b % 4 === 0) a.add(Tr, b, 0, .07, -.5, .5);
  });
}) });

// Bulan: synthwave melayang
JOBS.mus_bulan = () => ({ loop: true, b: song(104, 16, 16, -19, { t60: 3, damp: 5000, pre: .025, size: 1.2, mix: 1.1 }, a => {
  const ch = 'Em C G D Em C Am B C D Em G C D B B'.split(' ');
  a.solo('lead', mel('B4:6 E5:2 G5:8 E5:12 -:4 D5:6 G5:2 B5:8 A5:12 -:4 G5:4 F#5:2 E5:2 B4:8 C5:4 E5:4 G5:8 A5:6 G5:2 E5:8 D#5:6 F#5:2 B4:8 G5:8 E5:4 C5:4 A5:8 F#5:4 D5:4 B5:12 G5:4 D5:8 G5:8 E5:4 G5:4 C6:8 D6:6 C6:2 A5:8 B5:8 F#5:8 D#5:12 -:4'), .25, 0, .4, 0, .38);
  const K = S.kick({ f0: 150, f1: 46, tau: .15 }), Sn = norm(sum(S.snare(170, .13), gain(S.clap(), .5))), H = S.hat(.03), O = S.hat(.12), Cr = S.crash(1.3);
  ch.forEach((c, b) => {
    const v = near(c, 64, 4), seq = [0, 1, 2, 3, 2, 1, 3, 2, 0, 1, 2, 3, 2, 3, 1, 2]; seq.forEach((k, s) => { const x = once('ar' + v[k], () => S.arp(mhz(v[k]))); a.add(x, b, s, .19 * (s % 4 ? .8 : 1.1), s % 2 ? .6 : -.6, .35); a.add(x, b, s + 3, .065, s % 2 ? -.7 : .7, .4); });
    near(c, 52, 4).forEach((m, i) => a.add(once('pd' + m, () => S.pad(mhz(m), a.st * 15, { fc: 1300 })), b, 0, .095, (i - 1.5) * .5, .5));
    const r = rootAt(c, 28); for (let s = 0; s < 16; s += 2) a.add(once('sb' + r + (s === 14), () => S.synBass(mhz(s === 14 ? r + 12 : r), a.st * 1.8)), b, s, s % 4 ? .24 : .17, 0, .03);
    drums(a, K, b, 'X...X...X...X...', .36, 0, .03, 0); drums(a, Sn, b, '....X.......X...', .24, 0, .5, 0); drums(a, H, b, 'x.o.x.o.x.o.x.o.', .09, .35, .05, 0); drums(a, O, b, '..x...x...x...x.', .06, -.35, .1, 0); if (b % 8 === 0) a.add(Cr, b, 0, .12, .2, .4);
  });
}) });

// ---------- suasana tiap map ----------
const wrapNoise = (L, seed, fn) => { const x = fn(noise(L + 1, seed)), n = S.secs(L), o = x.slice(0, n), d = x.length - n; for (let i = 0; i < d; i++) { const u = i / d; o[i] = x[i] * Math.sin(u * Math.PI / 2) + x[n + i] * Math.cos(u * Math.PI / 2); } return o; };
const pink = x => { let a = 0, b = 0, c = 0; const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { a = .99765 * a + x[i] * .099; b = .963 * b + x[i] * .2965; c = .57 * c + x[i] * 1.0527; o[i] = (a + b + c + x[i] * .1848) * .2; } return o; };
const amb = (L, target, fn, fx) => ({ loop: true, kbps: 80, b: (() => { const d = stereo(L), w = stereo(L); fn(d, w, L); if (fx) blend(d, looped(w, x => reverb(x, fx)), 1); return looped(d, x => master(x, target, 'all', .7)); })() });
JOBS.amb_pantai = () => amb(16, -27, (d, w, L) => {
  for (const [s, p] of [[1, -.6], [2, .6]]) { const base = wrapNoise(L, s, x => lp(pink(x), 1500)), hiss = wrapNoise(L, s + 4, x => hp(lp(x, 7000), 1800)), sw = t => { let v = 0; for (const [c, k] of [[2.6, 1], [7.9, .75], [13.2, .9]]) { let u = ((t - c - p * .5 + L * 1.5) % L) - L / 2; v += k * (u < 0 ? Math.exp(-(u * u) / 1.7) : Math.exp(-(u * u) / 6)); } return v; }; put(d, env(base, t => .35 + .9 * sw(t)), 0, .8, p); put(d, env(hiss, t => .25 * sw(t - .5) ** 1.6), 0, .5, p); }
  const gull = (n, s) => { const r = rng(s), o = stereo(n * .42 + .6); for (let i = 0; i < n; i++) put(o, env(sum(osc('sin', t => 1250 + 750 * Math.sin(Math.min(1, t / .3) * 2.6), .34), gain(osc('saw', t => 1250 + 750 * Math.sin(Math.min(1, t / .3) * 2.6), .34), .18)), t => Math.sin(Math.PI * Math.min(1, t / .34)) ** .7), i * .42 + r() * .05, .5 - i * .07); return o; };
  put(w, gull(4, 1), 4.5, .1, -.7, true); put(w, gull(3, 2), 11.6, .07, .75, true);
}, { t60: 1.8, damp: 5000, low: 500 });
JOBS.amb_es = () => amb(16, -28, (d, w, L) => {
  for (const [s, p] of [[1, -.7], [2, .7]]) { const u = t => TAU * t / L; put(d, wrapNoise(L, s, x => lp(pink(x), 420)), 0, .8, p); put(d, env(wrapNoise(L, s + 5, x => bp(x, t => 620 + 260 * Math.sin(u(t % L) * 2 + p) + 120 * Math.sin(u(t % L) * 5), 9)), t => .5 + .5 * Math.sin(u(t) * 3 + p * 2)), 0, 1.5, p); put(d, env(wrapNoise(L, s + 9, x => bp(x, t => 1150 + 320 * Math.sin(u(t % L) * 3 + 1), 14)), t => Math.max(0, Math.sin(u(t) * 2 + 1 + p)) ** 2), 0, .9, -p); }
  const r = rng(3); for (let i = 0; i < 5; i++) put(w, norm(modal([[900 + r() * 900, 1, .3], [2300 + r() * 1200, .6, .2], [4100 + r() * 900, .4, .12]], 1)), r() * L, .035, r() * 1.6 - .8, true);
}, { t60: 3.5, damp: 6000, low: 300 });
JOBS.amb_api = () => amb(15, -26, (d, w, L) => {
  for (const [s, p] of [[1, -.6], [2, .6]]) put(d, env(wrapNoise(L, s, x => lp(lp(x, 130), 170)), t => 1 + .35 * Math.sin(TAU * t / L * 4 + s)), 0, 6, p);
  const r = rng(8); for (let i = 0; i < 46; i++) { const f = 70 + r() * 120, k = .05 + r() * .09; put(w, env(osc('sin', t => f * (1 + 1.6 * smooth(t, 0, k * 1.6)), .4), t => smooth(t, 0, .008) * Math.exp(-t / k)), r() * L, .06 + r() * .12, r() * 1.6 - .8, true); }
  for (let i = 0; i < 170; i++) put(w, env(bp(noise(.02, i + 3), 1500 + r() * 4500, 2), dec(.002 + r() * .004)), r() * L, .03 + r() * .09, r() * 1.8 - .9, true);
}, { t60: 1.2, damp: 2500, low: 60 });
JOBS.amb_kuburan = () => amb(16, -28, (d, w, L) => {
  for (const [s, p] of [[1, -.7], [2, .7]]) put(d, env(wrapNoise(L, s, x => bp(pink(x), 260, .7)), t => .7 + .3 * Math.sin(TAU * t / L * 2 + s)), 0, .8, p);
  for (const [f, rate, p, g] of [[4250, 16, -.8, .035], [4680, 18.5, .7, .028], [3900, 14, .2, .018]]) put(d, make(L, t => { const ph = t % (L / Math.round(L / 1.15)), on = ph < .62 ? 1 : 0; return on * Math.sin(TAU * f * t) * Math.max(0, Math.sin(TAU * rate * ph)) * Math.sin(Math.PI * Math.min(1, ph / .62)); }), 0, g, p);
  const hoo = d0 => env(sum(osc('sin', t => 355 + 22 * Math.sin(Math.PI * t / d0), d0), gain(osc('sin', t => 710 + 44 * Math.sin(Math.PI * t / d0), d0), .12)), t => Math.sin(Math.PI * t / d0) ** .8);
  [[3, .22], [3.45, .2], [3.8, .6], [11.2, .22], [11.62, .7]].forEach(([t, k]) => put(w, hoo(k), t, .12, .5, true));
  put(w, env(line([{ t: 0, d: 1.9, f: 300, to: 8 }, { t: 1.9, d: .9, f: 476, to: -5 }], 'whistle', 3.2), () => 1), 7, .05, -.6, true);
}, { t60: 3.2, damp: 2600, low: 200 });
JOBS.amb_bulan = () => amb(16, -30, (d, w, L) => {
  const q = f => Math.round(f * L) / L; for (const [f, g, p] of [[55, .5, 0], [82.5, .3, -.4], [110.3, .16, .4], [164.8, .08, -.6]]) put(d, make(L, t => Math.sin(TAU * q(f) * t) * (1 + .4 * Math.sin(TAU * t / L * 3 + f))), 0, g, p);
  for (const [s, p] of [[1, -.7], [2, .7]]) put(d, env(wrapNoise(L, s, x => bp(x, t => 900 + 500 * Math.sin(TAU * (t % L) / L + p), 5)), t => .6 + .4 * Math.sin(TAU * t / L * 2 + s)), 0, .16, p);
  [[2, 2525], [9.4, 2475]].forEach(([t, f]) => put(w, env(osc('sin', f, .24), adsr(.24, .004, .01, 1, .01)), t, .035, .6, true)); [5.6, 5.75, 5.9, 13].forEach((t, i) => put(w, env(osc('sin', 1180 + i * 130, .09), adsr(.09, .004, .01, 1, .02)), t, .02, -.6, true));
}, { t60: 4, damp: 4000, low: 200 });

// ---------- senjata & benturan ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const shotCore = s => { // retakan, letupan, hentakan
  const crack = env(hp(noise(.06, s), 1400), dec(.0035)), blast = drive(env(lp(noise(.7, s + 1), t => 380 + 6200 * Math.exp(-t / .035), .9), t => Math.min(1, t / .0006) * Math.exp(-t / .055)), 3), punch = env(bp(noise(.5, s + 2), 260, .8), dec(.08)), sub = drive(env(osc('sin', t => 44 + 130 * Math.exp(-t / .028), .7), dec(.13)), 2.4);
  return norm(drive(sum(gain(norm(crack), .9), gain(norm(blast), 1), gain(norm(punch), 1.05), gain(norm(sub), .72)), 1.7));
};
const rumble = s => norm(env(lp(noise(2.6, s), t => 240 + 1100 * Math.exp(-t / .3)), t => smooth(t, 0, .03) * Math.exp(-t / .55) * (1 + .5 * Math.sin(t * 21 + s) * Math.sin(t * 7.3))));
const shot = s => () => fx(2.9, -9, (d, w) => { const c = shotCore(s); put(d, c, 0, 1); put(d, rumble(s + 9), .02, .3, -.3); put(d, rumble(s + 19), .03, .3, .3); put(w, c, 0, .4); [[.19, .2, -.7], [.36, .13, .75], [.58, .07, -.4]].forEach(([t, g, p]) => { const e = lp(c, 1500 - t * 1500); put(d, e, t, g, p); put(w, e, t, g * .5, p); }); }, { t60: 2.1, damp: 2600, size: 1.25, mix: .5 }, { r: .5 });
JOBS.shot1 = shot(11); JOBS.shot2 = shot(47);
// Tembakan lawan dari seberang: desing peluru dulu, dentuman menyusul 0,17 detik (60 m dibagi kecepatan suara)
JOBS.shotfar = () => fx(2.8, -11, (d, w) => {
  put(d, env(hp(noise(.08, 5), 2200), dec(.0045)), 0, .9); const wz = env(bp(noise(.4, 6), t => 5200 * Math.exp(-t / .16) + 700, 5), t => smooth(t, 0, .01) * Math.exp(-t / .085)); put(d, norm(wz), .004, .4, .5); put(d, norm(env(osc('sin', t => 2600 * Math.exp(-t / .14) + 500, .3), t => smooth(t, 0, .01) * Math.exp(-t / .07))), .004, .06, -.4);
  const c = lp(shotCore(29), 1500); put(d, c, .17, .85); put(w, c, .17, .8); put(d, rumble(31), .19, .4, -.4); put(d, rumble(32), .2, .4, .4); put(w, lp(c, 700), .45, .3, .6);
}, { t60: 2.4, damp: 1900, size: 1.3, mix: .7 }, { r: .5 });
const tick = (f, seed, g = 1) => norm(sum(modal([[f, 1, .012], [f * 1.63, .8, .009], [f * 2.41, .6, .014], [f * 3.9, .35, .006]], .12, .0002), gain(env(hp(noise(.03, seed), 1800), dec(.0025)), g)));
JOBS.bolt = () => fx(.95, -17, (d, w) => {
  const slide = (t0, dur, up) => env(bp(noise(dur, 21 + t0 * 50), t => (up ? 1700 + 2600 * t / dur : 4300 - 2400 * t / dur), 1.8), t => Math.sin(Math.PI * t / dur) ** .8);
  for (const [t, f, g] of [[0, 1450, .8], [.045, 980, .5], [.2, 760, .9], [.46, 900, 1], [.55, 1700, .9], [.59, 620, .6]]) { const x = tick(f, t * 100 + 3); put(d, x, t, g, .12); put(w, x, t, g * .4); }
  put(d, norm(slide(.05, .15, true)), .05, .22, .1); put(d, norm(slide(.3, .16, false)), .3, .22, .1);
  const shell = norm(modal([[3420, 1, .07], [5210, .7, .05], [7480, .5, .035], [8900, .3, .02]], .3)); [[.42, .3], [.6, .17], [.7, .1], [.76, .06]].forEach(([t, g]) => put(d, shell, t, g, .55));
}, { t60: .5, damp: 5000, mix: .5 });
// Serpihan: ratusan butir kecil yang makin jarang
const debris = (d, w, seed, n, dur, lo, hi, g, ring) => { const r = rng(seed); for (let i = 0; i < n; i++) { const t = .008 + dur * r() ** 2.3, f = lo * (hi / lo) ** r(), x = ring ? modal([[f, 1, .012 + r() * ring], [f * 1.51, .5, .01 + r() * ring * .6], [f * 2.27, .3, .008]], .16, .0002) : env(bp(noise(.05, seed * 31 + i), f, 1.6), dec(.003 + r() * .009)), v = g * (.2 + .8 * r() ** 2) * (1 - .65 * t / dur); const p = r() * 1.5 - .75; put(d, norm(x), t, v, p); put(w, norm(x), t, v * .3, p); } };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
JOBS.hit_brick = () => fx(1.1, -14, (d, w) => { put(d, thud(105, .06, 3), 0, .9); put(d, norm(env(bp(noise(.2, 4), 1700, .7), dec(.018))), 0, .7); debris(d, w, 5, 110, .75, 500, 4200, .6); }, { t60: .7, damp: 3200, mix: .6 });
JOBS.hit_stone = () => fx(1.2, -14, (d, w) => { put(d, thud(82, .075, 7), 0, 1); put(d, norm(env(bp(noise(.2, 8), 1100, .7), dec(.022))), 0, .7); debris(d, w, 9, 90, .85, 320, 2600, .6); put(d, norm(env(osc('sin', t => 2900 * Math.exp(-t / .5), .5), t => smooth(t, 0, .02) * Math.exp(-t / .12))), .03, .09, .4); }, { t60: 1.1, damp: 2600, mix: .7 });
JOBS.hit_ice = () => fx(1.3, -14, (d, w) => { put(d, thud(130, .04, 11), 0, .7); put(d, norm(env(hp(noise(.12, 12), 3000), dec(.009))), 0, .8); debris(d, w, 13, 95, .95, 1900, 8200, .26, .035); debris(d, w, 14, 40, .4, 900, 3500, .2); }, { t60: 1.3, damp: 7000, mix: .6 });
JOBS.hit_metal = () => fx(1.4, -14, (d, w) => { const m = norm(modal([[212, .8, .2], [347, 1, .26], [561, .8, .22], [893, .7, .2], [1378, .55, .15], [2110, .5, .11], [3270, .35, .07], [4980, .25, .04]], 1.3, .0003)); put(d, m, 0, .8); put(w, m, 0, .5); put(d, thud(90, .05, 15), 0, .8); put(d, norm(env(hp(noise(.1, 16), 2500), dec(.006))), 0, .6); debris(d, w, 17, 18, .6, 2200, 6500, .12, .03); }, { t60: 1.2, damp: 4500, mix: .6 });

// ---------- badan ----------
JOBS.pop = () => fx(.6, -12, (d, w) => { const c = env(osc('sin', t => 330 + 1500 * smooth(t, 0, .035), .12), t => smooth(t, 0, .002) * Math.exp(-t / .022)); put(d, norm(c), 0, .9); put(w, norm(c), 0, .5); put(d, thud(120, .07, 19), 0, .9); put(d, norm(env(bp(noise(.25, 20), t => 500 + 2600 * Math.exp(-t / .05), 1.6), t => smooth(t, 0, .01) * Math.exp(-t / .05))), .01, .4, .1); }, { t60: .5, damp: 4000, mix: .5 });
JOBS.boing = () => fx(.75, -15, (d, w) => { const f = t => 118 * (1 + .9 * smooth(t, 0, .12)) * (1 + .22 * Math.exp(-t / .2) * Math.sin(TAU * (19 * t - 9 * t * t))), x = env(sum(bp(osc('saw', f, .7), t => 650 + 900 * Math.abs(Math.sin(TAU * 9 * t)) * Math.exp(-t / .25), 2.5), gain(osc('sin', f, .7), .8)), t => smooth(t, 0, .004) * Math.exp(-t / .17)); put(d, norm(x), 0, 1); put(w, norm(x), 0, .4); }, { t60: .6, damp: 4000, mix: .4 });
JOBS.bonk = () => fx(.5, -13, (d, w) => { const x = norm(modal([[392, 1, .045], [811, .75, .03], [1490, .5, .018], [2620, .25, .008]], .3, .0004)); put(d, x, 0, .9); put(w, x, 0, .5); put(d, thud(95, .05, 23), 0, .7); }, { t60: .5, damp: 3500, mix: .5 });
JOBS.thud = () => fx(.5, -15, (d) => { put(d, thud(72, .085, 25), 0, 1); put(d, norm(env(lp(noise(.3, 26), 1500), t => smooth(t, 0, .012) * Math.exp(-t / .06))), .01, .35); });
JOBS.fly = () => fx(2.1, -17, (d, w) => { const n = S.secs(1.9), up = .55, F = t => t < up ? 520 * (2300 / 520) ** smooth(t, 0, up) : 2300 * (330 / 2300) ** (((t - up) / 1.3) ** .85), x = env(sum(osc('sin', t => F(t) * (1 + .013 * Math.sin(TAU * 7 * t)), 1.9), gain(osc('sin', t => 2 * F(t), 1.9), .14), gain(bp(noise(1.9, 27), F, 7), .4)), t => smooth(t, 0, .03) * (1 - smooth(t, 1.65, 1.88))); put(d, norm(x), 0, 1); put(w, norm(x), 0, .5); }, { t60: 1.3, damp: 5000, mix: .5 });
// Kentut: gelombang gergaji rendah yang 'bergetar', disaring sempit, plus desis
JOBS.fart = () => fx(1.15, -14, (d, w) => {
  const f = t => 92 - 34 * smooth(t, .1, .8) + 16 * Math.sin(TAU * 5.5 * t) + 30 * smooth(t, .82, 1), flap = t => .35 + .65 * Math.abs(Math.sin(Math.PI * (24 - 9 * t) * t)) ** .6;
  const x = env(sum(bp(osc('saw', f, 1.05), t => 420 + 260 * Math.sin(TAU * 3 * t), 1.6), gain(lp(osc('saw', f, 1.05), 260), .8), gain(bp(noise(1.05, 91), 900, 1.2), .22)), t => smooth(t, 0, .012) * (1 - smooth(t, .86, 1.03)) * flap(t));
  put(d, norm(drive(x, 2)), 0, 1); put(w, norm(x), 0, .12);
}, { t60: .5, damp: 3000 });
JOBS.whoosh = () => fx(.55, -20, (d) => { for (const p of [-.5, .5]) put(d, norm(env(bp(noise(.5, 28 + p), t => 400 + 2600 * Math.sin(Math.PI * t / .5) ** 2, 1.4), t => Math.sin(Math.PI * t / .5) ** 2)), 0, .7, p); });

// ---------- vokal ----------
const vox = (dur, target, x, m = .3, t60 = .9) => fx(dur, target, (d, w) => { put(d, x(), 0, 1); put(w, x(), 0, 1); }, { t60, damp: 4500, mix: m });
JOBS.scream1 = () => vox(1.7, -13, once('s1', () => () => scream(1.35, 760, 540, { rough: .5, seed: 2, from: 'u' })));
JOBS.scream2 = () => vox(1.6, -13, () => scream(1.2, 610, 700, { rough: .62, seed: 5, from: 'x', wob: .035 }));
JOBS.scream3 = () => vox(2.6, -14, () => scream(2.2, 880, 260, { rough: .3, seed: 9, from: 'u', wob: .03 }), .5, 1.6);
JOBS.yelp = () => vox(.6, -14, () => voice(.42, { f0: t => 420 + 480 * smooth(t, 0, .07) - 520 * smooth(t, .12, .4), vow: t => vowel('a', 'u', smooth(t, .08, .35)), amp: t => smooth(t, 0, .015) * (1 - smooth(t, .22, .42)), rough: .25, tilt: .9, seed: 12 }));
const VO = 'aeiou';
[1, 2, 3, 4].forEach(k => { JOBS['say' + k] = () => { const r = rng(k * 7 + 1), n = 3 + (k % 3), list = []; let t = .02; for (let i = 0; i < n; i++) { const d = .085 + r() * .05, f = 250 + r() * 90 + (i === n - 1 ? (k % 2 ? 70 : -50) : 0); list.push([t, d, f, f * (.92 + r() * .16), 'nwyh'[Math.floor(r() * 4)], VO[Math.floor(r() * 5)], .8 + r() * .2]); t += d + .012; } return vox(t + .3, -17, () => syllables(t + .06, list, { size: 1.22, seed: k }), .18, .4); }; });

// ---------- antarmuka & item ----------
JOBS.click = () => fx(.16, -22, d => { put(d, norm(modal([[1180, 1, .012], [2360, .5, .007], [590, .6, .016]], .12, .0006)), 0, .9); }, null, { r: .02 });
JOBS.tick = () => fx(.5, -17, (d, w) => { const x = norm(modal([[880, 1, .05], [1770, .5, .03], [2650, .3, .015]], .35, .0005)); put(d, x, 0, 1); put(w, x, 0, .5); put(d, S.rim(), 0, .4); }, { t60: .6, damp: 5000, mix: .4 });
// Lonceng ring + sapuan
JOBS.go = () => fx(2, -13, (d, w) => { const x = norm(modal([[742, 1, .7], [1486, .7, .5], [1972, .6, .42], [2890, .45, .25], [4310, .3, .14], [6120, .2, .08], [745.5, .6, .7]], 1.9, .0004)); [0, .17].forEach((t, i) => { put(d, x, t, i ? .95 : .7); put(w, x, t, .4); }); put(d, S.taiko(70), 0, .5); }, { t60: 1.6, damp: 5000, mix: .5 }, { r: .3 });
JOBS.low = () => fx(.3, -19, (d, w) => { const x = norm(modal([[2050, 1, .016], [3180, .6, .012], [980, .5, .02]], .15, .0003)); put(d, x, 0, 1, -.15); put(d, x, .09, .45, .15); put(w, x, 0, .5); }, { t60: .4, damp: 5000, mix: .4 });
JOBS.late = () => fx(1, -15, (d, w) => { for (const f of [174.6, 220]) { const x = S.brass(f, .62, { a: .02, fc: 2400 }); put(d, x, 0, .5); put(w, x, 0, .4); } }, { t60: .9, damp: 3000, mix: .4 });
JOBS.cash = () => fx(1.2, -16, (d, w) => { const c = f => norm(modal([[f, 1, .22], [f * 1.51, .7, .16], [f * 2.31, .4, .09], [f * 3.4, .25, .05]], .9, .0003)); [[0, 2093, .5], [.07, 2637, .8], [.075, 3136, .5]].forEach(([t, f, g]) => { put(d, c(f), t, g, .1); put(w, c(f), t, g * .5); }); put(d, S.sleigh(6), .06, .25); put(d, tick(700, 31), 0, .4); }, { t60: .9, damp: 7000, mix: .4 });
JOBS.ammo = () => fx(.7, -16, (d, w) => { [[0, 1250, .8], [.1, 840, 1], [.17, 1900, .5]].forEach(([t, f, g]) => { const x = tick(f, t * 90 + 4); put(d, x, t, g); put(w, x, t, g * .4); }); put(d, norm(modal([[3100, 1, .09], [4730, .6, .06]], .3)), .1, .3, .3); }, { t60: .5, damp: 5000, mix: .5 });
const STEP = { pantai: d => { put(d, norm(env(lp(noise(.16, 41), 1500), t => smooth(t, 0, .014) * Math.exp(-t / .035))), 0, .8); put(d, norm(env(hp(noise(.12, 42), 3500), t => smooth(t, 0, .02) * Math.exp(-t / .02))), .01, .25); },
  es: d => { debris(d, stereo(.1), 43, 60, .13, 900, 4200, .4); put(d, norm(env(lp(noise(.14, 44), 700), t => smooth(t, 0, .01) * Math.exp(-t / .03))), 0, .6); },
  api: d => { debris(d, stereo(.1), 45, 26, .1, 600, 3000, .45); put(d, thud(110, .025, 46), 0, .5); },
  kuburan: d => { put(d, norm(env(bp(noise(.16, 47), 900, .8), t => smooth(t, 0, .016) * Math.exp(-t / .032))), 0, .7); debris(d, stereo(.1), 48, 14, .1, 2500, 6000, .2); },
  bulan: d => { put(d, thud(78, .045, 49), 0, .8); put(d, norm(env(lp(noise(.2, 50), 600), t => smooth(t, 0, .02) * Math.exp(-t / .05))), .01, .6); } };
Object.entries(STEP).forEach(([k, f]) => { JOBS['step_' + k] = () => fx(.24, -27, f); });

// ---------- hasil ----------
const stage = (bpm, dur, target, fn, rv = { t60: 1.5, damp: 4500, mix: .9 }) => { const st = 60 / bpm / 4, d = stereo(dur), w = stereo(dur), r = rng(2); fn((x, s, g, pan = 0, send = .25) => { const t = s * st; put(d, x, t, g, pan); put(w, x, t, g * send, pan * .6); }, st, r); blend(d, reverb(w, rv), rv.mix); return { b: fadeEnds(master(d, target, 'all', .85), .001, .35), kbps: 128 }; };
JOBS.yes = () => stage(120, 1.7, -15, (p, st) => { [['A4', 0, 1.2], ['A4', 1.5, 1], ['D5', 3, 6]].forEach(([f, s, n]) => { for (const k of [1, 5 / 4, 3 / 2]) p(S.brass(hz(f) * k, n * st, { a: .02 }), s, .22, (k - 1.25) * 1.6); }); p(S.taiko(80), 0, .4); p(S.taiko(70), 3, .6); p(S.crash(.7), 3, .3); });
JOBS.womp = () => stage(120, 2.6, -16, (p, st) => { const n = [[0, 3, 'D4'], [3.4, 3, 'C#4'], [6.8, 3, 'C4'], [10.2, 8, 'B3']]; p(line(n.map(([s, d, f], i) => ({ t: s * st, d: d * st, f, to: i === 3 ? -2.5 : -.7 })), 'bone', 2.5), 0, .6); });
JOBS.win = () => stage(126, 5.4, -15, (p, st) => {
  const n = 'G4:2 G4:1 G4:1 C5:4 E5:2 D5:1 E5:1 F5:4 A5:3 G5:1 C6:14'; mel(n).forEach(o => { p(S.brass(o.f, o.n * st * .9, { a: .02 }), o.p, .3, -.15); p(S.brass(hz(o.f) / 2, o.n * st * .9, { a: .02 }), o.p, .2, .2); });
  [[4, 'C'], [12, 'F'], [20, 'C']].forEach(([s, c]) => { near(c, 55, 4).forEach((m, i) => p(S.strings(mhz(m), (s === 20 ? 12 : 7) * st), s, .12, (i - 1.5) * .5)); p(S.bass(mhz(rootAt(c, 36)), 1), s, .5); });
  for (let i = 0; i < 8; i++) p(S.snare(200, .07), 16 + i * .5, .08 + i * .02, .1); [0, 4, 12, 20, 22, 24].forEach(s => p(S.taiko(65), s, .4)); [4, 20].forEach(s => p(S.crash(1.3), s, .22)); [0, 4, 7, 12, 16, 19].forEach((k, i) => p(S.glock(mhz(72 + k)), 20 + i, .14, i % 2 ? .5 : -.5));
});
JOBS.lose = () => stage(92, 4.6, -17, (p, st) => {
  p(line(mel('A4:3 G4:3 F4:3 E4:3 D4:10').map((o, i) => ({ t: o.p * st, d: o.n * st, f: o.f, to: i === 4 ? -1.2 : 0 })), 'bone', 4.4), 0, .4, -.1);
  [[0, 'Dm'], [6, 'Bb'], [9, 'A'], [12, 'Dm']].forEach(([s, c]) => { near(c, 55, 3).forEach((m, i) => p(S.pizz(mhz(m)), s, .3, (i - 1) * .4)); p(S.pizz(mhz(rootAt(c, 38))), s, .5); }); near('Dm', 50, 3).forEach((m, i) => p(S.strings(mhz(m), 9 * st, { a: .3, fc: 1500 }), 12, .12, (i - 1) * .5)); p(S.taiko(55), 12, .35);
});

// ---------- selebrasi (urutan sama dengan CELES di js/skins.js) ----------
// 0 Joget: koplo
JOBS.cele0 = () => stage(142, 5.8, -14.5, (p, st) => {
  const D = S.dut(), T = S.tak(), H = S.hat(.03), R = S.tamb(); for (let b = 0; b < 3; b++) { [[0, D, .62], [3, T, .3], [4, T, .42], [6, D, .5], [7, D, .5], [10, D, .55], [12, T, .45], [14, T, .32], [15, T, .32]].forEach(([s, x, g]) => p(x, b * 16 + s, g, x === D ? 0 : .25, .12)); for (let s = 0; s < 16; s += 2) p(s % 4 ? R : H, b * 16 + s, .1, -.4, .1);
    const c = ['Am', 'Dm', 'E7'][b], r = rootAt(c, 33); [0, 3, 6, 8, 11, 14].forEach((s, i) => p(once('jb' + r + (i % 2), () => S.synBass(mhz(r + (i % 2 ? 7 : 0)), st * 2.2)), b * 16 + s, .34, 0, .05)); [2, 6, 10, 14].forEach(s => near(c, 60, 3).forEach((m, i) => p(once('jo' + m, () => S.organ(mhz(m), st * 1.1)), b * 16 + s, .08, (i - 1) * .4))); }
  p(line(mel('A5:2 C6:2 B5:1 C6:1 B5:2 A5:2 E5:2 A5:4 D6:2 F6:2 E6:1 F6:1 E6:2 D6:2 A5:2 D6:4 B5:2 D6:2 C6:1 B5:1 G#5:2 B5:2 C6:2 B5:2 E5:2').map(o => ({ t: o.p * st, d: o.n * st, f: o.f })), 'flute', 5.4), 0, .36, .1, .4); p(D, 48, .7); p(S.crash(.8), 48, .25); near('Am', 57, 4).forEach(m => p(S.uke(mhz(m)), 48, .2));
});
// 1 Dab: bas berat + terompet stadion
JOBS.cele1 = () => stage(140, 5.8, -14, (p, st) => {
  const horn = d => { const f = t => 1 - .12 * Math.exp(-t / .025) - .05 * smooth(t, d - .1, d); let x = new Float32Array(1); for (const k of [466, 466 * 1.26, 466 * 1.5, 233]) x = sum(x, osc('saw', t => k * f(t), d, k % 1)); return norm(drive(env(bp(x, 1500, .5), adsr(d, .008, .05, .95, .05)), 3)); }, e8 = (f, d) => norm(drive(env(osc('sin', t => f * (1 + 2.2 * Math.exp(-t / .018)), d), t => Math.min(1, t / .002) * Math.exp(-t / .42) * Math.min(1, (d - t) / .03)), 2.6));
  [[0, .16], [1.7, .16], [3.4, .85]].forEach(([s, d]) => p(horn(d), s, .3, 0, .35));
  [[0, 'E1', 1], [10, 'E1', .5], [16, 'G1', .7], [22, 'E1', .5], [28, 'D1', .5], [32, 'E1', 1], [42, 'E1', .5], [48, 'E1', 1.2]].forEach(([s, f, d]) => p(e8(hz(f), d), s, .62, 0, .02)); const K = S.kick(), C = norm(sum(S.clap(), gain(S.snare(210), .6))), H = S.hat(.022);
  [0, 10, 16, 22, 32, 42, 48].forEach(s => p(K, s, .4, 0, .02)); [8, 24, 40].forEach(s => p(C, s, .4, 0, .3)); for (let s = 0; s < 48; s++) { if (s % 2 === 0) p(H, s, .1, .2, .05); else if (s % 16 > 11) p(H, s, .08, -.2, .05); } for (let i = 0; i < 6; i++) p(H, 30 + i / 3, .09, .3, .05);
  mel('E5:4 G5:4 -:2 B5:2 A5:4 G5:4 E5:4 D5:4 B4:4 E5:4 G5:4 -:2 B5:2 D6:4').forEach(o => p(S.glock(o.f), 0 + o.p, .13, .35, .5)); [[32, .16], [33.7, .16], [35.4, .9]].forEach(([s, d]) => p(horn(d), s, .24, 0, .35));
});
// 2 Ngakak: memakai audio/frog.mp3
// 3 Nangis: memakai audio/frog.mp3
// 4 Heli: baling-baling + Ride of the Valkyries (Wagner, 1870, domain publik)
JOBS.cele4 = () => stage(100, 5.8, -14.5, (p, st) => {
  const blade = norm(env(lp(noise(.12, 61), 420), t => smooth(t, 0, .012) * Math.exp(-t / .028))), slap = norm(env(bp(noise(.06, 62), 1300, .9), dec(.008))); let t = 0; for (let i = 0; t < 5.6; i++) { p(blade, t / st, .42, i % 2 ? .3 : -.3, .05); p(slap, t / st, .1, i % 2 ? .3 : -.3, .05); t += mix(.135, .088, smooth(t, 0, 1.2)); } p(norm(env(bp(noise(5.6, 63), 700, .6), u => .3 * smooth(u, 0, .8) * (1 - smooth(u, 4.8, 5.6)))), 0, .06);
  const u = 2; [['F#4', .5, 1], ['B4', 1.5, 1.5], ['F#4', 3, .5], ['B4', 3.5, 1], ['D5', 4.5, 3], ['B4', 7.5, 3], ['D5', 10.5, 1.5], ['B4', 12, .5], ['D5', 12.5, 1], ['F#5', 13.5, 3], ['D5', 16.5, 1.6]].forEach(([f, s, n]) => { const d = n * u * st * .72; p(S.brass(f, d, { a: .02, fc: 3600 }), s * u, .34, -.1, .4); p(S.brass(hz(f) / 2, d, { a: .02 }), s * u, .2, .25, .3); });
  [1.5, 4.5, 7.5, 10.5, 13.5].forEach(s => { p(S.taiko(62), s * u, .36, 0, .3); near('Bm', 47, 3).forEach((m, i) => p(S.strings(mhz(m), 2.7 * u * st * .7), s * u, .1, (i - 1) * .5)); }); p(S.crash(1), 13.5 * u, .2);
});
// 5 Dadah: "nye nye nye" + ukulele
JOBS.cele5 = () => stage(118, 5.8, -14.5, (p, st) => {
  const N = [['G4', 0, 3], ['G4', 4, 1.6], ['E4', 6, 1.8], ['A4', 8, 3], ['G4', 12, 1.6], ['E4', 14, 1.8]], v = (o, sd, sz) => syllables(6, [...N.map(([f, s, n]) => [s * st + .02, n * st * .92, hz(f) * o * 1.01, hz(f) * o * .99, 'n', 'e', 1]), ...N.map(([f, s, n]) => [(s + 16) * st + .02, n * st * .92, hz(f) * o * 1.01, hz(f) * o * .99, 'n', 'a', 1]), [32 * st + .02, 5 * st, hz('G4') * o * 1.02, hz('C4') * o, 'w', 'e', 1]], { seed: sd, size: sz, tilt: .95 });
  p(v(1, 3, 1.14), 0, .6, -.15, .25); p(v(2, 8, 1.3), 0, .2, .4, .3);
  [0, 4, 8, 12, 16, 20, 24, 28, 32].forEach((s, i) => { const c = i === 8 ? 'C' : i % 4 === 2 ? 'F' : 'C'; [0, 2].forEach(k => near(c, 60, 4).forEach((m, j) => p(once('du' + m, () => S.uke(mhz(m))), s + k + j * .07, k ? .1 : .17, -.35, .15))); p(S.bass(mhz(rootAt(c, 36)), .4), s, .4, 0, .03); if (i % 2) p(S.clap(), s, .24, 0, .3); else p(S.kick({ tau: .08 }), s, .35, 0, .03); });
  p(line(mel('C5:2 E5:2 G5:2 C6:5').map(o => ({ t: (o.p + 33) * st, d: o.n * st, f: o.f })), 'kazoo', 5.7), 0, .26, .2, .25);
});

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
module.exports = { JOBS, mel, near, chord };
