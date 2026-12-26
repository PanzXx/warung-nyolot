// Membuat musik dan suara khusus Supersonik. Butuh Node.js dan ffmpeg. Suara mesin tidak ada di sini: dibuat langsung di js/sfx.js.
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


// Bas berdegup, arpeggio, dan drum: rangka ketiga lagu balapan. g = pengatur tiap lagu
function balap(a, ch, { bas = .27, arp = .085, kickP = 'X...X...X...X...', hatP = 'x.X.x.X.x.X.x.XX', arpAlat = v => S.pluck(mhz(v + 12), .35, { bright: .85, t60: .8 }), ekstra }) {
  const K0 = S.kick({ k: 2.2 }), C = S.clap(), H = S.hat(.02), O = S.hat(.09), CR = S.crash(.8), SN = S.snare(200, .1);
  ch.forEach((c, b) => { const r = rootAt(c, 31), v = near(c, 60, 4), isi = b >= 1, sepi = b === 8 || b === 9;
    for (let s = 0; s < 16; s++) { if (s % 4 === 0) continue; const n = s % 8 === 6 ? 12 : 0; a.add(once('b' + (r + n), () => S.synBass(mhz(r + n), .13)), b, s, sepi ? bas * .6 : bas, 0, .02); } a.add(once('B' + r, () => S.synBass(mhz(r), .2)), b, 0, bas * .8, 0, .02);
    [0, 2, 1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 3, 1, 2, 3].forEach((q, s) => a.add(once('a' + v[q], () => arpAlat(v[q])), b, s, arp + (s % 4 === 2 ? .03 : 0), s % 2 ? .6 : -.6, .32, .003));
    if (!sepi) { drums(a, K0, b, kickP, .56, 0, .02, 0); drums(a, C, b, '....X.......X...', .24, 0, .2); if (isi) drums(a, SN, b, '....X.......X...', .16, .05, .1); } drums(a, H, b, hatP, .06, .35, .05); drums(a, O, b, '..X...X...X...X.', .055, -.3, .08);
    if (b % 8 === 7) [0, 2, 4, 6, 8, 10, 12, 13, 14, 15].forEach((s, i) => a.add(SN, b, s, .05 + i * .018, i % 2 ? .3 : -.3, .2)); if (b % 8 === 0 || b === 10) a.add(CR, b, 0, .13, 0, .4); if (ekstra) ekstra(b, c, isi && !sepi); });
}
// Gurun Rongsokan: kejar-kejaran magrib, synth menyayat
JOBS.mus_senja = () => ({ loop: true, b: song(160, 16, 16, -17, { t60: 1.7, damp: 5600, pre: .02, mix: .75 }, a => {
  const ch = 'Em Em C D Em Em Am B C D Em G C D B B'.split(' '), M = mel('-:32 B4:6 E5:6 G5:4 F#5:6 D5:6 A4:4 B4:12 E5:4 G5:6 F#5:6 E5:4 C5:6 E5:6 A5:4 F#5:8 D#5:8 -:32 B5:6 G5:6 E5:4 D5:6 G5:6 B5:4 C6:6 B5:6 G5:4 A5:6 F#5:6 D5:4 F#5:12 B5:4 D#6:8 B5:8');
  a.solo('theremin', M, .17, .1, .45, 0, .32); a.solo('theremin', M, .09, -.25, .4, -1); balap(a, ch, { ekstra(b, c) { if (b % 2 === 0) for (const v of near(c, 52, 3)) a.add(once('p' + v, () => S.pad(mhz(v), 2.8, { fc: 1300, a: .3 })), b, 0, .06, 0, .4); } });
}) });
// Ngarai Kapur: siang bolong, suling dan tabuhan lebar
JOBS.mus_ngarai = () => ({ loop: true, b: song(150, 16, 16, -17, { t60: 2.1, damp: 5200, pre: .03, mix: .85 }, a => {
  const ch = 'A A G D A A F G D D A A F G A A'.split(' '), M = mel('-:32 E5:4 A5:4 B5:4 D6:4 B5:8 A5:4 F#5:4 E5:12 A4:4 C#5:4 E5:4 A5:8 C6:6 A5:6 F5:4 D5:6 G5:6 B5:4 -:32 A5:4 E5:4 A5:4 B5:4 C#6:8 B5:4 A5:4 C6:6 A5:6 F5:4 B5:6 G5:6 D5:4 A5:20 -:12'), TK = S.taiko(70), D = S.dut(), T = S.tak();
  a.solo('flute', M, .27, .05, .5, 0, .35); balap(a, ch, { bas: .22, arpAlat: v => S.uke(mhz(v + 12), .9), arp: .1, kickP: 'X.....X.X.....X.', ekstra(b, c, isi) { drums(a, TK, b, isi ? 'X.....X...X.X...' : 'X.......X.....x.', .3, 0, .3); drums(a, D, b, '..x...x..x..x...', .16, -.35, .12); drums(a, T, b, '...xx....x.x..xo', .13, .4, .18); } });
}) });
// Rimba Basah: kendang rapat, marimba, dan bas menggeram
JOBS.mus_rimba = () => ({ loop: true, b: song(156, 16, 16, -17, { t60: 1.4, damp: 4300, pre: .015, mix: .7 }, a => {
  const ch = 'Dm Dm F C Dm Dm Gm A Dm Dm F C Bb C Dm A'.split(' '), M = mel('-:32 D5:3 F5:3 A5:4 G5:3 F5:3 E5:6 C5:6 G4:4 A4:3 D5:3 F5:4 D5:6 -:3 F5:3 A5:4 D6:6 A#5:6 G5:4 C#5:8 E5:8 -:32 A5:3 C6:3 A5:4 F5:3 G5:3 E5:8 G5:8 D5:6 F5:6 A#5:4 C6:6 G5:6 E5:4 D5:8 A5:8 C#6:8 A5:8'), D = S.dut(), T = S.tak(), BG = S.bongo(230), SH = S.shaker(1);
  a.solo('flute', M, .2, .2, .4, 0, .3); a.solo('theremin', M, .06, -.2, .4, -1); balap(a, ch, { arpAlat: v => S.marimba(mhz(v + 12)), arp: .12, ekstra(b, c, isi) { drums(a, D, b, 'X..x..X..x..X.x.', .26, -.2, .12); drums(a, T, b, '..xx.x..xx.x..xx', .18, .3, .15); drums(a, BG, b, 'x.x..xx.x.x..xxx', .1, .55, .15); drums(a, SH, b, 'xoxoxoxoxoxoxoxo', .07, -.5, .06); } });
}) });

