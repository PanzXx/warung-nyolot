# Panji Arcade: panduan untuk AI

Satu situs GitHub Pages berisi sepuluh game, dibuat oleh Apri Panji (nama pembuat tampil di halaman depan atas permintaannya). **Tiap game berdiri sendiri di foldernya dan punya `CLAUDE.md` sendiri.** Baca `CLAUDE.md` game yang mau diubah saja, jangan seluruh kode.

- Halaman depan: `index.html` (kerangka), `games.js` (daftar game; yang pertama ditonjolkan besar), `depan.css` (semua gaya), `depan.js` (menggambar daftar, pindah halaman Game/Teman/Profil, kaca, penyesuaian Android). Hanya berkas ini yang tahu ada game lain. Lihat bagian Halaman depan.
- **Nama game berbeda dari nama foldernya.** Folder, kunci simpanan, `PREFIX` room, project Firebase, dan alamat situs tetap memakai nama lama (`*-nyolot`) supaya tautan, progres, dan login tidak putus. Jangan diganti, dan jangan menampilkannya ke pemain.
- `akun.js` = login dan simpan progres, dipakai halaman depan dan semua game. Lihat bagian Akun.
- `ejek.js` = kapsul ejekan kecil di atas layar untuk semua game. Lihat bagian Ejekan.
- `jaga.js` = laporan error otomatis dan pendaftaran `sw.js` (main tanpa internet). `sosial.js` = level, lencana, teman, undangan, rekor. `profil.js` + `muka.js` = tampilannya, hanya di halaman depan. Lihat bagian Profil dan teman, dan bagian Laporan error dan tanpa internet.
- `relay.js` = server perantara untuk semua game PeerJS, supaya bisa main beda jaringan. Dimuat sebelum `js/net.js`; `net.js` memakai `Relay.ES`.
- `lokal.js` = mabar tanpa internet untuk semua game PeerJS (bukan Archery Duel dan 8-Ball Pool, keduanya butuh Firebase, dan bukan Street Rivals yang belum online). Satu hotspot atau WiFi, saling scan QR, tanpa server room. `net.js` meminta `Lokal.peer(id, opsi)`, bukan `new Peer`. Dimuat sesudah `relay.js`, sebelum `js/net.js`, dengan `data-dir`. Butuh `#buat`/`#create`, `#gabung`/`#joinform`, dan `#bagi`/`#share`. Kalau internet tidak ada, tombol room biasa otomatis masuk ke mode ini. Halamannya harus pernah dibuka sekali saat ada internet.
- `pembuka.js` = layar pembuka sekaligus loading di semua game. Tiap game punya adegan sendiri yang meniru cara mainnya (`DAFTAR` = judul, lama, bunyi, kalimat loading; `ADEGAN` = isinya; gayanya di `<style>` di dalamnya). Gambarnya `pembuka.webp` 1600x900 di folder game, dibuat dari `cover.svg`; kalau sampulnya berubah, buat ulang. Tertutup sesudah adegan selesai dan gamenya siap, bisa dilewati dengan ketukan atau tombol. Hanya `transform` dan `opacity` yang boleh bergerak. Kelas di elemen luarnya berawalan `pb-` karena gaya game bisa mengenainya.
- `tools/pratinjau.js` = gambar dan tag pratinjau link WhatsApp untuk semua halaman.
- `datar.js` = game langsung tampil mendatar di HP yang dipegang tegak. `layar.js` = tombol layar penuh untuk semua halaman, `manifest.webmanifest` dan `ikon-*.png` = pasang ke layar utama HP. Lihat bagian Layar penuh.
- `street-rivals/` = **Street Rivals**, gulat jalanan 3D semi-realistis dengan enam belas petarung (Three.js lokal, model Ara 3D Gen, lisensi di `ASET.md`), lawan bot atau berdua di satu keyboard, belum online. `adu-jurus/` = **Adu Jurus**, duel 3D satu lawan satu dengan sembilan belas hero: enam belas dari Jurus Pamungkas ditambah Raina, Ossuary, dan Rocco yang hanya ada di sini (Three.js lokal, model dipahat sendiri). `stickman-nyolot/` = **Jurus Pamungkas**, duel tujuh belas hero lawan bot atau teman. `kabel-nyolot/` = **Kelebat**, duel kabel waktu nyata dari atas (WebGL2, jalur gerak khusus supaya ping rendah), empat arena. `balap-nyolot/` = **Supersonik**, balapan pesawat 3D (Three.js lokal, aset CC0 di `ASET.md`), tiga lintasan, 1 sampai 4 pembalap. `sergap/` = **Sergap**, tembak-tembakan 2 sampai 4 pemain. `catur/` = **Skakmat**. `wildernest/` = **Wildernest**, jelajah hutan 3D sebagai Phoenix, 1 sampai 4 orang, tanpa menang kalah. `archery-duel/` = **Archery Duel** dan `pool/` = **8-Ball Pool**, keduanya online lewat Firebase (yang lain PeerJS, kecuali Street Rivals).
- Penalti, Tembus Tembok, dan Ular Tangga dihapus atas permintaan pemilik (salinan terakhir ada di commit `8501e32`), begitu juga Adu Layangan (`67b3595`) dan Adidaya (`3c390b3`). Nama simpanannya masih dibaca `sosial.js` untuk angka lama; `404.html` menangkap tautan lamanya.

