// Adidaya: putaran permainan. Gerak di aturan.js, jurus dan luka di laga.js, gambar di panggung.js, layar permainan di hud.js, menu dan room di menu.js.
// Online: yang menyerang menentukan kena, yang kena menentukan darah dan tumbangnya, tuan room menjalankan bot dan menentukan selesainya. Skor dihitung sama di semua perangkat dari kejadian 'mati'.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], teks = (s, v) => { const e = typeof s === 'string' ? $(s) : s; if (e && e._t !== v) { e._t = v; e.textContent = v; } };
const { K, jepit, ada } = Aturan, KUNCI = 'adidaya';
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), hero: 'jala', mute: false, mus: .4, sfx: .9, peta: -1, lv: 'santai', isi: 4, jenis: 'ffa', tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, kill: 0, mati: 0, ulti: 0, runtun: 0, teman: 0, paket: 0 }, rec: {} };
try {
  const baca = k => JSON.parse(localStorage.getItem(k) || '{}'), d = baca(KUNCI), lain = ['sergap', 'balap-nyolot', 'kabel-nyolot', 'stickman-nyolot', 'catur-nyolot'].map(baca).find(v => typeof v.name === 'string' && v.name.trim()), n = typeof d.name === 'string' && d.name.trim() ? d.name : lain && lain.name; if (n) save.name = n.slice(0, 14);
  if (Hero.D[d.hero]) save.hero = d.hero; save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (d.peta === -1 || Peta.TEMA[d.peta]) save.peta = d.peta; if (Bot.LV[d.lv]) save.lv = d.lv; if ([2, 3, 4].includes(d.isi)) save.isi = d.isi; if (Aturan.MODE[d.jenis]) save.jenis = d.jenis; save.tutor = d.tutor | 0;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in d.stat) if (/^\w{1,20}$/.test(k)) save.stat[k] = Math.max(0, d.stat[k] | 0); if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }
let toastT = 0; function toast(t) { teks('#toast', t); $('#toast').classList.add('ada'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('ada'), 2600); }

// orang = siapa { name, hero, id, uid, bot, tim }, H = badannya, L = mesin tarung, J = antrean paket pemain jauh, bot = pikirannya
const M = { on: false, siap: false, jalan: false, jeda: false, mode: '', host: false, jenis: 'ffa', seed: 0, peta: 0, t: -9, mulaiDi: 0, orang: [], H: [], L: null, J: [], bot: [], aku: 0, target: 10, akhir: null, catat: null, paket: [], heroBaru: '', sakti: {} };
const jam = new Set(), nanti = (ms, f) => { const id = setTimeout(() => { jam.delete(id); f(); }, ms); jam.add(id); }, nama = i => M.orang[i] ? M.orang[i].name : '?', DIAM = () => ({ mx: 0, mz: 0, s: [0, 0, 0, 0, 0], h: [0, 0, 0, 0, 0] });
const dihitung = i => i === M.aku || !!(M.host && M.bot[i]), warnaHero = h => `rgb(${Hero.D[h].warna.map(v => Math.round(v * 255))})`;

