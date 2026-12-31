// Daftar game di halaman depan. Menambah game: buat foldernya, taruh cover.svg (800x450), cover.webp, dan ikon.svg, lalu tambah satu baris di sini. online = bisa menantang teman dari halaman Teman. santai = tidak ada menang kalah, jadi tidak tampil di rekor Profil.
// save = nama simpanan game di browser, ikut disimpan ke akun. Game pertama jadi yang ditonjolkan di atas.
const GAMES = [
  { dir: 'wildernest', save: 'wildernest', name: 'Wildernest', jenis: 'Jelajah 3D', line: 'Jelajahi hutan sebagai roh kecil, berubah menjadi Phoenix, lalu terbang melintasi danau, gunung, dan pulau melayang. Sendiri atau berempat.', info: 'Sendiri dan online', online: true, santai: true },
  { dir: 'adidaya', save: 'adidaya', name: 'Adidaya', jenis: 'Arena hero 3D', line: 'Sepuluh hero dengan kekuatan yang tidak ada kembarannya. Terbang, berayun, menghilang, atau memutar waktu, lalu tumbangkan semua lawan.', info: 'Bot dan online', online: true },
  { dir: 'stickman-nyolot', save: 'stickman-nyolot', name: 'Jurus Pamungkas', jenis: 'Duel aksi', line: 'Tujuh belas hero, masing-masing dengan senjata dan jurusnya sendiri. Patahkan jurus lawan di detik yang tepat, lalu balas dengan milikmu.', info: 'Bot dan online', online: true },
  { dir: 'sergap', save: 'sergap', name: 'Sergap', jenis: 'FPS arena', line: 'Bidik, tembakkan kabel, melesat ke atap, lalu keluarkan jurus tokohmu. Yang pertama mencapai target menang.', info: 'Bot dan online', online: true },
  { dir: 'kabel-nyolot', save: 'kabel-nyolot', name: 'Kelebat', jenis: 'Duel aksi', line: 'Tembakkan kabel, melesat lurus melintasi arena, dan tebas lawan sebelum sempat membalas.', info: 'Bot dan online', online: true },
  { dir: 'balap-nyolot', save: 'balap-nyolot', name: 'Supersonik', jenis: 'Balapan 3D', line: 'Balapan pesawat rendah di seribu kilometer per jam. Makin dekat ke rintangan, makin cepat boost terisi.', info: 'Bot dan online', online: true },
  { dir: 'archery-duel', save: 'archery-duel', name: 'Archery Duel', jenis: 'Olahraga', line: 'Duel panah bergiliran. Hitung angin dan sudutnya, lalu jatuhkan lawan dari seberang lapangan.', info: 'Bot dan online', online: true },
  { dir: 'catur', save: 'catur-nyolot', name: 'Skakmat', jenis: 'Papan', line: 'Catur untuk dua sampai empat pemain, lengkap dengan pre-move dan bot berbagai tingkat.', info: 'Bot dan online', online: true },
  { dir: 'pool', save: 'pool-nyolot', name: '8-Ball Pool', jenis: 'Olahraga', line: 'Biliar 8-ball dengan pantulan dan putaran bola yang nyata. Kumpulkan koin, lengkapi koleksi stikmu.', info: 'Bot dan online', online: true },
];
