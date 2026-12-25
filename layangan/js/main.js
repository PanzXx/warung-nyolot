// Jalannya pertandingan: simpanan, ronde, kendali, HUD, dan omongan. Menu dan room ada di menu.js.
// Keadaan resmi (M.S) sama di kedua HP: indeks 0 = pembuat room. Di layar, aku selalu di kiri, jadi untuk tamu semuanya dicerminkan lewat lokal*().
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], jepit = (v, a, b) => Math.max(a, Math.min(b, v)), pilihAcak = a => a[Math.floor(Math.random() * a.length)];
const KUNCI = 'layangan-nyolot', DETIK = [10, 15, 25], ikon = n => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`, teks = (q, t) => { const e = typeof q === 'string' ? $(q) : q; if (e.textContent !== String(t)) e.textContent = t; };
const Kait = {}; // titik sambung untuk pelengkap

const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), muka: 'kasual', kulit: 'klasik', benang: 'putih', owned: ['karung', 'klasik', 'putih'], cash: 0, mute: false, mus: .5, sfx: .9, sec: 15, tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, putusin: 0, lepas: 0, pohon: 0 }, rec: {} };
try {
  const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'), lain = ['penalti-nyolot', 'catur-nyolot', 'tembus-tembok'].map(k => JSON.parse(localStorage.getItem(k) || '{}').name).find(n => typeof n === 'string' && n.trim());
  const n = typeof d.name === 'string' ? d.name : lain; if (typeof n === 'string' && n.trim()) save.name = n.slice(0, 14); if (Muka.daftar.some(a => a.id === d.muka)) save.muka = d.muka;
  if (Array.isArray(d.owned)) save.owned = [...new Set([...save.owned, ...d.owned.filter(i => Kulit.DAFTAR.some(k => k.id === i) || Kulit.BENANG.some(k => k.id === i))])]; if (save.owned.includes(d.kulit) && Kulit.DAFTAR.some(k => k.id === d.kulit)) save.kulit = d.kulit; if (save.owned.includes(d.benang) && Kulit.BENANG.some(k => k.id === d.benang)) save.benang = d.benang;
  if (Number.isFinite(d.cash)) save.cash = Math.max(0, Math.floor(d.cash)); save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (DETIK.includes(d.sec)) save.sec = d.sec; save.tutor = jepit(d.tutor | 0, 0, 3);
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in save.stat) save.stat[k] = Math.max(0, d.stat[k] | 0);
  if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }

// ---------- keadaan ----------
const M = { on: false, mode: '', aku: 0, seed: 0, sec: 15, duel: 0, skor: [0, 0], S: null, log: [], hist: [], masuk: {}, fase: '', my: { g: 'naik', t: 55, lock: false }, its: null, sisa: 0, klaim: ['', ''], jujur: [3, 5], akhir: null };
let lawan = { name: 'Lawan', muka: 'bapak', kulit: 'karung', benang: 'putih', id: '' }, gaya = 'defensif', tunggu = [];
const namaDi = i => i ? lawan.name : save.name, mukaDi = i => i ? lawan.muka : save.muka, nanti = (ms, f) => { const id = setTimeout(() => { tunggu = tunggu.filter(x => x !== id); f(); }, ms); tunggu.push(id); return id; }, batalkan = () => { tunggu.forEach(clearTimeout); tunggu = []; };
const balikG = g => g === 'kiri' ? 'kanan' : g === 'kanan' ? 'kiri' : g, tukar = a => M.aku ? [a[1], a[0]] : a.slice(), arah = () => M.aku ? -1 : 1;
const lokalS = S => ({ ...S, pem: tukar(S.pem) }), lokalCuaca = w => ({ angin: w.angin * arah(), acara: w.acara }), resmi = p => ({ g: M.aku ? balikG(p.g) : p.g, t: p.t }), lokalInfo = I => { const o = { ...I, angin: I.angin * arah(), c: tukar(I.c).map(q => ({ g: M.aku ? balikG(q.g) : q.g, t: q.t })), unggul: I.unggul < 0 ? -1 : M.aku ? 1 - I.unggul : I.unggul }; for (const k of ['kena', 'aus', 'burung', 'sendiri', 'nyangkut', 'putus']) o[k] = tukar(I[k]); return o; };
const lokalMenang = m => m < 0 ? -1 : m === M.aku ? 0 : 1, skorKu = () => tukar(M.skor), diam = () => M.mode === 'bot' && (document.documentElement.classList.contains('tegak') || !$('#jeda').hidden || document.hidden || !!document.querySelector('dialog[open]'));

// Terapkan satu ronde ke keadaan resmi. Dipakai waktu main dan waktu menyusun ulang dari catatan (sambung ulang)
function terapkan(pasang) {
  const awal = M.S, o = Aturan.ronde(awal, pasang); M.log.push(pasang); M.S = o.S; let tamat = false; if (o.S.hasil) { const m = o.S.hasil.menang; if (m >= 0) M.skor[m]++; M.duel++; tamat = M.skor[0] >= Aturan.MENANG || M.skor[1] >= Aturan.MENANG || M.duel >= Aturan.MAKS_DUEL; if (!tamat) M.S = Aturan.baru(M.seed, M.duel); } return { ...o, awal, tamat };
}
function mulai(st, log = []) {
  batalkan(); Ejek.hide(); fotoTutup(); Object.assign(M, { on: true, seed: st.seed, sec: st.sec, duel: 0, skor: [0, 0], log: [], hist: [], masuk: {}, klaim: ['', ''], jujur: [3, 5], akhir: null, gone: false, hilang: 0, nyasar: null, terakhir: null, catat: { kena: 0, sendiri: 0, ronde: 0 } }); M.S = Aturan.baru(M.seed, 0); let tamat = false; for (const p of log) if (!tamat) tamat = terapkan(p).tamat;
  $('#menu').hidden = $('#hasil').hidden = true; $('#hud').hidden = false; $('#jeda').hidden = $('#chat').hidden = true; for (const i of [0, 1]) Langit.pasang(i, { muka: mukaDi(i), kulit: i ? lawan.kulit : save.kulit, benang: i ? lawan.benang : save.benang, tampil: true }); Sfx.scene(.55);
  if (tamat) { selesai(); return; } M.my.t = 55; M.my.g = 'naik'; duelBaru();
}
function duelBaru() {
  M.fase = 'jeda'; const L = lokalS(M.S), w = lokalCuaca(Aturan.cuaca(M.S.seed, M.S.n)); Langit.cuaca(w.angin, M.S.n / (Aturan.RONDE - 1)); Langit.segarkan(L); benjol(); Sfx.go(); layarBenang(L); hud(); const [a, b] = skorKu();
  kabar(M.duel ? `Duel ${M.duel + 1}` : 'Adu layangan!', M.duel ? a === b ? `Skor ${a}-${b}. Yang ini jangan sampai lepas.` : `Skor ${a}-${b}` : `Dua duel duluan yang menang. Lawan ${lawan.name}.`, 'gede'); nanti(1900, rondeBaru);
}
const benjol = () => { const [a, b] = skorKu(); Langit.pasang(0, { benjol: Math.min(3, b) }); Langit.pasang(1, { benjol: Math.min(3, a) }); };

// ---------- satu ronde ----------
function rondeBaru() {
  if (!M.on || M.akhir) return; const n = M.log.length, L = lokalS(M.S), w = lokalCuaca(Aturan.cuaca(M.S.seed, M.S.n)); M.fase = 'pilih'; M.L = L; M.w = w; M.its = null; M.sisa = M.sec; M.bilang = false; M.klaim = ['', '']; M.my.lock = false; M.omong = false; fotoTutup(); Langit.cuaca(w.angin, M.S.n / (Aturan.RONDE - 1));
  for (const i of [0, 1]) Langit.pasang(i, { loncat: 0 }); raut(); hud(); acara(w.acara); if (L.pem[0].h === 0 && M.my.g === 'sambar') M.my.g = 'naik'; tutupGertak();
  if (L.pem[0].nyangkut) { M.my.lock = true; kendali(false); kabar('Layanganmu nyangkut!', 'Ronde ini habis buat nyabut dari pohon.', 'rugi'); kirimKunci(n, { g: 'naik', t: 10 }); } else { kendali(true); segarKendali(); }
  if (M.mode === 'bot') { M.omongBot = null; nanti(900 + Math.random() * 1800, () => { if (M.fase !== 'pilih' || L.pem[1].nyangkut) return; M.siapBot = Bot.pilih(M.S, 1 - M.aku, gaya, M.hist, '', .6); const o = Bot.gertak(gaya, resmi(M.siapBot)); if (o) o.klaim ? gertakLawan(o.klaim) : balon(1, o.teks); }); if (L.pem[0].nyangkut) nanti(1500, giliranBot); }
  if (M.masuk[n]) { M.its = M.masuk[n]; delete M.masuk[n]; } if (save.tutor < 3 && M.mode === 'bot') tutor(); else $('#tip').hidden = true; cekAdu();
}
const kirimKunci = (k, p) => { if (M.mode === 'net') { const q = resmi(p); Net.send({ t: 'lock', k, g: q.g, kuat: q.t }); } }; // 't' sudah dipakai untuk jenis pesan
function kunci() {
  if (M.fase !== 'pilih' || M.my.lock) return; M.my.lock = true; tutupGertak(); Sfx.boing(1.200); if (navigator.vibrate) navigator.vibrate(18); $('#kendali').classList.add('kunci'); $('#tip').hidden = true; $$('.sorot').forEach(e => e.classList.remove('sorot')); if (save.tutor === 2) { save.tutor = 3; simpan(); }
  kirimKunci(M.log.length, M.my); if (M.mode === 'bot') nanti(350, giliranBot); if (!M.its) kabar(`Nunggu ${lawan.name}...`, 'Pilihanmu sudah dikunci.'); cekAdu();
}
// Bot memilih setelah pemain mengunci, tapi hanya diberi tahu omongan pemain, bukan pilihannya. Kalau Ujang sudah terlanjur ngomong, langkahnya tetap yang tadi
function giliranBot() { if (M.fase !== 'pilih' || M.its) return; const jujur = M.jujur[0] / M.jujur[1]; M.its = M.klaim[1] && M.siapBot ? M.siapBot : Bot.pilih(M.S, 1 - M.aku, gaya, M.hist, M.klaim[0], jujur); if (Kait.bot) M.its = Kait.bot(M.its) || M.its; M.siapBot = null; cekAdu(); }
function cekAdu() { if (M.fase === 'pilih' && M.my.lock && M.its) { M.fase = 'adegan'; nanti(260, adu); } else if (M.fase === 'pilih' && M.its && M.mode === 'net') toast(`${lawan.name} sudah narik`); }

function adu() {
  const aku = resmi(M.my), pasang = M.aku ? [M.its, aku] : [aku, M.its], o = terapkan(pasang), I = lokalInfo(o.info), awal = lokalS(o.awal), sesudah = lokalS(o.S), seed = o.awal.seed, sisa = awal.pem.map(p => p.benang); M.catat.ronde++; M.hist.push({ g: M.my.g, t: M.my.t, h: awal.pem[0].h }); if (M.hist.length > 24) M.hist.shift();
  const jujur = [0, 1].map(i => M.klaim[i] ? Aturan.kelas(I.c[i].g) === M.klaim[i] : null); if (jujur[0] !== null) { M.jujur[1]++; if (jujur[0]) M.jujur[0]++; }
  $('#kendali').classList.add('pergi'); $('#kabar').hidden = true; $('#acara').hidden = true; balonTutup(); for (const i of [0, 1]) kartu(i, I.c[i]); Sfx.scene(.8);
  const pukul = [0, 1].map(i => I.kena[i] - (I.burung[i] ? 10 : 0) - (I.nyangkut[i] ? 8 : 0) + I.aus[i]), kurang = (i, v, c) => { if (v <= 0) return; sisa[i] = Math.max(0, sisa[i] - v); Langit.tulisAngka(i, '-' + v, c); Langit.pasang(i, { sisa: sisa[i] }); batang(i, sisa[i]); }, nyasar = [0, 1].map(i => Nyasar.pilih(seed, M.aku ? 1 - i : i));
  const lepasKu = I.putus[0], lepasDia = I.putus[1]; if (lepasKu) { save.stat.lepas++; M.nyasar = nyasar[0]; } if (lepasDia && !I.sendiri[1]) save.stat.putusin++; if (I.nyangkut[0]) save.stat.pohon++;
  const sinyal = (s, d) => {
    if (s === 'balik') { Sfx.angin(); kabar('Angin balik arah!', 'Yang tadi searah, sekarang melawan.', 'gede'); layarAngin(I.angin); } else if (s === 'ayun') Sfx.whoosh(); else if (s === 'gesek') Sfx.gesek();
    else if (s === 'kena') { for (const i of [0, 1]) kurang(i, pukul[i]); if (Math.max(...pukul) > 14) Sfx.bonk(); hasilRonde(I, pukul, jujur); }
    else if (s === 'mentok') { Langit.pasang(d, { raut: 'panik' }); balon(d, d ? 'Eh... eh... EH!' : 'Kretek... kretek...'); Sfx.low(); }
    else if (s === 'putus') { sisa[d] = 0; for (const i of [0, 1]) $('#p' + i + ' .foto i').innerHTML = Muka.face(mukaDi(i), I.putus[i] ? 'nangis' : 'sombong', Math.min(3, lokalMenang(o.S.hasil.menang) === 1 - i ? tukar(M.skor)[1 - i] : 0)); batang(d, 0); Sfx.tas(); d ? Sfx.cheer() : Sfx.scream(); if (navigator.vibrate) navigator.vibrate(d ? 40 : [60, 40, 140]); $('#kartu0').hidden = $('#kartu1').hidden = true; balonTutup(); kabar(I.sendiri[d] ? (d ? `${lawan.name} putus sendiri!` : 'Benangmu putus sendiri!') : d ? 'PUTUS! Layangannya lepas' : 'Layanganmu putus!', '', 'gede ' + (d ? 'untung' : 'rugi')); }
    else if (s === 'nyasar') { $('#kabar').hidden = true; foto(d, nyasar); ejekDuel(o, I, seed); }
    else if (s === 'burung') { Sfx.burung(); $('#kartu0').hidden = $('#kartu1').hidden = true; } else if (s === 'patuk') { kurang(d, 10); Sfx.yelp(); balon(1 - d, Kata.asal('burung')); kabar(d ? `${lawan.name} dipatuk burung` : 'Layanganmu dipatuk burung', 'Yang paling tinggi yang kena.', d ? 'untung' : 'rugi'); }
    else if (s === 'nyangkut') { kurang(d, 8); Sfx.daun(); balon(1 - d, Kata.asal('pohon')); kabar(d ? `${lawan.name} nyangkut pohon!` : 'Nyangkut pohon!', d ? 'Ronde depan dia cuma bisa nyabut. Hajar!' : 'Ronde depan kamu cuma bisa nyabut.', d ? 'untung' : 'rugi'); } else if (s === 'cabut') { Sfx.daun(); } else if (s === 'turun') { Sfx.angin(); }
    else if (s === 'selesai') lanjut(o, I, seed);
  };
  M.ejekSampai = 0; Langit.main({ info: I, sesudah, nyasar, sinyal });
}
const JURUS = { naik: 'Naik', sambar: 'Sambar', sabet: 'Sabet', cabut: 'Nyabut' };
function hasilRonde(I, pukul, jujur) {
  $('#kartu0').hidden = $('#kartu1').hidden = true; const [a, b] = I.c.map(q => Aturan.kelas(q.g)), u = I.unggul; let judul = u < 0 ? a === 'cabut' || b === 'cabut' ? a === b ? 'Dua-duanya sibuk nyabut' : a === 'cabut' ? 'Kamu dihajar waktu nyabut' : 'Dihajar waktu nyangkut!' : a === b ? `Sama-sama ${JURUS[a].toLowerCase()}` : 'Saling gesek' : `${JURUS[u ? b : a]} motong ${JURUS[u ? a : b]}!`;
  kabar(judul, `Benangmu -${pukul[0]}, benang ${lawan.name} -${pukul[1]}`, 'gede ' + (u === 0 || u < 0 && pukul[1] > pukul[0] + 4 ? 'untung' : u === 1 || u < 0 && pukul[0] > pukul[1] + 4 ? 'rugi' : ''));
  if (I.putus[0] || I.putus[1]) return; if (u >= 0) { const bohong = jujur[u] === false; if (Math.random() < .75) nanti(250, () => balon(u, bohong ? Kata.asal('bohong') : Kata.asal('potong'))); if (Math.random() < .4) nanti(900, () => balon(1 - u, Kata.asal('aduh'))); u ? Sfx.ooh() : Sfx.yes(); }
}
// Ejekan besar di akhir duel, tampil bersamaan dengan foto tempat layangannya nyasar
function ejekDuel(o, I, seed, penuh) {
  const h = o.S.hasil, m = lokalMenang(h.menang), k = 1 - m; let jenis = h.menang < 0 ? 'seri' : h.sebab === 'magrib' ? 'magrib' : h.sebab === 'sendiri' ? 'sendiri' : 'putus'; const sisaMenang = m < 0 ? 0 : lokalS(o.S).pem[m].benang; if (jenis === 'sendiri' && sisaMenang <= 40) jenis = 'nyolot';
  const t = Kata.ambil(jenis, seed, 7, m < 0 ? '' : namaDi(k), sisaMenang), bad = m === 1; M.ejekSampai = performance.now() + Ejek.time(t, bad) * 1000 + 250; Ejek.show(t, { who: m < 0 ? 'Wasit kampung' : namaDi(m), face: Muka.face(m < 0 ? 'hansip' : mukaDi(m), 'sombong'), bad, at: penuh ? '' : 'bawah' }); Sfx.meme(Kata.gag(jenis, seed, 7)); if (jenis === 'nyolot' || jenis === 'sendiri') nanti(1300, () => Sfx.frog(.7));
}
function lanjut(o, I, seed) {
  if (!M.on || M.akhir) return; $('#kartu0').hidden = $('#kartu1').hidden = true; if (!o.S.hasil) { $('#kabar').hidden = true; rondeBaru(); return; }
  M.terakhir = o.S.hasil; const berikut = () => { if (!M.on || M.akhir) return; fotoTutup(); balonTutup(); if (o.tamat) selesai(); else duelBaru(); }; hud(true);
  if (o.S.hasil.sebab === 'magrib') { Sfx.bedug(); const m = lokalMenang(o.S.hasil.menang), p = lokalS(o.S).pem; Langit.pasang(0, { raut: m === 0 ? 'sombong' : 'nangis', loncat: m === 0 ? 1 : 0 }); Langit.pasang(1, { raut: m === 1 ? 'sombong' : 'nangis', loncat: m === 1 ? 1 : 0 }); kabar('MAGRIB! Waktu habis', `Sisa benang: kamu ${p[0].benang}%, ${lawan.name} ${p[1].benang}%`, 'gede ' + (m === 0 ? 'untung' : m === 1 ? 'rugi' : '')); nanti(2300, () => { $('#kabar').hidden = true; ejekDuel(o, I, seed, true); nanti(M.ejekSampai - performance.now(), berikut); }); }
  else nanti(Math.max(200, M.ejekSampai - performance.now()), berikut);
}

// ---------- akhir ----------
function selesai(paksa) {
  if (M.akhir) return; batalkan(); M.fase = 'akhir'; fotoTutup(); $('#kendali').hidden = true; $('#kabar').hidden = $('#acara').hidden = $('#tip').hidden = $('#kartu0').hidden = $('#kartu1').hidden = true; tutupGertak(); const [a, b] = skorKu(), m = paksa ? paksa.menang : a === b ? -1 : a > b ? 0 : 1; M.akhir = { menang: m, sebab: paksa ? paksa.sebab : '' };
  const net = M.mode === 'net', hadiah = Kait.hadiah && Kait.hadiah(m), dasar = m === 0 ? net ? 60 : Bot.LV[gaya].hadiah : m < 0 ? 15 : net ? 20 : 10, dapat = paksa && !M.log.length ? 0 : hadiah || dasar; save.cash += dapat; save.stat.main++; if (m === 0) save.stat.menang++;
  if (net && lawan.id && m >= 0) { const r = save.rec[lawan.id] || { w: 0, l: 0 }; save.rec[lawan.id] = { name: lawan.name, w: r.w + (m === 0), l: r.l + (m === 1), at: Date.now() }; } simpan(); if (typeof Sosial !== 'undefined' && !(paksa && !net && !M.log.length)) Sosial.hasil({ menang: m < 0 ? -1 : m ? 0 : 1, lawan: net ? 'net' : 'bot', dari: Bot.LV, level: gaya, uid: lawan.uid }); Sfx.scene(1); m === 0 ? Sfx.win() : m > 0 ? (Sfx.lose(), nanti(900, () => Sfx.frog(.7))) : Sfx.womp(); if (m === 0) { Langit.pesta(); nanti(700, Langit.pesta); } nanti(350, () => Menu.hasil(m, dapat));
}
const kaburKah = () => { if (M.mode === 'net' && M.on && !M.akhir && typeof Sosial !== 'undefined') Sosial.kabur(lawan.uid); };
function keluar() { kaburKah(); if (M.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 150); } batalkan(); Ejek.hide(); M.on = false; M.mode = M.fase = ''; M.akhir = null; for (const q of ['#hud', '#kendali', '#kabar', '#acara', '#tip', '#jeda', '#chat', '#hasil', '#kartu0', '#kartu1']) $(q).hidden = true; tutupGertak(); fotoTutup(); balonTutup(); Sfx.hush(); Sfx.scene(1); Menu.buka('utama'); }

// ---------- jam ----------
let detak = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(1.500, (now - detak) / 1000); detak = now; Langit.beku = M.mode === 'bot' && document.documentElement.classList.contains('tegak'); if (!M.on || M.akhir) return;
  if (M.mode === 'net') { const putus = !Net.live || M.gone || Net.quiet() > 8; M.hilang = putus ? M.hilang + dt : 0; if (putus && M.hilang > 3 && M.fase === 'pilih') kabar(`${lawan.name} hilang dari genteng`, `Ditunggu ${Math.max(0, Math.ceil(45 - M.hilang))} detik lagi`); if (M.hilang > 45) { selesai({ menang: 0, sebab: 'kabur' }); Net.close(); return; } }
  if (M.fase !== 'pilih' || M.my.lock || diam() || M.mode === 'bot' && save.tutor < 3 || Kait.waktu && Kait.waktu()) return; const lama = Math.ceil(M.sisa); M.sisa -= dt; const kini = Math.ceil(M.sisa); $('#tarik').style.setProperty('--s', 283 * (1 - jepit(M.sisa / M.sec, 0, 1))); teks('#tarik span', Math.max(0, kini)); $('#kendali').classList.toggle('mepet', M.sisa < 5); if (kini !== lama && kini <= 5 && kini > 0) Sfx.low(); if (!M.omong && M.sisa < M.sec * .4) { M.omong = true; if (M.mode === 'bot') balon(1, Kata.asal('mikir')); } if (M.sisa <= 0) kunci();
}, 100);

// ---------- HUD ----------
function layarBenang(L) { for (const i of [0, 1]) { batang(i, L.pem[i].benang); Langit.pasang(i, { sisa: L.pem[i].benang }); } }
function batang(i, v) { const e = $('#p' + i), s = `scaleX(${v / 100})`; e.querySelector('.benang i').style.transform = e.querySelector('.benang u').style.transform = s; e.querySelector('.benang').style.setProperty('--w', v > 55 ? '#58c654' : v > 25 ? '#ffae2b' : '#f0453a'); e.querySelector('.benang').setAttribute('aria-valuenow', v); teks(e.querySelector('.benang span'), v > 0 ? Math.round(v) + '%' : 'PUTUS'); e.classList.toggle('gawat', v > 0 && v <= 25); }
const KITE = '<svg viewBox="0 0 17 20"><path d="M8.500 1.500 15.500 8 8.500 18.500 1.500 8z"/></svg>';
function hud(skorSaja) {
  const L = lokalS(M.S), skor = skorKu(); for (const i of [0, 1]) { const e = $('#p' + i); teks(e.querySelector('.ket>b'), namaDi(i)); const m = e.querySelector('.menang'); m.innerHTML = Array.from({ length: Aturan.MENANG }, () => KITE).join(''); [...m.children].forEach((x, k) => x.classList.toggle('ya', k < skor[i])); m.setAttribute('aria-label', `Menang ${skor[i]} duel`); if (skorSaja) continue; batang(i, L.pem[i].benang); const t = e.querySelector('.tinggi'); t.classList.toggle('pohon', L.pem[i].nyangkut); t.innerHTML = L.pem[i].nyangkut ? 'Nyangkut!' : [0, 1, 2].map(h => `<i class="${h <= L.pem[i].h ? 'ya' : ''}"></i>`).join(''); t.setAttribute('aria-label', 'Tinggi ' + (L.pem[i].h + 1) + ' dari 3'); }
  if (skorSaja) return; teks('#ronde', `Ronde ${M.S.n + 1}/${Aturan.RONDE}`); layarAngin(lokalCuaca(Aturan.cuaca(M.S.seed, M.S.n)).angin); raut();
}
function layarAngin(a) { const e = $('#angin'), k = Math.abs(a), s = a < 0 ? -1 : 1; e.querySelector('path').setAttribute('d', k ? k > 1 ? 'M2 11h30V2l22 15-22 15v-9H2z' : 'M12 12h22V4l18 13-18 13v-8H12z' : 'M22 17a10 10 0 1 0 20 0 10 10 0 1 0-20 0z'); e.querySelector('svg').style.scale = s + ' 1'; teks(e.querySelector('b'), k ? (k > 1 ? 'Kencang ' : 'Sepoi ') + (a < 0 ? 'ke kiri' : 'ke kanan') : 'Angin diam'); e.classList.toggle('kencang', k > 1); }
function raut() { const L = lokalS(M.S), skor = skorKu(); for (const i of [0, 1]) { const a = L.pem[i], b = L.pem[1 - i], r = a.nyangkut || a.benang <= 25 ? 'panik' : a.benang - b.benang > 22 ? 'sombong' : 'biasa'; Langit.pasang(i, { raut: r }); $('#p' + i + ' .foto i').innerHTML = Muka.face(mukaDi(i), r, Math.min(3, skor[1 - i])); } }
function acara(n) { const e = $('#acara'); e.hidden = true; if (!n) return; void e.offsetWidth; const [a, b] = Kata.ACARA[n]; e.querySelector('use').setAttribute('href', '#i-' + ({ burung: 'burung', labil: 'angin', turun: 'turun' })[n]); teks(e.querySelector('b'), a); teks(e.querySelector('small'), b); e.hidden = false; Sfx.ting(); }
function kabar(judul, isi = '', kelas = '') { const e = $('#kabar'); if (kelas) { e.hidden = true; void e.offsetWidth; } e.className = kelas; e.textContent = ''; const b = document.createElement('b'); b.textContent = judul; e.append(b); if (isi) e.append(isi); e.hidden = false; }
function letak(e, i) { const p = Langit.posisi(i); e.style.setProperty('--x', p.x + 'px'); e.style.setProperty('--y', p.y + 'px'); }
function kartu(i, q) { const e = $('#kartu' + i), k = Aturan.kelas(q.g); e.className = 'kartu ' + k; e.innerHTML = q.g === 'cabut' ? ikon('gunting') + '<span>Nyabut</span>' : ikon(q.g) + `<span>${Aturan.NAMA[q.g]}</span><small>${q.t}%</small>`; letak(e, i); e.hidden = false; Sfx.pop(); }
const balonT = [0, 0]; function balon(i, t, { emo, gertak, sec = 2.400 } = {}) { const e = $('#balon' + i); e.hidden = true; void e.offsetWidth; e.className = 'balon' + (emo ? ' emo' : '') + (gertak ? ' gertak' : ''); e.textContent = t; letak(e, i); e.hidden = false; clearTimeout(balonT[i]); balonT[i] = setTimeout(() => { e.hidden = true; }, sec * 1000); if (!emo) Sfx.say(i ? .85 : 1.080); }
function balonTutup() { $('#balon0').hidden = $('#balon1').hidden = true; }
// Foto tempat terakhir layangannya terlihat, tampil di atas pita ejekan
let fotoT = 0; function fotoTutup() { clearInterval(fotoT); $('#foto').hidden = true; $('#angin').hidden = false; }
function foto(siapa, tempat) { const F = $('#foto'); F.textContent = ''; const L = siapa.map(i => { const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'), n = Nyasar.TEMPAT[tempat[i]].nama; c.width = 400; c.height = 300; t.textContent = n[0].toUpperCase() + n.slice(1); f.append(c, t); F.append(f); return [c.getContext('2d'), tempat[i], i ? lawan.kulit : save.kulit]; }), gambar = () => L.forEach(([g, n, k]) => Nyasar.gambar(g, n, k, 0, 0, 400, performance.now() / 1000)); clearInterval(fotoT); gambar(); fotoT = setInterval(gambar, 50); $('#angin').hidden = true; F.hidden = false; }
let toastT = 0; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('ada'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('ada'), 2200); }

// ---------- kendali ----------
function kendali(ada) { const e = $('#kendali'); e.hidden = false; e.classList.remove('kunci', 'mepet'); e.classList.toggle('pergi', !ada); $('#tarik').style.setProperty('--s', 0); teks('#tarik span', M.sec); $('#gertak').disabled = false; }
const BEDA = { naik: ['Sambar', 'Sabet'], sambar: ['Sabet', 'Naik'], sabet: ['Naik', 'Sambar'] };
function segarKendali() {
  if (!M.L) return; const p = M.L.pem[0], g = M.my.g, t = M.my.t, batas = Aturan.batas(p, M.w.angin, g), ris = Aturan.risiko(p, M.w.angin, g, t), k = Aturan.kelas(g), [menang, kalah] = BEDA[k]; $('#arah').classList.add('ada'); $$('#arah .g').forEach(b => b.setAttribute('aria-checked', b.dataset.g === g));
  const T = $('#tegang'); T.style.setProperty('--aman', batas + '%'); T.style.setProperty('--t', t + '%'); T.classList.toggle('bahaya', ris > 0); teks(T.querySelector('b'), t); T.setAttribute('aria-valuenow', t); T.setAttribute('aria-valuetext', ris ? `${t} persen, ${ris} persen kemungkinan putus` : `${t} persen, aman`); Langit.tegang(0, t);
  if (M.my.lock) return; const e = $('#kabar'), chip = n => `<span class="chip2 g2${n.toLowerCase()}">${n}</span>`; let sebab = ''; if (k === 'sabet' && M.w.angin) { const d = (g === 'kanan' ? 1 : -1) * M.w.angin; sebab = d > 0 ? `Searah angin, sakitnya +${d * 12}%. ` : 'Melawan angin, gampang putus. '; } else if (g === 'sambar' && p.h === 0) sebab = '<span class="awas">Terlalu rendah, bisa nyangkut pohon! </span>'; else if (g !== 'naik' && M.w.acara === 'turun' && p.h === 0) sebab = '<span class="awas">Angin turun, bisa nyangkut pohon! </span>'; else if (M.L.pem[1].nyangkut) sebab = 'Lawan nyangkut, hajar aja! ';
  e.className = ''; e.innerHTML = `<div>${chip(menang === 'Sambar' ? 'Naik' : menang === 'Sabet' ? 'Sambar' : 'Sabet')} motong ${chip(menang)} tapi kalah sama ${chip(kalah)}</div><div>${sebab}${ris ? `<span class="awas">Kelewat garis hijau: ${ris}% putus sendiri</span>` : `Tarikan aman sampai ${batas}%`}</div>`; e.hidden = false;
}
function pilih(g) { if (M.fase !== 'pilih' || M.my.lock || !Aturan.GERAK.includes(g)) return; M.my.g = g; Sfx.click(); segarKendali(); if (save.tutor === 0 && M.mode === 'bot') { save.tutor = 1; tutor(); } }
function setTegang(t) { if (M.fase !== 'pilih' || M.my.lock) return; t = Math.round(jepit(t, 10, 100)); if (t === M.my.t) return; const lama = M.my.t; M.my.t = t; if (Math.floor(t / 5) !== Math.floor(lama / 5)) Sfx.tick(); segarKendali(); }
$$('#arah .g').forEach(b => { b.onpointerdown = e => { e.preventDefault(); pilih(b.dataset.g); }; b.onclick = () => pilih(b.dataset.g); });
{ const T = $('#tegang'); let pegang = false; const baca = e => { const r = T.querySelector('.rel').getBoundingClientRect(); setTegang((r.bottom - e.clientY) / r.height * 100); }; T.onpointerdown = e => { pegang = true; T.setPointerCapture(e.pointerId); baca(e); }; T.onpointermove = e => { if (pegang) baca(e); }; T.onpointerup = T.onpointercancel = () => { if (pegang && save.tutor === 1 && M.mode === 'bot') { save.tutor = 2; tutor(); } pegang = false; }; addEventListener('wheel', e => { if (M.on && M.fase === 'pilih' && $('#chat').hidden) setTegang(M.my.t - Math.sign(e.deltaY) * 3); }, { passive: true }); }
$('#tarik').onclick = kunci;
// Geser di langit juga bisa untuk memilih arah
{ const c = $('#langit'); let a = null; c.onpointerdown = e => { a = [e.clientX, e.clientY]; if (!$('#gertakan').hidden) tutupGertak(); }; c.onpointerup = e => { if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a = null; if (Math.hypot(dx, dy) < 34) return; pilih(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'kiri' : 'kanan' : dy < 0 ? 'naik' : 'sambar'); }; }
addEventListener('keydown', e => { if (!M.on || M.akhir || /INPUT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') { $('#jeda').hidden ? Menu.jeda() : Menu.jedaTutup(); return; } if (!$('#jeda').hidden || !$('#chat').hidden) return; const g = { ArrowUp: 'naik', ArrowDown: 'sambar', ArrowLeft: 'kiri', ArrowRight: 'kanan' }[e.key]; if (g) { e.preventDefault(); if (document.activeElement === $('#tegang') && (g === 'naik' || g === 'sambar')) setTegang(M.my.t + (g === 'naik' ? 2 : -2)); else pilih(g); } else if (e.key === 'w' || e.key === 'W' || e.key === '+') setTegang(M.my.t + 3); else if (e.key === 's' || e.key === 'S' || e.key === '-') setTegang(M.my.t - 3); else if ((e.key === ' ' || e.key === 'Enter') && !/BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); kunci(); } });

// ---------- gertak ----------
for (const [k, t] of Object.entries(Kata.GERTAK)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn krem kecil'; b.textContent = t; b.onclick = () => { if (M.fase !== 'pilih' || M.my.lock || M.klaim[0]) return; M.klaim[0] = k; tutupGertak(); $('#gertak').disabled = true; balon(0, t, { gertak: true, sec: 5 }); if (M.mode === 'net') Net.send({ t: 'gertak', k: M.log.length, j: k }); }; $('#gertakan').append(b); }
function tutupGertak() { $('#gertakan').hidden = true; $('#gertak').setAttribute('aria-expanded', 'false'); }
$('#gertak').onclick = () => { const o = $('#gertakan').hidden; $('#gertakan').hidden = !o; $('#gertak').setAttribute('aria-expanded', o); };
function gertakLawan(k) { M.klaim[1] = k; balon(1, Kata.GERTAK[k], { gertak: true, sec: 6 }); }

// ---------- petunjuk pertama kali ----------
function tutor() {
  const L = [['#arah', 'Pilih arah tarikan', 'Naik, Sambar, atau Sabet kiri dan kanan.'], ['#tegang', 'Atur ketegangan benang', 'Makin tinggi makin tajam. Lewat garis hijau bisa putus sendiri.'], ['#tarik', 'Tekan TARIK!', 'Kalian narik barengan, jadi tebak dulu langkah lawan.']][save.tutor]; $$('.sorot').forEach(e => e.classList.remove('sorot')); simpan(); const tip = $('#tip'); if (!L || M.fase !== 'pilih') { tip.hidden = true; return; }
  const e = $(L[0]), r = e.getBoundingClientRect(); e.classList.add('sorot'); tip.innerHTML = ''; const b = document.createElement('b'); b.textContent = L[1]; tip.append(b, L[2]); tip.hidden = false; const w = tip.offsetWidth, x = jepit(r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10); tip.style.left = x + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 20) + 'px'; tip.style.setProperty('--p2', jepit(r.left + r.width / 2 - x, 24, w - 24) + 'px');
}