// Pantai Santuy: ukulele, sekoci, dan suling bersiul
JOBS.mus_pantai = () => ({ loop: true, b: song(152, 16, 16, -17, { t60: 1.3, damp: 5600, pre: .02, mix: .7 }, a => {
  const ch = 'F F Bb C F Dm Bb C F F Bb C Dm Bb C F'.split(' '), M = mel('-:32 D5:3 F5:3 A#5:4 A5:2 F5:4 G5:6 E5:4 C5:6 A5:3 G5:3 F5:4 A5:2 C6:4 A5:6 F5:4 D5:6 D5:3 F5:3 A#5:4 D6:6 C6:8 G5:8 -:32 A#5:3 A5:3 F5:4 D5:6 E5:3 G5:3 C6:10 A5:6 F5:4 D5:6 A#5:4 A5:4 G5:4 F5:4 G5:6 E5:6 C5:4 F5:12 -:4'), BG = S.bongo(260), SH = S.shaker(1);
  a.solo('flute', M, .25, .1, .4, 0, .3); balap(a, ch, { bas: .23, arpAlat: v => S.uke(mhz(v + 12), .8), arp: .13, kickP: 'X...X...X...X.x.', ekstra(b, c, isi) { drums(a, BG, b, isi ? 'x..xx.x.x..xx.xx' : 'x..x..x.x..x..x.', .15, .45, .15); drums(a, SH, b, 'x.xxx.xxx.xxx.xx', .08, -.45, .06); for (const s of [4, 12]) near(c, 60, 4).forEach((v, i) => a.add(once('u' + v, () => S.uke(mhz(v), .5)), b, s, .1, -.25 + i * .15, .2, .006)); } });
}) });
// Puncak Beku: lonceng kecil di atas bas yang menderu
JOBS.mus_beku = () => ({ loop: true, b: song(148, 16, 16, -17, { t60: 2.4, damp: 6200, pre: .03, mix: .9 }, a => {
  const ch = 'Am Am F G Am C F E Am Am F G Dm Am E E'.split(' '), M = mel('-:32 C6:6 A5:6 F5:4 D6:6 B5:6 G5:4 E6:12 C6:4 G5:6 E5:6 C6:4 A5:6 C6:6 F5:4 G#5:8 B5:8 -:32 A5:4 C6:4 F6:8 G6:6 D6:6 B5:4 F6:6 D6:6 A5:4 E6:12 C6:4 B5:6 G#5:6 E5:4 E6:12 -:4');
  a.solo('theremin', M, .12, .1, .5, 0, .35); M.forEach(o => { a.add(once('g' + o.f, () => S.glock(o.f)), 0, o.p, .2, .3, .5); }); balap(a, ch, { bas: .25, arp: .1, arpAlat: v => S.pluck(mhz(v + 24), .3, { bright: .95, t60: .6 }), ekstra(b, c) { if (b % 2 === 0) for (const v of near(c, 52, 3)) a.add(once('p' + v, () => S.pad(mhz(v), 3, { fc: 1500, a: .4 })), b, 0, .07, 0, .5); } });
}) });
// Kawah Lahar: genderang dan terompet marah
JOBS.mus_lahar = () => ({ loop: true, b: song(164, 16, 16, -17, { t60: 1.6, damp: 3900, pre: .02, mix: .8 }, a => {
  const ch = 'Em F Em G Em F Am B Em F Em G Am F B B'.split(' '), M = mel('-:32 E5:6 G5:6 B5:4 A5:6 G5:6 D5:4 E5:8 F#5:4 G5:4 A5:6 F5:6 C5:4 E5:6 A5:6 C6:4 B5:12 -:4 -:32 B5:6 E6:6 D6:4 B5:6 A5:6 G5:4 C6:8 B5:4 A5:4 A5:6 C6:6 F5:4 D#5:6 F#5:6 A5:4 B5:12 -:4'), TK = S.taiko(62), T = S.tak();
  a.solo('theremin', M, .12, -.15, .45, -1, .25); M.forEach(o => { a.add(once('t' + o.f + o.n, () => S.brass(hz(o.f) / 2, o.n * a.st * .92)), 0, o.p, .17, .12, .4); }); balap(a, ch, { bas: .3, kickP: 'X..xX...X..xX.x.', ekstra(b, c, isi) { drums(a, TK, b, isi ? 'X..X..X...X.X.xx' : 'X.....X...X.....', .34, 0, .3); drums(a, T, b, '..x..xx...x..xxx', .12, .4, .18); } });
}) });

