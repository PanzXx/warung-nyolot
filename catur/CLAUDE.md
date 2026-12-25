# Catur Nyolot: rangkuman untuk AI

Baca file ini dulu, lalu buka **hanya** file yang perlu diubah. Jangan membaca seluruh kode, apalagi isi `lib/`.
Status: game kedua, selesai dibuat Desember 2026, lalu ditambah mode 3 dan 4 pemain. Teks di layar memakai bahasa Indonesia santai.

## Gamenya
Catur 2D dengan aturan resmi lengkap, plus ejekan tiap ada bidak dimakan. Lawan bot (4 tingkat) atau teman lewat ID room / link `?room=KODE`. Bisa 2, 3, atau 4 pemain (pilihan "Pemain" di menu, `save.many`).

Bagian ini tentang mode 2 pemain. Mode 3 dan 4 pemain dijelaskan di bagian "Mode 3 dan 4 pemain" di bawah.

- Waktu 1, 3, 5, 10 menit, atau tanpa batas. Jam baru jalan setelah kedua pemain melangkah sekali.
- Akhir: skakmat, pat, bahan kurang, posisi sama 3 kali, 50 langkah, sepakat remis, menyerah, waktu habis (remis kalau lawan mustahil menskakmat), lawan kabur, putus lebih dari 60 detik (tidak dihitung).
- **Pre-move** bisa diantre sampai 12. Dimainkan langsung saat lawan melangkah; kalau yang terdepan tidak sah, semua antrean batal. Batal manual: klik kanan, ketuk kotak kosong, Esc, atau tombol Batal. Promosi lewat pre-move selalu menteri.
- **Ejekan:** pion/kuda/gajah dan skak = gelembung kecil di bar pemain; benteng, menteri, bidak gratisan, en passant, promosi, skakmat = tulisan besar di papan. Menteri dimakan 60% disertai kodok, benteng 40%, skakmat selalu.
- **Bidak yang makan menghajar korbannya** dengan gaya sendiri: pion menyundul, kuda menendang, gajah menusuk, benteng menggeprek, menteri menampar, raja menyuruh minggir. Tulisan ejekan besar menunggu pukulannya selesai.
- **Lihat langkah sebelumnya:** tombol ‹ › di samping daftar langkah, tombol panah keyboard, atau ketuk notasinya. Papannya bergerak mundur dan maju, dengan panah biru untuk langkah yang terjadi sesudahnya. Ini hanya melihat, bukan membatalkan langkah: jam, papan asli, dan lawan tidak berubah. Papan kembali ke sekarang sendiri begitu giliranku tiba.
- **Kucing duduk di papan** sekitar 2 kali per pertandingan, menutupi beberapa petak. Ketuk 3 kali untuk mengusir; kalau dibiarkan pergi sendiri setelah 7 detik (3,5 detik di catur 1 menit). Hanya gangguan pandangan, langkah tetap bisa.
- Kartu hasil dengan gelar untuk pemenang dan yang kalah, rekor lawan teman, tukar warna saat tanding ulang.

## Teknis
HTML/CSS/JS biasa tanpa build. Semua `js/*.js` adalah script `defer` yang berbagi variabel global, urutannya di `index.html` penting:
`lib/chess → icons → pieces → brawl → board → sfx → engine → net → taunt → card → main → many/(rules → bot → stage → hub → game) → extra`

- `lib/chess.js` (aturan, v1.4.0) aslinya untuk Node, jadi `index.html` menyiapkan `var exports = {}` lebih dulu. Nama seperti `WHITE`, `SQUARES`, `Chess` sudah terpakai olehnya.
- `lib/stockfish-19-lite-single.*` (GPLv3, 1,9 MB) jalan di Web Worker dan baru diunduh saat dibutuhkan. Jangan hapus file lisensinya. Butuh alamat `http`, tidak jalan dari file langsung.

## Mode 3 dan 4 pemain (`js/many/`)
Kode terpisah dari mode 2 pemain. Yang dipakai bersama hanya menu, suara, ejekan, kartu, chat, dan `Net` untuk tamu.

- **Free-for-all, giliran searah jarum jam.** Kursi 0 mulai duluan. Berempat: putih, merah, hitam, biru di papan salib 160 petak. Bertiga: putih, merah, biru di papan segi enam 96 petak. Kursi sendiri selalu di bawah.
- **Pemenang = poin terbanyak.** Pion 1, kuda 3, gajah 5, benteng 5, menteri 9, menteri hasil promosi 1, skakmat atau makan raja 20. Skak 2 raja +5 (menteri +1), 3 raja +20 (menteri +5). Buntu di giliran sendiri +20 untuk yang buntu. Yang terakhir bertahan dapat +20 per raja yang masih jalan.
- Skakmat baru dihitung saat giliran korban tiba. Pasukan yang tumbang jadi abu-abu: diam, tidak menyerang, bernilai 0. Yang nyerah, habis waktu, atau kabur: rajanya jalan acak sampai mati.
- Selesai: tinggal satu, bahan kurang, 50 putaran tanpa makan, atau posisi sama 3 kali (+10 untuk tiap yang bertahan). Tidak ada tawaran remis.

