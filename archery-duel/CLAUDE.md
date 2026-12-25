# Archery Duel: rangkuman untuk AI

Baca file ini dulu, lalu buka **hanya** file yang perlu diubah. Jangan membaca seluruh kode.
Status: game keempat, selesai dibuat Desember 2026. Teks di layar memakai bahasa Indonesia santai.

## Gamenya
Duel panah 2D dari samping, 1 lawan 1, **bergantian satu panah** (permintaan pemilik). Lawan bot (4 tingkat) atau teman lewat ID room / link `?room=KODE`.

- **Giliran:** yang mulai diundi, lalu bergantian tiap ronde. Kena atau meleset, giliran pindah. Batas 20 detik, lewat dari itu hangus.
- **Menembak:** tekan di mana saja, tarik ke belakang, lepas. Jarak tarikan = tenaga, arahnya = sudut. Tidak ada lari, loncat, atau jongkok.
- **Luka per anggota tubuh** (HP 100): kepala 40, dada 26, perut 20, paha 14, lengan 12, kaki 8. Mulai panah ke-13 panahnya berapi, luka 1,5 kali.
- **Yang kena terpental ke belakang**, atau memantul ke depan kalau mentok pagar, supaya jarak berubah dan bidikan yang sama jarang kena dua kali.
- **Tiap arena punya halangan di tengah**, jadi panah harus melambung. Jangan dihapus: tanpa itu satu bidikan mendatar kena di hampir semua jarak (di simulasi 99%, dengan halangan sekitar 30%).
- **Ayam nyasar:** di sekitar 16% giliran ada ayam terbang di tengah arena, dan panah yang kenanya mental. Letaknya kelihatan sebelum memanah.
- **Titik-titik bidikan** untuk semua pemain, tapi hanya 40% awal lintasannya (`PEEK` dan `hint()` di `js/view.js`).
- **Kamera** memperlihatkan seluruh arena saat membidik, mengikuti panah, lalu mendekat dan melambat saat kena. Di posisi mendatar mendekatnya paling banyak 40%. Pemain jadi jauh lebih besar di layar HP tegak.
- **Angin** ganti tiap giliran. Petunjuknya umbul-umbul di tengah, tidak ditulis angkanya.
- **Arena:** Sawah (jerami), Gang (tembok paling tinggi), Pantai (peti, angin kencang), Kuburan (nisan, kabut menutupi lawan), atau Acak. Menang di 1, 2, atau 3 ronde. Tidak ada seri.
- Yang kalah satu ronde dapat gelar di samping namanya (`TAGS`) dan nasib sial (disambar petir, jadi nisan, atau naik roket). Yang menang joget dan bisa ganti gaya langsung. Akhir pertandingan: sertifikat kacung yang bisa dibagikan.
- Pangkat dari XP membuka 10 jenis panah. Cuma gaya, tidak menambah kekuatan.

## Teknis
HTML/CSS/JS biasa tanpa build, kanvas 2D, tanpa library. Semua `js/*.js` script `defer` yang berbagi variabel global, urutannya di `index.html` penting. **Online memakai Firebase Realtime Database**, bukan PeerJS, dan wajib punya akun; lawan bot tidak butuh akun maupun internet.

