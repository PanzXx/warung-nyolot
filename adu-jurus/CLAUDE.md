# Adu Jurus

Duel 3D satu lawan satu, bidikan otomatis, sembilan belas hero: enam belas dari Jurus Pamungkas (`stickman-nyolot/`) dengan jurus yang sama, ditambah Raina (air dan hujan), Ossuary (tulang), dan Rocco (badan karet) yang hanya ada di sini. Lawan bot, teman lewat room, atau mabar tanpa internet. Three.js lokal, tanpa build. Semua model, tekstur, dan gerakannya dibuat oleh kode di folder ini; suaranya disalin dari `stickman-nyolot/audio`, suara air dan tulang dari `tools/buat-suara.js`.

Cara mainnya: kombo dari tombol Serang (arah tongkat mengganti cabangnya), cakra untuk jurus (ketuk = biasa, tahan = kuat), Hindar (ditahan = Terjang), Tangkis (sewaktu dipukuli = Ganti Badan, jatah empat), Bangkit saat darah 40 persen, dan dua ulti: tombol Ulti sekali lalu Serang = ulti ringan (50 cakra), dua kali lalu Serang = pamungkas (100 cakra). Pamungkas yang kena selalu membuka adu ketuk mulai dari 50:50; korban yang menang ketuk membatalkannya. Di akhir pertandingan ada fatality tiap hero.

Raina: tiap 4 pukulan kena mendapat setetes air (`tt`, paling banyak 5) yang membuatnya lebih gesit dan pecah menahan separuh satu pukulan. Ossuary: Bangkit-nya bukan dari darah tipis tapi dari Dread Meter (`dr` 0 sampai 100, diisi pukulan, balasan, tangkisan); selama bangkit semua jurusnya diganti versi `os_x*` di `js/jurus.js`, termasuk pamungkas `os_xul` dengan adegan sendiri.

Rocco (`kr`): tinju dan tendangan saja, jangkauannya dua kali hero lain. Geraknya meminjam pose `gb` dan `tj` (blok ROCCO di `js/jurus.js` dan `tools/pose-baru.js`); yang memanjangkan dan memuntir tangan, kaki, leher, serta pinggangnya adalah `js/karet.js` (72 tulang, hero lain 42), murni gambar. Tabel di sana: `GAYA` dan `AKSI` = lentur dan putaran tiap gerakan, `BESAR` = besar tinju, `HUJAN` = tinju beruntun (hanya di ulti), `ULTI`, `MULUR`, `LEHER` = pamungkasnya. Permintaan pemilik: pamungkasnya memakai seluruh badan, bukan tangan saja, dan bajunya satu setelan dengan topinya.

**Pamungkas** = sergapan, adu ketuk, babak tengah, babak penutup. Babak tengah (`js/babak.js`, sekitar 240 langkah) memakai jurus biasa hero itu dan disisipkan otomatis ke `n2`, `pk`, `jl`, `jv` di `js/jurus.js`, jadi angka waktu lama di `pamungkas.js`, `alam.js`, dan `karet.js` tetap memakai waktu tanpa sisipan (`Babak.lama`). Jumlah lukanya tidak berubah.

