// Studio suara kecil: semua instrumen, efek, dan vokal dihitung dari nol (tanpa rekaman siapa pun).
// Hanya dipakai saat membuat file audio dengan tools/buat-suara.js, tidak dimuat oleh game.
'use strict';
const SR = 44100, TAU = Math.PI * 2;
const secs = s => Math.max(1, Math.round(s * SR));
const rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const mhz = m => 440 * 2 ** ((m - 69) / 12), hz = s => typeof s === 'number' ? s : mhz(midi(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- dasar ----------
const make = (dur, fn) => { const n = secs(dur), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = fn(i / SR, i); return o; };
const noise = (dur, seed = 1) => { const r = rng(seed); return make(dur, () => r() * 2 - 1); };
const env = (x, fn) => { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] * fn(i / SR); return o; };
const gain = (x, g) => env(x, () => g);
const drive = (x, k) => { const n = Math.tanh(k), o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = Math.tanh(x[i] * k) / n; return o; };
const peak = x => { let p = 1e-9; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); return p; };
const norm = (x, p = 1) => { if (x.L) { const k = p / Math.max(peak(x.L), peak(x.R)); return { L: gain(x.L, k), R: gain(x.R, k) }; } return gain(x, p / peak(x)); };
const sum = (...xs) => { const o = new Float32Array(Math.max(...xs.map(x => x.length))); for (const x of xs) for (let i = 0; i < x.length; i++) o[i] += x[i]; return o; };
const later = (x, t) => { const d = secs(t), o = new Float32Array(x.length + d); o.set(x, d); return o; };
const dec = tau => t => Math.exp(-t / tau);
const adsr = (dur, a, d, s, r) => t => (t < a ? t / a : t < a + d ? mix(1, s, (t - a) / d) : s) * (t > dur - r ? clamp((dur - t) / r, 0, 1) : 1);

