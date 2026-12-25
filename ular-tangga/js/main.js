// Jalannya pertandingan: simpanan, giliran, adegan, HUD, kartu, dadu. Menu dan room ada di menu.js.
// M.S = keadaan resmi, langsung maju begitu langkah diterima. Gambarnya menyusul lewat antrean (M.antri), jadi yang di layar bisa tertinggal sebentar.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const KUNCI = 'ular-nyolot', DETIK = [10, 15, 25], ikon = n => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`, teks = (q, t) => { const e = typeof q === 'string' ? $(q) : q; if (e.textContent !== String(t)) e.textContent = t; };
const Kait = {}; // titik sambung untuk pelengkap

const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), muka: 'kasual', mute: false, mus: .5, sfx: .9, sec: 15, bot: 2, tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, ular: 0, kartu: 0 }, rec: {} };
try {
  const baca = k => JSON.parse(localStorage.getItem(k) || '{}'), d = baca(KUNCI), lain = ['layangan-nyolot', 'penalti-nyolot', 'catur-nyolot', 'tembus-tembok'].map(baca).find(v => typeof v.name === 'string' && v.name.trim()), n = typeof d.name === 'string' && d.name.trim() ? d.name : lain && lain.name; if (n) save.name = n.slice(0, 14);
  const m = d.muka || baca('warung-profil').muka; if (Muka.daftar.some(a => a.id === m)) save.muka = m; save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (DETIK.includes(d.sec)) save.sec = d.sec; if (Number.isInteger(d.bot)) save.bot = jepit(d.bot, 1, 3); save.tutor = jepit(d.tutor | 0, 0, 3);
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in save.stat) save.stat[k] = Math.max(0, d.stat[k] | 0); if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }

// ---------- keadaan ----------
// orang[i] = { name, muka, id, uid, bot: level atau '', gone: sedang diganti bot }
const M = { on: false, mode: '', host: false, aku: 0, seed: 0, sec: 15, S: null, log: [], orang: [], antri: [], putar: false, fase: '', sisa: 0, akhir: null, kulit: [], ular: 0, kartu: 0 };
let tunggu = []; const nanti = (ms, f) => { const id = setTimeout(() => { tunggu = tunggu.filter(x => x !== id); f(); }, ms); tunggu.push(id); return id; }, batalkan = () => { tunggu.forEach(clearTimeout); tunggu = []; };
const nama = i => i === M.aku ? 'Kamu' : M.orang[i].name, namaAsli = i => M.orang[i].name, diam = () => M.mode === 'bot' && (document.documentElement.classList.contains('tegak') || !$('#jeda').hidden || document.hidden || !!document.querySelector('dialog[open]')), pengatur = () => M.mode === 'bot' || M.host, tangan = () => Kait.tangan && Kait.tangan() || M.S.pem[M.aku].kartu;

function mulai(st, orang, aku, log = []) {
  batalkan(); Ejek.hide(); Object.assign(M, { on: true, seed: st.seed, sec: st.sec, aku, orang, log: [], antri: [], putar: false, fase: '', akhir: null, ular: 0, kartu: 0 }); M.S = Aturan.baru(st.seed, orang.length); for (const a of log) if (Aturan.jalan(M.S, a)) M.log.push(a);
  M.kulit = M.S.pisang.map(q => q.n); M.lihat = Aturan.salin(M.S); Papan.pasang(M.S, orang.map((o, i) => ({ muka: o.muka, w: i }))); $('#menu').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = true; $('#hud').hidden = false; tutupLembar(); balonTutup(); susunDaftar(); hud(); Sfx.scene(.55);
  if (M.log.length) { giliran(); return; } M.putar = true; Sfx.go(); Papan.sorot(M.S.giliran); kabar(M.S.giliran === M.aku ? 'Kamu jalan duluan!' : `${namaAsli(M.S.giliran)} jalan duluan`, `Duluan sampai petak ${Aturan.AKHIR}, menang.`); Papan.jeda(1900).then(() => { M.putar = false; proses(); });
}
// Satu langkah masuk (dariku, bot, atau teman). false = tidak sah
function terima(a) { const S = M.S; const E = Aturan.jalan(S, a); if (!E) return false; M.log.push(a); M.antri.push({ E, L: Aturan.salin(S), k: M.log.length }); if (M.fase) { M.fase = ''; kendali(); } proses(); return true; }
function kirim(a) { if (!terima(a)) return false; const m = { t: 'aksi', k: M.log.length - 1, a }; if (M.mode === 'net') M.host ? Hub.all(m) : Net.send(m); return true; }
async function proses() { if (M.putar) return; M.putar = true; while (M.antri.length) { Papan.ngebut(M.antri.length > 4); const x = M.antri.shift(); await adegan(x.E, x.k); M.lihat = x.L; rautkan(); hud(); } Papan.ngebut(false); M.putar = false; giliran(); }