## Menambah game
1. Folder baru yang berdiri sendiri: semua path relatif, tanpa build, HTML/CSS/JS biasa, gratis penuh.
2. Kunci `localStorage` dan `PREFIX` room harus beda dari game lain, karena semua game satu alamat situs.
3. Salin isi `<head>` game lain (izin perpindahan halaman, manifest, ikon, `pembuka.js` sesudah `datar.js`) dan pasang `<script src="../datar.js?v=2"></script>` (tanpa `defer`) di `<head>` sebelum font dan `style.css`, `<script src="../ejek.js?v=2" defer></script>` sebelum script game yang pertama, dan `<script src="../layar.js?v=5" data-putar defer></script>` sebelum `akun.js` (`datar.js` dan `data-putar` = wajib mendatar; hanya catur yang tidak memakainya). `<script src="../jaga.js?v=3" data-dir="FOLDER" defer></script>` harus paling awal, dan `<script src="../sosial.js?v=3" data-dir="FOLDER" defer></script>` paling akhir, sesudah `akun.js`.
4. Panggil `Sosial.hasil`, `Sosial.kabur`, dan `Sosial.room` (lihat Profil dan teman), lalu tambahkan kalimatnya di `KATA` dalam `tools/pratinjau.js` dan jalankan `node tools/pratinjau.js FOLDER`.
5. `cover.svg` 800×450 (bergerak), `cover.webp` 960×540 (diam, di bawah 70 KB), `ikon.svg` 100×100 bersudut membulat gaya ikon iOS, satu baris di `games.js` (naikkan `?v=` di `index.html` dan di `sosial.js`), dan tautan "Semua game" (`../`) di menu. Yang ditaruh paling atas di `games.js` butuh `latar.webp` 160×90 yang sudah diburamkan.
6. Satu `CLAUDE.md` ringkas di folder itu: isi game, tabel "ubah apa, buka mana", hal yang gampang terlewat, keputusan pemilik, cara mengetes.

## Ejekan
- **Permintaan pemilik (Desember 2026, mengganti yang lama): jangan ada pita atau pop up besar melintang.** Ejekan tampil sebagai kapsul kecil 1,6 sampai 2,6 detik yang tidak menutupi permainan. `Ejek.show(teks, { who, face, bad, at, delay, sec })`; `bad` = aku yang diejek (merah), `at` = `atas`/`bawah`. Tulisan lain di tengah pertandingan (`#boom`, `#kabar`, `#spanduk`, `#pita`) juga harus kecil.
- Skakmat memakai popup biasa (`pop`/`big`, `#boom`), bukan `ejek.js`.
- Layar hasil: `Ejek.verdict(h2, judul, ejekan)` menaruh ejekannya sebagai judul besar untuk yang kalah.
- Kosakata tambahan untuk semua game (permintaan pemilik): woilah, weladalah, amboy, ousit, cik, wak, rek, "loh ya", "gak beres", "lucu banget loh ya", "hamba penat", "hanya bisa tersenyum", "unjuk kebolehan", "gila kamu, kamu yang gila", blukutuk, Ngawi. Dicampur dengan ejekan lama, jangan di setiap kalimat. Situsnya publik: kata baru dicek dulu artinya, jangan yang seksual, menghina golongan, atau memakai nama orang sungguhan.
- Keterangan biasa ("Ronde 1", "Kamu nendang") bukan ejekan dan tetap memakai `#boom`.

