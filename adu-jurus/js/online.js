// Duel lawan teman: halaman room, pilih hero bareng, mulai, tanding ulang, sinyal putus, dan keluar. Hitungannya di gulung.js, sambungannya di net.js.
// Dua layar masing-masing menghitung duelnya sendiri dari tombol yang sama, jadi darah dan pemenangnya tidak pernah dikirim.
const Online = (() => {
  const $ = s => document.querySelector(s), { D, simpan, ke } = Main, BATAS = 12, acakId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
  // sesi = halaman yang sedang terbuka (dimuat ulang = baru), id = tab ini (tetap walau dimuat ulang, supaya kursinya tidak dianggap diisi orang lain)
  let tuan = false, link = '', teman = null, aku = false, dia = false, wDia = 0, arDia = -1, no = 0, G = null, hening = 0, lalu = 0, vonis = null, kiniDi = 0, unggul = 0, kirimDi = 0, benarDi = 0; const sesi = acakId(); let id = acakId();
  try { id = sessionStorage.getItem('adu-jurus-tab') || id; sessionStorage.setItem('adu-jurus-tab', id); } catch { /* mode privat */ }
  const uidku = () => typeof Akun !== 'undefined' && Akun.uid || '', main = () => G && Main.M.jenis === 'net' && !Main.M.usai, rapi = t => (typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, 14), namaku = () => rapi(D.nama) || rapi(typeof Akun !== 'undefined' && Akun.name) || 'Pendekar';

  // Pilihan yang dikirim ke lawan. Arenanya (-1 = acak) cuma dipakai kalau aku pembuat room
  const sahArena = n => Number.isInteger(n) && n >= -1 && n < Arena.DAFTAR.length, pilihanku = () => ({ t: 'pilih', w: D.w, ar: D.ar, siap: aku });
  // ---------- halaman room ----------
  function tahap(t, pesan = '', judul = '') { $('#online').dataset.tahap = t; for (const e of document.querySelectorAll('[data-di]')) e.hidden = !e.dataset.di.split(' ').includes(t); $('#o-pesan').textContent = pesan; if (judul) $('#o-judul').textContent = judul; if (!$('#nama').matches(':focus')) $('#nama').value = D.nama || rapi(typeof Akun !== 'undefined' && Akun.name) || ''; const r = D.rec.net; $('#o-rekor').textContent = r ? `Rekormu lawan teman: menang ${r.w || 0}, kalah ${r.l || 0}.` : ''; }
  function galat(t) { Net.close(); bersih(); if (Main.M.jenis === 'net' || $('#online').hidden) ke('online'); tahap('awal', t); }
  function bersih() { teman = null; arDia = -1; aku = dia = false; G = null; vonis = null; link = ''; $('#sinyal').hidden = true; if (typeof Sosial !== 'undefined') Sosial.room(''); }
  const cb = {
    onReady(k) { link = location.origin + location.pathname + '?room=' + k; $('#o-kode').textContent = k; tahap('room', 'Nunggu temanmu masuk. Biarkan halaman ini terbuka.', 'Kirim kode ini'); if (typeof Sosial !== 'undefined') Sosial.room(k); },
    onWait() { tahap('sambung', 'Temanmu belum membuka room-nya. Dicoba lagi...'); }, onError: galat, onGerak: paket, onMsg: pesan,
    onConnect() { Net.send({ t: 'hello', name: namaku(), akun: uidku(), sesi, no }); if (vonis) Net.send(vonis); if (teman) Net.send(pilihanku()); }
  };
  function buat() { tuan = true; bersih(); if ($('#online').hidden) ke('online'); tahap('sambung', 'Menyiapkan room...', 'Sebentar'); Net.host(cb); }
  function gabung(k) { k = Net.rapikan(k); if (k.length !== 5) { tahap('awal', 'Kode room isinya 5 huruf atau angka.'); return; } tuan = false; bersih(); if ($('#online').hidden) ke('online'); tahap('sambung', 'Memanggil temanmu...', 'Masuk ke ' + k); Net.join(k, id, cb); }
  // Meninggalkan room. Di tengah duel = menyerah
  function tutup() { if (main()) { if (typeof Sosial !== 'undefined') Sosial.kabur(teman && teman.uid || ''); Main.M.usai = true; } if (teman || link) Net.pamit({ t: 'bye', no, i: G && G.hasil }); else Net.close(); bersih(); }

  // ---------- pesan ----------
  function pesan(m) {
    if (m.t === 'full') { galat('Room itu sudah penuh. Minta temanmu membuat room baru.'); return; }
    if (m.t === 'hello') { const s = String(m.sesi || ''), ulang = teman && teman.sesi === s; if (!ulang && main()) Main.usai(Main.M.aku, 'kabur'); /* halamannya dimuat ulang di tengah duel */ teman = { nama: rapi(m.name) || 'Lawan', uid: String(m.akun || '').slice(0, 64), sesi: s }; if (!ulang) { dia = aku = false; if (Main.M.jenis !== 'net') ke('pilih'); Net.send(pilihanku()); } segar(); return; }
    if (!teman) return;
    if (m.t === 'pilih') { if (Laga.W[m.w]) { wDia = m.w; Panggung.jala(Laga.W[m.w].id).catch(() => {}); } if (!tuan && sahArena(m.ar) && m.ar !== arDia) { arDia = m.ar; if (m.ar >= 0) Main.pandang(m.ar); } dia = m.siap === true; segar(); if (tuan) coba(); }
    else if (m.t === 'mulai' && !tuan) { if (Array.isArray(m.w) && m.w.length === 2 && m.w.every(w => Laga.W[w]) && Number.isInteger(m.seed) && Number.isInteger(m.no) && sahArena(m.ar) && m.ar >= 0) { no = m.no; mulai(m.w, m.seed, m.ar); } }
    else if (m.t === 'benar' && !tuan) { if (G && m.no === no) G.pakaiBenar(m.n, m.S); }
    else if (m.t === 'vonis') { if (main() && m.no === no) Main.usai(1 - Main.M.aku, 'lama'); }
    else if (m.t === 'bye') { const sedang = main(), sudah = Main.M.jenis === 'net' && Main.M.usai; if (sedang) { if (m.no === no && (m.i === 0 || m.i === 1)) Main.usai(m.i); else Main.usai(Main.M.aku, 'kabur'); } const n = teman.nama; teman = null; aku = dia = false; if (tuan) Net.kosongkan(); else Net.close(); if (sedang || sudah) { segar(); return; } if (tuan) { ke('online'); tahap('room', n + ' keluar. Room-nya masih terbuka.', 'Kirim kode ini'); } else { bersih(); ke('online'); tahap('awal', n + ' menutup room-nya.'); } }
  }
  // Pembuat room yang memulai begitu dua-duanya siap
  function coba() { if (!aku || !dia || !teman || main()) return; const w = [D.w, wDia], seed = Math.floor(Math.random() * 2e9) + 1, ar = D.ar < 0 ? Math.floor(Math.random() * Arena.DAFTAR.length) : D.ar; no = no % 60000 + 1; Net.send({ t: 'mulai', w, seed, no, ar }); mulai(w, seed, ar); }
  function mulai(w, seed, ar) { aku = dia = false; vonis = null; hening = unggul = 0; lalu = performance.now(); const i = tuan ? 0 : 1, nama = ['Kamu', teman.nama]; if (i) nama.reverse(); Main.mulai('net', { w, seed, ar, aku: i, nama }); G = Main.M.G; kiniDi = performance.now(); }
  function siap() { if (!teman) return; aku = !aku; Net.send(pilihanku()); segar(); if (tuan) coba(); }
  function ganti() { if (!teman) return; aku = false; Net.send(pilihanku()); segar(); }
  // Tulisan yang ikut keadaan room, di layar pilih hero dan layar hasil
  function segar() {
    if (!$('#pilih').hidden) Main.pilihan(); const b = $('#lagi'); if (Main.M.jenis !== 'net') { b.disabled = false; b.textContent = 'Sekali lagi'; return; } b.disabled = !teman; b.textContent = !teman ? 'Lawan sudah pergi' : aku ? 'Nunggu lawan...' : dia ? 'Terima, tanding lagi' : 'Tanding lagi';
  }
  const status = () => !teman ? '' : !Net.live ? 'Sinyal putus, menyambung lagi...' : dia ? `${teman.nama} sudah siap, tinggal kamu.` : aku ? `Nunggu ${teman.nama} siap.` : `Lawanmu ${teman.nama}, masih memilih hero.`;

  // ---------- selama duel ----------
  function paket(b) {
    if (!G || new DataView(b).getUint8(1) !== (no & 255)) return; hening = 0; if (G.terima(b)) kiniDi = performance.now(); if (G.beda && tuan && performance.now() - benarDi > 700) { benarDi = performance.now(); const c = G.kirimBenar(); if (c) Net.send({ t: 'benar', no, ...c }); }
    if (document.hidden && Main.M.jenis === 'net') { for (let n = 0; n < 4 && G.kini < G.kiniL; n++) if (!Main.langkah()) break; kirim(true); } // tabnya disembunyikan: duelnya tetap jalan, jadi tidak bisa dipakai untuk menjeda
  }
  function kirim(paksa) { if (!G) return; const t = performance.now(); if (!paksa && t - kirimDi < 14) return; kirimDi = t; Net.gerak(G.bungkus(no)); }
  // Dua layar harus berada di langkah yang sama. Yang kedepanan melambat sedikit, yang ketinggalan mengejar sedikit, tidak terasa
  function laju() { if (!G) return 1; const t = performance.now(), d = G.kini - (G.kiniL + Math.min(12, (t - kiniDi + Net.ping / 2) / 16.667)); unggul += (Math.max(-20, Math.min(20, d)) - unggul) * .06; return 1 - Math.max(-.04, Math.min(.08, unggul * .012)); }
  // Tiap setengah detik: sinyal lawan dan angka ping
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1, (t - lalu) / 1000); lalu = t; if (teman && !$('#pilih').hidden) segar(); if (!main()) { if (!$('#sinyal').hidden) $('#sinyal').hidden = true; return; } hening += dt; const p = $('#ping'), v = Math.round(Net.ping), e = $('#sinyal'), ilang = hening > 1.5;
    p.textContent = ilang ? 'putus' : v + ' ms'; p.dataset.mutu = ilang || v > 180 ? 'jelek' : v > 100 ? 'lumayan' : 'bagus'; e.hidden = !ilang; if (ilang) e.querySelector('small').textContent = `Dianggap kabur dalam ${Math.max(0, Math.ceil(BATAS - hening))} detik`;
    if (hening > BATAS) { if (navigator.onLine === false) { galat('Internetmu putus di tengah duel. Yang ini tidak dihitung.'); return; } vonis = { t: 'vonis', no }; Net.send(vonis); Main.usai(Main.M.aku, 'kabur'); segar(); }
  }, 500);

  // ---------- tombol ----------
  async function salin() { try { await navigator.clipboard.writeText(link); $('#o-pesan').textContent = 'Link tersalin.'; } catch { $('#o-pesan').textContent = 'Salin manual: ' + link; } }
  $('#salin').onclick = salin; $('#bagi').onclick = async () => { if (!navigator.share) return salin(); try { await navigator.share({ title: 'Adu Jurus', text: `${namaku()} ngajak adu jurus. Berani?`, url: link }); } catch { /* batal */ } };
  // Bisa dipencet sosial.js sebelum gamenya selesai dimuat, jadi ditunggu sampai siap
  let tertunda = null; const nanti = f => { if (Main.siap) f(); else tertunda = f; }; $('#buat').onclick = () => nanti(buat); $('#gabung').onsubmit = e => { e.preventDefault(); const k = $('#kode').value; nanti(() => gabung(k)); };
  $('#nama').onchange = e => { D.nama = rapi(e.target.value); simpan(); }; $('#o-batal').onclick = () => { tutup(); tahap('awal'); };
  const undangan = Net.rapikan(new URLSearchParams(location.search).get('room')), buang = () => history.replaceState(null, '', location.pathname), diundang = undangan.length === 5; $('#terima').onclick = () => { buang(); nanti(() => gabung(undangan)); }; $('#o-nanti').onclick = () => { buang(); tahap('awal'); };
  if (diundang) { tahap('undang'); $('#menu').hidden = true; $('#online').hidden = false; } addEventListener('pagehide', () => { if (teman || link) tutup(); });
  addEventListener('akun-ganti', () => { if (!$('#online').hidden) tahap($('#online').dataset.tahap, $('#o-pesan').textContent); });
  return { buat, gabung, tutup, tahap, siap, ganti, status, segar, kirim, laju, usai(i) { if (G) G.hasil = i; }, diundang, awal() { if (tertunda) { const f = tertunda; tertunda = null; f(); } }, get teksSiap() { return aku ? 'Batal siap' : 'Siap'; }, get uid() { return teman ? teman.uid : ''; }, get ada() { return !!teman; }, get tamu() { return !!teman && !tuan; }, get arena() { return teman && !tuan ? arDia : -1; }, get G() { return G; } };
})();
