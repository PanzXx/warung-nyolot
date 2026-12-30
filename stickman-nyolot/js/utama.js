// Alur permainan: menu, pilih hero, duel, latihan, jeda, hasil, dan putaran utama 60 langkah per detik. Duel lawan teman = jenis 'net', room-nya di online.js.
const Kait = { tombol: null }; // bisa diisi untuk mengganti tombol pemain: (S, M, tombol asli) => tombol
const Main = (() => {
  const $ = s => document.querySelector(s), KUNCI = 'stickman-nyolot', { K, IN, ST, W, LIST } = Tarung, acak = n => Math.floor(Math.random() * n), buat = (tag, isi = {}, ...anak) => { const e = Object.assign(document.createElement(tag), isi); e.append(...anak); return e; };
  const LAWAN = [
    { id: 'kroco', nama: 'Kroco', ket: 'Pukulannya pelan, mulutnya kenceng', c: '#f07a1a' },
    { id: 'preman', nama: 'Preman', ket: 'Penguasa parkiran minimarket', c: '#e23f7c' },
    { id: 'pendekar', nama: 'Pendekar', ket: 'Ngakunya lulusan Ngawi Selatan', c: '#1f9c95' },
    { id: 'suhu', nama: 'Suhu', ket: 'Tangkisanmu pun ditangkis dia', c: '#8d63e8' }];
  // tahan = adu ketuk cukup ditahan, singkat = percepat adegan yang sudah pernah dilihat, lihat = berapa kali tiap ulti sudah dilihat
  const D = { w: 0, lv: 0, sfx: 90, mus: 50, ar: -1, tenang: matchMedia('(prefers-reduced-motion:reduce)').matches, tahan: false, singkat: false, rec: {}, tahu: {}, lihat: {}, nama: '' };
  try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'), pas = (k, A) => { if (A.includes(d[k])) D[k] = d[k]; }; pas('w', W.map((_, i) => i)); pas('lv', [0, 1, 2, 3]); pas('ar', [-1, ...Latar.URUT.keys()]); for (const k of ['tenang', 'tahan', 'singkat']) pas(k, [true, false]); for (const k of ['sfx', 'mus']) if (d[k] >= 0 && d[k] <= 100) D[k] = +d[k]; for (const k of ['rec', 'tahu', 'lihat']) if (d[k] && typeof d[k] === 'object') D[k] = d[k]; if (typeof d.nama === 'string') D.nama = d.nama.slice(0, 14); } catch { /* mode privat */ }
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { /* mode privat */ } };
  let S = null, siapMain = false, M = { jenis: 'demo', aku: 0 }, jamAlat = []; const nanti = (ms, f) => jamAlat.push(setTimeout(f, ms)), batal = () => { jamAlat.forEach(clearTimeout); jamAlat = []; };
  // Arena: -1 = acak. Cuma beda pemandangan, simulasinya tidak tahu
  let arLatar = acak(Latar.URUT.length); const acakArena = () => (arLatar = (arLatar + 1 + acak(Latar.URUT.length - 1)) % Latar.URUT.length), arenaku = () => D.ar < 0 ? acakArena() : D.ar;
  // Yang cuma jadi latar menu: demo = dua bot, pamer = hero terpilih memperagakan jurusnya
  const latar = j => j === 'demo' || j === 'pamer';

  // ---------- mulai satu pertandingan ----------
  function mulai(jenis, o = {}) {
    batal(); Ejek.hide(); $('#tamat').className = ''; const hias = latar(jenis), pamer = jenis === 'pamer', lat = jenis === 'latihan', net = jenis === 'net', aku = net ? o.aku : 0, seed = o.seed || acak(2e9) + 1, lv = hias ? 2 : D.lv, w = o.w || (jenis === 'demo' ? [acak(W.length), acak(W.length)] : [D.w, lat || pamer ? (D.w + 1) % W.length : acak(W.length)]);
    S = Tarung.buat({ w, target: 2, seed, latihan: lat || pamer ? 1 : 0, an: [0, hias || net ? 0 : Bot.TINGKAT[lat ? 0 : lv].aba] }); M = { jenis, aku, nama: o.nama || null, G: net ? Gulung.buat(S, aku) : null, mandek: false, henti: false, usai: false, acc: 0, boneka: 0, isi: 0, peraga: { k: 0, t: 0, diam: 26 }, bot: [jenis === 'demo' ? Bot.buat(2, seed + 5) : null, Bot.buat(lat ? 0 : lv, seed)], catat: { kombo: 0, tangkis: 0, sakti: 0, batal: 0 } };
    if (pamer) { S.P[0].x = -125; S.P[1].x = 125; } const lawan = LAWAN[lat ? 0 : lv]; Panggung.mulai(S, undefined, { suara: hias ? () => {} : Sfx.main, hud: hias ? {} : Hud.kait, pamer }); Panggung.tenang = D.tenang ? .35 : 1; Sahut.mulai(hias ? null : Hud.sahut, S.P.map(f => W[f.w].id)); Tombol.tahan = D.tahan; $('#layar').classList.remove('gelap');
    const ar = Number.isInteger(o.ar) ? o.ar : pamer ? (Online.arena >= 0 ? Online.arena : D.ar < 0 ? arLatar : D.ar) : jenis === 'demo' ? (siapMain ? acakArena() : arLatar) : arenaku(); M.ar = ar; Gambar.arena(Latar.URUT[ar]);
    if (!hias) { Hud.mulai(S, { aku, nama: o.nama || ['Kamu', lat ? 'Boneka jerami' : lawan.nama], tenang: D.tenang }); if (!lat) Hud.pesan('RONDE 1', 'ronde', 900); if (net) Hud.sahut(aku, 'Ini kamu', 110); } $('#hud').hidden = $('#tombol').hidden = hias; const b = $('#lawan-latihan'); b.hidden = !lat; b.textContent = BONEKA[0]; $('#ping').hidden = !net; $('#ulang').hidden = net; $('#jeda h2').textContent = net ? 'Duelnya jalan terus' : 'Dijeda'; $('#keluar').textContent = net ? 'Menyerah dan keluar' : 'Keluar ke menu'; $('#ganti').textContent = net ? 'Ganti hero' : 'Ganti hero atau lawan'; Tombol.nyala(!hias); $('#jeda').hidden = $('#hasil').hidden = true; if (!hias) Panggung.geser = Tombol.sentuh ? -.04 : 0; Hud.petunjuk(); jedaAjar = 150; Sfx.redam(1); Sfx.music('mus_duel'); if (!hias) for (const h of HALAMAN) $('#' + h).hidden = true;
  }
  // ---------- petunjuk untuk yang baru main: tiap hal muncul paling banyak dua kali, tepat waktu dibutuhkan ----------
  const AJAR = { serang: ['t-serang', 'Ketuk terus buat kombo'], angkat: ['t-serang', 'Tahan buat mengangkat lawan'], tangkis: ['t-tangkis', 'Senjatanya berkilat? Tangkis!'], bola: ['', 'Ada bola, pakai jurusnya'], kuat: ['', 'Penuh tiga, jurusnya jadi kuat'], ulti: ['t-ulti', 'Ulti siap, sikat'] }, BOLA = ['t-merah', 't-emas', 't-biru']; let jedaAjar = 0;
  function ajari(k, id) { const n = D.tahu[k] || 0; if (n >= 2 || S.t < jedaAjar) return; D.tahu[k] = n + 1; jedaAjar = S.t + 330; Hud.petunjuk(id || AJAR[k][0], AJAR[k][1]); simpan(); }
  function ajar() { if (S.P[0].un || S.P[1].un) jedaAjar = Math.max(jedaAjar, S.t + 110); if (S.fs !== 1 || S.t < jedaAjar) return; const f = S.P[M.aku], o = S.P[1 - M.aku], c3 = f.b.findIndex(n => n > 2), c1 = f.b.findIndex(n => n > 0); if (f.ul >= 100) ajari('ulti'); if (c3 >= 0) ajari('kuat', BOLA[c3]); if (!D.tahu.serang) ajari('serang'); if (S.ev.some(e => e.t === 'isyarat' && e.i === o.i) && f.st === ST.DIAM && Math.abs(f.x - o.x) < 280) ajari('tangkis'); if (M.catat.kombo > 3 && o.cb === 0) ajari('angkat'); if (c1 >= 0 && D.tahu.serang) ajari('bola', BOLA[c1]); }
  const BONEKA = ['Lawan: diam saja', 'Lawan: menyerang', 'Lawan: bertahan'];
  // Peragaan hero di layar pilih: rantai serang sampai habis, tiga jurus versi kuat, lalu ultinya
  function peraga() {
    const q = M.peraga, f = S.P[0], o = S.P[1], w = W[f.w], dx = o.x - f.x; q.t++; if (S.as === 1) return q.t % 8 === 0 ? IN.SERANG : 0; if (S.fs !== 1 || f.un || S.fk > 0) { q.diam = 50; return 0; }
    if (q.main) { if (f.st === ST.DIAM && q.t - q.main > 24 && ++q.sela > 10) { q.main = 0; q.k = (q.k + 1) % 5; q.diam = 30; } if (f.st === ST.JURUS) q.sela = 0; const m = f.st === ST.JURUS ? LIST[f.j] : null; if (q.k || q.tutup) return 0; if (m && m.lv === 1 && m.nx < 0) { q.tutup = 1; return 0; } return q.t % 9 < 3 ? IN.SERANG : 0; }
    if (q.diam > 0) { q.diam--; return 0; } if (f.st !== ST.DIAM || o.st !== ST.DIAM || o.y > 0) return 0; if (Math.abs(dx) > w.jauh - 10) return dx > 0 ? IN.KANAN : IN.KIRI;
    q.main = q.t; q.sela = q.tutup = 0; if (!q.k) return IN.SERANG; if (q.k < 4) { f.b[q.k - 1] = 3; return [IN.J1, IN.J2, IN.J3][q.k - 1]; } f.ul = 100; return IN.ULTI;
  }
  const tombolku = () => { const a = Tombol.ambil(); return Kait.tombol ? Kait.tombol(S, M, a) : a; };
  // Satu langkah. false = duel online yang masih menunggu tombol lawan
  function langkah() {
    if (M.jenis === 'net') { if (M.mandek) return false; const r = M.G.langkah(tombolku); if (r.geser) Panggung.koreksi(r.geser); if (r.baru) { Panggung.langkah(S); sesudah(); } return r.maju; }
    const a = M.jenis === 'pamer' ? peraga() : M.bot[0] ? Bot.pikir(M.bot[0], S, 0) : tombolku(), b = M.jenis === 'pamer' ? 0 : M.jenis !== 'latihan' || M.boneka === 1 || S.as === 1 ? Bot.pikir(M.bot[1], S, 1) : M.boneka === 2 ? IN.TAHAN : 0; Tarung.langkah(S, a, b); Panggung.langkah(S);
    if (M.jenis === 'latihan') { const f = S.P[0]; if (S.fs === 1 && f.st === ST.DIAM && ++M.isi % 40 === 0) { f.b = f.b.map(n => Math.min(3, n + 1)); f.ul = Math.min(100, f.ul + 25); } }
    sesudah(); return true;
  }
  function sesudah() {
    const A = M.aku; if (!latar(M.jenis)) ajar();
    for (const e of S.ev) { if (e.t === 'kena' && (e.ulti ? e.i === A : e.d === 1 - A)) M.catat.kombo = Math.max(M.catat.kombo, S.P[1 - A].cb); else if (e.t === 'tangkis' && e.d === A) M.catat.tangkis++; else if (e.t === 'sakti' && e.d === A) M.catat.sakti++; else if (e.t === 'batal' && e.d === A) M.catat.batal++; else if (e.t === 'aduMenang' && !latar(M.jenis)) { const k = W[S.P[e.i].w].id; D.lihat[k] = (D.lihat[k] || 0) + 1; simpan(); } else if (e.t === 'ko') M.ulti = S.P[1 - e.i].un > 0 || !!S.P[1 - e.i].un; else if (e.t === 'habis') M.ulti = false; else if (e.t === 'selesai') usai(e.i); if ((e.t === 'ko' || e.t === 'ulti') && !latar(M.jenis)) Hud.petunjuk(); /* petunjuk tidak menumpuk di atas ulti atau KO */ }
  }
  // i = pemenang. sebab 'kabur' = lawan keluar atau hilang, 'lama' = aku yang kelamaan hilang
  function usai(i, sebab = '') {
    if (M.usai) return; M.usai = true; if (latar(M.jenis)) { nanti(1500, () => { $('#layar').classList.add('gelap'); nanti(380, () => mulai(M.jenis)); }); return; } if (Grafis.usai()) nanti(900, ukur);
    const net = M.jenis === 'net', menang = i === M.aku, l = net ? { id: 'net', nama: M.nama[1 - M.aku] } : LAWAN[D.lv], r = D.rec[l.id] || (D.rec[l.id] = { w: 0, l: 0 }); r[menang ? 'w' : 'l'] = (r[menang ? 'w' : 'l'] || 0) + 1; r.at = Date.now(); simpan(); Tombol.nyala(false); $('#jeda').hidden = true; Sfx.redam(1); M.menang = menang; if (net) Online.usai(i); if (sebab) { M.mandek = true; Hud.kait.sinema(false); } if (typeof Sosial !== 'undefined') Sosial.hasil(net ? { menang: +menang, lawan: 'net', uid: Online.uid } : { menang: +menang, lawan: 'bot', dari: Object.fromEntries(LAWAN.map(x => [x.id, 1])), level: l.id });
    // Adegan penutup dulu (js/tamat.js), baru ejekan dan hasilnya. Tidak ada kalau lawannya kabur
    const ejek = () => { if (M.sudah) return; M.sudah = true; M.adegan = 0; $('#tamat').classList.add('pergi'); const teks = sebab === 'kabur' ? 'Lawannya kabur duluan, cik' : sebab === 'lama' ? 'Kelamaan ngilang, dianggap kabur' : Sahut.ambil(menang ? 'BM' : 'BK', Sahut.BESAR[menang ? 'menang' : 'kalah']).replace('{a}', () => l.nama); M.teks = teks; $('#tombol').hidden = true; if (menang) Sfx.menang(); else Sfx.frog(); Ejek.show(teks, { who: menang ? 'Kamu menang' : l.nama + ' ketawa', bad: !menang, at: 'atas' }); M.lewat = performance.now() + 700; nanti(Ejek.time(teks, !menang) * 1000 + 200, hasil); };
    if (sebab) nanti(1000, ejek); else nanti(M.ulti ? 1000 : 750, () => { const l = $('#layar'), buka = () => l.classList.remove('gelap'); l.classList.add('gelap'); nanti(370, () => { buka(); if (!Panggung.tamat(i, M.ulti || D.singkat && D.tamat && D.tamat[W[S.P[i].w].id], ejek, n => { const e = $('#tamat'); e.querySelector('b').textContent = n; e.className = 'ada'; })) return ejek(); (D.tamat || (D.tamat = {}))[W[S.P[i].w].id] = 1; simpan(); $('#tombol').hidden = true; M.adegan = performance.now() + 1100; nanti(9000, ejek); }); });
  }
  function hasil() { if (M.adegan) { if (performance.now() > M.adegan) Tamat.lewati(); return; } if (!M.usai || !M.sudah || !$('#hasil').hidden) return; batal(); Ejek.hide(); Ejek.verdict($('#hasil h2'), M.menang ? 'Kamu menang' : 'Kamu kalah', M.teks); $('#hasil').classList.toggle('kalah', !M.menang); $('#h-kombo').textContent = M.catat.kombo; $('#h-tangkis').textContent = M.catat.tangkis; $('#h-sakti').textContent = M.catat.sakti; $('#hud').hidden = true; $('#hasil').hidden = false; Panggung.geser = .2; Online.segar(); $('#lagi').focus({ preventScroll: true }); }
  function jeda(v) { if (latar(M.jenis) || M.usai || !$('#jeda').hidden === v || v && S.as === 1) return; M.henti = v && M.jenis !== 'net'; $('#jeda').hidden = !v; Tombol.nyala(!v); Sfx.redam(M.henti ? .25 : 1); if (v) $('#lanjut').focus({ preventScroll: true }); }

  // ---------- halaman ----------
  const sisiPilih = () => innerWidth < innerHeight * 1.9 ? .28 : .24; // layar pendek: petarungnya digeser supaya tidak tertutup pilihan
  const HALAMAN = ['menu', 'pilih', 'cara', 'setelan', 'online'];
  function ke(h) { if (h !== 'online' && !(h === 'pilih' && Online.ada)) Online.tutup(); const j = h === 'pilih' ? 'pamer' : 'demo'; if (M.jenis !== j || !S) mulai(j); for (const n of HALAMAN) $('#' + n).hidden = n !== h; Panggung.geser = h === 'menu' ? .19 : h === 'pilih' ? sisiPilih() : 0; if (h === 'pilih') { if (Online.ada) Online.ganti(); pilihan(); } if (h === 'setelan') grafis(); if (h === 'online') Online.tahap('awal'); }
  function pilihan() {
    const w = W[D.w], i = $('#info'); $('#pilih').style.setProperty('--h', Hud.WARNA[w.id]); $('#hero').querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-checked', n === D.w));
    i.querySelector('h3').replaceChildren(w.nama, buat('small', { textContent: w.senjata })); i.querySelector('.sifat').textContent = w.sifat; i.querySelector('.pasif b').textContent = w.pasif + '.'; i.querySelector('.pasif span').textContent = w.ketPasif; i.querySelectorAll('li span').forEach((s, n) => { s.textContent = n < 3 ? w.namaj[n][0] : w.ulti; });
    $('.lawan4').querySelectorAll('button').forEach((b, n) => { b.setAttribute('aria-checked', n === D.lv); const r = D.rec[LAWAN[n].id]; b.querySelector('small').textContent = r ? `${r.w || 0} : ${r.l || 0}` : ''; }); const net = Online.ada; $('.lawan4').hidden = net; $('#gas').textContent = net ? Online.teksSiap : 'Mulai duel'; $('#ket-lawan').textContent = net ? Online.status() : `Lawan ${LAWAN[D.lv].nama}. ${LAWAN[D.lv].ket}.`; arenaTulis();
  }
  // Di duel online yang memilih arena cuma pembuat room
  function arenaTulis() { const ikut = Online.tamu, n = ikut ? Online.arena : D.ar; $('#arena').classList.toggle('ikut', ikut); $('#arena b').textContent = n < 0 ? 'Acak' : Latar.TEMA[Latar.URUT[n]].nama; }
  function gantiArena(d) { const n = Latar.URUT.length + 1; D.ar = (D.ar + 1 + d + n) % n - 1; simpan(); if (D.ar < 0) acakArena(); M.ar = D.ar < 0 ? arLatar : D.ar; Gambar.arena(Latar.URUT[M.ar]); Online.ganti(true); arenaTulis(); }
  // Setelan grafis: pilih paket, atau atur satu-satu
  function grafis() {
    const G = Grafis, ruas = (P, kini, f) => P.map(([v, t]) => { const b = buat('button', { type: 'button', textContent: t, onclick: () => { f(v); ukur(); grafis(); } }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', v === kini); return b; });
    $('#g-mode').replaceChildren(...ruas(Object.entries(G.NAMA), G.D.mode, v => G.ganti(v))); $('#g-ket').textContent = G.KET[G.D.mode] + '.'; const k = G.kini();
    $('#g-opsi').replaceChildren(...(G.D.mode !== 'custom' ? [] : G.OPSI.map(([id, nama, ket, P]) => { const r = buat('div', { className: 'ruas' }, ...ruas(P, k[id], v => G.atur(id, v))); r.setAttribute('role', 'radiogroup'); r.setAttribute('aria-label', nama); return buat('div', {}, buat('span', {}, buat('b', { textContent: nama }), buat('small', { textContent: ket })), r); })));
  }
  function pasang() {
    const NS = 'http://www.w3.org/2000/svg', gambar = id => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + id); s.append(u); return s; };
    W.forEach((w, i) => { const b = buat('button', { type: 'button', onclick: () => { if (D.w === i) return; D.w = i; simpan(); mulai('pamer'); Panggung.geser = sisiPilih(); Online.ganti(); pilihan(); } }, gambar('h-' + w.id)); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', w.nama); b.style.setProperty('--h', Hud.WARNA[w.id]); $('#hero').append(b); });
    LAWAN.forEach((l, i) => { const b = buat('button', { type: 'button', onclick: () => { D.lv = i; simpan(); pilihan(); } }, buat('b', { textContent: l.nama }), buat('small')); b.setAttribute('role', 'radio'); b.style.setProperty('--c', l.c); $('.lawan4').append(b); });
    document.querySelectorAll('[data-ke]').forEach(b => b.addEventListener('click', () => b.dataset.ke === 'latihan' ? mulai('latihan') : ke(b.dataset.ke)));
    $('#arena').querySelectorAll('button').forEach((b, i) => { b.onclick = () => gantiArena(i ? 1 : -1); }); $('#gas').onclick = () => Online.ada ? Online.siap() : mulai('duel'); $('#lagi').onclick = () => M.jenis === 'net' ? Online.siap() : mulai('duel'); $('#ulang').onclick = () => mulai(M.jenis); $('#ganti').onclick = () => ke('pilih'); $('#pulang').onclick = $('#keluar').onclick = () => ke('menu'); $('#lanjut').onclick = () => jeda(false); $('#waktu').onclick = () => jeda(true); $('#lawan-latihan').onclick = e => { M.boneka = (M.boneka + 1) % 3; e.currentTarget.textContent = BONEKA[M.boneka]; };
    for (const [id, k] of [['#v-sfx', 'sfx'], ['#v-mus', 'mus']]) { $(id).value = D[k]; $(id).oninput = e => { D[k] = +e.target.value; suara(); }; $(id).onchange = () => { simpan(); if (k === 'sfx') Sfx.click(); }; } for (const k of ['tenang', 'tahan', 'singkat']) { const c = $('#v-' + k); c.checked = D[k]; c.onchange = () => { D[k] = c.checked; Panggung.tenang = D.tenang ? .35 : 1; Tombol.tahan = D.tahan; simpan(); }; }
    addEventListener('click', e => { if (e.target.closest('button,a')) Sfx.click(); }); addEventListener('pointerup', () => { if (M.usai && (M.adegan || M.lewat && performance.now() > M.lewat)) hasil(); }); document.addEventListener('contextmenu', e => { if (Tombol.sentuh) e.preventDefault(); });
    addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'Escape') { if (latar(M.jenis)) { if ($('#menu').hidden) ke('menu'); } else if (M.usai) hasil(); else jeda($('#jeda').hidden); } else if (M.usai && (M.adegan || M.lewat && performance.now() > M.lewat) && (e.key === 'Enter' || e.key === ' ')) { if ($('#hasil').hidden) { e.preventDefault(); hasil(); } } }); document.addEventListener('visibilitychange', () => { if (document.hidden && M.jenis !== 'net') jeda(true); }); addEventListener('blur', () => { if (!Tombol.sentuh && M.jenis !== 'net') jeda(true); });
  }
  const suara = () => Sfx.volumes((D.mus / 100) ** 1.5 * 1.7, (D.sfx / 100) ** 1.3, false);

  // ---------- gambar ----------
  let lalu = 0, jadwal = 0;
  function ukur() { const g = Grafis.pakai(), r = Math.min(devicePixelRatio || 1, 2), L = innerWidth, T = innerHeight, batas = g.fps === 0 ? 4.2e6 : Tombol.sentuh ? 1.7e6 : 2.4e6, s = g.skala / r; Gambar.ukur(L * r, T * r, Math.min(1, s, Math.sqrt(batas / (L * T * r * r)))); Object.assign(Gambar.O, { riak: g.riak, kabur: g.kabur, cermin: g.cermin, pendar: g.pendar }); Efek.pelit = g.partikel; Sosok.pakaiHantu = g.hantu; Naga.O.halus = Benda3.O.halus = +(g.partikel > .8); Naga.O.banyak = +(g.partikel > .5); Panggung.ukur(L / T); if (S && (M.henti || lalu)) Panggung.gambar(0, M.acc || 0); }
  function bingkai(t) {
    requestAnimationFrame(bingkai); const fps = Grafis.kini().fps; if (fps) { const p = 1000 / fps; if (t < jadwal - 4) return; jadwal = t - jadwal > p ? t + p : jadwal + p; } const ms = lalu ? t - lalu : 16.67; lalu = t; const net = M.jenis === 'net'; if (!S || M.henti || !net && document.documentElement.classList.contains('tegak')) return; if (!document.hidden && Grafis.nilai(ms)) ukur();
    let dt = Math.min(ms / 16.667, net ? 10 : 5); if (net) dt *= Online.laju(); const u = D.singkat && !net && S.as !== 1 && S.P.find(f => f.un); if (u && D.lihat[W[u.w].id] > 1) dt *= 2.2; // simulasinya sama persis, cuma diputar lebih cepat
    M.acc += dt; let n = 0; while (M.acc >= 1 && n < (net ? 10 : 6)) { if (!langkah()) { M.acc = .999; break; } M.acc--; n++; } if (net) Online.kirim(); if (M.acc >= 1) M.acc = 0; Panggung.gambar(dt, Math.min(M.acc, .999));
  }
  function siap() {
    const c = $('#layar'), gagal = t => { $('#muat i').hidden = true; $('#muat p').textContent = t; }; let ok = false; try { ok = Gambar.siap(c, Latar.URUT[arLatar]); } catch (e) { console.error(e); } if (!ok) { gagal('Browser ini belum bisa menggambar gamenya (butuh WebGL2). Coba perbarui browsernya, atau buka lewat Chrome.'); return; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); gagal('Kartu grafisnya ngambek. Sebentar, dibuka ulang.'); $('#muat').hidden = false; $('#muat').classList.remove('pergi'); setTimeout(() => location.reload(), 1200); });
    Grafis.kenali(Gambar.g); Hud.siap(); Tombol.pasang(); pasang(); suara(); ukur(); addEventListener('resize', ukur); ke(Online.diundang ? 'online' : 'menu'); if (Online.diundang) Online.tahap('undang'); siapMain = true; Online.awal(); Sfx.preload(); requestAnimationFrame(bingkai); setTimeout(() => $('#muat').classList.add('pergi'), 250); setTimeout(() => { $('#muat').hidden = true; }, 800);
  }
  const buka = () => requestAnimationFrame(() => setTimeout(siap, 30)); if (document.readyState === 'loading' || typeof Online === 'undefined') addEventListener('DOMContentLoaded', buka); else buka();
  // Untuk tes: menjalankan simulasi tanpa menunggu waktu
  return { mulai, ke, jeda, usai, pilihan, simpan, langkah, D, get siap() { return siapMain; }, get S() { return S; }, get M() { return M; }, maju(n) { for (let i = 0; i < n; i++) langkah(); } };
})();