// Filter variabel (SVF); fc boleh berubah terhadap waktu
function svf(x, mode, fc, Q = .707) {
  const o = new Float32Array(x.length), dyn = typeof fc === 'function', k = 1 / Q; let a = 0, b = 0, g, a1, a2, a3;
  const set = f => { g = Math.tan(Math.PI * clamp(f, 10, SR * .45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; };
  if (!dyn) set(fc);
  for (let i = 0; i < x.length; i++) {
    if (dyn && !(i & 15)) set(fc(i / SR));
    const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    o[i] = mode === 'lp' ? v2 : mode === 'bp' ? k * v1 : x[i] - k * v1 - v2;
  }
  return o;
}
const lp = (x, f, q) => svf(x, 'lp', f, q), hp = (x, f, q) => svf(x, 'hp', f, q), bp = (x, f, q) => svf(x, 'bp', f, q);

// Osilator tanpa alias (polyBLEP); f = angka, fungsi waktu, atau Float32Array
const freqAt = f => typeof f === 'number' ? () => f : typeof f === 'function' ? i => f(i / SR) : i => f[Math.min(i, f.length - 1)];
function osc(kind, f, dur, phase = 0) {
  const F = freqAt(f), n = secs(dur), o = new Float32Array(n); let p = phase;
  const blep = (t, d) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;
  for (let i = 0; i < n; i++) {
    const d = F(i) / SR;
    if (kind === 'sin') o[i] = Math.sin(TAU * p);
    else if (kind === 'saw') o[i] = 2 * p - 1 - blep(p, d);
    else if (kind === 'sq') o[i] = (p < .5 ? 1 : -1) + blep(p, d) - blep((p + .5) % 1, d);
    else o[i] = 1 - 4 * Math.abs(p - .5);
    p += d; p -= Math.floor(p);
  }
  return o;
}
const cents = c => 2 ** (c / 1200);
// Kumpulan resonansi (logam, kayu, kaca): [frekuensi, amplitudo, lama]
const modal = (parts, dur, soft = .0008) => { const o = new Float32Array(secs(dur)); for (const [f, a, tau] of parts) { if (f > SR * .45) continue; const w = TAU * f / SR, d = Math.exp(-1 / (tau * SR)); let e = a; for (let i = 0; i < o.length; i++) { o[i] += Math.sin(w * i) * e * Math.min(1, i / (soft * SR)); e *= d; } } return o; };

// ---------- instrumen ----------
// Senar petik (Karplus-Strong) dengan badan kayu
function pluck(f, dur, { bright = .6, t60 = 2.2, pos = .16, seed = 3, body = [[190, .5], [410, .35], [830, .2]] } = {}) {
  f = hz(f); const n = secs(dur), o = new Float32Array(n), s = mix(.55, .12, bright), tot = SR / f - s, N = Math.floor(tot - .1), fr = tot - N, ap = (1 - fr) / (1 + fr), rho = 10 ** (-3 / (f * t60));
  let ex = lp(noise(N / SR + .001, seed), 900 + bright * 9000); const c = Math.max(1, Math.round(N * pos)), D = new Float32Array(N);
  for (let i = 0; i < N; i++) D[i] = ex[i] - (i >= c ? ex[i - c] : 0);
  let k = 0, z = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) { const v = D[k]; o[i] = v; const y = rho * ((1 - s) * v + s * z); z = v; const q = ap * y + ax - ap * ay; ax = y; ay = q; D[k] = q; if (++k >= N) k = 0; }
  let r = o; for (const [bf, a] of body) r = sum(r, gain(bp(o, bf, 2.5), a));
  return norm(env(r, t => Math.min(1, (dur - t) / .03)));
}
const uke = (f, v = 1) => pluck(f, 1.1, { bright: .35 + v * .25, t60: 1.1, pos: .3, seed: 7, body: [[330, .9], [620, .5], [1150, .3]] });
const guitar = (f, d = 1.8, v = 1) => { const x = pluck(f, d, { bright: .55 + v * .3, t60: 2.6, pos: .12, seed: 5 }); return norm(env(x, t => 1 + .28 * Math.sin(TAU * 5.6 * t))); };
const harpsi = f => { const a = pluck(f, 1.5, { bright: 1, t60: 1.7, pos: .08, seed: 9, body: [[240, .3], [900, .35]] }), b = pluck(hz(f) * 2.003, 1.1, { bright: 1, t60: 1.1, pos: .1, seed: 11, body: [] }); return norm(hp(sum(a, gain(b, .4)), 160)); };
const pizz = f => norm(sum(pluck(f, .7, { bright: .22, t60: .38, pos: .25, seed: 4 }), env(osc('sin', hz(f), .4), t => .5 * Math.exp(-t / .09))));
const bass = (f, d = .7) => { f = hz(f); const a = pluck(f, d, { bright: .18, t60: 1.5, pos: .22, seed: 2, body: [[95, .8], [180, .4]] }), b = env(osc('sin', f, d), t => .75 * Math.min(1, t / .006) * Math.exp(-t / .5) * Math.min(1, (d - t) / .03)); return norm(drive(sum(lp(a, 1400), b), 1.5)); };
const synBass = (f, d) => { f = hz(f); const x = sum(osc('saw', f, d), gain(osc('sq', f * .5, d), .5), gain(osc('saw', f * 1.004, d), .6)); return norm(drive(env(lp(x, t => 170 + 1300 * Math.exp(-t / .09), 1.3), adsr(d, .004, .12, .7, .03)), 1.4)); };
const marimba = f => { f = hz(f); const k = Math.sqrt(440 / f); return norm(sum(modal([[f, 1, .38 * k], [f * 3.93, .28, .09 * k], [f * 9.3, .08, .03]], 1.1, .0015), env(lp(noise(.03, 5), 2200), dec(.006)))); };
const glock = (f, soft = 0) => { f = hz(f); return norm(modal([[f, 1, .75], [f * 2.756, .42 * (1 - soft * .6), .3], [f * 5.404, .2 * (1 - soft), .12], [f * 8.93, .08 * (1 - soft), .05], [f * 1.003, .5, .7]], 2.2, soft ? .004 : .0008)); };
const steel = f => { f = hz(f); return norm(env(sum(modal([[f, 1, .42], [f * 2.002, .62, .3], [f * 3.01, .3, .16], [f * 4.03, .14, .1], [f * 5.2, .06, .05]], 1.4, .003), gain(modal([[f * 1.006, 1, .35]], 1.4, .02), .4)), t => 1 + .12 * Math.sin(TAU * 6 * t))); };
function saws(f, d, { n = 6, det = 11, vib = .004, seed = 1 } = {}) {
  f = hz(f); const r = rng(seed), L = new Float32Array(secs(d)), R = new Float32Array(secs(d));
  for (let i = 0; i < n; i++) { const c = cents(det * (2 * i / Math.max(1, n - 1) - 1) + r() * 3), w = 4.8 + r() * 1.4, ph = r() * TAU, x = osc('saw', t => f * c * (1 + vib * Math.min(1, t * 2) * Math.sin(TAU * w * t + ph)), d, r()), p = (i / Math.max(1, n - 1)) * .8 + .1; for (let k = 0; k < x.length; k++) { L[k] += x[k] * Math.cos(p * Math.PI / 2); R[k] += x[k] * Math.sin(p * Math.PI / 2); } }
  return { L, R };
}
const both = (s, fn) => ({ L: fn(s.L), R: fn(s.R) });
const pad = (f, d, { fc = 1100, a = .5, r = .7 } = {}) => norm(both(saws(f, d + r, { n: 5, det: 14 }), x => env(lp(x, t => fc * (.7 + .3 * Math.sin(t * .9)), .8), adsr(d + r, a, .1, 1, r))));
const strings = (f, d, { a = .09, r = .18, fc = 3600 } = {}) => norm(both(saws(f, d + r, { n: 7, det: 13, vib: .005 }), x => env(sum(lp(x, fc), gain(bp(x, 480, 1.5), .5)), adsr(d + r, a, .08, .9, r))));
const spicc = f => norm(both(saws(f, .32, { n: 6, det: 10, vib: 0 }), x => env(lp(x, t => 700 + 3200 * Math.exp(-t / .05)), t => Math.min(1, t / .008) * Math.exp(-t / .085))));
const brass = (f, d, { fc = 3200, a = .045 } = {}) => norm(both(saws(f, d + .12, { n: 4, det: 6, vib: .003 }), x => drive(env(lp(x, t => 350 + fc * smooth(t, 0, a * 1.6) * (.65 + .35 * Math.exp(-t / .25)), .9), adsr(d + .12, a, .12, .82, .12)), 1.3)));
const organ = (f, d) => { f = hz(f); const h = [[.5, .5], [1, 1], [1.5, .25], [2, .6], [3, .3], [4, .3], [6, .12], [8, .1]]; return norm(env(sum(...h.map(([k, a], i) => gain(osc('sin', t => f * k * (1 + .0025 * Math.sin(TAU * 6.1 * t)), d + .06, i * .13), a))), adsr(d + .06, .012, .05, .9, .06))); };
const arp = f => { f = hz(f); const x = sum(osc('saw', f, .34), gain(osc('sq', f * 1.005, .34), .6)); return norm(env(lp(x, t => 500 + 5200 * Math.exp(-t / .07), 1.6), t => Math.min(1, t / .003) * Math.exp(-t / .12))); };

// Garis melodi satu suara (siulan, suling, theremin, biola, lead): nada saling meluncur
function line(notes, kind, dur) {
  const n = secs(dur), F = new Float32Array(n), A = new Float32Array(n), S = { whistle: [.028, .035, .09, 5.4, .011], flute: [.018, .025, .06, 5.1, .009], theremin: [.085, .09, .16, 6, .02], violin: [.03, .05, .09, 5.8, .013], kazoo: [.03, .02, .05, 6.2, .014], lead: [.022, .008, .12, 5.5, .007], bone: [.05, .03, .06, 5.2, .012] }[kind], [gl, at, rl, vr, vd] = S;
  let f = notes.length ? hz(notes[0].f) : 440, a = 0, ph = 0, on = 0, k = -1; const r = rng(17); let jit = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; while (k + 1 < notes.length && notes[k + 1].t <= t) { k++; on = t; if (a < .02) f = hz(notes[k].f) * (kind === 'theremin' ? .94 : .985); }
    const cur = notes[k], live = cur && t < cur.t + cur.d * .94;
    if (cur) { let tf = hz(cur.f); if (cur.to) tf *= 2 ** (cur.to / 12 * smooth(t, cur.t + cur.d * .15, cur.t + cur.d)); f += (tf - f) * (1 - Math.exp(-1 / (gl * SR))); }
    a += ((live ? cur.v ?? 1 : 0) - a) * (1 - Math.exp(-1 / ((live ? at : rl) * SR)));
    jit += (r() * 2 - 1 - jit) * .0008; ph += vr / SR; F[i] = f * (1 + vd * Math.min(1, Math.max(0, t - on - .12) * 4) * Math.sin(TAU * ph) + jit * .05); A[i] = a;
  }
  const H = (list) => { const o = new Float32Array(n), p = new Float64Array(list.length); for (let i = 0; i < n; i++) for (let j = 0; j < list.length; j++) { const fj = F[i] * list[j][0]; if (fj < 17000) o[i] += Math.sin(TAU * p[j]) * list[j][1]; p[j] += fj / SR; p[j] -= Math.floor(p[j]); } return o; };
  const breath = q => { const o = svf(noise(dur, 23), 'bp', t => F[Math.min(n - 1, Math.floor(t * SR))], q); return o; };
  let x;
  if (kind === 'whistle') x = sum(H([[1, 1], [2, .06], [3, .015]]), gain(breath(6), .22));
  else if (kind === 'flute') x = sum(H([[1, 1], [2, .42], [3, .2], [4, .07], [5, .03]]), gain(breath(3), .3));
  else if (kind === 'theremin') x = H([[1, 1], [2, .3], [3, .13], [4, .05]]);
  else if (kind === 'violin') { const s = H(Array.from({ length: 22 }, (_, i) => [i + 1, 1 / (i + 1) ** .9])); x = sum(gain(lp(s, 5200), .5), gain(bp(s, 290, 3), .7), gain(bp(s, 520, 3), .6), gain(bp(s, 1150, 2), .5), gain(bp(s, 2900, 2), .55)); }
  else if (kind === 'kazoo') { const s = osc('saw', F, dur); x = sum(bp(drive(s, 3), 900, 1.2), gain(bp(drive(s, 5), 2600, 2), .6)); }
  else if (kind === 'bone') { const s = sum(osc('saw', F, dur), gain(osc('saw', F.map(v => v * 1.003), dur), .6)); x = drive(lp(s, t => 260 + 1900 * A[Math.min(n - 1, Math.floor(t * SR))] ** 2, 1.4), 1.5); }
  else x = lp(sum(osc('saw', F, dur), gain(osc('saw', F.map(v => v * cents(9)), dur, .3), .8), gain(osc('sq', F.map(v => v * .5), dur), .35)), 3000, .9);
  for (let i = 0; i < n; i++) x[i] *= A[i];
  return norm(x);
}