| Ingin mengubah | File |
| --- | --- |
| Aturan, poin (`POINT`), bentuk papan sebagai hubungan antarpetak | `rules.js` (`Arena`, tanpa DOM) |
| Kepintaran bot (`LEVELS`) | `bot.js` (`Brain`, jalan di worker) |
| Gambar papan, sentuhan, warna pemain (`COLORS`, `TINT`) | `stage.js` (`Stage`, tidak tahu aturan) |
| Alur, jam, pre-move, ejekan, nama bot (`BOTS`), gelar, lobi | `game.js` (`Many`, keadaan di `Many.G`) |
| Sambungan pembuat room ke banyak tamu | `hub.js` (`Hub`) |

- Bidak = kursi × 8 + jenis. Langkah = `asal | tujuan << 8 | tanda << 16`. Tindakan di catatan `G.log`: `'12-28'` atau `'R2r'` (kursi 2 keluar; r nyerah, t waktu, l kabur).
- **Semua tindakan lewat `run()`** yang memanggil `Arena.act()` dan mengembalikan daftar kejadian. Layar, suara, ejekan, dan gelar hanya membaca kejadian itu.
- **Online:** hanya pembuat room yang boleh menambah catatan. Tamu langsung menjalankan langkahnya sendiri lalu mengirim `do`; pembuat room memeriksa dan menyebarkan `act`. Kalau catatan tidak cocok, tamu minta `need` dan menerima `start` berisi catatan lengkap (dipakai juga untuk masuk ulang dan refresh). Pesan lain: `hello lobby say off full bye ping`.
- Kode room ramai diawali `3` atau `4`; kode 2 pemain selalu diawali huruf. Kursi kosong diisi bot. Pembuat room pergi = pertandingan bubar dan tidak dihitung. Tamu hilang 60 detik = kabur.
- Kalau `rules.js` diubah, versi aturan di kedua layar harus sama, jadi naikkan juga `PREFIX`.

## Ubah apa, buka mana
| Ingin mengubah | File |
| --- | --- |
| Kalimat ejekan dan kapan muncul | `js/taunt.js` (`TXT`, `move`) |
| Suara meme: daftar, dan kalimat chat yang bersuara | `js/sfx.js` (`MEMES`, `GAGS`), isinya `../tools/suara-meme.js` |
| Suara meme mana untuk kejadian apa | `js/taunt.js` (`gag`, `move`), mode ramai di `js/many/game.js` |
| Alur pertandingan, jam, pre-move, menu, chat cepat, room | `js/main.js` (`SAYS`, `EMOS`, `MINS`) |
| Kepintaran, nama, dan wajah bot | `js/engine.js` (`LEVELS`) |
| Gaya hajar tiap bidak dan tulisannya, kucing | `js/brawl.js` (`Brawl`, `Kucing`) + `style.css` (`.hajar`, `.plak`, `.kucing`) |
| Gambar bidak dan mukanya | `js/pieces.js` |
| Melihat langkah sebelumnya | `look`, `live`, `peek` di `js/main.js`, dan yang senama di `js/many/game.js` (`hist` = papan tiap langkah) |
| Seret, ketuk, animasi, dan sorotan papan | `js/board.js` |
| Kartu hasil, gelar, rekor | `js/card.js` |
| Koneksi dan sambung ulang | `js/net.js` |
| Ikon dan foto profil | `js/icons.js` |
| Kapan dan sekeras apa suara diputar | `js/sfx.js` |
| Isi suara dan musik | `tools/buat-suara.js` (butuh Node.js dan ffmpeg), hasilnya di `audio/` |
| Susunan halaman, teks "Cara main" | `index.html` |
| Tampilan, warna papan | `style.css` (`[data-theme]`) |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Aturan yang gampang terlewat
- **Indeks 0 = aku, 1 = lawan** (`M.left`, `M.st`, `#bar0`, `#bar1`). Semua keadaan ada di objek `M`; `M.ch` = papan chess.js, `M.uci` = daftar langkah (`e2e4`, `e7e8q`).
- **Semua langkah lewat `play()`**, baik punyaku, bot, maupun teman. `step()` hanya untuk menyamakan papan tanpa efek.
- `virt()` = papan yang terlihat (posisi asli + antrean pre-move). `reach()` = kotak tujuan pre-move, sengaja mengabaikan penghalang.
- **Online:** tiap pemain memegang jamnya sendiri dan mengirim sisa waktu di pesan `move`. Kedua layar memilih ejekan yang sama dari `M.seed` + nomor langkah, jadi tidak ada pesan khusus ejekan.
  Pesan: `hello start move sync draw agree nope resign flag claim say again bye full ping`. Selalu periksa isi pesan dari lawan.
