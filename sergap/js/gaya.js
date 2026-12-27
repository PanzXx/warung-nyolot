// Corak senjata, pedang, kabel, dan tokoh. Hanya beda rupa: kuatnya selalu sama. Terbukanya dihitung dari save.stat, jadi tidak ada daftar milik.
const Gaya = (() => {
  // pola = nomor corak di shader (GL.CORAK). css = contoh warna di menu
  const CORAK = [
    { id: 'polos', nama: 'Bawaan', pola: 0, css: '#3b4048' },
    { id: 'loreng', nama: 'Loreng Kali', pola: 1, css: 'radial-gradient(circle at 25% 30%,#33421f 22%,transparent 24%),radial-gradient(circle at 70% 65%,#6b6638 26%,transparent 28%),#998c5c' },
    { id: 'jati', nama: 'Kayu Jati', pola: 2, css: 'repeating-linear-gradient(8deg,#4d2210 0 3px,#9e5424 5px 8px)', butuh: ['main', 3, 'Selesaikan 3 tanding'] },
    { id: 'angkot', nama: 'Angkot Senja', pola: 9, css: 'linear-gradient(#ed6b1a 0 22%,#f7b82e 22% 42%,#f2e6c2 42% 60%,#1a757a 60% 80%,#541c17 80%)', butuh: ['kill', 25, 'Kumpulkan 25 kill'] },
    { id: 'kawung', nama: 'Kawung', pola: 4, css: 'radial-gradient(ellipse 30% 46% at 30% 30%,#e6b86b 90%,transparent),radial-gradient(ellipse 30% 46% at 72% 70%,#e6b86b 90%,transparent),#3d1a09', butuh: ['menang', 3, 'Menang 3 kali'] },
    { id: 'mega', nama: 'Mega Mendung', pola: 3, css: 'radial-gradient(circle at 30% 60%,#eb3b29 14%,#f2f5eb 16% 20%,#4d9ee6 22% 34%,#f2f5eb 36% 39%,#1f4aa0 41% 60%,#081242 62%)', butuh: ['kepala', 20, '20 kill kena kepala'] },
    { id: 'ombak', nama: 'Ombak Kidul', pola: 7, css: 'repeating-linear-gradient(-12deg,#052b42 0 7px,#edf7f2 8px 9px,#148c94 10px 17px)', butuh: ['kait', 100, 'Pakai kabel 100 kali'] },
    { id: 'es', nama: 'Es Lilin', pola: 10, css: 'linear-gradient(90deg,#4dccee,#fa8cbd)', butuh: ['kill', 120, 'Kumpulkan 120 kill'] },
    { id: 'naga', nama: 'Sisik Naga', pola: 8, css: 'radial-gradient(circle at 50% 0,#08452b 40%,#c79e29 44% 52%,transparent 54%) 0 0/14px 12px,#062a1b', butuh: ['tebas', 40, '40 kill pakai pedang'] },
    { id: 'kunang', nama: 'Kunang-Kunang', pola: 6, css: 'radial-gradient(circle at 30% 35%,#bfff52 7%,transparent 12%),radial-gradient(circle at 68% 60%,#bfff52 6%,transparent 11%),#081312', butuh: ['menang', 12, 'Menang 12 kali'] },
    { id: 'lahar', nama: 'Lahar', pola: 5, css: 'linear-gradient(35deg,transparent 46%,#ff540d 48% 53%,transparent 55%),linear-gradient(-50deg,transparent 40%,#ff8a1f 43% 48%,transparent 50%),#120d0f', butuh: ['runtun', 6, '6 kill tanpa tumbang'] },
    { id: 'emas', nama: 'Emas Kawin', pola: 11, css: 'linear-gradient(120deg,#99590f,#f2c14e 40%,#fff0b8 50%,#d99a26 60%,#8a4f0c)', butuh: ['kill', 500, 'Kumpulkan 500 kill'] }
  ];
  const PEDANG = [
    { id: 'pisau', nama: 'Pisau' }, { id: 'golok', nama: 'Golok' }, { id: 'pedang', nama: 'Pedang Panjang' }, { id: 'keris', nama: 'Keris', butuh: ['tebas', 15, '15 kill pakai pedang'] }, { id: 'celurit', nama: 'Celurit', butuh: ['menang', 5, 'Menang 5 kali'] },
    { id: 'penggaris', nama: 'Penggaris Besi', butuh: ['mati', 50, 'Tumbang 50 kali'] }, { id: 'sapu', nama: 'Sapu Lidi', butuh: ['mati', 120, 'Tumbang 120 kali'] }
  ];
  const KABEL = [
    { id: 'tambang', nama: 'Tambang', w: [.78, .60, .34], css: '#c79957' }, { id: 'olor', nama: 'Kabel Olor', w: [.95, .42, .10], css: '#f26b1a' }, { id: 'gelasan', nama: 'Benang Gelasan', w: [.93, .95, 1], css: '#edf2ff', butuh: ['kait', 60, 'Pakai kabel 60 kali'] },
    { id: 'akar', nama: 'Akar Naga', w: [.25, .62, .28], css: '#409e47', butuh: ['kait', 250, 'Pakai kabel 250 kali'] }, { id: 'baja', nama: 'Kawat Baja', w: [.42, .52, .66], css: '#6b85a8', butuh: ['menang', 8, 'Menang 8 kali'] }
  ];
  // warna badan dan aksen tiap senjata waktu memakai corak Bawaan
  const DASAR = { garuda: [[.36, .39, .42], [.88, .36, .18]], banteng: [[.24, .25, .27], [.52, .30, .15]], tawon: [[.95, .72, .18], [.17, .17, .19]], kilat: [[.88, .89, .91], [.18, .44, .80]], gledek: [[.27, .29, .31], [.80, .22, .16]], badak: [[.44, .46, .40], [.20, .21, .22]], elang: [[.16, .44, .48], [.93, .66, .20]], walet: [[.84, .78, .66], [.55, .30, .18]], gajah: [[.24, .32, .50], [.62, .64, .67]], cicak: [[.46, .64, .32], [.18, .19, .20]], macan: [[.70, .71, .74], [.80, .56, .24]], lebah: [[.96, .76, .20], [.16, .16, .18]] };
  const terbuka = (d, s) => !d.butuh || (s[d.butuh[0]] | 0) >= d.butuh[1], syarat = (d, s) => d.butuh ? `${d.butuh[2]} (${Math.min(d.butuh[1], s[d.butuh[0]] | 0)}/${d.butuh[1]})` : '', cari = (A, id) => A.find(d => d.id === id) || A[0];
  // Bawaan yang dikirim ke lawan: { u: senjata utama, cu: coraknya, k: senjata kedua, ck, pedang, kabel }
  const utama = Aturan.S.filter(s => !s.kedua && !s.tajam).map(s => s.id), kedua = Aturan.S.filter(s => s.kedua).map(s => s.id), ada = (A, v, d) => A.includes(v) ? v : d;
  function sah(g) { g = g && typeof g === 'object' ? g : {}; const c = CORAK.map(d => d.id); return { u: ada(utama, g.u, 'garuda'), cu: ada(c, g.cu, 'polos'), k: ada(kedua, g.k, 'cicak'), ck: ada(c, g.ck, 'polos'), pedang: ada(PEDANG.map(d => d.id), g.pedang, 'pisau'), kabel: ada(KABEL.map(d => d.id), g.kabel, 'tambang') }; }
  const warna = (sen, corak) => { const d = DASAR[sen] || DASAR.garuda, c = cari(CORAK, corak); return c.pola ? [[.6, .6, .6], [.6, .6, .6], c.pola] : [d[0], d[1], 0]; };
  function undi(rnd = Math.random) { const p = A => A[Math.floor(rnd() * A.length)]; return sah({ u: p(utama), cu: p(CORAK).id, k: p(kedua), ck: p(CORAK).id, pedang: p(PEDANG).id, kabel: p(KABEL).id }); }
  const semua = s => [...CORAK, ...PEDANG, ...KABEL].filter(d => d.butuh && terbuka(d, s)).map(d => d.nama);
  function dekat(s) { let b = null, n = 0; for (const d of [...CORAK, ...PEDANG, ...KABEL]) if (d.butuh && !terbuka(d, s)) { const v = (s[d.butuh[0]] | 0) / d.butuh[1]; if (v > n) { n = v; b = d; } } return b ? `${b.nama}: ${syarat(b, s)}` : ''; }
  const SLOT = [[.91, .28, .20], [.16, .50, .88], [.96, .74, .16], [.30, .70, .36]], SLOT_CSS = ['#ff5a45', '#4aa3ff', '#ffc53d', '#5fd16c'];
  return { CORAK, PEDANG, KABEL, DASAR, SLOT, SLOT_CSS, utama, kedua, terbuka, syarat, cari, sah, warna, undi, semua, dekat };
})();