// ---------- drum ----------
const kick = ({ f0 = 165, f1 = 48, tau = .13, k = 1.8 } = {}) => norm(drive(sum(env(osc('sin', t => f1 + (f0 - f1) * Math.exp(-t * 38), .5), dec(tau)), env(hp(noise(.02, 2), 1800), t => .5 * Math.exp(-t / .0025))), k));
const snare = (tone = 190, s = .11) => norm(drive(sum(env(osc('tri', t => tone * (1 + .6 * Math.exp(-t * 90)), .25), t => .8 * Math.exp(-t / .055)), env(hp(noise(.45, 6), 1500), t => .9 * Math.exp(-t / s))), 1.5));
const metalNoise = (d, s = 1) => sum(gain(noise(d, 30 + s), .8), ...[2057, 3110, 4139, 5437, 6170, 7411].map((f, i) => gain(osc('sq', f, d, i * .17), .22)));
const hat = (tau = .035) => norm(env(hp(metalNoise(tau * 7), 7600), dec(tau)));
const crash = (tau = .9) => norm(env(hp(metalNoise(2.8, 3), t => 2600 + 2500 * Math.exp(-t)), t => Math.min(1, t / .003) * Math.exp(-t / tau)));
const clap = () => norm(env(bp(noise(.4, 8), 1350, .9), t => (t < .011 ? dec(.004)(t) : t < .022 ? dec(.004)(t - .011) : dec(.075)(t - .022)))), rim = () => norm(modal([[1720, 1, .018], [2540, .6, .012], [480, .5, .02]], .12));
const shaker = (v = 1) => norm(env(bp(noise(.13, 12), 6800, 1.1), t => smooth(t, 0, .022) * Math.exp(-Math.max(0, t - .022) / (.022 * v + .008))));
const bongo = f => norm(sum(env(osc('sin', t => f * (1 + .3 * Math.exp(-t * 70)), .35), dec(.075)), env(bp(noise(.05, 14), f * 5, 1), t => .5 * Math.exp(-t / .006))));
const taiko = (f = 66) => norm(drive(sum(env(osc('sin', t => f * (1 + .9 * Math.exp(-t * 26)), 1.3), dec(.26)), env(osc('sin', t => f * 1.59 * (1 + .4 * Math.exp(-t * 30)), .8), t => .45 * Math.exp(-t / .13)), env(lp(noise(.3, 15), 900), t => .8 * Math.exp(-t / .035))), 1.9));
const sleigh = (seed = 1) => { const r = rng(seed); return norm(env(modal(Array.from({ length: 22 }, () => [4600 + r() * 7000, .3 + r() * .7, .03 + r() * .1]), .4, .002), t => Math.min(1, t / .006))); };
const tamb = () => norm(sum(gain(sleigh(4), .8), env(hp(noise(.16, 16), 6000), dec(.03))));
// Kendang: "dut" melengkung naik, "tak" tepukan tajam
const dut = () => norm(drive(env(osc('sin', t => 72 + 62 * smooth(t, .03, .17), .42), t => Math.min(1, t / .003) * Math.exp(-t / .15)), 1.7)), tak = () => norm(sum(env(osc('sin', t => 420 * (1 + .25 * Math.exp(-t * 80)), .2), dec(.035)), env(bp(noise(.09, 18), 2100, .9), t => .8 * Math.exp(-t / .012))));