// ---------- mulai dan berhenti ----------
async function siapkan(st, O, aku) {
  for (const id of jam) clearTimeout(id); jam.clear(); Object.assign(M, { on: true, siap: false, jalan: false, jeda: false, seed: st.seed, peta: st.peta, jenis: st.jenis, orang: O, aku, t: -9, mulaiDi: 0, akhir: null, target: Aturan.SASARAN(st.jenis, O.length), pembunuh: -1, pertama: false, hitung: 9, antre: [], heroBaru: '', tentu: false, mauUsai: false });
  M.catat = { kill: 0, mati: 0, ulti: 0, paket: 0, luka: 0, runtun: 0, runtunKini: 0, multi: 0, multiT: -9, korban: {}, oleh: {} }; $('#muat').hidden = false; $('#hud').hidden = true; teks('#muat b', Peta.TEMA[st.peta].nama); teks('#muat small', Kata.acak(Kata.SARAN)); $('#muat i').style.transform = 'scaleX(.15)'; await new Promise(r => setTimeout(r, 30));
  Panggung.mutu(); await Panggung.peta(st.peta); if (M.seed !== st.seed || !M.on) return; const W = Panggung.W, r = Aturan.acakan(st.seed); W.D = []; M.H = O.map(o => Aturan.orang(Hero.sah(o.hero), { tim: st.jenis === 'tim' ? o.tim || 1 : 0 })); const L = M.L = Laga.buat(W, M.H, { mode: st.jenis, acak: r, lokal: dihitung, kaliLuka: i => (M.bot[i] && !M.J[i] ? Bot.LV[M.bot[i].lv].luka : 1) * (i === aku && M.sakti.luka || 1), skor });
  M.H.forEach((p, i) => { L.bangun(i); p.st.kebal = 0; }); L.acak = Math.random; L.rupa = rupa; L.padam = (b, sj) => { if (b.j === 'p') { Kilau.padam(b, b.x, b.y, b.z); void sj; } }; L.kirim = e => { if (M.mode === 'net' && !(e.t === 'fx' && e.n === 'gagal')) M.antre.push(e); };
  M.bot = O.map(o => o.bot ? Bot.buat(o.bot) : null); M.J = O.map(() => null); M.paket = Paket.buat(W, st.seed); M.hujan = Paket.hujan(W, st.seed); $('#muat i').style.transform = 'scaleX(.7)'; await new Promise(q => setTimeout(q, 20)); if (M.host && M.bot.some(Boolean)) Bot.jalur(W); Panggung.mulai(L, aku); Panggung.M.hias = hias; Hud.susun(); Panggung.kamera(M.H[aku], .1); Panggung.gambar(.016); $('#muat i').style.transform = 'scaleX(1)'; Sfx.siapHero(M.H.map(p => p.h)); M.siap = true;
}
function berangkat(mulai) { if (!M.on || !M.siap) return; M.mulaiDi = mulai || 1; M.t = M.mode === 'net' ? (Net.jamTuan() - mulai) / 1000 : -3.2; M.jalan = true; M.hitung = 9; $('#muat').hidden = true; $('#hud').hidden = false; $('#hud').classList.toggle('net', M.mode === 'net'); Kontrol.bersih(); Kontrol.rupa(); Kontrol.kunci(); Sfx.scene(.55); Sfx.music('mus_' + Peta.TEMA[M.peta].id); if (!save.tutor) nanti(3900, () => { if (M.on && !M.akhir) Hud.tutor(); }); }
function berhenti() { for (const id of jam) clearTimeout(id); jam.clear(); M.on = M.siap = M.jalan = false; M.akhir = null; Panggung.M.hias = null; Panggung.lepas(); $('#hud').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = $('#muat').hidden = true; Hud.tutup(); Kontrol.bersih(); Kontrol.lepasKunci(); Sfx.terus(0, 0); if (typeof Ejek !== 'undefined') Ejek.hide(); }