## Halaman depan dan jendela bersama
- **Permintaan pemilik: rasa iPhone/Liquid Glass, profesional, ringan di Android, tanpa kesan buatan AI (neon, gradasi ungu, kartu berpendar).** Tidak ada kata "Nyolot" atau istilah warung di tampilan situs.
- Kaca (`.kaca`) hanya untuk yang melayang: bilah atas dan bilah tab. Isi halaman polos. Jangan menaruh kaca di atas kaca. Di atas gambar gelap, bilahnya diberi kelas `gelap` oleh `depan.js`.
- Hurufnya huruf bawaan perangkat, tanpa font web. Biru `#0071e3` hanya untuk yang bisa ditekan. Terang dan gelap mengikuti perangkat; semua warna di `:root` `depan.css`.
- Tiga tingkat di `<html>`: `lensa` (Chrome laptop, pembiasan lewat filter SVG), `android` (buram hanya di bilah tab), `ringan` (memori kecil, hemat data, atau geseran terukur tersendat: tanpa buram sama sekali). Safari memakai `backdrop-filter` biasa.
- Pindah halaman lewat `#game`, `#teman`, `#profil`, `#laporan`; `depan.js` mengirim event `hal` dan `profil.js` mengisinya. Di atas 700px bilah tab pindah ke atas.
- Aturan `header` di `depan.css` harus diawali `body>`, karena jendela akun juga punya `<header>`.
- Jendela yang juga muncul di dalam game (`akun.js`, `sosial.js`, `layar.js`, `jaga.js`, `datar.js`) membawa gayanya sendiri dan hampir pekat, tanpa `backdrop-filter`, supaya kanvas game tidak melambat.
- Gambar tokoh dan ejekan di dalam game tetap kocak; yang dibuat tenang hanya situsnya.

## Layar penuh dan perpindahan halaman
- **Semua game wajib mendatar kecuali catur, dan pemain tidak perlu memutar HP** (permintaan pemilik). `datar.js` membuka gamenya di dalam `<iframe>` seukuran layar yang diputar 90 derajat selama HP tegak; kalau HP dimiringkan, putarannya dilepas. Di dalamnya `innerWidth`, media query, dan letak sentuhan sudah versi mendatar, jadi kode game tidak perlu tahu.
- Karena itu di HP `window` game bukan halaman terluar. Jarak aman lekuk kamera memakai `var(--tepi-atas)`, `--tepi-kanan`, `--tepi-bawah`, `--tepi-kiri`, **bukan** `env(safe-area-inset-*)`. Kotak ketik dibuka tegak oleh `datar.js`, karena papan ketik HP ikut tegak. Tautan keluar otomatis `_top`.
- Supaya HP-nya sendiri ikut mendatar (bilah notifikasi, baterai), `layar.js` meminta layar penuh lalu `screen.orientation.lock('landscape')` dari halaman luar, dan mengulanginya tiap sentuhan selama HP masih tegak. Hanya Android. Pilihannya di `warung-layar-datar`; keluar dari layar penuh tanpa menekan "Layar biasa" tidak dihitung menolak. **iPhone tidak mengizinkan situs memutar layarnya**, jadi di sana hanya ada petunjuk sekali (`#miring`).
- Atribut `data-layar` pada `<button>` = tombol layar penuh. Ketukan di situ tidak menyalakan layar penuh otomatis.
- `data-putar` di `layar.js` hanya menutup game di laptop: jendela yang lebih tinggi daripada lebar menutup gamenya dan memberi kelas `tegak` di `<html>`; lawan bot harus berhenti selama kelas itu ada, online tetap jalan.
- Di HP, layar penuh menyala sendiri pada sentuhan pertama di dalam game; di laptop hanya kalau tombolnya ditekan. Pilihan pemain ada di `warung-layar` (`1` / `0`). Tombolnya dibuat sendiri oleh `layar.js` di sebelah tautan "Semua game" (`a.more`), atau menggantikan `#layarbtn` di halaman depan (di sana hanya ikon).
- **iPhone tidak mengizinkan layar penuh lewat tombol.** Gantinya petunjuk "Tambah ke Layar Utama".
- **Di iPhone, aplikasi dari Layar Utama punya simpanan sendiri, terpisah dari Safari.** Pemain harus masuk akun sekali lagi di sana, dan progres tanpa akun tidak ikut pindah.
- Perpindahan halus memakai `@view-transition`. Izinnya harus di `<style>` paling atas di `<head>` tiap game, sebelum font; kalau di `style.css`, browser keburu membatalkannya. Sampul yang ditekan bernama `sampul`.
- Sampul bergerak: animasi CSS di dalam `cover.svg` (kelas berawalan `k`). Hanya perangkat kuat yang memuatnya; yang lain memakai `cover.webp`. Setelah mengubah sampul, buat ulang `cover.webp` lalu naikkan `V` di `depan.js` dan `?v=` ikon di `profil.js`.

