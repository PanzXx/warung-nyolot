// Membuat suara khusus Catur Nyolot. Butuh Node.js dan ffmpeg.
//   node tools/buat-suara.js            semua
//   node tools/buat-suara.js mus        hanya yang namanya diawali mus (boleh beberapa)
// Sisanya di audio/ disalin dari Tembus Tembok (say1-4, click, whoosh, thud, boing, tick, low, go, yes, womp, win, lose, frog).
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
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const stage = (bpm, dur, target, fn, rv = { t60: 1.5, damp: 4500, mix: .9 }) => { const st = 60 / bpm / 4, d = stereo(dur), w = stereo(dur), r = rng(2); fn((x, s, g, pan = 0, send = .25) => { const t = s * st; put(d, x, t, g, pan); put(w, x, t, g * send, pan * .6); }, st, r); blend(d, reverb(w, rv), rv.mix); return { b: fadeEnds(master(d, target, 'all', .85), .001, .35), kbps: 128 }; };

// ---------- bidak ----------
// Bidak kayu berlapis kain wol mendarat di papan: ketukan pendek, badan papan ikut bergetar
const wood = (f, s = 1) => norm(sum(modal([[f, 1, .017], [f * 2.31, .5, .009], [f * 4.2, .26, .005], [f * .52, .75, .03]], .25, .0004), gain(norm(env(lp(noise(.05, s), 3200), dec(.004))), .5)));
JOBS.move = () => fx(.32, -17, (d, w) => { const x = wood(560, 3); put(d, x, 0, .9); put(d, thud(118, .028, 5), 0, .55); put(w, x, 0, .3); }, { t60: .35, damp: 3500, size: .6, mix: .5 });
JOBS.castle = () => fx(.5, -17, (d, w) => { [[0, 560, 1, -.25], [.13, 470, .95, .25]].forEach(([t, f, g, p]) => { const x = wood(f, 4 + t * 50); put(d, x, t, g, p); put(d, thud(110, .03, 6), t, .5, p); put(w, x, t, .3, p); }); }, { t60: .35, damp: 3500, size: .6, mix: .5 });
JOBS.take = () => fx(.6, -14, (d, w) => { const a = wood(760, 8), b = wood(430, 9); put(d, a, 0, 1, -.1); put(d, b, .045, 1); put(d, thud(86, .06, 10), .04, 1); put(d, norm(env(bp(noise(.12, 11), 1900, .8), dec(.012))), .04, .45); put(d, wood(980, 12), .17, .28, .4); put(d, wood(1150, 13), .25, .16, .5); put(w, b, .04, .5); }, { t60: .5, damp: 3200, size: .7, mix: .6 });
// Kucing: mulut menutup, membuka lebar, menutup lagi. Tamparan: telapak kena pipi
JOBS.meong = () => fx(.95, -15, (d, w) => { const x = voice(.8, { size: 1.5, tilt: .95, rough: .08, seed: 9, f0: t => mix(mix(560, 820, smooth(t, 0, .22)), 470, smooth(t, .34, .78)) * (1 + .012 * Math.sin(TAU * 8 * t)), vow: t => t < .3 ? vowel('n', 'i', smooth(t, .02, .13)) : t < .5 ? vowel('i', 'a', smooth(t, .28, .46)) : vowel('a', 'u', smooth(t, .52, .76)), amp: t => smooth(t, 0, .06) * (.55 + .45 * smooth(t, .1, .4)) * (1 - smooth(t, .56, .8)), breath: () => .05 }); put(d, x, 0, 1); put(w, x, 0, .5); }, { t60: .5, damp: 3600, size: .7, mix: .35 });
JOBS.tampar = () => fx(.35, -13, (d, w) => { const x = norm(sum(env(bp(noise(.2, 31), 1700, .7), t => Math.min(1, t / .0008) * Math.exp(-t / .016)), env(hp(noise(.2, 32), 3200), t => .5 * Math.exp(-t / .008)), env(osc('sin', t => 190 + 160 * Math.exp(-t / .012), .2), t => .5 * Math.exp(-t / .03)))); put(d, x, 0, 1); put(w, x, 0, .7); }, { t60: .45, damp: 4200, size: .7, mix: .5 });
JOBS.pre = () => fx(.2, -22, d => { put(d, wood(930, 14), 0, .6); put(d, wood(1240, 15), .055, .5); });
JOBS.check = () => stage(120, 1.1, -17, p => { [['E5', 0, .8], ['A#4', 0, .6], ['E5', 1.1, 1], ['A#5', 1.1, .7]].forEach(([f, s, g]) => p(S.pizz(f), s, .34 * g, 0, .35)); p(S.marimba('E4'), 1.1, .3, 0, .3); });
JOBS.promo = () => stage(132, 1.6, -17, p => { ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((f, i) => p(S.glock(f, .3), i * .75, .26, (i - 2.5) * .22, .4)); near('C', 55, 4).forEach((m, i) => p(S.strings(mhz(m), .5, { a: .05 }), 3.2, .12, (i - 1.5) * .4)); });
JOBS.remis = () => stage(96, 2.4, -18, (p, st) => { [['G4', 0], ['E4', 2], ['F4', 4], ['D4', 6]].forEach(([f, s]) => { p(S.pizz(f), s, .4, -.2, .3); p(S.marimba(f), s, .22, .25, .3); }); near('G', 50, 3).forEach((m, i) => p(S.strings(mhz(m), 5 * st, { a: .2, fc: 1600 }), 8, .11, (i - 1) * .5)); });