// ---------- putaran ----------
let lalu = 0; function bingkai(w) {
  requestAnimationFrame(bingkai); const b = Grafis.D.fps; if (b && w - lalu < 1000 / b - 2.5) return; const d = (w - lalu) / 1000, dt = Math.min(.05, Math.max(0, d)); lalu = w; if (Grafis.nilai(d)) Panggung.mutu();
  if (!M.on || !M.siap || !M.jalan) { if (!M.on) Menu.pajangan(dt); return; } if (M.akhir && M.akhir.podium) { Menu.podium(dt); return; } maju(dt); kameraKu(dt); Panggung.gambar(dt); Hud.gambar(dt);
}
const perluKlik = () => Kontrol.laptop && !Kontrol.terkunci() && !Kontrol.uji.bebas && !M.akhir;
function maju(dt) {
  const beku = M.mode !== 'net' && (M.jeda || !$('#chat').hidden || document.documentElement.classList.contains('tegak') || perluKlik()), L = M.L; $('#klik').hidden = !(perluKlik() && !M.jeda && $('#chat').hidden); if (M.mode === 'net') M.t = (Net.jamTuan() - M.mulaiDi) / 1000; else if (!beku) M.t += dt; if (beku) return; const main = M.t >= 0 && !M.akhir;
  if (M.t < 0) { const n = Math.ceil(-M.t); if (n !== M.hitung && n <= 3) { M.hitung = n; Hud.hitung(n); Sfx.tick(n); } } else if (M.hitung > 0) { M.hitung = 0; Hud.hitung(0); Sfx.go(); Sfx.scene(.4); M.H.forEach((p, i) => { if (dihitung(i)) p.st.kebal = K.kebalBangun; }); }
  M.H.forEach((p, i) => { if (i === M.aku) return; if (M.J[i]) jauh(i, dt); else if (M.bot[i]) badan(i, main ? Bot.pikir(M.bot[i], i, L, dt) : DIAM(), dt, main); });
  const I = Kontrol.baca(L, M.aku, dt, main); if (M.sakti.ubah && main) M.sakti.ubah(I, dt); badan(M.aku, main ? I : { ...DIAM(), mx: 0 }, dt, main); L.majuBenda(dt); paketan(main); if (main && M.host) waktuHabis();
  const p = M.H[M.aku]; Sfx.terus(p.hidup ? Math.hypot(p.vx, p.vy, p.vz) : 0, p.terbang || p.tali ? 1 : 0); if (M.mode === 'net') kirimGerak(dt); if (M.mauUsai && !M.akhir) usaikan(); // sesudah kabar tumbangnya terkirim, supaya skornya tidak terhitung dua kali di perangkat lain
}
function badan(i, I, dt, main) {
  const p = M.H[i], L = M.L; if (!p.hidup) { p.matiT += dt; if (main && p.matiT > K.bangun + (i === M.aku ? 0 : .3)) bangun(i); return; } const x = p.x, z = p.z, J = L.langkah(i, I, dt); if (p.lompatTeleport) { p.lompatTeleport = 0; Panggung.teleport(i); }
  for (const j of J) bunyiGerak(i, j); if (p.darat && p.hidup) { p.jalanJ = (p.jalanJ || 0) + Math.hypot(p.x - x, p.z - z); if (p.jalanJ > 2.5 && !(p.luncur > 0)) { p.jalanJ = 0; Sfx.di('langkah' + (1 + Math.floor(Math.random() * 3)), p.x, p.y, p.z, { v: i === M.aku ? .32 : .55, jauh: 20 }); } }
}
function bunyiGerak(i, j) { const p = M.H[i], aku = i === M.aku, S = (n, v, r = 1) => Sfx.di(n, p.x, p.y + .5, p.z, { v: aku ? v : v * .9, jauh: 28, rate: r }); if (j.t === 'geser') { S('geser', .75); if (aku) Kontrol.getar(14); } else if (j.t === 'lompat') S('lompat', .5, j.dua ? 1.18 : 1); else if (j.t === 'darat' && j.v > 7) { S('darat', Math.min(.8, j.v / 18)); if (j.v > 12) Kilau.asap(p.x, p.y, p.z, [.6, .56, .5], 5, 1.1, { a: .3 }); } else if (j.t === 'pegas') S('pegas', .8); else if (j.t === 'tali') S('tali', .7); else if (j.t === 'talilepas') S('lepas', .5); else if (j.t === 'terbang') S('terbang', .7); else if (j.t === 'terbangHabis' && aku) { Hud.pojok('Tenaga terbang habis', 'kecil'); S('lepas', .5, .7); } else if (j.t === 'panjat') S('langkah2', .5); }
function bangun(i) { const p = M.H[i], h = i === M.aku ? M.heroBaru : ''; if (h && h !== p.h) gantiHero(i, h, true); M.L.bangun(i); Panggung.teleport(i); if (i === M.aku) { M.heroBaru = ''; if (typeof Ejek !== 'undefined') Ejek.hide(); Hud.bangun(); Panggung.kamera(p, .5); } }
// Hero boleh diganti di tengah pertandingan; berlaku waktu bangun lagi
function gantiHero(i, h, kirim) { if (!Hero.D[h] || !M.H[i]) return; M.H[i].h = M.orang[i].hero = h; M.H[i].ult = Math.min(30, M.H[i].ult); Panggung.rakitBadan(h); Sfx.siapHero([h]); if (i === M.aku) { save.hero = h; simpan(); Hud.susun(); } else Hud.papan(); if (kirim && M.mode === 'net') { const m = { t: 'hero', i, h }; Net.send(m); } }
function kameraKu(dt) {
  const p = M.H[M.aku]; if (p.hidup) { M.kamM = null; Panggung.kamera(p, dt); return; } const c = Panggung.cam; if (!M.kamM) M.kamM = { x: c.x, y: c.y, z: c.z, tx: p.x, ty: p.y + 1, tz: p.z }; const k = M.kamM, q = M.H[M.pembunuh], a = 1 - Math.exp(-dt * 3), T = q && q !== p && p.matiT > .7 && !(ada(q, 'hilang')) ? [q.x, q.y + 1.2, q.z] : [p.x, p.y + .8, p.z]; k.tx += (T[0] - k.tx) * a; k.ty += (T[1] - k.ty) * a; k.tz += (T[2] - k.tz) * a; const y = Math.min(p.y + 4.6, (M.L.W.sinar(k.x, p.y + 1.2, k.z, 0, 1, 0, 4, true) || { y: p.y + 6 }).y - .5); k.y += (y - k.y) * a * .6; Panggung.kamKe(k.x, k.y, k.z, k.tx, k.ty, k.tz, Grafis.D.fov);
}