// ---------- skill dari balon tanda tanya ----------
// Pegas tinju: BOING
JOBS.pegas = () => fx(.75, -13, (d, w) => { const x = norm(env(sum(osc('tri', t => 180 + 420 * smooth(t, 0, .09) + 60 * Math.sin(t * 95) * Math.exp(-t * 5), .7), gain(osc('sin', t => 360 + 840 * smooth(t, 0, .09) + 130 * Math.sin(t * 95) * Math.exp(-t * 5), .7), .35)), t => smooth(t, 0, .005) * Math.exp(-t / .19))); put(d, x, 0, 1); put(d, thud(110, .05, 81), 0, .5); put(w, x, 0, .3); }, { t60: .5, damp: 4200, mix: .3 });
// Sandal mendarat: PLAK
JOBS.plak = () => fx(.6, -11, (d, w) => { const x = norm(drive(sum(env(hp(noise(.2, 83), 900), dec(.022)), gain(env(bp(noise(.3, 84), 1500, 1.1), dec(.05)), 1.2), gain(thud(130, .07, 85), .9)), 2.4)); put(d, x, 0, 1); put(w, x, 0, .5); }, { t60: .5, damp: 5200, mix: .4 });
// Minyak dan tinta: CROT
JOBS.splat = () => fx(.6, -14, d => { const r = rng(87); put(d, norm(env(lp(noise(.4, 88), t => 3800 * Math.exp(-t * 11) + 260), t => smooth(t, 0, .006) * Math.exp(-t / .07))), 0, 1); for (let i = 0; i < 8; i++) { const f = 240 + r() * 520; put(d, env(osc('sin', t => f * (1 + 2.2 * t / .05), .06), dec(.018)), .05 + r() * .32, .14 + r() * .18, r() - .5); } });
// Sandal jatuh dari langit: peluit turun
JOBS.siul = () => fx(1.55, -17, (d, w) => { const x = norm(env(osc('sin', t => 1900 - 1250 * (t / 1.5) ** 1.4 + 14 * Math.sin(t * 40), 1.5), t => smooth(t, 0, .06) * (1 - smooth(t, 1.42, 1.5)) * (.4 + .6 * t / 1.5))); put(d, x, 0, .8); put(w, x, 0, .3); }, { t60: .8, damp: 5000, mix: .35 });
// Rudal lepas landas
JOBS.rudal = () => fx(1.2, -13, (d, w) => { const s = norm(env(bp(noise(1.1, 91), t => 700 + 3000 * smooth(t, 0, .3) - 1500 * smooth(t, .4, 1.1), .8), t => smooth(t, 0, .015) * Math.exp(-t / .32))), x = sum(gain(thud(78, .12, 92), .8), s, gain(norm(env(osc('saw', t => 130 + 420 * smooth(t, 0, .4), 1), dec(.2))), .25)); put(d, norm(drive(x, 1.7)), 0, 1); put(w, s, 0, .3); }, { t60: .9, damp: 4600, mix: .35 }, { r: .3 });