**Pamungkas butuh dua gerakan:** `<id>_ul` = sergapan, `<id>_ulx` = adegannya tanpa babak tengah, sepanjang `n2` sebelum disisipi. Kalau `ulx` tidak ada, badannya diam tanpa pesan error (`tools/uji.js` memeriksanya).

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka jurus, hero, pasif, penyeimbang (`TENAGA`) | `js/jurus.js` |
| Aturan duel: cakra, Ganti Badan, Terjang, tangkis, bangkit, tabrakan pamungkas | `js/laga.js` (`K` = semua angka; satuan sentimeter, 60 langkah per detik) |
| Tingkat bot | `js/bot.js` (`TINGKAT`) |
| Bentuk dan warna hero | `tools/pahat.js` + `tools/pahat-hero.js` (Raina, Rocco, Ossuary, dan wujud bangkitnya `os2` di `tools/pahat-baru.js`), lalu `node tools/pahat.js`; hasilnya `aset/t-*.bin`. Potret menu: `node tools/potret.js` |
| Pose dan gerakan | `js/pose-data.js` (disusun `tools/ambil-pose.js` dari Jurus Pamungkas ditambah `tools/pose-baru.js`; jangan diedit tangan), `js/gerak.js` (peralihan; `LARI` = gaya lari tiap hero, `NINJA` = lengan bawaannya, `TAPAK` = telapak), `js/tulang.js` (pose 2D menjadi tulang 3D), `js/punggung.js` (tulang belakang tujuh ruas dan kepala: membungkuk, memuntir, tersentak) |
| Langkah kaki, kuda-kuda waktu memukul, ayunan tangan yang menyusul badan | `js/kaki.js` |
| Badan karet Rocco | `js/karet.js` |
| Gaun yang mengikuti fisika (Raina dan jubah lain di `HERO`) | `js/kain.js` |
| Kain, rambut, badan yang tergambar | `js/sosok.js`, `js/badan.js` (`PITA`); payung dan sabit `js/alat.js` |
| Air yang mengalir (pipa air dihitung tiap gambar, paling banyak 14 sekaligus) | `js/air.js` |
| Partikel, tebasan, petir, retakan, batu | `js/efek.js`; benda (pedang raksasa, naga, bidak) di `js/benda.js`; koi, kelopak, tengkorak, dan tulang dipahat `tools/pahat-benda.js` menjadi `js/benda-pahat.js` |
| Efek pukulan dan tendangan biasa tiap hero | `js/pukulan.js` |
| Efek tiap jurus | `js/jurus-efek.js` |
| Adegan pamungkas, ulti ringan, dan kameranya; adu ketuk | `js/pamungkas.js` |
| Babak tengah pamungkas: urutan pukulan (`js/babak.js`); alam, benda yang ditabrak, kamera, dan efeknya (`js/babak-rupa.js`) | dua berkas itu, `os2` = Ossuary waktu bangkit |
| Alam yang dikunjungi dan benda yang ditabrak waktu pamungkas | `js/alam.js` (`RIWAYAT` = urutan tiap hero, `os2` = Ossuary waktu bangkit) |
| Kombo penutup sinematik (potongan gambar, tembus tulang) | `js/sinema.js` |
| Fatality | `js/tamat.js` (`ADEGAN`) |
| Bloom, ACES, warna film, distorsi udara, berkas matahari | `js/pasca.js`; nada tiap arena `nada` di `js/arena.js` |
| Bayangan arena, bayangan sudut, pantulan lantai, kabut | `js/peta.js` |
| Arena, langit yang berubah selama pertandingan | `js/arena.js` (`DAFTAR`, `hari`) |
| Perabot pinggir arena yang pecah | `js/perabot.js` |
| Kamera duel, tabrakan kamera, sentakan, sudut melebar, sambungan adegan | `js/kamera.js` |
| Kapan efek dan suara muncul | `js/panggung.js` |
| Bilah darah, balon, petunjuk | `js/hud.js`; tombol `js/kontrol.js`; ejekan `js/sahut.js` |
| Menu, alur, petunjuk pemula, hasil | `js/utama.js`, `index.html`, `style.css` |
| Room dan jaringan | `js/online.js`, `js/net.js`, gulung balik di `js/gulung.js` |
| Sampul dan layar pembuka | `tools/sampul.js` (dipotret dari dalam game) |