// ---------- penanda bidikan jurus dan paket ----------
function hias() {
  const k = Kontrol.bidikan, p = M.H[M.aku]; if (k && p.hidup) { const S = Hero.D[p.h].S[k], t = M.L.tanahBidik(M.aku, S.jauh || 20), r = S.r || 3, c = Kontrol.batal ? [.6, .6, .6] : Kilau.W[p.h]; Kilau.bentuk('cakram', 0, t.x, t.y + .1, t.z, r, 1, r, 0, c, Kontrol.batal ? .4 : 1, [1, 1, 1], 1, r); Kilau.bentuk('cakram', 0, t.x, t.y + .12, t.z, .35, 1, .35, 0, [1, 1, 1], .9, [1, 1, 1], 1, 1); }
  Paket.gambar(Paket.kini(M.paket, M.t), M.t, Panggung.T); Paket.gambarHujan(M.L.bahaya || [], M.t, Panggung.T, BATU[Panggung.no] || BATU[0]);
}
const BATU = [[[.42, .38, .37], [1, .48, .14]], [[.40, .30, .24], [1, .40, .10]], [[.72, .90, 1], [.55, .85, 1]]];
// Hujan batu: tiap perangkat menghitung luka badan yang dipegangnya. Yang melempar lawan ke bawahnya dapat angkanya
function hujanan(main) {
  const h = Paket.hujanKini(M.hujan, M.t); if (!h || !main) { M.L.bahaya = null; return; } if (!h.kabar) { h.kabar = true; Hud.pojok(Kata.ambil('hujan'), 'awas'); Sfx.main('jatuh', { v: .7 }); } const A = M.L.bahaya = Paket.batuan(h, M.t), c = BATU[Panggung.no] || BATU[0];
  for (const b of A) { if (M.t < b.t) continue; b.sudah = 1; Kilau.ledakan(b.x, b.y, b.z, c[1], 4.6, { batu: c[0] }); Sfx.di('ledakB', b.x, b.y, b.z, { v: .8, jauh: 55, rate: .9 + Math.random() * .3 }); M.H.forEach((p, i) => { if (!p.hidup || !dihitung(i) || ada(p, 'kebal') || ada(p, 'lebur')) return; const x = p.x - b.x, z = p.z - b.z, d = Math.hypot(x, z) || 1; if (d > b.r + .4 || p.y < b.y - 1 || p.y > b.y + 3.5) return; const o = p.lukaT < 4 && M.H[p.u.oleh] ? p.u.oleh : i; M.L.siar({ t: 'luka', i: o, j: i, d: 48, e: { dorong: [x / d * 8, 9, z / d * 8] }, k: 9, f: 0, x: b.x, y: b.y, z: b.z }); M.L.terimaLuka(M.L.akhir); }); }
}
function paketan(main) { hujanan(main); const k = Paket.kini(M.paket, M.t); if (!k || !main) return; if (!k.kabar) { k.kabar = true; Hud.pojok(Kata.ambil('paket'), 'awas'); Sfx.main('paket', { v: .7 }); } M.H.forEach((p, i) => { if (!k.ambil && dihitung(i) && Paket.bisa(k, p, M.t)) M.L.siar({ t: 'fx', n: 'paket', i, no: k.no }); }); }
function paketDiambil(e) { const k = M.paket[e.no], p = M.H[e.i]; if (!k || !p) return; const dulu = k.ambil; k.ambil = true; Kilau.ledakan(k.x, k.y + .4, k.z, [1, .8, .3], 1.6, { tanah: 0, batu: [.72, .47, .26] }); if (dihitung(e.i)) { p.ult = 100; p.hp = Math.min(p.maks, p.hp + 60); } if (e.i === M.aku) { M.catat.paket++; Hud.pojok(Kata.ambil('paketku'), 'bagus'); Sfx.main('ultsiap', { v: .8 }); Kontrol.getar([20, 40, 40]); } else if (!dulu) { Hud.pojok(Kata.ambil('paketnya', { a: nama(e.i) }), 'kecil'); Sfx.di('ultsiap', k.x, k.y, k.z, { v: .7 }); } }

