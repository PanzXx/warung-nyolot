// Layar di luar pertandingan: lobi, pilih bot, pilih pendekar, setelan, room online, chat, jeda, dan hasil.
const Menu = (() => {
  const buat = (t, k = '', isi = '') => { const e = document.createElement(t); if (k) e.className = k; if (isi) e.innerHTML = isi; return e; };
  let pemilikRoom = false, link = '', mauku = false, maunya = false, jedaChat = 0, layar = 'utama'; const uidku = () => typeof Akun !== 'undefined' && Akun.uid || '';
  const GELAR = [[0, 'Anak kabel'], [3, 'Tukang listrik'], [10, 'Jagoan gang'], [25, 'Pendekar tiang'], [60, 'Suhu PLN']], gelar = () => GELAR.filter(g => save.stat.menang >= g[0]).at(-1)[1], akuIni = () => ({ name: save.name, tokoh: save.tokoh, id: save.id, uid: uidku() }), benih = () => Math.floor(Math.random() * 2 ** 31), potret = (id, r = 0, b = 0) => `<img alt="" src="${Tokoh.potret(id, r, b)}">`;

  function buka(id) { layar = id; $('#menu').hidden = false; $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; }); $('#menu').dataset.layar = id; $$('.nama').forEach(i => { i.value = save.name; }); segar(); if (id === 'profil') profil(); if (id === 'teman') rekor(); if (id === 'set') setelan(); Sfx.scene(.6); }
  function segar() { $('#chip .muka').innerHTML = potret(save.tokoh, 1); teks('#chip .nm', save.name); teks('#gelar', gelar()); }

  // ---------- pemandangan di belakang menu: pendekarmu berdiri di depan warung ----------
  const P = { h: null, r: null, t: 0, aksi: 2.5, id: '' };
  function pajangan(dt) {
    if (P.id !== save.tokoh || !P.h) { P.id = save.tokoh; P.h = Object.assign(Aturan.baru(0), { hadap: Math.PI, kebal: 0, hp: 1e9 }); P.r = Tokoh.baruRupa(Tokoh.cari(P.id)); P.r.arah = -1; P.r.paksa = 1e9; P.r.rautPaksa = 1; Tokoh.susun(0, P.r.d, 0); } P.t += dt; const h = P.h; [h.x, h.y] = Aturan.PETA[Aturan.peta].pajang; for (const k of ['putar', 'tebas']) if (h[k] > 0) h[k] = Math.max(0, h[k] - dt);
    if ((P.aksi -= dt) < 0) { P.aksi = 3.5 + Math.random() * 3; if (Math.random() < .6) { h.putar = .42; Panggung.sabit(h, Tokoh.warna(P.r.d.pedang), 300, 0, 17, .36); } else { h.tebas = .26; Panggung.sabit(h, Tokoh.warna(P.r.d.pedang), 170, Math.PI - .6, 7, .17); } }
    const lebar = innerWidth / (innerHeight / 700 * 1.5), geser = layar === 'utama' || layar === 'profil' ? lebar * .27 : 0; Panggung.gambar({ H: [h], R: [P.r], aku: 0, t: P.t, ang: null, teh: [1, 1], fokus: { x: h.x - geser, y: h.y - 26, zoom: 1.5 }, padam: 0, menu: true }, dt);
  }

  // ---------- lawan bot ----------
  const WARNA = { kendor: 'var(--hijau)', kawat: 'var(--ambar)', suhu: 'var(--pink)' }, GAYA = { kendor: 'Gampang', kawat: 'Lumayan', suhu: 'Sadis' };
  for (const [k, L] of Object.entries(Bot.LV)) { const e = buat('button', 'lawan', `<i class="muka">${potret(L.tokoh, k === 'kendor' ? 0 : 1)}</i><span><em>${GAYA[k]}</em><b>${L.nama}</b><small>${L.ket}</small></span>`); e.type = 'button'; e.style.setProperty('--w', WARNA[k]); e.onclick = () => pilihPeta('bot', () => lawanBot(k)); $('#lawan').append(e); }
  // ---------- pilih arena. save.peta: -1 = acak, selain itu nomor di Aturan.PETA ----------
  // Melukis arena baru makan waktu sekejap, jadi tulisannya ditampilkan dulu
  const undiPeta = () => { if (save.peta >= 0) return save.peta; const n = Aturan.PETA.length; return (Aturan.peta + 1 + Math.floor(Math.random() * (n - 1))) % n; };
  let lanjutPeta = null; function pilihPeta(balik, f) { lanjutPeta = f; $('#peta-balik').dataset.ke = balik; $$('#peta button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === save.peta)); buka('peta'); }
  [...Aturan.PETA.map((p, i) => [i, p.nama, p.ket, p.id]), [-1, 'Acak', 'Ganti tiap main', '']].forEach(([i, nama, ket, id]) => { const b = buat('button', 'peta', id ? `<img alt="" src="gambar/peta-${id}.webp?v=1"><span><b>${nama}</b><small>${ket}</small></span>` : `<i>${Aturan.PETA.map(p => `<img alt="" src="gambar/peta-${p.id}.webp?v=1">`).join('')}</i><span><b>${nama}</b><small>${ket}</small></span>`); b.type = 'button'; b.dataset.p = i; b.onclick = () => { save.peta = i; simpan(); const f = lanjutPeta; lanjutPeta = null; if (f) f(); }; $('#peta').append(b); });
  const siapPeta = (p, f) => { if (p === Aturan.peta) { f(); return; } toast('Nyiapin ' + Aturan.PETA[p].nama + '...'); setTimeout(f, 90); };
  const mulaiLokal = (mode, o) => { const p = undiPeta(); siapPeta(p, () => { M.mode = mode; M.host = true; mulai({ seed: benih(), mulai: 0, peta: p }, [akuIni(), o], 0); }); };
  function lawanBot(k) { M.level = k; const L = Bot.LV[k]; let t = L.tokoh; if (t === save.tokoh) t = Tokoh.DAFTAR.find(d => d.id !== save.tokoh && !Object.values(Bot.LV).some(q => q.tokoh === d.id) || d.id === 'kawat' && save.tokoh !== 'kawat').id; mulaiLokal('bot', { name: L.nama, tokoh: t, id: '', uid: '' }); }
  $('#latihan').onclick = () => mulaiLokal('latih', { name: 'Bebegig Sawah', tokoh: save.tokoh === 'derek' ? 'sling' : 'derek', id: '', uid: '' });

  // ---------- pendekar, catatan, setelan ----------
  function profil() { const T = $('#tokoh'); T.textContent = ''; for (const d of Tokoh.DAFTAR) { const b = buat('button', '', potret(d.id, d.id === save.tokoh ? 1 : 0) + `<small>${d.nama}</small>`); b.type = 'button'; b.style.setProperty('--w', d.pedang); b.setAttribute('aria-pressed', d.id === save.tokoh); b.onclick = () => { save.tokoh = d.id; simpan(); segar(); profil(); }; T.append(b); } const s = save.stat; $('#catatan').innerHTML = [['Gelar', gelar()], ['Pertandingan', s.main], ['Menang', s.menang], ['Lawan ditumbangkan', s.tebas], ['Straight cable', s.lurus], ['Gesekan beruntun', s.kombo]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }
  function rekor() { const e = $('#rekor'), R = Object.values(save.rec).sort((a, b) => b.at - a.at).slice(0, 6); e.textContent = R.length ? '' : 'Belum pernah lawan teman. Cari korban dulu.'; for (const r of R) { const d = buat('div'), a = buat('span'), b = buat('b'); a.textContent = r.name; b.textContent = `${r.w} - ${r.l}`; d.append(a, b); e.append(d); } }
  function terapkan() { Sfx.volumes(save.mus, save.sfx, save.mute); Panggung.mutu(save.gfx === 'auto' ? null : save.gfx === 'hd'); }
  function setelan() { $('#v-mus').value = save.mus * 100; $('#v-sfx').value = save.sfx * 100; $('#bisu').innerHTML = $('#jeda-suara').innerHTML = ikon(save.mute ? 'bisu' : 'suara') + (save.mute ? 'Nyalakan suara' : 'Matikan suara'); terapkan(); const D = $('#gfx'); D.textContent = ''; for (const [k, n] of [['auto', 'Otomatis'], ['hd', 'HD'], ['hemat', 'Hemat baterai']]) { const b = buat('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', k === save.gfx); b.onclick = () => { save.gfx = k; simpan(); setelan(); }; D.append(b); } }
  for (const k of ['mus', 'sfx']) { $('#v-' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; setelan(); }; $('#v-' + k).onchange = () => { simpan(); if (k === 'sfx') Sfx.kait(1, 2); }; }
  $('#bisu').onclick = $('#jeda-suara').onclick = () => { save.mute = !save.mute; simpan(); setelan(); };
  $$('.nama').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; simpan(); segar(); }; }); $$('[data-ke]').forEach(b => { b.onclick = () => buka(b.dataset.ke); });
  document.addEventListener('click', e => { if (e.target.closest('button,a') && !e.target.closest('#tombol')) { Sfx.unlock(); Sfx.click(); } }, true);

  // ---------- jeda dan chat ----------
  function jeda() { if (!M.on || M.akhir) return; setelan(); Kontrol.bersih(); teks('#jeda h2', M.mode === 'net' ? 'Lawanmu nggak ikut berhenti' : 'Jeda dulu'); $('#jeda').hidden = false; } const jedaTutup = () => { $('#jeda').hidden = true; };
  $('#btn-menu').onclick = jeda; $('#jeda-lanjut').onclick = jedaTutup; $('#jeda-keluar').onclick = () => keluar(); $('#jeda').onclick = e => { if (e.target === e.currentTarget) jedaTutup(); }; addEventListener('keydown', e => { if (e.code === 'Escape' && M.on) { if (!$('#chat').hidden) $('#chat').hidden = true; else if ($('#jeda').hidden) jeda(); else jedaTutup(); } });
  function bilang(i, k) { const e = k >= 100 && k < 200 ? Kata.EMOTE[k - 100] : '', mm = k >= 200 ? Sfx.MEMES[k - 200] : null, asli = Kata.SAYS[k], t = mm ? mm[1] : e || asli; if (!t) return; balon(i, t, 2.4, !!e); if (mm) Sfx.meme(mm[0]); else if (Sfx.GAGS[asli]) Sfx.meme(Sfx.GAGS[asli]); else if (k === 100 || k === 103) Sfx.frog(.7); }
  function kirim(k) { $('#chat').hidden = true; if (performance.now() < jedaChat || !M.on) return; jedaChat = performance.now() + (k >= 200 ? 2200 : 900); bilang(M.aku, k); if (M.mode === 'net') Net.send({ t: 'say', k }); else if (M.mode === 'bot' && Math.random() < .5) nanti(1300, () => { if (M.on && !M.akhir) bilang(1, Math.random() < .5 ? 100 + Math.floor(Math.random() * Kata.EMOTE.length) : Math.floor(Math.random() * 10)); }); }
  Kata.SAYS.map((s, i) => [s, i]).sort((a, b) => (b[1] >= 9) - (a[1] >= 9) || a[1] - b[1]).forEach(([s, i]) => { const b = buat('button'); b.type = 'button'; b.textContent = s; b.onclick = () => kirim(i); $('#chat-kalimat').append(b); });
  Kata.EMOTE.forEach((s, i) => { const b = buat('button'); b.type = 'button'; b.textContent = s; b.onclick = () => kirim(100 + i); $('#chat-emote').append(b); }); Sfx.MEMES.forEach(([, s], i) => { const b = buat('button'); b.type = 'button'; b.textContent = s; b.onclick = () => kirim(200 + i); $('#chat-meme').append(b); });
  $('#btn-chat').onclick = () => { Kontrol.bersih(); $('#chat').hidden = false; }; $('#chat').onclick = e => { if (e.target === e.currentTarget) $('#chat').hidden = true; };

  // ---------- hasil ----------
  function hasil(m) {
    if (!M.on) return; const a = M.aku, b = lawanku(), menang = m === a, kabur = M.akhir.sebab === 'kabur', t = Kata.ambil(kabur ? 'kabur' : 'akhir', M.seed, 60, { a: M.orang[m].name, b: M.orang[1 - m].name }); mauku = maunya = false; $('#hud').hidden = $('#jeda').hidden = $('#chat').hidden = true; Ejek.hide(); balonTutup(); Panggung.bersih();
    const [A, B] = $$('#hasil .muka'); A.innerHTML = potret(M.orang[a].tokoh, menang ? 1 : 3, Math.min(3, M.mati[a])); B.innerHTML = potret(M.orang[b].tokoh, menang ? 3 : 1, Math.min(3, M.mati[b])); teks('#h-skor', `${skor(a)} - ${skor(b)}`); Ejek.verdict($('#hasil h2'), menang ? 'Kamu menang!' : 'Kamu kalah', t); const c = M.catat; $('#hasil dl').innerHTML = [['Luka yang kamu kasih', c.luka.toLocaleString('id-ID')], ['Gesekan kena', c.gesek], ['Straight cable', c.lurus], ['Beruntun terpanjang', c.kombo]].map(([x, y]) => `<dt>${x}</dt><dd>${y}</dd>`).join('');
    Sfx.scene(.6); if (menang) { Sfx.win(); if (!kabur) setTimeout(() => Sfx.frog(.7), 1500); } else { Sfx.lose(); setTimeout(() => Sfx.meme(Kata.gag('akhir', M.seed, 60)), 700); } lagi(); $('#hasil').hidden = false;
  }
  function lagi() { const b = $('#h-lagi'), s = b.querySelector('span'); if (M.mode === 'bot') { b.disabled = false; teks(s, 'Tanding ulang'); return; } const ada = Net.live; b.disabled = !ada || mauku; teks(s, !ada ? 'Lawan sudah pergi' : mauku ? 'Nunggu jawaban...' : maunya ? 'Terima tantangan ulang' : 'Tanding ulang'); }
  $('#h-lagi').onclick = () => { if (M.mode === 'bot') { lawanBot(M.level); return; } mauku = true; Net.send({ t: 'again' }); lagi(); if (maunya && pemilikRoom) mulaiNet(); }; $('#h-menu').onclick = () => keluar();

  // ---------- room online ----------
  let teman = null; const susun = () => pemilikRoom ? [akuIni(), teman] : [teman, akuIni()], bentuk = () => ({ seed: M.seed, mulai: M.mulaiDi, mati: M.mati, peta: Aturan.peta });
  const okBentuk = s => s && Number.isInteger(s.seed) && Number.isFinite(s.mulai) ? { seed: s.seed, mulai: s.mulai, peta: Aturan.PETA[s.peta] ? s.peta : 0, mati: Array.isArray(s.mati) ? [0, 1].map(i => jepit(s.mati[i] | 0, 0, K.menang - 1)) : [0, 0] } : null;
  function mulaiNet() { if (!teman) return; const p = undiPeta(), st = { seed: benih(), peta: p, mulai: performance.now() + (p === Aturan.peta && !M.akhir ? 3800 : 4600) }; Net.send({ t: 'start', st }); mauku = maunya = false; M.mode = 'net'; M.host = true; mulai(st, susun(), 0); }
  function pesan(m) {
    if (m.t === 'full') { Net.close(); galatRoom('Room itu sudah penuh. Minta temanmu bikin room baru.'); return; }
    if (m.t === 'hello') { teman = { name: (typeof m.name === 'string' && m.name.trim() || 'Lawan').slice(0, 14), tokoh: Tokoh.cari(m.tokoh).id, id: typeof m.id === 'string' && /^[a-z0-9]{8,16}$/.test(m.id) ? m.id : '', uid: String(m.akun || '') }; if (M.on && M.mode === 'net') { M.urut = -1; M.tunda.length = 0; M.kabelL.clear(); /* nomor paketnya mulai dari awal lagi kalau halamannya dimuat ulang */ if (pemilikRoom && !M.akhir) Net.send({ t: 'start', st: bentuk(), lanjut: 1 }); } else if (pemilikRoom) mulaiNet(); return; }
    if (m.t === 'start' && !pemilikRoom) { const st = okBentuk(m.st); if (!st || !teman) return; if (m.lanjut && M.on && M.seed === st.seed) { M.mulaiDi = st.mulai; return; } const jalan = () => { M.mode = 'net'; M.host = false; mauku = maunya = false; mulai(st, susun(), 1); }; if (Net.siapJam) jalan(); else setTimeout(jalan, 350); return; }
    if (m.t === 'bye') { Net.close(); if (M.on && M.mode === 'net') { if (M.akhir) lagi(); else tamat(M.aku, 'kabur'); } else galatRoom('Temanmu keluar dari room.'); return; } if (!M.on || M.mode !== 'net') return;
    if (m.t === 'say') bilang(lawanku(), m.k | 0); else if (m.t === 'again') { maunya = true; if (mauku && pemilikRoom) mulaiNet(); else if (M.akhir) { lagi(); toast(`${teman.name} minta tanding ulang`); } } else pesanMain(m);
  }
  function galatRoom(t) { buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Belum tersambung'); teks('#room-pesan', t); }
  const cb = {
    onReady(k) { link = location.origin + location.pathname + '?room=' + k; teks('#room-judul', 'Room siap'); teks('#room-kode', k); if (typeof Sosial !== 'undefined') Sosial.room(k); $('#room-siap').hidden = false; teks('#room-pesan', 'Nunggu temanmu nyolok kabel. Biarkan halaman ini terbuka.'); },
    onConnect() { if (!M.on) teks('#room-pesan', 'Tersambung langsung! Mulai...'); Net.send({ t: 'hello', name: save.name, tokoh: save.tokoh, id: save.id, akun: uidku() }); }, onWait() { teks('#room-pesan', 'Temanmu belum membuka room-nya. Dicoba lagi...'); }, onMsg: pesan, onGerak: s => gerakLawan(s), onError(t) { if (!M.on) galatRoom(t); }
  };
  function gabung(k) { k = Net.cleanCode(k); pemilikRoom = false; teman = null; if (k.length !== 5) { galatRoom('Kode room isinya 5 huruf atau angka. Cek lagi dari temanmu.'); return; } buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Masuk ke ' + k); teks('#room-pesan', 'Manggil temanmu...'); Net.join(k, save.id, cb); }
  const bikin = () => { pemilikRoom = true; teman = null; buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Nyiapin room'); teks('#room-pesan', 'Sebentar...'); Net.host(cb); }; $('#buat').onclick = e => { if (e.isTrusted) pilihPeta('teman', bikin); else bikin(); /* dipencet sosial.js waktu mengundang teman */ }; $('#gabung').onsubmit = e => { e.preventDefault(); gabung($('#kode').value); }; $('#room-batal').onclick = () => { Net.close(); buka('teman'); };
  async function salin() { try { await navigator.clipboard.writeText(link); toast('Link tersalin'); } catch { teks('#room-pesan', 'Salin manual: ' + link); } } $('#salin').onclick = salin; $('#bagi').onclick = async () => { if (!navigator.share) return salin(); try { await navigator.share({ title: 'Kabel Nyolot', text: `${save.name} nantangin kamu duel kabel. Berani?`, url: link }); } catch { /* batal */ } };
  const undangan = Net.cleanCode(new URLSearchParams(location.search).get('room')); $('#terima').onclick = () => { history.replaceState(null, '', location.pathname); gabung(undangan); };
  addEventListener('pagehide', () => { kaburKah(); if (M.mode === 'net') Net.send({ t: pemilikRoom ? 'bye' : 'brb' }); });

  // ---------- mulai ----------
  async function awal() {
    if (save.peta >= 0) Aturan.pakai(save.peta); try { await Promise.race([document.fonts.load('20px Bungee'), new Promise(r => setTimeout(r, 2500))]); } catch { /* pakai huruf cadangan */ } if (!Panggung.mulai($('#layar'))) { $('#gagal').hidden = false; return; } Tokoh.susun(0, Tokoh.cari(save.tokoh), 0); terapkan(); segar(); document.body.classList.add('siap'); lalu = performance.now(); requestAnimationFrame(bingkai);
  }
  setelan(); buka(undangan.length === 5 ? 'undang' : 'utama'); awal(); Sfx.preload(); Sfx.music('mus_malam');
  return { buka, segar, hasil, jeda, jedaTutup, pajangan, lawanBot, pesan };
})();