## Gampang terlewat
- `laga.js` harus menghitung sama persis di dua HP: tanpa `Math.random`, `Math.sin`, waktu, atau apa pun dari kamera dan gambar. Yang dikirim lewat jaringan hanya tombol dan arah (16 arah). Kalau `laga.js` atau `jurus.js` berubah, naikkan `PREFIX` di `js/net.js`.
- `TEMPO` di `js/utama.js` = laju duel (0,87). Kalau diubah, angka 19.16 di `js/online.js` ikut.
- Gerak lambat dua petarung: `pelan(S, lama, jeda)` di `js/laga.js`; kameranya merapat sendiri lewat `Kamera.K.pelan`.
- Kamera milik tiap perangkat. Arah tongkat diubah dulu menjadi arah arena oleh `Kamera.sudut` sebelum masuk ke simulasi.
- `Kamera.K.geser` menggeser pusat pandangan ke kiri karena sisi kanan HP tertutup tombol. `muat()` menjaga kedua petarung tidak terpotong.
- Semua bahan ditulis ke gambar antara RGB10_A2 sebagai akar warna dikali `kel` (dibungkus otomatis di `js/mesin.js`), lalu `js/pasca.js` yang mengeluarkannya. Mutu 0 menggambar langsung ke layar. Tanda `HEMAT` (mutu 0), `HALUS` (mutu 2), dan `GERAK` di shader memilih bagian yang mahal.
- Yang naik turun untuk kelancaran hanya gambar antara, bukan kanvasnya. `Mesin.ringan` menyala kalau sudah paling rendah tapi masih berat: pantulan dan berkas matahari mati.
- Yang bergerak dan ikut pantulan ada di lapis 1. `Alam.ada` = sedang di alam lain, arenanya disembunyikan.
- `Sosok.paksa` = pose badan diatur adegan (sinema, fatality), bukan simulasi. Semua itu hanya tampilan; `laga.js` tidak tahu.
- `Pasca.mati = true` dipakai alat potret dan sampul supaya latarnya bening.
- Kabut hanya di luar arena dan rendah: tidak boleh menutupi petarung.
- Bahan shader: jangan menamai varying `uv`; `InstancedBufferGeometry` harus mulai dengan `instanceCount = 0`. Three.js di sini versi kecil, beberapa kelas tidak ada.
- `Mesin.lewat = true` = simulasi jalan tanpa menggambar (dipakai alat foto). Ukuran kanvas hanya diubah tepat sebelum menggambar.
- Mutu 0 hemat, 1 sedang (bawaan HP), 2 tinggi; ketajaman turun sendiri kalau HP keteteran. `?mutu=0..2` untuk mencoba.
- Jangan memakai `:has()` untuk menyembunyikan isi HUD: Safari iPhone bisa macet. Balon disembunyikan lewat urutan elemen (`#pesan.ada~.balon`).
- Lengan waktu lari (`js/tulang.js`): arah senjata dikunci ke lengan bawah (`w` di `LARI`), karena kalau bilahnya pas searah dengan lengan, telapaknya berputar bolak-balik. Peralihan dari dan ke lari dibatasi kecepatan putarnya (`menuju`, `pilin`, disimpan di `L.telapak`).
- Ledakan tidak boleh berupa cincin atau bola cahaya yang membesar.
- Kunci simpanan `adu-jurus`, `adu-jurus-tab` (tab). Room `adu-jurus-v7-`.

## Keputusan pemilik
- Isinya hero Jurus Pamungkas tanpa petinju (Bruno), ditambah Raina, Ossuary, dan Rocco yang dibuat langsung di sini. Raina harus anggun, airnya mengalir, dan cocok buat pemain perempuan. Ossuary harus seram dan penuh adegan sinematik, tanpa mutilasi.
- Nama hero harus nama orang yang keren, bukan kata aneh atau nama kemampuannya. Yang diganti hanya `nama`; `id` dua huruf dan nama berkas tetap. Kalau diganti, samakan di Jurus Pamungkas.
- Rocco: efeknya sengaja polos, cukup getaran layar dan sedikit debu. Topinya wajib. Magnus (`gb`) botak.
- Satu lawan satu, bidikan otomatis, efek jurus besar (kecuali Rocco).
- Badan harus lentur dari pinggang sampai kepala. Efek pukulan mengikuti alatnya: hanya senjata tajam yang meninggalkan bekas tebasan, tinju dan tendangan tidak.
- Kamera agak jauh, tempo tidak terburu-buru, banyak gerak lambat di saat penting. Postur seperti orang sungguhan: kaki melangkah, lawan terhuyung, badan tidak terlipat dua.
- Pamungkas harus panjang, sinematik, dan memakai seluruh badan.
- **Lari gaya ninja, bukan lari biasa** (tabel `LARI` di `js/gerak.js`): badan condong hampir 50 derajat, dua tangan lurus ke belakang setinggi bahu dan nyaris diam, garis bahu selalu datar (jangan memutar atau memiringkan dada waktu lari, itu yang dulu membuat bahu naik turun bergantian). Satu pedang (`kt`, `lm`, `ng`, `jr`; `dt: 1`) = dua tangan tetap di gagang, di samping pinggul kanan, bilahnya ke belakang. Tongkat (`md`) = terselip di ketiak, telapak kiri menjaga dada. Kepala mengikuti arah lari.
- Ultimate harus membawa lawan pindah alam dan menabrak sesuatu, dan harus bisa dibatalkan lewat adu ketuk yang adil. Fatality wajib ada untuk semua hero.

## Mengetes
`node tools/uji.js` = bot, semua mekanik, hitungan sama di dua mesin, dan online di jaringan jelek (dua detik). `node tools/uji.js hero` = tabel menang tiap hero (bisa dibagi: `hero 0 6`). `tools/duel.html` = lab duel yang dijalankan langkah demi langkah, `tools/lihat.html` = melihat satu hero. Tampilan: buka lewat server lokal di layar 844x390 dan 568x320.