// ---------- kejadian: dipanggil untuk yang dihitung di sini maupun yang datang dari pemain lain ----------
function rupa(e) {
  const H = M.H, aku = M.aku; if (e.t === 'aksi') { const p = H[e.i]; if (!p) return; const S = Hero.waktu(p.h, e.k, e.n | 0); if (!dihitung(e.i)) { p.aksi = { k: e.k, t: 0, kena: S.kena || 0, lama: S.lama || .35, n: e.n | 0, kuat: e.w || 0 }; if (e.k === 4) p.ult = 0; } Sfx.jurus(p, e.k, e.n | 0, e.i === aku); if (e.k === 4) { Kilau.ulti(p); Hud.ulti(e.i); if (e.i === aku) { M.catat.ulti++; Kontrol.getar([30, 30, 60]); } } else if (e.k && e.i === aku) Kontrol.getar(16); return; }
  if (e.t === 'benda') { Sfx.benda(e.b, H[e.b.i]); return; }
  if (e.t === 'hapus') { const b = e.b || M.L.benda.find(q => q.id === e.id); if (b) { Kilau.padam(b, e.x, e.y, e.z); Sfx.padam(b, H[b.i], e); } return; }
  if (e.t === 'luka') { const q = H[e.j]; if (!q) return; Kilau.kena(e); Panggung.kena(e.j, e.f === 1 ? [1, .85, .5] : undefined, e); if (e.i === aku && e.j !== aku) { M.catat.luka += e.d; if (Grafis.D.angka && e.d >= 1) Kilau.angkaLuka(e.j, e.d, e.f === 1 ? 1 : e.f === 2 ? 2 : 0, q.x, q.y + 2.05, q.z); Hud.kena(e); Sfx.kena(q, e); } else if (e.j !== aku) Sfx.kenaDi(q, e); if (e.j === aku) { Hud.luka(e); Sfx.luka(e.d / 60); Kontrol.getar(Math.min(80, 14 + e.d)); Panggung.M.guncang(q.x, q.y, q.z, Math.min(.16, e.d / 420)); if (e.e && (e.e.pusing || e.e.beku || e.e.angkat || e.e.akar)) Hud.cc(e.e); } return; }
  if (e.t === 'obat') { const p = H[e.i]; if (!p) return; Kilau.angkaLuka(e.i, K.obat, 9, p.x, p.y + 2, p.z); Kilau.percik(p.x, p.y + 1, p.z, [.3, .95, .5], 14, 4, { naik: 1.6, g: 2 }); e.i === aku ? Sfx.main('obat', { v: .7 }) : Sfx.di('obat', p.x, p.y, p.z, { v: .7 }); return; }
  if (e.t === 'fx') { if (e.n === 'gagal') { if (e.i === aku) Hud.gagal(e.k); return; } if (e.n === 'paket') { paketDiambil(e); return; } if (e.n === 'bayang') { const b = M.L.benda.find(q => q.id === e.id); if (b) { b.x = e.x; b.y = e.y; b.z = e.z; b.pindah = 1; } return; } Kilau.fx(e); Sfx.fx(e, H, aku); if (['kelip', 'rewind', 'tukarB'].includes(e.n)) Panggung.teleport(e.i); if (e.n === 'bangun' && e.i === aku) Sfx.main('bangun', { v: .6 }); if (e.n === 'henti') Panggung.M.layar([.36, 1, .74], .35); }
}
// Dipanggil mesin tarung sesudah skornya dicatat, urutannya sama di semua perangkat
function skor(m) {
  const { H, aku, catat: C } = M, p = H[m.j], bunuh = m.i !== m.j && H[m.i]; Kilau.tumbang(m); Sfx.di('tumbang', p.x, p.y + 1, p.z, { v: 1, jauh: 60 }); const T = []; if (bunuh && m.i === aku) {
    C.kill++; C.runtunKini++; C.runtun = Math.max(C.runtun, C.runtunKini); C.multi = M.t - C.multiT < 5 ? C.multi + 1 : 1; C.multiT = M.t; C.korban[m.j] = (C.korban[m.j] | 0) + 1; const A = k => T.push(Kata.ambil('m_' + k)); if (!M.pertama) A('pertama'); if (C.multi > 1) A(Math.min(4, C.multi)); if (M.pembunuh === m.j) { A('dendam'); M.pembunuh = -1; } if (m.k === 4) A('ult'); if (!H[aku].darat && !(H[aku].lekat > 0)) A('udara'); if (H[aku].hidup && H[aku].hp < 40) A('tipis'); if (C.runtunKini > 2) T.push(`${C.runtunKini} ${Kata.ambil('m_runtun')}`);
    Hud.tumbangkan(m, T.slice(0, 2)); Sfx.kill(C.multi); Kontrol.getar([20, 30, 40]); if (C.multi === 3) Sfx.meme('airhorn', .5, .25); else if (C.runtunKini === 5) Sfx.meme('braam', .5, .2);
  }
  M.pertama = true; Hud.kabar(m); Hud.papan(); if (m.j === aku) { C.mati++; C.runtunKini = 0; if (bunuh) C.oleh[m.i] = (C.oleh[m.i] | 0) + 1; M.pembunuh = bunuh ? m.i : aku; akuTumbang(m); }
  if (M.host && !M.akhir) { const [s, seri] = puncak(); if (s >= M.target || M.tentu && !seri) M.mauUsai = true; }
}
function akuTumbang(m) { const i = m.i, h = M.H[i] && i !== M.aku ? M.H[i].h : 'tumbang', a = nama(i); Kontrol.bersih(); Kontrol.getar([90, 40, 140]); Hud.tumbang(m); nanti(320, () => { if (M.H[M.aku].hidup || M.akhir) return; if (typeof Ejek !== 'undefined') Ejek.show(Kata.ambil(Math.random() < .55 ? h : 'tumbang', { a, b: save.name }), { who: i === M.aku ? 'Ulah sendiri' : `${a} pakai ${Hero.D[M.H[i].h].nama}`, face: mukaHero(M.H[i].h), bad: true, at: 'atas', sec: 2 }); if (M.catat.mati % 2) Sfx.frog(.5); else Sfx.meme(Kata.gag('tumbang'), .6); }); }
const mukaHero = h => `<svg viewBox="0 0 48 48"><image href="gambar/h-${h}.webp?v=1" width="48" height="48" preserveAspectRatio="xMidYMin slice"/></svg>`;