// ---------- vokal kartun ----------
// Harmonik pita suara dikalikan resonansi rongga mulut (formant); napas lewat filter yang sama
const VOW = { a: [800, 1250, 2650, 3600, 4600], e: [520, 1900, 2600, 3600, 4600], i: [300, 2350, 3050, 3700, 4700], o: [490, 860, 2500, 3500, 4500], u: [330, 760, 2300, 3400, 4400], x: [500, 1450, 2500, 3500, 4500], n: [280, 1700, 2500, 3300, 4300] };
const vowel = (a, b, t) => VOW[a].map((v, i) => mix(v, VOW[b][i], t));
function voice(dur, { f0, vow, amp, breath = () => .04, rough = 0, tilt = 1.15, size = 1.12, seed = 1 }) {
  const n = secs(dur), o = new Float32Array(n), r = rng(seed), B = [90, 110, 160, 230, 300], K = 64, ph = new Float64Array(K), g0 = new Float32Array(K), g1 = new Float32Array(K);
  let jit = 0, shim = 0, rp = 0, first = true;
  for (let i = 0; i < n; i += 64) {
    const t = i / SR, f = f0(t), F = vow(t); jit += (r() * 2 - 1 - jit) * .25; shim += (r() * 2 - 1 - shim) * .2;
    const fj = f * (1 + jit * .018 * (1 + rough * 2)); g0.set(g1);
    for (let k = 0; k < K; k++) { const h = fj * (k + 1); let H = h > 15000 ? 0 : (k + 1) ** -tilt; if (H) for (let j = 0; j < 5; j++) { const c = F[j] * size, d = c * c - h * h; H *= c * c / Math.sqrt(d * d + (B[j] * (1 + rough * .8) * h) ** 2); } g1[k] = H * (1 + shim * .25); }
    if (first) { g0.set(g1); first = false; }
    for (let s = 0; s < 64 && i + s < n; s++) { const u = s / 64; let v = 0; for (let k = 0; k < K; k++) { const g = g0[k] + (g1[k] - g0[k]) * u; if (g > 1e-5) v += Math.sin(TAU * ph[k]) * g; ph[k] += fj * (k + 1) / SR; ph[k] -= Math.floor(ph[k]); } rp += (62 + jit * 20) / SR; o[i + s] = v * amp(t) * (1 - rough * (.5 + .5 * Math.sin(TAU * rp))); }
  }
  const nz = noise(dur, seed + 50); let br = new Float32Array(n);
  for (let j = 0; j < 4; j++) br = sum(br, gain(svf(nz, 'bp', t => vow(t)[j] * size, 5), [1, .8, .7, .6][j]));
  const pk = peak(o); for (let i = 0; i < n; i++) o[i] = o[i] / pk + br[i] * breath(i / SR) * 1.6;
  return norm(rough ? drive(o, 1 + rough * 2.2) : o);
}
// Rangkaian suku kata: [mulai, lama, f awal, f akhir, bunyi awal, vokal, keras]
function syllables(dur, list, opt = {}) {
  const cur = t => list.find(s => t >= s[0] - .06 && t < s[0] + s[1]) || null;
  return voice(dur, { tilt: 1.2, ...opt,
    f0: t => { const s = cur(t) || list[0], u = clamp((t - s[0]) / s[1], 0, 1); return mix(s[2], s[3], u) * (1 + .012 * Math.sin(TAU * 6 * t)); },
    vow: t => { const s = cur(t); if (!s) return VOW.x; const u = (t - s[0]) / s[1]; return s[4] === 'h' ? VOW[s[5]] : vowel({ n: 'n', w: 'u', y: 'i' }[s[4]] || s[5], s[5], smooth(u, .05, .38)); },
    amp: t => { const s = cur(t); if (!s) return 0; const u = t - s[0]; return s[6] * smooth(u, 0, s[4] === 'h' ? .035 : .018) * (1 - smooth(u, s[1] * .55, s[1])); },
    breath: t => { const s = cur(t); if (!s) return 0; const u = t - s[0]; return (s[4] === 'h' ? .5 * smooth(u, -.06, -.015) * (1 - smooth(u, .0, .06)) : 0) * s[6] + .04 * (u > 0 ? s[6] * (1 - u / s[1]) : 0); } });
}
const scream = (dur, fa, fb, { rough = .5, seed = 1, from = 'x', to = 'a', wob = .02 } = {}) => voice(dur, { rough, seed, tilt: .75, size: 1.15, f0: t => mix(fa, fb, smooth(t, dur * .25, dur)) * (.62 + .38 * smooth(t, 0, .1)) * (1 + wob * Math.sin(TAU * 7 * t)), vow: t => vowel(from, to, smooth(t, 0, .13)), amp: t => smooth(t, 0, .035) * (1 - smooth(t, dur * .72, dur)), breath: () => .12 });

