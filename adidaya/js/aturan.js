// Aturan gerak: badan lawan dunia, lari, lompat, geser, terbang, dan ayunan benang. Murni hitungan, jalan juga di Node (tools/uji.js).
// Satuan meter dan detik. y ke atas. yaw 0 = menghadap -z, bertambah ke kanan. pitch bertambah ke atas.
const Aturan = (() => {
  const K = {
    r: .42, tinggi: 1.85, mata: 1.6, langkah: .55, panjat: 1.5,
    lari: 7.4, percepat: 70, rem: 55, udara: 26, lompat: 9, g: 23, maks: 30, atap: 46,
    geserLaju: 23, geserLama: .19, geserCd: 2.1, geserKebal: .16,
    pulihTunggu: 6, pulih: 18, bangun: 2.7, kebalBangun: 1.6,
    kepala: 1.5, kaki: .8, batasKepala: 1.42, batasKaki: .7, // pengali luka tiap bagian badan dan batas tingginya dari tanah
    ultPasif: 1.4, ultLuka: .125, obat: 80, obatCd: 16,
    terbangLaju: 11.5, terbangHabis: 1 / 7.5, terbangIsi: 1 / 4.5,
    ayunJauh: 40, ayunMaks: 25, waktu: 360
  };
  const MODE = { ffa: { nama: 'Free For All', ket: 'Semua lawan semua' }, tim: { nama: '2 lawan 2', ket: 'Dua tim, satu skor' } };
  const SASARAN = (mode, n) => mode === 'tim' ? 12 : n <= 2 ? 7 : n === 3 ? 10 : 12;
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, hypot = Math.hypot, beda = (a, b) => { let d = (a - b) % 6.283185307; if (d > Math.PI) d -= 6.283185307; else if (d < -Math.PI) d += 6.283185307; return d; };
  const arah = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
  const acakan = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- dunia. B = [x0 y0 z0 x1 y1 z1 miring] berturut-turut. miring 1 +x, 2 -x, 3 +z, 4 -z = arah menanjak. D = kotak sementara (tembok es) ----------
  function dunia(t) {
    const W = { t, L: t.L, B: new Float32Array(t.kotak.length * 7), D: [], muncul: t.muncul, obat: t.obat, pegas: t.pegas || [], sinar, bentur: null }; t.kotak.forEach((k, i) => W.B.set(k.slice(0, 7), i * 7));
    // Kisi 4 meter: tiap petak menyimpan kotak yang menyentuhnya, supaya sinar dan tabrakan tidak memeriksa seluruh arena
    const PT = 4, KN = Math.ceil((t.L + 6) / PT) * 2, KO = KN / 2 * PT, petak = Array.from({ length: KN * KN }, () => []), cap = new Uint32Array(t.kotak.length); let ke = 0; const sel = v => v < 0 ? 0 : v >= KN ? KN - 1 : v | 0;
    t.kotak.forEach((k, i) => { for (let a = sel((k[0] - .5 + KO) / PT); a <= sel((k[3] + .5 + KO) / PT); a++) for (let b = sel((k[2] - .5 + KO) / PT); b <= sel((k[5] + .5 + KO) / PT); b++) petak[a * KN + b].push(i); }); W.sekitar = (x, z) => petak[sel((x + KO) / PT) * KN + sel((z + KO) / PT)];
    const S = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0, ix: 0, iy: 0, iz: 0, d: 0, kena: -1, nx: 0, ny: 0, nz: 0 };
    function uji(x0, y0, z0, x1, y1, z1, m, id) { // sinar lawan satu kotak; bidang miring dihitung tersendiri
      let a = (x0 - S.ox) * S.ix, b = (x1 - S.ox) * S.ix, s = 0, t0 = a < b ? a : b, t1 = a < b ? b : a; a = (y0 - S.oy) * S.iy; b = (y1 - S.oy) * S.iy; let u = a < b ? a : b, v = a < b ? b : a; if (u > t0) { t0 = u; s = 1; } if (v < t1) t1 = v; a = (z0 - S.oz) * S.iz; b = (z1 - S.oz) * S.iz; u = a < b ? a : b; v = a < b ? b : a; if (u > t0) { t0 = u; s = 2; } if (v < t1) t1 = v; if (t1 < 0 || t0 > t1 || t0 > S.d) return;
      if (m) { const px = m < 3, sl = (y1 - y0) / (px ? x1 - x0 : z1 - z0), tk = m === 1 || m === 3 ? 1 : -1, o = px ? S.ox : S.oz, h0 = S.oy - y0 - sl * (tk > 0 ? o - (px ? x0 : z0) : (px ? x1 : z1) - o), hd = S.dy - sl * tk * (px ? S.dx : S.dz); let ts = t0 > 0 ? t0 : 0; if (h0 + hd * ts > 0) { if (hd >= 0) return; ts = -h0 / hd; if (ts > t1 || ts > S.d) return; const q = hypot(1, sl); S.d = ts; S.kena = id; S.nx = px ? -tk * sl / q : 0; S.ny = 1 / q; S.nz = px ? 0 : -tk * sl / q; return; } }
      if (t0 < 0) return; S.d = t0; S.kena = id; S.nx = s === 0 ? -Math.sign(S.dx) : 0; S.ny = s === 1 ? -Math.sign(S.dy) : 0; S.nz = s === 2 ? -Math.sign(S.dz) : 0;
    }
    function sinar(ox, oy, oz, dx, dy, dz, jauh, tanpaD) {
      const B = W.B; S.ox = ox; S.oy = oy; S.oz = oz; S.dx = dx; S.dy = dy; S.dz = dz; S.ix = 1 / (dx || 1e-9); S.iy = 1 / (dy || 1e-9); S.iz = 1 / (dz || 1e-9); S.d = jauh; S.kena = -1; ke++;
      let a = sel((ox + KO) / PT), b = sel((oz + KO) / PT); const sa = dx > 0 ? 1 : -1, sb = dz > 0 ? 1 : -1, la = Math.abs(S.ix) * PT, lb = Math.abs(S.iz) * PT; let ta = ((a + (dx > 0 ? 1 : 0)) * PT - KO - ox) * S.ix, tb = ((b + (dz > 0 ? 1 : 0)) * PT - KO - oz) * S.iz;
      for (let n = 0; n < 70; n++) { const G = petak[a * KN + b]; for (let q = 0; q < G.length; q++) { const e = G[q]; if (cap[e] === ke) continue; cap[e] = ke; const i = e * 7; uji(B[i], B[i + 1], B[i + 2], B[i + 3], B[i + 4], B[i + 5], B[i + 6], e); } const t = ta < tb ? ta : tb; if (t > S.d) break; if (ta < tb) { a += sa; ta += la; } else { b += sb; tb += lb; } if (a < 0 || b < 0 || a >= KN || b >= KN) break; }
      if (!tanpaD) for (const e of W.D) for (const k of e.K) uji(k[0], k[1], k[2], k[3], k[4], k[5], 0, 9999); const d = S.d;
      return S.kena < 0 ? null : { d, i: S.kena, x: ox + dx * d, y: oy + dy * d, z: oz + dz * d, nx: S.nx, ny: S.ny, nz: S.nz };
    }
    W.lihat = (a, b, c, x, y, z) => { const dx = x - a, dy = y - b, dz = z - c, l = hypot(dx, dy, dz); return l < .05 || !sinar(a, b, c, dx / l, dy / l, dz / l, l - .02); };
    W.tanah = (x, y, z) => { const h = sinar(x, y, z, 0, -1, 0, 80, true); return h ? h.y : 0; };
    return W;
  }
  function puncak(B, i, x, z) { const m = B[i + 6]; if (!m) return B[i + 4]; const u = jepit(m === 1 ? (x - B[i]) / (B[i + 3] - B[i]) : m === 2 ? (B[i + 3] - x) / (B[i + 3] - B[i]) : m === 3 ? (z - B[i + 2]) / (B[i + 5] - B[i + 2]) : (B[i + 5] - z) / (B[i + 5] - B[i + 2]), 0, 1); return B[i + 1] + (B[i + 4] - B[i + 1]) * u; }
  const E = .001, H = { atas: 0, x0: 0, y0: 0, z0: 0, x1: 0, z1: 0 };
  // Kotak pertama yang menyentuh badan. Hasilnya di H supaya tidak membuat benda baru tiap langkah
  function bentur(W, x, y, z, h) {
    const B = W.B, r = K.r, G = W.sekitar(x, z); for (let n = 0; n < G.length; n++) { const i = G[n] * 7; if (x + r > B[i] && x - r < B[i + 3] && z + r > B[i + 2] && z - r < B[i + 5] && y + h > B[i + 1] && y < B[i + 4]) { const a = B[i + 6] ? puncak(B, i, x, z) : B[i + 4]; if (y >= a) continue; H.atas = a; H.x0 = B[i]; H.y0 = B[i + 1]; H.z0 = B[i + 2]; H.x1 = B[i + 3]; H.z1 = B[i + 5]; return true; } }
    for (const e of W.D) for (const k of e.K) if (x + r > k[0] && x - r < k[3] && z + r > k[2] && z - r < k[5] && y + h > k[1] && y < k[4]) { H.atas = k[4]; H.x0 = k[0]; H.y0 = k[1]; H.z0 = k[2]; H.x1 = k[3]; H.z1 = k[5]; return true; } return false;
  }
  const muat = (W, x, y, z, h = K.tinggi) => !bentur(W, x, y, z, h);
  function samping(p, W, sb, d) {
    const h = K.tinggi; p[sb] += d; for (let n = 0; n < 6; n++) { if (!bentur(W, p.x, p.y, p.z, h)) return; const naik = H.atas - p.y, a = H.atas, x0 = H.x0, x1 = H.x1, z0 = H.z0, z1 = H.z1; if (naik <= (p.darat || p.lekat > 0 ? K.langkah : .3) && p.vy <= .5 && muat(W, p.x, a + E, p.z)) { p.undak += naik; p.y = a + E; continue; }
      if (sb === 'x') p.x = d > 0 ? x0 - K.r - E : x1 + K.r + E; else p.z = d > 0 ? z0 - K.r - E : z1 + K.r + E; const v = sb === 'x' ? 'vx' : 'vz'; p.tabrak = Math.max(p.tabrak, Math.abs(p[v])); p[v] = 0; if (sb === 'x') p.kx = d > 0 ? -1 : 1; else p.kz = d > 0 ? -1 : 1; if (naik > .3 && naik < K.panjat && !p.darat) p.bibir = Math.max(p.bibir, naik); }
  }
  function tegak(p, W, d) { p.y += d; for (let n = 0; n < 4; n++) { if (!bentur(W, p.x, p.y, p.z, K.tinggi)) return; if (d <= 0) { if (!p.darat) p.jatuh = -p.vy; p.y = H.atas + E; p.vy = 0; p.darat = 1; } else { p.y = H.y0 - K.tinggi - E; if (p.vy > 0) p.vy = 0; return; } } }
  // Pindah seketika ke tempat terdekat yang muat. Hasilnya null kalau tidak ada
  function tempatMuat(W, x, y, z) { const L = W.L - K.r - .1; x = jepit(x, -L, L); z = jepit(z, -L, L); for (const dy of [0, .3, .7, 1.2, 1.8, 2.6]) { if (muat(W, x, y + dy, z)) return [x, y + dy, z]; } for (const r of [.6, 1.2, 1.9]) for (let a = 0; a < 8; a++) { const u = x + Math.cos(a * .785) * r, v = z + Math.sin(a * .785) * r; for (const dy of [0, .8, 1.8]) if (Math.abs(u) < L && Math.abs(v) < L && muat(W, u, y + dy, v)) return [u, y + dy, v]; } return null; }

  // ---------- badan pemain ----------
  const orang = (h, o = {}) => ({ h, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, hadap: 0, siaga: 0, toleh: 0, pitch: 0, hp: 200, maks: 200, hidup: 0, nyawa: 0, tim: 0, skor: 0, mati: 0, bantu: 0, lukaT: 9, matiT: 0, darat: 0, lekat: 0, undak: 0, jatuh: 0, tabrak: 0, kx: 0, kz: 0, bibir: 0, minta: 0,
    geser: 0, gx: 0, gy: 0, gz: 0, geserN: 1, geserIsi: 0, terbang: 0, tenaga: 1, tali: null, lompatN: 0,
    cd: [0, 0, 0, 0, 0], isi: [0, 0, 0, 0, 0], ult: 0, aksi: null, ab: 0, abT: 0, tahan: [0, 0, 0, 0, 0], st: {}, perisai: 0, u: {}, sasaran: -1, ...o });
  function hidupkan(p, t, D) { Object.assign(p, { x: t[0], y: t[1] + .03, z: t[2], yaw: t[3] || 0, hadap: t[3] || 0, siaga: 0, toleh: 0, pitch: 0, vx: 0, vy: 0, vz: 0, maks: D.hp, hp: D.hp, hidup: 1, nyawa: p.nyawa + 1 & 255, lukaT: 9, matiT: 0, darat: 1, lekat: 0, undak: 0, minta: 0, geser: 0, geserN: D.geserN || 1, geserIsi: 0, terbang: 0, tenaga: 1, tali: null, aksi: null, ab: 0, abT: 0, st: { kebal: K.kebalBangun }, perisai: 0, u: {}, sasaran: -1, lontar: null, paksa: null, luncur: 0, kunciGerak: 0, pelan: 1 }); p.tahan.fill(0); for (let i = 0; i < 5; i++) { p.cd[i] = 0; p.isi[i] = D.S[i] && D.S[i].n || 1; } return p; }
  const mata = p => [p.x, p.y + K.mata, p.z], tengah = p => [p.x, p.y + 1.05, p.z];
  const ada = (p, k) => p.st[k] > 0, lumpuh = p => ada(p, 'pusing') || ada(p, 'beku') || ada(p, 'angkat');
  // Tempat bangun: yang paling jauh dari lawan hidup, dan tidak terlihat langsung oleh mereka
  function tempat(W, H, i, rnd = Math.random) { let b = 0, n = -1e9; W.muncul.forEach((t, k) => { let d = 60; for (let j = 0; j < H.length; j++) { const o = H[j]; if (j === i || !o || !o.hidup || H[i].tim && o.tim === H[i].tim) continue; let q = hypot(o.x - t[0], (o.y - t[1]) * .7, o.z - t[2]); if (q < 45 && W.lihat(o.x, o.y + 1.6, o.z, t[0], t[1] + 1.2, t[2])) q -= 12; d = Math.min(d, q); } d += rnd() * 9; if (d > n) { n = d; b = k; } }); return W.muncul[b]; }

  // Titik menancap benang untuk berayun: permukaan nyata yang lebih tinggi, dicari di sekitar arah pandang
  function cariJangkar(W, p, yaw) {
    let b = null, n = -1; const m = [p.x, p.y + 1.4, p.z]; for (const dy of [0, -.28, .28, -.6, .6, -1, 1]) for (const pt of [.62, .85, .42, 1.08]) { const d = arah(yaw + dy, pt), h = W.sinar(m[0], m[1], m[2], d[0], d[1], d[2], K.ayunJauh, true); if (!h || h.y - p.y < 5 || h.d < 6 || h.ny > .5) continue; const v = 3 - Math.abs(dy) * 1.7 - Math.abs(h.d - 20) * .05 + Math.min(h.y - p.y, 18) * .05; if (v > n) { n = v; b = h; } } return b;
  }

  // I = { mx, mz arah jalan di dunia, lompat sekali, naik/turun ditahan, geser sekali }. D = data hero. J = kejadian yang muncul
  function gerak(p, I, dt, W, J, O, aku, D) {
    const s = p.st, diam = lumpuh(p) || ada(p, 'akar') || p.kunciGerak > 0; let mx = I.mx, mz = I.mz; const mag0 = hypot(mx, mz); if (mag0 > 1) { mx /= mag0; mz /= mag0; } if (diam) mx = mz = 0; const mag = Math.min(1, mag0) * (diam ? 0 : 1), wx = mag > .01 ? mx / mag : 0, wz = mag > .01 ? mz / mag : 0;
    p.undak *= Math.exp(-13 * dt); p.kx = p.kz = 0; p.bibir = p.tabrak = p.jatuh = 0; p.minta -= dt; p.kunciGerak = Math.max(0, (p.kunciGerak || 0) - dt); if (I.lompat && !lumpuh(p)) p.minta = .13;
    if (p.geserN < (D.geserN || 1)) { p.geserIsi += dt; if (p.geserIsi >= (D.geserCd || K.geserCd)) { p.geserIsi = 0; p.geserN++; } } if (p.darat) p.tenaga = Math.min(1, p.tenaga + dt * K.terbangIsi); else if (!p.terbang) p.tenaga = Math.min(1, p.tenaga + dt * K.terbangIsi * .3);
    const ringan = ada(p, 'ringan'), lambat = ada(p, 'lambat') ? 1 - s.lambatK : 1, cepat = K.lari * (D.laju || 1) * lambat * (ada(p, 'cepat') ? 1 + s.cepatK : 1) * (p.pelan || 1) * (mag > .1 && p.siaga > 0 && !(p.luncur > 0) ? 1 - .22 * jepit(-(wx * Math.sin(p.yaw) - wz * Math.cos(p.yaw)) * 1.3, 0, 1) : 1); p.laju0 = cepat; // mundur sambil menyerang 22% lebih pelan, supaya yang jarak dekat bisa mengejar
    // geser: dorongan pendek ke arah jalan, kebal sebentar di awalnya
    if (I.geser && p.geserN > 0 && !diam && p.geser <= 0 && !p.paksa) { const a = arah(p.yaw, p.pitch); if (p.aksi && p.aksi.k === 5) p.aksi = null; if (mag > .03) { p.gx = wx; p.gz = wz; p.gy = p.terbang ? jepit((wx * a[0] + wz * a[2]) * a[1], -.6, .6) : 0; } else { p.gx = Math.sin(p.yaw); p.gz = -Math.cos(p.yaw); p.gy = 0; } p.geser = K.geserLama; p.geserN--; s.kebal = Math.max(s.kebal || 0, K.geserKebal); if (p.tali) putusTali(p, J); J.push({ t: 'geser', x: p.gx, z: p.gz }); }
    // benang ayunan
    if (p.tali && (!I.ayun || lumpuh(p) || ada(p, 'akar'))) putusTali(p, J, !lumpuh(p));
    if (p.paksa) { // gerakan paksa dari jurus: melesat ke titik atau arah
      const q = p.paksa; q.t -= dt; p.terbang = q.terbang || 0; p.vx = q.x * q.v; p.vy = q.y * q.v; p.vz = q.z * q.v; if (q.t <= 0) { p.paksa = null; const r = q.sisa === undefined ? .3 : q.sisa; p.vx *= r; p.vy *= r; p.vz *= r; J.push({ t: 'paksaUsai', k: q.k }); }
    } else if (ada(p, 'angkat')) { const a = 1 - Math.exp(-6 * dt); p.vx -= p.vx * a; p.vz -= p.vz * a; p.vy += ((s.angkat > .22 ? jepit((s.angkatY || 0) - p.y, -1, 1) * 9 : -30) - p.vy) * (s.angkat > .22 ? a : 1); p.darat = 0; p.terbang = 0; }
    else if (p.geser > 0) { p.geser -= dt; const v = K.geserLaju * (D.geserLaju || 1) * Math.sqrt(lambat); p.vx = p.gx * v; p.vz = p.gz * v; p.vy = p.gy * v; if (p.geser <= 0) { const q = p.darat ? .45 : .55; p.vx *= q; p.vz *= q; p.vy *= .4; } }
    else if (p.tali) ayun(p, I, dt, wx, wz, mag, W);
    else if (p.terbang) {
      const a = arah(p.yaw, p.pitch), maju = mx * Math.sin(p.yaw) - mz * Math.cos(p.yaw), sm = mx * Math.cos(p.yaw) + mz * Math.sin(p.yaw), v = K.terbangLaju * lambat * (ada(p, 'cepat') ? 1 + s.cepatK : 1); let tx = (a[0] * maju + Math.cos(p.yaw) * sm) * v, ty = a[1] * maju * v + ((I.naik ? 1 : 0) - (I.turun ? 1 : 0)) * 8.5, tz = (a[2] * maju + Math.sin(p.yaw) * sm) * v; if (diam) tx = ty = tz = 0; const q = 1 - Math.exp(-5.5 * dt); p.vx += (tx - p.vx) * q; p.vy += (ty - p.vy) * q; p.vz += (tz - p.vz) * q; p.tenaga -= dt * K.terbangHabis * (mag > .1 || I.naik ? 1 : .55);
      if (p.tenaga <= 0 || lumpuh(p) || ada(p, 'berat')) { p.terbang = 0; if (p.tenaga <= 0) p.tenaga = 0; J.push({ t: 'terbangHabis' }); }
    } else {
      const lj = hypot(p.vx, p.vz);
      if (p.luncur > 0) { // meluncur di atas es: laju tinggi, belok pelan
        p.luncur -= dt; const v = 14.5 * lambat, bx = mag > .15 ? wx : Math.sin(p.yaw), bz = mag > .15 ? wz : -Math.cos(p.yaw), q = 1 - Math.exp(-(p.darat ? 5 : 2) * dt); p.vx += (bx * v - p.vx) * q; p.vz += (bz * v - p.vz) * q;
      } else if (p.darat) { const tx = wx * mag * cepat, tz = wz * mag * cepat, ax = tx - p.vx, az = tz - p.vz, d = hypot(ax, az), m = (mag > .01 ? K.percepat : K.rem) * dt * (lj > cepat + 1 ? .5 : 1); if (d <= m || d < .001) { p.vx = tx; p.vz = tz; } else { p.vx += ax / d * m; p.vz += az / d * m; } }
      else if (mag > .01) { const c = p.vx * wx + p.vz * wz, t = Math.min(K.udara * mag * dt, cepat - c); if (t > 0) { p.vx += wx * t; p.vz += wz * t; } const sx = -wz, sz = wx, sd = p.vx * sx + p.vz * sz, r = sd * (1 - Math.exp(-1.6 * dt)); p.vx -= sx * r; p.vz -= sz * r; }
      if (p.minta > 0 && !ada(p, 'akar')) {
        if (p.darat || p.lekat > 0) { p.vy = K.lompat * (ringan ? 1.45 : 1) * (D.lompat || 1); p.darat = 0; p.lekat = 0; p.minta = 0; p.lompatN = 1; J.push({ t: 'lompat' }); }
        else if (D.terbang && p.tenaga > .12 && !ada(p, 'berat')) { p.terbang = 1; p.minta = 0; p.vy = Math.max(p.vy, 4); J.push({ t: 'terbang' }); }
        else if (!D.terbang && p.lompatN < 2) { p.vy = K.lompat * .88 * (ringan ? 1.3 : 1); p.lompatN = 2; p.minta = 0; const c = p.vx * wx + p.vz * wz; if (mag > .2 && c < cepat) { p.vx += wx * (cepat - c) * .7; p.vz += wz * (cepat - c) * .7; } J.push({ t: 'lompat', dua: 1 }); }
      }
      if (!p.darat) { let g = K.g * (p.vy < 0 ? 1.1 : 1); if (ringan) g *= .36; p.vy -= g * dt; if (D.melayang && I.naik && p.vy < -2.4 && !lumpuh(p)) p.vy += (-2.4 - p.vy) * (1 - Math.exp(-9 * dt)); }
    }
    // lontaran pegas: naik lurus dulu, baru melayang ke tujuan sesudah melewati tingginya. Menyentuh tanah, geser, atau jurus membatalkannya
    if (p.lontar) { const g = p.lontar; if (p.darat || p.geser > 0 || p.paksa || p.tali || p.terbang || lumpuh(p)) p.lontar = null; else if (p.y > g[7] + .5) { const h = Math.max(0, p.y - g[7]), t = Math.max(.25, (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * K.g * h))) / K.g); p.vx = (g[6] - p.x) / t; p.vz = (g[8] - p.z) / t; p.lontar = null; } else { p.vx *= .8; p.vz *= .8; } }
    // tarikan zona (sumur gravitasi, lubang hitam) ditambahkan laga.js lewat p.tx/ty/tz
    if (p.tx || p.ty || p.tz) { p.vx += p.tx * dt; p.vy += p.ty * dt; p.vz += p.tz * dt; p.tx = p.ty = p.tz = 0; }
    const lj = hypot(p.vx, p.vz); if (lj > K.maks && !p.paksa) { p.vx *= K.maks / lj; p.vz *= K.maks / lj; } if (!p.darat && lj > 13 && !p.tali && !p.paksa && p.geser <= 0) { const e = Math.exp(-dt * .5); p.vx *= e; p.vz *= e; } p.vy = jepit(p.vy, -38, 34);
    // pindah, dicicil supaya gerakan kencang tidak menembus tembok tipis
    const tadi = p.darat, n = Math.max(1, Math.ceil(hypot(p.vx, p.vy, p.vz) * dt / .38)), h = dt / n; for (let i = 0; i < n; i++) { samping(p, W, 'x', p.vx * h); samping(p, W, 'z', p.vz * h); p.darat = 0; tegak(p, W, p.vy * h - (tadi && p.vy <= 0 && !p.terbang ? .002 : 0)); }
    const L = W.L - K.r; if (Math.abs(p.x) > L) { p.x = jepit(p.x, -L, L); p.vx = 0; } if (Math.abs(p.z) > L) { p.z = jepit(p.z, -L, L); p.vz = 0; } if (p.y > K.atap) { p.y = K.atap; p.vy = Math.min(0, p.vy); }
    if (tadi && !p.darat && p.vy <= .1 && !p.terbang) { // menempel waktu menuruni tangga dan bidang miring
      const y = p.y; p.y -= .5; if (bentur(W, p.x, p.y, p.z, K.tinggi) && H.atas <= y + .02 && muat(W, p.x, H.atas + E, p.z)) { const a = H.atas; p.undak += a + E - y; p.y = a + E; p.vy = 0; p.darat = 1; } else p.y = y;
    }
    if (p.darat) { p.lekat = .1; p.lompatN = 0; if (p.terbang && !I.naik) { p.terbang = 0; } if (!tadi && p.jatuh > 3) J.push({ t: 'darat', v: p.jatuh }); } else p.lekat -= dt; if (p.vy > 1) p.lekat = 0;
    if (p.bibir > .3 && !p.darat && !p.tali && !p.paksa && mag > .3 && -(p.kx * wx + p.kz * wz) > .3 && p.vy < 7 && muat(W, p.x - p.kx * .5, p.y + p.bibir + .1, p.z - p.kz * .5)) { p.vy = Math.sqrt(2 * K.g * (p.bibir + .25)); p.panjatT = .3; J.push({ t: 'panjat' }); } if (p.panjatT > 0) { p.panjatT -= dt; p.vx += wx * 26 * dt; p.vz += wz * 26 * dt; }
    // papan pegas arena
    if (p.vy <= .5 && !p.tali && !p.paksa && !p.lontar) for (const g of W.pegas) if (Math.abs(p.x - g[0]) < 1.25 && Math.abs(p.z - g[2]) < 1.25 && Math.abs(p.y - g[1]) < .35 && !diam) { p.vx = p.vz = 0; p.vy = g[4]; p.lontar = g; p.darat = 0; p.lekat = 0; p.y += .05; p.lompatN = 1; p.terbang = 0; p.geser = 0; J.push({ t: 'pegas' }); }
    // badan orang lain tidak bisa ditembus
    if (O && !ada(p, 'lebur')) for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup || o.lebur || ada(o, 'lebur') || p.y > o.y + 1.7 || p.y + 1.7 < o.y) continue; const x = p.x - o.x, z = p.z - o.z, d = hypot(x, z); if (d >= .9) continue; const ax = d > .01 ? x / d : 1, az = d > .01 ? z / d : 0, c = p.vx * ax + p.vz * az, m = Math.min(.9 - d, 7 * dt); if (c < 0) { p.vx -= c * ax; p.vz -= c * az; } samping(p, W, 'x', ax * m); samping(p, W, 'z', az * m); }
    if (p.y < -8) { p.y = 12; p.vy = 0; } hadapkan(p, I, dt, wx, wz, mag);
  }
  // Arah badan (hadap) terpisah dari arah bidikan (yaw, juga arah kamera). Berlari = badan berputar penuh ke arah joystick, berhenti = tetap menghadap arah terakhir.
  // Menyerang, membidik, atau menjaga = badan langsung menghadap bidikan dan kembali sesaat (SIAGA) sesudahnya. Kamera yang ditolehkan jauh selagi diam membawa badannya ikut
  const SIAGA = .28; function hadapkan(p, I, dt, wx, wz, mag) {
    const tadi = p.yawT === undefined ? p.yaw : p.yawT; p.yawT = p.yaw; p.siaga -= dt; if (lumpuh(p)) return; if (p.aksi || I.serang || I.bidik || p.u.jaga || p.tahan.some(v => v > 0)) p.siaga = SIAGA;
    let mau = p.hadap, k = 14, maks = 10.5; const lj = hypot(p.vx, p.vz); if (p.siaga > 0) { mau = p.yaw; k = 34; maks = 60; } else if (p.geser > 0) { mau = Math.atan2(p.gx, -p.gz); k = 30; maks = 40; } else if ((p.paksa || p.tali || p.luncur > 0) && lj > 3) mau = Math.atan2(p.vx, -p.vz); else if (mag > .05) mau = Math.atan2(wx, -wz); else { p.toleh = Math.min(2, p.toleh + Math.abs(beda(p.yaw, tadi))); if (p.toleh > .5) mau = p.yaw; } if (mag > .05 || p.siaga > 0) p.toleh = 0;
    let d = beda(mau, p.hadap); if (Math.abs(d) > 2.5 && p.putarKe && Math.sign(d) !== p.putarKe) d += p.putarKe * 2 * Math.PI; p.putarKe = Math.abs(d) > .3 ? Math.sign(d) : 0; p.hadap = beda(p.hadap + jepit(d * (1 - Math.exp(-dt * k)), -maks * dt, maks * dt), 0); // putar balik tidak bimbang di tengah jalan
  }
  // Ayunan: tali tidak bisa memanjang, dorongan ke arah pandang, dan panjangnya dipendekkan supaya kaki tidak menggaruk tanah
  function ayun(p, I, dt, wx, wz, mag, W) {
    const t = p.tali; t.t += dt; const dx = p.x - t.x, dy = p.y + 1.4 - t.y, dz = p.z - t.z, d = hypot(dx, dy, dz) || 1, fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw), v0 = hypot(p.vx, p.vz); p.vy -= K.g * .86 * dt; const mau = mag > .1 ? [wx, wz] : [fx, fz], dor = v0 < 20 ? 17 : 4; p.vx += mau[0] * dor * dt; p.vz += mau[1] * dor * dt; if (t.t < .32) { p.vy += 16 * dt; } t.L = Math.max(5, Math.min(t.L, d + .2) - dt * (t.t < .6 ? 5 : 1.6)); const bawah = W.tanah(p.x, p.y + .5, p.z); if (t.y - t.L - 1.4 < bawah + 1) t.L = Math.max(4.5, t.y - bawah - 2.6);
    if (d > t.L) { const nx = dx / d, ny = dy / d, nz = dz / d, c = p.vx * nx + p.vy * ny + p.vz * nz; if (c > 0) { p.vx -= nx * c; p.vy -= ny * c; p.vz -= nz * c; } const k = Math.min(d - t.L, 14 * dt) / dt * .8; p.vx -= nx * k * .35; p.vy -= ny * k * .5; p.vz -= nz * k * .35; } const v = hypot(p.vx, p.vy, p.vz); if (v > K.ayunMaks) { const q = K.ayunMaks / v; p.vx *= q; p.vy *= q; p.vz *= q; } p.darat = 0;
  }
  function putusTali(p, J, lompat) { if (!p.tali) return; p.tali = null; if (lompat) { const v = hypot(p.vx, p.vz), k = v > 4 ? Math.min(1.14, 26 / v) : 1; p.vx *= k; p.vz *= k; p.vy = Math.max(p.vy, 0) * .8 + 5.5; p.lompatN = 1; } J.push({ t: 'talilepas' }); }
  function pasangTali(p, W, J) { const h = cariJangkar(W, p, p.yaw); if (!h) return false; const d = hypot(h.x - p.x, h.y - p.y - 1.4, h.z - p.z); p.tali = { x: h.x, y: h.y, z: h.z, L: d, t: 0 }; if (p.darat) { p.darat = 0; p.vy = Math.max(p.vy, 7); p.y += .05; } p.terbang = 0; J.push({ t: 'tali', x: h.x, y: h.y, z: h.z }); return true; }
  return { K, MODE, SASARAN, jepit, beda, arah, acakan, dunia, muat, tempatMuat, orang, hidupkan, tempat, mata, tengah, ada, lumpuh, gerak, cariJangkar, pasangTali, putusTali };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
