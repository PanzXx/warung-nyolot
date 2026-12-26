// Daftar game di halaman depan. Menambah game: buat foldernya, taruh cover.svg (800x450), lalu tambah satu baris di sini. save = nama simpanan game di browser, ikut disimpan ke akun.
const GAMES = [
  { dir: 'archery-duel', save: 'archery-duel', name: 'Archery Duel', line: 'Gantian memanah, hitung anginnya, pentalkan lawannya. Sertifikat kacung menanti.', info: 'Lawan bot atau teman, duel panah online' },
  { dir: 'penalti', save: 'penalti-nyolot', name: 'Penalti Nyolot', line: 'Bilang mau nendang ke kiri, padahal ke kanan. Kalah? Diketawain satu kampung.', info: 'Lawan bot atau teman, gantian jadi kiper' },
  { dir: 'catur', save: 'catur-nyolot', name: 'Catur Nyolot', line: 'Bidakmu dimakan, kamu diejek. Bisa keroyokan sampai empat orang.', info: 'Lawan bot atau teman, 2 sampai 4 pemain' },
  { dir: 'tembus-tembok', save: 'tembus-tembok', name: 'Tembus Tembok', line: 'Yang satu ngumpet di balik tembok, yang satu nembak temboknya.', info: 'Lawan bot atau teman, duel sniper 3D' },
  { dir: 'pool', save: 'pool-nyolot', name: '8-Ball Pool', line: 'Bola yang benar masuk, bola sendiri malah ditelan. Koin dikumpulkan, stik dipamerkan.', info: 'Lawan bot empat tingkat atau teman lewat room online' },
  { dir: 'layangan', save: 'layangan-nyolot', name: 'Adu Layangan', line: 'Lawan tinggal sehelai benang, eh punyamu yang terbang duluan. Ketemunya di atas kepala kebo.', info: 'Lawan bot tiga gaya atau teman lewat link, tanpa akun' },
  { dir: 'ular-tangga', save: 'ular-nyolot', name: 'Ular Tangga Nyolot', line: 'Tinggal selangkah lagi menang, eh temanmu kirim ular. Keluarnya lewat ekor, bonus benjol.', info: 'Lawan bot atau teman, 2 sampai 4 pemain' },
  { dir: 'kabel-nyolot', save: 'kabel-nyolot', name: 'Kabel Nyolot', line: 'Tembak kabel ke tiang, terbang lewat warung, temanmu yang kena gesek. Kadang ditabrak angkot duluan.', info: 'Empat arena, ada hutan tiga jalur yang luas, plus kostum dan kabel aneh-aneh' },
  { dir: 'balap-nyolot', save: 'balap-nyolot', name: 'Balap Nyolot', line: 'Seribu kilometer per jam, nyerempet tiang biar boost-nya keisi. Awas emak-emak sein kiri belok kanan.', info: 'Balapan pesawat 3D, tiga lintasan, lawan bot atau teman sampai 4 orang' },
  { dir: 'stickman-nyolot', save: 'stickman-nyolot', name: 'Stickman Nyolot', line: 'Ultinya sudah megah, dunianya sudah pindah, eh dibatalin gara-gara jarimu kalah cepat.', info: 'Duel enam hero, tiap hero beda senjata dan ulti, lawan bot empat tingkat' },
];
