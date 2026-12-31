// Isi halaman Profil (level, lencana, catatan), Teman (tambah, tantang, rekor), dan Laporan (khusus akun pemilik), serta kartu pemain di bawah daftar game.
// Datanya dari sosial.js, gayanya di depan.css, pindah halamannya di depan.js (event 'hal'). Hanya dipakai index.html halaman depan, sesudah muka.js, akun.js, dan sosial.js.
const Profil = (() => {
  const $ = (s, r = document) => r.querySelector(s), el = (t, c, teks) => { const e = document.createElement(t); if (c) e.className = c; if (teks !== undefined) e.textContent = teks; return e; }, btn = (teks, f, c) => { const b = el('button', c, teks); b.type = 'button'; b.onclick = f; return b; };
  const angka = n => Math.round(n).toLocaleString('id-ID'), muka = (id, raut) => Muka.face(id, raut || 'sombong', 0), nama = () => (typeof Akun !== 'undefined' && Akun.name) || 'Tamu';
  let tab = '', pemilik = false, buka = '', pt = 0; const tempat = t => $('#isi-' + t), masukAkun = () => $('#akunbtn').click();

  // ---------- kartu pemain di halaman Game ----------
  const progres = p => { const l = Sosial.level(p.xp), a = Sosial.batas(l), b = Sosial.batas(l + 1); return { l, persen: Math.min(100, (p.xp - a) / (b - a) * 100), kurang: b - p.xp }; };
  function cincin(p, g) { const i = el('i', 'cincin'); i.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="${g.persen < 1 ? 0 : g.persen.toFixed(1)} 200"${g.persen < 1 ? ' stroke-opacity="0"' : ''}/></svg><span>${muka(p.muka)}</span>`; return i; }
  function kartu() {
    const p = Sosial.profil(), g = progres(p), m = Sosial.jumlah(p, 'main'), K = $('#kartu'), d = el('div'); d.append(el('small', '', `Level ${g.l}, ${Sosial.gelar(g.l)}`), el('h3', '', nama()), el('p', '', m ? `${angka(m)} pertandingan, ${angka(Sosial.jumlah(p, 'menang'))} menang, ${Sosial.LENCANA.filter(l => p.owned.includes(l.id)).length} lencana. Kurang ${angka(g.kurang)} XP ke level ${g.l + 1}.` : 'Level dan lencanamu mulai terkumpul setelah pertandingan pertama.')); K.replaceChildren(cincin(p, g), d); K.hidden = false; titik();
  }
  const titik = () => { for (const t of document.querySelectorAll('.titik')) { t.textContent = Sosial.permintaan; t.hidden = !Sosial.permintaan; } };
  function tampil(t) { tab = t; sidik = ''; if (t === 'profil') isiProfil(); else if (t === 'teman') teman(); else if (t === 'laporan') laporan(); if (t === 'profil' && !pemilik && Sosial.masuk()) Akun.api('roles/' + Akun.uid).then(r => { if (r === 'admin' && !pemilik) { pemilik = true; if (tab === 'profil') isiProfil(); } }).catch(() => {}); }

  // ---------- profil ----------
  const baris = (teks, nilai, f) => { const b = el(f ? 'button' : 'div', 'brs', ''), s = el('span', '', nilai); if (f) { b.type = 'button'; b.onclick = f; s.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#i-panah"/></svg>'); } b.append(teks, s); return b; };
  async function isiProfil() {
    const isi = tempat('profil'), p = Sosial.profil(), g = progres(p), m = Sosial.jumlah(p, 'main'), w = Sosial.jumlah(p, 'menang'), A = el('div', 'kotak'), pot = el('div', 'kepala'), d = el('div'), C = cincin(p, g);
    d.append(el('b', '', nama()), el('small', '', `Level ${g.l}, ${Sosial.gelar(g.l)}`), el('small', '', `${angka(p.xp)} XP, kurang ${angka(g.kurang)} ke level ${g.l + 1}`)); pot.append(C, d);
    const M = el('div'); M.id = 'foto2'; for (const a of Muka.daftar) { const x = btn('', () => { const q = Sosial.profil(); q.muka = a.id; Sosial.simpan(q); $('span', C).innerHTML = muka(a.id); for (const y of M.children) y.setAttribute('aria-pressed', y === x); }); x.innerHTML = muka(a.id, 'biasa'); x.setAttribute('aria-label', 'Foto profil ' + a.name); x.setAttribute('aria-pressed', a.id === p.muka); M.append(x); } A.append(pot, M);
    const K = el('div', 'kotak angka'); for (const [n, v] of [['Main', angka(m)], ['Menang', angka(w)], ['Rasio menang', m ? Math.round(w / m * 100) + '%' : '0%'], ['Beruntun terbaik', angka(p.stat.runtun || 0)]]) { const k = el('div'); k.append(el('b', '', v), n); K.append(k); }
    const U = el('ul', 'kotak'); U.id = 'lencana'; for (const l of [...Sosial.LENCANA].sort((x, y) => p.owned.includes(y.id) - p.owned.includes(x.id))) { const li = el('li', p.owned.includes(l.id) ? '' : 'belum'); li.innerHTML = Sosial.medali(l, 60); li.append(el('b', '', l.nama), l.cara); U.append(li); }
    const T = el('ul', 'kotak daftar'); for (const x of await Sosial.daftar()) { if (x.santai) continue; const a = p.stat['main.' + x.dir] || 0, c = p.stat['menang.' + x.dir] || 0, li = el('li'), t = el('div'), n = ikon(x); t.append(el('b', 'n', x.name), el('small', '', a ? `${angka(a)} main, ${angka(c)} menang` : 'Belum pernah dimainkan')); li.append(n, t, el('span', 'kn', a ? Math.round(c / a * 100) + '%' : '')); T.append(li); }
    const G = el('div', 'kotak'); G.append(baris('Akun', Sosial.masuk() ? Akun.name : 'Masuk atau buat akun', masukAkun)); if (pemilik) G.append(baris('Laporan error', '', () => { location.hash = 'laporan'; }));
    if (tab === 'profil') isi.replaceChildren(A, K, el('h3', '', `Lencana, ${Sosial.LENCANA.filter(l => p.owned.includes(l.id)).length} dari ${Sosial.LENCANA.length}`), U, el('h3', '', 'Catatan per game'), T, el('h3', '', 'Akun'), G, el('p', 'ket', Sosial.masuk() ? 'Progresmu tersimpan di akun dan ikut ke perangkat lain.' : 'Kamu bermain sebagai tamu, jadi progresmu hanya tersimpan di perangkat ini.'));
  }
  const ikon = g => { const i = el('img', 'ikon'); i.src = g.dir + '/ikon.svg?v=5'; i.alt = ''; i.width = i.height = 54; i.loading = 'lazy'; return i; };

  // ---------- teman ----------
  let sidik = '', isiForm = null;
  async function teman(diam) {
    const isi = tempat('teman'); if (!Sosial.masuk()) { isi.replaceChildren(el('p', '', 'Masuk dulu untuk menambah teman, menantang mereka, dan menyimpan rekor pertemuan kalian. Akun cukup username dan PIN, tanpa email.'), btn('Masuk atau buat akun', masukAkun, 'tbl utama lebar')); return; }
    if (!diam) {
      const f = el('form'), n = el('input'), psn = el('p'); f.id = 'tambahkan'; f.className = 'kotak'; psn.className = 'ket'; n.placeholder = 'Username temanmu'; n.maxLength = 14; n.autocapitalize = 'none'; n.autocomplete = 'off'; n.spellcheck = false; n.setAttribute('aria-label', 'Username temanmu'); psn.setAttribute('role', 'status'); const b = el('button', 'tbl utama', 'Tambah'); f.append(n, b);
      f.onsubmit = async e => { e.preventDefault(); b.disabled = true; psn.className = 'ket'; psn.textContent = 'Mencari…'; try { const u = await Sosial.cari(n.value), jadi = await Sosial.tambah(u); psn.textContent = jadi ? 'Kalian sekarang berteman.' : `Permintaan terkirim. Tunggu ${n.value.trim().toLowerCase()} menerima.`; n.value = ''; teman(true); } catch (x) { psn.className = 'ket jelek'; psn.textContent = pesan(x); } b.disabled = false; };
      isi.replaceChildren(f, psn, el('div', 'daftarnya')); isiForm = psn; $('.daftarnya', isi).append(el('p', 'ket', 'Memuat daftar teman…'));
    }
    let P, T; try { [P, T] = await Promise.all([Sosial.pinta(), Sosial.teman(true)]); } catch (x) { if (tab === 'teman' && !diam && $('.daftarnya', isi)) $('.daftarnya', isi).replaceChildren(el('p', 'ket jelek', pesan(x))); return; }
    const D = $('.daftarnya', isi); if (tab !== 'teman' || !D) return; const s = JSON.stringify([P, T.map(t => [t.uid, t.name, t.muka, t.lv, t.ada, t.saling, t.rekor, t.ada ? 0 : Sosial.lalu(t.at)]), buka, Sosial.izin()]); if (s === sidik) return; sidik = s; // yang sama tidak digambar ulang, supaya tombolnya tidak berganti di bawah jari
    const games = await Sosial.daftar(), anak = []; const ulang = f => async e => { const b = e.currentTarget; b.disabled = true; try { await f(); sidik = ''; await teman(true); Sosial.cek(); } catch (x) { b.disabled = false; isiForm.className = 'ket jelek'; isiForm.textContent = pesan(x); } };
    if (P.length) { const U = el('ul', 'kotak daftar orang'); for (const x of P) { const li = el('li'), i = el('i', 'foto'), d = el('div'), a = el('div', 'aksi'); i.innerHTML = muka('kasual', 'biasa'); d.append(el('b', 'n', x.name), el('small', '', 'Ingin berteman denganmu')); a.append(btn('Terima', ulang(() => Sosial.tambah(x.uid)), 'tbl utama'), btn('Tolak', ulang(() => Sosial.tolak(x.uid)), 'tbl'), btn('Blokir', ulang(() => Sosial.blokir(x.uid)), 'tbl hapus')); li.append(i, d, a); U.append(li); } anak.push(el('h3', '', 'Permintaan'), U); }
    anak.push(el('h3', '', 'Temanmu')); if (!T.length) anak.push(el('p', 'ket', 'Belum ada. Tambahkan lewat username di atas, atau bermain online dengannya lalu tekan Tambah.')); const U = el('ul', 'kotak daftar orang');
    for (const t of T) {
      const li = el('li'), i = el('i', 'foto'), d = el('div'), a = el('div', 'aksi'), r = t.rekor; i.innerHTML = muka(t.muka, r && r.dia < r.aku ? 'nangis' : 'sombong'); d.append(el('b', 'n', t.name), el('small', t.ada ? 'ada' : '', !t.saling ? 'Belum menerima permintaanmu' : `Level ${t.lv}, ${t.ada ? 'sedang online' : 'terakhir ' + Sosial.lalu(t.at)}`));
      if (r && r.aku + r.dia) { const kenal = r.game.filter(x => games.some(g => g.dir === x.g)), lama = r.game.filter(x => !kenal.includes(x)), kata = kenal.map(x => `${games.find(g => g.dir === x.g).name} ${x.aku}–${x.dia}`); if (lama.length) kata.push(`game lama ${lama.reduce((n, x) => n + x.aku, 0)}–${lama.reduce((n, x) => n + x.dia, 0)}`); d.append(el('small', 'kn', `Rekor ${r.aku}–${r.dia}, ${r.aku > r.dia ? 'kamu unggul' : r.aku < r.dia ? 'kamu tertinggal' : 'imbang'}`), el('small', '', kata.join(', '))); }
      if (t.saling) a.append(btn(buka === t.uid ? 'Tutup' : 'Tantang', () => { buka = buka === t.uid ? '' : t.uid; teman(true); }, 'tbl utama')); a.append(btn('Hapus', e => { const b = e.currentTarget; if (b.dataset.yakin) return ulang(() => Sosial.hapus(t.uid))(e); b.dataset.yakin = 1; b.textContent = 'Yakin hapus?'; setTimeout(() => { delete b.dataset.yakin; b.textContent = 'Hapus'; }, 3500); }, 'tbl hapus')); li.append(i, d, a);
      if (buka === t.uid) { const G = el('div', 'pilihgame'), R = el('div'); G.append(el('small', '', `Pilih gamenya. Undangan langsung terkirim ke ${t.name} begitu room siap.`), R); for (const g of games) { if (!g.online) continue; const x = el('a'); x.href = `${g.dir}/?ajak=${t.uid}`; x.append(ikon(g), g.name); R.append(x); } li.append(G); } U.append(li);
    }
    if (T.length) anak.push(U); const z = Sosial.izin(), N = el('div', 'kotak notif'), nk = el('div'), iph = /iP(hone|ad|od)/.test(navigator.userAgent);
    nk.append(el('b', 'n', 'Notifikasi undangan'), el('small', '', z === 'granted' ? 'Menyala. Muncul selama situs ini masih terbuka, termasuk di belakang aplikasi lain.' : z === 'denied' ? 'Diblokir. Izinkan lewat pengaturan situs di browsermu.' : z === 'tidak' ? iph ? 'Di iPhone, tambahkan dulu situs ini ke Layar Utama, lalu buka dari sana.' : 'Browser ini belum mendukungnya.' : 'Kasih tahu waktu teman nantangin, walau kamu lagi buka aplikasi lain.')); N.append(nk); if (z === 'default') N.append(btn('Nyalakan', () => Sosial.mintaIzin().then(() => { sidik = ''; teman(true); }), 'tbl utama')); anak.push(N); D.replaceChildren(...anak);
  }
  const pesan = x => Sosial.mati ? 'Fitur teman belum aktif. Pemilik situs perlu menerbitkan aturan database.' : x && !x.status && /[a-z] [a-z]/.test(x.message) && !/fetch|load|network/i.test(x.message) ? x.message : 'Gagal tersambung. Cek internetmu, lalu coba lagi.';

  // ---------- laporan error (dibaca dan dihapus hanya oleh akun pemilik, dijaga aturan database) ----------
  async function laporan() {
    const isi = tempat('laporan'); isi.replaceChildren(el('p', '', 'Memuat laporan…')); let d; try { d = await Akun.api('lapor'); } catch (x) { isi.replaceChildren(el('p', 'ket jelek', x.status ? 'Belum bisa dibaca. Terbitkan dulu aturan database yang terbaru.' : pesan(x))); return; } if (tab !== 'laporan') return;
    const L = Object.entries(d || {}).flatMap(([g, k]) => Object.entries(k || {}).map(([n, v]) => ({ g, n, ...v }))).sort((a, b) => b.at - a.at); if (!L.length) { isi.replaceChildren(el('p', '', 'Tidak ada laporan. Kalau terjadi error di perangkat pemain, catatannya muncul di sini.')); return; }
    const games = await Sosial.daftar(), U = el('ul', 'kotak daftar'); U.id = 'laporan'; for (const x of L) { const li = el('li'), t = el('div'); t.append(el('b', 'n', `${{ error: 'Error', 'janji gagal': 'Proses gagal', 'tombol mati': 'Tombol macet' }[x.j] || x.j} di ${(games.find(g => g.dir === x.g) || { name: x.g === 'depan' ? 'halaman depan' : x.g }).name}`), el('code', '', `${x.m}${x.f ? '\n' + x.f : ''}`), el('small', '', `${x.b}. ${x.n} kali, terakhir ${Sosial.lalu(x.at)}.`)); li.append(t, btn('Hapus', async e => { e.currentTarget.disabled = true; try { await Akun.api(`lapor/${x.g}/${x.n}`, 'DELETE'); li.remove(); if (!U.children.length) laporan(); } catch { Sosial.kabar('Belum terhapus. Cek internetmu.'); } }, 'tbl hapus')); U.append(li); }
    isi.replaceChildren(U);
  }

  function pasang() {
    kartu(); addEventListener('hal', e => tampil(e.detail)); tampil(Hal.kini); setInterval(() => { if (tab === 'teman' && !document.hidden) teman(true); }, 25000);
    addEventListener('profil-ganti', () => { clearTimeout(pt); pt = setTimeout(kartu, 50); }); addEventListener('akun-ganti', () => { pemilik = false; buka = ''; setTimeout(() => { kartu(); tampil(tab); }, 50); }); addEventListener('teman-ganti', () => { titik(); if (tab === 'teman') teman(true); }); addEventListener('pageshow', e => { if (e.persisted) { kartu(); tampil(tab); } });
  }
  return { pasang };
})();