// ---------- musik ----------
// Keroncong santai: cak & cuk bersahutan, cello dipetik, bas, seruling, dan biola di putaran kedua
JOBS.mus_warkop = () => ({ loop: true, b: song(88, 16, 16, -20, { t60: 1.7, damp: 4200, pre: .02, mix: .95 }, a => {
  const ch = 'C Am Dm G C Am Dm G F G C Am Dm G C C'.split(' ');
  a.solo('flute', mel('E5:6 G5:2 A5:4 G5:4 E5:6 D5:2 C5:8 D5:6 F5:2 A5:4 F5:4 G5:10 -:6 E5:6 G5:2 C6:4 B5:4 A5:6 G5:2 E5:8 F5:4 A5:4 G5:4 F5:4 D5:10 -:6 A5:6 C6:2 A5:4 F5:4 B5:6 A5:2 G5:8 E5:4 G5:4 C6:6 B5:2 A5:10 -:6 F5:6 E5:2 D5:4 A5:4 G5:6 F5:2 D5:4 B4:4 C5:4 E5:4 G5:4 E5:4 C5:10 -:6'), .24, .18, .35);
  a.solo('violin', mel('-:128 F4:8 A4:8 G4:8 B4:8 G4:8 E4:8 C5:8 A4:8 F4:8 A4:8 G4:8 F4:8 E4:8 G4:8 E4:12 -:4'), .11, -.4, .5);
  const D = S.dut(), R = S.rim(), Sh = S.shaker(.8);
  ch.forEach((c, b) => {
    const v = near(c, 60, 4), hi = near(c, 67, 3), r = rootAt(c, 33);
    [2, 6, 10, 14].forEach(s => v.forEach((m, i) => a.add(once('ck' + m, () => S.uke(mhz(m))), b, s + i * .07, .2, -.45, .15, .004)));
    [1, 3, 5, 7, 9, 11, 13, 15].forEach((s, k) => { const m = hi[[0, 1, 2, 1, 0, 2, 1, 2][k]]; a.add(once('ca' + m, () => S.uke(mhz(m))), b, s, .13, .5, .18, .005); });
    [[0, 0], [3, 2], [4, 1], [6, 2], [8, 0], [11, 1], [12, 2], [14, 1]].forEach(([s, k]) => { const m = near(c, 45, 3)[k]; a.add(once('ce' + m, () => S.pizz(mhz(m))), b, s, .2 * (s % 4 ? .75 : 1), .2, .12, .005); });
    [[0, r, 1], [8, r + 7 > 45 ? r - 5 : r + 7, .85], [14, r, .5]].forEach(([s, m, g]) => a.add(once('ba' + m, () => S.bass(mhz(m), .7)), b, s, .36 * g, 0, .04));
    drums(a, D, b, 'x.....o.x.....o.', .16, 0, .08); drums(a, R, b, '....o.......o..o', .09, .3, .2); drums(a, Sh, b, 'o.x.o.x.o.x.o.x.', .06, -.5, .1);
  });
}) });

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
