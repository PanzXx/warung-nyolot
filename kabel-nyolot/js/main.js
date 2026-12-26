// Jalannya pertandingan: simpanan, putaran waktu, serangan, kematian, HUD, dan menyamakan gerak lawan online. Menu dan room ada di menu.js.
// Pemain sendiri selalu bergerak saat itu juga di HP-nya. Lawan online dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { jepit, K } = Aturan;
const KUNCI = 'kabel-nyolot', ikon = n => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`, teks = (q, t) => { const e = typeof q === 'string' ? $(q) : q; if (e.textContent !== String(t)) e.textContent = t; };
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), tokoh: 'kawat', mute: false, mus: .45, sfx: .9, gfx: 'auto', peta: -1, gaya: { ...Gaya.POLOS }, tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, tebas: 0, gesek: 0, lurus: 0, kombo: 0 }, rec: {} };
try {
  const baca = k => JSON.parse(localStorage.getItem(k) || '{}'), d = baca(KUNCI), lain = ['ular-nyolot', 'layangan-nyolot', 'penalti-nyolot', 'catur-nyolot', 'tembus-tembok'].map(baca).find(v => typeof v.name === 'string' && v.name.trim()), n = typeof d.name === 'string' && d.name.trim() ? d.name : lain && lain.name; if (n) save.name = n.slice(0, 14);
  if (Tokoh.DAFTAR.some(a => a.id === d.tokoh)) save.tokoh = d.tokoh; save.gaya = Gaya.sah(d.gaya); save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (['auto', 'hd', 'hemat'].includes(d.gfx)) save.gfx = d.gfx; save.tutor = d.tutor | 0; if (Aturan.PETA[d.peta]) save.peta = d.peta;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in save.stat) save.stat[k] = Math.max(0, d.stat[k] | 0); if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }

// ---------- keadaan ----------
// H = keadaan sebenarnya, V = yang digambar (lawan online dihaluskan), R = rupa. mati[i] = berapa kali pemain i tumbang, sekaligus nomor nyawanya
const M = { on: false, mode: '', host: true, aku: 0, t: 0, seed: 0, mulaiDi: 0, H: [], V: [], R: [], orang: [], mati: [0, 0], lahir: [0, 0], teh: [0, 0], tunda: [], hit: 0, ack: 0, akhir: null, bot: null, tutor: -1, urut: -1, dengar: 0, geser: { x: 0, y: 0 }, gLawan: { x: 0, y: 0 }, kabelL: new Map(), antre: [], kombo: 0, komboT: 0, komboD: 0, angK: -1, gelap: 0, lambat: 0, hitung: 9, kirim: 0, catat: null, ang: null };
let tunggu = []; const nanti = (ms, f) => { const id = setTimeout(() => { tunggu = tunggu.filter(x => x !== id); f(); }, ms); tunggu.push(id); return id; }, batalkan = () => { tunggu.forEach(clearTimeout); tunggu = []; };
const lawanku = () => 1 - M.aku, setempat = i => M.mode !== 'net' || i === M.aku, warnaku = i => Tokoh.warna(M.R[i].d.pedang), skor = i => M.mati[1 - i], diam = () => M.mode !== 'net' && (document.documentElement.classList.contains('tegak') || !$('#jeda').hidden || document.hidden || !!document.querySelector('dialog[open]')), jalan = () => M.on && !M.akhir && M.t >= 0 && !diam(), keras = i => i === M.aku ? 1 : jepit(1.1 - Aturan.jarak(M.V[M.aku], M.V[i]) / 1500, .15, .9), putus = () => M.mode === 'net' && performance.now() - M.dengar > 1500;

// st = { seed, mulai: jam pembuat room saat hitungan 0 }. orang[i] = { name, tokoh, gaya, id, uid }
const wajah = (i, raut, benjol) => Tokoh.potret(Tokoh.dandan(M.orang[i].tokoh, M.orang[i].gaya), raut, benjol);
function mulai(st, orang, aku) {
  Panggung.peta(st.peta | 0); batalkan(); Ejek.hide(); const lv = M.mode === 'bot' ? M.level : ''; Object.assign(M, { on: true, seed: st.seed, mulaiDi: st.mulai, orang, aku, t: -3.2, mati: [...(st.mati || [0, 0])], lahir: [0, 0], teh: [0, 0], tunda: [], hit: 0, ack: 0, akhir: null, bot: lv ? Bot.baru(lv) : null, tutor: M.mode === 'latih' ? 0 : -1, urut: -1, dengar: performance.now() + 2500, geser: { x: 0, y: 0 }, gLawan: { x: 0, y: 0 }, kabelL: new Map(), antre: [], kombo: 0, komboT: 0, angK: -1, gelap: 0, lambat: 0, hitung: 9, kirim: 0, catat: { gesek: 0, luka: 0, lurus: 0, kombo: 0, jalan: 0 } });
  M.H = [Aturan.baru(0), Aturan.baru(1)]; M.R = orang.map(o => Tokoh.baruRupa(Tokoh.dandan(o.tokoh, o.gaya))); M.V = M.mode === 'net' ? M.H.map((h, i) => i === aku ? h : { ...h }) : M.H; orang.forEach((o, i) => Tokoh.susun(i, M.R[i].d, Math.min(3, M.mati[i]))); if (M.mode === 'latih') { M.t = -.6; { const [x, y] = Aturan.PETA[Aturan.peta].latih || [900, 540]; Object.assign(M.H[1], { x, y, kebal: 0 }); } Aturan.tabrak(M.H[1], null); M.H[1].hadap = Math.PI; }
  Panggung.bersih(); Panggung.lompat(M.H[aku].x, M.H[aku].y); Kontrol.bersih(); $('#menu').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = $('#sinyal').hidden = true; $('#hud').hidden = false; $('#hud').classList.toggle('latih', M.mode === 'latih'); const luas = !!Aturan.PETA[Aturan.peta].mini; $('#mini').hidden = !luas; $('#hud').classList.toggle('luas', luas); if (luas) { if (!miniJadi) { miniJadi = true; Alas.mini($('#mini canvas')); } $$('#mini i').forEach((e, k) => e.classList.toggle('kanan', !!k)); } balonTutup(); teks('#kombo', ''); wajahHud(); hud(true); tutor(); Sfx.scene(1); Sfx.music('mus_malam');
}

// Yang menggerakkan pemain sendiri selain jari. null = jarinya saja
const Kait = { gerak: null };

// ---------- jurus pemain ----------
const aksi = {
  hidup: () => jalan() && !M.H[M.aku].mati, tempat: () => M.V[M.aku] || { x: 0, y: 0, hadap: 0 },
  // Kabel yang ditekan selama ulti tidak dibuang: keluar begitu ultinya selesai
  kabel(a, i = M.aku) { if (!jalan()) return; const h = M.H[i]; if (h.ulti && i === M.aku) { M.antre.push(a); return; } const k = Aturan.tembak(h, a, M.t, M.ang); if (k) Sfx.kabel(keras(i), k.b === null); },
  putar(i = M.aku) { if (!jalan() || !Aturan.putaran(M.H[i])) return; efekPutar(i); if (M.mode === 'net') Net.send({ t: 'aksi', j: 'putar' }); const d = Aturan.kenaPutar(M.H[i], M.V[1 - i]); if (d && !putus()) serang(i, d, 'putar', Aturan.terbang(M.H[i])); },
  tebas(i = M.aku) { if (!jalan()) return; const d = Aturan.tebasan(M.H[i], putus() ? null : M.V[1 - i]); if (d < 0) return; Sfx.tebas(keras(i)); Panggung.jurus(M.V[i], M.R[i].d, 170, M.H[i].hadap - .6, 7, .17); if (M.mode === 'net') Net.send({ t: 'aksi', j: 'tebas', a: +M.H[i].hadap.toFixed(2) }); if (d) serang(i, d, 'tebas'); },
  ulti(i = M.aku) { if (!jalan()) return; const h = M.H[i], b = M.V[1 - i]; if (!putus() && Aturan.ultimate(h, b)) { efekUlti(i); if (M.mode === 'net') Net.send({ t: 'aksi', j: 'ulti', u: [h.ulti.x, h.ulti.y, h.ulti.tx, h.ulti.ty].map(Math.round) }); } else if (i === M.aku && !h.cdUlti && !h.ulti) { toast('Terlalu jauh buat ulti'); Sfx.tick(); } }
};
Kontrol.pasang(aksi);
function efekPutar(i) { const h = M.V[i], w = warnaku(i); Sfx.putar(keras(i)); for (let k = 0; k < 2; k++) Panggung.jurus(h, M.R[i].d, 300, k * Math.PI, 17, .36); Panggung.cincin(h.x, h.y, 20, 130, w, .3, .6); }
function efekUlti(i) { const h = M.V[i]; Sfx.ulti(keras(i)); Panggung.kilat(h.x, h.y, 40, 200, warnaku(i)); Panggung.goyang(.3); }

// ---------- kena ----------
// dari menyerang yang satunya. tanda = menempelkan silang merah (hanya kalau sedang terbang)
function serang(dari, d, jenis, tanda = false) {
  const ke = 1 - dari; if (M.akhir) return; if (dari === M.aku) { M.catat.luka += d; if (jenis === 'gesek') { M.catat.gesek++; M.kombo = M.komboT > 0 ? M.kombo + 1 : 1; M.komboD = M.kombo > 1 ? M.komboD + d : d; M.komboT = 1.6; M.catat.kombo = Math.max(M.catat.kombo, M.kombo); teksKombo(); tutorSelesai(4); } if (jenis === 'ulti') tutorSelesai(5); }
  if (setempat(ke)) { kena(ke, d, jenis, tanda); return; } M.hit = M.hit + 1 & 255; M.tunda.push({ n: M.hit, d, t: M.t }); Net.send({ t: 'luka', n: M.hit, d, j: jenis, s: tanda ? 1 : 0, y: M.mati[ke] }); if (tanda) { Aturan.tandai(M.H[ke]); M.V[ke].tanda = M.H[ke].tanda; } efekLuka(ke, d, jenis);
}
function kena(i, d, jenis, tanda) { const h = M.H[i]; if (h.mati || h.kebal > 0 && jenis !== 'angkot') return; h.hp = Math.max(0, h.hp - d); if (tanda) Aturan.tandai(h); efekLuka(i, d, jenis); if (h.hp <= 0) gugur(i, jenis); else if (i !== M.aku && M.mode === 'bot' && h.hp < K.hp * .25 && Math.random() < .3) bilangBot('sakit'); }
function efekLuka(i, d, jenis) {
  const h = M.V[i], akuKena = i === M.aku, besar = d > 260, w = warnaku(1 - i); M.R[i].silau = 1; M.R[i].paksa = .45; M.R[i].rautPaksa = 2; Panggung.angka(h.x + (Math.random() - .5) * 30, h.y, d, akuKena ? [1, .35, .35] : jenis === 'ulti' ? [1, .45, .85] : besar ? [1, .84, .25] : [1, 1, 1], besar ? 1.2 : .8);
  Panggung.percik(h.x, h.y, 40, besar ? 20 : 8, jenis === 'angkot' ? [1, .8, .4] : w); if (jenis !== 'angkot') Panggung.belah(h.x, h.y, M.R[1 - i].d, besar); if (besar) { Panggung.cincin(h.x, h.y, 40, 110, w); Panggung.kilat(h.x, h.y, 40, 170, [1, 1, 1], .09); } Sfx.luka(besar, keras(i)); Panggung.goyang(akuKena ? besar ? .75 : .4 : besar ? .34 : .14); if (akuKena) { Panggung.sakit(besar ? .9 : .45); Kontrol.getar(besar ? 45 : 15); }
}
// Yang tumbang yang memutuskan bahwa ia tumbang, jadi darahnya tidak pernah beda antara dua HP
function gugur(i, jenis) { const h = M.H[i]; if (h.mati) return; h.mati = 1; h.hp = 0; h.kabel.length = 0; if (i === M.aku) M.antre.length = 0; M.lahir[i] = M.t + (M.mode === 'latih' ? 1.6 : K.lahir); if (M.mode !== 'latih') M.mati[i]++; if (M.mode === 'net') Net.send({ t: 'mati', k: M.mati[i], j: jenis }); efekGugur(i, jenis); }
function efekGugur(i, jenis) {
  const h = M.V[i], a = 1 - i, n = M.mati[0] + M.mati[1], w = warnaku(a); Panggung.percik(h.x, h.y, 40, 46, w, 1.3); Panggung.debu(h.x, h.y, 12, 1.6); Panggung.cincin(h.x, h.y, 30, 230, w, .5); Panggung.kilat(h.x, h.y, 40, 380, [1, 1, 1], .16); Panggung.goyang(1); Sfx.gugur(); M.R[a].paksa = 2.4; M.R[a].rautPaksa = 1; if (a === M.aku && jenis !== 'angkot') save.stat.tebas++; hud(true); if (M.mode === 'latih') return;
  if (i !== M.aku) M.tunda.length = 0; const akhir = M.mati[i] >= K.menang, kata = Kata.ambil(jenis, M.seed, n, { a: M.orang[a].name, b: M.orang[i].name }), muka = `<img alt="" src="${wajah(a, 1, Math.min(3, M.mati[a]))}">`; nanti(650, () => { if (M.on) Tokoh.susun(i, M.R[i].d, Math.min(3, M.mati[i])); });
  if (!akhir) { if (i === M.aku) { Ejek.show(kata, { who: jenis === 'angkot' ? { angkot: 'Sopir angkot:', kereta: 'Masinis:', kebo: 'Kebo:', odong: 'Abang odong:' }[Aturan.ANGKOT.jenis] : `${M.orang[a].name}:`, face: muka, bad: true, at: 'bawah', sec: 2.35, delay: 260 }); nanti(300, () => Sfx.meme(Kata.gag(jenis, M.seed, n))); } else { Ejek.show(kata, { face: muka, light: true, at: 'atas', sec: 1.9 }); nanti(200, () => Sfx.meme(Kata.gag(jenis, M.seed, n), .5)); if (M.mode === 'bot') nanti(3300, () => { if (jalan() && Math.random() < .5) bilangBot('sakit'); }); } if (M.mode === 'bot' && i === M.aku && Math.random() < .6) nanti(700, () => bilangBot('ngejek')); }
  if (akhir) { M.lambat = 1.3; if (M.mode !== 'net' || M.host) { tamat(a); if (M.mode === 'net') Net.send({ t: 'habis', m: a }); } else nanti(1500, () => { if (!M.akhir) tamat(a); }); }
}
function lahirLagi(i) { const h = M.H[i]; Aturan.lahirkan(h); if (M.mode === 'latih' && i) { const [x, y, l, t] = Aturan.PETA[Aturan.peta].latih || [700, 500, 1500, 60]; Object.assign(h, { x: x + Math.random() * l, y: y + Math.random() * t, kebal: 0 }); } if (M.mode === 'latih' && i) Aturan.tabrak(h, null); efekLahir(i); }
function efekLahir(i) { const h = M.H[i]; M.R[i].syal = null; M.R[i].hpLambat = 1; Panggung.cincin(h.x, h.y, 20, 110, warnaku(i), .5); Panggung.debu(h.x, h.y, 6); if (i === M.aku) { Panggung.lompat(h.x, h.y); Sfx.go(); Ejek.hide(); } }

function tamat(m, sebab = 'skor') { if (!M.on || M.akhir) return; M.akhir = { m, sebab }; Kontrol.bersih(); $('#sinyal').hidden = true; catatHasil(m); nanti(sebab === 'kabur' ? 500 : 2100, () => { Menu.hasil(m); }); }
function catatHasil(m) {
  const s = save.stat, menang = m === M.aku, dulu = Gaya.semua((k, d) => Gaya.terbuka(k, d.id, s)); s.main++; if (menang) s.menang++; s.gesek += M.catat.gesek; s.lurus += M.catat.lurus; s.kombo = Math.max(s.kombo, M.catat.kombo); const o = M.orang[lawanku()]; if (M.mode === 'net' && o.id) { const r = save.rec[o.id] || (save.rec[o.id] = { name: o.name, w: 0, l: 0, at: 0 }); r.name = o.name; r[menang ? 'w' : 'l']++; r.at = Date.now(); } M.baru = Gaya.semua((k, d) => Gaya.terbuka(k, d.id, s) && d.nama).filter((n, i) => n && !dulu[i]); simpan();
  if (typeof Sosial !== 'undefined') Sosial.hasil(M.mode === 'net' ? { menang: +menang, lawan: 'net', uid: o.uid || '' } : { menang: +menang, lawan: 'bot', dari: Bot.LV, level: M.level });
}
function kaburKah() { if (M.on && !M.akhir && M.mode === 'net' && M.t > 0 && typeof Sosial !== 'undefined') Sosial.kabur(M.orang[lawanku()].uid || ''); }
function keluar() { kaburKah(); if (M.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 120); } batalkan(); Ejek.hide(); M.on = false; M.akhir = null; M.lambat = 0; Kontrol.bersih(); $('#hud').hidden = $('#hasil').hidden = $('#jeda').hidden = true; balonTutup(); Sfx.scene(1); Panggung.bersih(); Menu.buka('utama'); }

// ---------- kejadian fisika ----------
function kejadian(i, j, k) {
  const h = M.V[i], w = warnaku(i), akuKah = i === M.aku;
  if (j === 'kait') { Sfx.kait(keras(i), h.sambung); Panggung.percik(k.x, k.y, 26, 9, w, .7); Panggung.kilat(k.x, k.y, 26, 90, w, .1); Panggung.debu(h.x, h.y, 3, 1.2); const b = k.b >= 0 && Aturan.BENDA[k.b]; if (b && b.j === 'pohon') Panggung.daun(b.x, b.y, 8); if (akuKah) { Kontrol.getar(9); Panggung.goyang(.16); tutorSelesai(1); } }
  else if (j === 'dobel') { Panggung.kilat(h.x, h.y, 30, 150, w, .14); Panggung.cincin(h.x, h.y, 16, 120, w, .22, .5); Panggung.debu(h.x, h.y + 16, 4, 1.4); if (akuKah) { Kontrol.getar(16); tutorSelesai(2); } }
  else if (j === 'darat') { Panggung.debu(h.x, h.y + 20, 7, 1.2); Sfx.gulung(keras(i)); }
  else if (j === 'lurus') { Panggung.tulis(h.x, h.y, 0, w, .9); Sfx.lurus(keras(i)); if (akuKah) { M.catat.lurus++; tutorSelesai(3); } }
  else if (j === 'bentur') { Panggung.debu(h.x, h.y, 5, 1.3); Sfx.bentur(keras(i) * jepit(k / 1200, .3, 1)); if (akuKah) { Panggung.goyang(jepit(k / 2400, .1, .5)); if (k > 900 && Math.random() < .25) balon(i, Kata.asal('nabrak'), 1.6); } }
  else if (j === 'angkot') { Panggung.tulis(h.x, h.y, 4, [1, .8, .3]); Sfx.tabrak(keras(i)); kena(i, Aturan.ANGKOT.luka, 'angkot'); }
  else if (j === 'ultiSampai') { const b = M.V[1 - i]; Panggung.jurus(h, M.R[i].d, 320, 0, 19, .3); if (!M.akhir && !putus() && Aturan.bisaKena(b) && Aturan.jarak(h, b) < 190) serang(i, Aturan.lukaUlti(M.H[1 - i]), 'ulti'); }
}
function minum(i, k) { const h = M.H[i]; h.hp = Math.min(K.hp, h.hp + K.teh); M.teh[k] = M.t + K.jedaTeh; efekMinum(i, k); if (M.mode === 'net') Net.send({ t: 'teh', i: k, w: +M.teh[k].toFixed(2) }); }
function efekMinum(i, k) { const p = Aturan.TEH[k]; Panggung.percik(p.x, p.y, 40, 12, [1, .7, .3], .6); Panggung.angka(M.V[i].x, M.V[i].y, '+' + K.teh, [.45, 1, .55], .9); Sfx.minum(keras(i)); if (i === M.aku || Math.random() < .5) balon(i, Kata.asal('minum'), 1.6); }

// ---------- lawan online ----------
function gerakLawan(s) {
  if (!M.on || M.mode !== 'net') return; if (M.urut >= 0 && (s.urut - M.urut & 65535) > 32768) return; M.urut = s.urut; M.dengar = performance.now(); const i = lawanku(), h = M.H[i], v = M.V[i], ang = M.ang; M.tunda = M.tunda.filter(x => { const q = x.n - s.ack & 255; return q > 0 && q < 128 && M.t - x.t < 3; });
  const lahirBaru = h.mati && !s.mati && s.nyawa === (M.mati[i] & 255), maju = jepit(Net.siapJam ? M.t - s.t : Net.ping / 2000, 0, .2); if (s.mati && !h.mati && s.nyawa === (M.mati[i] & 255) && M.mati[i] > 0) h.mati = 1;
  if (h.ulti && h.ulti.u < K.lamaUlti) return; const lama = { x: v.x, y: v.y }; Object.assign(h, { x: s.x, y: s.y, vx: s.vx, vy: s.vy, hadap: s.hadap, sambung: s.sambung, kebal: s.kebal ? Math.max(h.kebal, .12) : 0, kabel: s.kabel }); for (const k of h.kabel) if (k.b === -2 && ang) k.dx = k.x - ang.x; h.hp = Math.max(s.mati ? 0 : 1, s.hp - M.tunda.reduce((p, x) => p + x.d, 0)); M.gLawan = s.g; h.sejak = 0; h.sisa = s.sisa; h.deras = Math.hypot(s.vx, s.vy) || K.tarik; h.arah = [s.vx / h.deras, s.vy / h.deras]; if (s.lurus && !(h.lurus > 0)) { h.lurus = .5; }
  if (h.mati && !lahirBaru) { h.hp = 0; h.kabel = []; } if (lahirBaru) { h.mati = 0; h.tanda = 0; h.putar = h.tebas = 0; M.tunda.length = 0; } const n = Math.ceil(maju * 90); for (let q = 0; q < n; q++) Aturan.maju(h, M.gLawan, maju / n, M.t, ang);
  // Bunyi dan percikan kabel lawan dilihat dari paketnya
  for (const k of s.kabel) { const p = M.kabelL.get(k.n); if (p === undefined) Sfx.kabel(keras(i), k.b === null); if (k.kait && p !== 2) { kejadian(i, 'kait', k); if (k.tarik && h.sisa > 0 && h.deras > K.tarik * 1.5) kejadian(i, 'dobel', k); } M.kabelL.set(k.n, k.kait ? 2 : 1); } if (M.kabelL.size > 40) M.kabelL.delete(M.kabelL.keys().next().value);
  M.geser = { x: lama.x - h.x, y: lama.y - h.y }; if (lahirBaru || Math.hypot(M.geser.x, M.geser.y) > 320) M.geser = { x: 0, y: 0 }; if (lahirBaru) { Object.assign(v, h); efekLahir(i); }
}
function lawanMaju(dt, ang) { const i = lawanku(), h = M.H[i], v = M.V[i]; if (!putus()) { const n = Math.max(1, Math.ceil(dt * 120)); for (let q = 0; q < n; q++) Aturan.maju(h, M.gLawan, dt / n, M.t, ang); } const e = Math.exp(-13 * dt); M.geser.x *= e; M.geser.y *= e; const { x, y } = M.geser; Object.assign(v, h); v.x = h.x + x; v.y = h.y + y; }
function pesanMain(m) {
  const i = lawanku(); if (m.t === 'luka') { const d = jepit(Math.round(+m.d) || 0, 0, 1200); M.ack = m.n & 255; if (d && !M.akhir && m.y === M.mati[M.aku]) kena(M.aku, d, ['gesek', 'putar', 'tebas', 'ulti'].includes(m.j) ? m.j : 'tebas', !!m.s); }
  else if (m.t === 'mati') { const n = jepit(m.k | 0, 0, K.menang); if (n > M.mati[i]) { M.mati[i] = n; Object.assign(M.H[i], { mati: 1, hp: 0, kabel: [], ulti: null, sisa: 0 }); Object.assign(M.V[i], { mati: 1, hp: 0, kabel: [], ulti: null }); efekGugur(i, ['gesek', 'putar', 'tebas', 'ulti', 'angkot'].includes(m.j) ? m.j : 'tebas'); } }
  else if (m.t === 'habis') { if (!M.host) tamat(m.m === 1 ? 1 : 0); }
  else if (m.t === 'teh' && (m.i === 0 || m.i === 1)) { M.teh[m.i] = Math.max(M.teh[m.i], +m.w || 0); efekMinum(i, m.i); }
  else if (m.t === 'aksi') { const h = M.H[i]; if (m.j === 'putar') { h.putar = .42; efekPutar(i); } else if (m.j === 'gesek') { h.putar = .42; Panggung.jurus(M.V[i], M.R[i].d, 230, 0, 16, .3); Sfx.putar(keras(i) * .7); } else if (m.j === 'tebas') { h.tebas = .26; if (Number.isFinite(m.a)) h.hadap = m.a; Sfx.tebas(keras(i)); Panggung.jurus(M.V[i], M.R[i].d, 170, h.hadap - .6, 7, .17); } else if (m.j === 'ulti' && Array.isArray(m.u) && m.u.every(Number.isFinite)) { const [x, y, tx, ty] = m.u, d = Math.hypot(tx - x, ty - y) || 1; h.kabel = []; h.sisa = 0; h.putar = .3; M.geser = { x: 0, y: 0 }; h.ulti = { u: Math.min(.12, Net.ping / 2000), x, y, tx, ty, sx: (tx - x) / d, sy: (ty - y) / d }; efekUlti(i); } }
}

// ---------- latihan ----------
function tutor() { const e = $('#tutor'); e.hidden = M.tutor < 0; if (M.tutor < 0) return; const T = Kata.TUTOR, i = M.tutor; e.querySelector('b').textContent = i < T.length ? `${i + 1} dari ${T.length}` : 'Lulus!'; e.querySelector('p').innerHTML = i < T.length ? T[i][Kontrol.laptop ? 1 : 0] : 'Kamu resmi anak kabel. Latihan bebas dulu, atau langsung cari korban.'; }
function tutorSelesai(k) { if (M.tutor !== k) return; M.tutor++; Sfx.ting(); const e = $('#tutor'); e.classList.remove('baru'); void e.offsetWidth; e.classList.add('baru'); tutor(); if (M.tutor === Kata.TUTOR.length && !save.tutor) { save.tutor = 1; simpan(); Sfx.cheer(); } }

// ---------- HUD ----------
function wajahHud() { $$('.pihak').forEach((e, k) => { const i = k ? lawanku() : M.aku; teks(e.querySelector('b'), M.orang[i].name); }); mukaHud(); }
const mukaLama = ['', '']; function mukaHud() { $$('.pihak img').forEach((e, k) => { const i = k ? lawanku() : M.aku, r = M.R[i].raut, s = wajah(i, r, Math.min(3, M.mati[i])); if (mukaLama[k] !== s) { mukaLama[k] = s; e.src = s; } }); }
function teksKombo() { const e = $('#kombo'), n = M.kombo; if (n < 2) return; e.innerHTML = `<b>${Kata.kombo(n)}</b><small>${n} gesekan · ${M.komboD}</small>`; e.classList.remove('muncul'); void e.offsetWidth; e.classList.add('muncul'); Sfx.kombo(n); }
const cd = (id, sisa, penuh) => { const e = $(id), p = sisa > 0 ? Math.ceil(sisa / penuh * 60) / 60 : 0; if (e._p === p) return; e._p = p; e.style.setProperty('--p', p); e.classList.toggle('sibuk', p > 0); const s = e.querySelector('span'); if (s) teks(s, sisa > 0 ? sisa < 1 ? sisa.toFixed(1) : Math.ceil(sisa) : ''); };
let miniJadi = false; const titikMini = (e, p) => { e.style.transform = `translate(${(p.x / Aturan.L * 100).toFixed(1)}cqw,${(p.y / Aturan.T * 100).toFixed(1)}cqh)`; };
function mini(h, b) { const [a, c] = $$('#mini i'); titikMini(a, h); titikMini(c, b); c.hidden = !!b.mati; $$('#mini u').forEach((e, k) => { titikMini(e, Aturan.TEH[k]); e.hidden = M.teh[k] > M.t; }); }
let hudT = 0; function hud(paksa) {
  const h = M.H[M.aku], b = M.V[lawanku()]; cd('#b-putar', h.cdPutar, K.cdPutar); cd('#b-ulti', h.cdUlti, K.cdUlti); $('#b-ulti').classList.toggle('siap', !h.cdUlti && !h.mati && Aturan.bisaKena(b) && Aturan.jarak(h, b) < K.jangkauUlti); panah(b); if (!paksa && performance.now() - hudT < 110) return; hudT = performance.now(); if (!$('#mini').hidden) mini(M.V[M.aku], b); mukaHud(); teks('#skor-a', skor(M.aku)); teks('#skor-b', skor(lawanku())); $$('.pihak').forEach((e, k) => { const q = M.V[k ? lawanku() : M.aku]; e.style.setProperty('--hp', jepit(q.hp / K.hp, 0, 1).toFixed(3)); });
  const p = $('#ping'); p.hidden = M.mode !== 'net'; if (M.mode === 'net') { const v = Net.ping; teks(p.querySelector('span'), v + ' ms'); p.dataset.mutu = putus() || v > 160 ? 'jelek' : v > 80 ? 'lumayan' : 'bagus'; } const u = $('#lahir'), s = h.mati && !M.akhir ? Math.max(0, M.lahir[M.aku] - M.t) : 0; u.hidden = !s; if (s) teks(u, `Bangun lagi ${Math.ceil(s)}`);
}
// Panah di tepi layar menunjuk lawan yang tidak kelihatan
function panah(b) { const e = $('#panah'), [x, y] = Panggung.layar(b.x, b.y - 40), w = innerWidth, h = innerHeight, luar = !b.mati && (x < -10 || x > w + 10 || y < -10 || y > h + 10); e.hidden = !luar; if (!luar) return; const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy, s = Math.min((cx - 44) / Math.abs(dx || 1), (cy - 58) / Math.abs(dy || 1)); let px = cx + dx * s, py = cy + dy * s; if (px > w - 262 && py > h - 244) px = w - 262; if (px < 190 && py > h - 190) py = h - 190; if (px < 170 && py < 150 && !$('#mini').hidden) px = 170; e.style.transform = `translate(${px}px,${py}px)`; e.firstElementChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; }
let toastT = 0; function toast(t) { const e = $('#toast'); teks(e, t); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
const BALON = [null, null]; function balon(i, t, sec = 2.2, emo = false) { const e = $$('.balon')[i]; teks(e, t); e.classList.toggle('emo', emo); e.hidden = false; BALON[i] = performance.now() + sec * 1000; tempatBalon(); if (i !== M.aku && !emo) Sfx.say(i ? 1.1 : .9); } function balonTutup() { $$('.balon').forEach((e, i) => { e.hidden = true; BALON[i] = null; }); }
function tempatBalon() { const n = performance.now(); $$('.balon').forEach((e, i) => { if (!BALON[i]) return; if (n > BALON[i] || !M.on) { e.hidden = true; BALON[i] = null; return; } const [x, y] = Panggung.layar(M.V[i].x, M.V[i].y - 150); e.style.transform = `translate(${jepit(x, 90, innerWidth - 90)}px,${jepit(y, 108, innerHeight - 20)}px) translate(-50%,-100%)`; }); }
function bilangBot(k) { if (M.on && M.mode === 'bot' && !BALON[1]) balon(1, Kata.asal(k)); }
function besar(t, kecil = '') { const e = $('#boom'); e.innerHTML = ''; const b = document.createElement('b'); b.textContent = t; e.append(b); if (kecil) { const s = document.createElement('small'); s.textContent = kecil; e.append(s); } e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

// ---------- putaran waktu ----------
function hitungMundur() { const n = Math.ceil(-M.t); if (n === M.hitung) return; M.hitung = n; if (n > 0 && n <= 3) { besar(n, n === 3 ? `Duluan ${K.menang} tebasan, menang` : ''); Sfx.tick(); } else if (n <= 0 && M.t < .5) { besar(M.mode === 'latih' ? 'Latihan' : 'Sikat!'); Sfx.go(); } }
function langkah(dt) {
  if (M.lambat > 0) { M.lambat -= dt; dt *= .22; } M.t += dt; if (M.mode === 'net') { const kini = (M.host ? performance.now() : Net.jamLawan()) - M.mulaiDi, d = kini / 1000 - M.t; if (M.host || Net.siapJam) M.t += M.akhir ? 0 : Math.abs(d) > .4 ? d : d * .08; } if (M.t < .6) hitungMundur();
  const a0 = Aturan.angkot(M.t, M.seed), ang = a0 && a0.tampil && M.mode !== 'latih' ? a0 : null, gelap = M.mode === 'latih' ? 0 : Aturan.padam(M.t); if (ang && ang.k !== M.angK) { M.angK = ang.k; Sfx.klakson(Aturan.ANGKOT.jenis); } if (gelap && !M.gelap) { Sfx.padam(); toast(({ sawah: 'Mendung lewat!', alas: 'Kabut turun!' }[Aturan.PETA[Aturan.peta].id] || 'Mati lampu!') + ' Cari kilau pedangnya'); } else if (!gelap && M.gelap) Sfx.nyala(); M.gelap = gelap; M.ang = ang;
  const main = M.t >= 0 && !M.akhir;
  for (const i of [0, 1]) {
    if (!setempat(i)) { lawanMaju(dt, ang); continue; } const h = M.H[i]; if (h.mati) { if (main && M.t >= M.lahir[i]) lahirLagi(i); else { Aturan.maju(h, { x: 0, y: 0 }, dt, M.t, ang); continue; } }
    let g = { x: 0, y: 0 }; if (main) { if (i === M.aku) { if (M.antre.length && !h.ulti) for (const a of M.antre.splice(0)) aksi.kabel(a); g = Kontrol.baca(); const r = Kait.gerak && Kait.gerak(h, M.V[1 - i], dt, ang); if (r) { if (Math.hypot(g.x, g.y) < .2) g = r.g; for (const [j, a] of r.aksi) aksi[j](j === 'kabel' ? a : undefined); } M.gAku = g; if (Kontrol.tahan) aksi.tebas(); if (M.tutor === 0) { M.catat.jalan += Aturan.laju(h) * dt; if (M.catat.jalan > 260) tutorSelesai(0); } } else if (M.bot) { const r = Bot.langkah(M.bot, h, M.V[1 - i], dt, M.t, ang, M.teh.map(q => q <= M.t)); g = r.g; for (const [j, a] of r.aksi) if (j === 'kabel') aksi.kabel(a, i); else aksi[j](i); } }
    const n = Math.max(1, Math.ceil(dt * 120)); for (let q = 0; q < n; q++) { Aturan.maju(h, g, dt / n, M.t, ang, (j, k) => kejadian(i, j, k)); if (!main || h.mati) continue; const d = putus() ? 0 : Aturan.gesekan(h, M.V[1 - i]); if (d) { Panggung.jurus(M.V[i], M.R[i].d, 250, 0, 17, .34); Sfx.putar(keras(i) * .8); if (M.mode === 'net') Net.send({ t: 'aksi', j: 'gesek' }); serang(i, d, 'gesek', true); } }
    if (main && !h.mati) Aturan.TEH.forEach((p, k) => { if (M.teh[k] <= M.t && h.hp < K.hp && Aturan.jarak(h, p) < 62) minum(i, k); });
  }
  if (M.mode === 'latih' && !M.H[1].mati && M.H[1].hp < K.hp) M.H[1].hp = Math.min(K.hp, M.H[1].hp + 160 * dt); if (M.komboT > 0 && (M.komboT -= dt) <= 0) M.kombo = 0;
  if (M.mode === 'net') { M.kirim += dt; if (M.kirim >= .0155) { M.kirim = Math.min(.008, M.kirim - .0155); const h = M.H[M.aku]; Net.gerak(h, M.gAku || Kontrol.baca(), Math.max(0, M.t), M.ack, M.mati[M.aku]); } sinyal(); }
  const f = M.V[M.aku]; Panggung.gambar({ H: M.V, R: M.R, aku: M.aku, t: M.t, ang, teh: M.teh.map(q => q <= M.t), bidik: main && !f.mati ? Kontrol.bidik : null, fokus: f.mati ? { x: f.x, y: f.y, zoom: 1.28 } : M.akhir ? { ...f, zoom: 1.12 } : f, padam: gelap, skor: [skor(0), skor(1)], abu: f.mati ? .8 : 0 }, dt); hud(); tempatBalon();
}
function sinyal() { const e = $('#sinyal'); if (M.akhir) { e.hidden = true; return; } const s = (performance.now() - M.dengar) / 1000, p = s > 1.5; if (e.hidden === p) e.hidden = !p; if (!p) return; teks(e.querySelector('small'), `Dianggap kabur dalam ${Math.max(0, Math.ceil(12 - s))} detik`); if (s > 12) { tamat(M.aku, 'kabur'); Net.close(); } }
// Kalau aku yang baru kembali dari aplikasi lain, jangan langsung menuduh lawan putus
document.addEventListener('visibilitychange', () => { if (!document.hidden) { M.dengar = Math.max(M.dengar, performance.now() - 200); lalu = performance.now(); } });
let lalu = performance.now(), kosong = 0; function bingkai(n) { requestAnimationFrame(bingkai); const dt = jepit((n - lalu) / 1000, 0, .05); if (dt <= 0) return; lalu = n; if (M.on) { if (!diam()) langkah(dt); } else if (!document.hidden && !document.documentElement.classList.contains('tegak') && (kosong += dt) > .03) { Menu.pajangan(kosong); kosong = 0; } }