## Ubah apa, buka mana
| Ingin mengubah | File |
| --- | --- |
| Gravitasi, angin, kabut, luka, jauh terpental, urutan giliran, daftar arena | `js/rules.js` (`MAPS`, `HURT`, `PUSH`, `TURN`, `HOT`) |
| Kepintaran, nama, dan wajah bot | `js/bot.js` (`LEVELS`) |
| Kalimat ejekan dan gelar | `js/taunt.js` (`TXT`, `TAGS`) |
| Suara meme: daftar, dan kalimat chat yang bersuara | `js/sfx.js` (`MEMES`, `GAGS`), isinya `../tools/suara-meme.js` |
| Suara meme mana untuk kejadian apa | `js/taunt.js` (`GAG`) |
| Alur giliran, kontrol, menu, chat cepat, room | `js/main.js` (`play`, `fire`, `resolve`, `SAYS`, `EMOS`, `CELES`) |
| Isi room, jam bersama, sambung ulang | `js/net.js` |
| Siapa boleh menulis apa di room | `../firebase-rules.json` |
| Kamera, efek, ukuran gambar | `js/view.js` (`shot`, `aimCam`, `pace`) |
| Ayam: kapan dan di mana | `js/rules.js` (`hen`), gambarnya `js/ayam.js` |
| Gambar arena, halangan, pagar | `js/scene.js` (`PAINT`, `BLOCK`, `fence`) |
| Pose, joget, bentuk badan, bentuk panah | `js/actor.js` (`pose`, `DANCE`, `TYPES`) |
| Wajah (panik, sombong, benjol) dan ikon | `js/icons.js` (`face`), kapan muncul: `moodOf()` di `js/main.js` |
| Kostum, jenis panah, pangkat | `js/skins.js` |
| Badan lemas | `js/ragdoll.js` |
| Sertifikat, statistik, rekor | `js/card.js` |
| Kapan dan sekeras apa suara diputar | `js/sfx.js` |
| Isi suara dan musik | `tools/buat-suara.js` (butuh Node.js dan ffmpeg), hasilnya di `audio/` |
| Susunan halaman, teks "Cara main" | `index.html` |
| Tampilan | `style.css` |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Aturan yang gampang terlewat
- **Indeks 0 = aku, 1 = lawan.** Tiap pemain melihat dirinya di kiri (x negatif). `M.body[i]` memakai sudut pandang pemiliknya, jadi musuh ada di `-M.body[1].to`. Angin dihitung menurut pembuat room, dibalik oleh `windOf()`.
- **Hasil panah dihitung satu kali oleh yang memanah** (`fire()`): kena apa, lukanya, sisa HP. Catatan itu dikirim, dan kedua layar memutar hal yang sama. Sasarannya diam, jadi hasilnya sudah pasti sejak dilepas.
- **`rules.js` harus menghasilkan hal yang sama di kedua HP.** Jangan memakai `Math.random` atau jam di sana; acaknya dari `seed`, nomor ronde, dan nomor panah.
- **Rumus giliran** `(seed + ronde + nomor panah) % 2` ada di dua tempat: `Rules.turn()` dan `../firebase-rules.json`.
- Panah yang ditolak server berarti layar itu ketinggalan, lalu `Net.resync()` mengambil ulang rondenya (`NetCb.load`), sama seperti habis dimuat ulang.
- **Tanda hadir** = `ping` tiap 15 detik di semua status room, termasuk lobi dan layar hasil. Jangan dibatasi ke `main`: yang lama menunggu akan dikira kabur begitu pertandingan mulai. Lawan yang hilang 61 detik dianggap kabur; yang ada tapi tidak memanah 45 detik, gilirannya dilewati lawannya.
- **Jaringan HP bisa menggantung tanpa kabar**, jadi `net.js` menyambung ulang sendiri kalau server tidak menjawab 5 detik (`track`), dan menghapus tanda `off` miliknya sendiri kalau server telat menandainya pergi.
- Perubahan penting (mulai, menang, ronde berikutnya) lewat `firm()`: baru dianggap terjadi setelah server menerima.
- **Mengubah `turn`, `LIMIT`, luka di atas 60, atau isi room berarti `../firebase-rules.json` harus ikut diubah dan diterbitkan lagi** di Firebase Console. Kalau lupa, panahnya ditolak dan rondenya mengulang terus.
- **Chat:** nomor 0+ = `SAYS`, 100+ = `EMOS`, 200+ = `Sfx.MEMES`. Tambah kalimat atau suara di **belakang** daftar, karena nomornya yang dikirim ke lawan. `{b}` = nama lawan. `Sfx.meme(nama, volume, jeda)` hanya membunyikan satu suara pada satu waktu dan tidak menimpa kodok.
- **Ejekan besar** lewat `../ejek.js` (lihat `CLAUDE.md` di folder induk). Kena panah = panggung penuh, meleset = komentar kecil, yang muncul saat orang membidik = `#toast`. Lamanya giliran berikutnya menunggu ada di `next()` di `resolve()`: jangan lebih pendek dari ejekannya.
- **Wajib mendatar** (`data-putar`). Selama tegak, pertandingan lawan bot berhenti. Di HP kelas `tegak` tidak pernah muncul, karena `datar.js` sudah memutar gamenya.
- Semua tulisan ejekan `pointer-events: none`, jadi tidak pernah menghalangi bidikan. Jaga begitu.
- `Akun` baru ada setelah halaman selesai dimuat (`akun.js` paling akhir), jadi bacanya di dalam fungsi, bukan saat script jalan.
- **Setiap selesai mengubah JS/CSS**, naikkan semua `?v=` di `index.html` (sekarang 11). Kalau audio berubah, naikkan `VER` di `sfx.js`.
- **Simpanan browser:** `archery-duel`. `stat`, `xp`, dan `rec` ikut ke akun. Kode room terakhir di `archery-duel-room`, supaya halaman yang dimuat ulang masuk lagi ke pertandingan yang sama.

