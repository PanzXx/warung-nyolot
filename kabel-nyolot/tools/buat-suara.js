// Membuat musik dan suara khusus Kelebat. Butuh Node.js dan ffmpeg.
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

// Kejar-kejaran di gang malam: bas synth jalan terus, arpeggio basah kena hujan, dan suling kampung di atasnya
JOBS.mus_malam = () => ({ loop: true, b: song(142, 16, 16, -18, { t60: 1.8, damp: 5200, pre: .02, mix: .8 }, a => {
  const ch = 'Dm Dm Bb C Dm Dm Gm A Bb C Dm F Gm Bb A A'.split(' '), M = mel('-:64 A4:3 D5:3 F5:4 E5:2 D5:4 C5:3 D5:3 A4:6 -:4 G4:3 A#4:3 D5:4 C5:2 A#4:4 A4:12 -:4 D5:3 F5:3 A#5:4 A5:2 G5:4 G5:3 E5:3 C5:6 -:4 A5:3 F5:3 D5:4 F5:6 F5:3 A5:3 C6:4 A5:6 A#5:6 A5:2 G5:4 D5:4 D5:3 F5:3 A#5:4 D6:6 C#6:8 A5:8 E5:8 -:8');
  a.solo('flute', M, .2, .08, .45, 0, .3); a.solo('theremin', M, .07, -.15, .5, 0);
  const K0 = S.kick(), C = S.clap(), H = S.hat(.02), O = S.shaker(.9), D = S.dut(), T = S.tak(), R = S.rim();
  ch.forEach((c, b) => { const r = rootAt(c, 33), v = near(c, 62, 4), isi = b >= 2;
    for (let s = 0; s < 16; s++) { if (s % 4 === 0) continue; const n = s % 8 === 7 ? 12 : s % 8 === 3 ? 7 : 0; a.add(once('b' + (r + n), () => S.synBass(mhz(r + n), .16)), b, s, .25, 0, .03); }
    [0, 1, 2, 3, 2, 1, 3, 2, 0, 1, 2, 3, 1, 3, 2, 1].forEach((k, s) => { if (b < 1 && s % 2) return; a.add(once('a' + v[k], () => S.pluck(mhz(v[k] + 12), .4, { bright: .75, t60: 1 })), b, s, .085 + (s % 4 === 0 ? .03 : 0), s % 2 ? .55 : -.55, .35, .003); });
    if (isi) drums(a, K0, b, 'X...X...X...X...', .5, 0, .02); drums(a, H, b, 'x.X.x.X.x.X.x.XX', .055, .35, .05); if (isi) drums(a, C, b, '....X.......X...', .22, 0, .22); if (b >= 4) { drums(a, D, b, '..x...X...x..X..', .2, -.25, .1); drums(a, T, b, '......x..x....xo', .15, .35, .18); } drums(a, R, b, '...x......x..x..', .05, -.6, .3); if (b % 4 === 3) [8, 10, 12, 13, 14, 15].forEach((s, i) => a.add(T, b, s, .1 + i * .025, i % 2 ? .4 : -.4, .25)); if (b % 8 === 0) a.add(O, b, 0, .12, 0, .5); });
}) });