// ---------- giliran ----------
function giliran() {
  if (!M.on || M.akhir || M.putar) return; if (M.S.menang >= 0) { selesai(M.S.menang); return; } const p = M.S.giliran, k = M.log.length; Papan.sorot(p); M.sisa = M.sec; M.fase = p === M.aku ? 'aku' : 'lain'; hud(); kendali();
  if (p === M.aku) { if (!M.S.sudah) { Sfx.ting(); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(25); } tutor(); } else if (pengatur()) giliranBot(p, k, 300 + Math.random() * 350);
}
function giliranBot(p, k, ms) { nanti(ms, () => { if (!M.on || M.akhir || M.log.length !== k || M.putar) return; const o = M.orang[p]; if (diam()) { giliranBot(p, k, 300); return; } if (!o.bot && !o.gone) { giliranBot(p, k, 1000); return; } const S = M.S, lv = o.bot || 'usil', a = !S.sudah && S.pem[p].kartu.length ? Bot.kartu(S, lv) : null; kirim(a || { t: 'dadu', n: M.mode === 'bot' && Kait.botDadu && Kait.botDadu(S) || Bot.kocok(S) }); }); }
function lempar() { if (M.fase !== 'aku' || M.putar) return; tutupLembar(); selesaiTutor(1); kirim({ t: 'dadu', n: Kait.dadu && Kait.dadu(M.S) || Bot.kocok(M.S) }); }
function pakai(k, ke) { if (M.fase !== 'aku' || M.putar) return; const a = { t: 'kartu', k }; if (ke != null) a.ke = ke; if (!Aturan.boleh(M.S, a)) return; tutupLembar(); M.kartu++; selesaiTutor(2); kirim(a); }
// Waktu mikir hanya berlaku online. Yang kelamaan dilemparkan otomatis; kalau HP-nya hilang, pembuat room memakai bot
setInterval(() => { if (!M.on || M.akhir || !M.fase || M.mode !== 'net') return; const d = M.sisa; M.sisa -= .1; $('#dadu').style.setProperty('--s', jepit(M.sisa / M.sec, 0, 1)); if (M.fase === 'aku') { if (M.sisa < 4 && Math.ceil(d) !== Math.ceil(M.sisa) && M.sisa > 0) Sfx.tick(); if (M.sisa <= 0) lempar(); } else if (M.host && M.sisa < -8) { const o = M.orang[M.S.giliran]; if (!o.bot && !o.gone) { o.gone = true; susunDaftar(); hud(); } } }, 100);

