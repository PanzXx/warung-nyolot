// Jurus tiap tokoh: dua jurus biasa (menunggu jeda) dan satu pamungkas (menunggu terisi 100). Murni hitungan, jalan juga di Node (tools/uji.js).
// Online: yang memakai jurus mengirim satu pesan, tiap HP menjalankan bendanya sendiri. Luka dihitung pemilik jurus, silau/lambat/gelap dihitung yang kena.
const Jurus = (() => {
  const A = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), { K, ada, arah, jepit } = A;
  const DAFTAR = { kasual: ['angin', 'blitz', 'ritme'], jelajah: ['suar', 'bekal', 'kompas'], hansip: ['tameng', 'peluit', 'ronda'], bapak: ['kopi', 'sate', 'genteng'], ninja: ['lesat', 'kabut', 'bayangan'], pocong: ['loncat', 'kutuk', 'gaib'], badut: ['kue', 'kotak', 'balon'] };
  // cd = jeda (detik). Yang dilempar: laju, naik, g = gaya jatuh, sumbu = detik sampai pecah sendiri, pantul = sisa laju waktu memantul, kena = pecah begitu menyentuh apa pun
  // Yang jadi sesuatu: r = jari-jari, lama = detik bertahan, luka, tik = jeda tiap luka
  const T = {
    angin: { nama: 'Loncat Angin', cd: 10, ket: 'Terlontar tinggi ke udara' },
    blitz: { nama: 'Blitz', cd: 16, ket: 'Lemparan yang menyilaukan siapa pun yang melihatnya', lempar: 1, laju: 24, naik: 3.5, g: 15, sumbu: .8, pantul: .45, r: 32 },
    ritme: { nama: 'Ritme Penuh', ket: '7 detik: lari, tembakan, dan isi ulang lebih cepat', lama: 7 },
    suar: { nama: 'Suar', cd: 18, ket: 'Menempel lalu memperlihatkan lawan di sekitarnya', lempar: 1, laju: 32, naik: 2, g: 10, sumbu: 1.6, lekat: 1, r: 24, lama: 4 },
    bekal: { nama: 'Bekal', cd: 18, ket: 'Memulihkan 100 darah' , lama: 1.7 },
    kompas: { nama: 'Kompas Perang', ket: '9 detik: semua lawan kelihatan menembus tembok', lama: 9 },
    tameng: { nama: 'Tameng', cd: 16, ket: 'Menahan 75% luka dari depan selama 4 detik', lama: 4 },
    peluit: { nama: 'Peluit', cd: 15, ket: 'Lawan di dekatmu kaget dan melambat', r: 10 },
    ronda: { nama: 'Pos Ronda', ket: 'Kubah 9 detik: kamu pulih dan lebih tebal, lawan di dalamnya melambat', r: 6, lama: 9, tik: .25 },
    kopi: { nama: 'Kopi Panas', cd: 15, ket: 'Tumpahannya membakar siapa pun yang lewat', lempar: 1, laju: 21, naik: 3, g: 18, sumbu: 3, kena: 1, r: 2.8, lama: 5, tik: .25, luka: 8 },
    sate: { nama: 'Asap Sate', cd: 18, ket: 'Asap tebal 8 detik, tidak tembus pandang', lempar: 1, laju: 23, naik: 3, g: 16, sumbu: 1.4, lekat: 1, r: 3.9, lama: 8, asap: 1 },
    genteng: { nama: 'Hujan Genteng', ket: 'Genteng berjatuhan di tempat yang dibidik. Berteduh kalau kena', r: 5.5, tunda: 1.1, lama: 3.2, tik: .3, luka: 32 },
    lesat: { nama: 'Melesat', cd: 7, ket: 'Melesat sekejap ke arah joystick' },
    kabut: { nama: 'Bom Asap', cd: 17, ket: 'Asap di kakimu, badanmu ikut samar', r: 3.3, lama: 5, asap: 1 },
    bayangan: { nama: 'Bayangan', ket: '7 detik nyaris tak terlihat, lari kencang, tinju mematikan', lama: 7 },
    loncat: { nama: 'Lompat Kubur', cd: 9, ket: 'Melompat jauh ke depan' },
    kutuk: { nama: 'Kutukan', cd: 15, ket: 'Lawan yang kena jadi gelap dan lambat', lempar: 1, laju: 30, naik: 0, g: 0, sumbu: 1.3, kena: 1, r: 4.5, luka: 30 },
    gaib: { nama: 'Gentayangan', ket: '3 detik kebal dan cepat, lalu meledak menakuti sekitar', lama: 3.2 },
    seram: { nama: 'Gentayangan', r: 7, luka: 70 },
    kue: { nama: 'Kue Tar', cd: 13, ket: 'Kena muka, pandangan lawan penuh krim', lempar: 1, laju: 28, naik: 2, g: 14, sumbu: 3, kena: 1, r: 2.3, luka: 45 },
    kotak: { nama: 'Kotak Kejutan', cd: 18, ket: 'Jebakan yang melontarkan lawan yang mendekat', r: 3.6, picu: 2.4, siap: .8, lama: 35, luka: 120 },
    balon: { nama: 'Pesta Balon', ket: 'Tujuh balon peledak memantul ke depan', lempar: 7, laju: 15, naik: 5, g: 13, sumbu: 1.5, pantul: .72, r: 3.3, luka: 62 }
  };
  const URUT = Object.keys(T), nomor = id => URUT.indexOf(id), milik = t => DAFTAR[t] || DAFTAR.kasual;
  // Luka jurus memakai nomor senjata -(10 + nomor jurus)
  const kode = id => -10 - nomor(id), dariKode = w => T[URUT[-10 - w]] || null;
  const acak = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- memakai jurus. n: 0, 1 = biasa, 2 = pamungkas. Hasilnya masuk J sebagai { t: 'jurus', ... } ----------
  const siap = (p, n) => n < 2 ? !(p.cd[n] > 0) : p.ul >= 100;
  function pakai(p, n, W, I, J, rnd = Math.random) {
    const id = milik(p.tokoh)[n], d = T[id], bebas = p.u && p.u.jurus; if (!p.hidup || ada(p, 'gaib') || !bebas && !siap(p, n)) { J.push({ t: 'belum', n }); return false; }
    const m = A.mata(p), y = p.yaw + p.ty, q = p.pitch + p.tp, f = arah(y, 0), e = { t: 'jurus', id, x: m[0], y: m[1], z: m[2], yaw: y, pitch: q, s: Math.floor(rnd() * 1e6) }, h = Math.hypot(I.mx, I.mz), mx = h > .2 ? I.mx / h : f[0], mz = h > .2 ? I.mz / h : f[2];
    if (id === 'genteng') { const v = arah(y, q), s = W.sinar(m[0], m[1], m[2], v[0], v[1], v[2], 46); if (!s) { J.push({ t: 'luput' }); return false; } e.x = s.x - v[0] * .3; e.z = s.z - v[2] * .3; const l = W.sinar(e.x, s.y + .4, e.z, 0, -1, 0, 30); e.y = l ? l.y : 0; }
    else if (id === 'kotak') { const l = W.sinar(m[0], m[1] - .3, m[2], f[0], 0, f[2], 1.7), j = l ? Math.max(0, l.d - .4) : 1.3; e.x += f[0] * j; e.z += f[2] * j; const b = W.sinar(e.x, m[1] - .3, e.z, 0, -1, 0, 30); e.y = b ? b.y : p.y; }
    else if (!d.lempar) e.y = p.y;
    if (['angin', 'loncat', 'lesat'].includes(id)) { p.kait.st = 0; p.luncur = 0; p.jongkok = 0; p.darat = 0; p.lekat = 0; p.y += .03; if (id === 'angin') { p.vy = 15.5; p.vx += mx * 2 * (h > .2); p.vz += mz * 2 * (h > .2); } else if (id === 'loncat') { p.vx = f[0] * 15; p.vz = f[2] * 15; p.vy = 9.2; } else { p.vx = mx * 24; p.vz = mz * 24; p.vy = Math.max(1.6, Math.min(p.vy, 3)); } }
    if (id === 'kabut') p.ef.samar = 2.6; else if (id === 'bayangan') p.ef.samar = p.ef.bayangan = d.lama; else if (id === 'gaib') { p.ef.gaib = d.lama; p.kebal = Math.max(p.kebal, d.lama); if (p.isiT > 0) { p.isiT = 0; J.push({ t: 'batal' }); } } else if (['ritme', 'kompas', 'tameng', 'bekal'].includes(id)) p.ef[id] = d.lama; if (id === 'ritme') p.mag = p.sen.map(i => A.S[i].mag);
    if (!bebas) { if (n < 2) p.cd[n] = d.cd; else p.ul = 0; } J.push(e); return true;
  }
  // Satu langkah untuk badan yang dihitung di perangkat ini, dipanggil sebelum Aturan.langkah
  function langkah(p, I, dt, W, J, rnd) {
    for (let n = 0; n < 2; n++) if (p.cd[n] > 0) p.cd[n] -= dt; if (!p.hidup) return; p.ul = Math.min(100, p.ul + .9 * dt);
    for (const k in p.ef) if (p.ef[k] > 0) { if (k === 'bekal') p.hp = Math.min(K.nyawa, p.hp + 60 * dt); else if (k === 'kubah') p.hp = Math.min(K.nyawa, p.hp + 26 * dt); p.ef[k] -= dt; if (p.ef[k] <= 0 && k === 'gaib') { p.kebal = 0; J.push({ t: 'jurus', id: 'seram', x: p.x, y: p.y, z: p.z, yaw: 0, pitch: 0, s: 0 }); } }
    if (I.j1) pakai(p, 0, W, I, J, rnd); if (I.j2) pakai(p, 1, W, I, J, rnd); if (I.ul) pakai(p, 2, W, I, J, rnd);
  }
  // Menembak atau memukul membuat badan yang samar kelihatan sebentar
  const ketahuan = p => { if (ada(p, 'bayangan')) p.ef.buka = .55; else p.ef.samar = 0; }, samar = p => ada(p, 'gaib') || ada(p, 'samar') && !ada(p, 'buka');
  const isiUl = (p, n) => { p.ul = Math.min(100, p.ul + n); };

  // ---------- benda di arena ----------
  // Q = daftar benda. i = pemiliknya
  function jadikan(Q, e, i) {
    const d = T[e.id], o = (x) => { const b = { id: e.id, i, x: e.x, y: e.y, z: e.z, vx: 0, vy: 0, vz: 0, t: 0, umur: 0, tik: 0, fase: 'jadi', n: [0, 1, 0], ...x }; Q.push(b); return b; };
    if (d.lempar) { const r = acak(e.s || 1); for (let k = 0; k < d.lempar; k++) { const m = d.lempar > 1, v = arah(e.yaw + (m ? (k - 3) * .17 + (r() - .5) * .1 : 0), jepit(e.pitch + (m ? .1 : 0), -1.4, 1.4)), l = d.laju * (m ? .75 + r() * .5 : 1); o({ fase: 'terbang', x: e.x + v[0] * .4, y: e.y - .12 + v[1] * .4, z: e.z + v[2] * .4, vx: v[0] * l, vy: v[1] * l + d.naik, vz: v[2] * l, sumbu: d.sumbu + (m ? r() * .9 : 0), warna: k }); } return; }
    if (['kabut', 'genteng', 'ronda', 'kotak', 'peluit', 'seram'].includes(e.id)) { if (e.id === 'kotak') for (let k = Q.length; k--;) if (Q[k].id === 'kotak' && Q[k].i === i) Q.splice(k, 1); o({ umur: (d.lama || 0) + (d.tunda || 0), sek: !d.lama, y: e.id === 'kabut' ? e.y + 1.1 : e.y }); }
  }
  const terang = (W, x, y, z, o) => { const dx = o.x - x, dy = o.y + Math.min(1.1, o.h * .62) - y, dz = o.z - z, d = Math.hypot(dx, dy, dz) || .01; return d < .5 || !W.sinar(x, y, z, dx / d, dy / d, dz / d, d); };
  // keluar: { t: 'pecah' | 'tik' | 'pantul', b }. W.kabut diisi ulang supaya bot dan bantuan bidik tidak menembus asap
  function jalan(Q, dt, W, O, keluar) {
    W.kabut = W.kabut || []; W.kabut.length = 0;
    for (let k = Q.length; k--;) {
      const b = Q[k], d = T[b.id]; b.t += dt;
      if (b.fase === 'terbang') {
        let pecah = b.t > b.sumbu, sisa = dt; b.vy -= d.g * dt;
        for (let n = 0; n < 3 && sisa > 1e-4 && !pecah; n++) {
          const l = Math.hypot(b.vx, b.vy, b.vz) || .001, j = l * sisa, h = W.sinar(b.x, b.y, b.z, b.vx / l, b.vy / l, b.vz / l, j + .1);
          if (d.kena || b.id === 'balon') for (let q = 0; q < O.length; q++) { const o = O[q]; if (q === b.i || !o || !o.hidup) continue; const t = jepit((o.x - b.x) * b.vx / l + (o.y + o.h * .55 - b.y) * b.vy / l + (o.z - b.z) * b.vz / l, 0, h ? Math.min(j, h.d) : j), x = b.x + b.vx / l * t - o.x, y = b.y + b.vy / l * t - o.y, z = b.z + b.vz / l * t - o.z; if (Math.hypot(x, z) < .62 && y > -.2 && y < o.h + .25) { b.x += b.vx / l * t; b.y += b.vy / l * t; b.z += b.vz / l * t; pecah = true; break; } }
          if (pecah) break; if (!h) { b.x += b.vx * sisa; b.y += b.vy * sisa; b.z += b.vz * sisa; break; }
          const m = Math.max(0, h.d - .1); b.x += b.vx / l * m; b.y += b.vy / l * m; b.z += b.vz / l * m; sisa *= 1 - Math.min(1, m / j); b.n = h.n; if (d.kena || d.lekat) { pecah = true; break; }
          const c = b.vx * h.n[0] + b.vy * h.n[1] + b.vz * h.n[2], p = d.pantul; b.vx = (b.vx - 2 * c * h.n[0]) * p; b.vy = (b.vy - 2 * c * h.n[1]) * p; b.vz = (b.vz - 2 * c * h.n[2]) * p; if (Math.abs(c) > 2) keluar.push({ t: 'pantul', b });
        }
        if (b.y < -8) { Q.splice(k, 1); continue; }
        if (pecah) { b.fase = 'jadi'; b.t = 0; b.tik = 0; b.umur = d.lama || 0; if (b.id === 'kopi') { const h = W.sinar(b.x, b.y + .2, b.z, 0, -1, 0, 12); if (h) b.y = h.y + .02; } if (d.asap) b.y += .9; keluar.push({ t: 'pecah', b }); if (!d.lama) { Q.splice(k, 1); continue; } }
      } else {
        if (b.sek) { keluar.push({ t: 'pecah', b }); Q.splice(k, 1); continue; }
        if (b.id === 'kotak' && b.t > d.siap && O.some((o, q) => q !== b.i && o && o.hidup && Math.hypot(o.x - b.x, o.z - b.z) < d.picu && Math.abs(o.y - b.y) < 2.2 && terang(W, b.x, b.y + .5, b.z, o))) { keluar.push({ t: 'pecah', b }); Q.splice(k, 1); continue; }
        if (d.tik && b.t > (d.tunda || 0)) { b.tik -= dt; if (b.tik <= 0) { b.tik += d.tik; keluar.push({ t: 'tik', b }); } }
        if (b.t > b.umur) { Q.splice(k, 1); continue; }
      }
      if (d.asap && b.fase === 'jadi') W.kabut.push({ x: b.x, y: b.y, z: b.z, r: d.r * besarAsap(b) });
    }
  }
  const besarAsap = b => { const d = T[b.id]; return Math.min(1, .25 + b.t * 1.6) * Math.min(1, Math.max(.01, (d.lama - b.t) / .8)); };
  // Luka yang dihitung pemilik jurus: [{ j, l }]
  function luka(b, O, W) {
    const d = T[b.id], H = []; if (!d.luka) return H;
    O.forEach((o, j) => { if (j === b.i || !o || !o.hidup) return; const x = o.x - b.x, y = o.y - b.y, z = o.z - b.z, h = Math.hypot(x, z); let l = 0;
      if (b.id === 'kopi') l = h < d.r + .2 && y > -.6 && y < 1.4 ? d.luka : 0;
      else if (b.id === 'genteng') l = h < d.r && Math.abs(y) < 6 && !W.sinar(o.x, o.y + o.h + .05, o.z, 0, 1, 0, 9) ? d.luka : 0;
      else { const r = Math.hypot(x, y + o.h * .5, z); if (r < d.r && terang(W, b.x + b.n[0] * .15, b.y + b.n[1] * .15 + (b.id === 'kotak' ? .5 : .1), b.z + b.n[2] * .15, o)) l = d.luka * (1 - .5 * Math.max(0, r - .8) / d.r); } if (l) H.push({ j, l }); }); return H;
  }
  // Efek ke badan p (nomor j) yang dihitung di perangkat ini. Hasil: nama efeknya atau ''
  function timpa(b, p, j, W) {
    if (!p.hidup) return ''; const d = T[b.id], aku = j === b.i, m = A.mata(p), x = b.x - m[0], y = b.y - m[1], z = b.z - m[2], r = Math.hypot(x, y, z) || .01, bersih = () => terang(W, b.x + b.n[0] * .2, b.y + b.n[1] * .2 + .1, b.z + b.n[2] * .2, { x: p.x, y: p.y, z: p.z, h: p.h });
    if (b.id === 'ronda') { const dalam = Math.hypot(p.x - b.x, p.z - b.z) < d.r && Math.abs(p.y - b.y) < d.r; if (dalam) p.ef[aku ? 'kubah' : 'lambat'] = Math.max(p.ef[aku ? 'kubah' : 'lambat'] || 0, .4); return ''; }
    if (b.id === 'blitz') { const f = arah(p.yaw + p.ty, p.pitch + p.tp), c = (f[0] * x + f[1] * y + f[2] * z) / r; if (r > d.r || c < .1 || !bersih()) return ''; p.ef.buta = Math.max(p.ef.buta || 0, 2.1 * (.4 + .6 * c) * (r > 18 ? .7 : 1) * (aku ? .5 : 1)); return 'buta'; }
    if (aku || p.kebal > 0) return ''; if (r > d.r + .4 || !d.r || !bersih()) return '';
    if (b.id === 'peluit') { p.ef.lambat = 2.3; p.luncur = 0; if (p.kait.st) p.kait.st = 0; return 'kaget'; } if (b.id === 'kutuk') { p.ef.gelap = 2.7; p.ef.lambat = 1.5; return 'gelap'; } if (b.id === 'seram') { p.ef.gelap = 2.9; return 'gelap'; } if (b.id === 'kue') { p.ef.krim = 1.8; return 'krim'; }
    if (b.id === 'kotak') { p.vy = 12; p.darat = 0; p.lekat = 0; const h = Math.hypot(x, z) || 1; p.vx -= x / h * 6; p.vz -= z / h * 6; return 'lontar'; } return '';
  }
  // Siapa saja yang kelihatan menembus tembok oleh pemain i
  function terlihat(i, p, O, Q) { const H = []; O.forEach((o, j) => { if (j === i || !o || !o.hidup) return; if (ada(p, 'kompas') || Q.some(b => b.id === 'suar' && b.i === i && b.fase === 'jadi' && Math.hypot(o.x - b.x, o.y + 1 - b.y, o.z - b.z) < T.suar.r)) H.push(j); }); return H; }

  // ---------- bot ----------
  const buta = p => ada(p, 'buta') || ada(p, 'krim');
  function bot(b, p, I, o, tampak, jauh, lurus, L, dt, rnd = Math.random) {
    const D = milik(p.tokoh), mau = k => rnd() < dt * k * (.25 + L.gesit), lempar = tampak && jauh > 5 && jauh < 22 && lurus;
    for (let n = 0; n < 3; n++) { if (!siap(p, n)) continue; const id = D[n]; let y = false;
      if (['blitz', 'kopi', 'kutuk', 'kue', 'balon'].includes(id)) y = lempar && mau(.7); else if (id === 'genteng') y = tampak && jauh > 9 && lurus && mau(.8); else if (id === 'bekal') y = p.hp < 110 && mau(1.4); else if (id === 'tameng' || id === 'ronda') y = tampak && p.hp < 150 && mau(1.2); else if (id === 'peluit' || id === 'gaib') y = tampak && jauh < 8 && mau(1); else if (id === 'kabut' || id === 'sate') y = p.hp < 90 && p.lukaT < 1.5 && mau(1); else if (id === 'ritme' || id === 'bayangan') y = tampak && mau(.7); else if (id === 'kompas' || id === 'suar') y = !tampak && mau(.12); else if (id === 'kotak') y = p.darat && mau(.08); else y = (I.mx || I.mz) && (tampak ? mau(.25) : mau(.12)); // jurus gerak
      if (y) { I[['j1', 'j2', 'ul'][n]] = true; return; } }
  }
  return { DAFTAR, T, URUT, nomor, kode, dariKode, milik, siap, langkah, pakai, ketahuan, samar, isiUl, jadikan, jalan, besarAsap, luka, timpa, terlihat, buta, bot };
})();
if (typeof module !== 'undefined') module.exports = Jurus;
