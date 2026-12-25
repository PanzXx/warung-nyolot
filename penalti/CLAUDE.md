# Penalti Nyolot: rangkuman untuk AI

Baca file ini dulu, lalu buka **hanya** file yang perlu diubah. Jangan membaca seluruh kode.
Status: game ketiga, selesai dibuat Desember 2026. Teks di layar memakai bahasa Indonesia santai.

## Gamenya
Adu penalti 3D kartun di lapangan kampung, gantian jadi penendang dan kiper. Lawan bot (4 tingkat) atau teman lewat ID room / link `?room=KODE`.

- **Kedua pemain memilih bersamaan dan rahasia.** Penendang: ketuk titik di gawang, lalu tekan TENDANG pas jarum tenaga di hijau. Kiper: ketuk titik yang dijaga.
- Kelewat merah = bola terbang ke atas gawang, kaca tetangga pecah, Emak mengejar bawa sandal. Melenceng ke samping = kena kambing, kambingnya balas menyeruduk.
- **Janji palsu** ("aku nendang ke kiri, sumpah") boleh bohong. **Jebakan** sekali pakai per pertandingan: kiper punya kulit pisang dan kentut, penendang punya lem dan pusing.
- **Bola aneh** (bisa dimatikan): ayam, semangka, durian, balon, bom. Bola ganti tiap ronde, sama untuk kedua pemain.
- **Emak nyebrang** (ikut pilihan yang sama, di menu namanya "Serba aneh"): mulai ronde kedua, sekitar sepertiga ronde ada Emak main HP di depan gawang. Bola yang kena Emak tidak masuk, dan penendangnya dikejar sandal. Dua tendangan dalam satu ronde sama-sama kena.
- 3, 5, atau 7 tendangan, lalu sudden death. Waktu mikir 8, 15, atau 30 detik; kalau habis, pilihan terakhir yang dipakai. Tiga suasana: siang, sore, malam.
- Gol atau tahanan = selebrasi panjang yang gerakannya bisa diganti langsung. Akhir pertandingan: kartu hasil dengan gelar, rekor lawan teman, tanding ulang.

## Teknis
HTML/CSS/JS biasa tanpa build. three.js 0.170 dan PeerJS dari jsDelivr. Semua `js/*.js` adalah script `defer` yang berbagi variabel global, urutannya di `index.html` penting. `$` baru ada setelah `main.js`.

