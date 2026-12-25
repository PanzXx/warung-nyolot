// Layar di luar pertandingan: lobi, pilih bot, toko, gaya, setelan, room online, chat, jeda, dan hasil.
const Menu = (() => {
  const buat = (t, k = '', isi = '') => { const e = document.createElement(t); if (k) e.className = k; if (isi) e.innerHTML = isi; return e; };
  let tab = 'kulit', lihat = '', pemilikRoom = false, link = '', mauku = false, maunya = false, jedaChat = 0;
  const GELAR = [[0, 'Bocah layangan'], [3, 'Anak genteng'], [10, 'Tukang potong'], [25, 'Jagoan kampung'], [60, 'Raja magrib']], gelar = () => GELAR.filter(g => save.stat.menang >= g[0]).at(-1)[1];

  function buka(id) {
    $('#menu').hidden = false; $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; }); $$('.nama').forEach(i => { i.value = save.name; }); segar(); if (id === 'toko') { lihat = ''; toko(); } if (id === 'profil') profil(); if (id === 'teman') rekor(); if (id === 'set') setelan(); pajangan();
  }
  function segar() { $$('.koin').forEach(e => teks(e, (Kait.koin ? Kait.koin() : save.cash).toLocaleString('id-ID'))); $('#chip .muka').innerHTML = Muka.face(save.muka); teks('#chip .nm', save.name); teks('#gelar', gelar()); }
  // Pemandangan di belakang menu: dua layangan terbang santai
  function pajangan() { if (M.on) return; Langit.pasang(0, { muka: save.muka, kulit: save.kulit, benang: save.benang, benjol: 0 }); if (Langit.pem[0].mode !== 'terbang' || Langit.sibuk || Langit.pem[1].mode !== 'terbang') Langit.segarkan(); Langit.pasang(1, { muka: save.muka === 'bapak' ? 'jelajah' : 'bapak', kulit: 'api', benang: 'emas', benjol: 0 }); for (const i of [0, 1]) Langit.pasang(i, { h: 1 - i * 0, sisa: 100, raut: 'biasa', loncat: 0 }); Langit.cuaca(1, .22); }

  // ---------- lawan bot ----------
  const WARNA = { defensif: 'var(--naik)', agresif: 'var(--sambar)', licik: '#7a4fb8' };
  for (const [k, L] of Object.entries(Bot.LV)) { const e = buat('div', 'papan', `<i class="muka">${Muka.face(L.muka, k === 'defensif' ? 'biasa' : 'sombong')}</i><b>${L.nama}</b><em style="--w:${WARNA[k]}">${L.gaya}</em><p>${L.ket}</p><button class="btn ${k === 'defensif' ? 'biru' : k === 'agresif' ? 'merah' : 'kuning'}" type="button">Tantang ${ikon('koin')}${L.hadiah}</button>`); e.querySelector('button').onclick = () => lawanBot(k); $('#lawan').append(e); }
  function lawanBot(k) { gaya = k; const L = Bot.LV[k]; lawan = { name: L.nama, muka: L.muka, kulit: L.kulit, benang: k === 'licik' ? 'pink' : k === 'agresif' ? 'emas' : 'putih', id: '' }; M.mode = 'bot'; M.aku = 0; mulai({ seed: Math.floor(Math.random() * 2 ** 31), sec: save.sec }); }

  // ---------- toko ----------
  const punya = id => save.owned.includes(id) || Kait.semua && Kait.semua(), daftar = () => tab === 'kulit' ? Kulit.DAFTAR : Kulit.BENANG, dipakai = () => save[tab], harga = k => Kait.gratis && Kait.gratis() ? 0 : k.harga;
  function gambarBenang(g, id, w, h) { const B = Kulit.benang(id).warna, titik = Array.from({ length: 25 }, (_, i) => [w * (.14 + .72 * i / 24), h * (.5 + Math.sin(i / 24 * Math.PI * 3) * .27)]); g.lineCap = g.lineJoin = 'round'; for (const [t, tinta] of [[.13, 1], [.072, 0]]) for (let i = 0; i < 24; i++) { g.lineWidth = Math.min(w, h) * t; g.strokeStyle = tinta ? Kulit.INK : B[Math.floor(i * (B.length > 1 ? .7 : 1)) % B.length]; g.beginPath(); g.moveTo(...titik[i]); g.lineTo(...titik[i + 1]); g.stroke(); } }
  function gambarBarang(c, id) { const g = c.getContext('2d'), { width: w, height: h } = c; g.clearRect(0, 0, w, h); if (tab === 'benang') gambarBenang(g, id, w, h); else { const s = Math.min(w, h); g.drawImage(Kulit.sprite(id, 384), (w - s) / 2, (h - s) / 2, s, s); } }
  function toko() {
    $$('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); if (!daftar().some(k => k.id === lihat)) lihat = dipakai(); const R = $('#rak'), y = R.scrollTop; R.textContent = '';
    for (const k of daftar()) { const b = buat('button'), c = buat('canvas'), s = buat('small', punya(k.id) ? dipakai() === k.id ? 'pakai' : 'punya' : '', dipakai() === k.id ? 'Dipakai' : punya(k.id) ? 'Punya' : ikon('koin') + harga(k)); b.type = 'button'; c.width = c.height = 208; gambarBarang(c, k.id); b.setAttribute('aria-label', k.nama); b.setAttribute('aria-pressed', k.id === lihat); b.append(c, s); b.onclick = () => { lihat = k.id; toko(); }; R.append(b); } R.scrollTop = y;
    const k = daftar().find(q => q.id === lihat), P = $('#pajang'), b = P.querySelector('button'), ada = punya(k.id), pakai = dipakai() === k.id, uang = Kait.koin ? Kait.koin() : save.cash; gambarBarang(P.querySelector('canvas'), k.id); teks(P.querySelector('b'), k.nama); teks(P.querySelector('p'), k.ket); b.className = 'btn ' + (ada ? 'biru' : 'hijau'); b.innerHTML = pakai ? 'Lagi dipakai' : ada ? 'Pakai' : uang >= harga(k) ? `Beli ${ikon('koin')}${harga(k)}` : `Kurang ${ikon('koin')}${harga(k) - uang}`; b.disabled = pakai || !ada && uang < harga(k);
    b.onclick = () => { if (!punya(k.id)) { if (!(Kait.koin && Kait.koin() !== save.cash)) save.cash -= harga(k); save.owned.push(k.id); Sfx.koin(); toast(`${k.nama} jadi milikmu`); } save[tab] = k.id; simpan(); segar(); pajangan(); toko(); };
  }
  $$('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; lihat = ''; toko(); }; });

  // ---------- gaya, catatan, setelan ----------
  function profil() { const T = $('#tokoh'); T.textContent = ''; for (const a of Muka.daftar) { const b = buat('button', '', Muka.face(a.id)); b.type = 'button'; b.setAttribute('aria-label', a.name); b.setAttribute('aria-pressed', a.id === save.muka); b.onclick = () => { save.muka = a.id; simpan(); segar(); pajangan(); profil(); }; T.append(b); } const s = save.stat; $('#catatan').innerHTML = [['Gelar', gelar()], ['Pertandingan', s.main], ['Menang', s.menang], ['Benang lawan diputusin', s.putusin], ['Layangan hilang', s.lepas], ['Nyangkut pohon', s.pohon]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }
  function rekor() { const e = $('#rekor'), R = Object.values(save.rec).sort((a, b) => b.at - a.at).slice(0, 6); e.textContent = R.length ? '' : 'Belum pernah lawan teman. Cari korban dulu.'; for (const r of R) { const d = buat('div'), a = buat('span'), b = buat('b'); a.textContent = r.name; b.textContent = `${r.w} - ${r.l}`; d.append(a, b); e.append(d); } }
  function setelan() { $('#v-mus').value = save.mus * 100; $('#v-sfx').value = save.sfx * 100; $('#bisu').innerHTML = $('#jeda-suara').innerHTML = ikon(save.mute ? 'bisu' : 'suara') + (save.mute ? 'Nyalakan suara' : 'Matikan suara'); Sfx.volumes(save.mus, save.sfx, save.mute); const D = $('#detik'); D.textContent = ''; for (const d of DETIK) { const b = buat('button'); b.type = 'button'; b.textContent = d + ' dtk'; b.setAttribute('aria-pressed', d === save.sec); b.onclick = () => { save.sec = d; simpan(); setelan(); }; D.append(b); } }
  for (const k of ['mus', 'sfx']) { $('#v-' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; setelan(); }; $('#v-' + k).onchange = () => { simpan(); if (k === 'sfx') Sfx.boing(); }; }
  $('#bisu').onclick = $('#jeda-suara').onclick = () => { save.mute = !save.mute; simpan(); setelan(); }; $('#ulang-tutor').onclick = () => { save.tutor = 0; simpan(); toast('Petunjuk muncul lagi waktu lawan bot'); };
  $$('.nama').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; simpan(); segar(); }; }); $$('[data-ke]').forEach(b => { b.onclick = () => buka(b.dataset.ke); });
  document.addEventListener('click', e => { if (e.target.closest('button,a')) { Sfx.unlock(); Sfx.click(); } }, true);

  // ---------- jeda dan chat ----------
  function jeda() { if (!M.on || M.akhir) return; setelan(); $('#jeda').hidden = false; } function jedaTutup() { $('#jeda').hidden = true; }
  $('#btn-menu').onclick = jeda; $('#jeda-lanjut').onclick = jedaTutup; $('#jeda-keluar').onclick = () => keluar(); $('#jeda').onclick = e => { if (e.target === e.currentTarget) jedaTutup(); };
  function bilang(i, k) { const e = k >= 100 && k < 200 ? Kata.EMOTE[k - 100] : '', mm = k >= 200 ? Sfx.MEMES[k - 200] : null, asli = Kata.SAYS[k], t = mm ? mm[1] : e || asli && Kata.isi(asli, namaDi(1 - i)); if (!t) return; balon(i, t, { emo: !!e, sec: 2.600 }); if (mm) Sfx.meme(mm[0]); else if (Sfx.GAGS[asli]) Sfx.meme(Sfx.GAGS[asli]); else if (k === 100 || k === 103) Sfx.frog(.7); }
  function kirim(k) { $('#chat').hidden = true; if (performance.now() < jedaChat) return; jedaChat = performance.now() + (k >= 200 ? 2200 : 900); bilang(0, k); if (M.mode === 'net') Net.send({ t: 'say', k }); else if (Math.random() < .5) nanti(1500, () => { if (M.on && !M.akhir) bilang(1, Math.random() < .5 ? 100 + Math.floor(Math.random() * Kata.EMOTE.length) : pilihAcak([0, 1, 4, 6, 10, 17, 21])); }); }
  function chat() { const S = $('#chat-kalimat'); S.textContent = ''; [...Kata.SAYS.keys()].sort((a, b) => (b >= 9) - (a >= 9) || a - b).forEach(i => { const b = buat('button'); b.type = 'button'; b.textContent = Kata.isi(Kata.SAYS[i], namaDi(1)); b.onclick = () => kirim(i); S.append(b); }); $('#chat').hidden = false; }
  Kata.EMOTE.forEach((s, i) => { const b = buat('button'); b.type = 'button'; b.textContent = s; b.onclick = () => kirim(100 + i); $('#chat-emote').append(b); }); Sfx.MEMES.forEach(([, s], i) => { const b = buat('button'); b.type = 'button'; b.textContent = s; b.onclick = () => kirim(200 + i); $('#chat-meme').append(b); });
  $('#btn-chat').onclick = chat; $('#chat').onclick = e => { if (e.target === e.currentTarget) $('#chat').hidden = true; };

  // ---------- hasil ----------
  function hasil(m, dapat) {
    const [a, b] = skorKu(), kabur = M.akhir.sebab === 'kabur', kalah = m === 0 ? lawan.name : save.name, t = m < 0 ? '' : Kata.ambil(kabur ? 'kabur' : 'menang', M.seed, 60, kalah); mauku = maunya = false; $('#hud').hidden = true; balonTutup(); const [A, B] = $$('#hasil .muka'); A.innerHTML = Muka.face(save.muka, m === 0 ? 'sombong' : m > 0 ? 'nangis' : 'biasa', Math.min(3, b)); B.innerHTML = Muka.face(lawan.muka, m === 1 ? 'sombong' : m === 0 ? 'nangis' : 'biasa', Math.min(3, a)); teks('#h-skor', `${a} - ${b}`);
    const J = $('#hasil h2'); if (m === 1) Ejek.verdict(J, 'Kamu kalah', t); else Ejek.verdict(J, m === 0 ? 'Kamu menang!' : 'Seri. Nggak ada yang bisa pamer', m === 0 ? t : ''); const F = $('#hasil figure'), g = F.querySelector('canvas').getContext('2d'); F.hidden = false; g.clearRect(0, 0, 400, 300);
    if (M.nyasar != null) { const T = Nyasar.TEMPAT[M.nyasar]; Nyasar.gambar(g, M.nyasar, save.kulit, 0, 0, 400, .6); teks(F.querySelector('figcaption'), `Layanganmu ${T.nama}, ${T.pas}`); } else { const l = g.createLinearGradient(0, 0, 0, 300); l.addColorStop(0, '#5668bd'); l.addColorStop(1, '#ffb884'); g.fillStyle = l; g.fillRect(0, 0, 400, 300); g.drawImage(Kulit.sprite(save.kulit, 384), 90, 40, 220, 220); teks(F.querySelector('figcaption'), 'Layanganmu pulang dengan selamat'); }
    const jujur = M.jujur[1] - 5, benar = M.jujur[0] - 3; $('#hasil dl').innerHTML = [['Ronde dimainkan', M.catat.ronde], ['Duel menang', a], ['Gertakan bohong', jujur ? `${jujur - benar} dari ${jujur}` : 'Belum pernah'], ['Gelar', gelar()]].map(([x, y]) => `<dt>${x}</dt><dd>${y}</dd>`).join(''); teks('#h-koin b', `+${dapat} koin`); lagi(); $('#hasil').hidden = false; if (dapat) setTimeout(Sfx.koin, 500);
  }
  function lagi() { const b = $('#h-lagi'), s = b.querySelector('span'); if (M.mode === 'bot') { b.disabled = false; teks(s, 'Tanding ulang'); return; } const ada = Net.live; b.disabled = !ada || mauku; teks(s, !ada ? 'Lawan sudah pergi' : mauku ? 'Nunggu jawaban...' : maunya ? 'Terima tantangan ulang' : 'Tanding ulang'); }
  $('#h-lagi').onclick = () => { if (M.mode === 'bot') { lawanBot(gaya); return; } mauku = true; Net.send({ t: 'again' }); lagi(); if (maunya && pemilikRoom) mulaiNet(); }; $('#h-menu').onclick = () => keluar();

  // ---------- room online ----------
  const aturanKu = () => ({ seed: M.seed, sec: M.sec }), sinkron = () => ({ t: 'sync', st: aturanKu(), log: M.log, k: M.log.length, lock: M.fase === 'pilih' && M.my.lock ? resmi(M.my) : null });
  const okPilihan = p => p && Aturan.GERAK.includes(p.g) && Number.isFinite(p.t) ? { g: p.g, t: Math.round(jepit(p.t, 10, 100)) } : null, okAturan = s => s && Number.isInteger(s.seed) ? { seed: s.seed, sec: DETIK.includes(s.sec) ? s.sec : 15 } : null;
  function mulaiNet() { const st = { seed: Math.floor(Math.random() * 2 ** 31), sec: save.sec }; Net.send({ t: 'start', st }); mauku = maunya = false; M.mode = 'net'; M.aku = 0; mulai(st); }
  function terimaKunci(k, p) { p = okPilihan(p); if (!p || !Number.isInteger(k) || k < M.log.length || k > M.log.length + 2) return; if (k === M.log.length && M.fase === 'pilih') { if (!M.its) { M.its = p; cekAdu(); } } else M.masuk[k] = p; }
  function pesan(m) {
    if (m.t === 'full') { Net.close(); galatRoom('Room itu sudah penuh. Minta temanmu bikin room baru.'); return; }
    if (m.t === 'hello') { lawan = { name: (typeof m.name === 'string' && m.name.trim() || 'Lawan').slice(0, 14), muka: Muka.daftar.some(a => a.id === m.muka) ? m.muka : 'kasual', kulit: Kulit.cari(m.kulit).id, benang: Kulit.benang(m.benang).id, id: typeof m.id === 'string' && /^[a-z0-9]{8,16}$/.test(m.id) ? m.id : '', uid: String(m.akun || '') }; if (M.on && M.mode === 'net') { M.gone = false; if (!M.akhir) Net.send(sinkron()); } else if (pemilikRoom) mulaiNet(); return; }
    if (m.t === 'start' && !pemilikRoom) { const st = okAturan(m.st); if (st) { M.mode = 'net'; M.aku = 1; mulai(st); } return; }
    if (m.t === 'sync') { samakan(m); return; } if (!M.on || M.mode !== 'net') return;
    if (m.t === 'say') bilang(1, m.k | 0); else if (m.t === 'again') { maunya = true; if (mauku && pemilikRoom) mulaiNet(); else if (M.akhir) { lagi(); toast(`${lawan.name} minta tanding ulang`); } } else if (m.t === 'brb' && !M.akhir) M.gone = true;
    else if (m.t === 'bye' || m.t === 'brb') { Net.close(); if (M.akhir) lagi(); else selesai({ menang: 0, sebab: 'kabur' }); } else if (m.t === 'lock') terimaKunci(m.k, { g: m.g, t: m.kuat }); else if (m.t === 'gertak' && m.k === M.log.length && M.fase === 'pilih' && Kata.GERTAK[m.j] && !M.klaim[1]) gertakLawan(m.j);
  }
  // Setelah tersambung lagi: susun ulang dari catatan lawan kalau halamanku baru dimuat, lalu ambil pilihannya yang terlewat
  function samakan(m) { const st = okAturan(m.st), log = (Array.isArray(m.log) ? m.log : []).slice(0, 60).map(l => Array.isArray(l) ? [okPilihan(l[0]), okPilihan(l[1])] : [null]); if (!st || log.some(l => l.includes(null))) return; if (!M.on || M.seed !== st.seed) { if (pemilikRoom) return; M.mode = 'net'; M.aku = 1; mulai(st, log); } if (log.length > M.log.length && log[M.log.length]) terimaKunci(M.log.length, log[M.log.length][1 - M.aku]); if (m.lock) terimaKunci(m.k, m.lock); }
  function galatRoom(t) { buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Belum tersambung'); teks('#room-pesan', t); }
  const cb = {
    onReady(k) { link = location.origin + location.pathname + '?room=' + k; teks('#room-judul', 'Room siap'); teks('#room-kode', k); if (typeof Sosial !== 'undefined') Sosial.room(k); $('#room-siap').hidden = false; teks('#room-pesan', 'Nunggu temanmu naik genteng. Biarkan halaman ini terbuka.'); },
    onConnect() { if (!M.on) teks('#room-pesan', 'Tersambung! Mulai...'); Net.send({ t: 'hello', name: save.name, muka: save.muka, kulit: save.kulit, benang: save.benang, id: save.id, akun: typeof Akun !== 'undefined' && Akun.uid || '' }); }, onWait() { teks('#room-pesan', 'Temanmu belum membuka room-nya. Dicoba lagi...'); }, onMsg: pesan, onError(t) { if (!M.on) galatRoom(t); }
  };
  function gabung(k) { k = Net.cleanCode(k); pemilikRoom = false; if (k.length !== 5) { galatRoom('Kode room isinya 5 huruf atau angka. Cek lagi dari temanmu.'); return; } buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Masuk ke ' + k); teks('#room-pesan', 'Manggil temanmu...'); Net.join(k, save.id, cb); }
  $('#buat').onclick = () => { pemilikRoom = true; buka('room'); $('#room-siap').hidden = true; teks('#room-judul', 'Nyiapin room'); teks('#room-pesan', 'Sebentar...'); Net.host(cb); }; $('#gabung').onsubmit = e => { e.preventDefault(); gabung($('#kode').value); }; $('#room-batal').onclick = () => { Net.close(); buka('teman'); };
  async function salin() { try { await navigator.clipboard.writeText(link); toast('Link tersalin'); } catch { teks('#room-pesan', 'Salin manual: ' + link); } } $('#salin').onclick = salin; $('#bagi').onclick = async () => { if (!navigator.share) return salin(); try { await navigator.share({ title: 'Adu Layangan', text: `${save.name} nantangin kamu adu layangan. Berani?`, url: link }); } catch { /* batal */ } };
  const undangan = Net.cleanCode(new URLSearchParams(location.search).get('room')); $('#terima').onclick = () => { history.replaceState(null, '', location.pathname); gabung(undangan); };
  addEventListener('pagehide', () => { kaburKah(); if (M.mode === 'net') Net.send({ t: pemilikRoom ? 'bye' : 'brb' }); });

  Langit.mulai($('#langit')); setelan(); buka(undangan.length === 5 ? 'undang' : 'utama'); Langit.langsung(); Sfx.preload(); Sfx.music('mus_sore'); if (document.fonts) document.fonts.load('20px "Lilita One"').then(() => { Kulit.segar(); if (!$('#s-toko').hidden) toko(); }).catch(() => {});
  return { buka, segar, hasil, jeda, jedaTutup, toko, pajangan, lawanBot, pesan };
})();
