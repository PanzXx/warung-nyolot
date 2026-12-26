// Aturan balapan dan gerak pesawat. Murni hitungan, sama untuk pemain, bot, dan lawan online.
const Aturan = (() => {
  const L = typeof Lintasan !== 'undefined' ? Lintasan : require('./lintasan.js'), { jepit, halus, di, bungkus } = L;
  const K = {
    laju: 214, boost: 292, rem: 128, // m/detik. 214 = 770 km/jam, 292 = 1.051 km/jam
    tarik: .62, tarikBoost: .95, turun: .42, ngerem: 1.25,
    belok: .84, belokRem: 1.2, setir: 7.5, geser: 5.2, bantu: .55, // belok = putaran paling besar (radian/detik), geser = seberapa cepat arah laju mengikuti hidung (kecil = licin), bantu = bagian tikungan yang diikuti sendiri
    lebar: 4.4, panjang: 5.5, melayang: 2.5, gravitasi: 46,
    boros: .15, isi: .018, isiJalur: .2, isiEkor: .15, nyerempet: .08, nyerempetTipis: .1, nyerempetKombo: .015, komboLama: 3.2, jarakSerempet: 5.5, ekorDekat: 9, ekorJauh: 75, ekorLebar: 6.5, ekorLaju: 15,
    ambilAlih: 1.4, kebal: 1.6, // detik sesudah hancur sampai jalan lagi, lalu lama tidak bisa ditabrak
    putaran: 3, dt: 1 / 120, turbo: 322, // laju waktu makan cabe
  };
  const baru = (slot = 0) => ({ slot, s: 0, x: 0, v: 0, a: 0, b: 0, w: 0, y: 0, vy: 0, dasar: 0, energi: .35, boost: false, rem: 0, lambung: 1, mati: 0, kebal: 0, putaran: 0, jauh: 0, usai: 0, ekor: 0, jalur: false, guncang: 0, gesek: 0, lewat: new Map(), arus: 0, benjol: 0, sentak: 0, kombo: 0, komboT: 0, sebab: '', skill: -1, undi: 0, calon: -1, pusing: 0, pusingT: 1, terbang: 0, gepeng: 0, balik: 0, asap: 0, turbo: 0, helm: 0, ampun: 0, pental: 0, putar: 0, sisi: 1 });
  // Yang dihitung mundur dari skill. Dipakai juga untuk pesawat lawan online
  const SISA = ['pusing', 'terbang', 'gepeng', 'balik', 'asap', 'turbo', 'helm', 'ampun'], susut = (k, dt) => { for (const n of SISA) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt); }, bersih = k => { for (const n of SISA) k[n] = 0; k.pental = 0; };
  // Empat tempat start, berjajar sedikit mundur
  function taruh(k, R, slot) { k.s = R.L - 26 - slot * 11; k.x = (slot % 2 ? 1 : -1) * (7 + (slot > 1 ? 7 : 0)); k.jauh = k.s - R.L; k.putaran = 0; k.dasar = L.tanah(R, k.s, k.x); k.y = k.dasar + K.melayang; return k; }
  const batas = (R, s) => di(R.w, s) + R.tema.tepi - K.lebar;

  // Satu langkah tetap 1/120 detik. m = { belok: -1..1 (kanan positif), boost, rem }. Kejadian ditulis ke J
  function langkah(k, m, R, lain, J, rintangTambahan) {
    const dt = K.dt, kacau = k.pusing > 0; susut(k, dt); k.guncang = Math.max(0, k.guncang - dt * 2.2); k.gesek = Math.max(0, k.gesek - dt * 6);
    if (k.mati > 0) { k.v *= .97; k.mati -= dt; if (k.mati <= 0) { k.mati = 0; k.lambung = 1; k.kebal = K.kebal; k.x = di(R.jx, k.s); k.a = k.b = k.w = 0; k.v = 110; k.vy = 0; k.dasar = L.tanah(R, k.s, k.x); k.y = k.dasar + K.melayang + 4; J.push({ t: 'hidup' }); } return; }
    if (k.kebal > 0) k.kebal -= dt; if (k.komboT > 0 && (k.komboT -= dt) <= 0) k.kombo = 0;
    const lengkung = di(R.k, k.s), maju = k.v * Math.cos(k.b) / Math.max(.3, 1 - lengkung * k.x);
    // boost
    const mau = m.boost && !k.usai && k.v > 60 && !kacau && k.terbang <= 0 && k.gepeng <= 0; k.sentak = Math.max(0, k.sentak - dt); if (mau && !k.boost && k.energi > .08) { k.boost = true; if (!k.sentak) k.v += 9 + (k.energi > .97 ? 14 : 0); k.sentak = 1.5; J.push({ t: 'boost', penuh: k.energi > .97 }); } if (!mau || k.energi <= 0) { if (k.boost) J.push({ t: 'boostHabis', kosong: k.energi <= 0 }); k.boost = false; }
    k.jalur = L.diJalur(R, k.s) && Math.abs(k.x - di(R.jx, k.s)) < 5.5 && k.y - k.dasar < 9;
    // menempel di belakang lawan
    let ekor = 0; for (const o of lain) { if (o === k || o.mati > 0) continue; const ds = selisih(o.s, k.s, R.L), dx = Math.abs(o.x - k.x); if (ds > K.ekorDekat && ds < K.ekorJauh && dx < K.ekorLebar) ekor = Math.max(ekor, 1 - dx / K.ekorLebar * .5); } k.ekor += (ekor - k.ekor) * Math.min(1, dt * 5);
    k.energi = jepit(k.energi + dt * (k.boost ? -K.boros : K.isi + (k.rem > .5 ? .03 : 0)) + dt * ((k.jalur ? K.isiJalur : 0) + k.ekor * K.isiEkor) * (k.boost ? .45 : 1), 0, 1);
    // laju
    k.rem += ((m.rem ? 1 : 0) - k.rem) * Math.min(1, dt * 9); const tuju = k.usai ? 150 : kacau ? 90 : k.gepeng > 0 ? 105 : k.terbang > 0 ? 125 : k.turbo > 0 ? K.turbo : (k.boost ? K.boost : K.laju) * (m.laju || 1) + k.ekor * K.ekorLaju + (k.jalur ? 5 : 0), sasaran = tuju + (K.rem - tuju) * k.rem, naik = k.turbo > 0 ? 2.4 : k.ampun > 0 && k.v < K.laju ? 1.15 /* habis kena skill, cepat pulih */ : k.boost ? K.tarikBoost : K.tarik; k.v += (sasaran - k.v) * dt * (sasaran > k.v ? naik : L.campur(K.turun, K.ngerem, k.rem));
    // setir: hidung (a) berputar, arah laju (b) menyusul, jadi ekornya sedikit melintir di tikungan
    const maks = L.campur(K.belok, K.belokRem, k.rem) * jepit(k.v / 90, 0, 1), bl = jepit(m.belok, -1, 1) * (kacau ? 0 : k.terbang > 0 ? .5 : k.gepeng > 0 ? .7 : 1) * (k.balik > 0 ? -1 : 1), minta = bl * maks * (m.miring ? 1 - halus(.5, 1, k.a * Math.sign(bl) / m.miring) : 1) + lengkung * maju * (kacau ? 1 : m.bantu ?? K.bantu) - k.a * (kacau ? 3 : m.lurus ?? .55) * (1 - Math.abs(bl)); k.w += (jepit(minta, -maks, maks) - k.w) * Math.min(1, dt * K.setir);
    k.a += (k.w - lengkung * maju) * dt; k.b += (k.a - k.b) * Math.min(1, dt * (K.geser + 3 * (1 - k.rem))) + 0; k.b -= 0; k.a = jepit(k.a, -.9, .9);
    const s0 = k.s, x0 = k.x; k.s = bungkus(k.s + maju * dt, R.L); k.x += (k.v * Math.sin(k.b) + k.pental) * dt; k.pental *= 1 - 2.4 * dt; k.jauh += maju * dt; k.v -= Math.abs(k.a - k.b) * k.v * .22 * dt;
    // tepi lintasan
    const tepi = batas(R, k.s), lewat = Math.abs(k.x) - tepi; if (lewat > 0) { const z = Math.sign(k.x), hantam = Math.max(0, k.v * Math.sin(k.b) * z); k.x = z * tepi; if (hantam > 16 && k.gesek < .35) { const kuat = jepit(hantam / 85, .12, 1); k.sebab = 'dinding'; k.kombo = 0; luka(k, kuat * .3, J); k.v *= 1 - kuat * .38; k.guncang = Math.max(k.guncang, .35 + kuat); J.push({ t: 'tembok', kuat, sisi: z }); } k.gesek = 1; k.v -= k.v * .34 * dt; k.b = -z * Math.min(.1, hantam / k.v * .4 || 0); k.a = z * Math.min(z * k.a, 0) - z * .02; k.w *= .8; if (Math.random() < .1) J.push({ t: 'percik', sisi: z }); }
    // rintangan
    const p = Math.floor(k.s / L.PETAK) % R.tema.petak; if (k.kebal <= 0 && !kacau && k.terbang <= 0) { for (const r of R.petakR[p]) sentuh(k, r, R, J, s0); if (rintangTambahan) for (const r of rintangTambahan) sentuh(k, r, R, J, s0); }
    // tinggi: pegas di dekat tanah, jatuh bebas kalau terlempar dari puncak tanjakan
    const g = L.tanah(R, k.s, k.x), vg = (g - k.dasar) / dt, t = k.y - g; k.dasar = g; k.udara = t > K.melayang + 2.2; if (k.terbang > .35) k.vy += ((15 - t) * 14 - k.vy * 5.5) * dt; else if (t < K.melayang + 2.2) { k.vy += ((K.melayang - t) * 95 + (vg - k.vy) * 13) * dt; if (t < .7) { k.y = g + .7; if (k.vy < vg - 14) { k.guncang = Math.max(k.guncang, .5); J.push({ t: 'mendarat' }); } k.vy = Math.max(k.vy, vg); } } else k.vy -= K.gravitasi * dt; k.y += k.vy * dt;
    // putaran
    if (k.s < s0 - R.L / 2 && k.jauh > 0) { const n = Math.floor((k.jauh + 60) / R.L); if (n > k.putaran) { k.putaran = n; k.lewat.clear(); J.push({ t: n >= (m.total || K.putaran) ? 'finis' : 'putaran', n }); } }
  }
  const selisih = (a, b, l) => { let d = a - b; if (d > l / 2) d -= l; if (d < -l / 2) d += l; return d; };
  function luka(k, n, J) { if (k.usai) return; if (k.helm > 0 && n > .08) { k.helm = 0; k.kebal = Math.max(k.kebal, .5); J.push({ t: 'helm' }); return; } k.lambung -= n; if (k.lambung <= .001) { k.lambung = 0; k.mati = K.ambilAlih; k.boost = false; k.benjol++; bersih(k); J.push({ t: 'hancur' }); } }
  // ---------- akibat skill lawan ----------
  // Yang memutuskan kena atau tidak selalu perangkat korbannya. 0 = lolos, 1 = ditahan helm, 2 = kena
  const LAMA = { rudal: 1.15, tinju: 1.25, balon: 2.5, sandal: 2.1, jelantah: .95, asap: 3.4, jamu: 3.6 };
  function tangkis(k) { if (k.mati > 0 || k.usai || k.kebal > 0 || k.ampun > 0) return 0; if (k.helm > 0) { k.helm = 0; k.ampun = .8; return 1; } return 2; }
  function kena(k, jenis, z = 1) {
    const l = LAMA[jenis]; k.ampun = l + (jenis === 'asap' || jenis === 'jamu' ? .4 : 1.7); if (jenis === 'asap') { k.asap = l; return; } if (jenis === 'jamu') { k.balik = l; return; }
    k.boost = false; k.turbo = 0; k.kombo = 0; k.guncang = 1.25; if (jenis === 'balon') { k.terbang = l; k.vy = Math.max(k.vy, 9); return; } if (jenis === 'sandal') { k.gepeng = l; k.v *= .4; return; }
    k.pusing = k.pusingT = l; k.putar = jenis === 'rudal' ? 0 : jenis === 'tinju' ? 1 : 2; k.sisi = z; if (jenis === 'rudal') { k.v *= .45; k.vy = 25; k.energi = Math.max(0, k.energi - .1); } else if (jenis === 'tinju') { k.v *= .55; k.vy = 21; k.pental = z * 62; } else { k.v *= .68; k.pental = z * 16; }
  }
  // Tabrakan dengan satu rintangan, dan hadiah kalau lewatnya nyerempet
  function sentuh(k, r, R, J, s0) {
    if (r.tinggi0 !== undefined && (k.y - k.dasar < r.tinggi0 - 2 || k.y - k.dasar > r.tinggi0 + r.h)) return; if (k.y - k.dasar > r.h + 2) return;
    const ds = selisih(k.s, r.s, R.L), dx = k.x - r.x, tl = r.rs + K.panjang * .6, tx = r.rx + K.lebar * .72, ad = Math.abs(dx);
    if (Math.abs(ds) < tl && ad < tx) {
      if (r.lembut) { if (!k.lewat.has(r)) { k.lewat.set(r, 1); J.push({ t: 'lembut', r }); k.v *= r.lembut; } return; }
      const dalam = tx - ad, z = dx >= 0 ? 1 : -1; if (k.lewat.get(r) === 2) { k.x += z * Math.min(dalam, .6); return; }
      const muka = jepit(dalam / Math.min(tx, 4.2), .12, 1), kuat = muka * jepit(k.v / 220, .3, 1.2); k.lewat.set(r, 2); k.x += z * Math.min(dalam, 3); k.b = z * (.06 + .1 * muka); k.a = k.b * .7; k.v *= 1 - .52 * muka; k.guncang = 1.2; k.energi = Math.max(0, k.energi - .06 * muka); k.sebab = r.j; k.kombo = 0; luka(k, .1 + .42 * kuat, J); J.push({ t: 'tabrak', kuat, sisi: -z, r });
    } else if (ds > tl && ds < tl + 14 && !k.lewat.has(r)) { const sela = ad - tx; if (sela < K.jarakSerempet && k.v > 140) { k.lewat.set(r, 1); k.kombo = k.komboT > 0 ? k.kombo + 1 : 1; k.komboT = K.komboLama; const tipis = 1 - jepit(sela / K.jarakSerempet, 0, 1), isi = K.nyerempet + K.nyerempetTipis * tipis + K.nyerempetKombo * Math.min(5, k.kombo - 1); k.energi = Math.min(1, k.energi + isi); J.push({ t: 'serempet', sela, tipis, isi, kombo: k.kombo, r, sisi: -Math.sign(dx) }); } }
  }
  // Senggolan dua pesawat. Tiap pemain hanya menggeser pesawatnya sendiri, separuh dari tumpang tindihnya
  function senggol(k, o, R, J) { if (k.mati > 0 || o.mati > 0 || k.kebal > 0 || o.kebal > 0) return; const ds = selisih(k.s, o.s, R.L), dx = k.x - o.x; if (Math.abs(ds) > K.panjang * 1.6 || Math.abs(dx) > K.lebar * 1.75 || Math.abs(k.y - o.y) > 5) return; const z = dx === 0 ? (k.slot < o.slot ? -1 : 1) : Math.sign(dx), dalam = K.lebar * 1.75 - Math.abs(dx); k.x += z * dalam * .3; k.b += z * Math.min(.05, dalam * .012); if (!k.arus) { k.guncang = Math.max(k.guncang, .5); k.v += ds > 0 ? 5 : -7; J.push({ t: 'senggol', o, sisi: -z }); } k.arus = .5; }

  // ---------- urutan balapan ----------
  const jarak = k => k.usai ? 1e9 - k.usai : k.jauh, urut = H => H.map((_, i) => i).sort((a, b) => jarak(H[b]) - jarak(H[a]) || a - b);
  const kmj = v => Math.round(v * 3.6), jam = t => { t = Math.max(0, t); const m = Math.floor(t / 60), d = t - m * 60; return `${String(m).padStart(2, '0')}:${d.toFixed(2).padStart(5, '0')}`; };
  return { K, baru, taruh, langkah, senggol, selisih, batas, urut, jarak, kmj, jam, luka, susut, bersih, tangkis, kena, LAMA };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