// ---------- selesai ----------
const skorTim = t => M.H.reduce((s, p) => s + (p.tim === t ? p.skor : 0), 0);
function puncak() { const A = M.jenis === 'tim' ? [skorTim(1), skorTim(2)] : M.H.map(p => p.skor), s = Math.max(...A); return [s, A.filter(v => v === s).length > 1]; }
const urutan = () => M.H.map((p, i) => i).sort((a, b) => (M.jenis === 'tim' ? skorTim(M.H[b].tim) - skorTim(M.H[a].tim) || M.H[a].tim - M.H[b].tim : 0) || M.H[b].skor - M.H[a].skor || M.H[a].mati - M.H[b].mati || M.H[b].bantu - M.H[a].bantu || a - b);
// Waktu habis dan seri: tumbangan berikutnya yang menentukan, paling lama satu menit lagi
function waktuHabis() { if (M.t < K.waktu || M.akhir) return; const [, seri] = puncak(); if (!seri || M.t > K.waktu + 60) { usaikan(); return; } if (!M.tentu) { M.tentu = true; if (M.mode === 'net') Net.all({ t: 'tentu' }); penentuan(); } }
function penentuan() { M.tentu = true; Hud.pojok('SERI. TUMBANGAN BERIKUTNYA MENENTUKAN', 'awas'); Sfx.main('paket', { v: .8 }); }
function usaikan() { const u = { t: 'usai', S: M.H.map(p => p.skor), D: M.H.map(p => p.mati), B: M.H.map(p => p.bantu) }; if (M.mode === 'net') { lepasAntre(); Net.all(u); } tamat(u); }
const pasSkor = u => M.H.forEach((p, i) => { p.skor = u.S[i] | 0; p.mati = u.D[i] | 0; p.bantu = u.B[i] | 0; });
function tamat(u) {
  if (M.akhir || !M.L) return; pasSkor(u); const C = M.catat, s = save.stat, A = urutan(), n = A.indexOf(M.aku) + 1, saya = M.H[M.aku], juara = M.H[A[0]], menang = M.jenis === 'tim' ? saya.tim === juara.tim : n === 1, seri = M.jenis === 'tim' && skorTim(1) === skorTim(2); M.L.usai = true; M.akhir = { juara: A[0], n, menang, seri, podium: false, u }; if (typeof Ejek !== 'undefined') Ejek.hide(); Kontrol.bersih(); Hud.usai(seri ? 0 : menang ? 1 : -1); Sfx.scene(.25); Sfx.main(menang ? 'cheer' : 'lose', { v: .7 });
  s.main++; if (menang && !seri) { s.menang++; if (M.mode === 'net') s.teman++; } for (const k of ['kill', 'mati', 'ulti', 'paket']) s[k] = (s[k] | 0) + C[k]; s.runtun = Math.max(s.runtun | 0, C.runtun); s['h_' + saya.h] = (s['h_' + saya.h] | 0) + 1;
  const lawan = M.orang.filter((o, i) => i !== M.aku && !o.bot && !M.L.kawan(M.aku, i)); if (M.mode === 'net' && !seri) for (const o of lawan) if (o.id) { const r = save.rec[o.id] = save.rec[o.id] || { name: o.name, w: 0, l: 0, at: 0 }; r.name = o.name; menang ? r.w++ : r.l++; r.at = Date.now(); } simpan();
  if (typeof Sosial !== 'undefined') { const net = M.mode === 'net' && M.orang.some((o, i) => i !== M.aku && !o.bot); nanti(1600, () => Sosial.hasil({ menang: seri ? -1 : menang ? 1 : 0, lawan: net ? 'net' : 'bot', dari: Bot.LV, level: save.lv, uid: menang ? (lawan.find(o => o.uid) || {}).uid || '' : M.orang[A[0]].uid || '' })); }
  nanti(2100, () => { if (!M.akhir) return; M.akhir.podium = true; Kontrol.lepasKunci(); Menu.hasil(); });
}

