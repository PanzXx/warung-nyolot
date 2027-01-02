// Pijakan kaki dan bobot anggota badan. Hanya gambar, tidak pernah dibaca simulasi.
// Pijakan: selama berdiri, telapak menempel di lantai. Kalau badannya sudah bergeser cukup jauh, kaki itu diangkat dan melangkah ke tempat barunya, bergantian; kalau terdorong kencang, kakinya terseret.
// Kuda-kuda: waktu memukul badan merendah dan kaki depan maju sejauh pukulannya. Bobot: tangan dan senjata menyusul badan dengan pegas, lemas waktu kena pukul.
const Kaki = (() => {
  const { sin, cos, max, min, abs, hypot, sqrt, exp, ceil, PI } = Math, { IX, SUDUT } = Gerak, { ST, LIST } = Laga, jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rapi = a => a - Math.round(a / (2 * PI)) * 2 * PI;
  const BERPIJAK = new Set([ST.DIAM, ST.JURUS, ST.TAHAN, ST.KENA, ST.GOYAH, ST.SEGEL, ST.ISI, ST.MENANG, ST.BANGKIT, ST.KUNCI]), kaki = () => ({ on: 0, x: 0, z: 0, a: 0, t: -1, n: 8, h: 0, fx: 0, fz: 0, fa: 0, ex: 0, ez: 0, ea: 0, ly: 0 });
  const V0 = L => hypot(L.vx, L.vz), PJ = .842, OUT = [0, 0, 0, 0];

  // Dipanggil sebelum tulang dihitung: menyiapkan L.pijak untuk js/tulang.js
  function siap(V, v, L, e, reset) {
    const K = V.kk || (V.kk = { d: [kaki(), kaki()], lagi: 0 }); if (reset) { K.d = [kaki(), kaki()]; } const f = V.f, un = f && f.un; K.on = !V.paksa && !un && BERPIJAK.has(V.st) && L.y < .03 && abs(v[IX.rot]) < 4 && abs(V.putar || 0) < .1 && V.an !== 'lari'; K.e = e; K.sd = V.sd; K.cepat = V.st === ST.JURUS || V.st === ST.KENA || V.st === ST.GOYAH; L.pijak = K;
  }
  // m = 1 kaki kanan, -1 kiri. x z = letak telapak di ruang badan (sebelum dikali tg), fy = tinggi telapak pose. Hasil: x, z, tambahan tinggi, tambahan arah telapak
  function letak(L, m, x, z, fy, ox, tg) {
    const K = L.pijak, q = K.d[m > 0 ? 0 : 1], o = K.d[m > 0 ? 1 : 0], e = K.e, hx = L.hx, hz = L.hz, wx = L.x + hx * (ox + x * tg) - hz * z * tg, wz = L.z + hz * (ox + x * tg) + hx * z * tg; let ly = 0;
    if (K.on && fy < 10) {
      if (!q.on) { q.on = 1; q.x = wx + q.ex; q.z = wz + q.ez; q.a = K.sd + q.ea; q.t = -1; } let s = hypot(q.x - wx, q.z - wz); if (s > 1.2) { q.x = wx; q.z = wz; q.a = K.sd; q.t = -1; s = 0; } const da = abs(rapi(K.sd - q.a)); K.lagi = K.cepat || V0(L) > .6 ? 0 : K.lagi + e; const lim = K.cepat ? .13 : K.lagi > 26 ? .035 : .10;
      if (q.t < 0 && e > 0 && (s > lim || da > .55) && (o.t < 0 || o.t / o.n > .55 || s > .34)) { q.t = 0; q.fx = q.x; q.fz = q.z; q.fa = q.a; q.n = K.cepat ? 6 : 10; q.h = min(.13, .045 + s * .22); }
      if (q.t >= 0) { q.t += e; const u = min(1, q.t / q.n), g = u * u * (3 - 2 * u); q.x = q.fx + (wx - q.fx) * g; q.z = q.fz + (wz - q.fz) * g; q.a = q.fa + rapi(K.sd - q.fa) * g; ly = sin(PI * u) * q.h; if (u >= 1) q.t = -1; }
      s = hypot(q.x - wx, q.z - wz); if (s > .38) { const k = .38 / s; q.x = wx + (q.x - wx) * k; q.z = wz + (q.z - wz) * k; } q.ex = q.x - wx; q.ez = q.z - wz; q.ea = rapi(q.a - K.sd);
    } else { q.on = 0; q.t = -1; const k = exp(-.24 * e); q.ex *= k; q.ez *= k; q.ea *= k; }
    OUT[0] = x + (q.ex * hx + q.ez * hz) / tg; OUT[1] = z + (-q.ex * hz + q.ez * hx) / tg; OUT[2] = ly / tg; OUT[3] = jepit(q.ea, -.8, .8); return OUT;
  }

  // Kuda-kuda menurut pukulannya: mundur sedikit waktu ancang-ancang, lalu badan merendah dan kaki depan menerjang. v diubah langsung
  function kuda(V, v, m) {
    const c = IX, tanah = v[c.fy] < 10 && v[c.by] < 10, f = V.f; if (V.st === ST.JURUS && m && m.b && m.b.length && V.y < 4 && !(f && f.un) && !m.ud) {
      const S = Gerak.sifat(V.id, V.an, m), t = V.t; let si = 0, pk = 0, td = 0; for (const h of S) { const q = t - h.a; if (q < -10 || q > 22) continue; const b = 1 + h.br * .18; si = max(si, halus(-10, -3.4, q) * (1 - halus(-2.2, .4, q))); const p = halus(-2.6, 1.2, q) * (1 - halus(6, 21, q)) * b; if (h.l[0] === 'K') td = max(td, p); else pk = max(pk, p * (h.jenis === 'hantam' ? 1.15 : h.jenis === 'angkat' ? .8 : 1)); }
      if (tanah) { const g = V.id === 'rn' ? .74 : V.id === 'kp' ? .85 : 1; v[c.px] += (-8 * si + 10 * pk) * g; v[c.py] += (-7 * si - 8 * pk) * g; v[c.fx] += (-3 * si + 17 * pk) * g; v[c.bx] -= (6 * si + 9 * pk) * g; } else if (td) v[c.py] -= 2.5 * td; }
    // kaki tidak boleh melar: makin lebar kuda-kudanya, makin rendah pinggulnya
    if (V.y < 4 && abs(v[c.rot]) < 4) { let sp = 0; if (v[c.fy] < 10) sp = max(sp, abs(v[c.fx] - v[c.px])); if (v[c.by] < 10) sp = max(sp, abs(v[c.bx] - v[c.px])); sp = min(sp * .01, .74); const mx = (sqrt(PJ * PJ - sp * sp) + .165) / .0109; if (v[c.py] > mx) v[c.py] = mx; }
  }

  // Kaki tidak pernah melar: kalau tendangannya lebih jauh dari panjang kaki, pinggulnya yang ikut maju dan naik
  function jangkau(V, v) {
    if (V.id === 'kr') return; const c = IX, R = .832; for (let n = 0; n < 5; n++) for (const [x, y] of v[c.fy] > v[c.by] ? [['fx', 'fy'], ['bx', 'by']] : [['bx', 'by'], ['fx', 'fy']]) { const dx = (v[c[x]] - v[c.px]) * .01, dy = (v[c[y]] - v[c.py]) * .0109 + .135, d = hypot(dx, dy, .05); if (d > R) { const k = (d - R) / d; v[c.px] += dx * k * 100; v[c.py] += dy * k / .0109; } }
  }

  // Pegas tangan dan senjata. [kolom, laju, redam]; makin ke ujung makin terlambat
  const KOL = [['ra', 1, 1], ['rr', 1.1, 1.1], ['wa', .86, .92], ['sa', .94, 1], ['sr', 1.05, 1.1], ['wb', .84, .92], ['px', .95, 1.3], ['py', .95, 1.3]].map(([n, w, z]) => [IX[n], w, z, SUDUT.includes(IX[n])]);
  function bobot(V, v, e, reset) {
    const P = V.bb || (V.bb = { q: new Float64Array(KOL.length), k: new Float64Array(KOL.length), w: 30, z: .7 }); const st = V.st, un = V.f && V.f.un, [w, z] = un || V.paksa ? [46, .82] : st === ST.JURUS ? [50, .74] : st === ST.KENA || st === ST.GOYAH ? [17, .40] : st === ST.TERBANG || st === ST.KO || st === ST.KUNCI ? [13, .36] : st === ST.TAHAN || st === ST.SEGEL ? [40, .72] : V.an === 'lari' ? [24, .62] : [21, .60], j = 1 - exp(-.30 * e); P.w += (w - P.w) * (w > P.w ? 1 - exp(-.7 * e) : j); P.z += (z - P.z) * j;
    if (reset) { KOL.forEach((k, i) => { P.q[i] = v[k[0]]; P.k[i] = 0; }); return; } const c = e / 60, n = max(1, ceil(c * 150)), h = min(.04, c) / n;
    KOL.forEach(([o, kw, kz, sud], i) => { const mau = v[o]; if (sud) { const d = mau - P.q[i]; if (abs(d) > 200) P.q[i] += Math.round(d / 360) * 360; } const badan = i > 5, W = (badan ? max(34, P.w) : P.w) * kw, Z = (badan ? .95 : P.z * kz); for (let s = 0; s < n; s++) { P.k[i] += ((mau - P.q[i]) * W * W - P.k[i] * 2 * Z * W) * h; P.q[i] += P.k[i] * h; } const bt = sud ? 75 : badan ? 16 : .5; if (abs(P.q[i] - mau) > bt) { P.q[i] = mau + bt * Math.sign(P.q[i] - mau); P.k[i] *= .5; } v[o] = P.q[i]; });
  }
  // Tersentak: dua tangan terlempar waktu badannya kena pukul. n = sekeras apa (1 biasa)
  function kejut(V, n) { const P = V.bb; if (!P) return; const s = (Math.random() - .5) * 2; P.k[0] += (520 + 240 * s) * n; P.k[2] += (620 - 300 * s) * n; P.k[3] += (560 - 260 * s) * n; P.k[5] += (640 + 300 * s) * n; P.k[1] += 3.2 * n; P.k[4] += 3.2 * n; P.k[7] -= 70 * n; }
  // Mendarat: dua tangan jatuh mengikuti berat badan, lalu naik lagi
  function jatuh(V, n) { const P = V.bb; if (!P) return; P.k[0] -= 400 * n; P.k[2] -= 300 * n; P.k[3] -= 380 * n; P.k[5] -= 320 * n; }
  return { siap, letak, kuda, jangkau, bobot, kejut, jatuh, PJ };
})();