- **Sambung ulang:** tamu menelepon ulang, lalu `sync` membawa daftar langkah dan yang lebih panjang menang (`merge()`).
- Kalau format pesan, `TXT`, `SAYS`, atau `EMOS` berubah, naikkan `PREFIX` di `net.js` (sekarang `catur-nyolot-v4-`).
- **Chat:** nomor 0+ = `SAYS`, 100+ = `EMOS`, 200+ = `Sfx.MEMES`. Tambah kalimat atau suara di **belakang** daftar, karena nomornya yang dikirim ke lawan. `{b}` = nama lawan. `Sfx.meme(nama, volume, jeda)` hanya membunyikan satu suara pada satu waktu dan tidak menimpa kodok.
- Mode 3 dan 4 pemain mengganti kalimat yang menyebut nama dengan versi ramai (`CROWD` di `js/many/game.js`), misalnya "Ko semua sa tampung".
- **Setiap selesai mengubah JS/CSS**, naikkan semua `?v=` di `index.html` (sekarang 17). Kalau audio berubah, naikkan `VER` di `sfx.js`.
- Engine dipakai lewat `Engine.ask(jenis, ...)`; permintaan baru dengan jenis yang sama membatalkan yang lama. Hasil `null` = dibatalkan atau gagal, dan bot tetap harus bisa jalan.
- **Muka dan benjol:** `Icons.face(id, look, bump)` untuk foto profil (`biasa`, `panik`, `sombong`, `nangis`; benjol 0 sampai 3) dan bidak raja. Kapan panik dan benjol: `lookOf()` dan `bumpOf()` di `main.js`.
- **Adegan hajar hanya gambar.** Papan aturan sudah berubah duluan, jadi langkah berikutnya tidak pernah menunggu dan korban yang sedang terlempar tidak bisa disentuh. Kedatangan kucing dihitung dari `seed` + nomor langkah.
- **Tulisan di papan** memakai popup biasa (`#boom`) seperti versi awal, bukan `ejek.js` (permintaan pemilik). `Taunt.banner()` = tulisan besar; dengan `info: true` = keterangan biasa. Hanya game ini yang boleh dimainkan tegak.
- **Selama `peek` tidak `null`**, `draw()` tidak menyentuh papan. Yang mengubah papan harus memanggil `live()` dulu.
- **Simpanan browser:** `catur-nyolot`. Nama awal diambil dari simpanan `tembus-tembok` kalau ada.
- Ukuran papan dibulatkan ke kelipatan 8 piksel supaya batas kotak tajam.

## Keputusan pemilik (jangan diubah tanpa diminta)
- Ikon antarmuka SVG; emoji hanya untuk emote dan chat.
- Semua suara ketawa dan nangis (termasuk emote 😂 dan 😭) memakai `audio/frog.mp3`.
- Kosakata andalan ada di ejekan dan chat semua game: bot, kroco, kacung, bisa main gak lu, sa tampung ko {b}, sa tampung demii, loco, hoki kok bangga, gua kasih paham, bawak latak, surend dek, apa coba, ambatukamm. Ejaannya sengaja begitu.
- Jangan memakai kata "Beban Keluarga" di mana pun.

## Cara mengetes
1. `python -m http.server 8123` di folder induk, buka `http://127.0.0.1:8123/catur/`. Cek sintaks: `node --check js/namafile.js`.
2. Uji cepat di konsol: `newBot('w'); 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6'.split(' ').forEach(step); draw(); play({from:'h5',to:'f7'},0)` harus langsung skakmat.
3. Posisi bebas: `M.ch = new Chess(fen); M.uci = ['x','x']; draw()`. Bot diam: `Engine.bot = () => new Promise(() => {})`.
4. Uji online: dua iframe atau dua tab. Keduanya berbagi simpanan, jadi beri `save.id` yang berbeda. `Net.drop()` memutus koneksi untuk mencoba sambung ulang.
5. Cek tampilan di 320×568, 375×812, 812×375, dan laptop.
6. Mode ramai: `save.many = 4; Many.bot('normal')`. Bot diam: `Brain.ask = () => new Promise(() => {})`. `rules.js` dan `bot.js` bisa dijalankan di Node untuk ribuan pertandingan acak.

Sudah diuji: aturan (perft 5 posisi), semua cara berakhir, pre-move, urutan kekuatan bot, online termasuk putus-sambung. Mode ramai: semua aturan khusus, kecocokan gambar papan dengan aturan, kekuatan bot, dan online 3 layar (putus, refresh, nyerah, waktu habis, pembuat pergi). Belum pernah dites di HP asli dan antar jaringan berbeda.

Kalau kamu mengubah sesuatu yang disebut di file ini, perbarui juga file ini.

- **Ukuran bidak:** `.man` digambar 86% dari kotaknya (`background-size` di `style.css`), supaya bidak sebelahnya tidak menempel. Lebar papan di HP tegak diambil hampir penuh layar (`--raw`, 8px dari tepi). Jangan dikembalikan ke 100%.
