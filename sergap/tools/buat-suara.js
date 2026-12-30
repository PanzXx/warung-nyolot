// Membuat semua suara Sergap: tembakan, isi ulang, kabel, langkah, dan musik. Butuh Node.js dan ffmpeg.
// click, ting, tick, go, win, lose, pop, cheer, yes, say1-4, klakson, dan suara meme disalin dari game lain di situs ini; frog.mp3 dari pemilik game.
//   node tools/buat-suara.js            semua
//   node tools/buat-suara.js d_ mus     hanya yang namanya diawali d_ atau mus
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


// ---------- alat bunyi pendek ----------
const fx = (dur, target, fn, rv, o = {}) => ({ kbps: o.kbps, b: (() => { const d = stereo(dur), w = stereo(dur); fn(d, w); let b = d; if (rv) b = blend(d, reverb(w, rv), rv.mix || 1); return fadeEnds(master(b, target, 'max', .86), .0006, o.r || .06); })() });
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), Math.min(.6, tau * 6)), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2)), logam = (f, tau, s = 1) => norm(sum(modal([[f, 1, tau], [f * 1.47, .7, tau * .8], [f * 2.09, .55, tau * .6], [f * 2.83, .4, tau * .45], [f * 4.07, .25, tau * .3]], tau * 5), env(hp(noise(.03, s), 3500), dec(.004))));
const klik = (f, s, g = 1) => gain(sum(gain(logam(f, .012, s), .7), env(bp(noise(.05, s + 3), f * 1.6, 1.4), dec(.009)), env(lp(noise(.05, s + 5), 700), dec(.012))), g);