## Ubah apa, buka mana
| Ingin mengubah | File |
| --- | --- |
| Hasil tendangan, jangkauan kiper, sifat bola, daftar jebakan, letak dan peluang Emak | `js/rules.js` (`solve`, `BALLS`, `PRANKS`, `emak`) |
| Kepintaran, nama, dan wajah bot | `js/bot.js` (`LEVELS`) |
| Kalimat ejekan | `js/taunt.js` (`TXT`) |
| Suara meme: daftar, dan kalimat chat yang bersuara | `js/sfx.js` (`MEMES`, `GAGS`), isinya `../tools/suara-meme.js` |
| Suara meme mana untuk kejadian apa | `js/taunt.js` (`GAG`) |
| Alur pertandingan, menu, chat cepat, room | `js/main.js` (`SAYS`, `EMOS`, `CELES`) |
| Adegan setelah tendangan (Emak, kambing, bom, muka kena bola) | `js/shot.js` |
| Kamera, efek asap dan confetti, kualitas gambar | `js/view.js` (`CAMS`, `setQuality`) |
| Lapangan, gawang, rumah, penonton, hewan, rumput dan debu, warna cahaya | `js/field.js` (`THEMES`, `grass`, `motes`) |
| Bentuk karakter dan gerakan selebrasi, muka, benjol | `js/chars.js` (`moves`, `face`, `bump`) |
| Daftar kostum | `js/skins.js` |
| Tubuh lemas saat terpental | `js/ragdoll.js` |
| Kartu hasil, gelar, rekor | `js/card.js` |
| Koneksi dan sambung ulang | `js/net.js` |
| Kapan dan sekeras apa suara diputar | `js/sfx.js` |
| Isi suara dan musik | `tools/buat-suara.js` (butuh Node.js dan ffmpeg), hasilnya di `audio/` |
| Susunan halaman, teks "Cara main" | `index.html` |
| Tampilan | `style.css` |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Aturan yang gampang terlewat
- **Indeks 0 = aku, 1 = lawan.** Semua keadaan ada di objek `M`; `M.n` = nomor tendangan, `M.my` / `M.its` = pilihan, `role(i)` = `kick` atau `keep`.
- **Koordinat gawang:** garis gawang di z = 0, penendang di z = 8,5. x negatif = kiri **dari sisi penendang**; dari sisi kiper terbalik, jadi untuk teks selalu pakai `sideOf()`.
- **`Rules.solve()` harus menghasilkan hal yang sama di kedua HP.** Jangan memakai `Math.random` atau waktu di `rules.js`; acaknya dari `M.seed` dan nomor tendangan. `shot.js` hanya memainkan adegan dari hasil itu dan tidak boleh mengubah skor.
- Bot mengirim pesan yang sama dengan teman online (`aim vow prank lock`) lewat `fromFoe()`, jadi perubahan aturan cukup di satu tempat.
- **Pesan online:** `hello start sync say again bye brb cele afk aim vow prank lock full ping`. Pesan giliran membawa `n`. Selalu periksa isi pesan dari lawan.
- **Sambung ulang:** tamu menelepon ulang, lalu `sync` membawa semua pilihan sebelumnya (`merge()`). Tamu yang me-refresh pamit dengan `brb` dan bisa masuk lagi dengan kode yang sama selama 60 detik; lewat itu dihitung kabur. Putus tanpa pamit lebih dari 60 detik = tidak dihitung.
- Kalau format pesan, isi `rules.js`, `SAYS`, `EMOS`, atau `CELES` berubah, naikkan `PREFIX` di `net.js` (sekarang `penalti-nyolot-v3-`).
- **Chat:** nomor 0+ = `SAYS`, 100+ = `EMOS`, 200+ = `Sfx.MEMES`. Tambah kalimat atau suara di **belakang** daftar, karena nomornya yang dikirim ke lawan. `{b}` = nama lawan. `Sfx.meme(nama, volume, jeda)` hanya membunyikan satu suara pada satu waktu dan tidak menimpa kodok.
- **Setiap selesai mengubah JS/CSS**, naikkan semua `?v=` di `index.html` (sekarang 9). Kalau audio berubah, naikkan juga versi audio di `sfx.js`.
- **Hasil `emak`** diputuskan di `solve()` sebelum kiper dihitung. `mak` kosong = memakai `emak(seed, n)`; `null` = gangguan dimatikan.
- **Muka dan benjol:** `Icons.face(id, look, bump)` untuk foto profil (`biasa`, `panik`, `sombong`, `nangis`; benjol 0 sampai 3) dan `ch.face(3 panik, 4 sombong)` + `ch.bump(n)` untuk badan 3D. Kapan panik dan benjol: `lookOf()` dan `bumpOf()` di `main.js`. Benjol hilang di pertandingan berikutnya.
- **Ejekan besar** lewat `../ejek.js` (lihat `CLAUDE.md` di folder induk). Muncul 0,75 detik setelah hasil tendangan, di dalam adegan yang memang sudah panjang.
- **Wajib mendatar** (`data-putar`). Selama tegak, pertandingan lawan bot berhenti (`still()`). Di HP kelas `tegak` tidak pernah muncul, karena `datar.js` sudah memutar gamenya.
- **Simpanan browser:** `penalti-nyolot`. `gfx` dan `gfxFix` milik perangkat, tidak ikut akun.
- `View.dock(px, atas)` memberi tahu kamera berapa piksel bawah layar yang tertutup kontrol; gambarnya naik sendiri supaya bola tetap kelihatan.
- **Kontrol saat memilih (`#ctl`) sengaja kecil dan tanpa kotak latar:** teks, bar, lalu satu baris tombol. Tombol jebakan memakai nama pendek (`PRANKS.short`), pilihan Janji muncul di atasnya (`#vow`).
- **Bar tenaga:** tombol bereaksi saat ditekan (`pointerdown`), dan nilainya diambil dari jarum yang sedang terlihat (`seen()`), bukan yang terbaru dihitung. Jarum hanya digerakkan dengan `transform`; memakai `left` membuat seluruh panel digambar ulang dan patah-patah.

