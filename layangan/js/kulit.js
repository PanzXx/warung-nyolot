// Gambar layangan dan daftar toko. Semua layangan digambar di kotak -50..50 dengan hidung di atas, lalu disimpan sebagai gambar jadi supaya ringan.
// Kulit dan benang cuma gaya, tidak menambah kekuatan.
const Kulit = (() => {
  const INK = '#2a1610', bulat = Math.PI * 2;
  const DAFTAR = [
    { id: 'karung', nama: 'Karung Beras', harga: 0, ket: 'Modal nol, bekas beras 5 kg.', ekor: ['#e9dcc0', '#c23b2e'] },
    { id: 'klasik', nama: 'Layangan Warung', harga: 0, ket: 'Dua ribuan, dapat benang.', ekor: ['#ffd23f', '#e8323c'] },
    { id: 'koran', nama: 'Koran Kemarin', harga: 120, ket: 'Beritanya: sandal hilang di masjid.', ekor: ['#f2efe6', '#8d8779'] },
    { id: 'semangka', nama: 'Semangka', harga: 200, ket: 'Seger dilihat, perih kalau putus.', ekor: ['#3fae49', '#ff5a5f'] },
    { id: 'tilang', nama: 'Surat Tilang', harga: 280, ket: 'Terbang tanpa helm.', ekor: ['#8fc3ff', '#e8323c'] },
    { id: 'kolor', nama: 'Kolor Bapak', harga: 380, ket: 'Dicari sejak hari Selasa.', ekor: ['#7fc4ff', '#ffffff'] },
    { id: 'ikan', nama: 'Lele Terbang', harga: 480, ket: 'Kabur dari ember pecel lele.', ekor: ['#5c6b84', '#aebbd0'] },
    { id: 'sandal', nama: 'Sandal Emak', harga: 600, ket: 'Sekali lempar, pasti kena.', ekor: ['#2f8de0', '#ffffff'] },
    { id: 'kelelawar', nama: 'Kalong', harga: 750, ket: 'Keluarnya habis magrib.', ekor: ['#6a3fa0', '#241736'] },
    { id: 'pocong', nama: 'Pocong Loncat', harga: 950, ket: 'Kali ini beneran terbang.', ekor: ['#f3f1e6', '#b9b39c'] },
    { id: 'api', nama: 'Api Ngamuk', harga: 1200, ket: 'Buat yang tariknya mentok terus.', ekor: ['#ffb300', '#ff3d1f'] },
    { id: 'naga', nama: 'Naga RT 05', harga: 2000, ket: 'Iurannya setahun sekampung.', ekor: ['#ff3d3d', '#ffd23f'] }
  ];
  const BENANG = [
    { id: 'putih', nama: 'Benang Jahit', harga: 0, warna: ['#ffffff'], ket: 'Diambil dari mesin jahit Emak.' },
    { id: 'hijau', nama: 'Gelasan Ijo', harga: 150, warna: ['#a8ff5e'], ket: 'Dijemur di pagar orang.' },
    { id: 'pink', nama: 'Gelasan Pink', harga: 150, warna: ['#ff8fd0'], ket: 'Tetap bisa motong.' },
    { id: 'emas', nama: 'Benang Emas', harga: 500, warna: ['#ffd94a', '#fff3b0'], ket: 'Berkilau, dompetnya nangis.' },
    { id: 'listrik', nama: 'Kabel PLN', harga: 900, warna: ['#7ff0ff', '#3aa0ff', '#ffffff'], ket: 'Jangan ditiru di rumah.' },
    { id: 'pelangi', nama: 'Pelangi', harga: 1300, warna: ['#ff5a5f', '#ffb52e', '#ffe94a', '#6fe06a', '#5ab8ff', '#b984ff'], ket: 'Habis hujan, terbit kamu.' }
  ];
  const cari = id => DAFTAR.find(k => k.id === id) || DAFTAR[0], benang = id => BENANG.find(k => k.id === id) || BENANG[0];

  const P = d => new Path2D(d);
  const WAJIK = P('M0-50C16-40 32-24 43-10 28 12 12 34 0 50-12 34-28 12-43-10-32-24-16-40 0-50z');
  const tera = (g, j, w = 4) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke(j); };
  // Kertas: warna dasar, hiasan yang dipotong mengikuti bentuk, lipatan gelap di kanan, kilap di kiri atas, rangka bambu, garis tepi
  function kertas(g, j, warna, hias, rangka = true) {
    g.fillStyle = warna; g.fill(j); g.save(); g.clip(j); if (hias) hias(g);
    g.fillStyle = '#3a140026'; g.fillRect(0, -60, 70, 130); let l = g.createLinearGradient(-40, -44, 34, 48); l.addColorStop(0, '#ffffff70'); l.addColorStop(.38, '#ffffff00'); l.addColorStop(1, '#3a140038'); g.fillStyle = l; g.fillRect(-70, -60, 140, 130); g.restore();
    if (rangka) for (const [w, c] of rangka === 'samar' ? [[2.6, '#3a140024']] : [[4.6, INK], [2.4, '#e0ab62']]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 46); g.moveTo(-40, -10); g.quadraticCurveTo(0, -34, 40, -10); g.stroke(); }
    tera(g, j);
  }
  const tulis = (g, t, x, y, s, c = INK, f = '"Lilita One","Arial Black",sans-serif') => { g.fillStyle = c; g.font = `${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const kotak = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, bola = (g, x, y, r, c, tepi = 0) => { g.beginPath(); g.arc(x, y, r, 0, bulat); g.fillStyle = c; g.fill(); if (tepi) { g.lineWidth = tepi; g.strokeStyle = INK; g.stroke(); } };
  const mata = (g, x, y, r, px = 0, py = 1) => { bola(g, x, y, r, '#fff', 2.4); bola(g, x + px, y + py, r * .5, INK); bola(g, x + px - r * .18, y + py - r * .18, r * .16, '#fff'); };

  const GAMBAR = {
    karung: g => kertas(g, WAJIK, '#e8d9b6', () => { g.strokeStyle = '#c6b288'; g.lineWidth = 1; for (let i = -60; i < 60; i += 5) { g.beginPath(); g.moveTo(i, -60); g.lineTo(i, 60); g.moveTo(-60, i); g.lineTo(60, i); g.stroke(); } kotak(g, -60, -20, 120, 5, '#c23b2e'); kotak(g, -60, 17, 120, 5, '#c23b2e'); tulis(g, 'BERAS', 0, -4, 17, '#1f5fae'); tulis(g, '5 KG', 0, 9.5, 11, '#c23b2e'); g.save(); g.translate(13, 27); g.rotate(-.5); kotak(g, -7, -6, 14, 12, '#7fae5a'); g.setLineDash([2.5, 2]); g.lineWidth = 1.4; g.strokeStyle = INK; g.strokeRect(-7, -6, 14, 12); g.restore(); }, 'samar'),
    klasik: g => kertas(g, WAJIK, '#ffd23f', () => { g.fillStyle = '#e8323c'; g.fill(P('M-60-60H60V-10C40-10 26-16 0-16S-40-10-60-10z')); g.fill(P('M0 60 22 14 0 24-22 14z')); bola(g, 0, 2, 11, '#fff', 0); g.fillStyle = '#e8323c'; g.fill(P('M0-7 2.600-.5 9.500 0 4.200 4.400 6 11 0 7.300-6 11-4.200 4.400-9.500 0-2.600-.5z')); }),
    koran: g => kertas(g, WAJIK, '#f4f0e4', () => { tulis(g, 'WARTA RT', 0, -25, 7); kotak(g, -34, -20, 68, 1.6, INK); tulis(g, 'SANDAL', 0, -11, 12); tulis(g, 'HILANG!', 0, 0, 12, '#c23b2e'); g.fillStyle = '#9a9484'; for (let y = 9; y < 46; y += 4) { g.fillRect(-30, y, 27, 1.7); if (y > 26) g.fillRect(3, y, 27, 1.7); } kotak(g, 3, 8, 18, 15, '#c9c2ae'); g.lineWidth = 3; g.strokeStyle = '#5b5546'; g.stroke(P('M7 19c3-6 7-7 10-5')); }, 'samar'),
    semangka: g => kertas(g, WAJIK, '#3fae49', () => { g.strokeStyle = '#1f7a34'; g.lineWidth = 5; for (const x of [-34, -20, 20, 34]) { g.beginPath(); g.moveTo(x, -60); g.quadraticCurveTo(x * 1.300, 0, x * .5, 60); g.stroke(); } const d = P('M0-37C12-29 24-18 32-8 22 9 10 26 0 38-10 26-22 9-32-8-24-18-12-29 0-37z'); g.fillStyle = '#d8f3b0'; g.fill(d); g.save(); g.scale(.86, .86); g.fillStyle = '#ff4e55'; g.fill(d); g.restore(); g.fillStyle = INK; for (const [x, y, r] of [[-13, -9, .5], [13, -9, -.5], [-7, 7, .3], [8, 8, -.3], [0, -19, 0], [0, 21, 0]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.ellipse(0, 0, 1.9, 3.4, 0, 0, bulat); g.fill(); g.restore(); } }, false),
    tilang: g => kertas(g, WAJIK, '#a9d2ff', () => { kotak(g, -60, -60, 120, 31, '#2b5fb0'); tulis(g, 'TILANG', 0, -33.5, 6.6, '#fff'); g.fillStyle = '#4a77b5'; for (const [y, w] of [[-20, 40], [-14, 52], [-8, 46]]) g.fillRect(-w / 2, y, w, 2.2); tulis(g, 'Rp 250.000', 0, 3, 11); g.save(); g.translate(2, 20); g.rotate(-.24); g.lineWidth = 2.4; g.strokeStyle = '#e8323c'; g.strokeRect(-21, -7, 42, 14); tulis(g, 'LUNAS?', 0, .5, 10, '#e8323c'); g.restore(); }, 'samar'),
    kolor(g) {
      const j = P('M-40-38C-14-32 14-32 40-38 44-20 47 4 49 34 34 41 18 42 8 38 5 28 3 18 0 12-3 18-5 28-8 38-18 42-34 41-49 34-47 4-44-20-40-38z');
      kertas(g, j, '#7fc4ff', () => { for (const [x, y] of [[-30, -14], [-14, -4], [-33, 10], [-20, 24], [14, -8], [31, -12], [24, 8], [35, 24], [16, 26], [-2, -20]]) { g.fillStyle = '#fff'; g.save(); g.translate(x, y); g.scale(.62, .62); g.fill(P('M0 7C-9 0-8-7-3-7-1-7 0-5 0-4 0-5 1-7 3-7 8-7 9 0 0 7z')); g.restore(); } g.fillStyle = '#e8323c'; g.fill(P('M-41-39C-14-33 14-33 41-39l2 10C14-23-14-23-43-29z')); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(P('M-43-29C-14-23 14-23 43-29M0-24V12')); }, false);
      g.save(); g.lineWidth = 2.6; g.strokeStyle = '#fff'; g.stroke(P('M-3-28c-7 8-4 12-9 15M3-28c5 7 3 12 8 14')); g.restore(); tera(g, j, 3.6);
    },
    ikan(g) {
      for (const d of ['M-14 30C-30 40-34 52-22 50-10 49-4 44 0 40 4 44 10 49 22 50 34 52 30 40 14 30z', 'M-26-8C-46-4-52 12-46 16-36 16-26 10-22 4z', 'M26-8C46-4 52 12 46 16 36 16 26 10 22 4z']) { g.fillStyle = '#45526b'; g.fill(P(d)); tera(g, P(d), 3.4); }
      kertas(g, P('M0-50C22-50 32-34 30-14 28 10 16 28 10 40H-10C-16 28-28 10-30-14-32-34-22-50 0-50z'), '#6d7e9b', () => { g.fillStyle = '#c9d4e6'; g.fill(P('M0-6C12-6 15 10 10 44H-10C-15 10-12-6 0-6z')); g.strokeStyle = '#8a99b4'; g.lineWidth = 2; for (let y = 4; y < 40; y += 8) g.stroke(P(`M-9 ${y}q9 5 18 0`)); }, false);
      g.lineWidth = 3; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(P('M-12-26C-26-24-38-30-44-40M12-26C26-24 38-30 44-40M-9-22C-20-16-32-16-40-20M9-22C20-16 32-16 40-20')); mata(g, -13, -36, 6, .8, .8); mata(g, 13, -36, 6, -.8, .8); g.lineWidth = 2.8; g.stroke(P('M-9-24q9 6 18 0'));
    },
    sandal(g) {
      const j = P('M-2-50C18-50 28-32 25-10 23 4 18 10 19 24 20 42 11 50 0 50S-20 42-19 24C-18 10-27 4-27-10-29-34-18-50-2-50z');
      kertas(g, j, '#f4f7fb', () => { g.fillStyle = '#d6e6f7'; for (let y = -46; y < 50; y += 7) g.fillRect(-40, y, 80, 2.4); tulis(g, 'EMAK', 0, 33, 10, '#2f6fb8'); }, false);
      for (const [w, c] of [[13, INK], [8, '#2f8de0'], [2.4, '#9fd2ff']]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(P('M-1-32C-9-18-18-12-23 6M-1-32C7-20 16-12 20 6')); } bola(g, -1, -32, 5, '#1f6bb8', 2.6);
    },
    kelelawar(g) {
      kertas(g, P('M0-30C8-36 10-46 13-49 17-42 18-36 17-30 30-40 42-38 50-26 46-22 44-14 46-4 38-8 32-4 30 6 22 2 15 8 12 18 8 28 4 38 0 48-4 38-8 28-12 18-15 8-22 2-30 6-32-4-38-8-46-4-44-14-46-22-50-26-42-38-30-40-17-30-18-36-17-42-13-49-10-46-8-36 0-30z'), '#5a3591', () => { g.strokeStyle = '#3c2166'; g.lineWidth = 2.4; g.stroke(P('M-14-20C-26-26-38-26-47-24M-13-14C-22-14-28-8-30 5M14-20C26-26 38-26 47-24M13-14C22-14 28-8 30 5')); g.fillStyle = '#7a4fb8'; g.fill(P('M0-26C12-22 14 0 0 34-14 0-12-22 0-26z')); }, false);
      mata(g, -7, -20, 5.4, .8, .6); mata(g, 7, -20, 5.4, -.8, .6); g.fillStyle = '#5a1016'; g.fill(P('M-8-9q8 7 16 0-2 9-8 9t-8-9z')); g.fillStyle = '#fff'; g.fill(P('M-6-7.500l2 5 2-4zM6-7.500l-2 5-2-4z'));
    },
    pocong(g) {
      const j = P('M0-50C7-50 8-44 5-39 22-36 25-20 23 0 22 20 17 36 11 43 8 40 4 40 0 50-4 40-8 40-11 43-17 36-22 20-23 0-25-20-22-36-5-39-8-44-7-50 0-50z');
      kertas(g, j, '#f3f1e6', () => { g.strokeStyle = '#cfc9b3'; g.lineWidth = 2; g.stroke(P('M-22 8q22 8 44 0M-20 20q20 7 40 0M-14-34q14 8 28 0')); }, false);
      g.fillStyle = '#9fb39a'; const f = P('M0-32C12-32 15-24 14-15 13-4 8 1 0 1S-13-4-14-15C-15-24-12-32 0-32z'); g.fill(f); tera(g, f, 2.6); bola(g, -6, -17, 4.6, '#4c5a49'); bola(g, 6, -17, 4.6, '#4c5a49'); bola(g, -6, -17, 1.8, '#ff5a4a'); bola(g, 6, -17, 1.8, '#ff5a4a'); g.lineWidth = 2.2; g.stroke(P('M-5-6q5-3 10 0')); g.lineWidth = 4.4; g.strokeStyle = INK; g.stroke(P('M-6-39q6 3 12 0M-22 12q22 8 44 0')); g.lineWidth = 2; g.strokeStyle = '#d9c88a'; g.stroke(P('M-6-39q6 3 12 0M-22 12q22 8 44 0'));
    },
    api: g => kertas(g, P('M0-50C3-41 13-39 14-28 20-34 21-38 20-42 32-32 43-18 40-2 36 18 14 30 0 50-14 30-36 18-40-2-43-18-32-32-20-42-21-38-20-34-14-28-13-39-3-41 0-50z'), '#ff4a1f', () => { g.fillStyle = '#ff9a1f'; g.fill(P('M0-32C6-24 14-20 18-14 24-16 26-20 27-24 34-10 30 6 18 16 10 22 4 30 0 38-4 30-10 22-18 16-30 6-34-10-27-24-26-20-24-16-18-14-14-20-6-24 0-32z')); g.fillStyle = '#ffe14a'; g.fill(P('M0-12C8-6 14 0 13 8 10 16 4 20 0 28-4 20-10 16-13 8-14 0-8-6 0-12z')); }, false),
    naga(g) {
      for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.fillStyle = '#ffd23f'; for (const d of ['M12-34C16-44 26-50 34-50 28-44 26-36 24-28z', 'M24-20C38-22 46-14 49-4 40-8 34-6 30-2zM24 0C36 2 42 10 42 20 34 14 28 12 22 14z']) { g.fill(P(d)); tera(g, P(d), 3); } g.restore(); }
      kertas(g, P('M0-44C16-46 28-34 28-16 28-2 23 6 20 14 18 28 10 38 0 44-10 38-18 28-20 14-23 6-28-2-28-16-28-34-16-46 0-44z'), '#e8322f', () => { g.fillStyle = '#ff7a3d'; g.fill(P('M0 2C14 0 18 10 15 20 12 34 6 40 0 44-6 40-12 34-15 20-18 10-14 0 0 2z')); g.strokeStyle = '#a81c1c'; g.lineWidth = 2; g.stroke(P('M-7-38q7 5 14 0M-9-31q9 6 18 0')); }, false);
      mata(g, -12, -16, 8, 1.4, 1); mata(g, 12, -16, 8, -1.4, 1); g.lineWidth = 4; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(P('M-21-29l13 6M21-29 8-23')); bola(g, -5, 9, 2.4, INK); bola(g, 5, 9, 2.4, INK); g.fillStyle = '#fff'; const t = P('M-15 20q15 8 30 0l-3 9-4-5-4 7-4-6-4 6-4-7-4 5z'); g.fill(t); tera(g, t, 2.2); g.lineWidth = 2.6; g.strokeStyle = '#ffd23f'; g.stroke(P('M-16 13C-30 16-36 26-34 36M16 13C30 16 36 26 34 36'));
    }
  };
  // Gambar jadi, disimpan per ukuran
  const simpan = {};
  function sprite(id, px = 256) { const k = id + px; if (simpan[k]) return simpan[k]; const c = simpan[k] = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.translate(px / 2, px / 2); g.scale(px / 112, px / 112); GAMBAR[cari(id).id](g); return c; }
  const segar = () => { for (const k in simpan) delete simpan[k]; }; // dipanggil setelah huruf selesai dimuat
  return { INK, DAFTAR, BENANG, cari, benang, sprite, segar, gambar: (g, id) => GAMBAR[cari(id).id](g) };
})();