// ---------- adegan ----------
const ngomong = (i, k, ms = 1500) => { if (M.orang[i]) balon(i, Kata.asal(k), { sec: ms / 1000 }); };
// Ejekan besar hanya kalau aku terlibat atau jatuhnya parah; sisanya balon kecil supaya permainan berempat tidak lambat
async function ejek(k, a, b, j, n = 0, parah = false) {
  const t = Kata.ambil(k, M.seed, j, { a: a >= 0 ? namaAsli(a) : '', b: namaAsli(b), n }); if (b === M.aku || a === M.aku || parah) { const bad = b === M.aku, sec = Math.min(Ejek.time(t, bad), bad ? 3.4 : 2.600); Ejek.show(t, { who: bad ? (a >= 0 && a !== b ? `${namaAsli(a)} ngejek kamu` : 'Kamu diketawain') : namaAsli(b), face: Muka.face(M.orang[bad && a >= 0 ? a : b].muka, bad && a >= 0 && a !== b ? 'sombong' : 'nangis', bad ? 0 : M.S.pem[b].benjol), bad, at: 'bawah', sec }); if (bad) Sfx.frog(.75); else Sfx.meme(Kata.gag(k, M.seed, j)); await Papan.jeda(sec * 1000); }
  else { const L = M.orang.map((_, i) => i).filter(i => i !== b && i !== M.aku); ngomong(L.length ? L[j % L.length] : b, L.length ? 'ngejek' : 'aduh'); await Papan.jeda(350); }
}
async function adegan(E, j) {
  let sebab = { p: -1, k: '' }; for (const [i, e] of E.entries()) {
    const kena = E[i + 1] && E[i + 1].t === 'jimat'; if (e.t === 'dadu') { kabar(e.p === M.aku ? 'Kamu lempar...' : `${namaAsli(e.p)} lempar...`); await kocokDadu(e.n); }
    else if (e.t === 'maju') { await Papan.jalan(e.p, e.dari, e.ke, e.mantul, k => Sfx.langkah(k)); if (e.mantul) { ngomong(e.p, 'mantul'); Sfx.boing(); await Papan.jeda(450); } }
    else if (e.t === 'kartu') { sebab = { p: e.p, k: e.k }; await kilat(e); if (e.k === 'dobel') hud2(e.p, { dobel: true }); if (e.k === 'jimat') { Papan.rupa(e.p, { jimat: true }); Sfx.jimat(); await Papan.jeda(450); } if (e.k === 'curi' && !kena) { Papan.rupa(e.ke, { lewat: true }); await ejek('curi', e.p, e.ke, j); } }
    else if (e.t === 'jimat') { Papan.rupa(e.p, { jimat: false }); Sfx.jimat(); const q = Papan.pion[e.p]; Papan.angka(q.x, q.y - .9, 'KEBAL!', '#ffe37a'); Papan.debu(q.x, q.y - .3, 14, ['#ffe37a', '#fff']); if (Math.random() < .6) ngomong(e.p, 'kebal'); await Papan.jeda(650); }
    else if (e.t === 'tebar') { for (const n of e.L) { M.kulit.push(n); Papan.pisang(M.kulit); const q = Aturan.letak(n); Papan.debu(q.x, q.y, 8, '#ffd92e'); Sfx.pop(); await Papan.jeda(260); } await Papan.jeda(250); }
    else if (e.t === 'injak') { M.kulit.splice(M.kulit.indexOf(e.n), 1); Papan.pisang(M.kulit); }
    else if (e.t === 'geser') { Papan.rupa(e.p, { raut: 'panik' }); if (e.sebab === 'pisang') Sfx.pleset(); else if (e.sebab === 'angin') Sfx.angin(); else { Sfx.bonk(); Papan.getar(.5); } await Papan.geser(e.p, e.ke, e.sebab); if (e.sebab === 'pisang') await ejek('pisang', -1, e.p, j); else if (e.sebab === 'dorong') await ejek('dorong', sebab.p, e.p, j); else if (e.sebab === 'kucing') { await Papan.kucingPergi(); await ejek('kucing', -1, e.p, j); } }
    else if (e.t === 'tangga') { Papan.rupa(e.p, { raut: 'sombong' }); await Papan.tangga(e.p, e.ke, k => Sfx.anak(k)); const q = Papan.pion[e.p]; Papan.angka(q.x, q.y - .8, '+' + (e.ke - e.dari), '#a9f59a'); if (e.ke - e.dari > 14) Sfx.cheer(); ngomong(e.p, 'tangga'); await Papan.jeda(300); }
    else if (e.t === 'ular') { Papan.rupa(e.p, { raut: 'panik' }); if (e.p === M.aku) M.ular++; await Papan.telan(e.p, e.u, e.ke, b => b === 'telan' ? Sfx.telan() : Sfx.muntah()); const q = Papan.pion[e.p]; Papan.rupa(e.p, { raut: 'nangis', benjol: Math.min(3, q.benjol + 1) }); Papan.angka(q.x, q.y - .8, String(e.ke - e.dari), '#ff9f93'); const a = sebab.k === 'pawang' || sebab.k === 'dorong' ? sebab.p : -1; await ejek(sebab.k === 'pawang' ? 'pawang' : e.dari >= 52 ? 'nyaris' : 'ular', a, e.p, j, e.dari, e.dari - e.ke > 22); }
    else if (e.t === 'pawang') { Sfx.scream(); await Papan.pawang(e.u, e.n, e.e); }
    else if (e.t === 'tukar') { Sfx.whoosh(); await Papan.tukar(e.p, e.q, e.a, e.b); await ejek('tukar', e.a > e.b ? e.p : e.q, e.a > e.b ? e.q : e.p, j); }
    else if (e.t === 'senggol') { ngomong(e.p, 'senggol'); Sfx.yelp(); await Papan.jeda(350); }
    else if (e.t === 'dapat') { Sfx.kartu(); const q = Papan.pion[e.p]; Papan.angka(q.x, q.y - .9, '+1 kartu', '#d9b8ff'); if (e.p === M.aku) toast(`Dapat kartu: ${Aturan.KARTU[e.k].nama}`); await Papan.jeda(300); }
    else if (e.t === 'lagi') { const q = Papan.pion[e.p]; Papan.angka(q.x, q.y - .9, 'LAGI!', '#ffe37a'); Sfx.ting(); if (Math.random() < .5) ngomong(e.p, 'enam'); await Papan.jeda(300); }
    else if (e.t === 'lewat') { kabar(e.p === M.aku ? 'Giliranmu dilewat' : `${namaAsli(e.p)} dilewat`); Sfx.low(); await Papan.jeda(850); Papan.rupa(e.p, { lewat: false }); }
    else if (e.t === 'acara') { const [a, b] = Kata.ACARA[e.a], A = $('#acara'); teks('#acara b', a); teks('#acara small', b); A.hidden = false; Sfx.meme(e.a === 'ayam' ? 'jago' : e.a === 'kucing' ? 'scratch' : ''); if (e.a === 'angin') Sfx.angin(); if (e.a === 'emak') { Sfx.say(1.3); balon(e.p, 'Iya, Mak...', { sec: 2 }); if (!kena) Papan.rupa(e.p, { lewat: true }); } await Papan.jeda(1500); if (e.a === 'kucing') { await Papan.kucing(e.p); if (kena) nanti(700, () => Papan.kucingPergi()); } A.hidden = true; }
    else if (e.t === 'menang') { const q = Papan.pion[e.p]; Papan.rupa(e.p, { raut: 'sombong' }); for (let k = 0; k < 3; k++) { Papan.debu(q.x, q.y - .5, 26, ['#ffd45e', '#e8413b', '#2f8de0', '#8bd8a6', '#fff'], 1.8); Sfx.pop(); await Papan.jeda(260); } }
  }
}
// Muka ikut keadaan: yang paling depan sombong, yang paling belakang panik
function rautkan() { const P = M.S.pem.map(p => p.pos), a = Math.max(...P), b = Math.min(...P); M.lihat.pem.forEach((p, i) => Papan.rupa(i, { benjol: p.benjol, jimat: p.jimat, lewat: p.lewat, raut: a - b < 9 ? 'biasa' : p.pos === a ? 'sombong' : p.pos === b ? 'panik' : 'biasa' })); }