// ---------- kabel dan pedang ----------
const fx = (dur, target, fn, rv, o = {}) => { const d = stereo(dur), w = stereo(dur); fn(d, w); if (rv) blend(d, reverb(w, rv), rv.mix || 1); return { b: fadeEnds(master(d, target, 'max', o.ceil || .89), .0005, o.r || .06), kbps: o.kbps }; };
const thud = (f, tau, s) => norm(drive(sum(env(osc('sin', t => f * (1 + .8 * Math.exp(-t * 45)), .4), dec(tau)), env(lp(noise(.2, s), 1100), t => .8 * Math.exp(-t / .022))), 2));
const desis = (dur, a, z, q, s, bentuk) => norm(env(bp(noise(dur, s), t => a + (z - a) * smooth(t, 0, dur * .8), q), bentuk)), logam = (f, tau, s = 1) => norm(sum(modal([[f, 1, tau], [f * 1.47, .7, tau * .8], [f * 2.09, .55, tau * .6], [f * 2.83, .4, tau * .45], [f * 4.07, .25, tau * .3]], tau * 5), env(hp(noise(.03, s), 3500), dec(.004))));
// Kabel melesat: PSIIU
JOBS.kabel = () => fx(.42, -17, (d, w) => { const x = desis(.3, 1300, 6400, 1.6, 5, t => smooth(t, 0, .012) * Math.exp(-t / .09)), z = norm(env(osc('saw', t => 420 + 1500 * smooth(t, 0, .16), .24), t => smooth(t, 0, .01) * Math.exp(-t / .06))), k = thud(300, .02, 7); put(d, k, 0, .6); put(d, x, .005, .85, .1); put(d, hp(z, 900), .005, .22, -.1); put(w, x, .01, .3); }, { t60: .5, damp: 7000, mix: .25 });
// Pengait menancap: KLAK
JOBS.kait = () => fx(.5, -15, (d, w) => { const a = logam(1180, .055, 3), b = logam(1930, .035, 9); put(d, thud(190, .035, 4), 0, .8); put(d, a, .002, .8, .1); put(d, b, .03, .4, -.2); put(w, a, .002, .5); }, { t60: .7, damp: 7500, mix: .35 });
// Empat saudaranya, diputar bergantian secara acak. Sengaja sama panjang, sama keras, dan sama-sama KLAK di awal; yang beda hanya bahan dan ekornya
// Pengait menggigit batu atau kayu: kepala bunyi yang pendek dan kering, badan yang berat, dua gigi yang mengunci, lalu tali yang menegang. Tanpa dengung logam, supaya tidak seperti kaleng
const kait = (o, s) => () => fx(.5, -15, (d, w) => {
  const kepala = norm(env(sum(bp(noise(.05, s), o.gigit, .9), gain(hp(noise(.05, s + 1), 5200), .35)), t => Math.exp(-t / .0045))), badan = thud(o.f, o.tau, s + 2), remuk = norm(env(lp(noise(.14, s + 3), t => 1500 - 1000 * smooth(t, 0, .06)), t => smooth(t, 0, .0015) * Math.exp(-t / .026)));
  const gigi = q => norm(env(bp(noise(.03, s + 5 + q), 1500 + q * 420, 1.8), t => Math.exp(-t / .0038))), tali = norm(env(lp(osc('saw', t => o.tali * (1 + .22 * smooth(t, 0, .07)) * (1 + .006 * Math.sin(t * 190)), .24), 1250), t => smooth(t, 0, .014) * Math.exp(-t / .05))), angin = desis(.22, 900, 420, .8, s + 9, t => smooth(t, 0, .02) * Math.exp(-t / .06));
  const ketuk = norm(env(osc('sin', t => o.f * 3.3 * (1 + .5 * Math.exp(-t * 90)), .16), t => smooth(t, 0, .0008) * Math.exp(-t / .017))); // terdengar juga di speaker HP yang tidak punya bas
  put(d, env(badan, t => 1 - smooth(t, .2, .34)), 0, .8); put(d, ketuk, 0, .62); put(d, kepala, 0, .72, .05); put(d, remuk, .001, .6, -.08); put(d, gigi(0), o.kunci, .24, .16); put(d, gigi(1), o.kunci + .021, .17, .2); put(d, tali, .012, .15, -.12); put(d, angin, .02, .16, .1); put(w, remuk, .001, .3); put(w, kepala, 0, .18);
}, { t60: .28, damp: 3200, mix: .22 });
JOBS.kait = kait({ f: 118, tau: .05, gigit: 2100, kunci: .034, tali: 196 }, 60); JOBS.kait2 = kait({ f: 106, tau: .055, gigit: 1750, kunci: .04, tali: 175 }, 75); JOBS.kait3 = kait({ f: 130, tau: .044, gigit: 2450, kunci: .03, tali: 208 }, 90); JOBS.kait4 = kait({ f: 112, tau: .05, gigit: 1950, kunci: .046, tali: 185 }, 105); JOBS.kait5 = kait({ f: 124, tau: .047, gigit: 2250, kunci: .036, tali: 165 }, 120);
// Pedang memutar tiga kali
JOBS.bilah = () => fx(.6, -14, (d, w) => { for (let i = 0; i < 4; i++) { const x = desis(.15, 900 + i * 250, 5200, 1.2, 20 + i, t => smooth(t, 0, .035) * (1 - smooth(t, .06, .14))); put(d, x, i * .085, .85 - i * .08, i % 2 ? .6 : -.6); put(w, x, i * .085, .3); } const l = logam(2650, .13, 6); put(d, l, .03, .2); put(w, l, .03, .3); }, { t60: .6, damp: 8000, mix: .3 });
JOBS.tebas = () => fx(.35, -17, (d, w) => { const x = desis(.18, 1000, 5600, 1.1, 31, t => smooth(t, 0, .03) * (1 - smooth(t, .07, .17))); put(d, x, 0, .9, .15); put(w, x, 0, .25); const l = logam(3100, .05, 8); put(d, l, .05, .14); }, { t60: .4, damp: 8000, mix: .25 });
// Kena: sabetan masuk, lalu dentuman pendek
JOBS.luka = () => fx(.35, -15, (d, w) => { put(d, thud(170, .035, 15), 0, .9); const x = norm(env(bp(noise(.08, 16), 2600, .8), dec(.016))); put(d, x, 0, .7); put(w, x, 0, .3); }, { t60: .35, damp: 5000, mix: .2 });
JOBS.luka2 = () => fx(.7, -12, (d, w) => { put(d, thud(105, .08, 17), 0, 1); const x = norm(drive(env(bp(noise(.2, 18), t => 3400 - 9000 * t, .8), dec(.035)), 2)), l = logam(1500, .09, 19); put(d, x, 0, .75); put(d, l, .004, .35, .2); put(w, x, 0, .4); put(w, l, 0, .4); }, { t60: .8, damp: 6000, mix: .35 });
JOBS.gugur = () => fx(1.5, -11, (d, w) => { put(d, norm(drive(env(osc('sin', t => 130 * Math.exp(-t * 2.4) + 32, 1.2), dec(.32)), 2.4)), 0, 1); const x = norm(env(lp(noise(.6, 23), t => 5200 * Math.exp(-t * 6) + 200), dec(.12))), l = logam(860, .3, 24); put(d, x, 0, .7); put(d, l, .02, .25, -.2); put(w, x, 0, .5); put(w, l, 0, .5); }, { t60: 1.8, damp: 5000, mix: .45 }, { r: .4 });
// Ulti: tarikan napas, lalu tebasan besar
JOBS.ulti = () => fx(1.1, -12, (d, w) => { const n = desis(.24, 300, 4200, 1, 41, t => smooth(t, 0, .22) ** 2), x = desis(.3, 5200, 900, .9, 42, t => smooth(t, 0, .006) * Math.exp(-t / .09)), l = logam(980, .24, 43), s = norm(env(osc('saw', t => 180 + 720 * smooth(t, 0, .22), .26), t => smooth(t, 0, .2))); put(d, n, 0, .5); put(d, lp(s, 1800), 0, .25); put(d, x, .23, 1); put(d, thud(85, .12, 44), .23, .9); put(d, l, .235, .4); put(w, x, .23, .6); put(w, l, .235, .6); }, { t60: 1.4, damp: 7000, mix: .45 }, { r: .3 });
// Straight cable: dua nada naik dan kilau
JOBS.lurus = () => fx(.8, -16, (d, w) => { ['D6', 'A6', 'D7'].forEach((n, i) => { const x = S.glock(n); put(d, x, i * .05, .6, i * .4 - .4); put(w, x, i * .05, .6); }); const x = desis(.3, 1500, 7800, 2, 51, t => smooth(t, 0, .1) * (1 - smooth(t, .15, .3))); put(d, x, 0, .4); }, { t60: 1.1, damp: 9000, mix: .45 }, { r: .25 });
JOBS.bentur = () => fx(.4, -16, (d, w) => { put(d, thud(120, .05, 61), 0, 1); const x = norm(env(lp(noise(.12, 62), 2400), dec(.022))); put(d, x, 0, .6); put(w, x, 0, .3); }, { t60: .4, damp: 3500, mix: .2 });
// Klakson telolet angkot
JOBS.klakson = () => fx(1.5, -16, (d, w) => { [[466, 0, .13], [622, .15, .13], [698, .3, .13], [622, .45, .13], [466, .6, .34]].forEach(([f, t, l]) => { const x = norm(lp(env(sum(osc('saw', f, l + .06), gain(osc('saw', f * 1.26, l + .06), .7)), q => smooth(q, 0, .012) * (1 - smooth(q, l, l + .05))), 2600)); put(d, x, t, .8, -.3 + t * .8); put(w, x, t, .5); }); }, { t60: 1.3, damp: 3500, mix: .4 }, { r: .3 });
// Klakson kereta: akor panjang dua kali, dengan gemuruh roda
JOBS.kereta = () => fx(2, -15, (d, w) => { for (const [t, l] of [[0, .5], [.62, .95]]) for (const [f, g] of [[311, 1], [370, .8], [466, .7], [622, .35]]) { const x = norm(lp(env(sum(osc('saw', f, l + .1), gain(osc('saw', f * 1.006, l + .1), .8)), q => smooth(q, 0, .04) * (1 - smooth(q, l, l + .09))), 2200)); put(d, x, t, .34 * g, -.35 + t * .5); put(w, x, t, .3 * g); } const r = norm(env(lp(noise(1.900, 91), 240), t => smooth(t, 0, .4) * (1 - smooth(t, 1.300, 1.900)) * (.55 + .45 * Math.abs(Math.sin(t * 19))))); put(d, r, 0, .5); }, { t60: 1.6, damp: 3000, mix: .4 }, { r: .3 });
// Kebo melenguh
JOBS.kebo = () => fx(1.5, -14, (d, w) => { const f = t => 118 + 34 * smooth(t, 0, .28) - 52 * smooth(t, .75, 1.300), s = env(sum(osc('saw', f, 1.350), gain(osc('saw', t => f(t) * 1.013, 1.350), .6)), t => smooth(t, 0, .13) * (1 - smooth(t, .95, 1.330)) * (.9 + .1 * Math.sin(t * 60))), x = norm(drive(sum(bp(s, t => 260 + 420 * smooth(t, .1, .5) - 260 * smooth(t, .8, 1.300), 1.4), gain(bp(s, 1050, 2.5), .35), gain(lp(s, 210), .5)), 1.6)); put(d, x, 0, .95); put(w, x, 0, .4); }, { t60: .9, damp: 2600, mix: .3 }, { r: .2 });
// Menyeruput es teh sampai habis
JOBS.seruput = () => fx(.75, -16, d => { const r = rng(71); for (let i = 0; i < 15; i++) { const x = norm(env(bp(noise(.05, 72 + i), 700 + r() * 1700, 3), q => smooth(q, 0, .008) * (1 - smooth(q, .02, .05)))); put(d, x, i * .034 + r() * .01, .45 + r() * .5, r() * .5 - .25); } put(d, S.glock('A6'), .55, .35); });
// Listrik jeglek
JOBS.padam = () => fx(.9, -15, (d, w) => { put(d, thud(95, .09, 81), .02, 1); const x = norm(env(hp(noise(.03, 82), 1500), dec(.005))), z = norm(lp(env(osc('saw', t => 100 * (1 - .75 * smooth(t, .05, .6)), .7), t => .8 * (1 - smooth(t, .1, .65))), 900)); put(d, x, 0, .9); put(d, z, .02, .35); put(w, x, 0, .4); }, { t60: .9, damp: 2600, mix: .35 });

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
