// Punggung: tujuh ruas dari pinggul sampai kepala. Pose memberi arah dasarnya, lalu ruas-ruas itu melengkung, memuntir, dan miring menurut apa yang sedang dilakukan badan:
// ancang-ancang dan hentakan pukulan, tersentak waktu kena, melipat waktu mendarat, condong waktu berbelok, bernapas waktu diam. Tiap ruas memakai pegas; makin ke atas makin lambat menyusul, jadi kepala selalu tertinggal sedikit lalu terayun.
// Hanya gambar: tidak pernah dibaca simulasi. Hasilnya R[ruas * 3] = condong (derajat, plus = ke depan), miring (radian, plus = ke kanan), putar (radian, minus = bahu kanan maju).
const Punggung = (() => {
  const { sin, cos, max, min, abs, exp, ceil, PI } = Math, IX = Gerak.IX, RAD = PI / 180, jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, NR = 8;
  const RUAS = [0, 19, 1, 20, 2, 21, 23, 3], PANJANG = [.065, .055, .09, .09, .105, .115, .1];
  // seberapa besar tiap ruas mengikuti condong pose, lipatan, puntiran, dan miring
  const LA = [.60, .80, .98, 1.10, 1.17, 1.20], LB = [-.40, -.12, .25, .72, 1.18, 1.55], BK = [-.60, -.28, .18, .70, 1.08, 1.25], PU = [0, .10, .30, .56, .84, 1.12], LIPAT = [-.34, .02, .42, .82, 1.10, 1.28, 1.02, .46], PUNTIR = [.34, .40, .50, .68, .88, 1.04, .62, .10], MIRING = [.14, .34, .62, .88, 1.02, 1.02, .78, .36];
  const W0 = [40, 37, 34, 31, 28.5, 26, 23, 20.5]; // laju pegas (radian per detik)
  // Arah dasar dari angka pose saja
  function dasar(v, L, R) {
    const c = n => v[IX[n]], la = c('la'), lb = c('lb'), kp = c('kp'), pl = c('pl'), tw = c('tw'), dt = c('dt'), lr = 1 - (.85 + (L.lari ? .15 * L.lari.k : 0)) * (L.lurus || 0), bk = jepit((79 - c('py')) * .46, 0, 17), yp = -(.26 * lr + tw * .28), yc = -(.36 * lr + tw * .86), sw = -tw * .1 * (dt + .3), hd = la + lb + kp, yh = L.toleh || 0;
    for (let i = 0; i < 6; i++) { R[i * 3] = la * LA[i] + lb * LB[i] + bk * BK[i] - pl * [1, .6, .2, 0, 0, -.3][i]; R[i * 3 + 1] = sw * min(1, .4 + i * .2); R[i * 3 + 2] = yp + (yc - yp) * PU[i]; }
    R[18] = R[15] * .5 + hd * .5; R[19] = sw * .5; R[20] = (R[17] + yh) * .5; R[21] = hd; R[22] = 0; R[23] = yh; return R;
  }
  // Ancang-ancang dan hentakan tiap jenis pukulan: [lipat derajat, puntir radian, miring radian] sebelum kena, lalu sesudah kena. m = sisi anggota yang memukul (1 kanan)
  const AKSI = { lurus: [-9, .46, .06, 14, -.66, -.11], sapu: [-6, .64, .13, 11, -.84, -.20], hantam: [-27, .18, .05, 37, -.22, -.07], angkat: [25, .26, .15, -25, -.32, -.13], tendang: [14, .30, .09, -13, -.36, -.18] };
  // tenaganya merambat dari bawah: pinggul mendahului dada, kepala menyusul (langkah)
  const DULU = [2.2, 1.9, 1.4, .8, .2, -.2, -1, -1.8];
  const mau = new Float64Array(NR * 3), LV = [0, .86, 1, 1.14, 1.2];
  const tambah = (l, p, m) => { for (let i = 0; i < NR; i++) { mau[i * 3] += l * LIPAT[i]; mau[i * 3 + 1] += m * MIRING[i]; mau[i * 3 + 2] += p * PUNTIR[i]; } };
  const buat = () => ({ q: new Float64Array(NR * 3), k: new Float64Array(NR * 3), baru: true, vf: 0, vs: 0, sd: 0, bl: 0, acak: Math.random() * 99 });

  // Pukulan masuk: x = dorongan ke depan badan (minus = terdorong ke belakang), z = ke kanan, y = setinggi apa kenanya (0 kaki, 1 kepala), n = sekeras apa (1 = biasa)
  function kena(P, x, z, y, n) {
    if (!P) return; const k = P.k, a = -x, ke = halus(.62, .86, y), ba = halus(.38, .14, y), pe = 1 - max(ke, ba), sisi = (Math.random() - .5) * 2, KEP = [60, 40, -60, -280, -520, -820, -1500, -2300], PER = [-560, -240, 460, 1050, 1420, 1650, 1250, 1500], KAK = [260, 260, 280, 300, 320, 340, 300, 420];
    for (let i = 0; i < NR; i++) { k[i * 3] += (KEP[i] * ke + PER[i] * pe + KAK[i] * ba) * a * n * .44; k[i * 3 + 1] += (z * 9 + sisi * 3.4 + ba * 6 * sisi) * MIRING[i] * n * (i > 5 ? 1.5 : 1); k[i * 3 + 2] += (sisi * 6 + z * 5) * n * (i > 5 ? 1.7 : i / 6) * (.5 + ke); }
  }
  // Hentakan sesaat dari kejadian lain: mendarat, menangkis, bangkit
  function hentak(P, l, p = 0, m = 0) { if (!P) return; for (let i = 0; i < NR; i++) { P.k[i * 3] += l * LIPAT[i]; P.k[i * 3 + 1] += m * MIRING[i]; P.k[i * 3 + 2] += p * PUNTIR[i]; } }

  // Dipanggil tiap bingkai. dt = 1/60 detik yang sudah ikut lambat waktu gambarnya beku
  function hitung(V, v, L, dt, ST, m) {
    const P = V.pg || (V.pg = buat()), f = V.f, st = V.st, u = V.umur, c = dt / 60; dasar(v, L, mau); const berat = V.id === 'kp' ? 1.25 : V.id === 'tb' || V.id === 'md' ? 1.1 : 1; let lemas = 0;
    // laju di ruang badan: menyusul pelan, selisihnya = hentakan karena menambah atau mengerem laju
    const hx = L.hx, hz = L.hz, vf = L.vx * hx + L.vz * hz, vs = -L.vx * hz + L.vz * hx, kj = 1 - exp(-7 * c); P.vf += (vf - P.vf) * kj; P.vs += (vs - P.vs) * kj; let pr = V.sd - P.sd; pr -= Math.round(pr / (2 * PI)) * 2 * PI; P.sd = V.sd; P.bl += ((c > 0 ? jepit(pr / c, -9, 9) : 0) - P.bl) * (1 - exp(-10 * c));
    const un = f && f.un; if (!un) tambah(jepit((P.vf - vf) * 2.1, -15, 19), jepit(-P.bl * .035, -.25, .25), jepit((P.vs - vs) * .035, -.24, .24) + jepit(vs * .012, -.10, .10));
    if (st === ST.JURUS && m && m.b && m.b.length) { // pukulan: badan ditarik dulu, lalu dihentakkan
      const S = Gerak.sifat(V.id, V.an, m), k = (LV[m.lv] || 1) * berat * (V.id === 'ak' ? .68 : 1), t = V.t, le = V.an.endsWith('L') ? -1 : 1;
      for (let i = 0; i < NR; i++) { let l = 0, p = 0, r = 0; for (const h of S) { const q = t - h.a + DULU[i]; if (q < -11 || q > 20) continue; const A = AKSI[h.jenis], si = halus(-10, -3.6, q) * (1 - halus(-2, .6, q)) * (h.a < 8 ? 1.25 : 1), pk = halus(-1.7, 1.1, q) * (1 - halus(3.5, 19, q)), b = 1 + h.br * .16, e = h.m * (h.l[0] === 'K' ? le : 1), t1 = h.jenis === 'tendang' ? A[3] - 15 * h.y : A[3], t2 = h.jenis === 'tendang' ? A[5] - .24 * h.y : A[5]; l += (A[0] * si + t1 * pk) * b; p += (A[1] * si + A[4] * pk) * e * b; r += (A[2] * si + t2 * pk) * e * b; }
        mau[i * 3] += jepit(l, -36, 48) * k * LIPAT[i]; mau[i * 3 + 1] += jepit(r, -.46, .46) * k * MIRING[i]; mau[i * 3 + 2] += jepit(p, -1, 1) * k * PUNTIR[i]; }
      if (m.lv > 1 && !S.length) tambah(-6 * halus(0, 8, t) + 12 * halus(8, 14, t) * (1 - halus(14, 30, t)), 0, 0);
    } else if (st === ST.DIAM && V.an !== 'lari') { // diam: bernapas, menimbang berat badan dari kaki ke kaki
      const n = u * .052, g = sin(u * .021 + P.acak), a = sin(n * 2.1); mau[12] -= 1.5 * sin(n) + .4 * a; mau[15] -= 2.6 * sin(n - .3); mau[18] += 1.2 * sin(n - .8); mau[21] += 1.6 * sin(n - 1.3) + 1.1 * sin(u * .033 + P.acak); tambah(0, g * .035, 0); mau[1] += g * .055; mau[4] += g * .03; mau[10] -= g * .02; mau[13] -= g * .045; mau[16] -= g * .06; mau[22] += sin(u * .017 + P.acak * 2) * .055;
    } else if (V.an === 'lari') { // lari: hanya pinggul yang memutar dan miring mengikuti kaki. Garis bahunya tetap rata: badan yang condong lalu memuntir membuat bahunya naik satu per satu
      const X = L.lari; if (X) { const { c, d, pg, bh } = X, PB = [-1, -.72, -.2, .35, .78, 1, .45, 0]; for (let i = 0; i < NR; i++) mau[i * 3 + 2] += c * (PB[i] < 0 ? pg : bh) * PB[i]; mau[1] += d * .05; mau[4] += d * .025; tambah(-1.2 * X.naik, 0, jepit(-P.bl * .06, -.32, .32)); }
    } else if (st === ST.TAHAN) { tambah(13, 0, 0); mau[21] += 9; mau[18] += 5; } else if (st === ST.HINDAR || st === ST.TERJANG) { const maju = jepit(vf * .09, -1, 1), sm = jepit(vs * .09, -1, 1); tambah(maju > 0 ? 17 * maju : 20 * maju, -.22 * sm, .34 * sm); mau[21] -= 10 * maju;
    } else if (st === ST.KENA || st === ST.GOYAH) { const w = V.lamaKena ? jepit(f.stun / V.lamaKena, 0, 1) : .5; tambah((st === ST.GOYAH ? 17 : 11) * w, .1 * sin(u * .19) * w, .10 * sin(u * .13 + 1) * w); mau[21] += 14 * w; lemas = .35;
    } else if (st === ST.TERBANG || st === ST.KO || st === ST.KUNCI) { const nk = jepit(V.vy * .07, -1, 1); tambah(nk > 0 ? -23 * nk : 19 * -nk, .16 * sin(u * .11 + P.acak), .16 * sin(u * .083)); mau[21] += -16 * nk; lemas = .55;
    } else if (st === ST.ISI) { const g = sin(u * 1.9) * 1.1; tambah(-8 + g, 0, 0); mau[21] -= 8; } else if (st === ST.UDARA) tambah(jepit(-V.vy * .9, -13, 15), 0, 0);
    tambah(-V.j * 1.25 - V.s * .55, 0, 0);
    // batas lipatan orang sungguhan: selama kaki masih di lantai, dada tidak pernah terlipat sampai menyentuh lutut dan tidak melengkung ke belakang seperti jembatan
    const kn = st === ST.KENA || st === ST.GOYAH, tegak = V.y < 6 && !V.paksa && (kn || st === ST.JURUS && !un || st === ST.TAHAN), LM = i => kn ? [16 + i * 7, 9 + i * 4.6] : [22 + i * 8.6, 8 + i * 5], lunak = (x, i) => { const [a, b] = LM(i); return x > a ? a + (x - a) * .22 : x < -b ? -b + (x + b) * .22 : x; }; if (tegak) for (let i = 0; i < NR; i++) mau[i * 3] = lunak(mau[i * 3], i);
    const q = P.q, k = P.k; if (P.baru) { q.set(mau); k.fill(0); P.baru = false; return q; } const n = max(1, ceil(c * 120)), h = min(.034, c) / n, z = lemas ? .40 : .60; for (let s = 0; s < n; s++) for (let i = 0; i < NR; i++) { const w = W0[i] * (1 - lemas * .52); for (let e = 0; e < 3; e++) { const o = i * 3 + e; k[o] += ((mau[o] - q[o]) * w * w - k[o] * 2 * z * w) * h; q[o] += k[o] * h; } }
    // batas ruas: punggung manusia, bukan karet
    for (let i = 0; i < NR; i++) { const o = i * 3, d = i > 5 ? 74 : 46 + i * 5; if (abs(q[o] - mau[o]) > d) { q[o] = mau[o] + d * Math.sign(q[o] - mau[o]); k[o] *= .3; } if (tegak) { const [a, b] = LM(i); if (q[o] > a + 7) { q[o] = a + 7; k[o] = min(k[o], 0) * .5; } else if (q[o] < -b - 7) { q[o] = -b - 7; k[o] = max(k[o], 0) * .5; } } q[o + 1] = jepit(q[o + 1], -.75, .75); } return q;
  }
  return { RUAS, PANJANG, NR, dasar, hitung, kena, hentak, buat };
})();
