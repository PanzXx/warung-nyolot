# Adu Jurus

Duel 3D satu lawan satu, bidikan otomatis, enam belas hero dari Jurus Pamungkas (`stickman-nyolot/`) dengan jurus yang sama. Lawan bot, teman lewat room, atau mabar tanpa internet. Three.js lokal, tanpa build. Semua model, tekstur, dan gerakannya dibuat oleh kode di folder ini; suaranya disalin dari `stickman-nyolot/audio`.

Cara mainnya: kombo dari tombol Serang (arah tongkat mengganti cabangnya), cakra untuk jurus (ketuk = biasa, tahan = kuat), Hindar (ditahan = Terjang), Tangkis (sewaktu dipukuli = Ganti Badan, jatah empat), Bangkit saat darah 40 persen, dan pamungkas yang bisa bertabrakan lalu diadu dengan mengetuk.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka jurus, hero, pasif, penyeimbang (`TENAGA`) | `js/jurus.js` |
| Aturan duel: cakra, Ganti Badan, Terjang, tangkis, bangkit, tabrakan pamungkas | `js/laga.js` (`K` = semua angka; satuan sentimeter, 60 langkah per detik) |
| Tingkat bot | `js/bot.js` (`TINGKAT`) |
| Bentuk dan warna hero | `tools/pahat.js` + `tools/pahat-hero.js`, lalu `node tools/pahat.js`; hasilnya `aset/t-*.bin`. Potret menu: `node tools/potret.js` |
| Pose dan gerakan | `js/pose-data.js` (disalin dari Jurus Pamungkas oleh `tools/ambil-pose.js`), `js/gerak.js` (peralihan), `js/tulang.js` (pose 2D menjadi tulang 3D) |
| Kain, rambut, badan yang tergambar | `js/sosok.js`, `js/badan.js` |
| Partikel, tebasan, petir, retakan, batu | `js/efek.js`; benda (pedang raksasa, naga, bidak) di `js/benda.js` |
| Efek tiap jurus | `js/jurus-efek.js` |
| Adegan pamungkas dan kameranya, tabrakan pamungkas | `js/pamungkas.js` |
| Arena | `js/arena.js` (`DAFTAR`) |
| Kamera duel, arah tongkat | `js/kamera.js` |
| Kapan efek dan suara muncul | `js/panggung.js` |
| Bilah darah, balon, petunjuk | `js/hud.js`; tombol `js/kontrol.js`; ejekan `js/sahut.js` |
| Menu, alur, petunjuk pemula, hasil | `js/utama.js`, `index.html`, `style.css` |
| Room dan jaringan | `js/online.js`, `js/net.js`, gulung balik di `js/gulung.js` |
| Sampul dan layar pembuka | `tools/sampul.js` (dipotret dari dalam game) |

## Gampang terlewat
- `laga.js` harus menghitung sama persis di dua HP: tanpa `Math.random`, `Math.sin`, waktu, atau apa pun dari kamera dan gambar. Yang dikirim lewat jaringan hanya tombol dan arah (16 arah). Kalau `laga.js` atau `jurus.js` berubah, naikkan `PREFIX` di `js/net.js`.
- Kamera milik tiap perangkat. Arah tongkat diubah dulu menjadi arah arena oleh `Kamera.sudut` sebelum masuk ke simulasi.
- `Kamera.K.geser` menggeser pusat pandangan ke kiri karena sisi kanan HP tertutup tombol. `muat()` menjaga kedua petarung tidak terpotong.
- Bahan shader: jangan menamai varying `uv`; `InstancedBufferGeometry` harus mulai dengan `instanceCount = 0`. Three.js di sini versi kecil, beberapa kelas tidak ada.
- `Mesin.lewat = true` = simulasi jalan tanpa menggambar (dipakai alat foto). Ukuran kanvas hanya diubah tepat sebelum menggambar.
- Mutu 0 hemat, 1 sedang (bawaan HP), 2 tinggi; ketajaman turun sendiri kalau HP keteteran. `?mutu=0..2` untuk mencoba.
- Jangan memakai `:has()` untuk menyembunyikan isi HUD: Safari iPhone bisa macet. Balon disembunyikan lewat urutan elemen (`#pesan.ada~.balon`).
- Ledakan tidak boleh berupa cincin atau bola cahaya yang membesar.
- Kunci simpanan `adu-jurus`, `adu-jurus-tab` (tab). Room `adu-jurus-v1-`.

## Keputusan pemilik
- Isinya hero Jurus Pamungkas tanpa petinju (Bogem). Jurus baru dibuat di Jurus Pamungkas dulu, lalu dibawa ke sini.
- Satu lawan satu, bidikan otomatis, efek jurus besar.

## Mengetes
`node tools/uji.js` = bot, semua mekanik, hitungan sama di dua mesin, dan online di jaringan jelek (dua detik). `node tools/uji.js hero` = tabel menang tiap hero. `tools/duel.html` = lab duel yang dijalankan langkah demi langkah, `tools/lihat.html` = melihat satu hero. Tampilan: buka lewat server lokal di layar 844x390 dan 568x320.
