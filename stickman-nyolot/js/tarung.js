// Simulasi pertarungan: 60 langkah per detik, hanya memakai + - * / dan akar, jadi hasilnya sama di semua HP dan bisa jalan di Node.
// Keadaan (S) hanya berisi angka. Tidak ada gambar, waktu nyata, atau Math.random di sini.
// Hero = data di jurus.js (W): rantai serang, cabang, jurus, ulti, dan pasifnya. Tidak ada pilihan senjata.
// Aturan momentum: laju hanya diubah lewat atur(), selalu DIGANTI (bukan ditumpuk) dan dibatasi. Kombo dibatasi beban 100, pantulan tembok dan lantai masing-masing sekali.
const Tarung = (() => {
  const { LIST, W, PL } = typeof Jurus !== 'undefined' ? Jurus : require('./jurus.js');
  const K = { PATAH: 80 /* lama sempoyongan waktu tulangnya patah */, L: 860, G: .95, AKSEL: 1.7, REM: 1.5, LOMPAT: 19.5, UDARA: .7, VMAX: 80, VYMAX: 42, DORONG: 30, HL: 25, HN: 21, HK: 13, HS: 9, PAR: 9, NAFAS: 300, BEBAN: 100, HP: 1000, WAKTU: 5400, ATAP: 600, KETUK: 4, DORONGAN: 40 }; // KETUK = jeda paling pendek antar ketukan (15 per detik, lebih cepat dari jari siapa pun). DORONGAN = geseran tiap ketukan, sama besar untuk dua-duanya. Bar adu ketuk SELALU mulai dari tengah (500): siapa cepat dia yang menang
  const IN = { KIRI: 1, KANAN: 2, ATAS: 4, BAWAH: 8, SERANG: 16, HINDAR: 32, TAHAN: 64, J1: 128, J2: 256, J3: 512, ULTI: 1024, LOMPAT: 2048 };
  const ST = { DIAM: 0, UDARA: 1, JURUS: 2, TAHAN: 3, HINDAR: 4, KENA: 5, TERBANG: 6, REBAH: 7, BANGUN: 8, GOYAH: 9, KUNCI: 10, KO: 11, MENANG: 12 };
  const { DIAM, UDARA, JURUS, TAHAN, HINDAR, KENA, TERBANG, REBAH, BANGUN, GOYAH, KUNCI, KO, MENANG } = ST;
  const SKALA = [1, 1, 1, .93, .87, .8, .74, .68, .63, .58, .53, .49, .45, .42, .39, .36, .34, .32, .3];
  const GEMA = { l: 9, s: 16, vx: 3, vy: 0, q: 1, tg: 0, bb: 1.5, br: 0, tr: 0, li: 0 }; // pukulan susulan dari pita Keplak yang sedang panas
  const TEKAN = [[IN.ULTI, 7], [IN.J3, 6], [IN.J2, 5], [IN.J1, 4], [IN.HINDAR, 2], [IN.LOMPAT, 8], [IN.SERANG, 1]]; // urutan kalau ditekan bersamaan: yang kiri menang
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, tanda = v => v > 0 ? 1 : v < 0 ? -1 : 0, dekat = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d), arah = n => (n & IN.KANAN ? 1 : 0) - (n & IN.KIRI ? 1 : 0);

  // ---------- keadaan ----------
  const petarung = (i, w) => ({ i, w, x: i ? 210 : -210, y: 0, vx: 0, vy: 0, h: i ? -1 : 1, st: DIAM, f: 0, j: 0, ke: 0, kn: 0, rm: .8, gr: 1, hp: K.HP, tg: 100, tgD: 0, ul: 0, b: [0, 0, 0], np: K.NAFAS, bk: 0, lm: 0, kb: 0, stun: 0, cb: 0, cl: 0, bb: 0, pt: 0, pl: 0, lp: 0,
    ap: 0, lo: 0, dh: 0, uc: 0, tk: 0, tw: 0, tl: 0, tlT: 0, tp: 0, pr: 0, hs: 0, sk: 0, in: 0, bf: 0, bt: 0, ba: 0, th: 0, ar: 0, gd: 1, un: 0, ax: 0, us: 1, lj: 0, et: 0, an: 0, td: 0, tn: 0, nj: 0, rt: -1, rj: -1, rT: 0, ps: 0, pa: 0, pn: 0, pw: 0, gm: 0, ek: 0, tc: 0, tq: 0, kk: 0, kw: 0, wj: 0, wu: 0, kd: 0, ks: 0, kl: 0, mu: 0, gu: W[w].jarak, lb: 0, rv: 0, vi: 0, rc: 0, rk: 0, ct: [0, 0, 0] });
  // rt rj rT = sambungan rantai yang masih diingat (biasa, cabang tunda, sisa waktunya). ps pa = pasif yang sedang diisi dan sudah terisi. pn pw gm = panas Keplak, sisa waktu pasif, dan jeda gemanya. ek tc kk kw = adu ketuk (kk = jumlah ketukan, kw = jumlah waktunya, dipakai kalau seri). wj wu = sisa wujud kedua Gelang dan sudah dipakai di ronde ini. kd = hitungan khodam Sisik. ks kl = kaki yang memulai jurus ini dan jurus berikutnya (Kebut). mu = musim di sekitar Mendung. gu = sisa garis ukur Jarak, lb = langkah yang masih diperlambat olehnya
  // rv = sisa langkah kiri kanannya tertukar (Retas), vi = persen virusnya, rc = sisa racun (Kebul), rk = persen tulangnya yang sudah retak (Bogem), ct = jam tiap bidak (Sekak)
  // an = aba-aba tambahan tiap petarung (langkah) sebelum serangan pembuka, dipakai untuk bot supaya bisa ditangkis dengan refleks
  function buat({ w = [0, 0], target = 2, seed = 1, latihan = 0, an = [0, 0] } = {}) { const S = { t: 0, fs: 0, ft: 0, r: seed | 0 || 1, wk: K.WAKTU, mg: [0, 0], rd: 1, target, lat: latihan, lt: 0, fk: 0, fi: 0, ad: 0, adT: 0, maju: 1, as: 0, aw: 0, uk: 0, sn: 0, sm: -9999, sl: -9999, sc: 0, P: [petarung(0, w[0]), petarung(1, w[1])], tb: [], ev: [] }; S.P.forEach((f, i) => { f.an = an[i]; }); return S; }
  const salin = S => ({ ...S, mg: S.mg.slice(), P: S.P.map(f => ({ ...f, b: f.b.slice(), ct: f.ct.slice() })), tb: S.tb.map(p => ({ ...p })), ev: [] });
  function rondeBaru(S) { S.P = S.P.map(f => { const n = petarung(f.i, f.w); n.ul = f.ul; n.in = f.in; n.an = f.an; return n; }); S.tb = []; S.wk = K.WAKTU; S.fs = S.ft = S.lt = S.fk = S.ad = S.adT = S.as = S.aw = S.uk = S.sn = 0; }

  // Satu-satunya pintu untuk mengubah laju. null = biarkan
  function atur(f, vx, vy) { if (vx !== null) f.vx = jepit(vx, -K.VMAX, K.VMAX); if (vy !== null) f.vy = jepit(vy, -K.VYMAX, K.VYMAX); }
  function ubah(f, st) { f.st = st; f.f = 0; }
  function pulih(f) { f.cb = f.cl = f.bb = f.pt = f.pl = f.lp = 0; }
  const hadap = (f, ox) => ox > f.x ? 1 : ox < f.x ? -1 : f.h;
  const lepas = f => ubah(f, f.y > 0 ? UDARA : DIAM);

  // ---------- tombol ----------
  // Tekanan disimpan 11 langkah, jadi menekan sedikit terlalu cepat tetap jalan
  function catat(f, n) { if (f.rv > 0) n = n & ~3 | (n & 1) << 1 | (n & 2) >> 1; const b = n & ~f.in; f.in = n; f.ek = b & IN.SERANG ? 1 : 0; for (const [bit, a] of TEKAN) if (b & bit) { f.bf = a; f.bt = 11; f.ba = n; break; } if (b & IN.TAHAN) f.et = 1; f.th = n & IN.SERANG ? f.th + 1 : 0; }
  function mulai(f, no, ox) { const m = LIST[no]; f.td = f.an && f.st !== JURUS && m.lv < 4 ? Math.round(f.an * (m.lv > 1 ? .7 : f.y > 0 ? .5 : 1)) : 0; f.tn = f.td; f.nj++; if (m.kaki) { f.ks = f.kl; f.kl = (f.kl + m.kaki) % 2; } ubah(f, JURUS); f.j = no; f.ke = f.kn = f.un = 0; f.rm = m.rem; f.gr = m.gr; f.bf = 0; f.gd = 1; f.lb = 0; if (W[f.w].musim && m.lv < 4 && m.el !== f.mu) { f.mu = m.el; f.gd = W[f.w].musim; } f.rt = f.rj = -1; f.rT = 0; if (!W[f.w].gas) f.ps = 0; if (no === W[f.w].ap) f.pa = f.pw = 0; f.h = hadap(f, ox); atur(f, f.vx * .3, f.y > 0 ? f.vy * .3 : 0); return true; }
  function jaga(f, ulang) { if (!ulang) { ubah(f, TAHAN); f.stun = 0; } f.tk = f.et = 0; f.tw = Math.max(2, K.PAR - f.tl * 3); f.tl = Math.min(3, f.tl + 1); f.tlT = 36; }
  // Jalankan tombol yang tersimpan. lanjut = sambungan jurus yang sedang jalan (-1 = mulai dari awal), kecuali = jurus yang tidak boleh diulang
  function aksi(S, f, o, ox, lanjut = -1, kecuali = -1) {
    const w = W[f.w], a = f.bf, d = arah(f.ba), udara = f.y > 0;
    if (a === 1) {
      if (udara) { if (f.uc || f.ap > 9) return false; return mulai(f, lanjut >= 0 ? lanjut : f.ba & IN.BAWAH ? w.ub : w.u, ox); }
      if (f.ba & IN.ATAS) return mulai(f, w.au, ox); if (d && d === -tanda(ox - f.x)) return mulai(f, w.ab, ox);
      if (lanjut >= 0) return mulai(f, lanjut, ox); if (f.pa && w.ap >= 0 && (!w.kait || Math.abs(ox - f.x) > w.jauh + 40)) return mulai(f, w.ap, ox);
      return mulai(f, d && d === tanda(ox - f.x) && Math.abs(ox - f.x) > w.jauh + 60 ? w.af : w.a, ox);
    }
    if (a >= 4 && a <= 6) {
      const c = a - 4, n = f.b[c], kuat = n >= 3 || f.sk > 0; if (!n && !f.sk) { S.ev.push({ t: 'kosong', i: f.i, c }); f.bf = 0; return false; } const no = w.j[c][kuat ? 1 : 0]; if (no === kecuali) return false;
      const gd = n === 2 && !kuat ? 1.3 : 1; if (f.sk > 0) f.sk = 0; else f.b[c] = 0; mulai(f, no, ox); f.gd *= gd; S.ev.push({ t: 'jurus', i: f.i, c, kuat: kuat ? 1 : 0 }); return true;
    }
    if (a === 7) { if (f.ul < 100) { S.ev.push({ t: 'kosong', i: f.i, c: 3 }); f.bf = 0; return false; } f.ul = 0; mulai(f, w.ul, ox); S.fk = LIST[w.ul].beku; S.fi = f.i; S.ev.push({ t: 'ulti', i: f.i }); return true; }
    if (a === 2) { if (f.np < 100 || (udara && f.dh)) return false; f.np -= 100; if (udara) f.dh = 1; f.bf = 0; const m = LIST[f.j]; if (w.lanjutHindar && f.st === JURUS && m.lv === 1 && m.nx >= 0 && !m.ud) { f.rt = m.nx; f.rj = -1; f.rT = 48; } ubah(f, HINDAR); f.ar = d || -hadap(f, ox); atur(f, f.ar * K.HL, 0); S.ev.push({ t: 'hindar', i: f.i, x: f.x, y: f.y, ar: f.ar }); return true; }
    if (a === 8) { if (udara && f.lo > 0) return false; if (udara) f.lo = 1; f.bf = 0; ubah(f, UDARA); atur(f, d * 7.5, udara ? K.LOMPAT * .9 : K.LOMPAT); f.y = Math.max(f.y, 1); S.ev.push({ t: 'lompat', i: f.i, x: f.x, y: f.y, dua: udara ? 1 : 0 }); return true; }
    return false;
  }

  // Garis ukur Jarak: serangan yang baru diayunkan ke arahnya jadi setengah laju sebelum sampai. Hanya selama ia tidak sedang menyerang atau dipukul, dan tiap kali memakan sepertiga garisnya
  const jalanJarak = f => f.st !== KENA && f.st !== TERBANG && f.st !== KUNCI && f.st !== GOYAH, siaga = d => W[d.w].jarak && d.gu >= 30 && (d.st === DIAM || d.st === TAHAN || d.st === UDARA);
  function sela(S, a, d) { if (a.st !== JURUS || a.un || a.f !== 2 || !siaga(d)) return; const m = LIST[a.j]; if (m.lv > 3 || !m.b.length || m.b[0].a < 4 || Math.abs(d.x - a.x) > m.b[0].k[2] + 90 || Math.abs(d.y - a.y) > 150) return; d.gu -= 30; a.lb = m.lv > 1 ? 12 : 14; S.ev.push({ t: 'sela', i: d.i, x: (a.x + d.x) / 2, y: d.y + 92 }); }
  // ---------- gerak satu petarung ----------
  function darat(S, f) { f.y = 0; f.vy = 0; f.ap = f.lo = f.dh = f.uc = 0; }
  function langkahF(S, f, o, ox, oy) {
    if (f.bk > 0) { f.bk--; return; } if (f.lm > 0) { f.lm--; if (f.lm % 3) return; } if (f.lb > 0) { f.lb--; if (f.lb % 2) return; }
    if (S.fs === 1) sela(S, f, o); const wj = W[f.w].jarak; if (wj && jalanJarak(f)) f.gu = Math.min(wj, f.gu + .2);
    if (f.bt > 0 && --f.bt === 0) f.bf = 0; if (f.kb > 0) f.kb--; if (f.hs > 0) f.hs--; if (f.sk > 0) f.sk--; if (f.pr > 0) f.pr--; if (f.lj > 0) f.lj--; if (f.tlT > 0 && --f.tlT === 0) f.tl = 0; if (f.st !== HINDAR) f.np = Math.min(K.NAFAS, f.np + 1.7); if (f.tgD > 0) f.tgD--; else f.tg = Math.min(100, f.tg + .5); if (f.rT > 0 && --f.rT === 0) f.rt = f.rj = -1;
    if (f.rv > 0) f.rv--; if (f.rc > 0 && S.fs === 1) { f.rc--; if (f.rc % 7 === 0 && f.hp > 1) f.hp--; } if (W[f.w].jam && S.fs === 1) for (let c = 0; c < 3; c++) if (f.b[c] < 3 && ++f.ct[c] >= W[f.w].jam[c]) { f.ct[c] = 0; f.b[c]++; }
    const jalan = S.fs === 1, isi = W[f.w].isi, ingat = f.rT > 0 ? f.rj >= 0 ? f.rj : f.rt : -1; f.f++; if (isi && jalan && !f.pa) { if (f.st === TAHAN || f.st === DIAM && Math.abs(f.vx) < 2.5) { if (++f.ps >= isi) { f.pa = 1; f.ps = 0; S.ev.push({ t: 'isi', i: f.i }); } } else if (f.st !== DIAM) f.ps = 0; }
    if (W[f.w].gas && jalan && !f.pa && (f.st === DIAM || f.st === HINDAR) && Math.abs(f.vx) > 4 && (f.ps += Math.abs(f.vx)) >= W[f.w].gas) { f.pa = 1; f.ps = 0; S.ev.push({ t: 'isi', i: f.i }); }
    if (f.wj > 0) f.wj--; if (f.pw > 0 && --f.pw === 0) f.pa = 0; if (f.pn > 0 && f.st !== JURUS) f.pn = Math.max(0, f.pn - .12); if (f.gm > 0 && --f.gm === 0 && S.fs === 1 && (o.st === KENA || o.st === TERBANG) && Math.abs(ox - f.x) < 250) kenai(S, f, o, GEMA, { lv: 1, x: o.x, y: o.y + 84, arah: f.h, gaib: 1, gema: 1 });
    switch (f.st) {
      case DIAM: { darat(S, f); if (jalan) { if (f.bf && aksi(S, f, o, ox, f.bf === 1 ? ingat : -1)) return; if (f.in & IN.TAHAN) { jaga(f); return; } } const d = jalan ? arah(f.in) : 0; atur(f, d ? dekat(f.vx, d * W[f.w].lari * (f.wj > 0 ? 1.14 : 1), K.AKSEL) : dekat(f.vx, 0, K.REM), 0); f.h = d || hadap(f, ox); f.x += f.vx; break; }
      case UDARA: { if (jalan && f.bf && aksi(S, f, o, ox)) return; const d = jalan ? arah(f.in) : 0; atur(f, dekat(f.vx, d * 8.5, d ? K.UDARA : .1), Math.max(-27, f.vy - K.G)); f.x += f.vx; f.y += f.vy; f.h = hadap(f, ox); if (f.y <= 0) { darat(S, f); ubah(f, DIAM); S.ev.push({ t: 'darat', i: f.i, x: f.x }); } break; }
      case TAHAN: { if (f.et && f.f > 3) jaga(f, true); f.et = 0; f.tk++; if (f.tp > 0) f.tp--; atur(f, f.vx * .78, 0); f.x += f.vx; if (f.stun > 0) { f.stun--; break; } f.h = hadap(f, ox); if (jalan && f.bf && aksi(S, f, o, ox)) return; if ((!(f.in & IN.TAHAN) || !jalan) && f.f >= 5) lepas(f); break; }
      case HINDAR: { const t = f.f; atur(f, t <= 10 ? f.ar * K.HL : f.vx * .74, f.y > 0 ? (t <= 12 ? 0 : f.vy - K.G) : 0); f.x += f.vx; f.y += f.vy; if (f.y <= 0) darat(S, f); if (t >= 11 && jalan) { f.h = hadap(f, ox); if (f.bf && aksi(S, f, o, ox, f.bf === 1 && f.y <= 0 ? ingat >= 0 ? ingat : W[f.w].af : -1)) return; if (t >= 13 && f.in & IN.TAHAN && f.y <= 0) { jaga(f); return; } } if (t >= K.HN) lepas(f); break; }
      case JURUS: langkahJurus(S, f, o, ox, oy); break;
      case KENA: atur(f, f.vx * .87, 0); f.x += f.vx; if (--f.stun <= 0) { pulih(f); lepas(f); } break;
      case GOYAH: atur(f, f.vx * .88, 0); f.x += f.vx; if (--f.stun <= 0) { pulih(f); f.kb = 6; lepas(f); } break;
      case TERBANG: case KO: melayang(S, f, o); break;
      case REBAH: atur(f, f.vx * .86, 0); f.x += f.vx; if (jalan && f.f <= 12 && f.bf === 2) { pulih(f); f.bf = 0; ubah(f, HINDAR); f.ar = arah(f.ba) || -hadap(f, ox); S.ev.push({ t: 'guling', i: f.i, x: f.x }); return; } if (f.f >= 25) ubah(f, BANGUN); break;
      case BANGUN: atur(f, 0, 0); if (f.f >= 17) { pulih(f); f.kb = 9; f.bf = 0; ubah(f, DIAM); } break;
      case MENANG: atur(f, dekat(f.vx, 0, K.REM), f.y > 0 ? f.vy - K.G : 0); f.x += f.vx; f.y = Math.max(0, f.y + f.vy); break;
    }
  }
  function melayang(S, f, o) {
    const g = K.G * (1 + .05 * Math.min(14, f.cb)); if (f.st === KO && f.y <= 0 && f.vy <= 0) { atur(f, f.vx * .9, 0); f.x += f.vx; return; }
    if (f.stun > 0) f.stun--; atur(f, f.vx * .992, f.vy - g); f.x += f.vx; f.y += f.vy;
    if (Math.abs(f.x) > K.L - 30) { const s = tanda(f.x); if (f.vx * s > 12 && !f.pt) { f.pt = 1; S.ev.push({ t: 'tembok', i: f.i, x: s * K.L, y: f.y, v: Math.abs(f.vx) }); atur(f, -f.vx * .34, Math.max(f.vy, 9.5)); f.y = Math.max(f.y, 1); f.bk = 5; f.h = s; } else if (f.vx * s > 0) atur(f, 0, null); f.x = s * (K.L - 30); }
    if (f.st === TERBANG && S.fs === 1 && !f.lp && f.stun <= 0 && f.y > 30 && f.bf === 2) { pulih(f); f.bf = 0; f.kb = 14; ubah(f, UDARA); atur(f, arah(f.ba) * 8, 9); S.ev.push({ t: 'salto', i: f.i, x: f.x, y: f.y }); return; }
    if (f.y <= 0 && f.vy < 0) { const v = -f.vy; f.y = 0; if (v > 17 && !f.pl) { f.pl = 1; atur(f, f.vx * .6, jepit(v * .4, 9, 13.5)); f.y = 1; f.bk = 3; S.ev.push({ t: 'lantai', i: f.i, x: f.x, v }); } else { S.ev.push({ t: 'jatuh', i: f.i, x: f.x, v }); atur(f, f.vx * .55, 0); if (f.st === KO) { f.y = 0; } else { darat(S, f); ubah(f, REBAH); } } }
  }
  // Pindah sekejap ke belakang lawan. Kalau di belakangnya tembok, muncul di depannya; kalau lawannya kejauhan, hanya maju
  function pindah(f, m, ox, oy, S) {
    const x0 = f.x, y0 = f.y, s = tanda(ox - f.x) || f.h; if (Math.abs(ox - f.x) < 430 && Math.abs(oy - f.y) < 330) { f.x = ox + s * m.tp[1]; if (Math.abs(f.x) > K.L - 40) f.x = ox - s * m.tp[1]; f.y = oy > 40 || m.ud ? Math.max(1, oy + (m.ud ? 12 : 0)) : 0; } else f.x += s * 240;
    f.x = jepit(f.x, 40 - K.L, K.L - 40); f.h = hadap(f, ox); atur(f, 0, 0); S.ev.push({ t: 'pindah', i: f.i, x0, y0, x: f.x, y: f.y });
  }
  function lempar(S, f, no, ox, lv) { const p = PL[no], x = p.sasar ? jepit(ox + f.h * p.dx, 30 - K.L, K.L - 30) : f.x + f.h * p.dx, y = p.sasar ? p.y : f.y + p.y; S.tb.push({ i: f.i, k: no, x, y, vx: f.h * p.vx, vy: p.vy, n: p.n, lv, h: f.h, gd: f.gd, d: p.tunda, m: p.kali, j: 0, u: S.t }); S.ev.push({ t: 'tembak', i: f.i, x: p.sasar ? x : f.x, y, k: no }); }
  // Wujud kedua: lebih kencang, lebih sakit, dan darahnya ditambal sedikit
  function berubah(S, f) { f.wj = W[f.w].wujud; f.hp = Math.min(K.HP, f.hp + 30); f.np = K.NAFAS; S.ev.push({ t: 'wujud', i: f.i, x: f.x, y: f.y }); }
  function langkahJurus(S, f, o, ox, oy) {
    const m = LIST[f.j]; if (f.un) { adegan(S, f, o, m); return; } if (f.td > 0) { const h = Math.max(1, Math.floor((m.sl || (m.b[0] ? m.b[0].a : 6)) * .6)); if (f.f > h) { if (f.td === f.tn) S.ev.push({ t: 'isyarat', i: f.i, x: f.x, y: f.y + 90, lv: m.lv }); f.f = h; f.td--; atur(f, f.vx * .8, f.y > 0 ? f.vy * .5 : 0); f.x += f.vx; f.h = hadap(f, ox); return; } } const t = f.f;
    if (m.balik && m.balik.includes(t)) f.h = hadap(f, ox);
    if (m.tp) { if (t === 1) S.ev.push({ t: 'niat', i: f.i, lama: m.tp[0], d: m.tp[1] }); if (t === m.tp[0]) pindah(f, m, ox, oy, S); }
    const naik = m.ud || f.y > 0; let kejarY = false;
    if (t <= m.sl) {
      const d = (ox - f.x) * f.h, sisa = m.sl - t + 1, jauh = d - m.jk; atur(f, f.h * (d > 0 && jauh < m.kj ? jepit(jauh / sisa, -4, 26) : m.mj), null);
      if (f.y > 0 && oy > 20 && Math.abs(oy - f.y) < 240 && Math.abs(d) < 320) { kejarY = true; atur(f, null, jepit((oy - f.y) / sisa, -15, 15)); }
    } else atur(f, f.vx * f.rm, null);
    for (const g of m.g) if (g[0] === t) { atur(f, g[1] === null ? null : g[1] * f.h, g[2] === undefined ? null : g[2]); f.rm = g[3] === undefined ? m.rem : g[3]; }
    f.x += f.vx;
    if (naik || f.vy > 0) {
      if (!kejarY) atur(f, null, Math.max(-K.VYMAX, f.vy - K.G * (m.ud ? f.gr : .22))); f.y += f.vy;
      if (f.y <= 0) { const v = -f.vy; darat(S, f); if (m.jatuh && t >= m.b[m.b.length - 1].a) { if (!f.lj) { f.lj = 40; S.ev.push({ t: 'hantam', i: f.i, x: f.x, no: f.j }); } } else if (m.ud === 1) { S.ev.push({ t: 'darat', i: f.i, x: f.x, v }); if (t < m.b[0].a) { ubah(f, DIAM); return; } f.f = Math.max(t, m.n - 11); } }
    }
    for (const [kapan, no] of m.pr) if (kapan === t) lempar(S, f, no, ox, m.lv);
    if (m.susul && f.ke === 2 && m.susul.includes(t) && (o.st === KENA || o.st === TERBANG)) kenai(S, f, o, t === m.susul[m.susul.length - 1] && m.ba ? m.ba : m.bs, { lv: m.lv, x: o.x, y: o.y + 80, arah: f.h, gaib: 1 });
    // sambungan
    if (S.fs === 1 && m.lv < 4) {
      const kontak = f.ke > 0, buka = t >= (kontak ? m.bk : m.bw), au = W[f.w].au;
      if (f.bf === 2 && t >= (kontak ? m.bk : m.bh) && aksi(S, f, o, ox)) return;
      if (buka && f.bf) { if (f.bf === 8) { if ((m.lo && kontak || !kontak) && aksi(S, f, o, ox)) { if (m.lo && kontak) atur(f, f.h * 5, 20.5); return; } } else if (f.bf === 1) { if (m.lv > 1 || m.nx >= 0 || !kontak || t >= m.bw || f.ba & IN.ATAS) { if (aksi(S, f, o, ox, kontak && m.nj >= 0 && t > m.bw + 1 ? m.nj : m.nx)) return; } } else if (f.bf !== 2 && aksi(S, f, o, ox, -1, f.j)) return; }
      if (kontak && m.nj >= 0 && t === m.bw + 1) S.ev.push({ t: 'irama', i: f.i });
      if (buka && kontak && f.th >= 13 && m.lv === 1 && !m.ud && f.y <= 0 && f.j !== au) { f.th = 0; mulai(f, au, ox); return; } // tombol serang ditahan = angkat lawan
      if (buka && f.in & IN.TAHAN && f.y <= 0 && t >= (kontak ? m.bk + 2 : m.bw)) { jaga(f); return; }
    }
    if (f.f >= m.n) { if (m.ud === 1 && m.nx < 0) f.uc = 1; if (m.nj >= 0 && f.ke > 0) { f.rj = m.nj; f.rT = 20; } lepas(f); }
  }
  // ---------- ulti yang kena ----------
  // Letak dua petarung sudah pasti dari datanya (jl, jv), jadi tidak ada fisika yang bisa kacau. S.as: 1 = sedang adu ketuk, 2 = penyerang menang, 3 = batal. S.aw = 0..1000, besar = penyerang unggul
  function tempat(J, t) { let i = 0; while (i < J.length - 1 && J[i + 1][0] <= t) i++; const b = J[i], a = J[i ? i - 1 : 0], u = jepit((t - b[0]) / (b[4] || 7), 0, 1), e = 1 - (1 - u) * (1 - u) * (1 - u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, u < .5 ? a[3] : b[3]]; }
  const tempatV = (J, t) => { let i = 0; while (i < J.length - 1 && J[i + 1][0] <= t) i++; const b = J[i], a = J[i ? i - 1 : 0], u = jepit((t - b[0]) / (b[3] || 7), 0, 1), e = 1 - (1 - u) * (1 - u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
  function masukAdegan(S, a, d) { a.un = 1; a.f = 0; a.ar = a.h; a.us = Math.max(.78, SKALA[Math.min(d.cb, SKALA.length - 1)]); a.ax = jepit(d.x, 290 - K.L, K.L - 290); for (const f of [a, d]) { f.bk = f.lm = f.kk = f.kw = f.tc = f.tq = 0; atur(f, 0, 0); } ubah(d, KUNCI); d.kb = 0; S.as = S.uk = S.lt = 0; }
  // Dua ulti bertemu: tidak ada yang kena duluan, langsung adu ketuk dari tengah. Yang menang, ultinya yang jalan
  function aduUlti(S, a, d) { const s = d.x > a.x ? 1 : -1, x = (a.x + d.x) / 2; masukAdegan(S, a, d); a.ar = s; a.us = 1; a.ax = jepit(x + s * 75, 290 - K.L, K.L - 290); a.f = LIST[a.j].adu[0]; S.as = S.uk = 1; S.aw = 500; S.ev.push({ t: 'aduUlti', i: a.i, x, y: 100 }); }
  function ketuk(S) { let g = 0; for (const f of S.P) { if (f.tc > 0) f.tc--; if (f.ek) f.tq = 1; if (f.tq && !f.tc) { f.tq = 0; f.tc = K.KETUK; f.kk++; f.kw += S.t; g += f.un ? K.DORONGAN : -K.DORONGAN; S.ev.push({ t: 'ketuk', i: f.i }); } } S.aw = jepit(S.aw + g, 0, 1000); }
  // Waktunya habis dan ketukannya sama banyak: yang ketukannya lebih dulu masuk yang menang. Kalau itu pun persis sama, undian dari seed, bukan selalu penyerang atau selalu yang diserang
  function unggul(S, f, o) { if (S.aw !== 500) return S.aw > 500; if (f.kw !== o.kw) return f.kw < o.kw; return ((S.r + S.t + S.rd) % 2 === 0) === (f.i === 0); }
  function batal(S, f, o) { const s = f.ar; S.as = 3; f.un = 0; for (const [p, a] of [[f, -s], [o, s]]) { pulih(p); ubah(p, UDARA); p.y = Math.max(1, p.y); p.kb = 46; p.bf = p.ap = p.lo = p.dh = p.uc = 0; atur(p, a * 15, 10); } o.ul = Math.min(100, o.ul + 20); S.ev.push({ t: 'batal', i: f.i, d: o.i, x: (f.x + o.x) / 2, y: Math.max(f.y, o.y) + 90 }); }
  function adegan(S, f, o, m) {
    const t = f.f; if (t === m.adu[0] && !S.as) { S.as = 1; S.aw = 500; S.ev.push({ t: 'aduKetuk', i: f.i }); }
    if (S.as === 1 && (S.aw <= 0 || S.aw >= 1000 || t >= m.adu[1])) {
      const menang = unggul(S, f, o); if (!menang && !S.uk) { batal(S, f, o); return; }
      let a = f; if (!menang) { a = o; o.un = 1; o.st = JURUS; o.j = W[o.w].ul; o.f = LIST[o.j].adu[1]; o.ar = -f.ar; o.ax = f.x; o.us = 1; f.un = 0; ubah(f, KUNCI); } else f.f = m.adu[1]; S.as = 2; S.ev.push({ t: 'aduMenang', i: a.i, d: 1 - a.i }); if (a === o) return;
    }
    const geser = S.as === 1 ? (S.aw - 500) * .07 : 0, bentrok = S.uk && S.as === 1, [x, y, h] = bentrok ? [-150, -m.naik, 1] : tempat(m.jl, f.f), [vx, vy] = bentrok ? [0, -m.naik] : tempatV(m.jv, f.f); f.x = jepit(f.ax + f.ar * (x + geser), 30 - K.L, K.L - 30); f.y = Math.max(0, m.naik + y); f.h = f.ar * h; atur(f, 0, 0);
    if (o.st === KUNCI) { o.x += (f.ax + f.ar * (vx + geser) - o.x) * .3; o.y += (Math.max(0, m.naik + vy) - o.y) * (t < 20 ? .14 : .5); if (S.as < 2) o.h = hadap(o, f.x); o.f = t; for (const p of m.pk) if (p[0] === f.f) { const l = Math.round(p[1] * f.us), akhir = p[0] === m.buang[0]; o.hp = Math.max(S.lat || !akhir ? 1 : 0, o.hp - l); o.cb++; o.cl += l; S.ev.push({ t: 'kena', i: f.i, d: o.i, x: o.x, y: o.y + 90, l, br: p[2], arah: f.h, ulti: 1, cb: o.cb, lv: 4 }); if (p[2]) f.bk = o.bk = p[2] > 1 ? 14 : 6; }
      if (f.f === m.buang[0]) { o.st = TERBANG; o.f = 0; o.stun = 40; o.bb = K.BEBAN; o.lp = 1; o.h = m.buang[1] > 0 ? -f.ar : f.ar; atur(o, f.ar * m.buang[1], m.buang[2]); o.y = Math.max(1, o.y); if (o.hp <= 0) tamat(S, f, o, f.ar * m.buang[1], m.buang[2]); } }
    if (f.f >= m.n2) { f.un = S.as = S.uk = 0; if (W[f.w].wujud) berubah(S, f); f.y > 0 ? ubah(f, UDARA) : (darat(S, f), ubah(f, DIAM)); }
  }

  // ---------- pukulan ----------
  const kotak = (f, b) => f.h > 0 ? [f.x + b.k[0], f.y + b.k[1], f.x + b.k[2], f.y + b.k[3]] : [f.x - b.k[2], f.y + b.k[1], f.x - b.k[0], f.y + b.k[3]];
  const badan = f => f.st === TERBANG || f.st === KO ? [f.x - 44, f.y, f.x + 44, f.y + 120] : f.y > 0 ? [f.x - 30, f.y, f.x + 30, f.y + 165] : [f.x - 27, 0, f.x + 27, 168];
  const potong = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  function kebal(f) { if (f.kb > 0 || f.lp || f.un || f.st === REBAH || f.st === BANGUN || f.st === KUNCI || f.st === KO || f.st === MENANG) return true; const m = LIST[f.j]; return f.st === JURUS && !!m.kb && f.f >= m.kb[0] && f.f <= m.kb[1]; }
  // Nomor pukulan yang sedang aktif dan menyentuh d, atau -1
  function sasar(f, d) { if (f.st !== JURUS || f.un) return -1; const m = LIST[f.j], B = badan(d); for (let k = 0; k < m.b.length; k++) { const b = m.b[k]; if (f.f >= b.a && f.f <= b.z && !(f.kn & 1 << k) && potong(kotak(f, b), B)) return k; } return -1; }
  // Bilah lawan juga sedang (atau sebentar lagi) menyambar ke arahku? Itu namanya adu bilah
  function menyambar(d, a, lv) { if (d.st !== JURUS || d.un) return -1; const m = LIST[d.j]; if (m.lv > 2 || lv > 2 || m.lv !== lv || m.tb || !m.b.length || d.h !== hadap(d, a.x)) return -1; for (let k = 0; k < m.b.length; k++) { const b = m.b[k]; if (d.f >= b.a - 3 && d.f <= b.z + 1 && potong(kotak(d, b), badan(a))) return k; } return -1; }
  function bola(f, c) { if (W[f.w].jam) { if (c >= 0) f.ct[c] += 14; return; } if (c >= 0 && f.b[c] < 3) f.b[c]++; }
  function tamat(S, a, d, vx, vy) { d.hp = 0; d.st = KO; d.f = 0; d.lp = 0; d.bk = Math.min(d.bk, 10); atur(d, jepit(vx, -K.DORONG, K.DORONG), Math.max(9, vy)); d.y = Math.max(d.y, 1); d.h = vx > 0 ? -1 : 1; if (S.fs === 1) { S.fs = 2; S.ft = 0; S.lt = 78; S.ev.push({ t: 'ko', i: d.i, x: d.x, y: d.y + 80 }); } }
  // Satu-satunya tempat orang menerima pukulan. q: { lv, x, y, arah, or, k, akhir, p (peluru), gaib }
  function kenai(S, a, d, b, q) {
    const ev = (t, o) => S.ev.push({ t, i: a.i, x: q.x, y: q.y, arah: q.arah, lv: q.lv, br: b.br, no: q.p ? -1 : a.j, k: q.k, ...o }), m = LIST[a.j];
    if (d.st === HINDAR && d.f <= K.HK) { if (d.f <= K.HS && d.hs <= 0) { d.hs = 300; d.sk = 170; d.np = K.NAFAS; d.ul = Math.min(100, d.ul + 8); a.lm = 75; ev('sakti', { d: d.i }); } else ev('lolos', { d: d.i }); return false; }
    if (kebal(d)) { if (d.st === JURUS) ev('lolos', { d: d.i }); return false; }
    const balik = d.rv, awal = !a.ke, wa = W[a.w], wd = W[d.w], tepat = wa.ujung && !q.p && !q.gaib && q.lv < 4 && (d.x - a.x) * a.h >= wa.ujung ? 1 : 0; if (!q.p && !q.gema) a.ke = Math.max(a.ke, 1);
    if (d.st === TAHAN && !q.gaib) {
      if ((d.tk <= d.tw || d.tp > 0) && q.lv < 4) { // tangkis tepat waktu
        d.tp = 20; d.stun = 0; d.f = 0; d.pr = 18; d.tl = 0; d.ul = Math.min(100, d.ul + 11); d.np = Math.min(K.NAFAS, d.np + 100); d.bk = 7; bola(d, d.b[0] <= d.b[1] ? (d.b[0] <= d.b[2] ? 0 : 2) : d.b[1] <= d.b[2] ? 1 : 2); S.lt = Math.max(S.lt, 15); ev('tangkis', { d: d.i, p: q.p ? 1 : 0 });
        if (q.p) { if (!PL[q.p.k].vx || PL[q.p.k].utuh) { q.p.n = 0; return 'balik'; } q.p.i = d.i; q.p.m = 1; q.p.h = -q.p.h; atur(q.p, -q.p.vx * 1.2, 0); q.p.n = PL[q.p.k].n; return 'balik'; }
        if (q.lv === 1 || q.akhir) { a.tg = Math.max(0, a.tg - 22); a.bk = 12; pulih(a); a.kn = 0; if (a.y > 0) { ubah(a, TERBANG); a.stun = 30; atur(a, -a.h * 7, 7); } else { ubah(a, GOYAH); a.stun = a.tg <= 0 ? 66 : 38; if (a.tg <= 0) a.tg = 50; atur(a, -a.h * 9, 0); } } else a.bk = 6; return true;
      }
      d.tg -= b.tg * (tepat ? 1.5 : 1); d.tgD = 75; d.hp = Math.max(1, d.hp - Math.ceil(b.l * .1)); d.ul = Math.min(100, d.ul + 1.5); a.ul = Math.min(100, a.ul + 1.2); d.h = -q.arah || d.h; if (!q.p) a.bk = Math.min(b.q, 5); if (awal && !q.p) bola(a, m.or);
      if (d.tg <= 0) { d.tg = 55; ubah(d, GOYAH); d.stun = 62; d.bk = 12; if (!q.p) a.bk = 10; atur(d, q.arah * 9, 0); S.lt = Math.max(S.lt, 12); ev('jebol', { d: d.i }); return true; }
      d.stun = Math.max(8, Math.round(b.s * .6)); d.f = 5; d.bk = Math.min(b.q, 5); atur(d, q.arah * jepit(3 + Math.abs(b.vx) * .45, 3, 10), 0); if (Math.abs(d.x) > K.L - 60 && !q.p) atur(a, -q.arah * 7, null); ev('tahan', { d: d.i }); return true;
    }
    const mm = LIST[d.j]; if (d.st === JURUS && mm.zr && d.f >= mm.zr[0] && d.f <= mm.zr[1] && b.br < 2 && q.lv < 4) { const l = Math.round(b.l * .7); d.hp = Math.max(1, d.hp - l); d.bk = 2; if (!q.p) a.bk = 4; ev('zirah', { d: d.i, l }); return true; }
    // Ambruk tidak goyah waktu mengayun, asal yang kena bukan pukulan berat dan pertahanannya belum habis
    if (wd.badak && d.st === JURUS && !d.un && mm.lv < 3 && d.y <= 0 && d.f <= (mm.b.length ? mm.b[mm.b.length - 1].z : 9) && b.br < 1 && q.lv < 3 && d.tg > 0) { const l = Math.round(b.l * .85); d.tg = Math.max(0, d.tg - 12 - b.tg * .8); d.tgD = 75; d.hp = Math.max(1, d.hp - l); d.bk = 2; d.ul = Math.min(100, d.ul + 1.5); if (!q.p) { a.bk = Math.min(4, b.q); if (awal) bola(a, m.or); } ev('zirah', { d: d.i, l }); return true; }
    const goyah = d.st === GOYAH, balas = d.st === JURUS && d.f < (mm.b[0] ? mm.b[0].a : 9); if (goyah) d.stun = 0;
    const l = Math.max(1, Math.round(b.l * SKALA[Math.min(d.cb, SKALA.length - 1)] * (q.gd || a.gd) * (goyah ? 1.2 : balas ? 1.12 : 1) * (tepat ? 1.24 : 1) * (wa.pertama && !d.cb && q.lv < 4 && !q.gema ? wa.pertama : 1) * (a.wj > 0 ? 1.08 : 1))), udara = d.y > 0 || d.st === TERBANG; d.hp = S.lat || q.lv === 4 ? Math.max(1, d.hp - l) : d.hp - l; d.cb++; d.cl += l; d.bb += b.bb; d.rt = d.rj = -1; d.rT = 0; if (!wd.gas) d.ps = 0; if (b.br || wd.isi) d.pa = d.pw = d.pn = 0; else d.pn = Math.max(0, d.pn - 12); const lemah = 1 - .028 * Math.min(d.cb, 18);
    a.ul = Math.min(100, a.ul + l * .085 + .6); d.ul = Math.min(100, d.ul + l * .06); if (awal && !q.p && !q.gema) { bola(a, m.or); if (tepat) bola(a, m.or); } if (!q.p && !q.gema) a.ke = 2; if (m.kait && !q.p && !q.gaib && d.hp > 0) { if (!a.pa) bola(a, m.or); a.pa = 1; a.pw = 270; S.ev.push({ t: 'isi', i: a.i }); } if (wa.panas && !q.gaib) { if (a.pw > 0) { if (q.lv < 4 && !a.gm) a.gm = 7; } else if ((a.pn += wa.panas) >= 100) { a.pn = 0; a.pw = 300; S.ev.push({ t: 'isi', i: a.i }); } } if (!q.gaib) { d.bk = b.q; if (!q.p) a.bk = b.q; } else d.bk = Math.max(d.bk, b.q);
    if (wa.telan && q.lv < 4) a.hp = Math.min(K.HP, a.hp + Math.round(l * wa.telan)); if (wa.khodam && !q.p && !q.gaib && q.lv < 4 && d.hp > 0 && ++a.kd >= wa.khodam) { a.kd = 0; lempar(S, a, wa.khodamP, d.x, 1); }
    if (b.rc) d.rc = Math.min(420, d.rc + b.rc); if (wa.virus && !q.gema && q.lv < 4 && d.rv <= 0 && (d.vi += wa.virus) >= 100) { d.vi = 0; d.rv = 130; } if (b.rv) d.rv = Math.max(d.rv, b.rv); if (wa.retak && !q.gema && q.lv < 4) d.rk = Math.min(100, d.rk + wa.retak + b.br * 5); if (d.rv && !balik) S.ev.push({ t: 'retas', i: a.i, d: d.i, x: d.x, y: d.y });
    if (wd.wujud && !d.wu && d.hp > 0 && d.hp <= K.HP / 2) { d.wu = 1; berubah(S, d); }
    let vx = b.vx * q.arah, vy = b.vy; if (b.tr) vx = jepit((a.x + a.h * 66 - d.x) / 5, -9 - 6 * b.tr, 9 + 6 * b.tr); if (b.tk) vx = jepit((a.x + a.h * 84 - d.x) / b.tk, -K.DORONG, K.DORONG); if (q.arah) d.h = -q.arah;
    ev('kena', { d: d.i, l, cb: d.cb, balas: balas ? 1 : 0, udara: udara ? 1 : 0, gaib: q.gaib || 0, gema: q.gema || 0, tepat, vx, vy });
    if (q.lv === 4 && d.hp > 0) { masukAdegan(S, a, d); return true; }
    if (d.hp <= 0) { tamat(S, a, d, tanda(vx || q.arah) * Math.max(11, Math.abs(vx)), Math.max(11, vy)); d.bk = Math.max(10, b.q); if (!q.p) a.bk = Math.max(10, b.q); return true; }
    if (q.akhir && !q.p && !q.gaib && !S.lat && S.fs === 1 && ((m.lv === 3 || m.lv === 1 && m.nx < 0) && d.cb >= 6 || b.br > 0 && d.cb >= 11)) sinema(S, a, d);
    if (wa.retak && d.rk >= 100 && !S.lat && !vy && !udara && b.br && d.bb < K.BEBAN) { d.rk = 0; ubah(d, GOYAH); d.stun = K.PATAH; d.bk = Math.max(d.bk, 14); if (!q.p) a.bk = d.bk; atur(d, q.arah * 3, 0); S.lt = Math.max(S.lt, 14); ev('patah', { d: d.i }); return true; }
    if (d.bb >= K.BEBAN || d.cb >= 24) { d.lp = 1; ubah(d, TERBANG); d.stun = 60; atur(d, q.arah * 10, 13); d.y = Math.max(d.y, 1); ev('lepas', { d: d.i }); return true; }
    if (vy || udara) { if (!vy) vy = b.br ? 9 : 7; if (vy > 0) vy *= lemah; else if (d.y < 8) { vy = 12 * lemah; if (!d.pl) { d.pl = 1; S.ev.push({ t: 'lantai', i: d.i, x: d.x, v: 26 }); } } ubah(d, TERBANG); d.stun = Math.round(34 * lemah); atur(d, jepit(vx, -K.DORONG, K.DORONG), vy); d.y = Math.max(d.y, 1); }
    else { ubah(d, KENA); d.stun = Math.max(9, Math.round(b.s * lemah) + (balas ? 4 : 0)); atur(d, jepit(vx, -K.DORONG, K.DORONG), 0); if (Math.abs(d.x) > K.L - 60 && !q.p) atur(a, -q.arah * Math.min(9, Math.abs(b.vx)), null); }
    return true;
  }
  // Rantai yang sampai ujung: dua-duanya berhenti sebentar dan js/sinema.js memutar potongan adegannya. Yang penuh paling cepat 15 detik sekali, yang singkat 4 detik sekali. sn = lamanya, sm = kapan yang penuh terakhir, sc = hitungannya
  function sinema(S, a, d) { const l = S.t - S.sm, penuh = l > 900; if (S.fk > 0 || !penuh && (l < 240 || S.t - S.sl < 240)) return; if (penuh) S.sm = S.t; S.sl = S.t; S.fk = S.sn = penuh ? 106 : 38; S.fi = a.i; d.hp = Math.max(1, d.hp - (penuh ? 24 : 8)); S.ev.push({ t: 'sinema', i: a.i, d: d.i, k: penuh ? 3 : S.sc++ % 3 }); }
  const apung = (f, m) => { if (m.ud === 1 && m.nx >= 0 || m.ud === 2 && m.lv === 1) { f.ap++; atur(f, null, f.ap < 9 ? 5.6 : 2); } };
  function aduBilah(S, a, d, ka, kd) {
    a.kn |= 1 << ka; d.kn |= 1 << kd; a.ke = Math.max(1, a.ke); d.ke = Math.max(1, d.ke); S.ad++; S.adT = 95; const x = (a.x + d.x) / 2, y = (a.y + d.y) / 2 + 100, besar = S.ad >= 4; S.ev.push({ t: 'adu', i: a.i, x, y, n: S.ad, besar: besar ? 1 : 0 });
    for (const f of [a, d]) { f.ul = Math.min(100, f.ul + 3); f.bk = besar ? 13 : 7; const s = f.x < x ? -1 : f.x > x ? 1 : f.i ? 1 : -1; if (besar) { ubah(f, KENA); f.stun = 20; if (f.y > 0) { ubah(f, TERBANG); f.stun = 10; } atur(f, s * 23, f.y > 0 ? 7 : 0); } else atur(f, s * 6, f.y > 0 ? 4 : null); } if (besar) { S.ad = 0; S.lt = Math.max(S.lt, 24); }
  }
  function pukulan(S, p, q) {
    const kp = sasar(p, q), kq = sasar(q, p); if (kp < 0 && kq < 0) return;
    const siapUlti = f => f.st === JURUS && !f.un && LIST[f.j].lv === 4 && f.f <= LIST[f.j].b[0].z + 2; if ((kp >= 0 && LIST[p.j].lv === 4 || kq >= 0 && LIST[q.j].lv === 4) && siapUlti(p) && siapUlti(q)) { aduUlti(S, p, q); return; }
    const lp = LIST[p.j], lq = LIST[q.j]; let a = kp >= 0, b = kq >= 0; // dua-duanya dihitung dulu, baru dijalankan, jadi tidak ada yang diuntungkan urutan
    if (a && b) { if (lp.lv === lq.lv && lp.lv < 3 && !lp.tb && !lq.tb) { aduBilah(S, p, q, kp, kq); return; } if (lp.lv > lq.lv) b = false; else if (lq.lv > lp.lv) a = false; }
    else if (a) { const k = menyambar(q, p, lp.lv); if (k >= 0 && !lp.tb) { aduBilah(S, p, q, kp, k); return; } } else { const k = menyambar(p, q, lq.lv); if (k >= 0 && !lq.tb) { aduBilah(S, p, q, k, kq); return; } }
    const jalankan = (f, d, k, m) => { const B = m.b[k], s = tanda(d.x - f.x) || f.h; f.kn |= 1 << k; const kena = kenai(S, f, d, B, { lv: m.lv, x: d.x - s * 14, y: jepit(d.y + (B.k[1] + B.k[3]) / 2 * .85, d.y + 30, d.y + 140), arah: m.tb ? f.h : s, k, akhir: k === m.b.length - 1 }); if (kena && f.st === JURUS && f.y > 0) apung(f, m); };
    if (a) jalankan(p, q, kp, lp); if (b) jalankan(q, p, kq, lq);
  }
  function terbangkan(S) {
    // d = masih ditandai (belum bisa kena), m = sisa kena, j = jeda antar kena, balik = pulang ke pemiliknya, utuh = tidak bisa ditebas
    for (const p of S.tb) { const D = PL[p.k], d = S.P[1 - p.i], a = S.P[p.i]; if (p.d > 0) { p.d--; continue; } if (p.j > 0) p.j--; const pulang = D.balik && p.n <= D.n - D.balik; if (D.balik && p.n === D.n - D.balik) { p.vx = -p.vx; p.h = -p.h; p.m = D.kali; p.j = 0; } const pelan = p.vx && siaga(d) && Math.abs(p.x - d.x) < D.w + 170 && (d.x - p.x) * p.h > 0; if (pelan) { d.gu = Math.max(0, d.gu - 1.5); if (!p.pl) { p.pl = 1; S.ev.push({ t: 'sela', i: d.i, x: p.x, y: p.y }); } } p.x += pelan ? p.vx * .5 : p.vx; p.y += p.vy; if (--p.n <= 0 || Math.abs(p.x) > K.L + 80 || pulang && (a.x - p.x) * p.h < 40) { p.n = 0; continue; } if (p.vy < 0 && p.y < 60) { p.n = 0; S.ev.push({ t: 'tancap', i: p.i, x: p.x, k: p.k }); } const r = [p.x - D.w, p.y - D.t, p.x + D.w, p.y + D.t];
      if (d.st === JURUS && !d.un && !D.utuh) { const m = LIST[d.j]; if (m.lv >= p.lv - 1 && m.b.some(b => d.f >= b.a && d.f <= b.z && potong(kotak(d, b), r))) { p.n = 0; d.ke = Math.max(1, d.ke); S.ev.push({ t: 'tebasPeluru', i: d.i, x: p.x, y: p.y }); continue; } }
      if (S.fs === 1 && p.j <= 0 && potong(r, badan(d))) { const h = kenai(S, a, d, D.b, { lv: p.lv, x: d.x, y: d.y + 90, arah: p.h, p, gd: p.gd }); if (h === true) { if (--p.m > 0) p.j = 11; else p.n = 0; } }
      for (const q of S.tb) if (q !== p && q.i !== p.i && q.n > 0 && p.n > 0 && !q.d && !D.utuh && !PL[q.k].utuh && Math.abs(q.x - p.x) < 60 && Math.abs(q.y - p.y) < 110) { S.ev.push({ t: 'adu', i: p.i, x: (p.x + q.x) / 2, y: p.y, n: 1, besar: 0 }); if (p.lv >= q.lv) q.n = 0; if (q.lv >= p.lv) p.n = 0; } }
    S.tb = S.tb.filter(p => p.n > 0);
  }

  // ---------- satu langkah ----------
  function pisah(p, q) { for (const f of [p, q]) if (f.y > K.ATAP) { f.y = K.ATAP; if (f.vy > 0) atur(f, null, 0); } else if (f.y > K.ATAP * .7 && f.vy > 0) atur(f, null, f.vy * .9); // badan tidak boleh bertumpuk, dan tidak ada yang keluar arena
    const lewat = f => f.st === HINDAR || f.st === KUNCI || f.st === REBAH || f.st === BANGUN || f.st === KO || f.st === TERBANG || f.un || f.st === JURUS && LIST[f.j].tb; const batas = f => { const b = K.L - 28; if (f.x > b) { f.x = b; if (f.vx > 0) atur(f, 0, null); } else if (f.x < -b) { f.x = -b; if (f.vx < 0) atur(f, 0, null); } };
    if (!lewat(p) && !lewat(q) && Math.abs(p.y - q.y) < 120) { const d = q.x - p.x, j = 66 - Math.abs(d); if (j > 0) { const s = d > 0 ? 1 : d < 0 ? -1 : 1, g = Math.min(j / 2, 6); p.x -= s * g; q.x += s * g; } } batas(p); batas(q);
  }
  function fase(S) {
    S.ft++; const [p, q] = S.P;
    if (S.fs === 0) { if (S.ft >= 80) { S.fs = 1; S.ft = 0; S.ev.push({ t: 'mulai' }); } }
    else if (S.fs === 1) { if (S.lat) { for (const f of S.P) if (f.st === DIAM) f.hp = Math.min(K.HP, f.hp + 8); } else if (!p.un && !q.un && --S.wk <= 0) { S.fs = 2; S.ft = 30; S.ev.push({ t: 'habis' }); } }
    else if (S.fs === 2) { if (S.ft >= 46) for (const f of S.P) if (f.st === DIAM && f.hp > S.P[1 - f.i].hp) ubah(f, MENANG); if (S.ft >= 150) { const a = p.hp > q.hp ? 0 : q.hp > p.hp ? 1 : -1; if (a >= 0) S.mg[a]++; S.fs = a >= 0 && S.mg[a] >= S.target ? 4 : 3; S.ft = 0; S.ev.push({ t: S.fs === 4 ? 'selesai' : 'ronde', i: a }); } }
    else if (S.fs === 3 && S.ft >= 46) { S.rd++; rondeBaru(S); S.ev.push({ t: 'masuk' }); }
  }
  function langkah(S, a, b) {
    S.t++; S.ev.length = 0; S.maju = 0; const [p, q] = S.P; catat(p, a); catat(q, b); if (S.as === 1) ketuk(S); else if (S.as === 3) S.as = 0;
    if (S.fk > 0) { if (--S.fk === 0) S.sn = 0; return S; } if (S.lt > 0) { S.lt--; if (S.lt % 3) return S; }
    S.maju = 1; fase(S); if (S.adT > 0 && --S.adT === 0) S.ad = 0; const P = S.P[0], Q = S.P[1], px = P.x, py = P.y, qx = Q.x, qy = Q.y;
    langkahF(S, P, Q, qx, qy); langkahF(S, Q, P, px, py); pisah(P, Q); if (S.fs === 1) pukulan(S, P, Q); terbangkan(S); return S;
  }
  return { K, IN, ST, LIST, W, PL, buat, salin, langkah, kotak, badan, kebal };
})();
if (typeof module !== 'undefined') module.exports = Tarung;
