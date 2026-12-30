// Profil gabungan (level, gelar, lencana), teman, undangan main, dan rekor lawan teman. Dipakai halaman depan dan semua game.
// Pasang setelah akun.js: <script src="../sosial.js?v=1" data-dir="FOLDER" defer></script>. Tampilan di halaman depan ada di profil.js.
// Yang dipanggil game: Sosial.hasil({...}) sekali tiap pertandingan selesai, Sosial.kabur(uid) kalau keluar di tengah pertandingan online, dan Sosial.room(kode) waktu room siap. Sisanya otomatis.
// Semua lewat REST dan dicek berkala, bukan sambungan terus-menerus, karena paket gratis dijatah 100 sambungan.
const Sosial = (() => {
  const SELF = document.currentScript, DIR = SELF.dataset.dir || '', AKAR = new URL('./', SELF.src).href, KEY = 'warung-profil', q = s => document.querySelector(s);
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, baca = k => { try { return obj(JSON.parse(localStorage.getItem(k))); } catch { return {}; } }, UID = /^[A-Za-z0-9]{20,40}$/;
  const uid = () => (typeof Akun !== 'undefined' && Akun.uid) || '', masuk = () => typeof Akun !== 'undefined' && !!Akun.name;
  // Daftar game dari games.js, dimuat hanya kalau perlu
  let minta = null; const daftar = () => minta ||= new Promise(ok => { if (typeof GAMES !== 'undefined') return ok(GAMES); const s = document.createElement('script'); s.src = AKAR + 'games.js?v=25'; s.onload = () => ok(GAMES); s.onerror = () => { minta = null; ok([]); }; document.head.append(s); });

  // ---------- level dan gelar ----------
  const batas = l => 40 * l * (l - 1), level = xp => Math.floor((1 + Math.sqrt(1 + Math.max(0, xp) / 10)) / 2); // level 2 = 80 XP, level 5 = 800, level 10 = 3.600
  const GELAR = [[1, 'Pemula'], [3, 'Penantang'], [6, 'Andalan'], [10, 'Jagoan'], [15, 'Veteran'], [22, 'Grandmaster'], [30, 'Legenda']], gelar = l => GELAR.filter(g => l >= g[0]).pop()[1];

  // ---------- simpanan profil ----------
  // stat hanya boleh naik, karena dua perangkat digabung dengan mengambil yang terbesar (lihat blend di akun.js). owned = lencana. kini = runtunan (+ menang, - kalah)
  function awal() { // profil pertama kali: pertandingan yang sudah tercatat di tiap game ikut dihitung
    const p = { muka: 'kasual', xp: 0, kini: 0, owned: [], stat: {} }, isi = (g, m, w, l) => { m = Math.max(m | 0, (w | 0) + (l | 0)); if (!m) return; p.stat['main.' + g] = m; p.stat['menang.' + g] = w | 0; p.stat['kalah.' + g] = l | 0; p.xp += m * 10 + (w | 0) * 20; };
    const s = k => obj(baca(k).stat), r = (g, k) => { let w = 0, l = 0, d = 0; for (const x of Object.values(obj(baca(k).rec))) { w += x.w | 0; l += x.l | 0; d += x.d | 0; } isi(g, w + l + d, w, l); if (w) p.stat.teman = (p.stat.teman | 0) + w; };
    const a = s('archery-duel'), y = s('layangan-nyolot'), b = obj(obj(baca('pool-dompet-akun').data).stat), c = b.menang || b.kalah ? b : s('pool-dompet');
    isi('archery-duel', a.main, a.menang, a.kalah); isi('layangan', y.main, y.menang, (y.main | 0) - (y.menang | 0)); isi('pool', 0, c.menang, c.kalah); r('penalti', 'penalti-nyolot'); r('catur', 'catur-nyolot'); r('tembus-tembok', 'tembus-tembok');
    const m = ['pool-nyolot', 'layangan-nyolot'].map(k => baca(k).muka).find(v => typeof v === 'string'); if (m) p.muka = m; return p;
  }
  function profil() { const d = baca(KEY); if (!d.stat) { const p = awal(); p.owned = LENCANA.filter(l => l.syarat(p)).map(l => l.id); return p; } return { muka: /^[a-z]{3,16}$/.test(d.muka) ? d.muka : 'kasual', xp: Math.max(0, +d.xp || 0), kini: d.kini | 0, owned: Array.isArray(d.owned) ? d.owned : [], stat: obj(d.stat) }; }
  let titipT = 0; function simpan(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { return; } clearTimeout(titipT); titipT = setTimeout(samakan, 1500); dispatchEvent(new Event('profil-ganti')); }
  async function samakan() { if (!masuk()) return; try { if (await Akun.sync(KEY) === 'ganti') dispatchEvent(new Event('profil-ganti')); } catch { /* dicoba lagi lain kali */ } }
  const jumlah = (p, k) => Object.entries(p.stat).reduce((n, [a, v]) => n + (a.startsWith(k + '.') ? +v || 0 : 0), 0);

  // ---------- lencana ----------
  const S = (k, n) => +obj(baca(k).stat)[n] || 0, game = p => Object.keys(p.stat).filter(k => k.startsWith('main.') && p.stat[k] > 0).length;
  const IKON = {
    pintu: 'M5 21V9l7-5 7 5v12h-5v-6h-4v6z', bola: 'M12 3a9 9 0 1 0 .01 0zM3.500 10h17M3.500 14.500h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', mahkota: 'M4 18 3 7l5 4 4-7 4 7 5-4-1 11z', jempol: 'M8 21H4V11h4zm0-10 4-8c2 0 3 2 2 6h5c1.500 0 2 1.500 1.700 3l-1.500 7c-.3 1.300-1 2-2.500 2H8', api: 'M12 21c-5 0-7-3-7-7 0-4 4-5 4-11 4 2 5 5 5 7 1-.5 1.500-1.500 1.500-3 3 2 3.500 5 3.500 7 0 4-2 7-7 7z',
    sapu: 'M14 3l-3 9M7 12h8l2 9H4zM8.500 16.500V21M12.500 16.500V21', bendera: 'M6 21V3h12l-3 4.500 3 4.500H6', tanduk: 'M5 4c0 4 1 5 3 6 2-1 6-1 8 0 2-1 3-2 3-6 3 6 1 9-1 10 0 4-3 7-6 7s-6-3-6-7C4 13 2 10 5 4zM9.500 14.500h.01M14.500 14.500h.01', patah: 'M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 8-3l-1.500 5 4 1.500L12 21c7-5 9-8.500 9-12a4.500 4.500 0 0 0-8-3',
    pohon: 'M12 22v-7M12 15c-5 0-7-2-7-5 0-2 1-3 2-3.500C7.500 4 9.500 2.500 12 2.500S16.500 4 17 6.500c1 .5 2 1.500 2 3.500 0 3-2 5-7 5z', layang: 'M12 2l7 8-7 8-7-8zM12 18c0 2-3 2-3 4M12 2v16M5 10h14', kepala: 'M12 3a8 8 0 1 0 .01 0zM12 7.500a3.500 3.500 0 1 0 .01 0zM12 1v3M12 19v4M1 11h3M20 11h3', stik: 'M4 20 17 7l3-3M4 20l3-1L18.500 7.500M14 10l2 2', bidik: 'M12 5a7 7 0 1 0 .01 0zM12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6', pedang: 'M20.500 3.500 9.500 14.500l-2-2L18 3.500zM5 11.500l7.500 7.500M8.500 15.500 4 20', bulan: 'M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500zM16 4h4l-4 4h4'
  };
  const LENCANA = [
    { id: 'perdana', nama: 'Langkah Pertama', cara: 'Main satu pertandingan', ikon: 'pintu', w: '#34a853', syarat: p => jumlah(p, 'main') > 0 },
    { id: 'keliling', nama: 'Keliling Kampung', cara: 'Coba enam game yang berbeda', ikon: 'bola', w: '#0a7aff', syarat: p => game(p) >= 6 },
    { id: 'songong', nama: 'Mulai Songong', cara: 'Menang 10 kali', ikon: 'jempol', w: '#34a853', syarat: p => jumlah(p, 'menang') >= 10 },
    { id: 'besar', nama: 'Besar Kepala', cara: 'Menang 50 kali', ikon: 'mahkota', w: '#ff9500', syarat: p => jumlah(p, 'menang') >= 50 },
    { id: 'tampung', nama: 'Ko Semua Sa Tampung', cara: 'Menang 200 kali', ikon: 'mahkota', w: '#e0a100', syarat: p => jumlah(p, 'menang') >= 200 },
    { id: 'hoki', nama: 'Hoki Kok Bangga', cara: 'Menang 5 kali beruntun', ikon: 'api', w: '#ff6a2b', syarat: p => p.stat.runtun >= 5 },
    { id: 'paham', nama: 'Gua Kasih Paham', cara: 'Menang 10 kali beruntun', ikon: 'api', w: '#ff3b30', syarat: p => p.stat.runtun >= 10 },
    { id: 'setan', nama: 'Penakluk Setan', cara: 'Kalahkan bot paling susah', ikon: 'tanduk', w: '#3a3a40', syarat: p => p.stat.setan > 0 },
    { id: 'tega', nama: 'Tega Sama Teman', cara: 'Menang sekali lawan teman', ikon: 'patah', w: '#ff3b5c', syarat: p => p.stat.teman > 0 },
    { id: 'perusak', nama: 'Perusak Pertemanan', cara: 'Menang 25 kali lawan teman', ikon: 'patah', w: '#b3202c', syarat: p => p.stat.teman >= 25 },
    { id: 'kacung', nama: 'Kacung', cara: 'Kalah 10 kali', ikon: 'sapu', w: '#8a6a4a', syarat: p => jumlah(p, 'kalah') >= 10 },
    { id: 'kacung2', nama: 'Kacung Bersertifikat', cara: 'Kalah 50 kali', ikon: 'sapu', w: '#5b4636', syarat: p => jumlah(p, 'kalah') >= 50 },
    { id: 'surend', nama: 'Surend Dek', cara: 'Kalah 5 kali beruntun', ikon: 'bendera', w: '#6b7886', syarat: p => p.stat.apes >= 5 },
    { id: 'begadang', nama: 'Begadang', cara: 'Selesai main jam 12 sampai 4 pagi', ikon: 'bulan', w: '#26408f', syarat: p => p.stat.begadang > 0 },
    { id: 'kepala', nama: 'Spesialis Kepala', cara: 'Kena kepala 20 kali di Archery Duel', ikon: 'kepala', w: '#c2410c', syarat: () => S('archery-duel', 'kepala') >= 20 },
    { id: 'sergap', nama: 'Dicari Satu Dermaga', cara: 'Tumbangkan 200 lawan di Sergap', ikon: 'bidik', w: '#c7341a', syarat: () => S('sergap', 'kill') >= 200 },
    { id: 'tebas', nama: 'Tangan Kosong', cara: 'Tumbangkan 30 lawan pakai tinju atau jurus di Sergap', ikon: 'pedang', w: '#1e5f7a', syarat: () => S('sergap', 'tebas') + S('sergap', 'tinju') + S('sergap', 'jurus') >= 30 },
    { id: 'adidaya', nama: 'Pahlawan Kesiangan', cara: 'Tumbangkan 150 lawan di Adidaya', ikon: 'api', w: '#d9661c', syarat: () => S('adidaya', 'kill') >= 150 },
    { id: 'stik', nama: 'Kolektor Stik', cara: 'Punya 8 stik di 8-Ball Pool', ikon: 'stik', w: '#0e6b3a', syarat: () => Math.max(Object.keys(obj(baca('pool-dompet').kulit)).length, Object.keys(obj(obj(baca('pool-dompet-akun').data).kulit)).length) >= 8 }
  ];
  const medali = (l, n = 46) => `<svg viewBox="0 0 48 48" width="${n}" height="${n}" aria-hidden="true"><defs><linearGradient id="md" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".36"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".2"/></linearGradient></defs><circle cx="24" cy="24" r="23" fill="${l.w}"/><circle cx="24" cy="24" r="23" fill="url(#md)"/><circle cx="24" cy="24" r="19.800" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="1.100"/><path d="${IKON[l.ikon]}" transform="translate(12.600 12.600) scale(.95)" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;

  // ---------- hasil pertandingan ----------
  // o = { menang: 1 menang, 0 kalah, -1 seri; lawan: 'bot' atau 'net'; dari: daftar level bot, level: yang dipakai (yang terakhir di daftar = paling susah); uid: akun lawan, boleh kosong }
  function hasil(o) {
    const g = DIR, m = o.menang, p = profil(), naik = k => { p.stat[k] = (+p.stat[k] || 0) + 1; }, lv = level(p.xp), jam = new Date().getHours(); naik('main.' + g); naik((m > 0 ? 'menang.' : m === 0 ? 'kalah.' : 'seri.') + g); if (jam < 4) naik('begadang');
    p.kini = m > 0 ? Math.max(0, p.kini) + 1 : m === 0 ? Math.min(0, p.kini) - 1 : 0; if (p.kini > 0) p.stat.runtun = Math.max(+p.stat.runtun || 0, p.kini); else p.stat.apes = Math.max(+p.stat.apes || 0, -p.kini);
    const L = Object.keys(o.dari || {}), i = L.indexOf(o.level), t = i < 0 ? 0 : i === L.length - 1 ? 3 : Math.min(2, i), net = o.lawan === 'net'; p.xp += 10 + (m > 0 ? net ? 50 : 15 + 15 * t : m < 0 ? 10 : 0); if (m > 0 && net) naik('teman'); if (m > 0 && !net && t === 3) naik('setan');
    const baru = LENCANA.filter(l => !p.owned.includes(l.id) && l.syarat(p)); p.owned.push(...baru.map(l => l.id)); simpan(p); const lv2 = level(p.xp), kapan = 6500; // setelah ejekan dan layar hasil sempat tampil
    if (lv2 > lv) setTimeout(pita, kapan, { ikon: `<b class="lv">${lv2}</b>`, judul: 'Naik level ' + lv2, teks: gelar(lv2) !== gelar(lv) ? 'Gelar baru: ' + gelar(lv2) : gelar(lv2) }); for (const l of baru) setTimeout(pita, kapan, { ikon: medali(l), judul: l.nama, teks: 'Lencana baru. ' + l.cara });
    const u = String(o.uid || ''); if (net && masuk() && UID.test(u) && u !== uid()) { if (m === 0) catat(u); setTimeout(ajakKenalan, kapan + 600, u); }
  }
  // Keluar sengaja di tengah pertandingan online = kalah. Panggil sebelum identitas lawannya dibuang
  const kabur = u => hasil({ menang: 0, lawan: 'net', uid: u });
  // Rekor lawan teman: yang KALAH yang menambah angka lawannya, jadi kemenangan tidak bisa dipalsukan sendiri. a = kemenangan akun pertama, b = akun kedua (urut abjad)
  const pasangan = u => [uid(), u].sort(), jalur = u => pasangan(u).join('_'), UTANG = 'warung-utang', utang = () => { try { const v = JSON.parse(localStorage.getItem(UTANG)); return Array.isArray(v) ? v : []; } catch { return []; } };
  function catat(u) { const v = utang(); v.push([uid(), `duel/${jalur(u)}/${DIR}/${pasangan(u)[0] === u ? 'a' : 'b'}`]); try { localStorage.setItem(UTANG, JSON.stringify(v.slice(-30))); } catch { /* mode privat */ } bayar(); }
  let bayarT = null; const bayar = () => bayarT ||= (async () => { try { await siap(); for (let v; (v = utang()).length;) { if (v[0][0] === uid()) try { await Akun.api(v[0][1], 'PUT', { '.sv': { increment: 1 } }); } catch (e) { if (!e.status) throw e; /* ditolak: dibuang; tanpa internet: dicoba lagi nanti */ } const n = utang(); n.shift(); localStorage.setItem(UTANG, JSON.stringify(n)); } } catch { /* nanti */ } bayarT = null; })();
  async function rekor(u) { const d = obj(await Akun.api('duel/' + jalur(u))), k = pasangan(u)[0] === uid() ? ['a', 'b'] : ['b', 'a'], game = Object.entries(d).map(([g, v]) => ({ g, aku: +obj(v)[k[0]] || 0, dia: +obj(v)[k[1]] || 0 })); return { aku: game.reduce((n, x) => n + x.aku, 0), dia: game.reduce((n, x) => n + x.dia, 0), game }; }

  // ---------- kartu publik, teman, undangan ----------
  let mati = false, siapT = null, denyut = 0, selisih = 0; const kini = () => Date.now() + selisih, STEMPEL = { '.sv': 'timestamp' };
  async function hadir() { const p = profil(), r = await Akun.api('publik/' + uid(), 'PUT', { name: Akun.name, muka: p.muka, lv: level(p.xp), at: STEMPEL }); denyut = Date.now(); if (r && Number.isFinite(r.at)) selisih = r.at - Date.now(); }
  // Sekali per halaman: pasang kartu publik dan nama. Ditolak berarti aturan database belum diterbitkan, jadi semuanya berhenti dan tidak diulang-ulang
  const siap = () => siapT ||= (async () => { if (!masuk() || mati) throw new Error('belum'); try { await hadir(); if (localStorage.getItem('warung-nama') !== uid()) { await Akun.api('nama/' + Akun.name, 'PUT', uid()); localStorage.setItem('warung-nama', uid()); } } catch (e) { if (e.status === 401 || e.status === 403) mati = true; throw e; } })().catch(e => { siapT = null; throw e; });
  const kartu = async u => { const v = obj(await Akun.api('publik/' + u)); return typeof v.name === 'string' ? { uid: u, name: v.name.slice(0, 14), muka: String(v.muka || 'kasual'), lv: v.lv | 0, at: +v.at || 0, ada: kini() - v.at < 200000 } : null; };
  // Teman = dua-duanya saling menambahkan. false = diblokir
  async function teman(denganRekor) {
    await siap(); const k = obj(await Akun.api('kawan/' + uid())), L = await Promise.all(Object.keys(k).filter(u => k[u] === true && UID.test(u)).slice(0, 50).map(async u => { const [c, balas, r] = await Promise.all([kartu(u), Akun.api(`kawan/${u}/${uid()}`).catch(() => null), denganRekor ? rekor(u).catch(() => null) : null]); return c && { ...c, saling: balas === true, rekor: r }; }));
    return L.filter(Boolean).sort((a, b) => b.saling - a.saling || b.ada - a.ada || b.at - a.at);
  }
  const pinta = async () => { await siap(); return Object.entries(obj(await Akun.api('masuk/' + uid()))).filter(([u, v]) => UID.test(u) && v && typeof v.name === 'string').map(([u, v]) => ({ uid: u, name: v.name.slice(0, 14), at: +v.at || 0 })).sort((a, b) => b.at - a.at); };
  async function tambah(u) { await siap(); await Akun.api(`kawan/${uid()}/${u}`, 'PUT', true); const sudah = await Akun.api(`masuk/${uid()}/${u}`).catch(() => null); if (sudah) await Akun.api(`masuk/${uid()}/${u}`, 'DELETE'); else await Akun.api(`masuk/${u}/${uid()}`, 'PUT', { at: STEMPEL, name: Akun.name }).catch(e => { if (!e.status) throw e; }); return !!sudah; }
  async function cari(nama) { nama = String(nama).trim().toLowerCase(); if (!/^[a-z0-9_]{3,14}$/.test(nama)) throw new Error('Username 3 sampai 14 huruf, angka, atau garis bawah.'); if (nama === Akun.name) throw new Error('Itu kamu sendiri. Cari teman yang asli.'); await siap(); const u = await Akun.api('nama/' + nama); if (!u) throw new Error('Tidak ketemu. Pastikan dia sudah punya akun dan pernah masuk.'); return u; }
  const tolak = u => Akun.api(`masuk/${uid()}/${u}`, 'DELETE'), blokir = async u => { await Akun.api(`kawan/${uid()}/${u}`, 'PUT', false); await tolak(u); }, hapus = u => Akun.api(`kawan/${uid()}/${u}`, 'DELETE');
  async function ajakKenalan(u) { if (tanya.has(u)) return; tanya.add(u); try { await siap(); if (await Akun.api(`kawan/${uid()}/${u}`) !== null) return; const c = await kartu(u); if (!c) return; pita({ ikon: wajah(c), judul: `Jadikan ${c.name} teman?`, teks: 'Biar rekor kalian kelihatan dan gampang ngajak lagi.', lama: 11000, tombol: [['Tambah', async () => { try { await tambah(u); kabar(`${c.name} ditambahkan. Tinggal tunggu dia menerima.`); } catch { kabar('Belum berhasil. Cek internetmu.'); } }], ['Nanti', () => {}]] }); } catch { /* tidak apa-apa */ } } const tanya = new Set();
  const kabar = t => { if (typeof Jaga !== 'undefined') Jaga.kabar(t); };

  // ---------- undangan ----------
  const TTL = 300000, lihat = new Set(); let sibuk = false, permintaan = 0;
  const diMenu = () => { const a = q('a.more'); return !DIR || !!a && a.getClientRects().length > 0; }; // di dalam game, undangan hanya muncul di menu utama supaya tidak mengganggu pertandingan
  async function cek() {
    const layar = !document.hidden && diMenu(); if (sibuk || mati || !masuk() || navigator.onLine === false || !layar && !(izin() === 'granted' && Date.now() - cekT > 25000)) return; sibuk = true; cekT = Date.now(); // sedang bertanding atau di belakang: cukup lewat notifikasi perangkat
    try {
      await siap(); if (Date.now() - denyut > 120000) await hadir(); if (utang().length) bayar();
      for (const [u, v] of Object.entries(obj(await Akun.api('undang/' + uid())))) { if (!UID.test(u) || !v || !/^[a-z-]{2,20}$/.test(v.g) || !/^[A-Z0-9]{5}$/.test(v.k)) continue; if (kini() - v.at > TTL) { Akun.api(`undang/${uid()}/${u}`, 'DELETE').catch(() => {}); continue; } const k = u + v.at; if (!layar) { if (!dikabari.has(k)) { dikabari.add(k); notif(u, v); } } else if (!lihat.has(k)) { lihat.add(k); tawari(u, v); } }
      if (!DIR) { const n = Object.keys(obj(await Akun.api('masuk/' + uid()))).length; if (n !== permintaan) { permintaan = n; dispatchEvent(new Event('teman-ganti')); } }
    } catch { /* dicoba lagi nanti */ } sibuk = false;
  }
  // ---------- notifikasi perangkat ----------
  // Tanpa server pengirim, jadi hanya bisa muncul selama situsnya masih terbuka, walau di belakang aplikasi lain. iPhone hanya mengizinkannya dari aplikasi di Layar Utama
  const dikabari = new Set(); let cekT = 0; const izin = () => typeof Notification === 'undefined' || !('serviceWorker' in navigator) ? 'tidak' : Notification.permission;
  async function notif(u, v) {
    try {
      const g = (await daftar()).find(x => x.dir === v.g), nama = String(v.name || '').replace(/[^a-z0-9_]/g, '').slice(0, 14); if (!g || !nama) return; const r = await navigator.serviceWorker.getRegistration(AKAR); if (!r) return;
      await r.showNotification(`${nama} nantangin kamu`, { body: `Main ${g.name}. Berlaku 5 menit.`, icon: AKAR + 'logo-192.png', badge: AKAR + 'logo-192.png', tag: 'undang-' + u, renotify: true, vibrate: [90, 60, 90], data: { url: `${AKAR}${v.g}/?room=${v.k}&gas=1` } });
    } catch { /* tidak apa-apa */ }
  }
  async function mintaIzin() { if (izin() === 'tidak') return 'tidak'; const h = await Notification.requestPermission(); if (h === 'granted') kabar('Notifikasi undangan menyala.'); dispatchEvent(new Event('izin-ganti')); return h; }
  // Ditawarkan sekali di menu, sesudah masuk akun. Browser hanya mau bertanya sesudah tombol ditekan
  function tawarIzin() { if (izin() !== 'default' || !masuk() || mati || !diMenu() || document.hidden) return; try { if (localStorage.getItem('warung-notif')) return; localStorage.setItem('warung-notif', '1'); } catch { return; } pita({ ikon: '<b class="lv">!</b>', judul: 'Nyalakan notifikasi undangan?', teks: 'Biar kelihatan waktu teman nantangin, walau kamu lagi buka aplikasi lain.', lama: 20000, tombol: [['Nyalakan', mintaIzin], ['Nanti', () => {}]] }); }
  async function tawari(u, v) {
    const g = (await daftar()).find(x => x.dir === v.g); if (!g) return; const c = await kartu(u).catch(() => null); if (!c) return; const beres = () => Akun.api(`undang/${uid()}/${u}`, 'DELETE').catch(() => {});
    pita({ ikon: wajah(c), judul: `${c.name} nantangin kamu`, teks: `Main ${g.name}. Berani?`, lama: 40000, dulu: true, tombol: [['Gas', async () => { await Promise.race([beres(), new Promise(r => setTimeout(r, 900))]); top.location.href = `${AKAR}${v.g}/?room=${v.k}&gas=1`; }], ['Nanti', beres]] });
  }
  // Dipanggil game waktu room siap. Memasang tombol "Ajak teman" dan mengirim undangan yang dipesan dari halaman depan (?ajak=UID)
  let kode = '', tombol = null, pesanan = new URLSearchParams(location.search).get('ajak') || '';
  function room(k) {
    k = String(k || ''); if (k === kode) return; kode = /^[A-Z0-9]{5}$/.test(k) ? k : ''; if (tombol) tombol.hidden = !kode; if (!kode || !masuk() || mati) return; const s = q('#share,#bagi,#online-salin');
    if (!tombol && s) { tombol = document.createElement('button'); tombol.type = 'button'; tombol.id = 'ajakteman'; tombol.className = s.dataset.ajak || s.className.replace(/\bmain\b/, '').trim(); tombol.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 20.500c.5-4 3-6 7-6s6.500 2 7 6M19 8v6M16 11h6"/></svg><span>Ajak teman</span>'; tombol.onclick = pilihTeman; s.after(tombol); }
    if (UID.test(pesanan)) { const u = pesanan; pesanan = ''; kirim(u); }
  }
  async function kirim(u, nama) { try { await siap(); if (!nama) { const c = await kartu(u); nama = c ? c.name : 'temanmu'; } await Akun.api(`undang/${u}/${uid()}`, 'PUT', { at: STEMPEL, name: Akun.name, g: DIR, k: kode }); kabar(`Undangan terkirim ke ${nama}. Berlaku 5 menit.`); return true; } catch (e) { kabar(e.status ? 'Belum bisa diajak. Dia harus menerima pertemananmu dulu.' : 'Undangan belum terkirim. Cek internetmu.'); return false; } }
  // Sudah menekan Gas di pita undangan: tombol "Terima tantangan" di dalam game ditekan otomatis
  if (new URLSearchParams(location.search).get('gas')) { const u = new URL(location.href); u.searchParams.delete('gas'); history.replaceState(history.state, '', u); addEventListener('load', () => setTimeout(() => { const b = q('#accept,#terima'); if (b && b.getClientRects().length) b.click(); }, 700)); }
  if (pesanan) { const u = new URL(location.href); u.searchParams.delete('ajak'); history.replaceState(history.state, '', u); addEventListener('load', () => setTimeout(() => { if (!masuk() || !UID.test(pesanan)) return; const o = q('#s-utama [data-go=online]'); if (o) o.click(); setTimeout(() => { const b = q('#create,#buat,#online-buat-btn'); if (b) b.click(); }, o ? 350 : 0); }, 800)); }

  // ---------- tampilan kecil: pita (bertombol di atas, kabar lencana di bawah supaya judul ejekan tidak tertutup) dan jendela ajak ----------
  const wajah = c => typeof Muka !== 'undefined' ? Muka.face(c.muka, 'sombong', 0) : `<b class="lv">${c.name[0].toUpperCase()}</b>`; // name hanya huruf kecil, angka, dan garis bawah (dijaga aturan database)
  const CSS = `#swpita,#swajak{--p:#210a08f5;--k:#3a1712;--t:#fff3ec;--t2:#cda79b;--i:#ff8a5c2e;--b:#ffab78;--h:#6fdc8c;color-scheme:dark;box-sizing:border-box;color:var(--t);font:400 15px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;text-align:left;text-transform:none;letter-spacing:normal}
#swpita{position:fixed;z-index:86;left:50%;top:max(10px,var(--tepi-atas,env(safe-area-inset-top)));width:max-content;max-width:min(540px,calc(100vw - 20px));display:flex;align-items:center;gap:12px;padding:10px 16px 10px 11px;border:0;border-radius:26px;background:var(--p);box-shadow:inset 0 0 0 1px #ffb08a40,0 0 0 .5px #0000001f,0 10px 34px #00000040;transform:translate(-50%,-190%);visibility:hidden;transition:transform .42s cubic-bezier(.3,1.250,.45,1),visibility 0s .42s;pointer-events:none}#swpita.on{transform:translate(-50%,0);visibility:visible;transition-delay:0s}#swpita.on.klik{pointer-events:auto}
#swpita:not(.klik){top:auto;bottom:max(12px,var(--tepi-bawah,env(safe-area-inset-bottom)));transform:translate(-50%,190%)}#swpita.on:not(.klik){transform:translate(-50%,0)}
#swpita>i,#swajak li>i{flex:none;display:grid;width:44px;font-style:normal}#swpita>i svg,#swajak li svg{display:block;width:44px;height:44px;border-radius:50%}#swpita p,#swpita h4{margin:0;padding:0;color:inherit;font:inherit;text-shadow:none;-webkit-text-stroke:0}#swpita p{color:var(--t2)}#swpita h4{font-weight:650;font-size:16px;line-height:1.25}#swpita div{min-width:0}#swpita span{display:flex;gap:8px;flex:none}.lv{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:linear-gradient(#ea4a14,#b9150c);color:#fff;font:700 19px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;text-shadow:none}
#swpita button,#swajak button{min-width:0;min-height:40px;margin:0;padding:0 18px;border:0;border-radius:99px;background:var(--i);color:var(--b);font:650 15px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;letter-spacing:normal;text-transform:none;box-shadow:none;text-shadow:none;cursor:pointer;transition:transform .2s}#swpita button:first-child,#swajak li button{background:linear-gradient(#ea4a14,#b9150c);color:#fff}#swpita button:active,#swajak button:active{transform:scale(.95)}#swajak button:disabled{opacity:.5}
#swajak{margin:auto;width:min(410px,100% - 24px);max-height:calc(100dvh - 20px);overflow:auto;scrollbar-width:none;padding:18px;border:0;border-radius:32px;background:var(--p);box-shadow:inset 0 0 0 1px #ffb08a40,0 24px 70px #00000059}#swajak::backdrop{background:#0006}#swajak header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding-left:6px}#swajak h2{margin:0;color:inherit;font:700 22px/1.15 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;letter-spacing:-.015em;text-shadow:none}#swajak header button{width:40px;padding:0;color:inherit}#swajak p{margin:0 6px;color:var(--t2)}#swajak ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}#swajak li{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:20px;background:var(--k)}#swajak li div{flex:1;min-width:0}#swajak li b:not(.lv){font-weight:600;font-size:16px}#swajak small{display:block;font-size:14px;color:var(--t2)}#swajak small.ada{color:var(--h)}
@media (max-width:520px){#swpita{width:calc(100vw - 20px)}#swpita.klik{flex-wrap:wrap}#swpita div{flex:1}#swpita.klik span{width:100%}#swpita.klik button{flex:1}}@media (prefers-reduced-motion:reduce){#swpita{transition:none}}`;
  let gaya = false; const pasangGaya = () => { if (gaya) return; gaya = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };
  const antre = []; let el = null, tampil = null, pitaT = 0;
  function pita(o) { pasangGaya(); if (o.dulu) antre.unshift(o); else antre.push(o); if (!tampil) maju(); else if (o.dulu && !tampil.dulu) tutupPita(); }
  function maju() {
    tampil = antre.shift() || null; if (!tampil) return; if (!el) { el = document.createElement('div'); el.id = 'swpita'; el.setAttribute('role', 'status'); document.body.append(el); } const o = tampil; el.textContent = ''; el.classList.toggle('klik', !!o.tombol); const i = document.createElement('i'), d = document.createElement('div'), h = document.createElement('h4'), t = document.createElement('p'); i.innerHTML = o.ikon; h.textContent = o.judul; t.textContent = o.teks; d.append(h, t); el.append(i, d);
    if (o.tombol) { const s = document.createElement('span'); for (const [n, f] of o.tombol) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { tutupPita(); f(); }; s.append(b); } el.append(s); } void el.offsetWidth; el.classList.add('on'); clearTimeout(pitaT); pitaT = setTimeout(tutupPita, o.lama || 3800);
  }
  function tutupPita() { clearTimeout(pitaT); if (el) el.classList.remove('on'); setTimeout(maju, 330); }
  let box = null; async function pilihTeman() {
    pasangGaya(); if (!box) { box = document.createElement('dialog'); box.id = 'swajak'; box.setAttribute('aria-labelledby', 'swajakh'); box.innerHTML = '<header><h2 id="swajakh">Ajak teman</h2><button type="button" aria-label="Tutup">✕</button></header><p></p><ul></ul>'; box.querySelector('button').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); }; document.body.append(box); }
    const p = box.querySelector('p'), ul = box.querySelector('ul'); ul.textContent = ''; p.textContent = 'Memuat daftar teman…'; p.hidden = false; box.showModal();
    try { const L = (await teman()).filter(t => t.saling); p.textContent = L.length ? '' : 'Belum ada teman. Tambahkan dari halaman Teman di PhoenixArcade, atau kirim tautannya saja.'; p.hidden = !!L.length; for (const t of L) { const li = document.createElement('li'), i = document.createElement('i'), d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('small'), b = document.createElement('button'); i.innerHTML = wajah(t); n.textContent = t.name; s.textContent = t.ada ? 'Sedang online' : 'Terakhir ' + lalu(t.at); s.classList.toggle('ada', t.ada); b.type = 'button'; b.textContent = 'Ajak'; b.onclick = async () => { b.disabled = true; b.textContent = await kirim(t.uid, t.name) ? 'Terkirim' : 'Ajak'; if (b.textContent === 'Ajak') { b.disabled = false; p.hidden = false; p.textContent = `Undangan ke ${t.name} belum terkirim. Cek internetmu, lalu coba lagi.`; } else setTimeout(() => box.close(), 500); }; d.append(n, s); li.append(i, d, b); ul.append(li); } } catch { p.textContent = mati ? 'Fitur teman belum aktif. Pemilik situs perlu menerbitkan aturan database.' : 'Daftar teman belum bisa dimuat. Cek internetmu.'; }
  }
  const lalu = t => { const m = Math.max(1, Math.round((kini() - t) / 60000)); return m < 60 ? m + ' menit lalu' : m < 1440 ? Math.round(m / 60) + ' jam lalu' : Math.round(m / 1440) + ' hari lalu'; };

  // ---------- mulai ----------
  if (!baca(KEY).stat) simpan(profil()); // disimpan sebelum pertandingan pertama, supaya hasil lama tidak terhitung dua kali
  addEventListener('load', () => { if (DIR) setTimeout(samakan, 5000); setTimeout(cek, 3500); setInterval(cek, 15000); setTimeout(tawarIzin, 9000); }); addEventListener('akun-ganti', () => { siapT = null; mati = false; permintaan = 0; lihat.clear(); setTimeout(cek, 1500); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(cek, 600); });
  return { hasil, kabur, room, profil, simpan, level, batas, gelar, jumlah, LENCANA, medali, wajah, teman, pinta, tambah, cari, tolak, blokir, hapus, kirim, lalu, daftar, kabar, cek, izin, mintaIzin, masuk, siap, get uid() { return uid(); }, get mati() { return mati; }, get permintaan() { return permintaan; } };
})();
