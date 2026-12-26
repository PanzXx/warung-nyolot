// Katalog stik. 17 desain dalam 5 tingkat. Harga ini juga dipakai di firebase-rules.json (pembelian dicek di server),
// jadi kalau harga di sini diubah, aturan database harus diterbitkan ulang lewat generator di CLAUDE.md.
const Skin = (() => {
  const TIER = {
    common: { nama: 'Common', warna: '#b9c2cc' },
    rare: { nama: 'Rare', warna: '#4fb3ff' },
    epic: { nama: 'Epic', warna: '#b56bff' },
    legendary: { nama: 'Legendary', warna: '#ffb62e' },
    ultimate: { nama: 'Ultimate', warna: '#ff3d6e' }
  };
  const DAFTAR = [
    { id: 'kayu-jati', nama: 'Kayu Jati', tier: 'common', harga: 0, bahan: 'kayu', cerita: 'Stik warisan dari kakek. Masih kuat.' },
    { id: 'bambu', nama: 'Bambu Warung', tier: 'common', harga: 400, bahan: 'bambu', cerita: 'Ringan, bunyinya tok-tok.' },
    { id: 'rotan', nama: 'Rotan Emak', tier: 'common', harga: 400, bahan: 'rotan', cerita: 'Anyaman rapi, bisa buat gebuk nyamuk.' },
    { id: 'besi-tua', nama: 'Besi Tua', tier: 'common', harga: 500, bahan: 'besi', cerita: 'Berat, bikin bola kaget.' },
    { id: 'plastik-ceria', nama: 'Plastik Ceria', tier: 'common', harga: 500, bahan: 'plastik', cerita: 'Warnanya bikin senyum, tapi jangan dipegang pakai minyak.' },
    { id: 'karbon', nama: 'Karbon Gaul', tier: 'rare', harga: 2500, bahan: 'karbon', cerita: 'Seratnya kelihatan kalau kena cahaya.' },
    { id: 'kristal-biru', nama: 'Kristal Biru', tier: 'rare', harga: 2500, bahan: 'kristal', cerita: 'Bening, ada kilau di setiap sudut.' },
    { id: 'marmer', nama: 'Marmer Kondangan', tier: 'rare', harga: 2500, bahan: 'marmer', cerita: 'Mewah buat pamer ke besan.' },
    { id: 'neon-pink', nama: 'Neon Pink', tier: 'rare', harga: 3000, bahan: 'neon', cerita: 'Menyala di meja yang gelap.' },
    { id: 'api', nama: 'Api Dendam', tier: 'epic', harga: 9000, bahan: 'api', cerita: 'Bara kecil di ujungnya. Jangan dekat-dekat kain.' },
    { id: 'listrik', nama: 'Listrik Ngeselin', tier: 'epic', harga: 9000, bahan: 'listrik', cerita: 'Kesetrum dikit tiap kali kamu sombong.' },
    { id: 'galaksi', nama: 'Galaksi Kosan', tier: 'epic', harga: 10000, bahan: 'galaksi', cerita: 'Bintang-bintangnya dari sisa uang bulanan.' },
    { id: 'futuristik', nama: 'Futuristik Anak Mall', tier: 'epic', harga: 10000, bahan: 'futur', cerita: 'Garisnya cyan, biar kelihatan keren di story.' },
    { id: 'emas', nama: 'Emas Sultan Warung', tier: 'legendary', harga: 25000, bahan: 'emas', cerita: 'Berat dan mahal. Pemiliknya pasti bilang "saya dulu".' },
    { id: 'es-kristal', nama: 'Es Kristal Kulkas', tier: 'legendary', harga: 25000, bahan: 'es', cerita: 'Dingin, uapnya ikut ke bola.' },
    { id: 'naga-batu', nama: 'Naga Batu', tier: 'legendary', harga: 26000, bahan: 'naga', cerita: 'Sisiknya dari batu candi, dapatnya dari kebun belakang.' },
    { id: 'ultima', nama: 'Ultima Mahkota', tier: 'ultimate', harga: 67000, bahan: 'ultima', cerita: 'Satu-satunya. Dapatnya dengan kerja keras, bukan dengan saldo ibu.',
      efek: ['Jejak percikan di stik', 'Gelombang tiap bola kena', 'Pusaran saat bola masuk', 'Partikel emas', 'Aura di sekitar bola putih', 'Jejak cahaya bola putih', 'Dentingan khusus'] }
  ];
  const BY = Object.fromEntries(DAFTAR.map(s => [s.id, s]));
  const START = 'kayu-jati';
  const harga = id => (BY[id] ? BY[id].harga : 0);
  return { TIER, DAFTAR, BY, START, harga };
})();
if (typeof module !== 'undefined') module.exports = Skin;
