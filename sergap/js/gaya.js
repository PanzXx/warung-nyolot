// Skin senjata, bilah, dan tampilan tokoh. Hanya beda rupa: kuatnya selalu sama.
// Skin dibeli pakai koin. Koin tidak disimpan sebagai saldo: saldo = koin yang pernah didapat (save.stat.koin) dikurangi harga barang di save.owned,
// supaya dua perangkat yang digabung tidak pernah menggandakan uang.
const Gaya = (() => {
  // tk = tingkat 1..4, sekaligus nomor corak di shader (GL.CORAK). w = warna cahaya efeknya
  const SKIN = [
    { id: 'elit', tk: 1, tingkat: 'Elit', nama: 'Parang Pesisir', harga: 400, ket: 'Corak batik parang, biru tua dan krem. Tanpa efek.', w: [.95, .82, .60], css: 'repeating-linear-gradient(-48deg,#10213f 0 9px,#eadcba 9px 11px,#b4632c 11px 14px,#eadcba 14px 16px)' },
    { id: 'special', tk: 2, tingkat: 'Special', nama: 'Arus Dalam', harga: 1000, ket: 'Badannya menyala mengalir. Peluru dan percikannya ikut hijau laut.', w: [.10, .95, .72], css: 'repeating-linear-gradient(112deg,#04262a 0 10px,#1cf0b9 11px 12px,#06383b 14px 22px)' },
    { id: 'legend', tk: 3, tingkat: 'Legend', nama: 'Raja Petir', harga: 2400, ket: 'Pelurunya sambaran listrik. Yang tumbang disambar petir dari langit.', w: [.50, .80, 1], css: 'linear-gradient(118deg,#0b1737 30%,#8fd6ff 31% 33%,#0b1737 34% 52%,#f1c766 53% 60%,#0b1737 61%)' },
    { id: 'myth', tk: 4, tingkat: 'Myth', nama: 'Phoenix', harga: 5000, ket: 'Bersayap dan terbakar. Tahan tombol isi peluru buat memanggil phoenix-nya.', w: [1, .42, .08], css: 'linear-gradient(100deg,#4d0508,#c81c0a 38%,#ff7a12 64%,#ffd45c)' }
  ];
  const BERSKIN = ['gledek', 'elang'], kode = (sen, id) => sen + '-' + id;
  const PEDANG = [
    { id: 'pisau', nama: 'Pisau' }, { id: 'golok', nama: 'Golok' }, { id: 'pedang', nama: 'Pedang Panjang' }, { id: 'keris', nama: 'Keris', butuh: ['tebas', 15, '15 kill pakai pedang'] }, { id: 'celurit', nama: 'Celurit', butuh: ['menang', 5, 'Menang 5 kali'] },
    { id: 'penggaris', nama: 'Penggaris Besi', butuh: ['mati', 50, 'Tumbang 50 kali'] }, { id: 'sapu', nama: 'Sapu Lidi', butuh: ['mati', 120, 'Tumbang 120 kali'] }
  ];
  const KABEL = [.78, .60, .34];
  // warna badan dan aksen tiap senjata tanpa skin
  const DASAR = { garuda: [[.36, .39, .42], [.88, .36, .18]], banteng: [[.24, .25, .27], [.52, .30, .15]], tawon: [[.95, .72, .18], [.17, .17, .19]], kilat: [[.88, .89, .91], [.18, .44, .80]], gledek: [[.27, .29, .31], [.80, .22, .16]], badak: [[.44, .46, .40], [.20, .21, .22]], elang: [[.16, .44, .48], [.93, .66, .20]], walet: [[.84, .78, .66], [.55, .30, .18]], gajah: [[.24, .32, .50], [.62, .64, .67]], cicak: [[.46, .64, .32], [.18, .19, .20]], macan: [[.70, .71, .74], [.80, .56, .24]], lebah: [[.96, .76, .20], [.16, .16, .18]] };
  let bebas = false; // akun yang memiliki semuanya
  const terbuka = (d, s) => bebas || !d.butuh || (s[d.butuh[0]] | 0) >= d.butuh[1], syarat = (d, s) => d.butuh ? `${d.butuh[2]} (${Math.min(d.butuh[1], s[d.butuh[0]] | 0)}/${d.butuh[1]})` : '', cari = (A, id) => A.find(d => d.id === id) || A[0];
  // Bawaan yang dikirim ke lawan: { u: senjata utama, k: senjata kedua, pedang, gledek: skin, elang: skin }
  const utama = Aturan.S.filter(s => !s.kedua && !s.tajam).map(s => s.id), kedua = Aturan.S.filter(s => s.kedua).map(s => s.id), ada = (A, v, d) => A.includes(v) ? v : d;
  function sah(g) { g = g && typeof g === 'object' ? g : {}; const c = SKIN.map(d => d.id), h = { u: ada(utama, g.u, 'garuda'), k: ada(kedua, g.k, 'cicak'), pedang: ada(PEDANG.map(d => d.id), g.pedang, 'pisau') }; for (const s of BERSKIN) h[s] = ada(c, g[s], ''); return h; }
  const skin = (sen, g) => g && g[sen] ? SKIN.find(d => d.id === g[sen]) || null : null, tingkat = (sen, g) => { const d = skin(sen, g); return d ? d.tk : 0; };
  // Badan .6 dan aksen .3: shader membedakan bagiannya dari angka ini
  const warna = (sen, g) => { const n = tingkat(sen, g), d = DASAR[sen] || DASAR.garuda; return n ? [[.6, .6, .6], [.3, .3, .3], n] : [d[0], d[1], 0]; };
  const punya = (sen, id, O) => bebas || O.includes(kode(sen, id)), harga = k => { const [s, id] = String(k).split('-'), d = SKIN.find(q => q.id === id); return d && BERSKIN.includes(s) ? d.harga : 0; };
  // Skin yang belum dibeli tidak pernah dibawa ke tanding, tapi pilihannya tetap tersimpan
  const dibawa = (g, O) => { const h = sah(g); for (const s of BERSKIN) if (h[s] && !punya(s, h[s], O)) h[s] = ''; return h; };
  const AWAL = 500, saldo = (stat, O) => bebas ? 999999 : Math.max(0, AWAL + (stat.koin | 0) - [...new Set(O)].reduce((n, k) => n + harga(k), 0));
  function undi(rnd = Math.random) { const p = A => A[Math.floor(rnd() * A.length)], sk = () => { const r = rnd(); return r < .45 ? '' : r < .7 ? 'elit' : r < .87 ? 'special' : r < .96 ? 'legend' : 'myth'; }; return sah({ u: p(utama), k: p(kedua), pedang: p(PEDANG).id, gledek: sk(), elang: sk() }); }
  const semua = s => PEDANG.filter(d => d.butuh && terbuka(d, s)).map(d => d.nama);
  function dekat(s) { let b = null, n = 0; for (const d of PEDANG) if (d.butuh && !terbuka(d, s)) { const v = (s[d.butuh[0]] | 0) / d.butuh[1]; if (v > n) { n = v; b = d; } } return b ? `${b.nama}: ${syarat(b, s)}` : ''; }
  const SLOT = [[.91, .28, .20], [.16, .50, .88], [.96, .74, .16], [.30, .70, .36]], SLOT_CSS = ['#ff5a45', '#4aa3ff', '#ffc53d', '#5fd16c'];
  return { SKIN, BERSKIN, kode, PEDANG, KABEL, DASAR, SLOT, SLOT_CSS, utama, kedua, terbuka, syarat, cari, sah, skin, tingkat, warna, punya, dibawa, harga, saldo, undi, semua, dekat, get bebas() { return bebas; }, set bebas(v) { bebas = v; } };
})();