// ---------- dadu ----------
const HADAP = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }, MATA = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }; let putaran = 0;
$$('.kubus').forEach(k => { k.innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<i class="s${n}">${Array.from({ length: 9 }, (_, q) => `<u${MATA[n].includes(q + 1) ? ' class="ya"' : ''}></u>`).join('')}</i>`).join(''); });
async function kocokDadu(n) { const K = $$('.kubus'); K[1].hidden = n.length < 2; $('#dadu').classList.toggle('dua', n.length > 1); $('#dadu').classList.add('lempar'); Sfx.dadu(); putaran++; n.forEach((v, i) => { const [x, y] = HADAP[v]; K[i].style.transform = `rotateX(${x + 360 * putaran * 2}deg) rotateY(${y + 360 * putaran * (i ? -1 : 1)}deg)`; }); await Papan.jeda(680); $('#dadu').classList.remove('lempar'); teks('#dadu b', n.join(' + ')); await Papan.jeda(120); }
$('#dadu').onclick = lempar;

// ---------- kartu ----------
const wajahKartu = k => `<svg class="gk" viewBox="0 0 48 48" aria-hidden="true"><use href="#k-${k}"/></svg><span>${Aturan.KARTU[k].nama}</span>`;
function kendali() { const giliranku = M.fase === 'aku', D = $('#dadu'), S = M.S; D.disabled = !giliranku; D.classList.toggle('ayo', giliranku); if (giliranku) { teks('#dadu b', 'Lempar!'); D.classList.toggle('dua', S.pem[M.aku].dobel); $$('.kubus')[1].hidden = !S.pem[M.aku].dobel; kabar('Giliranmu!', S.sudah ? 'Kartunya sudah dipakai. Lempar dadunya.' : S.lagi ? 'Dapat enam, main lagi.' : ''); } else if (M.fase) kabar(`Giliran ${namaAsli(S.giliran)}`); susunTangan(); if (!giliranku) tutupLembar(); }
function susunTangan() {
  const T = $('#tangan'), L = tangan(), bisa = M.fase === 'aku' && !M.S.sudah, sah = bisa ? new Set(Bot.daftar(M.S, L).map(a => a.k)) : null; T.textContent = ''; T.classList.toggle('mati', !bisa); T.classList.toggle('banyak', L.length > 4);
  for (const k of L) { const b = document.createElement('button'); b.type = 'button'; b.className = 'kartu k-' + k + (sah && !sah.has(k) ? ' tak' : ''); b.innerHTML = wajahKartu(k); b.setAttribute('aria-label', 'Kartu ' + Aturan.KARTU[k].nama); b.onclick = () => bukaLembar(k); T.append(b); } for (let i = L.length; i < Aturan.MAKS_KARTU; i++) { const e = document.createElement('span'); e.className = 'kartu kosong'; T.append(e); }
}
let terbuka = ''; function bukaLembar(k) {
  if (terbuka === k) { tutupLembar(); return; } terbuka = k; const L = $('#lembar'), K = Aturan.KARTU[k], S = M.S, A = L.querySelector('.aksi'), bisa = M.fase === 'aku' && !S.sudah, sah = bisa ? Bot.daftar(S, [k]) : []; Sfx.kartu(); teks('#lembar b', K.nama); teks('#lembar p', K.ket); L.querySelector('.kartu').className = 'kartu k-' + k; L.querySelector('.kartu').innerHTML = wajahKartu(k); A.textContent = ''; const catat = t => { const s = document.createElement('small'); s.textContent = t; A.append(s); };
  if (!bisa) catat(M.fase === 'aku' ? 'Sekali giliran cuma boleh satu kartu.' : 'Tunggu giliranmu.'); else if (!sah.length) catat('Belum bisa dipakai sekarang.'); else if (!K.sasaran) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn hijau kecil'; b.textContent = 'Pakai'; b.onclick = () => pakai(k); A.append(b); }
  else { for (const a of sah) { const b = document.createElement('button'); b.type = 'button'; b.className = 'korban'; b.style.setProperty('--w', Papan.WARNA[a.ke]); b.innerHTML = `<i>${Muka.face(M.orang[a.ke].muka)}</i><span></span>`; b.lastChild.textContent = namaAsli(a.ke); b.onclick = () => pakai(k, a.ke); A.append(b); } Papan.bidik(sah.map(a => a.ke)); } L.hidden = false; $('#tip').hidden = true;
}
function tutupLembar() { terbuka = ''; $('#lembar').hidden = true; Papan.bidik(null); } $('#lembar').querySelector('.tutup').onclick = tutupLembar;
$('#papan').addEventListener('pointerup', e => { if (!terbuka) return; const i = Papan.pionDi(e.clientX, e.clientY), a = { t: 'kartu', k: terbuka, ke: i }; if (i >= 0 && M.fase === 'aku' && Aturan.KARTU[terbuka].sasaran && Aturan.boleh(M.S, a)) pakai(terbuka, i); else tutupLembar(); });
async function kilat(e) { const K = $('#kilat'), s = Aturan.KARTU[e.k].sasaran; K.querySelector('.kartu').className = 'kartu k-' + e.k; K.querySelector('.kartu').innerHTML = wajahKartu(e.k); teks('#kilat p', s ? `${nama(e.p)} ke ${e.ke === M.aku ? 'kamu' : namaAsli(e.ke)}` : `Dipakai ${e.p === M.aku ? 'kamu' : namaAsli(e.p)}`); K.hidden = false; Sfx.kartu(); if (s) Papan.bidik([e.ke]); await Papan.jeda(900); K.hidden = true; Papan.bidik(null); }

// ---------- HUD ----------
function susunDaftar() { const D = $('#daftar'); D.textContent = ''; M.orang.forEach((o, i) => { const r = document.createElement('div'); r.className = 'pem' + (i === M.aku ? ' aku' : ''); r.style.setProperty('--w', Papan.WARNA[i]); r.innerHTML = '<i class="muka"></i><div><b></b><p><span class="ptk"></span><span class="krt"></span></p><div class="maju"><u></u></div></div>'; r.querySelector('b').textContent = i === M.aku ? 'Kamu' : o.name + (o.gone ? ' (bot)' : ''); D.append(r); }); }
function hud() { if (!M.on) return; const L = M.lihat; $$('#daftar .pem').forEach((r, i) => { const p = L.pem[i], raut = Papan.pion[i] ? Papan.pion[i].raut : 'biasa', kunci = raut + p.benjol; if (r.dataset.k !== kunci) { r.dataset.k = kunci; r.querySelector('.muka').innerHTML = Muka.face(M.orang[i].muka, raut, p.benjol); } r.classList.toggle('jalan', M.S.giliran === i && !M.akhir); teks(r.querySelector('.ptk'), p.pos ? `Petak ${p.pos}` : 'Belum jalan'); r.querySelector('.krt').innerHTML = `${ikon('kartu')}${p.kartu.length}${p.jimat ? ikon('perisai') : ''}`; r.querySelector('u').style.transform = `scaleX(${p.pos / Aturan.AKHIR})`; }); susunTangan(); }
function hud2(i, o) { Object.assign(M.lihat.pem[i], o); hud(); }
function kabar(a, b = '') { teks('#kabar b', a); teks('#kabar small', b); $('#kabar').classList.toggle('aku', M.fase === 'aku'); }
let tT = 0; function toast(t) { const e = $('#toast'); teks(e, t); e.classList.add('ada'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('ada'), 2300); }
const balonT = [0, 0, 0, 0]; function balon(i, t, { emo = false, sec = 2 } = {}) { const b = $$('.balon')[i]; if (!b) return; b.classList.toggle('emo', emo); teks(b, t); b.hidden = false; b.style.animation = 'none'; b.offsetWidth; b.style.animation = ''; clearTimeout(balonT[i]); balonT[i] = setTimeout(() => { b.hidden = true; }, sec * 1000); if (!emo) Sfx.say(1 + i * .08); } function balonTutup() { $$('.balon').forEach(b => { b.hidden = true; }); }
(function ikuti() { requestAnimationFrame(ikuti); if (M.on) $$('.balon').forEach((b, i) => { if (b.hidden || !Papan.pion[i]) return; const p = Papan.letakLayar(i), w = b.offsetWidth / 2 + 6; b.style.left = jepit(p.x, w, innerWidth - w) + 'px'; b.style.top = Math.max(b.offsetHeight + 8, p.y - 8) + 'px'; }); })();

// Petunjuk pertama kali: dadu, lalu kartu
function tutor() { const t = $('#tip'); if (M.mode !== 'bot' || save.tutor > 1) { t.hidden = true; return; } const kartu = save.tutor === 1; if (kartu && M.S.sudah) return; const r = $(kartu ? '#tangan' : '#dadu').getBoundingClientRect(); t.innerHTML = kartu ? '<b>Ini kartu jahil</b>Tekan satu buat ngerjain lawan sebelum melempar. Boleh dilewat.' : '<b>Tekan dadunya</b>Tangga bikin naik, kepala ular bikin turun.'; t.hidden = false; t.style.right = innerWidth - r.left + 14 + 'px'; t.style.top = jepit(r.top + r.height / 2 - t.offsetHeight / 2, 8, innerHeight - t.offsetHeight - 8) + 'px'; }
function selesaiTutor(n) { $('#tip').hidden = true; if (save.tutor < n && M.mode === 'bot') { save.tutor = n; simpan(); } else if (n === 1 && save.tutor === 1) { save.tutor = 2; simpan(); } }

// ---------- selesai dan keluar ----------
const lawanManusia = () => M.orang.map((o, i) => i).filter(i => i !== M.aku && !M.orang[i].bot);
function selesai(m, sebab = '') {
  if (M.akhir) return; batalkan(); M.akhir = { menang: m, sebab }; M.fase = ''; M.antri = []; tutupLembar(); $('#tip').hidden = true; const menang = m === M.aku; save.stat.main++; save.stat.ular += M.ular; save.stat.kartu += M.kartu; if (menang) save.stat.menang++;
  if (M.mode === 'net') for (const i of lawanManusia()) { const o = M.orang[i]; if (!o.id || !menang && i !== m) continue; const r = save.rec[o.id] || { w: 0, l: 0 }; r.name = o.name; r.at = Date.now(); menang ? r.w++ : r.l++; save.rec[o.id] = r; } simpan();
  if (typeof Sosial !== 'undefined') { const L = lawanManusia(), o = M.mode === 'bot' ? null : M.orang[menang || M.orang[m].bot ? L.find(i => M.orang[i].uid) ?? L[0] : m]; const net = M.mode === 'net' && L.length > 0 && (menang || !M.orang[m].bot); Sosial.hasil(net ? { menang: +menang, lawan: 'net', uid: o ? o.uid : '' } : { menang: +menang, lawan: 'bot', dari: Bot.LV, level: M.mode === 'bot' ? M.orang[1].bot : 'polos' }); }
  menang ? Sfx.win() : Sfx.lose(); Papan.jeda(sebab ? 300 : 500).then(() => Menu.hasil(m));
}
// Keluar di tengah pertandingan online = kalah, dicatat sebelum identitas lawannya hilang
function kaburKah() { if (M.on && !M.akhir && M.mode === 'net' && M.log.length > 1 && typeof Sosial !== 'undefined') { const L = lawanManusia(), i = L.find(q => M.orang[q].uid); if (L.length) Sosial.kabur(i != null ? M.orang[i].uid : ''); } }
function keluar() { kaburKah(); batalkan(); Ejek.hide(); Sfx.hush(); if (M.mode === 'net') Menu.pamit(); M.on = false; M.mode = ''; M.fase = ''; M.akhir = null; M.antri = []; M.putar = false; $('#hud').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = true; $('#acara').hidden = $('#kilat').hidden = $('#tip').hidden = true; tutupLembar(); balonTutup(); Sfx.scene(1); Menu.buka('utama'); }