// ---------- tembakan: letupan tajam, badan yang turun, hentakan bawah, lalu gema halaman ----------
// p = retak, badan: [awal Hz, tau], hentak: [Hz, tau], ekor, mesin (bunyi bautnya), redam
function dor({ dur = .9, retak = 1, badan = [5200, .055], hentak = [130, .07], ekor = .35, ekorT = .2, mesin = .22, mf = 1900, redam = 0, keras = 2.6, s = 1, lufs = -12 }) {
  return fx(dur, lufs, (d, w) => {
    const a = env(hp(noise(.09, s), redam ? 900 : 1700), t => Math.exp(-t / .0075)), b = env(lp(noise(.5, s + 1), t => 260 + badan[0] * Math.exp(-t / (badan[1] * .8)), .8), t => Math.min(1, t / .0006) * Math.exp(-t / badan[1])), c = env(osc('sin', t => hentak[0] * (.42 + 1.2 * Math.exp(-t * 34)), .5), t => Math.min(1, t / .0015) * Math.exp(-t / hentak[1])), m = env(bp(noise(.3, s + 2), 900, .8), t => Math.exp(-t / (badan[1] * 1.5)));
    let x = sum(gain(norm(a), .85 * retak), gain(norm(b), 1), gain(norm(c), 1.05), gain(norm(m), .35)); x = norm(drive(x, keras)); if (redam) x = norm(lp(x, redam)); put(d, x, 0, 1); put(w, x, 0, 1);
    const e = norm(env(lp(noise(dur, s + 7), t => 2600 * Math.exp(-t * 3) + 240), t => smooth(t, 0, .02) * Math.exp(-t / ekorT))); put(d, e, .015, ekor * .5, -.35); put(d, e, .032, ekor * .5, .4); if (mesin) { put(d, klik(mf, s + 11), .034, mesin, .25); put(d, klik(mf * .72, s + 12), .062, mesin * .8, .2); }
  }, { t60: .9, damp: 2600, pre: .03, mix: .22 }, { r: .2 });
}
Object.assign(JOBS, {
  d_tawon: () => dor({ s: 31, dur: .6, badan: [6400, .034], hentak: [165, .045], ekor: .24, ekorT: .13, mf: 2500, lufs: -13 }), d_kilat: () => dor({ s: 41, dur: .5, redam: 2600, badan: [3000, .04], hentak: [150, .05], ekor: .1, ekorT: .1, mesin: .5, mf: 2200, lufs: -14 }),
  d_gledek: () => dor({ s: 51, dur: 1.5, badan: [3600, .14], hentak: [78, .17], keras: 3.8, ekor: .6, ekorT: .38, mesin: 0, lufs: -10.5 }), d_badak: () => dor({ s: 61, dur: 1, badan: [3900, .1], hentak: [88, .12], keras: 3.3, ekor: .45, ekorT: .24, mf: 1300, lufs: -11.5 }), d_elang: () => dor({ s: 71, dur: 2, retak: 1.5, badan: [6200, .13], hentak: [70, .2], keras: 3.8, ekor: .85, ekorT: .55, mesin: 0, lufs: -10.5 }), 
  
  mag_lepas: () => fx(.35, -19, d => { put(d, klik(1500, 201), 0, 1); put(d, norm(env(bp(noise(.16, 202), t => 1200 + 1500 * t / .16, 1.6), t => smooth(t, 0, .02) * Math.exp(-t / .05))), .03, .45); }), mag_masuk: () => fx(.35, -17, d => { put(d, norm(env(bp(noise(.1, 211), 1500, 1.5), t => smooth(t, 0, .05) * Math.exp(-t / .05))), 0, .35); put(d, klik(980, 212), .07, 1); put(d, thud(150, .025, 213), .07, .7); }), baut: () => fx(.4, -17, d => { put(d, klik(1900, 221), 0, .8); put(d, norm(env(bp(noise(.1, 222), 2400, 2), t => smooth(t, 0, .03) * Math.exp(-t / .04))), .02, .4); put(d, klik(1300, 223), .11, 1); put(d, thud(180, .02, 224), .11, .5); }),
  pompa: () => fx(.45, -15.5, d => { put(d, klik(1100, 231), 0, .9); put(d, norm(env(bp(noise(.12, 232), 1400, 1.4), t => smooth(t, 0, .04) * Math.exp(-t / .05))), .02, .5); put(d, klik(820, 233), .16, 1); put(d, thud(130, .03, 234), .16, .8); }), selip: () => fx(.25, -19, d => { put(d, klik(1250, 241), .02, 1); put(d, thud(210, .02, 242), .02, .4); }), kosong: () => fx(.16, -20, d => put(d, klik(2300, 251), 0, 1)), ganti: () => fx(.3, -21, d => { put(d, norm(env(lp(noise(.2, 261), 1600), t => smooth(t, 0, .04) * Math.exp(-t / .05))), 0, .7); put(d, klik(1600, 262), .13, .7); }),
  // kabel: letupan pegas, desis tali, tancapan besi
  kabel: () => fx(.55, -15, (d, w) => { put(d, thud(190, .03, 271), 0, .8); put(d, norm(env(bp(noise(.45, 272), t => 1500 + 3800 * smooth(t, 0, .25), 2.2), t => smooth(t, 0, .015) * Math.exp(-t / .12))), 0, .9); put(d, norm(env(osc('saw', t => 240 + 520 * smooth(t, 0, .3), .4), t => .5 * Math.exp(-t / .1))), 0, .16); put(w, klik(2600, 273), 0, .3); }, { t60: .5, damp: 5000, mix: .3 }), nancap: () => fx(.5, -14, (d, w) => { const x = sum(gain(logam(640, .09, 281), .8), gain(logam(1510, .05, 282), .5), thud(140, .04, 283)); put(d, x, 0, 1); put(w, x, 0, .5); }, { t60: .7, damp: 4500, mix: .35 }), tarik: () => fx(.7, -17, d => { put(d, norm(env(bp(noise(.65, 291), t => 700 + 2200 * smooth(t, 0, .5), 1.6), t => smooth(t, 0, .06) * (1 - smooth(t, .4, .65)))), 0, 1); put(d, norm(env(osc('saw', t => 110 + 190 * smooth(t, 0, .5), .6), t => smooth(t, 0, .05) * (1 - smooth(t, .35, .6)) * (.6 + .4 * Math.sin(t * 260)))), 0, .22); }), lepas: () => fx(.3, -19, d => { put(d, klik(2100, 301), 0, .8); put(d, norm(env(bp(noise(.22, 302), t => 3200 - 2200 * smooth(t, 0, .2), 1.8), t => smooth(t, 0, .01) * Math.exp(-t / .06))), .01, .7); }),
  ayun1: () => fx(.4, -15, d => put(d, norm(env(sum(bp(noise(.35, 311), t => 900 + 3600 * Math.exp(-(((t - .1) / .06) ** 2)), 1.6), gain(hp(noise(.35, 312), 5200), .22)), t => Math.exp(-(((t - .1) / .055) ** 2)))), 0, 1)), ayun2: () => fx(.4, -15, d => put(d, norm(env(sum(bp(noise(.35, 321), t => 700 + 3000 * Math.exp(-(((t - .11) / .06) ** 2)), 1.5), gain(hp(noise(.35, 322), 4800), .2)), t => Math.exp(-(((t - .11) / .06) ** 2)))), 0, 1)),
  // kena badan: tumbukan berat dan basah, tanpa dering logam. Tiga rupa supaya rentetan tidak terdengar seperti mesin tik. jidat = lebih keras, ada retaknya
  ...Object.fromEntries([[1, 118, 620], [2, 104, 540], [3, 131, 700]].map(([n, f, b]) => ['badan' + n, () => fx(.26, -14.5, d => { put(d, thud(f, .042, 350 + n), 0, 1); put(d, norm(env(bp(noise(.16, 354 + n), t => b + 500 * Math.exp(-t / .012), .8), dec(.026))), .002, .75); put(d, norm(env(lp(noise(.05, 358 + n), 2200), dec(.007))), 0, .5); put(d, norm(env(bp(noise(.16, 362 + n), 380, 1.2), t => smooth(t, .012, .03) * Math.exp(-t / .045))), .01, .35); })])),
  jidat: () => fx(.36, -13, d => { put(d, thud(148, .05, 366), 0, 1); put(d, norm(env(bp(noise(.12, 367), 1250, .9), dec(.016))), 0, .85); put(d, norm(env(bp(noise(.08, 368), 1900, 1.1), dec(.009))), .022, .5); put(d, norm(env(bp(noise(.22, 369), t => 800 - 1500 * t, .9), dec(.05))), .014, .5); }), kill: () => fx(.55, -13.5, (d, w) => { put(d, thud(92, .08, 371), 0, 1); [['E6', 0], ['B6', .055]].forEach(([n, t]) => { const x = norm(modal([[hz(n), 1, .12], [hz(n) * 2.01, .4, .07], [hz(n) * 3.02, .2, .04]], .5)); put(d, x, t, .42); put(w, x, t, .3); }); }, { t60: .6, damp: 6000, mix: .3 }), luka: () => fx(.28, -15, d => { put(d, thud(130, .045, 381), 0, 1); put(d, norm(env(bp(noise(.12, 382), 1100, .9), dec(.03))), 0, .6); }), desing: () => fx(.3, -18, d => put(d, norm(env(sum(bp(noise(.28, 391), t => 5200 - 3600 * smooth(t, .04, .2), 3), gain(osc('sin', t => 3100 - 1700 * smooth(t, .04, .2), .28), .12)), t => Math.exp(-(((t - .08) / .04) ** 2)))), 0, 1)),
  langkah1: () => fx(.16, -22, d => { put(d, thud(120, .02, 401), 0, .8); put(d, norm(env(bp(noise(.09, 402), 1900, 1), dec(.014))), .004, .4); }), langkah2: () => fx(.16, -22, d => { put(d, thud(138, .018, 411), 0, .8); put(d, norm(env(bp(noise(.09, 412), 2300, 1), dec(.012))), .004, .4); }), langkah3: () => fx(.16, -22, d => { put(d, thud(110, .022, 421), 0, .8); put(d, norm(env(bp(noise(.09, 422), 1600, 1), dec(.016))), .004, .45); }), lompat: () => fx(.3, -21, d => put(d, norm(env(bp(noise(.25, 431), t => 500 + 1500 * smooth(t, 0, .15), 1.1), t => smooth(t, 0, .03) * Math.exp(-t / .06))), 0, 1)), darat: () => fx(.3, -17, d => { put(d, thud(88, .045, 441), 0, 1); put(d, norm(env(lp(noise(.2, 442), 1500), dec(.04))), 0, .5); }), luncur: () => fx(.75, -18, d => put(d, norm(env(sum(bp(noise(.72, 451), t => 1500 - 700 * t, 1.2), gain(bp(noise(.72, 452), 3800, 1.5), .3)), t => smooth(t, 0, .04) * (1 - smooth(t, .3, .7)))), 0, 1)),
  tembok1: () => fx(.25, -19, d => { put(d, norm(env(bp(noise(.15, 461), 1700, .9), dec(.02))), 0, 1); put(d, thud(170, .018, 462), 0, .5); }), besi1: () => fx(.45, -18, d => { put(d, logam(1240, .08, 471), 0, .8); put(d, norm(env(hp(noise(.05, 472), 3000), dec(.006))), 0, .5); }), besi2: () => fx(.45, -18, d => { put(d, logam(1730, .07, 481), 0, .8); put(d, norm(env(hp(noise(.05, 482), 3000), dec(.006))), 0, .5); }),
  tumbang: () => fx(1.1, -13, (d, w) => { const r = rng(491); put(d, thud(70, .12, 492), 0, 1); for (let i = 0; i < 11; i++) { const x = thud(150 + r() * 220, .018 + r() * .02, 493 + i), t = .03 + r() ** 1.4 * .75; put(d, x, t, .55 * (1 - t * .8), r() * 1.4 - .7); put(d, klik(700 + r() * 900, 520 + i), t, .16, r() * 1.4 - .7); } put(w, thud(70, .12, 492), 0, .3); }, { t60: .5, damp: 3000, mix: .25 }), bangun: () => fx(.7, -17, (d, w) => { ['A4', 'E5', 'A5'].forEach((n, i) => { const x = norm(modal([[hz(n), 1, .16], [hz(n) * 2, .3, .1]], .6)); put(d, x, i * .06, .5); put(w, x, i * .06, .4); }); put(d, norm(env(bp(noise(.4, 541), t => 800 + 3000 * smooth(t, 0, .3), 1.4), t => smooth(t, 0, .1) * Math.exp(-Math.max(0, t - .1) / .08))), 0, .3); }, { t60: .7, damp: 5500, mix: .35 }), detak: () => fx(.55, -17, d => { put(d, thud(58, .07, 551), 0, 1); put(d, thud(50, .06, 552), .17, .7); }), pecahpeti: () => fx(.5, -16, d => { put(d, thud(160, .05, 561), 0, 1); })
});
delete JOBS.pecahpeti;