## Profil dan teman (`sosial.js`)
- Simpanannya `warung-profil` = `{ muka, xp, kini, owned: [id lencana], stat }`, ikut akun otomatis. `stat` hanya boleh naik, karena dua perangkat digabung dengan mengambil angka terbesar.
- **Tiap game memanggil:** `Sosial.hasil({ menang: 1 menang / 0 kalah / -1 seri, lawan: 'bot' | 'net', dari: daftar level bot, level, uid: akun lawan })` sekali tiap pertandingan selesai (yang terputus tidak dihitung); `Sosial.kabur(uid)` kalau pemain keluar di tengah pertandingan online, sebelum identitas lawan dibuang; `Sosial.room(kode)` waktu room siap. Selalu dijaga `typeof Sosial !== 'undefined'`.
- Game PeerJS mengirim `akun: Akun.uid` di pesan `hello`, disimpan di `opp.uid`.
- **Rekor lawan teman ditulis oleh yang KALAH** (`duel/{uidKecil_uidBesar}/{game}`, `a` = kemenangan akun pertama), jadi kemenangan tidak bisa dipalsukan sendiri. Gagal terkirim = antre di `warung-utang`.
- Teman = dua-duanya saling menambahkan (`kawan`), lewat username. `false` = diblokir. Undangan (`undang`) berlaku 5 menit dan hanya bisa dikirim ke teman.
- Semua dicek berkala lewat REST (undangan 15 detik, hanya di menu), **jangan diganti sambungan terus-menerus** karena jatahnya cuma 100. Kalau aturan database menolak, `Sosial.mati` menyala dan semuanya berhenti.
- `?ajak=UID` = buat room lalu undang orangnya. `?room=KODE&gas=1` = langsung terima. Tombol "Ajak teman" dipasang sesudah `#share`, `#bagi`, atau `#online-salin`; `data-ajak` di tombol itu menentukan kelas warnanya.
- **Notifikasi undangan** (`notif()` di `sosial.js`, ditekan = `notificationclick` di `sw.js`) muncul kalau situsnya sedang di belakang atau pemain sedang bertanding. Tanpa server pengirim, jadi tidak bisa sampai kalau situsnya sudah ditutup: layanan push Google dan Apple menolak dipanggil dari browser. iPhone hanya mengizinkannya dari aplikasi di Layar Utama.
- Lencana baru: satu baris di `LENCANA`. Pita berita tampil 6,5 detik sesudah hasil, di bawah layar, supaya tidak menutupi ejekan.
- Keputusan pemilik: tanpa peringkat global, tanpa cari lawan acak, tanpa turnamen kecil, dan tanpa tantangan harian.

## Laporan error dan tanpa internet
- `jaga.js` mengirim error, janji gagal, dan "tombol mati" (empat ketukan di tombol tanpa klik) ke `lapor/{game}`, paling banyak 5 per halaman, tanpa nama, akun, atau kode room. Dibaca di halaman depan → Profil → Laporan, hanya oleh akun yang diberi hak di `roles`.
- `sw.js` menyimpan file yang pernah dibuka. Halaman: internet dulu, simpanan kalau gagal atau lebih dari 4 detik. File lain: simpanan dulu. **Karena itu `?v=` wajib naik setiap ada perubahan**, dan rekaman yang diganti harus berganti versi atau nama.
- Keduanya mati di `localhost` dan `192.168.*`. Untuk mencobanya pakai alamat buatan, contohnya `--host-resolver-rules=MAP warung.uji 127.0.0.1` di Chrome uji.

## Pratinjau link
- `ALAMAT` di `tools/pratinjau.js` harus berisi alamat situs yang sudah online, karena WhatsApp hanya memuat gambar dari alamat lengkap. Setelah mengisinya atau mengubah `cover.svg`, jalankan `node tools/pratinjau.js`. Jangan mengedit blok `pratinjau link` di `index.html` dengan tangan.

