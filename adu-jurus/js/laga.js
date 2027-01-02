// Aturan duel di ruang 3D: 60 langkah per detik, hanya + - * / dan akar, jadi hasilnya sama di semua HP dan bisa jalan di Node.
// Keadaan (S) hanya berisi angka. Tidak ada gambar, waktu nyata, sin, cos, atau Math.random di sini: main online bergantung padanya (js/gulung.js).
// Angka tiap jurus ada di js/jurus.js. Di sini letak petarung punya x, y (tinggi), z, dan arah hadap (hx, hz) sepanjang satu. Jarak dalam satuan 1/100 meter.
// Yang khas: lawan selalu terkunci, Ganti Badan (gb), Terjang (cakra), segel tangan (ketuk = jurus biasa, tahan = kuat), isi cakra, bangkit waktu darah tipis.
const Laga = (() => {
  const { LIST, W, PL, D: DJ } = typeof Jurus !== 'undefined' ? Jurus : require('./jurus.js');
  const K = { R: 1250, G: .95, LOMPAT: 19.5, VMAX: 80, VYMAX: 42, DORONG: 30, HL: 26, HN: 21, HK: 13, HS: 7, PAR: 8, NAFAS: 300, BEBAN: 100, HP: 1000, WAKTU: 5940, ATAP: 620, KETUK: 4, DORONGAN: 40, CAKRA: 100, SETENGAH: 50, SIAP: 130, GANTI: 400, HGANTI: 100, BIASA: 20, KUAT: 45, TERJANG: 14, KEJAR: 8, SEGEL: 8, BANGKIT: .4, WUJUD: 780, SINEMA: 100, SINGKAT: 34 }; // SINEMA, SINGKAT = lama beku adegan penutup kombo
  const IN = { ARAH: 15, GERAK: 16, SERANG: 32, LOMPAT: 64, HINDAR: 128, TAHAN: 256, CAKRA: 512, J1: 1024, J2: 2048, J3: 4096, ULTI: 8192, LEMPAR: 16384, BANGKIT: 32768 };
  const ST = { DIAM: 0, UDARA: 1, JURUS: 2, TAHAN: 3, HINDAR: 4, KENA: 5, TERBANG: 6, REBAH: 7, BANGUN: 8, GOYAH: 9, KUNCI: 10, KO: 11, MENANG: 12, SEGEL: 13, TERJANG: 14, ISI: 15, BANGKIT: 16, PEGANG: 17 };
  const { DIAM, UDARA, JURUS, TAHAN, HINDAR, KENA, TERBANG, REBAH, BANGUN, GOYAH, KUNCI, KO, MENANG, SEGEL, TERJANG, ISI, BANGKIT, PEGANG } = ST;
  const SKALA = [1, 1, 1, .93, .87, .8, .74, .68, .63, .58, .53, .49, .45, .42, .39, .36, .34, .32, .3];
  const GEMA = { l: 9, s: 16, vx: 3, vy: 0, q: 1, tg: 0, bb: 1.5, br: 0, tr: 0, li: 0 };
  const TEKAN = [[IN.BANGKIT, 10], [IN.J3, 6], [IN.J2, 5], [IN.J1, 4], [IN.HINDAR, 2], [IN.LOMPAT, 8], [IN.LEMPAR, 9], [IN.SERANG, 1]]; // kalau ditekan bersamaan, yang kiri menang
  const c1 = .9238795325112867, s1 = .3826834323650898, q1 = .7071067811865476, ARAH = [[1, 0], [c1, s1], [q1, q1], [s1, c1], [0, 1], [-s1, c1], [-q1, q1], [-c1, s1], [-1, 0], [-c1, -s1], [-q1, -q1], [-s1, -c1], [0, -1], [s1, -c1], [q1, -q1], [c1, -s1]];
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, dekat = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d), akar = Math.sqrt, pjg = (x, z) => akar(x * x + z * z);

  // ---------- keadaan ----------
  const petarung = (i, w) => ({ i, w, x: i ? 300 : -300, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hx: i ? -1 : 1, hz: 0, st: DIAM, f: 0, j: 0, ke: 0, kn: 0, rm: .8, gr: 1, hp: K.HP, tg: 100, tgD: 0, ck: 50, gb: K.GANTI, gt: 0, b: [0, 0, 0], np: K.NAFAS, bk: 0, lm: 0, kb: 0, stun: 0, cb: 0, cl: 0, bb: 0, pt: 0, pl: 0, lp: 0,
    ap: 0, lo: 0, dh: 0, uc: 0, tk: 0, tw: 0, tl: 0, tlT: 0, tp: 0, pr: 0, hs: 0, sk: 0, in: 0, bf: 0, bt: 0, ba: 0, dx: 0, dz: 0, gd: 1, un: 0, ax: 0, az: 0, us: 1, lj: 0, an: 0, td: 0, tn: 0, nj: 0, rt: -1, rj: -1, rT: 0, ps: 0, pa: 0, pn: 0, pw: 0, gm: 0, ek: 0, tc: 0, tq: 0, kk: 0, kw: 0, wj: 0, wu: 0, bu: 0, kd: 0, ks: 0, kl: 0, mu: 0, gu: W[w].jarak, lb: 0, rv: 0, vi: 0, rc: 0, ct: [0, 0, 0], sg: 0, sp: 0, sT: 0, dr: 0, tt: 0, tu: 0, tj: 0, mk: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], kp: 0, kc: 0 });
  // ck = cakra, gb = ganti badan (100 per kotak), gt = baru menekan tangkis waktu kena, dx dz = arah serong hindar atau adegan, sg = jurus yang sedang disegel, sp = ulti yang disiapkan (0 tidak, 1 ringan, 2 pamungkas) dan sT = sisa waktunya, wj wu bu = sisa wujud, wujud otomatis dan bangkit yang sudah dipakai
  // rt rj rT = sambungan rantai yang masih diingat. ps pa pn pw gm = pasif. ek tc tq kk kw = adu ketuk. kd = khodam. ks kl = kaki yang bergantian. gu lb = garis ukur Jarak. rv vi = arah tertukar dan virus. rc = racun. ct = jam bidak. an td tn = aba-aba bot. dr = Dread Ossuary (0..100). tt tu tj = tetes air Raina, hitungan ke tetes berikutnya, dan jeda sesudah pecah. mk = Tanda Petir Renzo: tiga kali [x, z, sisa waktu, menempel di lawan]. kp = sisa waktu pasif Satu Kedipan sesudah pindah. kc = jeda counter otomatis Aldi Kobra
  function buat({ w = [0, 0], target = 2, seed = 1, latihan = 0, an = [0, 0] } = {}) { const S = { t: 0, fs: 0, ft: 0, r: seed | 0 || 1, wk: K.WAKTU, mg: [0, 0], rd: 1, target, lat: latihan, lt: 0, lk: -9999, fk: 0, fi: 0, ad: 0, adT: 0, maju: 1, as: 0, aw: 0, uk: 0, sm: -9999, sn: 0, sl: -9999, P: [petarung(0, w[0]), petarung(1, w[1])], tb: [], ev: [] }; S.P.forEach((f, i) => { f.an = an[i]; }); return S; }
  const salin = S => ({ ...S, mg: S.mg.slice(), P: S.P.map(f => ({ ...f, b: f.b.slice(), ct: f.ct.slice(), mk: f.mk.slice() })), tb: S.tb.map(p => ({ ...p })), ev: [] });
  function rondeBaru(S) { S.P = S.P.map(f => { const n = petarung(f.i, f.w); n.ck = Math.max(50, f.ck); n.in = f.in; n.an = f.an; return n; }); S.tb = []; S.wk = K.WAKTU; S.fs = S.ft = S.lt = S.fk = S.ad = S.adT = S.as = S.aw = S.uk = 0; }

  // ---------- gerak dasar ----------
  function laju(f, vx, vz) { const l = pjg(vx, vz); if (l > K.VMAX) { vx *= K.VMAX / l; vz *= K.VMAX / l; } f.vx = vx; f.vz = vz; }
  const majukan = (f, v) => laju(f, f.hx * v, f.hz * v), naik = (f, vy) => { f.vy = jepit(vy, -K.VYMAX, K.VYMAX); }, rem = (f, k) => { f.vx *= k; f.vz *= k; }, geser = f => { f.x += f.vx; f.z += f.vz; };
  function ubah(f, st) { f.st = st; f.f = 0; }
  function pulih(f) { f.cb = f.cl = f.bb = f.pt = f.pl = f.lp = 0; }
  const lepas = f => ubah(f, f.y > 0 ? UDARA : DIAM), selisih = (f, o) => { const x = o.x - f.x, z = o.z - f.z, d = pjg(x, z); return d > .01 ? [x / d, z / d, d] : [f.hx, f.hz, 0]; };
  function hadap(f, x, z, k = 1) { if (k < 1) { if (f.hx * x + f.hz * z < -.9) { const a = f.hx; f.hx += -f.hz * .5; f.hz += a * .5; } x = f.hx + (x - f.hx) * k; z = f.hz + (z - f.hz) * k; } const l = pjg(x, z); if (l > .001) { f.hx = x / l; f.hz = z / l; } }
  const tatap = (f, o, k = 1) => { const [x, z] = selisih(f, o); hadap(f, x, z, k); };
  function darat(f) { f.y = 0; f.vy = 0; f.ap = f.lo = f.dh = f.uc = 0; }
  const tambahCk = (f, n) => { f.ck = jepit(f.ck + n, 0, K.CAKRA); };

  // ---------- tombol. Tekanan disimpan 11 langkah, jadi menekan sedikit terlalu cepat tetap jalan ----------
  function catat(S, f, n) { if (f.rv > 0 && n & IN.GERAK) n = n & ~15 | (n + 8 & 15); const b = n & ~f.in; f.in = n; f.ek = b & IN.SERANG ? 1 : 0; for (const [bit, a] of TEKAN) if (b & bit) { f.bf = a; f.bt = 11; f.ba = n; break; } if (b & IN.TAHAN) f.gt = 9; if (b & IN.ULTI) siapkan(S, f); }
  // Tombol ulti: sekali = ulti ringan (cakra setengah), dua kali = pamungkas (cakra penuh), tiga kali = batal. Yang mengeluarkannya tombol serang
  const BOLEH = new Set([DIAM, UDARA, JURUS, TAHAN, HINDAR, SEGEL, TERJANG, ISI]);
  function siapkan(S, f) { if (S.fs !== 1 || f.un || f.hp <= 0 || !BOLEH.has(f.st)) return; const p = f.sp; if (p === 2) f.sp = 0; else if (f.ck < (p ? K.CAKRA : K.SETENGAH)) { S.ev.push({ t: 'kosong', i: f.i, c: 3 + p }); if (!p) return; } else f.sp = p + 1; f.sT = K.SIAP; S.ev.push({ t: 'siapUlti', i: f.i, n: f.sp }); }
  const stik = n => n & IN.GERAK ? ARAH[n & 15] : null;
  // Arah tongkat terhadap lawan: 1 = mendekat, -1 = menjauh, 0 = menyamping atau diam
  function condong(f, o, n) { const s = stik(n); if (!s) return 0; const [x, z] = selisih(f, o), d = s[0] * x + s[1] * z; return d > .5 ? 1 : d < -.6 ? -1 : 0; }

  // Wujud bangkit yang punya jurus sendiri (Eternal Ossuary): os_m1 menjadi os_xm1, dan seterusnya
  const naikkan = (f, no) => f.wj > 0 && LIST[no].x >= 0 ? LIST[no].x : no, aslinya = no => LIST[no].asal >= 0 ? LIST[no].asal : no, tambahDr = (S, f, n) => { if (!W[f.w].dread || f.wj > 0 || f.dr >= 100) return; f.dr = Math.min(100, f.dr + n); if (f.dr >= 100) S.ev.push({ t: 'dread', i: f.i }); };
  function mulai(f, no, o) {
    no = naikkan(f, no); const m = LIST[no]; f.td = f.an && f.st !== JURUS && m.lv < 4 ? Math.round(f.an * (m.lv > 1 ? .7 : f.y > 0 ? .5 : 1)) : 0; f.tn = f.td; f.nj++; if (m.kaki > 0) { f.ks = f.kl; f.kl = (f.kl + m.kaki) % 2; } ubah(f, JURUS); f.j = no; f.ke = f.kn = f.un = 0; f.rm = m.rem; f.gr = m.gr; f.bf = 0; f.gd = 1; f.lb = 0;
    if (W[f.w].musim && m.lv < 4 && m.el !== undefined && m.el !== f.mu) { f.mu = m.el; f.gd = W[f.w].musim; } f.rt = f.rj = -1; f.rT = 0; if (!W[f.w].gas) f.ps = 0; if (no === W[f.w].ap) f.pa = f.pw = 0; tatap(f, o); rem(f, .3); naik(f, f.y > 0 ? f.vy * .3 : 0); return true;
  }
  const biaya = (f, kuat) => W[f.w].jam || f.sk > 0 ? 0 : kuat && f.wj <= 0 ? K.KUAT : K.BIASA;
  const mampu = (f, c, kuat) => f.sk > 0 || (W[f.w].jam ? f.b[c] >= (kuat ? 2 : 1) : f.ck >= biaya(f, kuat));
  // Gerak lambat untuk dua-duanya sekaligus: n = lama (langkah, dunia berjalan sepertiganya), jeda = tidak diulang sebelum sekian langkah
  const pelan = (S, n, jeda = 0) => { if (jeda && S.t - S.lk < jeda) return; S.lk = S.t; S.lt = Math.max(S.lt, n); };
  // Ganti badan: kabur dari kombo, muncul di belakang penyerang
  function ganti(S, f, o) {
    f.gb -= K.HGANTI; for (let i = 3; i < 12; i += 4) if (o.mk[i]) o.mk[i] = 0; const x0 = f.x, y0 = f.y, z0 = f.z, [dx, dz] = selisih(f, o); f.x = o.x + dx * 96; f.z = o.z + dz * 96; const l = pjg(f.x, f.z), m = K.R - 40; if (l > m) { f.x *= m / l; f.z *= m / l; if (pjg(f.x - o.x, f.z - o.z) < 60) { f.x = o.x - dz * 100; f.z = o.z + dx * 100; const q = pjg(f.x, f.z); if (q > m) { f.x *= m / q; f.z *= m / q; } } }
    f.y = o.y > 60 ? o.y : 0; laju(f, 0, 0); naik(f, f.y > 0 ? 4 : 0); pulih(f); f.bf = f.gt = f.stun = 0; f.kb = 17; f.ap = f.lo = f.dh = f.uc = 0; tatap(f, o); lepas(f); pelan(S, 21); S.ev.push({ t: 'ganti', i: f.i, x0, y0, z0, x: f.x, y: f.y, z: f.z });
  }
  function hindar(S, f, o, udara) { f.np -= 100; if (udara) f.dh = 1; f.bf = 0; const m = LIST[f.j]; if (W[f.w].lanjutHindar && f.st === JURUS && m.lv === 1 && m.nx >= 0 && !m.ud) { f.rt = m.nx; f.rj = -1; f.rT = 48; } ubah(f, HINDAR); const s = stik(f.ba), [x, z] = selisih(f, o); f.dx = s ? s[0] : -x; f.dz = s ? s[1] : -z; laju(f, f.dx * K.HL, f.dz * K.HL); hadap(f, x, z); S.ev.push({ t: 'hindar', i: f.i, x: f.x, y: f.y, z: f.z, dx: f.dx, dz: f.dz }); return true; }

  // Menjalankan tombol yang tersimpan. lanjut = sambungan jurus yang sedang jalan (-1 = mulai dari awal), kecuali = jurus yang tidak boleh diulang
  function aksi(S, f, o, lanjut = -1, kecuali = -1) {
    const w = W[f.w], a = f.bf, udara = f.y > 0, jarak = selisih(f, o)[2], c = condong(f, o, f.ba);
    if (a === 1 && f.sp) { // ulti yang sudah disiapkan
      const n = f.sp > 1 && f.ck >= K.CAKRA ? 2 : f.ck >= K.SETENGAH ? 1 : 0; f.sp = 0; if (n) { const no = naikkan(f, n > 1 ? w.ul : w.ur); f.ck -= n > 1 ? K.CAKRA : K.SETENGAH; mulai(f, no, o); S.fk = LIST[no].beku; S.fi = f.i; S.ev.push({ t: 'ulti', i: f.i, n }); return true; }
    }
    if (a === 1) {
      if (udara) { if (f.uc || f.ap > 9) return false; return mulai(f, c < 0 || f.ba & IN.TAHAN ? w.ub : lanjut >= 0 ? lanjut : w.u, o); }
      if (f.ba & IN.TAHAN && f.st !== JURUS) return mulai(f, w.banting, o); if (c < 0) return mulai(f, w.ab, o);
      if (lanjut >= 0) return mulai(f, lanjut, o); if (f.pa && w.ap >= 0 && (!w.kait || jarak > w.jauh + 40)) return mulai(f, w.ap, o);
      return mulai(f, jarak > w.jauh + 60 && (c > 0 || jarak < w.jauh + 260) ? w.af : w.a, o);
    }
    if (a >= 4 && a <= 6) { const k = a - 4; f.bf = 0; if (!mampu(f, k, 0)) { S.ev.push({ t: 'kosong', i: f.i, c: k }); return false; } if (w.j[k].includes(kecuali)) return false; ubah(f, SEGEL); f.sg = k; rem(f, .3); if (f.y > 0) naik(f, Math.max(f.vy * .3, 2)); tatap(f, o); S.ev.push({ t: 'segel', i: f.i, c: k }); return true; }
    if (a === 10) { f.bf = 0; if (!bisaBangkit(f) || udara) return false; f.bu = 1; berubah(S, f); ubah(f, BANGKIT); f.kb = 60; laju(f, 0, 0); S.fk = 58; S.fi = f.i; S.ev.push({ t: 'bangkit', i: f.i }); return true; }
    if (a === 9) { f.bf = 0; if (w.tanda && f.ck >= K.KEJAR && pakuTerbang(S, f)) { tambahCk(f, -K.KEJAR); return mulai(f, w.kejar, o); } return mulai(f, w.lempar[udara ? 1 : 0], o); }
    if (a === 2) { if (f.np < 100 || udara && f.dh) return false; return hindar(S, f, o, udara); }
    if (a === 8) { if (udara && f.lo > 0) return false; if (udara) f.lo = 1; f.bf = 0; ubah(f, UDARA); const s = stik(f.ba); laju(f, s ? s[0] * 9 : 0, s ? s[1] * 9 : 0); naik(f, udara ? K.LOMPAT * .9 : K.LOMPAT); f.y = Math.max(f.y, 1); S.ev.push({ t: 'lompat', i: f.i, x: f.x, y: f.y, z: f.z, dua: udara ? 1 : 0 }); return true; }
    return false;
  }
  const bisaBangkit = f => f.wj <= 0 && f.hp > 0 && (W[f.w].dread ? f.dr >= 100 : !f.bu && f.hp <= K.HP * K.BANGKIT);

  const siaga = d => W[d.w].jarak && d.gu >= 30 && (d.st === DIAM || d.st === TAHAN || d.st === UDARA), jalanJarak = f => f.st !== KENA && f.st !== TERBANG && f.st !== KUNCI && f.st !== GOYAH;
  function sela(S, a, d) { if (a.st !== JURUS || a.un || a.f !== 2 || !siaga(d)) return; const m = LIST[a.j]; if (m.lv > 3 || !m.b.length || m.b[0].a < 4 || selisih(a, d)[2] > m.b[0].k[2] + 90 || Math.abs(d.y - a.y) > 150) return; d.gu -= 30; a.lb = m.lv > 1 ? 12 : 14; S.ev.push({ t: 'sela', i: d.i, x: (a.x + d.x) / 2, y: d.y + 92, z: (a.z + d.z) / 2 }); }
  function jaga(f) { ubah(f, TAHAN); f.stun = 0; f.tk = 0; f.tw = Math.max(2, K.PAR - f.tl * 3); f.tl = Math.min(3, f.tl + 1); f.tlT = 36; }

  // ---------- gerak satu petarung ----------
  function langkahF(S, f, o) {
    if (f.bk > 0) { f.bk--; return; } if (f.lm > 0) { f.lm--; if (f.lm % 3) return; } if (f.lb > 0) { f.lb--; if (f.lb % 2) return; }
    const w = W[f.w], jalan = S.fs === 1; if (jalan) sela(S, f, o); if (w.jarak && jalanJarak(f)) f.gu = Math.min(w.jarak, f.gu + .2);
    if (f.bt > 0 && --f.bt === 0) f.bf = 0; if (f.kb > 0) f.kb--; if (f.hs > 0) f.hs--; if (f.sk > 0) f.sk--; if (f.sp && (--f.sT <= 0 || f.ck < K.SETENGAH)) { f.sp = 0; S.ev.push({ t: 'siapUlti', i: f.i, n: 0 }); } if (f.pr > 0) f.pr--; if (f.lj > 0) f.lj--; if (f.tlT > 0 && --f.tlT === 0) f.tl = 0; if (f.st !== HINDAR) f.np = Math.min(K.NAFAS, f.np + 2); if (f.tgD > 0) f.tgD--; else f.tg = Math.min(100, f.tg + .5); if (f.rT > 0 && --f.rT === 0) f.rt = f.rj = -1;
    if (f.rv > 0) f.rv--; if (f.kc > 0 && jalan) f.kc--; if (jalan) { f.gb = Math.min(K.GANTI, f.gb + .14); if (f.wj > 0) tambahCk(f, .16); if (f.rc > 0) { f.rc--; if (f.rc % 7 === 0 && f.hp > 1) f.hp--; } if (w.jam) for (let c = 0; c < 3; c++) if (f.b[c] < 3 && ++f.ct[c] >= w.jam[c] * (f.wj > 0 ? .6 : 1)) { f.ct[c] = 0; f.b[c]++; } }
    const ingat = f.rT > 0 ? f.rj >= 0 ? f.rj : f.rt : -1, cepat = pjg(f.vx, f.vz); f.f++;
    if (w.isi && jalan && !f.pa) { if (f.st === TAHAN || f.st === ISI || f.st === DIAM && cepat < 2.5) { if (++f.ps >= w.isi) { f.pa = 1; f.ps = 0; S.ev.push({ t: 'isi', i: f.i }); } } else if (f.st !== DIAM) f.ps = 0; }
    if (w.gas && jalan && !f.pa && (f.st === DIAM || f.st === HINDAR || f.st === TERJANG) && cepat > 4 && (f.ps += cepat) >= w.gas) { f.pa = 1; f.ps = 0; S.ev.push({ t: 'isi', i: f.i }); }
    if (f.tj > 0) f.tj--; if (f.wj > 0 && !(w.dread && f.un)) { f.wj--; if (w.dread) f.dr = f.wj * 100 / K.WUJUD; if (f.wj === 0) S.ev.push({ t: 'surut', i: f.i }); } if (f.pw > 0 && --f.pw === 0) f.pa = 0; if (f.pn > 0 && f.st !== JURUS) f.pn = Math.max(0, f.pn - .12); if (f.gm > 0 && --f.gm === 0 && jalan && (o.st === KENA || o.st === TERBANG)) { const [dx, dz, d] = selisih(f, o); if (d < 250) kenai(S, f, o, GEMA, { lv: 1, x: o.x, y: o.y + 84, z: o.z, dx, dz, gaib: 1, gema: 1 }); }
    if (f.gt > 0) { f.gt--; if (jalan && f.gb >= K.HGANTI && !f.lp && f.hp > 0 && (f.st === KENA || f.st === TERBANG && f.y > 0 || f.st === PEGANG && f.f <= 9)) { ganti(S, f, o); return; } }
    switch (f.st) {
      case DIAM: {
        darat(f); if (jalan) { if (f.bf && aksi(S, f, o, f.bf === 1 ? ingat : -1)) return; if (f.in & IN.TAHAN) { jaga(f); return; } if (f.in & IN.CAKRA && f.ck < K.CAKRA) { ubah(f, ISI); S.ev.push({ t: 'cakra', i: f.i }); return; } }
        const s = jalan ? stik(f.in) : null, v = w.lari * 1.14 * (f.wj > 0 ? 1.14 : 1) * (1 + .014 * f.tt); if (s) { laju(f, f.vx + (s[0] * v - f.vx) * .24, f.vz + (s[1] * v - f.vz) * .24); hadap(f, s[0], s[1], .3); } else { rem(f, .76); tatap(f, o, .34); } geser(f); break;
      }
      case UDARA: {
        if (jalan && f.bf && aksi(S, f, o)) return; const s = jalan ? stik(f.in) : null; if (s) laju(f, f.vx + (s[0] * 10 - f.vx) * .08, f.vz + (s[1] * 10 - f.vz) * .08); naik(f, Math.max(-27, f.vy - K.G)); geser(f); f.y += f.vy; tatap(f, o, .3); if (f.y <= 0) { darat(f); ubah(f, DIAM); S.ev.push({ t: 'darat', i: f.i, x: f.x, z: f.z }); } break;
      }
      case TAHAN: { f.tk++; if (f.tp > 0) f.tp--; rem(f, .8); geser(f); if (f.stun > 0) { f.stun--; break; } tatap(f, o, .5); if (jalan && f.bf && aksi(S, f, o)) return; if ((!(f.in & IN.TAHAN) || !jalan) && f.f >= 5) lepas(f); break; }
      case HINDAR: {
        const t = f.f; if (t <= 10) laju(f, f.dx * K.HL, f.dz * K.HL); else rem(f, .72); naik(f, f.y > 0 ? (t <= 12 ? 0 : f.vy - K.G) : 0); geser(f); f.y += f.vy; if (f.y <= 0) darat(f); tatap(f, o, .3);
        if (t >= 9 && jalan && f.in & IN.HINDAR && f.ck >= K.TERJANG) { tambahCk(f, -K.TERJANG); ubah(f, TERJANG); tatap(f, o); S.ev.push({ t: 'terjang', i: f.i, x: f.x, y: f.y, z: f.z }); return; }
        if (t >= 11 && jalan) { if (f.bf && aksi(S, f, o, f.bf === 1 && f.y <= 0 ? ingat >= 0 ? ingat : w.af : -1)) return; if (t >= 13 && f.in & IN.TAHAN && f.y <= 0) { jaga(f); return; } } if (t >= K.HN) lepas(f); break;
      }
      // Terjang: mengejar lawan sampai menempel, termasuk ke udara. Bisa dipukul di tengah jalan
      case TERJANG: {
        const [x, z, d] = selisih(f, o); if (f.f < 30) hadap(f, x, z, .16); majukan(f, f.f < 4 ? 14 : 38); geser(f); f.y += ((d < 420 ? o.y : Math.min(f.y, 120)) - f.y) * .16; if (f.y < 2) f.y = 0; naik(f, 0);
        if (jalan && f.bf && f.bf !== 2 && f.f > 5 && (d < 250 || f.bf !== 1) && aksi(S, f, o, f.bf === 1 && d < 130 ? f.y > 40 ? w.u : w.a : -1)) return; if (d < 92 || f.f > 46 || !jalan) { rem(f, .15); lepas(f); if (f.y > 0) naik(f, 3); } break;
      }
      case SEGEL: {
        rem(f, .82); if (f.y > 0) { naik(f, f.vy - K.G * .25); f.y = Math.max(0, f.y + f.vy); } geser(f); tatap(f, o); if (!jalan) { lepas(f); break; } const c = f.sg, tahan = f.in & [IN.J1, IN.J2, IN.J3][c], kuat = mampu(f, c, 1); if (tahan && f.f < K.SEGEL && kuat) break; if (f.f < 2) break;
        const k = tahan && kuat ? 1 : 0; if (f.sk > 0) f.sk = 0; else if (w.jam) f.b[c] -= k ? 2 : 1; else tambahCk(f, -biaya(f, k)); mulai(f, !k && w.jb[c] >= 0 && condong(f, o, f.in) < 0 ? w.jb[c] : w.j[c][k], o); S.ev.push({ t: 'jurus', i: f.i, c, kuat: k }); return;
      }
      case ISI: { rem(f, .7); geser(f); tatap(f, o, .2); if (f.f >= 9) tambahCk(f, .62 * (f.wj > 0 ? 1.4 : 1)); if (jalan && f.bf && aksi(S, f, o)) return; if (jalan && f.in & IN.TAHAN) { jaga(f); return; } if ((!(f.in & IN.CAKRA) || !jalan || f.ck >= K.CAKRA) && f.f >= 8) { if (f.ck >= K.CAKRA) S.ev.push({ t: 'penuh', i: f.i }); lepas(f); } break; }
      case BANGKIT: laju(f, 0, 0); if (f.f >= 14) lepas(f); break;
      case JURUS: langkahJurus(S, f, o); break;
      case KENA: rem(f, .87); geser(f); if (--f.stun <= 0) { pulih(f); lepas(f); } break;
      case GOYAH: rem(f, .88); geser(f); if (--f.stun <= 0) { pulih(f); f.kb = 6; lepas(f); } break;
      case TERBANG: case KO: melayang(S, f); break;
      case REBAH: rem(f, .86); geser(f); if (jalan && f.f <= 12 && f.bf === 2) { pulih(f); hindar(S, f, o, 0); f.np = Math.max(0, f.np + 100); f.kb = 8; return; } if (w.kip && jalan && f.bf === 1 && f.f >= 8) { pulih(f); mulai(f, w.sapuB, o); f.kb = 12; return; } if (f.f >= (w.kip ? 15 : 25)) ubah(f, BANGUN); break;
      case PEGANG: laju(f, 0, 0); if (o.st !== JURUS || !LIST[o.j].gl) lepasPegang(f); break; // letaknya diatur penyerangnya, lihat seret()
      case BANGUN: laju(f, 0, 0); if (f.f >= (w.kip ? 20 : 17)) { pulih(f); f.kb = 9; f.bf = 0; ubah(f, DIAM); } break;
      case MENANG: rem(f, .8); geser(f); naik(f, f.y > 0 ? f.vy - K.G : 0); f.y = Math.max(0, f.y + f.vy); tatap(f, o, .1); break;
    }
  }
  function melayang(S, f) {
    const g = K.G * (1 + .05 * Math.min(14, f.cb)); if (f.st === KO && f.y <= 0 && f.vy <= 0) { rem(f, .9); geser(f); return; }
    if (f.stun > 0) f.stun--; rem(f, .992); naik(f, f.vy - g); geser(f); f.y += f.vy; const l = pjg(f.x, f.z), m = K.R - 30;
    if (l > m) { const nx = f.x / l, nz = f.z / l, v = f.vx * nx + f.vz * nz; f.x = nx * m; f.z = nz * m; if (v > 12 && !f.pt) { f.pt = 1; S.ev.push({ t: 'tembok', i: f.i, x: nx * K.R, y: f.y, z: nz * K.R, v }); laju(f, -nx * v * .36, -nz * v * .36); naik(f, Math.max(f.vy, 9.5)); f.y = Math.max(f.y, 1); f.bk = 6; if (S.fs === 1) pelan(S, 21, 200); } else if (v > 0) laju(f, f.vx - nx * v, f.vz - nz * v); }
    if (f.st === TERBANG && S.fs === 1 && !f.lp && f.stun <= 0 && f.y > 30 && f.bf === 2) { pulih(f); f.bf = 0; f.kb = 14; ubah(f, UDARA); const s = stik(f.ba); laju(f, s ? s[0] * 9 : 0, s ? s[1] * 9 : 0); naik(f, 9); S.ev.push({ t: 'salto', i: f.i, x: f.x, y: f.y, z: f.z }); return; }
    if (f.y <= 0 && f.vy < 0) { const v = -f.vy; f.y = 0; if (v > 17 && !f.pl) { f.pl = 1; rem(f, .6); naik(f, jepit(v * .4, 9, 13.5)); f.y = 1; f.bk = 3; S.ev.push({ t: 'lantai', i: f.i, x: f.x, z: f.z, v }); } else { S.ev.push({ t: 'jatuh', i: f.i, x: f.x, z: f.z, v }); rem(f, .55); naik(f, 0); if (f.st !== KO) { darat(f); ubah(f, REBAH); } } }
  }
  // Pindah sekejap ke belakang lawan. Kalau lawannya kejauhan, hanya maju
  function pindah(S, f, m, o) { const x0 = f.x, y0 = f.y, z0 = f.z, [x, z, d] = selisih(f, o); if (m.tp[1] < 0) { f.x += x * m.tp[1] * .8; f.z += z * m.tp[1] * .8; f.y = 0; } else if (d < (W[f.w].tanda ? 320 : 470) && Math.abs(o.y - f.y) < 330) { f.x = o.x + x * m.tp[1]; f.z = o.z + z * m.tp[1]; f.y = o.y > 40 || m.ud ? Math.max(1, o.y + (m.ud ? 12 : 0)) : 0; } else { const s = W[f.w].tanda ? 170 : 260; f.x += x * s; f.z += z * s; } mendarat(S, f, o, x0, y0, z0); }
  function mendarat(S, f, o, x0, y0, z0, q) { dalam(f); tatap(f, o); laju(f, 0, 0); naik(f, 0); if (W[f.w].kedip) f.kp = 16; S.ev.push({ t: 'pindah', i: f.i, x0, y0, z0, x: f.x, y: f.y, z: f.z, ...q }); }

  // ---------- Tanda Petir (Renzo): pakunya yang menancap di lantai atau di badan lawan. Kelihatan oleh dua-duanya, hilang sesudah dipakai atau sesudah waktunya ----------
  const TIGA = [[1, 0], [-.5, .8660254037844386], [-.5, -.8660254037844386]];
  const pakuTerbang = (S, f) => { for (const p of S.tb) if (p.i === f.i && PL[p.k].tanda && p.n > 0 && p.n < PL[p.k].n - 2) return p; return null; };
  function tandai(S, f, o, x, z, tempel) {
    const M = f.mk, T = W[f.w].tanda; if (!T) return; let k = 0; for (let i = 0; i < 12; i += 4) { if (tempel && M[i + 2] > 0 && M[i + 3]) { M[i + 2] = T; return; } if (M[i + 2] < M[k + 2]) k = i; }
    const l = pjg(x, z), m = K.R - 50; if (l > m) { x *= m / l; z *= m / l; } M[k] = x; M[k + 1] = z; M[k + 2] = T; M[k + 3] = tempel; S.ev.push({ t: 'tanda', i: f.i, k: k / 4, x, y: tempel ? o.y : 0, z, tempel });
  }
  function urusTanda(S, f, o) { const M = f.mk; if (f.kp > 0) f.kp--; if (f.un || o.un || S.fs !== 1) return; for (let i = 0; i < 12; i += 4) if (M[i + 2] > 0) { if (M[i + 3]) { M[i] = o.x; M[i + 1] = o.z; } if (--M[i + 2] === 0) { M[i + 3] = 0; S.ev.push({ t: 'tandaHabis', i: f.i, k: i / 4, x: M[i], z: M[i + 1] }); } } }
  // Tanda yang paling dekat ke lawan (yang menempel selalu menang), atau yang paling jauh
  function cariTanda(f, o, jauh) { const M = f.mk; let k = -1, v = jauh ? 300 : 1e9; for (let i = 0; i < 12; i += 4) if (M[i + 2] > 0) { if (jauh && M[i + 3]) continue; const d = M[i + 3] ? -1 : pjg(M[i] - o.x, M[i + 1] - o.z); if (jauh ? d > v : d < v) { v = d; k = i; } } return k; }
  // Pindah sekejap milik Renzo, caranya ada di js/jurus.js (kl)
  function kilat(S, f, cara, s, o) {
    const x0 = f.x, y0 = f.y, z0 = f.z, [x, z, d] = selisih(f, o), M = f.mk; let q = null; const pakai = k => { q = { lewat: 1, mx: M[k], my: M[k + 3] ? 110 : 30, mz: M[k + 1] }; M[k + 2] = M[k + 3] = 0; };
    if (cara === 1) { const p = pakuTerbang(S, f); if (p) { f.x = p.x; f.z = p.z; f.y = p.y > 170 ? p.y - 105 : 0; p.n = 0; mendarat(S, f, o, x0, y0, z0, { lewat: 1, mx: p.x, my: p.y, mz: p.z }); return; } cara = 0; s = 66; } // pakunya keburu kena: lewat tandanya
    if (cara === 2 || cara === 4) { const k = cara === 2 ? cariTanda(f, o, 1) : -1; if (k >= 0) { f.x = M[k]; f.z = M[k + 1]; pakai(k); } else { f.x -= x * s; f.z -= z * s; } f.y = 0; if (cara === 4 || k >= 0) tandai(S, f, o, x0, z0, 0); mendarat(S, f, o, x0, y0, z0, q); return; }
    const k = cara === 5 ? -1 : cariTanda(f, o, 0), dekatT = k >= 0 && (M[k + 3] || pjg(M[k] - o.x, M[k + 1] - o.z) < 440);
    if (dekatT || d < 320 || cara === 5) {
      let ux = x, uz = z; if (dekatT) { const mx = M[k] - o.x, mz = M[k + 1] - o.z, l = pjg(mx, mz); if (!M[k + 3] && l > 20) { ux = mx / l; uz = mz / l; } pakai(k); } // datang dari arah pakunya
      if (cara === 3) { f.x = o.x - x * 46; f.z = o.z - z * 46; f.y = o.y + s; } else { f.x = o.x + ux * s; f.z = o.z + uz * s; f.y = o.y > 40 ? o.y : 0; }
    } else if (k >= 0) { f.x = M[k]; f.z = M[k + 1]; f.y = cara === 3 ? s : 0; pakai(k); } else { f.x += x * 190; f.z += z * 190; f.y = cara === 3 ? s : 0; }
    mendarat(S, f, o, x0, y0, z0, q);
  }
  function dalam(f, m = K.R - 28) { const l = pjg(f.x, f.z); if (l > m) { const nx = f.x / l, nz = f.z / l, v = f.vx * nx + f.vz * nz; f.x = nx * m; f.z = nz * m; if (v > 0) { f.vx -= nx * v; f.vz -= nz * v; } } }
  function lempar(S, f, no, o, lv) { const p = PL[no], g = p.sasar; let [hx, hz] = selisih(f, o); if (p.serong) { const [c, s] = p.serong; [hx, hz] = [hx * c - hz * s, hz * c + hx * s]; } S.tb.push({ i: f.i, k: no, x: g ? o.x + hx * p.dx : f.x + hx * p.dx, y: g ? p.y : f.y + p.y, z: g ? o.z + hz * p.dx : f.z + hz * p.dx, hx, hz, v: p.vx, vy: f.y > 60 && !g && p.vx > 20 ? -4 : p.vy, n: p.n, lv, gd: f.gd, d: p.tunda, m: p.kali, j: 0, u: S.t, pl: 0 }); const q = S.tb[S.tb.length - 1]; S.ev.push({ t: 'tembak', i: f.i, x: q.x, y: q.y, z: q.z, k: no, hx, hz }); }
  function berubah(S, f) { f.wj = Math.max(f.wj, K.WUJUD); f.hp = Math.min(K.HP, f.hp + 30); f.np = K.NAFAS; S.ev.push({ t: 'wujud', i: f.i, x: f.x, y: f.y, z: f.z }); }

  // ---------- cekalan: lawannya betul-betul dipegang. pegang = jurus lanjutan kalau kena, gl = jalur korbannya dari badan penyerang [mulai, maju, tinggi, lama], arahnya dikunci di dx dz waktu menangkap.
  // pg = pukulan selama memegang: 2 = masih dipegang, 1 = yang terakhir. rebah = korbannya langsung terkapar. balikP = langkah waktu penyerang berbalik badan. orbit = [dari, sampai, cos, sin] berputar berdua tiap langkah ----------
  const lepasPegang = f => { pulih(f); f.kb = 8; if (f.y > 0) { ubah(f, TERBANG); f.stun = 8; } else ubah(f, DIAM); };
  function pegang(S, a, d, no) { const q = a.bk; mulai(a, no, d); a.bk = q; naik(a, 0); a.dx = a.hx; a.dz = a.hz; laju(a, 0, 0); ubah(d, PEGANG); d.stun = d.kb = 0; laju(d, 0, 0); naik(d, 0); hadap(d, -a.dx, -a.dz); S.ev.push({ t: 'pegang', i: a.i, d: d.i, no, x: d.x, y: d.y + 90, z: d.z }); }
  const ditepis = a => { a.ke = Math.max(a.ke, 1); ubah(a, KENA); a.stun = 15; a.bk = Math.max(a.bk, 8); laju(a, 0, 0); if (a.y > 0) { ubah(a, TERBANG); naik(a, 4); } }; // tangannya ditepis: terbuka sekejap
  function seret(f, o, m, t) { const [x, y] = tempatV(m.gl, t), k = t < 6 ? .4 : .8; o.x += (f.x + f.dx * x - o.x) * k; o.z += (f.z + f.dz * x - o.z) * k; o.y = Math.max(0, o.y + (y - o.y) * k); if (t >= 6 && y <= 0 && o.y < 3) o.y = 0; }
  function langkahJurus(S, f, o) {
    const m = LIST[f.j]; if (f.un) { adegan(S, f, o, m); return; } const [ox, oz, jarak] = selisih(f, o);
    if (f.td > 0) { const h = Math.max(1, Math.floor((m.sl || (m.b[0] ? m.b[0].a : 6)) * .6)); if (f.f > h) { if (f.td === f.tn) S.ev.push({ t: 'isyarat', i: f.i, x: f.x, y: f.y + 90, z: f.z, lv: m.lv }); f.f = h; f.td--; rem(f, .8); naik(f, f.y > 0 ? f.vy * .5 : 0); geser(f); hadap(f, ox, oz); return; } }
    const t = f.f, akhirB = m.b.length ? m.b[m.b.length - 1].z : 0;
    if (m.gl) { f.y = f.y > 2 ? f.y * .72 : 0;
      if (o.st !== PEGANG && !(f.kn & 1 << m.b.length - 1)) { f.kb = 6; lepas(f); return; } if (t === m.balikP) { f.hx = -f.hx; f.hz = -f.hz; } if (m.orbit && t > m.orbit[0] && t <= m.orbit[1]) { const [, , c, s] = m.orbit, x = f.dx * c - f.dz * s; f.dz = f.dx * s + f.dz * c; f.dx = x; f.hx = f.dx; f.hz = f.dz; if (o.st === PEGANG) hadap(o, -f.dx, -f.dz); } if (o.st === PEGANG) seret(f, o, m, t); laju(f, 0, 0);
      m.b.forEach((b, k) => { if (b.a === t && o.st === PEGANG) { f.kn |= 1 << k; kenai(S, f, o, b, { lv: m.lv, x: o.x, y: o.y + (b.rebah ? 20 : 95), z: o.z, dx: ox, dz: oz, k, akhir: k === m.b.length - 1 }); } });
      if (S.fs === 1 && t >= m.bk && f.bf && f.bf !== 1 && aksi(S, f, o)) return; if (t >= m.n) { darat(f); ubah(f, DIAM); } return;
    }
    // Bidikan otomatis: penuh selama ancang-ancang, dan mengikuti korban yang terdorong selama pukulannya masih mengenai
    if (t <= m.sl || t <= 2 || m.balik && m.balik.includes(t)) hadap(f, ox, oz); else if (f.ke === 2 && t <= akhirB && !m.tb) hadap(f, ox, oz, .4); else if (m.b.length && t < m.b[0].a && !m.tb) hadap(f, ox, oz, .22);
    if (m.tp) { if (t === 1) S.ev.push({ t: 'niat', i: f.i, lama: m.tp[0], d: m.tp[1] }); if (t === m.tp[0]) pindah(S, f, m, o); }
    if (m.kl) { if (t === 1) S.ev.push({ t: 'niat', i: f.i, lama: m.kl[0][0], d: m.kl[0][2] }); for (const q of m.kl) if (t === q[0]) kilat(S, f, q[1], q[2], o); } if (m.tanam === t) for (const [ux, uz] of TIGA) tandai(S, f, o, o.x + (ox * ux - oz * uz) * 190, o.z + (oz * ux + ox * uz) * 190, 0);
    if (m.tps) for (const tp of m.tps) if (t === tp[0]) pindah(S, f, { tp, ud: m.ud }, o);
    const naikJ = m.ud || f.y > 0; let kejarY = false;
    if (t <= m.sl) {
      const jauh = jarak - m.jk, sisa = m.sl - t + 1; majukan(f, jauh < m.kj * 1.15 ? jepit(jauh / sisa, -4, 28) : m.mj); if (f.y > 0 && o.y > 20 && Math.abs(o.y - f.y) < 240 && jarak < 340) { kejarY = true; naik(f, jepit((o.y - f.y) / sisa, -15, 15)); }
    } else rem(f, f.rm);
    for (const g of m.g) if (g[0] === t) { if (g[1] !== null) majukan(f, g[1]); if (g[2] !== undefined && g[2] !== null) naik(f, g[2]); f.rm = g[3] === undefined ? m.rem : g[3]; }
    geser(f);
    if (naikJ || f.vy > 0) {
      if (!kejarY) naik(f, Math.max(-K.VYMAX, f.vy - K.G * (m.ud ? f.gr : .22))); f.y += f.vy;
      if (f.y <= 0) { const v = -f.vy; darat(f); if (m.jatuh && t >= m.b[m.b.length - 1].a) { if (!f.lj) { f.lj = 40; S.ev.push({ t: 'hantam', i: f.i, x: f.x, z: f.z, no: f.j }); } } else if (m.ud === 1) { S.ev.push({ t: 'darat', i: f.i, x: f.x, z: f.z, v }); if (!m.b.length || t < m.b[0].a) { ubah(f, DIAM); return; } f.f = Math.max(t, m.n - 11); } }
    }
    for (const [kapan, no] of m.pr) if (kapan === t) lempar(S, f, no, o, m.lv);
    if (m.susul && f.ke === 2 && m.susul.includes(t) && (o.st === KENA || o.st === TERBANG)) kenai(S, f, o, t === m.susul[m.susul.length - 1] && m.ba ? m.ba : m.bs, { lv: m.lv, x: o.x, y: o.y + 80, z: o.z, dx: ox, dz: oz, gaib: 1 });
    // sambungan. Melompat sesudah kena = mengangkat lawan lalu mengejarnya ke udara
    if (S.fs === 1 && m.lv < 4) {
      const w = W[f.w], kontak = f.ke > 0, buka = t >= (kontak ? m.bk : m.bw);
      if (f.bf === 2 && t >= (kontak ? m.bk : m.bh) && aksi(S, f, o)) return;
      if (buka && f.bf) {
        if (f.bf === 8) { if (kontak && f.ke === 2 && m.lv === 1 && f.y <= 0 && !m.lo && f.j !== w.au) return void mulai(f, w.au, o); if ((m.lo && kontak || !kontak) && aksi(S, f, o)) { if (m.lo && kontak) { majukan(f, 6); naik(f, 20.5); } return; } }
        else if (f.bf === 1) { if (m.lv > 1 || m.nx >= 0 || !kontak || t >= m.bw || f.sp) { if (aksi(S, f, o, kontak && m.nj >= 0 && t > m.bw + 1 ? m.nj : m.nx)) return; } } else if (f.bf !== 2 && aksi(S, f, o, -1, aslinya(f.j))) return;
      }
      if (!kontak && t < 5 && m.lv === 1 && f.y <= 0 && f.in & IN.TAHAN && f.j !== w.banting && m.b.length && t < m.b[0].a - 1) { jaga(f); return; }
    }
    if (t >= m.n) { if (m.lv === 1 && f.ke > 0 && !m.ud && f.y <= 0 && m.nx >= 0) { f.rt = m.nx; f.rj = m.nj; f.rT = 14; } if (f.y > 0) { f.uc = m.ud && m.lv === 1 && m.nx < 0 ? 1 : f.uc; ubah(f, UDARA); } else { darat(f); ubah(f, DIAM); } }
  }

  // ---------- jurus pamungkas yang kena: letak dua petarung sudah pasti dari datanya (jl, jv) sepanjang satu garis ----------
  // S.as: 1 = adu ketuk, 2 = penyerang menang. S.aw = 0..1000, mulai 500 (sama kuat), besar = penyerang unggul. S.uk = 1 kalau dua pamungkas bertabrakan. Ulti ringan tidak diadu
  function tempat(J, t) { let i = 0; while (i < J.length - 1 && J[i + 1][0] <= t) i++; const b = J[i], a = J[i ? i - 1 : 0], u = jepit((t - b[0]) / (b[4] || 7), 0, 1), e = 1 - (1 - u) * (1 - u) * (1 - u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, u < .5 ? a[3] : b[3]]; }
  const tempatV = (J, t) => { let i = 0; while (i < J.length - 1 && J[i + 1][0] <= t) i++; const b = J[i], a = J[i ? i - 1 : 0], u = jepit((t - b[0]) / (b[3] || 7), 0, 1), e = 1 - (1 - u) * (1 - u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
  function poros(a, x, z) { const m = K.R - 420, l = pjg(x, z); a.ax = l > m ? x * m / l : x; a.az = l > m ? z * m / l : z; }
  function masukAdegan(S, a, d) { a.sp = d.sp = 0; a.un = 1; a.f = 0; a.dx = a.hx; a.dz = a.hz; a.us = Math.max(.78, SKALA[Math.min(d.cb, SKALA.length - 1)]) * (a.wj > 0 ? 1.12 : 1); poros(a, d.x, d.z); for (const f of [a, d]) { f.bk = f.lm = f.kk = f.kw = f.tc = f.tq = 0; laju(f, 0, 0); naik(f, 0); } ubah(d, KUNCI); d.kb = 0; S.as = S.uk = S.lt = 0; S.tb = []; S.ev.push({ t: 'adegan', i: a.i, d: d.i }); }
  function aduUlti(S, a, d) { const [x, z] = selisih(a, d); masukAdegan(S, a, d); a.dx = x; a.dz = z; a.us = 1; poros(a, (a.x + d.x) / 2 + x * 100, (a.z + d.z) / 2 + z * 100); a.f = LIST[a.j].adu[0]; S.as = S.uk = 1; S.aw = 500; S.ev.push({ t: 'aduUlti', i: a.i, x: a.ax, y: 100, z: a.az }); }
  function ketuk(S) { let g = 0; for (const f of S.P) { if (f.tc > 0) f.tc--; if (f.ek) f.tq = 1; if (f.tq && !f.tc) { f.tq = 0; f.tc = K.KETUK; f.kk++; f.kw += S.t; g += f.un ? K.DORONGAN : -K.DORONGAN; S.ev.push({ t: 'ketuk', i: f.i }); } } S.aw = jepit(S.aw + g, 0, 1000); }
  function unggul(S, f, o) { if (S.aw !== 500) return S.aw > 500; if (f.kw !== o.kw) return f.kw < o.kw; return ((S.r + S.t + S.rd) % 2 === 0) === (f.i === 0); }
  // Korban menang adu ketuk: pamungkasnya batal, penyerangnya yang terpental
  function batal(S, f, o) { const [x, z] = [f.dx, f.dz]; f.un = S.as = S.uk = 0; ubah(f, TERBANG); f.stun = 26; f.bb = 0; f.cb = f.lp = 0; f.kb = 24; f.y = Math.max(1, f.y); laju(f, -x * 17, -z * 17); naik(f, 10); hadap(f, x, z); pulih(o); lepas(o); o.kb = 34; if (o.y > 0) naik(o, 4); hadap(o, -x, -z); tambahCk(o, 15); pelan(S, 45); S.ev.push({ t: 'batal', i: o.i, d: f.i, x: (f.x + o.x) / 2, y: (f.y + o.y) / 2 + 95, z: (f.z + o.z) / 2 }); }
  function adegan(S, f, o, m) {
    if (m.adu && f.f === m.adu[0] && !S.as) { S.as = 1; S.aw = 500; for (const q of S.P) q.kk = q.kw = q.tc = q.tq = 0; S.ev.push({ t: 'aduMulai', i: f.i }); }
    if (S.as === 1 && (S.aw <= 0 || S.aw >= 1000 || f.f >= m.adu[1])) {
      const menang = unggul(S, f, o); if (!menang && !S.uk) { batal(S, f, o); return; }
      let a = f; if (!menang) { a = o; o.un = 1; o.st = JURUS; o.j = naikkan(o, W[o.w].ul); o.f = LIST[o.j].adu[1]; o.dx = -f.dx; o.dz = -f.dz; o.ax = f.x; o.az = f.z; poros(o, f.x, f.z); o.us = 1; f.un = 0; ubah(f, KUNCI); } else f.f = m.adu[1]; S.as = 2; S.ev.push({ t: 'aduMenang', i: a.i, d: 1 - a.i }); if (a === o) return;
    }
    const gs = S.as === 1 ? (S.aw - 500) * .07 : 0, bentrok = S.uk && S.as === 1, [x, y, h] = bentrok ? [-200, -m.naik, 1] : tempat(m.jl, f.f), [vx, vy] = bentrok ? [0, -m.naik] : tempatV(m.jv, f.f); f.x = f.ax + f.dx * (x + gs); f.z = f.az + f.dz * (x + gs); f.y = Math.max(0, m.naik + y); f.hx = f.dx * h; f.hz = f.dz * h; laju(f, 0, 0); naik(f, 0);
    if (o.st === KUNCI) {
      const k = .3; o.x += (f.ax + f.dx * (vx + gs) - o.x) * k; o.z += (f.az + f.dz * (vx + gs) - o.z) * k; o.y += (Math.max(0, m.naik + vy) - o.y) * (f.f < 20 ? .14 : .5); if (S.as < 2) tatap(o, f); o.f = f.f;
      for (const p of m.pk) if (p[0] === f.f) { const l = Math.round(p[1] * f.us), akhir = p[0] === m.buang[0]; o.hp = Math.max(S.lat || !akhir ? 1 : 0, o.hp - l); o.cb++; o.cl += l; tambahDr(S, f, l * .06); S.ev.push({ t: 'kena', i: f.i, d: o.i, x: o.x, y: o.y + 90, z: o.z, l, br: p[2], dx: f.hx, dz: f.hz, ulti: 1, cb: o.cb, lv: 4, no: f.j }); if (p[2]) f.bk = o.bk = p[2] > 1 ? 14 : 6; }
      if (f.f === m.buang[0]) { const s = m.buang[1] > 0 ? 1 : -1, v = Math.abs(m.buang[1]); o.st = TERBANG; o.f = 0; o.stun = 40; o.bb = K.BEBAN; o.lp = 1; hadap(o, -f.dx * s, -f.dz * s); laju(o, f.dx * s * v, f.dz * s * v); naik(o, m.buang[2]); o.y = Math.max(1, o.y); if (o.hp <= 0) tamat(S, o, f.dx * s, f.dz * s, v, m.buang[2]); }
    }
    if (f.f >= m.n2) { f.un = S.as = S.uk = 0; if (W[f.w].wujud && !m.ringan) berubah(S, f); if (f.y > 0) ubah(f, UDARA); else { darat(f); ubah(f, DIAM); } S.ev.push({ t: 'adeganUsai', i: f.i }); }
  }

  // ---------- pukulan ----------
  const lebar = (m, b) => m.lb || (b.k[0] <= -40 ? 40 - b.k[0] * .8 : m.lv > 2 ? 74 : 50);
  // Kotak pukulan b milik f (menghadap hx hz) menyentuh badan d?
  // e = jangkauan tambahan (Ossuary waktu bangkit)
  function sentuh(f, b, l, d, e = 0) { const x = d.x - f.x, z = d.z - f.z, a = x * f.hx + z * f.hz, s = Math.abs(x * f.hz - z * f.hx), t = d.st === TERBANG || d.st === KO ? 44 : 28, h = d.st === TERBANG || d.st === KO ? 120 : 168; return a > b.k[0] - t && a < b.k[2] + t + e && s < l + t + e * .6 && f.y + b.k[1] < d.y + h && f.y + b.k[3] > d.y; }
  function kebal(f) { if (f.kb > 0 || f.lp || f.un || f.st === REBAH || f.st === BANGUN || f.st === KUNCI || f.st === KO || f.st === MENANG || f.st === BANGKIT || f.st === PEGANG) return true; const m = LIST[f.j]; return f.st === JURUS && !!m.kb && f.f >= m.kb[0] && f.f <= m.kb[1]; }
  function sasar(f, d) { if (f.st !== JURUS || f.un || LIST[f.j].gl) return -1; const m = LIST[f.j], e = f.wj > 0 && W[f.w].dread && m.lv === 1 ? 26 : 0; for (let k = 0; k < m.b.length; k++) { const b = m.b[k]; if (f.f >= b.a && f.f <= b.z && !(f.kn & 1 << k) && !(b.cekal && (d.y > 20 || d.st === JURUS)) && sentuh(f, b, lebar(m, b), d, e)) return k; } return -1; }
  function menyambar(d, a, lv) { if (d.st !== JURUS || d.un) return -1; const m = LIST[d.j]; if (m.lv > 2 || lv > 2 || m.lv !== lv || m.tb || !m.b.length) return -1; for (let k = 0; k < m.b.length; k++) { const b = m.b[k]; if (d.f >= b.a - 3 && d.f <= b.z + 1 && sentuh(d, b, lebar(m, b), a)) return k; } return -1; }
  function tamat(S, d, dx, dz, v, vy) { d.hp = 0; d.st = KO; d.f = 0; d.lp = 0; d.bk = Math.min(d.bk, 10); v = jepit(v, 11, K.DORONG); laju(d, dx * v, dz * v); naik(d, Math.max(9, vy)); d.y = Math.max(d.y, 1); hadap(d, -dx, -dz); if (S.fs === 1) { S.fs = 2; S.ft = 0; S.lt = 108; S.ev.push({ t: 'ko', i: d.i, x: d.x, y: d.y + 80, z: d.z }); } }
  // Satu-satunya tempat orang menerima pukulan. q: { lv, x, y, z, dx dz (arah dorongan), k, akhir, p (peluru), gaib }
  function kenai(S, a, d, b, q) {
    const ev = (t, o) => S.ev.push({ t, i: a.i, x: q.x, y: q.y, z: q.z, dx: q.dx, dz: q.dz, lv: q.lv, br: b.br, no: q.p ? -1 : a.j, pk: q.p ? q.p.k : -1, k: q.k, ...o }), m = LIST[a.j], { dx, dz } = q, dorong = (f, v, vy) => { laju(f, dx * v, dz * v); naik(f, vy); };
    if (d.st === HINDAR && d.f <= K.HK) { if (d.f <= K.HS && d.hs <= 0) { d.hs = 300; d.sk = 170; d.np = K.NAFAS; tambahCk(d, 8); tambahDr(S, d, 12); a.lm = 70; pelan(S, 30); ev('sakti', { d: d.i }); } else ev('lolos', { d: d.i }); return false; }
    if (d.st === TERJANG && q.p && q.lv === 1) { q.p.n = 0; ev('tebasPeluru', { d: d.i }); return 'balik'; } if (kebal(d) && !(b.pg && d.st === PEGANG)) { if (d.st === JURUS) ev('lolos', { d: d.i }); return false; }
    if (W[d.w].counter && d.kc <= 0 && q.lv === 1 && !q.p && !q.gaib && !b.cekal && S.fs === 1 && d.y <= 0 && d.hp > 0 && (d.st === DIAM || d.st === TAHAN && d.tk > d.tw && d.tp <= 0)) { // pasif Aldi Kobra: pukulan biasa yang datang ditangkis dan dibalas sendiri
      d.kc = W[d.w].counter; S.ev.push({ t: 'counter', i: d.i, x: q.x, y: q.y, z: q.z, dx, dz }); pulih(d); d.stun = 0; mulai(d, W[d.w].balasT, a); d.td = 0; d.kb = 12; tambahDr(S, d, 8); tambahCk(d, 8); pelan(S, 27); ditepis(a); return true;
    }
    const balik = d.rv, awal = !a.ke, wa = W[a.w], wd = W[d.w], tepat = wa.ujung && !q.p && !q.gaib && q.lv < 4 && selisih(a, d)[2] >= wa.ujung ? 1 : 0; if (!q.p && !q.gema) a.ke = Math.max(a.ke, 1);
    if (d.st === TAHAN && !q.gaib && !b.cekal) {
      hadap(d, -dx, -dz); if ((d.tk <= d.tw || d.tp > 0) && q.lv < 4) { // tangkis tepat waktu
        d.tp = 20; d.stun = 0; d.f = 0; d.pr = 18; d.tl = 0; tambahCk(d, 12); tambahDr(S, d, 14); d.np = Math.min(K.NAFAS, d.np + 100); d.bk = 7; pelan(S, 36); ev('tangkis', { d: d.i, p: q.p ? 1 : 0 });
        if (q.p) { const D = PL[q.p.k]; if (!D.vx || D.utuh) { q.p.n = 0; return 'balik'; } q.p.i = d.i; q.p.m = 1; q.p.hx = -q.p.hx; q.p.hz = -q.p.hz; q.p.v = Math.abs(q.p.v) * 1.2; q.p.vy = 0; q.p.n = D.n; return 'balik'; }
        if (q.lv === 1 || q.akhir) { a.tg = Math.max(0, a.tg - 22); a.bk = 12; pulih(a); a.kn = 0; if (a.y > 0) { ubah(a, TERBANG); a.stun = 30; dorong(a, -7, 7); } else { ubah(a, GOYAH); a.stun = a.tg <= 0 ? 66 : 36; if (a.tg <= 0) a.tg = 50; dorong(a, -9, 0); } } else a.bk = 6; return true;
      }
      d.tg -= b.tg * (tepat ? 1.5 : 1); d.tgD = 75; d.hp = Math.max(1, d.hp - Math.ceil(b.l * .1)); tambahCk(d, 1.2); tambahCk(a, 1); if (!q.p) a.bk = Math.min(b.q, 5);
      if (d.tg <= 0) { d.tg = 55; ubah(d, GOYAH); d.stun = 62; d.bk = 12; if (!q.p) a.bk = 10; dorong(d, 9, 0); pelan(S, 33); ev('jebol', { d: d.i }); return true; }
      d.stun = Math.max(8, Math.round(b.s * .6)); d.f = 5; d.bk = Math.min(b.q, 5); dorong(d, jepit(3 + Math.abs(b.vx) * .45, 3, 10), 0); ev('tahan', { d: d.i }); return true;
    }
    const mm = LIST[d.j]; if (d.st === JURUS && !d.un && mm.balas && d.f >= mm.balas[0] && d.f <= mm.balas[1] && q.lv < 4) { S.ev.push({ t: 'salah', i: d.i, x: d.x, y: d.y, z: d.z }); mulai(d, mm.balas[2], a); d.td = 0; d.kb = 12; tambahDr(S, d, 8); pelan(S, 30); if (q.p) { q.p.n = 0; return 'balik'; } if (wd.counter && !q.gaib) ditepis(a); else a.bk = Math.max(a.bk, 10); return true; }
    if (d.st === JURUS && mm.zr && d.f >= mm.zr[0] && d.f <= mm.zr[1] && b.br < 2 && q.lv < 4) { const l = Math.round(b.l * .7); d.hp = Math.max(1, d.hp - l); d.bk = 2; if (!q.p) a.bk = 4; ev('zirah', { d: d.i, l }); return true; }
    if (wd.badak && d.st === JURUS && !d.un && mm.lv < 3 && d.y <= 0 && d.f <= (mm.b.length ? mm.b[mm.b.length - 1].z : 9) && b.br < 1 && q.lv < 3 && d.tg > 0) { const l = Math.round(b.l * .85); d.tg = Math.max(0, d.tg - 12 - b.tg * .8); d.tgD = 75; d.hp = Math.max(1, d.hp - l); d.bk = 2; tambahCk(d, 1.5); if (!q.p) a.bk = Math.min(4, b.q); ev('zirah', { d: d.i, l }); return true; }
    const goyah = d.st === GOYAH, balas = d.st === JURUS && d.f < (mm.b[0] ? mm.b[0].a : 9) || d.st === ISI || d.st === SEGEL; if (goyah) d.stun = 0;
    let tetes = 1; if (wd.tetes && d.tt > 0 && d.tj <= 0 && q.lv < 4 && !q.gema) { d.tt--; d.tj = 26; tetes = .5; S.ev.push({ t: 'tetesPecah', i: d.i, x: d.x, y: d.y + 100, z: d.z, n: d.tt }); }
    const kedip = wa.kedip && a.kp > 0 && !q.p && !q.gema && q.lv < 4 ? 1 : 0; if (kedip) a.kp = 0; if (wa.tanda && (b.tn || q.p && PL[q.p.k].tanda)) tandai(S, a, d, d.x, d.z, 1);
    const l = Math.max(1, Math.round(b.l * tetes * (1 + .012 * a.tt) * SKALA[Math.min(d.cb, SKALA.length - 1)] * (q.gd || a.gd) * (goyah ? 1.2 : balas ? 1.12 : 1) * (tepat ? 1.24 : 1) * (wa.pertama && !d.cb && q.lv < 4 && !q.gema ? wa.pertama : 1) * (a.wj > 0 ? 1.13 : 1) * (kedip ? wa.kedip : 1) * wa.tenaga)), udara = d.y > 0 || d.st === TERBANG; d.hp = S.lat || q.lv === 4 ? Math.max(1, d.hp - l) : d.hp - l; d.cb++; d.cl += l; d.bb += b.bb; if (d.sp) { d.sp = 0; S.ev.push({ t: 'siapUlti', i: d.i, n: 0 }); } d.rt = d.rj = -1; d.rT = 0; if (!wd.gas) d.ps = 0; if (b.br || wd.isi) d.pa = d.pw = d.pn = 0; else d.pn = Math.max(0, d.pn - 12); const lemah = 1 - .028 * Math.min(d.cb, 18);
    if (q.lv < 4) { tambahCk(a, (l * .05 + .5) * (m.lv > 1 && !q.p ? .4 : 1) + (tepat ? 2 : 0)); tambahCk(d, l * .035); } if (wa.jam && awal && !q.gema) for (let c = 0; c < 3; c++) a.ct[c] += 9; if (!q.p && !q.gema) a.ke = 2; if (m.kait && !q.p && !q.gaib && d.hp > 0) { a.pa = 1; a.pw = 270; S.ev.push({ t: 'isi', i: a.i }); }
    if (q.lv < 4) { tambahDr(S, a, l * .15 + 1 + (balas ? 8 : 0)); if (wa.tetes && !q.gaib && a.tt < 5 && ++a.tu >= wa.tetes) { a.tu = 0; a.tt++; S.ev.push({ t: 'tetes', i: a.i, n: a.tt }); } }
    if (wa.panas && !q.gaib) { if (a.pw > 0) { if (q.lv < 4 && !a.gm) a.gm = 7; } else if ((a.pn += wa.panas) >= 100) { a.pn = 0; a.pw = 300; S.ev.push({ t: 'isi', i: a.i }); } } if (!q.gaib) { d.bk = b.q; if (!q.p) a.bk = b.q; } else d.bk = Math.max(d.bk, b.q);
    if (wa.telan && q.lv < 4) a.hp = Math.min(K.HP, a.hp + Math.round(l * wa.telan)); if (wa.khodam && !q.p && !q.gaib && q.lv < 4 && d.hp > 0 && ++a.kd >= wa.khodam) { a.kd = 0; lempar(S, a, wa.khodamP, d, 1); }
    if (b.rc) d.rc = Math.min(420, d.rc + b.rc); if (wa.virus && !q.gema && q.lv < 4 && d.rv <= 0 && (d.vi += wa.virus) >= 100) { d.vi = 0; d.rv = 130; } if (b.rv) d.rv = Math.max(d.rv, b.rv); if (d.rv && !balik) S.ev.push({ t: 'retas', i: a.i, d: d.i, x: d.x, y: d.y, z: d.z });
    if (wd.wujud && !d.wu && d.hp > 0 && d.hp <= K.HP / 2) { d.wu = 1; berubah(S, d); }
    let v = b.vx, vy = b.vy; const [ax, az, jr] = selisih(a, d); if (b.tr) v = jepit((66 - jr) / 5, -9 - 6 * b.tr, 9 + 6 * b.tr); if (b.tk) v = jepit((84 - jr) / b.tk, -K.DORONG, K.DORONG); const px = b.tr || b.tk ? ax : dx, pz = b.tr || b.tk ? az : dz, kirim = (s, t) => { laju(d, px * s, pz * s); naik(d, t); }; if (!b.pg) hadap(d, -px, -pz);
    ev('kena', { d: d.i, l, cb: d.cb, balas: balas ? 1 : 0, udara: udara ? 1 : 0, gaib: q.gaib || 0, gema: q.gema || 0, tepat, kedip, v, vy, cekal: b.cekal || 0 });
    if (q.lv === 4 && d.hp > 0) { masukAdegan(S, a, d); return true; }
    if (d.hp <= 0 && b.pg) { const [hx, hz] = [d.hx, d.hz]; d.bk = a.bk = Math.max(10, b.q); tamat(S, d, px, pz, 11, 9); d.hx = hx; d.hz = hz; laju(d, px * 4, pz * 4); naik(d, 7); return true; }
    if (d.hp <= 0) { d.bk = Math.max(10, b.q); if (!q.p) a.bk = Math.max(10, b.q); tamat(S, d, px, pz, Math.max(11, Math.abs(v)), Math.max(11, vy)); return true; }
    if (q.akhir && !q.p && !q.gaib && !m.gl && S.fs === 1 && S.t - S.sm > 300 && (m.lv === 3 && d.cb >= 5 || m.lv === 1 && m.nx < 0 && d.cb >= 7 || b.br > 0 && d.cb >= 11)) { // penutup kombo: dua-duanya beku selama adegan potongannya diputar (js/sinema.js). Lengkap paling cepat tiap 15 detik, selain itu potongan pendek
      const penuh = S.t - S.sl > 900 && !S.lat ? 1 : 0; S.sm = S.t; if (penuh) S.sl = S.t; S.sn = penuh ? K.SINEMA : K.SINGKAT; S.fk = S.sn; S.fi = -1; S.lt = Math.max(S.lt, 12); S.ev.push({ t: 'puncak', i: a.i, d: d.i, x: d.x, y: d.y + 90, z: d.z, penuh }); }
    else if (S.fs === 1 && !q.gaib && !q.gema && S.fk <= 0) { if (balas && l >= 14) pelan(S, 18, 150); else if (q.akhir && (b.br > 0 || m.lv > 1 && l >= 40)) pelan(S, 24, 210); else if (goyah && !q.p) pelan(S, 15, 150); }
    if (b.pg === 2) return true; if (b.rebah) { const v = b.vx; laju(d, px * v, pz * v); naik(d, 0); d.y = 0; d.vy = 0; S.ev.push({ t: 'lantai', i: d.i, x: d.x, z: d.z, v: 20 + b.br * 5, banting: 1 }); ubah(d, REBAH); return true; }
    if (m.pegang >= 0 && !q.p && !q.gaib && S.fs === 1 && d.y < 90) { pegang(S, a, d, m.pegang); return true; }
    if (d.bb >= K.BEBAN || d.cb >= 26) { d.lp = 1; ubah(d, TERBANG); d.stun = 60; kirim(11, 13); d.y = Math.max(d.y, 1); ev('lepas', { d: d.i }); return true; }
    if (vy || udara) { if (!vy) vy = b.br ? 9 : 7; if (vy > 0) vy *= lemah; else if (d.y < 8) { vy = 12 * lemah; if (!d.pl) { d.pl = 1; S.ev.push({ t: 'lantai', i: d.i, x: d.x, z: d.z, v: 26 }); } } ubah(d, TERBANG); d.stun = Math.round(34 * lemah); kirim(jepit(v, -K.DORONG, K.DORONG), vy); d.y = Math.max(d.y, 1); }
    else { ubah(d, KENA); d.stun = Math.max(9, Math.round(b.s * lemah) + (balas ? 4 : 0)); kirim(jepit(v, -K.DORONG, K.DORONG), 0); if (pjg(d.x, d.z) > K.R - 70 && !q.p) { const s = -Math.min(9, Math.abs(b.vx)); laju(a, ax * s, az * s); } }
    return true;
  }
  const apung = (f, m) => { if (m.ud === 1 && m.nx >= 0 || m.ud === 2 && m.lv === 1) { f.ap++; naik(f, f.ap < 9 ? 5.6 : 2); } };
  function aduBilah(S, a, d, ka, kd) {
    a.kn |= 1 << ka; d.kn |= 1 << kd; a.ke = Math.max(1, a.ke); d.ke = Math.max(1, d.ke); S.ad++; S.adT = 95; const besar = S.ad >= 4, [x, z] = selisih(a, d); S.ev.push({ t: 'adu', i: a.i, x: (a.x + d.x) / 2, y: (a.y + d.y) / 2 + 100, z: (a.z + d.z) / 2, n: S.ad, besar: besar ? 1 : 0 });
    for (const [f, s] of [[a, -1], [d, 1]]) { tambahCk(f, 3); f.bk = besar ? 13 : 7; if (besar) { ubah(f, f.y > 0 ? TERBANG : KENA); f.stun = f.y > 0 ? 10 : 20; laju(f, x * s * 23, z * s * 23); naik(f, f.y > 0 ? 7 : 0); } else { laju(f, x * s * 6, z * s * 6); if (f.y > 0) naik(f, 4); } } if (besar) { S.ad = 0; pelan(S, 36); }
  }
  function pukulan(S, p, q) {
    const kp = sasar(p, q), kq = sasar(q, p); if (kp < 0 && kq < 0) return;
    const siapUlti = f => f.st === JURUS && !f.un && LIST[f.j].lv === 4 && f.f <= LIST[f.j].b[0].z + 2; if ((kp >= 0 && LIST[p.j].lv === 4 || kq >= 0 && LIST[q.j].lv === 4) && siapUlti(p) && siapUlti(q) && !LIST[p.j].ringan === !LIST[q.j].ringan) { if (LIST[p.j].ringan) { S.ad = 3; aduBilah(S, p, q, 0, 0); } else aduUlti(S, p, q); return; }
    const lp = LIST[p.j], lq = LIST[q.j]; let a = kp >= 0, b = kq >= 0; // dua-duanya dihitung dulu, baru dijalankan, jadi tidak ada yang diuntungkan urutan
    if (a && b) { if (lp.lv === lq.lv && lp.lv < 3 && !lp.tb && !lq.tb) { aduBilah(S, p, q, kp, kq); return; } const kelas = m => m.lv - (m.ringan ? .5 : 0); if (kelas(lp) > kelas(lq)) b = false; else if (kelas(lq) > kelas(lp)) a = false; }
    else if (a) { const k = menyambar(q, p, lp.lv); if (k >= 0 && !lp.tb && !lp.b[kp].cekal) { aduBilah(S, p, q, kp, k); return; } } else { const k = menyambar(p, q, lq.lv); if (k >= 0 && !lq.tb && !lq.b[kq].cekal) { aduBilah(S, p, q, k, kq); return; } }
    const jalankan = (f, d, k, m) => { const B = m.b[k], [sx, sz, jr] = selisih(f, d), r = Math.min(14, jr); f.kn |= 1 << k; const kena = kenai(S, f, d, B, { lv: m.lv, x: d.x - sx * r, y: jepit(f.y + (B.k[1] + B.k[3]) / 2 * .85, d.y + 30, d.y + 140), z: d.z - sz * r, dx: m.tb ? f.hx : sx, dz: m.tb ? f.hz : sz, k, akhir: k === m.b.length - 1 }); if (kena && f.st === JURUS && f.y > 0) apung(f, m); };
    if (a) jalankan(p, q, kp, lp); if (b) jalankan(q, p, kq, lq);
  }
  function terbangkan(S) {
    // d = masih ditandai (belum bisa kena), m = sisa kena, j = jeda antar kena, balik = pulang ke pemiliknya, utuh = tidak bisa ditebas
    for (const p of S.tb) {
      const D = PL[p.k], d = S.P[1 - p.i], a = S.P[p.i]; if (p.d > 0) { p.d--; continue; } if (p.j > 0) p.j--; const pulang = D.balik && p.n <= D.n - D.balik; if (D.balik && p.n === D.n - D.balik) { p.m = D.kali; p.j = 0; }
      const [ax, az, aj] = pulang ? selisih(p, a) : selisih(p, d); if (pulang) { p.hx = ax; p.hz = az; } else if (p.v && D.n - p.n < 40 && aj > 110 && ax * p.hx + az * p.hz > .3) hadap(p, ax, az, p.lv > 1 ? .05 : .02); // mengejar sedikit
      const maju = (d.x - p.x) * p.hx + (d.z - p.z) * p.hz, pelan = p.v && siaga(d) && maju > 0 && maju < D.w + 170; if (pelan) { d.gu = Math.max(0, d.gu - 1.5); if (!p.pl) { p.pl = 1; S.ev.push({ t: 'sela', i: d.i, x: p.x, y: p.y, z: p.z }); } }
      const v = pelan ? p.v * .5 : p.v; p.x += p.hx * v; p.z += p.hz * v; p.y += p.vy; if (p.v && !p.vy && !D.utuh && d.y > 40 && aj < 500) p.y += jepit(d.y + 90 - p.y, -6, 6); if (--p.n <= 0 || pjg(p.x, p.z) > K.R + 60 || pulang && aj < 46) { p.n = 0; if (D.tanda) tandai(S, a, d, p.x, p.z, 0); continue; } if (p.vy < 0 && p.y < 60) { p.n = 0; S.ev.push({ t: 'tancap', i: p.i, x: p.x, z: p.z, k: p.k }); if (D.tanda) tandai(S, a, d, p.x, p.z, 0); continue; }
      const kotak = { x: p.x, y: 0, z: p.z, hx: p.hx, hz: p.hz }, b = { k: [-D.w, p.y - D.t, D.w, p.y + D.t] }, l = Math.max(36, Math.min(130, D.w * .85));
      if (d.st === JURUS && !d.un && !D.utuh) { const m = LIST[d.j], g = { x: p.x, z: p.z, y: p.y - 60, st: 0 }; if (m.lv >= p.lv - 1 && m.b.some(c => d.f >= c.a && d.f <= c.z && sentuh(d, c, lebar(m, c), g))) { p.n = 0; d.ke = Math.max(1, d.ke); S.ev.push({ t: 'tebasPeluru', i: d.i, x: p.x, y: p.y, z: p.z }); continue; } }
      if (S.fs === 1 && p.j <= 0 && sentuh(kotak, b, l, d)) { const [sx, sz] = selisih(a, d), h = kenai(S, a, d, D.b, { lv: p.lv, x: d.x, y: d.y + 90, z: d.z, dx: p.v ? p.hx : sx, dz: p.v ? p.hz : sz, p, gd: p.gd }); if (h === true) { if (--p.m > 0) p.j = 11; else p.n = 0; } }
      for (const q of S.tb) if (q !== p && q.i !== p.i && q.n > 0 && p.n > 0 && !q.d && !D.utuh && !PL[q.k].utuh && pjg(q.x - p.x, q.z - p.z) < 70 && Math.abs(q.y - p.y) < 110) { S.ev.push({ t: 'adu', i: p.i, x: (p.x + q.x) / 2, y: p.y, z: (p.z + q.z) / 2, n: 1, besar: 0 }); if (p.lv >= q.lv) q.n = 0; if (q.lv >= p.lv) p.n = 0; }
    }
    S.tb = S.tb.filter(p => p.n > 0);
  }

  // ---------- satu langkah ----------
  function pisah(p, q) { for (const f of [p, q]) if (f.y > K.ATAP) { f.y = K.ATAP; if (f.vy > 0) naik(f, 0); } else if (f.y > K.ATAP * .7 && f.vy > 0) naik(f, f.vy * .9);
    const lewat = f => f.st === HINDAR || f.st === KUNCI || f.st === REBAH || f.st === BANGUN || f.st === KO || f.st === TERBANG || f.st === PEGANG || f.un || f.st === JURUS && (LIST[f.j].tb || LIST[f.j].gl); if (!lewat(p) && !lewat(q) && Math.abs(p.y - q.y) < 120) { const [x, z, d] = selisih(p, q), j = 64 - d; if (j > 0) { const g = Math.min(j / 2, 6); p.x -= x * g; p.z -= z * g; q.x += x * g; q.z += z * g; } } if (!p.un && !q.un) { dalam(p); dalam(q); }
  }
  function fase(S) {
    S.ft++; const [p, q] = S.P;
    if (S.fs === 0) { if (S.ft >= 96) { S.fs = 1; S.ft = 0; S.ev.push({ t: 'mulai' }); } }
    else if (S.fs === 1) { if (S.lat) { for (const f of S.P) { if (f.st === DIAM) f.hp = Math.min(K.HP, f.hp + 8); f.ck = Math.min(K.CAKRA, f.ck + .5); f.gb = K.GANTI; } } else if (!p.un && !q.un && --S.wk <= 0) { S.fs = 2; S.ft = 30; S.ev.push({ t: 'habis' }); } }
    else if (S.fs === 2) { if (S.ft >= 46) for (const f of S.P) if (f.st === DIAM && f.hp > S.P[1 - f.i].hp) ubah(f, MENANG); if (S.ft >= 160) { const a = p.hp > q.hp ? 0 : q.hp > p.hp ? 1 : -1; if (a >= 0) S.mg[a]++; S.fs = a >= 0 && S.mg[a] >= S.target ? 4 : 3; S.ft = 0; S.ev.push({ t: S.fs === 4 ? 'selesai' : 'ronde', i: a }); } }
    else if (S.fs === 3 && S.ft >= 46) { S.rd++; rondeBaru(S); S.ev.push({ t: 'masuk' }); }
  }
  function langkah(S, a, b) {
    S.t++; S.ev.length = 0; S.maju = 0; const [p, q] = S.P; catat(S, p, a); catat(S, q, b); if (S.as === 1) ketuk(S);
    if (S.fk > 0) { if (--S.fk === 0) S.sn = 0; return S; } if (S.lt > 0) { S.lt--; if (S.lt % 3) return S; }
    S.maju = 1; fase(S); if (S.adT > 0 && --S.adT === 0) S.ad = 0; const P = S.P[0], Q = S.P[1];
    // urutan bergantian tiap langkah supaya tidak ada yang selalu diuntungkan
    if (S.t & 1) { langkahF(S, P, Q); langkahF(S, Q, P); } else { langkahF(S, Q, P); langkahF(S, P, Q); } if (W[P.w].tanda) urusTanda(S, P, Q); if (W[Q.w].tanda) urusTanda(S, Q, P); pisah(P, Q); if (S.fs === 1) pukulan(S, P, Q); terbangkan(S); return S;
  }
  return { K, IN, ST, LIST, W, PL, DJ, ARAH, buat, salin, langkah, sentuh, lebar, kebal, mampu, bisaBangkit, selisih, pjg };
})();
if (typeof module !== 'undefined') module.exports = Laga;