// ---------- musik ----------
// Dermaga: ketukan lari, kendang, dan bas menggeram. Dibuat jarang nadanya supaya langkah dan tembakan lawan tetap terdengar
JOBS.mus_dermaga = () => ({ loop: true, kbps: 104, b: song(140, 16, 16, -20, { t60: 1.2, damp: 4600, pre: .015, mix: .6 }, a => {
  const ch = 'Dm Dm Dm C Dm Dm Bb C Gm Gm Dm Dm Bb Bb C C'.split(' '), K0 = S.kick({ k: 2.2 }), SN = S.snare(195, .1), H = S.hat(.02), O = S.hat(.09), D = S.dut(), T = S.tak(), CR = S.crash(.8);
  ch.forEach((c, b) => { const r = rootAt(c, 33), v = near(c, 57, 3), sepi = b === 8 || b === 9; [0, 3, 6, 8, 11, 14].forEach((s, i) => a.add(once('b' + r + (i % 3 === 2), () => S.synBass(mhz(r + (i % 3 === 2 ? 12 : 0)), .16)), b, s, .3, 0, .02)); if (!sepi) { drums(a, K0, b, 'X.....X.X...X...', .55, 0, .02, 0); drums(a, SN, b, '....X.......X..x', .28, .05, .12); } drums(a, H, b, 'x.xxX.xxx.xxX.xx', .055, .35, .05); drums(a, O, b, '..X...X...X...X.', .045, -.3, .08); drums(a, D, b, 'x..x..X.x..x..X.', .2, -.35, .12); drums(a, T, b, '..x.xx....x.x.xx', .13, .4, .15);
    if (b % 4 !== 3) for (const [s, q] of [[0, 0], [3, 1], [6, 2], [10, 1]]) a.add(once('p' + v[q], () => S.pluck(mhz(v[q] + 12), .5, { bright: .8, t60: .7 })), b, s, .11, s % 4 ? .5 : -.5, .35, .003); if (b % 8 === 0) a.add(CR, b, 0, .11, 0, .4); if (b % 8 === 7) [8, 10, 12, 13, 14, 15].forEach((s, i) => a.add(SN, b, s, .08 + i * .02, i % 2 ? .3 : -.3, .2)); });
  a.solo('theremin', mel('-:128 A4:12 D5:4 -:16 F5:10 E5:6 -:16 D5:12 A#4:4 D5:16 E5:16 C5:16'), .09, .1, .5, 0, .3);
}) });
JOBS.mus_gudang = () => ({ loop: true, kbps: 104, b: song(128, 16, 16, -20, { t60: 1.9, damp: 3600, pre: .025, mix: .8 }, a => {
  const ch = 'Em Em Em Em C C Bm Bm Em Em Am Am C C B B'.split(' '), K0 = S.kick({ k: 2.4, f1: 44 }), C = S.clap(), H = S.hat(.02), BG = S.bongo ? S.bongo(210) : S.tak(), CR = S.crash(1);
  ch.forEach((c, b) => { const r = rootAt(c, 28), v = near(c, 55, 3); for (let s = 0; s < 16; s += 2) a.add(once('b' + r + (s % 8 === 6), () => S.synBass(mhz(r + (s % 8 === 6 ? 12 : 0)), .17)), b, s, s % 4 ? .22 : .3, 0, .02); drums(a, K0, b, 'X...X...X...X...', .5, 0, .02, 0); drums(a, C, b, '....X.......X...', .2, 0, .3); drums(a, H, b, '..x...x...x...xx', .07, .35, .08); drums(a, BG, b, b % 2 ? 'x..x..x...x.x...' : 'x..x..x...x...xx', .13, -.4, .3); if (b % 2 === 0) for (const q of v) a.add(once('pd' + q, () => S.pad(mhz(q), 3.4, { fc: 700, a: .6 })), b, 0, .075, 0, .5); if (b % 4 === 2) a.add(once('g' + v[2], () => S.glock(mhz(v[2] + 24))), b, 6, .07, .4, .6); if (b % 8 === 0) a.add(CR, b, 0, .09, 0, .5); });
}) });
JOBS.mus_menu = () => ({ loop: true, kbps: 104, b: song(104, 8, 16, -20, { t60: 1.5, damp: 5000, pre: .02, mix: .7 }, a => {
  const ch = 'Dm F C Gm Dm F C A'.split(' '), K0 = S.kick(), SN = S.snare(185, .13), H = S.hat(.025), D = S.dut(), T = S.tak(); ch.forEach((c, b) => { const r = rootAt(c, 33), v = near(c, 60, 4); [0, 6, 10].forEach(s => a.add(once('b' + r, () => S.synBass(mhz(r), .28)), b, s, .28, 0, .03)); drums(a, K0, b, 'X.....x.X.......', .48, 0, .03); drums(a, SN, b, '....X.......X..o', .22, .05, .18); drums(a, H, b, 'x.x.x.xxx.x.x.x.', .055, .3, .06, .006); drums(a, D, b, '..x..x....x..x..', .15, -.35, .15); drums(a, T, b, 'x...x..xx...x.x.', .09, .4, .18); [0, 2, 1, 3, 2, 1, 3, 2].forEach((q, i) => a.add(once('u' + v[q], () => S.pluck(mhz(v[q]), .9, { bright: .55, t60: 1.2 })), b, i * 2, .13, i % 2 ? .45 : -.45, .35, .005)); });
}) });