// ---------- balapan ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
const desis = (dur, a, z, q, s, bentuk) => norm(env(bp(noise(dur, s), t => a + (z - a) * smooth(t, 0, dur * .8), q), bentuk)), logam = (f, tau, s = 1) => norm(sum(modal([[f, 1, tau], [f * 1.47, .7, tau * .8], [f * 2.09, .55, tau * .6], [f * 2.83, .4, tau * .45], [f * 4.07, .25, tau * .3]], tau * 5), env(hp(noise(.03, s), 3500), dec(.004))));
// Melesat di samping rintangan: WUSSS
JOBS.wus = () => fx(.5, -14, (d, w) => { const b = t => Math.exp(-(((t - .13) / .07) ** 2)), x = norm(env(sum(bp(noise(.45, 3), t => 2600 - 2000 * smooth(t, .08, .3), 1.1), gain(lp(noise(.45, 4), t => 900 - 600 * smooth(t, .1, .3)), 1.4)), b)); put(d, x, 0, 1); put(w, x, .01, .3); }, { t60: .5, damp: 5000, mix: .35 });
// Menabrak besi: hantaman, dentang, serpihan
JOBS.tabrak = () => fx(1.1, -12, (d, w) => { const r = rng(9), x = sum(thud(88, .1, 5), gain(logam(310, .22, 6), .5), gain(logam(527, .15, 7), .35), gain(norm(env(bp(noise(.35, 8), t => 2800 - 2000 * smooth(t, 0, .2), .7), dec(.07))), .8)); put(d, norm(drive(x, 1.8)), 0, 1); put(w, x, 0, .4); for (let i = 0; i < 9; i++) put(d, logam(900 + r() * 2600, .04 + r() * .05, 20 + i), .08 + r() * .5, .08 + r() * .16, r() * 1.4 - .7); }, { t60: .8, damp: 4200, mix: .4 }, { r: .2 });
// Bodi menggesek dinding
JOBS.gores = () => fx(.42, -16, d => { const r = rng(31), g = noise(.4, 32); put(d, norm(env(sum(bp(g, 2300, 2.2), gain(bp(g, 4700, 3), .7), gain(bp(g, 900, 2), .6)), t => smooth(t, 0, .015) * (1 - smooth(t, .2, .4)) * (.55 + .45 * Math.sin(t * 310 + 3 * Math.sin(t * 47))))), 0, 1); });
// Boost: letupan lalu semburan naik
JOBS.boost = () => fx(1.3, -13, (d, w) => { const s = norm(env(lp(noise(1.2, 41), t => 500 + 5200 * smooth(t, 0, .12) - 4300 * smooth(t, .25, 1.1)), t => smooth(t, 0, .02) * Math.exp(-t / .35))), u = norm(env(lp(osc('saw', t => 70 + 210 * smooth(t, 0, .35), 1.1), 1500), t => smooth(t, 0, .03) * Math.exp(-t / .3))), x = sum(gain(thud(62, .16, 42), .9), s, gain(u, .55)); put(d, norm(drive(x, 1.5)), 0, 1); put(w, s, 0, .3); }, { t60: .9, damp: 5200, mix: .35 }, { r: .3 });
// Boost habis: mesin terbatuk
JOBS.kosong = () => fx(.5, -17, d => { [0, .11, .2].forEach((t, i) => put(d, thud(120 - i * 18, .035, 51 + i), t, .9 - i * .2)); put(d, norm(env(lp(osc('saw', t => 190 * (1 - .65 * smooth(t, 0, .35)), .4), 900), dec(.13))), 0, .4); });
// Meledak, rongsokan jatuh satu-satu
JOBS.ledak = () => fx(2.2, -11, (d, w) => { const r = rng(61), g = norm(env(lp(noise(1.9, 62), t => 4200 * Math.exp(-t * 5) + 160), t => smooth(t, 0, .004) * Math.exp(-t / .42))), x = norm(drive(sum(gain(thud(48, .3, 63), 1.1), g), 2.4)); put(d, x, 0, 1); put(w, x, 0, .5); for (let i = 0; i < 14; i++) put(d, logam(260 + r() * 1700, .05 + r() * .12, 70 + i), .25 + r() * 1.4, .07 + r() * .17, r() * 1.6 - .8); }, { t60: 1.6, damp: 2800, mix: .5 }, { r: .4 });
// Melewati garis: lonceng dua nada dan sorak pendek
JOBS.putaran = () => fx(1.1, -15, (d, w) => { [['E5', 0], ['B5', .09], ['E6', .18]].forEach(([n, t], i) => { const x = S.brass(hz(n), .16 + (i === 2 ? .3 : 0)); put(d, x, t, .5); put(w, x, t, .3); put(d, S.glock(n), t, .5, i * .3 - .3); }); }, { t60: 1, damp: 5200, mix: .4 }, { r: .25 });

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