## Isi room (`archery/{KODE 5 huruf}`)
`host guest made`, `status` = `nunggu` → `main` → `selesai`, `set{win,map}`, `p/{uid}` (nama, kostum, `off`, `ping`, `again`), `now{g,seed,k,s}` (pertandingan ke berapa, acak, ronde, skor), `end{w,why}`, `r/{ronde}/` (`at`, `aim/{uid}`, `shot/{nomor}` = `i a p z d hp at`, `win`, `last`), `say/{uid}`. Orang ketiga tidak bisa membaca atau menulis. Room dihapus saat pertandingan selesai dan salah satu keluar; room lama milik pembuatnya dihapus waktu ia membuat yang baru; lewat 6 jam dianggap basi.

Menghilang 40 detik = dianggap kabur. Menutup halaman di tengah pertandingan bisa masuk lagi sebelum itu.

## Batas yang memang ada
Tidak ada server yang ikut main. Aturan database menolak memanah di luar giliran, HP yang tidak cocok dengan lukanya, nama palsu, klaim menang sebelum HP habis, dan tulisan ke data orang lain. Tapi kena tidaknya dihitung di HP yang memanah, jadi teman yang mengubah kode di HP-nya masih bisa selalu mengaku kena.

## Keputusan pemilik (jangan diubah tanpa diminta)
- Bergantian satu panah, luka berbeda tiap anggota tubuh, yang kena terpental, tanpa gerak/loncat/jongkok.
- Lebih sering dimainkan di HP. Utamakan tes layar HP dan sentuhan, dan jangan berlama-lama mengetes di laptop.
- Kosakata andalan ada di ejekan dan chat semua game: bot, kroco, kacung, bisa main gak lu, sa tampung ko {b}, sa tampung demii, loco, hoki kok bangga, gua kasih paham, bawak latak, surend dek, apa coba, ambatukamm. Ejaannya sengaja begitu.
- Nama akun dipakai di ejekan ("bisa main gak lu, {b}?"). Kata andalannya: bot, kroco, kacung, isi room.
- Ikon antarmuka SVG; emoji hanya untuk emote dan chat.
- Arena harus terasa luas: kamera jangan terlalu dekat (paling banyak 40%, `shot()`), dan papan nama di HP harus kecil. Kalau panjang arena (`LO`, `HI`) diubah, `SPEED` dan tinggi halangan (`wall.h`) harus ikut, supaya ujung ke ujung tetap terjangkau dan bidikan landai tidak selalu kena.
- Semua suara ketawa dan nangis memakai `audio/frog.mp3`.
- Selebrasi sengaja panjang. Lebih kocak lebih bagus, asal tidak mengganggu kontrol.
- Jangan memakai kata "Beban Keluarga" di mana pun.

## Cara mengetes
1. `python -m http.server 8123` di folder induk, buka `http://127.0.0.1:8123/archery-duel/`. Cek sintaks: `node --check js/namafile.js`. `rules.js` dan `bot.js` bisa dijalankan langsung di Node.
2. Dari konsol: `level='hell'; newBot()` memulai lawan bot, `View.probe()` melihat ukuran dan kualitas gambar.
3. Uji online butuh dua browser dengan akun berbeda (dua tab berbagi login). Aturan database paling aman diuji di emulator Firebase, bukan di database asli.
4. Bandingkan di kedua sisi: `M.hp`, `M.sc`, dan `M.body[i].to` harus cerminan.
5. Cek tampilan di 568×320, 640×360, 844×390, dan laptop.

Mekanik gantian sudah diuji dengan sentuhan di layar seukuran HP (tegak dan miring): lawan bot, duel online penuh, memanah di luar giliran, muat ulang di tengah ronde, internet putus, tanding ulang, dan kabur. Belum pernah dites di HP asli dan antar jaringan berbeda.

Kalau kamu mengubah sesuatu yang disebut di file ini, perbarui juga file ini.