// ---------- jaringan: gerak 40 kali per detik, kejadian dikirim sekaligus di akhir tiap bingkai ----------
let paketT = 0; const bulat = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(bulat) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'sudah' && k !== 'v').map(([k, q]) => [k, bulat(q)])) : v;
function lepasAntre() { if (!M.antre.length) return; const e = bulat(M.antre); M.antre = []; const m = { t: 'e', n: M.seed, e }; M.host ? Net.all(m) : Net.send(m); }
function kirimGerak(dt) { lepasAntre(); paketT += dt; if (paketT < .0245) return; paketT = Math.min(paketT - .025, .02); M.H.forEach((p, i) => { if (dihitung(i) && !M.J[i]) Net.gerak(Net.bungkus(i, p, M.t)); }); }
function terimaGerak(s) { if (!M.on || !M.siap || !M.jalan || s.i === M.aku || !M.H[s.i] || M.host && M.bot[s.i]) return; let b = M.J[s.i]; if (!b) b = M.J[s.i] = { S: [], lag: .05, tunda: .09, urut: -1 }; if (b.urut >= 0) { const d = s.urut - b.urut & 65535; if (!d || d > 32768) return; } b.urut = s.urut; const l = (Net.jamTuan() - M.mulaiDi) / 1000 - s.t; b.lag += (l - b.lag) * (l > b.lag ? .35 : .025); b.S.push(s); if (b.S.length > 40) b.S.shift(); b.t = performance.now(); }
// Digambar sedikit di masa lalu (sebesar jeda paket) supaya selalu ada dua paket untuk dihubungkan: gerakannya mulus walau jaringannya tidak rata
function jauh(i, dt) {
  const b = M.J[i], p = M.H[i], Q = b.S; if (p.aksi && (p.aksi.t += dt) >= p.aksi.lama) p.aksi = null; if (!p.hidup) p.matiT += dt; if (!Q.length) return; const mau = jepit(b.lag + .032, .04, .32); b.tunda += (mau - b.tunda) * (1 - Math.exp(-dt * (mau > b.tunda ? 9 : 1.1))); const t = M.t - b.tunda; while (Q.length > 1 && Q[1].t <= t) Q.shift(); const a = Q[0], c = Q[1], dT = c ? c.t - a.t : 0; let u = 0, e = 0; const nyambung = c && c.nyawa === a.nyawa && Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) < Math.max(3, dT * 45 + 1); if (nyambung) u = jepit((t - a.t) / (dT || 1), 0, 1); else if (!c) e = jepit(t - a.t, 0, .13);
  const f = (x, y) => x + (y - x) * u; p.x = nyambung ? f(a.x, c.x) : a.x + a.vx * e; p.y = nyambung ? f(a.y, c.y) : a.y + (a.darat ? 0 : a.vy * e); p.z = nyambung ? f(a.z, c.z) : a.z + a.vz * e; p.vx = nyambung ? f(a.vx, c.vx) : a.vx; p.vy = nyambung ? f(a.vy, c.vy) : a.vy; p.vz = nyambung ? f(a.vz, c.vz) : a.vz; p.yaw = nyambung ? a.yaw + Aturan.beda(c.yaw, a.yaw) * u : a.yaw; p.pitch = nyambung ? f(a.pitch, c.pitch) : a.pitch;
  p.darat = a.darat; p.lekat = 0; p.undak = 0; p.terbang = a.terbang; p.tali = a.tali; p.luncur = a.luncur ? .2 : 0; p.geser = a.geser ? .1 : 0; p.paksa = a.paksa ? {} : null; p.u.jaga = a.jaga; p.tahan[2] = a.isi ? .5 : 0; Net.KEADAAN.forEach((n, q) => { p.st[n] = a.f >>> 9 + q & 1 ? .2 : 0; }); p.hp = a.hp; p.maks = Hero.D[p.h].hp; p.ult = a.ult; p.perisai = a.perisai; p.u.tameng = a.tameng; p.u.dingin = a.dingin; p.sasaran = a.sasaran; p.u.panas = a.panas;
  if (a.nyawa !== p.nyawa) { p.nyawa = a.nyawa; p.aksi = null; Panggung.teleport(i); } const hidup = a.hidup && a.nyawa !== p.matiNo ? 1 : 0; if (hidup && !p.hidup) p.matiT = 0; p.hidup = hidup; if (!a.hidup) p.aksi = null;
}
// Pesan tanding dari pemain lain (menu.js meneruskannya ke sini). slot = pengirimnya, hanya diketahui tuan room
function pesanTanding(m, slot) {
  if (!M.on || !M.siap || !M.jalan) return; const ok = i => Number.isInteger(i) && M.H[i];
  if (m.t === 'e' && m.n === M.seed && Array.isArray(m.e)) { for (const e of m.e.slice(0, 60)) { if (!e || typeof e.t !== 'string') continue; const siapa = e.t === 'benda' ? e.b && e.b.i : e.t === 'hapus' ? M.aku + 1 : e.t === 'mati' ? e.j : e.i === undefined ? e.j === undefined || e.j < 0 ? 0 : e.j : e.i; if (e.t !== 'hapus' && !ok(siapa) || e.t === 'luka' && (!ok(e.j) || !Number.isFinite(e.d) || e.d > 500) || e.t === 'mati' && !ok(e.i)) continue; try { M.L.terima(e); } catch (x) { console.warn(x); } } if (M.akhir) pasSkor(M.akhir.u); }
  else if (m.t === 'hero' && ok(m.i) && Hero.D[m.h]) gantiHero(m.i, m.h); else if (m.t === 'tentu') penentuan(); else if (m.t === 'usai' && Array.isArray(m.S)) tamat(m); void slot;
}
// Pemain yang pergi diteruskan bot, dihitung di perangkat tuan room
function jadiBot(i) { if (!M.H[i]) return; M.orang[i].bot = 'biasa'; M.J[i] = null; M.bot[i] = Bot.buat('biasa'); const p = M.H[i]; p.paksa = null; p.tali = null; p.aksi = null; p.st = {}; p.cd.fill(0); p.isi = Hero.D[p.h].S.map(s => s.n || 1); if (M.host) Bot.jalur(M.L.W); if (p.hidup && !Aturan.muat(M.L.W, p.x, p.y, p.z)) { const t = Aturan.tempatMuat(M.L.W, p.x, p.y, p.z); if (t) [p.x, p.y, p.z] = t; } Hud.papan(); }

document.addEventListener('visibilitychange', () => { if (document.hidden && M.on && M.jalan && M.mode !== 'net' && !M.akhir) Hud.jeda(true); });
Kontrol.pasang({ hidup: () => M.on && M.jalan && !M.akhir && !M.jeda && $('#chat').hidden, jeda() { if (M.on && M.jalan && !M.akhir && $('#chat').hidden) Hud.jeda(true); }, papan: v => Hud.tabel(v), obrol: () => Menu.chat(true), aku: () => M.H[M.aku], siap: k => M.L && M.L.siap(M.aku, k), belum: k => Hud.belum(k) });