## Akun (Firebase, project `warung-nyolot`, paket gratis Spark)
- **Login username + PIN 6 angka, tanpa email dan tanpa Google** (keputusan pemilik: temannya takut dikira phishing). Di belakang layar: Firebase Auth email/sandi dengan alamat buatan `username@pemain.warung-nyolot.firebaseapp.com`. PIN yang lupa tidak bisa dipulihkan. Main tanpa akun harus selalu bisa.
- Data: `players/{uid}/games/{kunci localStorage}` = `{ at, data }`, `data` = isi simpanan game apa adanya (maks 40.000 huruf). Akses lewat REST biasa, bukan sambungan terus-menerus, karena paket gratis dibatasi 100 sambungan.
- Status akun: `roles/{uid}` = teks, hanya bisa dibaca pemiliknya dan hanya bisa diisi dari Firebase Console. Di kode: `await Akun.role()` (membuka jendela masuk kalau sesinya habis) atau `Akun.api('roles/' + Akun.uid)` (diam). Jawaban terakhir diingat di `warung-akun`, jadi tetap terbaca tanpa internet.
- `Akun.api(jalur, metode, isi)` = REST ke jalur mana pun memakai akun yang sedang masuk (`e.status` 401 = ditolak aturan). Event `akun-ganti` = baru masuk atau keluar.
- `Akun.name` = username yang sedang masuk (atau `null`), `Akun.login()` = buka jendela masuk dari dalam game, `Akun.live()` = database real-time untuk game online (`{ D, db, uid, name }`). `live()` memakai jatah 100 sambungan, jadi panggil hanya saat main online dan putuskan (`goOffline`) sesudahnya.
- **Aturan database** di `firebase-rules.json`: `players` dan `roles` untuk akun, `archery` untuk room Archery Duel, `pool` untuk room 8-Ball Pool, `players/{uid}/pool` untuk koin dan kulit pool, `publik`, `nama`, `kawan`, `masuk`, `undang`, dan `duel` untuk teman, serta `lapor` untuk laporan error. Mengubah file itu saja tidak cukup, harus diterbitkan lagi di Firebase Console → Realtime Database → Rules. Pola di aturan Firebase tidak mengenal `{3,14}`.
- **Game baru:** isi `save` di `games.js`, dan pasang `<script src="../akun.js?v=7" data-game="KUNCI" defer></script>` sebelum `sosial.js`. Yang digabung otomatis hanya `rec`, `owned`, `cash`, `xp`, `stat`; selain itu data akun yang menang. `mute`, `mus`, `sfx`, `gfx`, `gfxFix` tetap milik perangkat.
- Kalau `akun.js` berubah, naikkan `?v=` di `index.html` dan di semua game (sekarang 9). Sama untuk `pembuka.js` (6), `lokal.js` (1), `datar.js` (4), `layar.js` (6), `ejek.js` (3), `jaga.js` (5), dan `sosial.js` (13). Hanya di halaman depan: `profil.js` (6), `muka.js` (2), `depan.js` dan `depan.css` (1).

## Selera pemilik
- Di dalam game: bahasa Indonesia santai, bercanda, saling ejek. Di situsnya: singkat, tenang, profesional. Ikon antarmuka SVG, emoji hanya untuk emote dan chat.
- Nama game singkat dan keren. Jangan memakai "Nyolot" lagi (pemilik: terasa lebay).
- Semua suara ketawa dan nangis memakai `frog.mp3`.
- **Tanpa suara meme.** Semua rekaman meme dan tombol chat yang membunyikannya sudah dihapus atas permintaan pemilik; yang tersisa hanya kodok. Suara lain dibuat sendiri. Rekaman dari luar, kalau suatu saat diminta, harus CC0 atau domain publik.
- Kosakata ejekan yang dipakai di semua game: lihat bagian keputusan pemilik di `CLAUDE.md` tiap game.
- Tiap game punya gangguan acak yang kocak (ayam menangkis panah, Emak nyebrang, kucing di papan catur). Harus adil: sama untuk kedua pemain dan dihitung dari `seed`.
- Muka pemain ikut skor: panik, sombong, dan benjol yang bertahan sampai selesai.
- Harus enak di HP (Android dan iPhone) dan laptop.