// ---------- tulis file ----------
if (require.main === module) {
  const want = process.argv.slice(2), names = Object.keys(JOBS).filter(n => !want.length || want.some(w => n.startsWith(w))); fs.mkdirSync(OUT, { recursive: true });
  for (const n of names) {
    const t = Date.now(), { b, loop, kbps } = JOBS[n](); let w = b;
    // Lagu berputar diberi 0,25 detik tambahan di kedua ujung supaya sambungannya tidak terdengar (lihat js/sfx.js)
    if (loop) { const e = S.secs(.25), n0 = b.L.length; w = S.both(b, x => { const o = new Float32Array(n0 + 2 * e); o.set(x.subarray(n0 - e)); o.set(x, e); o.set(x.subarray(0, e), e + n0); return o; }); }
    const f = path.join(OUT, n + '.mp3'), r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', (kbps || (loop ? 112 : 80)) + 'k', '-map_metadata', '-1', f], { input: S.wav(w), maxBuffer: 1 << 28 });
    if (r.status !== 0) { console.error(n, String(r.stderr)); process.exitCode = 1; continue; }
    const l = S.lufs(b); console.log(`${n.padEnd(13)} ${(b.L.length / SR).toFixed(3)} dtk  LUFS ${l.all.toFixed(1)} maks ${l.max.toFixed(1)}  puncak ${Math.max(S.peak(b.L), S.peak(b.R)).toFixed(2)}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB  ${((Date.now() - t) / 1000).toFixed(1)} dtk proses`); for (const k in memo) delete memo[k];
  }
}
module.exports = { JOBS };
