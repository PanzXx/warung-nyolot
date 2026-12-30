// Jalannya pertandingan: simpanan, putaran waktu, serangan, kematian, HUD, dan menyamakan gerak lawan online. Menu dan room ada di menu.js.
// Pemain sendiri selalu bergerak saat itu juga di HP-nya. Lawan online dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { jepit, K } = Aturan;
const KUNCI = 'kabel-nyolot', ikon = n => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`, teks = (q, t) => { const e = typeof q === 'string' ? $(q) : q; if (e.textContent !== String(t)) e.textContent = t; };
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), tokoh: 'kawat', mute: false, mus: .45, sfx: .9, gfx: 'auto', peta: -1, isi: 2, bot: 1, gaya: { ...Gaya.POLOS }, tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, tebas: 0, gesek: 0, lurus: 0, kombo: 0 }, rec: {} };
try {
  const baca = k => JSON.parse(localStorage.getItem(k) || '{}'), d = baca(KUNCI), lain = ['ular-nyolot', 'layangan-nyolot', 'penalti-nyolot', 'catur-nyolot', 'tembus-tembok'].map(baca).find(v => typeof v.name === 'string' && v.name.trim()), n = typeof d.name === 'string' && d.name.trim() ? d.name : lain && lain.name; if (n) save.name = n.slice(0, 14);
  if (Tokoh.DAFTAR.some(a => a.id === d.tokoh)) save.tokoh = d.tokoh; save.gaya = Gaya.sah(d.gaya); save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (['auto', 'hd', 'hemat', 'ringan'].includes(d.gfx)) save.gfx = d.gfx; save.tutor = d.tutor | 0; if (Aturan.PETA[d.peta]) save.peta = d.peta; if (d.isi === 3) save.isi = 3; if (d.bot === 2) save.bot = 2;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in save.stat) save.stat[k] = Math.max(0, d.stat[k] | 0); if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }

// ---------- keadaan ----------
// Yang main dua atau tiga orang, nomornya 0, 1, 2; kursi[i] = kursinya di Net. semua = semua nomor, musuh[i] = lawan-lawan si i.
// H = keadaan sebenarnya, V = yang digambar (lawan online dihaluskan), R = rupa. mati[i] = berapa kali pemain i tumbang, sekaligus nomor nyawanya
// oleh[i][j] = berapa kali i ditumbangkan j (skor j = jumlahnya), pukul[i] = yang terakhir melukai i, L[i] = catatan jaringan tiap lawan, wasit = yang menentukan pemenang
const M = { on: false, mode: '', host: true, wasit: 0, jamku: false, aku: 0, t: 0, seed: 0, mulaiDi: 0, semua: [0, 1], musuh: [[1], [0]], kursi: [0, 1], H: [], V: [], R: [], L: [], orang: [], mati: [0, 0], oleh: [[0, 0], [0, 0]], pukul: [-1, -1], lahir: [0, 0], teh: [0, 0], akhir: null, bots: [], incar: [], tutor: -1, antre: [], kombo: 0, komboT: 0, komboD: 0, angK: -1, gelap: 0, lambat: 0, hitung: 9, kirim: 0, catat: null, ang: null };
const catatanL = (tunggu = 2500) => ({ urut: -1, dengar: performance.now() + tunggu, geser: { x: 0, y: 0 }, g: { x: 0, y: 0 }, kabel: new Map(), tunda: [], hit: 0, ack: 0, pergi: false });
let tunggu = []; const nanti = (ms, f) => { const id = setTimeout(() => { tunggu = tunggu.filter(x => x !== id); f(); }, ms); tunggu.push(id); return id; }, batalkan = () => { tunggu.forEach(clearTimeout); tunggu = []; };
const jauhV = (i, j) => Aturan.jarak(M.V[i], M.V[j]), pilihDekat = (i, J) => J.reduce((b, j) => b === undefined || jauhV(i, j) < jauhV(i, b) ? j : b, undefined);
// Lawan terdekat; yang tumbang atau sudah pergi dipilih belakangan
const dekat = i => { const J = M.musuh[i]; return J.length < 2 ? J[0] : pilihDekat(i, J.filter(j => !M.H[j].mati)) ?? pilihDekat(i, J.filter(j => !M.L[j].pergi)) ?? J[0]; }, lawanku = () => dekat(M.aku);
const bertiga = () => M.semua.length > 2, setempat = i => M.mode !== 'net' || i === M.aku, warnaku = i => i < 0 ? [1, .8, .4] : Tokoh.warna(M.R[i].d.pedang), skor = i => M.oleh.reduce((n, o) => n + o[i], 0), diam = () => M.mode !== 'net' && (document.documentElement.classList.contains('tegak') || !$('#jeda').hidden || document.hidden || !!document.querySelector('dialog[open]')), jalan = () => M.on && !M.akhir && M.t >= 0 && !diam(), keras = i => i === M.aku ? 1 : jepit(1.1 - jauhV(M.aku, i) / 1500, .15, .9);
const putus = j => M.mode === 'net' && performance.now() - M.L[j].dengar > 1500, bisa = i => M.musuh[i].filter(j => !M.L[j].pergi && !putus(j)), sasaran = i => pilihDekat(i, bisa(i).filter(j => Aturan.bisaKena(M.V[j]))), masih = () => M.musuh[M.aku].filter(j => !M.L[j].pergi), siar = m => { for (const j of masih()) Net.send(m, M.kursi[j]); };
// Yang skornya paling tinggi; seri = yang nomornya lebih kecil, jadi semua HP memilih orang yang sama
const pemimpin = J => [...J].sort((a, b) => skor(b) - skor(a) || a - b)[0];

// st = { seed, mulai: jam pembuat room saat hitungan 0 }. orang[i] = { name, tokoh, gaya, id, uid }
const wajah = (i, raut, benjol) => Tokoh.potret(Tokoh.dandan(M.orang[i].tokoh, M.orang[i].gaya), raut, benjol);
function mulai(st, orang, aku) {
  Panggung.peta(st.peta | 0); batalkan(); Ejek.hide(); const lv = M.mode === 'bot' ? M.level : '', N = orang.length, semua = orang.map((_, i) => i); Object.assign(M, { on: true, semua, musuh: semua.map(i => semua.filter(j => j !== i)), kursi: st.kursi || semua, wasit: 0, jamku: false, seed: st.seed, mulaiDi: st.mulai, orang, aku, t: -3.2, mati: st.mati ? [...st.mati] : semua.map(() => 0), oleh: st.oleh ? st.oleh.map(o => [...o]) : semua.map(() => semua.map(() => 0)), pukul: semua.map(() => -1), lahir: semua.map(() => 0), L: semua.map(() => catatanL()), teh: [0, 0], akhir: null, bots: semua.map(i => lv && i ? Bot.baru(lv) : null), incar: [], tutor: M.mode === 'latih' ? 0 : -1, antre: [], kombo: 0, komboT: 0, angK: -1, gelap: 0, lambat: 0, hitung: 9, kirim: 0, catat: { gesek: 0, luka: 0, lurus: 0, kombo: 0, jalan: 0 } });
  { const P = Aturan.tempat(st.seed, N); M.H = semua.map(i => Aturan.baru(i, P[i])); } Tokoh.kursi(N); M.R = orang.map(o => Tokoh.baruRupa(Tokoh.dandan(o.tokoh, o.gaya))); M.V = M.mode === 'net' ? M.H.map((h, i) => i === aku ? h : { ...h }) : M.H; orang.forEach((o, i) => Tokoh.susun(i, M.R[i].d, Math.min(3, M.mati[i]))); if (M.mode === 'latih') { M.t = -.6; { const [x, y] = Aturan.PETA[Aturan.peta].latih || [900, 540]; Object.assign(M.H[1], { x, y, kebal: 0 }); } Aturan.tabrak(M.H[1], null); M.H[1].hadap = Math.PI; }
  for (const i of st.pergi || []) { M.L[i].pergi = true; M.H[i].mati = M.V[i].mati = 1; M.lahir[i] = Infinity; } Panggung.bersih(); Panggung.lompat(M.H[aku].x, M.H[aku].y); Kontrol.bersih(); $('#menu').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = $('#sinyal').hidden = true; $('#hud').hidden = false; $('#hud').classList.toggle('latih', M.mode === 'latih'); $('#hud').classList.toggle('tiga', N > 2); $$('.pihak')[2].hidden = $$('#mini i')[2].hidden = N < 3; const luas = !!Aturan.PETA[Aturan.peta].mini; $('#mini').hidden = !luas; $('#hud').classList.toggle('luas', luas); if (luas) { if (!miniJadi) { miniJadi = true; Alas.mini($('#mini canvas')); } } balonTutup(); teks('#kombo', ''); wajahHud(); hud(true); tutor(); Sfx.scene(1); Sfx.music('mus_malam');
}

// Yang menggerakkan pemain sendiri selain jari. null = jarinya saja
const Kait = { gerak: null };

// ---------- jurus pemain ----------
const aksi = {
  amati: () => jalan(), hidup: () => jalan() && !M.H[M.aku].mati, tempat: () => M.V[M.aku] || { x: 0, y: 0, hadap: 0 },
  // Kabel yang ditekan selama ulti tidak dibuang: keluar begitu ultinya selesai
  kabel(a, i = M.aku) { if (!jalan()) return; const h = M.H[i]; if (h.ulti && i === M.aku) { M.antre.push(a); return; } const k = Aturan.tembak(h, a, M.t, M.ang); if (k) Sfx.kabel(keras(i), k.b === null); },
  putar(i = M.aku) { if (!jalan() || !Aturan.putaran(M.H[i])) return; efekPutar(i); if (M.mode === 'net') siar({ t: 'aksi', j: 'putar' }); for (const j of bisa(i)) { const d = Aturan.kenaPutar(M.H[i], M.V[j]); if (d) serang(i, j, d, 'putar', Aturan.terbang(M.H[i])); } },
  tebas(i = M.aku) { if (!jalan()) return; const j = sasaran(i), d = Aturan.tebasan(M.H[i], j === undefined ? null : M.V[j]); if (d < 0) return; Sfx.tebas(keras(i)); Panggung.jurus(M.V[i], M.R[i].d, 170, M.H[i].hadap - .6, 7, .17); if (M.mode === 'net') siar({ t: 'aksi', j: 'tebas', a: +M.H[i].hadap.toFixed(2) }); if (d) serang(i, j, d, 'tebas'); },
  ulti(i = M.aku) { if (!jalan()) return; const h = M.H[i], j = sasaran(i); if (j !== undefined && Aturan.ultimate(h, M.V[j])) { efekUlti(i); if (M.mode === 'net') siar({ t: 'aksi', j: 'ulti', u: [h.ulti.x, h.ulti.y, h.ulti.tx, h.ulti.ty].map(Math.round) }); } else if (i === M.aku && !h.cdUlti && !h.ulti) { toast('Terlalu jauh buat ulti'); Sfx.tick(); } }
};
Kontrol.pasang(aksi);
function efekPutar(i) { const h = M.V[i], w = warnaku(i); Sfx.putar(keras(i)); for (let k = 0; k < 2; k++) Panggung.jurus(h, M.R[i].d, 300, k * Math.PI, 17, .36); Panggung.cincin(h.x, h.y, 20, 130, w, .3, .6); }
function efekUlti(i) { const h = M.V[i]; Sfx.ulti(keras(i)); Panggung.kilat(h.x, h.y, 40, 200, warnaku(i)); Panggung.goyang(.3); }

// ---------- kena ----------
// dari menyerang ke. tanda = menempelkan silang merah (hanya kalau sedang terbang)
function serang(dari, ke, d, jenis, tanda = false) {
  if (M.akhir) return; if (dari === M.aku) { M.catat.luka += d; if (jenis === 'gesek') { M.catat.gesek++; M.kombo = M.komboT > 0 ? M.kombo + 1 : 1; M.komboD = M.kombo > 1 ? M.komboD + d : d; M.komboT = 1.6; M.catat.kombo = Math.max(M.catat.kombo, M.kombo); teksKombo(); tutorSelesai(4); } if (jenis === 'ulti') tutorSelesai(5); }
  if (jenis === 'gesek') efekHisap(dari, Aturan.hisapan(M.H[dari], d)); // darah penyerang milik penyerang sendiri, lawan tahu dari paket geraknya
  if (setempat(ke)) { kena(ke, d, jenis, tanda, dari); return; } const l = M.L[ke]; l.hit = l.hit + 1 & 255; l.tunda.push({ n: l.hit, d, t: M.t }); siar({ t: 'luka', ke, n: l.hit, d, j: jenis, s: tanda ? 1 : 0, y: M.mati[ke] }); if (tanda) { Aturan.tandai(M.H[ke]); M.V[ke].tanda = M.H[ke].tanda; } efekLuka(ke, d, jenis, dari);
}
function kena(i, d, jenis, tanda, dari = -1) { const h = M.H[i]; if (h.mati || h.kebal > 0 && jenis !== 'angkot') return; if (dari >= 0) M.pukul[i] = dari; h.hp = Math.max(0, h.hp - d); if (tanda) Aturan.tandai(h); efekLuka(i, d, jenis, dari); if (h.hp <= 0) gugur(i, jenis, dari); else if (i !== M.aku && M.mode === 'bot' && h.hp < K.hp * .25 && Math.random() < .3) bilangBot('sakit', i); }
function efekLuka(i, d, jenis, dari = -1) {
  const h = M.V[i], akuKena = i === M.aku, besar = d > 260, w = warnaku(dari); M.R[i].silau = 1; M.R[i].paksa = .45; M.R[i].rautPaksa = 2; Panggung.angka(h.x + (Math.random() - .5) * 30, h.y, d, akuKena ? [1, .35, .35] : jenis === 'ulti' ? [1, .45, .85] : besar ? [1, .84, .25] : [1, 1, 1], besar ? 1.2 : .8);
  Panggung.percik(h.x, h.y, 40, besar ? 20 : 8, w); if (dari >= 0) Panggung.belah(h.x, h.y, M.R[dari].d, besar); if (besar) { Panggung.cincin(h.x, h.y, 40, 110, w); Panggung.kilat(h.x, h.y, 40, 170, [1, 1, 1], .09); } Sfx.luka(besar, keras(i)); Panggung.goyang(akuKena ? besar ? .75 : .4 : bertiga() && dari !== M.aku ? 0 : besar ? .34 : .14); if (akuKena) { Panggung.sakit(besar ? .9 : .45); Kontrol.getar(besar ? 45 : 15); }
}
// Yang tumbang yang memutuskan bahwa ia tumbang, jadi darahnya tidak pernah beda antara dua HP
// Ditabrak angkot = untuk yang terakhir melukainya. Bertiga dan belum dilukai siapa-siapa = tidak ada yang dapat angka
function gugur(i, jenis, dari = -1) { const h = M.H[i]; if (h.mati) return; const o = dari >= 0 ? dari : bertiga() ? M.pukul[i] : M.musuh[i][0]; h.mati = 1; h.hp = 0; h.kabel.length = 0; if (i === M.aku) M.antre.length = 0; M.lahir[i] = M.t + (M.mode === 'latih' ? 1.6 : K.lahir); if (M.mode !== 'latih') { M.mati[i]++; if (o >= 0) M.oleh[i][o]++; } if (M.mode === 'net') siar({ t: 'mati', k: M.mati[i], j: jenis, o, d: M.oleh[i] }); efekGugur(i, jenis, o); }
// a = yang menumbangkan, -1 = tidak ada
function efekGugur(i, jenis, a) {
  const h = M.V[i], n = M.mati.reduce((p, q) => p + q, 0), w = warnaku(a), nama = k => k < 0 ? '' : M.orang[k].name, benjol = k => Math.min(3, M.mati[k]); Panggung.percik(h.x, h.y, 40, 46, w, 1.3); Panggung.debu(h.x, h.y, 12, 1.6); Panggung.cincin(h.x, h.y, 30, 230, w, .5); Panggung.kilat(h.x, h.y, 40, 380, [1, 1, 1], .16); Panggung.goyang(bertiga() && i !== M.aku && a !== M.aku ? .2 : 1); Sfx.gugur(); if (a >= 0) { M.R[a].paksa = 2.4; M.R[a].rautPaksa = 1; } if (a === M.aku && jenis !== 'angkot') save.stat.tebas++; M.pukul[i] = -1; hud(true); if (M.mode === 'latih') return;
  M.L[i].tunda.length = 0; const akhir = a >= 0 && skor(a) >= K.menang, kata = Kata.ambil(jenis, M.seed, n, { a: nama(a), b: nama(i) }), muka = `<img alt="" src="${a >= 0 ? wajah(a, 1, benjol(a)) : wajah(i, 3, benjol(i))}">`; nanti(650, () => { if (M.on) Tokoh.susun(i, M.R[i].d, benjol(i)); });
  if (!akhir) {
    if (i === M.aku) { Ejek.show(kata, { who: jenis === 'angkot' ? { angkot: 'Sopir angkot:', kereta: 'Masinis:', kebo: 'Kebo:', odong: 'Abang odong:' }[Aturan.ANGKOT.jenis] : `${nama(a)}:`, face: muka, bad: true, at: 'bawah', sec: 2.35, delay: 260 }); if (a > 0 && Math.random() < .6) nanti(700, () => bilangBot('ngejek', a)); }
    else if (a === M.aku) { Ejek.show(kata, { face: muka, light: true, at: 'atas', sec: 1.9 }); nanti(3300, () => { if (jalan() && Math.random() < .5) bilangBot('sakit', i); }); }
    else toast(a >= 0 ? `${nama(a)} numbangin ${nama(i)}` : `${nama(i)} ketabrak ${Aturan.ANGKOT.jenis}`);
  } else { M.lambat = 1.3; if (M.mode !== 'net' || M.host) { tamat(a); if (M.mode === 'net') siar({ t: 'habis', m: a }); } else nanti(bertiga() ? 3000 : 1500, () => { if (!M.akhir) tamat(a); }); }
}
function lahirLagi(i) { const h = M.H[i]; if (bertiga()) Aturan.lahirkan(h, Aturan.lahirJauh(M.musuh[i].map(j => M.V[j]))); else Aturan.lahirkan(h); if (M.mode === 'latih' && i) { const [x, y, l, t] = Aturan.PETA[Aturan.peta].latih || [700, 500, 1500, 60]; Object.assign(h, { x: x + Math.random() * l, y: y + Math.random() * t, kebal: 0 }); } if (M.mode === 'latih' && i) Aturan.tabrak(h, null); efekLahir(i); }
function efekLahir(i) { const h = M.H[i]; M.pukul[i] = -1; M.R[i].syal = null; M.R[i].hpLambat = 1; Panggung.cincin(h.x, h.y, 20, 110, warnaku(i), .5); Panggung.debu(h.x, h.y, 6); if (i === M.aku) { Panggung.lompat(h.x, h.y); Sfx.go(); Ejek.hide(); } }

function tamat(m, sebab = 'skor') { if (!M.on || M.akhir) return; M.akhir = { m, sebab }; Kontrol.bersih(); $('#sinyal').hidden = true; catatHasil(m); nanti(sebab === 'kabur' ? 500 : 2100, () => { Menu.hasil(m); }); }
function catatHasil(m) {
  const s = save.stat, menang = m === M.aku, dulu = Gaya.semua((k, d) => Gaya.terbuka(k, d.id, s)); s.main++; if (menang) s.menang++; s.gesek += M.catat.gesek; s.lurus += M.catat.lurus; s.kombo = Math.max(s.kombo, M.catat.kombo); const U = (menang ? M.musuh[M.aku] : [m]).map(j => M.orang[j]); if (M.mode === 'net') for (const o of U) { if (!o.id) continue; const r = save.rec[o.id] || (save.rec[o.id] = { name: o.name, w: 0, l: 0, at: 0 }); r.name = o.name; r[menang ? 'w' : 'l']++; r.at = Date.now(); } M.baru = Gaya.semua((k, d) => Gaya.terbuka(k, d.id, s) && d.nama).filter((n, i) => n && !dulu[i]); simpan();
  if (typeof Sosial !== 'undefined') Sosial.hasil(M.mode === 'net' ? { menang: +menang, lawan: 'net', uid: (U.find(o => o.uid) || {}).uid || '' } : { menang: +menang, lawan: 'bot', dari: Bot.LV, level: M.level });
}
function kaburKah() { if (M.on && !M.akhir && M.mode === 'net' && M.t > 0 && typeof Sosial !== 'undefined') Sosial.kabur(M.orang[pemimpin(M.musuh[M.aku])].uid || ''); }
// Seorang lawan pergi di tengah pertandingan. Tinggal aku = aku menang; masih ada satu lagi = lanjut berdua
function pergi(i) {
  if (!M.on || M.akhir || i === M.aku || !M.L[i] || M.L[i].pergi) return; M.L[i].pergi = true; const S = masih(); if (!S.length) { tamat(M.aku, 'kabur'); return; }
  for (const h of [M.H[i], M.V[i]]) Object.assign(h, { mati: 1, hp: 0, kabel: [], ulti: null, sisa: 0 }); M.lahir[i] = Infinity; toast(`${M.orang[i].name} kabur. Lanjut berdua`); hud(true);
  // Yang pergi pembuat room: jam pertandingan diteruskan sendiri dan wasitnya pindah. Kalau kedua tamu tidak tersambung langsung, pertandingannya dihitung dari skor
  if (i === M.wasit) { if (!S.every(j => Net.langsung(M.kursi[j]))) { tamat(pemimpin([M.aku, ...S]), 'bubar'); return; } M.mulaiDi = performance.now() - M.t * 1000; M.jamku = true; M.wasit = Math.min(M.aku, ...S); M.host = M.wasit === M.aku; }
  if (M.host) siar({ t: 'pergi', i });
}
function keluar() { kaburKah(); if (M.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 120); } batalkan(); Ejek.hide(); M.on = false; M.akhir = null; M.lambat = 0; Kontrol.bersih(); $('#hud').hidden = $('#hasil').hidden = $('#jeda').hidden = true; balonTutup(); Sfx.scene(1); Panggung.bersih(); Menu.buka('utama'); }

// ---------- kejadian fisika ----------
function kejadian(i, j, k) {
  const h = M.V[i], w = warnaku(i), akuKah = i === M.aku;
  if (j === 'kait') { Sfx.kait(keras(i)); Panggung.percik(k.x, k.y, 26, 9, w, .7); Panggung.kilat(k.x, k.y, 26, 90, w, .1); Panggung.debu(h.x, h.y, 3, 1.2); const b = k.b >= 0 && Aturan.BENDA[k.b]; if (b && b.j === 'pohon') Panggung.daun(b.x, b.y, 8); if (akuKah) { Kontrol.getar(9); Panggung.goyang(.16); tutorSelesai(1); } }
  else if (j === 'dobel') { Panggung.kilat(h.x, h.y, 30, 150, w, .14); Panggung.cincin(h.x, h.y, 16, 120, w, .22, .5); Panggung.debu(h.x, h.y + 16, 4, 1.4); if (akuKah) { Kontrol.getar(16); tutorSelesai(2); } }
  else if (j === 'darat') { Panggung.debu(h.x, h.y + 20, 7, 1.2); Sfx.gulung(keras(i)); }
  else if (j === 'lurus') { Panggung.tulis(h.x, h.y, 0, w, .9); Sfx.lurus(keras(i)); if (akuKah) { M.catat.lurus++; tutorSelesai(3); } }
  else if (j === 'bentur') { Panggung.debu(h.x, h.y, 5, 1.3); Sfx.bentur(keras(i) * jepit(k / 1200, .3, 1)); if (akuKah) { Panggung.goyang(jepit(k / 2400, .1, .5)); if (k > 900 && Math.random() < .25) balon(i, Kata.asal('nabrak'), 1.6); } }
  else if (j === 'angkot') { Panggung.tulis(h.x, h.y, 4, [1, .8, .3]); Sfx.tabrak(keras(i)); kena(i, Aturan.ANGKOT.luka, 'angkot'); }
  else if (j === 'ultiSampai') { Panggung.jurus(h, M.R[i].d, 320, 0, 19, .3); if (!M.akhir) for (const q of bisa(i)) if (Aturan.bisaKena(M.V[q]) && Aturan.jarak(h, M.V[q]) < 190) serang(i, q, Aturan.lukaUlti(M.H[q]), 'ulti'); }
}
function minum(i, k) { const h = M.H[i]; h.hp = Math.min(K.hp, h.hp + K.teh); M.teh[k] = M.t + K.jedaTeh; efekMinum(i, k); if (M.mode === 'net') siar({ t: 'teh', i: k, w: +M.teh[k].toFixed(2) }); }
function efekHisap(i, n) { if (n <= 0) return; const h = M.V[i]; Panggung.angka(h.x, h.y - 34, '+' + n, [.45, 1, .55], .75); Panggung.percik(h.x, h.y, 40, 7, [.4, 1, .55], .6); }
function efekMinum(i, k) { const p = Aturan.TEH[k]; Panggung.percik(p.x, p.y, 40, 12, [1, .7, .3], .6); Panggung.angka(M.V[i].x, M.V[i].y, '+' + K.teh, [.45, 1, .55], .9); Sfx.minum(keras(i)); if (i === M.aku || Math.random() < .5) balon(i, Kata.asal('minum'), 1.6); }

// ---------- lawan online ----------
function gerakLawan(s, kursi) {
  if (!M.on || M.mode !== 'net') return; const i = M.kursi.indexOf(kursi), l = M.L[i]; if (!l || i === M.aku || l.pergi || l.urut >= 0 && (s.urut - l.urut & 65535) > 32768) return; l.urut = s.urut; l.dengar = performance.now(); const h = M.H[i], v = M.V[i], ang = M.ang; l.tunda = l.tunda.filter(x => { const q = x.n - s.ack & 255; return q > 0 && q < 128 && M.t - x.t < 3; });
  const lahirBaru = h.mati && !s.mati && s.nyawa === (M.mati[i] & 255), maju = jepit(M.jamku || Net.siapJam ? M.t - s.t : Net.pingKe(kursi) / 2000, 0, .2); if (s.mati && !h.mati && s.nyawa === (M.mati[i] & 255) && M.mati[i] > 0) h.mati = 1;
  if (h.ulti && h.ulti.u < K.lamaUlti) return; const lama = { x: v.x, y: v.y }; Object.assign(h, { x: s.x, y: s.y, vx: s.vx, vy: s.vy, hadap: s.hadap, sambung: s.sambung, kebal: s.kebal ? Math.max(h.kebal, .12) : 0, kabel: s.kabel }); for (const k of h.kabel) if (k.b === -2 && ang) k.dx = k.x - ang.x; h.hp = Math.max(s.mati ? 0 : 1, s.hp - l.tunda.reduce((p, x) => p + x.d, 0)); l.g = s.g; h.sejak = 0; h.sisa = s.sisa; h.deras = Math.hypot(s.vx, s.vy) || K.tarik; h.arah = [s.vx / h.deras, s.vy / h.deras]; if (s.lurus && !(h.lurus > 0)) { h.lurus = .5; }
  if (h.mati && !lahirBaru) { h.hp = 0; h.kabel = []; } if (lahirBaru) { h.mati = 0; h.tanda = 0; h.putar = h.tebas = 0; l.tunda.length = 0; } const n = Math.ceil(maju * 90); for (let q = 0; q < n; q++) Aturan.maju(h, l.g, maju / n, M.t, ang);
  // Bunyi dan percikan kabel lawan dilihat dari paketnya
  for (const k of s.kabel) { const p = l.kabel.get(k.n); if (p === undefined) Sfx.kabel(keras(i), k.b === null); if (k.kait && p !== 2) { kejadian(i, 'kait', k); if (k.tarik && h.sisa > 0 && h.deras > K.tarik * 1.5) kejadian(i, 'dobel', k); } l.kabel.set(k.n, k.kait ? 2 : 1); } if (l.kabel.size > 40) l.kabel.delete(l.kabel.keys().next().value);
  l.geser = { x: lama.x - h.x, y: lama.y - h.y }; if (lahirBaru || Math.hypot(l.geser.x, l.geser.y) > 320) l.geser = { x: 0, y: 0 }; if (lahirBaru) { Object.assign(v, h); efekLahir(i); }
}
function lawanMaju(i, dt, ang) { const h = M.H[i], v = M.V[i], l = M.L[i]; if (l.pergi) return; if (!putus(i)) { const n = Math.max(1, Math.ceil(dt * 120)); for (let q = 0; q < n; q++) Aturan.maju(h, l.g, dt / n, M.t, ang); } const e = Math.exp(-13 * dt); l.geser.x *= e; l.geser.y *= e; const { x, y } = l.geser; Object.assign(v, h); v.x = h.x + x; v.y = h.y + y; }
// Sambungan ke lawan i baru dibuka atau halamannya dimuat ulang: nomor paketnya mulai dari awal lagi, dan hitungan nyawa disamakan
function sambungUlang(i) { const l = M.L[i]; if (!l || i === M.aku || !M.on || M.mode !== 'net') return; l.urut = -1; l.tunda.length = 0; l.kabel.clear(); if (!l.pergi) Net.send({ t: 'nilai', k: M.mati[M.aku], d: M.oleh[M.aku] }, M.kursi[i]); }
const sahNilai = d => M.semua.map(j => Array.isArray(d) ? jepit(d[j] | 0, 0, 99) : 0), JENIS = ['gesek', 'putar', 'tebas', 'ulti'];
// i = pengirimnya
function pesanMain(m, i) {
  if (M.L[i].pergi) return; for (const k of ['ke', 'o', 'm', 'i']) if (k in m) m[k] |= 0; if (m.t === 'luka' && m.ke !== M.aku) { const d = jepit(Math.round(+m.d) || 0, 0, 1200), j = JENIS.includes(m.j) ? m.j : 'tebas'; if (!M.H[m.ke] || m.ke === i || !d || M.H[m.ke].mati) return; if (j === 'gesek') efekHisap(i, Math.min(Math.round(d * K.hisap), K.hp - M.H[i].hp)); if (m.s) { Aturan.tandai(M.H[m.ke]); M.V[m.ke].tanda = M.H[m.ke].tanda; } efekLuka(m.ke, d, j, i); }
  else if (m.t === 'luka') { const d = jepit(Math.round(+m.d) || 0, 0, 1200); M.L[i].ack = m.n & 255; if (d && !M.akhir && m.y === M.mati[M.aku]) { if (m.j === 'gesek') efekHisap(i, Math.min(Math.round(d * K.hisap), K.hp - M.H[i].hp)); kena(M.aku, d, JENIS.includes(m.j) ? m.j : 'tebas', !!m.s, i); } }
  else if (m.t === 'mati') { const n = jepit(m.k | 0, 0, 250); if (n > M.mati[i]) { M.mati[i] = n; M.oleh[i] = sahNilai(m.d); Object.assign(M.H[i], { mati: 1, hp: 0, kabel: [], ulti: null, sisa: 0 }); Object.assign(M.V[i], { mati: 1, hp: 0, kabel: [], ulti: null }); efekGugur(i, [...JENIS, 'angkot'].includes(m.j) ? m.j : 'tebas', M.H[m.o] && m.o !== i ? m.o : -1); } }
  else if (m.t === 'nilai') { const n = jepit(m.k | 0, 0, 250); if (n >= M.mati[i]) { M.mati[i] = n; M.oleh[i] = sahNilai(m.d); hud(true); } }
  else if (m.t === 'habis') { if (!M.host && (i === M.wasit || putus(M.wasit)) && M.H[m.m]) tamat(m.m); }
  else if (m.t === 'pergi') { if (i === M.wasit || m.i === M.wasit && putus(m.i)) { if (m.i === M.aku) tamat(pemimpin(M.musuh[M.aku]), 'putus'); else pergi(m.i); } }
  else if (m.t === 'teh' && (m.i === 0 || m.i === 1)) { M.teh[m.i] = Math.max(M.teh[m.i], +m.w || 0); efekMinum(i, m.i); }
  else if (m.t === 'aksi') { const h = M.H[i]; if (m.j === 'putar') { h.putar = .42; efekPutar(i); } else if (m.j === 'gesek') { h.putar = .42; Panggung.jurus(M.V[i], M.R[i].d, 230, 0, 16, .3); Sfx.putar(keras(i) * .7); } else if (m.j === 'tebas') { h.tebas = .26; if (Number.isFinite(m.a)) h.hadap = m.a; Sfx.tebas(keras(i)); Panggung.jurus(M.V[i], M.R[i].d, 170, h.hadap - .6, 7, .17); } else if (m.j === 'ulti' && Array.isArray(m.u) && m.u.every(Number.isFinite)) { const [x, y, tx, ty] = m.u, d = Math.hypot(tx - x, ty - y) || 1; h.kabel = []; h.sisa = 0; h.putar = .3; M.L[i].geser = { x: 0, y: 0 }; h.ulti = { u: Math.min(.12, Net.pingKe(M.kursi[i]) / 2000), x, y, tx, ty, sx: (tx - x) / d, sy: (ty - y) / d }; efekUlti(i); } }
}

// ---------- latihan ----------
function tutor() { const e = $('#tutor'); e.hidden = M.tutor < 0; if (M.tutor < 0) return; const T = Kata.TUTOR, i = M.tutor; e.querySelector('b').textContent = i < T.length ? `${i + 1} dari ${T.length}` : 'Lulus!'; e.querySelector('p').innerHTML = i < T.length ? T[i][Kontrol.laptop ? 1 : 0] : 'Kamu resmi anak kabel. Latihan bebas dulu, atau langsung cari korban.'; }
function tutorSelesai(k) { if (M.tutor !== k) return; M.tutor++; Sfx.ting(); const e = $('#tutor'); e.classList.remove('baru'); void e.offsetWidth; e.classList.add('baru'); tutor(); if (M.tutor === Kata.TUTOR.length && !save.tutor) { save.tutor = 1; simpan(); Sfx.cheer(); } }

// ---------- HUD ----------
// Papan ke-k: 0 = aku, selebihnya lawan menurut nomornya
const siapa = k => k ? M.musuh[M.aku][k - 1] : M.aku, papan = f => $$('.pihak').forEach((e, k) => { const i = siapa(k); if (i !== undefined) f(e, i, k); });
function wajahHud() { papan((e, i) => { teks(e.querySelector('b'), M.orang[i].name); }); mukaHud(); }
const mukaLama = ['', '', '']; function mukaHud() { papan((p, i, k) => { const e = p.querySelector('img'), r = M.R[i].raut, s = wajah(i, r, Math.min(3, M.mati[i])); if (mukaLama[k] !== s) { mukaLama[k] = s; e.src = s; } }); }
function teksKombo() { const e = $('#kombo'), n = M.kombo; if (n < 2) return; e.innerHTML = `<b>${Kata.kombo(n)}</b><small>${n} gesekan · ${M.komboD}</small>`; e.classList.remove('muncul'); void e.offsetWidth; e.classList.add('muncul'); Sfx.kombo(n); }
const cd = (id, sisa, penuh) => { const e = $(id), p = sisa > 0 ? Math.ceil(sisa / penuh * 60) / 60 : 0; if (e._p === p) return; e._p = p; e.style.setProperty('--p', p); e.classList.toggle('sibuk', p > 0); const s = e.querySelector('span'); if (s) teks(s, sisa > 0 ? sisa < 1 ? sisa.toFixed(1) : Math.ceil(sisa) : ''); };
let miniJadi = false; const titikMini = (e, p) => { e.style.transform = `translate(${(p.x / Aturan.L * 100).toFixed(1)}cqw,${(p.y / Aturan.T * 100).toFixed(1)}cqh)`; };
// Kotak putih di peta kecil = bagian arena yang sedang kelihatan
function kotakMini() { const s = $('#mini s').style, [x, y] = Panggung.dunia(0, 0), [p, q] = Panggung.dunia(innerWidth, innerHeight), k = (v, n) => (v / n * 100).toFixed(1); s.transform = `translate(${k(x, Aturan.L)}cqw,${k(y, Aturan.T)}cqh)`; const w = k(p - x, Aturan.L) + '%', h = k(q - y, Aturan.T) + '%'; if (s.width !== w) s.width = w; if (s.height !== h) s.height = h; }
function mini() { const E = $$('#mini i'); M.semua.forEach((_, k) => { const i = siapa(k), v = M.V[i]; titikMini(E[k], v); E[k].hidden = k > 0 && !!v.mati; }); $$('#mini u').forEach((e, k) => { titikMini(e, Aturan.TEH[k]); e.hidden = M.teh[k] > M.t; }); }
let hudT = 0; function hud(paksa) {
  const h = M.H[M.aku]; if (!$('#mini').hidden) kotakMini(); cd('#b-putar', h.cdPutar, K.cdPutar); cd('#b-ulti', h.cdUlti, K.cdUlti); $('#b-ulti').classList.toggle('siap', !h.cdUlti && !h.mati && M.musuh[M.aku].some(j => Aturan.bisaKena(M.V[j]) && Aturan.jarak(h, M.V[j]) < K.jangkauUlti)); $$('.panah').forEach((e, k) => { const i = siapa(k + 1); if (i === undefined) e.hidden = true; else panah(e, M.V[i]); }); if (!paksa && performance.now() - hudT < 110) return; hudT = performance.now(); if (!$('#mini').hidden) mini(); mukaHud(); teks('#skor-a', skor(M.aku)); teks('#skor-b', skor(lawanku())); papan((e, i) => { e.style.setProperty('--hp', jepit(M.V[i].hp / K.hp, 0, 1).toFixed(3)); teks(e.querySelector('u'), skor(i)); e.classList.toggle('pergi', M.L[i].pergi); });
  const p = $('#ping'); p.hidden = M.mode !== 'net'; if (M.mode === 'net') { const v = Net.ping; teks(p.querySelector('span'), v + ' ms'); p.dataset.mutu = masih().some(putus) || v > 160 ? 'jelek' : v > 80 ? 'lumayan' : 'bagus'; } const u = $('#lahir'), s = h.mati && !M.akhir ? Math.max(0, M.lahir[M.aku] - M.t) : 0; u.hidden = !s; if (s) teks(u, `Bangun lagi ${Math.ceil(s)}`);
}
// Panah di tepi layar menunjuk lawan yang tidak kelihatan
function panah(e, b) { const [x, y] = Panggung.layar(b.x, b.y - 40), w = innerWidth, h = innerHeight, luar = !b.mati && (x < -10 || x > w + 10 || y < -10 || y > h + 10); e.hidden = !luar; if (!luar) return; const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy, s = Math.min((cx - 44) / Math.abs(dx || 1), (cy - 58) / Math.abs(dy || 1)); let px = cx + dx * s, py = cy + dy * s; if (px > w - 262 && py > h - 244) px = w - 262; if (px < 190 && py > h - 190) py = h - 190; if (px < 170 && py < 150 && !$('#mini').hidden) px = 170; e.style.transform = `translate(${px}px,${py}px)`; e.firstElementChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; }
let toastT = 0; function toast(t) { const e = $('#toast'); teks(e, t); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
const BALON = [null, null, null]; function balon(i, t, sec = 2.2, emo = false) { const e = $$('.balon')[i]; teks(e, t); e.classList.toggle('emo', emo); e.hidden = false; BALON[i] = performance.now() + sec * 1000; tempatBalon(); if (i !== M.aku && !emo) Sfx.say(i ? 1.1 : .9); } function balonTutup() { $$('.balon').forEach((e, i) => { e.hidden = true; BALON[i] = null; }); }
function tempatBalon() { const n = performance.now(); $$('.balon').forEach((e, i) => { if (!BALON[i]) return; if (n > BALON[i] || !M.on) { e.hidden = true; BALON[i] = null; return; } const [x, y] = Panggung.layar(M.V[i].x, M.V[i].y - 150); e.style.transform = `translate(${jepit(x, 90, innerWidth - 90)}px,${jepit(y, 108, innerHeight - 20)}px) translate(-50%,-100%)`; }); }
function bilangBot(k, i = 1) { if (M.on && M.mode === 'bot' && !BALON[i]) balon(i, Kata.asal(k)); }
function besar(t, kecil = '') { const e = $('#boom'); e.innerHTML = ''; const b = document.createElement('b'); b.textContent = t; e.append(b); if (kecil) { const s = document.createElement('small'); s.textContent = kecil; e.append(s); } e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

// ---------- putaran waktu ----------
function hitungMundur() { const n = Math.ceil(-M.t); if (n === M.hitung) return; M.hitung = n; if (n > 0 && n <= 3) { besar(n, n === 3 ? `${bertiga() ? 'Bertiga, saling lawan. ' : ''}Duluan ${K.menang} tebasan, menang` : ''); Sfx.tick(); } else if (n <= 0 && M.t < .5) { besar(M.mode === 'latih' ? 'Latihan' : 'Sikat!'); Sfx.go(); } }
// Bot bertiga: mengincar yang terdekat, dipikir ulang tiap 1,5 detik atau begitu incarannya tumbang
function incaran(i) { if (!bertiga()) return M.musuh[i][0]; const q = M.incar[i]; if (q && M.t < q.t && !M.H[q.j].mati) return q.j; const j = dekat(i); if (q && q.j !== j) M.bots[i].ingat.length = 0; M.incar[i] = { j, t: M.t + 1.5 }; return j; }
function langkah(dt) {
  if (M.lambat > 0) { M.lambat -= dt; dt *= .22; } M.t += dt; if (M.mode === 'net') { const kini = (M.host || M.jamku ? performance.now() : Net.jamLawan()) - M.mulaiDi, d = kini / 1000 - M.t; if (M.host || M.jamku || Net.siapJam) M.t += M.akhir ? 0 : Math.abs(d) > .4 ? d : d * .08; } if (M.t < .6) hitungMundur();
  const a0 = Aturan.angkot(M.t, M.seed), ang = a0 && a0.tampil && M.mode !== 'latih' ? a0 : null, gelap = M.mode === 'latih' ? 0 : Aturan.padam(M.t); if (ang && ang.k !== M.angK) { M.angK = ang.k; Sfx.klakson(Aturan.ANGKOT.jenis); } if (gelap && !M.gelap) { Sfx.padam(); toast(({ sawah: 'Mendung lewat!', alas: 'Kabut turun!' }[Aturan.PETA[Aturan.peta].id] || 'Mati lampu!') + ' Cari kilau pedangnya'); } else if (!gelap && M.gelap) Sfx.nyala(); M.gelap = gelap; M.ang = ang;
  const main = M.t >= 0 && !M.akhir;
  for (const i of M.semua) {
    if (!setempat(i)) { lawanMaju(i, dt, ang); continue; } const h = M.H[i]; if (h.mati) { if (main && M.t >= M.lahir[i]) lahirLagi(i); else { Aturan.maju(h, { x: 0, y: 0 }, dt, M.t, ang); continue; } }
    let g = { x: 0, y: 0 }; if (main) { if (i === M.aku) { if (M.antre.length && !h.ulti) for (const a of M.antre.splice(0)) aksi.kabel(a); g = Kontrol.baca(); const r = Kait.gerak && Kait.gerak(h, M.V[dekat(i)], dt, ang); if (r) { if (Math.hypot(g.x, g.y) < .2) g = r.g; for (const [j, a] of r.aksi) aksi[j](j === 'kabel' ? a : undefined); } M.gAku = g; if (Kontrol.tahan) aksi.tebas(); if (M.tutor === 0) { M.catat.jalan += Aturan.laju(h) * dt; if (M.catat.jalan > 260) tutorSelesai(0); } } else if (M.bots[i]) { const r = Bot.langkah(M.bots[i], h, M.V[incaran(i)], dt, M.t, ang, M.teh.map(q => q <= M.t)); g = r.g; for (const [j, a] of r.aksi) if (j === 'kabel') aksi.kabel(a, i); else aksi[j](i); } }
    const n = Math.max(1, Math.ceil(dt * 120)); for (let q = 0; q < n; q++) { Aturan.maju(h, g, dt / n, M.t, ang, (j, k) => kejadian(i, j, k)); if (!main || h.mati) continue; let d = 0; const kena = bisa(i).filter(j => d ? Aturan.bisaKena(M.V[j]) && Aturan.jarak(h, M.V[j]) <= K.jangkauGesek : d = Aturan.gesekan(h, M.V[j])); if (d) { Panggung.jurus(M.V[i], M.R[i].d, 250, 0, 17, .34); Sfx.putar(keras(i) * .8); if (M.mode === 'net') siar({ t: 'aksi', j: 'gesek' }); for (const j of kena) serang(i, j, d, 'gesek', true); } }
    if (main && !h.mati) Aturan.TEH.forEach((p, k) => { if (M.teh[k] <= M.t && h.hp < K.hp && Aturan.jarak(h, p) < 62) minum(i, k); });
  }
  if (M.mode === 'latih' && !M.H[1].mati && M.H[1].hp < K.hp) M.H[1].hp = Math.min(K.hp, M.H[1].hp + 160 * dt); if (M.komboT > 0 && (M.komboT -= dt) <= 0) M.kombo = 0;
  if (M.mode === 'net') { M.kirim += dt; if (M.kirim >= .0155) { M.kirim = Math.min(.008, M.kirim - .0155); const h = M.H[M.aku]; for (const j of masih()) Net.gerak(M.kursi[j], h, M.gAku || Kontrol.baca(), Math.max(0, M.t), M.L[j].ack, M.mati[M.aku]); } sinyal(); }
  const f = M.V[M.aku]; Panggung.gambar({ H: M.V, R: M.R, aku: M.aku, t: M.t, ang, teh: M.teh.map(q => q <= M.t), bidik: main && !f.mati ? Kontrol.bidik : null, fokus: f.mati ? { x: f.x, y: f.y, zoom: 1.28 } : M.akhir ? { ...f, zoom: 1.12 } : f, padam: gelap, skor: M.semua.map(skor), abu: f.mati ? .8 : 0, intip: Kontrol.intip }, dt); hud(); tempatBalon();
}
// Hening 12 detik = dianggap pergi. Bertiga: yang memutuskan wasitnya, supaya semua layar sepakat; kalau dua-duanya hening, yang putus aku sendiri
function sinyal() {
  const e = $('#sinyal'); if (M.akhir) { e.hidden = true; return; } const S = masih().map(j => [(performance.now() - M.L[j].dengar) / 1000, j]).sort((a, b) => b[0] - a[0]), [s, j] = S[0], p = s > 1.5; if (e.hidden === p) e.hidden = !p; if (!p) return; const semuanya = S.length > 1 && S.every(x => x[0] > 1.5); teks(e.querySelector('b'), semuanya ? 'Sinyalmu hilang' : bertiga() ? `Sinyal ${M.orang[j].name} hilang` : 'Sinyal lawan hilang'); teks(e.querySelector('small'), `Dianggap kabur dalam ${Math.max(0, Math.ceil(12 - s))} detik`);
  if (s <= 12) return; if (S.length > 1 && S.every(x => x[0] > 6)) { tamat(pemimpin(M.musuh[M.aku]), 'putus'); Net.close(); return; } if (S.length > 1 && !M.host && j !== M.wasit) return; pergi(j); Menu.hilang(M.kursi[j]);
}
// Kalau aku yang baru kembali dari aplikasi lain, jangan langsung menuduh lawan putus
document.addEventListener('visibilitychange', () => { if (!document.hidden) { for (const l of M.L) l.dengar = Math.max(l.dengar, performance.now() - 200); lalu = performance.now(); } });
// Layar 120 Hz digambar sekali tiap dua kedipan supaya baterai awet dan jaraknya tetap rata; layar 60 dan 90 Hz apa adanya. Setelan FPS "Maksimal" melepas batasnya
let batasFps = 'hemat'; try { batasFps = localStorage.getItem('kabel-nyolot-fps') === 'maks' ? 'maks' : 'hemat'; } catch { /* mode privat */ } const pilihFps = k => { batasFps = k; try { localStorage.setItem('kabel-nyolot-fps', k); } catch { /* mode privat */ } }; // milik perangkat, tidak ikut akun
const KEDIP = new Float32Array(48); let kedip = 0, kedipLalu = 0, jarak = 0, gambarLalu = 0; function irama(n) { KEDIP[kedip++ % 48] = n - kedipLalu; kedipLalu = n; if (kedip % 48 === 0) { const hz = 1000 / [...KEDIP].sort((a, b) => a - b)[8]; jarak = hz < 100 ? 0 : Math.round(hz / 60) * 1000 / hz - 2.5; } if (batasFps !== 'maks' && n - gambarLalu < jarak) return false; gambarLalu = n; return true; }
let lalu = performance.now(), kosong = 0; function bingkai(n) { requestAnimationFrame(bingkai); if (!irama(n)) return; const dt = jepit((n - lalu) / 1000, 0, .05); if (dt <= 0) return; lalu = n; if (M.on) { if (!diam()) langkah(dt); } else if (!document.hidden && !document.documentElement.classList.contains('tegak') && (kosong += dt) > .03) { Menu.pajangan(kosong); kosong = 0; } }
