// Balon tanda tanya dan skill acak. Hitungannya murni (bisa dijalankan di Node), gambarnya di bagian bawah.
//   Balonnya di tempat yang sama untuk semua pemain (Lintasan.barisBalon). Yang memungut dan yang memakai mengabari yang lain,
//   dan yang memutuskan kena atau tidak selalu perangkat korbannya, sama seperti luka dan tabrakan.
const Kejutan = (() => {
  const Lt = typeof Lintasan !== 'undefined' ? Lintasan : require('./lintasan.js'), At = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), { bungkus, jepit } = Lt;
  // Urutannya jadi nomor di jaringan: tambah di belakang saja
  const DAFTAR = [
    { id: 'rudal', nama: 'Rudal Nyasar', ket: 'Ngejar yang di depanmu' }, { id: 'tinju', nama: 'Tinju Pegas', ket: 'Bogem yang paling dekat' }, { id: 'balon', nama: 'Balon Hajatan', ket: 'Lawan kebawa terbang' },
    { id: 'sandal', nama: 'Sandal Emak', ket: 'Jatuh dari langit ke yang paling depan' }, { id: 'jelantah', nama: 'Minyak Jelantah', ket: 'Tumpah di belakangmu' }, { id: 'asap', nama: 'Cumi Darat', ket: 'Tinta ke semua yang di depan' },
    { id: 'jamu', nama: 'Jamu Pahit', ket: 'Setir lawan jadi kebalik' }, { id: 'cabe', nama: 'Cabe Rawit', ket: 'Ngacir 3 detik' }, { id: 'helm', nama: 'Helm Proyek', ket: 'Nahan satu serangan' },
  ];
  const NO = Object.fromEntries(DAFTAR.map((d, i) => [d.id, i])), K = { undi: 1.15, isiLagi: 5, jangkauTinju: 95, lamaCabe: 3, lamaHelm: 14, umurJelantah: 28 };
  // Yang di belakang dapat kartu yang lebih jahat, yang di depan dapat kartu bertahan. f = 0 paling depan, 1 paling belakang
  const bobot = f => [f > 0 ? 1.4 + 1.6 * f : 0, 1.7, f > 0 ? 1.5 : 0, f > 0 ? .3 + 1.7 * f : 0, 2.4 * (1 - f) + .35, f > 0 ? .4 + 1.1 * f : 0, f > 0 ? 1.1 : 0, .7 + 1.9 * f, 2 * (1 - f) + .5];
  function undian(f, r) { const B = bobot(f); let v = r * B.reduce((a, b) => a + b, 0); for (let i = 0; i < B.length; i++) if ((v -= B[i]) < 0) return i; return 7; }

  // orang = jumlah pembalap. Sendirian: tanpa balon, supaya rekornya jujur
  function buat(R, orang) { return { R, on: orang > 1, kembali: new Float64Array(R.balon.length), P: [], n: 0, hindar: [], bot: Array.from({ length: orang }, () => ({ t: 0, damai: 0 })) }; }
  const ada = (g, o, t) => g.on && t >= g.kembali[o.i], hidup = k => k && !(k.mati > 0) && !k.usai, ds = (R, a, b) => At.selisih(a, b, R.L);
  const depan = (H, i) => { let m = -1; H.forEach((k, n) => { if (n !== i && hidup(k) && k.jauh > H[i].jauh && (m < 0 || k.jauh < H[m].jauh)) m = n; }); return m; }, belakang = (H, i) => { let m = -1; H.forEach((k, n) => { if (n !== i && hidup(k) && k.jauh <= H[i].jauh && (m < 0 || k.jauh > H[m].jauh)) m = n; }); return m; };
  const dekat = (g, H, i) => { let m = -1, b = K.jangkauTinju; H.forEach((k, n) => { if (n === i || !hidup(k)) return; const d = Math.hypot(k.jauh - H[i].jauh, (k.x - H[i].x) * 1.4); if (d < b) { b = d; m = n; } }); return m; };
  function sasaran(g, H, i, j) {
    if (j === NO.tinju) return dekat(g, H, i); if (j === NO.sandal) { let m = -1; H.forEach((k, n) => { if (n !== i && hidup(k) && (m < 0 || k.jauh > H[m].jauh)) m = n; }); return m; }
    if (j === NO.asap) { let m = 0; H.forEach((k, n) => { if (n !== i && hidup(k) && k.jauh > H[i].jauh) m |= 1 << n; }); if (!m) H.forEach((k, n) => { if (n !== i && hidup(k)) m |= 1 << n; }); return m; }
    if (j === NO.rudal || j === NO.balon || j === NO.jamu) { const d = depan(H, i); return d < 0 ? belakang(H, i) : d; } return -1;
  }

  // ---------- memakai. S = { H, t, milik(i), kirim(pesan), lapor(kejadian) } ----------
  function pakai(g, S, i) {
    const k = S.H[i]; if (!g.on || k.skill < 0 || !hidup(k) || k.pusing > 0 || k.terbang > 0) return false; const j = k.skill, m = { t: 'skill', i, j, k: sasaran(g, S.H, i, j), n: g.n = (g.n + 1) % 4096, w: +S.t.toFixed(3), d: Math.round(k.jauh * 10) / 10, x: Math.round(k.x * 10) / 10 };
    k.skill = -1; S.kirim(m); keluar(g, S, m); return true;
  }
  // Dijalankan di semua perangkat, untuk skill sendiri maupun kiriman orang
  function keluar(g, S, m) {
    const k = S.H[m.i], id = DAFTAR[m.j].id; S.lapor({ t: 'pakai', i: m.i, j: m.j, k: m.k }); if (id === 'cabe') { k.turbo = K.lamaCabe; return; } if (id === 'helm') { k.helm = K.lamaHelm; return; }
    const p = { id, i: m.i, k: m.k, n: m.n, u: 0, umur: jepit(S.t - m.w, 0, 1.2), jauh: m.d, x: m.x, y: 3, tiba: 0, z: 1, mati: false }; if (id === 'rudal') { const T = S.H[m.k]; p.jauh += 5; p.z = T && T.jauh < m.d ? -1 : 1; } if (id === 'jelantah') p.jauh -= 9; if (id === 'tinju' && m.k >= 0) p.z = S.H[m.k].x >= m.x ? 1 : -1; g.P.push(p); if (p.umur > 0) { const a = p.umur; p.umur = 0; for (let q = 0; q < a; q += .02) gerakP(g, S, p, .02); }
    if (S.milik(m.k) && ['rudal', 'sandal'].includes(id)) S.lapor({ t: 'ancam', i: m.k, j: m.j, dari: m.i });
  }
  // Korban memeriksa sendiri, lalu mengabari
  function coba(g, S, p, v, z = p.z) { const k = S.H[v], h = At.tangkis(k); if (!h) return 0; if (h === 2) At.kena(k, p.id, z); const m = { t: 'kena', i: v, j: NO[p.id], d: p.i, n: p.n, h, z }; S.kirim(m); S.lapor(m); return h; }
  function gerakP(g, S, p, dt) {
    const H = S.H, T = H[p.k]; p.u += dt; if (p.id === 'jelantah') { if (p.u > K.umurJelantah) p.mati = true; if (p.u < .45) return; const s = bungkus(p.jauh, g.R.L); H.forEach((k, v) => { if (p.mati || !S.milik(v) || !hidup(k) || v === p.i && p.u < 3) return; if (Math.abs(ds(g.R, k.s, s)) < 5.5 && Math.abs(k.x - p.x) < 7.4 && k.y - k.dasar < 7 && coba(g, S, p, v, k.x >= p.x ? 1 : -1)) p.mati = true; }); return; }
    if (p.id === 'asap') { if (p.u > .4) { p.mati = true; H.forEach((k, v) => { if (p.k >> v & 1 && S.milik(v) && hidup(k)) coba(g, S, p, v); }); } return; }
    if (p.id === 'tinju' && !T) { const k = H[p.i]; p.jauh = k.jauh + 34 * Math.sin(Math.min(1, p.u / .5) * Math.PI); p.x = k.x; p.y = 2.5; if (p.u > .5) p.mati = true; return; } if (!T || p.u > 8) { p.mati = true; return; }
    if (!p.tiba && !hidup(T)) { p.mati = true; return; }
    if (p.id === 'rudal') { if (!p.tiba) { const v = p.z > 0 ? Math.max(T.v + 135, 380) : 45; p.jauh += (p.z > 0 ? v : -v) * dt; p.x += jepit(T.x - p.x, -52 * dt, 52 * dt) + Math.sin(p.u * 11) * 5 * dt; p.y = 3 + Math.sin(p.u * 7) * .7; if ((T.jauh - p.jauh) * p.z < 4) tiba(g, S, p, 0); else if (p.u > 6.5) p.mati = true; } }
    else if (p.id === 'sandal') { p.jauh = T.jauh; if (p.u < 1.15) p.x += (T.x - p.x) * Math.min(1, dt * 9); p.y = p.u < 1.15 ? 46 - 10 * p.u : Math.max(.6, 34 - 34 * ((p.u - 1.15) / .5) ** 2); if (!p.tiba && p.u > 1.65) tiba(g, S, p, 0, Math.abs(T.x - p.x) < 7.2); }
    else { const lama = p.id === 'tinju' ? .24 : jepit(Math.abs(T.jauh - H[p.i].jauh) / 420, .55, 1.3), f = jepit(p.u / lama, 0, 1), a = H[p.i]; p.jauh = a.jauh + (T.jauh - a.jauh) * f; p.x = a.x + (T.x - a.x) * f; p.y = 2.5 + (p.id === 'tinju' ? 0 : Math.sin(f * Math.PI) * 10); if (!p.tiba && f >= 1) tiba(g, S, p, 0); }
    if (p.tiba) { p.tiba += dt; if (p.id !== 'sandal') { p.jauh = T.jauh; p.x = T.x; p.y = T.y - T.dasar; } if (p.tiba > (S.milik(p.k) ? .16 : .7)) p.mati = true; }
  }
  function tiba(g, S, p, _, tepat = true) { p.tiba = .001; if (S.milik(p.k)) { p.hasil = tepat ? coba(g, S, p, p.k) : 0; if (!p.hasil) S.lapor({ t: 'lolos', i: p.k, j: NO[p.id], d: p.i, luput: !tepat }); } if (p.id === 'sandal') S.lapor({ t: 'jatuh', i: p.k, x: p.x }); }

  // ---------- satu langkah tetap ----------
  function maju(g, S, dt) {
    if (!g.on) return; const { H, t } = S, R = g.R;
    H.forEach((k, i) => {
      if (!S.milik(i) || !hidup(k)) return; if (k.undi > 0 && (k.undi -= dt) <= 0) { k.undi = 0; k.skill = k.calon; S.lapor({ t: 'dapat', i, j: k.skill }); const b = g.bot[i]; b.t = 0; }
      if (k.y - k.dasar < 11) for (const o of R.balon) { if (t < g.kembali[o.i] || Math.abs(ds(R, o.s, k.s)) > 4.5 || Math.abs(o.x - k.x) > 6.2) continue; g.kembali[o.i] = t + K.isiLagi; const isi = k.skill < 0 && k.undi <= 0; if (isi) { const urut = At.urut(H).indexOf(i); k.calon = undian(H.length > 1 ? urut / (H.length - 1) : 0, Math.random()); k.undi = K.undi; } S.kirim({ t: 'ambil', i, o: o.i }); S.lapor({ t: 'ambil', i, o, isi }); }
    });
    for (const p of g.P) if (!p.mati) gerakP(g, S, p, dt); if (g.P.some(p => p.mati)) g.P = g.P.filter(p => !p.mati);
    g.hindar.length = 0; for (const p of g.P) if (p.id === 'jelantah' || p.id === 'sandal' && p.u > 1) g.hindar.push({ s: bungkus(p.jauh + (p.id === 'sandal' ? 30 : 0), R.L), x: p.x, rs: 5, rx: 4.5, h: 5, lembut: .9 });
  }
  // Kiriman dari perangkat lain. Isinya diperiksa dulu
  function terima(g, S, m) {
    const H = S.H, k = H[m.i]; if (!g.on || !k || S.milik(m.i)) return false; if (m.t === 'ambil') { const o = g.R.balon[m.o]; if (!o) return false; g.kembali[o.i] = S.t + K.isiLagi; S.lapor({ t: 'ambil', i: m.i, o, isi: true }); return true; }
    if (m.t === 'skill') { if (!DAFTAR[m.j] || ![m.d, m.x, m.w, m.k, m.n].every(Number.isFinite)) return false; keluar(g, S, { ...m, x: jepit(m.x, -80, 80) }); return true; }
    if (m.t === 'kena') { const d = DAFTAR[m.j]; if (!d || !H[m.d]) return false; if (m.h === 2) { const { v, vy, pental, energi } = k; At.kena(k, d.id, m.z < 0 ? -1 : 1); Object.assign(k, { v, vy, pental, energi }); } else k.helm = 0; for (const p of g.P) if (p.n === m.n && p.i === m.d && d.id !== 'asap') p.mati = true; S.lapor(m); return true; } return false;
  }

  // ---------- bot memutuskan kapan memakai skillnya ----------
  // damai = jeda sesudah bot ini menyerang, supaya satu orang tidak dikeroyok terus
  function pikirBot(g, S, i, lv, dt) {
    const k = S.H[i], b = g.bot[i], H = S.H; if (!g.on || k.skill < 0 || !hidup(k)) return; b.t += dt; const [min, sela] = { santai: [2.6, 9], ngebut: [1.5, 5], kesetanan: [.7, 2.5] }[lv] || [1.5, 5], id = DAFTAR[k.skill].id; if (b.t < min || k.pusing > 0 || k.terbang > 0) return;
    const boleh = v => v >= 0 && S.t - (H[v].dihajar || -99) > sela && H[v].ampun <= 0 && !(H[v].helm > 0 && lv === 'kesetanan'); let gas = false;
    if (id === 'helm' || id === 'cabe') gas = b.t > min + 1; else if (id === 'jelantah') { const q = belakang(H, i); gas = q >= 0 && k.jauh - H[q].jauh < 130 && k.jauh - H[q].jauh > 12 || b.t > 9; } else if (id === 'tinju') gas = boleh(dekat(g, H, i)) || b.t > 16; else if (id === 'asap') gas = depan(H, i) >= 0; else { const v = sasaran(g, H, i, k.skill); gas = boleh(v) && Math.abs(H[v].jauh - k.jauh) < (id === 'rudal' ? 800 : 500) || b.t > 14; }
    if (gas) { b.t = 0; pakai(g, S, i); }
  }

  // ---------- ikon tombol ----------
  // Satu gaya dengan tombol lain: garis 24x24, warnanya ikut tombolnya. Jangan emoji atau gambar warna-warni (permintaan pemilik)
  const IK = {
    rudal: 'M9.500 14.500 6.800 11.800C9 7 13 3.800 20.200 3.800 20.200 11 17 15 12.200 17.200zM8 10.200H4.800L3.300 13l3.800.8M13.800 16v3.200L11 20.700l-.8-3.800M15.200 8.800h.01M6.200 17.800l-2.400 2.400',
    tinju: 'M7.500 15.500V9a4.500 4.500 0 0 1 4.500-4.500h2.500A5.500 5.500 0 0 1 20 10v1.200a5.500 5.500 0 0 1-2 4.300zM7.500 12.800H6a2 2 0 0 1 0-4h5.500M8 15.500v4h9.500v-4',
    balon: 'M12 3a5.200 5.200 0 0 1 5.200 5.400c0 3.200-2.700 5.800-5.200 5.800s-5.200-2.600-5.200-5.800A5.200 5.200 0 0 1 12 3zM12 14.200l-1.400 2h2.800zM12 16.200c0 2.300-1.800 2.300-1.200 4.800M9.500 8.200c0-1.300.8-2.200 2-2.400',
    sandal: 'M12 2.800c3 0 4.500 2.400 4.500 5.400 0 2.600-1 4.200-1 6.800 0 3.400-1 6.200-3.500 6.200S8.500 18.400 8.500 15c0-2.600-1-4.200-1-6.800 0-3 1.500-5.400 4.500-5.400zM12 6.500c-.4 2.800-1.800 4.300-4 5.300M12 6.500c.4 2.800 1.800 4.300 4 5.300',
    jelantah: 'M12 3c3 3.700 4.700 6 4.700 8.300a4.700 4.700 0 0 1-9.400 0C7.300 9 9 6.700 12 3zM3.500 19.800c2.200-1.700 3.700-1.700 5.700 0s3.700 1.700 5.700 0 3.500-1.700 5.600 0',
    asap: 'M12 2.800c3 1.900 4.600 4.500 4.600 7.600v3.400H7.400v-3.400c0-3.100 1.600-5.700 4.600-7.600zM10.200 10.500h.01M13.800 10.500h.01M7.400 13.800c0 3-.8 4.400-2.900 5.400M10.400 13.800v6.700M13.600 13.800v6.700M16.600 13.800c0 3 .8 4.400 2.900 5.400',
    jamu: 'M9.800 3h4.400M10.500 3v4.300C8.800 8.500 8 10 8 12v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-7c0-2-.8-3.500-2.500-4.700V3M8 12.800h8M8 17h8',
    cabe: 'M14.800 7.300c2.700-.7 4.900 1 4.900 3.800 0 5.300-6 9-15.700 8.900 5.200-1.600 6.800-4 7.600-8 .5-2.600 1.400-4.200 3.200-4.700zM16.300 7.200c-.1-2 .7-3.200 2.500-4',
    helm: 'M4.300 15.500a7.700 7.700 0 0 1 15.400 0M2.800 15.500h18.400v3H2.800zM10 8.200V5.300h4v2.900M10 8.200v3.300M14 8.200v3.300',
    tanya: 'M8.800 9a3.300 3.300 0 1 1 5 2.900c-1.200.7-1.800 1.300-1.800 2.600M12 18h.01',
  }, ikon = j => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[typeof j === 'string' ? j : j < 0 ? 'tanya' : DAFTAR[j].id]}"/></svg>`;

  // ---------- gambar ----------
  const inti = { DAFTAR, NO, K, bobot, undian, buat, ada, pakai, maju, terima, pikirBot, sasaran, ikon }; if (typeof THREE === 'undefined' || typeof Pesawat === 'undefined') return inti;
  const { Matrix4 } = THREE, PI = Math.PI, geo = {}, WARNA = [[.95, .16, .32], [.12, .5, .95], [.98, .66, .08], [.55, .25, .95]], ubah = (b, x, y, z, rx = 0, ry = 0, f) => { const M = b.M.clone(); b.M.multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationX(rx)); f(); b.M.copy(M); };
  const balonUdara = (b, x, y, z, u, w) => ubah(b, x, y, z, -PI / 2, 0, () => { const T = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; T.push([-Math.cos(a) * 1.18 * u - (a < .5 ? .1 * u : 0), Math.max(.01, Math.sin(a) * u * (.9 + .1 * Math.sin(a / 2)))]); } b.gaya(1, w).bubut(T, 18); b.bubut([[-1.45 * u, .2 * u], [-1.16 * u, .05 * u]], 8); });
  const BUAT = {
    // Balon tanda tanya: tandanya ada di dua sisi
    ...Object.fromEntries(WARNA.map((w, n) => ['tanya' + n, b => { balonUdara(b, 0, 0, 0, 2.7, w.map(v => v * .55)); b.gaya(1, [.5, .5, .5]).batang([0, -3.7, 0], [0, -6, 0], .09); for (const z of [-1, 1]) { b.gaya(3, [.17, .17, .16], { pancar: 1 }); const T = []; for (let i = 0; i <= 12; i++) { const a = PI * 1.02 - i / 12 * PI * 1.45; T.push([z * -Math.cos(a) * -.88, .92 + Math.sin(a) * .88, z * 2.62]); } T.push([0, -.32, z * 2.72], [0, -.75, z * 2.7]); b.pipa(T, .25, { seg: 7 }); b.kotak(.55, .55, .5, 0, -1.55, z * 2.35); } }])),
    rudal(b) { b.gaya(1, [.62, .06, .07]).lof([[2.9, 0, 0, .05, .05], [2.4, 0, 0, .5, .5], [1.4, 0, 0, .78, .78], [-1.8, 0, 0, .78, .78], [-2.4, 0, 0, .5, .5]], 16); b.gaya(1, [.8, .78, .72]).lof([[.2, 0, 0, .81, .81], [-.5, 0, 0, .81, .81]], 16); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, c = Math.cos(a), s = Math.sin(a); b.gaya(1, [.85, .5, .05]).sirip([[c * .7, s * .7, -.9], [c * 1.7, s * 1.7, -2.3], [c * 1.7, s * 1.7, -2.9], [c * .6, s * .6, -2.3]], .08); } for (const z of [-1, 1]) { b.gaya(1, [.9, .9, .9]).lof([[2.2, z * .42, .42, .05, .05], [1.95, z * .44, .46, .3, .3], [1.6, z * .44, .46, .05, .05]], 10); b.gaya(1, [.01, .01, .01]).kotak(.17, .17, .12, z * .4, .5, 2.22); } b.gaya(3, [1, .5, .1], { pancar: 1 }).lof([[-2.4, 0, 0, .45, .45], [-3.6, 0, 0, .3, .3], [-5, 0, 0, .03, .03]], 10); },
    sarung(b) { b.gaya(1, [.7, .05, .08]).lof([[3.1, 0, .1, .4, .5], [2.8, 0, .1, 1.25, 1.25, .8], [1.8, 0, .1, 1.7, 1.6, .8], [.4, 0, 0, 1.6, 1.4, .8], [-.9, 0, 0, 1.1, 1]], 18); b.lof([[2.4, -1.5, .6, .2, .2], [1.8, -1.7, .6, .6, .6], [.4, -1.5, .4, .6, .6], [-.4, -1, .2, .2, .2]], 12); b.gaya(1, [.85, .82, .75]).lof([[-.8, 0, 0, 1.2, 1.15], [-1.7, 0, 0, 1.25, 1.2]], 16); b.gaya(1, [.35, .02, .04]); for (const x of [-.8, 0, .8]) b.batang([x, 1.4, 2.4], [x, .3, 3.12], .1); },
    pegas(b) { const T = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 2 * 7; T.push([Math.cos(a) * .7, Math.sin(a) * .7, i / 60]); } b.gaya(1, [.6, .62, .68], { logam: .8 }).pipa(T, .13, { seg: 5 }); },
    ikatan(b) { for (const [x, z, y, u, n] of [[0, 0, 13, 2.4, 0], [-3, 1.2, 10.6, 2.1, 1], [3, .8, 10.8, 2.1, 2], [-1.6, -2.4, 11.6, 2, 3], [2, -2.2, 12, 2, 0], [0, 2.6, 10.2, 1.8, 2]]) { balonUdara(b, x, y, z, u, WARNA[n].map(v => v * .6)); b.gaya(1, [.6, .6, .6]).batang([x, y - u * 1.4, z], [x * .2, 1, z * .4], .07); } },
    sandal(b) { b.gaya(1, [.07, .3, .75]).lof([[7.4, 0, 0, .6, .4, .8], [6.4, 0, 0, 2.6, .55, .7], [3.4, 0, 0, 3.4, .6, .6], [-1, 0, 0, 2.5, .6, .6], [-5, 0, 0, 2.6, .6, .6], [-7, 0, 0, 1.5, .5, .7]], 18); b.gaya(1, [.85, .85, .8]).lof([[6.6, 0, .45, 1.6, .2, .7], [3.4, 0, .5, 3, .22, .6], [-1, 0, .5, 2.2, .22, .6], [-5, 0, .5, 2.2, .22, .6], [-6.4, 0, .45, 1.2, .2, .7]], 18); b.gaya(1, [.07, .3, .75]); for (const z of [-1, 1]) b.palang([[0, .6, 4.4], [z * 1, 1.9, 3], [z * 2.1, 2.1, .8], [z * 2.4, .4, -1.8]], .75, .4); },
    jelantah(b) { ubah(b, 0, 0, 0, -PI / 2, 0, () => { b.gaya(1, [.34, .2, .015], { logam: .55 }).bubut([[.02, 7.2], [.16, 6.8], [.2, .02]], 26); for (const [x, y, u] of [[7.4, 2, 1.6], [-6.6, 3.8, 1.9], [4.4, -6, 1.8], [-5.6, -4.8, 1.2]]) { const M = b.M.clone(); b.M.multiply(new Matrix4().makeTranslation(x, y, 0)); b.bubut([[.02, u], [.15, u * .9], [.18, .02]], 14); b.M.copy(M); } }); b.gaya(1, [.65, .5, .1], { logam: .3 }).lof([[1.6, 1.5, .9, .7, .7], [.2, 1.5, .9, .75, .75], [-.6, 1.5, .9, .3, .3], [-1.3, 1.5, .9, .28, .28]], 12); },
    cumi(b) { b.gaya(1, [.36, .16, .62]).lof([[-3.4, 0, 1.6, .06, .06], [-2.4, 0, 1.5, 1.1, .8], [-.8, 0, 1.3, 1.6, 1.25], [.8, 0, 1.1, 1.5, 1.2], [1.7, 0, .9, 1, .8]], 16); for (const z of [-1, 1]) { b.sirip([[z * .9, 1.5, -1], [z * 2.6, 1.7, -2.2], [z * 1.6, 1.6, -3.2], [z * .3, 1.6, -3.2]], .1); b.gaya(1, [.9, .9, .9]).lof([[1.7, z * .9, 1.5, .1, .1], [1.3, z * .95, 1.6, .55, .55], [.8, z * .95, 1.6, .1, .1]], 12); b.gaya(1, [.01, .01, .01]).kotak(.3, .3, .2, z * .95, 1.6, 1.72); b.gaya(1, [.36, .16, .62]); } for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .6; b.pipa([[x * .8, .7, 1.4], [x * 1.6, .1, 2.6], [x * 2.1, .3, 3.8], [x * 2.4, -.2, 5]], t => .27 * (1 - t * .7), { seg: 6 }); } },
    botol(b) { ubah(b, 0, -1.6, 0, -PI / 2, 0, () => { b.gaya(1, [.16, .34, .07], { logam: .3 }).bubut([[0, .02], [0, 1.1], [2.4, 1.1], [3.2, .45], [4.3, .42]], 16); b.gaya(1, [.6, .42, .2]).bubut([[4.3, .5], [4.8, .5], [4.8, .02]], 12); b.gaya(1, [.85, .78, .6]).bubut([[.5, 1.14], [2, 1.14]], 16); }); },
    bintang(b) { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4; b.gaya(3, i & 1 ? [.2, .13, .01] : [.2, .07, .02], { pancar: 1 }); for (let q = 0; q < 5; q++) { const t = [0, 1, 2, 3].map(k => { const h = PI / 2 + (q + (k - 2) * .5) * PI * 2 / 5, r = k === 0 ? 0 : k === 2 ? 1 : .42; return [Math.cos(h) * r, Math.sin(h) * r]; }); b.sirip(t.map(([u, y]) => [x - Math.sin(a) * u, y, z + Math.cos(a) * u]), .1); } } },
    helm(b) { ubah(b, 0, 0, 0, -PI / 2, 0, () => { b.gaya(1, [.85, .5, .01]).bubut([[0, 3], [.9, 2.9], [1.8, 2.3], [2.4, 1.2], [2.6, .02]], 22); b.gaya(1, [.7, .38, .01]).bubut([[0, 3.7], [.22, 3.7], [.3, 2.9]], 22); }); b.gaya(1, [.95, .65, .1]).pipa([[0, .3, 3.4], [0, 1.7, 2.6], [0, 2.75, 1], [0, 2.75, -1], [0, 1.7, -2.6]], .4, { seg: 8 }); },
    cabe(b) { b.gaya(1, [.75, .02, .02]).pipa([[0, 1.4, 2.6], [0, 1.9, 1.2], [0, 2, -.4], [0, 1.6, -2.2], [0, .8, -3.8]], t => .95 * Math.sqrt(1 - t) + .08, { seg: 12 }); b.gaya(1, [.08, .4, .08]).pipa([[0, 1.3, 2.5], [0, 1.6, 3.3], [0, 2.5, 3.9]], .28, { seg: 7 }); },
  };
  const bentuk = n => geo[n] || (geo[n] = (() => { const b = new Pesawat.Bodi(), asli = b.gaya; b.gaya = (l, w, o) => asli.call(b, l, l === 1 ? w.map(v => v ** 1.6 * .46) : w, o); BUAT[n](b); return b.jadi(); })());
  const jala = (g, n) => { const m = new THREE.Mesh(bentuk(n), g.bahan); m.frustumCulled = false; return m; };
  function pasang(g, dunia) { lepas(g); g.dunia = dunia; g.bahan = Pesawat.bahanPolos(); if (!g.on) return; g.balon = g.R.balon.map((o, i) => { const m = jala(g, 'tanya' + (i * 3 + o.b) % 4); m.visible = false; dunia.sc.add(m); return m; }); }
  function lepas(g) { if (!g.dunia) return; const sc = g.dunia.sc; for (const m of g.balon || []) sc.remove(m); for (const p of g.P) if (p.G) sc.remove(p.G); for (const k of g.tempel || []) for (const n in k) k[n].removeFromParent(); g.tempel = null; g.balon = null; g.bahan.dispose(); g.dunia = null; }
  const _m = new Matrix4(), taruh = (g, G, jauh, x, o) => { Alam.letak(g.R, bungkus(jauh, g.R.L), x, o, _m); _m.decompose(G.position, G.quaternion, G.scale); };
  const RUPA = { rudal: 'rudal', balon: 'ikatan', sandal: 'sandal', jelantah: 'jelantah', asap: 'cumi', jamu: 'botol' };
  // V = pesawat yang digambar, t = jam balapan, aku = pesawat yang diikuti kamera
  function gambar(g, V, t, dt, aku) {
    if (!g.dunia || !g.on) return; const R = g.R, sc = g.dunia.sc, S0 = V[aku].s, ef = Panggung.efek;
    g.R.balon.forEach((o, i) => { const m = g.balon[i], d = ds(R, o.s, S0), a = t - g.kembali[i]; if (m.visible = a >= 0 && d > -30 && d < 720) taruh(g, m, o.s, o.x, { y: 5.3 + Math.sin(t * 2.2 + i) * .45, putar: Math.sin(t * 1.3 + i * 2) * .5, guling: Math.sin(t * 1.7 + i) * .12, u: jepit(a * 3, .05, .8) }); });
    for (const p of g.P) {
      if (!p.G) { p.G = new THREE.Group(); if (p.id === 'tinju') { p.a = jala(g, 'sarung'); p.b = jala(g, 'pegas'); p.G.add(p.a); sc.add(p.b); } else p.G.add(jala(g, RUPA[p.id])); sc.add(p.G); (g.jejak = g.jejak || []).push(p); }
      const T = V[p.k], A = V[p.i], j = p.jauh, x = p.x; if (p.id === 'rudal') { taruh(g, p.G, j, x, { y: p.y, putar: (p.z < 0 ? PI : 0) - Math.sin(p.u * 11) * .15, guling: p.u * 5, u: 1.35 }); if (ef) for (let q = 0; q < 2; q++) ef.lempar(p.G.position.x, p.G.position.y, p.G.position.z, (Math.random() - .5) * 14, Math.random() * 9, (Math.random() - .5) * 14, q ? [1.6, .5, .08] : [.5, .45, .5], .3 + Math.random() * .35, .3 + Math.random() * .4, 6, .03); }
      else if (p.id === 'sandal') taruh(g, p.G, j + 4, x, { y: p.y, putar: .2, miring: p.tiba ? 0 : .5 - p.u * .3, u: 1.25 }); else if (p.id === 'jelantah') taruh(g, p.G, j, x, { y: .12, u: jepit(p.u * 4, .1, 1) }); else if (p.id === 'asap') { taruh(g, p.G, A.jauh + p.u * 60, A.x, { y: 5 + p.u * 14, miring: -p.u * 3, u: 1.4 }); }
      else if (p.id === 'balon') taruh(g, p.G, j, x, { y: p.y - 6, putar: p.u * 3, u: .75 }); else if (p.id === 'jamu') taruh(g, p.G, j, x, { y: p.y + 1, miring: p.u * 9, u: 1.4 });
      else { const a = A.jauh, dj = p.jauh - a, dx = p.x - A.x, l = Math.hypot(dj, dx) || 1; taruh(g, p.G, p.jauh, p.x, { y: 1.4 + (T ? T.y - T.dasar - 2.5 : 0), putar: -Math.atan2(dx, dj), u: 1.7 }); taruh(g, p.b, a, A.x, { y: 1.9, putar: -Math.atan2(dx, dj) }); p.b.scale.set(1.2, 1.2, Math.max(.1, l)); }
    }
    if (g.jejak) g.jejak = g.jejak.filter(p => { if (g.P.includes(p)) return true; sc.remove(p.G); if (p.b) sc.remove(p.b); return false; });
    // Di pesawat sendiri ukurannya dikecilkan supaya jalannya tidak tertutup. Yang menempel di pesawat: helm, balon hajatan, cumi, bintang pusing, sandal, cabe
    g.tempel = g.tempel || []; V.forEach((k, i) => { const r = Panggung.kap[i]; if (!r) return; const W = g.tempel[i] || (g.tempel[i] = {}), pakai = (n, on, f) => { if (!on) { if (W[n]) W[n].visible = false; return; } if (!W[n] || W[n].parent !== r.G) { if (W[n]) W[n].removeFromParent(); W[n] = jala(g, n); r.G.add(W[n]); } W[n].visible = true; f(W[n]); }, h = r.B.hias;
      pakai('helm', k.helm > 0 && !(k.helm < 2 && t * 8 % 2 < 1), m => { m.position.set(0, h[1] - .2, h[2] * .4 + .4); m.scale.setScalar(.62); }); pakai('ikatan', k.terbang > .3, m => { m.position.set(0, 0, 0); m.rotation.set(0, t, 0); m.scale.setScalar(.85); }); pakai('cumi', k.asap > 0, m => { const aku = i === M.aku; m.position.set(0, h[1] - .5, aku ? h[2] : 1.2); m.scale.setScalar(aku ? .42 : .8); m.rotation.set(0, Math.sin(t * 9) * .15, 0); }); pakai('bintang', k.pusing > 0 || k.balik > 0, m => { m.position.set(0, h[1] + 2, 0); m.rotation.set(0, t * 6, 0); }); pakai('sandal', k.gepeng > 0, m => { const u = i === M.aku ? .55 : .85; m.position.set(0, i === M.aku ? 2.6 : 4.5, 0); m.scale.set(u, u * 1.5, u); }); pakai('cabe', k.turbo > 0, m => { m.position.set(0, h[1], h[2] * .5); m.scale.setScalar(1.1); }); });
  }
  return { ...inti, pasang, lepas, gambar, BUAT, bentuk };
})();
if (typeof module !== 'undefined') module.exports = Kejutan;