## Supaya tetap lancar di laptop dan HP lemah
Yang mahal adalah jumlah benda yang digambar dan luas layar yang ditimpa dua kali, bukan logikanya.
- `fuse()` di `view.js` menggabungkan bagian tubuh, ayam, dan kambing jadi satu benda berwarna. Benda baru yang diam satu sama lain sebaiknya ikut digabung (`fuse` atau `bake` di `field.js`).
- Bayangan dihitung ulang tiap 3 gambar saat memilih dan tiap gambar saat adegan tendangan (`frame()`). Hanya gawang dan benda bergerak yang menjatuhkan bayangan.
- Tanah dan garis putih dicampur di bahan rumput, bukan lapisan sendiri. Langit digambar terakhir. Confetti satu benda (`bits`).
- `adapt()` menurunkan ketajaman kalau tetap berat.
- **Gambar Hemat / Bagus** (`save.gfx`, di menu Setelan). Bagus menambah rumput bergoyang, debu, bayangan awan, kabut tipis, dan bayangan lembut; rumput dan debu masing-masing satu kali gambar dan geraknya dihitung kartu grafis. Kalau berat dan pemain belum pernah memilih, pindah ke Hemat sendiri. Hiasan baru yang tidak penting taruh di `fine` (`field.js`) supaya ikut mati di Hemat.

## Keputusan pemilik (jangan diubah tanpa diminta)
- Ikon antarmuka SVG; emoji hanya untuk emote dan chat.
- Semua suara ketawa dan nangis (termasuk emote 😂 dan 😭, selebrasi Ngakak dan Nangis) memakai `audio/frog.mp3`.
- Kosakata andalan ada di ejekan dan chat semua game: bot, kroco, kacung, bisa main gak lu, sa tampung ko {b}, sa tampung demii, loco, hoki kok bangga, gua kasih paham, bawak latak, surend dek, apa coba, ambatukamm. Ejaannya sengaja begitu.
- Selebrasi sengaja panjang. Lebih kocak lebih bagus.
- Jangan memakai kata "Beban Keluarga" di mana pun.

## Cara mengetes
1. `python -m http.server 8123` di folder induk, buka `http://127.0.0.1:8123/penalti/`. Cek sintaks: `node --check js/namafile.js`.
2. Tab yang tersembunyi hampir tidak menggambar. Majukan sendiri dari konsol: `for (let i = 0; i < 60; i++) View.frame(M, 1/30)`, dan untuk bot `Bot.step(.1)`.
3. Mencoba satu adegan: `newBot(0); Shot.turn(0); Shot.begin(Rules.solve({x:0,y:1.9,p:.97},{x:1.8,y:.8},'bola',1,0), {style:0,cele:0,on(){}})`.
4. Uji online: dua iframe atau dua tab, beri `save.id` yang berbeda. `Net.drop()` memutus koneksi untuk mencoba sambung ulang. Hasil `M.res` di kedua sisi harus cerminan.
5. Cek tampilan di 568×320, 640×360, 844×390, dan laptop.
6. Mengukur berat gambar: panggil `View.frame(M, 1/60)` lalu `readPixels` 1 piksel berulang kali dan bagi waktunya. FPS saja tidak cukup, karena laptop yang sedang longgar selalu 60. Bandingkan bergantian dengan versi lama.

Sudah diuji: keseimbangan bot lewat simulasi, pertandingan penuh lawan bot, sudden death, online termasuk putus-sambung, refresh, dan pesan rusak. Belum pernah dites di HP asli dan antar jaringan berbeda.

Kalau kamu mengubah sesuatu yang disebut di file ini, perbarui juga file ini.
