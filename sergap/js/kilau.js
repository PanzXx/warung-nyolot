// Efek skin senjata di arena: peluru, kena, tembok, tumbang, dan suaranya. Bahan gambarnya di panggung.js, bentuk senjatanya di bentuk.js.
// Tingkat: 2 Arus Dalam, 3 Raja Petir, 4 Phoenix. Hanya rupa dan bunyi, tidak pernah mengubah luka.
const Kilau = (() => {
  const P = Panggung, rnd = (a, b) => a + Math.random() * (b - a), W = { 2: [.12, .95, .70], 3: [.50, .80, 1], 4: [1, .42, .07] }, bnyk = n => Math.max(1, Math.round(n * [.45, .8, 1][P.tk]));
  const nyala = (x, y, z, w, k, e) => { const q = P.kilat; q.x = x; q.y = y; q.z = z; q.w = w; q.k = k; q.e = e; };
  const api = (x, y, z, o = {}) => P.sebutir(8, x, y, z, { vx: o.vx || 0, vy: o.vy === undefined ? rnd(.5, 1.6) : o.vy, vz: o.vz || 0, s: o.s || .26, t: o.t === undefined ? .06 : o.t, w: W[4], a: .95, u: o.u || rnd(.3, .6), d: o.d === undefined ? 2 : o.d, r: rnd(-.35, .35), vr: 0 });
  const bulu = (x, y, z, v = 2) => P.sebutir(9, x, y, z, { vx: rnd(-v, v), vy: rnd(.8, 1.4) * v, vz: rnd(-v, v), s: rnd(.16, .3), t: rnd(.12, .2), w: [1, .34, .05], u: rnd(.9, 1.7), g: 2.6, d: 1.7, vr: rnd(-4, 4) });
  const bara = (x, y, z, n, v = 3) => { for (let i = 0; i < n; i++) P.sebutir(6, x, y, z, { vx: rnd(-v, v), vy: rnd(.3, 1.3) * v, vz: rnd(-v, v), s: rnd(.018, .04), t: .006, w: [1, .6, .18], u: rnd(.5, 1.2), g: 3, d: 1.4 }); };
  const beling = (x, y, z, w, n, d) => { for (let i = 0; i < n; i++) { const m = Bentuk.satuan(); m[9] = x; m[10] = y; m[11] = z; P.serpih(m, [rnd(.015, .035), rnd(.04, .10), .012], w, [-d[0] * 3 + rnd(-3, 3), rnd(1, 5), -d[2] * 3 + rnd(-3, 3)], { u: rnd(.5, .9), b: .002, gl: 1.3 }); } };

  // a, b = awal dan akhir. ke = nomor butir dalam satu tembakan
  function peluru(tk, a, b, s, ke) {
    const w = W[tk]; if (tk === 2) { P.peluru(a, b, [.25, 1, .78], s.teropong ? 420 : 250, s.teropong ? .10 : .05, 2); return; }
    if (tk === 3) { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); P.petir(a, b, { l: s.teropong ? .24 : .11, w, s: s.teropong ? .11 : .055, am: Math.min(.5, .05 + l * .012), n: Math.min(14, 5 + Math.floor(l / 3)) }); if (s.teropong) P.petir(a, b, { l: .15, w: [.3, .5, 1], s: .05, am: .5, n: 12 }); return; }
    P.peluru(a, b, [1, .72, .28], s.teropong ? 380 : 210, s.teropong ? .11 : .055, 4); const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, n = bnyk(s.teropong ? 14 : ke < 2 ? 4 : 2); for (let i = 0; i < n; i++) { const u = rnd(.6, Math.min(l, 22)) / l; api(a[0] + d[0] * u, a[1] + d[1] * u, a[2] + d[2] * u, { s: rnd(.08, .2), u: rnd(.18, .42), vy: rnd(.2, .8) }); }
  }
  function kena(tk, x, y, z, d, kepala) {
    const w = W[tk]; if (tk === 2) { P.percik(x, y, z, [-d[0], .2, -d[2]], kepala ? 16 : 9, w, 7); beling(x, y, z, w, kepala ? 5 : 2, d); nyala(x, y, z, w, 1.2, 14); return; }
    if (tk === 3) { P.percik(x, y, z, [-d[0], .2, -d[2]], kepala ? 18 : 10, [.65, .88, 1], 9); for (let i = 0; i < bnyk(kepala ? 5 : 3); i++) P.petir([x, y, z], [x + rnd(-.8, .8), y + rnd(-.7, .8), z + rnd(-.8, .8)], { l: rnd(.1, .22), s: .035, am: .12, n: 5 }); nyala(x, y, z, w, 2.4, 13); return; }
    for (let i = 0; i < bnyk(kepala ? 9 : 5); i++) api(x + rnd(-.16, .16), y + rnd(-.2, .16), z + rnd(-.16, .16), { s: rnd(.22, .46), vx: -d[0] * 1.2 + rnd(-.8, .8), vz: -d[2] * 1.2 + rnd(-.8, .8) }); bara(x, y, z, bnyk(kepala ? 12 : 6), 3.4); for (let i = 0; i < (kepala ? 3 : 1); i++) bulu(x, y, z, 1.8); nyala(x, y, z, [1, .5, .15], 2.6, 9);
  }
  function tembok(tk, h) { const w = W[tk], n = h.n; if (tk === 2) { P.percik(h.x, h.y, h.z, n, 5, w, 5); return; } if (tk === 3) { P.percik(h.x, h.y, h.z, n, 5, [.65, .88, 1], 6); for (let i = 0; i < 2; i++) P.petir([h.x, h.y, h.z], [h.x + n[0] * .1 + rnd(-.5, .5) * (1 - Math.abs(n[0])), h.y + n[1] * .1 + rnd(-.5, .5) * (1 - Math.abs(n[1])), h.z + n[2] * .1 + rnd(-.5, .5) * (1 - Math.abs(n[2]))], { l: .13, s: .022, am: .06, n: 4 }); return; } for (let i = 0; i < bnyk(3); i++) api(h.x + n[0] * .06, h.y + n[1] * .06, h.z + n[2] * .06, { s: rnd(.14, .28), vx: n[0], vz: n[2], u: rnd(.25, .6) }); bara(h.x + n[0] * .05, h.y + n[1] * .05, h.z + n[2] * .05, bnyk(3), 1.8); }
  // p = yang tumbang. Hasil: warna untuk pecahan tubuhnya
  function tumbang(tk, p) {
    const { x, y, z } = p, w = W[tk]; if (tk === 2) { P.percik(x, y + 1, z, [0, 1, 0], 26, w, 9); beling(x, y + 1, z, w, 9, [0, 0, 0]); nyala(x, y + 1.2, z, w, 3, 6); }
    else if (tk === 3) { const at = [x + rnd(-2.5, 2.5), y + 17, z + rnd(-2.5, 2.5)], k = [x, y + .1, z]; P.petir(at, k, { l: .55, s: .30, am: 1.0, n: 13 }); P.petir(at, k, { l: .40, s: .14, am: 1.7, n: 12, w: [.35, .55, 1] }); for (let i = 0; i < bnyk(5); i++) { const t = rnd(.15, .7); P.petir([x + (at[0] - x) * t, y + 17 * t, z + (at[2] - z) * t], [x + rnd(-4, 4), y + 17 * t - rnd(1, 4), z + rnd(-4, 4)], { l: rnd(.2, .45), s: .08, am: .5, n: 6 }); } for (let i = 0; i < bnyk(6); i++) { const a = rnd(0, 6.28), r = rnd(1.2, 2.8); P.petir([x, y + .12, z], [x + Math.cos(a) * r, y + .06, z + Math.sin(a) * r], { l: rnd(.3, .7), s: .06, am: .25, n: 6 }); } P.percik(x, y + .6, z, [0, 1, 0], 34, [.7, .9, 1], 12); P.bekas(x, y + .01, z, [0, 1, 0], 1.6, [.12, .12, .14]); nyala(x, y + 2, z, w, 9, 5); }
    else if (tk === 4) { P.terbangkan(x, y + 1.0, z, { s: 3.6 }); for (let i = 0; i < bnyk(26); i++) { const a = rnd(0, 6.28), r = rnd(0, .55); api(x + Math.cos(a) * r, y + rnd(.05, 1.5), z + Math.sin(a) * r, { s: rnd(.4, .95), t: .12, vy: rnd(1.2, 3.8), u: rnd(.45, 1.1), d: .8 }); } for (let i = 0; i < bnyk(14); i++) bulu(x + rnd(-.3, .3), y + rnd(.8, 1.8), z + rnd(-.3, .3), 2.6); bara(x, y + 1, z, bnyk(26), 4.5); P.bekas(x, y + .01, z, [0, 1, 0], 1.5, [.16, .09, .06]); nyala(x, y + 1.6, z, [1, .5, .14], 8, 2.6); }
    return { w, gl: tk === 2 ? .5 : 1 };
  }

  // ---------- suara buatan: tidak ada rekaman, jadi tidak ada yang perlu diunduh ----------
  const desis = ac => { if (!desis.b) { desis.b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = desis.b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = desis.b; s.loop = true; return s; };
  const garis = (p, t0, A) => { p.setValueAtTime(A[0][1], t0 + A[0][0]); for (const [t, v] of A.slice(1)) p.exponentialRampToValueAtTime(Math.max(.0001, v), t0 + t); };
  const bunyi = {
    kobar(ac, o, t, l = .8) { const n = desis(ac), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = .7; garis(f.frequency, t, [[0, 220], [l * .3, 1250], [l, 160]]); garis(g.gain, t, [[0, .001], [l * .16, .8], [l, .001]]); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + l); },
    pekik(ac, o, t, l = .95) { for (const [k, v, ty] of [[1, .16, 'sawtooth'], [1.505, .09, 'triangle'], [2.01, .05, 'sawtooth']]) { const s = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); s.type = ty; garis(s.frequency, t, [[0, 760 * k], [l * .13, 2050 * k], [l * .45, 1720 * k], [l, 880 * k]]); m.frequency.value = 31; mg.gain.value = 95 * k; m.connect(mg); mg.connect(s.frequency); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = .8; garis(g.gain, t, [[0, .001], [l * .08, v], [l * .5, v * .8], [l, .001]]); s.connect(f); f.connect(g); g.connect(o); s.start(t); m.start(t); s.stop(t + l); m.stop(t + l); } bunyi.kobar(ac, o, t, l); },
    petir(ac, o, t) { const n = desis(ac), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; garis(f.frequency, t, [[0, 9000], [.07, 3200], [1.3, 80]]); garis(g.gain, t, [[0, 1.1], [.05, .35], [.09, .9], [.2, .4], [1.35, .001]]); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 1.4); bunyi.setrum(ac, o, t); },
    setrum(ac, o, t, v = .22) { const s = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(); s.type = 'sawtooth'; m.type = 'square'; m.frequency.value = 97; mg.gain.value = 420; m.connect(mg); mg.connect(s.frequency); garis(s.frequency, t, [[0, 2400], [.13, 190]]); garis(g.gain, t, [[0, v], [.15, .001]]); s.connect(g); g.connect(o); s.start(t); m.start(t); s.stop(t + .16); m.stop(t + .16); },
    denting(ac, o, t) { for (const [k, v, d] of [[1, .13, 0], [1.5, .09, .03], [2.02, .06, .05]]) { const s = ac.createOscillator(), g = ac.createGain(); s.frequency.value = 880 * k; garis(g.gain, t + d, [[0, v], [.5, .001]]); s.connect(g); g.connect(o); s.start(t + d); s.stop(t + d + .52); } }
  };
  const main = (n, v = 1, tempat = null, tunda = 0) => Sfx.buatan((ac, o, t) => bunyi[n](ac, o, t + tunda), v, tempat);
  const dor = (tk, tempat) => { if (tk === 2) main('setrum', .22, tempat); else if (tk === 3) main('setrum', .75, tempat); else if (tk === 4) main('kobar', .5, tempat); };
  const tumbangBunyi = (tk, t) => { if (tk === 2) main('denting', .9, t); else if (tk === 3) main('petir', 1, t); else if (tk === 4) main('pekik', 1, t); };
  return { W, peluru, kena, tembok, tumbang, main, dor, tumbangBunyi };
})();