// ---------- ruang & hasil akhir ----------
const stereo = dur => ({ L: new Float32Array(secs(dur)), R: new Float32Array(secs(dur)) });
function put(b, x, at, g = 1, pan = 0, wrap = false) {
  const n = b.L.length, d = Math.round(at * SR), l = Math.cos((pan + 1) * Math.PI / 4) * 1.414 * g, r = Math.sin((pan + 1) * Math.PI / 4) * 1.414 * g, A = x.L || x, B = x.R || x;
  for (let i = 0; i < A.length; i++) { let k = i + d; if (wrap) k = ((k % n) + n) % n; else if (k < 0 || k >= n) continue; b.L[k] += A[i] * l; b.R[k] += B[i] * r; }
  return b;
}
function reverb(b, { t60 = 1.6, damp = 4500, pre = .012, size = 1, low = 180 } = {}) {
  const D = [1031, 1327, 1523, 1777, 1987, 2243, 2459, 2713].map(d => Math.round(d * size)), Q = D.map(d => new Float32Array(d)), P = D.map(() => 0), z = D.map(() => 0), G = D.map(d => 10 ** (-3 * d / SR / t60)), a = Math.exp(-TAU * damp / SR);
  const diff = x => { for (const d of [142, 379, 107, 277]) { const q = new Float32Array(d); let p = 0; const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const v = q[p], y = v - .62 * x[i]; q[p] = x[i] + .62 * y; o[i] = y; if (++p >= d) p = 0; } x = o; } return x; };
  const l = diff(hp(b.L, low)), r = diff(hp(b.R, low)), n = l.length, o = { L: new Float32Array(n), R: new Float32Array(n) }, dl = secs(pre), y = new Float64Array(8);
  for (let i = 0; i < n; i++) {
    let s = 0; for (let j = 0; j < 8; j++) { z[j] = Q[j][P[j]] * (1 - a) + z[j] * a; y[j] = z[j] * G[j]; s += y[j]; } s *= .25;
    const il = i >= dl ? l[i - dl] : 0, ir = i >= dl ? r[i - dl] : 0;
    for (let j = 0; j < 8; j++) { Q[j][P[j]] = (j & 1 ? ir : il) + y[j] - s; if (++P[j] >= D[j]) P[j] = 0; }
    o.L[i] = (y[0] - y[2] + y[4] - y[6]) * .5 + (y[1] - y[5]) * .15; o.R[i] = (y[1] - y[3] + y[5] - y[7]) * .5 + (y[0] - y[4]) * .15;
  }
  return o;
}
const blend = (a, b, g) => { for (let i = 0; i < a.L.length; i++) { a.L[i] += b.L[i] * g; a.R[i] += b.R[i] * g; } return a; };
// Kenyaringan ala BS.1770 (LUFS), dengan jendela pendek supaya cocok untuk efek singkat
function lufs(b, win = .4) {
  const kw = x => { let o = hp(x, 38, .5), s = hp(x, 1500, .707); return sum(hp(o, 20), gain(hp(s, 60), .58)); };
  const l = kw(b.L), r = kw(b.R), w = Math.min(l.length, secs(win)), hop = Math.max(1, w >> 2), e = [];
  for (let i = 0; i + w <= l.length; i += hop) { let s = 0; for (let k = i; k < i + w; k += 2) s += l[k] * l[k] + r[k] * r[k]; e.push(s / (w / 2)); }
  const db = v => -.691 + 10 * Math.log10(v + 1e-12); let g = e.filter(v => db(v) > -70); const m = v => v.reduce((a, c) => a + c, 0) / Math.max(1, v.length); g = g.filter(v => db(v) > db(m(g)) - 10);
  return { all: db(m(g)), max: db(Math.max(...e, 1e-12)) };
}
// Limiter dengan pandangan ke depan 3 ms
function limit(b, ceil = .84) {
  const n = b.L.length, la = secs(.003), need = new Float32Array(n), rel = Math.exp(-1 / (.09 * SR)); let g = 1;
  for (let i = 0; i < n; i++) need[i] = Math.min(1, ceil / Math.max(ceil, Math.abs(b.L[i]), Math.abs(b.R[i])));
  const q = new Int32Array(n); let h = 0, t = 0, avg = 1; const ka = 1 - Math.exp(-1 / (.0009 * SR));
  for (let i = 0; i < n + la; i++) {
    if (i < n) { while (t > h && need[q[t - 1]] >= need[i]) t--; q[t++] = i; }
    const k = i - la; if (k < 0) continue; while (q[h] < k) h++;
    const m = need[q[h]]; g = m < g ? m : m + (g - m) * rel; avg += (g - avg) * ka; const a = Math.min(avg, need[k]); b.L[k] *= a; b.R[k] *= a;
  }
  return b;
}
// target: LUFS. loud 'max' untuk efek singkat, 'all' untuk musik
function master(b, target, loud = 'max', ceil = .84) { b = { L: hp(b.L, 28), R: hp(b.R, 28) }; for (let k = 0; k < 3; k++) { const g = 10 ** ((target - lufs(b)[loud]) / 20); b = { L: gain(b.L, g), R: gain(b.R, g) }; limit(b, ceil); } return b; }
const fadeEnds = (b, a = .001, r = .02) => { const n = b.L.length, d = n / SR; return both(b, x => env(x, t => Math.min(1, t / a) * Math.min(1, (d - t) / r))); };
// Lagu berputar: proses dua kali lipat lalu ambil putaran kedua, jadi ekor gema menyambung mulus
const looped = (b, fx) => { const n = b.L.length, two = both(b, x => { const o = new Float32Array(n * 2); o.set(x); o.set(x, n); return o; }); return both(fx(two), x => x.slice(n)); };
function wav(b) {
  const n = b.L.length, u = Buffer.alloc(44 + n * 4), r = rng(99); u.write('RIFF', 0); u.writeUInt32LE(36 + n * 4, 4); u.write('WAVEfmt ', 8); u.writeUInt32LE(16, 16); u.writeUInt16LE(1, 20); u.writeUInt16LE(2, 22); u.writeUInt32LE(SR, 24); u.writeUInt32LE(SR * 4, 28); u.writeUInt16LE(4, 32); u.writeUInt16LE(16, 34); u.write('data', 36); u.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { u.writeInt16LE(clamp(Math.round(b.L[i] * 32767 + r() - r()), -32768, 32767), 44 + i * 4); u.writeInt16LE(clamp(Math.round(b.R[i] * 32767 + r() - r()), -32768, 32767), 46 + i * 4); }
  return u;
}
module.exports = { SR, TAU, secs, rng, midi, mhz, hz, clamp, mix, smooth, make, noise, env, gain, drive, peak, norm, sum, later, dec, adsr, svf, lp, hp, bp, osc, cents, modal, pluck, uke, guitar, harpsi, pizz, bass, synBass, marimba, glock, steel, saws, both, pad, strings, spicc, brass, organ, arp, line, kick, snare, metalNoise, hat, crash, clap, rim, shaker, bongo, taiko, sleigh, tamb, dut, tak, VOW, vowel, voice, syllables, scream, stereo, put, reverb, blend, lufs, limit, master, fadeEnds, looped, wav };
